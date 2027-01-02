import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getCurrentUser, isAdmin } from "@/lib/auth"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  const { action, reason } = await request.json()
  if (!["approve", "reject", "flag"].includes(action)) return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 })

  const data = action === "approve"
    ? { isVerified: true, isFlagged: false }
    : action === "reject"
      ? { isVerified: false, isFlagged: false }
      : { isFlagged: true }
  const review = await db.review.update({ where: { id: params.id }, data })
  await db.reviewModeration.create({
    data: { reviewId: params.id, action, reason: reason || null, moderatedBy: user.id },
  })
  return NextResponse.json({ review })
}
