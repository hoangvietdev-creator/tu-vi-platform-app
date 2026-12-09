# Rule source registry

| ID | Reference | Scope | Evidence and status |
| --- | --- | --- | --- |
| SPEC-5 | TuVi Engine 5.0 — Tam Hợp Phái, master specification, §§16–34 | Palace grid, visual classifications, naming and initial calendar requirements | User-provided specification. Approved as a presentation requirement. It supplies no independent verification fixtures for star placement. |
| AM-LICH | Hồ Ngọc Đức, *Âm lịch Việt Nam*, “Thuật toán tính âm lịch”, Universität Leipzig personal publication | Astronomical Vietnamese calendar conventions | Original publication at <https://www.informatik.uni-leipzig.de/~duc/amlich/> returned proxy HTTP 403 in the development environment. Do not treat it as verified from that URL in this phase. |
| USNO-MOON | United States Naval Observatory, Astronomical Applications Department, *Phases of the Moon* | Independent astronomical checks | <https://aa.usno.navy.mil/data/MoonPhases> API host returned proxy HTTP 403. |
| THP-PLACEMENT | Tam Hợp Phái source material | Palace assignment, placement, dignity, transformations, cycles and derived attributes | No edition, pages or verified golden charts were supplied. DRAFT research item. No production RuleSet. |
| BAZI-TERMS | Bát Tự solar-term and pillar conventions | Solar-term boundaries, luck cycles, hidden stems and Ten Gods | Verification pending. |
| BONE-TABLES | Cân Xương weight tables and leap-month conventions | Exact arithmetic in chỉ | Verification pending. |

## Active calendar evidence

| ID | Version and license | Role | Evidence |
| --- | --- | --- | --- |
| ASTRO-2 | Donald Cross, [Astronomy Engine](https://github.com/cosinekitty/astronomy), 2.1.19, MIT | New Moon and solar longitude event times | Pinned generation dependency. The upstream repository describes comparisons against NOVAS and JPL Horizons. |
| LUNARDATE-2 | NghiaCaNgao, [LunarDate](https://github.com/NghiaCaNgao/LunarDate), 2.0.1, ISC | Independent Vietnamese Gregorian/lunar comparison and calendar golden fixtures | Full daily agreement in 2000–2049. Fixture values use the package's year, month and day Can Chi. This is calendar evidence only. |
| POLICY-1 | [Vietnamese civil policy](CALENDAR_ALGORITHMS.md), 1.0.0 | Fixed UTC+07:00 offset, midnight day stem and half-open hour intervals | Versioned product policy tested at 00:00, 01:00 and 23:00. Other historical and traditional rollover policies remain unsupported. |

No Tam Hợp Phái placement rules have been verified, published or activated. The visual catalog is based on `SPEC-5` and is separate from deterministic rules.
