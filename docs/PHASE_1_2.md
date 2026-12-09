# Phase 1–2 implementation report

## Phase 1 — Foundation

- Added the Maven Java 21 pure calendar engine and Spring Boot bootstrap, independent React/Vite apps, pnpm workspace and a GitHub Actions verification workflow.
- Added PostgreSQL and MongoDB to the local Compose stack. Flyway V1 applied successfully and created the initial transactional outbox table. MongoDB initialized its local registry account. Nginx served the SPA and routed the API and Testering independently.
- Added default-deny Spring Security, stateless calendar routes and authentication/authority checks on the Testering entry, assets and diagnostics. Testering presents measured service health, CPU, uptime, JVM heap and live threads. The local engineering account is profile gated. Production OIDC, schedules, incident diagnostics and full observability are pending.
- Environment note. Cloud initially supplied a Java runtime without `javac`; the verification build used the official Temurin 21 JDK from its Docker image. Restrictive Cloud file modes and inherited outbound proxy settings initially blocked container assets and the backend loopback health check. The runtime images now install the built assets with readable permissions and the health probe uses the internal direct route.

## Phase 2 — Calendar and Can Chi

- Implemented Gregorian/lunar conversion, leap months, Can Chi and half-open birth-hour intervals using the fixed UTC+07:00 midnight policy. All 18,263 dates in 2000–2049 match the independent LunarDate comparison. Historical calendars, alternative rollover policies and the later disputed boundaries are outside the supported domain.
- Added a stateless exact calendar search with inclusive date bounds, typed predicates, stable pagination and real birth-hour windows. The main web app includes a visual Earthly Branch grid, five theme presets and a separate searchable star name catalog. The compass mark was drawn from the text branding specification.
- Stored the OpenAPI schema and generated the calendar TypeScript models. Kept the generated astronomy table versioned and rebuildable.
- No verified Tam Hợp Phái source references or independent chart fixtures were available for palace assignment, star placement or dignity. The backend does not activate any traditional RuleSet. Bát Tự, Cân Xương, full reverse search, candidate matching, fortune, chart storage and export remain roadmap items.

## Executed verification

| Command or observation | Result |
| --- | --- |
| Maven Wrapper 3.9.11, `verify` with JDK 21 | 14 calendar tests and 5 HTTP contract tests passed. Zero failed or skipped. |
| `pnpm install --frozen-lockfile`, `pnpm build` | The lockfile installed. Type checking and both production frontend builds passed. |
| `pnpm calendar:generate`, `pnpm api:generate` | The generated table and OpenAPI types reproduced the workspace artifacts byte for byte. |
| `docker compose up -d --wait --build` | Nginx, Java, PostgreSQL and MongoDB started. Actuator reported UP. Flyway V1 reported successful. |
| `pnpm test:e2e` through Nginx with Chromium | Seven end-to-end tests passed. Zero failed or skipped. |
| Anonymous Testering and authenticated deep link | Anonymous entry and diagnostics returned 401. Authorized browser navigation and refresh returned live service health. |
| Performance benchmark or production validation | Unrun. No production capacity or deployment claim. |

Changes are in `apps/`, `backend/`, `packages/`, `workers/calendar-data/`, `infrastructure/`, `tests/`, `docs/` and repository build manifests. See [architecture decision](adr/0001-modular-monolith.md) for the dependency direction and [roadmap](../ROADMAP.md) for the remaining phases. The next phase is the versioned rule registry and compiler, with source verification for forward calculations.
