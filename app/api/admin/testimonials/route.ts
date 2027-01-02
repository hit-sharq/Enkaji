import { NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"
import { isAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const params = new URL(request.url).searchParams
  const requestedPage = Number.parseInt(params.get("page") || "1", 10)
  const requestedLimit = Number.parseInt(params.get("limit") || "50", 10)
  const page = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1
  const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 100) : 50
  const where = { type: "TESTIMONIAL" }
  const [testimonials, total] = await Promise.all([
    db.contact.findMany({
      where,
      select: { id: true, firstName: true, lastName: true, email: true, message: true, subject: true, isActive: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    db.contact.count({ where }),
  ])
  return NextResponse.json({ testimonials, total, page, limit })
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  const body = await request.json()
  if (!body.name?.trim() || !body.content?.trim()) {
    return NextResponse.json({ error: "Name and content are required" }, { status: 400 })
  }
  const email = body.email?.trim() || `testimonial-${Date.now()}@example.invalid`
  const testimonial = await db.contact.upsert({
    where: { email },
    create: {
      email,
      firstName: body.name,
      message: body.content,
      subject: `Testimonial Rating: ${body.rating || 5}/5`,
      type: "TESTIMONIAL",
      isActive: body.isVerified !== false,
    },
    update: {
      firstName: body.name,
      message: body.content,
      subject: `Testimonial Rating: ${body.rating || 5}/5`,
      isActive: body.isVerified !== false,
    },
  })
  return NextResponse.json({ testimonial }, { status: 201 })
}
