import { HugeiconsIcon } from "@hugeicons/react"
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Delete02Icon,
  File01Icon,
  Flag01Icon,
  FootballIcon,
  MoreHorizontalIcon,
  PencilEdit02Icon,
  PlayIcon,
  Upload01Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { HeaderSlot } from "@/components/layout/header/HeaderSlot"
import { PeladaBreadcrumb } from "@/components/pelada/PeladaBreadcrumb"
import { areaPath } from "@/utils/peladaAreas"
import { formatWeekdayDayMonth } from "@/utils/dates"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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

const menuItem = "gap-2.5 rounded-xl px-2.5 py-2 text-body [&>svg]:size-4 [&>svg]:text-muted-foreground"

function playersMeta(daily: DailyDetail): string {
  if (daily.teams.length === 0) return `${daily.numberOfTeams} times de ${daily.playersPerTeam}`
  const players = daily.teams.reduce((sum, team) => sum + team.players.length, 0)
  return `${players} jogadores · ${daily.teams.length} times`
}

// Date, status, metadata and admin actions; desktop breadcrumb goes to AppHeader through HeaderSlot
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
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-page font-medium md:text-page-lg">{formatLongDate(daily.dailyDate)}</h1>
          <DailyStatusBadge status={status} size="lg" />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-body-sm tabular-nums text-muted-foreground [&_svg]:size-3.5">
          <span className="flex items-center gap-1.5">
            <HugeiconsIcon icon={Clock01Icon} aria-hidden />
            {daily.dailyTime}
          </span>
          <span className="flex items-center gap-1.5">
            <HugeiconsIcon icon={UserGroupIcon} aria-hidden />
            {playersMeta(daily)}
          </span>
          {status === "FINISHED" && (
            <span className="flex items-center gap-1.5">
              <HugeiconsIcon icon={FootballIcon} aria-hidden />
              {daily.matches.length} {daily.matches.length === 1 ? "partida" : "partidas"}
            </span>
          )}
        </div>
      </div>

      {daily.isAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          {status === "SCHEDULED" && (
            <>
              <Button variant="outline" disabled={!writable} aria-describedby={notice} onClick={actions.onImportFromMessage}>
                <HugeiconsIcon icon={File01Icon} className="size-4" aria-hidden />
                Importar mensagem
              </Button>
              <Button variant="brand" disabled={!writable} aria-describedby={notice} onClick={actions.onConfirmDaily}>
                <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-4" strokeWidth={2.2} aria-hidden />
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
                disabled={!canStart || !writable}
                aria-describedby={!writable ? notice : canStart ? undefined : "start-session-hint"}
                onClick={actions.onStartSession}
              >
                <HugeiconsIcon icon={PlayIcon} className="size-4" aria-hidden />
                Iniciar sessão
              </Button>
            </div>
          )}
          {/* IN_COURSE: "Lançar resultados" and "Finalizar sessão" live on LiveSessionCard, only the ⋯ menu stays here */}
          {status === "FINISHED" && (
            <>
              <Button variant="outline" disabled={!writable} aria-describedby={notice} onClick={actions.onEditResults}>
                <HugeiconsIcon icon={PencilEdit02Icon} className="size-4" aria-hidden />
                Editar resultados
              </Button>
              <Button variant="outline" disabled={!writable} aria-describedby={notice} onClick={actions.onFinalizeDaily}>
                <HugeiconsIcon icon={Flag01Icon} className="size-4" aria-hidden />
                Finalizar de novo
              </Button>
            </>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="Mais ações">
                <HugeiconsIcon icon={MoreHorizontalIcon} className="size-4" aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={6} className="w-56 p-1.5">
              {(status === "SCHEDULED" || status === "CONFIRMED") && (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuItem className={menuItem} onSelect={actions.onCancelDaily}>
                      <HugeiconsIcon icon={CancelCircleIcon} aria-hidden />
                      Cancelar sessão
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="bg-border/60" />
                </>
              )}
              {status === "IN_COURSE" && daily.matches.length > 0 && (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuItem className={menuItem} disabled={!writable} onSelect={actions.onEditResults}>
                      <HugeiconsIcon icon={PencilEdit02Icon} aria-hidden />
                      Editar partidas lançadas
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="bg-border/60" />
                </>
              )}
              {status === "FINISHED" && (
                <>
                  <DropdownMenuGroup>
                    <DropdownMenuItem className={menuItem} disabled={!writable} onSelect={actions.onChangeChampionPhoto}>
                      <HugeiconsIcon icon={Upload01Icon} aria-hidden />
                      {daily.championImage ? "Trocar foto do campeão" : "Enviar foto do campeão"}
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator className="bg-border/60" />
                </>
              )}
              <DropdownMenuGroup>
                <DropdownMenuItem
                  className={`${menuItem} text-destructive focus:bg-destructive-muted focus:text-destructive [&>svg]:text-destructive`}
                  disabled={!writable}
                  onSelect={actions.onDeleteDaily}
                >
                  <HugeiconsIcon icon={Delete02Icon} aria-hidden />
                  Excluir sessão
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </header>
  )
}
