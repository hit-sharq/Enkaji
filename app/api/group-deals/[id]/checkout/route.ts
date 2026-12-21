import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { paystackService } from "@/lib/paystack"
import { appConfig } from "@/lib/app-config"
import { generateTransactionReference } from "@/lib/paystack"

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const deal = await prisma.groupDeal.findUnique({
      where: { id: params.id },
      include: {
        seller: {
          include: {
            sellerProfile: {
              select: {
                paystackSubaccountCode: true,
                subaccountVerified: true,
                platformCommissionPercent: true,
                businessName: true,
              },
            },
          },
        },
        product: true,
        groupCommitments: {
          where: { buyerId: user.id },
        },
      },
    })

    if (!deal) {
      return NextResponse.json({ error: "Group deal not found" }, { status: 404 })
    }

    const myCommitment = deal.groupCommitments[0]
    if (!myCommitment || myCommitment.status !== "PENDING") {
      return NextResponse.json({ error: "No active commitment found" }, { status: 400 })
    }

    const sellerProfile = deal.seller.sellerProfile
    if (!sellerProfile?.subaccountVerified || !sellerProfile?.paystackSubaccountCode) {
      return NextResponse.json({ error: "Seller payout not set up" }, { status: 400 })
    }

    const commissionPercent = Number(sellerProfile.platformCommissionPercent) || 5
    const sellerNetPercent = 100 - commissionPercent

    const amount = Number(deal.pricePerUnit) * Number(myCommitment.quantity)
    const paymentReference = generateTransactionReference()
    const callbackUrl = new URL("/checkout/success", appConfig.APP_URL)
    callbackUrl.searchParams.set("reference", paymentReference)

    const split = [
      {
        subaccount: sellerProfile.paystackSubaccountCode,
        share: Math.round(100 * sellerNetPercent * 100) / 100,
      },
    ]

    const paystackResponse = await paystackService.initializeTransaction({
      email: user.email,
      amount: Math.round(amount * 100),
      currency: "KES",
      reference: paymentReference,
      callback_url: callbackUrl.toString(),
      split,
      bearer: "account",
      metadata: {
        orderReference: paymentReference,
        customerEmail: user.email,
        groupDealId: params.id,
        commitmentId: myCommitment.id,
        sellerId: deal.sellerId,
        currency: "KES",
        amount,
        commissionPercent,
        sellerPayoutAmount: Math.round(amount * (sellerNetPercent / 100) * 100) / 100,
        platformCommission: Math.round(amount * (commissionPercent / 100) * 100) / 100,
        type: "GROUP_DEAL",
      },
    })

    if (!paystackResponse.data.authorization_url) {
      throw new Error("Failed to get payment redirect URL")
    }

    await prisma.checkoutSession.create({
      data: {
        userId: user.id,
        items: [
          {
            groupDealId: params.id,
            commitmentId: myCommitment.id,
            productId: deal.productId,
            price: Number(deal.pricePerUnit),
            quantity: Number(myCommitment.quantity),
            type: "GROUP_DEAL",
            sellerId: deal.sellerId,
          },
        ],
        shippingAddress: {},
        subtotal: amount,
        tax: 0,
        shipping: 0,
        total: amount,
        shippingZone: "group-deal",
        shippingOption: "group-deal",
        paymentReference,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    })

    await prisma.groupCommitment.update({
      where: { id: myCommitment.id },
      data: {
        status: "CHECKOUT",
        checkoutReference: paymentReference,
      },
    })

    return NextResponse.json({
      success: true,
      paymentReference,
      redirectUrl: paystackResponse.data.authorization_url,
      accessCode: paystackResponse.data.access_code,
    })
  } catch (error) {
    console.error("[Group Deal Checkout] Error:", error)
    return NextResponse.json({ error: "Failed to initiate payment" }, { status: 500 })
  }
}
