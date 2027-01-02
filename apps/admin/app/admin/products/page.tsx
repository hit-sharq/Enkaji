"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export default function ProductsAdminPage() {
  const [products, setProducts] = useState<any[]>([])
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState("all")
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (status !== "all") params.set("status", status)
    const response = await fetch(`/api/admin/products?${params}`)
    const data = await response.json()
    setProducts(data.products || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [status])

  const update = async (id: string, changes: Record<string, boolean>) => {
    await fetch("/api/admin/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...changes }) })
    load()
  }

  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">Product Management</h1></div>
      <div className="flex gap-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && load()} placeholder="Search products..." />
        <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{["all", "active", "inactive", "pending", "featured"].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
        <Button onClick={load}>Search</Button>
      </div>
      {loading ? <p>Loading...</p> : <div className="grid gap-3">{products.map((product) => (
        <Card key={product.id}><CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div><p className="font-semibold">{product.name}</p><p className="text-sm text-muted-foreground">{product.category?.name} · KES {Number(product.price).toLocaleString()} · Stock {product.inventory}</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={product.isShopApproved ? "default" : "secondary"}>{product.isShopApproved ? "Approved" : "Pending"}</Badge>
            {product.isFeatured && <Badge>Featured</Badge>}
            <Button size="sm" variant="outline" onClick={() => update(product.id, { isShopApproved: !product.isShopApproved })}>{product.isShopApproved ? "Unapprove" : "Approve"}</Button>
            <Button size="sm" variant="outline" onClick={() => update(product.id, { isFeatured: !product.isFeatured })}>{product.isFeatured ? "Unfeature" : "Feature"}</Button>
            <Button size="sm" variant={product.isActive ? "destructive" : "default"} onClick={() => update(product.id, { isActive: !product.isActive })}>{product.isActive ? "Deactivate" : "Activate"}</Button>
          </div>
        </CardContent></Card>
      ))}{!products.length && <Card><CardContent className="py-10 text-center text-muted-foreground">No products found</CardContent></Card>}</div>}
    </div>
  )
}
