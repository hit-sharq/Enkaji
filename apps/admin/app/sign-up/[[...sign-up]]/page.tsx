import { SignUp } from "@clerk/nextjs"

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
      <div className="w-full max-w-md space-y-5 rounded-xl border bg-background p-6 shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Create an Enkaji account</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Admin access is granted separately; creating an account does not grant admin permissions.
          </p>
        </div>
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/admin/approvals"
        />
      </div>
    </main>
  )
}
