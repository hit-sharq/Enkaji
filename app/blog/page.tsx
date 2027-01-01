import type { Metadata } from "next"
import { prisma } from "@/lib/db"
import { BlogGrid } from "@/components/blog/blog-grid"
import type { BlogPost } from "@/lib/types"

export const metadata: Metadata = {
  title: "Enkaji Journal — Business & Trade Insights",
  description:
    "Insights on Kenyan B2B trade, wholesale pricing, bulk buying, logistics and supplier verification from the Enkaji Trade Kenya team.",
  alternates: { canonical: "/blog" },
}

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({
    where: {
      status: "PUBLISHED",
    },
    include: {
      author: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
    orderBy: { publishedAt: "desc" },
  })

  // Convert to match BlogPost interface
  const blogPosts: BlogPost[] = posts.map(post => ({
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt,
    imageUrl: post.featuredImage,
    createdAt: post.createdAt,
  }))

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <p className="enkaji-eyebrow mb-3">Journal</p>
        <h1 className="font-display font-semibold text-3xl text-foreground mb-8">Blog</h1>
      </div>
      <BlogGrid posts={blogPosts} />
    </div>
  )
}
