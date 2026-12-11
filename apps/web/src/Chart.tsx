import type { CSSProperties, ReactNode } from 'react'
import type { LookupResult } from './api'
import { branches, dateLabel, intervalLabel, lunarLabel } from './api'
import { Compass, Zodiac } from './icons'
import { GuardianArt } from './GuardianArt'
import { normalizeName, starColor, starGroups } from './catalog'
import { genderLabel, palaceNames } from './natal'
import type { Boundary, NatalChart, Star, Transit } from './natal'

const chartOrder = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11]
const positions = [[3, 2], [3, 1], [3, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3]]
const elements = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water']
const animals = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn']
const dignities = { M: 'Miếu', V: 'Vượng', Đ: 'Đắc', B: 'Bình hòa', H: 'Hãm' }
const hourFor = (index: number) => String(index * 2 - 1).padStart(2, '0') + '–' + String(index * 2 + 1).padStart(2, '0') + ' giờ'
const guardians = {
  Mộc: ['wood', 'Thanh Long'],
  Hỏa: ['fire', 'Phượng Hoàng'],
  Thủy: ['water', 'Huyền Vũ'],
  Kim: ['metal', 'Bạch Hổ'],
  Thổ: ['earth', 'Kỳ Lân'],
} as const

function ChartGuardian({ napAm }: { napAm: string }) {
  const element = napAm.trim().split(/\s+/).at(-1)
  if (!element || !Object.hasOwn(guardians, element)) return null
  const [id, guardian] = guardians[element as keyof typeof guardians]
  return <figure className="chart-guardian" data-guardian={id} title={`${guardian} · hành ${element}`}>
    <GuardianArt animal={id}/>
    <figcaption>{guardian}<small>Hành {element}</small></figcaption>
  </figure>
}

export function ChartLegend() {
  return <details className="panel chart-legend" open>
    <summary>Chú thích lá số</summary>
    <dl>
      <div><dt>Độ sáng</dt><dd>{Object.entries(dignities).map(([key, label]) =>
        <span key={key}><b data-dignity={key}>{key}</b> {label}</span>)}</dd></div>
      <div><dt>Nhóm sao</dt><dd>{starGroups.map(group =>
        <span key={group.label}><i className="star-swatch" style={{ backgroundColor: group.color }} aria-hidden="true"/>{group.label}</span>)}</dd></div>
      <div><dt>Âm dương</dt><dd><span><b>+</b> Dương</span><span><b>−</b> Âm</span></dd></div>
      <div><dt>Trong ô cung</dt><dd>Chính tinh ở giữa, phụ tinh ở dưới. Dòng cuối ghi tuổi bắt đầu đại hạn và vòng Trường Sinh.</dd></div>
      <div><dt>Tuần · Triệt</dt><dd>Nhãn trên đường kẻ đánh dấu hai cung liền kề cùng chịu tác động.</dd></div>
      <div><dt>Họa tiết</dt><dd>Hình ở góc lá số ứng với hành của Bản mệnh. Chủ đề trang được chọn riêng.</dd></div>
    </dl>
  </details>
}

function StarName({ star }: { star: Star }) {
  const token = normalizeName(star.name).replaceAll(' ', '-')
  return <span className={star.group === 'major' ? 'major-star' : undefined}
    style={{ color: starColor(token, star.group) }}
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

export function Chart({ result, chart, name, forecastYear, transits = [], showNatal = true, highlight = [], pickBranch, palaceHeight, branchContent }: {
  result?: LookupResult; chart?: NatalChart | null; name?: string; forecastYear?: string; transits?: Transit[]; showNatal?: boolean; highlight?: number[]; pickBranch?: (branch: number) => void; palaceHeight?: number; branchContent?: (branch: number) => ReactNode
}) {
  const hour = result?.interval
  const sameDivider = chart && chart.tuan.firstBranch === chart.triet.firstBranch
  return <div className="chart-scroll" tabIndex={0} role="region" aria-label={chart ? 'Lá số 12 cung' : branchContent ? 'Lá số truy xuất theo địa chi' : 'Bố cục địa chi và giờ sinh'}>
    <div className="chart-ornament">
      <div className={`chart-sheet${chart ? ' has-guardian' : ''}`}>
        <i className="chart-corner" data-corner="tl" aria-hidden="true"/><i className="chart-corner" data-corner="tr" aria-hidden="true"/>
        <i className="chart-corner" data-corner="bl" aria-hidden="true"/><i className="chart-corner" data-corner="br" aria-hidden="true"/>
        <div className={`branch-chart${chart ? ' populated-chart' : ''}`}
          style={palaceHeight === undefined ? undefined : { '--palace-height': `${palaceHeight}px` } as CSSProperties}>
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
                <div className="aux-stars">
                  {showNatal && palace.stars.filter(star => star.group !== 'major').map(star => <StarName key={star.name} star={star}/>)}
                  {transits.filter(star => star.branch === index).map(star => <span className="transit-star" key={star.name}
                    style={{ color: `var(--star-${star.group})` }}>{star.name}</span>)}
                </div>
                <div className="palace-footer"><span aria-label="Đại hạn">{palace.decadeStart}</span><strong>{palace.lifeStage}</strong></div>
              </> : branchContent ? branchContent(index) : <small>{index === 0 ? '23–01 giờ' : hourFor(index)}</small>}
            </div>
          })}
          <div className="chart-center">
            {result ? <div className="chart-inscription">
              <div className="chart-inscription-header">
                <h2>{name || (chart ? 'Lá số Tử Vi' : 'Can Chi & Âm lịch')}</h2>
              </div>
              <dl>
                <div><dt>Ngày dương</dt><dd>{dateLabel(result.day.solarDate)}</dd></div>
                <div><dt>Ngày âm</dt><dd>{lunarLabel(result.day.lunarDate)}</dd></div>
                <div><dt>Can Chi năm</dt><dd>{result.day.yearCanChi.label}</dd></div>
                <div><dt>Can Chi tháng</dt><dd>{result.day.monthCanChi.label}</dd></div>
                <div><dt>Can Chi ngày</dt><dd>{result.day.dayCanChi.label}</dd></div>
                {forecastYear && <div><dt>Năm xem</dt><dd>{forecastYear}</dd></div>}
                {hour && <div><dt>Giờ sinh</dt><dd>{hour.hourCanChi.label} · {intervalLabel(hour)}</dd></div>}
                {chart && <>
                  <div><dt>Âm dương</dt><dd>{result.day.yearCanChi.stem % 2 === 0 ? 'Dương' : 'Âm'} {genderLabel(chart.gender)}</dd></div>
                  <div className="natal-element"><dt>Bản mệnh</dt><dd>{chart.napAm}</dd></div>
                  <div><dt>Mệnh / Thân</dt><dd>{branches[chart.lifeBranch]} / {branches[chart.bodyBranch]}</dd></div>
                  <div><dt>Cục</dt><dd>{chart.bureauName}</dd></div>
                </>}
              </dl>
            </div> : <div className="chart-watermark" aria-hidden="true"><Compass size={104}/></div>}
          </div>
          {chart && <>
            <BorderLabel pair={chart.tuan} names={sameDivider ? ['Tuần', 'Triệt'] : ['Tuần']}/>
            {!sameDivider && <BorderLabel pair={chart.triet} names={['Triệt']}/>}
          </>}
        </div>
        {chart && <ChartGuardian napAm={chart.napAm}/>}
      </div>
    </div>
  </div>
}
