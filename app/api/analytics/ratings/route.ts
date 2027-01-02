export const dynamic = 'force-dynamic'

import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { isUserAdmin } from "@/lib/auth"

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const isAdmin = await isUserAdmin(userId)
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const requestedTimeRange = searchParams.get("timeRange") || "30d"
    const timeRange = ["7d", "30d", "90d", "1y", "all"].includes(requestedTimeRange)
      ? requestedTimeRange
      : "30d"
    const categoryId = searchParams.get("categoryId")

    // Calculate date range
    const now = new Date()
    let startDate: Date

    switch (timeRange) {
      case "7d":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case "30d":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        break
      case "90d":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        break
      case "1y":
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)
        break
      default:
        startDate = new Date(0)
    }

    const where: any = {
      isVerified: true,
      isFlagged: false,
      createdAt: timeRange !== "all" ? { gte: startDate } : undefined,
    }

    if (categoryId) {
      where.product = { categoryId }
    }

    // Get overview stats
    const [totalReviews, avgRating, ratingDistribution] = await Promise.all([
      db.review.count({ where }),
      db.review.aggregate({ where, _avg: { rating: true } }),
      db.review.groupBy({
        by: ["rating"],
        where,
        _count: { rating: true },
      }),
    ])

    // Get previous period for trend calculation
    const prevStartDate = new Date(startDate.getTime() - (now.getTime() - startDate.getTime()))
    const prevAvgRating = await db.review.aggregate({
      where: {
        ...where,
        createdAt: { gte: prevStartDate, lt: startDate },
      },
      _avg: { rating: true },
    })

    const currentAvg = avgRating._avg.rating || 0
    const prevAvg = prevAvgRating._avg.rating || 0
    const trendPercentage = prevAvg > 0 ? ((currentAvg - prevAvg) / prevAvg) * 100 : 0
    const recentTrend = trendPercentage > 1 ? "up" : trendPercentage < -1 ? "down" : "stable"

    // Get daily trends (last 30 days)
    const dailyTrends = await db.$queryRaw`
      SELECT 
        DATE(created_at) as date,
        AVG(rating::numeric) as average_rating,
        COUNT(*) as review_count
      FROM reviews 
      WHERE created_at >= ${new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)}
        AND is_verified = true 
        AND is_flagged = false
      GROUP BY DATE(created_at)
      ORDER BY date DESC
      LIMIT 30
    `

    // Get monthly trends (last 12 months)
    const monthlyTrends = await db.$queryRaw`
      SELECT 
        TO_CHAR(created_at, 'YYYY-MM') as month,
        AVG(rating::numeric) as average_rating,
        COUNT(*) as review_count
      FROM reviews 
      WHERE created_at >= ${new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000)}
        AND is_verified = true 
        AND is_flagged = false
      GROUP BY TO_CHAR(created_at, 'YYYY-MM')
      ORDER BY month DESC
      LIMIT 12
    `

    const productRatingGroups = await db.review.groupBy({
      by: ["productId", "rating"],
      where,
      _count: { rating: true },
    })
    const reviewedProductIds = [...new Set(productRatingGroups.map((group) => group.productId))]
    const [reviewedProducts, categories] = await Promise.all([
      reviewedProductIds.length
        ? db.product.findMany({
            where: { id: { in: reviewedProductIds } },
            select: { id: true, name: true, images: true, categoryId: true, sellerId: true },
          })
        : Promise.resolve([]),
      db.category.findMany({ select: { id: true, name: true } }),
    ])
    const productById = new Map(reviewedProducts.map((product) => [product.id, product]))
    const productAggregates = new Map<string, { count: number; ratingSum: number; distribution: Record<number, number> }>()
    const categoryAggregates = new Map<string, { count: number; ratingSum: number; distribution: Record<number, number> }>()
    const sellerAggregates = new Map<string, { count: number; ratingSum: number }>()

    for (const group of productRatingGroups) {
      const count = group._count.rating
      const product = productById.get(group.productId)
      if (!product) continue

      const productAggregate = productAggregates.get(product.id) || { count: 0, ratingSum: 0, distribution: {} }
      productAggregate.count += count
      productAggregate.ratingSum += group.rating * count
      productAggregate.distribution[group.rating] = (productAggregate.distribution[group.rating] || 0) + count
      productAggregates.set(product.id, productAggregate)

      const categoryAggregate = categoryAggregates.get(product.categoryId) || { count: 0, ratingSum: 0, distribution: {} }
      categoryAggregate.count += count
      categoryAggregate.ratingSum += group.rating * count
      categoryAggregate.distribution[group.rating] = (categoryAggregate.distribution[group.rating] || 0) + count
      categoryAggregates.set(product.categoryId, categoryAggregate)

      const sellerAggregate = sellerAggregates.get(product.sellerId) || { count: 0, ratingSum: 0 }
      sellerAggregate.count += count
      sellerAggregate.ratingSum += group.rating * count
      sellerAggregates.set(product.sellerId, sellerAggregate)
    }

    const categoryById = new Map(categories.map((category) => [category.id, category.name]))
    const categoryStats = [...categoryAggregates.entries()].map(([categoryId, aggregate]) => ({
      categoryId,
      categoryName: categoryById.get(categoryId) || "Uncategorized",
      averageRating: aggregate.ratingSum / aggregate.count,
      reviewCount: aggregate.count,
      ratingDistribution: aggregate.distribution,
    }))

    const productStats = [...productAggregates.entries()]
      .map(([productId, aggregate]) => {
        const product = productById.get(productId)!
        return {
          productId,
          productName: product.name,
          averageRating: aggregate.ratingSum / aggregate.count,
          reviewCount: aggregate.count,
          images: product.images,
        }
      })
      .sort((a, b) => b.averageRating - a.averageRating)
      .slice(0, 10)

    const topSellerAggregates = [...sellerAggregates.entries()]
      .sort(([, a], [, b]) => b.ratingSum / b.count - a.ratingSum / a.count)
      .slice(0, 10)
    const topSellerIds = topSellerAggregates.map(([sellerId]) => sellerId)
    const topSellers = topSellerIds.length
      ? await db.user.findMany({
          where: { id: { in: topSellerIds }, role: "SELLER" },
          select: { id: true, firstName: true, lastName: true, _count: { select: { products: true } } },
        })
      : []
    const sellerById = new Map(topSellers.map((seller) => [seller.id, seller]))
    const sellerStats = topSellerAggregates.flatMap(([sellerId, aggregate]) => {
      const seller = sellerById.get(sellerId)
      if (!seller) return []
      return [{
        sellerId,
        sellerName: `${seller.firstName || ""} ${seller.lastName || ""}`.trim(),
        averageRating: aggregate.ratingSum / aggregate.count,
        reviewCount: aggregate.count,
        totalProducts: seller._count.products,
      }]
    })

    const analytics = {
      overview: {
        totalReviews,
        averageRating: currentAvg,
        ratingDistribution: ratingDistribution.reduce(
          (acc, item) => {
            acc[item.rating] = item._count.rating
            return acc
          },
          {} as Record<number, number>,
        ),
        recentTrend,
        trendPercentage,
      },
      trends: {
        daily: dailyTrends,
        monthly: monthlyTrends,
      },
      categories: categoryStats,
      topProducts: productStats,
      topSellers: sellerStats,
    }

    return NextResponse.json(analytics)
  } catch (error) {
    console.error("Error fetching rating analytics:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
