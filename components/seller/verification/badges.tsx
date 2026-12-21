"use client"

import { Badge } from "@/components/ui/badge"
import { ShieldCheck, FileText, MapPin, CheckCircle2 } from "lucide-react"

interface SellerVerificationBadgesProps {
  sellerProfile: {
    isBusinessVerified?: boolean | null
    isLocationVerified?: boolean | null
    etimsReady?: boolean | null
    kraPin?: string | null
    isVerified?: boolean | null
  } | null
}

export function SellerVerificationBadges({ sellerProfile }: SellerVerificationBadgesProps) {
  if (!sellerProfile) return null

  const badges = []

  if (sellerProfile.isBusinessVerified) {
    badges.push(
      <Badge key="biz" variant="secondary" className="bg-green-100 text-green-800 border border-green-200/50 flex items-center gap-1.5">
        <ShieldCheck className="h-3 w-3" />
        Business Verified
      </Badge>
    )
  }

  if (sellerProfile.isLocationVerified) {
    badges.push(
      <Badge key="loc" variant="secondary" className="bg-blue-100 text-blue-800 border border-blue-200/50 flex items-center gap-1.5">
        <MapPin className="h-3 w-3" />
        Location Verified
      </Badge>
    )
  }

  if (sellerProfile.etimsReady) {
    badges.push(
      <Badge key="etims" variant="secondary" className="bg-purple-100 text-purple-800 border border-purple-200/50 flex items-center gap-1.5">
        <FileText className="h-3 w-3" />
        eTIMS Ready
      </Badge>
    )
  }

  if (sellerProfile.kraPin) {
    badges.push(
      <Badge key="kra" variant="secondary" className="bg-orange-100 text-orange-800 border border-orange-200/50 flex items-center gap-1.5">
        <CheckCircle2 className="h-3 w-3" />
        KRA PIN
      </Badge>
    )
  }

  if (!sellerProfile.isVerified && badges.length === 0) {
    return (
      <Badge key="unverified" variant="outline" className="flex items-center gap-1.5">
        <span className="text-xs">Unverified</span>
      </Badge>
    )
  }

  return <div className="flex flex-wrap gap-2">{badges}</div>
}

interface SellerTrustCardProps {
  sellerProfile: {
    businessName?: string | null
    kraPin?: string | null
    etimsPin?: string | null
    businessRegistrationNumber?: string | null
    isBusinessVerified?: boolean | null
    isLocationVerified?: boolean | null
    etimsReady?: boolean | null
    isVerified?: boolean | null
  } | null
}

export function SellerTrustCard({ sellerProfile }: SellerTrustCardProps) {
  if (!sellerProfile) return null

  return (
    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-foreground">Seller Verification</h3>
          <p className="text-sm text-muted-foreground">
            Documents and compliance status for this seller
          </p>
        </div>
        <Badge
          variant={sellerProfile.isVerified ? "default" : "secondary"}
          className={sellerProfile.isVerified ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}
        >
          {sellerProfile.isVerified ? "Verified" : "Pending Verification"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {sellerProfile.kraPin && (
          <div className="p-3 rounded-lg bg-muted border border-border/50">
            <p className="text-xs text-muted-foreground">KRA PIN</p>
            <p className="font-mono text-sm text-foreground">{sellerProfile.kraPin}</p>
          </div>
        )}
        {sellerProfile.etimsPin && (
          <div className="p-3 rounded-lg bg-muted border border-border/50">
            <p className="text-xs text-muted-foreground">eTIMS PIN</p>
            <p className="font-mono text-sm text-foreground">{sellerProfile.etimsPin}</p>
          </div>
        )}
        {sellerProfile.businessRegistrationNumber && (
          <div className="p-3 rounded-lg bg-muted border border-border/50">
            <p className="text-xs text-muted-foreground">Business Reg. No.</p>
            <p className="font-mono text-sm text-foreground">{sellerProfile.businessRegistrationNumber}</p>
          </div>
        )}
        {sellerProfile.etimsReady && (
          <div className="p-3 rounded-lg bg-green-50 border border-green-100">
            <p className="text-xs text-green-700 font-medium">eTIMS Compliant</p>
            <p className="text-xs text-green-600">Ready for electronic tax invoicing</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <SellerVerificationBadges sellerProfile={sellerProfile} />
      </div>

      {!sellerProfile.isBusinessVerified && !sellerProfile.isLocationVerified && !sellerProfile.etimsReady && (
        <p className="mt-4 text-sm text-muted-foreground">
          This seller is working toward full verification. Documents are being reviewed.
        </p>
      )}
    </div>
  )
}
