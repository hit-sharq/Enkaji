import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { prisma } from "@/lib/db"

export const dynamic = 'force-dynamic'

/**
 * GET /api/seller/analytics
 * Get seller analytics data (orders, revenue, etc.)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Ensure user is a seller
    if (user.role !== "SELLER" && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
      const requestedTimeframe = searchParams.get("timeframe") || "month"
      const timeframe = ["week", "month", "year"].includes(requestedTimeframe)
        ? requestedTimeframe
        : "month"

    const now = new Date()
      let startDate: Date
    switch (timeframe) {
      case "week":
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case "year":
        startDate = new Date(now.getFullYear(), 0, 1)
        break
      default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    }

      const sellerOrdersWhere = {
        items: { some: { product: { sellerId: user.id } } },
        createdAt: { gte: startDate },
      }
      const sellerItemsWhere = {
        product: { sellerId: user.id },
        order: { createdAt: { gte: startDate } },
      }
      const [revenue, orderCount, ordersByStatus] = await Promise.all([
        prisma.orderItem.aggregate({
          where: sellerItemsWhere,
          _sum: { total: true },
        }),
        prisma.order.count({ where: sellerOrdersWhere }),
        prisma.order.groupBy({
          by: ["status"],
          where: sellerOrdersWhere,
          _count: { id: true },
        }),
      ])

      const totalRevenue = Number(revenue._sum.total || 0)
      const totalOrders = ordersByStatus.reduce((sum, item) => sum + item._count.id, 0)
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0
      const statusCounts = ordersByStatus.reduce<Record<string, number>>((acc, item) => {
        acc[item.status] = item._count.id
        return acc
      }, {})

      return NextResponse.json({
        analytics: {
          totalRevenue,
          orderCount,
          avgOrderValue,
          ordersByStatus: statusCounts,
          timeframe,
          startDate,
        },
      })
  } catch (error) {
    console.error("Error fetching seller analytics:", error)
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 })
  }
}
