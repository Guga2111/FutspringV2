# Routing

> Every route of `App.tsx`, what each page shows and who can open it, plus the app shell. Part of the [frontend guide](README.md).

## Rules

1. Every page is `src/pages/<Name>Page.tsx` with a **default export**, loaded with `React.lazy` in `App.tsx`.
2. Public routes are `<ErrorBoundary>` → page; private routes are children of the one layout route (`<ErrorBoundary>` → `<PrivateRoute>` → `<AppLayout>`), each child wrapped in its own `<ErrorBoundary>`.
3. A private page renders in `PageContainer` with its title in `PageHeader` (`PeladaPageHeader` in a pelada area); it never renders a nav bar.
4. In-app navigation uses `useNavigate()` / `<Link>`.
5. No placeholder links or fake UI: a real route, or a control disabled with "Em breve".

## Routing (`App.tsx`)

| Path | Page | Access | What it is |
|------|------|--------|------------|
| `/` | `LandingPage` | public | the landing page (colour chapters, team draw demo, prices, FAQ); redirects to `/home` when logged in |
| `/auth` (`?tab=login\|register`) | `AuthPage` | public | login and registration with underlined Entrar / Criar conta tabs in Clean Glass `AuthLayout` and the framed app download panel from `lg` |
| `/forgot-password` | `ForgotPasswordPage` | public | asks for a reset link |
| `/reset-password?token=` | `ResetPasswordPage` | public | the reset link from the e-mail |
| `/verification-email` | `VerificationEmailPage` | public | asks for (or resends) the e-mail verification link |
| `/verify-email?token=` | `VerifyEmailPage` | public | verifies the e-mail with the account password |
| `/notifications/unsubscribe?token=` | `NotificationUnsubscribePage` | public | the "Desativar" link of a notification e-mail |
| `/instalar` | `InstallPage` | public | how to install the app, per device (`usePwaInstall` context), in the Clean Glass `AuthLayout` with the framed photo from `lg` |
| `/invitations/:id` | `InvitationPage` | private | one individual invitation in `PageContainer width="narrow"` with `PageHeader` breadcrumb: accept / decline |
| `/join/:token` | `JoinPeladaPage` | public | the share link's preview and "Entrar na pelada" |
| `/home` | `HomePage` | private | calendar date, career KPIs and goals/assists across the last eight sessions, next session ticket with quick confirmation, last finished session recap, season renewal notices for admins, bump alerts, pelada covers, install and push prompts |
| `/peladas` | `PeladasPage` | private | the caller's peladas as a list (the mobile "Peladas" tab) |
| `/notificacoes` | `NotificationsPage` | private | the notification panel as a page (the mobile "Avisos" tab) |
| `/pelada/:id` | `PeladaDetailPage` (layout) → `PeladaOverviewPage` | private | the pelada layout ([navigation.md](navigation.md)); its index shows the banner, member and duration KPIs, the next session, recent sessions and area shortcuts |
| `/pelada/:id/membros` | `PeladaMembersPage` | private | member rows grouped by membership type, filters, member actions and bulk selection (admins), invite |
| `/pelada/:id/sessoes` | `PeladaSessionsPage` | private | next session and history by month or as a gallery of finished sessions |
| `/pelada/:id/ranking` | `PeladaRankingPage` | private | podium of the sorted stat and the J V G A table with the caller's row and a season selector shared with Prêmios; compare players, player history and attendance ranking |
| `/pelada/:id/lances` and `/pelada/:id/lances/:seasonId` | `LancesPage` | members; draft content requires admin | edition history and admin appearance editor, dedicated scene viewer for a published edition or admin preview, with publication, highlight photo editing and sharing for published editions |
| `/pelada/:id/premios` | `PeladaAwardsPage` | private | the award categories, each with its leader and the next winners |
| `/pelada/:id/financeiro` (`/:listId`) | `PeladaFinancePage` | private | the finance area, optionally with one collection open ([finance.md](finance.md)) |
| `/pelada/:id/financeiro/:listId/paguei` | `FinanceQuickReportPage` | private | the WhatsApp quick payment report, outside the pelada layout |
| `/pelada/:id/convites` | `PeladaInvitationsPage` | private (admin) | share link and individual invitations in Pendentes and Histórico tabs |
| `/pelada/:id/assinatura` | `PeladaSubscriptionPage` | private (creator) | the subscription state, Pix checkout and payments |
| `/pelada/:id/chat` | `PeladaChatPage` | private | conversation page, opened from the mobile header below md; shared desktop links also work |
| `/pelada/:id/settings` | `PeladaSettingsPage` | private (admin) | the pelada's settings cards, outside the pelada layout |
| `/daily/:id` | `DailyDetailPage` | private | a session: attendance, teams, live results, finished summary |
| `/profile/:id` (`?aba=historico\|peladas`) | `ProfilePage` | private | a player's profile: KPIs, form, performance, history, peladas |
| `/settings` | `AccountSettingsPage` | private | the account: profile, password, notifications, deletion; "Painel admin" and "Sair" |
| `/settings/notifications` | `<Navigate replace>` | private | old links → `/settings#notificacoes` |
| `/admin` | `AdminOverviewPage` | private (platform admin) | monthly revenue, inline KPIs, attention links and a 12-month revenue chart |
| `/admin/peladas` (`?estado=`) | `AdminPeladasPage` | private (platform admin) | peladas by subscription state, searchable, with a desktop table and mobile rows |
| `/admin/peladas/:id` | `AdminPeladaPage` | private (platform admin) | one pelada's subscription, actions, payments and history; record payment in a bottom sheet on mobile and a side sheet on desktop |
| `/admin/pagamentos` | `AdminPaymentsPage` | private (platform admin) | payments in a period |
| `/admin/usuarios` | `AdminUsersPage` | private (platform admin) | accounts, searchable |
| `/termos`, `/privacidade` | `TermsPage` / `PrivacyPage` | public | legal documents (`components/legal/`) in a reading column, with the section index in a card below `lg` and a sticky column from `lg` |
| `*` | `NotFoundPage` | public | "Bola fora" |

## App shell and adding a page

- Every page is `React.lazy` with a default export. Public routes: `<ErrorBoundary>` → page. Private routes are children of one **layout route** whose element is `<ErrorBoundary>` → `<PrivateRoute>` → `<AppLayout>`; each child is `<ErrorBoundary>` → page.
- `AppLayout` keeps the private shell on screen while the page's `Suspense` boundary loads. It also shows the offline alert above the page. From md the canvas is viewport-height (`100dvh`) and the 28 px rounded, translucent frame clips its sticky header with `clip-path`. `[data-app-scroll]` owns page scrolling. Below md the shell uses the [window and mobile navigation](navigation.md#mobile-shell). `ScrollToTop` resets the active scroll surface on pathname changes. Settings hash links wait for their content and clear the sticky header using desktop scroll padding or mobile scroll margin.
- The desktop `AppSidebar` places Início and Minhas peladas directly on the canvas. It expands to 248 px and collapses to 48 px (`localStorage.sidebar_open`). The collapsed mark reveals the toggle on hover or keyboard focus, and the active link is underlined. The pelada rows show the next date and confirmed spots. The "+" opens `CreatePeladaSheet`.
- `AppHeader` sits inside the scrolling frame. After 8 px of scroll it reveals the glass capsule. The page supplies breadcrumb or pelada context and area links through `HeaderSlot`. The header actions are Convites (`MyInvitationsContext`), the notification bell, the pelada settings link for an admin and `UserMenu` (Perfil, Admin for a platform admin, Configurações and Sair).
- `AppLayout` loads the user's peladas once (`useMyPeladas`) and shares them through `MyPeladasContext` (`useMyPeladasContext()`: `peladas`, `loading`, `error`, `reload`, `updateNextDaily`, `updateSeasonRenewal`, `openCreatePelada`), used by the sidebar and the Home page.
- `PrivateRoute` shows a shell-shaped skeleton while the boot refresh restores the session (`restoring`), then lets a session user in or sends to `/auth` (keeping `from`); an expired access token is caught by the 401 interceptor, which refreshes it.
- Pages don't render a nav bar. Their `<main>` is `PageContainer` (1200 px maximum (720 px for narrow pages) and 32 px between sections for every private page, its skeletons included) and their title goes through `PageHeader` (`PeladaPageHeader` in a pelada area); they use the `.page-enter` fade on their root.
- To add a private page: create `pages/<Name>Page.tsx` (default export), add the lazy import and a child `<Route>` under the layout route in `App.tsx`, and link to it from the sidebar or the page that leads to it.

## Page behavior to keep

What the code of each page must keep doing; most of it is coupled to the backend or to another screen.

**Auth and public links**

- `/pelada/:id/lances/:seasonId?cartao=…&formato=…` opens a published edition in its share dialog after the existing membership and summary requests succeed. The card value is `resumo`, the award type, or the award type and winner joined by a colon. Identified winners use their user ID. Closing removes the two parameters and returns focus to Compartilhar without restarting the story. The current snapshot determines which card values are available.
- `/auth`: switching `?tab` via the underlined tabs or bottom prompt replaces the history entry, keeps `returnTo`, and drops `expired=1` when switching to registration; `?expired=1` shows "Sua sessão expirou". Login returns to the full local `returnTo` or `location.state.from` (path, query and hash), never an external destination (`utils/authReturn.ts`). Registration never logs in: it opens `/verification-email`. The terms checkbox is required and the request sends `termsVersion: LEGAL_VERSION`; an outdated version (409), a wrong password or an e-mail in use land on the form's root `Alert`.
- `/forgot-password` shows the same text whether or not the account exists; the sent state is `formState.isSubmitSuccessful`.
- `/reset-password`: success logs out the local session (the backend revoked every token) and goes to `/auth?tab=login`; without `token`, "Link incompleto".
- `/verify-email` verifies only on an explicit submit with the account password; tokens are never stored in the browser or reported.
- `/notifications/unsubscribe` POSTs the token when it opens (never a GET that changes anything: mail scanners open links), works logged out and with an expired stored session, and only turns e-mails off; re-enabling goes through the logged-in settings.
- `/join/:token` never joins by itself (not after login or registration either), and closing it never declines; a 410 says the link expired or was revoked. The preview shows no private photo.
- `/invitations/:id`: a pending invitation past its expiry reads as expired; a 403 offers "Entrar com outra conta".
- `/instalar` shows steps with the icon of the button to tap, never screenshots (they age with every iOS); the chips at the bottom override the detection.

**App pages**

- `/home`: the earliest upcoming session is selected by start instant across pelada time zones. Confirming or withdrawing keeps the ticket visible. Other upcoming sessions are available from their pelada covers. The season notice uses the server's dates. “Alterar datas” opens a centered dialog on desktop and a bottom drawer on mobile. A confirmed period stays visible until it starts. The first season in pelada settings shows its saved dates without an editor after its closing boundary or after the successor is confirmed. The mobile create action is in the bottom tabs. Dismissing the install card stores `localStorage.install_card_dismissed` for 30 days. Pull to refresh reloads peladas, invitations, totals and the Home session summary.
- `/peladas` reads `MyPeladasContext` only (no request of its own); `/notificacoes` refreshes the list when it opens.
- `/pelada/:id/membros`: the selection survives search and filters; each bulk action counts only the members it changes and is disabled with a hint when nobody would change or the mensalista limit would be passed; Remover / Remover admin skip the creator and the caller. "Convidar jogador" matches a name or a **full** e-mail (the API never matches an e-mail fragment) and creates a pending invitation, never a member.
- `/pelada/:id/sessoes`: the Lista / Galeria choice is in `localStorage.sessions_view`; gallery counts are computed inside the chosen range.
- `/pelada/:id/ranking`: sorting a column (click or Enter) flips it, another column starts from the highest, ties keep the API order, and the podium follows the sorted stat. Comparar, Histórico and Presença sit in the "Ações" menu from md and as three pills below it. ⌘K opens the command palette (also "Todos os comandos" in "Ações"), and its shortcuts only listen on this page. `PlayerHistoryDialog` is lazy-loaded.
- `/pelada/:id/convites` and `/pelada/:id/settings` are admin only and `/pelada/:id/assinatura` creator only: anyone else opening the URL gets an access-denied state with a link back. Without a configured Pix the checkout shows "Pagamento por Pix indisponível…" and no button; "Já fiz o Pix" is disabled for the plan already informed.
- `/pelada/:id/settings`: each card sends only its own fields; Transferir and Excluir are creator only and confirmed by typing the pelada's name; the capacity warning never removes anyone. Temporadas shows the first season and allows admins to change its end in a writable pelada. The interseason settings card explains each option before saving, with a single column on mobile and two on desktop. The sticky section index scrolls the app frame.
- `/daily/:id`: "Iniciar sessão" is disabled while the teams can't start; with short teams or players without a team the confirmation lists them. While the pelada isn't writable every admin action is disabled except Cancelar sessão and removals from the attendance list; the player's own withdrawal stays enabled too.
- `/profile/:id`: the underlined tabs keep their selection in `?aba`. Career KPIs use a stat row, and the history uses a sortable fixed table on large screens and session links on smaller screens. Another user's profile only opens when you share a pelada (403 → "Perfil restrito").
- `/settings`: the hash opens its card (`useScrollToHash`); profile and photo changes merge into the session user at once; a password change logs in again with the returned token; the Push switches stay disabled until this device is active; deletion is blocked while `GET /users/me/deletion-blockers` lists anything, and a 409 reloads the list. Escape or Cancel returns focus to the deletion button when it is available.
- `/admin*`: the desktop shell shows the breadcrumb and the page shows underlined links between the four areas. An API 404 renders “Bola fora” at the requested URL, without the panel navigation or data. The general 404 is handled separately by the wildcard route. The peladas list keeps `?estado` in the URL and resets to page 1 when a filter changes. The payments list links to the pelada because the payment registration needs its subscription and prices. Each pelada detail owns its in-flight command responses, so a late response cannot replace the details of a different pelada after navigation.
- `/termos`, `/privacidade`: changing their text (`components/legal/content.ts`) bumps `LEGAL_VERSION`, mirrored by the backend's `LegalTerms.CURRENT_VERSION`.

## Antipatterns

Don't introduce these. Numbers are shared by the whole frontend ([index](conventions.md#antipatterns-by-topic)). "Found in" lists where one still exists: fix it when the change is small, otherwise tell the user.

| # | Don't | Do instead | Found in |
|---|-------|-----------|----------|
| 13 | `window.location.href` for in-app navigation | `useNavigate()` / `<Link>` (the 401 interceptor is the accepted exception today) | `context/AuthContext.tsx:101` |
| 22 | Placeholder links / fake UI | Real routes, or disabled with "Em breve" | — |
