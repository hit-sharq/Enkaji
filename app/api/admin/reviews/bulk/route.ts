import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getCurrentUser, isAdmin } from "@/lib/auth"

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  const { reviewIds, action, reason } = await request.json()
  if (!Array.isArray(reviewIds) || !reviewIds.length || !["approve", "reject", "flag"].includes(action)) {
    return NextResponse.json({ error: "Valid review ids and action are required" }, { status: 400 })
  }
  const data = action === "approve"
    ? { isVerified: true, isFlagged: false }
    : action === "reject"
      ? { isVerified: false, isFlagged: false }
      : { isFlagged: true }
  await db.review.updateMany({ where: { id: { in: reviewIds } }, data })
  await db.reviewModeration.createMany({
    data: reviewIds.map((reviewId: string) => ({ reviewId, action, reason: reason || null, moderatedBy: user.id })),
  })
  return NextResponse.json({ success: true, count: reviewIds.length })
}
