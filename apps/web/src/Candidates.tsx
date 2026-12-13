import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getChat, useAccount } from './account-api'
import type { Contact, Profile } from './account-api'
import type { FormEvent } from 'react'
import { NavLink } from 'react-router'
import { branches, dateLabel } from './api'
import { normalizeName } from './catalog'
import { ConditionFields, readCondition, useRules } from './NatalAnalysisScreens'
import { chartRequest, palaceNames } from './natal'
import type { Birth, Condition, NatalChart, NatalResult } from './natal'
import { useWorkspace } from './workspace'
import type { SavedChart } from './workspace'

interface DirectoryPage {
  profiles: (Profile & Contact & { contactable: boolean })[]
  nextAfter: string | null
}

type Role = 'required' | 'excluded' | 'preferred'
interface Criterion {
  condition: Condition
  weight: number
  role: Role
}
interface Ranking {
  criteria: Criterion[]
  minimum: number
}

function matches(chart: NatalChart, test: Condition) {
  const index = test.branch ?? (chart.lifeBranch + test.palaceIndex!) % 12
  const palace = chart.palaces[index]!
  const inside = (first: number, second: number) => first === index || second === index
  let result: boolean
  switch (test.kind) {
    case 'STAR':
      result = palace.stars.some(
        (star) => star.name === test.value && (!test.dignity || star.dignity === test.dignity),
      )
      break
    case 'EMPTY_MAJOR':
      result = palace.stars.every((star) => star.group !== 'major')
      break
    case 'BODY':
      result = palace.body
      break
    case 'PALACE':
      result = palaceNames[palace.palaceIndex] === test.value
      break
    case 'LIFE_STAGE':
      result = palace.lifeStage === test.value
      break
    case 'TUAN':
      result = inside(chart.tuan.firstBranch, chart.tuan.secondBranch)
      break
    case 'TRIET':
      result = inside(chart.triet.firstBranch, chart.triet.secondBranch)
      break
  }
  return result !== test.negate
}

function rank(items: SavedChart[], configuration: Ranking) {
  const total = configuration.criteria
    .filter((rule) => rule.role !== 'excluded')
    .reduce((sum, rule) => sum + rule.weight, 0)
  return items
    .flatMap((chart) => {
      const evidence = configuration.criteria.map((rule) => ({
        ...rule,
        matched: matches(chart.chart, rule.condition),
      }))
      if (
        evidence.some(
          (rule) => (rule.role === 'required' && !rule.matched) || (rule.role === 'excluded' && rule.matched),
        )
      )
        return []
      const raw = evidence
        .filter((rule) => rule.role !== 'excluded' && rule.matched)
        .reduce((sum, rule) => sum + rule.weight, 0)
      return raw * 100 >= configuration.minimum * total
        ? [{ chart, raw, similarity: (raw * 100) / total, evidence }]
        : []
    })
    .sort((a, b) => b.raw - a.raw || a.chart.id.localeCompare(b.chart.id))
}

function description(condition: Condition) {
  return [
    condition.branch === null ? palaceNames[condition.palaceIndex!] : branches[condition.branch],
    condition.negate ? 'Phủ định' : '',
    condition.value ??
      {
        BODY: 'Thân cư',
        TUAN: 'Tuần',
        TRIET: 'Triệt',
        EMPTY_MAJOR: 'Vô Chính Diệu',
        LIFE_STAGE: 'Trường Sinh',
        STAR: 'Tinh diệu',
        PALACE: 'Tên cung',
      }[condition.kind],
    condition.dignity,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function CandidatesScreen({ shortlist = false }: { shortlist?: boolean }) {
  const rules = useRules()
  const { charts, changeCharts } = useWorkspace()
  const [count, setCount] = useState(1)
  const [search, setSearch] = useState('')
  const [criteria, setCriteria] = useState<Ranking>()
  const [feedback, setFeedback] = useState('')
  const [minimum, setMinimum] = useState(0)
  const [source, setSource] = useState<'directory' | 'local'>('directory')
  const [directoryInput, setDirectoryInput] = useState('')
  const [directorySearch, setDirectorySearch] = useState('')
  const [cursors, setCursors] = useState([''])
  const account = useAccount().data
  const directory = useQuery({
    queryKey: ['directory', account?.username, directorySearch, cursors.at(-1)],
    enabled: Boolean(account) && !shortlist && source === 'directory',
    queryFn: ({ signal }) =>
      getChat<DirectoryPage>(
        'candidate-pages?' +
          new URLSearchParams({
            name: directorySearch,
            after: cursors.at(-1) ?? '',
          }),
        { signal },
      ),
    staleTime: 0,
  })
  const participants = charts.filter(
    (chart) => !chart.id.startsWith('demo-') && !chart.id.startsWith('account:'),
  )
  const eligible = participants.filter(
    (chart) => chart.consentAt && chart.ruleVersion === rules.data?.version,
  )
  const filtered = (item: SavedChart) => normalizeName(item.label).includes(normalizeName(search))
  const evaluations = useQuery({
    queryKey: ['directory-charts', account?.username, directory.data?.profiles],
    enabled:
      Boolean(account) &&
      !shortlist &&
      source === 'directory' &&
      Boolean(directory.data?.profiles.length && criteria),
    queryFn: async ({ signal }) => {
      const results: SavedChart[] = []
      const profiles = directory.data?.profiles ?? []
      for (let index = 0; index < profiles.length; index += 4) {
        const batch = await Promise.all(
          profiles.slice(index, index + 4).map(async (entry) => {
            if (!entry.birthDate || !entry.birthTime || !entry.birthGender || !entry.consentAt) return null
            const birth: Birth = {
              date: entry.birthDate,
              time: entry.birthTime.slice(0, 5),
              gender: entry.birthGender,
            }
            const result = await chartRequest<NatalResult>('natal', birth, signal)
            return result.chart
              ? {
                  id: 'account:' + entry.username,
                  name: entry.displayName || entry.username,
                  label: entry.displayName || entry.username,
                  birth,
                  result,
                  chart: result.chart,
                  ruleVersion: result.ruleVersion,
                  forecastYear: '',
                  savedAt: '',
                  consentAt: entry.consentAt,
                }
              : null
          }),
        )
        for (const item of batch) if (item) results.push(item)
      }
      return results
    },
  })
  const ranked = criteria
    ? rank(source === 'directory' ? (evaluations.data ?? []) : eligible.filter(filtered), criteria)
    : []
  const saved = participants.filter((chart) => chart.consentAt && chart.shortlisted)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const rows = Array.from({ length: count }, (_, index) => ({
      condition: readCondition(data, index),
      weight: Number(data.get(`weight-${index}`)),
      role: String(data.get(`role-${index}`)) as Role,
    }))
    if (rows.every((row) => row.role === 'excluded')) {
      setFeedback('Cần ít nhất một tiêu chí ưu tiên hoặc bắt buộc.')
      setCriteria(undefined)
      return
    }
    setFeedback('')
    setCriteria({ criteria: rows, minimum: Number(data.get('minimum')) })
  }

  function changeConsent(item: SavedChart, grant: boolean) {
    if (grant && !window.confirm(`Xác nhận người có lá số “${item.label}” đã đồng ý tham gia tìm kiếm?`))
      return
    if (
      !changeCharts((all) =>
        all.map((chart) =>
          chart.id === item.id
            ? {
                ...chart,
                consentAt: grant ? new Date().toISOString() : undefined,
                shortlisted: grant && chart.shortlisted,
              }
            : chart,
        ),
      )
    )
      setFeedback('Không lưu được thay đổi trên trình duyệt.')
    else setFeedback(grant ? 'Đã ghi nhận đồng ý tham gia.' : 'Đã rút đồng ý và bỏ khỏi danh sách ứng viên.')
  }

  function save(item: SavedChart, value: boolean) {
    if (
      !changeCharts((all) =>
        all.map((chart) =>
          chart.id === item.id && chart.consentAt ? { ...chart, shortlisted: value } : chart,
        ),
      )
    )
      setFeedback('Không lưu được thay đổi trên trình duyệt.')
    else setFeedback(value ? 'Đã lưu ứng viên.' : 'Đã bỏ lưu ứng viên.')
  }

  return (
    <>
      {feedback && <p role="status">{feedback}</p>}
      {shortlist ? (
        <section className="panel search-panel">
          {!saved.length ? (
            <p>
              Chưa có ứng viên đã lưu. <NavLink to="/ung-vien">Tìm kiếm ứng viên</NavLink>
            </p>
          ) : (
            <ul>
              {saved.map((chart) => (
                <li key={chart.id}>
                  {chart.label}{' '}
                  <NavLink to="/" state={{ birth: chart.birth, name: chart.name }}>
                    Mở thông tin sinh
                  </NavLink>{' '}
                  <button className="secondary-button" onClick={() => save(chart, false)}>
                    Bỏ lưu
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          <nav className="chart-actions candidate-sources" aria-label="Nguồn tìm kiếm">
            {(
              [
                ['directory', 'Hồ sơ hệ thống'],
                ['local', 'Lá số riêng'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={source === value}
                className={source === value ? 'primary-button' : 'secondary-button'}
                onClick={() => {
                  setSource(value)
                  setCriteria(undefined)
                  setFeedback('')
                }}
              >
                {label}
              </button>
            ))}
          </nav>
          {source === 'directory' ? (
            <section className="panel search-panel">
              <h2>Danh sách hồ sơ</h2>
              {account ? (
                <form
                  className="directory-search"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const term = directoryInput.trim()
                    if (directorySearch === term && cursors.length === 1) void directory.refetch()
                    setDirectorySearch(term)
                    setCursors([''])
                  }}
                >
                  <label>
                    Tìm theo họ tên hoặc tên tài khoản
                    <input
                      type="search"
                      value={directoryInput}
                      onChange={(event) => setDirectoryInput(event.target.value)}
                      maxLength={80}
                    />
                  </label>
                  <button className="primary-button" type="submit">
                    Tìm hồ sơ
                  </button>
                </form>
              ) : (
                <NavLink to="/tai-khoan">Đăng nhập để tìm hồ sơ đã đồng ý tra cứu</NavLink>
              )}
              {directory.error && (
                <p className="error" role="alert">
                  {directory.error.message}
                </p>
              )}
              {directory.data?.profiles.length === 0 && <p>Chưa tìm thấy hồ sơ.</p>}
              {directory.data?.profiles.map((user) => (
                <article className="candidate-row" key={user.username}>
                  {user.hasAvatar && (
                    <img className="avatar" alt="" src={`/api/v1/chat/avatar/${user.username}`} />
                  )}
                  <div>
                    <strong>{user.displayName || '@' + user.username}</strong>
                    <small>@{user.username}</small>
                  </div>
                  {user.contactable && (
                    <NavLink className="secondary-button" to={`/tin-nhan?voi=${user.username}`}>
                      Nhắn tin
                    </NavLink>
                  )}
                </article>
              ))}
              <nav className="chart-actions" aria-label="Phân trang hồ sơ">
                <button
                  type="button"
                  className="secondary-button"
                  disabled={cursors.length === 1 || directory.isFetching}
                  onClick={() => setCursors((all) => all.slice(0, -1))}
                >
                  Trang trước
                </button>
                <span aria-live="polite">Trang {cursors.length}</span>
                <button
                  type="button"
                  className="secondary-button"
                  disabled={!directory.data?.nextAfter || directory.isFetching}
                  onClick={() => {
                    const next = directory.data?.nextAfter
                    if (next) setCursors((all) => [...all, next])
                  }}
                >
                  Trang sau
                </button>
              </nav>
            </section>
          ) : (
            <section className="panel search-panel">
              <h2>Lá số riêng để đối chiếu</h2>
              <label className="catalog-search">
                Tìm tên ứng viên
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
              </label>
              {!participants.length && (
                <p>
                  Chưa có hồ sơ. <NavLink to="/kho-la-so">Mở kho lá số</NavLink>
                </p>
              )}
              {participants.filter(filtered).map((chart) => (
                <div className="chart-actions" key={chart.id}>
                  <span>
                    {chart.label} · {dateLabel(chart.result.day.solarDate)}
                  </span>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => changeConsent(chart, !chart.consentAt)}
                  >
                    {chart.consentAt ? 'Rút đồng ý' : 'Ghi nhận đồng ý'}
                  </button>
                </div>
              ))}
              <p>{eligible.length} hồ sơ có thể đối chiếu.</p>
            </section>
          )}
          {rules.isError && (
            <p role="alert" className="error">
              {rules.error.message}
            </p>
          )}
          {rules.data && (
            <form className="panel search-panel search-results" onSubmit={submit}>
              <h2>Điều kiện xếp hạng</h2>
              {source === 'directory' && <p>Xếp hạng hồ sơ đã đồng ý chia sẻ lá số trên trang hiện tại.</p>}
              {Array.from({ length: count }, (_, index) => (
                <ConditionFields key={index} rules={rules.data!} index={index} ranking />
              ))}
              <label className="match-range">
                Ngưỡng tương đồng (%) <output>{minimum}%</output>
                <input
                  name="minimum"
                  type="range"
                  min="0"
                  max="100"
                  value={minimum}
                  onChange={(event) => setMinimum(Number(event.target.value))}
                />
              </label>
              <div className="chart-actions">
                <button
                  className="secondary-button"
                  type="button"
                  disabled={count >= 24}
                  onClick={() => setCount(count + 1)}
                >
                  Thêm điều kiện
                </button>
                {count > 1 && (
                  <button className="secondary-button" type="button" onClick={() => setCount(count - 1)}>
                    Bỏ điều kiện cuối
                  </button>
                )}
                <button className="primary-button" type="submit">
                  Xếp hạng
                </button>
              </div>
            </form>
          )}
          {criteria && (
            <section className="panel search-panel search-results">
              <h2>Kết quả xếp hạng</h2>
              {evaluations.isFetching && <p role="status">Đang đối chiếu lá số đã công khai…</p>}
              {evaluations.error && (
                <p className="error" role="alert">
                  {evaluations.error.message}
                </p>
              )}
              {!ranked.length && !evaluations.isFetching && <p>Không có hồ sơ phù hợp.</p>}
              {ranked.map((item) => (
                <article key={item.chart.id}>
                  <h3>
                    {item.chart.label} ·{' '}
                    {item.similarity.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%
                  </h3>
                  <NavLink to="/" state={{ birth: item.chart.birth, name: item.chart.name, open: true }}>
                    Đối chiếu lá số
                  </NavLink>
                  <ul>
                    {item.evidence.map((rule, index) => (
                      <li key={index}>
                        {description(rule.condition)} · {rule.matched ? 'Khớp' : 'Không khớp'}
                      </li>
                    ))}
                  </ul>
                  {!item.chart.id.startsWith('account:') && (
                    <button
                      className="secondary-button"
                      type="button"
                      onClick={() => save(item.chart, !item.chart.shortlisted)}
                    >
                      {item.chart.shortlisted ? 'Bỏ lưu' : 'Lưu ứng viên'}
                    </button>
                  )}
                </article>
              ))}
            </section>
          )}
        </>
      )}
    </>
  )
}
