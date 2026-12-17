"use client"

import { useEffect, useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle2, Truck, ShieldCheck, Package, ShoppingBag } from "lucide-react"
import { formatDualCurrency } from "@/lib/currency"

export default function CheckoutSuccessPage() {
  const router = useRouter()
  const [order, setOrder] = useState<any>(null)

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search)
    const orderId = searchParams.get("order_id") || searchParams.get("orderId") || searchParams.get("id")

    if (orderId) {
      setOrder({
        id: orderId,
        orderNumber: orderId,
        status: "confirmed",
        total: 0,
        items: [],
      })
    }
  }, [])

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <div className="flex flex-col items-center justify-center text-center mb-8">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground mb-2">Payment Successful!</h1>
            <p className="text-muted-foreground">Your order has been placed successfully.</p>
          </div>

          <Card className="rounded-2xl border border-border shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5 text-enkaji-orange" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-muted-foreground">Order Number:</span>
                <span className="font-medium text-foreground">#{order?.orderNumber || "N/A"}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground">Status</span>
                <span className="font-medium text-green-600">Paid</span>
              </div>
            </CardContent>
          </Card>

          <div className="mt-8 text-center">
            <Button asChild className="rounded-full bg-enkaji-orange font-semibold text-enkaji-ink shadow-lg hover:bg-enkaji-orange/90">
              <Link href="/shop">
                <ShoppingBag className="mr-2 h-5 w-5" />
                Browse More Products
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  )
}
