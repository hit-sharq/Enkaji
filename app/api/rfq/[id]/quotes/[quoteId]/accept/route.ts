import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { paystackService } from "@/lib/paystack"
import { appConfig } from "@/lib/app-config"
import { generateTransactionReference } from "@/lib/paystack"

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// POST - Buyer accepts a quote, converts to Paystack split checkout
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; quoteId: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const quote = await prisma.quote.findUnique({
      where: { id: params.quoteId },
      include: {
        rfq: true,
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
      },
    })

    if (!quote) {
      return NextResponse.json({ error: "Quote not found" }, { status: 404 })
    }

    if (quote.rfq.userId !== user.id) {
      return NextResponse.json({ error: "Only the RFQ buyer can accept quotes" }, { status: 403 })
    }

    if (quote.status !== "PENDING") {
      return NextResponse.json({ error: "Quote is no longer pending" }, { status: 400 })
    }

    const sellerProfile = quote.seller.sellerProfile
    if (!sellerProfile?.subaccountVerified || !sellerProfile?.paystackSubaccountCode) {
      return NextResponse.json({
        error: "Seller has not completed payout setup. Cannot proceed with split payment.",
      }, { status: 400 })
    }

    const commissionPercent = Number(sellerProfile.platformCommissionPercent) || 5
    const amount = Number(quote.price) * Number(quote.quantity)
    const sellerNetPercent = 100 - commissionPercent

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
        rfqId: params.id,
        quoteId: params.quoteId,
        sellerId: quote.sellerId,
        currency: "KES",
        amount,
        commissionPercent,
        sellerPayoutAmount: Math.round(amount * (sellerNetPercent / 100) * 100) / 100,
        platformCommission: Math.round(amount * (commissionPercent / 100) * 100) / 100,
      },
    })

    if (!paystackResponse.data.authorization_url) {
      throw new Error("Failed to get payment redirect URL")
    }

    // Create checkout session
    await prisma.checkoutSession.create({
      data: {
        userId: user.id,
        items: [
          {
            rfqId: params.id,
            quoteId: params.quoteId,
            price: Number(quote.price),
            quantity: Number(quote.quantity),
            type: "RFQ_QUOTE",
            sellerId: quote.sellerId,
          },
        ],
        shippingAddress: {},
        subtotal: amount,
        tax: 0,
        shipping: 0,
        total: amount,
        shippingZone: "rfq",
        shippingOption: "rfq-quote",
        paymentReference,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    })

    // Mark quote as accepted and close RFQ
    await prisma.$transaction([
      prisma.quote.update({
        where: { id: params.quoteId },
        data: { status: "ACCEPTED" },
      }),
      prisma.rFQ.update({
        where: { id: params.id },
        data: { status: "CLOSED" },
      }),
      // Reject all other pending quotes for this RFQ
      prisma.quote.updateMany({
        where: {
          rfqId: params.id,
          id: { not: params.quoteId },
          status: "PENDING",
        },
        data: { status: "REJECTED" },
      }),
    ])

    return NextResponse.json({
      success: true,
      paymentReference,
      redirectUrl: paystackResponse.data.authorization_url,
      accessCode: paystackResponse.data.access_code,
      quote,
    })
  } catch (error) {
    console.error("[RFQ Quote Accept] Error:", error)
    return NextResponse.json({ error: "Failed to accept quote" }, { status: 500 })
  }
}
