import { prisma } from "@/lib/db"
import { SellerGrid } from "@/components/sellers/seller-grid"
import { SellerFilters } from "@/components/sellers/seller-filters"
import Link from "next/link"
import { ArrowRight, ShieldCheck } from "lucide-react"
import { Suspense } from "react"
import type { Prisma } from "@prisma/client"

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

async function getSellers(searchParams: any) {
  const { search, location, businessType, verified } = searchParams

  // Build the where clause properly with Prisma types
  const whereClause: Prisma.UserWhereInput = {
    role: "SELLER",
  }

  // Always filter for verified sellers - unverified sellers should not appear in the sellers page
  // and ensure sellerProfile exists
  const sellerProfileFilter: Prisma.SellerProfileWhereInput = {
    isVerified: true,
  }

  // Add location filter if provided and not "All Locations"
  if (location && location !== "All Locations") {
    sellerProfileFilter.location = {
      contains: location,
      mode: "insensitive",
    }
  }

  // Add business type filter if provided and not "All Types"
  if (businessType && businessType !== "All Types") {
    sellerProfileFilter.businessType = businessType
  }

  // Apply sellerProfile filter
  whereClause.sellerProfile = {
    is: sellerProfileFilter,
  }

  // Add search filter if provided
  if (search) {
    whereClause.OR = [
      { firstName: { contains: search, mode: "insensitive" } },
      { lastName: { contains: search, mode: "insensitive" } },
      { sellerProfile: { businessName: { contains: search, mode: "insensitive" } } },
    ]
  }

  const sellers = await prisma.user.findMany({
    where: whereClause,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      imageUrl: true,
      sellerProfile: {
        select: {
          businessName: true,
          slug: true,
          description: true,
          location: true,
          businessType: true,
          website: true,
          isVerified: true,
        },
      },
      products: {
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          price: true,
          images: true,
        },
        take: 6,
      },
      _count: {
        select: { products: { where: { isActive: true } } },
      },
    },
    orderBy: [{ sellerProfile: { isVerified: "desc" } }, { createdAt: "desc" }],
  })

  // Convert Decimal to number for price
  const sellersWithNumberPrice: Seller[] = sellers.map((seller) => ({
    ...seller,
    products: seller.products.map((product) => ({
      ...product,
      price: Number(product.price),
    })),
    sellerProfile: seller.sellerProfile
      ? {
          businessName: seller.sellerProfile.businessName,
          slug: seller.sellerProfile.slug,
          description: seller.sellerProfile.description,
          location: seller.sellerProfile.location,
          businessType: seller.sellerProfile.businessType,
          website: seller.sellerProfile.website,
          isVerified: seller.sellerProfile.isVerified,
        }
      : null,
  }))

  return sellersWithNumberPrice
}

async function getSellerStats() {
  const [totalSellers, verifiedSellers, locations, businessTypes] = await Promise.all([
    // Count total sellers
    prisma.user.count({
      where: {
        role: "SELLER",
        sellerProfile: { isNot: null },
      },
    }),
    // Count verified sellers - need to use sellerProfile count instead
    prisma.sellerProfile.count({
      where: {
        isVerified: true,
      },
    }),
    // Get unique locations
    prisma.sellerProfile.groupBy({
      by: ["location"],
      where: {
        location: { not: "" },
      },
      _count: true,
    }),
    // Get unique business types
    prisma.sellerProfile.groupBy({
      by: ["businessType"],
      where: {
        businessType: { not: "" },
      },
      _count: true,
    }),
  ])

  return {
    totalSellers,
    verifiedSellers,
    locations: locations.length,
    businessTypes: businessTypes.length,
  }
}

export default async function SellersPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined }
}) {
  const sellers = await getSellers(searchParams)
  const stats = await getSellerStats()

  return (
    <>
      <section className="border-b border-border/70 bg-enkaji-cream">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="grid items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
            <div className="max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-enkaji-orange" />
                Kenya&apos;s verified business community
              </div>
              <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground text-balance md:text-6xl">
                Meet the sellers behind <span className="text-enkaji-orange">the good stuff.</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
                Browse independent businesses, explore their products, and connect directly with trusted suppliers across Kenya.
              </p>
              <Link
                href="/sell"
                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-foreground transition-colors hover:text-enkaji-orange"
              >
                Start selling on Enkaji <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-x-8 gap-y-6 border-t border-border/70 pt-6 sm:grid-cols-4 lg:max-w-[440px] lg:grid-cols-2 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <div>
                <p className="font-display text-2xl font-semibold text-foreground md:text-3xl">{stats.totalSellers.toLocaleString()}</p>
                <p className="mt-1 text-sm text-muted-foreground">Businesses</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-foreground md:text-3xl">{stats.verifiedSellers.toLocaleString()}</p>
                <p className="mt-1 text-sm text-muted-foreground">Verified sellers</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-foreground md:text-3xl">{stats.locations.toLocaleString()}</p>
                <p className="mt-1 text-sm text-muted-foreground">Locations</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-foreground md:text-3xl">{stats.businessTypes.toLocaleString()}</p>
                <p className="mt-1 text-sm text-muted-foreground">Business types</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-10 md:py-14">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 gap-7 lg:grid-cols-[280px_minmax(0,1fr)]">
            {/* Filters Sidebar */}
            <div>
              <Suspense fallback={<div className="h-96 bg-card rounded-xl animate-pulse" />}>
                <SellerFilters />
              </Suspense>
            </div>

            {/* Sellers Grid */}
            <div className="min-w-0">
              <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="enkaji-eyebrow mb-1">Find your next supplier</p>
                  <h2 className="font-display text-2xl font-semibold text-foreground md:text-3xl">
                    {sellers.length} {sellers.length === 1 ? "seller" : "sellers"}
                  </h2>
                </div>
                {typeof searchParams.search === "string" && searchParams.search && (
                  <p className="text-sm text-muted-foreground">Showing results for “{searchParams.search}”</p>
                )}
              </div>

              <Suspense
                fallback={
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="h-[420px] animate-pulse rounded-2xl bg-card" />
                    ))}
                  </div>
                }
              >
                <SellerGrid sellers={sellers} />
              </Suspense>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

