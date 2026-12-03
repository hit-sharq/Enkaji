"use client"

import Image from "next/image"
import Link from "next/link"
import { useEffect, useState } from "react"
import {
  ArrowRight,
  BadgeCheck,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Wrench,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isHomepageProduct } from "@/components/home/homepage-listing-utils"

interface MarketplaceProduct {
  id: string
  name: string
  description?: string | null
  price: number
  images: string[]
  category?: { name: string }
  seller?: { businessName?: string | null; isVerified?: boolean }
}

function ProductArtwork({ product, index }: { product?: MarketplaceProduct; index: number }) {
  const image = product?.images?.find((src) => src && !src.includes("placeholder"))

  if (image) {
    return (
      <Image
        src={image}
        alt={product?.name || ""}
        fill
        sizes="(max-width: 640px) 25vw, 120px"
        className="object-cover transition-transform duration-500 group-hover:scale-105"
      />
    )
  }

  const Icon = index % 2 === 0 ? Package : ShoppingBag
  return (
    <div className="home-product-art absolute inset-0 flex items-center justify-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-enkaji-orange shadow-lg">
        <Icon className="h-7 w-7" strokeWidth={1.5} />
      </div>
    </div>
  )
}

export function HeroSection() {
  const [products, setProducts] = useState<MarketplaceProduct[]>([])

  useEffect(() => {
    let active = true

    async function loadMarketplacePreview() {
      try {
        const response = await fetch("/api/products?limit=20&sortBy=newest")
        if (!response.ok) throw new Error("Could not load marketplace listings")
        const data = await response.json()
        if (active && Array.isArray(data.products)) {
          setProducts(
            data.products.filter(isHomepageProduct).slice(0, 3),
          )
        }
      } catch (error) {
        console.error("Failed to load homepage marketplace preview:", error)
      }
    }

    loadMarketplacePreview()
    return () => {
      active = false
    }
  }, [])

  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-enkaji-cream/50">
      <div aria-hidden="true" className="pointer-events-none absolute -right-36 -top-32 h-[34rem] w-[34rem] rounded-full bg-enkaji-orange/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 left-[-10rem] h-[28rem] w-[28rem] rounded-full bg-enkaji-brown/10 blur-3xl" />

      <div className="container relative z-10 mx-auto grid items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:min-h-[680px] lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-enkaji-orange/25 bg-enkaji-orange/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-enkaji-brown dark:text-enkaji-orange">
            <ShieldCheck className="h-4 w-4 text-enkaji-orange" />
            Services & products marketplace
          </div>

          <h1 className="max-w-2xl font-display text-4xl font-semibold leading-[1.03] tracking-[-0.05em] text-foreground sm:text-5xl lg:text-7xl">
            Find a service.
            <br />
            Find good <span className="text-enkaji-orange">stock.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Book local services, shop goods from registered sellers, or register your business to list surplus stock and seasonal produce.
          </p>

          <form action="/shop" method="get" className="mt-8 flex max-w-xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-lg sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                name="search"
                placeholder="What product are you looking for?"
                aria-label="Search marketplace products"
                className="h-12 border-0 bg-transparent pl-11 shadow-none focus-visible:ring-0"
              />
            </div>
            <Button type="submit" className="h-12 rounded-xl px-6">
              Search products
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-enkaji-orange" /> Seller registration</span>
            <span className="inline-flex items-center gap-2"><Package className="h-4 w-4 text-enkaji-orange" /> Goods & clearance stock</span>
            <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4 text-enkaji-orange" /> Local services</span>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/services"><Wrench className="h-5 w-5" /> Find a service</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/shop"><Package className="h-5 w-5" /> Shop products</Link>
            </Button>
          </div>
          <Link href="/sell" className="mt-4 inline-flex text-sm font-semibold text-enkaji-orange hover:underline">
            Have goods to sell? Register as a seller <ArrowRight className="ml-1.5 h-4 w-4" />
          </Link>
        </div>

        <div className="animate-in fade-in slide-in-from-bottom-4 relative mx-auto w-full max-w-[600px] duration-700 delay-150">
          <div className="absolute -inset-5 rounded-[2.5rem] bg-enkaji-orange/10 blur-2xl" />
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-enkaji-ink p-4 shadow-2xl sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-enkaji-orange">Enkaji marketplace</p>
                <p className="mt-1 font-display text-lg font-semibold text-enkaji-ivory sm:text-xl">Goods listed by sellers</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-enkaji-ivory/75">
                <span className="h-1.5 w-1.5 rounded-full bg-enkaji-orange" /> Seller listings
              </span>
            </div>

            {products.length > 0 ? (
              <div className="space-y-3">
                {products.slice(0, 3).map((product, index) => (
                  <Link
                    key={product.id}
                    href={`/products/${product.id}`}
                    className="group flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.045] p-3 transition duration-300 hover:-translate-y-0.5 hover:border-enkaji-orange/40 hover:bg-white/[0.08] sm:gap-4 sm:p-4"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-enkaji-brown/70 via-enkaji-ink to-enkaji-orange/30 sm:h-[4.5rem] sm:w-[4.5rem]">
                      <ProductArtwork product={product} index={index} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="mb-1 block truncate text-[10px] font-semibold uppercase tracking-[0.13em] text-enkaji-orange">
                        {product.category?.name || "Marketplace listing"}
                      </span>
                      <p className="line-clamp-1 font-display text-sm font-semibold text-enkaji-ivory sm:text-base">{product.name}</p>
                      <span className="mt-1 inline-flex items-center gap-1 text-xs text-enkaji-ivory/55">
                        {product.seller?.isVerified && <BadgeCheck className="h-3 w-3 text-enkaji-orange" />}
                        {product.seller?.businessName || "Open seller store"}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-sm font-bold text-enkaji-ivory sm:text-base">KSh {Number(product.price).toLocaleString()}</p>
                      <span className="text-xs text-enkaji-ivory/45">View stock</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-6 text-center sm:p-8">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-enkaji-orange/10 text-enkaji-orange">
                  <Package className="h-7 w-7" />
                </div>
                <p className="font-display text-lg font-semibold text-enkaji-ivory">Products from local sellers</p>
                <p className="mt-2 text-sm leading-6 text-enkaji-ivory/60">Browse available goods, then visit the seller&apos;s storefront for more.</p>
                <Link href="/sellers" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-enkaji-orange hover:underline">
                  Browse sellers <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.045] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-enkaji-orange/10 text-enkaji-orange">
                  <MapPin className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-enkaji-ivory">Sell with a registered account</p>
                  <p className="text-[11px] text-enkaji-ivory/55">List goods and build your storefront</p>
                </div>
              </div>
              <Link href="/sell" className="inline-flex items-center gap-1 text-xs font-semibold text-enkaji-orange hover:underline">
                Register to sell <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 border-t border-border/70 bg-card/70">
        <div className="container mx-auto flex flex-wrap items-center justify-center gap-x-8 gap-y-3 px-4 py-4 text-xs font-medium text-muted-foreground sm:px-6 sm:text-sm">
          <span className="uppercase tracking-[0.16em] text-enkaji-orange">Explore</span>
          <Link className="transition-colors hover:text-foreground" href="/services">Browse services</Link>
          <Link className="transition-colors hover:text-foreground" href="/shop">Shop products</Link>
          <Link className="transition-colors hover:text-foreground" href="/sellers">Browse sellers</Link>
          <Link className="transition-colors hover:text-foreground" href="/sell">List your goods</Link>
        </div>
      </div>
    </section>
  )
}
