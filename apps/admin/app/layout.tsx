import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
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
    <html lang="en" className="bg-background">
      <body className="font-sans antialiased">
        <main className="min-h-screen">{children}</main>
      </body>
    </html>
  )
}
