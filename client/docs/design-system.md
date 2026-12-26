# Design system

> Tokens, brand and highlight colors, typography, dark mode, CSP, overlays and the mandatory shadcn/ui rules. Part of the [frontend guide](README.md).

## Rules

1. **Semantic tokens only** (`bg-card`, `text-muted-foreground`, `bg-brand`…); primitives are never used in classes. A new token goes in `:root`, and a text token gets a pair in `src/lib/contrast.test.ts`.
2. Use Volt for main actions, Amber for achievements and Emerald for confirmations and finance.
3. Barlow Condensed (`font-display`) is for scores and numbers from 24 px. Use Geist for headings and the named typography scale. The public landing uses Barlow Condensed for its chapter, poster and footer display type.
4. **Every element in the shadcn scope uses `@/components/ui`**; a missing component is added with the CLI, customized with `className` / variants, and `components/ui` changes stay backward compatible.
5. Every screen works in the dark theme and at 375 px.
6. Nothing the CSP blocks: no inline script, `eval`, CDN or cross-origin asset; schemas import `z` from `@/lib/zod`.
7. Before building a component, look for one: the shadcn registry, then a shadcn.io reference ([Component references](#component-references-from-shadcnio)).

## Styling & design system

The [Clean Glass specification](../../docs/plans/2026-12-02-clean-glass-redesign-design.md) defines the foundation. The reference prototype was removed in slice 13 and is available in Git at `717db4b770e4e59886d5220f0a1fbb21c3cfb530`. Colors are semantic HSL triplets in the single `:root` palette in `src/index.css`.

| Layer | Tokens and use |
|---|---|
| Canvas | `.bg-canvas` on the body. `--canvas-from` `#09090C` to `--canvas-to` `#101015`. `--background` is the solid canvas floor. |
| Frame | `.bg-frame` composes `--frame` `rgb(21 21 25)` at `--frame-alpha` 0.68. The inner white edge uses `--frame-line` at 0.07. The desktop shell uses these tokens on the clipped frame. |
| Card | `bg-card` `#1A1A1F` with an inset top sheen. Nested surfaces use `bg-card-elevated` `#24242B` or the tinted surfaces `brand-muted`, `highlight-muted` and `success-muted`. |
| Text and borders | `foreground` `#F7F7F9`, `muted-foreground` `#9E9EA8`, `border` for decorative dividers, `input` for 3:1 control boundaries and `ring` in Volt for focus. |
| Glass | `.bg-glass` uses the frame and `.bg-pop` uses `--pop` `rgb(24 24 30)` at `--pop-alpha` 0.96. Both use 16 px blur below 768 px. On desktop, frames use 24 px and overlays use 28 px to match the prototype. Both fall back to opaque `--frame-solid` `#141418` when blur is unsupported or reduced transparency is requested. |

- **Volt `#B5E42E`** (`brand`, `brand-text`) marks main actions, confirmed points and assists. Brand fills carry `brand-foreground` `#0B0E07` and hover in `brand-hover` `#C4ED4E`.
- **Amber `#F59E0B`** (`highlight`) marks competitions, achievements and goals. On its fill use `highlight-foreground` `#0B0E07`. On dark surfaces use `highlight-text` `#FBBF24`, also aliased by `gold`.
- **Emerald `#34D399`** (`success`) marks confirmations and finance. Use `destructive` and `destructive-soft` for errors and destructive actions. `primary` is the inverted neutral and `accent` is the neutral hover surface.
- **Colors for data:** use `--chart-1` (Volt), `--chart-2` (Amber) and `--chart-3` (slate) in `ChartConfig`. Data and legend colors come from the same config (e.g. `var(--color-<key>)`). Avatar and podium tokens remain available. `bg-night` is the landing's dark chapter surface. Pair it with `text-night-foreground` or `text-night-muted`. The landing gallery uses `bg-paper` for its photo prints. `text-night` is also the QR ink and `bg-paper` provides the white quiet zone for installation, subscription and finance QR codes.
- **Radii:** `rounded-frame` 28 px, `rounded-card` 20 px (24 from md), `rounded-inset` 18 px, `rounded-control` 14 px, `rounded-full` for buttons and pills. The member selection bar keeps a fixed 24 px radius.
- **Shadows:** `shadow-card`, `shadow-frame`, `shadow-menu`, `shadow-dialog`, `shadow-fab` and `shadow-selection` map to CSS tokens. `shadow-fab` serves floating controls and the glass navigation. `shadow-selection` serves the member selection bar. Cards have a top sheen. Menus and dialogs add a 1 px border and a long shadow beneath the top sheen.
- **Typography:** Geist Variable is self-hosted via `@fontsource-variable/geist` in `main.tsx`. The production `preload-sans` plugin preloads the hashed Latin WOFF2 and the subset CSS uses `unicode-range`. Arial in `Geist Fallback` has metric overrides based on Geist Regular. Geist uses 400 for body, 500 for headings and 600 for titles and buttons. In app screens, Barlow Condensed is reserved for numerical display at 24 px and up. Each custom size is registered in both Tailwind and `FONT_SIZES` in `src/lib/utils.ts`.

  | Size | px / line height |
  |---|---|
  | `label`, `caption` | 12 / 16 |
  | `body-sm`, `body`, `body-lg` | 13 / 18, 14 / 20, 16 / 24 |
  | `title`, `stat` (tabular) | 16 / 22, 18 / 24 |
  | `heading`, `heading-lg` | 20 / 26, 24 / 30 |
  | `page`, `page-lg` | 28 / 34, 36 / 42 |
  | `score`, `score-lg`, `hero` | 28, 36, 56 at 1 |
  | `display`, `display-lg` | 32, 48 at 1.05 |

  The landing alone uses fluid Barlow Condensed display sizes `text-chapter` (44–96 px), `text-poster` (56–128 px) and `text-wordmark` (72–340 px). It uses `score` / `score-lg` for large numbers.
- **Dark-only:** `:root` sets `color-scheme: dark` for browser controls, `ThemedToaster` uses dark, and the HTML theme color and manifest use `#09090C`. Contrast tests check 4.5:1 for text, 3:1 for control boundaries and focus rings, AAA on Volt and Amber fills, and alpha composition against both gradient stops plus the opaque fallback.
- **Motion:** anchored popovers enter from the top right with −10 px translation and 0.94 scale over 240 ms on `cubic-bezier(0.16, 1, 0.3, 1)`. Buttons scale to 0.98 on press over 100 ms. Drawers keep the native drag. Reduced-motion users get immediate feedback without spatial motion in these primitives.
- The document is `<html lang="pt-BR">`.
- **Content-Security-Policy** (enforced; `src/lib/csp.ts`, a build-time module the app never imports): the policy is a `<meta http-equiv="Content-Security-Policy">` that the `csp-meta` Vite plugin writes into `dist/index.html` right after `<meta charset>`, before any asset links or scripts. A meta policy can't carry `frame-ancestors`: that one is the nginx header (`ops/nginx/futspring.conf`). Being in `index.html`, a policy change reaches installed PWAs through the update prompt (their service worker serves the precached `index.html` with the headers it was cached with). `default-src 'self'`, `script-src 'self'` (no `unsafe-inline` / `unsafe-eval`), `style-src 'self' 'unsafe-inline'` (style attributes of Radix, recharts, sonner), `img-src 'self' data: blob:` (finance images are object URLs), `connect-src 'self'` + the origin of `VITE_API_URL` (`http://localhost:8080` without it, as `lib/config.ts`) + its `wss:` host when https (older Safari doesn't match WebSockets with `'self'`), `worker-src 'self'`, `base-uri 'self'`, `form-action 'self'`, `object-src 'none'`; `font-src` falls back to `'self'`. Only the build has it (`apply: "build"`): `bun run dev` runs without a policy, `bun run preview` and the visual tests with it. `src/lib/csp.test.ts` checks the policy, that nginx only adds `frame-ancestors`, and, when `dist/` exists (always in CI, which builds before testing), that CSP precedes the same-origin Geist preload, that scripts are external and that fonts stay as files. Fonts are never inlined as `data:` URIs (`build.assetsInlineLimit` in `vite.config.ts`). No `eval` / `new Function`: every schema imports `z` from `src/lib/zod.ts`, which sets zod's `jitless` (zod 4 otherwise probes `new Function` when an object schema is defined, and the policy blocks it). It has to be the module the schemas import: a `z.config` at the top of `main.tsx` ran after the schemas' shared chunk in the build. ESLint forbids importing "zod" anywhere else in `src/`. Images from another origin, inline event handlers or a CDN script would be blocked: keep assets in the build.
- **Composition:** `cn()` from `@/lib/utils` for class names (its tailwind-merge knows the named font sizes, `FONT_SIZES`; add a new size there too, or `text-<size>` is dropped next to a `text-<color>`); `cva` variants for repeated styles (`components/ui/button-variants.ts` has `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `brand` — the main action in Volt, `destructive-ghost` — red text without a fill (`destructive-soft`, 4.5:1 on the card, `destructive-muted` and `success-muted`) for an action that undoes something: "Desistir" in the "Você vai" pill and "Não vou mais" on the session page, with a `destructive-soft/40` border there).
- **Overlays:** `Sheet` (close control labelled "Fechar") for create/edit forms (reference: `pelada/CreatePeladaSheet`), `Dialog`/`AlertDialog` for confirmations and short forms, `Drawer` for mobile bottom panels (chat), `DropdownMenu` / `Command` for menus. Their surfaces use `bg-pop`. Dialogs and bottom sheets use `rounded-frame`, menus and popovers use `rounded-card`, and modal backdrops use `bg-overlay/60–80`. The platform payment form uses a bottom sheet below md and a right sheet on desktop, returning focus to its trigger when it closes.
- **Responsive dialogs:** a short form opened from a list (create a session, invite a player, stars, results) uses `ResponsiveDialog` (`components/ui/responsive-dialog.tsx`: a `Dialog` from md, a bottom-sheet `Drawer` below, one API: `ResponsiveDialog`, `…Content` (`className` for the dialog, `drawerClassName` for the sheet, `bare` when the content lays out its own scroll area), `…Header`, `…Title`, `…Description`, `…Footer` (in the sheet the main action goes on top, full width)). Migrated: `CreateSessionDialog`, `InvitePlayerDialog`, `SetPlayerStarsDialog`, `ResultsDialog`, `FinalizeModal`, `ImportFromMessageModal`, `DeleteDailyDialog`, the ranking's `ComparePlayersDialog`, `PlayerHistoryDialog` and `AttendanceRankingDialog`, and the finance dialogs (`FinanceWhatsAppDialog`, `FinanceReasonForm`, `FinanceReplacementForm`, `FinanceImage` and `FinancePixCard`'s QR zoom); the other `Dialog`s move to it when they are touched. A controlled dialog opened from a menu can pass the persistent menu button ref to `restoreFocus`, as WhatsApp does. `AlertDialog` stays centred (the systems' alert) and the side `Sheet` forms stay as they are.
- **Responsive:** mobile first; the redesign switches to the mobile layout below **768 px (`md:`)**, which is also the shadcn sidebar's `useIsMobile` breakpoint; use `md:` for new layouts. Older screens still use `sm:` and `lg:` for side panels (chat sidebar). Grids go `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`. Check every screen at 375 px.
- Buttons are pill-shaped (`rounded-full` in the base variant); don't override the radius per screen.

### Brand mark

- **The mark:** Gerrard kissing the TV camera, drawn as a one-colour pictogram (camera on its pole, the player's back with the 8). Its vector master is `public/gerrard.svg` (256 grid, `currentColor`, no script, style, link or embedded data); `components/GerrardMark.tsx` draws the same shapes inline and `GerrardMark.test.tsx` keeps both equal, so a change to the drawing changes both files.
- **`GerrardMark`** takes `size` (24 by default) or a `size-*` class and the usual SVG props. Its colour is `currentColor`: set it with a text token (`text-brand-foreground` on the Volt tile, `text-foreground` on a surface), never a hex. It is decorative (`aria-hidden`) unless it gets a pt-BR `title` or `aria-label`, which it needs when it is the only content of a link.
- **`BrandMark`** (`layout/header`) is the mark at 24 px in `text-brand-foreground` on the 28 px Volt tile, beside the Geist `Futspring` in the sidebar, the mobile Home header and `PublicWordmark`; the text names the link, so the tile stays decorative. Below about 20 px the 8 fills in and only the silhouette remains.
- It is a logo, not an interface icon, so it is the one exception to Hugeicons only. The favicon, the PWA icons and the manifest still derive from `public/gerrard.webp`.

### Clean Glass primitives

- `Card` is borderless with the responsive card radius, 20 / 24 px section padding and `text-title` headings. `variant="inset"` uses 16 px padding and a `tone` of `neutral`, `brand`, `success` or `highlight`. `variant="plain"` has a transparent surface.
- `Button variant="ghost"` underlines text on hover (1.5 px at 4 px offset). Icon-only actions can use `size="icon-sm"` (36 px).
- `Tabs` supports `variant="text"` on the list and triggers, with a 2 px active underline at 8 px offset. Triggers use `text-body`. Links share `textTabClass` with `aria-current="page"`.
- `Badge` has a 1 px border, a neutral pill surface and semantic color on its icon or dot. `tone` comes from the feature's typed status map. `count` uses Volt for unread notifications.
- `Item` from the shadcn registry provides unruled rows. Use `variant="hover"` for interactive rows, with `ItemGroup`, `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription` and `ItemActions`.
- `Input`, `Select` and `Textarea` use the control radius. `SearchInput` adds a search icon and requires an accessible label.
- `Table` uses a thin header rule, unruled rows and tabular figures. `variant="ranking"` fixes the column layout. `TableSortButton` draws the sort arrow just left of its label and out of the flow, so the label never moves when the sort changes.
- `ChartTooltipContent variant="pill"` adds a pill surface (a 16 px radius once it lists more than one series) and supports an optional avatar. It applies the `labelFormatter` it receives, from the `Tooltip` or its own props. The `formatValue` callback remains available.

### shadcn/ui usage rules (mandatory)

Before UI work, load the `shadcn` skill. Run its CLI from `client/` (where `components.json` lives).

**1. Scope.** Every element in these categories must use the matching component from `@/components/ui`:

| Category | Components |
|----------|-----------|
| Actions | `Button` (icon-only: `size="icon"` + `aria-label`; links styled as buttons: `<Button asChild><Link/></Button>`) |
| Form fields | `Input`, `Textarea`, `Select`, `Checkbox`, `Calendar`/`Popover` for dates |
| Form structure | `Field`, `FieldLabel`, `FieldError`, `FieldGroup`, `FieldSet`/`FieldLegend` |
| Overlays | `Dialog`, `AlertDialog`, `Sheet`, `Drawer`, `Popover`, `DropdownMenu`, `Command`, `Tooltip` |
| Disclosure / navigation | `Tabs`, `Collapsible`, `Accordion` |
| Feedback / status | `Skeleton`, `Badge`, `Progress`, `Alert`, toasts via `sonner` |
| Data display | `Card`, `Table`, `Item`, `Avatar`, `Separator`, `chart` |

Installed today (plus our own `responsive-dialog.tsx`, see Overlays): accordion (Hugeicons chevron), alert, alert-dialog, avatar, badge, breadcrumb, button, calendar, card, carousel (Embla; Hugeicons arrows, pt-BR labels), chart (`ChartTooltipContent` takes an optional `formatValue(item)`: money shown from its exact string), checkbox, collapsible, command, dialog, drawer, dropdown-menu, field, input, label, popover, radio-group (its indicator is a dot, not the registry's lucide icon), select, separator, sheet, sidebar, skeleton, slider (`trackClassName`, `rangeClassName`, `thumbClassName`, and `thumbProps` for the thumb's `aria-labelledby` / `aria-valuetext`: it carries `role="slider"`), switch, table, tabs, textarea, toggle, toggle-group, tooltip, progress (`indicatorClassName`, e.g. `bg-brand`), tour (from the shadcn.io Ark registry, `ark/tour`: only `tour.tsx` was taken, because its registry dependencies `ark/button` and `ark/dialog` would overwrite ours; adapted to our `Button`/`DialogHeader`/`DialogFooter`, Hugeicons, Tailwind 3 and tokens: `bg-pop` `rounded-frame` content with `shadow-dialog`, `bg-overlay/60` backdrop, `rounded-inset` `border-brand` spotlight; the machine options go to `useTour`; `useTourContext` lives in `tour-context.ts`). Feature variants: toggle `variant="chip" size="chip"` (filter chips), `variant="nav"` (vertical filter rows of the session gallery) and `variant="team"` (results dialog team picker) in `toggle-variants.ts`, Badge `variant="status"`, Badge `variant="mensalista"` (indigo dot) and `variant="diarista"` (neutral outline), rendered by `MembershipBadge`. `sidebar.tsx` was adapted without a cookie. The integrated shell sets 248/48 px and AppLayout persists the state. The primitive keeps `useSidebar`/context in `sidebar-context.ts`, `useIsMobile` from `src/hooks/useIsMobile.ts`; `SheetContent` takes an `overlayClassName`. `field.tsx` was adapted to Tailwind 3 (no container-query orientation). Variants live in `button-variants.ts` / `badge-variants.ts` so the component files only export components.

Not in scope: layout and text elements (`div`, `section`, `main`, `header`, `h1`–`h6`, `p`, `ul`, `img`) and the native `<form>`. Keep those as semantic HTML styled with tokens.

**2. Missing component → add it, don't hand-roll it.** Run `bunx shadcn@latest add <name> --dry-run` first: the registry may want to overwrite existing files (answer "no" unless you mean to update them). This project is on Tailwind 3; if a generated file uses Tailwind 4-only syntax, adapt it before committing.

**3. Customize without forking.** Use `className` (merged with `cn()`) and `variant`/`size`. A style that repeats becomes a new `cva` variant in the `components/ui` file. Don't copy a component's markup into a feature.

**4. `components/ui` is owned code.** Changes affect every screen: keep them backward compatible (add variants, don't change defaults) and check the other usages.

**5. Escape hatch.** A custom interactive component is allowed only when shadcn has no equivalent; build it from Radix/shadcn pieces in `components/<feature>/` with a one-line comment explaining why, and tell the user.

### Component references from shadcn.io

Before building a component, look for a reference, then decide how it enters the project:

1. **Search the registries** from `client/`: `bunx --bun shadcn@latest search <query>`; read the page of a candidate on [shadcn.io](https://www.shadcn.io) with `agent-reach read <url>` (behavior, anatomy, states, accessibility).
2. **Free registry component that fits:** add it with the CLI (`--dry-run` first), then adapt it as rule 2 says: Hugeicons, Tailwind 3, semantic tokens, pt-BR, variants in `*-variants.ts` (reference: `ui/tour.tsx`, taken from the shadcn.io Ark registry without its dependencies that would overwrite ours).
3. **Paid ("Pro") component, or one that doesn't fit:** use it as a reference only and write the component from scratch, authored for the need at hand: its own anatomy, built from our primitives (Radix through `components/ui`) and tokens. Never paste paid source code.
4. **Where it goes:** a primitive in `components/ui/` (owned code, backward compatible); a feature composition in `components/<feature>/`. Name the reference in the PR.

Pelada overview and upcoming sessions reuse `StatValue` for summary counts. Session history, membership groups, and individual invitations use `Item` rows without separators. The gallery uses inset photo radii and the shared authenticated image loader. The chat uses neutral inset bubbles for received messages and `brand-muted` for the caller's messages, with the Volt fill reserved for sending.

## Home compositions

- `StatValue` in `src/components/` composes secondary KPIs with a 28 px icon tile, a neutral 18 px Geist tabular value and a muted label. Group the values directly on the surface in a responsive grid.
- The Home trend uses the shared Recharts tooltip and chart color slots. The transparent chart sits in the same band as the career KPIs, with the average in the legend. The ticket and champion photo share a 16:9 visual area. The Home pelada cover uses a 16:7 crop and the 24 px concave corner.

## Ranking compositions

- **Header:** Ranking and Prêmios write their header into the pelada layout's `headerSlot`: the Geist page title, a 14 px muted subtitle 6 px below it (`12 classificados, ordenados por gols`) and, on Ranking, its actions. From md "Ações" is a 34 px neutral pill (`bg-badge`, 1 px border, chevron) on the title row that opens a `DropdownMenu`; below md the same three actions (Comparar, Histórico, Presença) are pills under the subtitle.
- **Podium:** the three best in the sorted stat, 1st in the middle on an Amber (`highlight`) base with the trophy above a 72 px avatar, 2nd in silver and 3rd in bronze on `card-elevated` bases (120 / 88 / 64 px tall, 150 / 110 / 80 from md, 16 / 6 px radii). Values and places are Barlow `display`; the unit is a caption. An ordered list, read 1st, 2nd, 3rd.
- **Award cards:** all players tied for the lead get the same treatment. The score uses the category unit, with the period percentage shown for Mais presente. Expand the remaining results with the existing collapsible control.
- **Season selector:** Ranking and Prêmios place the same outline pill below the header with a calendar icon and a dropdown. The official dates remain visible next to or below the pill, with an interval label when the latest started season has ended. Choices show their date ranges.
- **Table:** a card with 6 px above a fixed `Table variant="ranking"`: a full `border` rule under the header and no rule between rows; `#` (all positions muted, the podium carries the medals), the player, `J V G A` in equal centred columns (42 px; 44 px from md, beside the open sidebar; 76 px from lg) and, from md, the history button. The sorted column is semibold in Amber for goals and Volt otherwise. The caller's row has a `brand/10` band across the whole row (`brand/[0.14]` on hover), a 2 px Volt inset line at its start and, from md, a "Você" badge. Below md rows are 44 px without avatar, badge or history column.
- **Prêmios:** one card per category (icon tile, name, description). The leader sits on an inset card in the category's colour (Artilheiro Amber, Garçom Volt, Puskás and Bola Murcha neutral) and the next winners are `Item` rows with their place in silver, bronze or muted.

In pelada settings, “Prêmios da pelada” is a settings card with an active count, grouped criterion rows and a shadcn switch for each award. The common card footer handles saving and discarding. The settings card stays readable when its switches are disabled.
- **Ranking dialogs:** comparisons and the history's player are on `Card variant="inset"`; the history totals are a plain value-and-label grid, and its chart follows the chart rules of the [specification](../../docs/plans/2026-12-02-clean-glass-redesign-design.md#11-gráficos): 1.5 px monotone lines without area (goals in Amber, assists in Volt), a dot only on the active point, a vertical grid, axes without lines or ticks and the pill tooltip with the player's avatar.

## Session compositions

- **Header and attendance:** the session date is Geist (`text-page md:text-page-lg font-medium`) beside `DailyStatusBadge`, with the desktop breadcrumb in `AppHeader` via `HeaderSlot`. `AttendanceSummaryCard` uses Barlow `text-display` for the confirmed count, a `Progress` bar and a `success` `Badge` + `destructive-ghost` button (with a `destructive-soft/40` border) once confirmed. `AttendanceList` uses borderless `Card` groups and unruled `Item` rows without dividers.
- **Teams and editor:** `TeamCard` is a borderless `Card` with unruled player rows, an inline ghost rename trigger for players on the team and a neutral `warning` `Badge` for short teams. `TeamsEditorSheet` uses `bg-pop` with `Card` team columns, an inset `Sem time` column and a bottom-sheet `Drawer` to move players on mobile.
- **Live and finished:** `LiveSessionCard` uses the borderless `.bg-gradient-live` surface with a `highlight` status badge and Geist heading; match scores and `ScoreStepper` (`md`/`lg`) keep Barlow `text-score`. `LiveLeagueTable`, `FinalLeagueTable` and `PlayerStatsTable` follow the SofaScore `Table variant="ranking"` layout (thin header rule, unruled rows, Amber 1st-place band and `TableSortButton`). `ChampionHero` renders inline Geist KPIs and unruled `Item` player rows; `DailyAwardsGrid` uses a 2-column grid matching Pelada Prêmios (Artilheiro Amber, Garçom Volt, Playmaker Volt when enabled, Puskás and Bola Murcha neutral); the finalize dialog shows enabled automatic highlights in a brand-accented block before the group picks. `FinishedSessionTabs` uses `Tabs variant="text"`.
- **Session dialogs:** `ResultsDialog`, `FinalizeModal`, `ImportFromMessageModal` and `DeleteDailyDialog` use `ResponsiveDialog` with `restoreFocus` and `Card variant="inset"` groups; `StatusConfirmDialog` stays on `AlertDialog`.

## Finance compositions

- **Tabs and collections:** `FinanceTab` uses `Tabs variant="text"` with Geist section headings (`text-heading md:text-heading-lg`), borderless `Card` containers and unruled `Item` rows. Settled amounts use Emerald (`text-success`). Member debt uses the neutral foreground.
- **Collection detail and cash:** `FinanceListDetail` and the Cash tab place their hero figure directly on the frame in Barlow (`text-display` / `text-display-lg`, ≥ 24 px), paired with `StatValue` inline KPIs in `FinanceListDetail`. `FinanceListDetail` and `FinanceMemberChecklist` use `SearchInput` and unruled rows (`bg-brand-muted` when selected); The finance `SelectionBar` opts into `rounded-card bg-card-elevated shadow-dialog`. `FinanceHistory` groups cash inflows (Emerald icon tile and amount), outflows and audit entries inside borderless `Card`s without dividers.
- **Pix, settings, quick report and overlays:** `FinancePixCard` renders on `Card` (or `Card variant="inset"` inside sheets and collapsibles) with an Emerald Pix header and `bg-paper` QR quiet zone. `FinanceSettings` uses Clean Glass `Card` sections with `rounded-inset` visibility choices and unruled template `Item` rows. `FinanceQuickReportPage` renders a borderless `Card` with Barlow `text-display` amount and Emerald status feedback. Finance dialogs (`FinanceWhatsAppDialog`, `FinanceReasonForm`, `FinanceReplacementForm`, `FinanceImage`, QR zoom) use `ResponsiveDialog` with `restoreFocus`, `FinanceReceiveAllDialog` stays on `AlertDialog`, side forms stay on `Sheet`, and `FinanceTour` uses `bg-pop` `rounded-frame` content with an 18 px `rounded-inset` spotlight.

## Auth and public flow compositions

- **Landing (`/`):** follows `32d0691` with the Clean Glass palette. Chapters touch the viewport edges and use their own content padding. The Barlow headline and session preview sit beside and over the oversized Volt circle, respectively. On wide screens, the match day is four tall, contiguous fields in dark, Volt, Amber and night, each with a session preview above its caption. The team draw, management demos, prices and FAQ use the full-width grid. The champions chapter places two paper-framed prints around the centered Barlow title and continues into the full-width carousel on the same Amber surface. The Volt closing chapter shows the new-pelada preview. The night footer opens with large account links and ends with the oversize wordmark. Use matching foreground tokens on every field and retain the dark shadcn demo cards. The hero opens with `.landing-shutter` and its text and preview enter with `.landing-rise`. On scroll, `useReveal` reveals each chapter once, staggering by `--reveal-index`. Focused controls reveal immediately. Reduced motion skips the hero and scroll motion, and updates the draw and plan prices instantly.
- **Public split layout (`AuthLayout`):** sits directly on the dark `.bg-canvas` with `PublicWordmark` (`<BrandMark />` + Geist `Futspring`, a link to `/`) at the top left and a left-aligned `440 px` main column. From `lg`, the right half sits inside a padded `rounded-frame` panel: a translucent `.bg-frame` container for `AppDownloadPanel` on `/auth` (with its QR quiet zone in `rounded-inset bg-paper`), or the framed `/pele.jpg` panel on recovery, verification, unsubscribe, share-link preview, `/instalar` and 404 screens.
- **Public headers and forms (`AuthHeader`, `AuthTextField`, `BackToLogin`):** single-purpose public screens open with a left-aligned `AuthHeader` (Geist `text-page md:text-page-lg` and an optional semantic `rounded-inset` icon badge) above a borderless `Card`. `/auth` switches between login and registration with underlined `textTabClass` links. `AuthTextField` wires `aria-describedby` to `FieldError` and `FieldDescription` and keeps the password show/hide control. `NotFoundPage` pairs Barlow `text-hero` `404` with a Geist `Bola fora` heading.
- **Install (`/instalar`, `components/install/InstallSteps`):** `AuthHeader` with the Volt phone badge above one borderless `Card` per context. Step cards hold an `<ol>`: a neutral 28 px `card-elevated` number, the instruction in `text-body` foreground (`strong` at 600) and, on the right, a 36 px `card-elevated` tile with the icon of the button to tap. The Android prompt is a full-width Volt `Button size="lg"` (auto from md); the in-app notice explains first and ends with an outline "Copiar link"; the desktop QR Code sits centred in a `rounded-inset bg-paper` quiet zone; the platform chips (`ToggleGroup variant="chip"`) are left-aligned below.
- **Legal pages (`LegalDocumentPage`):** a reading page on the canvas, not `AuthLayout`: `PublicWordmark`, a Geist `text-page md:text-page-lg` title, a muted caption with the version and a muted `text-body-lg` intro. Sections are `text-heading` titles with a muted number over `text-body-lg` foreground text in a column of about 632 px. The "Nesta página" index (`text-label`) is a borderless card below lg and a sticky left column from lg (muted links that brighten on hover and focus). It ends with an outline link to the other document and a ghost "Voltar ao início"; a `[PLACEHOLDER]` still waiting for the owner's value is a `warning` mark.
- **Invitations (`InvitationPreview`, `InvitationDetails`):** use Geist headings and `rounded-inset` avatars/details (`Card variant="inset"`). `/invitations/:id` renders inside the private shell with `PageContainer width="narrow"`, `PageHeader` (`Início > Convite`), and `InvitationsPopover`-aligned Volt accept / bordered `destructive-ghost` decline actions.

## Antipatterns

Don't introduce these. Numbers are shared by the whole frontend ([index](conventions.md#antipatterns-by-topic)). "Found in" lists where one still exists: fix it when the change is small, otherwise tell the user.

| # | Don't | Do instead | Found in |
|---|-------|-----------|----------|
| 1 | Hand-rolled modals (`fixed inset-0 bg-black/50`): no focus trap, Esc or aria | `Dialog` / `AlertDialog` / `Sheet` | — |
| 2 | Raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<label>` | `Button`, `Input`, `Select`, `Textarea`, `Label`/`FieldLabel` | — |
| 3 | Raw palette colors, hex values, `text-white`/`bg-black` on surfaces, theme-specific raw values | Semantic tokens; new tokens in the dark palette in `index.css` | — |
| 4 | Retyping the brand color, or `text-white` on a brand fill | `<Button variant="brand">`, `bg-brand text-brand-foreground`, `text-brand-text` for brand-colored text | — |
| 24 | Mixing icon libraries | Hugeicons only (`HugeiconsIcon` + `@hugeicons/core-free-icons`); the brand mark `GerrardMark` is a logo, not an icon | — |
| 27 | Chart configs that disagree with the data colors | One color source (tokens) for config and data | — |
