"use client"

import { TestimonialsManagement } from "@/components/admin/testimonials-management"

export default function TestimonialsAdminPage() {
  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">Testimonials</h1></div>
      <TestimonialsManagement />
    </div>
  )
}
