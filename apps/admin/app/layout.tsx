import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import { ClerkProvider } from "@clerk/nextjs"
import "../../../app/globals.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Enkaji Admin",
  description: "Secure operations portal for the Enkaji marketplace.",
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <ClerkProvider
      domain="enkaji.co.ke"
      isSatellite
      signInUrl="https://www.enkaji.co.ke/sign-in"
      signUpUrl="https://www.enkaji.co.ke/sign-up"
    >
      <html lang="en" className="bg-background">
        <body className="font-sans antialiased">
          <main className="min-h-screen">{children}</main>
        </body>
      </html>
    </ClerkProvider>
  )
}
