interface HomepageProduct {
  name: string
  description?: string | null
}

export function isHomepageProduct(product: HomepageProduct) {
  return (
    !/^test\b/i.test(product.name.trim()) &&
    !product.description?.trim().toLowerCase().startsWith("cheap test product")
  )
}
