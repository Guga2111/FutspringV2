import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"

interface SessionCardHeaderProps {
  id: string
  title: string
  subtitle?: string
  dailyId?: number
  action?: string
}

export function SessionCardHeader({ id, title, subtitle, dailyId, action }: SessionCardHeaderProps) {
  return (
    <header className="flex min-w-0 items-start justify-between gap-2">
      <div className="grid min-w-0 gap-0.5">
        <h2 id={id} className="text-title font-semibold">{title}</h2>
        {subtitle && <p className="truncate text-caption text-muted-foreground" title={subtitle}>{subtitle}</p>}
      </div>
      {dailyId != null && (
        <Button asChild variant="ghost" size="sm" className="-mr-2 -mt-1.5 shrink-0">
          <Link to={`/daily/${dailyId}`}>
            {action}
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden />
          </Link>
        </Button>
      )}
    </header>
  )
}
