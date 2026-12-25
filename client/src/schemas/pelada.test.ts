import { describe, it, expect } from "vitest"
import {
  makeCreatePeladaSchema,
  makeUpdateFirstSeasonSchema,
  makeSeasonRenewalSchema,
  makeDeletePeladaSchema,
  makeTransferPeladaSchema,
  peladaInfoSchema,
  peladaLocationSchema,
  peladaScheduleSchema,
  peladaSlotsSchema,
} from "./pelada"

describe("peladaInfoSchema", () => {
  it("trims the name and rejects an empty one", () => {
    expect(peladaInfoSchema.parse({ name: "  Pelada do Fut " }).name).toBe("Pelada do Fut")
    expect(peladaInfoSchema.safeParse({ name: "   " }).success).toBe(false)
  })
})

describe("peladaScheduleSchema", () => {
  const valid = { dayOfWeek: "FRIDAY", timeOfDay: "20:00", duration: 1.5, timeZone: "America/Sao_Paulo" }

  it("accepts a valid schedule", () => {
    expect(peladaScheduleSchema.safeParse(valid).success).toBe(true)
  })

  it("rejects a bad time, an empty zone, a Portuguese day and a zero duration", () => {
    expect(peladaScheduleSchema.safeParse({ ...valid, timeOfDay: "25:00" }).success).toBe(false)
    expect(peladaScheduleSchema.safeParse({ ...valid, timeZone: "" }).success).toBe(false)
    expect(peladaScheduleSchema.safeParse({ ...valid, dayOfWeek: "Sexta" }).success).toBe(false)
    expect(peladaScheduleSchema.safeParse({ ...valid, duration: 0 }).success).toBe(false)
  })
})

describe("peladaLocationSchema", () => {
  it("accepts empty fields and caps the length", () => {
    expect(peladaLocationSchema.safeParse({ address: "", reference: "" }).success).toBe(true)
    expect(peladaLocationSchema.safeParse({ address: "a".repeat(256), reference: "" }).success).toBe(false)
  })
})

describe("peladaSlotsSchema", () => {
  const valid = { numberOfTeams: 2, playersPerTeam: 5, maxMensalistas: 8 }

  it("accepts a valid set of slots", () => {
    expect(peladaSlotsSchema.safeParse(valid).success).toBe(true)
  })

  it("checks the limit against the capacity being edited", () => {
    const result = peladaSlotsSchema.safeParse({ ...valid, maxMensalistas: 11 })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0].path).toEqual(["maxMensalistas"])
    expect(result.error?.issues[0].message).toBe("O limite de mensalistas não pode passar das vagas (10)")
    // 3 teams × 5 = 15 spots: the same limit now fits
    expect(peladaSlotsSchema.safeParse({ ...valid, numberOfTeams: 3, maxMensalistas: 11 }).success).toBe(true)
  })

  it("mirrors the DTO's ranges", () => {
    expect(peladaSlotsSchema.safeParse({ ...valid, numberOfTeams: 1 }).success).toBe(false)
    expect(peladaSlotsSchema.safeParse({ ...valid, numberOfTeams: 11 }).success).toBe(false)
    expect(peladaSlotsSchema.safeParse({ ...valid, playersPerTeam: 21 }).success).toBe(false)
    expect(peladaSlotsSchema.safeParse({ ...valid, maxMensalistas: -1 }).success).toBe(false)
    expect(peladaSlotsSchema.safeParse({ ...valid, maxMensalistas: 1.5 }).success).toBe(false)
    expect(peladaSlotsSchema.safeParse({ ...valid, numberOfTeams: Number.NaN }).success).toBe(false)
  })
})

describe("makeCreatePeladaSchema", () => {
  const createPeladaSchema = makeCreatePeladaSchema(() => "2026-11-04")
  const valid = {
    name: "  Pelada do Fut ",
    dayOfWeek: "THURSDAY",
    timeOfDay: "21:00",
    duration: 1.5,
    address: "",
    reference: "",
    numberOfTeams: 2,
    playersPerTeam: 5,
    autoCreateDailyEnabled: false,
    firstSeasonEndsOn: "2026-12-31",
  }

  it("accepts a new pelada and trims the name", () => {
    const result = createPeladaSchema.safeParse(valid)
    expect(result.success).toBe(true)
    expect(result.data?.name).toBe("Pelada do Fut")
  })

  it("puts each error on its field", () => {
    const result = createPeladaSchema.safeParse({
      ...valid,
      name: " ",
      timeOfDay: "",
      duration: Number.NaN,
      numberOfTeams: 11,
      playersPerTeam: 1,
    })
    expect(result.error?.issues.map((issue) => issue.path[0]).sort()).toEqual(
      ["duration", "name", "numberOfTeams", "playersPerTeam", "timeOfDay"],
    )
  })

  it("leaves the time zone to the submit", () => {
    expect(Object.keys(createPeladaSchema.shape)).not.toContain("timeZone")
  })
})

describe("typed-name confirmations", () => {
  it("only accepts the pelada's name as shown", () => {
    const schema = makeDeletePeladaSchema("Pelada do Fut")
    expect(schema.safeParse({ confirmation: " Pelada do Fut " }).success).toBe(true)
    expect(schema.safeParse({ confirmation: "pelada do fut" }).success).toBe(false)
    expect(schema.safeParse({ confirmation: "" }).success).toBe(false)
  })

  it("asks for the new creator when transferring", () => {
    const schema = makeTransferPeladaSchema("Pelada do Fut")
    expect(schema.safeParse({ userId: "", confirmation: "Pelada do Fut" }).success).toBe(false)
    expect(schema.safeParse({ userId: "7", confirmation: "Pelada do Fut" }).success).toBe(true)
  })
})

describe("first season end", () => {
  const fields = {
    name: "Pelada Nova",
    dayOfWeek: "FRIDAY",
    timeOfDay: "20:30",
    duration: 1.5,
    address: "Quadra A",
    reference: "Portão B",
    autoCreateDailyEnabled: true,
    numberOfTeams: 3,
    playersPerTeam: 4,
  }
  const create = makeCreatePeladaSchema(() => "2026-12-31")
  const update = makeUpdateFirstSeasonSchema("2026-12-31")

  it.each(["2026-12-30", "2027-01-01", "2026-12-32", "31/12/2026", ""])("rejects %j on creation and update", (firstSeasonEndsOn) => {
    expect(create.safeParse({ ...fields, firstSeasonEndsOn }).success).toBe(false)
    expect(update.safeParse({ firstSeasonEndsOn }).success).toBe(false)
  })

  it("accepts a one-day season and keeps the other creation fields", () => {
    const values = { ...fields, firstSeasonEndsOn: "2026-12-31" }
    expect(create.parse(values)).toEqual(values)
    expect(update.parse({ firstSeasonEndsOn: "2026-12-31" })).toEqual({ firstSeasonEndsOn: "2026-12-31" })
  })
})

describe("makeSeasonRenewalSchema", () => {
  const schema = makeSeasonRenewalSchema("2028-02-28")
  const period = { seasonId: 42, revision: 0, startsOn: "2028-02-29", endsOn: "2028-02-29" }

  it("accepts a single leap day and carries the review token", () => {
    expect(schema.parse(period)).toEqual(period)
  })

  it.each([
    { startsOn: "2028-02-27" },
    { endsOn: "2028-02-28" },
    { endsOn: "2029-02-29" },
    { revision: -1 },
  ])("rejects an invalid change %j", (change) => {
    expect(schema.safeParse({ ...period, ...change }).success).toBe(false)
  })
})
