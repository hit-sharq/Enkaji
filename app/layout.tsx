import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Sora } from "next/font/google"
import "./globals.css"
import { ClerkProvider } from "@clerk/nextjs"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "sonner"
import { Toaster as ShadcnToaster } from "@/components/ui/toaster"
import { CartProvider } from "@/components/providers/cart-provider"
import { Header } from "@/components/layout/header"
import { Footer } from "@/components/layout/footer"
import { ErrorReporter } from "@/components/error-reporter"
import { appConfig } from "@/lib/app-config"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  variable: "--font-sans",
})

const sora = Sora({
  subsets: ["latin"],
  display: "swap",
  preload: true,
  variable: "--font-display",
})

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0b" },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL(appConfig.APP_URL),
  title: {
    default: "Enkaji Trade Kenya — Good stock. Better value.",
    template: "%s | Enkaji Trade Kenya",
  },
  description:
    "Enkaji Trade Kenya is a B2B marketplace connecting businesses with verified sellers across all 47 counties. Buy surplus stock, wholesale and bulk goods with transparent pricing, verified trade and zero-custody Paystack payments.",
  applicationName: "Enkaji Trade Kenya",
  generator: "Next.js",
  keywords: [
    "Kenya B2B marketplace",
    "wholesale Kenya",
    "bulk orders Kenya",
    "verified suppliers Kenya",
    "surplus stock Kenya",
    "Enkaji",
    "buy wholesale Kenya",
    "RFQ Kenya",
    "county price index Kenya",
  ],
  authors: [{ name: "Enkaji Trade Kenya" }],
  category: "Business",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: "/",
    siteName: "Enkaji Trade Kenya",
    title: "Enkaji Trade Kenya — Good stock. Better value.",
    description:
      "A Kenyan B2B marketplace for wholesale and bulk goods. Connect with verified sellers, get transparent pricing, and buy with confidence.",
    images: [
      {
        url: "/og-default.png",
        width: 1200,
        height: 630,
        alt: "Enkaji Trade Kenya — Good stock. Better value.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Enkaji Trade Kenya — Good stock. Better value.",
    description:
      "A Kenyan B2B marketplace for wholesale and bulk goods. Connect with verified sellers and get transparent pricing.",
    images: ["/og-default.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": "-1",
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // Add once you have verified Search Console / Bing Webmaster properties.
    // google: "your-google-verification-token",
    // yandex: "your-yandex-verification-token",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ClerkProvider allowedRedirectOrigins={["https://enkaji-admin.vercel.app"]}>
      <html lang="en" suppressHydrationWarning className={`${inter.variable} ${sora.variable} bg-background`}>
        <body className="font-sans antialiased">
          <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
            <CartProvider>
              <Header />
              <main className="site-page min-h-screen">{children}</main>
              <Footer />
              <ErrorReporter />
              <Toaster />
              <ShadcnToaster />
            </CartProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  )
}