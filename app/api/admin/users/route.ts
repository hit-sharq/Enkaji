import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search")?.trim()
  const role = searchParams.get("role")
  const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10)
  const requestedLimit = Number.parseInt(searchParams.get("limit") || "50", 10)
  const page = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1
  const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50
  const where: any = {}
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
    ]
  }
  if (role && role !== "all") where.role = role

  const [users, total] = await Promise.all([
    db.user.findMany({
      where,
      select: {
        id: true, firstName: true, lastName: true, email: true,
        role: true, isActive: true, createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.user.count({ where }),
  ])
  return NextResponse.json({ users, total, page, limit })
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const { id, isActive } = await request.json()
  if (!id || typeof isActive !== "boolean") return NextResponse.json({ error: "Valid id and isActive are required" }, { status: 400 })
  const user = await db.user.update({ where: { id }, data: { isActive } })
  return NextResponse.json({ user })
}
