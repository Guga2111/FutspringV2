import { HugeiconsIcon } from "@hugeicons/react"
import { PlusSignIcon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { DailyDetail } from "@/types/daily"
import { isWritable } from "@/utils/subscription"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"

interface LiveSessionCardProps {
  daily: DailyDetail
  onEnterResults: () => void
  onFinalize: () => void
}

function matchesTitle(count: number): string {
  if (count === 0) return "Nenhuma partida lançada"
  return count === 1 ? "1 partida lançada" : `${count} partidas lançadas`
}

export default function LiveSessionCard({ daily, onEnterResults, onFinalize }: LiveSessionCardProps) {
  const count = daily.matches.length
  const writable = isWritable(daily.subscription)

  return (
    <Card
      role="region"
      aria-label="Sessão ao vivo"
      className="bg-gradient-live flex flex-wrap items-center justify-between gap-5 p-[var(--card-padding)]"
    >
      <div className="flex min-w-[240px] flex-1 flex-col items-start gap-2">
        <Badge variant="status" tone="highlight">
          Sessão ao vivo
        </Badge>
        <h2 className="text-heading font-medium tabular-nums md:text-heading-lg">{matchesTitle(count)}</h2>
        <p className="max-w-[520px] text-body-sm text-muted-foreground">
          Lance os placares conforme os jogos acabam. No fim, finalize a sessão para calcular prêmios, ranking e estatísticas.
        </p>
      </div>
      {daily.isAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            disabled={count === 0 || !writable}
            aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
            onClick={onFinalize}
          >
            Finalizar sessão
          </Button>
          <Button
            variant="brand"
            disabled={!writable}
            aria-describedby={writable ? undefined : SUBSCRIPTION_NOTICE_ID}
            onClick={onEnterResults}
          >
            <HugeiconsIcon icon={PlusSignIcon} className="size-4" strokeWidth={2.2} aria-hidden />
            Lançar resultados
          </Button>
        </div>
      )}
    </Card>
  )
}
