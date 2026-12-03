import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { SellerRegistrationForm } from "@/components/seller/seller-registration-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Check } from "lucide-react"
import { SUBSCRIPTION_PLANS } from "@/lib/subscription-plans"

export const dynamic = 'force-dynamic'

const subscriptionPlans = Object.entries(SUBSCRIPTION_PLANS).map(([key, plan]) => ({
  ...plan,
  key,
  description: plan.durationDays === 365 ? "Free for one year" : "30-day access period",
  popular: key === "PREMIUM",
}))

export default async function SellPage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/sign-in")
  }

  return (
    <div className="min-h-screen">
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <span className="enkaji-eyebrow mb-2 block">Sell on Enkaji</span>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground mb-4 md:text-4xl">Start Selling on Enkaji Trade Kenya</h1>
            <p className="text-muted-foreground">
              Join thousands of successful sellers across Kenya. Choose a plan that works for you and start listing your
              products today.
            </p>
          </div>

          {/* Subscription Plans Preview */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-center mb-6">Choose Your Plan</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {subscriptionPlans.map((plan) => (
                <Card key={plan.key} className={plan.popular ? "border-enkaji-orange border-2 relative" : ""}>
                  {plan.popular && (
                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-enkaji-orange">Most Popular</Badge>
                  )}
                  <CardHeader className="text-center">
                    <CardTitle>{plan.name}</CardTitle>
                    <div className="text-2xl font-bold">
                      {plan.price === 0 ? "Free" : `KES ${plan.price.toLocaleString()}`}
                      {plan.price > 0 && <span className="text-sm font-normal text-muted-foreground">/30 days</span>}
                    </div>
                    <CardDescription>{plan.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {plan.features.map((feature) => (
                        <li key={feature} className="flex items-start text-sm">
                          <Check className="h-4 w-4 text-enkaji-orange mr-2 mt-0.5 flex-shrink-0" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
            <p className="text-center text-sm text-muted-foreground mt-4">
              All plans include access to our seller dashboard, order management, and customer support.
              You can upgrade or downgrade your plan at any time.
            </p>
          </div>

          <SellerRegistrationForm
            plans={subscriptionPlans}
            user={{
              id: user.id,
              email: user.email,
              firstName: user.firstName ?? null,
              lastName: user.lastName ?? null,
            }}
          />
        </div>
      </main>
    </div>
  )
}
