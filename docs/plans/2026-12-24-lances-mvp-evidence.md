# Lances MVP evidence

## #304 — Pelada seasons and historical backfill

The [approved design](2026-12-24-lances-temporadas-design.md) covers this database foundation. The worktree started at `bdd72bcd47bbe825ba98ec4a3153f3ac528eedc5`, the confirmed integration SHA. Remote `feat/lances-mvp` and `main` both had this SHA at implementation start, and both had V25 as their last migration.

### Validation

| Command | Evidence |
| --- | --- |
| `git ls-remote origin refs/heads/main refs/heads/feat/lances-mvp` and `git ls-tree origin/main:core/src/main/resources/db/migration` | Both refs matched the approved starting SHA. V26 was available and V1–V25 are unchanged. |
| `./mvnw -B test` in `core/`, with Java 25 and Docker enabled | 1,268 tests ran with zero skips. Only the scheduler unit class failed because its mocks still used the old unlocked lookup. All other classes passed, including all 19 `MigrationDataTest` cases against PostgreSQL 17.12, the scheduler transaction tests and the read-only subscription tests. |
| `./mvnw -B -Dtest=FlywayMigrationTest test` with isolated build output and the same worktree sources | The four PostgreSQL 17.12 integration tests passed, including the final HTTP case for 409, cross-pelada authorization and a waiting creation after admin revocation. |
| `./mvnw -B -Dtest=DailySchedulerServiceTest test` with isolated build output and the same worktree sources | All 10 tests passed with the corrected mocks and the new disabled-scheduler case. Together the full run and the targeted replacements cover 1,269 passing tests. |
| `bun install --frozen-lockfile --offline` and `bun run lint && bun run build && bun run test` in `client/` | Install, lint and build passed. Vitest passed 571 tests in 62 files. ESLint reported its existing React Compiler compatibility warning in `MatchHistoryTable.tsx` with zero errors. |
| `python3 scripts/check-docs-links.py` and `git diff --check` | 81 Markdown files checked with zero broken links. No diff whitespace errors. |

Dark-mode UI checks at 375 px and 1280 px apply to screen changes. This task changes the backend and its documentation.

### Security review

Trail of Bits `differential-review` at `149d7b21f4067765b82e67029730b42d228ef4b4` reviewed the integration baseline and the proposed change. The review verified same-pelada foreign keys, denial of direct client-role access, subscription and membership checks under the pelada lock, concurrent slot writes and preservation of historical data. The restricted report is `.security-reviews/FUTSPRING_DIFFERENTIAL_REVIEW_2026-12-24_304.md`. Reviewed commit IDs are recorded in the PR and report.

### Deployment considerations

V26 uses PostgreSQL 17 and requires `btree_gist` to be present or installable by the migration role. The backfill and index take locks on the session table. Validation used disposable databases. Sessions written after the backfill have a null season until a subsequent flow assigns them. All-time history includes those sessions.
