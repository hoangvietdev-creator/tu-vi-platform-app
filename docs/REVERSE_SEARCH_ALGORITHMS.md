# Exact calendar search

The implemented `/api/v1/calendar/search` enumerates each Gregorian date in an inclusive interval within the calendar policy. Optional lunar month, lunar day, leap flag, year branch and day branch predicates are combined by logical AND. An hour branch decorates matching dates with all its half-open birth windows. This does not require assuming an exact minute. The search returns the canonical date ordering with at most 100 rows per page. It probes one further matching date before returning a continuation, so `complete` says whether pagination has reached the end of the domain.

A cursor is the last returned Gregorian date and must be reused with the same filters, range and policy version. An empty terminal page returns an empty list, no cursor and `complete: true`. Requests are stateless. Memory is proportional to page size and the calendar table. The largest domain is 18,263 civil dates per request.

The published Tam Hợp Phái RuleSet is a prerequisite for the separate chart reverse solver. There are no chart-star search results, optimized solver claims, indexes, schedulers or benchmark claims in this release.
