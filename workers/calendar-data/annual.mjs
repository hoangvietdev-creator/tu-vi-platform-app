import lunarReference from '@nghiavuive/lunar_date_vi'
import { readFileSync, writeFileSync } from 'node:fs'

const { SolarDate } = lunarReference
const monthFile = new URL(
  '../../backend/calendar-engine/src/main/resources/lunar-months.csv',
  import.meta.url,
)
const verified = new Map(
  readFileSync(monthFile, 'utf8')
    .split('\n')
    .filter((line) => /^\d/.test(line))
    .map((line) => line.split(','))
    .filter((row) => row[3] === '1' && row[4] === '0')
    .map(([date, , year]) => [Number(year), date]),
)
const yearBeginnings = []
for (let year = 1976; year <= 2050; year++) {
  let beginning
  for (let offset = 0; offset < 60; offset++) {
    const date = new Date(Date.UTC(year, 0, 1 + offset))
    const lunar = new SolarDate({ year, month: date.getUTCMonth() + 1, day: date.getUTCDate() })
      .toLunarDate()
      .get()
    if (lunar.month === 1 && lunar.day === 1 && lunar.year === year && !lunar.leap_month) {
      beginning = date.toISOString().slice(0, 10)
      break
    }
  }
  if (!beginning || (verified.has(year) && verified.get(year) !== beginning)) {
    throw new Error('Tết does not agree with the calendar reference for ' + year)
  }
  yearBeginnings.push(beginning)
}
writeFileSync(
  new URL('../../apps/web/src/annual-dates.json', import.meta.url),
  JSON.stringify(yearBeginnings) + '\n',
)
