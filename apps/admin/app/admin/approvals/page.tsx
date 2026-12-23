export const dynamic = 'force-dynamic'

import { requireMinimumRole } from "@/lib/auth"
import { ApprovalDashboard } from "@/components/admin/approval-dashboard"
import { RoleGuard } from "@/components/auth/role-guard"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function ApprovalsPage() {
  // Server-side role check
  await requireMinimumRole("MODERATOR")

  return (
    <RoleGuard minimumRole="MODERATOR">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <span className="enkaji-eyebrow mb-2 block">Admin</span>
          <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">Approval Dashboard</h1>
          <p className="text-muted-foreground">
            Review and approve pending products, artisans, sellers, payouts, and resolve disputes.
          </p>
          <div className="mt-4">
            <Link href="/admin/approvals/sellers">
              <Button variant="outline" size="sm">
                Review Seller KYC Documents
              </Button>
            </Link>
          </div>
        </div>
        <ApprovalDashboard />
      </div>
    </RoleGuard>
  )
}
