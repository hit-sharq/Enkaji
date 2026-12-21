"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Smartphone, Building, Save, CheckCircle, Banknote } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface PaymentSettingsFormProps {
  user: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
  }
  sellerProfile?: {
    bankCode?: string | null
    accountNumber?: string | null
    accountName?: string | null
    paystackSubaccountCode?: string | null
    platformCommissionPercent?: number | null
    subaccountVerified?: boolean | null
    businessName?: string | null
  } | null
}

export function PaymentSettingsForm({ user, sellerProfile }: PaymentSettingsFormProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [saved, setSaved] = useState(false)
  const [bankCode, setBankCode] = useState(sellerProfile?.bankCode || "")
  const [accountNumber, setAccountNumber] = useState(sellerProfile?.accountNumber || "")
  const [accountName, setAccountName] = useState(sellerProfile?.accountName || "")
  const [businessName, setBusinessName] = useState(sellerProfile?.businessName || "")
  const [commissionPercent, setCommissionPercent] = useState(
    sellerProfile?.platformCommissionPercent ?? 5,
  )

  useEffect(() => {
    if (sellerProfile?.bankCode) {
      setBankCode(sellerProfile.bankCode)
      setAccountNumber(sellerProfile.accountNumber || "")
      setAccountName(sellerProfile.accountName || "")
      setBusinessName(sellerProfile.businessName || "")
      setCommissionPercent(sellerProfile.platformCommissionPercent ?? 5)
    }
  }, [sellerProfile])

  const handleSave = async () => {
    if (!bankCode || !accountNumber || !accountName) {
      toast({
        title: "Error",
        description: "Please fill in all bank account details",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch("/api/seller/payment-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankCode,
          accountNumber,
          accountName,
          businessName: businessName || `${user.firstName} ${user.lastName}`,
          platformCommissionPercent: commissionPercent,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setSaved(true)
        toast({
          title: "Payout account created",
          description: data.message,
        })
        setTimeout(() => setSaved(false), 3000)
      } else {
        const data = await response.json()
        throw new Error(data.error || "Failed to create payout account")
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create payout account",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {sellerProfile?.paystackSubaccountCode && sellerProfile?.subaccountVerified ? (
        <Card className="border border-border bg-card rounded-2xl shadow-card">
          <CardHeader className="flex flex-row items-center justify-between p-6">
            <div>
              <CardTitle className="text-foreground">Payout Account Active</CardTitle>
              <CardDescription className="text-muted-foreground">
                Funds will split directly to your bank at checkout — we never hold your money.
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Banknote className="h-5 w-5 text-enkaji-orange" />
              <span className="text-xs font-medium bg-enkaji-orange/10 text-enkaji-orange px-2 py-1 rounded">
                Verified
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm text-muted-foreground">Bank Code</Label>
                <p className="font-mono text-sm">{bankCode}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Account Number</Label>
                <p className="font-mono text-sm">{accountNumber}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Account Name</Label>
                <p className="text-sm">{accountName}</p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Platform Commission</Label>
                <p className="text-sm">{commissionPercent}%</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Your customers' payments are split automatically: {commissionPercent}% to us,
              {100 - commissionPercent}% directly to your bank account via Paystack.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-border bg-card rounded-2xl shadow-card">
          <CardHeader>
            <CardTitle className="text-foreground">Bank Account for Payouts</CardTitle>
            <CardDescription className="text-muted-foreground">
              Add your bank details so we can create a Paystack payout account for you. Funds
              will be sent directly to your bank at checkout — we never hold your money.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="business-name" className="text-foreground">Business Name</Label>
              <Input
                id="business-name"
                placeholder="Your business name"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="bank-code" className="text-foreground">Bank Code</Label>
              <Input
                id="bank-code"
                placeholder="e.g., 044 for Access Bank, 070 for Equity Bank"
                value={bankCode}
                onChange={(e) => setBankCode(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Get your bank code from Paystack or your bank
              </p>
            </div>

            <div className="space-y-3">
              <Label htmlFor="account-number" className="text-foreground">Account Number</Label>
              <Input
                id="account-number"
                placeholder="Your bank account number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="account-name" className="text-foreground">Account Name</Label>
              <Input
                id="account-name"
                placeholder="Account holder name"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
              />
            </div>

            <div className="space-y-3">
              <Label htmlFor="commission-percent" className="text-foreground">Platform Commission (%)</Label>
              <Input
                id="commission-percent"
                type="number"
                min="0"
                max="100"
                value={String(commissionPercent)}
                onChange={(e) => setCommissionPercent(Number(e.target.value) || 5)}
              />
              <p className="text-xs text-muted-foreground">
                This is the platform's cut of each sale. The rest goes directly to your bank.
              </p>
            </div>

            <Button
              onClick={handleSave}
              disabled={isLoading || !bankCode || !accountNumber || !accountName}
              className="w-full bg-enkaji-orange hover:bg-enkaji-orange/90 text-enkaji-ink font-semibold"
            >
              {isLoading ? (
                <>
                  <Save className="mr-2 h-4 w-4 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Create Payout Account
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {saved && (
        <div className="p-4 rounded-lg bg-green-50 border border-green-100">
          <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
          <span className="text-sm text-green-700">Payout account created successfully.</span>
        </div>
      )}
    </div>
  )
}
