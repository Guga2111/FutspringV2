import { Award01Icon, FootballIcon, PercentIcon, ShoesIcon } from "@hugeicons/core-free-icons"
import { StatValue } from "@/components/StatValue"
import { Skeleton } from "@/components/ui/skeleton"
import { Card } from "@/components/ui/card"
import { HomeTrend } from "@/components/home/HomeTrend"
import { HomeReadError } from "@/components/home/HomeReadError"
import { homeAverage, statsKpis } from "@/utils/home"
import type { HomeSessionPoint, StatsDTO } from "@/types/stats"

const icons = [FootballIcon, ShoesIcon, Award01Icon, PercentIcon]

interface HomeNumbersProps {
  stats: StatsDTO | null
  statsError: boolean
  onRetryStats: () => void
  recent: HomeSessionPoint[] | null
  sessionsError: boolean
  onRetrySessions: () => void
}

export function HomeNumbers({ stats, statsError, onRetryStats, recent, sessionsError, onRetrySessions }: HomeNumbersProps) {
  return (
    <section aria-labelledby="home-numbers" className="grid min-w-0 items-start gap-6 xl:grid-cols-2 xl:gap-12">
      <Card variant="plain" className="grid gap-3">
        <h2 id="home-numbers" className="text-label text-muted-foreground">Vezes campeão em todas as peladas</h2>
        {stats ? (
          <>
            <div className="flex flex-wrap items-end gap-3">
              <span className="font-display text-[64px] font-bold leading-none tabular-nums">{stats.wins}</span>
              <span className="pb-1.5 text-body-sm text-muted-foreground">
                {homeAverage(stats.wins, stats.sessionsPlayed)} por sessão
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-4 xl:grid-cols-[.78fr_1.06fr_.84fr_1.32fr] xl:gap-x-2">
              {statsKpis(stats).map((kpi, index) => <StatValue key={kpi.label} icon={icons[index]} {...kpi} />)}
            </div>
          </>
        ) : statsError ? (
          <HomeReadError message="Não foi possível carregar seus números." onRetry={onRetryStats} />
        ) : (
          <Skeleton className="h-28 rounded-inset" aria-label="Carregando seus números" role="status" />
        )}
      </Card>
      {recent ? (
        <HomeTrend sessions={recent} />
      ) : sessionsError ? (
        <HomeReadError message="Não foi possível carregar o gráfico." onRetry={onRetrySessions} />
      ) : (
        <Skeleton className="h-[198px] rounded-inset" aria-label="Carregando o gráfico" role="status" />
      )}
    </section>
  )
}
