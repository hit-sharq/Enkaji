import { NextResponse } from "next/server"
import { isAdmin } from "@/lib/auth"

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  return NextResponse.json({ pendingTotal: 0, approvedTotal: 0, total: 0 })
}
