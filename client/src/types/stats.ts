import type { PlayerIdentity } from "@/types/user"

export interface StatsDTO {
  userId: number
  username: string
  goals: number
  assists: number
  matchesPlayed: number
  wins: number
  sessionsPlayed: number
  matchWins: number
  wiltballWins: number
  artilheiroWins: number
  garcomWins: number
  puskasDates: string[]
}

export interface TimelinePoint {
  date: string
  goals: number
  assists: number
  wins: number
  matchesPlayed: number
}

export interface UserStatsTimelineDTO {
  points: TimelinePoint[]
}

export interface MatchHistoryRow {
  dailyId: number
  date: string
  peladaId: number
  peladaName: string
  goals: number
  assists: number
  matchesPlayed: number
  wins: number
  result: string
}

export interface UserMatchHistoryDTO {
  rows: MatchHistoryRow[]
}

export interface HomeSessionPoint {
  id: number
  date: string
  goals: number
  assists: number
}

export interface HomeLastSession extends HomeSessionPoint {
  peladaName: string
  championImage: string | null
  wonSession: boolean
  wins: number
  matchesPlayed: number
  awards: Record<"artilheiro" | "garcom" | "puskas" | "bolaMurcha", PlayerIdentity[]>
}

export interface HomeSessions {
  recent: HomeSessionPoint[]
  last: HomeLastSession | null
}
