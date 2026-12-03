import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TeamColorDot } from "@/components/daily/teams/TeamColorDot"
import { cn } from "@/lib/utils"
import { formatGoalDiff, goalDiffClass } from "@/utils/liveSession"
import type { DailyDetail } from "@/types/daily"
import { rankStyle } from "@/utils/rank"

const COLS = [
  { key: "played", label: "J", title: "Jogos" },
  { key: "wins", label: "V", title: "Vitórias" },
  { key: "draws", label: "E", title: "Empates" },
  { key: "losses", label: "D", title: "Derrotas" },
] as const

const statHead = "h-[39px] w-8 px-0.5 py-0 text-center"
const statCell = "px-0.5 text-center text-[13.5px] text-foreground/[0.82]"

// The table the API keeps up to date while the session is live (every team, in the server's order)
export function LiveLeagueTable({ daily }: { daily: DailyDetail }) {
  const colorOf = new Map(daily.teams.map((t) => [t.id, t.color]))
  const rows = daily.leagueTable.length > 0
    ? daily.leagueTable
    : daily.teams.map((t, i) => ({
        teamId: t.id, teamName: t.name, position: i + 1, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0,
      }))

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-heading font-medium md:text-heading-lg">Classificação ao vivo</h2>
      <Card className="overflow-hidden pt-1.5">
        <Table variant="ranking" aria-label="Classificação ao vivo">
          <TableHeader className="[&_tr]:border-border">
            <TableRow className="hover:bg-transparent">
              <TableHead className="h-[39px] w-10 py-0 pl-3.5 pr-1 text-center">#</TableHead>
              <TableHead className="h-[39px] px-1.5 py-0">Time</TableHead>
              {COLS.map((c) => (
                <TableHead key={c.key} title={c.title} className={statHead}>
                  {c.label}
                </TableHead>
              ))}
              <TableHead title="Saldo de gols" className="h-[39px] w-10 px-0.5 py-0 text-center">SG</TableHead>
              <TableHead title="Pontos" className="h-[39px] w-12 py-0 pl-0.5 pr-3.5 text-center text-foreground">Pts</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const leader = row.position === 1
              const values = { played: row.wins + row.draws + row.losses, wins: row.wins, draws: row.draws, losses: row.losses }
              const rank = rankStyle(row.position)
              return (
                <TableRow
                  key={row.teamId}
                  className={cn(leader && "bg-highlight/10 hover:bg-highlight/[0.14]")}
                >
                  <TableCell
                    className={cn(
                      "w-10 pl-3.5 pr-1 text-center text-[13px]",
                      rank.className,
                      leader && "shadow-[inset_2px_0_0_hsl(var(--highlight))]",
                    )}
                  >
                    {rank.label}
                  </TableCell>
                  <TableCell className="px-1.5">
                    <span className={cn("flex min-w-0 items-center gap-2", leader ? "font-semibold" : "font-medium")}>
                      <TeamColorDot color={colorOf.get(row.teamId) ?? null} />
                      <span className="truncate">{row.teamName}</span>
                    </span>
                  </TableCell>
                  {COLS.map((c) => (
                    <TableCell key={c.key} className={statCell}>{values[c.key]}</TableCell>
                  ))}
                  <TableCell className={cn(statCell, goalDiffClass(row.goalDiff))}>
                    {formatGoalDiff(row.goalDiff)}
                  </TableCell>
                  <TableCell className="pl-0.5 pr-3.5 text-center font-semibold text-foreground">
                    {row.points}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}
