import { prisma } from "@/lib/db"
import { paystackService } from "@/lib/paystack"
import { paymentCallbackEmail, sendEmail } from "@/lib/email"
import type { PaystackTransactionVerify } from "@/lib/paystack"

type VerifiedTransaction = PaystackTransactionVerify["data"]

export async function settlePaystackCheckout(transaction: VerifiedTransaction) {
  if (transaction.status !== "success" || !transaction.reference) {
    throw new Error("Transaction is not successful")
  }

  const existingOrder = await prisma.order.findUnique({
    where: { orderNumber: transaction.reference },
    select: { id: true, orderNumber: true },
  })
  if (existingOrder) return { ...existingOrder, created: false }

  const checkoutSession = await prisma.checkoutSession.findUnique({
    where: { paymentReference: transaction.reference },
  })
  if (!checkoutSession) throw new Error("Checkout session not found")

  const expectedAmount = Math.round(Number(checkoutSession.total) * 100)
  if (transaction.amount !== expectedAmount || transaction.currency !== "KES") {
    throw new Error("Verified payment amount or currency does not match checkout")
  }

  const savedAddress = checkoutSession.shippingAddress as Record<string, unknown>
  const adjustment = savedAddress?.__checkoutAdjustment as
    | { couponCode?: string | null; discountAmount?: number; sellerSplits?: Array<{ itemSubtotal: number; commissionPercent: number }> }
    | undefined
  const shippingAddress = { ...savedAddress }
  delete shippingAddress.__checkoutAdjustment
  const items = checkoutSession.items as Array<{
    productId?: string
    serviceId?: string
    quantity: number
    price: number
    sellerId?: string
    providerId?: string
    type?: "GOOD" | "SERVICE"
  }>

  // Commission bookkeeping: platform never holds funds, but we record what was earned
  const platformCommission = adjustment?.sellerSplits?.reduce((acc, s) => {
    return acc + (s.itemSubtotal * (s.commissionPercent ?? 5) / 100)
  }, 0) ?? 0
  const sellerPayoutAmount = Math.max(0, Number(checkoutSession.total) - platformCommission)

  let settledOrder: { id: string; orderNumber: string; created: boolean }
  try {
    settledOrder = await prisma.$transaction(async (tx) => {
      const priorOrder = await tx.order.findUnique({
        where: { orderNumber: transaction.reference },
        select: { id: true, orderNumber: true },
      })
      if (priorOrder) return { ...priorOrder, created: false }

      const order = await tx.order.create({
        data: {
          orderNumber: transaction.reference,
          userId: checkoutSession.userId,
          subtotal: checkoutSession.subtotal,
          tax: checkoutSession.tax,
          shipping: checkoutSession.shipping,
          total: checkoutSession.total,
          shippingAddress: shippingAddress as any,
          paymentMethod: "PAYSTACK",
          status: "CONFIRMED",
          paymentStatus: "PAID",
          couponCode: adjustment?.couponCode || null,
          discountAmount: adjustment?.discountAmount || 0,
          platformCommission: Math.round(platformCommission * 100) / 100,
          sellerPayoutAmount: Math.round(sellerPayoutAmount * 100) / 100,
          deliveryOtp: Math.floor(1000 + Math.random() * 9000).toString(),
          sellerContactUnlocked: true,
        },
        select: { id: true, orderNumber: true, deliveryOtp: true },
      })

      for (const item of items) {
        if (item.type === "SERVICE") {
          // Create service booking instead of order item
          await tx.booking.create({
            data: {
              serviceId: item.serviceId!,
              providerId: item.providerId!,
              customerId: checkoutSession.userId,
              date: new Date(),
              timeSlot: "as scheduled",
              status: "CONFIRMED",
              duration: 60,
              customerName: "",
              customerPhone: "",
              price: item.price,
              total: item.price * item.quantity,
              paymentStatus: "PAID",
              paymentMethod: "PAYSTACK",
              confirmedAt: new Date(),
            },
          })
        } else {
          await tx.product.update({
            where: { id: item.productId! },
            data: { inventory: { decrement: item.quantity } },
          })
          await tx.orderItem.create({
            data: {
              orderId: order.id,
              productId: item.productId!,
              quantity: item.quantity,
              price: item.price,
              total: item.price * item.quantity,
            },
          })
        }
      }

      if (adjustment?.couponCode) {
        await tx.coupon.updateMany({
          where: { code: adjustment.couponCode },
          data: { usageCount: { increment: 1 } },
        })
      }

      await tx.cartItem.deleteMany({
        where: {
          userId: checkoutSession.userId,
          productId: {
            in: items
              .filter((item) => item.type !== "SERVICE")
              .map((item) => item.productId)
              .filter((id): id is string => !!id),
          },
        },
      })
      await tx.checkoutSession.delete({ where: { id: checkoutSession.id } })

      return { ...order, created: true }
    })
  } catch (error) {
    const racedOrder = await prisma.order.findUnique({
      where: { orderNumber: transaction.reference },
      select: { id: true, orderNumber: true },
    })
    if (racedOrder) return { ...racedOrder, created: false }
    throw error
  }

  if (settledOrder.created) {
    const order = await prisma.order.findUnique({
      where: { id: settledOrder.id },
      include: { user: true },
    })
    if (order) {
      const customerName = `${order.user.firstName || ""} ${order.user.lastName || ""}`.trim() || "Customer"
      try {
        await sendEmail(
          order.user.email,
          `Payment Successful — Order ${order.orderNumber}`,
          paymentCallbackEmail(customerName, order.orderNumber, Number(order.total), "completed", "Paystack"),
        )
      } catch (emailError) {
        console.error("[Paystack] Order confirmed; notification email failed:", emailError)
      }
    }
  }

  return settledOrder
}

export async function verifyPaystackCheckout(reference: string, userId: string) {
  const existingOrder = await prisma.order.findFirst({
    where: { orderNumber: reference, userId },
    select: { id: true, orderNumber: true, paymentStatus: true },
  })
  if (existingOrder) {
    return {
      status: existingOrder.paymentStatus === "PAID" ? "completed" : "pending",
      orderId: existingOrder.id,
      orderNumber: existingOrder.orderNumber,
    } as const
  }

  const session = await prisma.checkoutSession.findFirst({
    where: { paymentReference: reference, userId },
    select: { id: true },
  })
  if (!session) throw new Error("Checkout reference not found")

  const result = await paystackService.verifyTransaction(reference)
  if (!result.data || result.data.reference !== reference) {
    throw new Error("Payment reference could not be verified")
  }

  if (result.data.status !== "success") {
    return { status: result.data.status === "failed" ? "failed" : "pending" } as const
  }

  const order = await settlePaystackCheckout(result.data)
  return { status: "completed", orderId: order.id, orderNumber: order.orderNumber } as const
}
