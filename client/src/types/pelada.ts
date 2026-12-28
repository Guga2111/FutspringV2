import type { AttendanceBump, DailyStatus } from "@/types/daily"
import type { PlayerIdentity } from "@/types/user"
import type { SubscriptionSummary } from "@/types/subscription"

export interface PeladaMember {
  id: number
  username: string
  image: string | null
  // the member's stars in this pelada, set by its admins
  stars: number
  position: string | null
  isAdmin: boolean
  // mensalista (priority on attendance) or diarista
  isMensalista: boolean
}

export interface PeladaResponse {
  id: number
  name: string
  dayOfWeek: string
  timeOfDay: string
  duration: number
  address: string | null
  reference: string | null
  image: string | null
  autoCreateDailyEnabled: boolean
  memberCount: number
  numberOfTeams: number
  playersPerTeam: number
  // IANA zone the sessions' date and time are in (America/Sao_Paulo)
  timeZone: string
  // whether the caller administers the pelada
  isAdmin: boolean
  // whether the caller is a responsável financeiro (the mobile "+" offers "Nova cobrança")
  isFinanceManager: boolean
  // next SCHEDULED/CONFIRMED session from today; only filled by /peladas/my and /users/{id}/peladas
  nextDaily: NextDaily | null
  // only filled by /peladas/my and /users/{id}/peladas (null in command responses and without a row: writable)
  subscription: SubscriptionSummary | null
  seasonRenewal?: PeladaSeasonRenewal | null
  lancesEdition?: LancesEdition
}

// mirrors PeladaResponseDTO.NextDailyDTO
export interface NextDaily {
  id: number
  date: string
  time: string
  status: DailyStatus
  confirmedCount: number
  // numberOfTeams × playersPerTeam
  capacity: number
  // whether the caller confirmed attendance
  isConfirmed: boolean
  // ISO instant of the session start
  startsAt: string
  // ISO instant from when the caller may confirm themselves; null for mensalistas (the server re-checks it)
  confirmOpensAt: string | null
  diaristaOpensAt: string | null
  // the caller's bump in this session not dismissed yet
  bump: AttendanceBump | null
  confirmedPreview: PlayerIdentity[]
}

// mirrors PeladaDetailResponseDTO: no caller flags (isAdmin comes from members[]) and no next session
export interface PeladaDetail extends Omit<PeladaResponse, "isAdmin" | "nextDaily" | "seasonRenewal" | "lancesEdition"> {
  creatorId: number | null
  // how many members can be mensalistas (0 ≤ max ≤ numberOfTeams × playersPerTeam)
  maxMensalistas: number
  members: PeladaMember[]
  firstSeason: PeladaFirstSeason | null
  interseasonPolicy: InterseasonPolicy
  enabledAwards: AwardType[]
}

export type InterseasonPolicy = "FRIENDLY" | "PRESEASON"

// Inclusive ISO calendar dates in the pelada's creation year.
export interface PeladaFirstSeason {
  startsOn: string
  endsOn: string
  editable: boolean
}

export interface PeladaSeasonRenewal {
  seasonId: number
  revision: number
  confirmed: boolean
  startsOn: string
  endsOn: string
  earliestStart: string
  suggestedStart: string
  suggestedEnd: string
}

export const AWARD_TYPES = [
  "ARTILHEIRO", "GARCOM", "PLAYMAKER", "PUSKAS", "BOLA_MURCHA",
  "MAIOR_VENCEDOR", "MAIS_PRESENTE", "REI_DA_PELADA",
] as const

export type AwardType = (typeof AWARD_TYPES)[number]

export const awardTypeLabel: Record<AwardType, string> = {
  ARTILHEIRO: "Artilheiro",
  GARCOM: "Garçom",
  PLAYMAKER: "Playmaker",
  PUSKAS: "Puskás",
  BOLA_MURCHA: "Bola Murcha",
  MAIOR_VENCEDOR: "Maior vencedor",
  MAIS_PRESENTE: "Mais presente",
  REI_DA_PELADA: "Rei da pelada",
}

export interface AwardSettings {
  enabledAwards: AwardType[]
}

export interface AwardWinner {
  userId: number
  username: string
  userImage: string | null
  count: number
  attendancePercentage?: number
}

export interface AwardCategory {
  type: AwardType
  name: string
  description: string
  topWinners: AwardWinner[]
}

export interface PeladaAwards {
  totalCategories: number
  totalAwardsDistributed: number
  categories: AwardCategory[]
}

export interface PlayerPeladaHistoryRow {
  dailyId: number
  date: string
  goals: number
  assists: number
  matchesPlayed: number
  wins: number
  wonSession: boolean
}

// mirrors PlayerPeladaHistoryDTO (rows newest first, at most `limit`)
export interface PlayerPeladaHistoryDTO {
  userId: number
  totalSessions: number
  rows: PlayerPeladaHistoryRow[]
}

export interface PeladaAttendanceRow {
  userId: number
  username: string
  userImage: string | null
  sessionsAttended: number
  // sessionsAttended / totalSessions (0–1), 0 when there are no sessions
  rate: number
  // the member's current type, not their type at each session of the period
  isMensalista: boolean
}

// mirrors PeladaAttendanceDTO (last 6 months, rows best rate first)
export interface PeladaSeason {
  id: number
  startsOn: string
  endsOn: string
}

export interface PeladaSeasonCatalog {
  defaultSeason: PeladaSeason | null
  interseason: boolean
  seasons: PeladaSeason[]
  hasMore: boolean
}

export interface PeladaAttendanceDTO {
  from: string | null
  to: string | null
  totalSessions: number
  rows: PeladaAttendanceRow[]
}

export interface PlayerPeladaStatsDTO {
  userId: number
  // the player's stars in this pelada
  stars: number
  goals: number
  assists: number
  matchesPlayed: number
  wins: number
  matchWins: number
  artilheiroWins: number
  garcomWins: number
  puskasWins: number
  bolaMurchaWins: number
}

export interface LancesSettings {
  autoPublish: boolean
  notifyMembers: boolean
}

export interface LancesCrop {
  x: number
  y: number
  zoom: number
}

export interface LancesCover extends LancesCrop {
  image: string
}

export interface LancesEdition {
  seasonId: number
  startsOn: string
  endsOn: string
  publishedAt: string | null
  title: string | null
  cover: LancesCover | null
}

export interface LancesEditionPage {
  editions: LancesEdition[]
  hasMore: boolean
}

export interface PeladaSeasonSummary extends LancesEdition {
  sessions: number
  matches: number
  goals: number
  goalRecords: MonthlySeasonRecord[]
  playerRecords: MonthlySeasonRecord[]
  awards: { type: AwardType; winners: LancesWinner[] }[]
}

export interface LancesWinner {
  userId: number | null
  username: string
  count: number
  attendancePercentage: number | null
  profileImage: string | null
  photo: LancesCover | null
  photoUnavailable: boolean
  playmaker?: { goals: number; assists: number }
}

interface MonthlySeasonRecord {
  month: string
  count: number
}
