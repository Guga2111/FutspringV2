import { Card } from "@/components/ui/card"
import { TeamColorDot } from "@/components/daily/teams/TeamColorDot"
import { cn } from "@/lib/utils"
import { scorersLine } from "@/utils/liveSession"
import type { DailyDetail } from "@/types/daily"

// Matches saved so far, newest first
export function SavedMatchesList({ daily }: { daily: DailyDetail }) {
  const colorOf = new Map(daily.teams.map((t) => [t.id, t.color]))
  const numbered = daily.matches.map((m, i) => ({ match: m, number: i + 1 })).reverse()

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-heading font-medium md:text-heading-lg">Partidas lançadas</h2>
      {numbered.length === 0 ? (
        <Card className="px-5 py-8 text-center text-body-sm text-muted-foreground">
          Nenhuma partida lançada ainda.
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {numbered.map(({ match, number }) => {
            const s1 = match.team1Score ?? 0
            const s2 = match.team2Score ?? 0
            return (
              <li key={match.id}>
                <Card className="flex flex-col gap-2 p-4">
                  <div className="grid grid-cols-[26px_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2.5 text-body">
                    <span className="text-caption tabular-nums text-muted-foreground">#{number}</span>
                    <span className={cn("flex min-w-0 items-center gap-2", s1 > s2 ? "font-semibold" : "font-medium")}>
                      <TeamColorDot color={colorOf.get(match.team1Id) ?? null} className="size-2.5" />
                      <span className="truncate">{match.team1Name}</span>
                    </span>
                    <span className="font-display text-score font-bold tabular-nums tracking-[0.02em]">
                      {s1} – {s2}
                    </span>
                    <span className={cn("flex min-w-0 items-center justify-end gap-2", s2 > s1 ? "font-semibold" : "font-medium")}>
                      <span className="truncate">{match.team2Name}</span>
                      <TeamColorDot color={colorOf.get(match.team2Id) ?? null} className="size-2.5" />
                    </span>
                  </div>
                  <span className="pl-[36px] text-caption text-muted-foreground">{scorersLine(match, daily.teams)}</span>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
