# Vietnamese calendar

Policy `vn-civil-utc7-midnight@1.1.0` supports Gregorian civil dates from 1990-01-01 through 2049-12-31 inclusive. The fixed UTC+07:00 offset is part of this modern policy. Historical regional offsets, alternative Tý rollover schools and Bát Tự solar-term pillars are outside this policy.

## Calendar table

`workers/calendar-data/generate.mjs` uses Astronomy Engine 2.1.19 to obtain New Moon instants and the 12 major solar terms at multiples of 30° of ecliptic solar longitude. It converts instants to UTC+07:00 civil dates before testing membership. The month containing winter solstice (270°) is lunar month 11. A span of 13 lunations between month-11 anchors repeats the preceding month number for the first intervening month with no major solar term. A major term on a new month's start date belongs to the new month.

Generation compares every supported civil day, including both bounds, with LunarDate 2.0.1, an independent Vietnam-specific lookup implementation based on Hồ Ngọc Đức's work. All 21,915 days in the retained 743 lunar-month records agree. A preliminary extension through 2099 disagreed at month starts on 2054-05-08, 2077-11-16 and 2085-10-19. The implementation uses the verified 1990–2049 interval and rejects dates beyond it. This comparison does not establish the correct convention for the disputed events.

At runtime, a Java binary search locates the month start in an immutable table. A reverse conversion validates the leap flag and day against the actual month and confirms the resulting date is in range. Requests at API boundaries use strict ISO Gregorian dates. The generator and runtime do not depend on the host timezone.

## Can Chi and birth hours

The year cycle takes the lunar year from the converted date, with Giáp Tý at index zero and the year index offset by 4. Month 1 has branch Dần and a stem derived from the year stem. Leap months retain the ordinary month's Can Chi. The day index is the Gregorian epoch day plus 17 modulo 60, equivalent to Julian day number plus 49 modulo 60. The birth-hour stem follows twice the day-stem index plus the hour-branch index modulo 10. Hour windows are half-open.

Each civil day splits Tý into `[00:00, 01:00)` and `[23:00, 24:00)`, using its own day stem. Hours Sửu through Hợi use consecutive two-hour windows starting at 01:00. Intervals are returned with the UTC+07:00 offset and an exclusive end. Omitting a time omits the hour result. Selecting a branch during search returns its actual window or windows.

## Verification

The golden CSV uses boundary and leap-month results from LunarDate 2.0.1. The Java suite also round-trips every date in the supported domain and confirms the intervals partition every minute of a representative day. Run `pnpm calendar:generate` and verify the resulting CSV is unchanged for reproducibility.

See [source registry](RULE_SOURCE_REGISTRY.md) and [golden fixtures](../tests/golden-fixtures/vietnamese-calendar.csv).
