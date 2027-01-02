"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const statuses = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]
const paymentStatuses = ["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]

export default function OrdersAdminPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [paymentStatus, setPaymentStatus] = useState("all")

  const load = async () => {
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (status !== "all") params.set("status", status)
    if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus)
    const response = await fetch(`/api/admin/orders?${params}`)
    const data = await response.json()
    setOrders(data.orders || [])
  }

  useEffect(() => { load() }, [status, paymentStatus])

  const update = async (id: string, changes: Record<string, string>) => {
    await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(changes) })
    load()
  }

  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">Order Management</h1></div>
      <div className="flex flex-wrap gap-3">
        <Input className="min-w-64" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && load()} placeholder="Search order or customer..." />
        <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>{["all", ...statuses].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
        <Select value={paymentStatus} onValueChange={setPaymentStatus}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{["all", ...paymentStatuses].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
        <Button onClick={load}>Search</Button>
      </div>
      <div className="grid gap-3">{orders.map((order) => (
        <Card key={order.id}><CardContent className="py-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="font-semibold">{order.orderNumber}</p><p className="text-sm text-muted-foreground">{order.user?.firstName} {order.user?.lastName} · {order.user?.email}</p></div>
            <div className="text-right"><p className="font-bold">KES {Number(order.total).toLocaleString()}</p><p className="text-sm text-muted-foreground">{order.items?.length || 0} items</p></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge>{order.status}</Badge><Badge variant="outline">{order.paymentStatus}</Badge>
            <Select value={order.status} onValueChange={(value) => update(order.id, { status: value })}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>{statuses.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
            <Select value={order.paymentStatus} onValueChange={(value) => update(order.id, { paymentStatus: value })}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{paymentStatuses.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          </div>
        </CardContent></Card>
      ))}{!orders.length && <Card><CardContent className="py-10 text-center text-muted-foreground">No orders found</CardContent></Card>}</div>
    </div>
  )
}
