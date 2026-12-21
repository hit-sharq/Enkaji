import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"

export const dynamic = 'force-dynamic'

// GET - Seller monthly tax/trade export (CSV)
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const month = searchParams.get("month") // YYYY-MM
    const format = searchParams.get("format") || "csv"

    const now = new Date()
    const yearMonth = month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
    const [year, monthNum] = yearMonth.split("-").map(Number)
    const startDate = new Date(year, monthNum - 1, 1)
    const endDate = new Date(year, monthNum, 1)

    const orders = await prisma.order.findMany({
      where: {
        items: { some: { product: { sellerId: user.id } } },
        paymentStatus: "PAID",
        createdAt: { gte: startDate, lt: endDate },
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                category: true,
                sellerId: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    let grossSales = 0
    let platformCommission = 0
    let sellerNet = 0
    const rows: string[] = []

    for (const order of orders) {
      for (const item of order.items) {
        if (item.product.sellerId !== user.id) continue
        const itemTotal = Number(item.total)
        const itemCommission = Number(order.platformCommission) * (itemTotal / Number(order.total))
        const itemNet = itemTotal - itemCommission

        grossSales += itemTotal
        platformCommission += itemCommission
        sellerNet += itemNet

        rows.push([
          order.orderNumber,
          new Date(order.createdAt).toISOString().split("T")[0],
          item.product.name,
          item.quantity,
          Number(item.price),
          itemTotal,
          itemCommission.toFixed(2),
          itemNet.toFixed(2),
          order.paymentMethod || "PAYSTACK",
          order.status,
        ].join(","))
      }
    }

    const csv = [
      "Order Number,Date,Product,Quantity,Unit Price,Total,Platform Commission,Seller Net,Payment Method,Status",
      ...rows,
      "",
      `Gross Sales,${grossSales.toFixed(2)}`,
      `Platform Commission,${platformCommission.toFixed(2)}`,
      `Seller Net Payout,${sellerNet.toFixed(2)}`,
    ].join("\n")

    if (format === "json") {
      return NextResponse.json({
        month: yearMonth,
        grossSales: Math.round(grossSales * 100) / 100,
        platformCommission: Math.round(platformCommission * 100) / 100,
        sellerNetPayout: Math.round(sellerNet * 100) / 100,
        orderCount: orders.length,
      })
    }

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="enkaji-tax-export-${yearMonth}.csv"`,
      },
    })
  } catch (error) {
    console.error("[Seller Tax Export] Error:", error)
    return NextResponse.json({ error: "Failed to generate tax export" }, { status: 500 })
  }
}
