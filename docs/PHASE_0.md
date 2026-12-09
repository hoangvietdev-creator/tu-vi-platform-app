# Phase 0 — repository audit and research

The baseline is GitHub `main` at `f10e0a1b481ba3d17d181f16689bf52515f37392`. The only tracked file at that commit is a title-only README. The working tree was clean. The checkout matched `git ls-remote --symref origin HEAD 'refs/heads/*' 'refs/tags/*'`. There was no executable application, dependency manifest, existing architecture, test suite, rule data, CI, or benchmark. There was no existing code to consolidate or preserve.

The cloud environment provides Java 21, Node 24, pnpm 11, Docker Compose and Chromium. The Maven distribution is reachable through Maven Central. Internet policy permits the configured package registries. Direct requests to the original Vietnamese calendar pages and the US Naval Observatory returned a proxy 403. See [rule sources](RULE_SOURCE_REGISTRY.md) for the scope of research and evidence.

The initial domain target is civil dates from 2000 through 2049 on a fixed UTC+07:00 Vietnamese calendar policy. The interval and day rollover convention is explicit and independently versioned. Historical calendar reconstruction and verified Tam Hợp Phái star rules require separate evidence. The API must expose these support limits.

The main risks are wrong school attribution, local-day errors near astronomical boundaries, high-cardinality search results, collection of unnecessary birth data and accidental exposure of engineering controls. Introduce versioned calendar and rule boundaries, compare fixtures from outside the implementation, page search by stable cursors and keep the initial public calculations stateless.

- [Architecture decision](adr/0001-modular-monolith.md)
- [Roadmap](../ROADMAP.md)
