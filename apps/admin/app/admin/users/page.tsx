"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const roles = ["BUYER", "SELLER", "ARTISAN", "ADMIN", "MODERATOR", "SUPPORT_AGENT", "CONTENT_MANAGER", "FINANCE_MANAGER", "REGIONAL_MANAGER"]

export default function UsersAdminPage() {
  const [users, setUsers] = useState<any[]>([])
  const [search, setSearch] = useState("")
  const [role, setRole] = useState("all")
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (role !== "all") params.set("role", role)
    const response = await fetch(`/api/admin/users?${params}`)
    const data = await response.json()
    setUsers(data.users || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [role])

  const assignRole = async (id: string, newRole: string) => {
    await fetch(`/api/admin/users/${id}/assign-role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: newRole }),
    })
    load()
  }

  const toggleActive = async (id: string, isActive: boolean) => {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    })
    load()
  }

  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">User Management</h1></div>
      <div className="flex gap-3">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => event.key === "Enter" && load()} placeholder="Search users..." />
        <Select value={role} onValueChange={setRole}><SelectTrigger className="w-48"><SelectValue /></SelectTrigger><SelectContent>{["all", ...roles].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
        <Button onClick={load}>Search</Button>
      </div>
      {loading ? <p>Loading...</p> : (
        <div className="grid gap-3">
          {users.map((user) => (
            <Card key={user.id}><CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div><p className="font-semibold">{user.firstName} {user.lastName}</p><p className="text-sm text-muted-foreground">{user.email}</p></div>
              <div className="flex items-center gap-2">
                <Badge variant={user.isActive ? "default" : "secondary"}>{user.isActive ? "Active" : "Disabled"}</Badge>
                <Select value={user.role} onValueChange={(value) => assignRole(user.id, value)}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>{roles.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
                <Button variant="outline" onClick={() => toggleActive(user.id, user.isActive)}>{user.isActive ? "Disable" : "Enable"}</Button>
              </div>
            </CardContent></Card>
          ))}
          {!users.length && <Card><CardContent className="py-10 text-center text-muted-foreground">No users found</CardContent></Card>}
        </div>
      )}
    </div>
  )
}
