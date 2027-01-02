import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const { searchParams } = new URL(request.url)
  const status = searchParams.get("status")
  const rating = searchParams.get("rating")
  const search = searchParams.get("search")?.trim()
  const limit = Math.min(Math.max(Number.parseInt(searchParams.get("limit") || "50"), 1), 100)
  const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10)
  const page = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1
  const where: any = {}
  if (status === "approved") where.isVerified = true
  if (status === "pending") where.isVerified = false
  if (status === "flagged") where.isFlagged = true
  if (rating && rating !== "all") where.rating = Number.parseInt(rating)
  if (search) where.OR = [{ title: { contains: search, mode: "insensitive" } }, { comment: { contains: search, mode: "insensitive" } }]

  const [reviews, totalReviews, pendingReviews, flaggedReviews] = await Promise.all([
    db.review.findMany({
      where,
      select: {
        id: true, rating: true, title: true, comment: true, images: true,
        isVerified: true, isFlagged: true, createdAt: true, updatedAt: true,
        user: { select: { firstName: true, lastName: true, email: true, imageUrl: true } },
        product: { select: { id: true, name: true, images: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.review.count(),
    db.review.count({ where: { isVerified: false } }),
    db.review.count({ where: { isFlagged: true } }),
  ])
  const aggregate = await db.review.aggregate({ _avg: { rating: true } })
  return NextResponse.json({
    reviews,
    stats: {
      totalReviews,
      pendingReviews,
      flaggedReviews,
      averageRating: aggregate._avg.rating || 0,
      ratingDistribution: {},
      recentReviews: reviews.length,
    },
  })
}
