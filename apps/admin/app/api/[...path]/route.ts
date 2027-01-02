import { auth } from "@clerk/nextjs/server"
import { NextResponse, type NextRequest } from "next/server"

export const dynamic = "force-dynamic"
export const revalidate = 0

const API_ORIGIN = process.env.ENKAJI_API_ORIGIN || "https://enkaji.vercel.app"
const ALLOWED_PREFIXES = ["admin/", "lumyn/admin/", "app-version", "coupons", "auth/check-admin"]
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const

type RouteContext = { params: { path: string[] } }

async function forward(request: NextRequest, { params }: RouteContext) {
  const pathname = params.path.join("/")
  if (!ALLOWED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const { userId, getToken } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  const token = await getToken()
  if (!token) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }

  let upstream: URL
  try {
    upstream = new URL(API_ORIGIN)
    if (upstream.protocol !== "https:" && process.env.NODE_ENV === "production") {
      throw new Error("The production API origin must use HTTPS")
    }
  } catch {
    return NextResponse.json({ error: "Admin API is not configured" }, { status: 500 })
  }

  upstream.pathname = `/api/${pathname}`
  upstream.search = request.nextUrl.search

  const headers = new Headers()
  headers.set("Authorization", `Bearer ${token}`)
  const contentType = request.headers.get("content-type")
  if (contentType) headers.set("content-type", contentType)
  const accept = request.headers.get("accept")
  if (accept) headers.set("accept", accept)

  const hasBody = !["GET", "HEAD"].includes(request.method)
  const response = await fetch(upstream, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
    redirect: "manual",
  })

  const responseHeaders = new Headers()
  for (const name of ["content-type", "content-disposition", "cache-control"]) {
    const value = response.headers.get(name)
    if (value) responseHeaders.set(name, value)
  }
  responseHeaders.set("Cache-Control", "no-store")

  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders,
  })
}

export const GET = forward
export const POST = forward
export const PUT = forward
export const PATCH = forward
export const DELETE = forward
