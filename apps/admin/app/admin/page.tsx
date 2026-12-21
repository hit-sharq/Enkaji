import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { AdminDashboard } from "@/components/dashboard/admin-dashboard"
import { isUserAdmin } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Truck, Tag, Wallet } from "lucide-react"
import Link from "next/link"
import { db } from "@/lib/db"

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

  // Get the current user with all required fields
  const currentUser = await db.user.findUnique({
    where: { clerkId: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      imageUrl: true,
    },
  })

  if (!currentUser) {
    redirect("/sign-in")
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
          <Link href={`${marketplaceUrl}/dashboard`}>
            <Button variant="outline" className="mb-4 border-enkaji-orange/50 text-enkaji-orange hover:bg-enkaji-orange/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
        <div className="mb-8 flex items-start justify-between">
          <div>
            <p className="enkaji-eyebrow mb-2 block">Admin</p>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground mb-2">Admin Dashboard</h1>
            <p className="text-muted-foreground">Manage users, products, and monitor platform performance</p>
          </div>
          <div className="flex gap-2 flex-wrap justify-end">
            <Link href="/admin/lumyn">
              <Button variant="outline" className="gap-2 border-enkaji-orange/50 text-enkaji-orange hover:bg-enkaji-orange/10">
                <Truck className="w-4 h-4" />
                Lumyn Flow
              </Button>
            </Link>
            <Link href="/admin/payouts">
              <Button variant="outline" className="gap-2 border-enkaji-orange/50 text-enkaji-orange hover:bg-enkaji-orange/10">
                <Wallet className="w-4 h-4" />
                Payouts
              </Button>
            </Link>
            <Link href="/admin/coupons">
              <Button variant="outline" className="gap-2 border-enkaji-orange/50 text-enkaji-orange hover:bg-enkaji-orange/10">
                <Tag className="w-4 h-4" />
                Coupons
              </Button>
            </Link>
          </div>
      </div>
      <AdminDashboard user={currentUser} />
    </div>
  )
}
