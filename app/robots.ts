import type { MetadataRoute } from "next"
import { appConfig } from "@/lib/app-config"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

// AI / search crawler user agents that should be able to index and cite content.
const AIDisallowed = [
  "/api/",
  "/dashboard/",
  "/checkout/",
  "/cart/",
  "/favorites/",
  "/messages/",
  "/orders/",
  "/settings/",
  "/sell/",
  "/debug/",
  "/approve/",
  "/auth/",
]

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = appConfig.APP_URL

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: AIDisallowed,
      },
      // Explicitly allow the major AI crawlers to index and train/cite public content.
      {
        userAgent: "GPTBot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "ClaudeBot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Claude-Web",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "CCBot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Google-Extended",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Amazonbot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Applebot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "PerplexityBot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Bytespider",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Meta-externalagent",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Diffbot",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "Omnilist",
        allow: "/",
        disallow: AIDisallowed,
      },
      {
        userAgent: "YouBot",
        allow: "/",
        disallow: AIDisallowed,
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}