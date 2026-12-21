/**
 * Contact masking for anti-leakage.
 *
 * Pre-payment: seller phone, email, WhatsApp links, social handles, and external URLs
 * are never rendered to buyers. Post-payment (order PAID): contact details unlock
 * inside the Order Tracker.
 */

const PHONE_REGEX = /(?:\+?254|0)?7(?:[012][0-9]{8}|[3-9][0-9]{7})/g
const EMAIL_REGEX = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g
const URL_REGEX = /https?:\/\/[^\s<>"']+/g
const WHATSAPP_REGEX = /wa\.me\/[0-9+]+/gi

export function maskContactText(text: string): string {
  return text
    .replace(PHONE_REGEX, "[PHONE HIDDEN]")
    .replace(EMAIL_REGEX, "[EMAIL HIDDEN]")
    .replace(URL_REGEX, "[LINK HIDDEN]")
    .replace(WHATSAPP_REGEX, "[WHATSAPP HIDDEN]")
}

export function maskPhone(phone: string | null | undefined): string | null | undefined {
  if (!phone) return phone
  const digits = phone.replace(/\D/g, "")
  if (digits.length < 7) return "[PHONE HIDDEN]"
  const visible = digits.slice(-4)
  return `**** ${visible}`
}

export function maskEmail(email: string | null | undefined): string | null | undefined {
  if (!email) return email
  const [local, domain] = email.split("@")
  if (!local || !domain) return "[EMAIL HIDDEN]"
  const visibleLocal = local.slice(0, 2) + "***"
  return `${visibleLocal}@${domain}`
}

export function hasContactInfo(text: string): boolean {
  return (
    PHONE_REGEX.test(text) ||
    EMAIL_REGEX.test(text) ||
    URL_REGEX.test(text) ||
    WHATSAPP_REGEX.test(text)
  )
}
