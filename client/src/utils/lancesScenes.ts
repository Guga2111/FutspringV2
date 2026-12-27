import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { awardTypeLabel, type AwardType, type LancesWinner, type PeladaSeasonSummary } from "@/types/pelada"
import { parseLocalDate } from "@/utils/dates"

const numbers = new Intl.NumberFormat("pt-BR")

export function lancesNumber(value: number) {
  return numbers.format(value)
}

function quantity(value: number, singular: string, plural: string) {
  return `${lancesNumber(value)} ${value === 1 ? singular : plural}`
}

const awards: Record<AwardType, { units: [string, string]; action: string; seal: string }> = {
  ARTILHEIRO: { units: ["gol", "gols"], action: "Cravou!", seal: "Gols" },
  GARCOM: { units: ["assistência", "assistências"], action: "Serviu!", seal: "Passes" },
  PLAYMAKER: { units: ["participação em gol", "participações em gols"], action: "Decidiu!", seal: "Gols + passes" },
  MAIOR_VENCEDOR: { units: ["vitória", "vitórias"], action: "Venceu!", seal: "Vitórias" },
  MAIS_PRESENTE: { units: ["presença", "presenças"], action: "Colou!", seal: "Presenças" },
  REI_DA_PELADA: { units: ["título de sessão", "títulos de sessão"], action: "Reinou!", seal: "Títulos" },
  PUSKAS: { units: ["prêmio", "prêmios"], action: "Brilhou!", seal: "Prêmios" },
  BOLA_MURCHA: { units: ["prêmio", "prêmios"], action: "Levou!", seal: "Prêmios" },
}

export function lancesWinnerScore(type: AwardType, winner: LancesWinner) {
  return quantity(winner.count, ...awards[type].units)
}

export function lancesWinnerDetail(winner: LancesWinner) {
  if (winner.playmaker) {
    const { goals, assists } = winner.playmaker
    return `${quantity(goals, "gol", "gols")} + ${quantity(assists, "assistência", "assistências")}`
  }
  if (winner.attendancePercentage !== null) return `${winner.attendancePercentage}% de presença`
  return null
}

type Award = PeladaSeasonSummary["awards"][number]

export interface LancesScene {
  id: string
  label: string
  heading: string
  accent?: string
  lines?: string[]
  seal?: { label: string; value: string }
  award?: Award
  alternate?: boolean
}

export function lancesScenes(summary: PeladaSeasonSummary, title: string, years: string, period: string): LancesScene[] {
  const sessions = quantity(summary.sessions, "sessão", "sessões")
  const matches = quantity(summary.matches, "partida", "partidas")
  const goals = quantity(summary.goals, "gol", "gols")
  const scenes: LancesScene[] = [
    { id: "opening", label: "Abertura", heading: title, accent: "Em lances", lines: [period], seal: { label: "Temporada", value: years.split("–").map((year) => year.slice(-2)).join("–") } },
    { id: "sessions", label: "Em campo", heading: sessions, accent: "em campo", lines: [`${matches} na temporada.`], seal: { label: "Sessões", value: lancesNumber(summary.sessions) } },
    { id: "goals", label: "Bola na rede", heading: goals, accent: summary.goals ? "na rede!" : undefined, lines: [`Em ${matches}.`], alternate: true, seal: { label: "Gols", value: lancesNumber(summary.goals) } },
  ]
  const records = [
    { id: "goal-record", label: "Recorde de gols no mês", entries: summary.goalRecords, score: (count: number) => quantity(count, "gol", "gols") },
    { id: "player-record", label: "Recorde de jogadores no mês", entries: summary.playerRecords, score: (count: number) => quantity(count, "jogador", "jogadores") },
  ]
  for (const { id, label, entries, score } of records) {
    if (!entries.length) continue
    scenes.push({
      id, label, heading: score(entries[0].count), accent: entries.length === 1 ? "em um mês" : "por mês",
      lines: entries.map(({ month }) => format(parseLocalDate(`${month}-01`), "MMMM 'de' yyyy", { locale: ptBR })),
      seal: { label: id === "goal-record" ? "Gols" : "Jogadores", value: lancesNumber(entries[0].count) },
      alternate: id === "player-record",
    })
  }
  for (const award of summary.awards) {
    if (!award.winners.length) continue
    const tied = award.winners.length > 1
    const label = awardTypeLabel[award.type]
    scenes.push({
      id: award.type, label, award, heading: tied ? label : award.winners[0].username,
      accent: tied ? "Dividiram!" : awards[award.type].action,
      seal: { label: awards[award.type].seal, value: lancesNumber(award.winners[0].count) },
      alternate: scenes.length % 2 === 0,
    })
  }
  scenes.push({ id: "closing", label: "Apito final", heading: "Até a próxima", accent: "temporada!", lines: [`${sessions}, ${matches} e ${goals}.`] })
  return scenes
}
