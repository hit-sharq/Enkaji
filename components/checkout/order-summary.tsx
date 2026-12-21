import Image from "next/image"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { formatDualCurrency } from "@/lib/currency"
import { formatWeight } from "@/lib/shipping"
import { calculateOrderTotals } from "@/hooks/use-order-totals"
import { Weight, Package, Shield } from "lucide-react"

interface OrderSummaryProps {
  cartItems: Array<{
    id: string
    name: string
    price: number
    quantity: number
    image?: string
    weight?: number
  }>
  total: number
  shippingCost?: number
  discountAmount?: number
  couponCode?: string
  insurance?: number
  onInsuranceChange?: (enabled: boolean) => void
}

export function OrderSummary({ cartItems, total, shippingCost = 0, discountAmount = 0, couponCode, insurance = 0, onInsuranceChange }: OrderSummaryProps) {
  const totalWeight = cartItems.reduce((sum, item) => sum + (item.weight || 0) * item.quantity, 0)

  const { tax, insurance: insuranceFee, grandTotal } = calculateOrderTotals({
    items: cartItems,
    shippingCost,
    discountAmount,
    insuranceEnabled: onInsuranceChange ? insurance === 1 : insurance > 0,
  })

  return (
    <Card className="rounded-2xl border border-border shadow-card">
      <CardHeader>
        <CardTitle className="font-display font-semibold text-foreground">Order Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Cart Items */}
        <div className="space-y-4">
          {cartItems.map((item) => (
            <div key={item.id} className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                <Image
                  src={item.image || "/placeholder.svg?height=64&width=64"}
                  alt={item.name}
                  width={64}
                  height={64}
                  className="w-full h-full object-cover"
                />
              </div>
                <div className="flex-1 min-w-0">
                 <p className="font-display font-semibold text-sm text-foreground line-clamp-1">{item.name}</p>
                 <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>Qty: {item.quantity}</span>
                  {item.weight && (
                    <div className="flex items-center gap-1">
                       <Weight className="h-3 w-3 text-enkaji-orange" />
                      <span>{formatWeight(item.weight * item.quantity)}</span>
                    </div>
                  )}
                </div>
              </div>
              <p className="font-display font-semibold text-enkaji-orange text-sm">{formatDualCurrency(item.price * item.quantity)}</p>
            </div>
          ))}
        </div>

        <Separator />

        {/* Pricing Breakdown */}
        <div className="space-y-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span>{formatDualCurrency(total)}</span>
          </div>

          <div className="flex justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Weight className="h-4 w-4 text-enkaji-orange" />
              <span>Total Weight</span>
            </div>
            <span>{formatWeight(totalWeight)}</span>
          </div>

          <div className="flex justify-between">
            <div className="flex items-center gap-1">
              <Package className="h-4 w-4 text-enkaji-orange" />
              <span>Shipping</span>
            </div>
            <span>{formatDualCurrency(shippingCost)}</span>
          </div>

          <div className="flex justify-between">
            <span className="text-xs text-muted-foreground">VAT (16%, included in price)</span>
            <span className="text-xs text-muted-foreground">{formatDualCurrency(tax)}</span>
          </div>

          {onInsuranceChange && (
             <div className="flex items-center justify-between p-3 bg-enkaji-orange/10 rounded-xl">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="insurance"
                    checked={insurance === 1}
                    onCheckedChange={(checked) => onInsuranceChange(checked === true)}
                  />
                  <Label htmlFor="insurance" className="flex items-center gap-1 cursor-pointer">
                    <Shield className="h-4 w-4 text-enkaji-orange" />
                    <span>Shipping Protection</span>
                  </Label>
                </div>
                <span className="font-medium text-enkaji-orange">{formatDualCurrency(insuranceFee)}</span>
             </div>
          )}

          {discountAmount > 0 && couponCode && (
             <div className="flex justify-between text-enkaji-orange font-medium">
              <span>Discount ({couponCode})</span>
              <span>− {formatDualCurrency(discountAmount)}</span>
            </div>
          )}

          <Separator />

          <div className="flex justify-between font-bold text-lg text-foreground">
            <span>Total</span>
            <span>{formatDualCurrency(grandTotal)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

