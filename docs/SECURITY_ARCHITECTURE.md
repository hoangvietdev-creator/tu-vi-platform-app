# Baseline security

Spring Security denies routes by default. Public access is limited to the configured calendar endpoints and aggregate health. Calendar POST operations are stateless read operations and are exempt from CSRF. Testering HTML, deep links, static assets and diagnostics require the `OBSERVABILITY_VIEWER` authority. The default deployment profile has no local engineering account. The optional local engineering profile requires a high-entropy environment credential and hashes it with bcrypt. Use it on local or otherwise appropriately authenticated private development access only. OIDC, production credential lifecycle and privileged operations are future deliverables.

Calendar responses use `Cache-Control: no-store`. Names entered on the main page are only used during rendering. The service does not store calendar queries or forward birth data to other services. Nginx limits request payload size and gives engineering and API paths precedence over the main SPA. PostgreSQL and MongoDB have private networks and separate credentials in Compose. The MongoDB application user is scoped to the TuVi database. No application path currently writes personal data.

No candidate accounts, consent, export permissions or internet-facing production deployment have been validated.
