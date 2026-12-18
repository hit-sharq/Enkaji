import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Check, Handshake, MapPin, ShieldCheck, Store, TrendingUp } from "lucide-react"
import { WhatsAppButton } from "@/components/ui/whatsapp-button"
import { Button } from "@/components/ui/button"

const principles = [
  {
    icon: ShieldCheck,
    title: "Trust, made visible",
    description: "Clear listings and verified trade help buyers make decisions with confidence.",
  },
  {
    icon: Store,
    title: "Built for local business",
    description: "A practical place for Kenyan businesses to present stock and reach new customers.",
  },
  {
    icon: Handshake,
    title: "Better partnerships",
    description: "We bring buyers and sellers together around straightforward, lasting business relationships.",
  },
]

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <div>
        <section className="bg-enkaji-ink text-enkaji-ivory">
          <div className="container grid items-center gap-10 py-14 md:grid-cols-[1fr_0.92fr] md:gap-16 md:py-20">
            <div className="animate-fade-in">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-enkaji-orange">About Enkaji</p>
              <h1 className="max-w-2xl text-balance font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
                Good stock.<br />
                <span className="text-enkaji-orange">Better connections.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-enkaji-ivory/75 md:text-lg">
                Enkaji Trade Kenya is a marketplace for surplus stock, clear terms and more confident trade. We help
                businesses find the right goods and help sellers put their products in front of buyers across Kenya.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/shop">Explore the marketplace <ArrowRight data-icon="inline-end" /></Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-enkaji-ivory/30 bg-transparent text-enkaji-ivory hover:bg-enkaji-ivory/10 hover:text-enkaji-ivory">
                  <Link href="/sell">Start selling</Link>
                </Button>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-enkaji-ivory/70">
                <span className="inline-flex items-center gap-2"><Check className="size-4 text-enkaji-orange" /> Trade with clarity</span>
                <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-enkaji-orange" /> Rooted in Kenya</span>
              </div>
            </div>
            <div className="relative min-h-72 overflow-hidden md:min-h-[30rem]">
              <Image
                src="/about-marketplace.png"
                alt="A Kenyan shopkeeper and customer discussing goods at a local business counter"
                fill
                priority
                sizes="(max-width: 768px) 100vw, 45vw"
                className="object-cover"
              />
              <div className="absolute bottom-0 left-0 max-w-xs bg-background p-5 text-foreground sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-enkaji-orange">Trade that moves us</p>
                <p className="mt-2 font-display text-lg font-semibold leading-snug">Every good deal starts with the right connection.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="container grid gap-8 py-16 md:grid-cols-[0.7fr_1.3fr] md:gap-20 md:py-24">
          <div>
            <p className="enkaji-eyebrow">Our point of view</p>
            <h2 className="mt-3 max-w-sm text-balance font-display text-3xl font-semibold leading-tight md:text-4xl">
              Commerce works better when it feels human.
            </h2>
          </div>
          <div className="max-w-2xl space-y-5 text-base leading-relaxed text-muted-foreground md:text-lg">
            <p>
              Finding the right supplier or buyer shouldn&apos;t depend on who you already know. Enkaji creates a shared
              space where businesses can discover products, compare options and start a conversation.
            </p>
            <p>
              We focus on the details that make trade easier: useful product information, clear expectations and tools
              designed around the way real businesses buy and sell. The result is a more connected marketplace for
              Kenya&apos;s business community.
            </p>
          </div>
        </section>

        <section className="border-y border-border bg-muted/60 py-16 md:py-20">
          <div className="container">
            <div className="mb-10 max-w-2xl">
              <p className="enkaji-eyebrow">What guides us</p>
              <h2 className="mt-3 text-balance font-display text-3xl font-semibold md:text-4xl">Trade, with a little more care.</h2>
            </div>
            <div className="grid gap-px overflow-hidden border border-border bg-border md:grid-cols-3">
              {principles.map(({ icon: Icon, title, description }) => (
                <article key={title} className="group bg-background p-6 transition-colors duration-300 hover:bg-card md:p-8">
                  <Icon className="size-6 text-enkaji-orange transition-transform duration-300 group-hover:-translate-y-1" aria-hidden="true" />
                  <h3 className="mt-8 font-display text-xl font-semibold">{title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container py-16 md:py-24">
          <div className="flex flex-col justify-between gap-8 border-b border-border pb-10 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="enkaji-eyebrow">A marketplace for momentum</p>
              <h2 className="mt-3 text-balance font-display text-3xl font-semibold md:text-4xl">From a listing to a lasting partnership.</h2>
            </div>
            <TrendingUp className="size-10 shrink-0 text-enkaji-orange" aria-hidden="true" />
          </div>
          <div className="grid gap-8 py-8 md:grid-cols-3">
            <div><p className="font-display text-xl font-semibold">Discover</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Browse products and businesses across categories in one place.</p></div>
            <div><p className="font-display text-xl font-semibold">Connect</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Reach out directly and get the details you need to make a decision.</p></div>
            <div><p className="font-display text-xl font-semibold">Grow</p><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Build relationships that can take your business further.</p></div>
          </div>
          <div className="flex flex-col items-start justify-between gap-5 bg-enkaji-orange p-6 text-white sm:flex-row sm:items-center md:p-8">
            <div>
              <p className="font-display text-2xl font-semibold">Ready to make your next connection?</p>
              <p className="mt-1 text-sm text-white/85">Find your place in Kenya&apos;s business marketplace.</p>
            </div>
            <Button asChild variant="secondary" className="shrink-0 bg-background text-foreground hover:bg-background/90">
              <Link href="/contact">Talk to our team <ArrowRight data-icon="inline-end" /></Link>
            </Button>
          </div>
        </section>
      </div>
      <WhatsAppButton />
    </div>
  )
}
