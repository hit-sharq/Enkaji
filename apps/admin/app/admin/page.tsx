import { db } from "@/lib/db"
import { requireAdmin } from "@/lib/auth"

export const dynamic = "force-dynamic"

export default async function AdminDashboardPage() {
  await requireAdmin()

  const [usersCount, productsCount, ordersCount] = await Promise.all([
    db.user.count(),
    db.product.count().catch(() => 0),
    db.order.count().catch(() => 0),
  ])

  const stat = (label: string, value: number | string, desc: string) => (
    <div className="rounded-xl border border-border bg-white p-6 shadow-sm">
      <div className="flex flex-row items-center justify-between">
        <dt className="text-sm font-medium text-foreground">{label}</dt>
        <dd className="text-2xl font-bold text-foreground">{value}</dd>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{desc}</p>
    </div>
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">Manage your marketplace from here.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stat("Total Users", usersCount, "Registered accounts")}
        {stat("Products", productsCount, "Active listings")}
        {stat("Orders", ordersCount, "Total orders placed")}
      </div>

      <div className="rounded-xl border border-border bg-white p-6 shadow-sm">
        <h2 className="text-sm font-medium text-foreground mb-4">Quick actions</h2>
        <div className="flex flex-wrap gap-3">
          <a
            href="/admin/users"
            className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            View users
          </a>
          <a
            href="/admin/orders"
            className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            View orders
          </a>
          <a
            href="/admin/payouts"
            className="rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Manage payouts
          </a>
        </div>
      </div>
    </div>
  )
}
