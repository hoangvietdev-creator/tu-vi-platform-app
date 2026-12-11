import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { dateLabel, intervalLabel } from './api'
import type { LookupResult, SearchInput } from './api'
import { Chart } from './Chart'
import { normalizeName } from './catalog'
import { branches } from './api'
import type { Birth, ChartQuery, NatalChart } from './natal'

interface ChartData {
  result: LookupResult
  chart: NatalChart | null
  ruleVersion: string | null
  birth: Birth | null
  name: string
  forecastYear: string
  note?: string
}
export interface SavedChart extends ChartData {
  id: string
  label: string
  savedAt: string
  birth: Birth
  chart: NatalChart
  ruleVersion: string
  consentAt?: string
  shortlisted?: boolean
}
export type CalendarFilters = Omit<SearchInput, 'after' | 'limit'>
interface SavedSearch {
  id: string
  savedAt: string
  filters: CalendarFilters
}
interface SavedNatalSearch {
  id: string
  savedAt: string
  filters: ChartQuery
}
interface ChartVisit {
  id: string
  date: string
  birth: Birth
  name: string
  forecastYear: string
}
const chartHistoryKey = 'tuvi.chart-history.v1'
const chartSearchKey = 'tuvi.local-natal-searches.v1'
const chartKey = 'tuvi.local-charts.v1'
const searchKey = 'tuvi.local-searches.v1'

function readCollection<T>(key: string): T[] {
  const raw = localStorage.getItem(key)
  if (raw === null) return []
  const value: unknown = JSON.parse(raw)
  if (!Array.isArray(value)) throw new Error('Dữ liệu lưu trên trình duyệt không hợp lệ.')
  return value as T[]
}

function useCollection<T>(key: string) {
  const [items, setItems] = useState<T[]>(() => {
    try {
      return readCollection<T>(key)
    } catch {
      return []
    }
  })
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) {
        try {
          setItems(readCollection<T>(key))
        } catch {
          setItems([])
        }
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key])

  function update(updateItems: (items: T[]) => T[]) {
    try {
      const next = updateItems(readCollection<T>(key))
      localStorage.setItem(key, JSON.stringify(next))
      setItems(next)
      return true
    } catch {
      return false
    }
  }

  return { items, update }
}

interface Workspace {
  charts: SavedChart[]
  history: SavedSearch[]
  natalHistory: SavedNatalSearch[]
  chartHistory: ChartVisit[]
  rememberChart: (value: Omit<ChartVisit, 'id'>) => boolean
  removeChartVisit: (id: string) => boolean
  saveChart: (value: ChartData, existingId?: string) => boolean
  changeCharts: (update: (items: SavedChart[]) => SavedChart[]) => boolean
  saveSearch: (value: CalendarFilters) => boolean
  removeSearch: (id: string) => boolean
  saveNatalSearch: (value: ChartQuery) => boolean
  removeNatalSearch: (id: string) => boolean
}

const WorkspaceContext = createContext<Workspace | null>(null)

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const charts = useCollection<SavedChart>(chartKey)
  const chartHistory = useCollection<ChartVisit>(chartHistoryKey)
  const history = useCollection<SavedSearch>(searchKey)
  const natalHistory = useCollection<SavedNatalSearch>(chartSearchKey)

  function saveChart(value: ChartData, existingId?: string) {
    const { birth, chart, ruleVersion } = value
    if (!birth || !chart || !ruleVersion) return false
    const label = value.name || dateLabel(value.result.day.solarDate)
    return charts.update((items) => {
      const record = {
        ...value,
        birth,
        chart,
        ruleVersion,
        label,
        id: existingId ?? crypto.randomUUID(),
        savedAt: new Date().toISOString(),
      }
      if (!existingId) return [...items, record]
      if (!items.some((item) => item.id === existingId)) throw new Error('Lá số đã bị xóa.')
      return items.map((item) => (item.id === existingId ? record : item))
    })
  }

  function saveSearch(filters: CalendarFilters) {
    return history.update((items) =>
      [
        { id: crypto.randomUUID(), savedAt: new Date().toISOString(), filters },
        ...items.filter((item) => JSON.stringify(item.filters) !== JSON.stringify(filters)),
      ].slice(0, 100),
    )
  }

  function saveNatalSearch(filters: ChartQuery) {
    return natalHistory.update((items) =>
      [
        { id: crypto.randomUUID(), savedAt: new Date().toISOString(), filters },
        ...items.filter((item) => JSON.stringify(item.filters) !== JSON.stringify(filters)),
      ].slice(0, 100),
    )
  }

  function rememberChart(value: Omit<ChartVisit, 'id'>) {
    return chartHistory.update((items) =>
      [
        { ...value, id: crypto.randomUUID() },
        ...items.filter(
          (item) => item.name !== value.name || JSON.stringify(item.birth) !== JSON.stringify(value.birth),
        ),
      ].slice(0, 100),
    )
  }

  return (
    <WorkspaceContext.Provider
      value={{
        chartHistory: chartHistory.items,
        rememberChart,
        removeChartVisit: (id) => chartHistory.update((items) => items.filter((item) => item.id !== id)),
        natalHistory: natalHistory.items,
        saveNatalSearch,
        removeNatalSearch: (id) => natalHistory.update((items) => items.filter((item) => item.id !== id)),
        charts: charts.items,
        history: history.items,
        saveChart,
        changeCharts: charts.update,
        saveSearch,
        removeSearch: (id) => history.update((items) => items.filter((item) => item.id !== id)),
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  )
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) throw new Error('Workspace provider missing')
  return workspace
}

export function LibraryScreen() {
  const { charts, changeCharts } = useWorkspace()
  const [filter, setFilter] = useState('')
  const [selected, select] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const chart = charts.find((item) => item.id === selected)
  const items = charts.filter((item) => normalizeName(item.label).includes(normalizeName(filter)))
  function change(update: (items: SavedChart[]) => SavedChart[], success: string) {
    setFeedback(changeCharts(update) ? success : 'Không cập nhật được dữ liệu trình duyệt.')
  }
  return (
    <>
      <section className="panel search-panel">
        <label className="catalog-search">
          Tìm lá số
          <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} />
        </label>
        {items.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Ngày sinh</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">{item.label}</th>
                    <td>{dateLabel(item.result.day.solarDate)}</td>
                    <td>
                      <button type="button" className="secondary-button" onClick={() => select(item.id)}>
                        Xem
                      </button>{' '}
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          const label = window.prompt('Nhập tên lá số', item.label)?.trim().slice(0, 80)
                          if (label)
                            change(
                              (all) =>
                                all.map((entry) => (entry.id === item.id ? { ...entry, label } : entry)),
                              'Đã đổi tên.',
                            )
                        }}
                      >
                        Đổi tên
                      </button>{' '}
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                          change(
                            (all) => [
                              ...all,
                              {
                                ...item,
                                id: crypto.randomUUID(),
                                label: item.label + ' (bản sao)',
                                consentAt: undefined,
                                shortlisted: false,
                                savedAt: new Date().toISOString(),
                              },
                            ],
                            'Đã sao chép.',
                          )
                        }
                      >
                        Sao chép
                      </button>{' '}
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => {
                          if (window.confirm(`Xóa lá số “${item.label}” khỏi trình duyệt?`)) {
                            change((all) => all.filter((entry) => entry.id !== item.id), 'Đã xóa.')
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>{charts.length ? 'Không tìm thấy lá số phù hợp.' : 'Chưa có lá số đã lưu.'}</p>
        )}
        {feedback && <p role="status">{feedback}</p>}
      </section>
      {chart && (
        <section className="chart-frame">
          <h2>{chart.label}</h2>
          <div className="chart-actions">
            <NavLink
              className="secondary-button"
              to="/"
              state={{
                birth: chart.birth,
                name: chart.name,
                forecastYear: chart.forecastYear,
                id: chart.id,
                note: chart.note,
              }}
            >
              Chỉnh sửa
            </NavLink>
            <NavLink className="secondary-button" to="/so-sanh" state={{ selected: chart.id }}>
              So sánh
            </NavLink>
            <NavLink className="secondary-button" to="/danh-gia" state={{ birth: chart.birth }}>
              Đánh giá
            </NavLink>
            <NavLink className="secondary-button" to="/xuat-du-lieu" state={{ id: chart.id }}>
              In PDF
            </NavLink>
          </div>
          <Chart
            result={chart.result}
            chart={chart.chart}
            name={chart.name}
            forecastYear={chart.forecastYear}
          />
          {chart.note && (
            <section className="saved-chart-note">
              <h3>Ghi chú lá số</h3>
              <p>{chart.note}</p>
            </section>
          )}
        </section>
      )}
    </>
  )
}

export function ComparisonScreen() {
  const { charts } = useWorkspace()
  const initial = (useLocation().state as { selected?: string } | null)?.selected
  const [selected, select] = useState<string[]>(initial ? [initial] : [])
  const chosen = charts.filter((chart) => selected.includes(chart.id))
  return (
    <>
      <section className="panel search-panel">
        {charts.length === 0 && (
          <p>
            Chưa có lá số đã lưu. <NavLink to="/">Lập lá số</NavLink>
          </p>
        )}
        {charts.map((chart) => (
          <label className="comparison-option" key={chart.id}>
            <input
              type="checkbox"
              checked={selected.includes(chart.id)}
              disabled={selected.length >= 4 && !selected.includes(chart.id)}
              onChange={(event) =>
                select(
                  event.target.checked ? [...selected, chart.id] : selected.filter((id) => id !== chart.id),
                )
              }
            />
            {chart.label} · {dateLabel(chart.result.day.solarDate)}
          </label>
        ))}
        {chosen.length >= 2 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Thuộc tính</th>
                  {chosen.map((chart) => (
                    <th key={chart.id}>{chart.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ['Ngày sinh', (chart: SavedChart) => dateLabel(chart.result.day.solarDate)],
                  [
                    'Giờ sinh',
                    (chart: SavedChart) =>
                      chart.result.interval ? intervalLabel(chart.result.interval) : '',
                  ],
                  ['Mệnh', (chart: SavedChart) => branches[chart.chart.lifeBranch]],
                  ['Thân', (chart: SavedChart) => branches[chart.chart.bodyBranch]],
                  ['Bản mệnh', (chart: SavedChart) => chart.chart.napAm],
                  ['Cục', (chart: SavedChart) => chart.chart.bureauName],
                ].map(([label, format]) => (
                  <tr key={String(label)}>
                    <th scope="row">{String(label)}</th>
                    {chosen.map((chart) => (
                      <td key={chart.id}>{typeof format === 'function' ? format(chart) : ''}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {chosen.length >= 2 && (
        <div className="comparison-grid">
          {chosen.map((chart) => (
            <section className="chart-frame" key={chart.id}>
              <h2>{chart.label}</h2>
              <Chart
                result={chart.result}
                chart={chart.chart}
                name={chart.name}
                forecastYear={chart.forecastYear}
              />
            </section>
          ))}
        </div>
      )}
    </>
  )
}

export function HistoryScreen({ chartsOnly = false }: { chartsOnly?: boolean }) {
  const { history, natalHistory, chartHistory, removeSearch, removeNatalSearch, removeChartVisit } =
    useWorkspace()
  const [feedback, setFeedback] = useState('')
  return (
    <>
      {!chartsOnly ? (
        <div className="search-history-grid">
          <section className="panel search-panel">
            <h2>Truy xuất lịch</h2>
            {history.length === 0 ? (
              <p>Chưa có truy vấn lịch đã lưu.</p>
            ) : (
              <ul className="saved-searches">
                {history.map((item) => (
                  <li key={item.id}>
                    {dateLabel(item.filters.from)} – {dateLabel(item.filters.through)}{' '}
                    <NavLink className="secondary-button" to="/truy-xuat" state={{ filters: item.filters }}>
                      Mở lại
                    </NavLink>{' '}
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setFeedback(removeSearch(item.id) ? 'Đã xóa.' : 'Không xóa được.')}
                    >
                      Xóa
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel search-panel">
            <h2>Truy xuất lá số và Cân Xương</h2>
            {natalHistory.length === 0 ? (
              <p>Chưa có truy vấn lá số đã lưu.</p>
            ) : (
              <ul className="saved-searches">
                {natalHistory.map((item) => (
                  <li key={item.id}>
                    {dateLabel(item.filters.from)} – {dateLabel(item.filters.through)}{' '}
                    <NavLink
                      className="secondary-button"
                      to="/truy-xuat-la-so"
                      state={{ chartFilters: item.filters }}
                    >
                      Mở lại lá số
                    </NavLink>{' '}
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setFeedback(removeNatalSearch(item.id) ? 'Đã xóa.' : 'Không xóa được.')}
                    >
                      Xóa
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : (
        <section className="panel search-panel">
          <p>Lá số đã lập gần đây trên trình duyệt này.</p>
          {chartHistory.length === 0 ? (
            <p>Chưa có lá số trong lịch sử.</p>
          ) : (
            <ul className="saved-searches">
              {chartHistory.map((item) => (
                <li key={item.id}>
                  {item.name || 'Lá số'} · {dateLabel(item.date)}{' '}
                  <NavLink
                    className="secondary-button"
                    to="/"
                    state={{
                      birth: item.birth,
                      name: item.name,
                      forecastYear: item.forecastYear,
                      open: true,
                    }}
                  >
                    Mở lại
                  </NavLink>{' '}
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setFeedback(removeChartVisit(item.id) ? 'Đã xóa.' : 'Không xóa được.')}
                  >
                    Xóa
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {feedback && <p role="status">{feedback}</p>}
    </>
  )
}

export function ExportScreen() {
  const { charts } = useWorkspace()
  const state = useLocation().state as { id?: string } | null
  const [id, setId] = useState(state?.id ?? '')
  const chart = charts.find((entry) => entry.id === id)
  return (
    <>
      <div className="page-heading">
        <h1>In PDF lá số</h1>
        <p>Trong hộp thoại in, chọn Lưu dưới dạng PDF.</p>
      </div>
      <section className="panel search-panel">
        <label>
          Lá số
          <select value={id} onChange={(event) => setId(event.target.value)}>
            <option value="">Chọn lá số</option>
            {charts.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>
        <div className="chart-actions">
          <button type="button" className="secondary-button" disabled={!chart} onClick={() => window.print()}>
            In PDF
          </button>
        </div>
      </section>
      {chart && (
        <div className="chart-frame">
          <Chart
            result={chart.result}
            chart={chart.chart}
            name={chart.name}
            forecastYear={chart.forecastYear}
          />
        </div>
      )}
    </>
  )
}
