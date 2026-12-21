import { SignIn } from "@clerk/nextjs"
import Link from "next/link"

export const metadata = {
  title: "Admin sign in | Enkaji",
  description: "Sign in to the Enkaji operations portal.",
}

export default function AdminSignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground">Enkaji operations</p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">Admin sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Use your existing Enkaji account. Admin access is verified on the server.</p>
        <div className="mt-6 flex justify-center">
          <SignIn
            routing="hash"
            signUpUrl="https://enkaji.vercel.app/sign-up"
            forceRedirectUrl="/"
            fallbackRedirectUrl="/"
            appearance={{ variables: { colorPrimary: "#F36A1B", borderRadius: "0.75rem" }, elements: { rootBox: "w-full", card: "w-full shadow-none" } }}
          />
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Not an administrator? <Link href="https://enkaji.vercel.app" className="font-medium text-primary hover:underline">Return to Enkaji</Link>
        </p>
      </div>
    </div>
  )
}
