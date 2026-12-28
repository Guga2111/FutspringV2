import { describe, expect, it } from "vitest"
import type { PeladaSeasonSummary } from "@/types/pelada"
import { lancesScenes, lancesWinnerDetail } from "@/utils/lancesScenes"

const empty: PeladaSeasonSummary = {
  seasonId: 1, startsOn: "2025-12-01", endsOn: "2026-02-28", publishedAt: null, title: null, cover: null,
  sessions: 0, matches: 0, goals: 0, goalRecords: [], playerRecords: [], awards: [],
}

function scenes(summary: PeladaSeasonSummary) {
  return lancesScenes(summary, "Temporada 2025–2026", "2025–2026", "01/12/2025 a 28/02/2026")
}

const winner = { userId: 2, username: "João", count: 3, attendancePercentage: null, profileImage: null, photo: null, photoUnavailable: false }

describe("Lances scenes", () => {
  it("skips absent records and awards without winners", () => {
    expect(scenes({ ...empty, awards: [{ type: "GARCOM", winners: [] }] }).map(({ id }) => id))
      .toEqual(["opening", "sessions", "goals", "closing"])
  })

  it("keeps ties, zero-goal records and the individual Playmaker composition", () => {
    const award = { type: "PLAYMAKER" as const, winners: [winner, { ...winner, userId: 3, playmaker: { goals: 1, assists: 2 } }] }
    const result = scenes({ ...empty, goalRecords: [{ month: "2025-12", count: 0 }, { month: "2026-01", count: 0 }], awards: [award] })
    expect(result.find(({ id }) => id === "goal-record")).toMatchObject({ heading: "0 gols", lines: ["dezembro de 2025", "janeiro de 2026"] })
    expect(result.find(({ id }) => id === "PLAYMAKER")?.award?.winners).toEqual(award.winners)
    expect(award.winners.map(lancesWinnerDetail)).toEqual([null, "1 gol + 2 assistências"])
    expect(lancesWinnerDetail({ ...winner, attendancePercentage: 75 })).toBe("75% de presença")
  })
})
