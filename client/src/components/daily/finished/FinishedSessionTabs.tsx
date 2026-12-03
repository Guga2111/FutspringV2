import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableSortButton } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { StarRow } from "@/components/StarRow"
import { TeamCard, TeamPlayerRow } from "@/components/daily/teams/TeamCard"
import { TeamColorDot } from "@/components/daily/teams/TeamColorDot"
import { cn } from "@/lib/utils"
import { matchStatNames, sortPlayerStats, type PlayerSortKey } from "@/utils/finishedSession"
import { formatGoalDiff, goalDiffClass } from "@/utils/liveSession"
import type { DailyDetail } from "@/types/daily"
import { rankStyle } from "@/utils/rank"

const INITIAL_MATCHES = 6

// Final table, matches, players and teams of a finished session
export function FinishedSessionTabs({ daily }: { daily: DailyDetail }) {
  return (
    <Tabs defaultValue="table" className="flex flex-col gap-4">
      <TabsList variant="text" className="-mx-2 flex-wrap gap-0.5 md:gap-1">
        <TabsTrigger variant="text" value="table" className="px-2 text-body-sm md:px-3.5 md:text-body">
          Classificação
        </TabsTrigger>
        <TabsTrigger variant="text" value="matches" className="px-2 text-body-sm md:px-3.5 md:text-body">
          Partidas
        </TabsTrigger>
        <TabsTrigger variant="text" value="players" className="px-2 text-body-sm md:px-3.5 md:text-body">
          Jogadores
        </TabsTrigger>
        <TabsTrigger variant="text" value="teams" className="px-2 text-body-sm md:px-3.5 md:text-body">
          Times
        </TabsTrigger>
      </TabsList>
      <TabsContent value="table" className="mt-0">
        <FinalLeagueTable daily={daily} />
      </TabsContent>
      <TabsContent value="matches" className="mt-0">
        <MatchCards daily={daily} />
      </TabsContent>
      <TabsContent value="players" className="mt-0">
        <PlayerStatsTable daily={daily} />
      </TabsContent>
      <TabsContent value="teams" className="mt-0">
        <FinalTeams daily={daily} />
      </TabsContent>
    </Tabs>
  )
}

const head = "h-[39px] px-0 py-0 text-center"
const num = "px-0 text-center text-[13.5px] text-foreground/[0.82]"

function FinalLeagueTable({ daily }: { daily: DailyDetail }) {
  const colorOf = new Map(daily.teams.map((t) => [t.id, t.color]))
  const cols = [
    { key: "V", title: "Vitórias", width: "w-6 md:w-14" },
    { key: "E", title: "Empates", width: "w-6 md:w-14" },
    { key: "D", title: "Derrotas", width: "w-6 md:w-14" },
    { key: "GP", title: "Gols pró", width: "w-7 md:w-14" },
    { key: "GC", title: "Gols contra", width: "w-7 md:w-14" },
    { key: "SG", title: "Saldo de gols", width: "w-[30px] md:w-14" },
  ] as const

  return (
    <Card className="overflow-hidden pt-1.5">
      <Table variant="ranking" aria-label="Classificação final">
        <TableHeader className="[&_tr]:border-border">
          <TableRow className="hover:bg-transparent">
            <TableHead className={cn(head, "w-9 pl-3 pr-1 md:w-12 md:pl-4")}>#</TableHead>
            <TableHead className="h-[39px] px-1.5 py-0 text-left md:pl-3">Time</TableHead>
            {cols.map((c) => (
              <TableHead key={c.key} title={c.title} className={cn(head, c.width)}>
                {c.key}
              </TableHead>
            ))}
            <TableHead title="Pontos" className={cn(head, "w-9 pr-3 text-foreground md:w-16 md:pr-4")}>
              Pts
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {daily.leagueTable.map((row, i) => {
            const leader = i === 0
            const rank = rankStyle(row.position)
            return (
              <TableRow key={row.teamId} className={cn(leader && "bg-highlight/10 hover:bg-highlight/[0.14]")}>
                <TableCell
                  className={cn(
                    "w-9 pl-3 pr-1 text-center text-[13px] md:w-12 md:pl-4",
                    rank.className,
                    leader && "shadow-[inset_2px_0_0_hsl(var(--highlight))]",
                  )}
                >
                  {rank.label}
                </TableCell>
                <TableCell className="px-1.5 md:pl-3">
                  <span className={cn("flex min-w-0 items-center gap-2", leader ? "font-semibold" : "font-medium")}>
                    <TeamColorDot color={colorOf.get(row.teamId) ?? null} />
                    <span className="truncate">{row.teamName}</span>
                  </span>
                </TableCell>
                <TableCell className={num}>{row.wins}</TableCell>
                <TableCell className={num}>{row.draws}</TableCell>
                <TableCell className={num}>{row.losses}</TableCell>
                <TableCell className={num}>{row.goalsFor}</TableCell>
                <TableCell className={num}>{row.goalsAgainst}</TableCell>
                <TableCell className={cn(num, goalDiffClass(row.goalDiff))}>{formatGoalDiff(row.goalDiff)}</TableCell>
                <TableCell className="pl-0 pr-3 text-center font-semibold text-foreground md:pr-4">{row.points}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Card>
  )
}

function MatchCards({ daily }: { daily: DailyDetail }) {
  const [showAll, setShowAll] = useState(false)
  const colorOf = new Map(daily.teams.map((t) => [t.id, t.color]))
  const visible = showAll ? daily.matches : daily.matches.slice(0, INITIAL_MATCHES)
  if (daily.matches.length === 0) {
    return (
      <Card className="px-5 py-8 text-center text-body-sm text-muted-foreground">
        Nenhuma partida lançada.
      </Card>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(300px,100%),1fr))] gap-4 md:gap-5">
        {visible.map((match, i) => {
          const s1 = match.team1Score ?? 0
          const s2 = match.team2Score ?? 0
          return (
            <Card key={match.id} className="flex flex-col gap-3 p-4 md:p-5">
              <span className="text-label text-muted-foreground">Partida {i + 1}</span>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 text-body">
                <span className={cn("flex min-w-0 items-center gap-2", s1 > s2 ? "font-semibold" : "font-medium")}>
                  <TeamColorDot color={colorOf.get(match.team1Id) ?? null} />
                  <span className="truncate">{match.team1Name}</span>
                </span>
                <span className="font-display text-score font-bold tabular-nums tracking-[0.02em]">
                  {s1} – {s2}
                </span>
                <span className={cn("flex min-w-0 items-center justify-end gap-2", s2 > s1 ? "font-semibold" : "font-medium")}>
                  <span className="truncate">{match.team2Name}</span>
                  <TeamColorDot color={colorOf.get(match.team2Id) ?? null} />
                </span>
              </div>
              <div className="flex flex-col gap-1 border-t border-border/60 pt-2.5 text-body-sm text-foreground/90">
                <span>
                  <span className="text-muted-foreground">Gols </span>
                  {matchStatNames(match, daily.teams, "goals")}
                </span>
                <span>
                  <span className="text-muted-foreground">Assist. </span>
                  {matchStatNames(match, daily.teams, "assists")}
                </span>
              </div>
            </Card>
          )
        })}
      </div>
      {daily.matches.length > INITIAL_MATCHES && (
        <Button variant="ghost" onClick={() => setShowAll((v) => !v)} className="self-center text-body-sm text-muted-foreground hover:text-foreground">
          {showAll ? "Mostrar menos" : `Mostrar todas as ${daily.matches.length} partidas`}
        </Button>
      )}
    </div>
  )
}

const SORT_COLUMNS: { key: PlayerSortKey; short: string; label: string; aria: string }[] = [
  { key: "goals", short: "G", label: "Gols", aria: "Ordenar por gols" },
  { key: "assists", short: "A", label: "Assist.", aria: "Ordenar por assistências" },
  { key: "matchesPlayed", short: "J", label: "Partidas", aria: "Ordenar por partidas" },
  { key: "wins", short: "V", label: "Vitórias", aria: "Ordenar por vitórias" },
]

function PlayerStatsTable({ daily }: { daily: DailyDetail }) {
  const [sortKey, setSortKey] = useState<PlayerSortKey>("goals")
  const rows = useMemo(() => sortPlayerStats(daily.playerStats, sortKey), [daily.playerStats, sortKey])
  const playerInfo = useMemo(
    () => new Map(daily.teams.flatMap((t) => t.players.map((p) => [p.id, { image: p.image, color: t.color, isDeleted: p.isDeleted }] as const))),
    [daily.teams],
  )

  return (
    <Card className="overflow-hidden pt-1.5">
      <Table variant="ranking" aria-label="Estatísticas dos jogadores">
        <TableHeader className="[&_tr]:border-border">
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-[39px] px-3.5 py-0 md:px-4">Jogador</TableHead>
            {SORT_COLUMNS.map(({ key, short, label, aria }) => (
              <TableHead
                key={key}
                aria-sort={sortKey === key ? "descending" : "none"}
                className="h-[39px] w-11 px-0.5 py-0 text-center md:w-[92px] md:px-2"
              >
                <TableSortButton
                  onClick={() => setSortKey(key)}
                  direction={sortKey === key ? "desc" : undefined}
                  title={label}
                  aria-label={aria}
                  className="-my-1 h-6"
                >
                  <span className="md:hidden">{short}</span>
                  <span className="hidden md:inline">{label}</span>
                </TableSortButton>
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => {
            const info = playerInfo.get(row.userId)
            return (
              <TableRow key={row.userId}>
                <TableCell className="px-3.5 md:px-4">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="relative shrink-0">
                      <PlayerAvatar
                        userId={row.userId}
                        username={row.username}
                        image={info?.image ?? null}
                        deleted={info?.isDeleted}
                        className="size-8 text-caption"
                      />
                      <TeamColorDot
                        color={info?.color ?? null}
                        className="absolute -bottom-px -right-px border-2 border-card"
                      />
                    </span>
                    <span className="truncate font-medium">{row.username}</span>
                  </span>
                </TableCell>
                {SORT_COLUMNS.map(({ key }) => (
                  <TableCell
                    key={key}
                    className={cn(
                      "w-11 px-0.5 text-center text-[13.5px] text-foreground/[0.82] md:w-[92px] md:px-2",
                      sortKey === key && cn("font-semibold", key === "goals" ? "text-highlight-text" : "text-brand-text"),
                    )}
                  >
                    {row[key]}
                  </TableCell>
                ))}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Card>
  )
}

function FinalTeams({ daily }: { daily: DailyDetail }) {
  const positionOf = new Map(daily.leagueTable.map((e) => [e.teamId, e.position]))
  const teams = [...daily.teams].sort((a, b) => (positionOf.get(a.id) ?? 99) - (positionOf.get(b.id) ?? 99))
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(280px,100%),1fr))] gap-4 md:gap-5">
      {teams.map((team) => (
        <TeamCard
          key={team.id}
          title={
            <>
              <TeamColorDot color={team.color} className="size-3" />
              <h3 className="truncate text-title font-semibold">{team.name}</h3>
            </>
          }
          aside={
            <span className="flex shrink-0 items-center gap-2">
              {positionOf.has(team.id) && (
                <span className="text-caption tabular-nums text-muted-foreground">{positionOf.get(team.id)}º lugar</span>
              )}
              <span className="text-caption font-semibold tabular-nums text-gold">{team.averageStars.toFixed(2)} ★</span>
            </span>
          }
        >
          {team.players.map((player) => (
            <TeamPlayerRow key={player.id}>
              <PlayerAvatar
                userId={player.id}
                username={player.username}
                image={player.image}
                deleted={player.isDeleted}
                className="size-8 text-caption"
              />
              <span className="min-w-0 flex-1 truncate text-body font-medium">{player.username}</span>
              <StarRow stars={player.stars} />
            </TeamPlayerRow>
          ))}
        </TeamCard>
      ))}
    </div>
  )
}
