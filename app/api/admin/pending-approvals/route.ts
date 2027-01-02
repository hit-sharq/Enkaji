import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }

    const [pendingProducts, pendingArtisans, unverifiedSellers, totalPendingProducts, totalPendingArtisans, totalUnverifiedSellers] = await Promise.all([
      db.product.findMany({
        where: { isActive: true, isShopApproved: false },
        select: {
          id: true, name: true, description: true, price: true,
          seller: { select: { id: true, firstName: true, lastName: true, email: true } },
          category: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.artisanProfile.findMany({
        where: { isApproved: false },
        select: {
          id: true, userId: true, bio: true, skills: true, experience: true, location: true,
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      db.sellerProfile.findMany({
        where: { isVerified: false },
        select: {
          id: true, userId: true, businessName: true, description: true, businessType: true,
          location: true, phone: true,
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
        orderBy: { verificationSubmittedAt: "desc" },
        take: 50,
      }),
      db.product.count({ where: { isActive: true, isShopApproved: false } }),
      db.artisanProfile.count({ where: { isApproved: false } }),
      db.sellerProfile.count({ where: { isVerified: false } }),
    ])

    return NextResponse.json({
      pendingProducts,
      pendingArtisans,
      unverifiedSellers,
      pendingPayouts: [],
      openDisputes: [],
      summary: {
        totalPendingProducts,
        totalPendingArtisans,
        totalUnverifiedSellers,
        totalPendingPayouts: 0,
        totalOpenDisputes: 0,
      },
    })
  } catch (error) {
    console.error("Failed to load pending approvals:", error)
    return NextResponse.json({ error: "Failed to load pending approvals" }, { status: 500 })
  }
}
