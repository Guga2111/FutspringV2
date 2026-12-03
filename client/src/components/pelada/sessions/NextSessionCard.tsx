import { Link } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import { CalendarRemove01Icon, Tick02Icon, UserGroupIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { StatValue } from "@/components/StatValue"
import { DailyStatusBadge } from "@/components/daily/DailyStatusBadge"
import { SelfConfirmButton } from "@/components/SelfConfirmButton"
import { parseLocalDate, weekdayShort } from "@/utils/dates"
import { formatRelativeSessionDay } from "@/utils/sessions"
import type { DailyListItem } from "@/types/daily"

const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const

interface NextSessionCardProps {
  daily: DailyListItem | null
  // the pelada's zone, to show when the diarista window opens
  timeZone: string
  isAdmin: boolean
  // the pelada is read-only (subscription): confirming is locked
  readOnly: boolean
  attendancePending: boolean
  onToggleAttendance: (daily: DailyListItem) => void
}

export function NextSessionCard({ daily, timeZone, isAdmin, readOnly, attendancePending, onToggleAttendance }: NextSessionCardProps) {
  if (!daily) {
    return (
      <Card className="flex items-center gap-4 p-5 md:p-6">
        <div className="flex h-20 w-[72px] shrink-0 items-center justify-center rounded-inset bg-card-elevated text-muted-foreground">
          <HugeiconsIcon icon={CalendarRemove01Icon} className="size-[26px]" strokeWidth={1.8} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h2 className="text-title font-semibold">Próxima sessão</h2>
          <span className="text-body font-medium">Nenhuma sessão agendada</span>
          <span className="text-body-sm text-muted-foreground">
            {isAdmin
              ? "Crie a próxima sessão ou ative a criação automática nas configurações da pelada."
              : "Quando um admin agendar a próxima sessão, ela aparece aqui."}
          </span>
        </div>
      </Card>
    )
  }

  const date = parseLocalDate(daily.dailyDate)
  const capacity = daily.capacity

  return (
    <Card className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-5 md:p-6 xl:grid-cols-[auto_minmax(0,1fr)_auto]">
      <div className="flex h-20 w-[72px] shrink-0 flex-col items-center justify-center rounded-inset bg-card-elevated text-foreground">
        <span className="text-caption text-muted-foreground">{weekdayShort(daily.dailyDate)}</span>
        <span className="font-display text-score font-extrabold tabular-nums">{String(date.getDate()).padStart(2, "0")}</span>
        <span className="text-caption text-muted-foreground">{MONTHS_SHORT[date.getMonth()]}</span>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="col-span-2 flex flex-wrap items-center gap-2 xl:col-span-1">
          <h2 className="text-title font-semibold">Próxima sessão</h2>
          <DailyStatusBadge status={daily.status} />
        </div>
        <span className="text-body font-medium">
          {formatRelativeSessionDay(daily.dailyDate, timeZone)} · {daily.dailyTime}
        </span>
        <StatValue icon={UserGroupIcon} value={`${daily.confirmedPlayerCount}/${capacity}`} label="Confirmados" />
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-2 xl:col-span-1">
        <Button asChild variant="ghost" className="h-10">
          <Link to={`/daily/${daily.id}`}>Ver sessão</Link>
        </Button>
        {daily.isConfirmed ? (
          <div className="flex min-h-10 items-center gap-2">
            <Badge variant="status" tone="success">
              <HugeiconsIcon icon={Tick02Icon} className="size-3.5" strokeWidth={2.6} />
              Você vai
            </Badge>
            <Button
              variant="destructive-ghost"
              disabled={attendancePending}
              onClick={() => onToggleAttendance(daily)}
              className="h-10 px-2.5"
            >
              Desistir
            </Button>
          </div>
        ) : (
          <SelfConfirmButton
            confirmOpensAt={daily.confirmOpensAt}
            confirmedCount={daily.confirmedPlayerCount}
            capacity={capacity}
            timeZone={timeZone}
            pending={attendancePending}
            onConfirm={() => onToggleAttendance(daily)}
            readOnly={readOnly}
            className="h-10"
          />
        )}
      </div>
    </Card>
  )
}
