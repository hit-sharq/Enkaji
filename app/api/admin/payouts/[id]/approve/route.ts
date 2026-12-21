export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { requireAdmin } from "@/lib/auth"
import { paystackService } from "@/lib/paystack"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin()

    const payoutRequestId = params.id
    const { approved, notes } = await request.json()

    const payoutRequest = await prisma.payoutRequest.findUnique({
      where: { id: payoutRequestId },
    })

    if (!payoutRequest) {
      return NextResponse.json({ error: "Payout request not found" }, { status: 404 })
    }

    const seller = await prisma.user.findUnique({
      where: { id: payoutRequest.sellerId },
    })

    if (approved) {
await prisma.$transaction(async (tx) => {
        // Update payout request
        await tx.payoutRequest.update({
          where: { id: payoutRequestId },
          data: {
            status: "APPROVED",
            adminNotes: notes,
            processedAt: new Date(),
          }
        })

        // Create seller payout
        const sellerPayout = await tx.sellerPayout.create({
          data: {
            sellerId: payoutRequest.sellerId,
            amount: Number(payoutRequest.amount) * 0.95,
            grossAmount: Number(payoutRequest.amount),
            platformFee: Number(payoutRequest.amount) * 0.05,
            processingFee: Number(payoutRequest.amount) * 0.01,
            status: "PROCESSING",
            method: "BANK_TRANSFER",
            recipientDetails: payoutRequest.recipientDetails as any,
          }
        })

        // Update with generated payout reference (fulfillment via bank transfer; Paystack transfers can be wired here)
        await tx.sellerPayout.update({
          where: { id: sellerPayout.id },
          data: {
            transactionId: `PAYOUT-${sellerPayout.id}`,
          }
        })
      })

      return NextResponse.json({ 
        success: true, 
        message: "Payout approved and queued for bank transfer fulfillment" 
      })
    } else {
      // Reject
      await prisma.payoutRequest.update({
        where: { id: payoutRequestId },
        data: {
          status: "REJECTED",
          adminNotes: notes || "Rejected by admin",
          processedAt: new Date()
        }
      })

      return NextResponse.json({ 
        success: true, 
        message: "Payout rejected" 
      })
    }
  } catch (error) {
    console.error('Payout approval error:', error)
    return NextResponse.json({ 
      error: 'Failed to process payout request',
    }, { status: 500 })
  }
}
