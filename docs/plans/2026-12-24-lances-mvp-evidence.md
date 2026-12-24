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
