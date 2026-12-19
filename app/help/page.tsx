import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Phone, Mail, MessageCircle, Clock, Search, FileText, Users, Shield } from "lucide-react"

export default function HelpPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <p className="enkaji-eyebrow mb-3">Support</p>
          <h1 className="page-heading font-display text-4xl font-semibold text-foreground mb-4 md:text-5xl">Help Center</h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Get the support you need. Find answers to common questions or contact our support team.
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-5 w-5" />
            <Input placeholder="Search for help articles..." className="pl-10 py-3 text-lg" />
          </div>
        </div>

        {/* Quick Help Categories */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <Card className="hover:shadow-card-hover transition-shadow cursor-pointer border border-border bg-card rounded-2xl shadow-card">
            <CardHeader className="text-center">
              <FileText className="h-12 w-12 text-enkaji-orange mx-auto mb-2" />
              <CardTitle className="text-lg">Getting Started</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center">Learn the basics of using Enkaji Trade Kenya</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-card-hover transition-shadow cursor-pointer border border-border bg-card rounded-2xl shadow-card">
            <CardHeader className="text-center">
              <Users className="h-12 w-12 text-enkaji-orange mx-auto mb-2" />
              <CardTitle className="text-lg">Account & Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center">Manage your account settings and profile</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-card-hover transition-shadow cursor-pointer border border-border bg-card rounded-2xl shadow-card">
            <CardHeader className="text-center">
              <Shield className="h-12 w-12 text-enkaji-orange mx-auto mb-2" />
              <CardTitle className="text-lg">Safety & Security</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center">Stay safe while trading online</p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-card-hover transition-shadow cursor-pointer border border-border bg-card rounded-2xl shadow-card">
            <CardHeader className="text-center">
              <MessageCircle className="h-12 w-12 text-enkaji-orange mx-auto mb-2" />
              <CardTitle className="text-lg">Orders & Payments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground text-center">Help with orders, payments, and refunds</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Contact Support */}
          <Card className="border border-border bg-card rounded-2xl shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-enkaji-orange" />
                Contact Support
              </CardTitle>
              <CardDescription>
                Can't find what you're looking for? Send us a message and we'll get back to you.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Subject</label>
                <Input placeholder="What do you need help with?" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Message</label>
                <Textarea placeholder="Describe your issue in detail..." rows={4} />
              </div>
              <Button className="w-full">Send Message</Button>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <Card className="border border-border bg-card rounded-2xl shadow-card">
            <CardHeader>
              <CardTitle>Get in Touch</CardTitle>
              <CardDescription>Multiple ways to reach our support team</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-enkaji-orange" />
                <div>
                  <p className="font-medium">Phone Support</p>
                  <p className="text-muted-foreground">+254 700 123 456</p>
                  <p className="text-sm text-muted-foreground">Mon-Fri, 8AM-6PM EAT</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-enkaji-orange" />
                <div>
                  <p className="font-medium">Email Support</p>
                  <p className="text-muted-foreground">support@enkajitrade.co.ke</p>
                  <p className="text-sm text-muted-foreground">Response within 24 hours</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-enkaji-orange" />
                <div>
                  <p className="font-medium">Business Hours</p>
                  <p className="text-muted-foreground">Monday - Friday: 8AM - 6PM</p>
                  <p className="text-muted-foreground">Saturday: 9AM - 4PM</p>
                  <p className="text-sm text-muted-foreground">East Africa Time (EAT)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* FAQ Section */}
        <div className="mt-12">
          <h2 className="font-display font-semibold text-2xl text-center mb-8">Frequently Asked Questions</h2>
          <div className="max-w-4xl mx-auto space-y-4">
            <Card className="border border-border bg-card rounded-2xl shadow-card">
              <CardHeader>
                <CardTitle className="text-lg">How do I create an account?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Click the "Sign Up" button in the top right corner and follow the registration process. You'll need to
                  provide your email address and create a secure password.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border bg-card rounded-2xl shadow-card">
              <CardHeader>
                <CardTitle className="text-lg">How do I list a product for sale?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  After signing in, go to your dashboard and click "Add Product". Fill in the product details, upload
                  photos, and set your price. Your listing will be reviewed before going live.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border bg-card rounded-2xl shadow-card">
              <CardHeader>
                <CardTitle className="text-lg">What payment methods do you accept?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  We accept M-Pesa, bank transfers, and major credit/debit cards. All payments are processed securely
                  through our trusted payment partners.
                </p>
              </CardContent>
            </Card>

            <Card className="border border-border bg-card rounded-2xl shadow-card">
              <CardHeader>
                <CardTitle className="text-lg">How does shipping work?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Sellers are responsible for shipping their products. We provide shipping guidelines and partner with
                  local courier services to ensure safe delivery of your orders.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
