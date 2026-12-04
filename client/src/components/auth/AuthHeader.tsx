import type { ReactNode } from "react"
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react"
import { cn } from "@/lib/utils"

type HeaderTone = "neutral" | "brand" | "success" | "destructive"

const toneClass: Record<HeaderTone, string> = {
  neutral: "bg-card text-foreground shadow-card",
  brand: "bg-brand-muted text-brand-text",
  success: "bg-success-muted text-success",
  destructive: "bg-destructive-muted text-destructive-soft",
}

interface AuthHeaderProps {
  icon?: IconSvgElement
  tone?: HeaderTone
  title: string
  children: ReactNode
}

// Header of single-purpose public screens (recovery, verification, unsubscribe, /instalar): optional semantic icon
// badge, Geist page title and muted explanation
export function AuthHeader({ icon, tone = "brand", title, children }: AuthHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      {icon && (
        <span className={cn("flex size-10 items-center justify-center rounded-inset", toneClass[tone])}>
          <HugeiconsIcon icon={icon} aria-hidden className="size-5" />
        </span>
      )}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-page font-medium md:text-page-lg">{title}</h1>
        <p className="text-body text-muted-foreground md:text-body-lg">{children}</p>
      </div>
    </header>
  )
}
