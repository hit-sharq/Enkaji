/** Paystack Payment Gateway Integration */
import crypto from 'crypto'

export interface PaystackConfig {
  secretKey: string
  publicKey: string
  baseUrl: string
}

export interface PaystackTransactionInit {
  email: string
  amount: number // in kobo (smallest currency unit)
  currency: string
  reference: string
  callback_url: string
  metadata?: Record<string, any>
  // Split payment: send part of funds directly to seller's subaccount
  subaccount?: string
  split?: Array<{
    subaccount: string
    share: number // percentage share for the subaccount (e.g. 95 = 95%)
  }>
  bearer?: string // who bears Paystack fees: 'account' | 'subaccount'
}

export interface PaystackTransactionVerify {
  status: boolean
  message: string
  data: {
    id: number
    domain: string
    status: string
    reference: string
    amount: number
    currency: string
    customer: {
      id: number
      first_name: string
      last_name: string
      email: string
      phone: string
      metadata: any
    }
    authorized_at: string
    paid_at: string | null
    created_at: string
    channel: string
    ip_address: string
    fees: number | null
    metadata: any
    log: number
    fees_split: null
    split?: {
      total: number
      subaccounts: Array<{
        subaccount: string
        share: number
        primary: boolean
        liability_bearer: string
      }>
    }
  }
}

export interface PaystackSubaccount {
  business_name: string
  bank_code: string
  account_number: string
  account_name: string
  percentage_charge?: number // platform's cut %
  metadata?: Record<string, any>
}

export interface PaystackSubaccountResponse {
  status: boolean
  message: string
  data: {
    id: number
    domain: string
    business_name: string
    bank_code: string
    account_number: string
    account_name: string
    percentage_charge: number
    subaccount_code: string
    created_at: string
    updated_at: string
    metadata: any
  }
}

export interface PaystackCallbackData {
  reference: string
  trxref: string
  status: string
  amount: number
  currency: string
  gateway_response: string
  paid_at: string
  channel: string
  ip_address: string
  fees: number | null
  metadata: any
  customer: {
    id: number
    first_name: string
    last_name: string
    email: string
    phone: string
    metadata: any
  }
  log: number
}

// Determine environment from env var (default to sandbox for safety)
const isProduction = process.env.PAYSTACK_ENVIRONMENT === 'production'

// Validate that credentials are present
if (!process.env.PAYSTACK_SECRET_KEY) {
  console.warn('[Paystack] Paystack secret key is not configured')
}

// Paystack configuration
export const paystackConfig: PaystackConfig = {
  secretKey: process.env.PAYSTACK_SECRET_KEY || '',
  publicKey: process.env.PAYSTACK_PUBLIC_KEY || '',
  baseUrl: isProduction
    ? 'https://api.paystack.co' // Production/Live
    : 'https://api.paystack.co', // Paystack uses same URL for test and live, key determines environment
}

export class PaystackService {
  private config: PaystackConfig

  constructor(config: PaystackConfig) {
    this.config = config
  }

  private validateCredentials(): void {
    if (!this.config.secretKey || this.config.secretKey.trim() === '') {
      throw new Error(
        'Paystack secret key not configured. PAYSTACK_SECRET_KEY is missing or empty.'
      )
    }
  }

  /**
   * Initialize a Paystack transaction
   */
  async initializeTransaction(data: PaystackTransactionInit): Promise<{
    status: boolean
    message: string
    data: {
      authorization_url: string
      access_code: string
      reference: string
    }
  }> {
    this.validateCredentials()

    console.log('[Paystack] Initializing transaction:', {
      email: data.email,
      amount: data.amount,
      currency: data.currency,
      reference: data.reference,
    })

    const response = await fetch(`${this.config.baseUrl}/transaction/initialize`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: data.email,
        amount: data.amount, // amount in kobo
        currency: data.currency,
        reference: data.reference,
        callback_url: data.callback_url,
        metadata: data.metadata,
        subaccount: data.subaccount,
        split: data.split,
        bearer: data.bearer,
      }),
    })

    const responseText = await response.text()
    console.log('[Paystack] Initialize response:', response.status, responseText.substring(0, 500))

    if (!response.ok) {
      throw new Error(`Paystack initialize failed (${response.status}): ${responseText.substring(0, 200)}`)
    }

    let result: any
    try {
      result = JSON.parse(responseText)
    } catch {
      throw new Error(`Paystack initialize failed: Invalid JSON response`)
    }

    if (!result.status) {
      throw new Error(`Paystack initialize failed: ${result.message || 'Unknown error'}`)
    }

    return {
      status: result.status,
      message: result.message,
      data: {
        authorization_url: result.data.authorization_url,
        access_code: result.data.access_code,
        reference: data.reference,
      },
    }
  }

  /**
   * Create a Paystack Subaccount for a seller.
   * Funds can be split directly to this subaccount at checkout.
   */
  async createSubaccount(data: PaystackSubaccount): Promise<{
    status: boolean
    message: string
    data: {
      id: number
      subaccount_code: string
      business_name: string
      bank_code: string
      account_number: string
      account_name: string
      percentage_charge: number
    }
  }> {
    this.validateCredentials()

    const response = await fetch(`${this.config.baseUrl}/subaccount`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        business_name: data.business_name,
        bank_code: data.bank_code,
        account_number: data.account_number,
        account_name: data.account_name,
        percentage_charge: data.percentage_charge,
        metadata: data.metadata,
      }),
    })

    const responseText = await response.text()
    console.log('[Paystack] Create subaccount response:', response.status, responseText.substring(0, 500))

    if (!response.ok) {
      throw new Error(`Paystack create subaccount failed (${response.status}): ${responseText.substring(0, 200)}`)
    }

    let result: any
    try {
      result = JSON.parse(responseText)
    } catch {
      throw new Error('Paystack create subaccount failed: Invalid JSON response')
    }

    if (!result.status) {
      throw new Error(`Paystack create subaccount failed: ${result.message || 'Unknown error'}`)
    }

    return {
      status: result.status,
      message: result.message,
      data: {
        id: result.data.id,
        subaccount_code: result.data.subaccount_code,
        business_name: result.data.business_name,
        bank_code: result.data.bank_code,
        account_number: result.data.account_number,
        account_name: result.data.account_name,
        percentage_charge: result.data.percentage_charge,
      },
    }
  }

  /**
   * Verify a Paystack transaction
   */
  async verifyTransaction(reference: string): Promise<PaystackTransactionVerify> {
    this.validateCredentials()

    console.log('[Paystack] Verifying transaction:', reference)

    const response = await fetch(`${this.config.baseUrl}/transaction/verify/${encodeURIComponent(reference)}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.config.secretKey}`,
      },
    })

    const responseText = await response.text()
    console.log('[Paystack] Verify response:', response.status, responseText.substring(0, 500))

    if (!response.ok) {
      throw new Error(`Paystack verify failed (${response.status}): ${responseText.substring(0, 200)}`)
    }

    let result: any
    try {
      result = JSON.parse(responseText)
    } catch {
      throw new Error(`Paystack verify failed: Invalid JSON response`)
    }

    if (!result.status) {
      throw new Error(`Paystack verify failed: ${result.message || 'Unknown error'}`)
    }

    return {
      status: result.status,
      message: result.message,
      data: result.data,
    }
  }

  /**
   * Verify a payment signature/webhook
   */
  verifyWebhookSignature(secret: string, body: string, signature: string): boolean {
    const expectedSignature = crypto
      .createHmac('sha512', secret)
      .update(body)
      .digest('hex')

    if (!/^[a-f0-9]{128}$/i.test(signature)) return false

    const expected = Buffer.from(expectedSignature, 'hex')
    const received = Buffer.from(signature, 'hex')
    return expected.length === received.length && crypto.timingSafeEqual(expected, received)
  }
}

// Singleton instance
export const paystackService = new PaystackService(paystackConfig)

/**
 * Format amount for Paystack (convert to kobo - smallest currency unit for NGN)
 * For other currencies, amount is still in the smallest unit
 */
export function formatPaystackAmount(amount: number | string): number {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return Math.round(num * 100) // Convert to kobo
}

/**
 * Format amount from kobo back to main currency unit
 */
export function formatPaystackAmountFromKobo(amount: number): number {
  return amount / 100
}

/**
 * Generate a unique order reference
 */
export function generateOrderReference(prefix: string = 'ORD'): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `${prefix}-${timestamp}-${random}`
}

/**
 * Generate a transaction reference
 */
export function generateTransactionReference(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = crypto.randomBytes(4).toString('hex').toUpperCase()
  return `PAY-${timestamp}${random}`
}

/**
 * Check if payment was successful based on Paystack status
 */
export function isPaymentSuccessful(status: string): boolean {
  return status === 'success'
}

/**
 * Map Paystack payment status to internal status
 */
export function mapPaystackStatus(status: string): string {
  const statusMap: Record<string, string> = {
    'success': 'completed',
    'failed': 'failed',
    'pending': 'pending',
    'abandoned': 'abandoned',
    'reversed': 'reversed',
  }
  return statusMap[status.toLowerCase()] || 'pending'
}

/**
 * Validate payment method for Paystack
 */
export function isValidPaymentMethod(method: string): boolean {
  const validMethods = [
    'card',
    'bank_transfer',
    'ussd',
    'mobile_money',
    'qr',
  ]
  return validMethods.includes(method.toLowerCase())
}
