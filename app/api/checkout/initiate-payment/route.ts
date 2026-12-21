import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { paystackService, generateTransactionReference } from "@/lib/paystack"
import { detectShippingZone, getShippingOptions } from "@/lib/shipping-enhanced"
import { appConfig } from "@/lib/app-config"
import type { ShippingOption } from "@/types/shipping"

const PLATFORM_DEFAULT_COMMISSION_PERCENT = 5

interface SellerSplit {
  sellerId: string
  subaccountCode: string
  itemSubtotal: number
  commissionPercent: number
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Please sign in to checkout" }, { status: 401 })
    }

    const body = await request.json()
    const { items, shippingAddress, selectedShippingOption, couponCode, insuranceEnabled } = body

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return NextResponse.json({ error: "Your cart is empty or contains too many items" }, { status: 400 })
    }
    if (!shippingAddress || typeof shippingAddress !== "object") {
      return NextResponse.json({ error: "Shipping address is required" }, { status: 400 })
    }

    const normalizedItems: Array<{ productId: string; quantity: number; price: number; sellerId: string }> = []
    const seenProductIds = new Set<string>()
    let totalWeight = 0
    let subtotal = 0

    for (const item of items) {
      const productId = typeof item?.productId === "string" ? item.productId : ""
      const quantity = Number(item?.quantity)
      if (!productId || seenProductIds.has(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return NextResponse.json({ error: "One or more cart items are invalid" }, { status: 400 })
      }
      seenProductIds.add(productId)

      const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { weight: true, inventory: true, price: true, isActive: true, sellerId: true },
      })
      if (!product || !product.isActive) {
        return NextResponse.json({ error: "A product in your cart is no longer available" }, { status: 400 })
      }
      if (product.inventory < quantity) {
        return NextResponse.json({ error: "There is not enough stock for an item in your cart" }, { status: 400 })
      }

      const price = Number(product.price)
      normalizedItems.push({ productId, quantity, price, sellerId: product.sellerId })
      totalWeight += (product.weight ? Number(product.weight) : 1) * quantity
      subtotal += price * quantity
    }

    // Collect unique seller IDs and fetch their payout profiles
    const sellerIds = [...new Set(normalizedItems.map((item) => item.sellerId))]
    const sellerProfiles = await prisma.sellerProfile.findMany({
      where: { userId: { in: sellerIds } },
      select: {
        userId: true,
        businessName: true,
        paystackSubaccountCode: true,
        paystackSubaccountId: true,
        platformCommissionPercent: true,
        subaccountVerified: true,
      },
    })

    const sellerProfileMap = new Map(sellerProfiles.map((p) => [p.userId, p]))

    // Every seller must have a verified Paystack subaccount so funds split directly to them
    // (platform never holds custody of seller money)
    const missingSubaccount: string[] = []
    for (const sellerId of sellerIds) {
      const profile = sellerProfileMap.get(sellerId)
      if (!profile || !profile.subaccountVerified || !profile.paystackSubaccountCode) {
        missingSubaccount.push(sellerId)
      }
    }
    if (missingSubaccount.length > 0) {
      return NextResponse.json({
        error: "Some sellers have not completed payout setup. Please contact support or try again later.",
        missingSellers: missingSubaccount,
      }, { status: 400 })
    }

    // Build per-seller split data
    const sellerSplits = new Map<string, SellerSplit>()
    for (const item of normalizedItems) {
      const existing = sellerSplits.get(item.sellerId) || {
        sellerId: item.sellerId,
        subaccountCode: sellerProfileMap.get(item.sellerId)!.paystackSubaccountCode!,
        itemSubtotal: 0,
        commissionPercent: sellerProfileMap.get(item.sellerId)!.platformCommissionPercent ?? PLATFORM_DEFAULT_COMMISSION_PERCENT,
      }
      existing.itemSubtotal += item.price * item.quantity
      sellerSplits.set(item.sellerId, existing)
    }

    const country = String(shippingAddress.country || "Kenya")
    const city = String(shippingAddress.city || "")
    const zone = detectShippingZone(country, city)
    const shippingOptions = getShippingOptions(zone, totalWeight, subtotal)
    const shippingOption = selectedShippingOption
      ? shippingOptions.find((option: ShippingOption) => option.id === selectedShippingOption)
      : shippingOptions[0]
    if (!shippingOption) {
      return NextResponse.json({ error: "Choose a valid shipping option for this destination" }, { status: 400 })
    }

    let discountAmount = 0
    let normalizedCouponCode: string | null = null
    if (couponCode) {
      if (typeof couponCode !== "string" || couponCode.length > 64) {
        return NextResponse.json({ error: "Invalid coupon code" }, { status: 400 })
      }
      normalizedCouponCode = couponCode.trim().toUpperCase()
      const coupon = await prisma.coupon.findUnique({ where: { code: normalizedCouponCode } })
      if (
        !coupon || !coupon.isActive ||
        (coupon.expiresAt && coupon.expiresAt < new Date()) ||
        (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) ||
        subtotal < coupon.minimumOrder
      ) {
        return NextResponse.json({ error: "This coupon is no longer valid for this order" }, { status: 400 })
      }
      discountAmount = coupon.discountType === "percentage"
        ? subtotal * coupon.discountValue / 100
        : coupon.discountValue
      if (coupon.maximumDiscount !== null) discountAmount = Math.min(discountAmount, coupon.maximumDiscount)
      discountAmount = Math.round(Math.min(discountAmount, subtotal) * 100) / 100
    }

    const insurance = insuranceEnabled === true ? Math.max(100, subtotal * 0.02) : 0
    const shippingCost = Number(shippingOption.price)
    const total = Math.max(0, subtotal + shippingCost + insurance - discountAmount)
    if (!Number.isFinite(total) || total <= 0) {
      return NextResponse.json({ error: "The order total is invalid" }, { status: 400 })
    }

    const paymentReference = generateTransactionReference()
    const addressWithCheckoutDetails = {
      ...shippingAddress,
      __checkoutAdjustment: {
        couponCode: normalizedCouponCode,
        discountAmount,
        insurance,
        sellerSplits: Array.from(sellerSplits.values()).map((s) => ({
          sellerId: s.sellerId,
          itemSubtotal: s.itemSubtotal,
          commissionPercent: s.commissionPercent,
          subaccountCode: s.subaccountCode,
        })),
      },
    }

    const checkoutSession = await prisma.checkoutSession.create({
      data: {
        userId: user.id,
        items: normalizedItems,
        shippingAddress: addressWithCheckoutDetails,
        subtotal,
        tax: 0,
        shipping: shippingCost + insurance,
        total,
        shippingZone: zone.id,
        shippingOption: shippingOption.id,
        paymentReference,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    })

    try {
      const callbackUrl = new URL("/checkout/success", appConfig.APP_URL)
      callbackUrl.searchParams.set("reference", paymentReference)

      // Build Paystack split: each seller gets (100 - commission)% of their item portion of the total.
      // Platform keeps the remainder (commission + unallocated amounts). Funds split at payment time;
      // the platform never holds seller money.
      const split = Array.from(sellerSplits.values()).map((s) => {
        const sellerShareOfSubtotal = s.itemSubtotal / subtotal
        const sellerNetPercent = 100 - s.commissionPercent
        return {
          subaccount: s.subaccountCode,
          share: Math.round(sellerShareOfSubtotal * sellerNetPercent * 100) / 100,
        }
      })

      const paystackResponse = await paystackService.initializeTransaction({
        email: user.email,
        amount: Math.round(total * 100),
        currency: "KES",
        reference: paymentReference,
        callback_url: callbackUrl.toString(),
        split,
        bearer: "account",
        metadata: {
          orderReference: paymentReference,
          customerEmail: user.email,
          shippingAddress,
          currency: "KES",
          shippingCost,
          insurance,
          discountAmount,
          subtotal,
          total,
          sellerSplits: Array.from(sellerSplits.values()),
        },
      })

      if (!paystackResponse.data.authorization_url) {
        throw new Error("Payment provider did not return a checkout URL")
      }

      return NextResponse.json({
        success: true,
        paymentReference,
        redirectUrl: paystackResponse.data.authorization_url,
        accessCode: paystackResponse.data.access_code,
        checkoutSessionId: checkoutSession.id,
        subtotal,
        shipping: shippingCost,
        insurance,
        discount: discountAmount,
        total,
        sellerSplits: Array.from(sellerSplits.values()).map((s) => ({
          sellerId: s.sellerId,
          subaccountCode: s.subaccountCode,
          itemSubtotal: s.itemSubtotal,
          commissionPercent: s.commissionPercent,
        })),
        shippingDetails: {
          zone: zone.displayName,
          option: shippingOption.service.name,
          provider: shippingOption.provider.name,
          estimatedWeight: `${totalWeight.toFixed(1)}kg`,
          estimatedDelivery: shippingOption.formattedDelivery,
        },
      })
    } catch (error) {
      throw error
    }
  } catch (error) {
    console.error("[Checkout] Payment initiation failed:", error)
    return NextResponse.json({ error: "We couldn't start your payment. Please check your details and try again." }, { status: 500 })
  }
}
