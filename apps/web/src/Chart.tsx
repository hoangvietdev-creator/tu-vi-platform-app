import type { CSSProperties } from 'react'
import type { LookupResult } from './api'
import { branches, dateLabel, intervalLabel, lunarLabel } from './api'
import { Zodiac } from './icons'
import { normalizeName } from './catalog'
import { genderLabel, palaceNames } from './natal'
import type { Boundary, NatalChart, Star, Transit } from './natal'

const chartOrder = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11]
const positions = [[3, 2], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3]]
const elements = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water']
const animals = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn']
const specificColors = new Set(['dao-hoa', 'hong-loan', 'thien-hy', 'hy-than', 'co-than', 'qua-tu',
  'thien-khoc', 'thien-hu', 'tam-thai', 'bat-toa', 'an-quang', 'thien-quy'])
const dignities = { M: 'Miếu', V: 'Vượng', Đ: 'Đắc', B: 'Bình hòa', H: 'Hãm' }
const hourFor = (index: number) => String(index * 2 - 1).padStart(2, '0') + '–' + String(index * 2 + 1).padStart(2, '0') + ' giờ'

function StarName({ star }: { star: Star }) {
  const token = normalizeName(star.name).replaceAll(' ', '-')
  return <span className={star.group === 'major' ? 'major-star' : undefined}
    style={{ color: `var(--star-${specificColors.has(token) ? token : star.group})` }}
    title={star.transforms ? `${star.name} · ${star.transforms}` : undefined}>
    {star.polarity === null ? '' : star.polarity === 1 ? '+ ' : '− '}{star.name}
    {star.dignity && <> <abbr data-dignity={star.dignity} title={dignities[star.dignity]}>({star.dignity})</abbr></>}
  </span>
}

function BorderLabel({ pair, names }: { pair: Boundary; names: string[] }) {
  const [rowA, colA] = positions[pair.firstBranch]!
  const [rowB, colB] = positions[pair.secondBranch]!
  const side = rowA === rowB ? 'side' : 'top'
  const row = Math.max(rowA!, rowB!) + 1
  const col = Math.max(colA!, colB!) + 1
  return <div className="border-label" data-axis={side}
    style={{ '--marker-row': row, '--marker-col': col } as CSSProperties}
    title={`${names.join(', ')} · ${branches[pair.firstBranch]} – ${branches[pair.secondBranch]}`}>
    {names.map(name => <span key={name}>{name}</span>)}
  </div>
}

export function Chart({ result, chart, name, forecastYear, transits = [], showNatal = true, highlight = [], pickBranch }: {
  result?: LookupResult; chart?: NatalChart | null; name?: string; forecastYear?: string; transits?: Transit[]; showNatal?: boolean; highlight?: number[]; pickBranch?: (branch: number) => void
}) {
  const hour = result?.interval
  const sameDivider = chart && chart.tuan.firstBranch === chart.triet.firstBranch
  return <div className="chart-scroll">
    <div className={`branch-chart${chart ? ' populated-chart' : ''}`} aria-label={chart ? 'Lá số 12 cung' : 'Bố cục địa chi và giờ sinh'}>
      {chartOrder.map((index) => {
        const palace = chart?.palaces[index]
        return <div key={index} data-element={elements[index]} data-branch={index}
          className={'branch-cell' + ((!chart && index === hour?.hourCanChi.branch) || highlight.includes(index) ? ' selected-branch' : '')}>
          <div className="palace-heading">
            {pickBranch ? <button type="button" className="branch-pick" onClick={() => pickBranch(index)}>{branches[index]}</button>
              : <strong><span className="polarity" title={index % 2 === 0 ? 'Dương' : 'Âm'}>{index % 2 === 0 ? '+' : '−'}</span> {branches[index]}</strong>}
            {palace && <strong>{palaceNames[palace.palaceIndex]}{palace.body && ' · Thân'}</strong>}
          </div>
          <span className="animal-name" role="img" aria-label={animals[index]}><Zodiac branch={index}/></span>
          {palace ? <>
            <div className="major-stars">{showNatal && palace.stars.filter(star => star.group === 'major').map(star => <StarName key={star.name} star={star}/>)}</div>
            <div className="aux-stars">{showNatal && palace.stars.filter(star => star.group !== 'major').map(star => <StarName key={star.name} star={star}/>)}
              {transits.filter(star => star.branch === index).map(star => <span className="transit-star" key={star.name}
                style={{ color: `var(--star-${star.group})` }}>{star.name}</span>)}
            </div>
            <div className="palace-footer"><span aria-label="Đại hạn">{palace.decadeStart}</span><strong>{palace.lifeStage}</strong></div>
          </> : <small>{index === 0 ? '23–01 giờ' : hourFor(index)}</small>}
        </div>
      })}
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
          {chart && <>
            <div><dt>Âm dương</dt><dd>{result.day.yearCanChi.stem % 2 === 0 ? 'Dương' : 'Âm'} {genderLabel(chart.gender)}</dd></div>
            <div><dt>Bản mệnh</dt><dd>{chart.napAm}</dd></div>
            <div><dt>Cục</dt><dd>{chart.bureauName}</dd></div>
          </>}
        </dl>}
      </div>
      {chart && <>
        <BorderLabel pair={chart.tuan} names={sameDivider ? ['Tuần', 'Triệt'] : ['Tuần']}/>
        {!sameDivider && <BorderLabel pair={chart.triet} names={['Triệt']}/>}
      </>}
    </div>
  </div>
}
