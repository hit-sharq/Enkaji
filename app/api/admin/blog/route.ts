import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { getCurrentUser, isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const posts = await db.blogPost.findMany({
    include: { author: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json({ posts })
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  const body = await request.json()
  if (!body.title?.trim() || !body.content?.trim()) {
    return NextResponse.json({ error: "Title and content are required" }, { status: 400 })
  }
  const slug = body.slug?.trim() || body.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
  const post = await db.blogPost.create({
    data: {
      title: body.title.trim(),
      slug: `${slug}-${Date.now().toString(36)}`,
      content: body.content,
      excerpt: body.excerpt || null,
      featuredImage: body.featuredImage || body.imageUrl || null,
      authorId: user.id,
      status: body.status || (body.published ? "PUBLISHED" : "DRAFT"),
      publishedAt: body.published ? new Date() : null,
      tags: Array.isArray(body.tags) ? body.tags : [],
    },
  })
  return NextResponse.json(post, { status: 201 })
}
