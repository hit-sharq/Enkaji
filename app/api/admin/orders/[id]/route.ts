import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const body = await request.json()
  const allowedStatus = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]
  const allowedPayment = ["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]
  const data: any = {}
  if (body.status && allowedStatus.includes(body.status)) data.status = body.status
  if (body.paymentStatus && allowedPayment.includes(body.paymentStatus)) data.paymentStatus = body.paymentStatus
  if (typeof body.trackingNumber === "string") data.trackingNumber = body.trackingNumber
  if (typeof body.paymentMethod === "string") data.paymentMethod = body.paymentMethod
  if (Object.keys(data).length === 0) return NextResponse.json({ error: "No valid changes provided" }, { status: 400 })
  const order = await db.order.update({ where: { id: params.id }, data })
  return NextResponse.json({ order })
}
