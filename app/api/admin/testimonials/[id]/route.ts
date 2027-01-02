import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const body = await request.json()
  const testimonial = await db.contact.update({
    where: { id: params.id },
    data: {
      ...(body.name !== undefined && { firstName: body.name }),
      ...(body.content !== undefined && { message: body.content }),
      ...(body.rating !== undefined && { subject: `Testimonial Rating: ${body.rating}/5` }),
      ...(body.isVerified !== undefined && { isActive: body.isVerified }),
    },
  })
  return NextResponse.json({ testimonial })
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  await db.contact.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
