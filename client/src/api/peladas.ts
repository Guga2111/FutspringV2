import apiClient from "./client"
import type { LancesEdition, LancesEditionPage, LancesSettings, AwardSettings, PeladaResponse, PeladaDetail, PeladaFirstSeason, PeladaSeasonRenewal, PeladaSeasonCatalog, PeladaSeasonSummary, PeladaMember, PeladaAwards, PeladaAttendanceDTO, PlayerPeladaHistoryDTO, PlayerPeladaStatsDTO } from "@/types/pelada"
import { lancesAppearanceSchema, type LancesAppearanceValues, lancesEditionPageSchema, lancesEditionSchema, lancesSettingsSchema, awardSettingsSchema, peladaAwardsSchema, peladaSeasonCatalogSchema, peladaSeasonSummarySchema, type InterseasonPolicyValues, type UpdateFirstSeasonValues, type UpdateSeasonRenewalValues } from "@/schemas/pelada"
import { lancesHighlightPhotoSchema, type LancesHighlightPhotoValues } from "@/schemas/pelada"
import { nextDailyHomeFieldsSchema } from "@/schemas/home"
import type { PublicUser } from "@/types/user"
import type { RankingDTO } from "@/types/daily"

export interface CreatePeladaData {
  name: string
  dayOfWeek: string
  timeOfDay: string
  duration: number
  address?: string
  reference?: string
  autoCreateDailyEnabled?: boolean
  numberOfTeams?: number
  playersPerTeam?: number
  // IANA zone; the backend defaults to America/Sao_Paulo
  timeZone?: string
  maxMensalistas?: number
  firstSeasonEndsOn: string
}

export interface UpdatePeladaData {
  name?: string
  dayOfWeek?: string
  timeOfDay?: string
  duration?: number
  address?: string
  reference?: string
  autoCreateDailyEnabled?: boolean
  timeZone?: string
  // the new capacity also applies to the sessions already scheduled; nobody is removed
  numberOfTeams?: number
  playersPerTeam?: number
  maxMensalistas?: number
}

export async function getMyPeladas(): Promise<PeladaResponse[]> {
  const response = await apiClient.get<PeladaResponse[]>("/api/v1/peladas/my")
  return response.data.map((pelada) => ({
    ...pelada,
    lancesEdition: lancesEditionSchema.optional().parse(pelada.lancesEdition),
    nextDaily: pelada.nextDaily && {
      ...pelada.nextDaily,
      ...nextDailyHomeFieldsSchema.parse({
        confirmedPreview: pelada.nextDaily.confirmedPreview,
        diaristaOpensAt: pelada.nextDaily.diaristaOpensAt ?? pelada.nextDaily.confirmOpensAt,
      }),
    },
  }))
}

export async function getPelada(id: number): Promise<PeladaDetail> {
  const response = await apiClient.get<PeladaDetail>(`/api/v1/peladas/${id}`)
  return response.data
}

export async function createPelada(data: CreatePeladaData): Promise<PeladaResponse> {
  const response = await apiClient.post<PeladaResponse>("/api/v1/peladas", data)
  return response.data
}

export async function updatePelada(id: number, data: UpdatePeladaData): Promise<PeladaResponse> {
  const response = await apiClient.put<PeladaResponse>(`/api/v1/peladas/${id}`, data)
  return response.data
}

export async function updateFirstSeason(id: number, data: UpdateFirstSeasonValues): Promise<PeladaFirstSeason> {
  const response = await apiClient.put<PeladaFirstSeason>(`/api/v1/peladas/${id}/first-season`, data)
  return response.data
}

export async function updateAwardSettings(id: number, data: AwardSettings): Promise<AwardSettings> {
  const response = await apiClient.put<unknown>(`/api/v1/peladas/${id}/award-settings`, data)
  return awardSettingsSchema.parse(response.data)
}

export async function updateInterseasonPolicy(id: number, data: InterseasonPolicyValues): Promise<InterseasonPolicyValues> {
  const response = await apiClient.put<InterseasonPolicyValues>(`/api/v1/peladas/${id}/interseason-policy`, data)
  return response.data
}

export async function updateSeasonRenewal(id: number, data: UpdateSeasonRenewalValues): Promise<PeladaSeasonRenewal | null> {
  const response = await apiClient.put<PeladaSeasonRenewal>(`/api/v1/peladas/${id}/season-renewal`, data)
  return response.status === 204 ? null : response.data
}

export async function deletePelada(id: number): Promise<void> {
  await apiClient.delete(`/api/v1/peladas/${id}`)
}

export async function removePlayer(peladaId: number, userId: number): Promise<void> {
  await apiClient.delete(`/api/v1/peladas/${peladaId}/players/${userId}`)
}

export async function setAdmin(peladaId: number, userId: number, isAdmin: boolean): Promise<void> {
  await apiClient.put(`/api/v1/peladas/${peladaId}/players/${userId}/admin`, { isAdmin })
}

// admin only; returns the member with the new stars
export async function setPlayerStars(peladaId: number, userId: number, stars: number): Promise<PeladaMember> {
  const response = await apiClient.put<PeladaMember>(`/api/v1/peladas/${peladaId}/players/${userId}/stars`, { stars })
  return response.data
}

// admin only; 409 when the mensalista limit is full. Returns the member with the new type
export async function setMensalista(peladaId: number, userId: number, isMensalista: boolean): Promise<PeladaMember> {
  const response = await apiClient.put<PeladaMember>(`/api/v1/peladas/${peladaId}/players/${userId}/mensalista`, { isMensalista })
  return response.data
}

// Bulk member actions (admin only): atomic, one invalid target (not a member 404, the creator 403, the mensalista
// limit 409) changes nobody. They return the targets as they are now
export async function setAdmins(peladaId: number, userIds: number[], isAdmin: boolean): Promise<PeladaMember[]> {
  const response = await apiClient.put<PeladaMember[]>(`/api/v1/peladas/${peladaId}/players/admin`, { userIds, isAdmin })
  return response.data
}

export async function setMensalistas(peladaId: number, userIds: number[], isMensalista: boolean): Promise<PeladaMember[]> {
  const response = await apiClient.put<PeladaMember[]>(`/api/v1/peladas/${peladaId}/players/mensalista`, {
    userIds,
    isMensalista,
  })
  return response.data
}

export async function setPlayersStars(peladaId: number, userIds: number[], stars: number): Promise<PeladaMember[]> {
  const response = await apiClient.put<PeladaMember[]>(`/api/v1/peladas/${peladaId}/players/stars`, { userIds, stars })
  return response.data
}

// POST, not DELETE with a body
export async function removePlayers(peladaId: number, userIds: number[]): Promise<void> {
  await apiClient.post(`/api/v1/peladas/${peladaId}/players/remove`, { userIds })
}

export async function uploadPeladaImage(peladaId: number, file: File): Promise<PeladaResponse> {
  const formData = new FormData()
  formData.append("file", file)
  const response = await apiClient.post<PeladaResponse>(`/api/v1/peladas/${peladaId}/image`, formData)
  return response.data
}

// Back to the gradient with initials
export async function removePeladaImage(peladaId: number): Promise<PeladaResponse> {
  const response = await apiClient.delete<PeladaResponse>(`/api/v1/peladas/${peladaId}/image`)
  return response.data
}

// Creator only; userId must be an admin of the pelada. The old creator stays admin
export async function transferPelada(peladaId: number, userId: number): Promise<PeladaResponse> {
  const response = await apiClient.put<PeladaResponse>(`/api/v1/peladas/${peladaId}/creator`, { userId })
  return response.data
}

// q needs at least 3 characters (400 otherwise); matches username or email, returns public fields only
export async function searchUsers(q: string): Promise<PublicUser[]> {
  const response = await apiClient.get<PublicUser[]>("/api/v1/users/search", { params: { q } })
  return response.data
}

export async function getPeladaSeasons(peladaId: number, page = 0): Promise<PeladaSeasonCatalog> {
  const response = await apiClient.get<unknown>(`/api/v1/peladas/${peladaId}/seasons`, { params: { page } })
  return peladaSeasonCatalogSchema.parse(response.data)
}

export async function getLancesEditions(peladaId: number, page = 0): Promise<LancesEditionPage> {
  const response = await apiClient.get(`/api/v1/peladas/${peladaId}/lances`, { params: { page } })
  return lancesEditionPageSchema.parse(response.data)
}

export async function getLancesSettings(peladaId: number): Promise<LancesSettings> {
  const response = await apiClient.get(`/api/v1/peladas/${peladaId}/lances/settings`)
  return lancesSettingsSchema.parse(response.data)
}

export async function updateLancesSettings(peladaId: number, values: LancesSettings): Promise<LancesSettings> {
  const response = await apiClient.put(`/api/v1/peladas/${peladaId}/lances/settings`, lancesSettingsSchema.parse(values))
  return lancesSettingsSchema.parse(response.data)
}

export async function publishLancesEdition(peladaId: number, seasonId: number): Promise<LancesEdition> {
  const response = await apiClient.post(`/api/v1/peladas/${peladaId}/seasons/${seasonId}/publish`)
  return lancesEditionSchema.parse(response.data)
}

export async function getPeladaSeasonSummary(peladaId: number, seasonId: number): Promise<PeladaSeasonSummary | null> {
  const response = await apiClient.get(`/api/v1/peladas/${peladaId}/seasons/${seasonId}/summary`)
  return response.status === 204 ? null : peladaSeasonSummarySchema.parse(response.data)
}

export async function selectLancesHighlightPhoto(peladaId: number, seasonId: number, values: LancesHighlightPhotoValues) {
  await apiClient.put(
    `/api/v1/peladas/${peladaId}/seasons/${seasonId}/highlight-photo`,
    lancesHighlightPhotoSchema.parse(values),
  )
}

export async function getRanking(peladaId: number, seasonId?: number): Promise<RankingDTO[]> {
  const response = await apiClient.get<RankingDTO[]>(`/api/v1/peladas/${peladaId}/ranking`, { params: { seasonId } })
  return response.data
}

export async function getPeladaAwards(peladaId: number, seasonId?: number): Promise<PeladaAwards> {
  const r = await apiClient.get<unknown>(`/api/v1/peladas/${peladaId}/awards`, { params: { seasonId } })
  return peladaAwardsSchema.parse(r.data)
}

export async function getPlayerPeladaStats(peladaId: number, userId: number, seasonId?: number): Promise<PlayerPeladaStatsDTO> {
  const r = await apiClient.get<PlayerPeladaStatsDTO>(`/api/v1/peladas/${peladaId}/members/${userId}/stats`, { params: { seasonId } })
  return r.data
}

// limit = last N sessions (1–100); null = every session
export async function getPlayerPeladaHistory(peladaId: number, userId: number, limit: number | null, seasonId?: number): Promise<PlayerPeladaHistoryDTO> {
  const r = await apiClient.get<PlayerPeladaHistoryDTO>(`/api/v1/peladas/${peladaId}/members/${userId}/history`, {
    params: { limit, seasonId },
  })
  return r.data
}

// Without a seasonId, attendance uses the legacy six-month window.
export async function getPeladaAttendance(peladaId: number, seasonId?: number): Promise<PeladaAttendanceDTO> {
  const r = await apiClient.get<PeladaAttendanceDTO>(`/api/v1/peladas/${peladaId}/attendance`, { params: { seasonId } })
  return r.data
}


export async function customizeLancesEdition(
  peladaId: number,
  seasonId: number,
  values: LancesAppearanceValues,
  file?: File,
): Promise<LancesEdition> {
  const body = new FormData()
  body.append("appearance", new Blob([JSON.stringify(lancesAppearanceSchema.parse(values))], { type: "application/json" }))
  if (file) body.append("file", file)
  const response = await apiClient.put(`/api/v1/peladas/${peladaId}/seasons/${seasonId}/appearance`, body)
  return lancesEditionSchema.parse(response.data)
}
