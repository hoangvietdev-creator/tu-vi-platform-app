# TuVi Engine 5.0 — Tam Hợp Phái

TuVi Engine 5.0 calculates Vietnamese calendar and Can Chi, twelve-palace natal charts, reverse chart and weight searches, Four Pillars, Cân Xương, and selected annual and monthly transit layers. The default Lập lá số workspace follows the supplied demo layout. It includes five themes, saved chart comparison, local consent-based candidate matching, chart exports and a separate protected Testering health view.

## Run locally

Requires a Java 21 **JDK**, Node.js 24, pnpm 11.25, OpenSSL and Docker Compose.

```sh
pnpm install --frozen-lockfile
pnpm build
./mvnw -B -ntp verify
./infrastructure/docker/dev-env.sh
docker compose up -d --wait --build
```

Compose binds Nginx to `127.0.0.1:3000`. PostgreSQL, MongoDB and the application port remain on the private Compose network. The local environment script creates an ignored `.env` once, with restricted permissions and random database and engineering credentials. To access `/api/testering` locally, use username `engineer` and the generated `TUVI_ENGINEERING_PASSWORD`. The optional `engineering` profile is for local development. With the `storage` profile, Testering also provides persistent scheduled verification at `/api/testering/checks`. Use `docker compose down` to stop the stack and retain database volumes.

For a faster standalone UI workflow, run `java -jar backend/bootstrap/target/tuvi-backend.jar` from the repository root, and run `pnpm dev` separately. The default standalone profile excludes the databases and disables engineering login. Vite proxies calendar API calls to the service at port 8188.

## Verify

- `./mvnw -B -ntp verify` runs Java domain and HTTP authorization tests.
- `pnpm calendar:generate` re-derives and cross-checks the calendar table.
- `pnpm build` builds both independent apps and checks their TypeScript.
- With the Compose stack running, install Chromium using `pnpm exec playwright install chromium`. Load the generated variables with `set -a; . ./.env; set +a` and run `pnpm test:e2e`. Set `TUVI_CHROMIUM_PATH` to use an existing compatible Chromium.

## Scope

Supported Gregorian civil dates are **1990-01-01 to 2049-12-31**, fixed UTC+07:00. Enter a birth time and calculation gender to compute placements. Regular lunar months are the default. The birth form and chart search offer the two documented leap-month options. Cân Xương can explicitly use the corresponding regular month weight. The explicitly versioned Vietnamese natal reference profile is described in the [calculation specification](docs/TUVI_CALCULATION_SPEC.md).

For the demo date use **15/06/1998, 12:30, Nam**. The screen computes its own chart from these inputs. The demo's illustrative star positions and score are not stored as expected results. Use Đánh giá lá số to enter custom criteria. Candidate matching and Kho lá số store data only in the current browser. Use In & xuất dữ liệu to choose a saved chart.

See the [implementation matrix](docs/DEMO_IMPLEMENTATION_MATRIX.md), [source records](docs/RULE_SOURCE_REGISTRY.md), [API contract](docs/openapi.yaml) and [roadmap](ROADMAP.md) for limits. The remaining production scope includes a shared authorized applicant database, traditional scoring weights and broader engineering observability.


## GitHub Codespaces

Choose **Code → Codespaces → Create codespace**. The workspace builds the Java and React applications and starts Compose on port 3000. Open **Ports → TuVi Engine 5.0** when setup completes. The port stays private by default.

Candidate messages require the Compose storage profile and PostgreSQL. Chat accounts are separate from the synthetic chart profiles. The synthetic profiles are loaded from **Tìm kiếm ứng viên → Nạp 8 hồ sơ mẫu**. To try two-way chat, register two distinct accounts in separate browser profiles and open a conversation using the other account's username.

The installation targets an 8 GB development machine. The running Compose services set memory ceilings of 128 MiB for Nginx, 768 MiB each for Java and MongoDB, and 384 MiB for PostgreSQL. Build tools and Docker use additional memory. The in-process WebSocket fan-out is for a single application instance.
