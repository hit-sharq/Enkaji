import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = 'force-dynamic'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const deal = await prisma.groupDeal.findUnique({
      where: { id: params.id },
    })

    if (!deal) {
      return NextResponse.json({ error: "Group deal not found" }, { status: 404 })
    }

    if (deal.status !== "ACTIVE") {
      return NextResponse.json({ error: "Group deal is not active" }, { status: 400 })
    }

    if (new Date(deal.expiresAt) < new Date()) {
      return NextResponse.json({ error: "Group deal has expired" }, { status: 400 })
    }

    const body = await request.json()
    const { quantity } = body

    if (!quantity || Number(quantity) < 1) {
      return NextResponse.json({ error: "Valid quantity required" }, { status: 400 })
    }

    // Check for existing pending commitment
    const existing = await prisma.groupCommitment.findFirst({
      where: {
        groupDealId: params.id,
        buyerId: user.id,
        status: { in: ["PENDING", "CHECKOUT"] },
      },
    })

    if (existing) {
      return NextResponse.json({ error: "You already have an active commitment for this deal" }, { status: 400 })
    }

    const commitment = await prisma.groupCommitment.create({
      data: {
        groupDealId: params.id,
        buyerId: user.id,
        quantity: Number(quantity),
        status: "PENDING",
      },
    })

    // Update current quantity
    await prisma.groupDeal.update({
      where: { id: params.id },
      data: {
        currentQuantity: deal.currentQuantity + Number(quantity),
      },
    })

    return NextResponse.json({ success: true, commitment })
  } catch (error) {
    console.error("[Group Commitment] Error:", error)
    return NextResponse.json({ error: "Failed to create commitment" }, { status: 500 })
  }
}
