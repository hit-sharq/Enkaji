import type { Metadata, Viewport } from "next"
import type { ReactNode } from "react"
import { ClerkProvider } from "@clerk/nextjs"
import { Inter, Sora } from "next/font/google"
import "../../../app/globals.css"

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-sans" })
const sora = Sora({ subsets: ["latin"], display: "swap", variable: "--font-display" })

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
      signInUrl="/sign-in"
      signUpUrl="https://enkaji.vercel.app/sign-up"
      afterSignInUrl="/"
      afterSignUpUrl="/"
    >
      <html lang="en" className={`${inter.variable} ${sora.variable} bg-background`}>
        <body className="font-sans antialiased">
          <main className="min-h-screen">{children}</main>
        </body>
      </html>
    </ClerkProvider>
  )
}
