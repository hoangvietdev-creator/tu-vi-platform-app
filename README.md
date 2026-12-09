# TuVi Engine 5.0 — Tam Hợp Phái

The first runnable milestone supports Vietnamese Gregorian/lunar conversion, Can Chi, local birth-hour intervals, and exact calendar-condition search. The default Lập lá số workspace follows the supplied demo layout and uses the real calendar backend. It includes five global themes, a searchable presentation catalog and a separate protected Testering health view. Supported civil dates are 2000-01-01 through 2049-12-31 at fixed UTC+07:00.

## Run locally

Requires a Java 21 **JDK**, Node.js 24, pnpm 11.25, OpenSSL and Docker Compose.

```sh
pnpm install --frozen-lockfile
pnpm build
./mvnw -B -ntp verify
./infrastructure/docker/dev-env.sh
docker compose up -d --wait --build
```

Compose binds Nginx to `127.0.0.1:3000`. PostgreSQL, MongoDB and the application port remain on the private Compose network. The local environment script creates an ignored `.env` once, with restricted permissions and random database and engineering credentials. To access `/api/testering` locally, use username `engineer` and the generated `TUVI_ENGINEERING_PASSWORD`. The optional `engineering` profile is for local development. Use `docker compose down` to stop the stack and retain database volumes.

For a faster standalone UI workflow, run `java -jar backend/bootstrap/target/tuvi-backend.jar` from the repository root, and run `pnpm dev` separately. The default standalone profile excludes the databases and disables engineering login. Vite proxies calendar API calls to the service at port 8188.

## Verify

- `./mvnw -B -ntp verify` runs Java domain and HTTP authorization tests.
- `pnpm calendar:generate` re-derives and cross-checks the calendar table.
- `pnpm build` builds both independent apps and checks their TypeScript.
- With the Compose stack running, install Chromium using `pnpm exec playwright install chromium`. Load the generated variables with `set -a; . ./.env; set +a` and run `pnpm test:e2e`. Set `TUVI_CHROMIUM_PATH` to use an existing compatible Chromium.

## Scope

This milestone implements the calendar foundation and selected interface work. It does not calculate Tam Hợp Phái palace or star placements, Bát Tự, Cân Xương, fortune periods or candidate ranking. Chart-specific reverse search requires a verified forward RuleSet. See the [demo references](docs/DEMO_REFERENCE.md), [implementation matrix](docs/DEMO_IMPLEMENTATION_MATRIX.md), [roadmap](ROADMAP.md), [phase report](docs/PHASE_1_2.md), [source records](docs/RULE_SOURCE_REGISTRY.md) and [API contract](docs/openapi.yaml).
