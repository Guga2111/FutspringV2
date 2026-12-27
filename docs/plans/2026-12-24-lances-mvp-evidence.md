# Lances MVP evidence

## #304 — Pelada seasons and historical backfill

The [approved design](2026-12-24-lances-temporadas-design.md) covers this database foundation. The worktree started at `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`, the confirmed integration SHA. Remote `feat/lances-mvp` and `main` both had this SHA at implementation start, and both had V25 as their last migration.

### Validation

| Command | Evidence |
| --- | --- |
| `git ls-remote origin refs/heads/main refs/heads/feat/lances-mvp` and `git ls-tree origin/main:core/src/main/resources/db/migration` | Both refs matched the approved starting SHA. V26 was available and V1–V25 are unchanged. |
| `./mvnw test` in `core/` at `b069f2d60b8f2900ccf0160e4e3eaff60db9a0b7`, with Java 25.0.2 and Docker Testcontainers | `BUILD SUCCESS`. Surefire ran 1,269 tests with 0 failures, 0 errors and 0 skips on 2026-12-24. The full run includes PostgreSQL 17.12, all 19 migration-data cases, all 4 Flyway and HTTP cases, and all 10 scheduler unit cases. |
| `bun install --frozen-lockfile --offline` and `bun run lint && bun run build && bun run test` in `client/` | Install, lint and build passed. Vitest passed 571 tests in 62 files. ESLint reported its existing React Compiler compatibility warning in `MatchHistoryTable.tsx` with zero errors. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 81 Markdown files checked with zero broken links. No diff whitespace errors. |

Dark-mode UI checks at 375 px and 1280 px apply to screen changes. This task changes the backend and its documentation.

### Security review

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` reviewed integration base `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5` and code head `b069f2d60b8f2900ccf0160e4e3eaff60db9a0b7`. The review verified same-pelada foreign keys, denial of direct client-role access, subscription and membership checks under the pelada lock, concurrent slot writes and preservation of historical data. The restricted report is `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-24_304.md`. The subsequent PR commit updates this evidence only.

### Deployment considerations

V26 uses PostgreSQL 17 and requires `btree_gist` to be present or installable by the migration role. The backfill and index take locks on the session table. Validation used disposable databases. Sessions written after the backfill have a null season until a subsequent flow assigns them. All-time history includes those sessions.

## #305 — First season on pelada creation

The [design](2026-12-24-lances-primeira-temporada-design.md) records the selected calendar and settings behavior. The worktree started at `676104ffe81c4a5e8455d1a7b9e18299164ab35b`, the integration SHA confirmed by the coordinator and returned by the remote. Remote `main` was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`.

| Command | Result |
| --- | --- |
| `git ls-remote origin refs/heads/main refs/heads/feat/lances-mvp` and `git ls-tree` on both migration directories | Main ends at V25 and integration at V26. V27 is additive and V1–V26 are preserved. |
| `./mvnw test` with Java 25.0.2 and Docker Testcontainers | 1,274 tests passed with zero failures, errors or skips. PostgreSQL 17.12 ran 20 migration-data cases and 5 Flyway/HTTP cases covering the December 31 boundary in Recife, another local year for the same instant, malformed dates, preserved settings, member and cross-pelada denial, and the stored exclusive end. The read-only suite covers HTTP 402. |
| `bun run lint && bun run build && bun run test` | Lint and build passed with existing React Compiler and build warnings. Vitest passed 577 tests across 62 files. |
| `PLATFORM=linux/amd64 bun run test:visual:update` and `bun run test:visual:docker`, filtered to pelada settings, create sheet and edit first season | Six cases across mobile-dark and desktop-dark. Four affected reference PNGs refreshed in the official Playwright image. The creation regression checks that the date error leaves other field values in place and the retry sends the selected date. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 82 Markdown files and zero broken links or diff whitespace errors. |

### Browser checks

`playwright-cli` ran the dark Chromium matrix against the local API, PostgreSQL and Redis. The calendar opened from the keyboard and returned focus to its trigger on Escape. The API persisted the configured period after a page reload. The console reported the existing SockJS unload-policy message.

| Surface | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| Create from `/home` | No horizontal overflow | No horizontal overflow |
| `/pelada/:id/settings#temporadas` | No horizontal overflow | No horizontal overflow |

Screenshots are in the local `output/playwright/lances-305/` directory. The Impeccable detector reported zero findings in the changed screens and field.

### Security review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` assessed the authenticated creation and edit inputs, atomic writes, parent scoping, role and subscription checks under lock, and V27 integrity constraints. Restricted report: `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-24_305.md`.

Apply V27 before starting the new backend. The migration leaves the V26 historical seasons unmarked. While an older API binary is serving traffic, peladas it creates lack the creation season and appear with the empty settings state. A browser sheet opened across a local date change may require selecting a new end after validation. The dev seed has an existing detached-entity error in `SubscriptionService.start`; the local UI run used the synthetic users already seeded and restarted the API without reseeding.

## #306 — Season closure and renewal

The [design](2026-12-24-lances-renovacao-design.md) covers the local-day boundary, admin review window and default renewal. The worktree and remote integration target both started at `edf51f419b70414bbd063ba08a49e423533f6006`. Remote `main` was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. Both refs were rechecked before opening the PR. Integration ends at V27 and main at V25. V28 was free on both refs, and V26 and V27 are unchanged.

| Command | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 ./mvnw test` in `core/` | 1,281 tests passed with zero failures, errors or skips. PostgreSQL 17.12 ran 20 migration-data cases and 8 Flyway/schema/HTTP cases. It covered a linked game on the last local date, closure at midnight in Recife and Kiritimati, replay, leap-day fallback, concurrent confirmation and editing, stale first-season proposals and wrong-tenant requests. The subscription suite covers 402 and the summary test validates a constant number of statements. |
| `bun run lint && bun run build && bun run test` in `client/` | 582 Vitest checks across 62 files passed. Build and lint passed with the existing React Compiler and build-tool warnings. |
| `PLATFORM=linux/amd64 bun run test:visual:update --grep season.renewal --workers=1` | Six reviewed reference images for proposed, confirmed and edit states in the two dark projects. The new regression changes both dates, checks month navigation and verifies Escape and focus restoration. |
| `PLATFORM=linux/amd64 bun run test:visual:docker` with `--workers=1` and grep for renewal, home, home ticket, pelada settings and first-season edit | Ten checks passed. An earlier run with two workers hit the desktop home-ticket timeout during image hover. The existing test passed in the final run at both widths. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 83 Markdown files, zero broken links and zero whitespace errors. |
| `impeccable detect` on the five affected UI sources | No source findings. Browser visual inspection covered the rendered positions, color and focus. |

### Dark browser checks

`playwright-cli` ran `/validar-ui` against this worktree's API, a disposable PostgreSQL 17 database and Redis. Confirmation and later editing both survived page reload. A read-only pelada showed dates with neither action, and a regular member saw no renewal notice. The only console error was the existing SockJS unload-policy message.

| Surface | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| `/home`, proposed and confirmed | No horizontal overflow | No horizontal overflow |
| `/home`, edit dates | Bottom drawer, keyboard focus and Escape verified | Centered dialog, keyboard focus and Escape verified |
| `/pelada/:id/settings#temporadas`, first season with a successor | Edit control absent, no horizontal overflow | Edit control absent, no horizontal overflow |

Local screenshots are in the ignored `output/playwright/lances-306/` directory. The notice includes the pelada name when several peladas appear together. The editor describes date selection because session assignment ships in #307.

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` reviewed base and merge base `edf51f419b70414bbd063ba08a49e423533f6006` and implementation `0058a6cf797edb40767a13d3013b3b77728540f5`. The review covered admin and tenant checks, subscription guards, stale writes, calendar concurrency and V28 integrity. It found no unresolved issues in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_306.md`. The later commit adds this evidence only.

Apply V28 before the new backend starts. When the job has been offline, it fills missed default periods on recovery. A legacy pelada with no stored season has no period to close. During an API outage the job cannot persist closure until service resumes. No production-size backfill was timed.

### Follow-up for future sessions imported by V26

The integration target is still `edf51f419b70414bbd063ba08a49e423533f6006`. Two fixed-clock HTTP tests reproduced the missing offer on the previous PR head `ec006f835d42e2bdd852d24b3384c526d7741798`. A V25 fixture with a final-day game and future scheduled sessions produced V26 calendars for 2026, 2027 and 2029. Applying V27 and V28 preserved the row IDs and game links.

The offer now uses the last season that has started in the pelada's calendar. When the suggested January 1 already has an imported calendar, confirmation reuses its ID and compatible changes preserve all in-calendar sessions. The old dates remain the default for that import. The regression demonstrates a November game preserving the December end after an October closing the preceding year. An import farther out caps new periods and leaves intervening years eligible. Pre-existing explicit links outside a season's dates remain attached.

| Command | Result |
| --- | --- |
| `./mvnw -Dtest='FlywayMigrationTest#renewalReusesTheAdjacentBackfillWithoutLosingScheduledGames+unansweredRolloverKeepsAdjacentBackfillAndFillsTheGapBeforeDistantBackfill' test` on the previous implementation with the new regressions | Both cases failed because the home API omitted the renewal offer. |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 ./mvnw test` on the final code | 1,284 passed, zero failures, errors or skips. PostgreSQL 17.12 ran 10 Flyway schema/HTTP cases and 21 migration-data cases. A prior full run counted an extra statement in the account deletion query-count test during the wall-clock schedule. Tests now disable that background trigger and exercise the rollover job directly. The account test passed in the final run. |
| `bun run lint && bun run build && bun run test` | 582 Vitest checks passed across 62 files, and lint and build passed with existing warnings. |
| `PLATFORM=linux/amd64 bun run test:visual:docker` with the earlier home, ticket, renewal and first-season filter and `--workers=1` | Ten checks passed in the dark mobile and desktop projects. The follow-up changes the backend's choice of calendar while keeping the same UI and API payload. |
| `python3 scripts/check-docs-links.py`, `git diff --check` and migration diff against `ec006f8` | 83 Markdown files, zero broken links and zero whitespace errors. V26, V27 and V28 file contents are unchanged. |

Trail of Bits `differential-review` `149d7b21f4067765b82e67029730b42d228ef4b4` rechecked base and merge base `edf51f419b70414bbd063ba08a49e423533f6006` through code head `852f87e4bceb3a1c4d7fe56b15c9c845d796e52b`. The review covered the batched local-calendar selection, parent-locked edits, linked-game bounds, fallback and existing permissions. It found no unresolved issues in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_306_BACKFILL.md`. Recovery runs forward from the most recent period that has started. Production-volume rollover timing remains unmeasured.

## #307 — Interseason game classification

The [approved design](2026-12-25-lances-jogos-intervalo-design.md) covers the admin setting and date-based classification. The starting HEAD, integration target and merge base were all `f633c812c3c18b24fc5644ceeaa02b967c28a568`. Remote `main` was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. Both branches were checked using `git ls-remote` and their migration trees. Integration ends at V28 and main at V25, leaving V29 available. V26–V28 are byte-identical to the integration base.

| Command | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 ./mvnw test` | 1,290 passed with zero failures, errors or skips. PostgreSQL 17.12 ran 13 Flyway schema/HTTP checks and 21 migration-data cases. The new cases cover the last and first local days, setting changes during the gap, manual and scheduled creation, link preservation, automatic and manual renewal and replay without double counting. The read-only suite passed all 31 cases. |
| `PLATFORM=linux/amd64 bun run test:visual:docker --grep pelada.settings --workers=1` | Six passed across mobile-dark and desktop-dark. The existing full-page settings references changed only at the new card and the content displaced below it. The new card regression checks keyboard focus and selection, cancel and the save payload. |
| `bun install --offline --frozen-lockfile` and `bun run lint && bun run build && bun run test` | Install, lint and build passed. 582 Vitest checks passed across 62 files. Existing React Compiler and build-tool warnings were present. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 84 Markdown files checked, zero broken links and whitespace errors. |
| Impeccable detector on the updated settings sources | Zero findings. |

### Dark browser checks

`playwright-cli` ran the `/validar-ui` matrix in Chromium against the local API, PostgreSQL 17 and Redis with a synthetic admin. Selecting the other option by arrow key moved the visible focus. The API saved the preference and the choice survived reload. A read-only response disabled the radios and a member response showed access denied. The only browser console error on the target route was the existing SockJS unload-policy message.

| Route | Width | Result |
| --- | --- | --- |
| `/pelada/1/settings#jogos-entre-temporadas` | 375 × 812 | Stacked options and no horizontal overflow |
| `/pelada/1/settings#jogos-entre-temporadas` | 1280 × 800 | Options side by side and no horizontal overflow |

Screenshots are in the ignored `output/playwright/lances-307/` directory. The dev seed hit the existing detached-entity error in `SubscriptionService.start`. The final browser run used a synthetic fixture in a disposable database with the seed disabled.

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` assessed the integration base and merge base above through code head `1269b66bce2e4a64b321f21e016c36c0bb82874e`. It examined authorization, subscription, serial writes, tenant isolation and historical integrity. No unresolved security findings in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_307.md`. The follow-up commit changes snapshots and evidence only.

Apply V29 before starting the new backend. Sessions created by an older binary during rolling deployment retain the old classification behavior. A pending preseason link is resolved when the successor is created or confirmed. Creation uses the persisted calendar and the next available default. The follow-up below covers pending sessions dated beyond that default. All-time statistics use the existing aggregate flow. Season filters ship in #308. Production-volume migration timing was outside this validation.

### #307 follow-up — Sessions after the next season's end

The PostgreSQL 17.12 reproducer at the earlier PR head `21e1b86500237ba0a53602a30f97b718fcbc0640` ran `./mvnw '-Dtest=FlywayMigrationTest#farPreseasonWaitsForASeasonThatHasNotEndedOnTheSessionDate' test`. It failed as expected because the November 2027 session already had a 2027 season ID after renewal. In the correction, the session remains preseason and the pending reference advances until a successor ends after its date. The exclusive end itself is outside the period. Reserving a distant session creates no intervening calendars. When an imported successor is already stored, the job can reconcile pending references even if that period began during an outage.

| Command | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 ./mvnw test` | 1,292 passed, zero failures, errors or skips. PostgreSQL 17.12 ran 15 Flyway schema and HTTP cases and 21 migration-data cases. |
| `bun run lint && bun run build && bun run test` | Passed with the existing lint and build warnings. Vitest passed 582 checks across 62 files. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 84 Markdown files, zero broken links and whitespace errors. |

The integration target and merge base remained `f633c812c3c18b24fc5644ceeaa02b967c28a568`. V26–V29 were unchanged from the prior PR head. The two new PostgreSQL HTTP cases cover the local cutoff, creation before and after renewal, retained policy and historical links, replay, and recovery with an imported successor. There are no client changes in the follow-up. The earlier six visual regressions and the 375/1280 dark browser matrix apply to the same client sources.

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` rechecked the full integration diff through code head `0c56a256e837d1f3e197dad4d8c903a282d632e4`, with focused review of the pending-reference update and the rollover recovery queries. It found no unresolved security issues in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_307_FAR_PRESEASON.md`. Already resolved links from earlier builds are preserved. Scheduler timing at production volume was outside this validation.

## #308 — Season filters for standings and statistics

[Approved design](2026-12-25-lances-filtro-temporada-design.md). The initial worktree HEAD and merge base matched the confirmed remote integration SHA `53a0e9f56de9eeb6963560f5613ad7e9b2b36b77`. Remote `main` was checked at `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`, with V25 as its latest migration. This delivery uses the existing schema from V26–V29 on the integration branch. The migration diff is empty.

Ranking and Prêmios share the season selector. During the interval, the last edition that started remains selected by default and the control shows its official dates. The API scopes standings, individual totals and history, attendance, and awards by the persisted season ID. The general view includes friendlies and preseason without a resolved assignment. Account-level statistics keep their existing scope.

| Check | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 ./mvnw test` in `core/` (final rerun) | 1,294 passed with zero failures, errors or skips. The first full run hit a Docker disk-space error starting the PostgreSQL container for `InvitationConcurrencyTest`. Its eight cases passed in isolation and again in the final full run. |
| `./mvnw -Dtest=PeladaControllerTest,RankingServiceTest,AttendanceServiceTest,AwardsServiceTest test` | 109 focused tests passed. |
| PostgreSQL 17.12 Flyway HTTP and schema suite | All 17 cases passed. The two added cases exercise the Recife midnight boundary, interval default, empty season, batched query counts, invalid inputs, cross-pelada rejection and season totals with regular, friendly, resolved and pending preseason sessions. |
| `bun run lint && bun run build && bun run test` | Passed with 583 Vitest cases from 62 files. Existing TanStack compiler and Vite build warnings remain. |
| Docker `bun run test:visual:update` and `bun run test:visual:docker` on the affected screens and dialogs | Four updated page snapshots reviewed. All 14 final regressions passed at the two dark viewports, including keyboard focus restoration and retention of the period across Ranking and Prêmios. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 85 Markdown files, zero broken links or whitespace errors. |

`/validar-ui` used Chromium on the local app with PostgreSQL 17.12 and synthetic results. Captures are in `output/playwright/lances-308/`. The main affected requests succeeded and there were no uncaught errors. The console recorded the known SockJS unload permissions-policy message.

| Route or interaction | 375 × 812, dark | 1280 × 800, dark |
| --- | --- | --- |
| `/pelada/1/ranking` | Interval and dates visible, no horizontal overflow | Interval and dates visible, no horizontal overflow |
| Season selector and empty edition | Keyboard opens the menu, Escape returns focus, 2025 shows the empty state | Keyboard opens the menu, Escape returns focus, 2025 shows the empty state |
| `/pelada/1/premios` | Selected edition follows navigation through Mais. Historical switch updates the award total. No horizontal overflow. | Selected edition follows navigation through the tab. Historical switch updates the award total. No horizontal overflow. |
| Attendance dialog | The general view shows the same two finalized sessions | The general view shows the same two finalized sessions |

Trail of Bits `differential-review` `149d7b21f4067765b82e67029730b42d228ef4b4` reviewed the integration diff through code head `1410c53f649a618e9c9dc2e867bad2fc1c286c7a`. It found no unresolved security issues in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_308.md`. The constant-query regression covers larger synthetic batches. Production-volume latency and all-time history payload size were outside this validation.

## #309 — Pelada award settings

[Approved design](2026-12-25-lances-configurar-premios-design.md). Initial HEAD, integration target and merge base matched the confirmed remote `35704b9229bc239c8c8e099f0cfa4a45d5622995`. Remote main was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5` with migrations through V25. Integration had V26–V29, which are byte-identical after this change. V30 adds the pelada selection with Artilheiro and Garçom enabled. The upgrade test compares a closed season and its stored winner rows before and after both migration and a setting change.

| Check | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 ./mvnw test` | 1,299 passed with zero failures, errors or skips. PostgreSQL 17.12 ran 18 Flyway cases and 22 migration-data cases. The award API cases cover defaults, invalid selections, cross-pelada and member authorization, all eight awards, empty selection, retry and preservation of winners. The read-only suite passed 32 cases. |
| `bun install --offline --frozen-lockfile` and `bun run lint && bun run build && bun run test` | Passed. Vitest ran 583 checks in 62 files. Existing TanStack compiler and Vite build warnings remain. |
| `PLATFORM=linux/amd64 bun run test:visual:update` with filter `pelada.(awards\|settings)`, followed by the same Playwright Docker image with filter `pelada.(awards\|settings)\|ranking and awards share the selected season` | Updated four existing references and added two focused card references. All 12 final regressions passed in the dark projects. The final verification used the equivalent Docker invocation with the locked browser image and the repository's existing visual dependency volume. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 86 Markdown files, zero broken links or whitespace errors. |
| `impeccable detect --changed` | No findings in the source scan. The browser matrix covered rendered focus and layout. |

The first Maven run found a false-negative list comparison in the new test. The next run and the first read-only snapshot verification were interrupted by the local disk and Docker outage. The recovered runs above completed.

### Dark browser matrix

`/validar-ui` used Chromium with the local API, PostgreSQL 17 and synthetic admin, member and historical winners. The target screens had no horizontal overflow or uncaught errors. The console recorded the existing SockJS unload permissions-policy message. The supplementary run on an isolated API port also saw WebSocket handshake failures from the fixed development proxy to port 8080. The awards requests worked except for the intentionally simulated errors. Screenshots are in ignored `output/playwright/lances-309/`.

| Route | 375 × 812, dark | 1280 × 800, dark |
| --- | --- | --- |
| `/pelada/1/settings#premios` | Eight named switches, default count, visible keyboard focus, discard and save below the options | Same controls and focus, with the settings index visible |
| `/pelada/1/premios` | Default categories show their stored winners. Saving zero awards in Settings and reloading shows the empty state | Same state transitions, with a two-column layout for the default categories |

The read-only settings view showed eight disabled switches. A simulated failed save kept the draft and made retry available. A failed awards read showed a retry action and restored the results on retry. An authenticated regular member could view Prêmios and was denied access to Settings.

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` reviewed the implementation through `ec97812cdc72b8b489565e6d6b3a90060ba229f1` against the integration base above. It covered tenant isolation, subscription enforcement, validation, serialized writes and historical integrity. No unresolved security findings in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_309.md`. The evidence commit only adds this record. Apply V30 before starting the new backend. Production migration lock duration was outside local validation. New award calculation and immutable publication remain follow-up tasks.

## #310 — Session and season award calculation

The initial HEAD and merge base matched the coordinator's confirmed remote integration SHA, `098c6b23e75f32ca4ea5b9679b98aa3801f4d525`. The [approved design](2026-12-25-lances-calculo-premios-design.md) uses one scoring rule per category and the stored season assignment. Playmaker is derived from recorded results, so existing sessions are eligible without a migration or backfill. Manual results and historical session awards remain stored. The period calculation is available for the future recap publication flow.

| Check | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw test` in `core/` | All 1,296 tests passed with zero failures, errors or skips. PostgreSQL 17.12 ran 18 Flyway and 22 migration data tests. The award regressions cover the eight criteria, a zero-session period, ties, reprocessing, recorded choices, tenant scope and fixed query count. |
| Concurrent finalize requests against a local PostgreSQL 17.12 fixture | Both requests succeeded. Four distinct player statistics remained, each manual selection counted once and the two Playmaker leaders stayed tied. |
| `bun run lint && bun run build && bun run test` in `client/` | Lint and build passed with existing warnings. All 583 Vitest tests passed. |
| Playwright 1.64.1 Docker image, `linux/amd64`, Vite preview of the final build | Four target snapshots checked during the update. All 12 subsequent regressions passed across mobile and desktop, including the Playmaker ties, presence, season selector, finalize dialog, finished session and award settings. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | Passed. No broken links or whitespace errors. |

### Dark browser matrix

`/validar-ui` used the application and a local PostgreSQL 17.12 fixture. The standard dev seed stopped on a pre-existing detached-entity failure while initializing subscriptions, so the check used the synthetic seed accounts and explicit local session fixtures. All six checks had no horizontal overflow or unexpected console errors. The console showed the known SockJS unload warning. Captures are under `output/playwright/lances-310/`.

| Route | 375 × 812, dark | 1280 × 800, dark |
| --- | --- | --- |
| `/daily/411`, Finalizar sessão | Automatic leaders and ties. Keyboard selection, Escape and scroll to the submit action. | Same preview and keyboard checks in the dialog. |
| `/daily/410`, finalized session | Playmaker score and both tied winners visible in the awards grid. | Same winners in the two-column grid. |
| `/pelada/1/premios` | Playmaker, tied leaders and presence counts with percentage. | Same results under the scoped season selector. |

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` reviewed implementation commit `2ca61c3cb21287d7285cd9e3f56b6d5c9fd1037a` against the integration and merge-base SHA above. The review traced membership, season scoping, subscription guards and replay behavior. Same-session finalization and result edits use the session row lock. No unresolved finding in the reviewed award flow. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-25_310.md`. Both the integration and main migration trees were checked. Deployment requires the integration's existing V30 schema. Production load and publication of immutable recaps were outside this validation.

## #311 — Season summary and monthly records

The initial HEAD and the implementation merge base matched the coordinator-confirmed remote target `ed8db5d4d220a71771f06b3589cf0aa2ff7da5f2`. `origin/main` was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. V31 was free on both branches. V26–V30 are unchanged. The [approved design](2026-12-26-lances-resumo-temporada-design.md) and implementation commit `a695341c2601110f34b674a583ae3aafb1bf38d9` cover the summary. The 375 px and 1280 px prototype references guided the month and count fields. This change added an API contract with no screen or route changes in the client, so browser validation and visual snapshots did not apply.

| Command | Result |
|---|---|
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw test` in `core/` | 1302 passed with zero failures, errors or skips. PostgreSQL 17.12 ran 22 Flyway schema/HTTP cases and 23 migration-data cases. The final run used exclusive access to the Maven build directory after overlapping runs caused class-loading errors. |
| `./mvnw -Dtest=FlywayMigrationTest test` | All 22 cases passed on the committed code. The new cases cover the civil midnight in Recife, assigned preseason, canceled sessions and friendlies, months tied on goals and distinct players, a scoreless match, a season with no games, award ties and counts, replay after score and settings changes, renewal, member scoping, account deletion, and constant statement counts when capturing or reading more data. |
| `./mvnw '-Dtest=FlywayMigrationTest#seasonSummaryKeepsAZeroGoalMatchAndAnonymizesADeletedWinner' test` before the privacy fix | The regression failed because the deleted user's numeric ID was still present after the account deletion command. The final query returns only active usernames and IDs. The regression passed after the fix. |
| `bun install --frozen-lockfile` and `bun run lint && bun run build && bun run test` in `client/` | Passed. 584 tests in 62 files. Lint reported one existing React Compiler warning for TanStack Table. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 88 Markdown files checked with zero broken links. Whitespace check passed. |

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` covered the member read, tenant-scoped season lookup, account deletion, and the transactional rollover against the target and implementation SHAs above. The account-deletion finding was fixed and verified. No unresolved findings in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_311.md`.

Apply V31 before starting this backend. The first rollover after deployment captures summaries for already-ended seasons from the data then available. Closed-season results are preserved through renewal and later score or settings changes. The PostgreSQL tests did not measure production-volume backfill or mixed-version concurrent rollout.

### #311 — Last local session and scoreless records

The acceptance review compared previous PR head `85ee9ffb02224f4838403e8da1e06946a14b1f35` with implementation `5a20a6a707e69b1d519d70423f6f176494d3fac4`. The target and merge base stayed at `ed8db5d4d220a71771f06b3589cf0aa2ff7da5f2`. The calendar closes and renews at the existing boundary. The summary remains unavailable while a linked session is in progress. Readiness and aggregation share the rollover transaction's repeatable-read snapshot. On the next eligible pass the summary includes the committed finish. Goal records consider only months with scored matches and retain ties at zero.

| Command | Result |
|---|---|
| `./mvnw '-Dtest=FlywayMigrationTest#seasonSummaryWaitsForLastLocalSessionToCommitAfterMidnight+seasonSummaryKeepsAZeroGoalMatchAndAnonymizesADeletedWinner' test` before the fix | Both acceptance regressions failed on PostgreSQL 17.12. The summary returned 200 at local midnight despite an in-progress match, and both scoreless months were missing. |
| `./mvnw -Dtest=FlywayMigrationTest test` after the fix | 23 PostgreSQL 17.12 tests passed. The new regression opens the real finalization transaction after midnight, flushes its writes without committing, and checks 204 before commit and complete results after commit. It covers successor creation while the summary is pending, a canceled linked session, a scheduled linked session, and an in-progress friendly. The zero-goals test covers two tied 0–0 months and excludes a month with no scored match. |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw test` in `core/` | 1,303 passed with zero failures, errors or skips, including 23 Flyway schema/HTTP cases and 23 PostgreSQL migration-data cases. |
| `bun run lint && bun run build && bun run test` in `client/` | Passed. 584 tests in 62 files, with one existing lint warning. The API regression validates tied goal records with count zero. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 88 Markdown files checked, zero broken links, and no whitespace errors. The client change was limited to the data contract, so browser validation did not apply. |

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` rechecked the full PR and the two acceptance fixes. Tenant scoping, winner anonymization and snapshot idempotence are verified. No unresolved findings in the reviewed scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_311_FOLLOWUP.md`. The follow-up adds no migration. A linked session kept in progress defers the summary until its status changes or the session is removed.

## #312 — Lances publication and member notices

The initial HEAD, target and merge base matched the coordinator-confirmed remote `a576c8700f5122dc4db315e5651b5dc153ca4fc1`. Remote main was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. V32 was free on both refs and V26–V31 are byte-identical to the integration branch. The [approved design](2026-12-26-lances-publicacao-design.md) is implemented in `4224d84d0b515e47cb8699a57ea8eac75dd2ab9a`.

Automatic publication and member notices start enabled, following the two switches in the approved prototype. Settings use the app's explicit save pattern and the shortcut opens the edition list. Automatic publication runs as soon as the rollover has a snapshot. Manual mode preserves the closed calendar and snapshot while admins preview the draft. Publication retains the first timestamp across retries. When enabled, member notices use the existing inbox and read flow.

| Command | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw clean test` in `core/` | 1,314 tests passed with zero failures, errors or skips, including 28 schema/HTTP tests and 24 migration-data tests on PostgreSQL 17.12. The new cases cover four option combinations, concurrent publication, replay, default settings, read-only writes, a linked session finishing after rollover, role and tenant scoping and persisted per-recipient read state. |
| `./mvnw -Dtest=ContractSnapshotTest,FlywayMigrationTest -Dcontract.update=true test` | 117 tests passed when generating the intended edition, settings, summary and notification contract snapshots. The final clean run verified these snapshots without regeneration. |
| `bun install --offline --frozen-lockfile` and `bun run lint && bun run build && bun run test` in `client/` | Passed, with 585 Vitest tests in 62 files. Existing TanStack React Compiler and Vite warnings remain. |
| Playwright 1.64.1 Docker image on `linux/amd64`, Vite preview and `playwright test --workers=2` | 12 cases passed when updating targets. The final comparison ran 14 cases with no failures, including the two new journeys, the edition list and preview, settings, overview and the shared ranking/awards season selector in both dark projects. |
| `python3 scripts/check-docs-links.py`, `git diff --check` and `impeccable detect --json --changed` | 89 Markdown files, zero broken links, no whitespace errors and an empty detector result. |

Earlier Maven runs found colliding synthetic IDs, expected contract snapshot differences and the 12-class package limit. The fixtures and snapshots were corrected and the existing `PeladaRef` projection moved into the DTO package. Its SQL projections and serialized fields are unchanged. The clean suite passed.

### Dark browser matrix

`/validar-ui` used playwright-cli with Chromium, the local API, PostgreSQL 17.12, Redis and synthetic users. The checked screens fit without horizontal overflow after responsive layout settled. The console recorded the existing SockJS unload message and the deliberately simulated 500 used to check retry. Captures are in ignored `output/playwright/lances-312/`.

| Route | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| `/pelada/1/settings#lances` | Independent switches with visible keyboard focus. Notice option survives save and reload. Retry and read-only states verified. | Same controls and states, plus the settings index. |
| `/pelada/1/lances` | Admin sees draft and published edition. Member sees only published edition. | Same scoped list and navigation. |
| `/pelada/1/lances/2` | Admin preview and confirmation. Escape returns focus. A member opening the draft directly sees “Edição indisponível”. | Same behavior, plus successful manual publication. The read-only scenario disables publication in both widths. |
| `/pelada/1/lances/1` | Member can open the published summary. | Same published summary. |
| `/notificacoes` | The new unread item identifies the Lances. | Opening it navigates to the exact edition, completes the existing read command and leaves one read item after reload. |

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` found no unresolved issues in the reviewed scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_312.md`. Review covered the old direct summary endpoint, tenant and role scoping, transaction and recipient state under retry and new database constraints. The evidence commit adds this record only.

Apply V32 before starting the new backend and deploy the matching client. The first eligible rollover can publish older editions and create notices under the default settings. Production-volume catch-up and mixed-version rollback were outside local validation. Older versions do not recognize the new notification type.

## #313 — Edition title and cover

The initial HEAD, integration target and merge base matched the coordinator-confirmed remote `fb970b0fd809bf4f3799247a342a54df9f98d543`. Remote main was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. The integration branch ended at V32 and main at V25. V33 was free on both and V26–V32 are byte-identical to the integration branch. The [approved scope and design](2026-12-26-lances-identidade-design.md) are implemented in `94b07086db25ee8919d1be47cbe7f802bc931610`.

The history displays the year, inclusive period, chosen title and cover. The published edition opens via “Reviver”, and drafts keep the admin-only preview. The admin can edit either state for a ready edition. Empty titles use the year or year range. The cover editor previews the crop with keyboard- and touch-operable zoom and position sliders. A gallery selection makes an independent copy, and a local upload is sent only on Save. The history and summary expose the same title and crop for future banner and sharing work.

| Command | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw -o clean test` in `core/` | 1,318 passed with zero failures, errors or skips. This includes 29 schema/HTTP cases and 25 migration-data cases on PostgreSQL 17.12. New coverage includes tenant and season isolation, role and subscription gates, unpublished and published file access, invalid bytes and oversize upload, rollback, replacement, removal and a V32-to-V33 upgrade preserving published data. |
| `./mvnw -o -Dtest=ContractSnapshotTest,FlywayMigrationTest#editionAppearanceIsScopedAndFilesFollowTheSavedEdition -Dcontract.update=true test` | The PostgreSQL case passed and the intended response snapshots were generated. The first run reported the missing new request fixture. The fixture was added and all request and response contracts passed in the subsequent clean suite. |
| `bun install --offline --frozen-lockfile`, then `bun run lint && bun run build && bun run test` in `client/` | Passed. 585 Vitest tests in 62 files. Existing TanStack React Compiler and build warnings remain. |
| Playwright 1.64.1 Docker image on `linux/amd64`, Vite preview, `playwright test --workers=2` | Four cases passed when regenerating the history and appearance snapshots in both projects. The final comparison passed 12 cases for the history, editor, preview, publication, pelada overview and ranking/awards selection. Earlier runs exposed a mock that ignored the paginated URL and a wait that exceeded the default timeout under emulation. The corrected URL matcher and longer test budget passed. |
| `python3 scripts/check-docs-links.py`, `git diff --check`, `impeccable detect --json --changed` | 90 Markdown files, zero broken links, no whitespace errors and an empty design detector result. |

### Dark browser matrix

`/validar-ui` used playwright-cli and Chromium with the local API, PostgreSQL 17.12, Redis and synthetic admin/member accounts. Captures are under ignored `output/playwright/lances-313/`. Both widths fit without horizontal scrolling. The initial login test used a different loopback origin and hit the local CORS rule. The final matrix used the configured localhost origin. The console had the existing SockJS unload message and a deliberately simulated 500 in the retry check.

| Route | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| `/pelada/1/lances` | Title fallback and missing cover, gallery selection and preview, keyboard crop, invalid file, Escape focus return, cancellation, save and reload. Member sees only the published edition and no edit controls. | Same list and permissions. Local PNG upload verified as a replacement for the gallery copy, including crop and reload. |
| `/pelada/1/lances/2` | Admin opens the draft with the saved title and crop. Direct member access shows “Edição indisponível”. | Same. |
| `/pelada/1/lances/1` | Member opens the published edition with its own unchanged title and cover. | Same. |
| `/pelada/1/lances` with controlled API states | Loading, retry, empty, read-only edit control and wrapping a 32-character word. | Same. |

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` found no unresolved security findings in the reviewed scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_313.md`. The review covers multipart input, same-pelada gallery selection, private cover delivery and cleanup on rollback, replacement and pelada deletion. It uses synthetic data. Production-volume behavior and process termination during filesystem cleanup were outside local validation.

Apply V33 before serving the new backend and deploy the corresponding client. The migration uses the existing upload storage and shared private file endpoint. No storage configuration change is needed.

## #314 — Individual highlight photos

The initial HEAD, remote integration target and merge base matched `692a457e428e5303bb8c257792d99106b7ff7690`. Remote main was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. V34 was available on both branches and prior migrations are byte-identical to the integration branch. See the [approved design](2026-12-26-lances-fotos-destaques-design.md) and implementation `585a1a76df4f79f720442314f14b32548a47afce`.

Each award's editor offers the automatic profile/initials choice, up to four quick suggestions and the full finished-session gallery for each winner. Saved crops belong to the edition, award and winner, including ties. The crop uses the original gallery file. Both the edition portrait and preview card render the same square crop. The preview targets the latest edited winner. Publication accepts automatic photos in every award. Scene navigation and the export action remain assigned to #316 and #317.

| Command | Result |
| --- | --- |
| `JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw -o clean test` in `core/` | 1,321 passed. Zero failures, errors or skips. PostgreSQL 17.12 ran 30 Flyway schema/HTTP cases and 26 migration-data cases. New coverage includes the V33-to-V34 upgrade, winner/season/award scoping, read-only and unauthorized writes, foreign media, draft visibility, automatic selection without gallery images, media removal, untouched file bytes and bounded query counts across more winners and photos. |
| `./mvnw -o -Dtest=SubscriptionReadOnlyTest,DomainLayoutTest,ContractSnapshotTest test` | 127 passed after adding the highlight write to the canonical subscription matrix. The first targeted run also exposed a missing synthetic user fixture. The full suite passed after the fixture was corrected. |
| `bun install --offline --frozen-lockfile` and `bun run lint && bun run build && bun run test` in `client/` | Passed. 586 Vitest tests in 62 files. Existing TanStack React Compiler and Vite warnings remain. |
| Official Playwright 1.64.1 Docker image on `linux/amd64`, Vite preview and `playwright test --workers=2` | 18 cases passed in the final comparison, covering Lances, pelada overview, ranking and awards, and private photo loading. Updated the preview and added two editor snapshots per viewport. The new journey covers the gallery, zoom/reset, saved crop, preview target, removed photo and empty gallery. An early pass corrected the test locator to match the shadcn radiogroup role. |
| `python3 scripts/check-docs-links.py`, `git diff --check` and `impeccable detect --json` | 91 Markdown files checked with zero broken links, no whitespace errors and an empty design detector result. |

### Dark browser matrix

`/validar-ui` used playwright-cli with Chromium, PostgreSQL 17.12, Redis, the local API and synthetic users. Captures are under ignored `output/playwright/lances-314/`. The matrix checked document, app and sheet width. The only console noise on the validated flow was the existing SockJS unload message.

| Route | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| `/pelada/1/lances/2` | Quick gallery and profile choices, five-photo gallery, keyboard position and zoom, reset, save, reload, preview of the second tied winner, Escape focus return and restore automatic selection. | Same interaction matrix in the desktop sheet. The gallery scrolls within the editor to keep the save action reachable. |
| `/pelada/1/lances/1` and draft link as member | Published portraits visible, photo edit controls hidden and direct draft link unavailable. | Same role and draft checks. |

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` covered draft metadata, role and subscription gates, same-pelada media, authorized profile fallback and unchanged private file grants. Zero unresolved findings in scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_314.md`.

Apply V34 before starting the new backend, then deploy the matching frontend. The migration defaults existing winners to automatic photos and requires no additional upload storage. Production-volume gallery behavior and mixed-version deployments were outside local validation.

## #315 — Lances banners and edition links

The starting HEAD, merge base and remote integration tip matched the coordinator's confirmed SHA, `cf5b1c53c46a3e8f9a83d1400511ec3d3234960b`. The [approved design](2026-12-26-lances-banner-design.md) applies proposal B to each pelada's latest visible edition. The home uses the saved title, authenticated cover and crop. The history and publication notice open the requested season by its ID. The renewal notice has its own controls.

### Checks

| Command | Result |
| --- | --- |
| `MAVEN_OPTS=-Xmx512m JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw -o test` in `core/` | All 1,322 tests passed, with zero failures, errors or skips. PostgreSQL 17.12 ran 30 schema and HTTP cases and 26 migration-data cases. The regressions check that an older published edition remains visible to members while a newer draft exists, verify private cover access and prove a fixed statement count across two and twenty peladas. |
| `bun run lint && bun run build && bun run test` in `client/` | Passed. All 586 tests in 62 files passed. The existing TanStack React Compiler and build warnings remain. |
| Playwright 1.64.1 Docker image on `linux/amd64`, Vite preview of the local production build and `playwright test --workers=1` | All 14 selected cases passed across the two dark viewports. The two new snapshots combine renewal, an edition with an image, and a second pelada with a fallback. The first container build hit its startup timeout. The comparison then used the checked local production build. Three desktop cases hit the default test timeout under emulation and passed on retry with `--timeout=90000`. |
| `python3 scripts/check-docs-links.py`, `git diff --check` and `impeccable detect --json` on the changed screens | 92 Markdown files, zero broken links, zero whitespace errors and an empty detector result. |

### Dark browser matrix

`/validar-ui` used playwright-cli with Chromium, the local API, PostgreSQL 17.12, Redis and synthetic users. Captures are under ignored `output/playwright/lances-315/`. Both viewports showed visible keyboard focus and no horizontal overflow. Console checks excluded the known SockJS unload message and the initial unauthenticated refresh during sign-in.

| Route or state | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| `/home`, admin with renewal and multiple peladas | Saved crop, draft action and fallback banner visible. Renewal controls appear separately. | Same roles and content, with the history link beside the main action when space permits. |
| `/home`, member and no edition | A member of the first pelada sees its older published edition. The user without a visible edition has no banner. | Same edition and empty cases. |
| `/pelada/1/lances`, `/pelada/1/lances/15`, `/pelada/1/lances/14` | Keyboard opens the exact draft. The history opens the older published edition. Its notice opens the same ID. | Same destinations and access. |

### Review and rollout

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` covers metadata visibility, the history and summary, and authenticated cover reads. No confirmed findings in the reviewed scope. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_315.md`.

The change needs no migration. The new client accepts responses that omit `lancesEdition`, so the banner appears after the API that supplies the field is deployed. The crop applies to responsive frames with different aspect ratios. Production-size data and production rollout were outside local validation. The standard backend, frontend and docs CI workflows target `dev` and `main`.

## #316 — Navigable Lances edition

The initial HEAD, merge base and confirmed remote integration tip matched `be95e4eee3baef99168b1cb0b04d803242ebcbe3`. Remote `main` was `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. The [approved design](2026-12-26-lances-experiencia-design.md) uses direction A for the edition viewer. The same snapshot derives the scene sequence and retains every tied month and winner. The edition cover and chosen portrait crops use the authenticated image loader. The Playmaker split comes from the season aggregates at capture. Existing snapshots retain the total and omit the split when it was never captured. V26–V34 match the integration branch byte for byte. This change requires no migration.

### Checks

| Command | Result |
| --- | --- |
| `MAVEN_OPTS=-Xmx512m JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw -o test` in `core/` | 1,322 tests passed with zero failures, errors or skips. PostgreSQL 17.12 ran 30 schema and HTTP cases and 26 migration-data cases. Coverage includes captured Playmaker composition, immutable totals after source edits, draft and membership gates, foreign photos, anonymization and older snapshots. |
| `./mvnw -o -Dtest=ContractSnapshotTest,FlywayMigrationTest#seasonSummaryCapturesScopedTotalsAndTiesAtLocalClosureAndSurvivesRenewal -Dcontract.update=true test` | 93 passed. Reviewed the single intended response golden update. |
| `bun run lint && bun run build && bun run test` in `client/` | Passed with 588 Vitest cases in 63 files. The existing TanStack React Compiler and Vite warnings remain. |
| Playwright 1.64.1 Docker image for `linux/amd64`, Vite preview of the isolated production build, `playwright test --grep "[Ll]ances" --workers=2 --timeout=90000` | 18 passed across the two dark viewports. The four preview and Playmaker snapshots were regenerated and compared successfully after the final stamp adjustment. |
| `python3 scripts/check-docs-links.py`, `git diff --check`, `impeccable detect --json` | 93 Markdown files, zero broken links, zero whitespace errors and an empty design detector result. |

### Browser matrix

`/validar-ui` exercised the local API, PostgreSQL 17.12, Redis and synthetic users in Chromium with dark media at 375 × 812 and 1280 × 800. Captures are in `output/playwright/lances-316/`. Both widths were checked for horizontal overflow, an underlined return link, visible keyboard focus, manual controls and arrows, both record types, tied portraits and values, long names, preserved crop, attendance percentage, Playmaker composition, replay, an empty edition, and admin and member access to a draft. The gesture held and released the same animation position, and horizontal mouse and touch swipes advanced the viewer. The visibility test dispatches a visibility change, while the photo editor exercises the same suspension input reserved for the share integration in #317. There is no share UI in this task. The browser console check excludes the known SockJS unload message and the unauthenticated refresh during sign-in.

Text and controls use the existing dark tokens. Measured contrast ratios are 16.20:1 for foreground on the scene base, 11.64:1 for Volt on the scene base, 10.38:1 for Amber on the scene base, 13.06:1 and 11.65:1 for dark text on the two accent fills, and 3.64:1 for the empty progress track against its footer.

For the local browser, the dev initializer populated accounts and the pelada before encountering a detached entity when seeding matches. The matrix used the existing synthetic accounts and a scoped SQL fixture on a disposable database, with the initializer disabled on restart. The containerized visual suite uses the checked production bundle to avoid the Vite build timeout under `linux/amd64` emulation.

### Differential review

Trail of Bits `differential-review` revision `149d7b21f4067765b82e67029730b42d228ef4b4` covered the season capture, existing member and draft gates, tenant scope, private media and admin write boundaries. The scope produced no confirmed findings. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_316.md` records the compared refs and validation limits.

## #317 — Sharing the Lances recap and awards

The starting HEAD, merge base and remote integration target matched the coordinator's confirmed SHA, `458b1c834382492647b1dc9226bcc52b4ccf242f`. The [approved design](2026-12-26-lances-compartilhamento-design.md) uses the coordinator's 375 and 1280 px reference. The published edition opens a share dialog from the current scene. Feed and Story render a 1080 × 1350 or 1080 × 1920 PNG from the same source as the preview. The edition cover and portraits use their saved crops. The summary displays shortened names when the full list would be unreadable. The accessible preview description, share text and individual cards preserve full names and per-winner values.

The current member's season snapshot and existing private image reads supply the data. Sharing uses an in-memory image file, a download, WhatsApp text, or the clipboard. The copy action provides a selectable field if clipboard access fails. A native cancellation leaves the dialog open without an error. A link keeps the edition, card and format; the edition and image requests still require the original permissions. A draft never exposes the share dialog, including when an admin opens a direct link.

| Command | Result |
| --- | --- |
| `MAVEN_OPTS=-Xmx512m JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw -o test` in `core/` | 1,322 passed, zero failures, errors or skips. PostgreSQL 17.12 ran 30 Flyway schema and HTTP tests and 26 migration-data tests. The first attempt in the default sandbox could not start Tomcat or access Docker. The run with local socket access passed. |
| `bun run lint && bun run build && bun run test` and `bunx tsc -p e2e/tsconfig.json` in `client/` | 591 Vitest cases in 64 files, including the eight award types, joint and individual selection, attendance, Playmaker composition and link validation. Lint and build passed with existing TanStack React Compiler and Vite warnings. |
| Official Playwright 1.64.1 Docker image on `linux/amd64`, Vite preview and `playwright test --grep "[Ll]ances" --workers=2 --timeout=90000` | All 24 cases passed. Four new Feed/Story snapshots were reviewed at both widths. The new flows verify PNG dimensions and download, exact shared link, missing photo with profile fallback, native cancellation, unsupported native sharing, PNG failure with copy fallback, and draft gates. |
| `python3 scripts/check-docs-links.py`, `git diff --check` and Impeccable detector | 94 Markdown files, zero broken links, no whitespace errors and an empty detector result for the changed UI. |

### Dark browser matrix

`/validar-ui` used playwright-cli with Chromium, the local API, PostgreSQL 17.12, Redis and synthetic users. Captures are in the ignored `output/playwright/lances-317/` directory.

| State | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| Admin sharing a published edition | Summary preview at Feed dimensions, individual Playmaker at Story dimensions, saved photo crop, clipboard copy and exact link, Escape and button focus return, paused clock and original scene on close. No horizontal overflow. | Same checks. The preview and actions are side by side. |
| Published link as a member | Link opens the exact award and shows the stored presence percentage, using the available profile image. | Same. |
| Direct draft link | Admin sees the draft preview without any share action. Member sees “Edição indisponível.” | Same. |

The matrix excluded the existing SockJS unload message and the unauthenticated refresh during sign-in. Playback state was checked with screenshot animations enabled because Playwright's disabled-animation screenshots finish the finite progress animation. Native cancellation was exercised with a browser API stub in the regression suite. Delivery through an operating-system share sheet or WhatsApp was outside this local validation.

### Differential review

Trail of Bits `differential-review` revision `149d7b21f4067765b82e67029730b42d228ef4b4` covered the published-edition restriction, link parameters, role and season scope, authenticated image reads, local export lifetime, clipboard and WhatsApp boundaries. Restricted report `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-26_317.md`. No backend, API, database or migration changes are required.

## #318 — Integrated season and showcase validation

The initial HEAD and remote `feat/lances-mvp` both matched the coordinator's approved integration SHA `123541222dc68c51f252000b02ccf39af1fbf6b5`. Remote `main` pointed to `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`. V1–V25 matched `main`, and V26–V34 were additions on the integration branch. Flyway applied all 34 migrations to a fresh PostgreSQL 17.12 database.

The authorized local run used an isolated API, PostgreSQL 17.12, Redis 7.4.12, synthetic accounts and generated test images. The team had no authorized anonymized copy available locally. The coordinator reported that the original showcase task #31 could not be retrieved. The synthetic showcase used an exempt pelada, a historical season in 2025, one finalized session per month from January through December 2026, a friendly, a canceled session, and a separate pelada with its own admin and photo. The 2026 period ended on December 25. External mail and Web Push were disabled. The local in-app notices reached only synthetic accounts. Production and the owner's original records were outside this run.

### Comparison against persisted records

| Scope | Database and observed results |
| --- | --- |
| 2026 edition | 12 finalized sessions, 12 scored matches and 24 goals. All 12 months tied at two goals and two distinct players. The recap kept every tied month in order. The canceled session and its score, the friendly, the historical season and the other pelada's match were excluded. |
| Ranking and history | Each 2026 leader recorded 12 goals and 12 assists. The 2025 ranking showed three goals for one player. The overall ranking showed 19 and 12 goals respectively, including the four friendly goals. The scoped player history returned the same 12 sessions and 12 goals. The fixture built the legacy overall ranking from the finalized statistics and compared the response with those source rows. |
| Recap and exports | Both players tied at 12 goals, 12 assists, 24 goal contributions and 12 appearances (100%). The downloaded summary displayed the same 12 sessions, 12 matches and 24 goals, and the individual Playmaker card displayed 24 contributions split into 12 goals and 12 assists. Checked the actual PNGs visually, with OCR and with `sips`. The Feed files were 1080 × 1350, the Story files were 1080 × 1920, and each pair had matching SHA-256 hashes across viewports. |
| Closing, renewal and publication | The local scheduler captured both closed showcase seasons. The exempt showcase kept its pending renewal offer, which was visible to its admin. The control pelada published automatically with notices disabled. The showcase published its 2026 edition via the admin confirmation. Repeating the publish request preserved the timestamp and recap, with one notice per active member. The PostgreSQL suite used a controlled clock to check local midnight, renewal without a response, expiry of the offer and replay. It also covered concurrent publication and both notice settings in both modes. |
| Permissions and private images | The member could read the published edition and cover. The draft and its independent cover were hidden from that member before publication. Anonymous reads returned 401 and the unrelated pelada's admin received 403 for the summary and 404 for private images. A season from the other pelada and a foreign gallery selection returned 404. A member publish and photo edit returned 403. The saved gallery portrait and cover appeared in the correct export, and file reads provided `Cache-Control: no-store`. The other recipient could not mark a member's notice read. |

### Browser matrix

`/validar-ui` used playwright-cli and Chromium with the real local API, in dark mode with reduced motion at 375 × 812 and 1280 × 800. The supplied A edition, B banner and sharing references were compared at both widths. Captures, source totals, API results and downloads are under ignored `output/playwright/lances-318/`. The initial local run used an API port different from the Vite WebSocket proxy target and logged 502s. After routing the proxy to the disposable API, `/ws/info` returned 200 and the normal-flow rerun had no uncaught exceptions or unexpected errors. The known SockJS unload warning and the pre-login refresh 401 were excluded.

| Route | 375 × 812 | 1280 × 800 |
| --- | --- | --- |
| Home and ranking | The banner opened the exact edition. Keyboard selection changed to the 2025 ranking and to overall history. No horizontal overflow. | Same checks in the desktop shell. |
| Edition and history | Admin-only draft preview, member denial on the direct draft link, reduced-motion advance by keyboard, arrow navigation, visible focus, and both tied winners in the published edition. | Same checks. The draft's long monthly list can extend below the initial viewport. The published capture shows all 12 months with the controls visible. |
| Share and notices | Feed and Story previews and PNG downloads, Escape focus return, clipboard link for the exact winner and format, member access through that link, and one notice that opened the exact edition and stayed read after reload. No horizontal overflow. | Same checks with the side-by-side share layout. |
| Error and access states | The simulated summary 500 showed the retry action. The keyboard retry reloaded the real edition. Invalid share parameters left the viewer available. A valid share link shown to the unrelated admin displayed access denied without opening the card. | Same recovery and permission checks. |

### Checks

| Command | Result |
| --- | --- |
| `MAVEN_OPTS=-Xmx512m JAVA_HOME=/opt/homebrew/opt/openjdk@25 DOCKER_HOST=unix:///var/run/docker.sock ./mvnw -o test` in `core/` | 1,322 passed, zero failures, errors or skips. PostgreSQL 17.12 ran 30 Flyway schema and HTTP cases and 26 migration-data cases. |
| `bun install --frozen-lockfile`, `bun run lint && bun run build && bun run test`, and `bunx tsc -p e2e/tsconfig.json` in `client/` | Passed. Vitest ran 591 tests in 64 files. Existing TanStack React Compiler and Vite warnings were present. |
| Playwright 1.64.1 official Docker image on `linux/amd64`, Vite preview of the checked build, and `playwright test --grep '[Ll]ances\|Ranking' --workers=2 --timeout=90000` | 32 passed across both dark viewports. The suite also exercised unavailable photo fallback, simulated native share cancellation and copy fallback. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 94 Markdown files checked, with zero broken links and no whitespace errors. |

### Review and remaining acceptance

The #318 PR records validation only. Its diff has no security behavior, dependency, configuration or migration impact, so the [security review workflow](../SECURITY_REVIEW.md) does not require a new differential review for this evidence-only PR. The integration's release review remains scoped to its eventual target. The synthetic run provides no confirmation of the owner's real ranking, photos, session corrections or production-scale history. Repeat the comparison on an authorized anonymized copy before accepting that criterion. Native share delivery and WhatsApp transmission were outside the run.

### #318 follow-up — PR #199 visual checks

The owner accepted the synthetic showcase for MVP validation. The limits on real records and native delivery above still apply. This follow-up started from verified integration commit `2a16c660b30fb1aa628d6e4fd496553694a5d21d`.

- Inspected [the failed visual job](https://github.com/Guga2111/FutspringV2/actions/runs/52161310172/job/161294651793) with `gh run view 52161310172 --job 161294651793 --log-failed` and downloaded the report with `gh run download 52161310172`. Compared expected, actual and diff PNGs at both widths. Both expected files matched the tracked baselines byte for byte. The [member catalog](../../client/docs/routing.md) adds “Lances” after “Prêmios” in the area list. Later entries move within the desktop grid and mobile gains one 68 px row (1654 to 1722 px). Only these two reviewed CI captures replaced baselines. The notice, Assinar destination, disabled action, overflow and unmatched-request checks remain intact.
- The [viewer design](2026-12-26-lances-experiencia-design.md) requires preserving elapsed time. CI sampled the gesture and manual pauses about one frame early. A transform animation probe in the Linux amd64 Playwright image recorded `playState === "paused"` with `pending === true` at 49.97 ms. After `Animation.ready`, the clock held at 66.70 ms across two animation frames and reached 100.11 ms on resume. The test now checks exact stability after readiness and forward progress on the same animation for a hold, simulated tab hide, manual pause and editor overlay. Closing the editor while manually paused must still preserve the original time. No product code, thresholds or CI settings changed.

| Command | Result |
| --- | --- |
| `bun install --frozen-lockfile`, `bun run lint && bun run build && bun run test` and `bunx tsc -p e2e/tsconfig.json` in `client/` | Passed. 591 tests in 64 files. Existing React Compiler and Vite warnings remain. |
| `CI= bunx playwright test e2e/visual.spec.ts:1092 e2e/visual.spec.ts:1543 --workers=1 --timeout=90000 --repeat-each=2 --output=/tmp/l318-focused` | 8/8 passed without retries in 52.2 s. Reused the suite's Vite preview inside the Playwright 1.64.1 Noble Linux amd64 container. Both runs covered mobile-dark (375 × 812) and desktop-dark (1280 × 800). |
| `CI=true PLATFORM=linux/amd64 bun run test:visual:docker --workers=2 --timeout=90000` | Full suite in 9.4 minutes. 270 passed, zero failures or retries, 18 existing viewport-specific skips (3 mobile, 15 desktop). All four affected cases passed. The local worker and timeout flags accommodate emulation. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 94 Markdown files, zero broken links or whitespace errors. |

Security impact: no. This follow-up changes only synthetic screenshots, playback assertions and evidence. It leaves read-only checks, permissions, data handling and CI configuration unchanged. The visual suite uses mocked APIs and a simulated visibility event. It does not exercise OS-level tab suspension.
