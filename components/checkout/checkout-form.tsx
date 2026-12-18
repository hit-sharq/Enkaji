"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import { useCart } from "@/components/providers/cart-provider"
import { ShippingOptions } from "@/components/checkout/shipping-options"
import { calculateOrderTotals } from "@/hooks/use-order-totals"
import { formatDualCurrency } from "@/lib/currency"
import { ShieldCheck } from "lucide-react"
import { csrfFetch } from "@/lib/csrf-client"

interface CheckoutFormProps {
  onDestinationChange?: (destination: { country: string; city: string; state: string }) => void
  onShippingSelect?: (optionId: string, price: number) => void
  selectedShippingId?: string
  couponCode?: string
  shippingCost?: number
  discountAmount?: number
  insuranceEnabled?: boolean
}

export function CheckoutForm({
  onDestinationChange,
  onShippingSelect,
  selectedShippingId = "",
  couponCode = "",
  shippingCost = 0,
  discountAmount = 0,
  insuranceEnabled = false,
}: CheckoutFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isLocating, setIsLocating] = useState(false)
  const [shippingCountry, setShippingCountry] = useState("Kenya")
  const [shippingCity, setShippingCity] = useState("")
  const [shippingState, setShippingState] = useState("")
  const [shippingAddressLine, setShippingAddressLine] = useState("")
  const [shippingZipCode, setShippingZipCode] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const { toast } = useToast()
  const router = useRouter()

  const { state } = useCart()
  const { items: cartItems } = state
  const shippingDestination = useMemo(
    () => ({ country: shippingCountry, city: shippingCity, state: shippingState }),
    [shippingCountry, shippingCity, shippingState],
  )

  const { subtotal, tax, insurance, grandTotal } = calculateOrderTotals({
    items: cartItems,
    shippingCost,
    discountAmount,
    insuranceEnabled,
  })

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery("")
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!selectedShippingId) {
      toast({
        title: "Choose a shipping method",
        description: "Enter your city and select a delivery option before continuing.",
        variant: "destructive",
      })
      return
    }
    setIsLoading(true)

    const formData = new FormData(e.currentTarget)
    const shippingAddress = {
      firstName: formData.get("firstName"),
      lastName: formData.get("lastName"),
      email: formData.get("email"),
      phone: formData.get("phone"),
      address: formData.get("address"),
      city: shippingCity || formData.get("city"),
      state: shippingState || formData.get("state"),
      zipCode: formData.get("zipCode"),
      country: shippingCountry,
    }

    const checkoutData = {
      items: cartItems.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        price: item.price,
      })),
      shippingAddress,
      selectedShippingOption: selectedShippingId,
      couponCode,
      insuranceEnabled,
      paymentMethod: "PAYSTACK",
    }

    try {
      const response = await csrfFetch("/api/checkout/initiate-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(checkoutData),
      })

      if (response.ok) {
        const data = await response.json()

        window.location.href = data.redirectUrl
        return
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to initiate payment")
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to initiate payment. Please try again."
      toast({
        title: "Payment Error",
        description: errorMessage,
        variant: "destructive",
      })
      console.error("Payment error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddressChange = (value: string) => {
    setShippingAddressLine(value)
  }

  const handleCityChange = (value: string) => {
    setShippingCity(value)
    onDestinationChange?.({ country: shippingCountry, city: value, state: shippingState })
  }

  const handleStateChange = (value: string) => {
    setShippingState(value)
    onDestinationChange?.({ country: shippingCountry, city: shippingCity, state: value })
  }

  const handleZipChange = (value: string) => {
    setShippingZipCode(value)
  }

  const handleCountryChange = (value: string) => {
    setShippingCountry(value)
    onDestinationChange?.({ country: value, city: shippingCity, state: shippingState })
  }

  if (state.loading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse space-y-2">
                <div className="h-4 bg-muted rounded w-1/4"></div>
                <div className="h-10 bg-muted rounded-md"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Shipping Information */}
      <Card className="rounded-2xl border border-border shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display font-semibold">
            <ShieldCheck className="w-5 h-5 text-enkaji-orange" />
            Shipping Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input id="firstName" name="firstName" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input id="lastName" name="lastName" required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Phone Number</Label>
            <Input id="phone" name="phone" type="tel" required />
          </div>

          <div className="space-y-2">
            <Button
              type="button"
              variant="outline"
              disabled={isLocating}
              onClick={() => {
                if (!navigator.geolocation) {
                  toast({
                    title: "Location Not Supported",
                    description: "Your browser does not support geolocation. Please enter your address manually.",
                    variant: "destructive",
                  })
                  return
                }

                setIsLocating(true)
                
                navigator.geolocation.getCurrentPosition(
                  async (position) => {
                    try {
                      setIsLoading(true)
                      const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}&addressdetails=1`,
                        {
                          headers: {
                            'Accept-Language': 'en',
                            'User-Agent': 'EnkajiMarketplace/1.0',
                          },
                        }
                      )
                      if (!response.ok) {
                        throw new Error(`Geocoding failed`)
                      }
                      const data: any = await response.json()

                      if (data.address) {
                        const addressLine1 = data.address.road || data.address.pedestrian || data.address.footway || data.address.living_street || ''
                        const city = data.address.city || data.address.town || data.address.municipality || data.address.village || ''
                        const state = data.address.state || data.address.county || data.address.province || ''
                        const postcode = data.address.postcode || ''
                        const country = data.address.country || 'Kenya'

                        setShippingAddressLine(addressLine1)
                        setShippingCity(city)
                        setShippingState(state)
                        setShippingZipCode(postcode)
                        if (country && country !== shippingCountry) {
                          setShippingCountry(country)
                        }

                        onDestinationChange?.({
                          country: country || shippingCountry,
                          city,
                          state,
                        })

                        toast({
                          title: "Location Set",
                          description: `Address: ${addressLine1}, ${city}`,
                        })
                      } else {
                        toast({
                          title: "Location Found",
                          description: data.display_name || "Location details not available",
                        })
                      }
                    } catch (err: any) {
                      console.error('Geocoding error:', err)
                      toast({
                        title: "Location Error",
                        description: "Could not reverse geocode location. Please enter manually.",
                        variant: "destructive",
                      })
                    } finally {
                      setIsLocating(false)
                      setIsLoading(false)
                    }
                  },
                  (err) => {
                    setIsLocating(false)
                    setIsLoading(false)
                    let message = "Please enable location access in your browser settings."
                    if (err.code === 1) message = "Location permission was denied."
                    if (err.code === 2) message = "Location unavailable."
                    if (err.code === 3) message = "Location request timed out."
                    toast({
                      title: "Location Error",
                      description: message,
                      variant: "destructive",
                    })
                  },
                  { enableHighAccuracy: false, timeout: 10000 }
                )
              }}
               className="w-full"
            >
              {isLocating ? "Getting Location..." : "Use Current Location"}
            </Button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="address">Street Address</Label>
            <Input
              id="address"
              name="address"
              required
              value={shippingAddressLine}
              onChange={(e) => handleAddressChange(e.target.value)}
              placeholder="Street address"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                name="city"
                required
                value={shippingCity}
                onChange={(e) => handleCityChange(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">State/Province</Label>
              <Input
                id="state"
                name="state"
                required
                value={shippingState}
                onChange={(e) => handleStateChange(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="zipCode">ZIP/Postal Code</Label>
              <Input
                id="zipCode"
                name="zipCode"
                value={shippingZipCode}
                onChange={(e) => handleZipChange(e.target.value)}
                placeholder="00100"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                name="country"
                defaultValue="Kenya"
                required
                value={shippingCountry}
                onChange={(e) => handleCountryChange(e.target.value)}
              />
            </div>
          </div>

          {/* Order Summary in Form */}
          <div className="mt-4 p-4 bg-card rounded-xl border border-border">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Subtotal</span>
              <span className="text-sm font-semibold text-foreground">{formatDualCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">VAT (16%, included)</span>
              <span className="text-sm text-muted-foreground">{formatDualCurrency(tax)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Shipping</span>
              <span className="text-sm text-muted-foreground">{formatDualCurrency(shippingCost)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between items-center text-enkaji-orange">
                <span className="text-sm">Discount</span>
                <span>− {formatDualCurrency(discountAmount)}</span>
              </div>
            )}
            {insuranceEnabled && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Shipping Protection</span>
                <span>{formatDualCurrency(insurance)}</span>
              </div>
            )}
            <div className="flex justify-between items-center mt-2 pt-2 border-t border-border">
              <span className="font-semibold">Total</span>
              <span className="font-display font-bold text-lg text-foreground">{formatDualCurrency(grandTotal)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <ShippingOptions
        destination={shippingDestination}
        cartItems={cartItems}
        selectedShippingId={selectedShippingId}
        onShippingSelect={(optionId, price) => onShippingSelect?.(optionId, price)}
      />

      {/* Payment Method */}
      <Card className="rounded-2xl border border-border shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display font-semibold">
            <ShieldCheck className="w-5 h-5 text-enkaji-orange" />
            Payment Method
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-card border border-border rounded-xl p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-enkaji-orange" />
              <span className="font-medium">Paystack</span>
            </div>
            <p className="text-sm text-muted-foreground mb-2">
              Pay securely with Paystack:
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Credit/Debit Cards (Visa, Mastercard, Verve)</li>
              <li>Mobile Money (M-Pesa, Airtel Money, MTN)</li>
              <li>Bank Transfer</li>
              <li>USSD</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      <Button
        type="submit"
        disabled={isLoading}
        className="w-full"
        size="lg"
      >
        {isLoading ? "Processing..." : `Pay ${formatDualCurrency(grandTotal)}`}
      </Button>
    </form>
  )
}
