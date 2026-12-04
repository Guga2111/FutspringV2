import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"

interface BackToLoginProps {
  to?: string
  label?: string
}

export function BackToLogin({ to = "/auth?tab=login", label = "Voltar para o login" }: BackToLoginProps) {
  return (
    <Button asChild variant="ghost" className="-ml-3 self-start px-3 font-medium text-muted-foreground hover:text-foreground">
      <Link to={to}>
        <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden className="size-4" />
        {label}
      </Link>
    </Button>
  )
}
