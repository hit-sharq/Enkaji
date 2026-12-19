import Link from "next/link"
import { CheckCircle2, Clock3, CircleX, Package, ShoppingBag } from "lucide-react"
import { requireAuth } from "@/lib/auth"
import { verifyPaystackCheckout } from "@/lib/paystack-checkout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: { reference?: string; trxref?: string }
}) {
  const user = await requireAuth()
  const params = searchParams
  const reference = params.reference || params.trxref || ""

  let result: Awaited<ReturnType<typeof verifyPaystackCheckout>> | null = null
  if (/^[A-Za-z0-9_-]{8,100}$/.test(reference)) {
    try {
      result = await verifyPaystackCheckout(reference, user.id)
    } catch (error) {
      console.error("[Checkout] Return verification failed:", error)
    }
  }

  const completed = result?.status === "completed"
  const failed = result?.status === "failed"
  const Icon = completed ? CheckCircle2 : failed ? CircleX : Clock3
  const title = completed ? "Payment confirmed" : failed ? "Payment not completed" : "Payment is being confirmed"
  const description = completed
    ? "Your payment was verified and your order is confirmed."
    : failed
      ? "The payment provider reported that this transaction did not complete. You can return to your cart and try again."
      : "We haven’t received final confirmation yet. Your order status will update when the provider confirms the payment."

  return (
    <main className="min-h-[70vh] bg-background px-4 py-12 md:py-20">
      <div className="mx-auto max-w-2xl">
        <Card className="overflow-hidden rounded-2xl border-border shadow-card">
          <div className="h-1 bg-primary" />
          <CardHeader className="items-center px-6 pt-10 text-center sm:px-10">
            <div className="mb-4 flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="size-8" aria-hidden="true" />
            </div>
            <p className="enkaji-eyebrow">Checkout update</p>
            <CardTitle className="font-display text-3xl font-semibold">{title}</CardTitle>
            <p className="max-w-lg text-pretty leading-relaxed text-muted-foreground">{description}</p>
          </CardHeader>
          <CardContent className="px-6 pb-10 sm:px-10">
            <div className="flex items-center justify-between gap-4 border-y border-border py-4 text-sm">
              <span className="text-muted-foreground">Payment reference</span>
              <span className="break-all font-mono text-xs text-foreground">{reference || "Unavailable"}</span>
            </div>
            {result?.orderId && (
              <div className="flex items-center justify-between gap-4 border-b border-border py-4 text-sm">
                <span className="text-muted-foreground">Order number</span>
                <span className="font-medium text-foreground">{result.orderNumber}</span>
              </div>
            )}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {completed && result?.orderId ? (
                <Button asChild className="flex-1">
                  <Link href={`/orders/${result.orderId}`}><Package data-icon="inline-start" />View order</Link>
                </Button>
              ) : (
                <Button asChild className="flex-1">
                  <Link href="/cart">Return to cart</Link>
                </Button>
              )}
              <Button asChild variant="outline" className="flex-1">
                <Link href="/shop"><ShoppingBag data-icon="inline-start" />Continue shopping</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
