"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Upload, CheckCircle, XCircle, FileText } from "lucide-react"

interface DocState {
  url: string | null
  uploading: boolean
}

export function SellerVerificationPanel() {
  const { toast } = useToast()
  const [kraPin, setKraPin] = useState("")
  const [businessRegNumber, setBusinessRegNumber] = useState("")
  const [etimsPin, setEtimsPin] = useState("")
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [notes, setNotes] = useState<string | null>(null)

  const [docs, setDocs] = useState<Record<string, DocState>>({
    kraPin: { url: null, uploading: false },
    businessRegistration: { url: null, uploading: false },
    cr12: { url: null, uploading: false },
    directorId: { url: null, uploading: false },
  })

  useEffect(() => {
    fetch("/api/seller/verification")
      .then((r) => r.json())
      .then((data) => {
        const sp = data.sellerProfile
        if (!sp) return
        setKraPin(sp.kraPin || "")
        setBusinessRegNumber(sp.businessRegistrationNumber || "")
        setEtimsPin(sp.etimsPin || "")
        setStatus(sp.verificationStatus || null)
        setNotes(sp.verificationNotes || null)
        setDocs((prev) => ({
          ...prev,
          kraPin: { url: sp.kraPinDocumentUrl || null, uploading: false },
          businessRegistration: { url: sp.businessRegistrationDocumentUrl || null, uploading: false },
          cr12: { url: sp.cr12DocumentUrl || null, uploading: false },
          directorId: { url: sp.directorIdDocumentUrl || null, uploading: false },
        }))
      })
      .catch(() => {})
  }, [])

  const uploadDoc = async (docType: string, file: File) => {
    setDocs((prev) => ({ ...prev, [docType]: { ...prev[docType], uploading: true } }))
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("docType", docType)
      const res = await fetch("/api/seller/upload-documents", { method: "POST", body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Upload failed")
      setDocs((prev) => ({ ...prev, [docType]: { url: data.url, uploading: false } }))
      toast({ title: "Uploaded", description: `${docType} document uploaded.` })
    } catch (e: any) {
      setDocs((prev) => ({ ...prev, [docType]: { ...prev[docType], uploading: false } }))
      toast({ title: "Upload failed", description: e.message, variant: "destructive" })
    }
  }

  const submit = async () => {
    setSaving(true)
    try {
      const res = await fetch("/api/seller/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kraPin, businessRegistrationNumber: businessRegNumber, etimsPin }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Save failed")
      setStatus("pending")
      toast({ title: "Submitted", description: "Your verification documents have been submitted for review." })
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" })
    } finally {
      setSaving(false)
    }
  }

  const docLabels: Record<string, string> = {
    kraPin: "KRA PIN Certificate",
    businessRegistration: "Business Registration Certificate",
    cr12: "CR12 Form",
    directorId: "Director's ID/Passport",
  }

  const statusBadge = status === "approved"
    ? <Badge className="bg-green-500">Approved</Badge>
    : status === "rejected"
    ? <Badge variant="destructive">Rejected</Badge>
    : status === "pending"
    ? <Badge variant="secondary">Pending Review</Badge>
    : <Badge variant="outline">Not Submitted</Badge>

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Verification Status
            {statusBadge}
          </CardTitle>
          <CardDescription>
            Submit your business documents and tax identifiers. Admin will review and verify your account.
          </CardDescription>
        </CardHeader>
        {notes && (
          <CardContent>
            <p className="text-sm text-muted-foreground"><strong>Admin notes:</strong> {notes}</p>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tax Identifiers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="kraPin">KRA PIN</Label>
            <Input id="kraPin" value={kraPin} onChange={(e) => setKraPin(e.target.value)} placeholder="A001234567X" />
          </div>
          <div>
            <Label htmlFor="businessReg">Business Registration Number</Label>
            <Input id="businessReg" value={businessRegNumber} onChange={(e) => setBusinessRegNumber(e.target.value)} placeholder="BN-12345" />
          </div>
          <div>
            <Label htmlFor="etimsPin">eTIMS PIN (optional)</Label>
            <Input id="etimsPin" value={etimsPin} onChange={(e) => setEtimsPin(e.target.value)} placeholder="ETIMS-XXXX" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Documents</CardTitle>
          <CardDescription>Upload PDFs or images of each required document.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {Object.keys(docLabels).map((key) => (
            <div key={key} className="flex items-center justify-between border rounded-lg p-3">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">{docLabels[key]}</p>
                  {docs[key].url && (
                    <a href={docs[key].url!} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                      View uploaded file
                    </a>
                  )}
                </div>
              </div>
              <div>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  id={`file-${key}`}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) uploadDoc(key, f)
                  }}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={docs[key].uploading}
                  onClick={() => document.getElementById(`file-${key}`)?.click()}
                >
                  {docs[key].uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  <span className="ml-2">{docs[key].url ? "Replace" : "Upload"}</span>
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Button onClick={submit} disabled={saving} className="w-full">
        {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
        Submit for Verification
      </Button>
    </div>
  )
}
