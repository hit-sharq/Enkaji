import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { isUserAdmin } from "@/lib/auth"

export default async function AdminPage() {
  const { userId } = await auth()
  const marketplaceUrl = process.env.NEXT_PUBLIC_MARKETPLACE_URL || "https://enkaji.vercel.app"

  if (!userId) {
    redirect("/sign-in")
  }

  const isAdmin = await isUserAdmin(userId)

  if (!isAdmin) {
    redirect(new URL("/dashboard", marketplaceUrl).toString())
  }

  redirect("/admin/approvals")
}
