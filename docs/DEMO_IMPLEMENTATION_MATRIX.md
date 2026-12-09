# Demo-to-implementation matrix

| Demo component | Reference | Live implementation | Remaining scope |
| --- | --- | --- | --- |
| Brand, navigation and themes | Desktop and compact screenshots | Responsive shell with twelve Earthly Branch positions and five persisted palettes | Source SVG and reference assets for other screens unavailable |
| Lập lá số | Both screenshots | Real Gregorian/lunar forms, Mệnh/Thân, twelve palaces, Nạp Âm, Cục, 14 main stars, implemented auxiliary stars, day/time data, Tuần/Triệt, Trường Sinh and decade ranges | Supports explicit repeat/split leap-month policies. Additional traditional rules remain pending. |
| Truy xuất ngược | Demo master §§16–18 | Exact calendar and chart searches, position and star/dignity constraints, AND/OR/NOT, Cân Xương mode and combined filtering, stable page cursors, exact fast evaluation, real birth-hour windows, and streamed whole-query CSV | Durable asynchronous jobs and larger-scale planner/indexing remain pending. |
| Kho lá số and So sánh | Demo master §20 | Browser snapshots, rename, copy, delete, reopen, compare, preserve rule version | Shared authenticated PostgreSQL library |
| Lịch sử truy xuất | Navigation | Save and replay calendar, chart and weight searches | Authenticated remote history |
| Bát Tự and Cân Xương | Demo master §§21–22 | Four Pillars, hidden stems and Ten Gods. Exact four-part weights and reverse lookup. | Bát Tự luck cycles. Cân Xương offers same-month weight for leap months as an explicit option. |
| Sao lưu & vận hạn | Demo master §§23–24 | Annual and regular monthly layers, age, Đại hạn and Tiểu hạn, toggles for original and transit stars | Extended layers and verified annual prediction or scoring model |
| Đánh giá lá số | Master Spec §54 | Configurable signed contributions and normalized score | Canonical traditional weights and six-aspect score |
| Ứng viên | Demo master §19 | Voluntary browser profiles, mandatory and excluded predicates, same-version similarity ranking, opt-in and revocation, shortlist | Shared identity, remote candidate discovery and audit |
| In, xuất and cài đặt | Demo master §43 | Print / PDF through the browser, SVG and PNG chart rendering, CSV/XLSX rows and JSON saved snapshot, persistent theme | Production shared preferences. Entire search result exports stream in CSV. |
| Testering | Demo master §§33–41 | Independent protected health, JVM metrics and PostgreSQL-backed recurring verification with run history | Graphs, traces, profiling and broad multi-suite orchestration |

See the [source registry](RULE_SOURCE_REGISTRY.md) and [natal profile](TUVI_CALCULATION_SPEC.md). The desktop and compact geometry are checked in Playwright. The illustrated reference rows are not used as expected chart outputs.

## Verification

The local Compose run executes Java `verify` and Playwright against Nginx. Current coverage includes the 1998 demo input, lunar leap-month conversion, chart and weight queries, saved query replay, scoring contributions, consent withdrawal, natal and transit display, and chart file signatures. The source fixtures cover 42 independent natal comparisons, 21,915 civil calendar dates and 732 solar-term observations. See the [baseline benchmark](BENCHMARK_REPORT.md) for the bounded full-domain search observation.
