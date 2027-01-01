import type { Metadata } from "next"
import Link from "next/link"
import { db } from "@/lib/db"
import { JsonLd } from "@/components/seo/json-ld"
import { appConfig } from "@/lib/app-config"

export const metadata: Metadata = {
  title: "Group Deals & Collective Buying",
  description:
    "Join Enkaji group deals: pool demand with other buyers to unlock bulk pricing on verified products across Kenya. Chama-friendly collective purchasing.",
  alternates: { canonical: "/group-deals" },
  openGraph: {
    type: "website",
    title: "Group Deals & Collective Buying | Enkaji Trade Kenya",
    description:
      "Pool demand with other buyers to unlock bulk pricing on verified products across Kenya.",
    url: "/group-deals",
  },
}

export const revalidate = 120

export default async function GroupDealsPage() {
  let deals: Array<{
    id: string
    title: string
    description: string | null
    targetQuantity: number
    currentQuantity: number
    pricePerUnit: { toFixed(n: number): string }
    expiresAt: Date
    county: string | null
    product: { id: string; name: string; images: string[] }
    seller: { sellerProfile: { businessName: string } | null }
  }> = []

  try {
    deals = await db.groupDeal.findMany({
      where: { status: "ACTIVE", expiresAt: { gt: new Date() } },
      include: {
        product: { select: { id: true, name: true, images: true } },
        seller: { select: { sellerProfile: { select: { businessName: true } } } },
      },
      orderBy: { expiresAt: "asc" },
      take: 24,
    })
  } catch {
    // Render the page even if the database is unavailable.
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Group Deals & Collective Buying",
    description: "Pool demand with other buyers to unlock bulk pricing on verified products across Kenya.",
    url: `${appConfig.APP_URL}/group-deals`,
    isPartOf: { "@type": "WebSite", url: appConfig.APP_URL },
  }

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={jsonLd} />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mb-10">
          <p className="enkaji-eyebrow mb-3">Collective Buying</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground mb-4">
            Group Deals
          </h1>
          <p className="text-lg text-muted-foreground">
            Pool demand with other buyers to unlock bulk pricing on verified products. Join an active
            deal, add your quantity, and checkout once the target is met — or negotiate together.
          </p>
        </div>

        {deals.length === 0 ? (
          <p className="text-muted-foreground">No active group deals right now. Check back soon.</p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {deals.map((deal) => {
              const progress = Math.min(100, Math.round((deal.currentQuantity / deal.targetQuantity) * 100))
              return (
                <div
                  key={deal.id}
                  className="rounded-2xl border border-border bg-card p-6 shadow-card flex flex-col gap-3"
                >
                  <div className="aspect-video w-full overflow-hidden rounded-xl bg-muted">
                    {deal.product.images?.[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={deal.product.images[0]}
                        alt={deal.product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>
                  <h2 className="font-semibold text-lg">{deal.title}</h2>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {deal.description ?? deal.product.name}
                  </p>
                  <p className="text-sm">
                    <span className="font-semibold">KSh {deal.pricePerUnit.toFixed(2)}</span> per unit
                    {deal.seller.sellerProfile?.businessName ? ` — ${deal.seller.sellerProfile.businessName}` : ""}
                    {deal.county ? ` · ${deal.county}` : ""}
                  </p>
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full bg-enkaji-green"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {deal.currentQuantity} / {deal.targetQuantity} units · {progress}% funded
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Expires {new Date(deal.expiresAt).toLocaleDateString()}
                  </p>
                  <Link
                    href={`/group-deals/${deal.id}`}
                    className="mt-auto inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    View Deal
                  </Link>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}