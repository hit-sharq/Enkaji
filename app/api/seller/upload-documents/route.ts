import { NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { put } from "@vercel/blob"
import { handleApiError } from "@/lib/errors"

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const user = await db.user.findUnique({ where: { clerkId: userId } })
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

    const sellerProfile = await db.sellerProfile.findUnique({ where: { userId: user.id } })
    if (!sellerProfile) return NextResponse.json({ error: "Seller profile not found" }, { status: 404 })

    const formData = await req.formData()
    const file = formData.get("file") as File | null
    const docType = formData.get("docType") as string | null

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 })
    if (!docType) return NextResponse.json({ error: "docType required" }, { status: 400 })

    const allowedTypes = ["kraPin", "businessRegistration", "cr12", "directorId"]
    if (!allowedTypes.includes(docType)) {
      return NextResponse.json({ error: "Invalid docType" }, { status: 400 })
    }

    const blob = await put(`seller-docs/${sellerProfile.id}/${docType}-${Date.now()}-${file.name}`, file, {
      access: "public",
    })

    const fieldMap: Record<string, string> = {
      kraPin: "kraPinDocumentUrl",
      businessRegistration: "businessRegistrationDocumentUrl",
      cr12: "cr12DocumentUrl",
      directorId: "directorIdDocumentUrl",
    }

    await db.sellerProfile.update({
      where: { id: sellerProfile.id },
      data: { [fieldMap[docType]]: blob.url },
    })

    return NextResponse.json({ url: blob.url, docType })
  } catch (error) {
    return handleApiError(error)
  }
}
