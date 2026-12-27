import { z } from "@/lib/zod"
import { AWARD_TYPES } from "@/types/pelada"
import { DAYS_OF_WEEK } from "@/lib/constants"

const DAY_VALUES = DAYS_OF_WEEK.map((d) => d.value) as [string, ...string[]]

// The settings page has one form per card; each schema mirrors its slice of UpdatePeladaRequestDTO (a partial
// update, so a card only sends its own fields)

// mirrors UpdatePeladaRequestDTO.name
export const peladaInfoSchema = z.object({
  name: z.string().trim().min(1, "O nome é obrigatório").max(100, "Máximo de 100 caracteres"),
})
export type PeladaInfoValues = z.infer<typeof peladaInfoSchema>

// mirrors UpdatePeladaRequestDTO.dayOfWeek, timeOfDay, duration and timeZone
export const peladaScheduleSchema = z.object({
  dayOfWeek: z.enum(DAY_VALUES, { error: "Escolha um dia da semana" }),
  timeOfDay: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, "Horário inválido (HH:mm)"),
  duration: z.number({ error: "Informe a duração" }).positive("A duração deve ser maior que zero"),
  timeZone: z.string().min(1, "Escolha um fuso horário").max(64, "Máximo de 64 caracteres"),
})
export type PeladaScheduleValues = z.infer<typeof peladaScheduleSchema>

// mirrors UpdatePeladaRequestDTO.address and reference
export const peladaLocationSchema = z.object({
  address: z.string().max(255, "Máximo de 255 caracteres"),
  reference: z.string().max(255, "Máximo de 255 caracteres"),
})
export type PeladaLocationValues = z.infer<typeof peladaLocationSchema>

// numberOfTeams and playersPerTeam: the same rules on CreatePeladaRequestDTO and UpdatePeladaRequestDTO. A plain
// shape, spread into both schemas (zod 4 can't .extend a schema that has a superRefine)
const teamSizeFields = {
  numberOfTeams: z
    .number({ error: "Informe o número de times" })
    .int("Use um número inteiro")
    .min(2, "Mínimo de 2 times")
    .max(10, "Máximo de 10 times"),
  playersPerTeam: z
    .number({ error: "Informe os jogadores por time" })
    .int("Use um número inteiro")
    .min(2, "Mínimo de 2 jogadores por time")
    .max(20, "Máximo de 20 jogadores por time"),
}

// mirrors UpdatePeladaRequestDTO.numberOfTeams, playersPerTeam and maxMensalistas. The limit is checked against
// the capacity being edited, as the backend does (409); going below the current mensalistas is only checked there.
export const peladaSlotsSchema = z
  .object({
    ...teamSizeFields,
    maxMensalistas: z
      .number({ error: "Informe o limite de mensalistas" })
      .int("Use um número inteiro")
      .min(0, "O limite de mensalistas não pode ser negativo"),
  })
  .superRefine((values, ctx) => {
    const capacity = values.numberOfTeams * values.playersPerTeam
    if (values.maxMensalistas > capacity) {
      ctx.addIssue({
        code: "custom",
        path: ["maxMensalistas"],
        message: `O limite de mensalistas não pode passar das vagas (${capacity})`,
      })
    }
  })
export type PeladaSlotsValues = z.infer<typeof peladaSlotsSchema>

export function latestFirstSeasonEnd(startsOn: string) {
  return `${startsOn.slice(0, 4)}-12-31`
}

function firstSeasonEnd(getStartsOn: () => string) {
  return z.iso.date("Escolha uma data válida").refine((endsOn) => {
    const startsOn = getStartsOn()
    return endsOn >= startsOn && endsOn <= latestFirstSeasonEnd(startsOn)
  }, "Escolha uma data entre o início da temporada e 31 de dezembro do mesmo ano")
}

// Mirrors CreatePeladaRequestDTO. The UI always sends its selected end date.
export function makeCreatePeladaSchema(getStartsOn: () => string) {
  return z.object({
    ...peladaInfoSchema.shape,
    ...peladaScheduleSchema.omit({ timeZone: true }).shape,
    ...peladaLocationSchema.shape,
    ...teamSizeFields,
    autoCreateDailyEnabled: z.boolean(),
    firstSeasonEndsOn: firstSeasonEnd(getStartsOn),
  })
}
export type CreatePeladaValues = z.infer<ReturnType<typeof makeCreatePeladaSchema>>

// Mirrors UpdateFirstSeasonRequestDTO, with the immutable start supplied by the API.
export function makeUpdateFirstSeasonSchema(startsOn: string) {
  return z.object({ firstSeasonEndsOn: firstSeasonEnd(() => startsOn) })
}
export type UpdateFirstSeasonValues = z.infer<ReturnType<typeof makeUpdateFirstSeasonSchema>>

export const interseasonPolicySchema = z.object({
  interseasonPolicy: z.enum(["FRIENDLY", "PRESEASON"], {
    error: "Escolha como classificar os jogos entre temporadas",
  }),
})
export type InterseasonPolicyValues = z.infer<typeof interseasonPolicySchema>

export const awardSettingsSchema = z.object({
  enabledAwards: z.array(z.enum(AWARD_TYPES, { error: "Prêmio inválido" }))
    .max(AWARD_TYPES.length, "Selecione até oito prêmios")
    .refine((awards) => new Set(awards).size === awards.length, "Selecione cada prêmio apenas uma vez"),
})

// Mirrors UpdateSeasonRenewalRequestDTO. The server supplies the earliest allowed start.
export function makeSeasonRenewalSchema(earliestStart: string) {
  return z.object({
    seasonId: z.number().int().positive(),
    revision: z.number().int().nonnegative(),
    startsOn: z.iso.date("Escolha uma data válida").refine(
      (date) => date >= earliestStart, "Escolha um início disponível",
    ),
    endsOn: z.iso.date("Escolha uma data válida"),
  }).refine(({ startsOn, endsOn }) => endsOn >= startsOn, {
    path: ["endsOn"],
    message: "O fim deve ser no início ou depois dele",
  })
}

export type UpdateSeasonRenewalValues = z.infer<ReturnType<typeof makeSeasonRenewalSchema>>

// Client only: destructive actions ask for the pelada's name, typed as it is shown (surrounding spaces ignored)
function typedName(peladaName: string) {
  return z.string().refine((value) => value.trim() === peladaName.trim(), "Digite o nome da pelada exatamente como aparece")
}

export function makeDeletePeladaSchema(peladaName: string) {
  return z.object({ confirmation: typedName(peladaName) })
}
export type DeletePeladaValues = z.infer<ReturnType<typeof makeDeletePeladaSchema>>

// mirrors TransferCreatorRequestDTO (userId as the Select's string value) + the typed name
export function makeTransferPeladaSchema(peladaName: string) {
  return z.object({
    userId: z.string().min(1, "Escolha o novo criador"),
    confirmation: typedName(peladaName),
  })
}
export type TransferPeladaValues = z.infer<ReturnType<typeof makeTransferPeladaSchema>>

// mirrors UpdatePlayerStarsRequestDTO and the stars of BulkSetStarsRequestDTO
export const playerStarsSchema = z.object({
  stars: z.number().int().min(1, "Mínimo de 1 estrela").max(5, "Máximo de 5 estrelas"),
})
export type PlayerStarsValues = z.infer<typeof playerStarsSchema>

const seasonPeriodSchema = z.object({
  id: z.number().int().positive(),
  startsOn: z.iso.date(),
  endsOn: z.iso.date(),
})

export const peladaSeasonCatalogSchema = z.object({
  defaultSeason: seasonPeriodSchema.nullable(),
  interseason: z.boolean(),
  seasons: z.array(seasonPeriodSchema),
  hasMore: z.boolean(),
})

export const peladaAwardsSchema = z.object({
  totalCategories: z.number().int().nonnegative(),
  totalAwardsDistributed: z.number().int().nonnegative(),
  categories: z.array(z.object({
    type: z.enum(AWARD_TYPES),
    name: z.string(),
    description: z.string(),
    topWinners: z.array(z.object({
      userId: z.number().int().positive(),
      username: z.string(),
      userImage: z.string().nullable(),
      count: z.number().int().nonnegative(),
      attendancePercentage: z.number().int().min(0).max(100).optional(),
    })),
  })),
})

const monthlySeasonRecordSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  count: z.number().int().nonnegative(),
})

export const lancesSettingsSchema = z.object({
  autoPublish: z.boolean(),
  notifyMembers: z.boolean(),
})

export const defaultLancesCrop = { x: 50, y: 50, zoom: 100 }

const lancesCropSchema = z.object({
  x: z.number().int().min(0).max(100),
  y: z.number().int().min(0).max(100),
  zoom: z.number().int().min(100).max(300),
})

const lancesTitleSchema = z.string()
  .max(32, "O título deve ter até 32 caracteres")
  .regex(/^[^\p{Cc}]*$/u, "O título deve ter apenas caracteres de texto")

export const lancesAppearanceSchema = lancesCropSchema.extend({
  title: lancesTitleSchema,
  source: z.enum(["KEEP", "REMOVE", "GALLERY", "UPLOAD"]),
  dailyId: z.number().int().positive().nullable(),
})

export type LancesAppearanceValues = z.infer<typeof lancesAppearanceSchema>

const lancesPhotoSchema = lancesCropSchema.extend({ image: z.string().min(1) })

export const lancesHighlightPhotoSchema = lancesCropSchema.extend({
  awardType: z.enum(AWARD_TYPES),
  userId: z.number().int().positive(),
  dailyId: z.number().int().positive().nullable(),
  image: z.string().regex(/^[A-Za-z0-9._-]{1,255}$/).nullable(),
}).refine(({ dailyId, image }) => (dailyId === null) === (image === null), {
  path: ["image"],
  message: "Informe a sessão e a foto juntas",
})

export type LancesHighlightPhotoValues = z.infer<typeof lancesHighlightPhotoSchema>

export const lancesEditionSchema = z.object({
  seasonId: z.number().int().positive(),
  startsOn: z.iso.date(),
  endsOn: z.iso.date(),
  publishedAt: z.iso.datetime().nullable(),
  title: lancesTitleSchema.nullable(),
  cover: lancesPhotoSchema.nullable(),
})

export const lancesEditionPageSchema = z.object({
  editions: z.array(lancesEditionSchema),
  hasMore: z.boolean(),
})

export const peladaSeasonSummarySchema = lancesEditionSchema.extend({
  sessions: z.number().int().nonnegative(),
  matches: z.number().int().nonnegative(),
  goals: z.number().int().nonnegative(),
  goalRecords: z.array(monthlySeasonRecordSchema),
  playerRecords: z.array(monthlySeasonRecordSchema.extend({ count: z.number().int().positive() })),
  awards: z.array(z.object({
    type: z.enum(AWARD_TYPES),
    winners: z.array(z.object({
      userId: z.number().int().positive().nullable(),
      username: z.string(),
      count: z.number().int().positive(),
      attendancePercentage: z.number().int().min(0).max(100).nullable(),
      profileImage: z.string().min(1).nullable(),
      photo: lancesPhotoSchema.nullable(),
      photoUnavailable: z.boolean(),
      playmaker: z.object({
        goals: z.number().int().nonnegative(),
        assists: z.number().int().nonnegative(),
      }).optional(),
    })),
  })),
})
