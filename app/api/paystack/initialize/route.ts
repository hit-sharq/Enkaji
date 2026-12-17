import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { paystackService } from "@/lib/paystack"
import { detectShippingZone, getShippingOptions } from "@/lib/shipping-enhanced"
import { appConfig } from "@/lib/app-config"
import type { ShippingOption } from "@/types/shipping"

// This endpoint initiates payment WITHOUT creating an order
// Order will only be created after successful payment via webhook callback
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    console.log("User ID:", user?.id || "No user")

    if (!user) {
      return NextResponse.json({ error: "Please sign in to checkout" }, { status: 401 })
    }

    const requestData = await request.json()
    console.log("Checkout request:", requestData)

    const { items, shippingAddress, selectedShippingOption, paymentMethod } = requestData

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "No items in cart" }, { status: 400 })
    }

    // Calculate totals & shipping automatically
    let totalWeight = 0
    let lineSubtotal = 0

    // Get product weights for calculation
    for (const item of items) {
      const productId = item.productId || item.id
      const product = await prisma.product.findUnique({
        where: { id: productId },
        select: { weight: true, inventory: true, price: true }
      })
      
      if (!product) {
        return NextResponse.json({ error: `Product ${productId} not found` }, { status: 400 })
      }
      
      if (product.inventory < item.quantity) {
        return NextResponse.json({ 
          error: `Insufficient inventory for product ${productId}` 
        }, { status: 400 })
      }
      
      const itemWeight = product?.weight ? Number(product.weight) : 1
      const itemQty = Number(item.quantity)
      totalWeight += itemWeight * itemQty
      lineSubtotal += Number(product.price) * itemQty
    }

    // Detect zone from address
    const country = shippingAddress?.country || 'Kenya'
    const city = shippingAddress?.city || ''
    const zone = detectShippingZone(country, city)
    console.log('Detected shipping zone:', zone.displayName)

    // Get shipping options & use selected or cheapest
    const shippingOptions = getShippingOptions(zone, totalWeight, lineSubtotal)
    const shippingOption = selectedShippingOption 
      ? (shippingOptions.find((opt: ShippingOption) => opt.id === selectedShippingOption) as ShippingOption)
      : shippingOptions[0] as ShippingOption // Default cheapest

    if (!shippingOption) {
      return NextResponse.json({ error: "No shipping available for this destination" }, { status: 400 })
    }

    const shippingCost = shippingOption.price
    const taxRate = 0.16 // 16% VAT
    const taxAmount = lineSubtotal * taxRate
    const grandTotal = lineSubtotal + taxAmount + shippingCost

    // Generate unique payment reference
    const paymentReference = `PAY-${Date.now()}-${Math.floor(Math.random() * 10000)}`

    console.log(`Shipping calc: zone=${zone.id}, weight=${totalWeight.toFixed(1)}kg, cost=KES${shippingCost}, total=KES${grandTotal}`)

    // Initialize Paystack transaction
    // Note: Paystack uses NGN as base currency but we can set currency to KES for display
    // Amount is in kobo (smallest currency unit for NGN)
    const paystackOrder = {
      email: user.email,
      amount: Math.round(grandTotal * 100), // Amount in kobo
      currency: "NGN", // Paystack primarily uses NGN
      reference: paymentReference,
      callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/paystack/webhook`,
      metadata: {
        orderReference: paymentReference,
        customerEmail: user.email,
        customerName: `${user.firstName || 'Customer'} ${user.lastName || 'Customer'}`,
        shippingAddress: shippingAddress,
        currency: "KES",
        shippingCost,
        taxAmount,
        lineSubtotal,
        grandTotal,
      },
    }

    console.log(`Paystack order data:`, JSON.stringify(paystackOrder, null, 2))

    // Initialize Paystack transaction
    const paystackResponse = await paystackService.initializeTransaction(paystackOrder)

    if (!paystackResponse.data.authorization_url) {
      throw new Error("Failed to get payment redirect URL from Paystack")
    }

    // Store checkout data in database for later retrieval after payment
    const checkoutSession = await prisma.checkoutSession.create({
      data: {
        userId: user.id,
        items,
        shippingAddress,
        subtotal: lineSubtotal,
        tax: taxAmount,
        shipping: shippingCost,
        total: grandTotal,
        shippingZone: zone.id,
        shippingOption: shippingOption.id,
        paymentReference, // Store payment reference for later lookup
        expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
      }
    })

    console.log(`✅ Payment initiated: ${paymentReference} for user ${user.id}, checkout session: ${checkoutSession.id}`)

    return NextResponse.json({
      success: true,
      paymentReference,
      redirectUrl: paystackResponse.data.authorization_url,
      accessCode: paystackResponse.data.access_code,
      checkoutSessionId: checkoutSession.id,
      subtotal: lineSubtotal,
      tax: taxAmount,
      shipping: shippingCost,
      total: grandTotal,
      shippingDetails: {
        zone: zone.displayName,
        option: shippingOption.service.name,
        provider: shippingOption.provider.name,
        estimatedWeight: totalWeight.toFixed(1) + 'kg',
        estimatedDelivery: shippingOption.formattedDelivery
      }
    })
  } catch (error) {
    console.error("Payment initiation FULL ERROR:", {
      message: error instanceof Error ? error.message : 'Unknown',
      stack: error instanceof Error ? error.stack : 'No stack',
      name: error instanceof Error ? error.name : 'Unknown',
      cause: error instanceof Error ? (error as any).cause : 'No cause'
    });
    
    return NextResponse.json({ 
      error: "We couldn't start your payment. Please try again.",
    }, { status: 500 });
  }
}
