import { type NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { handleApiError, AuthenticationError, ValidationError } from "@/lib/errors"
import { prisma } from "@/lib/db"
import { pesapalService } from "@/lib/pesapal"
import { appConfig } from "@/lib/app-config"
import { SUBSCRIPTION_PLANS, getSubscriptionPeriodEnd, type SubscriptionPlanType } from "@/lib/subscription-plans"
import { checkSubscriptionNotifications } from "@/lib/subscription-notifications"

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    const subscription = await prisma.sellerSubscription.findUnique({
      where: { sellerId: user.id },
    })

    if (subscription) {
      await checkSubscriptionNotifications(subscription, user)
    }

    // Get current product count for the seller
    const productCount = await prisma.product.count({
      where: { sellerId: user.id }
    })

    return NextResponse.json({
      subscription,
      plans: SUBSCRIPTION_PLANS,
      productCount,
    })
  } catch (error) {
    const { error: errorMessage, statusCode } = handleApiError(error)
    return NextResponse.json({ error: errorMessage }, { status: statusCode })
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      throw new AuthenticationError()
    }

    if (user.role !== "SELLER") {
      throw new ValidationError("Only sellers can subscribe to plans")
    }

    const { planType, phoneNumber } = await request.json()

    if (!SUBSCRIPTION_PLANS[planType as keyof typeof SUBSCRIPTION_PLANS]) {
      throw new ValidationError("Invalid subscription plan")
    }

    const selectedPlanType = planType as SubscriptionPlanType
    const plan = SUBSCRIPTION_PLANS[selectedPlanType]
    const periodStart = new Date()
    const periodEnd = getSubscriptionPeriodEnd(selectedPlanType, periodStart)

    // Check if seller already has an active subscription
    const existingSubscription = await prisma.sellerSubscription.findUnique({
      where: { sellerId: user.id }
    })

    if (existingSubscription?.plan === planType && existingSubscription?.status === "ACTIVE") {
      throw new ValidationError("You are already subscribed to this plan")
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
        message: "Subscription activated successfully",
        subscription: {
          plan: planType,
          status: "ACTIVE"
        }
      })
    }

    // Paid plan - create Pesapal payment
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

    // Submit order to Pesapal
    const orderData = {
      id: `SUB-${subscription.id}-${Date.now()}`,
      currency: "KES",
      amount: plan.price,
      description: `${plan.name} Subscription — ${appConfig.APP_FULL_NAME}`,
      callback_url: `${appConfig.APP_URL}/api/pesapal/callback`,
      billing_address: {
        email_address: user.email,
        phone_number: normalizedPhone,
        country_code: "KE",
        first_name: user.firstName || "",
        last_name: user.lastName || "",
        line_1: "",
        city: "Nairobi",
        state: "Nairobi",
        postal_code: "",
        zip_code: ""
      }
    }

    const pesapalResponse = await pesapalService.submitOrder(orderData)

    // Create Pesapal payment record
    await prisma.pesapalPayment.create({
      data: {
        orderId: pesapalResponse.merchant_reference,
        userId: user.id,
        amount: plan.price,
        currency: "KES",
        pesapalTrackingId: pesapalResponse.order_tracking_id,
        pesapalMerchantRef: pesapalResponse.merchant_reference,
        paymentMethod: "CARD",
        status: "PENDING"
      }
    })

    // Update subscription with Pesapal tracking ID
    await prisma.sellerSubscription.update({
      where: { id: subscription.id },
      data: {
        pesapalSubscriptionId: pesapalResponse.order_tracking_id
      }
    })

    return NextResponse.json({
      message: "Payment initiated. Please complete payment to activate subscription.",
      subscription: {
        id: subscription.id,
        plan: planType,
        status: "UNPAID"
      },
      redirectUrl: pesapalResponse.redirect_url || `${appConfig.APP_URL}/seller/subscription?payment=pending`,
      trackingId: pesapalResponse.order_tracking_id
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
