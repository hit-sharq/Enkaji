"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useCart } from "@/components/providers/cart-provider"
import { CheckoutForm } from "@/components/checkout/checkout-form"
import { OrderSummary } from "@/components/checkout/order-summary"
import { PromoCode } from "@/components/checkout/promo-code"
import { useRouter } from "next/navigation"
import { calculateOrderTotals } from "@/hooks/use-order-totals"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Image from "next/image"

export default function CheckoutPage() {
  const { state } = useCart()
  const router = useRouter()

  const [shippingDestination, setShippingDestination] = useState({
    country: "Kenya",
    city: "",
    state: "",
  })
  const [selectedShippingId, setSelectedShippingId] = useState<string>("")
  const [shippingCost, setShippingCost] = useState(0)
  const [appliedCoupon, setAppliedCoupon] = useState<string>("")
  const [discountAmount, setDiscountAmount] = useState(0)
  const [addInsurance, setAddInsurance] = useState(false)

  useEffect(() => {
    if (!state.loading && state.items.length === 0) {
      router.push("/cart")
    }
  }, [state.loading, state.items.length, router])

  if (state.loading) {
    return (
      <div className="min-h-screen">
        <main className="container mx-auto px-4 py-10 md:py-16">
          <div className="flex flex-col items-center justify-center h-full">
            <div className="animate-pulse flex items-center space-x-2">
              <div className="h-8 w-8 rounded-full bg-muted"></div>
              <div className="h-8 w-8 rounded-full bg-muted animate-pulse"></div>
              <div className="h-8 w-8 rounded-full bg-muted"></div>
            </div>
            <p className="text-muted-foreground mt-4">Loading checkout...</p>
          </div>
        </main>
      </div>
    )
  }

  if (state.items.length === 0) {
    return (
      <div className="min-h-screen">
        <main className="container mx-auto px-4 py-16">
          <div className="max-w-2xl text-center">
            <Card className="rounded-2xl border border-border bg-card shadow-sm p-8">
              <CardHeader>
                <CardTitle className="text-2xl font-bold text-foreground">Your Cart is Empty</CardTitle>
                <CardDescription className="text-muted-foreground">Add some items to your cart before checking out.</CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Button asChild className="w-full">
                  <Link href="/shop">Browse Products</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    )
  }

  const handleShippingSelect = (optionId: string, price: number) => {
    setSelectedShippingId(optionId)
    setShippingCost(price)
  }

  const handleDestinationChange = (destination: { country: string; city: string; state?: string }) => {
    setShippingDestination({
      country: destination.country,
      city: destination.city,
      state: destination.state || "",
    })
    setSelectedShippingId("")
    setShippingCost(0)
  }

  const { subtotal: cartTotal, grandTotal } = calculateOrderTotals({
    items: state.items,
    shippingCost,
    discountAmount,
    insuranceEnabled: addInsurance,
  })

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8 md:py-16">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <p className="enkaji-eyebrow mb-2 block">Secure Checkout</p>
            <h1 className="font-display text-3xl md:text-5xl font-bold text-foreground mb-10">Complete Your Order</h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column - Cart Items */}
            <div className="lg:col-span-7 space-y-6">
              {/* Order Items */}
              <Card className="rounded-2xl border border-border shadow-card">
                <CardHeader className="pb-4">
                  <CardTitle className="font-display font-bold text-foreground mb-0">
                    Order Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="space-y-3">
                    {state.items.map((item) => (
                      <div key={item.id} className="flex flex-col items-start justify-between gap-2 p-4 border-b border-border/50 last:border-0">
                        <div className="flex items-center gap-4">
                          <div className="flex-shrink-0">
                            <Image src={item.image || "/placeholder.png"} alt={item.name} className="w-16 h-16 rounded-lg object-cover" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start gap-1">
                              <span className="font-medium text-foreground line-clamp-2">{item.name}</span>
                              <span className="text-xs font-medium text-muted-foreground">x {item.quantity}</span>
                            </div>
                            <span className="font-medium text-foreground">KES {(item.price * item.quantity).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Promo Code */}
              <PromoCode
                orderTotal={cartTotal}
                appliedCode={appliedCoupon}
                discountAmount={discountAmount}
                onDiscount={(code, amount) => { setAppliedCoupon(code); setDiscountAmount(amount) }}
                onRemove={() => { setAppliedCoupon(""); setDiscountAmount(0) }}
              />
            </div>

            {/* Right Column - Order Summary */}
            <div className="lg:col-span-5 space-y-6">
              {/* Order Summary */}
              <OrderSummary
                cartItems={state.items}
                total={state.total}
                shippingCost={shippingCost}
                discountAmount={discountAmount}
                couponCode={appliedCoupon}
                insurance={addInsurance ? 1 : 0}
                onInsuranceChange={setAddInsurance}
              />

              {/* Checkout Form */}
              <CheckoutForm
                onDestinationChange={handleDestinationChange}
                onShippingSelect={handleShippingSelect}
                selectedShippingId={selectedShippingId}
                couponCode={appliedCoupon}
                shippingCost={shippingCost}
                discountAmount={discountAmount}
                insuranceEnabled={addInsurance}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
