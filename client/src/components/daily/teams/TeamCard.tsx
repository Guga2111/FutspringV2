import type { ReactNode } from "react"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

interface TeamCardProps {
  // dot + name (or the rename input)
  title: ReactNode
  // stars average, final position…
  aside?: ReactNode
  children: ReactNode
  className?: string
}

// Borderless Clean Glass card shell shared by the scheduled, live and finished team lists
export function TeamCard({ title, aside, children, className }: TeamCardProps) {
  return (
    <Card className={cn("flex flex-col gap-3 p-[var(--card-padding)]", className)}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">{title}</div>
        {aside}
      </div>
      <ul className="-mx-2 flex flex-col">{children}</ul>
    </Card>
  )
}

export function TeamPlayerRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <li className={cn("flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-row-hover", className)}>
      {children}
    </li>
  )
}
