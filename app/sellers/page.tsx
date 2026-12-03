import { prisma } from "@/lib/db"
import { SellerGrid } from "@/components/sellers/seller-grid"
import { SellerFilters } from "@/components/sellers/seller-filters"
import { Search, MapPin, TrendingUp, Store, ShieldCheck } from "lucide-react"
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
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-br from-enkaji-cream via-background to-white">
        <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full bg-enkaji-orange/10 blur-3xl" />
        <div className="container relative mx-auto px-4 py-14 md:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-enkaji-orange/20 bg-card/80 px-4 py-2 text-sm font-medium text-foreground shadow-sm">
              <ShieldCheck className="h-4 w-4 text-enkaji-orange" />
              Kenya&apos;s verified business community
            </div>
            <h1 className="font-display text-4xl font-semibold tracking-tight text-foreground md:text-6xl">
              Meet the sellers behind <span className="text-enkaji-orange">the good stuff.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted-foreground md:text-lg">
              Browse independent businesses, explore their products, and connect directly with trusted suppliers across Kenya.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Store className="h-4 w-4 text-enkaji-orange" />
                {stats.totalSellers.toLocaleString()} businesses
              </span>
              <span className="inline-flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-enkaji-orange" />
                {stats.verifiedSellers.toLocaleString()} verified
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-enkaji-orange" />
                {stats.locations.toLocaleString()} locations
              </span>
              <span className="inline-flex items-center gap-2">
                <Search className="h-4 w-4 text-enkaji-orange" />
                {stats.businessTypes.toLocaleString()} business types
              </span>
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

