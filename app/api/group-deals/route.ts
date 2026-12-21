import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = 'force-dynamic'

// GET - List active group deals
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const productId = searchParams.get("productId")
    const sellerId = searchParams.get("sellerId")
    const county = searchParams.get("county")

    const where: any = {
      status: "ACTIVE",
      expiresAt: { gt: new Date() },
    }
    if (productId) where.productId = productId
    if (sellerId) where.sellerId = sellerId
    if (county) where.county = county

    const deals = await prisma.groupDeal.findMany({
      where,
      include: {
        seller: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            sellerProfile: {
              select: {
                businessName: true,
                isBusinessVerified: true,
                paystackSubaccountCode: true,
                subaccountVerified: true,
              },
            },
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            images: true,
          },
        },
        _count: {
          select: { groupCommitments: { where: { status: "PENDING" } } },
        },
      },
      orderBy: { expiresAt: "asc" },
      take: 50,
    })

    return NextResponse.json({ deals })
  } catch (error) {
    console.error("[Group Deals List] Error:", error)
    return NextResponse.json({ error: "Failed to fetch group deals" }, { status: 500 })
  }
}

// POST - Seller creates a group deal
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { productId, title, description, targetQuantity, pricePerUnit, expiresAt, county } = body

    if (!productId || !title || !targetQuantity || !pricePerUnit || !expiresAt) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, sellerId: true },
    })

    if (!product || product.sellerId !== user.id) {
      return NextResponse.json({ error: "Product not found or unauthorized" }, { status: 404 })
    }

    const deal = await prisma.groupDeal.create({
      data: {
        sellerId: user.id,
        productId,
        title,
        description: description || null,
        targetQuantity: Number(targetQuantity),
        currentQuantity: 0,
        pricePerUnit: Number(pricePerUnit),
        expiresAt: new Date(expiresAt),
        county: county || null,
        status: "ACTIVE",
      },
    })

    return NextResponse.json({ success: true, deal })
  } catch (error) {
    console.error("[Group Deal Create] Error:", error)
    return NextResponse.json({ error: "Failed to create group deal" }, { status: 500 })
  }
}
