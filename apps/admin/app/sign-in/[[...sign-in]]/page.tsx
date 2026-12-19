"use client"

import { SignIn } from "@clerk/nextjs"
import Link from "next/navigation"

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted">
      <SignIn />
    </div>
  )
}
