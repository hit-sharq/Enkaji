export const SUBSCRIPTION_PLANS = {
  BASIC: {
    name: "Basic Seller",
    price: 0,
    durationDays: 365,
    features: ["Up to 20 products", "Basic analytics", "Standard support"],
    maxProducts: 20,
  },
  PREMIUM: {
    name: "Premium Seller",
    price: 1500,
    durationDays: 30,
    features: [
      "Unlimited products",
      "Featured listings",
      "Advanced analytics",
      "Priority support",
      "Bulk upload tools",
      "Custom branding",
    ],
    maxProducts: -1,
  },
  ENTERPRISE: {
    name: "Enterprise Seller",
    price: 5000,
    durationDays: 30,
    features: [
      "Everything in Premium",
      "Dedicated account manager",
      "API access",
      "Custom integrations",
      "White-label options",
    ],
    maxProducts: -1,
  },
} as const

export type SubscriptionPlanType = keyof typeof SUBSCRIPTION_PLANS

export function getSubscriptionPeriodEnd(plan: SubscriptionPlanType, start = new Date()): Date {
  return new Date(start.getTime() + SUBSCRIPTION_PLANS[plan].durationDays * 24 * 60 * 60 * 1000)
}
