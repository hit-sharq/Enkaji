import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export const dynamic = 'force-dynamic'

// GET - County wholesale price index
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get("category")
    const county = searchParams.get("county")

    // Aggregate completed order items by category + county
    const where: any = {
      paymentStatus: "PAID",
      status: { in: ["CONFIRMED", "SHIPPED", "DELIVERED"] },
    }

    const orders = await prisma.order.findMany({
      where,
      select: {
        items: {
          include: {
            product: {
              select: {
                category: true,
                categoryId: true,
              },
            },
          },
        },
        shippingAddress: true,
        total: true,
      },
      take: 500,
    })

    // Build price index from order items
    const priceMap = new Map<string, { prices: number[]; counties: Set<string>; count: number }>()

    for (const order of orders) {
      const shippingAddress = order.shippingAddress as Record<string, unknown> || {}
      const orderCounty = String(shippingAddress?.county || shippingAddress?.state || "Unknown")

      for (const item of order.items) {
        const catName = item.product.category?.name || "Uncategorized"
        const key = `${catName}|${orderCounty}`

        if (!priceMap.has(key)) {
          priceMap.set(key, { prices: [], counties: new Set(), count: 0 })
        }
        const entry = priceMap.get(key)!
        entry.prices.push(Number(item.total) / item.quantity)
        entry.counties.add(orderCounty)
        entry.count += 1
      }
    }

    const index = Array.from(priceMap.entries()).map(([key, data]) => {
      const [catName, countyName] = key.split("|")
      const prices = data.prices.sort((a, b) => a - b)
      const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length
      const medianPrice = prices[Math.floor(prices.length / 2)]

      return {
        category: catName,
        county: countyName,
        averagePrice: Math.round(avgPrice * 100) / 100,
        medianPrice: Math.round(medianPrice * 100) / 100,
        orderCount: data.count,
        priceRange: prices.length > 0
          ? { min: prices[0], max: prices[prices.length - 1] }
          : { min: 0, max: 0 },
      }
    })

    // Filter if requested
    let filtered = index
    if (category) filtered = filtered.filter((i) => i.category === category)
    if (county) filtered = filtered.filter((i) => i.county === county)

    return NextResponse.json({ index: filtered })
  } catch (error) {
    console.error("[County Price Index] Error:", error)
    return NextResponse.json({ error: "Failed to compute price index" }, { status: 500 })
  }
}
