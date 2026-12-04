import { Card } from "@/components/ui/card"
import { PlayerAvatar } from "@/components/PlayerAvatar"
import { PositionBadge } from "@/components/PositionBadge"
import { StarRow } from "@/components/StarRow"
import { cn } from "@/lib/utils"
import type { ProfileDTO } from "@/types/user"
import type { PlayerPeladaStatsDTO } from "@/types/pelada"

export interface PlayerCompareData {
  profile: ProfileDTO
  stats: PlayerPeladaStatsDTO
}

interface ComparablePlayerStatsCardProps {
  playerA: PlayerCompareData
  playerB: PlayerCompareData
}

interface StatRow {
  label: string
  valueA: number
  valueB: number
}

// Player A in Volt, player B in Amber: the two chart colours; the higher value of a row takes its player's colour
function StatBar({ valueA, valueB, label }: StatRow) {
  const total = valueA + valueB
  const pctA = total === 0 ? 0 : (valueA / total) * 100
  const pctB = total === 0 ? 0 : (valueB / total) * 100

  return (
    <div className="grid grid-cols-[1fr_96px_1fr] items-center gap-x-3 py-1.5 sm:grid-cols-[1fr_120px_1fr]">
      <div className="flex items-center justify-end gap-2">
        <span className={cn("text-body font-semibold tabular-nums", valueA >= valueB && total > 0 ? "text-brand-text" : "text-muted-foreground")}>
          {valueA}
        </span>
        <div className="flex h-1.5 w-full max-w-20 justify-end overflow-hidden rounded-full bg-card">
          <div className="h-full rounded-full bg-brand" style={{ width: `${pctA}%` }} />
        </div>
      </div>
      <span className="truncate text-center text-caption text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2">
        <div className="h-1.5 w-full max-w-20 overflow-hidden rounded-full bg-card">
          <div className="h-full rounded-full bg-highlight" style={{ width: `${pctB}%` }} />
        </div>
        <span className={cn("text-body font-semibold tabular-nums", valueB >= valueA && total > 0 ? "text-highlight-text" : "text-muted-foreground")}>
          {valueB}
        </span>
      </div>
    </div>
  )
}

function PlayerColumn({ data, side }: { data: PlayerCompareData; side: "A" | "B" }) {
  const matches = data.stats.matchesPlayed
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <PlayerAvatar
        userId={data.profile.id}
        username={data.profile.username}
        image={data.profile.image}
        className={cn("size-16 text-lg ring-2", side === "A" ? "ring-brand/50" : "ring-highlight/50")}
      />
      <span className="max-w-full truncate text-body font-semibold">{data.profile.username}</span>
      <PositionBadge position={data.profile.position} />
      <StarRow stars={data.stats.stars} />
      <span className="text-caption tabular-nums text-muted-foreground">
        {matches} {matches === 1 ? "jogo" : "jogos"}
      </span>
    </div>
  )
}

export function ComparablePlayerStatsCard({ playerA, playerB }: ComparablePlayerStatsCardProps) {
  const a = playerA.stats
  const b = playerB.stats
  const stats: StatRow[] = [
    { label: "Gols", valueA: a.goals, valueB: b.goals },
    { label: "Assistências", valueA: a.assists, valueB: b.assists },
    { label: "Contribuições", valueA: a.goals + a.assists, valueB: b.goals + b.assists },
    { label: "Campeão", valueA: a.wins, valueB: b.wins },
    { label: "Vitórias", valueA: a.matchWins, valueB: b.matchWins },
    { label: "Artilheiro", valueA: a.artilheiroWins, valueB: b.artilheiroWins },
    { label: "Garçom", valueA: a.garcomWins, valueB: b.garcomWins },
    { label: "Puskás", valueA: a.puskasWins, valueB: b.puskasWins },
  ]

  return (
    <Card variant="inset" className="flex flex-col gap-5 p-4">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-4">
        <PlayerColumn data={playerA} side="A" />
        <span className="mt-6 text-label text-muted-foreground">vs</span>
        <PlayerColumn data={playerB} side="B" />
      </div>
      <div className="flex flex-col">
        {stats.map((row) => (
          <StatBar key={row.label} {...row} />
        ))}
      </div>
    </Card>
  )
}
