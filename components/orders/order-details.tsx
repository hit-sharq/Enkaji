"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  ArrowLeft,
  Package,
  User,
  CreditCard,
  Loader2,
  Building2,
  Download,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { csrfFetch } from "@/lib/csrf-client"
import { useToast } from "@/hooks/use-toast"
import { InputOtpGroup } from "@/components/ui/otp-input"

interface OrderItem {
  id: string
  quantity: number
  price: number
  total: number
  product: {
    id: string
    name: string
    images: string[]
    seller: {
      firstName: string | null
      lastName: string | null
      email: string
      sellerProfile: {
        businessName: string | null
      } | null
    }
  }
}

interface Order {
  id: string
  status: string
  paymentStatus: string
  total: number
  createdAt: string
  updatedAt: string
  trackingNumber?: string | null
  deliveryOtp?: string | null
  transportMode?: string | null
  carrierName?: string | null
  vehiclePlate?: string | null
  driverOrConductorPhone?: string | null
  waybillPhotoUrl?: string | null
  deliveredAt?: string | null
  sellerContactUnlocked?: boolean
  user: {
    firstName: string | null
    lastName: string | null
    email: string
  }
  items: OrderItem[]
}

interface OrderDetailsProps {
  orderId: string
  userId: string
}

export function OrderDetails({ orderId, userId }: OrderDetailsProps) {
  const [order, setOrder] = useState<Order | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()
  const { toast } = useToast()
  const [isCancelling, setIsCancelling] = useState(false)
  const [confirmingDelivery, setConfirmingDelivery] = useState(false)
  const [deliveryOtpInput, setDeliveryOtpInput] = useState("")
  const [deliveryConfirmed, setDeliveryConfirmed] = useState(false)

  useEffect(() => {
    fetchOrderDetails()
  }, [orderId])

  const fetchOrderDetails = async () => {
    try {
      const response = await fetch(`/api/orders/${orderId}`)
      if (response.ok) {
        const data = await response.json()
        setOrder(data)
      } else {
        setError("Order not found or access denied")
      }
    } catch (error) {
      console.error("Error fetching order details:", error)
      setError("Failed to load order details")
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "PENDING":
        return "bg-enkaji-orange text-enkaji-orange"
      case "CONFIRMED":
        return "bg-chart-4 text-chart-4"
      case "SHIPPED":
        return "bg-chart-5 text-chart-5"
      case "DELIVERED":
        return "bg-enkaji-orange text-enkaji-orange"
      case "CANCELLED":
        return "bg-enkaji-red text-enkaji-red"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const confirmDelivery = async () => {
    if (!deliveryOtpInput || !/^\d{4}$/.test(deliveryOtpInput)) {
      toast({
        title: "Invalid OTP",
        description: "Please enter the 4-digit delivery PIN",
        variant: "destructive",
      })
      return
    }
    setConfirmingDelivery(true)
    try {
      if (!order) return
      const res = await csrfFetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "DELIVERED", deliveryOtp: deliveryOtpInput }),
      })
      if (res.ok) {
        setDeliveryConfirmed(true)
        toast({ title: "Delivered", description: "Order marked as delivered. Thank you!" })
        router.refresh()
      } else {
        const data = await res.json()
        toast({
          title: "Failed",
          description: data.error || "Could not confirm delivery",
          variant: "destructive",
        })
      }
    } catch {
      toast({ title: "Error", description: "Network error", variant: "destructive" })
    } finally {
      setConfirmingDelivery(false)
    }
  }

  const isPaid = order ? order.paymentStatus === "PAID" || order.status !== "PENDING" : false

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-enkaji-orange" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="text-center py-12">
        <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-foreground mb-2">Order Not Found</h3>
        <p className="text-muted-foreground mb-4">{error || "The order you're looking for doesn't exist."}</p>
        <Button onClick={() => router.back()} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Go Back
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button onClick={() => router.back()} variant="outline" size="sm" className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <h1 className="text-3xl font-bold text-foreground">Order Details</h1>
          <p className="text-muted-foreground">Order #{order.id.slice(-8)}</p>
        </div>
        <Badge className={getStatusColor(order.status)} variant="secondary">
          {order.status}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Order Information */}
        <div className="lg:col-span-2 space-y-6">
          {/* Cancel Order Button (for pending orders) */}
          {order.status === "PENDING" && (
            <div className="mb-6">
              <Button
                onClick={async () => {
                  if (!window.confirm("Are you sure you want to cancel this order?")) return
                  setIsCancelling(true)
                  try {
                    const res = await csrfFetch(`/api/orders/${order.id}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ status: "CANCELLED" }),
                    })
                    if (res.ok) {
                      toast({ title: "Order cancelled", description: "Your order has been cancelled." })
                      router.refresh()
                    } else {
                      const data = await res.json()
                      toast({
                        title: "Failed",
                        description: data.error || "Could not cancel order",
                        variant: "destructive",
                      })
                    }
                  } catch {
                    toast({ title: "Error", description: "Network error", variant: "destructive" })
                  } finally {
                    setIsCancelling(false)
                  }
                }}
                variant="destructive"
                size="sm"
                disabled={isCancelling}
              >
                Cancel Order
              </Button>
            </div>
          )}

          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2" />
                Order Items
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                    <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center">
                      {item.product.images && item.product.images.length > 0 ? (
                        <img
                          src={item.product.images[0] || "/placeholder.svg"}
                          alt={item.product.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <Package className="w-8 h-8 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{item.product.name}</h4>
                      <p className="text-sm text-muted-foreground">
                        Sold by:{" "}
                        {item.product.seller.sellerProfile?.businessName ||
                          `${item.product.seller.firstName} ${item.product.seller.lastName}`}
                      </p>
                      {isPaid && item.product.seller.sellerProfile?.businessName && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Seller contact available below (order paid)
                        </p>
                      )}
                      <p className="text-sm text-muted-foreground">
                        Quantity: {item.quantity} × KSh {item.price.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">KSh {item.total.toLocaleString()}</p>
                      <Link href={`/products/${item.product.id}`}>
                        <Button variant="outline" size="sm" className="mt-2 bg-transparent">
                          View Product
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Delivery Tracking & OTP */}
          {isPaid && (
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="w-5 h-5 mr-2" />
                  Delivery Tracking
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Delivery PIN</p>
                    <p className="font-mono text-lg font-bold">{order.deliveryOtp}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Share this PIN with the driver on arrival
                    </p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Status</p>
                    <p className="font-medium">{order.status}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-xs text-muted-foreground">Delivered At</p>
                    <p className="font-medium">
                      {order.deliveredAt ? new Date(order.deliveredAt).toLocaleString() : "Not yet"}
                    </p>
                  </div>
                </div>

                {(
                  order.transportMode ||
                  order.carrierName ||
                  order.vehiclePlate ||
                  order.driverOrConductorPhone
                ) && (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-border">
                    {order.transportMode && (
                      <div className="p-3 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Transport</p>
                        <p className="font-medium text-sm">{order.transportMode.replace(/_/g, " ")}</p>
                      </div>
                    )}
                    {order.carrierName && (
                      <div className="p-3 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Carrier</p>
                        <p className="font-medium text-sm">{order.carrierName}</p>
                      </div>
                    )}
                    {order.vehiclePlate && (
                      <div className="p-3 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Plate</p>
                        <p className="font-mono font-medium text-sm">{order.vehiclePlate}</p>
                      </div>
                    )}
                    {order.driverOrConductorPhone && (
                      <div className="p-3 rounded-lg bg-muted">
                        <p className="text-xs text-muted-foreground">Driver</p>
                        <p className="font-medium text-sm">{order.driverOrConductorPhone}</p>
                      </div>
                    )}
                  </div>
                )}

                {order.waybillPhotoUrl && (
                  <div className="pt-4 border-t border-border">
                    <p className="text-xs text-muted-foreground">Waybill</p>
                    <a
                      href={order.waybillPhotoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-enkaji-orange underline"
                    >
                      View waybill photo
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Confirm Delivery (buyer only, after payment) */}
          {isPaid && order.status !== "DELIVERED" && !deliveryConfirmed && (
            <Card className="border-enkaji-orange bg-enkaji-orange/5">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Package className="w-5 h-5 mr-2 text-enkaji-orange" />
                  Confirm Delivery
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Enter the 4-digit delivery PIN you received to mark this order as delivered.
                </p>
                <div className="space-y-3">
                  <InputOtpGroup
                    value={deliveryOtpInput}
                    onChange={setDeliveryOtpInput}
                    disabled={confirmingDelivery}
                  />
                  <Button
                    onClick={confirmDelivery}
                    disabled={confirmingDelivery || deliveryOtpInput.length !== 4}
                    className="w-full bg-enkaji-orange hover:bg-enkaji-orange/90 text-enkaji-ink font-semibold"
                  >
                    {confirmingDelivery ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Confirming...
                      </>
                    ) : (
                      "Confirm Delivery"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Order Summary */}
        <div className="space-y-6">
          {/* Seller Contact (unlocked after payment) */}
          {isPaid && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Building2 className="h-5 w-5 mr-2" />
                  Seller Contact
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Unlocked after payment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-enkaji-orange" />
                  <div>
                    <p className="font-medium">
                      {order.items[0]?.product.seller.sellerProfile?.businessName ||
                        `${order.items[0]?.product.seller.firstName} ${order.items[0]?.product.seller.lastName}`}
                    </p>
                    <p className="text-xs text-muted-foreground">Contact revealed post-payment</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  Seller phone/WhatsApp details are revealed here once your payment is confirmed.
                  Do not share payment outside Enkaji.
                </p>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="w-5 h-5 mr-2" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span>Status:</span>
                <Badge className={getStatusColor(order.status)} variant="secondary">
                  {order.status}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span>Order Date:</span>
                <span>{new Date(order.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Last Updated:</span>
                <span>{new Date(order.updatedAt).toLocaleDateString()}</span>
              </div>
              {order.trackingNumber && (
                <div className="flex justify-between">
                  <span>Tracking:</span>
                  <span className="font-mono text-sm">{order.trackingNumber}</span>
                </div>
              )}
              <hr />
              <div className="flex justify-between font-semibold text-lg">
                <span>Total:</span>
                <span>KSh {order.total.toLocaleString()}</span>
              </div>
              {order.paymentStatus === "PAID" && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    window.location.href = `/api/orders/${order.id}/proforma`
                  }}
                  className="w-full mt-2"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Proforma Invoice
                </Button>
              )}
            </CardContent>
          </Card>

          {order.status === "CANCELLED" && (
            <Card className="border-enkaji-red/30 bg-enkaji-red/5">
              <CardHeader>
                <CardTitle className="flex items-center text-enkaji-red">
                  <CreditCard className="w-5 h-5 mr-2" />
                  Cancellation Receipt
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Order ID:</span>
                  <span className="font-mono">{order.id.slice(-8)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Cancelled on:</span>
                  <span>{new Date(order.updatedAt).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Original Total:</span>
                  <span>KSh {order.total.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Refund Status:</span>
                  <Badge variant="secondary" className="bg-enkaji-red/10 text-enkaji-red">
                    Pending Refund
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                  Your payment will be refunded within 3-5 business days. You will receive a confirmation email once the refund is processed.
                </p>
                <Button variant="outline" size="sm" className="w-full mt-2" onClick={() => window.print()}>
                  Print Receipt
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Customer Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="font-medium">
                {order.user.firstName} {order.user.lastName}
              </p>
              <p className="text-sm text-muted-foreground">{order.user.email}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
