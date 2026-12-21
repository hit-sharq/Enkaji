export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { generateProformaPDF } from "@/lib/pdf/proforma"

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const order = await prisma.order.findFirst({
      where: {
        id: params.id,
        OR: [
          { userId: user.id },
          { items: { some: { product: { sellerId: user.id } } } },
        ],
      },
      include: {
        user: {
          select: { firstName: true, lastName: true, email: true },
        },
        items: {
          include: {
            product: {
              include: {
                seller: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    sellerProfile: {
                      select: {
                        businessName: true,
                        kraPin: true,
                        etimsPin: true,
                        businessRegistrationNumber: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    const buyerName = `${order.user.firstName || ""} ${order.user.lastName || ""}`.trim() || "Customer"
    const sellerName = order.items[0]?.product.seller.sellerProfile?.businessName ||
      `${order.items[0]?.product.seller.firstName || ""} ${order.items[0]?.product.seller.lastName || ""}`.trim() || "Seller"

    const shippingAddress = order.shippingAddress as Record<string, unknown> || {}

    const proformaData = {
      invoiceNumber: `PRO-${order.orderNumber}`,
      invoiceDate: new Date(order.createdAt).toLocaleDateString("en-KE"),
      dueDate: new Date(order.createdAt).toLocaleDateString("en-KE"),
      buyer: {
        name: buyerName,
        email: order.user.email,
        address: String(shippingAddress?.line1 || ""),
        city: String(shippingAddress?.city || ""),
        county: String(shippingAddress?.county || shippingAddress?.state || ""),
        country: String(shippingAddress?.country || "Kenya"),
      },
      seller: {
        name: sellerName,
        businessName: order.items[0]?.product.seller.sellerProfile?.businessName || sellerName,
        email: order.items[0]?.product.seller.email || "",
        kraPin: order.items[0]?.product.seller.sellerProfile?.kraPin || undefined,
        etimsPin: order.items[0]?.product.seller.sellerProfile?.etimsPin || undefined,
        businessRegistrationNumber: order.items[0]?.product.seller.sellerProfile?.businessRegistrationNumber || undefined,
      },
      items: order.items.map((item) => ({
        description: item.product.name,
        quantity: item.quantity,
        unitPrice: Number(item.price),
        total: Number(item.total),
        sellerName: item.product.seller.sellerProfile?.businessName ||
          `${item.product.seller.firstName || ""} ${item.product.seller.lastName || ""}`.trim() || "Seller",
      })),
      subtotal: Number(order.subtotal),
      tax: Number(order.tax),
      shipping: Number(order.shipping),
      discount: Number(order.discountAmount),
      total: Number(order.total),
      currency: order.currency,
      paymentMethod: order.paymentMethod,
      platformCommission: Number(order.platformCommission),
      sellerPayoutAmount: Number(order.sellerPayoutAmount),
      notes: `Proforma for order ${order.orderNumber}. Goods and/or services supplied by ${sellerName}. Payment split via Paystack — platform never holds funds.`,
    }

    const pdfBuffer = await generateProformaPDF(proformaData)

    return new NextResponse(Buffer.from(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="proforma-${order.orderNumber}.pdf"`,
        "Content-Length": pdfBuffer.length.toString(),
      },
    })
  } catch (error) {
    console.error("[Proforma PDF] Error:", error)
    return NextResponse.json({ error: "Failed to generate proforma PDF" }, { status: 500 })
  }
}
