import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function SettingsAdminPage() {
  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">System Settings</h1></div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardHeader><CardTitle>Mobile App Version</CardTitle></CardHeader><CardContent><p className="mb-4 text-sm text-muted-foreground">Control the latest APK version and forced-update behavior.</p><Link href="/admin/app-version"><Button>Manage App Version</Button></Link></CardContent></Card>
        <Card><CardHeader><CardTitle>Coupon Codes</CardTitle></CardHeader><CardContent><p className="mb-4 text-sm text-muted-foreground">Create discounts and control coupon availability.</p><Link href="/admin/coupons"><Button variant="outline">Manage Coupons</Button></Link></CardContent></Card>
        <Card><CardHeader><CardTitle>Blog Content</CardTitle></CardHeader><CardContent><p className="mb-4 text-sm text-muted-foreground">Publish posts and maintain the marketplace blog.</p><Link href="/admin/blog"><Button variant="outline">Manage Blog</Button></Link></CardContent></Card>
        <Card><CardHeader><CardTitle>User Roles</CardTitle></CardHeader><CardContent><p className="mb-4 text-sm text-muted-foreground">Assign marketplace and operations roles.</p><Link href="/admin/users"><Button variant="outline">Manage Users</Button></Link></CardContent></Card>
      </div>
    </div>
  )
}
