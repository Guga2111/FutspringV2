import { useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { Alert01Icon, ArrowDataTransferHorizontalIcon, PencilEdit02Icon, ShuffleIcon, UserEdit01Icon } from "@hugeicons/core-free-icons"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { StarRow } from "@/components/StarRow"
import { TeamCard, TeamPlayerRow } from "@/components/daily/teams/TeamCard"
import { TeamColorDot } from "@/components/daily/teams/TeamColorDot"
import { cn } from "@/lib/utils"
import { canSortTeams, sortTeamsHint } from "@/utils/attendance"
import { dailyTeamPendencies, MIN_TEAMS, pendencyLines } from "@/utils/teamDraft"
import { isDailyOpen, type DailyDetail, type TeamDTO } from "@/types/daily"
import { isWritable } from "@/utils/subscription"
import { SUBSCRIPTION_NOTICE_ID } from "@/components/pelada/SubscriptionNotice"

interface TeamsSectionProps {
  daily: DailyDetail
  sortLoading: boolean
  swapLoading: boolean
  selectedPlayer: { id: number; teamId: number } | null
  onSortTeams: () => void
  onPlayerClick: (playerId: number, teamId: number) => void
  currentUserId: number | null
  onTeamNameChange: (teamId: number, name: string) => void
  onTeamColorChange: (teamId: number, color: string) => void
  // opens the "Montar times" editor (admin, before the start)
  onEditTeams: () => void
}

// Teams before the session starts: sort or build by hand (admin), swap players (admin), rename (team player),
// color (team player or admin), and the pending items (short teams, confirmed players without a team, empty teams)
export default function TeamsSection({
  daily,
  sortLoading,
  swapLoading,
  selectedPlayer,
  onSortTeams,
  onPlayerClick,
  currentUserId,
  onTeamNameChange,
  onTeamColorChange,
  onEditTeams,
}: TeamsSectionProps) {
  const [editingTeamId, setEditingTeamId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState("")
  const nameInputRef = useRef<HTMLInputElement>(null)
  const colorDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const open = isDailyOpen(daily.status)
  const isAdminOpen = daily.isAdmin && open
  // a read-only pelada (subscription): the buttons stay, disabled; rename and color go back to plain text
  const writable = isWritable(daily.subscription)
  const notice = writable ? undefined : SUBSCRIPTION_NOTICE_ID
  const full = canSortTeams(daily.confirmedPlayers.length, daily.numberOfTeams, daily.playersPerTeam)
  const hasTeams = daily.teams.length > 0
  const canBuild = daily.confirmedPlayers.length >= MIN_TEAMS
  const pendencies = pendencyLines(dailyTeamPendencies(daily), daily.playersPerTeam)

  const startEditing = (team: TeamDTO) => {
    setEditingTeamId(team.id)
    setEditingName(team.name)
    setTimeout(() => nameInputRef.current?.focus(), 0)
  }

  const commitEdit = (teamId: number, originalName: string) => {
    const trimmed = editingName.trim()
    if (trimmed && trimmed !== originalName) onTeamNameChange(teamId, trimmed)
    setEditingTeamId(null)
    setEditingName("")
  }

  const handleColorChange = (teamId: number, color: string) => {
    if (colorDebounceRef.current) clearTimeout(colorDebounceRef.current)
    colorDebounceRef.current = setTimeout(() => onTeamColorChange(teamId, color), 400)
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-heading font-medium md:text-heading-lg">Times</h2>
        {isAdminOpen && hasTeams && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={sortLoading || swapLoading || !writable}
              aria-describedby={notice}
              onClick={onEditTeams}
            >
              <HugeiconsIcon icon={PencilEdit02Icon} className="size-3.5" aria-hidden />
              Editar times
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!full || sortLoading || swapLoading || !writable}
              aria-describedby={notice}
              onClick={onSortTeams}
            >
              <HugeiconsIcon icon={ShuffleIcon} className="size-3.5" aria-hidden />
              {sortLoading ? "Sorteando…" : "Sortear de novo"}
            </Button>
          </div>
        )}
      </div>

      {open && hasTeams && pendencies.length > 0 && (
        <Alert className="rounded-card border-warning/30 bg-card shadow-card">
          <HugeiconsIcon icon={Alert01Icon} className="size-4 text-warning" aria-hidden />
          <AlertTitle className="text-body font-semibold">Pendências</AlertTitle>
          <AlertDescription className="text-body-sm text-muted-foreground">
            <ul className="flex flex-col gap-0.5">
              {pendencies.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {!hasTeams ? (
        <Card className="flex flex-col items-center gap-4 px-6 py-8 text-center">
          <span className="grid size-12 place-items-center rounded-inset bg-card-elevated text-muted-foreground">
            <HugeiconsIcon icon={ShuffleIcon} className="size-6" strokeWidth={1.8} aria-hidden />
          </span>
          <div className="flex flex-col gap-1">
            <h3 className="text-title font-semibold">Sem times ainda</h3>
            <p className="max-w-[380px] text-body-sm text-muted-foreground">
              {sortTeamsHint(daily.confirmedPlayers.length, daily.numberOfTeams, daily.playersPerTeam)}
            </p>
          </div>
          {isAdminOpen && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant="outline"
                disabled={!canBuild || sortLoading || !writable}
                aria-describedby={notice}
                onClick={onEditTeams}
              >
                <HugeiconsIcon icon={UserEdit01Icon} className="size-4" aria-hidden />
                Montar manualmente
              </Button>
              <Button
                variant={full ? "brand" : "secondary"}
                disabled={!full || sortLoading || !writable}
                aria-describedby={notice}
                onClick={onSortTeams}
              >
                <HugeiconsIcon icon={ShuffleIcon} className="size-4" aria-hidden />
                {sortLoading ? "Sorteando…" : "Sortear times"}
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <>
          {selectedPlayer !== null && (
            <p className="text-body-sm text-muted-foreground">
              Jogador selecionado: clique num jogador de outro time para trocar, ou no mesmo jogador para cancelar.
            </p>
          )}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4 md:gap-5">
            {daily.teams.map((team) => {
              const isOnTeam = currentUserId != null && team.players.some((p) => p.id === currentUserId)
              const canEditColor = open && writable && (isOnTeam || daily.isAdmin)
              const isEditing = editingTeamId === team.id
              return (
                <TeamCard
                  key={team.id}
                  title={
                    <>
                      {canEditColor ? (
                        // shadcn has no color picker: a label around a visually hidden native color input
                        // (relative + size-px: Input's w-full would otherwise stretch the hidden input across the page)
                        <label
                          className="relative -m-1 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full p-1 focus-within:ring-2 focus-within:ring-ring"
                          title="Alterar cor do time"
                        >
                          <Input
                            type="color"
                            aria-label={`Cor do ${team.name}`}
                            className="sr-only size-px"
                            defaultValue={team.color ?? "#6b7280"}
                            onChange={(e) => handleColorChange(team.id, e.target.value)}
                          />
                          <TeamColorDot color={team.color} className="size-3" />
                        </label>
                      ) : (
                        <TeamColorDot color={team.color} className="size-3" />
                      )}
                      {isEditing ? (
                        <Input
                          ref={nameInputRef}
                          aria-label="Nome do time"
                          maxLength={30}
                          className="h-8 w-full min-w-0 font-semibold"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={() => commitEdit(team.id, team.name)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur()
                            if (e.key === "Escape") {
                              setEditingTeamId(null)
                              setEditingName("")
                            }
                          }}
                        />
                      ) : isOnTeam && open && writable ? (
                        <Button
                          type="button"
                          variant="ghost"
                          title="Renomear time"
                          onClick={() => startEditing(team)}
                          className="h-auto min-w-0 justify-start rounded-md px-0 py-0 text-title font-semibold text-foreground"
                        >
                          <span className="truncate">{team.name}</span>
                        </Button>
                      ) : (
                        <h3 className="truncate text-title font-semibold">{team.name}</h3>
                      )}
                    </>
                  }
                  aside={
                    <span className="flex shrink-0 items-center gap-2">
                      {open && team.players.length < daily.playersPerTeam && (
                        <Badge variant="status" tone="warning" className="shrink-0">
                          Desfalcado
                        </Badge>
                      )}
                      <span className="text-caption tabular-nums text-muted-foreground">
                        {team.players.length}/{daily.playersPerTeam}
                      </span>
                      <span className="text-caption font-semibold tabular-nums text-gold">
                        {team.averageStars.toFixed(2)} ★
                      </span>
                    </span>
                  }
                >
                  {team.players.map((player) => {
                    const isSelected = selectedPlayer?.id === player.id
                    return (
                      <TeamPlayerRow key={player.id} className={cn(isSelected && "bg-brand-muted hover:bg-brand-muted")}>
                        <PlayerAvatar
                          userId={player.id}
                          username={player.username}
                          image={player.image}
                          deleted={player.isDeleted}
                          className="size-8 text-caption"
                        />
                        <span className="min-w-0 flex-1 truncate text-body font-medium">{player.username}</span>
                        <StarRow stars={player.stars} />
                        {isAdminOpen && (
                          <Button
                            variant={isSelected ? "brand" : "ghost"}
                            size="icon-sm"
                            disabled={swapLoading || !writable}
                            aria-describedby={notice}
                            onClick={() => onPlayerClick(player.id, team.id)}
                            aria-label={isSelected ? "Cancelar troca" : `Trocar ${player.username}`}
                            className={cn(
                              "size-8 [&_svg]:size-3.5",
                              !isSelected && "text-muted-foreground hover:bg-card-elevated hover:text-foreground hover:no-underline",
                            )}
                          >
                            <HugeiconsIcon icon={ArrowDataTransferHorizontalIcon} aria-hidden />
                          </Button>
                        )}
                      </TeamPlayerRow>
                    )
                  })}
                </TeamCard>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
