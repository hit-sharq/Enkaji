import { WhatsAppButton } from "@/components/ui/whatsapp-button"

export default function PrivacyPage() {
  return (
    <div className="legal-page min-h-screen">
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="legal-content-wrap mx-auto max-w-4xl">
              <p className="enkaji-eyebrow mb-3">Legal / Privacy</p>
              <h1 className="page-heading mb-8 font-display text-4xl font-semibold tracking-tight text-foreground md:text-5xl">Privacy Policy</h1>

          <div className="legal-copy prose prose-lg max-w-none space-y-8">
            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Information We Collect</h2>
              <p className="text-foreground/80 mb-4">
                We collect information you provide directly to us, such as when you create an account, make a purchase,
                or contact us. This may include your name, email address, phone number, shipping address, and payment
                information.
              </p>
              <p className="text-foreground/80">
                We also automatically collect certain information about your device and how you interact with our
                website, including your IP address, browser type, and pages visited.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">How We Use Your Information</h2>
              <ul className="list-disc pl-6 text-foreground/80 space-y-2">
                <li>Process and fulfill your orders</li>
                <li>Communicate with you about your orders and account</li>
                <li>Send you marketing communications (with your consent)</li>
                <li>Improve our website and services</li>
                <li>Comply with legal obligations</li>
              </ul>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Information Sharing</h2>
              <p className="text-foreground/80 mb-4">
                We do not sell, trade, or otherwise transfer your personal information to third parties without your
                consent, except as described in this policy. We may share your information with:
              </p>
              <ul className="list-disc pl-6 text-foreground/80 space-y-2">
                <li>Service providers who help us operate our business</li>
                <li>Payment processors to handle transactions</li>
                <li>Shipping companies to deliver your orders</li>
                <li>Legal authorities when required by law</li>
              </ul>
            </section>

            <section id="cookies" className="scroll-mt-24">
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Cookies</h2>
              <p className="text-foreground/80">
                Enkaji and service providers may use cookies or similar technologies to support essential site features,
                including account sessions, security and saved preferences. You can manage cookies through your browser
                settings. Blocking essential cookies may affect sign-in or other parts of the service.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Data Security</h2>
              <p className="text-foreground/80">
                We implement appropriate security measures to protect your personal information against unauthorized
                access, alteration, disclosure, or destruction. However, no method of transmission over the internet is
                100% secure.
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Your Rights</h2>
              <p className="text-foreground/80 mb-4">You have the right to:</p>
              <ul className="list-disc pl-6 text-foreground/80 space-y-2">
                <li>Access and update your personal information</li>
                <li>Request deletion of your personal information</li>
                <li>Opt out of marketing communications</li>
                <li>Request a copy of your personal information</li>
              </ul>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Contact Us</h2>
              <p className="text-foreground/80">
                If you have any questions about this Privacy Policy, please contact us through our{" "}
                <a href="/contact" className="text-enkaji-orange hover:underline">
                  contact page
                </a>
                .
              </p>
            </section>

            <section>
              <h2 className="font-display text-2xl font-bold text-foreground mb-4">Changes to This Policy</h2>
              <p className="text-foreground/80">
                We may update this Privacy Policy from time to time. We will notify you of any changes by posting the
                new policy on this page and updating the "Last Updated" date.
              </p>
              <p className="text-sm text-muted-foreground mt-4">Last Updated: January 2024</p>
            </section>
          </div>
        </div>
      </div>
      <WhatsAppButton />
    </div>
  )
}
