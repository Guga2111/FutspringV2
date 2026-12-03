import { parseLocalDate, weekdayShort } from "@/utils/dates"
import type { StatsDTO } from "@/types/stats"
import type { PeladaResponse } from "@/types/pelada"

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"] as const

// "2026-10-08" -> "Qui, 08 out"
export function formatCardDate(iso: string): string {
  return `${weekdayShort(iso)}, ${cardDayMonth(iso)}`
}

function cardDayMonth(iso: string): string {
  const date = parseLocalDate(iso)
  return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()]}`
}

const dayName = new Intl.DateTimeFormat("pt-BR", { weekday: "long" })

export function formatSessionSubtitle(peladaName: string, iso: string): string {
  const day = dayName.format(parseLocalDate(iso)).replace("-feira", "")
  return `${peladaName}, ${day} ${cardDayMonth(iso)}`
}

// Choose the next session by instant across time zones. Confirming never changes which ticket is shown.
export function upcomingSessions(peladas: PeladaResponse[]) {
  return peladas
    .filter((p): p is PeladaResponse & { nextDaily: NonNullable<PeladaResponse["nextDaily"]> } => p.nextDaily != null)
    .sort((a, b) => Date.parse(a.nextDaily.startsAt) - Date.parse(b.nextDaily.startsAt) || a.nextDaily.id - b.nextDaily.id)
}

const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export function homeAverage(total: number, sessions: number) {
  return decimal.format(sessions > 0 ? total / sessions : 0)
}

export function statsKpis(stats: StatsDTO) {
  const winRate = stats.matchesPlayed > 0 ? Math.round((stats.matchWins / stats.matchesPlayed) * 100) : 0
  return [
    { label: "Gols", value: stats.goals },
    { label: "Assistências", value: stats.assists },
    { label: "Vitórias", value: stats.matchWins },
    { label: "Aproveitamento", value: `${winRate}%` },
  ]
}

// Spots left in a session card: "3 vagas", "1 vaga", "Lotada" or "2 acima do limite"
export function spotsLabel(confirmed: number, capacity: number): string {
  const left = capacity - confirmed
  if (left > 1) return `${left} vagas`
  if (left === 1) return "1 vaga"
  if (left === 0) return "Lotada"
  return `${-left} acima do limite`
}
