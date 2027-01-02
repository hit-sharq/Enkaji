export const metadata = {
  title: "Admin sign in | Enkaji",
  description: "Sign in to the Enkaji operations portal.",
}

export default function AdminSignInPage() {
  const marketplaceUrl = process.env.NEXT_PUBLIC_MARKETPLACE_URL || "https://enkaji.vercel.app"
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">Enkaji Admin</h1>
        <p className="mt-2 text-muted-foreground">Sign in through the marketplace account portal, then return here.</p>
        <a className="mt-6 inline-flex rounded-md bg-orange-600 px-4 py-2 text-white" href={`${marketplaceUrl}/sign-in?redirect_url=/admin`}>
          Continue to sign in
        </a>
      </div>
    </main>
  )
}
