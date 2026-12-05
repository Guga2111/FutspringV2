import { z } from "@/lib/zod"
import type { HomeSessions } from "@/types/stats"

const count = z.number().int().nonnegative()

export const playerIdentitySchema = z.object({
  id: z.number().int().positive(),
  username: z.string(),
  image: z.string().nullable(),
})

export const nextDailyHomeFieldsSchema = z.object({
  confirmedPreview: z.array(playerIdentitySchema).max(3).default([]),
  diaristaOpensAt: z.iso.datetime({ offset: true }).nullable(),
})

const sessionPointSchema = z.object({
  id: z.number().int().positive(),
  date: z.iso.date(),
  goals: count,
  assists: count,
})

export const homeSessionsSchema: z.ZodType<HomeSessions> = z.object({
  recent: z.array(sessionPointSchema).max(8),
  last: sessionPointSchema.extend({
    peladaName: z.string(),
    championImage: z.string().nullable(),
    wonSession: z.boolean(),
    wins: count,
    matchesPlayed: count,
    awards: z.object({
      artilheiro: z.array(playerIdentitySchema),
      garcom: z.array(playerIdentitySchema),
      puskas: z.array(playerIdentitySchema),
      bolaMurcha: z.array(playerIdentitySchema),
    }),
  }).nullable(),
})
