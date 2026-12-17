"use client"

import { useRouter, usePathname } from "next/navigation"
import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle2, Truck, ShieldCheck, Package } from "lucide-react"
import { formatDualCurrency } from "@/lib/currency"
import { ProductCard } from "@/components/products/product-card"

export default function CheckoutSuccessPage() {
  const router = useRouter()
  const pathname = usePathname()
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
          {/* Success Header */}
          <div className="flex flex-col items-center justify-center text-center mb-8">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-4">
              <CheckCircle2 className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground mb-2">Payment Successful!</h1>
            <p className="text-muted-foreground">Your order has been placed successfully.</p>
          </div>

          {/* Order Summary Card */}
          <Card className="rounded-2xl border border-border shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5 text-enkaji-orange" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Order Number:</span>
                  <span className="font-medium text-foreground">#{order?.orderNumber || "N/A"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-medium bg-green-100 text-green-600 px-2 py-1 rounded-md">Paid</span>
                </div>
              </div>
              
              <div className="space-y-3 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Subtotal</span>
                  <span className="text-sm font-medium text-foreground">{formatDualCurrency(order?.total || 0)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Shipping</span>
                  <span className="text-sm text-muted-foreground">Free</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">VAT</span>
                  <span className="text-sm text-muted-foreground">Included</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="font-medium text-foreground">Total Paid</span>
                  <span className="font-bold text-xl text-foreground">{formatDualCurrency(order?.total || 0)}</span>
                </div>
              </div>
              
              <div className="flex justify-between mt-6 pt-6 border-t border-border">
                <span className="text-sm text-muted-foreground">Payment Method</span>
                <span className="font-medium text-foreground">Paystack</span>
              </div>
              
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm text-muted-foreground">Status</span>
                <span className="font-medium text-green-600">✓ Confirmed</span>
              </div>
            </CardContent>
          </div>

          {/* Next Steps */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
            <Card className="rounded-2xl border border-border p-6 text-center shadow-sm">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                <Feather className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Track Order</h3>
              <p className="text-sm text-muted-foreground">Track your order status and delivery</p>
              <Button variant="outline" size="sm" asChild onClick={() => router.push("/orders")}>
                Track Now
              </Button>
            </Card>
            <Card className="rounded-2xl border border-border p-6 text-center shadow-sm">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Save Receipt</h3>
              <p className="text-sm text-muted-foreground">Save or print your receipt</p>
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                Download Receipt
              </Button>
            </Card>
            <Card className="rounded-2xl border border-border p-6 text-center shadow-sm">
              <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                <Truck className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">Track Delivery</h3>
              <p className="text-sm text-muted-foreground">Track your package delivery</p>
              <Button variant="outline" size="sm" asChild onClick={() => router.push("/orders")}>
                Track Delivery
              </Button>
            </Card>
          </div>

          {/* Shop More */}
          <div className="mt-8 text-center">
            <Button
              asChild
              className="w-full md:w-auto rounded-full bg-enkaji-orange font-semibold text-enkaji-ink shadow-lg hover:bg-enkaji-orange/90"
              asChild
            >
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
