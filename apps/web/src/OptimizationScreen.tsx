import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { NavLink, Outlet, useLocation, useMatch } from 'react-router'
import { branches, dateLabel, firstDate, intervalLabel, lastDate } from './api'
import { Chart, ChartLegend } from './Chart'
import { BoneWeightTable, calculate } from './Calculations'
import { LeapPolicySelect, readLeapPolicy } from './LeapPolicy'
import { chartRequest } from './natal'
import type { Birth, BoneResult, Gender, NatalResult } from './natal'
import { SheetSearchEditor } from './SheetSearchEditor'
import type { SheetRow } from './SheetSearchEditor'
import { useRules } from './NatalAnalysisScreens'
import { NumericField, OptimizationSettings } from './OptimizationSettings'
import { OptimizationBreakdown, OptimizationResults } from './OptimizationResults'
import type { CandidateEvidence } from './OptimizationResults'
import { conditionLabel, newConfig, optimizationPath } from './optimization'
import type {
  OptimizationConfig,
  OptimizationMetadata,
  OptimizationQuery,
  OptimizationResult,
} from './optimization'
import { useWorkspace } from './workspace'
import './optimization.css'

const exactPath = '/truy-xuat-la-so'

export function SearchModeLinks() {
  return (
    <nav className="chart-actions candidate-sources search-modes" aria-label="Chế độ truy xuất lá số">
      {[
        [exactPath, 'Truy xuất theo điều kiện'],
        [optimizationPath, 'Tìm lá số tối ưu'],
      ].map(([path, name]) => (
        <NavLink
          key={path}
          end={path === exactPath}
          to={path!}
          className={({ isActive }) => (isActive ? 'primary-button' : 'secondary-button')}
        >
          {name}
        </NavLink>
      ))}
    </nav>
  )
}

export function OptimizationScreen() {
  const detail = useMatch(optimizationPath + '/la-so')
  const metadata = useQuery({
    queryKey: ['natal-optimization-rules'],
    queryFn: ({ signal }) => chartRequest<OptimizationMetadata>('optimize', undefined, signal),
  })
  const rules = useRules()
  const [configs, setConfigs] = useState([{ id: 1, config: newConfig(1) }])
  const [nextKey, setNextKey] = useState(2)
  const [keysOpen, setKeysOpen] = useState<number[]>([1])
  const [rows, setRows] = useState<SheetRow[]>([])
  const [weights, setWeights] = useState<Record<string, number>>({})
  const [includeBone, setIncludeBone] = useState(false)
  const [validation, setValidation] = useState('')
  const rowKey = (row: SheetRow) => JSON.stringify(row.condition)
  const request = useMutation({
    mutationFn: async (query: OptimizationQuery) => ({
      result: await chartRequest<OptimizationResult>('optimize', query),
      query,
    }),
  })

  function updateBone(value: boolean) {
    setIncludeBone(value)
    setConfigs((current) =>
      current.map(({ id, config }) => ({
        id,
        config: {
          ...config,
          targets: value ? config.targets : config.targets.filter((target) => target.metric !== 'bone'),
          coefficients: { ...config.coefficients, bone: value ? 10 : 0 },
        },
      })),
    )
  }

  function editConfig(id: number, config: OptimizationConfig) {
    setConfigs((current) => current.map((item) => (item.id === id ? { id, config } : item)))
  }

  function addConfig(copy?: OptimizationConfig) {
    if (configs.length >= (metadata.data?.maxConfigs ?? 4)) return
    const initial = newConfig(nextKey)
    setConfigs([
      ...configs,
      {
        id: nextKey,
        config: copy
          ? { ...copy, name: initial.name }
          : { ...initial, coefficients: { ...initial.coefficients, bone: includeBone ? 10 : 0 } },
      },
    ])
    setKeysOpen([...keysOpen, nextKey])
    setNextKey(nextKey + 1)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setValidation('')
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? '')
    const numeric = (key: string) => (value(key) ? Number(value(key)) : null)
    const from = value('from')
    const through = value('through')
    const days = (Date.parse(through) - Date.parse(from)) / 86_400_000 + 1
    if (!metadata.data || days <= 0 || days > metadata.data.maxDays) {
      setValidation(`Chọn khoảng từ 1 đến ${metadata.data?.maxDays ?? 93} ngày.`)
      return
    }
    if (rows.length > 128) {
      setValidation('Chọn tối đa 128 điều kiện bổ sung.')
      return
    }
    const selectedGender = value('gender')
    const min = numeric('boneMin')
    const max = numeric('boneMax')
    const criteria = rows.map((row) => ({
      condition: row.condition,
      required: row.required,
      weight: weights[rowKey(row)] ?? 1,
    }))
    request.mutate({
      from,
      through,
      hourBranch: numeric('hour'),
      gender: selectedGender ? (selectedGender as Gender) : null,
      leapPolicy: readLeapPolicy(form),
      includeBone,
      weight: includeBone && (min !== null || max !== null) ? { min, max } : null,
      criteria,
      configs: configs.map(({ config }) => ({
        ...config,
        coefficients: {
          ...config.coefficients,
          criteria: criteria.some((criterion) => criterion.weight > 0) ? config.coefficients.criteria : 0,
        },
      })),
    })
  }

  const ready = metadata.data && rules.data
  return (
    <>
      <SearchModeLinks />
      <div hidden={Boolean(detail)} className="optimization-page">
        {metadata.error && (
          <p role="alert" className="error">
            {metadata.error.message}
          </p>
        )}
        {rules.error && (
          <p role="alert" className="error">
            {rules.error.message}
          </p>
        )}
        {ready && (
          <form
            className="panel optimization-form"
            onSubmit={submit}
            onInvalid={(event) => {
              let details = (event.target as HTMLElement).closest('details')
              while (details) {
                details.open = true
                details = details.parentElement?.closest('details') ?? null
              }
            }}
          >
            <h2>Tìm lá số theo tổ hợp cung và mục tiêu</h2>
            <p>
              Khảo sát tối đa {metadata.data.maxDays} ngày mỗi lượt. Điểm dùng quy ước nghiên cứu{' '}
              {metadata.data.modelVersion}.
            </p>
            <div className="search-fields">
              <label>
                Từ ngày
                <input
                  type="date"
                  name="from"
                  required
                  min={firstDate}
                  max={lastDate}
                  defaultValue="2025-01-01"
                />
              </label>
              <label>
                Đến ngày
                <input
                  type="date"
                  name="through"
                  required
                  min={firstDate}
                  max={lastDate}
                  defaultValue="2025-01-31"
                />
              </label>
              <label>
                Địa chi giờ
                <select name="hour">
                  <option value="">Tất cả</option>
                  {branches.map((branch, index) => (
                    <option key={branch} value={index}>
                      {branch}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Giới tính
                <select name="gender">
                  <option value="">Tất cả</option>
                  <option value="MALE">Nam</option>
                  <option value="FEMALE">Nữ</option>
                </select>
              </label>
              <LeapPolicySelect />
            </div>
            <label className="check-label">
              <input
                type="checkbox"
                checked={includeBone}
                onChange={(event) => updateBone(event.target.checked)}
              />
              Kết hợp Cân Xương
            </label>
            {includeBone && (
              <>
                <div className="search-fields">
                  <label>
                    Cân Xương từ (chỉ)
                    <input type="number" min={1} max={99} name="boneMin" />
                  </label>
                  <label>
                    Cân Xương đến (chỉ)
                    <input type="number" min={1} max={99} name="boneMax" />
                  </label>
                </div>
                <p className="chart-note">
                  Cân Xương dùng cùng số tháng khi tính tháng nhuận. Điểm được chuẩn hóa từ khoảng 21–71 chỉ.
                </p>
              </>
            )}
            <details className="optimization-details">
              <summary>Điều kiện bổ sung trên lá số{rows.length > 0 && ' · ' + rows.length}</summary>
              <p>
                Cung đánh dấu bắt buộc phải khớp. Các điều kiện còn lại đóng góp vào mức khớp theo trọng số.
              </p>
              <SheetSearchEditor rules={rules.data} rows={rows} onChange={setRows} mode="ANY" />
              {rows.length > 0 && (
                <div className="search-fields">
                  {rows.map((row) => (
                    <NumericField
                      key={rowKey(row)}
                      label={conditionLabel(row.condition)}
                      value={weights[rowKey(row)] ?? 1}
                      max={100}
                      step={1}
                      onChange={(weight) => setWeights({ ...weights, [rowKey(row)]: weight })}
                    />
                  ))}
                </div>
              )}
            </details>
            {configs.map(({ id, config }) => (
              <details
                key={id}
                className="optimization-details optimization-config"
                open={keysOpen.includes(id)}
                onToggle={(event) => {
                  const open = event.currentTarget.open
                  setKeysOpen((keys) =>
                    open === keys.includes(id)
                      ? keys
                      : open
                        ? [...keys, id]
                        : keys.filter((key) => key !== id),
                  )
                }}
              >
                <summary>
                  {config.name || 'Cấu hình'} · {config.palaces.length} cung · {config.objectives.length} mục
                  tiêu
                </summary>
                <OptimizationSettings
                  config={config}
                  update={(value) => editConfig(id, value)}
                  objectives={metadata.data.objectives}
                  includeBone={includeBone}
                  hasCriteria={rows.some((row) => (weights[rowKey(row)] ?? 1) > 0)}
                />
                <div className="chart-actions">
                  <button
                    type="button"
                    className="secondary-button"
                    disabled={configs.length >= metadata.data.maxConfigs}
                    onClick={() => addConfig(config)}
                  >
                    Nhân bản cấu hình
                  </button>
                  {configs.length > 1 && (
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setConfigs(configs.filter((item) => item.id !== id))}
                    >
                      Bỏ cấu hình
                    </button>
                  )}
                </div>
              </details>
            ))}
            <div className="chart-actions">
              <button
                type="button"
                className="secondary-button"
                disabled={configs.length >= metadata.data.maxConfigs}
                onClick={() => addConfig()}
              >
                Thêm cấu hình
              </button>
              <button type="submit" className="primary-button" disabled={request.isPending}>
                {request.isPending ? 'Đang khảo sát ngày giờ sinh…' : 'Tìm và xếp hạng lá số'}
              </button>
            </div>
            {validation && (
              <p className="error" role="alert">
                {validation}
              </p>
            )}
            {request.error && (
              <p className="error" role="alert">
                {request.error.message}
              </p>
            )}
          </form>
        )}
        {request.data && metadata.data && ready && (
          <OptimizationResults
            key={request.data.result.searchId}
            {...request.data}
            objectives={metadata.data.objectives}
          />
        )}
      </div>
      <Outlet />
    </>
  )
}

export function OptimizedChartScreen() {
  const location = useLocation()
  const data = new URLSearchParams(location.search)
  const date = data.get('date')
  const time = data.get('time')
  const gender = data.get('gender')
  const leapPolicy = data.get('leap')
  const version = data.get('rules')
  const calendar = data.get('calendar')
  const evidence = location.state as CandidateEvidence | null
  const birth: Birth | null =
    date &&
    time &&
    (gender === 'MALE' || gender === 'FEMALE') &&
    (leapPolicy === 'EXCLUDE' || leapPolicy === 'REPEAT_MONTH' || leapPolicy === 'SPLIT_AFTER_15')
      ? { date, time, gender, leapPolicy }
      : null
  const [feedback, setFeedback] = useState('')
  const { charts, saveChart } = useWorkspace()
  const request = useQuery({
    queryKey: ['optimized-chart', birth, version, calendar],
    enabled: !!birth && !!version && !!calendar,
    queryFn: async ({ signal }) => {
      const output = await chartRequest<NatalResult>('natal', birth!, signal)
      if (output.ruleVersion !== version || output.policyVersion !== calendar) {
        throw new Error(
          'Phiên bản an sao hoặc lịch pháp đã thay đổi. Hãy chạy lại truy xuất trước khi mở lá số.',
        )
      }
      if (!output.chart) throw new Error('Không lập được lá số với quy ước tháng nhuận đã chọn.')
      return output
    },
  })
  const result = request.data
  const matchesEvidence =
    evidence &&
    birth &&
    result &&
    evidence.candidate.day.solarDate === birth.date &&
    evidence.candidate.gender === birth.gender &&
    evidence.candidate.hourBranch === result.interval.hourCanChi.branch
  const bone = useQuery({
    queryKey: ['optimized-chart-bone', birth, evidence?.boneVersion, evidence?.candidate.weight],
    enabled: Boolean(matchesEvidence && evidence?.candidate.weight != null),
    queryFn: async ({ signal }) => {
      const output = await calculate<BoneResult>(
        'bone-weight',
        {
          date: birth!.date!,
          time: birth!.time,
          repeatLeapMonth: leapPolicy !== 'EXCLUDE',
        },
        signal,
      )
      if (output.ruleVersion !== evidence?.boneVersion || output.totalChi !== evidence.candidate.weight) {
        throw new Error('Bảng Cân Xương đã thay đổi. Hãy chạy lại truy xuất để đối chiếu cân lượng.')
      }
      return output
    },
  })
  const existing = charts.some(
    (item) =>
      item.ruleVersion === version &&
      item.result.policyVersion === calendar &&
      item.birth.date === date &&
      item.birth.time === time &&
      item.birth.gender === gender &&
      item.birth.leapPolicy === leapPolicy,
  )
  return (
    <section className="natal-page">
      <div className="chart-actions">
        <NavLink className="secondary-button" to={optimizationPath}>
          Về kết quả tối ưu
        </NavLink>
        {result && birth && (
          <button
            type="button"
            className="secondary-button"
            disabled={existing}
            onClick={() =>
              setFeedback(
                saveChart({
                  result,
                  birth,
                  chart: result.chart,
                  ruleVersion: result.ruleVersion,
                  name: '',
                  forecastYear: '',
                })
                  ? 'Đã lưu vào Kho lá số.'
                  : 'Chưa lưu được lá số.',
              )
            }
          >
            {existing ? 'Đã lưu lá số' : 'Lưu lá số'}
          </button>
        )}
      </div>
      {!birth || !version || !calendar ? (
        <p className="error" role="alert">
          Liên kết lá số chưa đủ ngày giờ sinh và phiên bản quy tắc.
        </p>
      ) : null}
      {request.isFetching && <p role="status">Đang lập lá số…</p>}
      {request.error && (
        <p className="error" role="alert">
          {request.error.message}
        </p>
      )}
      {feedback && <p role="status">{feedback}</p>}
      {result && (
        <>
          <p>
            {dateLabel(result.day.solarDate)} · {intervalLabel(result.interval)} · {result.ruleVersion} ·{' '}
            {result.policyVersion}
          </p>
          <div className="chart-frame">
            <Chart result={result} chart={result.chart} />
          </div>
          <ChartLegend />
          {matchesEvidence && evidence && (
            <section className="panel optimization-results">
              <h2>Điểm của ứng viên · {evidence.config.name}</h2>
              <OptimizationBreakdown {...evidence} />
            </section>
          )}
          {bone.data && <BoneWeightTable data={bone.data} />}
          {bone.error && (
            <p role="alert" className="error">
              {bone.error.message}
            </p>
          )}
        </>
      )}
    </section>
  )
}
