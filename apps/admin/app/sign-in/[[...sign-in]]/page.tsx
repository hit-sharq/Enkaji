import { SignIn } from "@clerk/nextjs"

export const metadata = {
  title: "Admin sign in | Enkaji",
  description: "Sign in to the Enkaji operations portal.",
}

export default function AdminSignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-md space-y-5 rounded-xl border bg-background p-6 shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Enkaji Admin</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sign in with your Enkaji account.</p>
        </div>
        <SignIn
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/admin/approvals"
        />
      </div>
    </main>
  )
}
