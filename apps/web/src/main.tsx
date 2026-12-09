import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes, useLocation } from 'react-router'
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarSearchScreen } from './search'
import { LeapPolicySelect, readLeapPolicy } from './LeapPolicy'
import { Chart } from './Chart'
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
import { downloadJson, LibraryScreen, ComparisonScreen, ExportScreen, HistoryScreen, WorkspaceProvider, useWorkspace } from './workspace'
import '@tuvi/theme-system/themes.css'
import './style.css'

const themes = [
  ['jade-gold', 'Ngọc Lục Kim'], ['porcelain-blue', 'Bạch Ngọc Lam'], ['ink-wash', 'Thủy Mặc'],
  ['black-vermilion', 'Huyền Chu Sa'], ['antique-paper', 'Hoàng Kim Cổ Thư'],
]

interface NavPage { label: string; icon: string; url?: string }
const navigation: { label: string; pages: NavPage[] }[] = [
  { label: 'QUẢN LÝ LÁ SỐ', pages: [
    { label: 'Lập lá số', icon: 'chart', url: '/' },
    { label: 'Kho lá số', icon: 'archive', url: '/kho-la-so' },
    { label: 'So sánh lá số', icon: 'compare', url: '/so-sanh' },
  ] },
  { label: 'TRUY XUẤT & TÌM KIẾM', pages: [
    { label: 'Truy xuất ngược', icon: 'search', url: '/truy-xuat' },
    { label: 'Tìm kiếm ứng viên', icon: 'person', url: '/ung-vien' },
    { label: 'Ứng viên đã lưu', icon: 'stars', url: '/ung-vien-da-luu' },
    { label: 'Lịch sử truy xuất', icon: 'clock', url: '/lich-su' },
  ] },
  { label: 'TÍNH TOÁN', pages: [
    { label: 'Bát Tự', icon: 'diamond', url: '/bat-tu' },
    { label: 'Cân Xương', icon: 'scales', url: '/can-xuong' },
    { label: 'Sao lưu & vận hạn', icon: 'stars', url: '/van-han' },
    { label: 'Đánh giá lá số', icon: 'diamond', url: '/danh-gia' },
  ] },
  { label: 'TRI THỨC', pages: [
    { label: 'Danh mục tinh diệu', icon: 'stars', url: '/tinh-dieu' },
    { label: 'Nguồn tham khảo', icon: 'book', url: '/nguon' },
  ] },
]

function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'jade-gold')
  const [showMenu, setShowMenu] = useState(false)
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
        <div className="mobile-theme">{themeSelect}</div>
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
          {navItem({ label: 'In & xuất dữ liệu', icon: 'archive', url: '/xuat-du-lieu' })}
          <details className="desktop-theme">
            <summary><Icon name="palette" size={14}/>Giao diện</summary>
            {themeSelect}
          </details>
          {navItem({ label: 'Cài đặt', icon: 'settings', url: '/cai-dat' })}
        </div>
      </nav>
    </aside>
    <div className="workspace">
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
          <Route path="/cai-dat" element={<section className="panel sources"><h1>Cài đặt</h1>
            <p>Giao diện được lưu trong trình duyệt này.</p><div className="settings-theme">{themeSelect}</div>
            <p>Kho và lịch sử được lưu riêng trên trình duyệt. Mở từng trang để xóa dữ liệu đã lưu.</p>
          </section>}/>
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
  const restore = location.state as { birth?: Birth; name?: string; forecastYear?: string; id?: string } | null
  return <LookupScreen key={location.key} themeName={themeName} restore={restore}/>
}

function LookupScreen({ themeName, restore }: {
  themeName?: string
  restore: { birth?: Birth; name?: string; forecastYear?: string; id?: string } | null
}) {
  const { saveChart } = useWorkspace()
  const [mode, setMode] = useState<'solar' | 'lunar'>(restore?.birth?.lunarDate ? 'lunar' : 'solar')
  const [date, setDate] = useState(restore?.birth?.date ?? '')
  const [lunar, setLunar] = useState(restore?.birth?.lunarDate ?? { year: 0, month: 0, day: 0, leap: false })
  const [saved, setSaved] = useState('')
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
    <div className="page-heading">
      <div><h1>Lập lá số Tử Vi</h1><p>{themeName} · Tam Hợp Phái</p></div>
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
    <div className="chart-frame" aria-busy={lookup.isPending}>
      <Chart result={output?.result} chart={output?.chart} name={output?.name} forecastYear={output?.forecastYear}/>
    </div>
    {lookup.isError && <p className="error chart-note" role="alert">{lookup.error.message}</p>}
    <p className="chart-note" role="status">
      {output?.chart ? `Bộ quy tắc ${output.ruleVersion}. ` : output?.birth && output.result.day.lunarDate.leap
        ? 'Đã tra lịch. Chọn quy ước tháng nhuận trong Thông tin bổ sung để lập lá số. '
        : 'Nhập giờ sinh và giới tính để an cung, an sao. '}
      {output?.chart && output.result.day.lunarDate.leap && `Tháng dùng để an sao: ${output.chart.effectiveMonth}. `}
      {saved}
    </p>
    {output?.chart && output.birth && <div className="chart-actions">
      <button type="button" className="secondary-button" onClick={() =>
        setSaved(saveChart(output, restore?.id) ? 'Đã lưu trên trình duyệt.' : 'Không lưu được trên trình duyệt này.')}>
        {restore?.id ? 'Cập nhật lá số' : 'Lưu lá số'}</button>
      <NavLink className="secondary-button" to="/van-han" state={{ birth: output.birth, forecastYear: output.forecastYear }}>Xem vận hạn</NavLink>
      <NavLink className="secondary-button" to="/danh-gia" state={{ birth: output.birth }}>Đánh giá</NavLink>
      <button type="button" className="secondary-button" onClick={() => window.print()}>In lá số</button>
      <button type="button" className="secondary-button" onClick={() => downloadJson('tuvi-la-so.json', output)}>Xuất JSON</button>
    </div>}
    <p className="chart-note"><NavLink to="/nguon">Chính sách lịch</NavLink> · 01/01/1990–31/12/2049 · UTC+07:00</p>
  </section>
}

function StarCatalog() {
  const [filter, setFilter] = useState('')
  const groups = starGroups.map(group => ({ ...group, stars: group.stars.filter(star =>
    normalizeName(star.name).includes(normalizeName(filter)) || normalizeName(group.label).includes(normalizeName(filter)),
  ) })).filter(group => group.stars.length)
  return <>
    <div className="page-heading"><div><h1>Danh mục tinh diệu</h1><p>Tên và nhóm sao theo đặc tả. Quy tắc an sao Tam Hợp Phái đang chờ kiểm chứng.</p></div></div>
    <label className="catalog-search">Tìm tên hoặc nhóm sao<input type="search" value={filter} onChange={event => setFilter(event.target.value)} placeholder="Ví dụ: Tử Vi, Lục Cát"/></label>
    {groups.length === 0 && <p role="status">Không tìm thấy tinh diệu phù hợp.</p>}
    <div className="catalog-grid">{groups.map(group => <section className="panel catalog-group" key={group.label}>
      <h2>{group.label}</h2><ul>{group.stars.map(star => <li key={star.id} style={{ color: star.color }}>{star.name}</li>)}</ul>
    </section>)}</div>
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
  </>
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 5 * 60_000, refetchOnWindowFocus: false } } })
createRoot(document.getElementById('root')!).render(
  <BrowserRouter><QueryClientProvider client={queryClient}><WorkspaceProvider><App/></WorkspaceProvider></QueryClientProvider></BrowserRouter>,
)
