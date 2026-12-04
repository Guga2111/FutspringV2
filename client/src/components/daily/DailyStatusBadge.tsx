import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { dailyStatusLabel, dailyStatusTone, type DailyStatus } from "@/types/daily"

type BadgeSize = "sm" | "md" | "lg"

// sm: cards (11px), md: lists (12px), lg: page header (12px, wider)
const sizeClass: Record<BadgeSize, string> = {
  sm: "px-[7px] text-[11px]",
  md: "px-2",
  lg: "",
}

interface DailyStatusBadgeProps {
  status: DailyStatus
  size?: BadgeSize
  className?: string
}

export function DailyStatusBadge({ status, size = "md", className }: DailyStatusBadgeProps) {
  return (
    <Badge
      variant="status"
      tone={dailyStatusTone[status]}
      className={cn(sizeClass[size], className)}
    >
      {dailyStatusLabel[status]}
    </Badge>
  )
}
