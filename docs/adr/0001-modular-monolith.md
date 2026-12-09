# ADR 0001 — Modular monolith

Accepted for the initial implementation.

A Java 21 Maven reactor separates pure calculation and registry modules from the Spring Boot transport and infrastructure. PostgreSQL is the transactional authority and MongoDB is the versioned RuleSet authority. Rule compilation will occur outside calculation loops and jobs will pin immutable versions. Avoid mandatory caches, distributed queues and separate worker services until a measured workload warrants them.

The frontend uses a pnpm workspace with independent Vite builds. The main application and Testering have separate entry points and visual systems. The service owns authentication and authorization at both the Testering HTML route and diagnostics API. Nginx forwards these routes to the service ahead of the main SPA fallback.

The initial calendar policy uses an explicit fixed civil UTC+07:00 offset within a documented domain. Midnight splits the Tý interval and changes the civil date. The calculation layer owns range validation and local interval boundaries. Chart and candidate operations remain gated by domain rules and consent respectively.

The first functional search scope is deliberately limited to published calendar fields. It uses exhaustive enumeration within each result page and deterministic continuation. Full chart reverse search requires a verified published forward RuleSet and canonical constraint fixtures. Optimization requires equivalence evidence.
