import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Package, Clock, Users, MapPin, ArrowRight } from "lucide-react"
import Link from "next/link"
import { db } from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { notFound } from "next/navigation"

export default async function GroupDealPage({ params }: { params: { id: string } }) {
  const deal = await db.groupDeal.findUnique({
    where: { id: params.id },
    include: {
      seller: {
        select: {
          firstName: true,
          lastName: true,
          sellerProfile: {
            select: {
              businessName: true,
              isBusinessVerified: true,
            },
          },
        },
      },
      product: true,
    },
  })

  if (!deal) {
    return notFound()
  }

  const filledPercent = Math.min(100, Math.round((deal.currentQuantity / deal.targetQuantity) * 100))
  const isFilled = deal.currentQuantity >= deal.targetQuantity
  const daysRemaining = Math.ceil((new Date(deal.expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24))

  return (
    <div className="min-h-screen bg-background">
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <Link href="/group-deals" className="text-sm font-medium text-muted-foreground flex items-center gap-2 hover:text-foreground">
            <ArrowRight className="w-4 h-4 rotate-180" />
            Back to group deals
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  {deal.title}
                </CardTitle>
                <Badge variant={deal.status === "ACTIVE" ? "default" : "secondary"}>
                  {deal.status === "ACTIVE" ? "Active" : "Closed"}
                </Badge>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">{deal.description}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  <div className="p-4 rounded-xl bg-muted border border-border/50">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Group Price</div>
                    <div className="text-2xl font-bold text-foreground">KSh {Number(deal.pricePerUnit)}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-muted border border-border/50">
                    <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Target Quantity</div>
                    <div className="text-2xl font-bold text-foreground">{deal.targetQuantity}</div>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex justify-between mb-2 text-sm">
                    <span className="text-muted-foreground">Group Progress</span>
                    <span className="text-muted-foreground">{deal.currentQuantity} / {deal.targetQuantity}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div className="bg-enkaji-orange h-2 rounded-full transition-all duration-300" style={{ width: `${filledPercent}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {isFilled ? "Group is filled! Checkout now." : `Need ${deal.targetQuantity - deal.currentQuantity} more commitments to unlock.`}
                  </p>
                </div>

                {deal.county && (
                  <div className="flex items-center gap-2 mb-4 text-sm text-muted-foreground">
                    <MapPin className="w-4 h-4" />
                    Delivery county: {deal.county}
                  </div>
                )}

                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
                  <Clock className="w-4 h-4" />
                  Expires in {daysRemaining} days
                </div>

                <Button
                  className="w-full bg-enkaji-orange hover:bg-enkaji-orange/90 text-enkaji-ink font-semibold py-3"
                  disabled={isFilled || deal.status !== "ACTIVE"}
                >
                  {isFilled ? "Checkout Now" : "Commit to Buy"}
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle>About Group Buying</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Split-a-Load lets buyers pool orders to hit MOQ pricing. No money is collected until the group fills.
                </p>
                <ul className="space-y-3 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Pool orders with other buyers
                  </li>
                  <li className="flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Unlock discounted bulk pricing
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Pay only when group fills
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}
