"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, ClipboardCheck, Store, Tag } from "lucide-react"

export function ClearanceCTASection() {
  return (
    <section className="bg-enkaji-cream/50 py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <p className="enkaji-eyebrow mb-3">Enkaji clearance</p>
          <h2 className="font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Give surplus stock a new route to market.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground md:text-base">
            Registered sellers can submit discounted products for review, then buyers can discover approved deals in the clearance marketplace.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/dashboard/clearance/apply">Apply to list stock <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/clearance">Browse clearance</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { icon: Store, number: "01", title: "Apply", description: "Share your seller and business details." },
            { icon: Tag, number: "02", title: "Submit", description: "Add surplus stock with your deal pricing." },
            { icon: ClipboardCheck, number: "03", title: "Review", description: "Submitted deals are checked before going live." },
          ].map((step) => (
            <article key={step.number} className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-enkaji-orange/35 hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-enkaji-orange/10 text-enkaji-orange">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-sm font-semibold tracking-widest text-muted-foreground/50">{step.number}</span>
              </div>
              <h3 className="mt-5 font-display text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
