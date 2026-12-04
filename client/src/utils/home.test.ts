import { describe, it, expect } from "vitest"
import { formatCardDate, homeAverage, spotsLabel, statsKpis, upcomingSessions } from "./home"
import type { PeladaResponse } from "@/types/pelada"
import type { StatsDTO } from "@/types/stats"

describe("formatCardDate", () => {
  it("uses short weekday, day and month", () => {
    expect(formatCardDate("2026-10-08")).toBe("Qui, 08 out")
  })
})

describe("upcomingSessions", () => {
  const pelada = (id: number, date: string | null): PeladaResponse =>
    ({
      id,
      nextDaily: date ? { id: id * 10, date, time: "20:00", status: "SCHEDULED", confirmedCount: 0, capacity: 10, isConfirmed: false, startsAt: `${date}T20:00:00Z` } : null,
    }) as PeladaResponse

  it("keeps peladas with a next session, earliest first", () => {
    expect(upcomingSessions([pelada(1, "2026-10-11"), pelada(2, null), pelada(3, "2026-10-08")]).map((p) => p.id)).toEqual([3, 1])
  })

  it("keeps the next session in place after confirmation without mutating the shared peladas", () => {
    const confirmed = pelada(1, "2026-10-08")
    confirmed.nextDaily!.isConfirmed = true
    const later = pelada(2, "2026-10-11")
    const earlier = pelada(3, "2026-10-10")
    const input = [confirmed, later, earlier]
    expect(upcomingSessions(input).map((p) => p.id)).toEqual([1, 3, 2])
    expect(input.map((p) => p.id)).toEqual([1, 2, 3])
  })
})

describe("home KPIs", () => {
  it("keeps titles distinct from match wins and presents their per-session average", () => {
    const stats = { goals: 23, assists: 11, wins: 4, matchesPlayed: 58, matchWins: 31, sessionsPlayed: 9 } as StatsDTO
    expect(statsKpis(stats).map((kpi) => kpi.value)).toEqual([23, 11, 31, "53%"])
    expect(homeAverage(stats.wins, stats.sessionsPlayed)).toBe("0,44")
  })

  it("handles a player without matches or sessions", () => {
    const stats = { goals: 0, assists: 0, matchesPlayed: 0, matchWins: 0 } as StatsDTO
    expect(statsKpis(stats)[3].value).toBe("0%")
    expect(homeAverage(0, 0)).toBe("0,00")
  })
})

describe("spotsLabel", () => {
  it("counts the spots left, full and over the limit", () => {
    expect(spotsLabel(7, 10)).toBe("3 vagas")
    expect(spotsLabel(9, 10)).toBe("1 vaga")
    expect(spotsLabel(10, 10)).toBe("Lotada")
    expect(spotsLabel(12, 10)).toBe("2 acima do limite")
  })
})
