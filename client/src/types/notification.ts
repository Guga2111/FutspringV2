import type { PublicUser } from "@/types/user"

// mirrors the backend NotificationType enum
export type NotificationType =
  | "DIARISTA_BUMPED"
  | "SESSION_CANCELED"
  | "ATTENDANCE_REMOVED_BY_ADMIN"
  | "ATTENDANCE_CONFIRMED_BY_ADMIN"
  | "SESSION_REMINDER"
  | "SESSION_CREATED"
  | "DIARISTA_WINDOW_OPEN"
  | "TEAMS_SORTED"
  | "SESSION_FINISHED"
  | "PELADA_INVITATION"
  | "MEMBER_JOINED"
  | "ADDED_TO_PELADA"
  | "REMOVED_FROM_PELADA"
  | "ADMIN_GRANTED"
  | "ADMIN_REVOKED"
  | "MENSALISTA_GRANTED"
  | "MENSALISTA_REVOKED"
  | "PELADA_TRANSFERRED"
  | "AWARD_WON"
  | "LANCES_PUBLISHED"
  | "SUBSCRIPTION_ENDING"
  | "SUBSCRIPTION_PAST_DUE"
  | "SUBSCRIPTION_PIX_CLAIMED"

// mirrors NotificationCategory (drives the e-mail and push preferences)
export type NotificationCategory = "SESSION" | "ATTENDANCE" | "MEMBERSHIP" | "AWARDS" | "BILLING"

// mirrors NotificationAward
export type NotificationAward = "PUSKAS" | "WILTBALL" | "ARTILHEIRO" | "GARCOM"

export const notificationCategoryLabel: Record<NotificationCategory, string> = {
  ATTENDANCE: "Presença",
  SESSION: "Sessões",
  MEMBERSHIP: "Membros",
  AWARDS: "Prêmios",
  BILLING: "Assinatura",
}

// rows of the notification preferences card, in this order
export const notificationPreferenceText: Record<NotificationCategory, { label: string; description: string }> = {
  ATTENDANCE: { label: "Presença e vaga", description: "Perdeu a vaga, sessão cancelada, lembrete de confirmação" },
  SESSION: { label: "Sessões", description: "Nova sessão, confirmações abertas, sessão finalizada" },
  MEMBERSHIP: { label: "Membros", description: "Convites, remoções, mudanças de admin e mensalista" },
  AWARDS: { label: "Prêmios", description: "Artilheiro, Garçom, Puskás, Bola Murcha" },
  BILLING: { label: "Assinatura", description: "Plano vencendo, pagamento pendente, Pix informado" },
}

export const NOTIFICATION_CATEGORIES = Object.keys(notificationPreferenceText) as NotificationCategory[]

// where a category's notifications go besides the bell (in-app is always on)
export type NotificationChannel = "push" | "email"

// mirrors NotificationPreferenceDTO: GET always returns the four categories with both channels and the defaults applied
export interface NotificationPreference {
  category: NotificationCategory
  emailEnabled: boolean
  pushEnabled: boolean
}

// same mapping as NotificationType.category() in the backend
export const notificationTypeCategory: Record<NotificationType, NotificationCategory> = {
  DIARISTA_BUMPED: "ATTENDANCE",
  SESSION_CANCELED: "ATTENDANCE",
  ATTENDANCE_REMOVED_BY_ADMIN: "ATTENDANCE",
  ATTENDANCE_CONFIRMED_BY_ADMIN: "ATTENDANCE",
  SESSION_REMINDER: "ATTENDANCE",
  SESSION_CREATED: "SESSION",
  DIARISTA_WINDOW_OPEN: "SESSION",
  TEAMS_SORTED: "SESSION",
  SESSION_FINISHED: "SESSION",
  PELADA_INVITATION: "MEMBERSHIP",
  MEMBER_JOINED: "MEMBERSHIP",
  ADDED_TO_PELADA: "MEMBERSHIP",
  REMOVED_FROM_PELADA: "MEMBERSHIP",
  ADMIN_GRANTED: "MEMBERSHIP",
  ADMIN_REVOKED: "MEMBERSHIP",
  MENSALISTA_GRANTED: "MEMBERSHIP",
  MENSALISTA_REVOKED: "MEMBERSHIP",
  PELADA_TRANSFERRED: "MEMBERSHIP",
  AWARD_WON: "AWARDS",
  LANCES_PUBLISHED: "AWARDS",
  SUBSCRIPTION_ENDING: "BILLING",
  SUBSCRIPTION_PAST_DUE: "BILLING",
  SUBSCRIPTION_PIX_CLAIMED: "BILLING",
}

// mirrors NotificationDTO: references only, the text is rendered by utils/notifications
export interface NotificationResponse {
  id: number
  invitationId: number | null
  seasonId?: number
  type: NotificationType
  category: NotificationCategory
  award: NotificationAward | null
  // ISO instants; readAt null = unread
  createdAt: string
  readAt: string | null
  pelada: { id: number; name: string; image: string | null } | null
  // date "yyyy-MM-dd", time "HH:mm"
  daily: { id: number; date: string; time: string } | null
  actor: PublicUser | null
  // only on TEAMS_SORTED: the recipient's team in that session
  team: { name: string; color: string | null } | null
  // only on SUBSCRIPTION_ENDING / SUBSCRIPTION_PAST_DUE: the subscription's validity the notice was about (ISO instant)
  validUntil: string | null
}

// mirrors NotificationPushDTO: a frame on /user/queue/notifications, with the recipient's unread count after it
export interface NotificationPush {
  notification: NotificationResponse
  unreadCount: number
}

export interface UnreadCountResponse {
  count: number
}
