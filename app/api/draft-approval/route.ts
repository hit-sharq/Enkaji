import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import crypto from "crypto"

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { items, totalAmount, expiresInHours = 72 } = body

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Items are required" }, { status: 400 })
    }

    const token = crypto.randomBytes(16).toString("hex")
    const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000)

    const draft = await prisma.draftApprovalOrder.create({
      data: {
        token,
        buyerId: user.id,
        items,
        totalAmount: Number(totalAmount),
        status: "PENDING",
        expiresAt,
      },
    })

    const approvalUrl = `${process.env.NEXT_PUBLIC_APP_URL}/approve/${token}`

    return NextResponse.json({
      success: true,
      token,
      approvalUrl,
      expiresAt,
      draftId: draft.id,
    })
  } catch (error) {
    console.error("[Draft Approval] Error:", error)
    return NextResponse.json({ error: "Failed to create draft approval" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const drafts = await prisma.draftApprovalOrder.findMany({
      where: { buyerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 20,
    })

    return NextResponse.json({ drafts })
  } catch (error) {
    console.error("[Draft Approval List] Error:", error)
    return NextResponse.json({ error: "Failed to fetch drafts" }, { status: 500 })
  }
}
