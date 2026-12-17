import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { paystackService } from "@/lib/paystack"
import { sendEmail, paymentCallbackEmail } from "@/lib/email"
import { appConfig } from "@/lib/app-config"

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get("x-paystack-signature")

    // Verify webhook signature
    if (!signature || !paystackService.verifyWebhookSignature(
      process.env.PAYSTACK_SECRET_KEY || '',
      body,
      signature
    )) {
      console.error("[Paystack Webhook] Invalid signature")
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 })
    }

    const event = JSON.parse(body)
    const eventType = event.event
    const data = event.data

    console.log(`[Paystack Webhook] Event: ${eventType}, Reference: ${data.reference}, Status: ${data.status}`)

    switch (eventType) {
      case 'charge.success':
        await handleChargeSuccess(data)
        break
      case 'charge.failed':
        await handleChargeFailed(data)
        break
      default:
        console.log(`[Paystack Webhook] Unhandled event: ${eventType}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error("[Paystack Webhook] Error:", error)
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 })
  }
}

async function handleChargeSuccess(data: any) {
  const reference = data.reference
  const amount = data.amount / 100 // Convert from kobo to main currency
  const currency = data.currency
  const customerEmail = data.customer.email
  const customerName = `${data.customer.first_name || ''} ${data.customer.last_name || ''}`.trim() || 'Customer'

  console.log(`[Paystack Webhook] Payment successful: ${reference}, Amount: ${amount} ${currency}`)

  // Find checkout session
  const checkoutSession = await prisma.checkoutSession.findFirst({
    where: { paymentReference: reference },
  })

  if (!checkoutSession) {
    console.warn(`[Paystack Webhook] No checkout session found for reference: ${reference}`)
    return
  }

  // Create order
  const order = await prisma.order.create({
    data: {
      orderNumber: reference,
      userId: checkoutSession.userId,
      subtotal: checkoutSession.subtotal,
      tax: checkoutSession.tax,
      shipping: checkoutSession.shipping,
      total: checkoutSession.total,
      shippingAddress: checkoutSession.shippingAddress as any,
      paymentMethod: 'PAYSTACK',
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
    }
  })

  // Deduct inventory and create order items
  const items = checkoutSession.items as any[]
  if (items && Array.isArray(items)) {
    for (const item of items) {
      const productId = item.productId || item.id
      const quantity = Number(item.quantity)

      await prisma.product.update({
        where: { id: productId },
        data: { inventory: { decrement: quantity } }
      })

      await prisma.orderItem.create({
        data: {
          orderId: order.id,
          productId,
          quantity,
          price: Number(item.price),
          total: Number(item.price) * quantity,
        }
      })
    }
  }

  // Clear cart
  await prisma.cartItem.deleteMany({
    where: { userId: checkoutSession.userId }
  })

  // Delete checkout session
  await prisma.checkoutSession.delete({
    where: { id: checkoutSession.id }
  })

  // Send confirmation email
  await sendEmail(
    customerEmail,
    `Payment Successful — Order ${order.orderNumber}`,
    paymentCallbackEmail(customerName, order.orderNumber, Number(order.total), 'completed', 'Paystack')
  )

  console.log(`[Paystack Webhook] Order ${order.orderNumber} created and payment confirmed`)
}

async function handleChargeFailed(data: any) {
  const reference = data.reference
  const customerEmail = data.customer.email
  const customerName = `${data.customer.first_name || ''} ${data.customer.last_name || ''}`.trim() || 'Customer'

  console.log(`[Paystack Webhook] Payment failed: ${reference}`)

  const checkoutSession = await prisma.checkoutSession.findFirst({
    where: { paymentReference: reference },
  })

  if (checkoutSession) {
    await sendEmail(
      customerEmail,
      `Payment Failed — Order ${checkoutSession.paymentReference}`,
      paymentCallbackEmail(customerName, checkoutSession.paymentReference!, Number(checkoutSession.total), 'failed', 'Paystack')
    )

    console.log(`[Paystack Webhook] Payment failed for checkout session ${checkoutSession.id}`)
  } else {
    console.warn(`[Paystack Webhook] No checkout session found for reference: ${reference}`)
  }
}