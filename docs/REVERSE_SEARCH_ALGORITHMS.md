# Exact calendar search

The implemented `/api/v1/calendar/search` enumerates each Gregorian date in an inclusive interval within the calendar policy. Optional lunar month, lunar day, leap flag, year branch and day branch predicates are combined by logical AND. An hour branch decorates matching dates with all its half-open birth windows. This does not require assuming an exact minute. The search returns the canonical date ordering with at most 100 rows per page. It probes one further matching date before returning a continuation, so `complete` says whether pagination has reached the end of the domain.

A cursor is the last returned Gregorian date and must be reused with the same filters, range and policy version. An empty terminal page returns an empty list, no cursor and `complete: true`. Requests are stateless. Memory is proportional to page size and the calendar table. The largest domain is 21,915 civil dates per request.


## Chart search and CSV

The chart search scans the selected date, birth-hour branch and gender domain in stable cursor order. The default covers regular lunar months. Two explicit policies enable leap months. Whole-query CSV ignores an existing cursor or page size and streams in batches of 100, using the same exact predicates. Tý has two half-open intervals and therefore produces two CSV rows for one match. The calendar-only stream follows the same cursor discipline and includes leap months according to its filters.

Compilation resolves star IDs for major-star predicates. Palace location, major placements and dignity, Tuần/Triệt, Thân and Trường Sinh are checked against the same layout and tables used to render forward charts. If a condition cannot be determined from the lightweight layout, evaluation falls back to the full natal chart. The differential test compares the complete output with direct chart evaluation across AND, OR, negation and an auxiliary predicate.
