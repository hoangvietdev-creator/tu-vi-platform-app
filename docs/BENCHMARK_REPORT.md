# Benchmark report

No performance benchmark or production resource test was run for the initial calendar milestone. Calendar cross-checks, Java tests and end-to-end browser tests measure correctness only. No performance improvements or production capacity are claimed.

## Natal reference baseline

A single exhaustive reverse-search request over 1990-01-01–2049-12-31 completed in 5.659 s wall time through local Compose/Nginx on an x86_64 Cloud machine with five available host CPUs and a 2-CPU / 768 MiB Java container limit. The query required Tử Vi and Thiên Cơ at Tý. They always occupy distinct positions in this profile, so the expected result was empty. The HTTP response was 200, with no continuation and 643 lunar leap-month days excluded. This is one observed full scan. It does not establish latency percentiles, throughput under concurrency, optimized solver equivalence or a production capacity target.
