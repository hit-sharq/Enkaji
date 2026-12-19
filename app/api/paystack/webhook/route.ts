import { NextRequest, NextResponse } from "next/server"
import { paystackService, paystackConfig } from "@/lib/paystack"
import { settlePaystackCheckout } from "@/lib/paystack-checkout"

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get("x-paystack-signature")

    if (!signature || !paystackService.verifyWebhookSignature(paystackConfig.secretKey, body, signature)) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    }

    const event = JSON.parse(body)
    if (event.event !== "charge.success") {
      return NextResponse.json({ received: true })
    }

    const transaction = event.data
    if (!transaction || transaction.status !== "success" || typeof transaction.reference !== "string") {
      return NextResponse.json({ error: "Invalid payment event" }, { status: 400 })
    }

    const settled = await settlePaystackCheckout(transaction)
    return NextResponse.json({ received: true, orderId: settled.id })
  } catch (error) {
    console.error("[Paystack Webhook] Processing failed:", error)
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}
