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
  userScalable: true,
}

export const metadata: Metadata = {
  title: "Enkaji Trade Kenya | Good stock. Better value.",
  description:
    "A Kenyan business marketplace for surplus stock, clear terms and verified trade. Connect with verified sellers, discover quality products, and grow your business.",
  generator: "v0.app",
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
    <ClerkProvider>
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
