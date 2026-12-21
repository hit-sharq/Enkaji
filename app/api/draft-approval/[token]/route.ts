import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const draft = await prisma.draftApprovalOrder.findFirst({
      where: {
        token: params.token,
        OR: [{ buyerId: user.id }, { status: "PENDING" }],
      },
      include: {
        buyer: { select: { firstName: true, lastName: true, email: true } },
      },
    })

    if (!draft) {
      return NextResponse.json({ error: "Draft approval not found" }, { status: 404 })
    }

    return NextResponse.json({ draft })
  } catch (error) {
    console.error("[Draft Approval Get] Error:", error)
    return NextResponse.json({ error: "Failed to fetch draft" }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { action, approverNotes } = body // action: 'APPROVE' | 'REJECT'

    const draft = await prisma.draftApprovalOrder.findFirst({
      where: {
        token: params.token,
        buyerId: user.id,
        status: "PENDING",
      },
    })

    if (!draft) {
      return NextResponse.json({ error: "Draft not found or not pending" }, { status: 404 })
    }

    const newStatus = action === "APPROVE" ? "APPROVED" : action === "REJECT" ? "REJECTED" : "EXPIRED"

    const updated = await prisma.draftApprovalOrder.update({
      where: { id: draft.id },
      data: {
        status: newStatus,
        ...(approverNotes && { items: { ...(draft.items as any), approverNotes } }),
      },
    })

    return NextResponse.json({ success: true, draft: updated })
  } catch (error) {
    console.error("[Draft Approval Patch] Error:", error)
    return NextResponse.json({ error: "Failed to update draft" }, { status: 500 })
  }
}
