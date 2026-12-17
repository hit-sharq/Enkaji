import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { paystackService } from "@/lib/paystack"

// ============================================================================
// GET /api/paystack/verify?reference=xxx
// Verify a Paystack transaction
// ============================================================================

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const reference = searchParams.get("reference")

    if (!reference) {
      return NextResponse.json({ error: "Payment reference is required" }, { status: 400 })
    }

    // Verify with Paystack
    const result = await paystackService.verifyTransaction(reference)

    const isSuccessful = result.data.status === 'success'

    return NextResponse.json({
      success: true,
      verified: isSuccessful,
      payment: {
        reference: result.data.reference,
        amount: result.data.amount / 100, // Convert from kobo to main currency
        currency: result.data.currency,
        status: result.data.status,
        paidAt: result.data.paid_at,
        customer: {
          email: result.data.customer.email,
          firstName: result.data.customer.first_name,
          lastName: result.data.customer.last_name,
          phone: result.data.customer.phone,
        },
        channel: result.data.channel,
        fees: result.data.fees,
        metadata: result.data.metadata,
      },
    })

  } catch (error) {
    console.error("[Paystack Verify] Error:", error)
    return NextResponse.json({
      success: false,
      error: "We couldn't verify the payment. Please try again.",
    }, { status: 500 })
  }
}
