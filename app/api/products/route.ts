import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/db"
import { SUBSCRIPTION_PLANS } from "@/lib/subscription-plans"
import { getCurrentUser } from "@/lib/auth"
import { productSchema } from "@/lib/validation"
import { handleApiError, ValidationError, AuthenticationError } from "@/lib/error"
import { apiRateLimit } from "@/lib/rate-limit"
import { isSubscriptionActive } from "@/lib/subscription"
import { checkSubscriptionNotifications } from "@/lib/subscription-notifications"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const requestedPage = Number.parseInt(searchParams.get("page") || "1", 10)
    const requestedLimit = Number.parseInt(searchParams.get("limit") || "12", 10)
    const page = Number.isFinite(requestedPage) ? Math.max(requestedPage, 1) : 1
    const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(requestedLimit, 1), 50) : 12
    const category = searchParams.get("category")
    const search = searchParams.get("search")
    const minPrice = searchParams.get("minPrice")
    const maxPrice = searchParams.get("maxPrice")
    const minRating = searchParams.get("minRating")
    const location = searchParams.get("location") // city or region
    const clearance = searchParams.get("clearance")
    const clearanceReason = searchParams.get("clearanceReason")
    const featured = searchParams.get("featured")
    const sortBy = searchParams.get("sortBy") || "newest"
    const sortOrder = searchParams.get("sortOrder") || "desc"

    const skip = (page - 1) * limit

    const where: any = {
      isActive: true,
      isShopApproved: true, // Only show shop-approved products
    }

    if (clearance === "true") {
      where.isClearance = true
    }

    if (clearanceReason) {
      where.clearanceReason = clearanceReason
    }

    if (category) {
      where.categoryId = category
    }

    const categoryName = searchParams.get("categoryName")
    if (categoryName) {
      where.category = {
        name: { contains: categoryName, mode: "insensitive" }
      }
    }

    const excludeId = searchParams.get("exclude")
    if (excludeId) {
      where.id = { not: excludeId }
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ]
    }

    if (minPrice || maxPrice) {
      where.price = {}
      if (minPrice) where.price.gte = Number.parseFloat(minPrice)
      if (maxPrice) where.price.lte = Number.parseFloat(maxPrice)
    }

    if (minRating) {
      where.avgRating = { gte: Number.parseFloat(minRating) }
    }

    if (location) {
      // Filter by seller's location (city or county)
      where.seller = {
        OR: [
          { city: { contains: location, mode: "insensitive" } },
          { county: { contains: location, mode: "insensitive" } },
        ],
      }
    }

     if (featured === "true") {
       where.isFeatured = true
     }

    // Map sortBy values to actual database fields
    const sortMapping: { [key: string]: string } = {
      newest: "createdAt",
      oldest: "createdAt",
      "price-low": "price",
      "price-high": "price",
      name: "name",
      popular: "createdAt", // You can change this to a popularity field if you have one
    }

    const actualSortField = sortMapping[sortBy] || "createdAt"

    // Determine sort order based on sortBy
    let actualSortOrder: "asc" | "desc" = "desc"
    if (sortBy === "oldest") actualSortOrder = "asc"
    if (sortBy === "price-low") actualSortOrder = "asc"
    if (sortBy === "price-high") actualSortOrder = "desc"
    if (sortBy === "name") actualSortOrder = "asc"

     const [products, total] = await Promise.all([
       prisma.product.findMany({
         where,
         include: {
           category: {
             select: {
               id: true,
               name: true,
               slug: true,
             },
           },
           seller: {
             select: {
               id: true,
               firstName: true,
               lastName: true,
               imageUrl: true,
               sellerProfile: {
                 select: {
                   businessName: true,
                   location: true,
                   isVerified: true,
                 },
               },
             },
           },
           _count: {
             select: {
               favorites: true,
               reviews: true,
             },
           },
         },
         orderBy: {
           [actualSortField]: actualSortOrder,
         },
         skip,
         take: limit,
       }),
       prisma.product.count({ where }),
     ])

     const ratings = products.length
       ? await prisma.review.groupBy({
           by: ["productId"],
           where: { productId: { in: products.map((product) => product.id) } },
           _avg: { rating: true },
         })
       : []
     const averageRatingByProduct = new Map(
       ratings.map((rating) => [rating.productId, rating._avg.rating || 0]),
     )

     const productsWithRating = products.map((product) => {
         const seller = {
           id: product.seller.id,
           firstName: product.seller.firstName,
           lastName: product.seller.lastName,
           imageUrl: product.seller.imageUrl,
           businessName: product.seller.sellerProfile?.businessName || null,
           location: product.seller.sellerProfile?.location || null,
           isVerified: product.seller.sellerProfile?.isVerified || false,
         }
         
         return {
           ...product,
           seller,
           avgRating: averageRatingByProduct.get(product.id) || 0,
         }
     })

     const serializedProducts = productsWithRating.map((product) => ({
       ...product,
       price: Number(product.price),
       comparePrice: product.comparePrice ? Number(product.comparePrice) : null,
       weight: product.weight ? Number(product.weight) : null,
     }))

    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      products: serializedProducts,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    })
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting
    const rateLimitResult = await apiRateLimit(request)
    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": rateLimitResult.remaining.toString(),
            "X-RateLimit-Reset": rateLimitResult.resetTime?.toString() || "",
          },
        },
      )
    }

    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    if (user.role !== "SELLER") {
      throw new ValidationError("Only sellers can create products")
    }

    // Check subscription status and product limits
    const subscription = await prisma.sellerSubscription.findUnique({
      where: { sellerId: user.id }
    })

    if (subscription) {
      await checkSubscriptionNotifications(subscription, user)
    }

    if (!subscription || !isSubscriptionActive(subscription)) {
      throw new ValidationError("You need an active subscription to create products. Please subscribe to a plan.")
    }

    // Check product limits based on plan
    const productCount = await prisma.product.count({
      where: { sellerId: user.id }
    })

    const maxProducts = SUBSCRIPTION_PLANS[subscription.plan]?.maxProducts ?? SUBSCRIPTION_PLANS.BASIC.maxProducts
    if (maxProducts !== -1 && productCount >= maxProducts) {
      throw new ValidationError(`You have reached the maximum number of products (${maxProducts}) for your ${subscription.plan} plan. Please upgrade to add more products.`)
    }

    const body = await request.json()

    // Debug: Log the received data
    console.log("Received product data:", body)
    console.log("Category ID received:", body.categoryId)

    const validatedData = productSchema.parse(body)

    // Check if category exists
    const category = await prisma.category.findUnique({
      where: { id: validatedData.categoryId },
    })

    if (!category) {
      throw new ValidationError(`Invalid category: ${validatedData.categoryId}`)
    }

    const product = await prisma.product.create({
      data: {
        ...validatedData,
        sellerId: user.id,
        isActive: true, // Auto-visible on seller profile
        isShopApproved: true, // Auto-approved for shop (no admin approval required)
        clearanceEndDate: validatedData.clearanceEndDate
          ? new Date(validatedData.clearanceEndDate)
          : undefined,
      },
      include: {
        category: true,
        seller: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return NextResponse.json(product, { status: 201 })
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}
