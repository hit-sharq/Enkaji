import type { Metadata } from "next"
import { ProductGrid } from "@/components/shop/product-grid"
import { ShopFilters } from "@/components/shop/shop-filters"
import { WhatsAppButton } from "@/components/ui/whatsapp-button"
import { db } from "@/lib/db"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"

export const metadata: Metadata = {
  title: "Shop Wholesale & Bulk Goods",
  description:
    "Browse wholesale and bulk products across Kenya on Enkaji Trade Kenya. Filter by category, price and brand to find stock at the best value.",
  alternates: { canonical: "/shop" },
}

async function getCategories() {
  return await db.category.findMany({
    include: {
      _count: {
        select: {
          products: {
            where: {
              isActive: true,
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  })
}

async function getProductsCount() {
  return await db.product.count({
    where: {
      isActive: true,
      isShopApproved: true,
    },
  })
}

function ShopPageSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <Skeleton className="h-10 w-80 mb-4" />
        <Skeleton className="h-6 w-96" />
      </div>
      <div className="flex flex-col lg:flex-row gap-8">
        <aside className="lg:w-1/4">
          <Skeleton className="h-96 w-full" />
        </aside>
        <div className="lg:w-3/4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-square w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const [categories, productsCount] = await Promise.all([getCategories(), getProductsCount()])

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section — procurement band */}
      <section className="bg-card border-b border-border py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <span className="enkaji-eyebrow">Marketplace</span>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                Clearance Deals & Wholesale Stock
              </h1>
              <p className="mt-3 text-muted-foreground">
                Browse {productsCount.toLocaleString()}+ products from sellers liquidating surplus stock and listing through our system.
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-enkaji-orange"></div>
                <span className="text-foreground/80">Verified Suppliers</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-enkaji-orange"></div>
                <span className="text-foreground/80">Clearance Deals</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-enkaji-orange"></div>
                <span className="text-foreground/80">Trade Assurance</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="container mx-auto px-4 py-16">
        <Suspense fallback={<ShopPageSkeleton />}>
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Filters Sidebar */}
            <aside className="lg:w-1/4">
              <div className="sticky top-4">
                <ShopFilters categories={categories} />
              </div>
            </aside>

            {/* Products Grid */}
            <div className="lg:w-3/4">
              <ProductGrid searchParams={searchParams} />
            </div>
          </div>
        </Suspense>
      </main>

      <WhatsAppButton />
    </div>
  )
}
