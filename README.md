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

The public entry page is `/dang-nhap`. Use the Compose storage profile for registration,
account data, wallet orders and chat. Two accounts can message each other after both
enable contact in **Tài khoản**. Consent to publish birth details for matching is separate.
Profiles, charts and search history saved in the browser use a separate storage scope
for each account. Previously saved anonymous browser entries are retained under their original keys.

The installation targets an 8 GB development machine. The running Compose services set memory ceilings of 128 MiB for Nginx, 768 MiB each for Java and MongoDB, and 384 MiB for PostgreSQL. Build tools and Docker use additional memory. The in-process WebSocket fan-out is for a single application instance.

## Account delivery and operations

Use TLS on the public domain and set `TUVI_COOKIE_SECURE=true` for production.
Set `TUVI_MAIL_ENABLED=true`, `TUVI_MAIL_HOST`, `TUVI_MAIL_PORT`,
`TUVI_MAIL_USERNAME`, `TUVI_MAIL_PASSWORD`, `TUVI_MAIL_FROM` and
`TUVI_PUBLIC_ORIGIN=https://your-domain` to send email using authenticated STARTTLS.
Users verify a recovery address through **Tài khoản** using their current password.
Reset links expire after 30 minutes, are stored only as digests, and revoke earlier
sessions after a successful reset. Set secrets only in a private deployment environment.

The operator grants admin privileges via PostgreSQL after verifying the exact account
that will be used. Under a trusted operator session, set `platform_admin = true` for
that account in the `chat_account` table. The application protects admin endpoints
independently of menu visibility. Testering remains separately authenticated.

Wallet orders represent manual bank transfers and cash. Creating a deposit does not
change available funds. A different admin confirms a receipt after checking settlement.
A withdrawal reserves the amount when requested and releases it if rejected.
Transaction IDs and receipt references are deduplicated in PostgreSQL. The app has no
card capture page, digital-wallet gateway, or automated payout integration. The admin
knowledge base stores sourced articles and versions; no remote model is provisioned.

## Optional Google, Apple and Facebook login

For Google directly, set `TUVI_GOOGLE_CLIENT_ID`, `TUVI_GOOGLE_CLIENT_SECRET`,
`TUVI_COOKIE_SECURE=true` and `TUVI_GOOGLE_CALLBACK_URL` to your public HTTPS
origin followed by `/api/v1/chat/oauth/callback/google`. Register that exact callback
with the Google OAuth client. The Google button is available once configured.

Apple and Facebook can use an HTTPS OpenID Connect broker, such as Keycloak.
Set the following in the deployment's private environment.

- `TUVI_OIDC_ENABLED=true`
- `TUVI_OIDC_ISSUER` is the realm's exact HTTPS issuer address.
- `TUVI_OIDC_CLIENT_ID` and `TUVI_OIDC_CLIENT_SECRET` identify a confidential client.
- `TUVI_OIDC_CALLBACK_URL` is the app's exact HTTPS address followed by
  `/api/v1/chat/oauth/callback/tuvi`. Allow this exact callback in the client.
- `TUVI_OIDC_PROVIDERS` lists enabled broker aliases, such as
  `google,apple,facebook`. Configure those provider credentials in the realm.

The app uses authorization code, PKCE and the verified issuer/subject identity.
An external account is never linked to a local password account by email.
The broker supplies its Apple, Google and Facebook production redirect URIs.
Broker provider buttons appear after the server has an enabled broker.
