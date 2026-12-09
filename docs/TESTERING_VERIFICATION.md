# Testering server verification

`/api/testering/checks` is a protected screen in Testering. PostgreSQL, migration V2 and the `storage` profile provide a single persistent recurring schedule and the latest 100 run reports. The overview displays the latest 20. The schedule is disabled on a fresh database.

An operator can run the five deterministic source fixtures immediately or set a recurrence between 1 and 10,080 minutes. When enabled, the first run is due one interval after saving. The server polls every 15 seconds by default. It checks the due timestamp under a PostgreSQL row lock, then records the result and advances the next due time in the same transaction. Repeated polling skips a currently locked schedule. After a restart, one due run is processed and recurrence continues from that run. Missed intervals are not replayed as a burst. The lock also serializes manual runs.

`OBSERVABILITY_VIEWER` permits read access. Writes to the verification routes require `TEST_OPERATOR` and a Spring Security CSRF token. The local engineering credential has both authorities. The fixtures use fixed public sample dates and record only result codes and duration. They never execute arbitrary commands, external HTTP, or operator-supplied SQL. The engineering suite covers representative runtime assertions. The full Maven and Playwright suites remain separate CI gates.
