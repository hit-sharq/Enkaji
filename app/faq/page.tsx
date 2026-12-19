import { WhatsAppButton } from "@/components/ui/whatsapp-button"
import { FAQSection } from "@/components/faq/faq-section"

export default function FAQPage() {
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="page-intro mb-12 text-center">
            <p className="enkaji-eyebrow mb-3">Support / Enkaji Trade Kenya</p>
            <h1 className="page-heading mb-4 font-display text-4xl font-semibold text-foreground md:text-5xl">
              Frequently Asked Questions
            </h1>
            <p className="text-lg text-muted-foreground">
              Find answers to common questions about Enkaji, our products, and services
            </p>
          </div>

          <FAQSection />
        </div>
      </div>
      <WhatsAppButton />
    </div>
  )
}
