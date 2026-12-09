import { createRoot } from 'react-dom/client'
import { BrowserRouter, NavLink, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarSearchScreen } from './search'
import { Chart } from './Chart'
import { Compass, Icon } from './icons'
import { normalizeName, starGroups } from './catalog'
import { calendarRequest, firstDate, lastDate, intervalLabel } from './api'
import type { LookupResult } from './api'
import '@tuvi/theme-system/themes.css'
import './style.css'

const themes = [
  ['jade-gold', 'Ngọc Lục Kim'], ['porcelain-blue', 'Bạch Ngọc Lam'], ['ink-wash', 'Thủy Mặc'],
  ['black-vermilion', 'Huyền Chu Sa'], ['antique-paper', 'Hoàng Kim Cổ Thư'],
]
const links = [
  { label: 'TÍNH TOÁN', pages: [{ url: '/', icon: 'calendar', label: 'Lịch sinh & Can Chi' }] },
  { label: 'TRUY XUẤT & TÌM KIẾM', pages: [{ url: '/truy-xuat', icon: 'search', label: 'Truy xuất lịch' }] },
  { label: 'TRI THỨC', pages: [{ url: '/tinh-dieu', icon: 'stars', label: 'Danh mục tinh diệu' }, { url: '/nguon', icon: 'book', label: 'Nguồn tham khảo' }] },
]

function App() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme ?? 'jade-gold')
  function selectTheme(value: string) {
    document.documentElement.dataset.theme = value
    setTheme(value)
    try { localStorage.setItem('tuvi-theme', value) } catch { /* theme still applies */ }
  }

  return <div className="app-shell">
    <aside className="sidebar">
      <NavLink to="/" className="brand" aria-label="Trang lịch sinh TuVi Engine 5.0">
        <Compass size={39} /><span><strong>TuVi Engine 5.0</strong><small>Tam Hợp Phái</small></span>
      </NavLink>
      <nav aria-label="Điều hướng chính">
        {links.map(({ label, pages }) => <div className="nav-group" key={label}>
          <h2>{label}</h2>
          {pages.map((page) => <NavLink end key={page.url} to={page.url}>
            <Icon name={page.icon}/><span>{page.label}</span><Icon name="chevron" size={13}/>
          </NavLink>)}
        </div>)}
      </nav>
      <div className="sidebar-footer"><span className="signal"/><span>Giờ Việt Nam · UTC+07:00</span></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="crumb"><Compass size={21}/><span>Tử Vi</span><Icon name="chevron" size={13}/><Routes>
          <Route path="/" element={<strong>Lịch sinh</strong>}/>
          <Route path="/truy-xuat" element={<strong>Truy xuất lịch</strong>}/>
          <Route path="/tinh-dieu" element={<strong>Danh mục tinh diệu</strong>}/>
          <Route path="/nguon" element={<strong>Nguồn tham khảo</strong>}/>
        </Routes></div>
        <label className="theme-select"><Icon name="palette" size={16}/><select value={theme} onChange={event => selectTheme(event.target.value)} aria-label="Giao diện">
          {themes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<LookupScreen/>}/>
          <Route path="/truy-xuat" element={<CalendarSearchScreen/>}/>
          <Route path="/tinh-dieu" element={<StarCatalog/>}/>
          <Route path="/nguon" element={<Sources/>}/>
          <Route path="*" element={<><h1>Trang không tồn tại</h1><NavLink to="/">Về lịch sinh</NavLink></>}/>
        </Routes>
      </main>
    </div>
  </div>
}

const example = { date: '2025-01-29', time: '08:30' }

function LookupScreen() {
  const [mode, setMode] = useState<'solar' | 'lunar'>('solar')
  const [date, setDate] = useState(example.date)
  const [time, setTime] = useState(example.time)
  const [name, setName] = useState('')
  const [submittedName, setSubmittedName] = useState('')
  const [lunar, setLunar] = useState({ year: 2025, month: 1, day: 1, leap: false })
  const [request, setRequest] = useState<{ endpoint: string; body: object }>({ endpoint: 'lookup', body: example })
  const query = useQuery({
    queryKey: ['calendar', request],
    queryFn: ({ signal }) => calendarRequest<LookupResult>(request.endpoint, request.body, signal),
  })

  function submit(event: FormEvent) {
    event.preventDefault()
    const next = mode === 'solar'
      ? { endpoint: 'lookup', body: { date, time: time || null } }
      : { endpoint: 'solar', body: { lunarDate: lunar, time: time || null } }
    if (JSON.stringify(next) === JSON.stringify(request)) {
      void query.refetch()
    } else {
      setRequest(next)
    }
    setSubmittedName(name.trim())
  }

  return <>
    <div className="page-heading">
      <div><h1>Lịch sinh &amp; Can Chi</h1><p>Đổi lịch âm dương và tra Can Chi theo giờ Việt Nam.</p></div>
      <NavLink className="secondary-button heading-action" to="/truy-xuat"><Icon name="search" size={16}/> Truy xuất lịch</NavLink>
    </div>
    <div className="lookup-layout">
      <section className="panel birth-panel" aria-labelledby="birth-title">
        <div className="panel-heading"><span className="icon-frame"><Icon name="calendar" size={20}/></span>
          <div><h2 id="birth-title">Thông tin ngày sinh</h2><p>Chọn lịch dương hoặc lịch âm.</p></div></div>
        <form onSubmit={submit}>
          <div className="segmented" role="group" aria-label="Loại lịch">
            <button type="button" aria-pressed={mode === 'solar'} onClick={() => setMode('solar')}>Dương lịch</button>
            <button type="button" aria-pressed={mode === 'lunar'} onClick={() => setMode('lunar')}>Âm lịch</button>
          </div>
          <label>Họ tên <span className="optional">Không bắt buộc</span>
            <input value={name} onChange={event => setName(event.target.value)} placeholder="Nhập họ tên" maxLength={80}/>
          </label>
          {mode === 'solar' ? <label>Ngày sinh dương lịch
            <input type="date" value={date} min={firstDate} max={lastDate} required onChange={event => setDate(event.target.value)}/>
          </label> : <>
            <fieldset className="lunar-inputs"><legend>Ngày sinh âm lịch</legend>
              {(['day', 'month', 'year'] as const).map((field, index) => <label key={field}>{['Ngày','Tháng','Năm'][index]}
                <input type="number" required min={field === 'year' ? 1999 : 1} max={{ day: 30, month: 12, year: 2049 }[field]}
                  value={lunar[field] || ''} onChange={event => setLunar({ ...lunar, [field]: Number(event.target.value) })}/>
              </label>)}
            </fieldset>
            <label className="check-label"><input type="checkbox" checked={lunar.leap} onChange={event => setLunar({ ...lunar, leap: event.target.checked })}/> Tháng nhuận</label>
          </>}
          <label>Giờ sinh <span className="optional">Không bắt buộc</span>
            <input type="time" value={time} onChange={event => setTime(event.target.value)}/>
          </label>
          <button className="primary-button" type="submit" disabled={query.isFetching}><Icon name="calendar" size={17}/> {query.isFetching ? 'Đang tính…' : 'Xem lịch sinh'} <Icon name="arrow" size={17}/></button>
        </form>
        <div className="form-note"><Icon name="info" size={17}/><span>Hỗ trợ từ 01/01/2000 đến 31/12/2049. Ngày mới bắt đầu lúc 00:00.</span></div>
      </section>
      <section className="panel result-panel" aria-labelledby="results-title">
        <div className="result-heading"><div><h2 id="results-title">Địa chi &amp; giờ sinh</h2>
          <p>Các khung giờ trong ngày theo 12 địa chi.</p></div><span className="offset"><span/> UTC+07:00</span></div>
        {query.isError && <p className="error" role="alert">{query.error.message}</p>}
        <Chart result={query.isFetching ? undefined : query.data} name={submittedName}/>
        <div className="result-foot">
          {query.data?.interval && !query.isFetching ? <span><strong>{query.data.interval.hourCanChi.label}</strong> · {intervalLabel(query.data.interval)}</span> : <span>Giờ sinh hiển thị theo khoảng</span>}
          <NavLink to="/nguon">Chính sách lịch <Icon name="chevron" size={13}/></NavLink>
        </div>
      </section>
    </div>
    <section className="help-strip">
      <span className="icon-frame"><Icon name="search" size={20}/></span>
      <div><h2>Tìm ngày theo điều kiện</h2><p>Lọc theo khoảng ngày, ngày âm hoặc địa chi. Kết quả theo thứ tự ngày dương lịch.</p></div>
      <NavLink to="/truy-xuat" className="secondary-button">Mở truy xuất <Icon name="arrow" size={16}/></NavLink>
    </section>
  </>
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
      <h2>Quy tắc Tử Vi</h2>
      <p>Chưa có bộ quy tắc Tam Hợp Phái đã kiểm chứng để an cung, an sao hoặc tính vận hạn. Tử Vi là một hệ thống truyền thống và không phải dự báo được kiểm chứng khoa học.</p>
    </section>
  </>
}

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 5 * 60_000, refetchOnWindowFocus: false } } })
createRoot(document.getElementById('root')!).render(
  <BrowserRouter><QueryClientProvider client={queryClient}><App/></QueryClientProvider></BrowserRouter>,
)
