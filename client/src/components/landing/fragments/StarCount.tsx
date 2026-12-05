import { HugeiconsIcon } from "@hugeicons/react"
import { StarIcon } from "@hugeicons/core-free-icons"
import { cn } from "@/lib/utils"

// Numeric rating with an Amber star.
export function StarCount({ stars, className, iconClassName }: { stars: number; className?: string; iconClassName?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 tabular-nums", className)} aria-label={`${stars} estrelas`}>
      {stars}
      <HugeiconsIcon icon={StarIcon} className={cn("size-3.5 fill-current text-highlight-text", iconClassName)} aria-hidden />
    </span>
  )
}
