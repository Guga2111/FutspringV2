import { HugeiconsIcon } from "@hugeicons/react"
import { CalendarCheckIn01Icon, Tick02Icon } from "@hugeicons/core-free-icons"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { SelfConfirmButton } from "@/components/SelfConfirmButton"
import { attendanceHint } from "@/utils/attendance"
import type { DailyDetail } from "@/types/daily"
import { isWritable } from "@/utils/subscription"

interface AttendanceSummaryCardProps {
  daily: DailyDetail
  isConfirmed: boolean
  pending: boolean
  onToggle: () => void
}

export function AttendanceSummaryCard({ daily, isConfirmed, pending, onToggle }: AttendanceSummaryCardProps) {
  const capacity = daily.capacity
  const count = daily.confirmedPlayers.length

  return (
    <Card role="region" aria-label="Resumo de presença" className="flex flex-wrap items-center justify-between gap-5 p-[var(--card-padding)]">
      <div className="flex min-w-[240px] flex-1 flex-col gap-2.5">
        <span className="text-label text-muted-foreground">Presença</span>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-display font-bold tabular-nums leading-none">{count}</span>
          <span className="text-body text-muted-foreground">de {capacity} confirmados</span>
        </div>
        <Progress
          value={capacity > 0 ? Math.min(100, (count / capacity) * 100) : 0}
          aria-label="Confirmados"
          className="h-2 max-w-[420px] bg-card-elevated"
          indicatorClassName="bg-brand"
        />
        <span className="text-body-sm text-muted-foreground">
          {attendanceHint(count, daily.numberOfTeams, daily.playersPerTeam)}
        </span>
      </div>

      <div className="flex flex-col items-start gap-2.5">
        {isConfirmed ? (
          <>
            <Badge variant="status" tone="success">
              <HugeiconsIcon icon={Tick02Icon} strokeWidth={2.4} aria-hidden />
              Presença confirmada
            </Badge>
            <Button
              variant="destructive-ghost"
              disabled={pending}
              onClick={onToggle}
              className="h-9 border border-destructive-soft/40 px-4"
            >
              Não vou mais
            </Button>
          </>
        ) : (
          <>
            <span className="text-body-sm text-muted-foreground">Você ainda não confirmou</span>
            <SelfConfirmButton
              confirmOpensAt={daily.confirmOpensAt}
              confirmedCount={count}
              capacity={capacity}
              timeZone={daily.timeZone}
              pending={pending}
              onConfirm={onToggle}
              readOnly={!isWritable(daily.subscription)}
              className="h-10 gap-2 px-5"
            >
              <HugeiconsIcon icon={CalendarCheckIn01Icon} className="size-4" aria-hidden />
              Confirmar presença
            </SelfConfirmButton>
          </>
        )}
      </div>
    </Card>
  )
}
