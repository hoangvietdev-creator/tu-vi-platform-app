import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router'
import { dateLabel, intervalLabel, lunarLabel } from './api'
import type { LookupResult, SearchInput } from './api'
import { Chart } from './Chart'
import { normalizeName } from './catalog'
import { branches } from './api'
import { palaceNames } from './natal'
import type { Birth, ChartQuery, NatalChart } from './natal'

interface ChartData {
  result: LookupResult; chart: NatalChart | null; ruleVersion: string | null; birth: Birth | null; name: string; forecastYear: string
}
export interface SavedChart extends ChartData {
  id: string; label: string; savedAt: string; birth: Birth; chart: NatalChart; ruleVersion: string; consentAt?: string; shortlisted?: boolean
}
export type CalendarFilters = Omit<SearchInput, 'after' | 'limit'>
interface SavedSearch { id: string; savedAt: string; filters: CalendarFilters }
interface SavedNatalSearch { id: string; savedAt: string; filters: ChartQuery }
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
    try { return readCollection<T>(key) } catch { return [] }
  })
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) {
        try { setItems(readCollection<T>(key)) } catch { setItems([]) }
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
    } catch { return false }
  }

  return { items, update }
}

interface Workspace {
  charts: SavedChart[]
  history: SavedSearch[]
  natalHistory: SavedNatalSearch[]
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
  const history = useCollection<SavedSearch>(searchKey)
  const natalHistory = useCollection<SavedNatalSearch>(chartSearchKey)

  function saveChart(value: ChartData, existingId?: string) {
    const { birth, chart, ruleVersion } = value
    if (!birth || !chart || !ruleVersion) return false
    const label = value.name || dateLabel(value.result.day.solarDate)
    return charts.update(items => {
      const record = { ...value, birth, chart, ruleVersion, label,
        id: existingId ?? crypto.randomUUID(), savedAt: new Date().toISOString() }
      if (!existingId) return [...items, record]
      if (!items.some(item => item.id === existingId)) throw new Error('Lá số đã bị xóa.')
      return items.map(item => item.id === existingId ? record : item)
    })
  }

  function saveSearch(filters: CalendarFilters) {
    return history.update(items => [{ id: crypto.randomUUID(), savedAt: new Date().toISOString(), filters },
      ...items.filter(item => JSON.stringify(item.filters) !== JSON.stringify(filters))].slice(0, 100))
  }

  function saveNatalSearch(filters: ChartQuery) {
    return natalHistory.update(items => [{ id: crypto.randomUUID(), savedAt: new Date().toISOString(), filters },
      ...items.filter(item => JSON.stringify(item.filters) !== JSON.stringify(filters))].slice(0, 100))
  }

  return <WorkspaceContext.Provider value={{ natalHistory: natalHistory.items, saveNatalSearch,
    removeNatalSearch: id => natalHistory.update(items => items.filter(item => item.id !== id)), charts: charts.items, history: history.items,
    saveChart, changeCharts: charts.update, saveSearch,
    removeSearch: id => history.update(items => items.filter(item => item.id !== id)) }}>{children}</WorkspaceContext.Provider>
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) throw new Error('Workspace provider missing')
  return workspace
}

function triggerDownload(name: string, href: string) {
  const link = document.createElement('a')
  link.href = href
  link.download = name
  link.click()
}

function downloadBlob(name: string, blob: Blob) {
  const href = URL.createObjectURL(blob)
  triggerDownload(name, href)
  window.setTimeout(() => URL.revokeObjectURL(href), 1000)
}

export function downloadFile(name: string, contents: string, type: string) {
  downloadBlob(name, new Blob([contents], { type }))
}

export function downloadJson(name: string, payload: unknown) {
  downloadFile(name, JSON.stringify(payload, null, 2) + '\n', 'application/json;charset=utf-8')
}

export function csvRow(fields: readonly unknown[]) {
  return fields.map(value => {
    const text = String(value ?? '')
    const escaped = /^[\s]*[=+@-]|^[\r\n\t]/u.test(text) ? "'" + text : text
    return '"' + escaped.replaceAll('"', '""') + '"'
  }).join(',')
}

export function LibraryScreen() {
  const { charts, changeCharts } = useWorkspace()
  const [filter, setFilter] = useState('')
  const [selected, select] = useState<string | null>(null)
  const [feedback, setFeedback] = useState('')
  const chart = charts.find(item => item.id === selected)
  const items = charts.filter(item => normalizeName(item.label).includes(normalizeName(filter)))
  function change(update: (items: SavedChart[]) => SavedChart[], success: string) {
    setFeedback(changeCharts(update) ? success : 'Không cập nhật được dữ liệu trình duyệt.')
  }
  return <>
    <div className="page-heading"><h1>Kho lá số</h1><p>Lá số đã lưu riêng trên trình duyệt này, kèm phiên bản quy tắc tại lúc lập.</p></div>
    <section className="panel search-panel">
      <label className="catalog-search">Tìm lá số<input type="search" value={filter} onChange={event => setFilter(event.target.value)}/></label>
      {items.length ? <div className="table-scroll"><table>
        <thead><tr><th>Tên</th><th>Ngày sinh</th><th>Bộ quy tắc</th><th>Thao tác</th></tr></thead>
        <tbody>{items.map(item => <tr key={item.id}><th scope="row">{item.label}</th>
          <td>{dateLabel(item.result.day.solarDate)}</td><td>{item.ruleVersion}</td><td>
            <button type="button" className="secondary-button" onClick={() => select(item.id)}>Xem</button>{' '}
            <button type="button" className="secondary-button" onClick={() => {
              const label = window.prompt('Nhập tên lá số', item.label)?.trim().slice(0, 80)
              if (label) change(all => all.map(entry => entry.id === item.id ? { ...entry, label } : entry), 'Đã đổi tên.')
            }}>Đổi tên</button>{' '}
            <button type="button" className="secondary-button" onClick={() => change(all => [...all, { ...item,
              id: crypto.randomUUID(), label: item.label + ' (bản sao)', consentAt: undefined, shortlisted: false, savedAt: new Date().toISOString() }], 'Đã sao chép.')}>Sao chép</button>{' '}
            <button type="button" className="secondary-button" onClick={() => {
              if (window.confirm(`Xóa lá số “${item.label}” khỏi trình duyệt?`)) {
                change(all => all.filter(entry => entry.id !== item.id), 'Đã xóa.')
              }
            }}>Xóa</button>
          </td></tr>)}</tbody>
      </table></div> : <p>{charts.length ? 'Không tìm thấy lá số phù hợp.' : 'Chưa có lá số đã lưu.'}</p>}
      {feedback && <p role="status">{feedback}</p>}
    </section>
    {chart && <section className="chart-frame">
      <h2>{chart.label}</h2>
      <div className="chart-actions">
        <NavLink className="secondary-button" to="/" state={{ birth: chart.birth, name: chart.name, forecastYear: chart.forecastYear, id: chart.id }}>Chỉnh sửa</NavLink>
        <NavLink className="secondary-button" to="/so-sanh" state={{ selected: chart.id }}>So sánh</NavLink>
        <NavLink className="secondary-button" to="/danh-gia" state={{ birth: chart.birth }}>Đánh giá</NavLink>
        <button className="secondary-button" type="button" onClick={() => downloadJson('tuvi-la-so.json', chart)}>Xuất JSON</button>
      </div>
      <Chart result={chart.result} chart={chart.chart} name={chart.name} forecastYear={chart.forecastYear}/>
    </section>}
  </>
}

export function ComparisonScreen() {
  const { charts } = useWorkspace()
  const initial = (useLocation().state as { selected?: string } | null)?.selected
  const [selected, select] = useState<string[]>(initial ? [initial] : [])
  const chosen = charts.filter(chart => selected.includes(chart.id))
  return <>
    <div className="page-heading"><h1>So sánh lá số</h1><p>Chọn từ hai đến bốn lá số đã lưu.</p></div>
    <section className="panel search-panel">
      {charts.length === 0 && <p>Chưa có lá số đã lưu. <NavLink to="/">Lập lá số</NavLink></p>}
      {charts.map(chart => <label className="comparison-option" key={chart.id}>
        <input type="checkbox" checked={selected.includes(chart.id)} disabled={selected.length >= 4 && !selected.includes(chart.id)}
          onChange={event => select(event.target.checked ? [...selected, chart.id] : selected.filter(id => id !== chart.id))}/>
        {chart.label} · {dateLabel(chart.result.day.solarDate)}
      </label>)}
      {chosen.length >= 2 && <div className="table-scroll"><table>
        <thead><tr><th>Thuộc tính</th>{chosen.map(chart => <th key={chart.id}>{chart.label}</th>)}</tr></thead>
        <tbody>{[
          ['Ngày sinh', (chart: SavedChart) => dateLabel(chart.result.day.solarDate)],
          ['Giờ sinh', (chart: SavedChart) => chart.result.interval ? intervalLabel(chart.result.interval) : ''],
          ['Mệnh', (chart: SavedChart) => branches[chart.chart.lifeBranch]],
          ['Thân', (chart: SavedChart) => branches[chart.chart.bodyBranch]],
          ['Bản mệnh', (chart: SavedChart) => chart.chart.napAm],
          ['Cục', (chart: SavedChart) => chart.chart.bureauName],
          ['Bộ quy tắc', (chart: SavedChart) => chart.ruleVersion],
        ].map(([label, format]) => <tr key={String(label)}><th scope="row">{String(label)}</th>
          {chosen.map(chart => <td key={chart.id}>{typeof format === 'function' ? format(chart) : ''}</td>)}</tr>)}</tbody>
      </table></div>}
    </section>
    {chosen.length >= 2 && <div className="comparison-grid">{chosen.map(chart => <section className="chart-frame" key={chart.id}>
      <h2>{chart.label}</h2><Chart result={chart.result} chart={chart.chart} name={chart.name} forecastYear={chart.forecastYear}/>
    </section>)}</div>}
  </>
}

export function HistoryScreen() {
  const { history, natalHistory, removeSearch, removeNatalSearch } = useWorkspace()
  const [feedback, setFeedback] = useState('')
  return <>
    <div className="page-heading"><h1>Lịch sử truy xuất</h1><p>Các truy vấn đã lưu trên trình duyệt này.</p></div>
    <section className="panel search-panel">
      <h2>Truy xuất lịch</h2>
      {history.length === 0 ? <p>Chưa có truy vấn lịch đã lưu.</p> : <ul className="saved-searches">
        {history.map(item => <li key={item.id}>{dateLabel(item.filters.from)} – {dateLabel(item.filters.through)}{' '}
          <NavLink className="secondary-button" to="/truy-xuat" state={{ filters: item.filters }}>Mở lại</NavLink>{' '}
          <button type="button" className="secondary-button" onClick={() => setFeedback(removeSearch(item.id) ? 'Đã xóa.' : 'Không xóa được.')}>Xóa</button></li>)}
      </ul>}
      <h2>Truy xuất lá số và Cân Xương</h2>
      {natalHistory.length === 0 ? <p>Chưa có truy vấn lá số đã lưu.</p> : <ul className="saved-searches">
        {natalHistory.map(item => <li key={item.id}>{dateLabel(item.filters.from)} – {dateLabel(item.filters.through)}{' '}
          <NavLink className="secondary-button" to="/truy-xuat-la-so" state={{ chartFilters: item.filters }}>Mở lại lá số</NavLink>{' '}
          <button type="button" className="secondary-button" onClick={() => setFeedback(removeNatalSearch(item.id) ? 'Đã xóa.' : 'Không xóa được.')}>Xóa</button></li>)}
      </ul>}
      {feedback && <p role="status">{feedback}</p>}
    </section>
  </>
}

export function ExportScreen() {
  const { charts } = useWorkspace()
  const [id, setId] = useState('')
  const chart = charts.find(entry => entry.id === id)
  const frame = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const rows = chart ? [['Tên', 'Ngày dương', 'Ngày âm', 'Cung', 'Địa chi', 'Tinh diệu', 'Trạng thái', 'Bộ quy tắc'],
    ...chart.chart.palaces.flatMap(palace => palace.stars.map(star => [
      chart.label, chart.result.day.solarDate, lunarLabel(chart.result.day.lunarDate),
      palaceNames[palace.palaceIndex] ?? '', branches[palace.branch] ?? '', star.name, star.dignity ?? '', chart.ruleVersion,
    ]))] : []

  async function exportFormatted(format: 'png' | 'svg' | 'xlsx') {
    const node = frame.current
    if (!chart || !node) return
    setError('')
    setBusy(true)
    try {
      if (format === 'xlsx') {
        const { default: writeXlsx } = await import('write-excel-file/universal-single-thread')
        downloadBlob('tuvi-la-so.xlsx', await writeXlsx(rows).toBlob())
      } else {
        const { toPng, toSvg } = await import('html-to-image')
        const makeImage = format === 'png' ? toPng : toSvg
        triggerDownload(`tuvi-la-so.${format}`, await makeImage(node, { skipFonts: true, pixelRatio: 2 }))
      }
    } catch {
      setError('Không tạo được tệp xuất trên trình duyệt này.')
    } finally {
      setBusy(false)
    }
  }
  return <>
    <div className="page-heading"><h1>In &amp; xuất dữ liệu</h1><p>Chọn lá số đã lưu để tải dữ liệu hoặc in theo giao diện hiện tại.</p></div>
    <section className="panel search-panel">
      <label>Lá số<select value={id} onChange={event => setId(event.target.value)}>
        <option value="">Chọn lá số</option>{charts.map(entry => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
      </select></label>
      <div className="chart-actions">
        <button type="button" className="secondary-button" disabled={!chart} onClick={() => window.print()}>In / Lưu PDF</button>
        <button type="button" className="secondary-button" disabled={!chart} onClick={() => downloadJson('tuvi-la-so.json', chart)}>Xuất JSON</button>
        <button type="button" className="secondary-button" disabled={!chart} onClick={() =>
          downloadFile('tuvi-la-so.csv', '\uFEFF' + rows.map(csvRow).join('\r\n') + '\r\n', 'text/csv;charset=utf-8')}>Xuất CSV</button>
        {(['png', 'svg', 'xlsx'] as const).map(format => <button key={format} type="button" className="secondary-button"
          disabled={!chart || busy} onClick={() => void exportFormatted(format)}>Xuất {format.toUpperCase()}</button>)}
      </div>
    </section>
    {error && <p className="error" role="alert">{error}</p>}
    {chart && <div className="chart-frame" ref={frame} aria-busy={busy}><Chart result={chart.result} chart={chart.chart} name={chart.name} forecastYear={chart.forecastYear}/></div>}
  </>
}
