"use client"

import { useEffect, useState } from "react"
import { useAuth, useUser, SignedIn, SignedOut, RedirectToSignIn } from "@clerk/nextjs"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Users,
  Package,
  ShoppingCart,
  CreditCard,
  BarChart3,
  Wallet,
  Shield,
  Settings,
  LogOut,
  Menu,
} from "lucide-react"
import { db } from "@/lib/db"
import { isUserAdmin } from "@/lib/auth"

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/payouts", label: "Payouts", icon: CreditCard },
  { href: "/admin/coupons", label: "Coupons", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, isLoaded, isSignedIn } = useUser()
  const { signOut } = useAuth()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    ;(async () => {
      if (!isLoaded) return
      try {
        const admin = await isUserAdmin(user?.id || "")
        if (mounted) setIsAdmin(admin)
      } finally {
        if (mounted) setLoading(false)
      }
    })()
    return () => {
      mounted = false
    }
  }, [isLoaded, user?.id])

  if (loading || !isSignedIn) {
    return <RedirectToSignIn />
  }

  if (!isAdmin) {
    return (
      <div className="flex h-screen flex-col items-center justify-center text-center p-6">
        <Shield className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-xl font-semibold text-foreground">Admin access required</h1>
        <p className="text-sm text-muted-foreground mt-2">
          Your account is not authorized to view the admin panel.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-border transition-transform duration-300 shadow-sm sm:translate-x-0 translate-x-full sm:sidebar-open:translate-x-0">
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
            onClick={() => signOut()}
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
