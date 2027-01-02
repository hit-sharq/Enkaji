import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

const roles = ["BUYER", "SELLER", "ARTISAN", "ADMIN", "MODERATOR", "SUPPORT_AGENT", "CONTENT_MANAGER", "FINANCE_MANAGER", "REGIONAL_MANAGER"]

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const { role } = await request.json()
  if (!roles.includes(role)) return NextResponse.json({ error: "Invalid role" }, { status: 400 })
  const user = await db.user.update({ where: { id: params.id }, data: { role } })
  return NextResponse.json({ user })
}
