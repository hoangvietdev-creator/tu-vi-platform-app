import { SearchMoonPhase, SearchSunLongitude } from 'astronomy-engine'
import lunarReference from '@nghiavuive/lunar_date_vi'
import { writeFileSync } from 'node:fs'

const { SolarDate } = lunarReference
const DAY = 86_400_000
const offset = 7 * 3_600_000
const civilDay = (time) => Math.floor((time.date.getTime() + offset) / DAY)
const utc = (year, month, day) => new Date(Date.UTC(year, month - 1, day))
const iso = (day) => new Date(day * DAY).toISOString().slice(0, 10)

const phases = []
let start = utc(1988, 10, 1)
while (start < utc(2051, 3, 1)) {
  const phase = SearchMoonPhase(0, start, 40)
  if (!phase) throw new Error('New Moon search returned no event')
  phases.push(civilDay(phase))
  start = new Date(phase.date.getTime() + DAY)
}

const terms = Array.from({ length: 63 }, (_, i) => 1988 + i).flatMap((year) =>
  Array.from({ length: 12 }, (_, i) => {
    const longitude = (300 + i * 30) % 360
    const term = SearchSunLongitude(longitude, utc(year, i + 1, 12), 19)
    if (!term) throw new Error(`Missing solar term ${year} ${longitude}`)
    return { day: civilDay(term), longitude, year }
  }),
)

const anchors = terms
  .filter(({ longitude }) => longitude === 270)
  .map(({ day, year }) => ({ index: phases.findLastIndex((start) => start <= day), year }))
const rows = []
for (let i = 0; i + 1 < anchors.length; i++) {
  const first = anchors[i]
  const next = anchors[i + 1]
  const count = next.index - first.index
  if (count !== 12 && count !== 13) throw new Error(`Unexpected lunation count ${count}`)
  const leapAt =
    count === 13
      ? phases.findIndex(
          (day, index) =>
            index > first.index &&
            index < next.index &&
            !terms.some((term) => day <= term.day && term.day < phases[index + 1]),
        )
      : -1
  if (count === 13 && leapAt === -1) throw new Error(`Unresolved leap month ${first.year}`)
  let lunarYear = first.year
  let month = 11
  for (let j = first.index; j < next.index; j++) {
    if (j > first.index && j !== leapAt) {
      month = (month % 12) + 1
      if (month === 1) lunarYear++
    }
    rows.push({ start: phases[j], end: phases[j + 1], year: lunarYear, month, leap: j === leapAt })
  }
}

const min = utc(1990, 1, 1).getTime() / DAY
const max = utc(2049, 12, 31).getTime() / DAY
const included = rows.filter((row) => row.start <= max && row.end > min)
const differences = []
for (const row of included) {
  for (let day = Math.max(row.start, min); day < row.end && day <= max; day++) {
    // Set civil fields explicitly so the cross-check is independent of host timezone.
    const [year, month, date] = iso(day).split('-').map(Number)
    const reference = new SolarDate({ year, month, day: date }).toLunarDate().get()
    if (
      reference.day !== day - row.start + 1 ||
      reference.month !== row.month ||
      reference.year !== row.year ||
      Boolean(reference.leap_month) !== row.leap
    ) {
      differences.push(iso(day))
    }
  }
}
if (differences.length) throw new Error(`Disagreement with Vietnamese reference: ${differences.join(', ')}`)
console.log(`Compared ${max - min + 1} civil days across ${included.length} lunar months: zero disagreements`)

const csv = included
  .map(({ start, end, year, month, leap }) => [iso(start), end - start, year, month, Number(leap)].join(','))
  .join('\n')
writeFileSync(
  new URL('../../backend/calendar-engine/src/main/resources/lunar-months.csv', import.meta.url),
  `# First civil day, days, lunar year, lunar month, leap (0/1)\n${csv}\n`,
)
