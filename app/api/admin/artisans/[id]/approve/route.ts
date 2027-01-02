import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin, getCurrentUser } from "@/lib/auth"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 })

  const body = await request.json()
  const approved = body.approved === true
  const artisan = await db.artisanProfile.update({
    where: { userId: params.id },
    data: { isApproved: approved },
  })
  await db.artisanApproval.create({
    data: { artisanId: artisan.id, approved, reason: body.reason || null, approvedBy: user.id },
  })
  return NextResponse.json({ artisan })
}
