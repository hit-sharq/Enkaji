import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"
import { getCurrentUser } from "@/lib/auth"
import { SellerRegistrationForm } from "@/components/seller/seller-registration-form"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Check, ArrowUpRight } from "lucide-react"
import { SUBSCRIPTION_PLANS } from "@/lib/subscription-plans"

export const dynamic = "force-dynamic"

const subscriptionPlans = Object.entries(SUBSCRIPTION_PLANS).map(([key, plan]) => ({
  ...plan,
  key,
  description: plan.durationDays === 365 ? "Free for one year" : "30-day access period",
  popular: key === "PREMIUM",
}))

export default async function SellPage() {
  const user = await getCurrentUser()
  if (!user) redirect("/sign-in")

  const alreadySeller = Boolean(user.sellerProfile)

  return (
    <div className="min-h-screen bg-background">
      <section className="bg-enkaji-ink text-enkaji-ivory">
        <div className="container grid items-center gap-10 py-12 md:grid-cols-[1fr_0.85fr] md:gap-16 md:py-20">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-enkaji-orange">For Kenyan businesses</p>
            <h1 className="max-w-xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
              Put your business in motion.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-enkaji-ivory/75 md:text-lg">
              Bring your products to a marketplace built for local trade. Choose a plan, set up your seller profile and start meeting buyers.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-enkaji-ivory/75">
              <span className="inline-flex items-center gap-2"><Check className="size-4 text-enkaji-orange" /> Seller dashboard</span>
              <span className="inline-flex items-center gap-2"><Check className="size-4 text-enkaji-orange" /> Order management</span>
              <span className="inline-flex items-center gap-2"><Check className="size-4 text-enkaji-orange" /> Buyer discovery</span>
            </div>
            <a href="#seller-plans" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-enkaji-orange transition-colors hover:text-enkaji-ivory">
              Compare seller plans <ArrowUpRight className="size-4" aria-hidden="true" />
            </a>
          </div>
          <div className="relative min-h-72 overflow-hidden md:min-h-[26rem]">
            <Image
              src="/about-marketplace.png"
              alt="A Kenyan shopkeeper and customer discussing goods at a local business counter"
              fill
              sizes="(max-width: 768px) 100vw, 42vw"
              className="object-cover"
            />
            <div className="absolute bottom-0 left-0 max-w-xs bg-background p-5 text-foreground sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-enkaji-orange">Trade that moves us</p>
              <p className="mt-2 font-display text-lg font-semibold leading-snug">Your next customer could be one good listing away.</p>
            </div>
          </div>
        </div>
      </section>

      <main className="container py-14 md:py-20">
        <section id="seller-plans" className="scroll-mt-24">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="enkaji-eyebrow">Choose how you grow</p>
            <h2 className="mt-3 text-balance font-display text-3xl font-semibold md:text-4xl">A plan for your next stage.</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">Every plan includes access to the seller dashboard, order management and customer support.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {subscriptionPlans.map((plan) => (
              <Card key={plan.key} className={plan.popular ? "relative border-primary shadow-elevated" : "border-border shadow-card"}>
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">Most Popular</Badge>
                )}
                <CardHeader className="text-center">
                  <CardTitle className="font-display text-xl">{plan.name}</CardTitle>
                  <p className="font-display text-3xl font-semibold text-foreground">
                    {plan.price === 0 ? "Free" : `KES ${plan.price.toLocaleString()}`}
                    {plan.price > 0 && <span className="ml-1 text-sm font-normal text-muted-foreground">/ 30 days</span>}
                  </p>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="flex flex-col gap-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto mt-14 max-w-3xl scroll-mt-24 md:mt-20" id="seller-registration">
          <div className="mb-6">
            <p className="enkaji-eyebrow">Create your seller profile</p>
            <h2 className="mt-3 font-display text-2xl font-semibold md:text-3xl">Start with the details of your business.</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">Your plan and business information are reviewed before your storefront goes live.</p>
          </div>
          {alreadySeller ? (
            <Card className="border-border bg-card rounded-2xl shadow-card">
              <CardHeader>
                <CardTitle className="font-display text-xl">You&apos;re already a seller</CardTitle>
                <CardDescription>
                  Your seller profile is already set up. Head to your dashboard to manage products, orders and payouts.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row">
                <Link href="/dashboard">
                  <Button className="w-full bg-enkaji-orange font-medium text-enkaji-ink hover:bg-enkaji-orange/90 sm:w-auto">
                    Go to Seller Dashboard
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="w-full sm:w-auto">
                    Continue Shopping
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <SellerRegistrationForm
              plans={subscriptionPlans}
              user={{
                id: user.id,
                email: user.email,
                firstName: user.firstName ?? null,
                lastName: user.lastName ?? null,
              }}
            />
          )}
        </section>
      </main>
    </div>
  )
}
