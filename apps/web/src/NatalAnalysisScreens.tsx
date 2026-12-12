import { stems } from './annual-rules'
import { SearchExport } from './SearchExport'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { NavLink, useLocation } from 'react-router'
import { branches, dateLabel, firstDate, intervalLabel, lastDate, lunarLabel } from './api'
import { starGroups } from './catalog'
import { SheetSearchEditor, restoreSheet } from './SheetSearchEditor'
import { NatalRadar } from './NatalInsights'
import { LeapPolicySelect, readLeapPolicy } from './LeapPolicy'
import { useWorkspace } from './workspace'
import { chartRequest, genderLabel } from './natal'
import type {
  Birth,
  ChartPage,
  ChartQuery,
  Condition,
  Cursor,
  Gender,
  Kind,
  NatalResult,
  Rules,
  ScoreResult,
  Star,
  Weighted,
} from './natal'

const kinds: [Kind, string][] = [
  ['STAR', 'Tinh diệu'],
  ['EMPTY_MAJOR', 'Vô Chính Diệu'],
  ['TUAN', 'Tuần'],
  ['TRIET', 'Triệt'],
  ['LIFE_STAGE', 'Trường Sinh'],
  ['BODY', 'Thân cư'],
  ['PALACE', 'Tên cung'],
]

export function useRules() {
  return useQuery({
    queryKey: ['natal-rules'],
    queryFn: ({ signal }) => chartRequest<Rules>('rules', undefined, signal),
  })
}

const listedStars = new Set(starGroups.flatMap((group) => group.stars.map((star) => star.name)))
const brightness = new Set([
  ...starGroups[0]!.stars.map((star) => star.name),
  'Văn Xương',
  'Văn Khúc',
  'Kình Dương',
  'Đà La',
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
])

export function ConditionFields({
  rules,
  index,
  weighted,
  ranking,
  initial,
  fixedBranch,
  blocked = [],
}: {
  rules: Rules
  index: number
  weighted?: boolean
  ranking?: boolean
  initial?: Condition
  fixedBranch?: number
  blocked?: string[]
}) {
  const [star, setStar] = useState(initial?.kind === 'STAR' ? (initial?.value ?? '') : '')
  const [negate, setNegate] = useState(Boolean(initial?.negate))
  const [weight, setWeight] = useState(1)
  const [kind, setKind] = useState<Kind>(initial?.kind ?? 'STAR')
  const [target, setTarget] = useState(
    initial?.branch == null ? `p${initial?.palaceIndex ?? 0}` : `b${initial.branch}`,
  )
  return (
    <fieldset className="condition-fields">
      <legend>Điều kiện {index + 1}</legend>
      {fixedBranch !== undefined ? (
        <input type="hidden" name={`target-${index}`} value={`b${fixedBranch}`} />
      ) : (
        <label>
          Cung hoặc địa chi{' '}
          <select name={`target-${index}`} value={target} onChange={(event) => setTarget(event.target.value)}>
            <optgroup label="Tên cung">
              {rules.palaces.map((name, id) => (
                <option key={name} value={`p${id}`}>
                  {name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Địa chi">
              {branches.map((name, id) => (
                <option key={name} value={`b${id}`}>
                  {name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
      )}
      <label>
        Loại điều kiện{' '}
        <select name={`kind-${index}`} value={kind} onChange={(event) => setKind(event.target.value as Kind)}>
          {kinds
            .filter(([id]) => fixedBranch !== undefined || id !== 'PALACE')
            .map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
        </select>
      </label>
      {kind === 'STAR' && (
        <>
          <label>
            Tinh diệu{' '}
            <select
              name={`value-${index}`}
              required={fixedBranch === undefined}
              value={star}
              onChange={(event) => setStar(event.target.value)}
            >
              <option value="">Chọn sao</option>
              {starGroups
                .filter((group) => group.label !== 'Vòng Trường Sinh')
                .map((group) => {
                  const options = group.stars.filter((item) => rules.stars.includes(item.name))
                  return (
                    options.length > 0 && (
                      <optgroup label={group.label} key={group.label}>
                        {options.map((item) => (
                          <option
                            key={item.id}
                            disabled={!negate && star !== item.name && blocked.includes(item.name)}
                          >
                            {item.name}
                          </option>
                        ))}
                      </optgroup>
                    )
                  )
                })}
              <optgroup label="Tinh diệu khác">
                {rules.stars
                  .filter((name) => !listedStars.has(name))
                  .map((name) => (
                    <option key={name} disabled={!negate && star !== name && blocked.includes(name)}>
                      {name}
                    </option>
                  ))}
              </optgroup>
            </select>
          </label>
          {brightness.has(star) && (
            <label>
              Trạng thái{' '}
              <select
                key={star}
                name={`dignity-${index}`}
                defaultValue={initial?.value === star ? (initial.dignity ?? '') : ''}
              >
                <option value="">Bất kỳ</option>
                {['M', 'V', 'Đ', 'B', 'H'].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          )}
        </>
      )}
      {kind === 'PALACE' && (
        <label>
          Tên cung
          <select
            name={`value-${index}`}
            defaultValue={initial?.kind === 'PALACE' ? (initial.value ?? '') : ''}
          >
            <option value="">Chọn cung</option>
            {rules.palaces.map((name) => (
              <option key={name} disabled={!negate && initial?.value !== name && blocked.includes(name)}>
                {name}
              </option>
            ))}
          </select>
        </label>
      )}
      {kind === 'LIFE_STAGE' && (
        <label>
          Giai đoạn{' '}
          <select name={`value-${index}`} defaultValue={initial?.value ?? rules.lifeStages[0]}>
            {rules.lifeStages.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
      )}
      <label className="check-field">
        <input
          name={`negate-${index}`}
          type="checkbox"
          checked={negate}
          onChange={(event) => setNegate(event.target.checked)}
        />{' '}
        Phủ định
      </label>
      {ranking && (
        <label>
          Vai trò
          <select name={`role-${index}`}>
            <option value="preferred">Ưu tiên</option>
            <option value="required">Bắt buộc</option>
            <option value="excluded">Loại trừ</option>
          </select>
        </label>
      )}
      {ranking ? (
        <label>
          Trọng số <output>{weight}</output>
          <input
            name={`weight-${index}`}
            type="range"
            min="1"
            max="100"
            value={weight}
            onChange={(event) => setWeight(Number(event.target.value))}
          />
        </label>
      ) : (
        weighted && (
          <label>
            Trọng số <input name={`weight-${index}`} type="number" min="-100" max="100" required />
          </label>
        )
      )}
    </fieldset>
  )
}

export function readCondition(data: FormData, index: number): Condition {
  const target = String(data.get(`target-${index}`))
  return {
    branch: target.startsWith('b') ? Number(target.slice(1)) : null,
    palaceIndex: target.startsWith('p') ? Number(target.slice(1)) : null,
    kind: String(data.get(`kind-${index}`)) as Kind,
    value: String(data.get(`value-${index}`) ?? '') || null,
    dignity: (String(data.get(`dignity-${index}`) ?? '') || null) as Star['dignity'],
    negate: data.has(`negate-${index}`),
  }
}

const newRows = (count: number) => Array.from({ length: count }, (_, index) => index)

export function ChartSearchScreen() {
  const rules = useRules()
  const location = useLocation().state as { onlyBone?: boolean; chartFilters?: ChartQuery } | null
  const restored = location?.chartFilters
  const { saveNatalSearch, rememberChart } = useWorkspace()
  const [searchType, setSearchType] = useState(
    restored?.weight
      ? restored.conditions.length
        ? 'COMBINED'
        : 'BONE'
      : location?.onlyBone
        ? 'BONE'
        : 'CHART',
  )
  const [rows, setRows] = useState(() => restoreSheet(restored))
  const [matchMode, setMatchMode] = useState<'ALL' | 'ANY'>(restored?.mode ?? 'ALL')
  const [filters, setFilters] = useState<ChartQuery | undefined>(restored)
  const [cursors, setCursors] = useState<(Cursor | null)[]>([null])
  const [active, setActive] = useState(Boolean(restored))
  const queryClient = useQueryClient()
  const [feedback, setFeedback] = useState('')
  const searchKey = ['chart-search', filters, cursors.at(-1)]
  const request = useQuery({
    queryKey: searchKey,
    enabled: active && !!filters,
    queryFn: ({ signal }) =>
      chartRequest<ChartPage>('search', { ...filters, after: cursors.at(-1), limit: 25 }, signal),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const hour = String(data.get('hour'))
    const gender = String(data.get('gender'))
    const used = searchType === 'BONE' ? [] : rows
    const conditions = used.map((row) => row.condition)
    const grouped = new Map<string, number[]>()
    const required: number[] = []
    used.forEach((row, index) => {
      grouped.set(row.group, [...(grouped.get(row.group) ?? []), index])
      if (row.required) required.push(index)
    })
    if (conditions.length > 48) {
      setFeedback('Giới hạn 48 điều kiện. Hãy bỏ bớt điều kiện trước khi truy xuất.')
      return
    }
    const next: ChartQuery = {
      from: String(data.get('from')),
      dayStem: data.get('dayStem') ? Number(data.get('dayStem')) : null,
      dayBranch: data.get('dayBranch') ? Number(data.get('dayBranch')) : null,
      through: String(data.get('through')),
      hourBranch: hour ? Number(hour) : null,
      gender: gender === 'MALE' || gender === 'FEMALE' ? gender : null,
      mode: matchMode,
      leapPolicy: readLeapPolicy(data),
      conditions,
      ...(matchMode === 'ANY' && { groups: [...grouped.values()] }),
      ...(required.length > 0 && { required }),
      weight:
        searchType === 'CHART'
          ? null
          : {
              min: data.get('minimum') ? Number(data.get('minimum')) : null,
              max: data.get('maximum') ? Number(data.get('maximum')) : null,
              accepted: String(data.get('accepted') ?? '')
                .split(',')
                .map((value) => value.trim())
                .filter(Boolean)
                .map(Number),
            },
    }
    if (JSON.stringify(next) === JSON.stringify(filters) && cursors.length === 1 && active)
      void request.refetch()
    setFeedback('')
    setFilters(next)
    setCursors([null])
    setActive(true)
  }

  return (
    <>
      {rules.isError && (
        <p className="error" role="alert">
          {rules.error.message}
        </p>
      )}
      {rules.data && (
        <form className="panel search-panel" onSubmit={submit}>
          <div className="search-fields">
            <label>
              Từ ngày
              <input
                type="date"
                name="from"
                min={firstDate}
                max={lastDate}
                defaultValue={restored?.from ?? '2025-01-01'}
                required
              />
            </label>
            <label>
              Đến ngày
              <input
                type="date"
                name="through"
                min={firstDate}
                max={lastDate}
                defaultValue={restored?.through ?? '2025-12-31'}
                required
              />
            </label>
            <label>
              Địa chi giờ
              <select name="hour" defaultValue={restored?.hourBranch ?? ''}>
                <option value="">Tất cả</option>
                {branches.map((name, index) => (
                  <option value={index} key={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giới tính
              <select name="gender" defaultValue={restored?.gender ?? ''}>
                <option value="">Tất cả</option>
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
              </select>
            </label>
            <label>
              Nhật Can Bát Tự
              <select name="dayStem" defaultValue={restored?.dayStem ?? ''}>
                <option value="">Tất cả</option>
                {stems.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nhật Chi Bát Tự
              <select name="dayBranch" defaultValue={restored?.dayBranch ?? ''}>
                <option value="">Tất cả</option>
                {branches.map((label, index) => (
                  <option key={label} value={index}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <LeapPolicySelect defaultValue={restored?.leapPolicy} />
            <label>
              Loại truy xuất
              <select
                value={searchType}
                onChange={(event) => {
                  setSearchType(event.target.value)
                  setActive(false)
                }}
              >
                <option value="CHART">Lá số</option>
                <option value="BONE">Cân Xương</option>
                <option value="COMBINED">Kết hợp</option>
              </select>
            </label>
            {searchType !== 'BONE' && (
              <label>
                Chế độ khớp
                <select
                  value={matchMode}
                  onChange={(event) => setMatchMode(event.target.value === 'ANY' ? 'ANY' : 'ALL')}
                >
                  <option value="ALL">Khớp toàn bộ điều kiện</option>
                  <option value="ANY">Khớp ít nhất một nhóm và các cung bắt buộc</option>
                </select>
              </label>
            )}
          </div>
          {searchType !== 'CHART' && (
            <fieldset className="condition-fields">
              <legend>Cân lượng theo đơn vị chỉ</legend>
              <label>
                Từ chỉ
                <input
                  name="minimum"
                  defaultValue={restored?.weight?.min ?? ''}
                  type="number"
                  min="1"
                  max="99"
                />
              </label>
              <label>
                Đến chỉ
                <input
                  name="maximum"
                  defaultValue={restored?.weight?.max ?? ''}
                  type="number"
                  min="1"
                  max="99"
                />
              </label>
              <label>
                Các giá trị cụ thể
                <input
                  name="accepted"
                  defaultValue={restored?.weight?.accepted?.join(', ') ?? ''}
                  placeholder="32, 41"
                  pattern="[0-9, ]*"
                  maxLength={240}
                />
              </label>
            </fieldset>
          )}
          {searchType !== 'BONE' && (
            <SheetSearchEditor rules={rules.data} rows={rows} onChange={setRows} mode={matchMode} />
          )}
          <div className="chart-actions">
            <button
              className="primary-button"
              disabled={request.isFetching || (searchType !== 'BONE' && !rows.length)}
              type="submit"
            >
              {request.isFetching ? 'Đang truy xuất…' : 'Truy xuất lá số'}
            </button>
            {request.isFetching && (
              <button
                className="secondary-button"
                type="button"
                onClick={() => {
                  setActive(false)
                  void queryClient.cancelQueries({ queryKey: searchKey, exact: true })
                }}
              >
                Dừng chờ kết quả
              </button>
            )}
          </div>
        </form>
      )}
      {feedback && <p role="status">{feedback}</p>}
      {active && request.isError && (
        <p className="error" role="alert">
          {request.error.message}
        </p>
      )}
      {active && request.data && (
        <section className="panel search-panel search-results">
          <h2>Kết quả truy xuất</h2>
          <p>
            {request.data.matches.length} kết quả trên trang {cursors.length}
            {request.data.nextAfter ? '' : ' · Đã đến cuối phạm vi hỗ trợ'}
          </p>
          {request.data.excludedLeapDays > 0 && (
            <p>Bỏ qua {request.data.excludedLeapDays} ngày tháng nhuận trong phần đã quét.</p>
          )}
          {request.data.matches.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Ngày dương</th>
                    <th>Ngày âm</th>
                    <th>Giới tính</th>
                    <th>Khoảng giờ</th>
                    <th>Mệnh</th>
                    <th>Thân</th>
                    <th>Cân lượng</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {request.data.matches.map(({ cursor, lunarDate, intervals, menh, than, weight }) => (
                    <tr key={`${cursor.date}-${cursor.hourBranch}-${cursor.gender}`}>
                      <td>{dateLabel(cursor.date)}</td>
                      <td>{lunarLabel(lunarDate)}</td>
                      <td>{genderLabel(cursor.gender)}</td>
                      <td>
                        {intervals.map((interval) => (
                          <div key={interval.startInclusive}>{intervalLabel(interval)}</div>
                        ))}
                      </td>
                      <td>{branches[menh]}</td>
                      <td>{branches[than]}</td>
                      <td>{weight === null ? '—' : `${weight} chỉ`}</td>
                      <td>
                        {intervals.map((interval) => {
                          const time = interval.startInclusive.slice(11, 16)
                          const birth: Birth = {
                            date: cursor.date,
                            time,
                            gender: cursor.gender,
                            leapPolicy: filters?.leapPolicy,
                          }
                          return (
                            <div className="match-actions" key={time}>
                              <NavLink to="/" state={{ birth, open: true }}>
                                Lập lúc {time}
                              </NavLink>
                              <button
                                type="button"
                                className="secondary-button"
                                onClick={() =>
                                  setFeedback(
                                    rememberChart({ birth, date: cursor.date, name: '', forecastYear: '' })
                                      ? 'Đã lưu vào lịch sử lá số.'
                                      : 'Không lưu được.',
                                  )
                                }
                              >
                                Lưu
                              </button>
                            </div>
                          )
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Không có kết quả phù hợp.</p>
          )}
          <div className="pagination">
            {filters && <SearchExport query={filters} family="charts" />}
            <button
              className="secondary-button"
              disabled={!filters || request.isFetching}
              onClick={() => {
                if (filters)
                  setFeedback(
                    saveNatalSearch(filters)
                      ? 'Đã lưu truy vấn trên trình duyệt.'
                      : 'Không lưu được truy vấn.',
                  )
              }}
            >
              Lưu truy vấn
            </button>
            <button
              className="secondary-button"
              disabled={cursors.length === 1 || request.isFetching}
              onClick={() => setCursors(cursors.slice(0, -1))}
            >
              Trang trước
            </button>
            <button
              className="secondary-button"
              disabled={!request.data.nextAfter || request.isFetching}
              onClick={() => setCursors([...cursors, request.data!.nextAfter])}
            >
              Trang sau
            </button>
          </div>
        </section>
      )}
    </>
  )
}

export function ScoringScreen() {
  const state = useLocation().state as { birth?: Birth } | null
  const rules = useRules()
  const [count, setCount] = useState(1)
  const birth = state?.birth
  const [formError, setFormError] = useState('')
  const submitScore = useMutation({
    mutationFn: async (input: { birth: Birth; criteria: Weighted[] }) => {
      const score = await chartRequest<ScoreResult>('score', input)
      const natal = await chartRequest<NatalResult>('natal', input.birth)
      return { ...score, chart: natal.chart }
    },
  })
  const scoring = useRef<HTMLFormElement>(null)
  useEffect(() => {
    scoring.current?.reset()
  }, [birth])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const criteria = newRows(count).map((index) => ({
      condition: readCondition(data, index),
      weight: Number(data.get(`weight-${index}`)),
    }))
    if (criteria.some((criterion) => criterion.weight === 0)) {
      setFormError('Trọng số không được bằng 0.')
      submitScore.reset()
      return
    }
    setFormError('')
    const input: Birth = birth?.lunarDate
      ? {
          lunarDate: birth.lunarDate,
          time: String(data.get('time')),
          gender: String(data.get('gender')) as Gender,
        }
      : {
          date: String(data.get('date')),
          time: String(data.get('time')),
          gender: String(data.get('gender')) as Gender,
        }
    submitScore.mutate({ birth: { ...input, leapPolicy: readLeapPolicy(data) }, criteria })
  }

  return (
    <>
      {rules.isError && (
        <p className="error" role="alert">
          {rules.error.message}
        </p>
      )}
      {rules.data && (
        <form ref={scoring} className="panel search-panel" onSubmit={submit}>
          <div className="search-fields">
            {birth?.lunarDate ? (
              <p>Ngày sinh âm lịch {lunarLabel(birth.lunarDate)}</p>
            ) : (
              <label>
                Ngày sinh
                <input
                  name="date"
                  type="date"
                  min={firstDate}
                  max={lastDate}
                  defaultValue={birth?.date}
                  required
                />
              </label>
            )}
            <label>
              Giờ sinh
              <input name="time" type="time" required defaultValue={birth?.time} />
            </label>
            <label>
              Giới tính
              <select name="gender" defaultValue={birth?.gender ?? ''} required>
                <option value="">Chọn giới tính</option>
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
              </select>
            </label>
          </div>
          <LeapPolicySelect defaultValue={birth?.leapPolicy} />
          {newRows(count).map((index) => (
            <ConditionFields key={index} index={index} rules={rules.data!} weighted />
          ))}
          <div className="chart-actions">
            <button
              className="secondary-button"
              type="button"
              disabled={count >= 24}
              onClick={() => setCount(count + 1)}
            >
              Thêm tiêu chí
            </button>
            {count > 1 && (
              <button className="secondary-button" type="button" onClick={() => setCount(count - 1)}>
                Bỏ tiêu chí cuối
              </button>
            )}
            <button className="primary-button" type="submit" disabled={submitScore.isPending}>
              Tính điểm tùy chỉnh
            </button>
          </div>
        </form>
      )}
      {(formError || submitScore.isError) && (
        <p className="error" role="alert">
          {formError || submitScore.error?.message}
        </p>
      )}
      {submitScore.data?.chart && <NatalRadar chart={submitScore.data.chart} />}
      {submitScore.data && (
        <section className="panel search-panel search-results silk-panel">
          <div className="score-summary">
            <h2>
              Điểm tùy chỉnh <strong>{submitScore.data.value.toLocaleString('vi-VN')} / 10</strong>
            </h2>
            <meter aria-label="Điểm tùy chỉnh" min={1} max={10} value={submitScore.data.value} />
            <p>
              Tổng đóng góp {submitScore.data.raw}, biên {submitScore.data.minimum} đến{' '}
              {submitScore.data.maximum}
            </p>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tiêu chí</th>
                  <th>Trọng số</th>
                  <th>Kết quả</th>
                  <th>Đóng góp</th>
                </tr>
              </thead>
              <tbody>
                {submitScore.data.contributions.map((row, index) => (
                  <tr key={index}>
                    <td>
                      {row.condition.branch != null
                        ? branches[row.condition.branch]
                        : rules.data?.palaces[row.condition.palaceIndex!]}
                      {' · '}
                      {row.condition.negate ? 'phủ định ' : ''}
                      {kinds.find(([kind]) => kind === row.condition.kind)?.[1]} {row.condition.value}
                    </td>
                    <td>{row.weight}</td>
                    <td>{row.matched ? 'Khớp' : 'Không khớp'}</td>
                    <td>{row.contribution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}
