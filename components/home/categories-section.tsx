"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  ArrowRight,
  Book,
  Car,
  Factory,
  Gamepad2,
  GraduationCap,
  HardHat,
  Heart,
  Home,
  Monitor,
  Palette,
  Package,
  Smartphone,
  Sun,
  Truck,
  Wrench,
  Wheat,
  Zap,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { useEffect, useState, useCallback } from "react"

interface Category {
  id: string
  name: string
  description: string
  slug: string
  image?: string
}

const CategoriesSkeleton = () => (
  <section className="bg-muted/30 py-16 md:py-20">
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="mb-8 flex items-end justify-between">
        <div className="space-y-2">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-10 w-32 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  </section>
)

const categoryIcons: Record<string, LucideIcon> = {
  "agriculture-farming": Wheat,
  "arts-crafts": Palette,
  "automotive-parts": Car,
  "beauty-personal-care": Heart,
  "books-stationery": Book,
  "chemicals-materials": Factory,
  "computers-it": Monitor,
  "construction-materials": HardHat,
  "education-training": GraduationCap,
  electronics: Smartphone,
  "fashion-apparel": Palette,
  "food-beverages": Wheat,
  "home-appliances": Home,
  "home-garden": Home,
  "industrial-equipment": Factory,
  "solar-renewable": Sun,
  "sports-recreation": Gamepad2,
  "tools-hardware": Wrench,
  "vehicles-transport": Truck,
  "generators-power": Zap,
}

export function CategoriesSection() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)

  const fetchCategories = useCallback(async () => {
    try {
      const response = await fetch("/api/categories?limit=12")
      if (response.ok) {
        const data = await response.json()
        setCategories(Array.isArray(data) ? data : data.categories ?? [])
      }
    } catch (error) {
      console.error("Failed to fetch categories:", error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  if (loading) {
    return <CategoriesSkeleton />
  }

  if (categories.length === 0) {
    return null
  }

  return (
    <section className="bg-muted/30 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="enkaji-eyebrow mb-2">Goods listed by sellers</p>
            <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">
              Browse product categories
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
              Explore everyday goods and specialist products available from registered sellers.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="w-fit rounded-full border-enkaji-orange/30 text-enkaji-orange hover:bg-enkaji-orange/5">
            <Link href="/categories">
              View All
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.slice(0, 12).map((category) => (
            <Link key={category.id} href={`/categories/${category.slug}`}>
              <Card className="group h-full overflow-hidden border border-border/70 bg-card shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-enkaji-orange/40 hover:shadow-lg">
                <CardContent className="relative flex min-h-32 items-center gap-4 overflow-hidden p-4 text-left sm:min-h-36 sm:p-5">
                  <div className="pointer-events-none absolute -right-7 -top-8 h-24 w-24 rounded-full bg-enkaji-orange/5 transition-transform duration-500 group-hover:scale-150" />
                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-enkaji-orange/10 text-enkaji-orange transition-all duration-300 group-hover:rotate-[-4deg] group-hover:bg-enkaji-orange group-hover:text-enkaji-ink">
                    {(() => {
                      const Icon = categoryIcons[category.slug] || Package
                      return <Icon className="h-6 w-6" strokeWidth={1.7} />
                    })()}
                  </div>
                  <div className="relative min-w-0 flex-1">
                    <h3 className="line-clamp-2 font-display text-sm font-semibold text-foreground transition-colors group-hover:text-enkaji-orange sm:text-base">
                      {category.name}
                    </h3>
                    <span className="mt-1.5 block text-xs text-muted-foreground">Explore sector</span>
                  </div>
                  <ArrowRight className="relative h-4 w-4 shrink-0 text-muted-foreground transition-all duration-300 group-hover:translate-x-1 group-hover:text-enkaji-orange" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
