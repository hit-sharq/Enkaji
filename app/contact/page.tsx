import { WhatsAppButton } from "@/components/ui/whatsapp-button"
import { ContactForm } from "@/components/contact/contact-form"
import { Card, CardContent } from "@/components/ui/card"
import { Mail, Phone, MapPin, MessageCircle } from "lucide-react"

export default function ContactPage() {
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="page-intro mb-12 text-center">
            <p className="enkaji-eyebrow mb-3 block">Contact / Enkaji Trade Kenya</p>
            <h1 className="page-heading mb-4 font-display text-4xl font-semibold tracking-tight text-foreground md:text-5xl">Get in Touch</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Have questions about our products or want to learn more about our businesses? We'd love to hear from you!
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground mb-6">Send us a Message</h2>
              <ContactForm />
            </div>

            {/* Contact Information */}
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground mb-6">Contact Information</h2>

              <div className="space-y-6">
                <Card className="border border-border bg-card">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <Mail className="w-6 h-6 text-enkaji-orange mt-1" />
                      <div>
                        <h3 className="font-semibold text-lg mb-2">Message Us</h3>
                        <p className="text-muted-foreground">
                          Use the form on this page to send us a message and we'll get back to you.
                        </p>
                        <p className="text-sm text-muted-foreground">We typically reply within 24 hours.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-border bg-card">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <Phone className="w-6 h-6 text-enkaji-orange mt-1" />
                      <div>
                        <h3 className="font-semibold text-lg mb-2">Phone</h3>
                        <p className="text-muted-foreground">+254 794 773 456</p>
                        <p className="text-sm text-muted-foreground">Monday - Friday, 9AM - 6PM EAT</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-border bg-card">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <MapPin className="w-6 h-6 text-enkaji-orange mt-1" />
                      <div>
                        <h3 className="font-semibold text-lg mb-2">Address</h3>
                        <p className="text-muted-foreground">
                          Enkaji Marketplace
                          <br />
                          Nairobi, Kenya
                          <br />
                          East Africa
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border border-border bg-card">
                  <CardContent className="p-6">
                    <div className="flex items-start space-x-4">
                      <MessageCircle className="w-6 h-6 text-enkaji-orange mt-1" />
                      <div>
                        <h3 className="font-semibold text-lg mb-2">WhatsApp</h3>
                        <p className="text-muted-foreground">+254 792 687 584</p>
                        <p className="text-sm text-muted-foreground">Quick support via WhatsApp</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* FAQ Link */}
              <div className="mt-8 p-6 bg-enkaji-orange/10 rounded-xl border border-enkaji-orange/20">
                <h3 className="font-semibold text-lg mb-2">Frequently Asked Questions</h3>
                <p className="text-muted-foreground mb-4">
                  Find quick answers to common questions about orders, payments, shipping, and selling.
                </p>
                <a href="/faq" className="text-enkaji-orange hover:text-enkaji-orange/80 font-medium transition-colors">
                  Visit our FAQ →
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
      <WhatsAppButton />
    </div>
  )
}
