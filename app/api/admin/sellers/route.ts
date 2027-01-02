import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 })
    }
    const sellers = await db.sellerProfile.findMany({
      where: { isVerified: false },
      select: {
        id: true, userId: true, businessName: true, businessType: true, description: true, location: true, phone: true,
        kraPin: true, businessRegistrationNumber: true, etimsPin: true,
        kraPinDocumentUrl: true, businessRegistrationDocumentUrl: true, cr12DocumentUrl: true,
        directorIdDocumentUrl: true, verificationStatus: true, verificationNotes: true, verificationSubmittedAt: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
      orderBy: { verificationSubmittedAt: "desc" },
      take: 50,
    })
    return NextResponse.json({ sellers })
  } catch (error) {
    console.error("Failed to list seller verifications:", error)
    return NextResponse.json({ error: "Failed to list sellers" }, { status: 500 })
  }
}
