import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const body = await request.json()
  const published = body.published === true || body.status === "PUBLISHED"
  const post = await db.blogPost.update({
    where: { id: params.id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.content !== undefined && { content: body.content }),
      ...(body.excerpt !== undefined && { excerpt: body.excerpt || null }),
      ...(body.featuredImage !== undefined || body.imageUrl !== undefined ? {
        featuredImage: body.featuredImage || body.imageUrl || null,
      } : {}),
      ...(body.status !== undefined && { status: body.status }),
      ...((body.published !== undefined || body.status !== undefined) && {
        status: published ? "PUBLISHED" : "DRAFT",
        publishedAt: published ? new Date() : null,
      }),
    },
  })
  return NextResponse.json(post)
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  await db.blogPost.delete({ where: { id: params.id } })
  return NextResponse.json({ success: true })
}
