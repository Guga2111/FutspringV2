import { Award01Icon, Calendar03Icon, FootballIcon, ShoesIcon } from "@hugeicons/core-free-icons"
import { StatValue } from "@/components/StatValue"
import type { StatsDTO } from "@/types/stats"

export function ProfileKpiStrip({ stats }: { stats: StatsDTO }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-4">
      <StatValue icon={Calendar03Icon} label="Sessões" value={stats.sessionsPlayed ?? 0} />
      <StatValue icon={Award01Icon} label="Títulos" value={<span className="text-highlight-text">{stats.wins}</span>} />
      <StatValue icon={FootballIcon} label="Gols" value={<span className="text-highlight-text">{stats.goals}</span>} />
      <StatValue icon={ShoesIcon} label="Assistências" value={<span className="text-brand-text">{stats.assists}</span>} />
    </div>
  )
}
