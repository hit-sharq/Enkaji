import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"
import { sendEmail, sellerVerifiedEmail } from "@/lib/email"

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }
    const body = await request.json()
    if (typeof body.verified !== "boolean") {
      return NextResponse.json({ error: "Invalid verification status" }, { status: 400 })
    }

    const seller = await db.sellerProfile.update({
      where: { userId: params.id },
      data: {
        isVerified: body.verified,
        verificationStatus: body.verified ? "approved" : "rejected",
        verificationNotes: body.notes || body.reason || null,
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    })

    if (body.verified) {
      const name = `${seller.user.firstName || ""} ${seller.user.lastName || ""}`.trim() || "Seller"
      try {
        await sendEmail(
          seller.user.email,
          `Your Seller Account Has Been Verified - ${seller.businessName}`,
          sellerVerifiedEmail(name, seller.businessName),
        )
      } catch (error) {
        console.error("Seller verification email failed:", error)
      }
    }
    return NextResponse.json({ message: `Seller ${body.verified ? "verified" : "rejected"} successfully`, seller })
  } catch (error) {
    console.error("Failed to update seller verification:", error)
    return NextResponse.json({ error: "Failed to update seller verification" }, { status: 500 })
  }
}
