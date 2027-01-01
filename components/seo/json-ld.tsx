import type { ReactNode } from "react"

type JsonLdValue = Record<string, unknown> | Array<Record<string, unknown>>

export function JsonLd({ data }: { data: JsonLdValue }) {
  return (
    <script
      type="application/ld+json"
      // Suppress the escaping of "<" so JSON-LD stays valid with special chars.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}