import { useMemo, useState } from 'react'
import { NavLink } from 'react-router'
import { branches, dateLabel, intervalLabel, lunarLabel } from './api'
import { normalizeName } from './catalog'
import { genderLabel, palaceNames } from './natal'
import {
  candidateUrl,
  conditionLabel,
  downloadOptimization,
  points,
  rankings,
  relaxedTargets,
  targetNames,
} from './optimization'
import type {
  Candidate,
  Objective,
  OptimizationConfig,
  OptimizationQuery,
  OptimizationResult,
  Rank,
} from './optimization'

type Row = { candidate: Candidate; rank: Rank; position: number }
type Evidence = {
  candidate: Candidate
  rank: Rank
  config: OptimizationConfig
  objectives: Objective[]
  criteria: OptimizationQuery['criteria']
  modelVersion: string
  boneVersion: string
  searchId: string
}

export type CandidateEvidence = Evidence

function metrics({ scores }: Rank, config: OptimizationConfig, objectives: Objective[]) {
  return [
    ['Điểm xếp hạng', scores.finalScore],
    ['Điểm toàn lá số', scores.overall],
    ['Điểm nhóm cung', scores.selected],
    ['Điểm đa mục tiêu', scores.objective],
    ['Cung thấp nhất toàn lá số', scores.minimum],
    ['Cung thấp nhất trong nhóm', scores.minimumSelected],
    ['Độ cân bằng', scores.balance],
    ['Mức khớp điều kiện', scores.criteria],
    ['Điểm Cân Xương', scores.bone],
    ...config.objectives.map(
      ({ id }, index) =>
        [objectives.find((item) => item.id === id)?.name ?? id, scores.objectives[index] ?? null] as const,
    ),
  ] as const
}

export function OptimizationBreakdown({
  candidate,
  rank,
  config,
  objectives,
  criteria,
  modelVersion,
  boneVersion,
  searchId,
}: Evidence) {
  const thresholds = relaxedTargets(
    config,
    rank.relaxationStep,
    targetNames(config, objectives, candidate.weight !== null),
  )
  return (
    <div className="optimization-breakdown">
      <div>
        <dl className="optimization-metrics">
          {metrics(rank, config, objectives)
            .filter(([, value]) => value !== null)
            .map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{points(value)}/10</dd>
              </div>
            ))}
          {candidate.weight !== null && (
            <div>
              <dt>Cân lượng</dt>
              <dd>{candidate.weight} chỉ</dd>
            </div>
          )}
        </dl>
        <p>
          {thresholds.length
            ? 'Nới ngưỡng ở bước ' + rank.relaxationStep + ' · ' + thresholds.join(' · ')
            : 'Đạt các ngưỡng ban đầu.'}
        </p>
        {criteria.length > 0 && (
          <ul>
            {criteria.map((criterion, index) => (
              <li key={index}>
                {candidate.matched.includes(index) ? 'Đạt' : 'Chưa đạt'} ·{' '}
                {conditionLabel(criterion.condition)}
                {criterion.required && ' · Bắt buộc'}
              </li>
            ))}
          </ul>
        )}
        <p className="chart-note">
          {modelVersion}
          {candidate.weight !== null && ' · ' + boneVersion}
          <br />
          Mã truy xuất <code>{searchId.split('/').at(-1)}</code>
        </p>
      </div>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Cung</th>
              <th>Địa chi</th>
              <th>Chính tinh thủ cung</th>
              <th>Điểm</th>
            </tr>
          </thead>
          <tbody>
            {palaceNames.map((name, index) => {
              const branch = (candidate.menh + index) % 12
              return (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{branches[branch]}</td>
                  <td>{candidate.majors[branch]?.join(' · ') || 'Vô Chính Diệu'}</td>
                  <td>{points(candidate.palaces[index]!)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const grouping = {
  structure: 'Cấu trúc chính tinh',
  structureWithBody: 'Cấu trúc và cung Thân',
  fullChart: 'Lá số đầy đủ',
  year: 'Năm sinh dương lịch',
  gender: 'Giới tính',
  band: 'Khoảng điểm xếp hạng',
} as const
type Grouping = keyof typeof grouping

function groupId(row: Row, grouping: Grouping) {
  const { candidate, rank } = row
  switch (grouping) {
    case 'year':
      return candidate.day.solarDate.slice(0, 4)
    case 'gender':
      return genderLabel(candidate.gender)
    case 'band': {
      const base = Math.floor(rank.scores.finalScore)
      return base === 10 ? '10/10' : `${base} đến dưới ${base + 1}`
    }
    default:
      return candidate[grouping]
  }
}

function Pager({
  page,
  count,
  size,
  move,
}: {
  page: number
  count: number
  size: number
  move: (page: number) => void
}) {
  const last = Math.max(1, Math.ceil(count / size))
  if (last === 1) return null
  return (
    <div className="chart-actions">
      <button className="secondary-button" type="button" disabled={page <= 1} onClick={() => move(page - 1)}>
        Trang trước
      </button>
      <span>
        Trang {page} / {last}
      </span>
      <button
        className="secondary-button"
        type="button"
        disabled={page >= last}
        onClick={() => move(page + 1)}
      >
        Trang sau
      </button>
    </div>
  )
}

function exportRows(
  rows: Row[],
  result: OptimizationResult,
  config: OptimizationConfig,
  objectives: Objective[],
) {
  const quote = (value: unknown) => '"' + String(value ?? '').replaceAll('"', '""') + '"'
  const cells = [
    [
      'Hạng',
      'Ứng viên',
      'Ngày dương',
      'Ngày âm',
      'Giới tính',
      'Khoảng giờ UTC+07:00',
      'Ngũ Hành Cục',
      'Mệnh',
      'Thân',
      'Cân Xương (chỉ)',
      'Cấu trúc',
      'Lá số',
      'Bước nới ngưỡng',
      'Phiên bản an sao',
      'Phiên bản lịch',
      'Mô hình điểm',
      'Mã truy xuất',
      ...palaceNames,
      ...metrics(rows[0]!.rank, config, objectives).map(([label]) => label),
    ],
    ...rows.map(({ candidate, rank, position }) => [
      position,
      candidate.id,
      candidate.day.solarDate,
      lunarLabel(candidate.day.lunarDate),
      genderLabel(candidate.gender),
      candidate.intervals.map(intervalLabel).join(' · '),
      candidate.bureau,
      branches[candidate.menh],
      branches[candidate.than],
      candidate.weight,
      candidate.structure,
      candidate.fullChart,
      rank.relaxationStep,
      result.ruleVersion,
      result.policyVersion,
      result.modelVersion,
      result.searchId,
      ...candidate.palaces,
      ...metrics(rank, config, objectives).map(([, score]) => score),
    ]),
  ]
  downloadOptimization(
    'tu-vi-toi-uu.csv',
    ['\uFEFF' + cells.map((line) => line.map(quote).join(',')).join('\r\n')],
    'text/csv;charset=utf-8',
  )
}

export function OptimizationResults({
  result,
  query,
  objectives,
}: {
  result: OptimizationResult
  query: OptimizationQuery
  objectives: Objective[]
}) {
  const [active, setActive] = useState(0)
  const [compare, setCompare] = useState<string[]>([])
  const candidates = useMemo(
    () => new Map(result.candidates.map((item) => [item.id, item])),
    [result.candidates],
  )
  const indexes = useMemo(
    () =>
      result.rankings.map(
        (ranking) => new Map(ranking.candidates.map((rank, i) => [rank.id, { rank, position: i + 1 }])),
      ),
    [result.rankings],
  )
  const ranks = result.rankings[active]!
  const config = query.configs[active]!
  const labels = targetNames(config, objectives, query.includeBone)
  const diagnostics = [
    ...config.palaces.map(
      (palace, i) => [`Điểm sàn ${palaceNames[palace.index]}`, ranks.minimumMisses[i]!] as const,
    ),
    ...config.targets.map((target, i) => [labels[target.metric], ranks.targetMisses[i]!] as const),
    ...query.criteria.map(
      ({ condition }, i) => [conditionLabel(condition), result.conditionMisses[i]!] as const,
    ),
    ['Ngưỡng Cân Xương', result.excludedWeight] as const,
  ]
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1])
  const soonest = ranks.candidates.reduce((step, rank) => Math.min(step, rank.relaxationStep), Infinity)

  function toggle(id: string) {
    setCompare(compare.includes(id) ? compare.filter((item) => item !== id) : [...compare, id])
  }

  return (
    <section className="panel optimization-results">
      <h2>Kết quả tìm lá số tối ưu</h2>
      <p role="status">
        {result.surveyed} tổ hợp ngày, giờ và giới tính đã xét · {result.valid} đạt điều kiện chung ·
        UTC+07:00
        {result.excludedLeapDays > 0 && ` · Bỏ qua ${result.excludedLeapDays} ngày tháng nhuận`}
      </p>
      <div className="optimization-pills" aria-label="Kết quả theo cấu hình">
        {result.rankings.map((ranking, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={active === i}
            className={active === i ? 'primary-button' : 'secondary-button'}
            onClick={() => setActive(i)}
          >
            {ranking.name} · {ranking.candidates.length}
          </button>
        ))}
        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            downloadOptimization(
              'tu-vi-cau-hinh.json',
              [
                JSON.stringify(
                  {
                    modelVersion: result.modelVersion,
                    ruleVersion: result.ruleVersion,
                    policyVersion: result.policyVersion,
                    searchId: result.searchId,
                    query,
                  },
                  null,
                  2,
                ),
              ],
              'application/json',
            )
          }
        >
          Tải cấu hình truy xuất
        </button>
      </div>
      <p>
        {rankings[config.ranking]} · {ranks.candidates.length} đạt ngưỡng ·{' '}
        {result.surveyed - ranks.candidates.length} bị loại.
      </p>
      {ranks.bestBeforeTargets !== null && (
        <p>
          Điểm cao nhất trước khi áp dụng ngưỡng mục tiêu {points(ranks.bestBeforeTargets)}/10.
          {Number.isFinite(soonest) &&
            (soonest === 0
              ? ' Có kết quả ngay ở ngưỡng ban đầu.'
              : ' Kết quả đầu tiên ở bước ' +
                soonest +
                ' · ' +
                relaxedTargets(config, soonest, labels).join(' · ') +
                '.')}
        </p>
      )}
      {diagnostics.length > 0 && (
        <details className="optimization-details">
          <summary>Các điều kiện hạn chế kết quả</summary>
          <ul>
            {diagnostics.map(([label, count], i) => (
              <li key={i}>
                {label} · {count} lượt chưa đạt
              </li>
            ))}
          </ul>
          <p>
            Các lượt chưa đạt có thể trùng giữa nhiều điều kiện.
            {ranks.candidates.length === 0 &&
              ranks.bestBeforeTargets !== null &&
              ` Nếu muốn thử lại, hãy kiểm tra các ngưỡng ở trên và đối chiếu với điểm cao nhất ${points(ranks.bestBeforeTargets)}/10.`}
          </p>
        </details>
      )}
      {result.rankings.length > 1 && (
        <details className="optimization-details">
          <summary>Đối chiếu giữa các cấu hình</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Cấu hình</th>
                  <th>Số kết quả</th>
                  <th>Ứng viên dẫn đầu</th>
                  <th>Điểm</th>
                </tr>
              </thead>
              <tbody>
                {result.rankings.map((ranking, i) => {
                  const first = ranking.candidates[0]
                  const item = first && candidates.get(first.id)
                  return (
                    <tr key={i}>
                      <th scope="row">{ranking.name}</th>
                      <td>{ranking.candidates.length}</td>
                      <td>
                        {item
                          ? dateLabel(item.day.solarDate) +
                            ' · ' +
                            branches[item.hourBranch] +
                            ' · ' +
                            genderLabel(item.gender)
                          : '—'}
                      </td>
                      <td>{points(first?.scores.finalScore ?? null)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p>
            {
              result.candidates.filter((item) => indexes.filter((index) => index.has(item.id)).length > 1)
                .length
            }{' '}
            ứng viên xuất hiện ở nhiều cấu hình.
          </p>
        </details>
      )}
      {compare.length > 0 && (
        <details open className="optimization-details">
          <summary>So sánh {compare.length} ứng viên</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Ứng viên</th>
                  {result.rankings.map((ranking, i) => (
                    <th key={i}>{ranking.name}</th>
                  ))}
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {compare.map((id) => {
                  const item = candidates.get(id)!
                  return (
                    <tr key={id}>
                      <th scope="row">
                        {dateLabel(item.day.solarDate)} · {branches[item.hourBranch]} ·{' '}
                        {genderLabel(item.gender)}
                      </th>
                      {indexes.map((index, i) => {
                        const score = index.get(id)
                        return (
                          <td key={i}>
                            {score
                              ? `Hạng ${score.position} · ${points(score.rank.scores.finalScore)}/10`
                              : 'Chưa đạt ngưỡng'}
                          </td>
                        )
                      })}
                      <td>
                        <button type="button" className="secondary-button" onClick={() => toggle(id)}>
                          Bỏ so sánh
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {ranks.candidates.length > 0 ? (
        <RankingsView
          key={active}
          rows={ranks.candidates.map((rank, i) => ({
            rank,
            candidate: candidates.get(rank.id)!,
            position: i + 1,
          }))}
          result={result}
          config={config}
          objectives={objectives}
          criteria={query.criteria}
          compare={compare}
          toggle={toggle}
        />
      ) : (
        <p>Không có ứng viên đạt các ngưỡng trong khoảng ngày đã khảo sát.</p>
      )}
    </section>
  )
}

function RankingsView({
  rows,
  ...props
}: {
  rows: Row[]
  result: OptimizationResult
  config: OptimizationConfig
  objectives: Objective[]
  criteria: OptimizationQuery['criteria']
  compare: string[]
  toggle: (id: string) => void
}) {
  const { config, objectives, result } = props
  const [tab, setTab] = useState('top')
  const [groupBy, setGroupBy] = useState<Grouping>('structure')
  const [groupSort, setGroupSort] = useState('best')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [order, setOrder] = useState('ranking')
  const tabs = [
    ['top', 'Top ứng viên'],
    ['groups', 'Top cấu trúc lá số'],
    ...config.objectives.map(({ id }, index) => [
      'goal-' + index,
      'Top ' + (objectives.find((item) => item.id === id)?.name ?? id).toLocaleLowerCase('vi-VN'),
    ]),
    ['balance', 'Top cân bằng'],
    ...(rows.some((row) => row.candidate.weight !== null) ? [['bone', 'Top Cân Xương']] : []),
    ['pareto', 'Nhóm Pareto'],
  ]
  const term = normalizeName(query.trim())
  const visible = rows.filter(
    ({ candidate, rank }) =>
      (tab !== 'pareto' || rank.pareto) &&
      (!term ||
        normalizeName(
          [
            dateLabel(candidate.day.solarDate),
            candidate.day.solarDate,
            lunarLabel(candidate.day.lunarDate),
            branches[candidate.hourBranch],
            candidate.bureau,
            genderLabel(candidate.gender),
          ].join(' '),
        ).includes(term)),
  )
  const goal = tab.startsWith('goal-') ? Number(tab.slice(5)) : null
  function viewScore(row: Row) {
    if (order === 'overall') return row.rank.scores.overall
    if (order === 'score') return row.rank.scores.finalScore
    if (goal !== null) return row.rank.scores.objectives[goal] ?? 0
    if (tab === 'balance') return row.rank.scores.balance
    if (tab === 'bone') return row.rank.scores.bone ?? 0
    return -row.position
  }
  visible.sort((a, b) =>
    order === 'date'
      ? a.candidate.id.localeCompare(b.candidate.id)
      : viewScore(b) - viewScore(a) || a.position - b.position,
  )
  const groups = new Map<string, Row[]>()
  if (tab === 'groups')
    for (const row of visible) {
      const id = groupId(row, groupBy)
      const existing = groups.get(id)
      if (existing) existing.push(row)
      else groups.set(id, [row])
    }
  const grouped = [...groups.entries()]
    .map(([id, members]) => {
      const scores = members.map(({ rank }) => rank.scores.finalScore)
      return {
        id,
        members,
        best: Math.max(...scores),
        mean: scores.reduce((a, b) => a + b, 0) / scores.length,
        worst: Math.min(...scores),
      }
    })
    .sort((a, b) => {
      const difference =
        groupSort === 'mean'
          ? b.mean - a.mean
          : groupSort === 'size'
            ? b.members.length - a.members.length
            : groupSort.startsWith('goal-')
              ? Math.max(
                  ...b.members.map(({ rank }) => rank.scores.objectives[Number(groupSort.slice(5))]!),
                ) -
                Math.max(...a.members.map(({ rank }) => rank.scores.objectives[Number(groupSort.slice(5))]!))
              : b.best - a.best
      return difference || a.id.localeCompare(b.id)
    })
  const size = tab === 'groups' ? 10 : 20
  const range = (page - 1) * size
  return (
    <>
      <nav className="optimization-pills" aria-label="Dạng kết quả tối ưu">
        {tabs.map(([id, name]) => (
          <button
            type="button"
            key={id}
            aria-pressed={tab === id}
            className={tab === id ? 'primary-button' : 'secondary-button'}
            onClick={() => {
              setTab(id!)
              setPage(1)
              setOrder('ranking')
            }}
          >
            {name}
          </button>
        ))}
      </nav>
      <div className="search-fields optimization-result-tools">
        <label>
          Lọc kết quả
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(1)
            }}
            placeholder="Ngày sinh, địa chi giờ, cục…"
          />
        </label>
        {tab === 'groups' ? (
          <>
            <label>
              Nhóm theo
              <select
                value={groupBy}
                onChange={(event) => {
                  setGroupBy(event.target.value as Grouping)
                  setPage(1)
                }}
              >
                {Object.entries(grouping).map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Xếp hạng nhóm
              <select
                value={groupSort}
                onChange={(event) => {
                  setGroupSort(event.target.value)
                  setPage(1)
                }}
              >
                <option value="best">Điểm cao nhất</option>
                <option value="mean">Điểm trung bình</option>
                <option value="size">Số ứng viên</option>
                {tabs
                  .filter(([id]) => id?.startsWith('goal-'))
                  .map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
              </select>
            </label>
          </>
        ) : (
          <label>
            Sắp xếp
            <select
              value={order}
              onChange={(event) => {
                setOrder(event.target.value)
                setPage(1)
              }}
            >
              <option value="ranking">Theo mục đang xem</option>
              <option value="overall">Điểm toàn lá số</option>
              <option value="score">Điểm xếp hạng</option>
              <option value="date">Ngày sinh</option>
            </select>
          </label>
        )}
        <button
          className="secondary-button"
          type="button"
          disabled={!visible.length}
          onClick={() => exportRows(visible, result, config, objectives)}
        >
          Xuất kết quả CSV
        </button>
      </div>
      {tab === 'pareto' && (
        <p>
          Ứng viên không bị vượt đồng thời trên các mục tiêu có trọng số, hoặc các cung ưu tiên khi chưa chọn
          mục tiêu.
        </p>
      )}
      {tab === 'groups'
        ? grouped
            .slice(range, range + size)
            .map((group) => (
              <CandidateGroup key={groupBy + group.id} group={group} grouping={groupBy} {...props} />
            ))
        : visible
            .slice(range, range + size)
            .map((row) => (
              <CandidateRow
                key={row.candidate.id}
                row={row}
                emphasis={
                  goal !== null
                    ? row.rank.scores.objectives[goal]
                    : tab === 'balance'
                      ? row.rank.scores.balance
                      : tab === 'bone'
                        ? (row.rank.scores.bone ?? undefined)
                        : undefined
                }
                {...props}
              />
            ))}
      {!visible.length && <p role="status">Không có kết quả phù hợp với bộ lọc.</p>}
      <Pager
        page={page}
        count={tab === 'groups' ? grouped.length : visible.length}
        size={size}
        move={setPage}
      />
    </>
  )
}

function CandidateGroup({
  group,
  grouping,
  ...props
}: Omit<Parameters<typeof CandidateRow>[0], 'row' | 'emphasis'> & {
  group: { id: string; members: Row[]; best: number; mean: number; worst: number }
  grouping: Grouping
}) {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const structure = grouping === 'structure' || grouping === 'structureWithBody' || grouping === 'fullChart'
  const first = group.members[0]!.candidate
  const size = 15
  const range = (page - 1) * size
  return (
    <details className="optimization-details" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        {structure ? `${first.bureau} · Mệnh ${branches[first.menh]} · ${group.id.slice(0, 10)}` : group.id}
        {' · '}
        {group.members.length} ứng viên · Cao nhất {points(group.best)} · Trung bình {points(group.mean)} ·
        Thấp nhất {points(group.worst)}
      </summary>
      {open && (
        <>
          {structure && (
            <>
              <p>Vòng Trường Sinh {first.direction === 1 ? 'thuận' : 'nghịch'}</p>
              <dl className="optimization-metrics">
                {first.majors.map((stars, branch) => (
                  <div key={branch}>
                    <dt>
                      {branches[branch]} · {palaceNames[(branch - first.menh + 12) % 12]}
                    </dt>
                    <dd>{stars.join(' · ') || 'Vô Chính Diệu'}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          <dl className="optimization-metrics">
            {props.config.objectives.map(({ id }, index) => (
              <div key={id}>
                <dt>{props.objectives.find((goal) => goal.id === id)?.name ?? id} · trung bình</dt>
                <dd>
                  {points(
                    group.members.reduce((sum, row) => sum + row.rank.scores.objectives[index]!, 0) /
                      group.members.length,
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {group.members.slice(range, range + size).map((row) => (
            <CandidateRow key={row.candidate.id} row={row} {...props} />
          ))}
          <Pager page={page} count={group.members.length} size={size} move={setPage} />
        </>
      )}
    </details>
  )
}

function CandidateRow({
  row,
  emphasis,
  result,
  config,
  objectives,
  criteria,
  compare,
  toggle,
}: {
  row: Row
  emphasis?: number
  result: OptimizationResult
  config: OptimizationConfig
  objectives: Objective[]
  criteria: OptimizationQuery['criteria']
  compare: string[]
  toggle: (id: string) => void
}) {
  const { candidate, rank, position } = row
  const [open, setOpen] = useState(false)
  const [feedback, setFeedback] = useState('')
  const evidence: Evidence = {
    candidate,
    rank,
    config,
    objectives: objectives.filter(({ id }) => config.objectives.some((goal) => goal.id === id)),
    criteria,
    modelVersion: result.modelVersion,
    boneVersion: result.boneVersion,
    searchId: result.searchId,
  }
  const birthLabel = [
    dateLabel(candidate.day.solarDate),
    genderLabel(candidate.gender),
    ...candidate.intervals.map(intervalLabel),
  ].join(' · ')
  return (
    <article className="optimization-candidate">
      <div className="optimization-candidate-heading">
        <div>
          <h3>
            {position}. {dateLabel(candidate.day.solarDate)} · {genderLabel(candidate.gender)}
          </h3>
          <p>
            {lunarLabel(candidate.day.lunarDate)} âm lịch · {candidate.day.yearCanChi.label} ·{' '}
            {candidate.intervals.map(intervalLabel).join(' / ')}
          </p>
          <p>
            {candidate.bureau} · Mệnh {branches[candidate.menh]} · Thân {branches[candidate.than]}
            {' · '}
            {candidate.majors[candidate.menh]?.join(' và ') || 'Vô Chính Diệu'}
          </p>
        </div>
        <div className="optimization-score">
          <strong>{points(rank.scores.finalScore)}/10</strong>
          {emphasis !== undefined && emphasis >= 0 && <span>Điểm mục đang xem {points(emphasis)}</span>}
          {candidate.weight !== null && <span>{candidate.weight} chỉ</span>}
        </div>
      </div>
      <div className="chart-actions">
        <NavLink className="primary-button" to={candidateUrl(candidate, result)} state={evidence}>
          Xem lá số
        </NavLink>
        <button
          type="button"
          className="secondary-button"
          aria-pressed={compare.includes(candidate.id)}
          disabled={compare.length >= 4 && !compare.includes(candidate.id)}
          onClick={() => toggle(candidate.id)}
        >
          {compare.includes(candidate.id) ? 'Bỏ so sánh' : 'So sánh'}
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            void navigator.clipboard.writeText(birthLabel).then(
              () => setFeedback('Đã sao chép ngày giờ sinh.'),
              () => setFeedback('Không sao chép được ngày giờ sinh.'),
            )
          }
        >
          Sao chép
        </button>
        {feedback && <span role="status">{feedback}</span>}
      </div>
      <details className="optimization-details" onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary>Chi tiết điểm và cấu trúc</summary>
        {open && <OptimizationBreakdown {...evidence} />}
      </details>
    </article>
  )
}
