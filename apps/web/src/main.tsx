import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router'
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarSearchScreen } from './search'
import { LeapPolicySelect, readLeapPolicy } from './LeapPolicy'
import { Chart, ChartLegend } from './Chart'
import { Compass, Icon } from './icons'
import { normalizeName, starGroups } from './catalog'
import { calendarRequest, firstDate, lastDate } from './api'
import type { LookupResult } from './api'
import { chartRequest } from './natal'
import type { Birth, Gender, NatalResult } from './natal'
import { CandidatesScreen } from './Candidates'
import { FortuneScreen } from './Fortune'
import { BaziScreen, BoneWeightScreen } from './Calculations'
import { ChartSearchScreen, ScoringScreen } from './NatalAnalysisScreens'
import { ChatScreen } from './Chat'
import { NatalInsights } from './NatalInsights'
import { AnnualCatalog, HouseAgeScreen, ReferenceTables } from './Annual'
import { LibraryScreen, ComparisonScreen, ExportScreen, HistoryScreen, WorkspaceProvider, useWorkspace } from './workspace'
import '@tuvi/theme-system/themes.css'
import './style.css'
import './atelier.css'
import './refinements.css'

const themes = [
  ['jade-gold', 'Mộc · Thanh Long'], ['black-vermilion', 'Hỏa · Phượng Hoàng'],
  ['porcelain-blue', 'Thủy · Huyền Vũ'], ['ink-wash', 'Kim · Bạch Hổ'], ['antique-paper', 'Thổ · Kỳ Lân'],
]

const defaultPalaceHeight = 175
const minPalaceHeight = 120
const maxPalaceHeight = 420
type ChartDraft = { birth?: Birth; name?: string; forecastYear?: string; id?: string; note?: string }

interface NavPage { label: string; icon: string; url?: string }
const navigation: { label: string; pages: NavPage[] }[] = [
  { label: 'QUẢN LÝ LÁ SỐ', pages: [
    { label: 'Lập lá số', icon: 'chart', url: '/' },
    { label: 'Kho lá số', icon: 'archive', url: '/kho-la-so' },
    { label: 'So sánh lá số', icon: 'compare', url: '/so-sanh' },
  ] },
  { label: 'TRUY XUẤT & TÌM KIẾM', pages: [
    { label: 'Truy xuất ngược', icon: 'search', url: '/truy-xuat-la-so' },
    { label: 'Tra cứu lịch', icon: 'clock', url: '/truy-xuat' },
    { label: 'Tìm kiếm ứng viên', icon: 'person', url: '/ung-vien' },
    { label: 'Ứng viên đã lưu', icon: 'stars', url: '/ung-vien-da-luu' },
    { label: 'Lịch sử truy xuất', icon: 'clock', url: '/lich-su' },
    { label: 'Lịch sử lá số', icon: 'clock', url: '/lich-su-la-so' },
    { label: 'Tin nhắn ứng viên', icon: 'person', url: '/tin-nhan' },
  ] },
  { label: 'TÍNH TOÁN', pages: [
    { label: 'Bát Tự', icon: 'diamond', url: '/bat-tu' },
    { label: 'Cân Xương', icon: 'scales', url: '/can-xuong' },
    { label: 'Sao lưu & vận hạn', icon: 'stars', url: '/van-han' },
    { label: 'Đánh giá lá số', icon: 'diamond', url: '/danh-gia' },
    { label: 'Tuổi làm nhà', icon: 'diamond', url: '/tuoi-lam-nha' },
  ] },
  { label: 'TRI THỨC', pages: [
    { label: 'Danh mục tinh diệu', icon: 'stars', url: '/tinh-dieu' },
    { label: 'Nguồn tham khảo', icon: 'book', url: '/nguon' },
  ] },
]

function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'jade-gold')
  const [showMenu, setShowMenu] = useState(false)
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem('tuvi-luminance') === 'night' } catch { return false }
  })
  document.documentElement.dataset.luminance = night ? 'night' : 'day'

  function toggleNight() {
    setNight(!night)
    try { localStorage.setItem('tuvi-luminance', night ? 'day' : 'night') } catch { /* Preference still applies */ }
  }
  const themeName = themes.find(([id]) => id === theme)?.[1]

  function selectTheme(value: string) {
    document.documentElement.dataset.theme = value
    setTheme(value)
    try { localStorage.setItem('tuvi-theme', value) } catch { /* theme still applies */ }
  }

  const themeSelect = <select value={theme} onChange={event => selectTheme(event.target.value)} aria-label="Giao diện">
    {themes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
  </select>

  function navItem(page: NavPage) {
    const label = <><Icon name={page.icon} size={14}/><span>{page.label}</span></>
    return page.url
      ? <NavLink end key={page.label} to={page.url} onClick={() => setShowMenu(false)}>{label}</NavLink>
      : <span key={page.label} className="unavailable-nav" aria-disabled="true" title="Chưa hỗ trợ">{label}</span>
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-row">
        <NavLink to="/" className="brand" aria-label="Trang lập lá số TuVi Engine 5.0">
          <Compass size={22}/><span><strong>TuVi Engine 5.0</strong><small>Tam Hợp Phái</small></span>
        </NavLink>
      </div>
      <button type="button" className="mobile-menu" aria-expanded={showMenu} aria-controls="main-navigation"
        onClick={() => setShowMenu(!showMenu)}>Điều hướng</button>
      <nav id="main-navigation" className={showMenu ? 'menu-open' : undefined} aria-label="Điều hướng chính">
        {navigation.map(({ label, pages }) => <div className="nav-group" key={label}>
          <h2>{label}</h2>
          {pages.map(navItem)}
        </div>)}
        <div className="nav-group">
          <h2>HỆ THỐNG</h2>
          {navItem({ label: 'In PDF', icon: 'archive', url: '/xuat-du-lieu' })}
        </div>
      </nav>
    </aside>
    <div className="workspace">
      <div className="appearance-bar">
        <button className="appearance-switch" type="button" aria-label="Chế độ đêm" aria-pressed={night} onClick={toggleNight}>
          <span aria-hidden="true">{night ? '☾' : '☼'}</span>{night ? 'Đêm' : 'Ngày'}</button>
        {themeSelect}
      </div>
      <main>
        <Routes>
          <Route path="/" element={<LookupRoute themeName={themeName}/>}/>
          <Route path="/truy-xuat-la-so" element={<ChartSearchScreen/>}/>
          <Route path="/van-han" element={<FortuneScreen/>}/>
          <Route path="/bat-tu" element={<BaziScreen/>}/>
          <Route path="/can-xuong" element={<BoneWeightScreen/>}/>
          <Route path="/danh-gia" element={<ScoringScreen/>}/>
          <Route path="/kho-la-so" element={<LibraryScreen/>}/>
          <Route path="/so-sanh" element={<ComparisonScreen/>}/>
          <Route path="/ung-vien" element={<CandidatesScreen key="rank"/>}/>
          <Route path="/ung-vien-da-luu" element={<CandidatesScreen shortlist key="shortlist"/>}/>
          <Route path="/lich-su" element={<HistoryScreen/>}/>
          <Route path="/xuat-du-lieu" element={<ExportScreen/>}/>
          <Route path="/lich-su-la-so" element={<HistoryScreen chartsOnly key="chart-history"/>}/>
          <Route path="/tin-nhan" element={<ChatScreen/>}/>
          <Route path="/tuoi-lam-nha" element={<HouseAgeScreen/>}/>
          <Route path="/truy-xuat" element={<CalendarSearchScreen/>}/>
          <Route path="/tinh-dieu" element={<StarCatalog/>}/>
          <Route path="/nguon" element={<Sources/>}/>
          <Route path="*" element={<><h1>Trang không tồn tại</h1><NavLink to="/">Về trang lập lá số</NavLink></>}/>
        </Routes>
      </main>
    </div>
  </div>
}

function LookupRoute({ themeName }: { themeName?: string }) {
  const location = useLocation()
  const restore = location.state as ChartDraft | null
  return <LookupScreen key={location.key} themeName={themeName} restore={restore}/>
}

function LookupScreen({ themeName, restore }: {
  themeName?: string
  restore: ChartDraft | null
}) {
  const { saveChart, rememberChart } = useWorkspace()
  const [mode, setMode] = useState<'solar' | 'lunar'>(restore?.birth?.lunarDate ? 'lunar' : 'solar')
  const [date, setDate] = useState(restore?.birth?.date ?? '')
  const [lunar, setLunar] = useState(restore?.birth?.lunarDate ?? { year: 0, month: 0, day: 0, leap: false })
  const [saved, setSaved] = useState('')
  const [note, setNote] = useState(restore?.note ?? '')
  const [palaceHeight, setPalaceHeight] = useState(defaultPalaceHeight)
  const chartFrame = useRef<HTMLDivElement>(null)
  const dragStart = useRef<{ y: number; height: number } | null>(null)
  const lookup = useMutation({
    mutationFn: async ({ endpoint, body, birth, name, forecastYear }: {
      endpoint: 'lookup' | 'solar'; body: object; birth: Birth | null; name: string; forecastYear: string
    }) => {
      if (birth) {
        const result = await chartRequest<NatalResult>('natal', birth)
        return { result, chart: result.chart, ruleVersion: result.ruleVersion, birth, name, forecastYear }
      }
      const result = await calendarRequest<LookupResult>(endpoint, body)
      return { result, chart: null, ruleVersion: null, birth, name, forecastYear }
    },
    onSuccess: output => {
      if (output.chart && output.birth) {
        rememberChart({ date: output.result.day.solarDate, birth: output.birth, name: output.name, forecastYear: output.forecastYear })
      }
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaved('')
    const data = new FormData(event.currentTarget)
    const read = (key: string) => String(data.get(key) ?? '').trim()
    const time = read('time')
    const selected = read('gender')
    const gender = selected === 'MALE' || selected === 'FEMALE' ? selected as Gender : null
    const input = mode === 'solar' ? { date } : { lunarDate: lunar }
    const birth = time && gender ? { ...input, time, gender, leapPolicy: readLeapPolicy(data) } : null
    lookup.mutate({ endpoint: mode === 'solar' ? 'lookup' : 'solar', body: { ...input, time: time || null },
      birth, name: read('name'), forecastYear: read('forecastYear') })
  }

  const output = lookup.data
  const openDetails = Boolean(restore?.name || restore?.forecastYear || restore?.birth?.lunarDate)
  return <section className="natal-page">
    <div className="page-heading natal-masthead">
      <div><p>Tam Hợp Phái</p><h1>Lập lá số Tử Vi</h1></div>
      <svg className="ink-wayfarer" viewBox="0 0 100 57" aria-hidden="true">
        <path className="ink-ground" d="M1 53c22-7 35-8 64-4l34-2M20 56l62-2m-64-16 9-6 12 4-10 3m37 5 9-7 11 5-8 2"/>
        <path className="ink-cloak" d="M41 19q6-8 13 1l3 16 7 13q-9 5-25 1l6-11-7 3 4-16-4-4z"/>
        <path className="ink-figure" d="M36 21l8-7 6-1 12 7c-8 3-19 3-26 1m9 29-2 4h6m6-3 4 3h5M55 30l9 3 4-9m3-10-9 39M47 31l-2 10"/>
      </svg>
      <span className="masthead-theme">{themeName}</span>
    </div>
    <form className="panel birth-panel" onSubmit={submit} aria-label="Thông tin ngày sinh">
      <div className="birth-row">
        {mode === 'solar' ? <label>Ngày sinh
          <input name="date" type="date" min={firstDate} max={lastDate} value={date} onChange={e => setDate(e.target.value)} required/>
        </label> : <fieldset className="lunar-inputs"><legend>Ngày sinh âm lịch</legend>
          {(['day', 'month', 'year'] as const).map((field, index) => <label key={field}>{['Ngày', 'Tháng', 'Năm'][index]}
            <input type="number" required min={field === 'year' ? 1989 : 1} max={{ day: 30, month: 12, year: 2049 }[field]}
              value={lunar[field] || ''} onChange={event => setLunar({ ...lunar, [field]: Number(event.target.value) })}/>
          </label>)}
        </fieldset>}
        <label>Giờ sinh<input name="time" type="time" defaultValue={restore?.birth?.time}/></label>
        <label>Giới tính<select name="gender" defaultValue={restore?.birth?.gender ?? ""}>
          <option value="">Chưa chọn</option><option value="MALE">Nam</option><option value="FEMALE">Nữ</option>
        </select></label>
        <button className="primary-button" type="submit" disabled={lookup.isPending}>
          {lookup.isPending ? 'Đang tra lịch…' : 'Lập lá số'}
        </button>
      </div>
      <details className="birth-options" open={openDetails || undefined}>
        <summary>Thông tin bổ sung</summary>
        <div className="birth-option-fields">
          <label>Họ tên<input name="name" defaultValue={restore?.name} maxLength={80} autoComplete="off"/></label>
          <label>Loại lịch<select value={mode} onChange={event => setMode(event.target.value === 'solar' ? 'solar' : 'lunar')}>
            <option value="solar">Dương lịch</option><option value="lunar">Âm lịch</option>
          </select></label>
          {mode === 'lunar' && <label className="check-label"><input type="checkbox" checked={lunar.leap}
            onChange={event => setLunar({ ...lunar, leap: event.target.checked })}/>Tháng nhuận</label>}
          <LeapPolicySelect defaultValue={restore?.birth?.leapPolicy}/>
          <label>Năm xem<input name="forecastYear" defaultValue={restore?.forecastYear} type="number" min="1" max="9999"/></label>
        </div>
      </details>
    </form>
    <div className="chart-toolbar">
      <div><h2>{output?.chart ? 'Lá số 12 cung' : 'Bố cục 12 cung'}</h2><p id="chart-size-help">Vuốt ngang khi lá số rộng hơn màn hình.</p></div>
      <div className="chart-size">
        <label>Chiều cao ô cung <input type="range" min={minPalaceHeight} max={maxPalaceHeight} value={palaceHeight}
          aria-describedby="chart-size-help" onChange={event => setPalaceHeight(Number(event.target.value))}/></label>
        <button type="button" className="secondary-button" onClick={() => setPalaceHeight(defaultPalaceHeight)}
          disabled={palaceHeight === defaultPalaceHeight}>Đặt lại</button>
      </div>
    </div>
    <div className="chart-frame" ref={chartFrame} aria-busy={lookup.isPending}>
      <Chart result={output?.result} chart={output?.chart} name={output?.name} forecastYear={output?.forecastYear} palaceHeight={palaceHeight}/>
    </div>
    <div className="chart-drag" aria-hidden="true"
      onPointerDown={event => {
        if (event.button !== 0) return
        const row = chartFrame.current?.querySelector('.branch-cell')
        dragStart.current = { y: event.clientY, height: row?.getBoundingClientRect().height ?? palaceHeight }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (!dragStart.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return
        const height = Math.round(dragStart.current.height + (event.clientY - dragStart.current.y) / 4)
        setPalaceHeight(Math.max(minPalaceHeight, Math.min(maxPalaceHeight, height)))
      }}
      onLostPointerCapture={() => { dragStart.current = null }}>
      <span>Kéo để đổi chiều cao đồng đều</span>
    </div>
    {lookup.isError && <p className="error chart-note" role="alert">{lookup.error.message}</p>}
    <p className="chart-note" role="status">
      {output?.chart ? '' : output?.birth && output.result.day.lunarDate.leap
        ? 'Đã tra lịch. Chọn quy ước tháng nhuận trong Thông tin bổ sung để lập lá số. '
        : 'Nhập giờ sinh và giới tính để an cung, an sao. '}
      {output?.chart && output.result.day.lunarDate.leap && `Tháng dùng để an sao: ${output.chart.effectiveMonth}. `}
      {saved}
    </p>
    <div className="chart-annotations">
      <section className="panel chart-personal-note">
        <label htmlFor="chart-personal-note">Ghi chú lá số</label>
        <textarea id="chart-personal-note" value={note} onChange={event => { setNote(event.target.value); setSaved('') }}
          placeholder="Ghi lại nguồn giờ sinh, điểm cần đối chiếu…" rows={4} maxLength={2000} aria-describedby="chart-note-help"/>
        <p id="chart-note-help">Ghi chú đi cùng lá số khi bạn lưu vào kho.</p>
      </section>
      <ChartLegend/>
    </div>
    {output?.chart && output.birth && <div className="chart-actions">
      <button type="button" className="secondary-button" onClick={() =>
        setSaved(saveChart({ ...output, note: note.trim() }, restore?.id) ? 'Đã lưu trên trình duyệt.' : 'Không lưu được trên trình duyệt này.')}>
        {restore?.id ? 'Cập nhật lá số' : 'Lưu lá số'}</button>
      <NavLink className="secondary-button" to="/van-han" state={{ birth: output.birth, forecastYear: output.forecastYear }}>Xem vận hạn</NavLink>
      <NavLink className="secondary-button" to="/danh-gia" state={{ birth: output.birth }}>Đánh giá</NavLink>
      <button type="button" className="secondary-button" onClick={() => window.print()}>In PDF</button>
    </div>}
    {output?.chart && output.birth && <NatalInsights birth={output.birth} day={output.result.day} chart={output.chart}/>}
  </section>
}

function StarCatalog() {
  const [filter, setFilter] = useState('')
  const groups = starGroups.map(group => ({ ...group, stars: group.stars.filter(star =>
    normalizeName(star.name).includes(normalizeName(filter)) || normalizeName(group.label).includes(normalizeName(filter)),
  ) })).filter(group => group.stars.length)
  return <>
    <div className="page-heading"><div><h1>Danh mục tinh diệu</h1></div></div>
    <label className="catalog-search">Tìm tên hoặc nhóm sao<input type="search" value={filter} onChange={event => setFilter(event.target.value)} placeholder="Ví dụ: Tử Vi, Lục Cát"/></label>
    {groups.length === 0 && <p role="status">Không tìm thấy tinh diệu phù hợp.</p>}
    <div className="catalog-grid">{groups.map(group => <section className="panel catalog-group" key={group.label}>
      <h2>{group.label}</h2><ul>{group.stars.map(star => <li key={star.id} style={{ color: star.color }}>{star.name}</li>)}</ul>
    </section>)}</div>
    <AnnualCatalog filter={filter}/>
  </>
}

function Sources() {
  return <>
    <div className="page-heading"><div><h1>Nguồn tham khảo</h1><p>Phạm vi hỗ trợ và cơ sở đối chiếu dữ liệu lịch.</p></div></div>
    <section className="panel sources">
      <h2>Lịch Việt Nam · UTC+07:00</h2>
      <p>Lịch áp dụng múi giờ cố định và lấy ngày mới từ nửa đêm. Giờ Tý gồm hai khoảng trong một ngày dân sự, từ 00:00 đến 01:00 và từ 23:00 đến 24:00.</p>
      <p>Dữ liệu Sóc và Trung khí được tính bằng Astronomy Engine và đối chiếu từng ngày với bộ lịch Việt của LunarDate dựa trên công trình của Hồ Ngọc Đức.</p>
      <ul><li><a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a></li>
        <li><a href="https://github.com/NghiaCaNgao/LunarDate">LunarDate</a></li>
        <li><a href="https://www.informatik.uni-leipzig.de/~duc/amlich/">Âm lịch Việt Nam, Hồ Ngọc Đức</a></li></ul>
      <h2>Quy tắc Tử Vi và phép tính liên quan</h2>
      <ul>
        <li><a href="https://pypi.org/project/lasotuvi/0.1.2/">lasotuvi 0.1.2</a> · an cung, an sao và Tuần/Triệt</li>
        <li><a href="https://www.npmjs.com/package/iztro/v/2.6.5">iztro 2.6.5</a> · đối chiếu chính tinh, Trường Sinh và vận hạn</li>
        <li><a href="https://www.npmjs.com/package/lunar-javascript/v/1.7.7">lunar-javascript 1.7.7</a> · tiết khí và Bát Tự</li>
        <li><a href="https://www.npmjs.com/package/dsh-metaphysics/v/0.90.4">dsh-metaphysics 0.90.4</a> · bảng Cân Xương</li>
      </ul>
      <p>Bản hiện tại dùng hồ sơ quy tắc vi-natal-reference để an cung và an sao. Sao lưu có phiên bản riêng. Bạn có thể chọn quy ước tháng nhuận trong biểu mẫu. Tử Vi là một hệ thống truyền thống và không phải dự báo được kiểm chứng khoa học.</p>
    </section>
    <ReferenceTables/>
  </>
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 5 * 60_000, refetchOnWindowFocus: false } } })
createRoot(document.getElementById('root')!).render(
  <BrowserRouter><QueryClientProvider client={queryClient}><WorkspaceProvider><App/></WorkspaceProvider></QueryClientProvider></BrowserRouter>,
)
