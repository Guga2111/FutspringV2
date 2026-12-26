import { describe, it, expect } from "vitest"
import { ChampionIcon, UserRemove01Icon } from "@hugeicons/core-free-icons"
import type { NotificationResponse, NotificationType } from "@/types/notification"
import { notificationTypeCategory } from "@/types/notification"
import { mergeNotifications, notificationPlainText, notificationToast, notificationView, upsertNotification } from "./notifications"

function make(type: NotificationType, overrides: Partial<NotificationResponse> = {}): NotificationResponse {
  return {
    id: 1,
    invitationId: null,
    type,
    category: notificationTypeCategory[type],
    award: null,
    createdAt: "2026-10-28T12:00:00Z",
    readAt: null,
    pelada: { id: 10, name: "Pelada do Fut", image: null },
    // 2026-10-31 is a Saturday
    daily: { id: 100, date: "2026-10-31", time: "20:00" },
    actor: { id: 1, username: "Leal", image: null, position: null, isDeleted: false },
    team: null,
    validUntil: null,
    ...overrides,
  }
}

const noDaily = { daily: null }

// Text and link for every type: the Record fails the build when a type is missing, this checks the content
const cases: [NotificationType, Partial<NotificationResponse>, string, string | null][] = [
  ["DIARISTA_BUMPED", {}, "Você perdeu a vaga em Pelada do Fut (sáb, 31/10) para Leal", "/daily/100"],
  ["SESSION_CANCELED", {}, "A sessão de sáb, 31/10 da Pelada do Fut foi cancelada", "/daily/100"],
  ["ATTENDANCE_REMOVED_BY_ADMIN", {}, "Leal removeu sua presença na sessão de sáb, 31/10", "/daily/100"],
  ["ATTENDANCE_CONFIRMED_BY_ADMIN", {}, "Leal confirmou sua presença na sessão de sáb, 31/10", "/daily/100"],
  ["SESSION_REMINDER", { actor: null }, "Sessão de sáb, 31/10 às 20:00 na Pelada do Fut e você ainda não confirmou", "/daily/100"],
  ["SESSION_CREATED", {}, "Nova sessão na Pelada do Fut: sáb, 31/10 às 20:00", "/daily/100"],
  ["DIARISTA_WINDOW_OPEN", { actor: null }, "As confirmações abriram na Pelada do Fut: sáb, 31/10 às 20:00", "/daily/100"],
  ["TEAMS_SORTED", { team: { name: "Time Azul", color: "blue" } }, "Times definidos para sáb, 31/10: você está no Time Azul", "/daily/100"],
  ["SESSION_FINISHED", {}, "Sessão de sáb, 31/10 da Pelada do Fut finalizada: veja o resultado", "/daily/100"],
  ["PELADA_INVITATION", { ...noDaily, invitationId: 42 }, "Leal convidou você para a Pelada do Fut", "/invitations/42"],
  ["MEMBER_JOINED", noDaily, "Leal entrou na Pelada do Fut", "/pelada/10"],
  ["ADDED_TO_PELADA", noDaily, "Leal adicionou você à Pelada do Fut", "/pelada/10"],
  ["REMOVED_FROM_PELADA", noDaily, "Você foi removido da Pelada do Fut", null],
  ["ADMIN_GRANTED", noDaily, "Você agora é admin da Pelada do Fut", "/pelada/10"],
  ["ADMIN_REVOKED", noDaily, "Você não é mais admin da Pelada do Fut", "/pelada/10"],
  ["MENSALISTA_GRANTED", noDaily, "Você agora é mensalista da Pelada do Fut: confirme a qualquer momento", "/pelada/10"],
  ["MENSALISTA_REVOKED", noDaily, "Você agora é diarista da Pelada do Fut", "/pelada/10"],
  ["PELADA_TRANSFERRED", noDaily, "Leal transferiu a Pelada do Fut para você", "/pelada/10"],
  ["AWARD_WON", { award: "ARTILHEIRO", actor: null }, "Você foi o Artilheiro de sáb, 31/10 🏆", "/daily/100"],
  ["LANCES_PUBLISHED", { ...noDaily, actor: null, seasonId: 42 }, "Nova edição do Lances da Pelada do Fut", "/pelada/10/lances/42"],
  // the paid period ends 07/12/2026 23:59:59 in São Paulo; it locks 7 days later
  ["SUBSCRIPTION_ENDING", { ...noDaily, actor: null, validUntil: "2026-12-08T02:59:59Z" }, "O plano da Pelada do Fut vence em 07/12", "/pelada/10/assinatura"],
  ["SUBSCRIPTION_PAST_DUE", { ...noDaily, actor: null, validUntil: "2026-12-08T02:59:59Z" }, "Pagamento pendente: a Pelada do Fut trava em 14/12", "/pelada/10/assinatura"],
  ["SUBSCRIPTION_PIX_CLAIMED", noDaily, "Leal informou o Pix da Pelada do Fut", "/admin/peladas/10"],
]

describe("notificationView", () => {
  it("covers every type", () => {
    expect(new Set(cases.map(([type]) => type))).toEqual(new Set(Object.keys(notificationTypeCategory)))
  })

  it.each(cases)("%s", (type, overrides, text, href) => {
    const n = make(type, overrides)
    const view = notificationView(n)
    expect(notificationPlainText(n)).toBe(text)
    expect(view.href).toBe(href)
    expect(view.icon).toBeTruthy()
  })

  it("puts names in bold", () => {
    const { parts, icon } = notificationView(make("DIARISTA_BUMPED"))
    expect(parts.filter((p) => p.bold).map((p) => p.text)).toEqual(["Pelada do Fut", "Leal"])
    expect(icon).toBe(UserRemove01Icon)
  })

  it("names each award", () => {
    expect(notificationPlainText(make("AWARD_WON", { award: "WILTBALL" }))).toBe("Você levou a Bola Murcha de sáb, 31/10")
    expect(notificationPlainText(make("AWARD_WON", { award: "PUSKAS" }))).toBe("Você ganhou o Puskás de sáb, 31/10 🏆")
    expect(notificationPlainText(make("AWARD_WON", { award: "GARCOM" }))).toBe("Você foi o Garçom de sáb, 31/10 🏆")
    expect(notificationView(make("AWARD_WON", { award: "GARCOM" })).icon).toBe(ChampionIcon)
  })

  it("falls back when the actor is gone or the team is unknown", () => {
    expect(notificationPlainText(make("ATTENDANCE_REMOVED_BY_ADMIN", { actor: null }))).toBe(
      "Um admin removeu sua presença na sessão de sáb, 31/10",
    )
    expect(notificationPlainText(make("TEAMS_SORTED"))).toBe("Times definidos para sáb, 31/10 na Pelada do Fut")
    expect(notificationPlainText(make("ADDED_TO_PELADA", { actor: null, daily: null }))).toBe("Você entrou na Pelada do Fut")
  })
})

describe("mergeNotifications", () => {
  it("appends a page without repeating ids", () => {
    const a = make("SESSION_CREATED", { id: 1 })
    const b = make("SESSION_CREATED", { id: 2 })
    const c = make("SESSION_CREATED", { id: 3 })
    expect(mergeNotifications([a, b], [b, c]).map((n) => n.id)).toEqual([1, 2, 3])
  })
})

describe("upsertNotification", () => {
  it("puts a new notification on top", () => {
    const a = make("SESSION_CREATED", { id: 1 })
    const b = make("SESSION_CREATED", { id: 2 })
    expect(upsertNotification([a], b).map((n) => n.id)).toEqual([2, 1])
  })

  it("replaces a collapsed notification and moves it to the top, without duplicating it", () => {
    const a = make("SESSION_CREATED", { id: 1 })
    const old = make("TEAMS_SORTED", { id: 2, readAt: null, createdAt: "2026-10-27T12:00:00Z" })
    const collapsed = make("TEAMS_SORTED", { id: 2, readAt: null, createdAt: "2026-10-28T12:00:00Z" })
    const result = upsertNotification([a, old], collapsed)
    expect(result.map((n) => n.id)).toEqual([2, 1])
    expect(result[0].createdAt).toBe("2026-10-28T12:00:00Z")
  })
})

describe("notificationToast", () => {
  it("toasts only losing or not having a spot", () => {
    const toasted = (Object.keys(notificationToast) as NotificationType[]).filter((type) => notificationToast[type])
    expect(toasted.sort()).toEqual(
      ["ATTENDANCE_REMOVED_BY_ADMIN", "DIARISTA_BUMPED", "SESSION_CANCELED", "SESSION_REMINDER"],
    )
  })
})
