import { prisma } from "@/lib/db"

import { SUBSCRIPTION_PLANS } from "@/lib/subscription-plans"

export { getSubscriptionPeriodEnd, SUBSCRIPTION_PLANS } from "@/lib/subscription-plans"

export async function getSellerSubscription(userId: string) {
  return await prisma.sellerSubscription.findUnique({
    where: { sellerId: userId },
  })
}

export function isSubscriptionActive(subscription: { status: string; currentPeriodEnd: Date } | null) {
  if (!subscription) return false
  if (subscription.status !== "ACTIVE") return false
  return new Date() < new Date(subscription.currentPeriodEnd)
}

export function getPlanPrice(plan: string): number {
  return SUBSCRIPTION_PLANS[plan as keyof typeof SUBSCRIPTION_PLANS]?.price ?? 0
}

export function isFreePlan(plan: string): boolean {
  return getPlanPrice(plan) === 0
}
