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
  { params }: { params: { token: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const draft = await prisma.draftApprovalOrder.findFirst({
      where: {
        token: params.token,
        buyerId: user.id,
        status: "APPROVED",
      },
    })

    if (!draft) {
      return NextResponse.json({ error: "Draft not found or not approved" }, { status: 404 })
    }

    const items = draft.items as any[]
    const totalAmount = Number(draft.totalAmount)

    // Collect unique payees from items
    const payeeIds = [...new Set(items.map((i) => i.sellerId || i.providerId))]
    const sellerProfiles = await prisma.sellerProfile.findMany({
      where: { userId: { in: payeeIds } },
      select: {
        userId: true,
        paystackSubaccountCode: true,
        subaccountVerified: true,
        platformCommissionPercent: true,
      },
    })

    const sellerProfileMap = new Map(sellerProfiles.map((p) => [p.userId, p]))

    // Build splits
    const sellerSplits = new Map<string, { subaccountCode: string; itemSubtotal: number; commissionPercent: number }>()
    for (const item of items) {
      const payeeId = item.sellerId || item.providerId
      const existing = sellerSplits.get(payeeId) || {
        subaccountCode: sellerProfileMap.get(payeeId)!.paystackSubaccountCode!,
        itemSubtotal: 0,
        commissionPercent: sellerProfileMap.get(payeeId)!.platformCommissionPercent ?? 5,
      }
      existing.itemSubtotal += Number(item.price) * Number(item.quantity)
      sellerSplits.set(payeeId, existing)
    }

    const paymentReference = generateTransactionReference()
    const callbackUrl = new URL("/checkout/success", appConfig.APP_URL)
    callbackUrl.searchParams.set("reference", paymentReference)

    const split = Array.from(sellerSplits.values()).map((s) => {
      const sellerShareOfSubtotal = s.itemSubtotal / totalAmount
      const sellerNetPercent = 100 - s.commissionPercent
      return {
        subaccount: s.subaccountCode,
        share: Math.round(sellerShareOfSubtotal * sellerNetPercent * 100) / 100,
      }
    })

    const paystackResponse = await paystackService.initializeTransaction({
      email: user.email,
      amount: Math.round(totalAmount * 100),
      currency: "KES",
      reference: paymentReference,
      callback_url: callbackUrl.toString(),
      split,
      bearer: "account",
      metadata: {
        orderReference: paymentReference,
        customerEmail: user.email,
        draftApprovalId: draft.id,
        currency: "KES",
        total: totalAmount,
        sellerSplits: Array.from(sellerSplits.entries()).map(([id, s]) => ({ sellerId: id, ...s })),
      },
    })

    if (!paystackResponse.data.authorization_url) {
      throw new Error("Failed to get payment redirect URL")
    }

    // Create checkout session
    await prisma.checkoutSession.create({
      data: {
        userId: user.id,
        items,
        shippingAddress: {},
        subtotal: totalAmount,
        tax: 0,
        shipping: 0,
        total: totalAmount,
        shippingZone: "b2b",
        shippingOption: "b2b-approval",
        paymentReference,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    })

    // Mark draft as completed (linked to payment)
    await prisma.draftApprovalOrder.update({
      where: { id: draft.id },
      data: { status: "COMPLETED" },
    })

    return NextResponse.json({
      success: true,
      paymentReference,
      redirectUrl: paystackResponse.data.authorization_url,
      accessCode: paystackResponse.data.access_code,
    })
  } catch (error) {
    console.error("[Draft Approval Pay] Error:", error)
    return NextResponse.json({ error: "Failed to initiate payment" }, { status: 500 })
  }
}
