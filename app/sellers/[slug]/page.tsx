import { WhatsAppButton } from "@/components/ui/whatsapp-button"
import { AddToCartButton } from "@/components/cart/add-to-cart-button"
import { CopyStoreLinkButton } from "@/components/sellers/copy-store-link-button"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { ArrowLeft, ArrowUpRight, BadgeCheck, Building2, Globe, Mail, MapPin, Package, ShoppingBag } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { db } from "@/lib/db"

async function getSellerBySlug(slug: string) {
  const sellerProfile = await db.sellerProfile.findUnique({
    where: { slug },
    include: {
      user: {
        include: {
          products: {
            where: { isActive: true },
            include: { category: true },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  })

  if (!sellerProfile || sellerProfile.user.role !== "SELLER") {
    return null
  }

  const { user, ...profile } = sellerProfile

  return {
    ...user,
    sellerProfile: profile,
  }
}

export default async function SellerStorePage({ params }: { params: { slug: string } }) {
  const seller = await getSellerBySlug(params.slug)

  if (!seller) {
    notFound()
  }

  const businessName = seller.sellerProfile?.businessName || `${seller.firstName || ""} ${seller.lastName || ""}`.trim() || "Seller"
  const featuredImage = seller.products[0]?.images.find((image) => image && !image.includes("placeholder.png"))
  const isVerified = seller.sellerProfile?.isVerified

  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-4 pb-16 pt-6 md:pt-9">
        <Link
          href="/sellers"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          All sellers
        </Link>

        <section className="overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm">
          <div className="relative h-40 overflow-hidden bg-gradient-to-br from-enkaji-ink via-enkaji-brown to-enkaji-orange/80 sm:h-56">
            {featuredImage && (
              <>
                <Image
                  src={featuredImage}
                  alt=""
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover opacity-35"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-enkaji-ink/90 via-enkaji-ink/55 to-enkaji-ink/10" />
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-enkaji-ink/85 via-enkaji-ink/50 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 sm:bottom-7 sm:left-8">
              <p className="enkaji-eyebrow text-white/80">Seller storefront</p>
              <p className="mt-1 max-w-2xl font-display text-xl font-semibold text-white/95 sm:text-2xl">
                Good products, from people you can trust.
              </p>
            </div>
          </div>

          <div className="px-5 pb-6 sm:px-8 sm:pb-8">
            <div className="-mt-9 flex flex-col gap-5 sm:-mt-11 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex min-w-0 items-end gap-4">
                <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-2xl border-4 border-card bg-muted shadow-md sm:h-24 sm:w-24">
                  <Image
                    src={seller.imageUrl || "/placeholder-user.jpg"}
                    alt={businessName}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                </div>
                <div className="min-w-0 pb-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    {seller.sellerProfile?.businessType && (
                      <Badge variant="secondary" className="rounded-full text-xs">
                        {seller.sellerProfile.businessType}
                      </Badge>
                    )}
                    {isVerified && (
                      <Badge className="gap-1 rounded-full border border-enkaji-orange/20 bg-enkaji-orange/10 text-xs text-enkaji-orange hover:bg-enkaji-orange/10">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Verified seller
                      </Badge>
                    )}
                  </div>
                  <h1 className="truncate font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                    {businessName}
                  </h1>
                </div>
              </div>
              <CopyStoreLinkButton />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border/70 pt-5 text-sm text-muted-foreground">
              {seller.sellerProfile?.location && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-enkaji-orange" />
                  {seller.sellerProfile.location}
                </span>
              )}
              {seller.sellerProfile?.businessType && (
                <span className="inline-flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-enkaji-orange" />
                  {seller.sellerProfile.businessType}
                </span>
              )}
              <span className="inline-flex items-center gap-2">
                <Package className="h-4 w-4 text-enkaji-orange" />
                {seller.products.length} products
              </span>
              {seller.email && (
                <a href={`mailto:${seller.email}`} className="inline-flex items-center gap-2 transition-colors hover:text-foreground">
                  <Mail className="h-4 w-4 text-enkaji-orange" />
                  Contact seller
                </a>
              )}
              {seller.sellerProfile?.website && (
                <a
                  href={seller.sellerProfile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-foreground"
                >
                  <Globe className="h-4 w-4 text-enkaji-orange" />
                  Website
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              )}
            </div>

            {seller.sellerProfile?.description && (
              <p className="mt-5 max-w-3xl text-sm leading-7 text-muted-foreground sm:text-base">
                {seller.sellerProfile.description}
              </p>
            )}
          </div>
        </section>

        <section id="products" className="scroll-mt-24 pt-10 md:pt-14">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="enkaji-eyebrow mb-1">Made available by {businessName}</p>
              <h2 className="font-display text-2xl font-semibold text-foreground md:text-3xl">Shop this storefront</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              {seller.products.length} {seller.products.length === 1 ? "item" : "items"} available
            </p>
          </div>

          {seller.products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-enkaji-orange/10">
                <ShoppingBag className="h-7 w-7 text-enkaji-orange" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">Products coming soon</h3>
              <p className="mt-2 text-sm text-muted-foreground">This seller hasn&apos;t listed products yet. Check back soon.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {seller.products.map((product) => (
                <Card
                  key={product.id}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border/70 bg-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-enkaji-orange/30 hover:shadow-lg"
                >
                  <Link href={`/products/${product.id}`} className="relative block aspect-[4/3] overflow-hidden bg-muted">
                    <Image
                      src={product.images.find((image) => image && !image.includes("placeholder.png")) || "/placeholder.svg"}
                      alt={product.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    {product.category && (
                      <Badge className="absolute left-3 top-3 rounded-full border-0 bg-card/90 text-foreground shadow-sm backdrop-blur">
                        {product.category.name}
                      </Badge>
                    )}
                  </Link>
                  <CardContent className="flex flex-1 flex-col p-4">
                    <Link href={`/products/${product.id}`} className="min-h-10">
                      <h3 className="line-clamp-2 font-display text-sm font-semibold leading-5 text-foreground transition-colors group-hover:text-enkaji-orange">
                        {product.name}
                      </h3>
                    </Link>
                    <p className="mt-3 font-display text-lg font-bold text-enkaji-orange">
                      KSh {Number(product.price).toLocaleString()}
                    </p>
                    <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                      <Button asChild size="sm" variant="outline" className="w-full">
                        <Link href={`/products/${product.id}`}>Details</Link>
                      </Button>
                      <AddToCartButton productId={product.id} productName={product.name} className="w-full px-2" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>
      <WhatsAppButton />
    </div>
  )
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const seller = await getSellerBySlug(params.slug)

  if (!seller) {
    return { title: "Seller Not Found" }
  }

  const businessName = seller.sellerProfile?.businessName || `${seller.firstName || ""} ${seller.lastName || ""}`.trim()

  return {
    title: `${businessName} - Enkaji Trade Kenya`,
    description: seller.sellerProfile?.description || `Shop products from ${businessName} on Enkaji Trade Kenya`,
  }
}
