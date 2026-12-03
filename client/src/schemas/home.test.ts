import { describe, expect, it } from "vitest"
import { homeSessionsSchema, nextDailyHomeFieldsSchema } from "@/schemas/home"

describe("the Home read contracts", () => {
  const session = { id: 1, date: "2026-11-04", goals: 2, assists: 1 }
  const player = { id: 1, username: "Leal", image: null }
  const windowOpensAt = "2026-11-04T23:00:00Z"

  it("accepts an empty recap and keeps the chart capped at eight sessions", () => {
    expect(homeSessionsSchema.parse({ recent: [], last: null })).toEqual({ recent: [], last: null })
    expect(homeSessionsSchema.safeParse({ recent: Array(8).fill(session), last: null }).success).toBe(true)
    expect(homeSessionsSchema.safeParse({ recent: Array(9).fill(session), last: null }).success).toBe(false)
  })

  it("defaults a missing preview during rollout and rejects more than three identities", () => {
    expect(nextDailyHomeFieldsSchema.parse({ diaristaOpensAt: null })).toEqual({
      confirmedPreview: [],
      diaristaOpensAt: null,
    })
    expect(nextDailyHomeFieldsSchema.safeParse({ confirmedPreview: [player], diaristaOpensAt: windowOpensAt }).success).toBe(true)
    expect(nextDailyHomeFieldsSchema.safeParse({ confirmedPreview: Array(4).fill(player), diaristaOpensAt: windowOpensAt }).success).toBe(false)
  })
})
