import type { MetadataRoute } from "next"
import { appConfig } from "@/lib/app-config"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appConfig.APP_URL
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/rfq`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/bulk-orders`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/sellers`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/blog`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/faq`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/trade-assurance`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/shipping-info`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/returns-refunds`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/county-prices`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/backhaul`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/group-deals`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/business-solutions`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/testimonials`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${base}/download`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ]

  try {
    const [categories, sellers, products, posts] = await Promise.all([
      db.category.findMany({
        where: { products: { some: { isActive: true, isShopApproved: true } } },
        select: { slug: true, updatedAt: true },
        take: 200,
      }),
      db.sellerProfile.findMany({
        where: { isVerified: true },
        select: { slug: true, updatedAt: true },
        take: 500,
      }),
      db.product.findMany({
        where: { isActive: true, isShopApproved: true },
        select: { id: true, updatedAt: true },
        take: 5000,
      }),
      db.blogPost.findMany({
        where: { status: "PUBLISHED" },
        select: { slug: true, publishedAt: true, updatedAt: true },
        take: 1000,
      }),
    ])

    return [
      ...staticRoutes,
      ...categories.map((c) => ({
        url: `${base}/categories/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
      ...sellers.map((s) => ({
        url: `${base}/sellers/${s.slug}`,
        lastModified: s.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...products.map((p) => ({
        url: `${base}/products/${p.id}`,
        lastModified: p.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.6,
      })),
      ...posts.map((post) => ({
        url: `${base}/blog/${post.slug}`,
        lastModified: post.publishedAt ?? post.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      })),
    ]
  } catch (error) {
    // If the database is unreachable, still return the static routes.
    console.error("Sitemap DB query failed:", error)
    return staticRoutes
  }
}