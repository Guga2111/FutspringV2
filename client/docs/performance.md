# Performance

> Code splitting, requests, memoization, images, lists and realtime. Part of the [frontend guide](README.md).

## Performance

- **Code splitting:** every page is `React.lazy`; keep heavy libraries (recharts, tanstack table) inside the pages that use them. A dialog that pulls a heavy library into a page is lazy-loaded on first open (reference: `PlayerHistoryDialog` in `PeladaDetailPage`).
- **Requests:** never fetch in a loop per item; ask the backend for an endpoint that returns what the screen needs (as `nextDailyDate` and `/users/{id}/peladas` do).
- Don't load every tab up front when a tab is expensive; fetch on first open.
- After a mutation, merge the returned DTO into state instead of refetching the whole detail when the endpoint already returns it.
- `await` only functions that return a promise; a refetch must return its promise if the caller waits for it.
- **Memoize** derived lists that sort/filter on every render (`useMemo`), and stabilize callbacks passed to effects (`useCallback`). Don't sprinkle `React.memo` without a measured problem.
- **Images:** `loading="lazy"` and explicit `width`/`height` on avatars, banners and photos below the fold; keep static assets small: resized WebP, not full-size PNG (the in-app brand mark is the inline `GerrardMark` SVG, under 1 KB, from the master `public/gerrard.svg`; the favicon `public/gerrard.webp`, about 5 KB; `public/logo-64.webp` is no longer referenced by the app).
- **Lists:** paginate long histories (chat, match history) rather than rendering everything.
- **Debounce** search inputs (300 ms, as `InvitePlayerDialog` does).
- **Realtime:** there is no polling. The bell is live (one STOMP connection per user, `RealtimeProvider`); session pages update only on reload or after the user's own mutation. If polling is added, put it in the feature hook, pause it when the tab is hidden (`visibilitychange`), stop it when the daily is `FINISHED`/`CANCELED`, and clear the interval on unmount.

## Scroll and blur budget

- Keep at most three visible blur layers. Desktop normally has the scrolled header and one overlay. Mobile can have the scrolled header, the dock and one overlay.
- Use the foundation's `.bg-glass` (24 px in the desktop header, 16 px on mobile) and `.bg-pop` (28 px on desktop, 16 px on mobile). The frame and chat trigger are translucent without blur. Cards, list rows and avatars never blur the content behind them.
- The header changes appearance at 8 px of scroll. Its passive listener only changes the header's attribute when crossing that threshold. Glass has an opaque fallback for reduced transparency or unsupported backdrop filters.
- Measure scroll in Chromium with playwright-cli at 375 px and 4× CPU slowdown, top to bottom on `/home`, `/pelada/1/ranking` and the landing (`/`), against the same run on `origin/dev`. Require zero new long animation frames over 50 ms and an average frame time within 10% of the baseline. Use five passes per build and collect `requestAnimationFrame` intervals and `long-animation-frame` entries.
- The landing uses solid chapters without backdrop blur and lazy-loads the champion photos. The carousel shows each full photo against a solid surround, so it needs one image layer per slide. The hero clips the oversized circle to its own bounds and plays the shutter once. The rising hero lines and scroll reveals use opacity and translation. Each chapter’s observer disconnects after the reveal. Reduced motion skips the shutter and reveals, with all landing content visible immediately.

## Antipatterns

Don't introduce these. Numbers are shared by the whole frontend ([index](conventions.md#antipatterns-by-topic)). "Found in" lists where one still exists: fix it when the change is small, otherwise tell the user.

| # | Don't | Do instead | Found in |
|---|-------|-----------|----------|
| 9 | Fetching once per item in a loop | A backend endpoint shaped for the screen | — |
