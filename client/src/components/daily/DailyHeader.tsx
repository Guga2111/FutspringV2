import { HugeiconsIcon } from "@hugeicons/react"
import { CancelCircleIcon, CheckmarkCircle02Icon, Clock01Icon, Delete02Icon, File01Icon, Flag01Icon, FootballIcon, MoreHorizontalIcon, PencilEdit02Icon, PlayIcon, Upload01Icon, UserGroupIcon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { HeaderSlot } from "@/components/layout/header/HeaderSlot"
import { PeladaBreadcrumb } from "@/components/pelada/PeladaBreadcrumb"
import { areaPath } from "@/utils/peladaAreas"
import { formatWeekdayDayMonth } from "@/utils/dates"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { DailyStatusBadge } from "@/components/daily/DailyStatusBadge"
import { formatLongDate } from "@/utils/sessions"
import { dailyTeamPendencies } from "@/utils/teamDraft"
import type { DailyDetail } from "@/types/daily"
import { isWritable } from "@/utils/subscription"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"

export interface DailyHeaderActions {
  onImportFromMessage: () => void
  onConfirmDaily: () => void
  onStartSession: () => void
  onCancelDaily: () => void
  onEditResults: () => void
  onFinalizeDaily: () => void
  onChangeChampionPhoto: () => void
  onDeleteDaily: () => void
}

interface DailyHeaderProps extends DailyHeaderActions {
  daily: DailyDetail
}

const actionButton = "h-[38px] gap-2 px-4 [&_svg]:size-[15px]"
const outlineAction = `${actionButton} bg-transparent hover:bg-accent`
const menuItem = "gap-2.5 p-2 text-sm [&>svg]:size-4 [&>svg]:text-muted-foreground"

function playersMeta(daily: DailyDetail): string {
  if (daily.teams.length === 0) return `${daily.numberOfTeams} times de ${daily.playersPerTeam}`
  const players = daily.teams.reduce((sum, team) => sum + team.players.length, 0)
  return `${players} jogadores · ${daily.teams.length} times`
}

// Back link, date, status, metadata and the admin actions (they used to live in a fixed bottom bar)
export function DailyHeader({ daily, ...actions }: DailyHeaderProps) {
  const { status } = daily
  // fewer than two teams or an empty one: the server would refuse the start (short teams only warn)
  const canStart = !dailyTeamPendencies(daily).blocking
  // a read-only pelada (subscription): every action is disabled except cancelling, which only calls the session off
  const writable = isWritable(daily.subscription)
  const notice = writable ? undefined : SUBSCRIPTION_NOTICE_ID
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-2">
        <HeaderSlot slot="context">
          <PeladaBreadcrumb
            items={[
              { label: "Início", to: "/home" },
              { label: daily.peladaName, to: areaPath(daily.peladaId, "overview"), truncate: true },
              { label: "Sessões", to: areaPath(daily.peladaId, "sessions") },
              { label: formatWeekdayDayMonth(daily.dailyDate) },
            ]}
          />
        </HeaderSlot>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-heading font-bold md:text-heading-lg">{formatLongDate(daily.dailyDate)}</h1>
          <DailyStatusBadge status={status} size="lg" />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted-foreground [&_svg]:size-3.5">
          <span className="flex items-center gap-1.5">
            <HugeiconsIcon icon={Clock01Icon} />
            {daily.dailyTime}
          </span>
          <span className="flex items-center gap-1.5">
            <HugeiconsIcon icon={UserGroupIcon} />
            {playersMeta(daily)}
          </span>
          {status === "FINISHED" && (
            <span className="flex items-center gap-1.5">
              <HugeiconsIcon icon={FootballIcon} />
              {daily.matches.length} {daily.matches.length === 1 ? "partida" : "partidas"}
            </span>
          )}
        </div>
      </div>

      {daily.isAdmin && (
        <div className="flex flex-wrap gap-2">
          {status === "SCHEDULED" && (
            <>
              <Button variant="outline" className={outlineAction} disabled={!writable} aria-describedby={notice} onClick={actions.onImportFromMessage}>
                <HugeiconsIcon icon={File01Icon} />
                Importar mensagem
              </Button>
              <Button
                variant="brand"
                className={`${actionButton} font-semibold`}
                disabled={!writable}
                aria-describedby={notice}
                onClick={actions.onConfirmDaily}
              >
                <HugeiconsIcon icon={CheckmarkCircle02Icon} strokeWidth={2.2} />
                Confirmar sessão
              </Button>
            </>
          )}
          {status === "CONFIRMED" && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {!canStart && (
                <span id="start-session-hint" className="text-body-sm text-muted-foreground">
                  Monte os times antes de iniciar
                </span>
              )}
              <Button
                variant="brand"
                className={`${actionButton} font-semibold`}
                disabled={!canStart || !writable}
                aria-describedby={!writable ? notice : canStart ? undefined : "start-session-hint"}
                onClick={actions.onStartSession}
              >
                <HugeiconsIcon icon={PlayIcon} />
                Iniciar sessão
              </Button>
            </div>
          )}
          {/* IN_COURSE: "Lançar resultados" and "Finalizar sessão" live on LiveSessionCard, only the ⋯ menu stays here */}
          {status === "FINISHED" && (
            <>
              <Button variant="outline" className={outlineAction} disabled={!writable} aria-describedby={notice} onClick={actions.onEditResults}>
                <HugeiconsIcon icon={PencilEdit02Icon} />
                Editar resultados
              </Button>
              <Button variant="outline" className={outlineAction} disabled={!writable} aria-describedby={notice} onClick={actions.onFinalizeDaily}>
                <HugeiconsIcon icon={Flag01Icon} />
                Finalizar de novo
              </Button>
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Mais ações" className="size-[38px] bg-transparent hover:bg-accent">
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="w-[220px] rounded-[10px] p-1 shadow-menu">
              {(status === "SCHEDULED" || status === "CONFIRMED") && (
                <>
                  <DropdownMenuItem className={menuItem} onSelect={actions.onCancelDaily}>
                    <HugeiconsIcon icon={CancelCircleIcon} />
                    Cancelar sessão
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="-mx-1 bg-border" />
                </>
              )}
              {status === "IN_COURSE" && daily.matches.length > 0 && (
                <>
                  <DropdownMenuItem className={menuItem} disabled={!writable} onSelect={actions.onEditResults}>
                    <HugeiconsIcon icon={PencilEdit02Icon} />
                    Editar partidas lançadas
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="-mx-1 bg-border" />
                </>
              )}
              {status === "FINISHED" && (
                <>
                  <DropdownMenuItem className={menuItem} disabled={!writable} onSelect={actions.onChangeChampionPhoto}>
                    <HugeiconsIcon icon={Upload01Icon} />
                    {daily.championImage ? "Trocar foto do campeão" : "Enviar foto do campeão"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="-mx-1 bg-border" />
                </>
              )}
              <DropdownMenuItem
                className={`${menuItem} text-destructive focus:bg-destructive-muted focus:text-destructive [&>svg]:text-destructive`}
                disabled={!writable}
                onSelect={actions.onDeleteDaily}
              >
                <HugeiconsIcon icon={Delete02Icon} />
                Excluir sessão
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </header>
  )
}
