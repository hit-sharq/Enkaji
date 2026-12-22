import { NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { handleApiError } from "@/lib/errors"

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const user = await db.user.findUnique({ where: { clerkId: userId } })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

    const sellerProfile = await db.sellerProfile.findUnique({ where: { userId: user.id } })
    if (!sellerProfile) return NextResponse.json({ error: "Seller profile not found" }, { status: 404 })

    const body = await req.json()
    const { kraPin, businessRegistrationNumber, etimsPin } = body

    const updated = await db.sellerProfile.update({
      where: { id: sellerProfile.id },
      data: {
        kraPin: kraPin || sellerProfile.kraPin,
        businessRegistrationNumber: businessRegistrationNumber || sellerProfile.businessRegistrationNumber,
        etimsPin: etimsPin || sellerProfile.etimsPin,
        verificationSubmittedAt: new Date(),
        verificationStatus: "pending",
      },
    })

    return NextResponse.json({ success: true, sellerProfile: updated })
  } catch (error) {
    return handleApiError(error)
  }
}

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const user = await db.user.findUnique({ where: { clerkId: userId } })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

    const sellerProfile = await db.sellerProfile.findUnique({ where: { userId: user.id } })
    if (!sellerProfile) return NextResponse.json({ error: "Seller profile not found" }, { status: 404 })

    return NextResponse.json({ sellerProfile })
  } catch (error) {
    return handleApiError(error)
  }
}
