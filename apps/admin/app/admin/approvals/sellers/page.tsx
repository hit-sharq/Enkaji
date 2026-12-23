"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { CheckCircle, XCircle, FileText, ExternalLink, Loader2 } from "lucide-react"
import { csrfFetch } from "@/lib/csrf-client"

interface Seller {
  id: string
  userId: string
  businessName: string
  businessType: string | null
  description: string | null
  location: string
  phone: string
  kraPin: string | null
  businessRegistrationNumber: string | null
  etimsPin: string | null
  kraPinDocumentUrl: string | null
  businessRegistrationDocumentUrl: string | null
  cr12DocumentUrl: string | null
  directorIdDocumentUrl: string | null
  verificationStatus: string | null
  verificationNotes: string | null
  verificationSubmittedAt: string | null
  user: { id: string; firstName: string | null; lastName: string | null; email: string }
}

export default function SellerVerificationReviewPage() {
  const { toast } = useToast()
  const [sellers, setSellers] = useState<Seller[]>([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})

  const fetchSellers = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/sellers")
      if (res.ok) {
        const data = await res.json()
        setSellers(data.sellers || [])
      }
    } catch (e) {
      toast({ title: "Error", description: "Failed to load sellers", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSellers()
  }, [])

  const handleVerify = async (userId: string, verified: boolean) => {
    setActionLoading(userId)
    try {
      const res = await csrfFetch(`/api/admin/sellers/${userId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verified, notes: notes[userId] || undefined }),
      })
      if (res.ok) {
        toast({
          title: "Success",
          description: `Seller ${verified ? "verified" : "rejected"} successfully`,
        })
        fetchSellers()
      } else {
        throw new Error("Failed")
      }
    } catch {
      toast({ title: "Error", description: "Failed to update verification", variant: "destructive" })
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  const docs: { key: keyof Seller; label: string }[] = [
    { key: "kraPinDocumentUrl", label: "KRA PIN Certificate" },
    { key: "businessRegistrationDocumentUrl", label: "Business Registration Certificate" },
    { key: "cr12DocumentUrl", label: "CR12 Form" },
    { key: "directorIdDocumentUrl", label: "Director's ID/Passport" },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Seller Document Review</h1>
        <p className="text-muted-foreground">
          Review uploaded KYC documents and approve or reject sellers.
        </p>
      </div>

      {sellers.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">No unverified sellers with pending documents.</p>
          </CardContent>
        </Card>
      )}

      {sellers.map((seller) => (
        <Card key={seller.id} className="rounded-2xl border-border bg-card shadow-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">{seller.businessName}</CardTitle>
                <CardDescription>
                  {seller.user.firstName} {seller.user.lastName} • {seller.user.email}
                </CardDescription>
              </div>
              <Badge variant={seller.verificationStatus === "pending" ? "secondary" : "outline"}>
                {seller.verificationStatus || "Not Submitted"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Tax Identifiers */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-medium">KRA PIN</p>
                <p className="text-muted-foreground">{seller.kraPin || "Not provided"}</p>
              </div>
              <div>
                <p className="font-medium">Business Reg. No.</p>
                <p className="text-muted-foreground">{seller.businessRegistrationNumber || "Not provided"}</p>
              </div>
              <div>
                <p className="font-medium">eTIMS PIN</p>
                <p className="text-muted-foreground">{seller.etimsPin || "Not provided"}</p>
              </div>
            </div>

            {/* Documents */}
            <div className="space-y-2">
              <p className="font-medium text-sm">Uploaded Documents:</p>
              {docs.map((doc) => {
                const url = seller[doc.key] as string | null
                return (
                  <div key={doc.key} className="flex items-center justify-between border rounded-lg p-3">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{doc.label}</span>
                    </div>
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        <Button variant="outline" size="sm">
                          <ExternalLink className="h-3 w-3 mr-1" />
                          View
                        </Button>
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not uploaded</span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Admin Notes */}
            <div>
              <label className="text-sm font-medium">Rejection Notes (optional)</label>
              <Textarea
                placeholder="Reason for rejection..."
                className="mt-1"
                value={notes[seller.userId] || ""}
                onChange={(e) => setNotes((prev) => ({ ...prev, [seller.userId]: e.target.value }))}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-2 justify-end">
              <Button
                variant="destructive"
                size="sm"
                disabled={actionLoading === seller.userId}
                onClick={() => handleVerify(seller.userId, false)}
              >
                {actionLoading === seller.userId ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <XCircle className="h-4 w-4 mr-1" />}
                Reject
              </Button>
              <Button
                size="sm"
                disabled={actionLoading === seller.userId}
                onClick={() => handleVerify(seller.userId, true)}
                className="bg-enkaji-orange text-white hover:bg-enkaji-orange/90"
              >
                {actionLoading === seller.userId ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : <CheckCircle className="h-4 w-4 mr-1" />}
                Approve
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
