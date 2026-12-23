import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"
import { sendEmail, sellerVerifiedEmail } from "@/lib/email"
import { handleApiError } from "@/lib/errors"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const isCurrentUserAdmin = await isAdmin()
    if (!isCurrentUserAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 })

    const body = await request.json()
    const { verified, notes } = body
    const sellerId = params.id

    if (typeof verified !== "boolean") {
      return NextResponse.json({ error: "Invalid verification status" }, { status: 400 })
    }

    const updatedSeller = await db.sellerProfile.update({
      where: { userId: sellerId },
      data: {
        isVerified: verified,
        verificationStatus: verified ? "approved" : "rejected",
        verificationNotes: notes || null,
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    })

    if (verified) {
      const sellerName = `${updatedSeller.user.firstName || ""} ${updatedSeller.user.lastName || ""}`.trim() || "Seller"
      try {
        await sendEmail(
          updatedSeller.user.email,
          `Your Seller Account Has Been Verified — ${updatedSeller.businessName}`,
          sellerVerifiedEmail(sellerName, updatedSeller.businessName)
        )
      } catch (emailError) {
        console.error("Verification email failed:", emailError)
      }
    }

    return NextResponse.json({
      message: `Seller ${verified ? "verified" : "rejected"} successfully`,
      seller: updatedSeller,
    })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  return POST(request, { params })
}
