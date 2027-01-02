"use client"

import { ReviewsManagement } from "@/components/admin/reviews-management"

export default function ReviewsAdminPage() {
  return (
    <div className="space-y-6">
      <div><p className="enkaji-eyebrow">Admin</p><h1 className="text-3xl font-bold">Review Moderation</h1></div>
      <ReviewsManagement />
    </div>
  )
}
