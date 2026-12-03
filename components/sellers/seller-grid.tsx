"use client"

import Link from "next/link"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { MapPin, Package, ArrowUpRight, ShieldCheck, Building2, Store } from "lucide-react"

interface Seller {
  id: string
  firstName: string | null
  lastName: string | null
  imageUrl: string | null
  sellerProfile: {
    businessName: string | null
    slug: string | null
    description: string | null
    location: string | null
    businessType: string | null
    website: string | null
    isVerified: boolean
  } | null
  products: {
    id: string
    name: string
    price: number
    images: string[]
  }[]
  _count: {
    products: number
  }
}

interface SellerGridProps {
  sellers: Seller[]
}

export function SellerGrid({ sellers }: SellerGridProps) {
  if (sellers.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-enkaji-orange/10">
          <Package className="h-7 w-7 text-enkaji-orange" />
        </div>
        <h3 className="font-display text-xl font-semibold text-foreground">No sellers found</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          Try a different search or remove a filter to discover more businesses.
        </p>
        <Button
          variant="outline"
          onClick={() => window.location.assign("/sellers")}
          className="mt-5"
        >
          Clear filters
        </Button>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      {sellers.map((seller) => {
        const displayName =
          seller.sellerProfile?.businessName ||
          `${seller.firstName || ""} ${seller.lastName || ""}`.trim() ||
          "Unnamed Seller"
        const storeHref = `/sellers/${seller.sellerProfile?.slug ?? seller.id}`

        return (
          <Card
            key={seller.id}
            className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-enkaji-orange/30 hover:shadow-lg"
          >
            <CardContent className="flex flex-1 flex-col p-0">
              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <div className="flex min-h-[68px] items-start gap-4">
                  <Link href={storeHref} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-muted ring-1 ring-border/70">
                    <Image
                      src={seller.imageUrl || "/placeholder-user.jpg"}
                      alt={displayName}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <Link href={storeHref} className="min-w-0">
                        <h3 className="truncate font-display text-lg font-semibold text-foreground transition-colors group-hover:text-enkaji-orange">
                          {displayName}
                        </h3>
                      </Link>
                      {seller.sellerProfile?.isVerified && (
                        <Badge className="gap-1 rounded-full border border-enkaji-orange/20 bg-enkaji-orange/10 px-2 py-0.5 text-[11px] font-medium text-enkaji-orange hover:bg-enkaji-orange/10">
                          <ShieldCheck className="h-3 w-3" />
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="mt-1.5 flex min-h-4 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {seller.sellerProfile?.businessType && (
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="h-3.5 w-3.5" />
                          <span className="max-w-28 truncate">{seller.sellerProfile.businessType}</span>
                        </span>
                      )}
                      {seller.sellerProfile?.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          <span className="max-w-32 truncate">{seller.sellerProfile.location}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Package className="h-3.5 w-3.5" />
                        {seller._count.products} products
                      </span>
                    </div>
                  </div>
                </div>

                <p className="mt-4 line-clamp-2 min-h-12 text-sm leading-6 text-muted-foreground">
                  {seller.sellerProfile?.description || "Explore this verified seller’s storefront and available products."}
                </p>

                <div className="mt-4 grid h-36 grid-cols-3 gap-2.5">
                  {seller.products.slice(0, 3).map((product) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.id}`}
                      className="group/product flex min-w-0 flex-col"
                      title={product.name}
                    >
                      <div className="relative aspect-[4/3] shrink-0 overflow-hidden rounded-xl bg-muted">
                        <Image
                          src={product.images.find((image) => image && !image.includes("placeholder.png")) || "/placeholder.svg"}
                          alt={product.name}
                          fill
                          sizes="(max-width: 640px) 30vw, 180px"
                          className="object-cover transition-transform duration-300 group-hover/product:scale-105"
                        />
                      </div>
                      <p className="mt-2 truncate text-xs font-medium text-foreground">{product.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">KSh {product.price.toLocaleString()}</p>
                    </Link>
                  ))}
                  {seller.products.length === 0 && (
                    <div className="col-span-3 flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-center">
                      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-card text-muted-foreground shadow-sm">
                        <Store className="h-4 w-4" />
                      </div>
                      <p className="text-xs font-medium text-foreground">Catalogue coming soon</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">Visit the storefront for updates</p>
                    </div>
                  )}
                  {seller.products.length > 0 && seller.products.length < 3 &&
                    Array.from({ length: 3 - seller.products.length }).map((_, index) => (
                      <div key={`empty-${index}`} className="flex min-w-0 flex-col">
                        <div className="relative flex aspect-[4/3] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border/80 bg-muted/30">
                          <Package className="h-5 w-5 text-muted-foreground/50" />
                        </div>
                        <p className="mt-2 truncate text-xs font-medium text-muted-foreground">More products</p>
                        <p className="mt-0.5 text-xs text-muted-foreground/80">From this seller</p>
                      </div>
                    ))}
                </div>

                <div className="mt-auto border-t border-border/70 pt-4">
                  <Button
                    asChild
                    className="w-full justify-between bg-enkaji-ink text-enkaji-ivory hover:bg-enkaji-ink/90"
                  >
                    <Link href={storeHref}>
                      Visit storefront
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
