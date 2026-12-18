import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { paystackService } from "@/lib/paystack"
import { prisma } from "@/lib/db"
import { settlePaystackCheckout } from "@/lib/paystack-checkout"

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const reference = new URL(request.url).searchParams.get("reference")
    if (!reference || !/^[A-Za-z0-9_-]{8,100}$/.test(reference)) {
      return NextResponse.json({ error: "A valid payment reference is required" }, { status: 400 })
    }

    const session = await prisma.checkoutSession.findFirst({
      where: { paymentReference: reference, userId: user.id },
      select: { id: true },
    })
    const existingOrder = await prisma.order.findFirst({
      where: { orderNumber: reference, userId: user.id },
      select: { id: true, orderNumber: true, paymentStatus: true },
    })
    if (!session && !existingOrder) {
      return NextResponse.json({ error: "Payment reference not found" }, { status: 404 })
    }

    const result = await paystackService.verifyTransaction(reference)
    const transaction = result.data
    if (transaction.reference !== reference) {
      return NextResponse.json({ error: "Payment reference verification failed" }, { status: 409 })
    }

    let orderId = existingOrder?.id
    if (transaction.status === "success") {
      if (session) {
        const order = await settlePaystackCheckout(transaction)
        orderId = order.id
      } else if (existingOrder?.paymentStatus !== "PAID") {
        const expectedAmount = await prisma.order.findUnique({
          where: { id: existingOrder!.id },
          select: { total: true },
        })
        if (
          !expectedAmount ||
          transaction.amount !== Math.round(Number(expectedAmount.total) * 100) ||
          transaction.currency !== "KES"
        ) {
          return NextResponse.json({ error: "Verified payment does not match this order" }, { status: 409 })
        }
        await prisma.order.update({
          where: { id: existingOrder!.id },
          data: { paymentStatus: "PAID", status: "CONFIRMED", paymentMethod: "PAYSTACK" },
        })
      }
    }

    return NextResponse.json({
      success: true,
      verified: transaction.status === "success",
      orderId,
      payment: {
        reference: transaction.reference,
        amount: transaction.amount / 100,
        currency: transaction.currency,
        status: transaction.status,
        paidAt: transaction.paid_at,
        customer: {
          email: transaction.customer.email,
          firstName: transaction.customer.first_name,
          lastName: transaction.customer.last_name,
          phone: transaction.customer.phone,
        },
        channel: transaction.channel,
        fees: transaction.fees,
        metadata: transaction.metadata,
      },
    })
  } catch (error) {
    console.error("[Paystack Verify] Error:", error)
    return NextResponse.json({ success: false, error: "We couldn't verify the payment. Please try again." }, { status: 502 })
  }
}
