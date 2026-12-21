import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = 'force-dynamic'

// POST - Seller submits a quote for an RFQ
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const rfq = await prisma.rFQ.findUnique({
      where: { id: params.id },
    })

    if (!rfq) {
      return NextResponse.json({ error: "RFQ not found" }, { status: 404 })
    }

    if (rfq.status !== "OPEN") {
      return NextResponse.json({ error: "RFQ is not open for quotes" }, { status: 400 })
    }

    const body = await request.json()
    const { price, quantity, leadTime, notes, expiresAt } = body

    if (!price || !quantity) {
      return NextResponse.json({ error: "Price and quantity are required" }, { status: 400 })
    }

    // Check if seller already has a pending quote for this RFQ
    const existingQuote = await prisma.quote.findFirst({
      where: {
        rfqId: params.id,
        sellerId: user.id,
        status: "PENDING",
      },
    })

    if (existingQuote) {
      return NextResponse.json({ error: "You already have an active quote for this RFQ" }, { status: 400 })
    }

    const quote = await prisma.quote.create({
      data: {
        rfqId: params.id,
        sellerId: user.id,
        price: Number(price),
        quantity: Number(quantity),
        leadTime: leadTime || null,
        notes: notes || null,
        status: "PENDING",
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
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
                isLocationVerified: true,
                etimsReady: true,
                kraPin: true,
              },
            },
          },
        },
      },
    })

    return NextResponse.json({ success: true, quote })
  } catch (error) {
    console.error("[RFQ Quote Create] Error:", error)
    return NextResponse.json({ error: "Failed to create quote" }, { status: 500 })
  }
}

// GET - List all quotes for an RFQ (side-by-side comparison)
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const rfq = await prisma.rFQ.findUnique({
      where: { id: params.id },
      include: {
        quotes: {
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
                    isLocationVerified: true,
                    etimsReady: true,
                    kraPin: true,
                    paystackSubaccountCode: true,
                    subaccountVerified: true,
                  },
                },
              },
            },
          },
          orderBy: { price: "asc" },
        },
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
      },
    })

    if (!rfq) {
      return NextResponse.json({ error: "RFQ not found" }, { status: 404 })
    }

    // Only RFQ buyer or sellers can see quotes
    const isBuyer = rfq.userId === user.id

    return NextResponse.json({ rfq, quotes: rfq.quotes, isBuyer })
  } catch (error) {
    console.error("[RFQ Quotes List] Error:", error)
    return NextResponse.json({ error: "Failed to fetch quotes" }, { status: 500 })
  }
}
