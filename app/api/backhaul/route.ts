import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = 'force-dynamic'

// GET - List active backhaul listings
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const originCounty = searchParams.get("originCounty")
    const destinationCounty = searchParams.get("destinationCounty")

    const where: any = {
      status: "ACTIVE",
      departureDate: { gt: new Date() },
    }
    if (originCounty) where.originCounty = originCounty
    if (destinationCounty) where.destinationCounty = destinationCounty

    const listings = await prisma.backhaulListing.findMany({
      where,
      include: {
        transporter: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { departureDate: "asc" },
      take: 50,
    })

    return NextResponse.json({ listings })
  } catch (error) {
    console.error("[Backhaul List] Error:", error)
    return NextResponse.json({ error: "Failed to fetch backhaul listings" }, { status: 500 })
  }
}

// POST - Transporter creates a backhaul listing
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { originCounty, destinationCounty, departureDate, capacityTons, availableSpace, discountedRate, contactPhone, notes } = body

    if (!originCounty || !destinationCounty || !departureDate || !capacityTons || !discountedRate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const listing = await prisma.backhaulListing.create({
      data: {
        transporterId: user.id,
        originCounty,
        destinationCounty,
        departureDate: new Date(departureDate),
        capacityTons: Number(capacityTons),
        availableSpace: availableSpace ? Number(availableSpace) : Number(capacityTons),
        discountedRate: Number(discountedRate),
        contactPhone: contactPhone || null,
        notes: notes || null,
        status: "ACTIVE",
      },
    })

    return NextResponse.json({ success: true, listing })
  } catch (error) {
    console.error("[Backhaul Create] Error:", error)
    return NextResponse.json({ error: "Failed to create backhaul listing" }, { status: 500 })
  }
}
