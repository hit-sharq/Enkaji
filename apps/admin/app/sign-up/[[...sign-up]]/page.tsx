export default function SignUpPage() {
  const marketplaceUrl = process.env.NEXT_PUBLIC_MARKETPLACE_URL || "https://enkaji.vercel.app"
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-bold">Create an Enkaji account</h1>
        <a className="mt-6 inline-flex rounded-md bg-orange-600 px-4 py-2 text-white" href={`${marketplaceUrl}/sign-up?redirect_url=/admin`}>
          Continue to sign up
        </a>
      </div>
    </main>
  )
}
