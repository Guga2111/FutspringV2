import { HugeiconsIcon } from "@hugeicons/react"
import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

interface StatValueProps {
  icon: ComponentProps<typeof HugeiconsIcon>["icon"]
  value: ReactNode
  label: string
  className?: string
}

export function StatValue({ icon, value, label, className }: StatValueProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-card text-muted-foreground shadow-card">
        <HugeiconsIcon icon={icon} className="size-4" aria-hidden />
      </span>
      <span className="grid min-w-0">
        <span className="truncate text-stat font-medium tabular-nums leading-[22px]" title={typeof value === "string" || typeof value === "number" ? String(value) : undefined}>{value}</span>
        <span className="truncate text-[11px] leading-[14px] text-muted-foreground" title={label}>{label}</span>
      </span>
    </div>
  )
}
