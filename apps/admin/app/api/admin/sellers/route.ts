import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"
import { handleApiError } from "@/lib/errors"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  try {
    const admin = await isAdmin()
    if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 })

    const sellers = await db.sellerProfile.findMany({
      where: { isVerified: false },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, role: true } },
      },
      orderBy: { verificationSubmittedAt: "desc" },
    })

    return NextResponse.json({ sellers })
  } catch (error) {
    return handleApiError(error)
  }
}
