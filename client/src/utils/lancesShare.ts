import { editionLabel, editionYears } from "@/components/lances/editionLabels"
import { awardTypeLabel, type AwardType, type LancesWinner, type PeladaSeasonSummary } from "@/types/pelada"
import { lancesNumber, lancesWinnerDetail, lancesWinnerScore } from "@/utils/lancesScenes"
import { lancesEditionPath } from "@/utils/peladaAreas"

export const lancesFormats = { feed: 1350, story: 1920 } as const
export type LancesFormat = keyof typeof lancesFormats

type Award = PeladaSeasonSummary["awards"][number]

export interface LancesShareCard {
  id: string
  label: string
  award?: Award
}

export function lancesShareCards(summary: PeladaSeasonSummary): LancesShareCard[] {
  const cards: LancesShareCard[] = [{ id: "resumo", label: "Resumo da temporada" }]
  for (const award of summary.awards) {
    if (!award.winners.length) continue
    const label = awardTypeLabel[award.type]
    const tied = award.winners.length > 1
    cards.push({ id: award.type, label: tied ? `${label} · Todos os vencedores` : label, award })
    if (tied) {
      award.winners.forEach((winner, index) => {
        const player = winner.userId ?? `ex-${index + 1}`
        cards.push({
          id: `${award.type}:${player}`,
          label: `${label} · ${winner.username}`,
          award: { type: award.type, winners: [winner] },
        })
      })
    }
  }
  return cards
}

export function lancesShareTarget(
  publishedAt: string | null, cards: LancesShareCard[], query: URLSearchParams,
) {
  if (!publishedAt) return null
  const card = cards.find(({ id }) => id === query.get("cartao"))
  if (!card) return null
  const format: LancesFormat = query.get("formato") === "story" ? "story" : "feed"
  return { card, format }
}

export function lancesShareLink(origin: string, peladaId: number, seasonId: number, card: LancesShareCard, format: LancesFormat) {
  const url = new URL(lancesEditionPath(peladaId, seasonId), origin)
  url.searchParams.set("cartao", card.id)
  url.searchParams.set("formato", format)
  return url.href
}

export function lancesShareStats(summary: PeladaSeasonSummary) {
  return [
    { label: summary.sessions === 1 ? "sessão" : "sessões", value: lancesNumber(summary.sessions) },
    { label: summary.matches === 1 ? "partida" : "partidas", value: lancesNumber(summary.matches) },
    { label: summary.goals === 1 ? "gol" : "gols", value: lancesNumber(summary.goals) },
  ]
}

function winnerText(type: AwardType, winner: LancesWinner) {
  const detail = lancesWinnerDetail(winner)
  return `${winner.username} · ${lancesWinnerScore(type, winner)}${detail ? ` (${detail})` : ""}`
}

export function lancesShareText(name: string, summary: PeladaSeasonSummary, card: LancesShareCard) {
  const awards = card.award ? [card.award] : summary.awards.filter(({ winners }) => winners.length)
  return [
    `Lances ${editionYears(summary)} · ${name}`,
    editionLabel(summary),
    ...(!card.award ? [lancesShareStats(summary).map(({ value, label }) => `${value} ${label}`).join(" · ")] : []),
    ...awards.map(({ type, winners }) => `${awardTypeLabel[type]}: ${winners.map((winner) => winnerText(type, winner)).join("; ")}`),
  ].join("\n")
}
