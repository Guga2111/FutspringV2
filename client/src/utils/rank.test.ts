import { describe, expect, it } from "vitest"
import type { RankingDTO } from "@/types/daily"
import { nextSort, rankingPodium, rankingSummary, rankStyle, sortRanking, statUnit } from "@/utils/rank"

describe("rankStyle", () => {
  it("shows the podium as ordinals with medal colors", () => {
    expect(rankStyle(1)).toEqual({ label: "1º", className: "font-bold text-gold" })
    expect(rankStyle(2).className).toContain("text-silver")
    expect(rankStyle(3)).toEqual({ label: "3º", className: "font-bold text-bronze" })
  })

  it("shows the other positions as plain numbers", () => {
    expect(rankStyle(4)).toEqual({ label: "4", className: "text-subtle-foreground" })
  })

  it("drops the podium when the positions earned nothing", () => {
    expect(rankStyle(1, false)).toEqual({ label: "1", className: "text-subtle-foreground" })
  })
})

const row = (userId: number, goals: number, assists = 0, matchesPlayed = 10, wins = 0): RankingDTO => ({
  userId,
  username: `P${userId}`,
  userImage: null,
  goals,
  assists,
  matchesPlayed,
  wins,
})

describe("sortRanking", () => {
  const rows = [row(1, 3), row(2, 7), row(3, 3), row(4, 5)]

  it("sorts by one stat and keeps the API order on ties", () => {
    expect(sortRanking(rows, "goals", "desc").map((r) => r.userId)).toEqual([2, 4, 1, 3])
    expect(sortRanking(rows, "goals", "asc").map((r) => r.userId)).toEqual([1, 3, 4, 2])
  })

  it("does not change the rows it was given", () => {
    sortRanking(rows, "goals", "desc")
    expect(rows.map((r) => r.userId)).toEqual([1, 2, 3, 4])
  })
})

describe("nextSort", () => {
  it("flips the sorted column and starts another from the highest", () => {
    expect(nextSort({ col: "goals", dir: "desc" }, "goals")).toEqual({ col: "goals", dir: "asc" })
    expect(nextSort({ col: "goals", dir: "asc" }, "goals")).toEqual({ col: "goals", dir: "desc" })
    expect(nextSort({ col: "goals", dir: "asc" }, "wins")).toEqual({ col: "wins", dir: "desc" })
  })
})

describe("rankingPodium", () => {
  it("takes the three best of the stat whatever the table direction", () => {
    const rows = [row(1, 1, 9), row(2, 7, 1), row(3, 4, 5), row(4, 5, 2)]
    expect(rankingPodium(rows, "goals").map((r) => r.userId)).toEqual([2, 4, 3])
    expect(rankingPodium(rows, "assists").map((r) => r.userId)).toEqual([1, 3, 4])
  })

  it("has fewer places when fewer players are ranked", () => {
    expect(rankingPodium([row(1, 2)], "goals")).toHaveLength(1)
  })
})

describe("units and summary", () => {
  it("names the stat in the singular for one", () => {
    expect(statUnit("goals", 1)).toBe("gol")
    expect(statUnit("assists", 24)).toBe("assistências")
    expect(statUnit("wins", 1)).toBe("vitória")
    expect(statUnit("matchesPlayed", 0)).toBe("jogos")
  })

  it("says how many are ranked and by what", () => {
    expect(rankingSummary(12, "goals", "desc")).toBe("12 classificados, ordenados por gols")
    expect(rankingSummary(1, "matchesPlayed", "desc")).toBe("1 classificado, ordenados por jogos")
    expect(rankingSummary(3, "assists", "asc")).toBe("3 classificados, ordenados por assistências, do menor para o maior")
  })
})
