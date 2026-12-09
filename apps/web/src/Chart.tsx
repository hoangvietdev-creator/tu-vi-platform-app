import type { LookupResult } from './api'
import { branches, dateLabel, intervalLabel, lunarLabel } from './api'
import { Zodiac } from './icons'

const chartOrder = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11]
const elements = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water']
const animals = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn']
const hourFor = (index: number) => String(index * 2 - 1).padStart(2, '0') + '–' + String(index * 2 + 1).padStart(2, '0') + ' giờ'

export function Chart({ result, name, forecastYear }: {
  result?: LookupResult; name?: string; forecastYear?: string
}) {
  const hour = result?.interval
  return <div className="chart-scroll">
    <div className="branch-chart" aria-label="Bố cục địa chi và giờ sinh">
      {chartOrder.map((index) => <div key={index} data-element={elements[index]} data-branch={index}
        className={'branch-cell' + (index === hour?.hourCanChi.branch ? ' selected-branch' : '')}>
        <strong><span className="polarity" title={index % 2 === 0 ? 'Dương' : 'Âm'}>{index % 2 === 0 ? '+' : '−'}</span> {branches[index]}</strong>
        <span className="animal-name" role="img" aria-label={animals[index]}><Zodiac branch={index}/></span>
        <small>{index === 0 ? '23–01 giờ' : hourFor(index)}</small>
      </div>)}
      <div className="chart-center">
        {result && <dl>
          {name && <div><dt>Họ tên</dt><dd>{name}</dd></div>}
          <div><dt>Ngày dương</dt><dd>{dateLabel(result.day.solarDate)}</dd></div>
          <div><dt>Ngày âm</dt><dd>{lunarLabel(result.day.lunarDate)}</dd></div>
          <div><dt>Can Chi năm</dt><dd>{result.day.yearCanChi.label}</dd></div>
          <div><dt>Can Chi tháng</dt><dd>{result.day.monthCanChi.label}</dd></div>
          <div><dt>Can Chi ngày</dt><dd>{result.day.dayCanChi.label}</dd></div>
          {forecastYear && <div><dt>Năm xem</dt><dd>{forecastYear}</dd></div>}
          {hour && <div><dt>Giờ sinh</dt><dd>{hour.hourCanChi.label} · {intervalLabel(hour)}</dd></div>}
        </dl>}
      </div>
    </div>
  </div>
}
