import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from "@/components/ui/item"
import { Progress } from "@/components/ui/progress"
import type { StatsDTO } from "@/types/stats"
import { formatAverage, profileRates } from "@/utils/profile"

export function PerformanceCard({ stats }: { stats: StatsDTO }) {
  const rates = profileRates(stats)
  const matches = stats.matchesPlayed ?? 0
  const matchWins = stats.matchWins ?? 0
  const sessions = stats.sessionsPlayed ?? 0
  const results = [
    { label: "Vitórias em partidas", value: rates.winPct, indicator: "bg-brand", detail: `${matchWins} de ${matches} ${matches === 1 ? "partida" : "partidas"}` },
    { label: "Títulos", value: rates.titlePct, indicator: "bg-highlight", detail: `${stats.wins} de ${sessions} ${sessions === 1 ? "sessão" : "sessões"}` },
  ]
  const averages = [
    { label: "Gols por sessão", value: rates.goalsPerSession },
    { label: "Assistências por sessão", value: rates.assistsPerSession },
    { label: "Participações em gol por sessão", value: rates.contributionsPerSession },
  ]

  return (
    <Card>
      <CardHeader><CardTitle>Rendimento</CardTitle></CardHeader>
      <CardContent className="grid gap-3">
        <Card variant="inset" tone="neutral" className="grid gap-4 p-4">
          {results.map(({ label, value, indicator, detail }) => (
            <div key={label} className="grid gap-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-body font-medium">{label}</span>
                <span className="text-stat tabular-nums">{value}%</span>
              </div>
              <Progress value={value} aria-label={label} className="h-1.5" indicatorClassName={indicator} />
              <p className="text-caption tabular-nums text-muted-foreground">{detail}</p>
            </div>
          ))}
        </Card>
        <ItemGroup aria-label="Médias por sessão">
          {averages.map(({ label, value }) => (
            <Item key={label} className="min-h-0 px-0 py-1.5">
              <ItemContent><ItemTitle className="text-body-sm font-normal text-muted-foreground">{label}</ItemTitle></ItemContent>
              <ItemActions className="tabular-nums">{formatAverage(value)}</ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}
