import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { handleApiError, AuthenticationError, ValidationError } from "@/lib/errors"
import { prisma } from "@/lib/db"
import { paystackService } from "@/lib/paystack"
import { appConfig } from "@/lib/app-config"
import { SUBSCRIPTION_PLANS, getSubscriptionPeriodEnd, type SubscriptionPlanType } from "@/lib/subscription-plans"
import { checkSubscriptionNotifications } from "@/lib/subscription-notifications"

export const dynamic = 'force-dynamic'

// GET - Get current subscription and available plans
export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    if (user.role !== "SELLER") {
      throw new ValidationError("Only sellers can access subscription information")
    }

    const subscription = await prisma.sellerSubscription.findUnique({
      where: { sellerId: user.id }
    })

    if (subscription) {
      await checkSubscriptionNotifications(subscription, user)
    }

    // Get current product count
    const productCount = await prisma.product.count({
      where: { sellerId: user.id }
    })

    // Get subscription history
    const subscriptionHistory = await prisma.order.findMany({
      where: { 
        userId: user.id,
        paymentMethod: "PAYSTACK",
        orderNumber: { startsWith: "SUB-" },
      },
      orderBy: { createdAt: "desc" },
      take: 10
    })

    return NextResponse.json({
      subscription,
      plans: SUBSCRIPTION_PLANS,
      productCount,
      subscriptionHistory
    })
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}

// POST - Change subscription plan
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    if (user.role !== "SELLER") {
      throw new ValidationError("Only sellers can change subscriptions")
    }

    const { planType, phoneNumber } = await request.json()

    if (!SUBSCRIPTION_PLANS[planType as keyof typeof SUBSCRIPTION_PLANS]) {
      throw new ValidationError("Invalid subscription plan")
    }

    const selectedPlanType = planType as SubscriptionPlanType
    const plan = SUBSCRIPTION_PLANS[selectedPlanType]
    const periodStart = new Date()
    const periodEnd = getSubscriptionPeriodEnd(selectedPlanType, periodStart)

    // Check current subscription
    const currentSubscription = await prisma.sellerSubscription.findUnique({
      where: { sellerId: user.id }
    })

    if (currentSubscription?.plan === planType && currentSubscription?.status === "ACTIVE") {
      throw new ValidationError("You are already subscribed to this plan")
    }

    // Check product count against new plan limits
    const productCount = await prisma.product.count({
      where: { sellerId: user.id }
    })

    if (plan.maxProducts !== -1 && productCount > plan.maxProducts) {
      throw new ValidationError(`You have ${productCount} products, but the ${plan.name} plan only allows ${plan.maxProducts}. Please delete some products before downgrading.`)
    }

    if (plan.price === 0) {
      // Free plan - activate immediately
      await prisma.sellerSubscription.upsert({
        where: { sellerId: user.id },
        update: {
          plan: selectedPlanType,
          status: "ACTIVE",
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
          pesapalSubscriptionId: null
        },
        create: {
          sellerId: user.id,
          plan: selectedPlanType,
          status: "ACTIVE",
          currentPeriodStart: periodStart,
          currentPeriodEnd: periodEnd,
        },
      })

      return NextResponse.json({ 
        message: "Subscription changed successfully",
        subscription: {
          plan: planType,
          status: "ACTIVE"
        }
      })
    }

    // Paid plan - initialize Paystack payment
    if (!phoneNumber) {
      throw new ValidationError("Phone number is required for paid plans")
    }

    // Normalize phone number
    const normalizedPhone = normalizePhoneNumber(phoneNumber)

    // Create subscription record with UNPAID status (pending payment)
    const subscription = await prisma.sellerSubscription.upsert({
      where: { sellerId: user.id },
      update: {
        plan: selectedPlanType,
        status: "UNPAID",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
      create: {
        sellerId: user.id,
        plan: selectedPlanType,
        status: "UNPAID",
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
    })

    const paymentReference = `SUB-${subscription.id}-${Date.now()}`
    const callbackUrl = new URL("/dashboard/subscription?payment=pending", appConfig.APP_URL)

    const paystackResponse = await paystackService.initializeTransaction({
      email: user.email,
      amount: Math.round(plan.price * 100),
      currency: "KES",
      reference: paymentReference,
      callback_url: callbackUrl.toString(),
      metadata: {
        subscriptionId: subscription.id,
        plan: selectedPlanType,
        customerEmail: user.email,
        currency: "KES",
        amount: plan.price,
        phoneNumber: normalizedPhone,
      },
    })

    if (!paystackResponse.data.authorization_url) {
      throw new Error("Payment provider did not return a checkout URL")
    }

    // Store Paystack reference on subscription
    await prisma.sellerSubscription.update({
      where: { id: subscription.id },
      data: {
        pesapalSubscriptionId: paystackResponse.data.reference,
      },
    })

    return NextResponse.json({
      message: "Payment initiated. Please complete payment to activate subscription.",
      subscription: {
        id: subscription.id,
        plan: planType,
        status: "PENDING"
      },
      redirectUrl: paystackResponse.data.authorization_url,
      trackingId: paystackResponse.data.reference,
    })
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}

// Helper function to normalize phone number
function normalizePhoneNumber(phone: string): string {
  let cleaned = phone.replace(/[^\d+]/g, '')
  
  if (cleaned.startsWith('+254')) {
    return cleaned
  } else if (cleaned.startsWith('254')) {
    return '+' + cleaned
  } else if (cleaned.startsWith('0')) {
    return '+254' + cleaned.substring(1)
  } else if (cleaned.length === 10) {
    return '+254' + cleaned
  }
  
  return phone.startsWith('+') ? phone : '+' + cleaned
}
