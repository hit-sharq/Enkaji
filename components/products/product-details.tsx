"use client"

import Image from "next/image"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ShoppingCart, Star, Minus, Plus, User, MessageSquare } from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { useCart } from "@/components/providers/cart-provider"
import { useAuth } from "@clerk/nextjs"
import { FavoriteButton } from "@/components/favorites/favorite-button"
import { ReviewSummary } from "@/components/reviews/review-summary"
import { ReviewCard } from "@/components/reviews/review-card"
import { ProductReviewFormBanner } from "@/components/reviews/product-review-banner"
import { SimilarProducts } from "./similar-products"
import { csrfFetch } from "@/lib/csrf-client"
import { formatDualCurrency } from "@/lib/currency"

interface ProductDetailsProps {
  product: {
    id: string
    name: string
    description: string
    price: number
    inventory: number
    images: string[]
    category: {
      name: string
    }
    seller: {
      id: string
      firstName: string | null
      lastName: string | null
      imageUrl: string | null
      sellerProfile: {
        bio: string | null
        location: string | null
      } | null
    }
    reviews: Array<{
      id: string
      rating: number
      comment: string | null
      createdAt: Date
      user: {
        firstName: string | null
        lastName: string | null
        imageUrl: string | null
      }
    }>
    avgRating: number
    _count: {
      reviews: number
    }
  }
  ratingDistribution?: Record<number, number>
}

export function ProductDetails({ product, ratingDistribution }: ProductDetailsProps) {
  const [selectedImage, setSelectedImage] = useState(0)
  const [imageLoadFailed, setImageLoadFailed] = useState(false)
  const [quantity, setQuantity] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [reviews, setReviews] = useState<any[]>([])
  const [summary, setSummary] = useState({
    averageRating: product.avgRating,
    totalReviews: product._count.reviews,
    ratingDistribution: ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  })
  const [isFavorite, setIsFavorite] = useState(false)
  const { toast } = useToast()
  const cartContext = useCart()
  const dispatch = cartContext?.dispatch
  const { userId } = useAuth()

  // Fetch reviews from API
  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const response = await fetch(`/api/reviews?productId=${product.id}`)
        const data = await response.json()
        if (response.ok) {
          setReviews(data.reviews || [])
          if (data.stats) {
            setSummary({
              averageRating: data.stats.averageRating || product.avgRating,
              totalReviews: data.stats.totalReviews || product._count.reviews,
              ratingDistribution: data.stats.ratingDistribution || ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
            })
          }
        }
      } catch (error) {
        console.error("Error fetching reviews:", error)
      }
    }

    fetchReviews()
  }, [product.id, product.avgRating, product._count.reviews, ratingDistribution])

  // Check if product is in favorites
  useEffect(() => {
    const checkFavorite = async () => {
      try {
        const response = await csrfFetch("/api/favorites")
        if (response.ok) {
          const favorites = await response.json()
          const isFav = favorites.some((fav: any) => fav.id === product.id)
          setIsFavorite(isFav)
        }
      } catch (error) {
        console.error("Error checking favorites:", error)
      }
    }

    checkFavorite()
  }, [product.id])

  const handleAddToCart = async () => {
    setIsLoading(true)
    try {
      const response = await csrfFetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: product.id,
          quantity,
        }),
      })

      if (response.ok) {
        // Dispatch to local cart state for immediate UI update
        dispatch?.({
          type: "ADD_ITEM",
          payload: {
            id: product.id,
            name: product.name,
            price: product.price,
            quantity,
            image: product.images[0] || undefined,
          },
        })
        
        toast({
          title: "Added to cart",
          description: `${quantity} ${product.name}(s) added to your cart.`,
        })
      } else {
        throw new Error("Failed to add to cart")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Please sign in to add items to cart.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const sellerName = `${product.seller.firstName || ""} ${product.seller.lastName || ""}`.trim()
  const selectedImageUrl = product.images[selectedImage]
  const imageSource = selectedImageUrl && !selectedImageUrl.endsWith("/placeholder.png")
    ? selectedImageUrl
    : "/placeholder.svg"

  return (
    <div className="container mx-auto px-4 py-6 md:py-10">
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <Link href="/shop" className="transition-colors hover:text-foreground">Marketplace</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/categories/${product.category.name.toLowerCase().replace(/\s+/g, "-")}`} className="transition-colors hover:text-foreground">{product.category.name}</Link>
        <span aria-hidden="true">/</span>
        <span className="max-w-[16rem] truncate text-foreground" aria-current="page">{product.name}</span>
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
        <section aria-label="Product images" className="flex flex-col gap-4">
          <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted/40">
            <Image
              src={imageLoadFailed ? "/placeholder.svg?height=800&width=800" : imageSource}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              onError={() => setImageLoadFailed(true)}
            />
            <div className="absolute left-4 top-4">
              <Badge className="border border-enkaji-orange/20 bg-background/90 text-enkaji-orange shadow-sm">{product.category.name}</Badge>
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1" aria-label="Choose product image">
              {product.images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => {
                    setSelectedImage(index)
                    setImageLoadFailed(false)
                  }}
                  aria-label={`View image ${index + 1} of ${product.name}`}
                  aria-pressed={selectedImage === index}
                  className={`relative size-20 shrink-0 overflow-hidden rounded-xl border-2 bg-card transition-colors ${selectedImage === index ? "border-enkaji-orange" : "border-border hover:border-enkaji-orange/40"}`}
                >
                  <Image src={image && !image.endsWith("/placeholder.png") ? image : "/placeholder.svg?height=160&width=160"} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2" aria-label="Marketplace protections">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-enkaji-orange" /> Trade Assurance</span>
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-enkaji-orange" /> Verified seller</span>
          </div>
        </section>

        <section aria-labelledby="product-title" className="flex flex-col gap-6">
          <div>
            <p className="enkaji-eyebrow mb-3">{product.category.name}</p>
            <h1 id="product-title" className="text-balance font-display text-3xl font-semibold leading-tight text-foreground md:text-4xl">{product.name}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <div className="flex items-center" aria-label={`${product.avgRating.toFixed(1)} out of 5 stars`}>
                {[...Array(5)].map((_, i) => <Star key={i} aria-hidden="true" className={`size-4 ${i < Math.floor(product.avgRating) ? "fill-enkaji-orange text-enkaji-orange" : "text-muted-foreground/40"}`} />)}
              </div>
              <a href="#reviews" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{product.avgRating.toFixed(1)} · {product._count.reviews} reviews</a>
              <span className="text-border" aria-hidden="true">|</span>
              <span className="text-sm text-muted-foreground">{product.inventory} available</span>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm md:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">Price per unit</p>
                <p className="mt-1 font-display text-3xl font-semibold text-enkaji-orange">{formatDualCurrency(product.price)}</p>
              </div>
              {product.inventory > 0 ? <Badge className="border border-enkaji-orange/20 bg-enkaji-orange/10 text-enkaji-orange">In stock</Badge> : <Badge variant="secondary">Out of stock</Badge>}
            </div>

            <Separator className="my-5" />
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Volume pricing</p>
            <div className="grid grid-cols-3 gap-2">
              {[{ label: "10+ units", discount: 0.95 }, { label: "50+ units", discount: 0.9 }, { label: "100+ units", discount: 0.85 }].map((tier) => (
                <div key={tier.label} className="rounded-xl border border-border bg-muted/40 p-3 text-center">
                  <p className="text-xs text-muted-foreground">{tier.label}</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{formatDualCurrency(Math.round(product.price * tier.discount))}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-foreground">Quantity</span>
              <div className="flex items-center rounded-xl border border-border bg-background">
                <Button type="button" variant="ghost" size="icon" aria-label="Decrease quantity" onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1} className="rounded-r-none"><Minus className="size-4" /></Button>
                <span id="product-quantity" aria-live="polite" className="min-w-12 border-x border-border px-3 py-2 text-center text-sm">{quantity}</span>
                <Button type="button" variant="ghost" size="icon" aria-label="Increase quantity" onClick={() => setQuantity(Math.min(product.inventory, quantity + 1))} disabled={quantity >= product.inventory} className="rounded-l-none"><Plus className="size-4" /></Button>
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between border-t border-border pt-4">
              <span className="text-sm text-muted-foreground">Estimated total</span>
              <span className="font-display text-xl font-semibold text-foreground">{formatDualCurrency(product.price * quantity)}</span>
            </div>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <Button onClick={handleAddToCart} disabled={isLoading || product.inventory === 0} size="lg" className="flex-1">
                <ShoppingCart className="mr-2 size-4" />{isLoading ? "Adding..." : "Add to Order"}
              </Button>
              <Button asChild size="lg" variant="outline" className="border-enkaji-orange/30 text-enkaji-orange hover:bg-enkaji-orange/5">
                <Link href={`/rfq?product=${product.id}`}><MessageSquare className="mr-2 size-4" />Request Quote</Link>
              </Button>
              <FavoriteButton productId={product.id} initialIsFavorite={isFavorite} size="lg" variant="outline" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl border border-border bg-muted/30 p-4 text-sm sm:grid-cols-3">
            <div><p className="text-xs text-muted-foreground">Minimum order</p><p className="mt-1 font-medium text-foreground">{(product as any).moq ?? 1} unit{((product as any).moq ?? 1) === 1 ? "" : "s"}</p></div>
            <div><p className="text-xs text-muted-foreground">Lead time</p><p className="mt-1 font-medium text-foreground">{(product as any).leadTime ?? "3–5 days"}</p></div>
            <div className="col-span-2 sm:col-span-1"><p className="text-xs text-muted-foreground">Availability</p><p className="mt-1 font-medium text-foreground">{product.inventory} units in stock</p></div>
          </div>
        </section>
      </div>

      <section aria-label="Supplier" className="mt-10 flex flex-col gap-4 border-y border-border py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="relative size-12 shrink-0 overflow-hidden rounded-full border border-border bg-muted">
            {product.seller.imageUrl ? <Image src={product.seller.imageUrl} alt={sellerName || "Seller"} fill sizes="48px" className="object-cover" onError={(e) => { e.currentTarget.src = "/placeholder.svg" }} /> : <div className="flex size-full items-center justify-center"><User className="size-5 text-muted-foreground" /></div>}
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Sold by</p>
            <p className="mt-1 font-semibold text-foreground">{sellerName || "Unknown Artisan"}</p>
            <p className="text-sm text-muted-foreground">Verified seller · {product.seller.sellerProfile?.location || "Kenya"}</p>
          </div>
        </div>
        {product.seller.sellerProfile?.bio && <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">{product.seller.sellerProfile.bio}</p>}
      </section>

      <section id="product-information" className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="flex gap-6 border-b border-border">
            <a href="#product-information" className="border-b-2 border-enkaji-orange px-1 pb-3 text-sm font-semibold text-enkaji-orange">Product details</a>
            <a href="#reviews" className="px-1 pb-3 text-sm text-muted-foreground transition-colors hover:text-foreground">Reviews ({summary.totalReviews})</a>
          </div>
          <div className="py-6">
            <h2 className="font-display text-xl font-semibold text-foreground">About this product</h2>
            <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{product.description}</p>
            <div className="mt-6 grid gap-x-10 sm:grid-cols-2">
              {[
                ["Category", product.category.name],
                ["Seller location", product.seller.sellerProfile?.location || "Kenya"],
                ["Minimum order", `${(product as any).moq ?? 1} unit${((product as any).moq ?? 1) === 1 ? "" : "s"}`],
                ["Lead time", (product as any).leadTime ?? "3–5 days"],
                ["Available quantity", `${product.inventory} units`],
                ["Customer rating", `${product.avgRating.toFixed(1)} / 5`],
              ].map(([label, value]) => <div key={label} className="flex items-baseline justify-between gap-4 border-b border-border/70 py-3 text-sm"><span className="text-muted-foreground">{label}</span><span className="text-right font-medium text-foreground">{value}</span></div>)}
            </div>
          </div>
        </div>
        <aside className="h-fit rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground">Need a different quantity?</p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Ask the supplier for pricing or availability tailored to your order.</p>
          <Button asChild variant="outline" className="mt-4 w-full border-enkaji-orange/30 text-enkaji-orange hover:bg-enkaji-orange/5"><Link href={`/rfq?product=${product.id}`}><MessageSquare className="mr-2 size-4" />Request a quote</Link></Button>
        </aside>
      </section>

      <section id="reviews" className="mt-12 scroll-mt-24">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="enkaji-eyebrow mb-2">Buyer feedback</p><h2 className="font-display text-2xl font-semibold text-foreground">Customer reviews</h2></div>
          {summary.totalReviews > 0 && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Star aria-hidden="true" className="size-4 fill-enkaji-orange text-enkaji-orange" />{summary.averageRating.toFixed(1)} · {summary.totalReviews} reviews</div>}
        </div>
        <ProductReviewFormBanner
          productId={product.id}
          userId={userId}
          onReviewSubmitted={() => {
            const fetchReviews = async () => {
              try {
                const response = await csrfFetch(`/api/reviews?productId=${product.id}`)
                const data = await response.json()
                if (response.ok) {
                  setReviews(data.reviews || [])
                  if (data.stats) {
                    setSummary({
                      averageRating: data.stats.averageRating || product.avgRating,
                      totalReviews: data.stats.totalReviews || product._count.reviews,
                      ratingDistribution: data.stats.ratingDistribution || ratingDistribution || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
                    })
                  }
                }
              } catch (error) {
                console.error("Error fetching reviews:", error)
              }
            }
            fetchReviews()
          }}
        />
        {summary.totalReviews > 0 && <ReviewSummary averageRating={summary.averageRating} totalReviews={summary.totalReviews} ratingDistribution={summary.ratingDistribution} />}
        {reviews.length > 0 ? (
          <div className="mt-5 flex flex-col gap-4">{reviews.map((review) => <ReviewCard key={review.id} review={{ ...review, createdAt: new Date(review.createdAt).toISOString() }} variant="detailed" />)}</div>
        ) : <p className="mt-5 text-sm text-muted-foreground">No reviews yet. Be the first to review this product.</p>}
      </section>

      <section className="mt-14">
        <p className="enkaji-eyebrow mb-2">More to explore</p>
        <h2 className="mb-6 font-display text-2xl font-semibold text-foreground">You may also like</h2>
        <SimilarProducts categoryName={product.category.name} currentProductId={product.id} />
      </section>
    </div>
  )
}
