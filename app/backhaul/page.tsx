import type { Metadata } from "next"
import { db } from "@/lib/db"
import { JsonLd } from "@/components/seo/json-ld"
import { appConfig } from "@/lib/app-config"

export const metadata: Metadata = {
  title: "Backhaul & Return-Trip Logistics",
  description:
    "Fill empty return trips across Kenya on Enkaji backhaul. Find affordable transport capacity from origin to destination county with verified transporters.",
  alternates: { canonical: "/backhaul" },
  openGraph: {
    type: "website",
    title: "Backhaul & Return-Trip Logistics | Enkaji Trade Kenya",
    description:
      "Fill empty return trips across Kenya with affordable transport capacity from verified transporters.",
    url: "/backhaul",
  },
}

export const revalidate = 120

export default async function BackhaulPage() {
  let listings: Array<{
    id: string
    originCounty: string
    destinationCounty: string
    departureDate: Date
    capacityTons: { toFixed(n: number): string }
    availableSpace: { toFixed(n: number): string }
    discountedRate: { toFixed(n: number): string }
    notes: string | null
    transporter: { firstName: string | null; lastName: string | null }
  }> = []

  try {
    listings = await db.backhaulListing.findMany({
      where: { status: "ACTIVE", departureDate: { gt: new Date() } },
      include: {
        transporter: { select: { firstName: true, lastName: true } },
      },
      orderBy: { departureDate: "asc" },
      take: 50,
    })
  } catch {
    // Render the page even if the database is unavailable.
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Backhaul & Return-Trip Logistics",
    description:
      "Fill empty return trips across Kenya with affordable transport capacity from verified transporters.",
    url: `${appConfig.APP_URL}/backhaul`,
    isPartOf: { "@type": "WebSite", url: appConfig.APP_URL },
  }

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={jsonLd} />
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-3xl mb-10">
          <p className="enkaji-eyebrow mb-3">Logistics</p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground mb-4">
            Backhaul &amp; Return-Trip Logistics
          </h1>
          <p className="text-lg text-muted-foreground">
            Trucks and transporters often run empty on return trips. Browse active backhaul listings
            to ship your goods along confirmed routes at discounted rates — and reduce transport costs.
          </p>
        </div>

        {listings.length === 0 ? (
          <p className="text-muted-foreground">No active backhaul listings right now.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-3 pr-4">Route</th>
                  <th className="py-3 pr-4">Departure</th>
                  <th className="py-3 pr-4">Capacity</th>
                  <th className="py-3 pr-4">Available</th>
                  <th className="py-3 pr-4">Rate</th>
                  <th className="py-3">Transporter</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((listing) => (
                  <tr key={listing.id} className="border-b border-border">
                    <td className="py-3 pr-4 font-medium">
                      {listing.originCounty} → {listing.destinationCounty}
                    </td>
                    <td className="py-3 pr-4">
                      {new Date(listing.departureDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4">{listing.capacityTons.toFixed(2)} t</td>
                    <td className="py-3 pr-4">{listing.availableSpace.toFixed(2)} t</td>
                    <td className="py-3 pr-4">KSh {listing.discountedRate.toFixed(2)}</td>
                    <td className="py-3">
                      {listing.transporter.firstName} {listing.transporter.lastName}
                    </td>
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