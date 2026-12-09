# Verification

`./mvnw verify` runs JUnit 5 and AssertJ against the calendar engine and a Spring HTTP contract suite. Coverage includes published calendar boundary fixtures, every date in the supported round trip, all minutes in one civil day, leap month searches and paging, structured HTTP validation and engineering access control.

`pnpm calendar:generate` compares every supported civil date with the independent LunarDate implementation. `pnpm api:generate` rebuilds TypeScript models from OpenAPI. CI checks both outputs for reproducibility.

Playwright tests run against the full Compose stack via Nginx, including the protected engineering route and reload, a narrow mobile viewport, the five themes, Gregorian and lunar conversion, exact calendar filtering and pagination. Tests use only the local generated engineering credential and no external user records.

The CI workflow is configured but has not run on GitHub in this workspace. The chart, optimizer, candidate, export and benchmark suites require the corresponding feature implementations.
