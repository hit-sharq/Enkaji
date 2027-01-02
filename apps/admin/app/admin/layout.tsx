"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useClerk } from "@clerk/nextjs"
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  CreditCard,
  BarChart3,
  Shield,
  Settings,
  LogOut,
  Menu,
} from "lucide-react"

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/payouts", label: "Payouts", icon: CreditCard },
  { href: "/admin/coupons", label: "Coupons", icon: BarChart3 },
  { href: "/admin/blog", label: "Blog", icon: Package },
  { href: "/admin/reviews", label: "Reviews", icon: Shield },
  { href: "/admin/testimonials", label: "Testimonials", icon: Shield },
  { href: "/admin/app-version", label: "App Version", icon: Settings },
  { href: "/admin/settings", label: "Settings", icon: Settings },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { signOut } = useClerk()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [loading, setLoading] = useState(true)
  const [authorized, setAuthorized] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [accessDenied, setAccessDenied] = useState(false)
  const [checkFailed, setCheckFailed] = useState(false)
  const [user, setUser] = useState<{ firstName?: string; lastName?: string; imageUrl?: string } | null>(null)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      try {
        const response = await fetch("/api/auth/check-admin", { cache: "no-store" })
        if (!response.ok) throw new Error(`Admin check failed (${response.status})`)
        const data = await response.json() as {
          isAdmin: boolean
          user: { firstName?: string; lastName?: string; imageUrl?: string } | null
        }
        if (!mounted) return
        if (!data.user) {
          setRedirecting(true)
          router.replace("/sign-in")
          return
        }
        if (!data.isAdmin) {
          setAccessDenied(true)
          return
        }
        setUser(data.user)
        setAuthorized(true)
      } catch (error) {
        console.error("Failed to verify admin access:", error)
        if (mounted) setCheckFailed(true)
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [router])

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Checking admin access…</main>
  }
  if (redirecting) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Redirecting to sign in…</main>
  }
  if (checkFailed) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
        <p>We couldn’t verify your admin access. Please try again.</p>
        <button className="rounded-md bg-orange-600 px-4 py-2 text-white" onClick={() => window.location.reload()}>
          Try again
        </button>
      </main>
    )
  }
  if (accessDenied) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
        <p>This account does not have admin access.</p>
        <button className="rounded-md bg-orange-600 px-4 py-2 text-white" onClick={() => signOut({ redirectUrl: "/sign-in" })}>
          Sign out
        </button>
      </main>
    )
  }
  if (!authorized) {
    return null
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-border transition-transform duration-300 shadow-sm sm:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center justify-between px-4 border-b border-border">
          <Link href="/admin" className="font-display font-bold text-foreground">
            Enkaji<span className="text-orange-500">Admin</span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
        <nav className="h-full overflow-y-auto p-4 space-y-1">
          {NAV.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href || pathname.startsWith(item.href + "/")
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-orange-50 text-orange-700"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="p-4 border-t border-border">
          <button
            onClick={() => signOut({ redirectUrl: "/sign-in" })}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="flex h-16 items-center justify-between px-6 border-b border-border bg-white/50">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSidebarOpen((o) => !o)}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-semibold text-foreground">Admin Panel</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground hidden sm:block">
              {user?.firstName} {user?.lastName}
            </span>
            {user?.imageUrl && (
              <img
                src={user.imageUrl}
                alt="avatar"
                className="w-8 h-8 rounded-full border border-border"
              />
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
