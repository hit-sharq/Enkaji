import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function SellerPayoutsPage() {
  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">Seller Payout Requests</h1></div>
      <Card><CardContent className="py-12 text-center">
        <p className="mb-2 font-semibold">No seller payout queue is currently configured</p>
        <p className="mb-6 text-sm text-muted-foreground">Seller payout requests require a payout ledger backed by the marketplace payment provider.</p>
        <Link href="/admin/payouts"><Button variant="outline">Back to Payouts</Button></Link>
      </CardContent></Card>
    </div>
  )
}
