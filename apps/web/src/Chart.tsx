import { useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { LookupResult } from './api'
import { branches, dateLabel, intervalLabel, lunarLabel } from './api'
import { Zodiac } from './icons'
import {
  chartMasters,
  majorStarsForReading,
  oppositeBranch,
  phaseFromNapAm,
  starPhase,
} from './chart-tradition'
import { useText } from './language'
import { currentVietnamYear } from './annual-rules'
import { normalizeName, starColor, starGroups } from './catalog'
import { genderLabel, palaceNames } from './natal'
import type { Boundary, NatalChart, Star, Transit } from './natal'

const chartOrder = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11]
const positions = [
  [3, 2],
  [3, 1],
  [3, 0],
  [2, 0],
  [1, 0],
  [0, 0],
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 3],
  [2, 3],
  [3, 3],
]
const elements = [
  'water',
  'earth',
  'wood',
  'wood',
  'earth',
  'fire',
  'fire',
  'earth',
  'metal',
  'metal',
  'earth',
  'water',
]
const animals = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn']
const dignities = { M: 'Miếu', V: 'Vượng', Đ: 'Đắc', B: 'Bình hòa', H: 'Hãm' }
const hourFor = (index: number) =>
  String(index * 2 - 1).padStart(2, '0') + '–' + String(index * 2 + 1).padStart(2, '0') + ' giờ'
export function ChartLegend() {
  const t = useText()
  return (
    <details className="panel chart-legend" open>
      <summary>{t('Chú thích lá số')}</summary>
      <dl>
        <div>
          <dt>Độ sáng</dt>
          <dd>
            {Object.entries(dignities).map(([key, label]) => (
              <span key={key}>
                <b data-dignity={key}>{key}</b> {label}
              </span>
            ))}
          </dd>
        </div>
        <div>
          <dt>Nhóm sao</dt>
          <dd>
            {starGroups.map((group) => (
              <span key={group.label}>
                <i className="star-swatch" style={{ backgroundColor: group.color }} aria-hidden="true" />
                {group.label}
              </span>
            ))}
          </dd>
        </div>
        <div>
          <dt>Nền cung theo địa chi</dt>
          <dd>
            {[
              ['wood', 'Mộc'],
              ['fire', 'Hỏa'],
              ['earth', 'Thổ'],
              ['metal', 'Kim'],
              ['water', 'Thủy'],
            ].map(([element, label]) => (
              <span key={element}>
                <i className="star-swatch branch-swatch" data-element={element} aria-hidden="true" />
                {label}
              </span>
            ))}
          </dd>
        </div>
        <div>
          <dt>{t('Âm dương')}</dt>
          <dd>
            <span>
              <b>+</b> Dương
            </span>
            <span>
              <b>−</b> Âm
            </span>
          </dd>
        </div>
        <div>
          <dt>Trong ô cung</dt>
          <dd>Chính tinh ở giữa, phụ tinh ở dưới. Dòng cuối ghi tuổi bắt đầu đại hạn và vòng Trường Sinh.</dd>
        </div>
        <div>
          <dt>Tam Phương Tứ Chính</dt>
          <dd>
            Rê chuột, chạm hoặc đặt tiêu điểm vào một cung. Nét đỏ đứt nối cung xung chiếu. Tam giác xanh nối
            ba cung tam hợp. Vô Chính Diệu mượn các chính tinh hiện có ở cung đối diện với 70% điểm độ sáng.
          </dd>
        </div>
        <div>
          <dt>Tuần · Triệt</dt>
          <dd>Nhãn trên đường kẻ đánh dấu hai cung liền kề cùng chịu tác động.</dd>
        </div>
      </dl>
    </details>
  )
}

function StarName({ star }: { star: Star }) {
  const token = normalizeName(star.name).replaceAll(' ', '-')
  const phase = starPhase(star.name)
  return (
    <span
      className={star.group === 'major' ? 'major-star' : undefined}
      data-phase={phase}
      style={phase ? undefined : { color: starColor(token, star.group) }}
      title={[star.name, phase, star.transforms].filter(Boolean).join(' · ')}
    >
      {star.polarity === null ? '' : star.polarity === 1 ? '+ ' : '− '}
      {star.name}
      {star.dignity && (
        <>
          {' '}
          <abbr data-dignity={star.dignity} title={dignities[star.dignity]}>
            ({star.dignity})
          </abbr>
        </>
      )}
    </span>
  )
}

function BorderLabel({ pair, names }: { pair: Boundary; names: string[] }) {
  const [rowA, colA] = positions[pair.firstBranch]!
  const [rowB, colB] = positions[pair.secondBranch]!
  const side = rowA === rowB ? 'side' : 'top'
  const row = Math.max(rowA!, rowB!) + 1
  const col = Math.max(colA!, colB!) + 1
  return (
    <div
      className="border-label"
      data-axis={side}
      style={{ '--marker-row': row, '--marker-col': col } as CSSProperties}
      title={`${names.join(', ')} · ${branches[pair.firstBranch]} – ${branches[pair.secondBranch]}`}
    >
      {names.map((name) => (
        <span key={name}>{name}</span>
      ))}
    </div>
  )
}

function aspectPoint(branch: number) {
  const [row = 0, col = 0] = positions[branch] ?? []
  const project = (coordinate: number) => Math.min(200, Math.max(0, (coordinate - 0.5) * 100))
  return [project(col), project(row)] as const
}

function ChartAspects({ branch }: { branch: number }) {
  const opposite = oppositeBranch(branch)
  const first = aspectPoint(branch)
  const last = aspectPoint(opposite)
  const triangle = [branch, (branch + 4) % 12, (branch + 8) % 12]
  return (
    <svg
      className="chart-aspects"
      viewBox="0 0 200 200"
      preserveAspectRatio="none"
      role="img"
      aria-label={`${branches[branch]} xung chiếu ${branches[opposite]}. Tam hợp ${triangle.map((item) => branches[item]).join(', ')}.`}
    >
      <polygon points={triangle.map((item) => aspectPoint(item).join(',')).join(' ')} />
      <line x1={first[0]} y1={first[1]} x2={last[0]} y2={last[1]} />
    </svg>
  )
}

export function Chart({
  result,
  chart,
  name,
  forecastYear,
  transits = [],
  showNatal = true,
  highlight = [],
  pickBranch,
  branchContent,
  branchHeader,
  searchBoundaries,
  centerContent,
}: {
  result?: LookupResult
  chart?: NatalChart | null
  name?: string
  forecastYear?: string
  transits?: Transit[]
  showNatal?: boolean
  highlight?: number[]
  pickBranch?: (branch: number) => void
  branchContent?: (branch: number) => ReactNode
  branchHeader?: (branch: number) => ReactNode
  searchBoundaries?: { firstBranch: number; names: string[] }[]
  centerContent?: ReactNode
}) {
  const t = useText()
  const [pointerBranch, setPointerBranch] = useState<number>()
  const [focusedBranch, setFocusedBranch] = useState<number>()
  const [tappedBranch, setTappedBranch] = useState<number>()
  const inspected = pointerBranch ?? focusedBranch ?? tappedBranch
  const hour = result?.interval
  const year = forecastYear ? Number(forecastYear) : currentVietnamYear()
  const age = result ? year - result.day.lunarDate.year + 1 : 0
  const masters =
    chart && result ? chartMasters(chart, result.day.yearCanChi.stem, result.day.yearCanChi.branch) : null
  const sameDivider = chart && chart.tuan.firstBranch === chart.triet.firstBranch
  return (
    <div
      className="chart-scroll"
      tabIndex={0}
      role="region"
      aria-label={
        chart
          ? 'Lá số 12 cung'
          : branchContent
            ? 'Lá số truy xuất theo địa chi'
            : 'Bố cục địa chi và giờ sinh'
      }
    >
      <div
        className="chart-ornament"
        data-natal-phase={phaseFromNapAm(chart?.napAm)}
        data-search-sheet={branchContent ? true : undefined}
      >
        <div className="chart-sheet">
          <i className="chart-corner" data-corner="tl" aria-hidden="true" />
          <i className="chart-corner" data-corner="tr" aria-hidden="true" />
          <i className="chart-corner" data-corner="bl" aria-hidden="true" />
          <i className="chart-corner" data-corner="br" aria-hidden="true" />
          <div className={`branch-chart${chart ? ' populated-chart' : ''}`}>
            {chartOrder.map((index) => {
              const palace = chart?.palaces[index]
              const reading = chart && showNatal ? majorStarsForReading(chart, index) : null
              return (
                <div
                  key={index}
                  data-element={elements[index]}
                  data-branch={index}
                  tabIndex={palace ? 0 : undefined}
                  onPointerEnter={(event) => {
                    if (palace && event.pointerType !== 'touch') setPointerBranch(index)
                  }}
                  onPointerLeave={() => setPointerBranch(undefined)}
                  onPointerUp={(event) => {
                    if (palace && event.pointerType === 'touch') {
                      setFocusedBranch(undefined)
                      setTappedBranch((current) => (current === index ? undefined : index))
                    }
                  }}
                  onFocus={() => palace && setFocusedBranch(index)}
                  onBlur={() => setFocusedBranch(undefined)}
                  data-aspect={
                    inspected !== undefined && palace
                      ? index === inspected
                        ? 'origin'
                        : index === oppositeBranch(inspected)
                          ? 'opposite'
                          : (index - inspected) % 4 === 0
                            ? 'trine'
                            : undefined
                      : undefined
                  }
                  className={
                    'branch-cell' +
                    ((!chart && index === hour?.hourCanChi.branch) || highlight.includes(index)
                      ? ' selected-branch'
                      : '')
                  }
                >
                  <div className="palace-heading">
                    {pickBranch ? (
                      <button type="button" className="branch-pick" onClick={() => pickBranch(index)}>
                        {branches[index]}
                      </button>
                    ) : (
                      <strong>
                        <span className="polarity" title={index % 2 === 0 ? 'Dương' : 'Âm'}>
                          {index % 2 === 0 ? '+' : '−'}
                        </span>{' '}
                        {branches[index]}
                      </strong>
                    )}
                    {branchHeader?.(index)}
                    {palace && (
                      <strong>
                        {palaceNames[palace.palaceIndex]}
                        {palace.body && ' · Thân'}
                      </strong>
                    )}
                  </div>
                  <span className="animal-name" role="img" aria-label={animals[index]}>
                    <Zodiac branch={index} />
                  </span>
                  {palace ? (
                    <>
                      <div className="major-stars">
                        {showNatal &&
                          palace.stars
                            .filter((star) => star.group === 'major')
                            .map((star) => <StarName key={star.name} star={star} />)}
                        {reading?.borrowed && (
                          <span
                            className="borrowed-stars"
                            title="Khi luận độ sáng, dùng 70% điểm của sao xung chiếu"
                          >
                            Vô Chính Diệu
                            {reading.stars.length > 0 && (
                              <small>{reading.stars.map((star) => star.name).join(' · ')}</small>
                            )}
                          </span>
                        )}
                      </div>
                      <div className="aux-stars">
                        {showNatal &&
                          palace.stars
                            .filter((star) => star.group !== 'major')
                            .map((star) => <StarName key={star.name} star={star} />)}
                        {transits
                          .filter((star) => star.branch === index)
                          .map((star) => (
                            <span
                              className="transit-star"
                              key={star.name}
                              data-phase={starPhase(star.name.replace(/^Lưu /, ''))}
                            >
                              {star.name}
                            </span>
                          ))}
                      </div>
                      <div className="palace-footer">
                        <span aria-label="Đại hạn">{palace.decadeStart}</span>
                        <strong>{palace.lifeStage}</strong>
                      </div>
                    </>
                  ) : branchContent ? (
                    branchContent(index)
                  ) : (
                    <small>{index === 0 ? '23–01 giờ' : hourFor(index)}</small>
                  )}
                </div>
              )
            })}
            <div className="chart-center">
              {chart && <div className="chart-scenery" aria-hidden="true" />}
              {chart && inspected !== undefined && <ChartAspects branch={inspected} />}
              {result ? (
                <div className="chart-inscription">
                  <div className="chart-inscription-header">
                    <h2>{chart ? t('Lá số Tử Vi') : 'Can Chi & Âm lịch'}</h2>
                  </div>
                  <dl>
                    {(chart || name) && (
                      <div>
                        <dt>{t('Họ tên')}</dt>
                        <dd>{name || '—'}</dd>
                      </div>
                    )}
                    <div>
                      <dt>{t('Ngày dương')}</dt>
                      <dd>{dateLabel(result.day.solarDate)}</dd>
                    </div>
                    <div>
                      <dt>{t('Ngày âm')}</dt>
                      <dd>{lunarLabel(result.day.lunarDate)}</dd>
                    </div>
                    <div>
                      <dt>{t('Can Chi năm')}</dt>
                      <dd>{result.day.yearCanChi.label}</dd>
                    </div>
                    <div>
                      <dt>{t('Can Chi tháng')}</dt>
                      <dd>{result.day.monthCanChi.label}</dd>
                    </div>
                    <div>
                      <dt>{t('Can Chi ngày')}</dt>
                      <dd>{result.day.dayCanChi.label}</dd>
                    </div>
                    {(chart || forecastYear) && (
                      <div>
                        <dt>{t('Năm xem')}</dt>
                        <dd>{year}</dd>
                      </div>
                    )}
                    {hour && (
                      <div>
                        <dt>{t('Giờ sinh')}</dt>
                        <dd>
                          {hour.hourCanChi.label} · {intervalLabel(hour)}
                        </dd>
                      </div>
                    )}
                    {chart && (
                      <>
                        <div>
                          <dt>{t('Âm dương')}</dt>
                          <dd>
                            {result.day.yearCanChi.stem % 2 === 0 ? 'Dương' : 'Âm'}{' '}
                            {genderLabel(chart.gender)}
                          </dd>
                        </div>
                        <div className="natal-element">
                          <dt>{t('Bản mệnh')}</dt>
                          <dd>{chart.napAm}</dd>
                        </div>
                        <div>
                          <dt>{t('Mệnh / Thân')}</dt>
                          <dd>
                            {branches[chart.lifeBranch]} / {branches[chart.bodyBranch]}
                          </dd>
                        </div>
                        <div>
                          <dt>{t('Cục')}</dt>
                          <dd>{chart.bureauName}</dd>
                        </div>
                        <div>
                          <dt>{t('Tuổi mụ')}</dt>
                          <dd>{age >= 1 ? age : '—'}</dd>
                        </div>
                        <div>
                          <dt>{t('Chủ mệnh')}</dt>
                          <dd>{masters?.life}</dd>
                        </div>
                        <div>
                          <dt>{t('Chủ thân')}</dt>
                          <dd>{masters?.body}</dd>
                        </div>
                        <div>
                          <dt>{t('Lai nhân cung')}</dt>
                          <dd>{masters?.original}</dd>
                        </div>
                      </>
                    )}
                  </dl>
                </div>
              ) : (
                centerContent
              )}
            </div>
            {searchBoundaries?.map(({ firstBranch, names }) => (
              <BorderLabel
                key={firstBranch}
                pair={{ firstBranch, secondBranch: (firstBranch + 1) % 12 }}
                names={names}
              />
            ))}
            {chart && (
              <>
                <BorderLabel pair={chart.tuan} names={sameDivider ? ['Tuần', 'Triệt'] : ['Tuần']} />
                {!sameDivider && <BorderLabel pair={chart.triet} names={['Triệt']} />}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
