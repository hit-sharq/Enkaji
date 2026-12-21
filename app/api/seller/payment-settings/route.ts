import { type NextRequest, NextResponse } from "next/server"
import { auth } from "@clerk/nextjs/server"
import { db } from "@/lib/db"
import { paystackService } from "@/lib/paystack"
import { handleApiError } from "@/lib/errors"

const DEFAULT_COMMISSION_PERCENT = 5

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth()

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await db.user.findUnique({
      where: { clerkId: userId },
      include: { sellerProfile: true },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (user.role !== "SELLER" || !user.sellerProfile) {
      return NextResponse.json({ error: "Seller profile not found" }, { status: 404 })
    }

    const body = await request.json()
    const { bankCode, accountNumber, accountName, businessName, platformCommissionPercent } = body

    if (!bankCode || !accountNumber || !accountName) {
      return NextResponse.json(
        { error: "Bank code, account number, and account name are required" },
        { status: 400 },
      )
    }

    const commissionPercent = Number(platformCommissionPercent) || DEFAULT_COMMISSION_PERCENT
    if (commissionPercent < 0 || commissionPercent > 100) {
      return NextResponse.json({ error: "Commission percent must be between 0 and 100" }, { status: 400 })
    }

    // Create Paystack Subaccount so funds split directly to the seller's bank at checkout
    const subaccount = await paystackService.createSubaccount({
      business_name: businessName || user.sellerProfile.businessName,
      bank_code: bankCode,
      account_number: accountNumber,
      account_name: accountName,
      percentage_charge: commissionPercent,
    })

    // Save subaccount details to seller profile (no funds held by platform)
    await db.sellerProfile.update({
      where: { userId: user.id },
      data: {
        bankCode,
        accountNumber,
        accountName,
        paystackSubaccountCode: subaccount.data.subaccount_code,
        paystackSubaccountId: String(subaccount.data.id),
        platformCommissionPercent: commissionPercent,
        subaccountVerified: true,
      },
    })

    return NextResponse.json({
      success: true,
      message: "Payout account created. Funds will now split directly to your bank at checkout.",
      subaccount: {
        subaccountCode: subaccount.data.subaccount_code,
        bankCode: subaccount.data.bank_code,
        accountNumber: subaccount.data.account_number,
        accountName: subaccount.data.account_name,
        commissionPercent: subaccount.data.percentage_charge,
      },
    })
  } catch (error) {
    console.error("Error creating seller payout account:", error)
    return handleApiError(error)
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth()

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await db.user.findUnique({
      where: { clerkId: userId },
      include: { sellerProfile: true },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (user.role !== "SELLER" || !user.sellerProfile) {
      return NextResponse.json({ error: "Seller profile not found" }, { status: 404 })
    }

    const profile = user.sellerProfile

    return NextResponse.json({
      hasPayoutAccount: !!profile.paystackSubaccountCode,
      subaccountCode: profile.paystackSubaccountCode,
      bankCode: profile.bankCode,
      accountNumber: profile.accountNumber,
      accountName: profile.accountName,
      commissionPercent: profile.platformCommissionPercent,
      subaccountVerified: profile.subaccountVerified,
    })
  } catch (error) {
    console.error("Error fetching seller payout account:", error)
    return handleApiError(error)
  }
}
