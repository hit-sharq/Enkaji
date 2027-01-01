import type { Metadata } from "next"
import { headers } from "next/headers"
import { db } from "@/lib/db"
import { JsonLd } from "@/components/seo/json-ld"
import { appConfig } from "@/lib/app-config"

export const metadata: Metadata = {
  title: "County Price Index",
  description:
    "Compare wholesale and bulk prices by county in Kenya using the Enkaji County Price Index. Transparent regional pricing based on completed transactions.",
  alternates: { canonical: "/county-prices" },
  openGraph: {
    type: "website",
    title: "County Price Index | Enkaji Trade Kenya",
    description:
      "Compare wholesale and bulk prices by county in Kenya using the Enkaji County Price Index.",
    url: "/county-prices",
  },
}

export const revalidate = 300

export default async function CountyPricesPage({
  searchParams,
}: {
  searchParams: { county?: string; category?: string }
}) {
  const { county, category } = searchParams

  let index: Array<{
    category: string
    county: string
    averagePrice: number
    medianPrice: number
    orderCount: number
    priceRange: { min: number; max: number }
  }> = []

  const h = headers()
  const proto = h.get("x-forwarded-proto") ?? "http"
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000"
  const origin = `${proto}://${host}`

  try {
    const res = await fetch(`${origin}/api/county-prices`, { cache: "no-store" })
    if (res.ok) {
      const data = await res.json()
      index = data.index ?? []
    }
  } catch {
    // Render the page even if the API is unavailable.
  }

  const filtered = index.filter((row) => {
    if (county && row.county !== county) return false
    if (category && row.category !== category) return false
    return true
  })

  const counties = Array.from(new Set(index.map((row) => row.county))).sort()
  const categories = Array.from(new Set(index.map((row) => row.category))).sort()

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "County Price Index",
    description:
      "Compare wholesale and bulk prices by county in Kenya using the Enkaji County Price Index.",
    url: `${appConfig.APP_URL}/county-prices`,
    isPartOf: { "@type": "WebSite", url: appConfig.APP_URL },
  }

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={jsonLd} />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mb-8">
          <p className="enkaji-eyebrow mb-3">Price Transparency</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground mb-4">
            County Price Index
          </h1>
          <p className="text-lg text-muted-foreground">
            See average wholesale and bulk prices by category and county, based on completed
            transactions on Enkaji. Use it to benchmark prices and spot regional differences.
          </p>
        </div>

        <form className="flex flex-wrap gap-3 mb-8" method="get">
          <select name="county" defaultValue={county ?? ""} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <option value="">All counties</option>
            {counties.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select name="category" defaultValue={category ?? ""} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Filter
          </button>
        </form>

        {filtered.length === 0 ? (
          <p className="text-muted-foreground">No price data available yet for this selection.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">County</th>
                  <th className="py-3 pr-4">Average Price (KSh)</th>
                  <th className="py-3 pr-4">Median (KSh)</th>
                  <th className="py-3 pr-4">Range (KSh)</th>
                  <th className="py-3">Transactions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row, i) => (
                  <tr key={`${row.category}-${row.county}-${i}`} className="border-b border-border">
                    <td className="py-3 pr-4 font-medium">{row.category}</td>
                    <td className="py-3 pr-4">{row.county}</td>
                    <td className="py-3 pr-4">{row.averagePrice.toLocaleString()}</td>
                    <td className="py-3 pr-4">{row.medianPrice.toLocaleString()}</td>
                    <td className="py-3 pr-4">
                      {row.priceRange.min.toLocaleString()} — {row.priceRange.max.toLocaleString()}
                    </td>
                    <td className="py-3">{row.orderCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  )
}