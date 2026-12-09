# Demo-to-implementation matrix

| Demo component | Reference | Implementation | API and source | Interaction | Verification | Remaining differences |
| --- | --- | --- | --- | --- | --- | --- |
| Jade brand, desktop sidebar | First screenshot and §§4–5 | `App`, `Compass`, responsive sidebar CSS | Approved text and color tokens | Default Lập lá số, supported routes and theme control | Playwright asserts desktop sidebar width, brand background and absence of Testering links | Original SVG and source CSS unavailable. Items without a working feature are disabled. |
| Compact brand and selector | Second screenshot and §6 | Compact brand row and native theme select | Theme tokens and local preference | Instant theme switch, persistent choice, collapsible navigation | Playwright checks compact layout, all five palettes and form state retention without calendar requests | Mobile navigation and birth form remain available above the chart. |
| Birth form | First screenshot and §7 | `LookupScreen`, supplementary birth options | `POST /api/v1/calendar/lookup` and `/solar` | Gregorian and lunar inputs, leap month, optional birth time. Name and reference year stay client-side. | Playwright submits both calendar modes and checks real results and request fields. | Gender is a form field reserved for natal calculation. Saving, comparison, chart exports and natal rules are pending. |
| Twelve-palace frame | Both screenshots and §§8–15 | `Chart`, fixed branch positions, five element backgrounds, signs and zodiac icons | Built-in fixed branch presentation. Center populated by calendar API. | Highlights the computed birth-hour branch. | Playwright checks all twelve grid positions, background colors and calculated hour. | Palace names, star placements, dignity, Trường Sinh, Tuần/Triệt and scoring require verified rules. The supplied illustrative records are not loaded into the application. |
| Reverse search | §§16–18, screenshot unavailable | `CalendarSearchScreen` | `POST /api/v1/calendar/search`, exhaustive calendar solver | Calendar predicates, exact date results and pagination | Playwright exercises regular/leap-month matches and full page navigation | Star predicates, saved searches and chart reverse search remain pending. |
| Star catalog and references | §5 and §12, screenshots unavailable | `StarCatalog`, source page | Presentation metadata and documented sources | Accent-insensitive search | Playwright exercises the star catalog search. | Catalog entries do not imply verified placement rules. |
| Testering | §§33–41, screenshot unavailable | Independent health app | Protected `/api/testering` and Micrometer/Actuator diagnostics | Real health metrics, authentication and deep links | End-to-end access checks retained. | Execution graphs, schedules and profiling controls are pending. |
| Other calculation and management pages | §§19–24 and §43, screenshots unavailable | Roadmap | Verified engines and persistence required | Pending | Unrun | Missing source views, engine evidence and corresponding services. |

The layout tests assert geometry and theme colors and capture screenshots at both reference widths. They do not perform an image-to-image approval check against the supplied screenshots. No performance benchmark was run for this frontend increment.

## Execution record

The production Vite builds passed for Web and Testering. Java ran 19 tests and Playwright ran 9 tests against the local Compose stack, with zero failures or skips. The rendered page was also inspected at the two reference viewport widths with a real calendar result.
