import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search")?.trim()
  const status = searchParams.get("status")
  const paymentStatus = searchParams.get("paymentStatus")
  const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10)
  const requestedLimit = Number.parseInt(searchParams.get("limit") || "50", 10)
  const page = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1
  const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50
  const where: any = {}
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: "insensitive" } },
      { user: { email: { contains: search, mode: "insensitive" } } },
      { user: { firstName: { contains: search, mode: "insensitive" } } },
      { user: { lastName: { contains: search, mode: "insensitive" } } },
    ]
  }
  if (status && status !== "all") where.status = status
  if (paymentStatus && paymentStatus !== "all") where.paymentStatus = paymentStatus

  const [orders, total] = await Promise.all([
    db.order.findMany({
      where,
      select: {
        id: true, orderNumber: true, status: true, paymentStatus: true, total: true, createdAt: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        items: { select: { id: true, product: { select: { id: true, name: true, images: true } } } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.order.count({ where }),
  ])
  return NextResponse.json({ orders, total, page, limit })
}
