import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { handleApiError } from "@/lib/errors"
import { generateUniqueSlug } from "@/lib/slug"
import { sendEmail, sellerRegistrationEmail } from "@/lib/email"
import { paystackService } from "@/lib/paystack"
import { appConfig } from "@/lib/app-config"
import { getSellerSubscription, isSubscriptionActive } from "@/lib/subscription"
import { getSubscriptionPeriodEnd, SUBSCRIPTION_PLANS, type SubscriptionPlanType } from "@/lib/subscription-plans"

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await db.user.findUnique({
      where: { clerkId: userId },
      include: {
        sellerProfile: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const body = await req.json()
    const { businessName, description, location, phoneNumber, website, businessType } = body
    const requestedPlan = body.plan ?? "BASIC"

    if (!businessName || !location || !phoneNumber || !businessType) {
      return NextResponse.json(
        {
          error: "Missing required fields: businessName, location, phoneNumber, businessType",
        },
        { status: 400 },
      )
    }

    if (typeof requestedPlan !== "string" || !(requestedPlan in SUBSCRIPTION_PLANS)) {
      return NextResponse.json({ error: "Invalid subscription plan" }, { status: 400 })
    }

    const plan = requestedPlan as SubscriptionPlanType
    const selectedPlan = SUBSCRIPTION_PLANS[plan]

    const existingSubscription = await getSellerSubscription(user.id)

    if (user.sellerProfile && existingSubscription?.plan) {
      if (existingSubscription.status === "ACTIVE" && isSubscriptionActive(existingSubscription)) {
        return NextResponse.json({
          success: true,
          message: "You already have a seller account",
          isExisting: true,
          sellerProfile: user.sellerProfile,
          redirectTo: "/dashboard",
        })
      }

      if (existingSubscription.status === "UNPAID") {
        return NextResponse.json({
          success: false,
          message: "Payment pending. Please complete payment to activate your seller account.",
          requiresPayment: true,
          redirectUrl: `${appConfig.APP_URL}/dashboard/subscription?payment=pending`,
          trackingId: null,
        })
      }
    }

    const isFreePlan = selectedPlan.price === 0

    const now = new Date()
    const periodEnd = getSubscriptionPeriodEnd(plan, now)

    const existingSlugs = await db.sellerProfile.findMany({
      select: { slug: true },
    })
    const slug = generateUniqueSlug(businessName, existingSlugs.map((s) => s.slug).filter((slug): slug is string => slug !== null))

    let sellerProfile
    if (user.sellerProfile) {
      sellerProfile = await db.sellerProfile.update({
        where: { userId: user.id },
        data: {
          businessName,
          slug,
          businessType,
          description,
          location,
          phone: phoneNumber,
          website,
        },
      })
    } else {
      sellerProfile = await db.sellerProfile.create({
        data: {
          userId: user.id,
          businessName,
          slug,
          businessType,
          description,
          location,
          phone: phoneNumber,
          website,
        },
      })
    }

    const subscription = await db.sellerSubscription.upsert({
      where: { sellerId: user.id },
      update: {
        plan,
        status: isFreePlan ? "ACTIVE" : "UNPAID",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        pesapalSubscriptionId: null,
      },
      create: {
        sellerId: user.id,
        plan,
        status: isFreePlan ? "ACTIVE" : "UNPAID",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    })

    const sellerName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Seller"
    try {
      await sendEmail(
        user.email,
        `Welcome to ${appConfig.APP_NAME} — ${businessName}`,
        sellerRegistrationEmail(sellerName, businessName)
      )
    } catch (emailError) {
      console.error("Welcome email failed (registration still completed):", emailError)
    }

    if (!isFreePlan) {
      const paymentReference = `SUB-${subscription.id}-${Date.now()}`
      const callbackUrl = new URL("/dashboard/subscription?payment=pending", appConfig.APP_URL)

      const paystackResponse = await paystackService.initializeTransaction({
        email: user.email,
        amount: Math.round(selectedPlan.price * 100),
        currency: "KES",
        reference: paymentReference,
        callback_url: callbackUrl.toString(),
        metadata: {
          subscriptionId: subscription.id,
          plan,
          customerEmail: user.email,
          currency: "KES",
          amount: selectedPlan.price,
          phoneNumber: phoneNumber,
        },
      })

      if (!paystackResponse.data.authorization_url) {
        throw new Error("Payment provider did not return a checkout URL")
      }

      await db.sellerSubscription.update({
        where: { id: subscription.id },
        data: {
          pesapalSubscriptionId: paystackResponse.data.reference,
        },
      })

      return NextResponse.json({
        success: true,
        message: "Payment required. Please complete payment to activate your subscription.",
        sellerProfile,
        isExisting: false,
        requiresPayment: true,
        redirectUrl: paystackResponse.data.authorization_url,
        trackingId: paystackResponse.data.reference,
      })
    }

    await db.user.update({
      where: { id: user.id },
      data: { role: "SELLER" },
    })

    return NextResponse.json({
      success: true,
      message: "Seller account created successfully",
      sellerProfile,
      isExisting: false,
    })
  } catch (error) {
    console.error("Seller registration error:", error)
    return handleApiError(error)
  }
}
