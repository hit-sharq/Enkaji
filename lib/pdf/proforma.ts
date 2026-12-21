import { PDFDocument, rgb, StandardFonts } from "pdf-lib"
import { appConfig } from "@/lib/app-config"

export interface ProformaData {
  invoiceNumber: string
  invoiceDate: string
  dueDate: string
  buyer: {
    name: string
    email: string
    company?: string | null
    taxId?: string | null
    address?: string | null
    city?: string | null
    county?: string | null
    country?: string | null
  }
  seller: {
    name: string
    businessName: string
    email: string
    phone?: string | null
    kraPin?: string | null
    etimsPin?: string | null
    businessRegistrationNumber?: string | null
    address?: string | null
    city?: string | null
    county?: string | null
    country?: string | null
  }
  items: Array<{
    description: string
    quantity: number
    unitPrice: number
    total: number
    sellerName: string
  }>
  subtotal: number
  tax: number
  shipping: number
  discount: number
  total: number
  currency: string
  paymentMethod?: string | null
  notes?: string
  platformCommission?: number
  sellerPayoutAmount?: number
}

function formatMoney(amount: number): string {
  return `KSh ${amount.toLocaleString("en-KE", { minimumFractionDigits: 2 })}`
}

export async function generateProformaPDF(data: ProformaData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()
  const page = pdfDoc.addPage([595.28, 841.89]) // A4
  const { width, height } = page.getSize()

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

  const margin = 50
  const pageWidth = width
  let y = margin

  // Helper to draw text
  const text = (str: string, x: number, yPos: number, size = 10, useBold = false, color = rgb(0, 0, 0)) => {
    page.drawText(str, {
      x, y: yPos, size, font: useBold ? fontBold : font, color,
    })
  }

  // Helper to draw a line
  const line = (x1: number, y1: number, x2: number, y2: number, color = rgb(0.88, 0.88, 0.88)) => {
    page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, color, thickness: 1 })
  }

  // Header
  text("PROFORMA INVOICE", margin, y, 20, true)
  text("Enkaji Trade Kenya — Zero-Custody Marketplace", margin, y - 15, 9, false, rgb(0.4, 0.4, 0.4))
  text(appConfig.APP_URL || "https://enkaji.co.ke", margin, y - 27, 9, false, rgb(0.4, 0.4, 0.4))

  y -= 55

  // Invoice Details box
  text("Invoice Details", margin, y, 10, true)
  line(margin, y - 8, pageWidth - margin, y - 8)
  y -= 18

  const detailX = margin
  const colWidth = 130

  text("Invoice #:", detailX, y, 8, true)
  text(data.invoiceNumber, detailX + colWidth, y, 8)
  y -= 15

  text("Date:", detailX, y, 8, true)
  text(data.invoiceDate, detailX + colWidth, y, 8)
  y -= 15

  text("Due Date:", detailX, y, 8, true)
  text(data.dueDate, detailX + colWidth, y, 8)
  y -= 15

  text("Currency:", detailX, y, 8, true)
  text(data.currency, detailX + colWidth, y, 8)
  y -= 30

  // Buyer section
  text("Bill To", margin, y, 10, true)
  line(margin, y - 8, pageWidth - margin, y - 8)
  y -= 16

  text(data.buyer.name, margin, y, 9)
  y -= 12
  if (data.buyer.company) { text(data.buyer.company, margin, y, 9); y -= 12 }
  text(data.buyer.email || "", margin, y, 9)
  y -= 12
  if (data.buyer.taxId) { text(`Tax ID (KRA PIN): ${data.buyer.taxId}`, margin, y, 9); y -= 12 }
  if (data.buyer.address) { text(data.buyer.address, margin, y, 9); y -= 12 }
  if (data.buyer.city && data.buyer.county) { text(`${data.buyer.city}, ${data.buyer.county}`, margin, y, 9); y -= 12 }

  y -= 10

  // Seller section (right side)
  const sellerX = pageWidth / 2 + 20
  let sellerY = height - margin - 75 // Start near buyer section
  text("From (Seller)", sellerX, sellerY, 10, true)
  sellerY -= 14
  text(data.seller.businessName, sellerX, sellerY, 9)
  sellerY -= 11
  text(data.seller.name, sellerX, sellerY, 9)
  sellerY -= 11
  text(data.seller.email || "", sellerX, sellerY, 9)
  sellerY -= 11
  if (data.seller.kraPin) { text(`KRA PIN: ${data.seller.kraPin}`, sellerX, sellerY, 9); sellerY -= 11 }
  if (data.seller.etimsPin) { text(`eTIMS PIN: ${data.seller.etimsPin}`, sellerX, sellerY, 9); sellerY -= 11 }
  if (data.seller.businessRegistrationNumber) { text(`Reg No: ${data.seller.businessRegistrationNumber}`, sellerX, sellerY, 9); sellerY -= 11 }

  y -= 10

  // Items table header
  text("Items", margin, y, 10, true)
  line(margin, y - 8, pageWidth - margin, y - 8)
  y -= 16

  const col1 = margin
  const col2 = pageWidth - margin - 200
  const col3 = pageWidth - margin - 140
  const col4 = pageWidth - margin - 70

  text("Description", col1, y, 8, true)
  text("Qty", col2, y, 8, true)
  text("Unit Price", col3, y, 8, true)
  text("Total", col4, y, 8, true)
  y -= 15

  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    color: rgb(0.5, 0.5, 0.5),
    thickness: 0.5,
  })
  y -= 8

  for (const item of data.items) {
    text(item.description, col1, y, 8)
    text(item.quantity.toString(), col2, y, 8)
    text(formatMoney(item.unitPrice).replace("KSh ", ""), col3, y, 8)
    text(formatMoney(item.total).replace("KSh ", ""), col4, y, 8)
    y -= 16
  }

  y -= 10

  // Totals section (right aligned)
  const totalsLabelX = pageWidth - margin - 220
  const totalsValueX = pageWidth - margin - 40

  const totals: Array<[string, number]> = [
    ["Subtotal", data.subtotal],
    ["Tax (VAT 16%)", data.tax],
    ["Shipping", data.shipping],
    ["Discount", -data.discount],
    ["Platform Commission", data.platformCommission ?? 0],
    ["Seller Payout (direct)", data.sellerPayoutAmount ?? 0],
  ]

  for (const [label, value] of totals) {
    text(String(label), totalsLabelX, y, 9, true)
    if (label === "Seller Payout (direct)") {
      text(formatMoney(value).replace("KSh ", ""), totalsValueX, y, 9, false, rgb(0, 0, 0))
    } else if (value >= 0) {
      text(formatMoney(value).replace("KSh ", ""), totalsValueX, y, 9, false, rgb(0, 0, 0))
    } else {
      text(`-${formatMoney(Math.abs(value)).replace("KSh ", "")}`, totalsValueX, y, 9, false, rgb(0, 0, 0))
    }
    y -= 16
  }

  // Grand total line
  line(totalsLabelX, y - 5, pageWidth - margin, y - 5, rgb(0, 0, 0))
  text("GRAND TOTAL", totalsLabelX, y - 10, 11, true)
  text(formatMoney(data.total).replace("KSh ", ""), totalsValueX, y - 10, 11, false, rgb(0, 0, 0))

  y -= 40

  // Notes section
  if (data.notes || data.platformCommission || data.sellerPayoutAmount) {
    text("Notes", margin, y, 10, true)
    line(margin, y - 8, pageWidth - margin, y - 8)
    y -= 16

    text(data.notes || "", margin, y, 9, false, rgb(0.3, 0.3, 0.3))
    y -= 25

    text("Payment Split (Zero-Custody):", margin, y, 9, true)
    y -= 12
    text(`Platform commission: ${formatMoney(data.platformCommission ?? 0)}`, margin, y, 9)
    y -= 12
    text(`Seller receives directly via Paystack: ${formatMoney(data.sellerPayoutAmount ?? 0)}`, margin, y, 9)
    y -= 12
    text("Enkaji never holds buyer or seller funds.", margin, y, 9)
    y -= 25
  }

  // Footer
  const footerY = margin + 30
  line(margin, footerY, pageWidth - margin, footerY)
  text("Generated by Enkaji Trade Kenya — " + (appConfig.APP_URL || "https://enkaji.co.ke"), margin, footerY - 15, 8, false, rgb(0.6, 0.6, 0.6))
  text("This is a proforma document, not a tax invoice. Final tax invoice issued upon payment.", margin, footerY - 27, 8, false, rgb(0.6, 0.6, 0.6))

  const pdfBytes = await pdfDoc.save()
  return pdfBytes
}
