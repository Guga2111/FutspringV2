import { expect, test, type Locator, type Page } from "@playwright/test"
import type { LancesSettings, PeladaAwards } from "../src/types/pelada"
import type { LancesHighlightPhotoValues } from "../src/schemas/pelada"
import type { MessageDTO } from "../src/types/chat"
import { mockApi, login, type PushState } from "./mockApi"
import { lancesEditions, lancesSettings, lancesSummary, CONFIRMED_ID, FINISHED_ID, LIVE_ID, NOW, PELADA_ID, dailies, myPeladas, notifications, SCHEDULED_ID, pendingDeletionBlockers, financeDetail, financeMemberDetail, financeMemberOverview, financeOverview, pastDueSubscription, peladaDetail, platformPelada, peladaInvitationsPending, readOnlySubscription, scheduledDaily } from "./fixtures"

const PELADA = `/pelada/${PELADA_ID}`

// ready: what shows that the lazy page chunk rendered (default: a heading)
// mask: elements painted over in the shot
const pages: { name: string; path: string; auth?: boolean; ready?: string; mask?: string }[] = [
  // the rotated photo prints: a photo resampled under a rotation differs by a few hundred scattered
  // pixels between arm64 (local) and amd64 (CI); their frames stay in the shot
  { name: "landing", path: "/", auth: false, ready: "h1", mask: '[aria-labelledby="campeoes-title"] figure[data-champion-print] img' },
  { name: "auth", path: "/auth", auth: false, ready: "form" },
  { name: "auth-register", path: "/auth?tab=register", auth: false, ready: "form" },
  { name: "join-link", path: "/join/Mw.8f3a9c2e7b1d4f60a5c8e2b7d9f1a3c5", auth: false },
  { name: "not-found", path: "/pagina-que-nao-existe", auth: false },
  { name: "terms", path: "/termos", auth: false, ready: "h1" },
  { name: "privacy", path: "/privacidade", auth: false, ready: "h1" },
  // the desktop context: a QR Code to open the page on the phone
  { name: "install", path: "/instalar", auth: false, ready: "h1" },
  { name: "home", path: "/home" },
  // the tabs Peladas and Avisos of the mobile shell (they work at any width)
  { name: "peladas", path: "/peladas" },
  { name: "notifications", path: "/notificacoes" },
  { name: "pelada-overview", path: PELADA },
  { name: "pelada-members", path: `${PELADA}/membros` },
  { name: "pelada-sessions", path: `${PELADA}/sessoes` },
  { name: "pelada-ranking", path: `${PELADA}/ranking` },
  { name: "pelada-awards", path: `${PELADA}/premios` },
  { name: "pelada-finance", path: `${PELADA}/financeiro` },
  { name: "lances-editions", path: `${PELADA}/lances`, ready: "h1" },
  { name: "lances-preview", path: `${PELADA}/lances/2`, ready: "h1" },
  { name: "pelada-settings", path: `${PELADA}/settings` },
  { name: "pelada-invitations", path: `${PELADA}/convites` },
  { name: "pelada-subscription", path: `${PELADA}/assinatura` },
  { name: "daily-scheduled", path: `/daily/${SCHEDULED_ID}` },
  { name: "daily-confirmed", path: `/daily/${CONFIRMED_ID}` },
  { name: "daily-live", path: `/daily/${LIVE_ID}` },
  { name: "daily-finished", path: `/daily/${FINISHED_ID}` },
  { name: "profile", path: "/profile/1" },
  { name: "profile-history", path: "/profile/1?aba=historico" },
  { name: "profile-peladas", path: "/profile/1?aba=peladas" },
  { name: "account-settings", path: "/settings" },
  { name: "invitation", path: "/invitations/900" },
  // the platform admin's panel
  { name: "admin-overview", path: "/admin" },
  { name: "admin-peladas", path: "/admin/peladas" },
  { name: "admin-pelada", path: "/admin/peladas/13" },
  { name: "admin-payments", path: "/admin/pagamentos" },
  { name: "admin-users", path: "/admin/usuarios" },
]

// Loading a lazy page chunk is not what a test asserts, and under parallel workers (or the emulated amd64
// image) it can take longer than expect's 5 s default
const READY_TIMEOUT = 20_000

// setup: extra routes registered after mockApi's, so they answer first
async function open(page: Page, path: string, auth = true, ready = "h1, h2", setup?: (page: Page) => Promise<unknown>): Promise<string[]> {
  await page.clock.setFixedTime(NOW)
  const unmatched = await mockApi(page)
  await setup?.(page)
  if (auth) await login(page)
  await page.goto(path)
  await expect(page.locator(ready).first()).toBeVisible({ timeout: READY_TIMEOUT })
  await settle(page)
  return unmatched
}

// data loaded (no request in flight, no Skeleton left), fonts and images ready and no hover
// state. A full-page shot doesn't scroll, so lazy images below the fold are loaded first
async function settle(page: Page) {
  await page.mouse.move(0, 0)
  await page.waitForLoadState("networkidle")
  await expect(page.locator(".animate-pulse")).toHaveCount(0)
  await page.evaluate(async () => {
    const scroller = (matchMedia("(min-width: 768px)").matches && document.querySelector<HTMLElement>("[data-app-scroll]")) || document.scrollingElement
    if (!scroller) return
    const scroll = scroller.scrollTop
    for (let y = 0; y < scroller.scrollHeight; y += scroller.clientHeight) {
      scroller.scrollTop = y
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    }
    scroller.scrollTop = scroll
  })
  await page.waitForLoadState("networkidle")
  await page.evaluate(async () => {
    const images = Array.from(document.images)
    for (const image of images) {
      image.loading = "eager"
      // Full-page capture can rasterize offscreen images after decode() resolves.
      // Ask Chromium to paint them with the rest of the frame.
      if (image.decoding === "async") image.decoding = "sync"
    }
    await Promise.all(images.map((image) => image.decode().catch(() => undefined)))
    await document.fonts.ready
  })
}

// Centered dialogs sit on fractional pixels, so their text antialiasing varies a little between
// runs; a token change still alters nearly every pixel
// (the config's absolute maxDiffPixels is lifted here, the ratio is the limit)
const DIALOG_SHOT = { maxDiffPixelRatio: 0.04, maxDiffPixels: Number.MAX_SAFE_INTEGER }

async function shot(page: Page, name: string, mask?: string) {
  const options = { fullPage: true, mask: mask ? [page.locator(mask)] : [] }
  const viewport = page.viewportSize()
  const scroller = page.locator("[data-app-scroll]")
  if (viewport && test.info().project.name.startsWith("desktop") && await scroller.count()) {
    const { overflow, scrollTop } = await scroller.evaluate((element) => ({
      overflow: element.scrollHeight - element.clientHeight,
      scrollTop: element.scrollTop,
    }))
    if (overflow > 0) {
      // Playwright expands the document for a full-page shot. The desktop frame scrolls inside it.
      try {
        await page.setViewportSize({ ...viewport, height: viewport.height + overflow })
        await expect.poll(() => scroller.evaluate((element) => element.scrollHeight - element.clientHeight),
          { message: "the desktop frame fits its entire content" }).toBe(0)
        await expect(page).toHaveScreenshot(name, options)
      } finally {
        await page.setViewportSize(viewport)
        await scroller.evaluate((element, top) => { element.scrollTop = top }, scrollTop)
      }
      return
    }
  }
  await expect(page).toHaveScreenshot(name, options)
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, "horizontal scroll").toBeLessThanOrEqual(0)
}

test("document language is pt-BR", async ({ page }) => {
  await open(page, "/auth", false, "form")
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR")
})

for (const { name, path, auth, ready, mask } of pages) {
  test(`page ${name}`, async ({ page }) => {
    const unmatched = await open(page, path, auth, ready)
    await expectNoHorizontalScroll(page)
    await shot(page, `${name}.png`, mask)
    expect(unmatched, "requests without a fixture").toEqual([])
  })
}

// /instalar shows the steps of the platform detected from the user agent
const USER_AGENTS = {
  ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 14; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  "in-app":
    "Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.81 Mobile Safari/537.36 WhatsApp/2.24",
}

for (const [context, userAgent] of Object.entries(USER_AGENTS)) {
  test.describe(`install steps ${context}`, () => {
    test.use({ userAgent })

    test(`page install-${context}`, async ({ page }) => {
      const unmatched = await open(page, "/instalar", false, "h1")
      await expectNoHorizontalScroll(page)
      await shot(page, `install-${context}.png`)
      expect(unmatched, "requests without a fixture").toEqual([])
    })
  })
}

// On a phone's browser, Home offers the install (the default user agent is a desktop, so the card is hidden there)
test("home ticket stays in place when attendance changes and the trophy expands on focus", async ({ page }) => {
  let confirmed = false
  const unmatched = await open(page, "/home", true, "h1", async (p) => {
    await p.route(/\/api\/v1\/dailies\/\d+\/confirm$/, async (route) => {
      confirmed = route.request().method() === "POST"
      await route.fulfill({ json: { confirmedPlayerCount: confirmed ? 8 : 7, isConfirmed: confirmed } })
    })
    await p.route("**/api/v1/peladas/my", (route) => route.fulfill({
      json: myPeladas.map((pelada) => ({
        ...pelada,
        nextDaily: pelada.nextDaily && { ...pelada.nextDaily, confirmedCount: confirmed ? 8 : 7, isConfirmed: confirmed },
      })),
    }))
  })
  const ticket = page.getByRole("region", { name: "Próxima sessão" })
  const confirm = ticket.getByRole("button", { name: "Confirmar presença", exact: true })
  const withdraw = ticket.getByRole("button", { name: "Desistir", exact: true })
  await confirm.scrollIntoViewIfNeeded()
  const actionSize = () => ticket.getByRole("button").evaluate((el) => ({
    height: el.clientHeight,
    offset: el.getBoundingClientRect().top - el.closest("[aria-labelledby]")!.getBoundingClientRect().top,
  }))
  const before = await actionSize()
  await confirm.click()
  await expect(ticket.getByText("Você vai")).toBeVisible()
  await expect(withdraw).toBeEnabled()
  expect(await actionSize()).toEqual(before)
  expect(before.height).toBe(40)
  await withdraw.click()
  await expect(confirm).toBeEnabled()
  expect(await actionSize()).toEqual(before)

  const trophy = page.getByRole("img", { name: "Seu time foi campeão" })
  const size = () => trophy.evaluate((el) => el.getBoundingClientRect().width)
  expect(await size()).toBe(32)
  await trophy.hover()
  await expect.poll(size).toBeGreaterThan(32)
  await page.mouse.move(0, 0)
  await expect.poll(size).toBe(32)
  await trophy.focus()
  await page.keyboard.press("Tab")
  await page.keyboard.press("Shift+Tab")
  await expect(trophy).toBeFocused()
  await expect.poll(size).toBeGreaterThan(32)
  await expectNoHorizontalScroll(page)
  expect(unmatched).toEqual([])
})

test("home shows and edits a season renewal for its admin", async ({ page }) => {
  let renewal = {
    seasonId: 10, revision: 0, confirmed: false,
    startsOn: "2027-01-01", endsOn: "2027-10-29",
    earliestStart: "2026-11-04", suggestedStart: "2027-01-01", suggestedEnd: "2027-10-29",
  }
  let saved: unknown
  const unmatched = await open(page, "/home", true, "h1", async (p) => {
    await p.route("**/api/v1/peladas/my", async (route) => route.fulfill({
      json: myPeladas.map((pelada) => ({
        ...pelada,
        isAdmin: pelada.id === PELADA_ID,
        seasonRenewal: renewal,
      })),
    }))
    await p.route(`**/api/v1/peladas/${PELADA_ID}/season-renewal`, async (route) => {
      saved = route.request().postDataJSON()
      renewal = { ...renewal, ...route.request().postDataJSON(), seasonId: 11, confirmed: true }
      await route.fulfill({ json: renewal })
    })
  })

  const notice = page.getByRole("region", { name: "Próxima temporada · Pelada do Fut" })
  await expect(page.getByRole("region", { name: /Próxima temporada/ })).toHaveCount(1)
  await expect(notice).toHaveScreenshot("home-season-renewal.png")
  const edit = notice.getByRole("button", { name: "Alterar datas" })
  await edit.focus()
  await edit.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Próxima temporada" })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveScreenshot("dialog-season-renewal.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(edit).toBeFocused()

  await edit.click()
  await dialog.getByRole("button", { name: "Próximo mês" }).click()
  await expect(dialog.getByText("fevereiro 2027", { exact: true })).toBeVisible()
  await dialog.getByRole("button", { name: "Mês anterior" }).click()
  await dialog.getByRole("button", { name: /\b3 de janeiro de 2027/ }).click()
  await dialog.getByRole("button", { name: /Fim/ }).click()
  await dialog.getByRole("button", { name: /30 de outubro de 2027/ }).click()
  await dialog.getByRole("button", { name: "Confirmar datas" }).click()
  await expect(dialog).toHaveCount(0)
  expect(saved).toEqual({ seasonId: 10, revision: 0, startsOn: "2027-01-03", endsOn: "2027-10-30" })
  const confirmed = page.getByRole("region", { name: "Período confirmado · Pelada do Fut" })
  await expect(confirmed.getByRole("button", { name: "Confirmar datas" })).toHaveCount(0)
  await expect(confirmed.getByText("03/01/2027 a 30/10/2027")).toBeVisible()
  await expect(confirmed).toHaveScreenshot("home-season-confirmed.png")
  expect(unmatched).toEqual([])
})

test("home Lances banners, history and notice open the matching editions", async ({ page }) => {
  test.setTimeout(120_000)
  const older = lancesEditions.editions[1]
  const draft = { ...lancesEditions.editions[0], title: "Quinta é sagrada.", cover: older.cover }
  const renewal = {
    seasonId: 10, revision: 0, confirmed: false, startsOn: "2027-01-01", endsOn: "2027-10-29",
    earliestStart: "2026-11-04", suggestedStart: "2027-01-01", suggestedEnd: "2027-10-29",
  }
  let showEditions = true
  const unmatched = await open(page, "/home", true, "h1", async (p) => {
    await p.route("**/api/v1/peladas/my", (route) => route.fulfill({
      json: showEditions ? [
        { ...myPeladas[0], lancesEdition: draft, seasonRenewal: renewal },
        { ...myPeladas[1], lancesEdition: { ...older, title: null, cover: null } },
      ] : myPeladas,
    }))
    await p.route(new RegExp(`/api/v1/peladas/${PELADA_ID}/lances(?:\\?.*)?$`), (route) =>
      route.fulfill({ json: { editions: [draft, older], hasMore: false } }))
    await p.route(`**/api/v1/peladas/${PELADA_ID}/seasons/${draft.seasonId}/summary`, (route) =>
      route.fulfill({ json: { ...lancesSummary, ...draft } }))
    await p.route(`**/api/v1/peladas/${PELADA_ID}/seasons/${older.seasonId}/summary`, (route) =>
      route.fulfill({ json: { ...lancesSummary, ...older } }))
    await p.route(/\/api\/v1\/notifications(?:\?.*)?$/, (route) => route.fulfill({
      json: [{ ...notifications[0], type: "LANCES_PUBLISHED", category: "AWARDS", daily: null, seasonId: older.seasonId }],
    }))
    await p.route("**/api/v1/notifications/1/read", (route) => route.fulfill({ status: 204 }))
  })

  const banner = page.getByRole("region", { name: "Lances · Pelada do Fut" })
  const fallback = page.getByRole("region", { name: "Lances · Fut de Domingo" })
  await expect(page.getByRole("region", { name: "Próxima temporada · Pelada do Fut" })).toBeVisible()
  await expect(banner.getByRole("heading", { name: draft.title })).toBeVisible()
  await expect(banner.locator("img")).toHaveCSS("object-position", "55% 65%")
  await expect(fallback.getByRole("heading", { name: "Temporada 2024" })).toBeVisible()
  await expect(fallback.locator("img")).toHaveCount(0)
  await expect(fallback.getByRole("link", { name: /Reviver/ })).toHaveAttribute("href", "/pelada/2/lances/1")
  await expectNoHorizontalScroll(page)
  await shot(page, "home-lances-renewal.png")

  const preview = banner.getByRole("link", { name: /Ver prévia/ })
  await preview.focus()
  await expect(preview).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(new RegExp(`${PELADA}/lances/${draft.seasonId}$`))
  await expect(page.getByRole("heading", { name: draft.title })).toBeVisible({ timeout: READY_TIMEOUT })
  await expect(page.getByText("Prévia para admins")).toBeVisible({ timeout: READY_TIMEOUT })

  await page.goBack()
  await banner.getByRole("link", { name: /Ver histórico do Lances/ }).click()
  await expect(page).toHaveURL(new RegExp(`${PELADA}/lances$`))
  await page.getByRole("link", { name: "Reviver" }).click()
  await expect(page).toHaveURL(new RegExp(`${PELADA}/lances/${older.seasonId}$`))
  await expect(page.getByRole("heading", { name: older.title! })).toBeVisible({ timeout: READY_TIMEOUT })

  await page.goto("/notificacoes")
  const read = page.waitForResponse("**/api/v1/notifications/1/read")
  await page.getByText(/Nova edição do Lances da/).click()
  expect((await read).status()).toBe(204)
  await expect(page).toHaveURL(new RegExp(`${PELADA}/lances/${older.seasonId}$`))
  await expect(page.getByRole("heading", { name: older.title! })).toBeVisible({ timeout: READY_TIMEOUT })

  showEditions = false
  await page.goto("/home")
  await expect(page.getByRole("heading", { name: "Minhas peladas" })).toBeVisible()
  await expect(page.getByRole("region", { name: /Lances ·/ })).toHaveCount(0)
  await expectNoHorizontalScroll(page)
  expect(unmatched).toEqual([])
})

test.describe("home on an iPhone", () => {
  test.use({ userAgent: USER_AGENTS.ios })

  test("home install card", async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "the card is for phones")
    await open(page, "/home")
    const card = page.getByRole("region", { name: "Instalar o app" })
    await expect(card).toBeVisible()
    await expect(card).toHaveScreenshot("home-install-card.png")
  })
})

const chatMessages: MessageDTO[] = [
  { id: 1, sender: { id: 2, username: "Bruno", image: null, isDeleted: false }, content: "Quem leva a bola amanhã?", sentAt: "2026-11-04T17:42:00Z" },
  { id: 2, sender: { id: 1, username: "Leal", image: null, isDeleted: false }, content: "Eu levo. Até amanhã!", sentAt: "2026-11-04T17:50:00Z" },
]
const mockChatHistory = (page: Page) =>
  page.route(/\/peladas\/\d+\/messages(?:\?|$)/, (route) => route.fulfill({ json: chatMessages }))

// The mocked realtime connection is offline; wait for the error after retries before taking the shot.
test("page pelada-chat", async ({ page }) => {
  const unmatched = await open(page, `${PELADA}/chat`, true, "form", mockChatHistory)
  await expect(page.getByText("Sem conexão com o chat")).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText(chatMessages[1].content)).toBeVisible()
  await expectNoHorizontalScroll(page)
  await shot(page, "pelada-chat.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("pelada-chat popover", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "the popover lives from md")
  const unmatched = await open(page, PELADA, true, "h1", mockChatHistory)
  const trigger = page.getByRole("button", { name: "Abrir chat" })
  await trigger.click()
  const popover = page.getByRole("dialog", { name: "Chat da pelada" })
  await expect(popover.getByText("Sem conexão com o chat")).toBeVisible({ timeout: 30_000 })
  await expect(popover.getByText(chatMessages[1].content)).toBeVisible()
  await expect(popover).toHaveScreenshot("pelada-chat-popover.png")
  await page.keyboard.press("Escape")
  await expect(popover).not.toBeVisible()
  await expect(trigger).toBeFocused()
  expect(unmatched, "requests without a fixture").toEqual([])
})

// The "+" of the mobile tabs: an admin and responsável sees what their pelada allows, a plain player only Criar pelada
for (const role of ["admin", "player"] as const) {
  test(`create menu ${role}`, async ({ page }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "the bottom tabs live below md")
    await open(page, "/home", true, "h1, h2", (page) =>
      role === "player"
        ? page.route(/\/api\/v1\/peladas\/my$/, (route) =>
            route.fulfill({ json: myPeladas.map((p) => ({ ...p, isAdmin: false, isFinanceManager: false })) }),
          )
        : Promise.resolve(),
    )
    await page.getByRole("button", { name: "Criar", exact: true }).click()
    const menu = page.getByRole("dialog", { name: "Criar" })
    await expect(menu).toBeVisible()
    await settle(page)
    await expect(menu).toHaveScreenshot(`create-menu-${role}.png`, DIALOG_SHOT)
  })
}

// Collapsed sidebar: icons, the logo toggle, the add action and avatars share the 48 px rail’s axis.
test("sidebar collapsed", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "the sidebar lives from md")
  await page.addInitScript(() => localStorage.setItem("sidebar_open", "false"))
  await open(page, PELADA)
  const sidebar = page.locator('[data-sidebar="sidebar"]')
  const rail = await sidebar.boundingBox()
  expect(rail?.width).toBe(48)
  const tiles = sidebar.locator('[data-sidebar="header"] button, [data-sidebar="menu-button"], [aria-label="Nova pelada"]')
  await expect(tiles).toHaveCount(myPeladas.length + 3)
  for (const box of await tiles.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
    expect(box.x + box.width / 2).toBe((rail?.x ?? 0) + 24)
    expect(box.width).toBe(box.height)
  }
  await expect(sidebar).toHaveScreenshot("sidebar-collapsed.png")
})

test("shell: invitations open, close with Escape and use the existing decline action", async ({ page }) => {
  let declined = false
  const unmatched = await open(page, "/home", true, "h1, h2", async (p) => {
    await p.route(/\/api\/v1\/invitations\/900\/decline$/, async (route) => {
      expect(route.request().method()).toBe("POST")
      declined = true
      await route.fulfill({ status: 204 })
    })
    await p.route(/\/api\/v1\/invitations(?:\?|$)/, async (route) => {
      if (declined) await route.fulfill({ json: [] })
      else await route.fallback()
    })
  })
  const trigger = page.getByRole("button", { name: "Convites, 1 pendente" })
  const dialog = page.getByRole("dialog", { name: "Convites" })
  await trigger.focus()
  await page.keyboard.press("Enter")
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole("link", { name: "Ver detalhes do convite para Racha da Firma" })).toHaveAttribute("href", "/invitations/900")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await trigger.click()
  await dialog.getByRole("button", { name: "Recusar", exact: true }).click()
  await expect(dialog.getByText("Nenhum convite pendente")).toBeVisible()
  await expect(page.getByRole("button", { name: "Convites", exact: true })).toBeVisible()
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("shell: accepting an invitation opens the pelada returned by the API", async ({ page }) => {
  const unmatched = await open(page, "/home", true, "h1, h2", (p) =>
    p.route(/\/api\/v1\/invitations\/900\/accept$/, async (route) => {
      expect(route.request().method()).toBe("POST")
      await route.fulfill({ json: { peladaId: PELADA_ID } })
    }),
  )
  await page.getByRole("button", { name: "Convites, 1 pendente" }).click()
  const dialog = page.getByRole("dialog", { name: "Convites" })
  await dialog.getByRole("button", { name: "Aceitar", exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`${PELADA}$`))
  await expect(dialog).toBeHidden()
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("shell: desktop keeps the frame while settings hashes and route changes scroll their intended surface", async ({ page }) => {
  await open(page, "/settings#notificacoes", true, "#notificacoes")
  const card = page.locator("#notificacoes")
  const scroll = page.locator("[data-app-scroll]")
  const desktop = page.viewportSize()?.width === 1280
  await expect.poll(async () => desktop ? scroll.evaluate((el) => el.scrollTop) : page.evaluate(() => scrollY)).toBeGreaterThan(8)
  if (desktop) {
    expect(await page.evaluate(() => scrollY)).toBe(0)
    const header = page.locator(".desktop-app-header")
    await expect(header).toHaveAttribute("data-scrolled", "")
    expect((await card.boundingBox())?.y).toBeGreaterThanOrEqual(68)
    const scrollTop = await scroll.evaluate((el) => el.scrollTop)
    await header.getByRole("button", { name: /^Convites/ }).focus()
    expect(await scroll.evaluate((el) => el.scrollTop)).toBe(scrollTop)
  }
  await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: "Início" }).click()
  await expect(page).toHaveURL(/\/home$/)
  await expect.poll(async () => desktop ? scroll.evaluate((el) => el.scrollTop) : page.evaluate(() => scrollY)).toBe(0)
})

test("shell: area links fit at the desktop breakpoint", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "this check exercises the md layout")
  await page.setViewportSize({ width: 768, height: 800 })
  await open(page, `${PELADA}/ranking`)
  const header = page.locator(".desktop-app-header")
  const areas = header.getByRole("navigation", { name: "Áreas da pelada" })
  await expect(areas.getByRole("link", { name: "Ranking" })).toHaveAttribute("aria-current", "page")
  expect(await header.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await expectNoHorizontalScroll(page)
})

// The ranking's three actions: direct pills below md, the "Ações" menu from md. Returns the control that opened
// the dialog, where the focus goes back when it closes
async function openRankingAction(page: Page, pill: "Comparar" | "Histórico" | "Presença", item: string): Promise<Locator> {
  if (test.info().project.name.startsWith("desktop")) {
    const trigger = page.getByRole("button", { name: "Ações", exact: true })
    await trigger.click()
    await page.getByRole("menuitem", { name: item }).click()
    return trigger
  }
  const trigger = page.getByRole("button", { name: pill, exact: true })
  await trigger.click()
  return trigger
}

async function pickOption(page: Page, combobox: Locator, name: string) {
  await combobox.click()
  await page.getByRole("option", { name, exact: true }).click()
}

test("awards show Playmaker ties and attendance rates", async ({ page }) => {
  const tied = ["Ana", "Bia", "Caio", "Davi"].map((username, index) => ({
    userId: index + 1, username, userImage: null, count: 7,
  }))
  const awards: PeladaAwards = {
    totalCategories: 2,
    totalAwardsDistributed: 8,
    categories: [
      { type: "PLAYMAKER", name: "Playmaker", description: "Gols + assistências", topWinners: tied },
      { type: "MAIS_PRESENTE", name: "Mais presente", description: "Sessões disputadas",
        topWinners: [{ ...tied[0], count: 3, attendancePercentage: 75 }] },
    ],
  }
  await open(page, `${PELADA}/premios`, true, "h1, h2", (p) =>
    p.route(/\/awards(?:\?.*)?$/, (route) => route.fulfill({ json: awards })))
  await expect(page.getByText("Líder · empate", { exact: true })).toHaveCount(4)
  await expect(page.getByText("sessões · 75%")).toBeVisible()
  await expect(page.getByRole("heading", { name: "Playmaker" })).toBeVisible()
  await expect(page.getByRole("button", { name: /Ver todos/ })).toHaveCount(0)
})

test("ranking and awards share the selected season", async ({ page }) => {
  await open(page, `${PELADA}/ranking`)
  const season = page.getByRole("button", { name: /Selecionar temporada/ })
  await expect(season).toHaveText("2026")
  await expect(page.getByText(/Intervalo · 01\/01\/2026 a 31\/10\/2026/)).toBeVisible()

  await season.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("menuitemradio", { name: /Temporada 2026/ })).toHaveAttribute("aria-checked", "true")
  await page.keyboard.press("Escape")
  await expect(season).toBeFocused()
  await season.click()
  await page.getByRole("menuitemradio", { name: /Temporada 2025/ }).click()
  await expect(page.getByText("Nenhum jogador classificado neste período.")).toBeVisible()
  await expectNoHorizontalScroll(page)

  const attendance = page.waitForRequest((request) => request.url().endsWith("/attendance?seasonId=2"))
  await openRankingAction(page, "Presença", "Ranking de presença")
  await attendance
  await page.keyboard.press("Escape")

  const awards = page.waitForRequest((request) => request.url().endsWith("/awards?seasonId=2"))
  if (test.info().project.name.startsWith("mobile")) {
    await page.getByRole("button", { name: "Mais áreas", exact: true }).click()
    await page.getByRole("menuitem", { name: "Prêmios" }).click()
  } else {
    await page.getByRole("link", { name: "Prêmios", exact: true }).click()
  }
  await awards
  await expect(season).toHaveText("2025")

  await season.click()
  const overall = page.waitForRequest((request) => request.url().endsWith("/awards?seasonId=0"))
  await page.getByRole("menuitemradio", { name: "Histórico geral" }).click()
  await overall
  await expect(season).toHaveText("Histórico geral")
  await expectNoHorizontalScroll(page)

  await page.getByRole("link", { name: "Ranking", exact: true }).click()
  await expect(season).toHaveText("Histórico geral")
  await expect(page.getByRole("table", { name: "Classificação" })).toBeVisible()
})

test("ranking: sorting from the keyboard keeps the column label in place", async ({ page }) => {
  await open(page, `${PELADA}/ranking`)
  const button = page.getByRole("button", { name: "Ordenar por assistências" })
  const header = page.getByRole("columnheader", { name: "Ordenar por assistências" })
  const label = button.getByText("A", { exact: true })
  // the sorted label turns semibold (a wider glyph), so its centre is what stays in place
  const centre = async () => {
    const box = await label.boundingBox()
    return box ? box.x + box.width / 2 : Number.NaN
  }
  const before = await centre()
  await expect(header).toHaveAttribute("aria-sort", "none")
  await button.focus()
  await page.keyboard.press("Enter")
  await expect(header).toHaveAttribute("aria-sort", "descending")
  await expect(page.getByText("12 classificados, ordenados por assistências", { exact: true })).toBeVisible()
  expect(await centre(), "the label does not move when the arrow appears").toBeCloseTo(before, 0)
  await page.keyboard.press("Enter")
  await expect(header).toHaveAttribute("aria-sort", "ascending")
  await expect(page.getByRole("columnheader", { name: "Ordenar por gols" })).toHaveAttribute("aria-sort", "none")
  await expect(page.getByText("ordenados por assistências, do menor para o maior")).toBeVisible()
})

test("dialog compare players", async ({ page }) => {
  await open(page, `${PELADA}/ranking`)
  const trigger = await openRankingAction(page, "Comparar", "Comparar jogadores")
  const dialog = page.getByRole("dialog", { name: "Comparar jogadores" })
  await expect(dialog).toBeVisible()
  await pickOption(page, dialog.getByRole("combobox", { name: "Jogador A" }), "Leal")
  await pickOption(page, dialog.getByRole("combobox", { name: "Jogador B" }), "Bruno")
  await expect(dialog.getByText("Contribuições")).toBeVisible()
  await settle(page)
  await expect(dialog).toHaveScreenshot("dialog-compare-players.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("dialog player history", async ({ page }) => {
  await open(page, `${PELADA}/ranking`)
  const trigger = await openRankingAction(page, "Histórico", "Histórico do jogador")
  const dialog = page.getByRole("dialog", { name: "Histórico do jogador" })
  await expect(dialog).toBeVisible()
  await pickOption(page, dialog.getByRole("combobox", { name: "Selecionar jogador" }), "Leal")
  await expect(dialog.getByText("Últimas 5 de 10 sessões")).toBeVisible()
  await settle(page)
  await expect(dialog).toHaveScreenshot("dialog-player-history.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("dialog attendance ranking", async ({ page }) => {
  await open(page, `${PELADA}/ranking`)
  const trigger = await openRankingAction(page, "Presença", "Ranking de presença")
  const dialog = page.getByRole("dialog", { name: "Ranking de presença" })
  await expect(dialog).toBeVisible()
  await settle(page)
  await expect(dialog).toHaveScreenshot("dialog-attendance-ranking.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("dialog results", async ({ page }) => {
  await open(page, `/daily/${LIVE_ID}`)
  await page.getByRole("button", { name: "Lançar resultados" }).first().click()
  await settle(page)
  await expect(page.getByRole("dialog")).toHaveScreenshot("dialog-results.png", DIALOG_SHOT)
})

// The finalize form sends the picked winners; a server error stays in the dialog, on the form's root
test("dialog finalize", async ({ page }) => {
  let body: unknown = null
  await open(page, `/daily/${LIVE_ID}`, true, "h1, h2", (p) =>
    p.route(/\/api\/v1\/dailies\/\d+\/finalize$/, (route) => {
      body = route.request().postDataJSON()
      return route.fulfill({ status: 409, json: { status: 409, message: "A sessão mudou. Recarregue a página.", timestamp: NOW } })
    }))
  await page.getByRole("button", { name: "Finalizar sessão" }).first().click()
  const dialog = page.getByRole("dialog", { name: "Finalizar sessão" })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole("region", { name: "Destaques automáticos" })).toContainText("Leal, Bruno")
  await settle(page)
  await expect(dialog).toHaveScreenshot("dialog-finalize.png", DIALOG_SHOT)

  const puskas = dialog.getByRole("group", { name: /Puskás/ }).getByRole("checkbox").first()
  await puskas.click()
  await dialog.getByRole("button", { name: "Finalizar", exact: true }).click()
  await expect(dialog.getByRole("alert").filter({ hasText: "A sessão mudou. Recarregue a página." })).toBeVisible()
  expect(body).toMatchObject({ wiltballWinnerIds: [] })
  expect((body as { puskasWinnerIds: number[] }).puskasWinnerIds).toHaveLength(1)
})

// Create pelada: errors under each field, then a photo that fails after the pelada was created only warns and
// still opens the new pelada (an error there made people create it twice)
test("sheet create pelada", async ({ page }) => {
  let body: unknown = null
  let attempts = 0
  await open(page, "/home", true, "h1, h2", async (p) => {
    await p.route(/\/api\/v1\/peladas$/, (route) => {
      if (route.request().method() !== "POST") return route.fallback()
      body = route.request().postDataJSON()
      if (++attempts === 1) return route.fulfill({
        status: 400,
        json: { errors: { firstSeasonEndsOn: "Escolha outra data para a temporada" } },
      })
      return route.fulfill({ status: 201, json: { ...peladaDetail, id: PELADA_ID } })
    })
    await p.route(/\/api\/v1\/peladas\/\d+\/image$/, (route) =>
      route.fulfill({ status: 500, json: { status: 500, message: "Ocorreu um erro inesperado", timestamp: NOW } }))
  })
  if (page.viewportSize()!.width < 768) {
    await page.getByRole("button", { name: "Criar", exact: true }).click()
    await page.getByRole("dialog", { name: "Criar", exact: true }).getByText("Criar pelada", { exact: true }).click()
  } else {
    await page.getByRole("main").getByRole("button", { name: "Nova pelada", exact: true }).click()
  }
  const sheet = page.getByRole("dialog", { name: "Criar Pelada" })
  await expect(sheet).toBeVisible()
  await settle(page)
  await expect(sheet).toHaveScreenshot("sheet-create-pelada.png", DIALOG_SHOT)

  await sheet.getByRole("button", { name: "Criar Pelada" }).click()
  await expect(sheet.getByText("O nome é obrigatório")).toBeVisible()
  await expect(sheet.getByText("Horário inválido (HH:mm)")).toBeVisible()
  expect(body).toBeNull()

  await sheet.getByLabel("Nome *").fill("Pelada Nova")
  await sheet.getByLabel("Horário *").fill("21:00")
  await sheet.getByRole("button", { name: /Outras opções/ }).click()
  await sheet.getByLabel("Endereço (opcional)").fill("Quadra A")
  await sheet.getByLabel("Imagem (opcional)").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from("png") })
  await sheet.getByRole("button", { name: "Criar Pelada" }).click()
  await expect(sheet.getByText("Escolha outra data para a temporada")).toBeVisible()
  await expect(sheet.getByLabel("Nome *")).toHaveValue("Pelada Nova")
  await expect(sheet.getByLabel("Horário *")).toHaveValue("21:00")
  await expect(sheet.getByLabel("Endereço (opcional)")).toHaveValue("Quadra A")

  await sheet.getByLabel("Fim da primeira temporada").click()
  await page.getByRole("button", { name: /20 de dezembro de 2026/ }).click()
  await sheet.getByRole("button", { name: "Criar Pelada" }).click()
  await expect(page.getByText("Pelada criada, mas a foto não foi enviada. Envie de novo nas configurações.")).toBeVisible()
  await expect(page).toHaveURL(PELADA)
  expect(body).toMatchObject({
    name: "Pelada Nova",
    timeOfDay: "21:00",
    dayOfWeek: "MONDAY",
    timeZone: "America/Sao_Paulo",
    address: "Quadra A",
    firstSeasonEndsOn: "2026-12-20",
  })
})

test("pelada settings: edit first season", async ({ page }) => {
  let body: unknown
  await open(page, `${PELADA}/settings#temporadas`, true, "#temporadas", (p) =>
    p.route(`**/api/v1/peladas/${PELADA_ID}/first-season`, (route) => {
      expect(route.request().method()).toBe("PUT")
      body = route.request().postDataJSON()
      return route.fulfill({ json: { startsOn: "2026-11-04", endsOn: "2026-12-20" } })
    }))
  const season = page.locator("#temporadas")
  await expect(season.getByText("04/11 – 31/12/2026")).toBeVisible()
  await season.getByRole("button", { name: "Editar período" }).click()
  await season.getByLabel("Fim da primeira temporada").click()
  await page.getByRole("button", { name: /20 de dezembro de 2026/ }).click()
  await season.getByRole("button", { name: "Salvar alterações" }).click()
  await expect(season.getByText("04/11 – 20/12/2026")).toBeVisible()
  await expect(season.getByRole("button", { name: "Salvar alterações" })).toBeDisabled()
  expect(body).toEqual({ firstSeasonEndsOn: "2026-12-20" })
})

test("pelada settings: classify interseason games", async ({ page }) => {
  let body: unknown
  const anchor = "#jogos-entre-temporadas"
  await open(page, `${PELADA}/settings${anchor}`, true, anchor, (p) =>
    p.route(`**/api/v1/peladas/${PELADA_ID}/interseason-policy`, (route) => {
      expect(route.request().method()).toBe("PUT")
      body = route.request().postDataJSON()
      return route.fulfill({ json: body })
    }))
  const card = page.locator(anchor)
  const friendly = card.getByRole("radio", { name: "Amistosos" })
  const preseason = card.getByRole("radio", { name: "Pré-temporada" })
  const save = card.getByRole("button", { name: "Salvar alterações" })
  await expect(friendly).toBeChecked()
  await expect(save).toBeDisabled()
  await expect(card.getByText("Entram só no histórico geral.")).toBeVisible()
  await expect(card.getByText("Pontuam na próxima temporada e no geral.")).toBeVisible()
  await expect(card).toHaveScreenshot("settings-interseason.png")

  await friendly.focus()
  // Radix updates roving focus on the next tick while the arrow is held.
  await page.keyboard.down("ArrowDown")
  await expect(preseason).toBeFocused()
  await expect(preseason).toBeChecked()
  await page.keyboard.up("ArrowDown")
  await expect(save).toBeEnabled()
  expect(body).toBeUndefined()
  await card.getByRole("button", { name: "Cancelar" }).click()
  await expect(friendly).toBeChecked()
  await preseason.click()
  await save.click()
  await expect(save).toBeDisabled()
  await expect(preseason).toBeChecked()
  expect(body).toEqual({ interseasonPolicy: "PRESEASON" })
})

test("Lances settings keep the two switches independent", async ({ page }) => {
  let settings: LancesSettings = lancesSettings
  const path = `${PELADA}/settings#lances`
  const unmatched = await open(page, path, true, "#lances", (p) =>
    p.route(`**/api/v1/peladas/${PELADA_ID}/lances/settings`, (route) => {
      if (route.request().method() === "PUT") settings = route.request().postDataJSON()
      return route.fulfill({ json: settings })
    }))
  const card = page.locator("#lances")
  const automatic = card.getByRole("switch", { name: "Publicar automaticamente" })
  const notify = card.getByRole("switch", { name: "Avisar os membros" })
  await expect(automatic).toBeChecked()
  await expect(notify).toBeChecked()
  await settle(page)
  await expect(card).toHaveScreenshot("settings-lances.png")

  await automatic.focus()
  await page.keyboard.press("Space")
  await page.keyboard.press("Tab")
  await expect(notify).toBeFocused()
  await expect(notify).toBeChecked()
  await card.getByRole("button", { name: "Salvar alterações" }).click()
  await expect(card.getByText("Tudo salvo.")).toBeVisible()
  expect(settings).toEqual({ autoPublish: false, notifyMembers: true })
  expect(unmatched).toEqual([])
})

test("Lances preview publishes the selected edition once", async ({ page }) => {
  let publications = 0
  const unmatched = await open(page, `${PELADA}/lances/2`, true, "h1", (p) =>
    p.route(`**/api/v1/peladas/${PELADA_ID}/seasons/2/publish`, (route) => {
      expect(route.request().method()).toBe("POST")
      publications++
      const { seasonId, startsOn, endsOn, title, cover } = lancesSummary
      return route.fulfill({ json: { seasonId, startsOn, endsOn, publishedAt: NOW.toISOString(), title, cover } })
    }))
  const publish = page.getByRole("button", { name: "Publicar edição" })
  await expect(page.getByText("Prévia para admins")).toBeVisible()
  await publish.click()
  await expect(page.getByRole("alertdialog")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(publish).toBeFocused()
  expect(publications).toBe(0)
  await publish.click()
  await page.getByRole("button", { name: "Publicar", exact: true }).click()
  await expect(page.getByText("Edição publicada", { exact: true })).toBeVisible()
  await expect(publish).toHaveCount(0)
  expect(publications).toBe(1)
  expect(unmatched).toEqual([])
})

test("Lances identity is previewed locally and discarded on cancel", async ({ page }) => {
  test.slow() // Emulated Chromium can spend much of the default timeout loading the two image previews.
  const base = `**/api/v1/peladas/${PELADA_ID}`
  const edits = lancesEditions.editions.slice()
  let writes = 0
  const unmatched = await open(page, `${PELADA}/lances`, true, "h1", async (p) => {
    await p.route(new RegExp(`/api/v1/peladas/${PELADA_ID}/lances(?:\\?.*)?$`), (route) =>
      route.fulfill({ json: { ...lancesEditions, editions: edits } }))
    await p.route(`${base}/dailies`, (route) => route.fulfill({
      json: dailies.map((daily) => daily.status === "FINISHED" ? { ...daily, championImage: "visual-home-champions.webp" } : daily),
    }))
    await p.route(`${base}/seasons/2/appearance`, (route) => {
      expect(route.request().method()).toBe("PUT")
      expect(route.request().postData()).toContain('"title":"Copa da firma"')
      expect(route.request().postData()).toContain('"zoom":110')
      writes++
      edits[0] = { ...edits[0], title: "Copa da firma", cover: { image: "visual-home-champions.webp", x: 50, y: 50, zoom: 110 } }
      return route.fulfill({ json: edits[0] })
    })
  })
  const edit = page.getByRole("button", { name: "Personalizar edição de 2025" })
  const dialog = page.getByRole("dialog")
  const title = dialog.getByLabel("Título", { exact: true })
  const upload = dialog.getByLabel("Arquivo da capa")
  await edit.click()
  await expect(dialog.locator("img")).toHaveCount(0)
  await title.fill("Título descartado")
  await upload.setInputFiles({ name: "bad.txt", mimeType: "text/plain", buffer: Buffer.from("invalid") })
  await expect(dialog.getByText("Escolha uma imagem JPG, PNG ou WebP de até 5 MB.")).toBeVisible()
  await expect(dialog.getByRole("button", { name: "Salvar edição" })).toBeDisabled()

  await upload.setInputFiles({
    name: "cover.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aN2YAAAAASUVORK5CYII=", "base64"),
  })
  await expect(dialog.locator("img")).toHaveAttribute("src", /^blob:/)
  await dialog.getByRole("button", { name: "Cancelar" }).click()
  await expect(edit).toBeFocused()
  expect(writes).toBe(0)
  await edit.click()
  await expect(title).toHaveValue("")
  await title.fill("Copa da firma")
  const gallery = dialog.getByRole("combobox", { name: "Foto da galeria" })
  await gallery.click()
  await page.getByRole("option").first().click()
  const zoom = dialog.getByRole("slider", { name: "Zoom" })
  for (let step = 0; step < 10; step++) await zoom.press("ArrowRight")
  await expect(zoom).toHaveAttribute("aria-valuenow", "110")
  await expect(dialog).toHaveScreenshot("lances-appearance.png")
  await dialog.getByRole("button", { name: "Salvar edição" }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText("Copa da firma", { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByText("Copa da firma", { exact: true })).toBeVisible()
  await expect(page.getByText("Ranking dos amigos", { exact: true })).toBeVisible()
  expect(writes).toBe(1)
  expect(unmatched).toEqual([])
})

test("Lances highlight photos preserve a tied winner's crop and preview target", async ({ page }) => {
  test.slow()
  const base = `**/api/v1/peladas/${PELADA_ID}`
  const image = "visual-home-champions.webp"
  const daily = { ...dailies.find((item) => item.id === FINISHED_ID)!, championImage: image }
  const writes: LancesHighlightPhotoValues[] = []
  let removed = false
  const unmatched = await open(page, `${PELADA}/lances/2`, true, "h1", async (p) => {
    await p.route(`${base}/dailies`, (route) => route.fulfill({ json: removed ? [] : [daily] }))
    await p.route(`${base}/seasons/2/highlight-photo`, (route) => {
      expect(route.request().method()).toBe("PUT")
      writes.push(route.request().postDataJSON())
      return route.fulfill({ status: 204 })
    })
    await p.route(`${base}/seasons/2/summary`, (route) => {
      const saved = writes.at(-1)
      return route.fulfill({ json: {
        ...lancesSummary,
        awards: lancesSummary.awards.map((award) => ({
          ...award,
          winners: award.winners.map((winner) => ({
            ...winner,
            photo: saved?.image && !removed && saved.userId === winner.userId && saved.awardType === award.type
              ? { image: saved.image, x: saved.x, y: saved.y, zoom: saved.zoom } : null,
            photoUnavailable: !!saved?.image && removed && saved.userId === winner.userId && saved.awardType === award.type,
          })),
        })),
      } })
    })
  })

  const artilheiro = page.getByRole("navigation", { name: "Cenas do Lances" }).getByRole("button", { name: "Artilheiro" })
  await artilheiro.click()
  const trigger = page.getByRole("button", { name: "Editar fotos de Artilheiro" })
  await trigger.click()
  const panel = page.getByRole("dialog", { name: "Fotos dos destaques" })
  const tied = panel.locator("section").filter({ has: page.getByRole("heading", { name: "Artilheiro · João Silva" }) })
  await expect(tied.getByRole("radiogroup", { name: "Sugestões para João Silva" }).locator("img")).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(panel).toHaveScreenshot("lances-highlight-suggestions.png")
  await tied.getByRole("button", { name: "Mais fotos e recorte" }).click()
  await panel.getByRole("radiogroup", { name: "Galeria de fotos das sessões" }).getByRole("radio").click()
  const x = panel.getByRole("slider", { name: "Posição horizontal" })
  const y = panel.getByRole("slider", { name: "Posição vertical" })
  const zoom = panel.getByRole("slider", { name: "Zoom" })
  await zoom.press("End")
  await panel.getByRole("button", { name: "Redefinir" }).click()
  await expect(zoom).toHaveAttribute("aria-valuenow", "100")
  await zoom.press("End")
  await x.press("End")
  await y.press("Home")
  await expect(panel.locator('img[style*="scale(3)"]')).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(panel).toHaveScreenshot("lances-highlight-crop.png")
  await panel.getByRole("button", { name: "Salvar foto" }).click()
  await panel.getByRole("button", { name: "Prévia" }).click()
  await expect(panel.getByText("João Silva", { exact: true })).toBeVisible()
  await expect(panel.locator('img[style*="scale(3)"]')).toHaveCSS("object-position", "100% 0%")
  expect(writes[0]).toEqual({ awardType: "ARTILHEIRO", userId: 2, dailyId: daily.id, image, x: 100, y: 0, zoom: 300 })
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()

  removed = true
  await page.reload()
  await artilheiro.click()
  await trigger.click()
  await expect(panel.getByText("Foto indisponível · seleção automática")).toBeVisible()
  await tied.getByRole("button", { name: "Mais fotos e recorte" }).click()
  await expect(panel.getByText("Nenhuma foto na galeria da pelada.")).toBeVisible()
  await panel.getByRole("button", { name: "Usar seleção automática" }).click()
  await expect(panel.getByText("Foto indisponível · seleção automática")).toHaveCount(0)
  expect(writes[1]).toEqual({ awardType: "ARTILHEIRO", userId: 2, dailyId: null, image: null, x: 50, y: 50, zoom: 100 })
  expect(unmatched).toEqual([])
})

test("pelada settings: configure awards and save an empty selection", async ({ page }) => {
  let saved: typeof peladaDetail.enabledAwards | undefined
  const base = `**/api/v1/peladas/${PELADA_ID}`
  await open(page, `${PELADA}/settings#premios`, true, "#premios", async (p) => {
    await p.route(base, (route) => route.fulfill({
      json: saved ? { ...peladaDetail, enabledAwards: saved } : peladaDetail,
    }))
    await p.route(`${base}/award-settings`, (route) => {
      expect(route.request().method()).toBe("PUT")
      const body = route.request().postDataJSON()
      saved = body.enabledAwards
      return route.fulfill({ json: body })
    })
    await p.route(new RegExp(`/api/v1/peladas/${PELADA_ID}/awards(?:[?].*)?$`), (route) =>
      route.fulfill({ json: { categories: [], totalCategories: 0, totalAwardsDistributed: 0 } }))
  })
  const card = page.locator("#premios")
  const scorer = card.getByRole("switch", { name: "Artilheiro" })
  const assists = card.getByRole("switch", { name: "Garçom" })
  const playmaker = card.getByRole("switch", { name: "Playmaker" })
  const save = card.getByRole("button", { name: "Salvar alterações" })
  await expect(card.getByRole("switch")).toHaveCount(8)
  await expect(scorer).toBeChecked()
  await expect(assists).toBeChecked()
  await expect(card.getByText("Gols + assistências")).toBeVisible()
  await expect(save).toBeDisabled()
  await expect(card).toHaveScreenshot("settings-awards.png")

  await assists.focus()
  await page.keyboard.press("Tab")
  await expect(playmaker).toBeFocused()
  await page.keyboard.press("Space")
  await expect(card.getByText("3 de 8 ativos")).toBeVisible()
  expect(saved).toBeUndefined()
  await card.getByRole("button", { name: "Cancelar" }).click()
  await expect(playmaker).not.toBeChecked()
  await expect(save).toBeDisabled()

  await scorer.click()
  await assists.click()
  await expect(card.getByText("0 de 8 ativos")).toBeVisible()
  await save.click()
  await expect(save).toBeDisabled()
  expect(saved).toEqual([])
  await page.reload()
  await expect(card.getByText("0 de 8 ativos")).toBeVisible()
  await page.goto(`${PELADA}/premios`)
  await expect(page.getByText("Nenhum prêmio ativo nesta pelada.")).toBeVisible()
})

// Import from a WhatsApp message: an empty text and unresolved or repeated names show on their field / row;
// the body sends the parsed colors and matches with the linked players only
test("dialog import message", async ({ page }) => {
  const sent: { body?: { teams: { colorName: string; players: { userId: number }[] }[]; matches: unknown[] } } = {}
  await open(page, `/daily/${SCHEDULED_ID}`, true, "h1, h2", (p) =>
    p.route(/\/api\/v1\/dailies\/\d+\/populate$/, (route) => {
      sent.body = route.request().postDataJSON()
      return route.fulfill({ json: scheduledDaily })
    }))
  await page.getByRole("button", { name: "Importar mensagem" }).click()
  const dialog = page.getByRole("dialog", { name: "Importar da mensagem" })
  await dialog.getByRole("button", { name: "Analisar mensagem" }).click()
  await expect(dialog.getByText("Cole a mensagem da sessão")).toBeVisible()

  await dialog.getByLabel(/Cole a mensagem do WhatsApp/).fill(
    "Azul 🔵\n\nLeal ⚽️⚽️🅰️\nBruno ⚽️\nLeal Jr\nVisitante\n\nBranco ⚪️\n\nCaio ⚽️\n\nAzul 2 x 1 Branco",
  )
  await dialog.getByRole("button", { name: "Analisar mensagem" }).click()
  await dialog.getByRole("button", { name: "Confirmar e importar" }).click()
  await expect(dialog.getByText("Escolha o jogador ou ignore")).toBeVisible()
  await expect(dialog.getByText("Este jogador já está vinculado a Leal")).toBeVisible()
  expect(sent.body).toBeUndefined()
  await settle(page)
  await expect(dialog).toHaveScreenshot("dialog-import-message.png", DIALOG_SHOT)

  await dialog.getByText("Leal Jr", { exact: true }).locator("..").getByRole("button", { name: "Trocar jogador" }).click()
  await dialog.getByRole("combobox", { name: "Jogador para Leal Jr" }).click()
  await page.getByRole("option", { name: "Diego" }).click()
  await dialog.getByRole("combobox", { name: "Jogador para Visitante" }).click()
  await page.getByRole("option", { name: "Ignorar jogador" }).click()
  await dialog.getByRole("button", { name: "Confirmar e importar" }).click()
  await expect(dialog).toBeHidden()
  expect(sent.body?.teams.map((t) => [t.colorName, t.players.length])).toEqual([["Azul", 3], ["Branco", 1]])
  expect(sent.body?.matches).toEqual([{ team1ColorName: "Azul", team1Score: 2, team2ColorName: "Branco", team2Score: 1 }])
})

// "Montar times" over a confirmed session with a short team and a player without one
test("teams editor", async ({ page }, testInfo) => {
  await open(page, `/daily/${CONFIRMED_ID}`)
  await page.getByRole("button", { name: "Editar times" }).click()
  const sheet = page.getByRole("dialog", { name: "Montar times" })
  await expect(sheet).toBeVisible()
  await settle(page)
  await expect(sheet).toHaveScreenshot("teams-editor.png", DIALOG_SHOT)
  if (testInfo.project.name.startsWith("mobile")) {
    await sheet.getByRole("button", { name: "Mover João" }).click()
    const drawer = page.getByRole("dialog", { name: /Mover João para/ })
    await expect(drawer).toBeVisible()
    await settle(page)
    await expect(drawer).toHaveScreenshot("teams-editor-move.png", DIALOG_SHOT)
  }
})

test("sessions gallery", async ({ page }) => {
  const unmatched = await open(page, `${PELADA}/sessoes`, true, "h1, h2", (p) =>
    p.route(/\/peladas\/\d+\/dailies$/, (route) => route.fulfill({
      json: dailies.map((daily) => daily.id === FINISHED_ID ? { ...daily, championImage: "visual-home-champions.webp" } : daily),
    })))
  await page.getByRole("radio", { name: "Ver em galeria" }).click()
  await expect(page.getByRole("img", { name: /^Campeões de/ })).toBeVisible()
  await settle(page)
  await expectNoHorizontalScroll(page)
  await shot(page, "pelada-sessions-gallery.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

// The subscription's state: the notice under the header and the disabled writes (the server answers 402 anyway)
test("subscription: read-only pelada, as its creator", async ({ page }) => {
  const unmatched = await open(page, PELADA, true, "h1, h2", (p) =>
    p.route(/\/api\/v1\/peladas\/\d+$/, (route) => route.fulfill({ json: { ...peladaDetail, subscription: readOnlySubscription } })))
  const notice = page.locator("#subscription-notice")
  await expect(notice).toContainText("Pelada em somente leitura")
  await expect(notice.getByRole("link", { name: "Assinar" })).toHaveAttribute("href", `${PELADA}/assinatura`)
  await expect(page.getByRole("button", { name: "Pelada em somente leitura" })).toBeDisabled()
  await expectNoHorizontalScroll(page)
  await shot(page, "subscription-read-only.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("subscription: past due, as its creator", async ({ page }) => {
  const unmatched = await open(page, PELADA, true, "h1, h2", (p) =>
    p.route(/\/api\/v1\/peladas\/\d+$/, (route) => route.fulfill({ json: { ...peladaDetail, subscription: pastDueSubscription } })))
  const notice = page.locator("#subscription-notice")
  await expect(notice).toContainText("Pagamento pendente: a pelada trava em 09/11")
  await expect(notice).toHaveScreenshot("subscription-past-due.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("subscription: read-only session, as an admin who isn't the creator", async ({ page }) => {
  const unmatched = await open(page, `/daily/${SCHEDULED_ID}`, true, "h1, h2", (p) =>
    p.route(/\/api\/v1\/dailies\/\d+$/, (route) =>
      route.fulfill({ json: { ...scheduledDaily, creatorId: 2, subscription: readOnlySubscription } })))
  await expect(page.locator("#subscription-notice")).toContainText("o criador precisa renovar a assinatura")
  await expect(page.getByRole("button", { name: "Confirmar sessão" })).toBeDisabled()
  await expect(page.getByRole("button", { name: "Importar mensagem" })).toBeDisabled()
  await expectNoHorizontalScroll(page)
  await shot(page, "subscription-read-only-session.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("account settings: pending items block the deletion", async ({ page }) => {
  const unmatched = await open(page, "/settings", true, "h1, h2", (p) =>
    p.route(/\/users\/me\/deletion-blockers$/, (route) => route.fulfill({ json: pendingDeletionBlockers })))
  await expect(page.locator("#excluir-conta").getByRole("button", { name: "Excluir conta" })).toBeDisabled()
  await expectNoHorizontalScroll(page)
  await expect(page.locator("#excluir-conta")).toHaveScreenshot("account-settings-blockers.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("account settings: delete account dialog", async ({ page }) => {
  await open(page, "/settings")
  const trigger = page.locator("#excluir-conta").getByRole("button", { name: "Excluir conta" })
  await trigger.click()
  await page.mouse.move(0, 0)
  const dialog = page.getByRole("alertdialog")
  await expect(dialog).toHaveScreenshot("dialog-delete-account.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

// The "Notificações" card per Web Push state of this device. The Push switches show the saved value but only
// change on a device that is active
const PUSH_STATES: Record<string, PushState> = {
  inactive: {},
  active: { permission: "granted", subscribed: true },
  denied: { permission: "denied" },
}

async function setPushState(page: Page, state: PushState) {
  await page.addInitScript((s) => {
    (window as { __pushState?: PushState }).__pushState = s
  }, state)
  // an active device sends its subscription again when the app opens
  await page.route(/\/api\/v1\/push\/subscriptions$/, (route) => route.fulfill({ status: 204 }))
}

for (const [name, state] of Object.entries(PUSH_STATES)) {
  test(`account settings: push ${name}`, async ({ page }) => {
    const unmatched = await open(page, "/settings#notificacoes", true, "h1, h2", (p) => setPushState(p, state))
    const card = page.locator("#notificacoes")
    const pushSwitch = card.getByRole("switch", { name: "Push de Presença e vaga" })
    await expect(pushSwitch).toBeVisible()
    if (name === "active") await expect(pushSwitch).toBeEnabled()
    else await expect(pushSwitch).toBeDisabled()
    await expect(card.getByRole("switch", { name: "E-mail de Presença e vaga" })).toBeEnabled()
    await expectNoHorizontalScroll(page)
    await expect(card).toHaveScreenshot(`account-settings-push-${name}.png`)
    expect(unmatched, "requests without a fixture").toEqual([])
  })
}

// An iPhone outside the home screen app has no PushManager: it is pointed at the install steps
test.describe("account settings on an iPhone's browser", () => {
  test.use({ userAgent: USER_AGENTS.ios })

  test("account settings: push needsInstall", async ({ page }) => {
    const unmatched = await open(page, "/settings#notificacoes", true, "h1, h2", (p) =>
      p.addInitScript(() => {
        delete (window as { PushManager?: unknown }).PushManager
      }),
    )
    const card = page.locator("#notificacoes")
    await expect(card.getByRole("link", { name: "Como instalar" })).toHaveAttribute("href", "/instalar")
    await expect(card.getByRole("switch", { name: "Push de Presença e vaga" })).toBeDisabled()
    await expect(card).toHaveScreenshot("account-settings-push-needsInstall.png")
    expect(unmatched, "requests without a fixture").toEqual([])
  })
})

test("old notification settings link opens the account settings", async ({ page }) => {
  await open(page, "/settings/notifications")
  await expect(page).toHaveURL(/\/settings#notificacoes$/)
})

test("invitations: history, no active link", async ({ page }) => {
  // the pelada has no link
  const unmatched = await open(page, `${PELADA}/convites`, true, "h1, h2", (p) =>
    p.route(/\/peladas\/\d+\/invite-link$/, (route) => route.fulfill({ status: 204 })))
  await page.getByRole("tab", { name: "Histórico" }).click()
  await settle(page)
  await expectNoHorizontalScroll(page)
  await shot(page, "pelada-invitations-history.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("pelada dialog create session", async ({ page }) => {
  await open(page, `${PELADA}/sessoes`)
  const trigger = page.getByRole("button", { name: "Nova sessão" })
  await trigger.focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Criar sessão" })
  await expect(dialog).toBeVisible()
  await expect(dialog).toHaveScreenshot("pelada-create-session.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
})

test("pelada dialog invite player", async ({ page }) => {
  const unmatched = await open(page, `${PELADA}/membros`, true, "h1, h2", (p) =>
    p.route(/\/users\/search\?/, (route) => route.fulfill({ json: [peladaInvitationsPending[0].recipient] })))
  const trigger = page.getByRole("button", { name: "Convidar jogador" })
  await trigger.focus()
  await page.keyboard.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Convidar jogador" })
  await dialog.getByRole("searchbox", { name: "Buscar jogador" }).fill(peladaInvitationsPending[0].recipient.username)
  await expect(dialog.getByRole("button", { name: "Convidar", exact: true })).toBeVisible()
  await expect(dialog).toHaveScreenshot("pelada-invite-player.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(dialog).not.toBeVisible()
  await expect(trigger).toBeFocused()
  expect(unmatched, "requests without a fixture").toEqual([])
})

for (const action of [
  { area: "membros", menu: "Ações de Bruno", item: "Definir estrelas", title: "Definir estrelas", image: "pelada-member-stars" },
  { area: "membros", menu: "Ações de Bruno", item: "Remover", title: "Remover jogador", image: "pelada-member-remove" },
  { area: "convites", menu: `Ações do convite de ${peladaInvitationsPending[0].recipient.username}`, item: "Cancelar convite", title: "Cancelar convite?", image: "pelada-invitation-cancel" },
  { area: "convites", menu: "Mais ações do link", item: "Revogar link", title: "Revogar o link?", image: "pelada-invite-link-revoke" },
]) {
  test(`pelada dialog ${action.image}`, async ({ page }) => {
    const unmatched = await open(page, `${PELADA}/${action.area}`)
    await page.getByRole("button", { name: action.menu, exact: true }).click()
    await page.getByRole("menuitem", { name: action.item, exact: true }).click()
    const dialog = page.getByRole(action.area === "convites" || action.item === "Remover" ? "alertdialog" : "dialog", { name: action.title })
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveScreenshot(`${action.image}.png`, DIALOG_SHOT)
    await page.keyboard.press("Escape")
    await expect(dialog).not.toBeVisible()
    expect(unmatched, "requests without a fixture").toEqual([])
  })
}

const FINANCE = `${PELADA}/financeiro`

test("finance manager: collection with its Pix", async ({ page }) => {
  const unmatched = await open(page, FINANCE)
  await page.getByRole("button", { name: /Mensalidade de novembro/ }).click()
  await page.getByRole("button", { name: "Informações da cobrança e Pix" }).click()
  // The click scrolls the trigger into view. Restore the top of the shell for the page shot.
  await page.evaluate(() => {
    const scroller = matchMedia("(min-width: 768px)").matches && document.querySelector("[data-app-scroll]")
    if (scroller) scroller.scrollTo(0, 0)
    else window.scrollTo(0, 0)
  })
  await settle(page)
  await shot(page, "finance-detail-manager.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance manager: selecting charges to receive", async ({ page }) => {
  const unmatched = await open(page, FINANCE)
  await page.getByRole("button", { name: /Mensalidade de novembro/ }).click()
  await page.getByRole("button", { name: "Selecionar", exact: true }).click()
  await page.getByRole("button", { name: /Selecionar todos/ }).first().click()
  await expect(page.getByRole("toolbar", { name: "Ações em massa" })).toBeVisible()
  await settle(page)
  await expectNoHorizontalScroll(page)
  await shot(page, "finance-detail-selection.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance manager: deep link and WhatsApp message", async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  const unmatched = await mockApi(page)
  await login(page)
  // the link of the message opens the collection directly
  await page.goto(`${FINANCE}/${financeDetail.collection.id}`)
  await expect(page.getByRole("heading", { name: financeDetail.collection.name })).toBeVisible({ timeout: READY_TIMEOUT })
  const options = page.getByRole("button", { name: "Opções da cobrança" })
  await options.click()
  await page.getByRole("menuitem", { name: "Compartilhar no WhatsApp" }).click()
  const dialog = page.getByRole("dialog", { name: "Compartilhar no WhatsApp" })
  await expect(dialog.getByLabel("Mensagem")).toHaveValue(new RegExp(`financeiro/${financeDetail.collection.id}/paguei$`))
  await settle(page)
  await expect(page).toHaveScreenshot("finance-whatsapp.png", DIALOG_SHOT)
  await page.keyboard.press("Tab")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(options).toBeFocused()
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance manager: cash with numbered pages", async ({ page }) => {
  const unmatched = await open(page, FINANCE)
  await page.getByRole("tab", { name: "Caixa" }).click()
  await settle(page)
  await shot(page, "finance-cash.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance manager: settings", async ({ page }) => {
  const unmatched = await open(page, FINANCE)
  await page.getByRole("tab", { name: "Configurações" }).click()
  await settle(page)
  await shot(page, "finance-settings.png")
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance manager: history with filters", async ({ page }) => {
  const unmatched = await open(page, FINANCE)
  await page.getByRole("tab", { name: "Histórico" }).click()
  await expect(page.getByText("Chegou só no segundo tempo")).toBeVisible()
  await settle(page)
  await expectNoHorizontalScroll(page)
  await shot(page, "finance-history.png")
  await page.getByRole("radio", { name: "Pagamentos" }).click()
  await expect(page.getByText("Chegou só no segundo tempo")).toHaveCount(0)
  // the period popover: two months on desktop, one at 375 px
  const period = page.getByRole("button", { name: "Todo o período" })
  await period.click()
  const calendar = page.getByRole("dialog")
  await expect(calendar).toBeVisible()
  await settle(page)
  await expectNoHorizontalScroll(page)
  await expect(page).toHaveScreenshot("finance-history-period.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(calendar).toBeHidden()
  await expect(period).toBeFocused()
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance admin who isn't a responsável: member view, notice and the responsáveis card", async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  const unmatched = await mockApi(page)
  const overview = {
    ...financeMemberOverview,
    permissions: { manage: false, appointManagers: true, viewCash: false },
    settings: { ...financeMemberOverview.settings, managerIds: financeOverview.settings.managerIds },
  }
  await page.route(/\/finance(\?|$)/, (route) => route.fulfill({ json: overview }))
  await login(page)
  await page.goto(FINANCE)
  await expect(page.getByText("Você não é responsável financeiro")).toBeVisible({ timeout: READY_TIMEOUT })
  await settle(page)
  await shot(page, "finance-admin-not-manager.png")
  await page.getByRole("button", { name: "Escolher responsáveis" }).click()
  await expect(page.getByText("Responsáveis financeiros", { exact: true })).toBeVisible()
  await expect(page.getByText("Pix para receber")).toHaveCount(0)
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance member: my charges, Pix and report", async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  const unmatched = await mockApi(page)
  // registered later, so they answer before the manager fixtures
  await page.route(/\/finance(\?|$)/, (route) => route.fulfill({ json: financeMemberOverview }))
  await page.route(/\/finance\/lists\/\d+$/, (route) => route.fulfill({ json: financeMemberDetail }))
  await login(page)
  await page.goto(FINANCE)
  await expect(page.getByRole("heading", { name: "Minhas cobranças" })).toBeVisible({ timeout: READY_TIMEOUT })
  await settle(page)
  await shot(page, "finance-member.png")
  await page.getByRole("button", { name: /Mensalidade de novembro/ }).click()
  await expect(page.getByRole("heading", { name: financeMemberDetail.collection.name })).toBeVisible({ timeout: READY_TIMEOUT })
  await expect(page.getByRole("img", { name: "QR Code Pix", exact: true })).toBeVisible()
  await settle(page)
  await shot(page, "finance-member-detail.png")
  await page.getByRole("button", { name: "Informar pagamento" }).click()
  await settle(page)
  await expect(page.getByRole("dialog")).toHaveScreenshot("finance-member-report.png", DIALOG_SHOT)
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("finance tour on the first visit", async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await mockApi(page)
  // registered after mockApi, so it wins: nothing seen yet, and the "seen" POST is recorded
  const marked: string[] = []
  await page.route(/\/api\/v1\/tours(\/|$)/, (route) => {
    const request = route.request()
    if (request.method() === "GET") return route.fulfill({ json: { seen: [] } })
    marked.push(`${request.method()} ${new URL(request.url()).pathname}`)
    return route.fulfill({ status: 204 })
  })
  await login(page)
  await page.goto(`${PELADA}/financeiro`)
  await expect(page.getByText("Bem-vindo ao financeiro")).toBeVisible({ timeout: READY_TIMEOUT })
  await settle(page)
  await expect(page).toHaveScreenshot("finance-tour-welcome.png", DIALOG_SHOT)

  await page.getByRole("button", { name: "Começar" }).click()
  await expect(page.getByText("Crie uma cobrança")).toBeVisible()
  await settle(page)
  await expectNoHorizontalScroll(page)
  await expect(page).toHaveScreenshot("finance-tour-step.png", DIALOG_SHOT)

  await page.keyboard.press("Escape")
  await expect(page.getByText("Crie uma cobrança")).toBeHidden()
  await expect.poll(() => marked).toEqual(["POST /api/v1/tours/FINANCE_MANAGER/seen"])
})

test("admin: record a payment", async ({ page }) => {
  const unmatched = await open(page, "/admin/peladas/13")
  const trigger = page.getByRole("button", { name: "Registrar pagamento" })
  await trigger.click()
  const sheet = page.getByRole("dialog", { name: "Registrar pagamento" })
  // the plan the creator claimed, with its list price
  await expect(sheet.getByLabel("Valor cobrado (R$)")).toHaveValue("299,00")
  await settle(page)
  await expect(page).toHaveScreenshot("admin-record-payment.png", DIALOG_SHOT)
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(trigger).toBeFocused()
  expect(unmatched, "requests without a fixture").toEqual([])
})

test("admin: someone who isn't a platform admin gets the 404", async ({ page }) => {
  await open(page, "/admin", true, "h1", (p) =>
    p.route(/\/api\/v1\/platform\/overview$/, (route) =>
      route.fulfill({ status: 404, json: { status: 404, message: "Recurso não encontrado", timestamp: NOW.toISOString() } })))
  await expect(page.getByRole("heading", { name: "Bola fora" })).toBeVisible()
  await expect(page.getByRole("navigation", { name: "Áreas do painel" })).toHaveCount(0)
  await expect(page).toHaveURL(/\/admin$/)
})

test("admin: a pending payment response stays on its own pelada", async ({ page }) => {
  let releasePayment = () => {}
  const pendingPayment = new Promise<void>((resolve) => { releasePayment = resolve })
  await open(page, "/admin/peladas/13", true, "h1", async (p) => {
    await p.route("**/api/v1/platform/peladas/13/payments", async (route) => {
      await pendingPayment
      await route.fulfill({ json: platformPelada })
    })
    await p.route("**/api/v1/platform/peladas/14", (route) => route.fulfill({
      json: { ...platformPelada, pelada: { ...platformPelada.pelada, id: 14, name: "Pelada do bairro" } },
    }))
  })

  await page.getByRole("button", { name: "Registrar pagamento" }).click()
  const request = page.waitForRequest("**/api/v1/platform/peladas/13/payments")
  const sheet = page.getByRole("dialog", { name: "Registrar pagamento" })
  await sheet.getByRole("button", { name: "Registrar pagamento" }).click()
  await request

  // A same-document history navigation must discard the first route's in-flight UI state.
  try {
    await page.evaluate(() => {
      history.pushState(null, "", "/admin/peladas/14")
      window.dispatchEvent(new PopStateEvent("popstate"))
    })
    await expect(page.getByRole("heading", { name: "Pelada do bairro" })).toBeVisible()
    const response = page.waitForResponse("**/api/v1/platform/peladas/13/payments")
    releasePayment()
    await response
    await page.waitForLoadState("networkidle")
    await expect(page.getByRole("heading", { name: "Pelada do bairro" })).toBeVisible()
    await expect(sheet).toBeHidden()
  } finally {
    releasePayment()
  }
})

test("Lances renders the complete story and keeps the controls reachable", async ({ page }) => {
  const photo = { image: "visual-home-champions.webp", x: 45, y: 62, zoom: 125 }
  const longName = "Ana Carolina de Albuquerque Nascimento da Silva"
  const unmatched = await open(page, `${PELADA}/lances/2`, true, "h1", (p) =>
    p.route(`**/api/v1/peladas/${PELADA_ID}/seasons/2/summary`, (route) => route.fulfill({ json: {
      ...lancesSummary,
      title: "Nossa temporada de muito futebol", cover: photo,
      awards: [
        ...lancesSummary.awards,
        { type: "PLAYMAKER", winners: [
          { ...lancesSummary.awards[0].winners[0], username: longName, photo, playmaker: { goals: 12, assists: 9 } },
          { ...lancesSummary.awards[0].winners[1], profileImage: photo.image, playmaker: { goals: 13, assists: 8 } },
          { ...lancesSummary.awards[0].winners[1], userId: 4, username: "Bernardo", playmaker: { goals: 10, assists: 11 } },
        ] },
        { type: "GARCOM", winners: [] },
      ],
    } })))
  const navigation = page.getByRole("navigation", { name: "Cenas do Lances" })
  const scene = page.locator(".lances-stage")
  const back = page.getByRole("link", { name: "Voltar" })
  await expect(back).toBeFocused()
  await expect(back).toHaveCSS("text-decoration-line", "underline")
  await expect(scene.locator("img")).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await expect(scene.getByRole("heading")).toContainText("20 sessões")
  await expect(scene.getByText("84 partidas na temporada.")).toBeVisible()
  await page.getByRole("button", { name: "Avançar" }).click()
  await expect(scene.getByRole("heading")).toContainText("227 gols")
  await navigation.getByRole("button", { name: "Recorde de gols no mês" }).click()
  await expect(scene.getByText("novembro de 2025")).toBeVisible()
  await navigation.getByRole("button", { name: "Recorde de jogadores no mês" }).click()
  await expect(scene.getByText("maio de 2025")).toBeVisible()
  await expect(scene.getByText("novembro de 2025")).toBeVisible()
  await navigation.getByRole("button", { name: "Mais presente" }).click()
  await expect(scene.getByText("90% de presença")).toBeVisible()
  await expect(navigation.getByRole("button", { name: "Garçom" })).toHaveCount(0)
  await navigation.getByRole("button", { name: "Playmaker" }).click()
  await expect(scene.getByRole("listitem")).toHaveCount(3)
  await expect(scene.getByText(longName)).toBeVisible()
  await expect(scene.getByText("12 gols + 9 assistências")).toBeVisible()
  await expect(scene.getByText("21 participações em gols")).toHaveCount(3)
  await expect(scene.locator('img[style*="scale(1.25)"]')).toBeVisible()
  await expect(scene.locator("img")).toHaveCount(2)
  expect(await scene.evaluate((el) => {
    const seal = el.querySelector(".lances-seal")?.getBoundingClientRect()
    return seal && Array.from(el.querySelectorAll("img")).every((image) => {
      const portrait = image.closest("figure")?.getBoundingClientRect()
      return portrait && (seal.right <= portrait.left || seal.left >= portrait.right || seal.bottom <= portrait.top)
    })
  })).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()?.width)
  await settle(page)
  await expect(page).toHaveScreenshot("lances-story-playmaker.png", { fullPage: true })
  await navigation.getByRole("button", { name: "Apito final" }).click()
  await expect(scene.getByRole("heading")).toContainText("Até a próxima")
  await page.getByRole("button", { name: "Rever" }).click()
  await expect(scene.getByRole("heading")).toContainText("Nossa temporada de muito futebol")
  await expect(page.getByRole("button", { name: "Pausar" })).toHaveCount(0)
  await back.focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(`${PELADA}/lances`)
  expect(unmatched).toEqual([])
})

test("Lances holds its playback time during gestures, tab changes and overlays", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await open(page, `${PELADA}/lances/2`, true, "h1")
  const stage = page.locator(".lances-stage")
  const indicator = page.locator('[role="progressbar"] > div')
  const playbackTime = () => indicator.evaluate((el) => Number(el.getAnimations()[0]?.currentTime))
  async function expectPaused() {
    // Chromium can report "paused" one frame before the hold time is committed.
    await expect.poll(() => indicator.evaluate((el) => el.getAnimations()[0]?.playState)).toBe("paused")
    const animation = await indicator.evaluateHandle((el) => el.getAnimations()[0])
    const heldAt = await animation.evaluate(async (clock) => {
      await clock.ready
      const time = clock.currentTime
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return time
    })
    expect(typeof heldAt).toBe("number")
    expect(await playbackTime()).toBe(heldAt)

    async function expectResumed() {
      await expect.poll(() => indicator.evaluate((el, clock) => {
        if (el.getAnimations()[0] !== clock || clock.playState !== "running") return -1
        return Number(clock.currentTime)
      }, animation)).toBeGreaterThan(Number(heldAt))
    }
    return { heldAt, expectResumed }
  }

  await page.getByRole("button", { name: "Dar o play" }).click()
  await expect.poll(playbackTime).toBeGreaterThan(100)
  const box = await stage.boundingBox()
  if (!box) throw new Error("Cena sem área de gesto")
  await page.mouse.move(box.x + box.width * 0.6, box.y + 100)
  await page.mouse.down()
  const gesture = await expectPaused()
  await page.mouse.up()
  await gesture.expectResumed()
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.2, box.y + 100)
  await page.mouse.up()
  await expect(stage.getByRole("heading")).toContainText("227 gols")

  async function setHidden(hidden: boolean) {
    await page.evaluate((value) => {
      Object.defineProperty(document, "hidden", { configurable: true, value })
      document.dispatchEvent(new Event("visibilitychange"))
    }, hidden)
  }
  await setHidden(true)
  const hiddenTab = await expectPaused()
  await setHidden(false)
  await hiddenTab.expectResumed()

  await page.getByRole("navigation", { name: "Cenas do Lances" }).getByRole("button", { name: "Artilheiro" }).click()
  await expect.poll(playbackTime).toBeGreaterThan(100)
  await page.getByRole("button", { name: "Pausar" }).click()
  const manual = await expectPaused()
  const edit = page.getByRole("button", { name: "Editar fotos de Artilheiro" })
  await edit.click()
  await expect(page.getByRole("dialog", { name: "Fotos dos destaques" })).toBeVisible()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("Escape")
  await expect(edit).toBeFocused()
  await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible()
  expect(await playbackTime()).toBe(manual.heldAt)
  await page.getByRole("button", { name: "Continuar" }).click()
  await manual.expectResumed()
  await edit.click()
  const overlay = await expectPaused()
  await page.keyboard.press("Escape")
  await overlay.expectResumed()
  await indicator.evaluate((el) => el.getAnimations()[0]?.finish())
  await expect(stage.getByText("90% de presença")).toBeVisible()
})

test("Lances shares a published summary and opens the exact tied winner by link", async ({ page }) => {
  const path = `${PELADA}/lances/2`
  const image = { image: "visual-home-champions.webp", x: 30, y: 60, zoom: 130 }
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: undefined })
  })
  const unmatched = await open(page, path, true, "h1", (p) =>
    p.route(`**/api/v1/peladas/${PELADA_ID}/seasons/2/summary`, (route) => route.fulfill({
      json: {
        ...lancesSummary,
        publishedAt: "2026-01-01T12:00:00Z",
        title: "Quinta é sagrada",
        cover: image,
        awards: [
          ...lancesSummary.awards,
          ...["GARCOM", "MAIOR_VENCEDOR", "REI_DA_PELADA", "PUSKAS", "BOLA_MURCHA"].map((type) => ({
            type, winners: [lancesSummary.awards[0].winners[0]],
          })),
          {
            type: "PLAYMAKER",
            winners: lancesSummary.awards[0].winners.map((winner, index) => ({
              ...winner,
              playmaker: { goals: 12 + index, assists: 9 - index },
              photo: index === 0 ? image : null,
            })),
          },
        ],
      },
    })),
  )
  const trigger = page.getByRole("button", { name: "Compartilhar", exact: true })
  const dialog = page.getByRole("dialog")
  const preview = dialog.getByRole("img", { name: /^Lances / })
  await trigger.click()
  await expect(preview).toHaveJSProperty("naturalHeight", 1350)
  await expect(preview).toHaveJSProperty("naturalWidth", 1080)
  await expect(preview).toHaveAttribute("alt", /Artilheiro:[\s\S]+Mais presente:[\s\S]+Garçom:[\s\S]+Maior vencedor:[\s\S]+Rei da pelada:[\s\S]+Puskás:[\s\S]+Bola murcha:[\s\S]+Playmaker:/i)
  await expect(dialog.getByRole("button", { name: "Compartilhar imagem" })).toHaveCount(0)
  await page.mouse.move(0, 0)
  await expect(dialog).toHaveScreenshot("lances-share-feed.png")

  const scenes = page.getByRole("navigation", { name: "Cenas do Lances" })
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await scenes.getByRole("button", { name: "Playmaker" }).click()
  await trigger.click()
  const choice = dialog.getByRole("combobox", { name: "Escolher cartão" })
  await expect(choice).toHaveText("Playmaker · Todos os vencedores")
  await choice.click()
  await page.getByRole("option", { name: "Playmaker · João Silva" }).click()
  await dialog.getByRole("radio", { name: "Story · 9:16" }).click()
  await expect(preview).toHaveJSProperty("naturalHeight", 1920)
  await expect(preview).toHaveAttribute("alt", /13 gols \+ 8 assistências/)
  await expect(dialog.getByRole("link", { name: "Baixar imagem" })).toHaveAttribute("download", "lances-2-playmaker-2-story.png")
  const downloadPromise = page.waitForEvent("download")
  await dialog.getByRole("link", { name: "Baixar imagem" }).click()
  expect((await downloadPromise).suggestedFilename()).toBe("lances-2-playmaker-2-story.png")
  await page.mouse.move(0, 0)
  await expect(dialog).toHaveScreenshot("lances-share-story.png")
  const whatsapp = await dialog.getByRole("link", { name: "Enviar texto pelo WhatsApp" }).getAttribute("href")
  const message = new URL(whatsapp ?? "").searchParams.get("text")
  const link = message?.split("\n").at(-1) ?? ""
  expect(new URL(link).pathname).toBe(path)
  expect(new URL(link).searchParams.get("cartao")).toBe("PLAYMAKER:2")

  await page.goto(link)
  await expect(choice).toHaveText("Playmaker · João Silva")
  await expect(preview).toHaveJSProperty("naturalHeight", 1920)
  await dialog.getByRole("button", { name: "Voltar à retrospectiva" }).click()
  await expect(trigger).toBeFocused()
  await expect(scenes.getByRole("button", { name: "Playmaker" })).toHaveAttribute("aria-current", "step")
  await expect(page).toHaveURL(path)
  expect(unmatched).toEqual([])
})

test("Lances share links keep the draft preview gated", async ({ page }) => {
  await open(page, `${PELADA}/lances/2?cartao=ARTILHEIRO%3A2&formato=story`, true, "h1")
  await expect(page.getByText("Prévia para admins")).toBeVisible()
  await expect(page.getByRole("button", { name: "Compartilhar", exact: true })).toHaveCount(0)
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test("Lances keeps the original scene and text options after share failures", async ({ page }) => {
  const path = `${PELADA}/lances/2`
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "canShare", { value: () => true })
    Object.defineProperty(navigator, "share", { value: async () => { throw new DOMException("Cancelado", "AbortError") } })
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: async () => { throw new DOMException("Indisponível", "NotAllowedError") } },
    })
  })
  await open(page, path, true, "h1", async (p) => {
    await p.route("**/api/v1/files/visual-removed-photo.webp", (route) => route.fulfill({ status: 404 }))
    await p.route(`**/api/v1/peladas/${PELADA_ID}/seasons/2/summary`, (route) =>
      route.fulfill({
        json: {
          ...lancesSummary,
          publishedAt: "2026-01-01T12:00:00Z",
          awards: lancesSummary.awards.map((award) => ({
            ...award,
            winners: award.winners.map((winner) => ({
              ...winner,
              photo: { image: "visual-removed-photo.webp", x: 20, y: 70, zoom: 125 },
              profileImage: "visual-home-champions.webp",
            })),
          })),
        },
      }),
    )
  })
  const scenes = page.getByRole("navigation", { name: "Cenas do Lances" })
  const attendance = scenes.getByRole("button", { name: "Mais presente" })
  const trigger = page.getByRole("button", { name: "Compartilhar", exact: true })
  const dialog = page.getByRole("dialog")
  await attendance.click()
  await trigger.click()
  await expect(dialog.getByRole("img", { name: /^Lances / })).toHaveAttribute("alt", /90% de presença/)
  await dialog.getByRole("button", { name: "Compartilhar imagem" }).click()
  await expect(dialog.getByRole("status")).toHaveText("O link abre para membros da pelada.")
  await expect(dialog.getByRole("link", { name: "Baixar imagem" })).toBeVisible()
  await page.evaluate(() => { HTMLCanvasElement.prototype.toBlob = (callback) => callback(null) })
  await dialog.getByRole("radio", { name: "Story · 9:16" }).click()
  await expect(dialog.getByRole("alert")).toHaveText(/Não foi possível gerar o PNG/)
  await dialog.getByRole("button", { name: "Copiar texto" }).click()
  await expect(dialog.getByRole("textbox", { name: "Texto" })).toHaveValue(/90% de presença/)
  await page.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await expect(attendance).toHaveAttribute("aria-current", "step")
})
