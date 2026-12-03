import { PlayerAvatar } from "@/components/PlayerAvatar"
import { DailyStatusBadge } from "@/components/daily/DailyStatusBadge"
import { Card } from "@/components/ui/card"
import { buttonVariants } from "@/components/ui/button-variants"
import { Progress } from "@/components/ui/progress"
import { StarCount } from "@/components/landing/fragments/StarCount"
import { cn } from "@/lib/utils"
import type { DailyStatus } from "@/types/daily"

// The same session card at four moments of a match day (hero + "Um dia de jogo").
// It is a picture of the product, not a control: role="img" with a description, and the
// "button" inside is a styled span.
export type SessionStage = "list" | "draw" | "live" | "final"

const STAGE: Record<SessionStage, { status: DailyStatus; label: string }> = {
  list: { status: "SCHEDULED", label: "Sessão agendada: 14 de 20 confirmados" },
  draw: { status: "CONFIRMED", label: "Sessão confirmada: times sorteados, Azul e Laranja com 17 estrelas cada" },
  live: { status: "IN_COURSE", label: "Sessão ao vivo: Azul 3, Laranja 2" },
  final: { status: "FINISHED", label: "Sessão finalizada: Time Azul campeão, Leal artilheiro com 4 gols" },
}

const CONFIRMED = [1, 2, 3, 4, 5]

export function SessionFragment({ stage, className }: { stage: SessionStage; className?: string }) {
  const { status, label } = STAGE[stage]
  return (
    <Card
      data-ui
      role="img"
      aria-label={label}
      className={cn("p-4 text-left", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="text-title">Pelada de Quinta</p>
        <DailyStatusBadge status={status} />
      </div>
      <p className="mt-1 text-body-sm text-muted-foreground">Qui, 06/11 · 20:00 · Society do Zé</p>

      {stage === "list" && (
        <div className="mt-5">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-score font-bold tabular-nums">14/20</span>
            <span className="text-body-sm text-muted-foreground">6 vagas</span>
          </div>
          <Progress value={70} className="mt-2 h-2" indicatorClassName="bg-brand" />
          <div className="mt-4 flex -space-x-2">
            {CONFIRMED.map((id, i) => (
              <PlayerAvatar key={id} userId={id} username={["Leal", "Guga", "Rafa", "Bruno", "Tiago"][i]} image={null} className="size-8 border-2 border-card text-caption" />
            ))}
            <span className="flex size-8 items-center justify-center rounded-full border-2 border-card bg-avatar-fallback text-caption font-semibold">+9</span>
          </div>
          <span className={cn(buttonVariants({ variant: "outline" }), "mt-5 w-full")}>Confirmar presença</span>
        </div>
      )}

      {stage === "draw" && (
        <ul className="mt-5 flex flex-col gap-2">
          {["Time Azul", "Time Laranja"].map((name) => (
            <li key={name} className="flex items-center justify-between rounded-inset bg-card-elevated px-3 py-2.5">
              <span className="text-body font-medium">
                {name}
              </span>
              <StarCount stars={17} className="text-body font-semibold" />
            </li>
          ))}
        </ul>
      )}

      {stage === "live" && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-1 rounded-inset bg-card-elevated px-2.5 py-3">
            <span className="text-body font-medium">Azul</span>
            <span className="whitespace-nowrap font-display text-score font-bold tabular-nums">3 × 2</span>
            <span className="text-body font-medium">Laranja</span>
          </div>
          <p className="mt-3 text-body-sm text-muted-foreground">Gols: Leal 2, Rafa · Bruno, Vini</p>
        </div>
      )}

      {stage === "final" && (
        <div className="mt-5 flex flex-col gap-2">
          <div className="flex items-center justify-between rounded-inset bg-highlight-muted px-3 py-2.5">
            <span className="text-body font-medium">Campeão</span>
            <span className="text-body font-semibold">Time Azul</span>
          </div>
          <div className="flex items-center justify-between rounded-inset bg-card-elevated px-3 py-2.5">
            <span className="text-body font-medium">Artilheiro</span>
            <span className="text-body font-semibold text-highlight-text">Leal · 4 gols</span>
          </div>
        </div>
      )}
    </Card>
  )
}
