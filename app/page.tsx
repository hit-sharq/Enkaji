import type { Metadata } from "next"
import { HeroSection } from "@/components/home/hero-section"
import { CategoriesSection } from "@/components/home/categories-section"
import { HotClearanceDeals } from "@/components/home/hot-clearance-deals"
import { ClearanceCTASection } from "@/components/home/clearance-cta-section"
import { FeaturedProducts } from "@/components/home/featured-products"
import { TestimonialsSection } from "@/components/home/testimonials-section"
import { MissionSection } from "@/components/home/mission-section"
import { NewsletterSection } from "@/components/home/newsletter-section"
import { JsonLd } from "@/components/seo/json-ld"
import { appConfig } from "@/lib/app-config"

export const metadata: Metadata = {
  title: "Enkaji Trade Kenya — Good stock. Better value.",
  description:
    "A Kenyan B2B marketplace for wholesale and bulk goods. Connect with verified sellers across all 47 counties, get transparent pricing, and buy with zero-custody Paystack payments.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    title: "Enkaji Trade Kenya — Good stock. Better value.",
    description:
      "A Kenyan B2B marketplace for wholesale and bulk goods. Connect with verified sellers and get transparent pricing.",
    url: "/",
  },
}

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "Enkaji Trade Kenya",
        url: appConfig.APP_URL,
        logo: `${appConfig.APP_URL}/logo.svg`,
        description:
          "Kenyan B2B marketplace connecting businesses with verified sellers across all 47 counties.",
        sameAs: [],
      },
      {
        "@type": "WebSite",
        name: "Enkaji Trade Kenya",
        url: appConfig.APP_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: `${appConfig.APP_URL}/shop?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  }

  return (
    <div className="min-h-screen">
      <JsonLd data={jsonLd} />
      <HeroSection />
      <CategoriesSection />
      <FeaturedProducts />
      <HotClearanceDeals />
      <TestimonialsSection />
      <MissionSection />
      <ClearanceCTASection />
      <NewsletterSection />
    </div>
  )
}
