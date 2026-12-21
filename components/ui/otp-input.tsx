"use client"

import { useEffect, useRef, useState } from "react"
import { Input } from "@/components/ui/input"

interface InputOtpGroupProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function InputOtpGroup({ value, onChange, disabled }: InputOtpGroupProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])
  const [digits, setDigits] = useState<string[]>(["", "", "", ""])

  useEffect(() => {
    const d = value.padEnd(4, "").slice(0, 4).split("")
    setDigits(d)
  }, [value])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      e.currentTarget.value = ""
      onChange("")
      if (index > 0) inputsRef.current[index - 1]?.focus()
    }
  }

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const val = e.target.value.replace(/\D/g, "").slice(0, 1)
    e.target.value = val
    const next = digits.map((d, i) => (i === index ? val : d)).join("")
    onChange(next)
    if (val && index < 3) inputsRef.current[index + 1]?.focus()
  }

  return (
    <div className="flex items-center gap-2">
      {digits.map((digit, i) => (
        <Input
          key={i}
          ref={(el) => {
            inputsRef.current[i] = el
          }}
          type="text"
          maxLength={1}
          value={digit}
          onChange={(e) => handleInput(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          disabled={disabled}
          className="w-10 h-10 text-center text-xl font-mono text-foreground rounded-lg"
          autoComplete="one-time-code"
          inputMode="numeric"
        />
      ))}
    </div>
  )
}
