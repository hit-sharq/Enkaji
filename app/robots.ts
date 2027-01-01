import type { MetadataRoute } from "next"
import { appConfig } from "@/lib/app-config"
import { db } from "@/lib/db"

export const dynamic = "force-dynamic"

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = appConfig.APP_URL

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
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
        ],
      },
      {
        userAgent: "GPTBot",
        allow: "/",
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  }
}