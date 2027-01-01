export const revalidate = 60

import type { Metadata } from "next"
import { ProductDetails } from "@/components/products/product-details"
import { WhatsAppButton } from "@/components/ui/whatsapp-button"
import { JsonLd } from "@/components/seo/json-ld"
import { db } from "@/lib/db"
import { appConfig } from "@/lib/app-config"
import { convertProductDecimals } from "@/lib/utils"
import { notFound } from "next/navigation"

async function getProduct(id: string) {
  const product = await db.product.findUnique({
    where: { id },
    include: {
      category: true,
      seller: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          imageUrl: true,
          sellerProfile: true,
        },
      },
      reviews: {
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true,
              imageUrl: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      _count: {
        select: {
          reviews: true,
        },
      },
    },
  })

  if (!product) return null

  const avgRating =
    product.reviews.length > 0
      ? product.reviews.reduce((sum: number, review) => sum + review.rating, 0) / product.reviews.length
      : 0

  // Convert Decimal objects to numbers before returning
  const productWithNumbers = convertProductDecimals({
    ...product,
    avgRating: Math.round(avgRating * 10) / 10,
  })

  return productWithNumbers
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const product = await db.product.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      name: true,
      description: true,
      price: true,
      brand: true,
      images: true,
      category: { select: { name: true } },
      seller: { select: { sellerProfile: { select: { businessName: true } } } },
    },
  })

  if (!product) {
    return { title: "Product Not Found" }
  }

  const sellerName = product.seller?.sellerProfile?.businessName ?? "Seller"
  const title = `${product.name} — ${sellerName}`
  const description =
    product.description?.slice(0, 160) ||
    `${product.name} from ${sellerName} on Enkaji Trade Kenya. ${product.category?.name ?? "General goods"}.`
  const image = product.images?.[0]

  return {
    title,
    description,
    alternates: { canonical: `/products/${product.id}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: `/products/${product.id}`,
      images: image ? [{ url: image, width: 1200, height: 630, alt: product.name }] : undefined,
      siteName: "Enkaji Trade Kenya",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  }
}

export default async function ProductPage({ params }: { params: { id: string } }) {
  const product = await getProduct(params.id)

  if (!product) {
    notFound()
  }

  const sellerName = product.seller?.sellerProfile?.businessName ?? "Seller"
  const canonicalUrl = `${appConfig.APP_URL}/products/${product.id}`

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images?.slice(0, 5),
    sku: product.sku ?? undefined,
    brand: product.brand ? { "@type": "Brand", name: product.brand } : undefined,
    offers: {
      "@type": "Offer",
      url: canonicalUrl,
      priceCurrency: "KES",
      price: String(product.price),
      availability:
        product.stockStatus === "IN_STOCK" ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: sellerName },
    },
    ...(product.avgRating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: product.avgRating, ratingCount: product._count?.reviews ?? 0 } } : {}),
  }

  return (
    <div className="min-h-screen bg-background">
      <JsonLd data={jsonLd} />
      <main>
        <ProductDetails product={product} />
      </main>
      <WhatsAppButton />
    </div>
  )
}
