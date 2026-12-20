export const dynamic = 'force-dynamic'

import { NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { isUserAdmin } from "@/lib/auth"
import { prisma } from "@/lib/db"

export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  if (!(await isUserAdmin(userId))) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  // Test DB connection first
  try {
    await prisma.$connect()
    console.log('DB connected successfully')
  } catch (dbError) {
    console.error('DB connection failed:', dbError)
    return NextResponse.json({ error: 'Database connection failed - check DATABASE_URL' }, { status: 500 })
  }

  try {
    const stats = {
      totalUsers: 0,
      activeSellers: 0,
      totalProducts: 0,
      totalOrders: 0,
      totalRevenue: 0,
      pendingApprovals: 0,
    }

    // Safe query wrapper
    const safeCount = async (query: any) => {
      try {
        return await query
      } catch (e) {
        console.error('Query failed:', e as Error)
        return 0
      }
    }

    const [totalUsers, totalProducts, totalOrders, pendingProducts] = await Promise.all([
      safeCount(prisma.user.count()),
      safeCount(prisma.product.count()),
      safeCount(prisma.order.count()),
      safeCount(prisma.product.count({ where: { isShopApproved: false, isActive: true } })),
    ])

    stats.totalUsers = totalUsers
    stats.totalProducts = totalProducts
    stats.totalOrders = totalOrders
    stats.pendingApprovals = pendingProducts

    // Safe revenue calc — ONLY count orders with paymentStatus = PAID
    try {
      const revenueResult = await prisma.order.aggregate({
        _sum: { total: true },
        where: { paymentStatus: "PAID" }
      })
      stats.totalRevenue = Number(revenueResult._sum.total || 0)
    } catch (revenueError) {
      console.error('Revenue query failed:', revenueError as Error)
      stats.totalRevenue = 0
    }

    // Safe active sellers
    try {
      stats.activeSellers = await prisma.user.count({
        where: {
          role: "SELLER",
          sellerProfile: {
            is: {
              isVerified: true
            }
          }
        }
      })
    } catch (sellerError) {
      console.error('Active sellers query failed:', sellerError as Error)
      stats.activeSellers = 0
    }

    console.log('Stats generated:', stats)
    return NextResponse.json(stats)
  } catch (error) {
    console.error('Admin stats error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch stats',
    }, { status: 500 })
  } finally {
    await prisma.$disconnect()
  }
}
