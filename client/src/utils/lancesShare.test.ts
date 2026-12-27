import { describe, expect, it } from "vitest"
import type { LancesWinner, PeladaSeasonSummary } from "@/types/pelada"
import { awardTypeLabel } from "@/types/pelada"
import { lancesShareCards, lancesShareLink, lancesShareTarget, lancesShareText } from "@/utils/lancesShare"

const player: LancesWinner = {
  userId: 41, username: "Ana", count: 12, attendancePercentage: null,
  profileImage: null, photo: null, photoUnavailable: false,
}
const summary: PeladaSeasonSummary = {
  seasonId: 17, startsOn: "2025-07-01", endsOn: "2026-06-30", publishedAt: "2026-07-01T12:00:00Z",
  title: "Quinta é sagrada", cover: null, sessions: 16, matches: 48, goals: 97, goalRecords: [], playerRecords: [],
  awards: [
    { type: "ARTILHEIRO", winners: [player] },
    { type: "GARCOM", winners: [player] },
    { type: "PLAYMAKER", winners: [
      { ...player, playmaker: { goals: 8, assists: 4 } },
      { ...player, userId: 99, username: "Bia", playmaker: { goals: 6, assists: 6 } },
    ] },
    { type: "MAIOR_VENCEDOR", winners: [player] },
    { type: "MAIS_PRESENTE", winners: [{ ...player, attendancePercentage: 75 }] },
    { type: "REI_DA_PELADA", winners: [player] },
    { type: "PUSKAS", winners: [player] },
    { type: "BOLA_MURCHA", winners: [player] },
  ],
}
const cards = lancesShareCards(summary)
const [recap] = cards

describe("Lances share cards", () => {
  it("includes all eight awards, with the published scores, attendance and Playmaker splits", () => {
    const text = lancesShareText("Pelada do Fut", summary, recap)
    for (const label of Object.values(awardTypeLabel)) expect(text).toContain(label)
    expect(text).toContain("16 sessões · 48 partidas · 97 gols")
    expect(text).toContain("12 presenças (75% de presença)")
    expect(text).toContain("8 gols + 4 assistências")
    expect(text).toContain("6 gols + 6 assistências")
  })

  it("offers a joint card and individual cards only for tied awards", () => {
    const linked = cards.find(({ id }) => id === "PLAYMAKER:99")
    expect(cards.map(({ id }) => id)).toEqual([
      "resumo", "ARTILHEIRO", "GARCOM", "PLAYMAKER", "PLAYMAKER:41", "PLAYMAKER:99",
      "MAIOR_VENCEDOR", "MAIS_PRESENTE", "REI_DA_PELADA", "PUSKAS", "BOLA_MURCHA",
    ])
    expect(linked?.award?.winners.map(({ username }) => username)).toEqual(["Bia"])
    expect(lancesShareCards({ ...summary, awards: [{ type: "GARCOM", winners: [] }] })).toEqual([recap])
  })

  it("round-trips an exact edition, winning player and format, and rejects drafts and unknown cards", () => {
    const card = cards.find(({ id }) => id === "PLAYMAKER:99") ?? recap
    const url = new URL(lancesShareLink("https://example.test", 31, summary.seasonId, card, "story"))
    expect(url.pathname).toBe("/pelada/31/lances/17")
    expect([...url.searchParams]).toEqual([["cartao", "PLAYMAKER:99"], ["formato", "story"]])
    expect(lancesShareTarget(summary.publishedAt, cards, url.searchParams)).toEqual({ card, format: "story" })
    expect(lancesShareTarget(null, cards, url.searchParams)).toBeNull()
    expect(lancesShareTarget(summary.publishedAt, cards, new URLSearchParams({ cartao: "PLAYMAKER:42" }))).toBeNull()
  })
})
