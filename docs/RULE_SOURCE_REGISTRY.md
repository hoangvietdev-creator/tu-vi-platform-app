# Rule source registry

| ID | Reference | Scope | Evidence and status |
| --- | --- | --- | --- |
| SPEC-5 | TuVi Engine 5.0 — Tam Hợp Phái, master specification, §§16–34 | Palace grid, visual classifications, naming and initial calendar requirements | User-provided specification. Approved as a presentation requirement. It supplies no independent verification fixtures for star placement. |
| AM-LICH | Hồ Ngọc Đức, *Âm lịch Việt Nam*, “Thuật toán tính âm lịch”, Universität Leipzig personal publication | Astronomical Vietnamese calendar conventions | Original publication at <https://www.informatik.uni-leipzig.de/~duc/amlich/> returned proxy HTTP 403 in the development environment. Do not treat it as verified from that URL in this phase. |
| USNO-MOON | United States Naval Observatory, Astronomical Applications Department, *Phases of the Moon* | Independent astronomical checks | <https://aa.usno.navy.mil/data/MoonPhases> API host returned proxy HTTP 403. |
| THP-PLACEMENT | Tam Hợp Phái source material | Palace assignment, placement, dignity, transformations, cycles and derived attributes | No edition, pages or verified golden charts were supplied. DRAFT for edition-specific rules. See the independently exercised software reference profile below. |
| BAZI-TERMS | Bát Tự solar-term and pillar conventions | Four pillars, hidden stems and Ten Gods | Versioned software and astronomical comparison documented below. Luck cycles pending. |
| BONE-TABLES | Cân Xương weight tables and leap-month conventions | Exact arithmetic in chỉ | Published software tables compared. A selected regular-month profile is active. |

## Active calendar evidence

| ID | Version and license | Role | Evidence |
| --- | --- | --- | --- |
| ASTRO-2 | Donald Cross, [Astronomy Engine](https://github.com/cosinekitty/astronomy), 2.1.19, MIT | New Moon and solar longitude event times | Pinned generation dependency. The upstream repository describes comparisons against NOVAS and JPL Horizons. |
| LUNARDATE-2 | NghiaCaNgao, [LunarDate](https://github.com/NghiaCaNgao/LunarDate), 2.0.1, ISC | Independent Vietnamese Gregorian/lunar comparison and calendar golden fixtures | Full daily agreement in 1990–2049. Fixture values use the package's year, month and day Can Chi. This is calendar evidence only. |
| POLICY-1 | [Vietnamese civil policy](CALENDAR_ALGORITHMS.md), 1.1.0 | Fixed UTC+07:00 offset, midnight day stem and half-open hour intervals | Versioned product policy tested at 00:00, 01:00 and 23:00. Other historical and traditional rollover policies remain unsupported. |


## Calculation reference profiles

| ID | Published reference | Verified scope |
| --- | --- | --- |
| LASOTUVI-012 | Doan Nguyen, [lasotuvi 0.1.2](https://pypi.org/project/lasotuvi/0.1.2/), MIT | Independent fixture outputs for 42 birth inputs including 1998-06-15. Used for Mệnh/Thân, Cục, natal placements, recorded dignity, Tuần and Triệt. |
| IZTRO-265 | Sylar Long, [iztro 2.6.5](https://www.npmjs.com/package/iztro/v/2.6.5), MIT | Independent agreement on Mệnh/Thân, Cục and main star positions in the fixture set. Supplies the ordered Trường Sinh cycle and documented transit conventions. Distinct settings and school variants are not mixed silently. |
| LUNARJS-177 | 6tail, [lunar-javascript 1.7.7](https://www.npmjs.com/package/lunar-javascript/v/1.7.7), MIT | Independent solar-term times, Four Pillars, hidden stems and Ten Gods. Verified with fixtures and an explicit civil boundary. |
| CHENGGU-DSH | [dsh-metaphysics 0.90.4](https://www.npmjs.com/package/dsh-metaphysics/v/0.90.4), MIT | Selected table variant for integer Cân Xương. Other software variants differ. |
| CUSTOM-SCORE-1 | [Specified user criterion normalization](CHART_SCORING_SPEC.md) | Configurable arithmetic and contribution tests. No canonical traditional weights. |
