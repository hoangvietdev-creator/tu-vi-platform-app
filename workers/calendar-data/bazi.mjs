import { SearchSunLongitude } from 'astronomy-engine'
import lunarReference from 'lunar-javascript'
import { writeFileSync } from 'node:fs'

const keys = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪']
const rows = []
let largestDifference = 0
for (let year = 1989; year <= 2050; year++) {
  const reference = lunarReference.Solar.fromYmd(year, 6, 15).getLunar().getJieQiTable()
  for (let month = 0; month < (year === 2050 ? 1 : keys.length); month++) {
    const event = SearchSunLongitude((285 + month * 30) % 360, new Date(Date.UTC(year, month, 1)), 14)
    if (!event) throw new Error(`Solar term missing for ${year}-${month + 1}`)
    const independent = new Date(reference[keys[month]].toYmdHms().replace(' ', 'T') + '+08:00')
    const difference = Math.abs(independent.getTime() - event.date.getTime())
    if (!Number.isFinite(difference) || difference > 60_000)
      throw new Error(`Solar term disagreement: ${year}-${month + 1}`)
    largestDifference = Math.max(largestDifference, difference)
    const instant = new Date(Math.round(event.date.getTime() / 1000) * 1000).toISOString()
    rows.push(`${instant},${year},${month}`)
  }
}
writeFileSync(
  new URL('../../backend/calendar-engine/src/main/resources/bazi-terms.csv', import.meta.url),
  '# UTC instant, Gregorian year, zero-based calendar month\n' + rows.join('\n') + '\n',
)
console.log(`Compared ${rows.length} solar terms; maximum difference ${largestDifference / 1000}s`)
