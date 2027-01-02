import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })

  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search")?.trim()
  const status = searchParams.get("status")
  const page = Math.max(Number.parseInt(searchParams.get("page") || "1"), 1)
  const limit = Math.min(Math.max(Number.parseInt(searchParams.get("limit") || "50"), 1), 100)

  const where: any = {}
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { sku: { contains: search, mode: "insensitive" } },
    ]
  }
  if (status === "active") where.isActive = true
  if (status === "inactive") where.isActive = false
  if (status === "pending") where.isShopApproved = false
  if (status === "featured") where.isFeatured = true

  const [products, total] = await Promise.all([
    db.product.findMany({
      where,
      include: {
        category: true,
        seller: { select: { id: true, firstName: true, lastName: true, email: true, sellerProfile: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.product.count({ where }),
  ])

  return NextResponse.json({ products, total, page, limit })
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })

  const { id, isActive, isFeatured, isShopApproved } = await request.json()
  if (!id) return NextResponse.json({ error: "Product id is required" }, { status: 400 })

  const product = await db.product.update({
    where: { id },
    data: {
      ...(typeof isActive === "boolean" && { isActive }),
      ...(typeof isFeatured === "boolean" && { isFeatured }),
      ...(typeof isShopApproved === "boolean" && { isShopApproved }),
    },
  })
  return NextResponse.json({ product })
}
