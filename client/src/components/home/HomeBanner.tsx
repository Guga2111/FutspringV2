import { HugeiconsIcon } from "@hugeicons/react"
import { PlusSignIcon } from "@hugeicons/core-free-icons"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { Button } from "@/components/ui/button"

export function HomeBanner({ onCreatePelada }: { onCreatePelada: () => void }) {
  const date = format(new Date(), "EEEE, d 'de' MMMM", { locale: ptBR })
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-page font-medium md:text-page-lg">Início</h1>
        <p className="text-body-sm first-letter:uppercase text-muted-foreground md:text-body">{date}</p>
      </div>
      <Button variant="outline" size="sm" className="hidden md:inline-flex" onClick={onCreatePelada}>
        <HugeiconsIcon icon={PlusSignIcon} aria-hidden />
        Nova pelada
      </Button>
    </header>
  )
}
