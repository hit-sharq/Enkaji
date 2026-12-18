"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowUpRight, BadgeCheck, PackageOpen, ShoppingCart, Star } from "lucide-react"
import Link from "next/link"
import { useEffect, useState, useMemo, useCallback } from "react"
import Image from "next/image"
import { isHomepageProduct } from "@/components/home/homepage-listing-utils"

interface Product {
  id: string
  name: string
  description?: string | null
  price: number
  originalPrice?: number
  images?: string[]
  seller?: {
    id?: string
    businessName?: string | null
    isVerified?: boolean
  } | null
  category?: {
    name: string
  } | null
  reviews?: {
    rating: number
  }[]
  _count?: {
    reviews: number
  }
  isFeatured?: boolean
  avgRating?: number
  comparePrice?: number | null
}

const ProductsSkeleton = () => (
  <section className="bg-background py-16 md:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-md space-y-3">
          <div className="h-4 w-32 animate-pulse rounded-lg bg-muted" />
          <div className="h-9 w-full max-w-sm animate-pulse rounded-lg bg-muted" />
          <div className="h-5 w-full max-w-xs animate-pulse rounded-lg bg-muted" />
        </div>
        <div className="h-9 w-36 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Card key={i} className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="h-36 animate-pulse bg-muted sm:h-48 lg:h-56" />
            <CardContent className="p-4">
              <div className="mb-2 h-4 animate-pulse rounded bg-muted" />
              <div className="mb-3 h-3 animate-pulse rounded bg-muted" />
              <div className="mb-4 h-4 animate-pulse rounded bg-muted" />
              <div className="h-10 animate-pulse rounded-lg bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  </section>
)

export function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)

  const calculateAverageRating = useCallback((reviews: { rating: number }[]) => {
    if (!reviews || reviews.length === 0) return 0
    const sum = reviews.reduce((acc, review) => acc + review.rating, 0)
    return sum / reviews.length
  }, [])

  const getBadgeInfo = useCallback((product: Product) => {
    if (product.isFeatured) return { text: "Featured", color: "bg-enkaji-orange" }
    const comparePrice = product.originalPrice || product.comparePrice
    if (comparePrice && comparePrice > product.price) {
      return { text: "Sale", color: "bg-enkaji-orange" }
    }
    return { text: "Marketplace stock", color: "bg-enkaji-orange" }
  }, [])

  const fetchFeaturedProducts = useCallback(async () => {
    try {
      const response = await fetch("/api/products?limit=20&sortBy=newest")
      if (response.ok) {
        const data = await response.json()
        const listings = Array.isArray(data.products) ? data.products : []
        setProducts(listings.filter(isHomepageProduct).slice(0, 4))
      } else {
        console.error("Featured products fetch failed:", response.status)
        setProducts([])
      }
    } catch (error) {
      console.error("Failed to fetch featured products:", error)
      setProducts([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchFeaturedProducts()
  }, [fetchFeaturedProducts])

  const productCards = useMemo(
    () =>
      products.map((product) => {
        const averageRating = calculateAverageRating(product.reviews || [])
        const badge = getBadgeInfo(product)
        const comparePrice = product.originalPrice || product.comparePrice
        const discountPercentage = comparePrice
          ? Math.round(((comparePrice - product.price) / comparePrice) * 100)
          : 0
        const image = product.images?.find((source) => source && !source.includes("placeholder"))

        return (
          <Card
            key={product.id}
            className="group overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-enkaji-orange/35 hover:shadow-elevated"
          >
            <div className="relative h-36 overflow-hidden bg-muted sm:h-48 lg:h-56">
              {image ? (
                <Image
                  src={image}
                  alt={product.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, (max-width: 1200px) 50vw, 25vw"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-enkaji-cream via-card to-enkaji-orange/10">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-enkaji-orange/15 bg-card/80 text-enkaji-orange shadow-sm">
                    <PackageOpen className="h-7 w-7" strokeWidth={1.5} />
                  </div>
                  <span className="line-clamp-1 max-w-[85%] text-center text-xs font-medium text-muted-foreground">
                    {product.category?.name || "Business supply"}
                  </span>
                </div>
              )}
              <Badge className={`absolute left-3 top-3 rounded-full ${badge.color} text-white`}>{badge.text}</Badge>
              {discountPercentage > 0 && (
                <div className="absolute bottom-3 left-3 rounded-lg bg-enkaji-orange px-2 py-1 text-sm font-medium text-enkaji-ink">
                  {discountPercentage}% OFF
                </div>
              )}
            </div>
            <CardContent className="p-3 md:p-4">
              <div className="mb-1.5 md:mb-2">
                <h3 className="mb-0.5 line-clamp-2 text-sm font-semibold text-foreground md:mb-1 md:text-base">{product.name}</h3>
                <p className="flex items-center gap-1 text-[10px] text-muted-foreground md:text-sm">
                  {product.seller?.businessName || "Enkaji seller"}
                  {product.seller?.isVerified && <BadgeCheck aria-label="Verified seller" className="h-3.5 w-3.5 text-enkaji-orange" />}
                </p>
              </div>

              {(product._count?.reviews ?? 0) > 0 && (
              <div className="mb-1.5 flex items-center gap-1 md:mb-3">
                <div className="flex items-center">
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`h-3 w-3 md:h-4 md:w-4 ${i < Math.floor(product.avgRating || averageRating) ? "fill-current text-enkaji-orange" : "text-muted-foreground"}`}
                    />
                  ))}
                </div>
                <span className="text-[10px] text-muted-foreground md:text-sm">({product._count?.reviews || 0})</span>
              </div>
              )}

              <div className="mb-2 flex items-center justify-between md:mb-4">
                <div className="flex items-center gap-1 md:gap-2">
                  <span className="text-base font-bold text-foreground md:text-lg">KSh {product.price.toLocaleString()}</span>
                  {comparePrice && (
                    <span className="text-[10px] text-muted-foreground line-through md:text-sm">
                      KSh {comparePrice.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <Button asChild className="h-8 w-full rounded-xl bg-enkaji-orange text-xs font-semibold text-white hover:bg-enkaji-orange/90 group/btn md:h-10 md:text-sm">
                <Link href={`/products/${product.id}`}>
                  <ShoppingCart className="mr-1 h-3 w-3 transition-transform group-hover/btn:scale-110 md:mr-2 md:h-4 md:w-4" />
                  <span className="hidden md:inline">View Product</span>
                  <span className="md:hidden">View</span>
                  <ArrowUpRight className="ml-auto h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )
      }),
    [products, calculateAverageRating, getBadgeInfo],
  )

  if (loading) {
    return <ProductsSkeleton />
  }

  return (
    <section className="bg-background py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
          <p className="enkaji-eyebrow mb-2">Goods from Enkaji sellers</p>
          <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl lg:text-4xl">
            Products to explore
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground md:text-base">
            Browse current listings, from everyday goods to clearance stock.
          </p>
          </div>
          <Button asChild variant="outline" size="sm" className="w-fit rounded-full border-enkaji-orange/30 text-enkaji-orange hover:bg-enkaji-orange/5">
            <Link href="/shop">Browse all stock <ArrowUpRight className="ml-1.5 h-4 w-4" /></Link>
          </Button>
        </div>

        {products.length === 0 ? (
          <div className="py-8 text-center md:py-12">
            <p className="text-sm text-muted-foreground md:text-base">New listings are on their way. Explore the full marketplace to discover available stock.</p>
            <Button asChild className="mt-4 rounded-full bg-enkaji-orange font-semibold text-white hover:bg-enkaji-orange/90">
              <Link href="/shop">Browse All Products</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">{productCards}</div>

            <div className="mt-10 text-center md:mt-12">
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border border-enkaji-orange/50 bg-transparent px-7 py-6 font-semibold text-enkaji-orange hover:bg-enkaji-orange/10"
              >
                <Link href="/shop">Browse All Products</Link>
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
