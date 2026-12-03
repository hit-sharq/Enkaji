"use client"

import { useState } from "react"
import { Check, Copy, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"

export function CopyStoreLinkButton() {
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()

  const copyStoreLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      toast({ title: "Store link copied", description: "Share it anywhere so customers can find this shop." })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({
        title: "Could not copy link",
        description: "Your browser couldn't access the clipboard. Copy the page address from your browser instead.",
        variant: "destructive",
      })
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={copyStoreLink}
      className="w-full border-border bg-card/80 sm:w-auto"
    >
      {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
      {copied ? "Link copied" : "Copy store link"}
      <Copy className="ml-1 h-3.5 w-3.5 text-muted-foreground" />
    </Button>
  )
}
