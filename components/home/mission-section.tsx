"use client"

import Link from "next/link"
import { ArrowRight, Package, Store, Wrench } from "lucide-react"
import { Button } from "@/components/ui/button"

export function MissionSection() {
  const steps = [
    {
      icon: Wrench,
      number: "01",
      title: "Discover a local service",
      description: "Browse service providers and find support for the work you need done.",
    },
    {
      icon: Package,
      number: "02",
      title: "Shop seller-listed goods",
      description: "Explore product listings and visit a seller storefront for more details.",
    },
    {
      icon: Store,
      number: "03",
      title: "Register before you sell",
      description: "Create a seller account before listing surplus stock, seasonal produce, or other goods.",
    },
  ]

  return (
    <section className="bg-enkaji-cream/40 py-16 md:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
        <div>
          <p className="enkaji-eyebrow mb-3">One place for services and goods</p>
          <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight md:text-4xl lg:text-5xl">
            Find what you need. <span className="text-enkaji-orange">Sell what you have.</span>
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-7 text-muted-foreground md:text-base">
            Discover services and products, or register your business as a seller before adding goods to the marketplace.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/services">Explore services <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/sell">Register as a seller</Link>
            </Button>
          </div>
        </div>

        <div className="relative space-y-3">
          <div aria-hidden="true" className="absolute bottom-8 left-7 top-8 hidden border-l border-dashed border-enkaji-orange/30 sm:block" />
          {steps.map((step) => (
            <article key={step.number} className="relative flex gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-enkaji-orange/30 hover:shadow-md sm:gap-5 sm:p-5">
              <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-enkaji-orange/10 text-enkaji-orange">
                <step.icon className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-enkaji-orange">STEP {step.number}</p>
                <h3 className="mt-1 font-display text-base font-semibold text-foreground sm:text-lg">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{step.description}</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/60" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
