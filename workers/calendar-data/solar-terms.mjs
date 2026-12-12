import { SearchSunLongitude } from 'astronomy-engine'
import lunarReference from 'lunar-javascript'
import { writeFileSync } from 'node:fs'

const names = [
  '小寒',
  '大寒',
  '立春',
  '雨水',
  '惊蛰',
  '春分',
  '清明',
  '谷雨',
  '立夏',
  '小满',
  '芒种',
  '夏至',
  '小暑',
  '大暑',
  '立秋',
  '处暑',
  '白露',
  '秋分',
  '寒露',
  '霜降',
  '立冬',
  '小雪',
  '大雪',
  '冬至',
]
const rows = []
let maximum = 0
for (let year = 1989; year <= 2049; year++) {
  const independent = lunarReference.Solar.fromYmd(year, 6, 15).getLunar().getJieQiTable()
  for (const [index, name] of names.entries()) {
    const month = Math.floor(index / 2)
    const day = index % 2 === 0 ? 1 : 15
    const term = SearchSunLongitude((285 + index * 15) % 360, new Date(Date.UTC(year, month, day)), 14)
    if (!term) throw new Error(`Missing solar term ${year} ${name}`)
    const independentInstant = Date.parse(
      independent[index === 23 ? 'DONG_ZHI' : name].toYmdHms().replace(' ', 'T') + '+08:00',
    )
    const difference = Math.abs(independentInstant - term.date.getTime())
    if (!Number.isFinite(difference) || difference > 60_000) {
      throw new Error(`Solar term disagreement ${year} ${name} ${difference / 1000}s`)
    }
    maximum = Math.max(maximum, difference)
    const instant = new Date(Math.round(term.date.getTime() / 1000) * 1000).toISOString()
    rows.push(`${instant},${index}`)
  }
}
writeFileSync(
  new URL('../../backend/calendar-engine/src/main/resources/solar-terms-24.csv', import.meta.url),
  '# UTC instant, zero-based term index starting with Minor Cold\n' + rows.join('\n') + '\n',
)
console.log(`Compared ${rows.length} solar terms; maximum difference ${maximum / 1000}s`)
