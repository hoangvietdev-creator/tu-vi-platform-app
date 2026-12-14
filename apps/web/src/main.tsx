import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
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
import { OptimizationScreen, OptimizedChartScreen, SearchModeLinks } from './OptimizationScreen'
import { optimizationPath } from './optimization'
import { ChatScreen } from './Chat'
import { AdminScreen } from './Platform'
import { AnnualStarsScreen, LiuYaoScreen, ResearchScreen } from './Research'
import { ResearchLabScreen } from './ResearchLab'
import { AstronomyScreen } from './AstronomyScreen'
import './research.css'
import { AccountScreen, SignInScreen } from './Account'
import { useAccount, usePreferences } from './account-api'
import { CalendarNumberOptions, HourInput, YearInput } from './DateFields'
import { LanguageContext, languages, useText } from './language'
import type { Language } from './language'
import { currentVietnamYear } from './annual-rules'
import { NatalInsights } from './NatalInsights'
import { AnnualCatalog, HouseAgeScreen, ReferenceTables } from './Annual'
import {
  LibraryScreen,
  ComparisonScreen,
  ExportScreen,
  HistoryScreen,
  WorkspaceProvider,
  useWorkspace,
} from './workspace'
import '@tuvi/theme-system/themes.css'
import './style.css'
import './atelier.css'
import './refinements.css'
import './fonts/fonts.css'
import './workspace-layout.css'
import './release-layout.css'
import './navigation-themes.css'
import './usability.css'

const themes = [
  ['jade-gold', 'Mộc'],
  ['black-vermilion', 'Hỏa'],
  ['porcelain-blue', 'Thủy'],
  ['ink-wash', 'Kim'],
  ['antique-paper', 'Thổ'],
] as const
type ChartDraft = {
  birth?: Birth
  name?: string
  forecastYear?: string
  id?: string
  note?: string
  open?: boolean
}

interface NavPage {
  label: string
  icon: string
  url?: string
}
const navigation: { label: string; pages: NavPage[] }[] = [
  {
    label: 'QUẢN LÝ LÁ SỐ',
    pages: [
      { label: 'Lập lá số', icon: 'chart', url: '/' },
      { label: 'Kho lá số', icon: 'archive', url: '/kho-la-so' },
      { label: 'So sánh lá số', icon: 'compare', url: '/so-sanh' },
    ],
  },
  {
    label: 'TRUY XUẤT & TÌM KIẾM',
    pages: [
      { label: 'Truy xuất', icon: 'search', url: '/truy-xuat-la-so' },
      { label: 'Tra cứu lịch', icon: 'clock', url: '/truy-xuat' },
      { label: 'Tìm kiếm ứng viên', icon: 'directory', url: '/ung-vien' },
      { label: 'Ứng viên đã lưu', icon: 'bookmark', url: '/ung-vien-da-luu' },
      { label: 'Lịch sử truy xuất', icon: 'history', url: '/lich-su' },
      { label: 'Lịch sử lá số', icon: 'scroll', url: '/lich-su-la-so' },
      { label: 'Tin nhắn ứng viên', icon: 'message', url: '/tin-nhan' },
    ],
  },
  {
    label: 'TÍNH TOÁN',
    pages: [
      { label: 'Bát Tự', icon: 'pillars', url: '/bat-tu' },
      { label: 'Cân Xương', icon: 'scales', url: '/can-xuong' },
      { label: 'Sao lưu & vận hạn', icon: 'stars', url: '/van-han' },
      { label: 'Đánh giá lá số', icon: 'radar', url: '/danh-gia' },
      { label: 'Tuổi làm nhà', icon: 'house', url: '/tuoi-lam-nha' },
    ],
  },
  {
    label: 'TRI THỨC',
    pages: [
      { label: 'Danh mục tinh diệu', icon: 'constellation', url: '/tinh-dieu' },
      { label: 'Phòng nghiên cứu', icon: 'book', url: '/nghien-cuu' },
      { label: 'Nguồn tham khảo', icon: 'book', url: '/nguon' },
    ],
  },
]

function App() {
  const [locale, setLocale] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('tuvi-language')
      return saved && Object.hasOwn(languages, saved) ? (saved as Language) : 'vi'
    } catch {
      return 'vi'
    }
  })
  useEffect(() => {
    document.documentElement.lang = locale
    try {
      localStorage.setItem('tuvi-language', locale)
    } catch {
      /* Preference still applies */
    }
  }, [locale])
  return (
    <LanguageContext.Provider value={locale}>
      <SessionRoutes locale={locale} setLocale={setLocale} />
    </LanguageContext.Provider>
  )
}

function SessionRoutes({ locale, setLocale }: { locale: Language; setLocale: (locale: Language) => void }) {
  const location = useLocation()
  const account = useAccount()
  if (account.isPending)
    return (
      <main className="auth-shell">
        <p role="status">Đang kiểm tra phiên đăng nhập…</p>
      </main>
    )
  if (account.isError)
    return (
      <main className="auth-shell">
        <p role="alert">Chưa kết nối được dịch vụ tài khoản.</p>
        <button className="primary-button" onClick={() => void account.refetch()}>
          Thử lại
        </button>
      </main>
    )
  if (location.pathname === '/dang-nhap') {
    const mode = new URLSearchParams(location.search).get('mode')
    return account.data && mode !== 'verify' && mode !== 'reset' ? (
      <Navigate to="/" replace />
    ) : (
      <SignInScreen />
    )
  }
  if (!account.data) {
    return <Navigate to="/dang-nhap" replace state={{ from: location.pathname + location.search }} />
  }
  return (
    <WorkspaceProvider key={account.data.username} owner={account.data.username}>
      <WorkspaceShell locale={locale} setLocale={setLocale} />
    </WorkspaceProvider>
  )
}

function applyAppearancePreference(preference: 'theme' | 'luminance', value: string) {
  document.documentElement.dataset[preference] = value
  try {
    localStorage.setItem(`tuvi-${preference}`, value)
  } catch {
    /* Preference still applies for this page */
  }
}

function WorkspaceShell({ locale, setLocale }: { locale: Language; setLocale: (locale: Language) => void }) {
  const t = useText()
  const { pathname } = useLocation()
  const account = useAccount().data
  const [colorTheme, setColorTheme] = useState(document.documentElement.dataset.theme ?? 'jade-gold')
  const [showMenu, setShowMenu] = useState(false)
  const [isDarkMode, setIsDarkMode] = useState(document.documentElement.dataset.luminance === 'night')
  const palette = useRef<HTMLDivElement>(null)
  const paletteButton = useRef<HTMLButtonElement>(null)

  function toggleColorMode() {
    const nextDarkMode = !isDarkMode
    applyAppearancePreference('luminance', nextDarkMode ? 'night' : 'day')
    setIsDarkMode(nextDarkMode)
  }

  function selectColorTheme(nextColorTheme: string) {
    applyAppearancePreference('theme', nextColorTheme)
    setColorTheme(nextColorTheme)
  }

  const routeTitle =
    navigation.flatMap((group) => group.pages).find((page) => page.url === pathname)?.label ??
    ({
      [optimizationPath]: 'Tìm lá số tối ưu',
      [optimizationPath + '/la-so']: 'Lá số ứng viên',
      '/tai-khoan': 'Tài khoản',
      '/xuat-du-lieu': 'In PDF',
      '/quan-tri': 'Quản trị',
      '/nghien-cuu/lab': 'Tính theo phương pháp',
      '/thien-van': 'Thất Chính thiên văn',
      '/luc-hao': 'Lục Hào Nạp Giáp',
      '/huyen-khong': 'Huyền Không Phi Tinh năm',
    }[pathname] ||
      'TuVi Engine')
  const accountName = account?.displayName || account?.username
  const preferences = usePreferences(account?.username)

  function navItem(page: NavPage) {
    const label = (
      <>
        <Icon name={page.icon} size={14} />
        <span>{t(page.label)}</span>
      </>
    )
    return page.url ? (
      <NavLink end key={page.label} to={page.url} onClick={() => setShowMenu(false)}>
        {label}
      </NavLink>
    ) : (
      <span key={page.label} className="unavailable-nav" aria-disabled="true" title="Chưa hỗ trợ">
        {label}
      </span>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <NavLink to="/" className="brand" aria-label="Trang lập lá số TuVi Engine 5.0">
            <Compass size={22} />
            <span>
              <strong>TuVi Engine 5.0</strong>
            </span>
          </NavLink>
        </div>
        <nav
          id="main-navigation"
          className={showMenu ? 'menu-open' : undefined}
          aria-label="Điều hướng chính"
        >
          {navigation.map(({ label, pages }) => (
            <div className="nav-group" key={label}>
              <h2>{t(label)}</h2>
              {pages.map(navItem)}
            </div>
          ))}
          <div className="nav-group">
            <h2>{t('HỆ THỐNG')}</h2>
            {navItem({ label: 'In PDF', icon: 'print', url: '/xuat-du-lieu' })}
            {preferences.data?.admin && navItem({ label: 'Quản trị', icon: 'shield', url: '/quan-tri' })}
          </div>
        </nav>
      </aside>
      <div className="workspace">
        <header className="appearance-bar">
          <button
            type="button"
            className="round-control mobile-menu"
            aria-label={t('Điều hướng')}
            aria-expanded={showMenu}
            aria-controls="main-navigation"
            onClick={() => setShowMenu(!showMenu)}
          >
            ☰
          </button>
          <h1>{t(routeTitle)}</h1>
          <button
            className="round-control color-mode-toggle"
            type="button"
            lang="en"
            aria-label="Dark mode"
            aria-pressed={isDarkMode}
            onClick={toggleColorMode}
          >
            <Icon name={isDarkMode ? 'moon' : 'sun'} size={17} />
          </button>
          <button
            type="button"
            className="round-control palette-trigger"
            ref={paletteButton}
            popoverTarget="theme-palette"
            aria-label={t('Giao diện')}
          >
            <Icon name="palette" size={17} />
          </button>
          <div
            className="theme-palette"
            ref={palette}
            popover="auto"
            id="theme-palette"
            role="group"
            aria-label={t('Giao diện')}
          >
            <div className="palette-arc" aria-hidden="true" />
            {themes.map(([id, label]) => (
              <button
                type="button"
                key={id}
                data-swatch={id}
                aria-label={t(label)}
                aria-pressed={id === colorTheme}
                onClick={() => {
                  selectColorTheme(id)
                  palette.current?.hidePopover()
                  paletteButton.current?.focus()
                }}
              />
            ))}
          </div>
          <label className="round-control compact-select" title={t('Ngôn ngữ')}>
            <Icon name="globe" size={17} />
            <select
              value={locale}
              onChange={(event) => setLocale(event.target.value as Language)}
              aria-label={t('Ngôn ngữ')}
            >
              {Object.entries(languages).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {account ? (
            <NavLink className="account-link" to="/tai-khoan" aria-label={t('Tài khoản')}>
              <span className="avatar" aria-hidden="true">
                {preferences.data?.hasAvatar ? (
                  <img
                    src={`/api/v1/chat/avatar/${account.username}?v=${preferences.dataUpdatedAt}`}
                    alt=""
                  />
                ) : (
                  Array.from(accountName ?? '@')[0]?.toLocaleUpperCase(locale)
                )}
              </span>
              <span className="account-name">
                <strong>{accountName}</strong>
                <small>@{account.username}</small>
              </span>
            </NavLink>
          ) : (
            <div className="guest-actions">
              <NavLink className="secondary-button" to="/tai-khoan?mode=login">
                {t('Đăng nhập')}
              </NavLink>
              <NavLink className="primary-button" to="/tai-khoan?mode=register">
                {t('Đăng ký')}
              </NavLink>
            </div>
          )}
        </header>
        <main>
          <Routes>
            <Route path="/" element={<LookupRoute />} />
            <Route
              path="/truy-xuat-la-so"
              element={
                <>
                  <SearchModeLinks />
                  <ChartSearchScreen />
                </>
              }
            />
            <Route path={optimizationPath} element={<OptimizationScreen />}>
              <Route path="la-so" element={<OptimizedChartScreen />} />
            </Route>
            <Route path="/van-han" element={<FortuneScreen />} />
            <Route path="/bat-tu" element={<BaziScreen />} />
            <Route path="/can-xuong" element={<BoneWeightScreen />} />
            <Route path="/danh-gia" element={<ScoringScreen />} />
            <Route path="/kho-la-so" element={<LibraryScreen />} />
            <Route path="/so-sanh" element={<ComparisonScreen />} />
            <Route path="/ung-vien" element={<CandidatesScreen key="rank" />} />
            <Route path="/ung-vien-da-luu" element={<CandidatesScreen shortlist key="shortlist" />} />
            <Route path="/lich-su" element={<HistoryScreen />} />
            <Route path="/xuat-du-lieu" element={<ExportScreen />} />
            <Route path="/lich-su-la-so" element={<HistoryScreen chartsOnly key="chart-history" />} />
            <Route path="/tai-khoan" element={<AccountScreen />} />
            <Route path="/quan-tri" element={<AdminScreen />} />
            <Route path="/tin-nhan" element={<ChatScreen />} />
            <Route path="/tuoi-lam-nha" element={<HouseAgeScreen />} />
            <Route path="/truy-xuat" element={<CalendarSearchScreen />} />
            <Route path="/tinh-dieu" element={<StarCatalog />} />
            <Route path="/nguon" element={<Sources />} />
            <Route path="/nghien-cuu" element={<ResearchScreen />} />
            <Route path="/nghien-cuu/lab" element={<ResearchLabScreen />} />
            <Route path="/thien-van" element={<AstronomyScreen />} />
            <Route path="/luc-hao" element={<LiuYaoScreen />} />
            <Route path="/huyen-khong" element={<AnnualStarsScreen />} />
            <Route
              path="*"
              element={
                <>
                  <h1>Trang không tồn tại</h1>
                  <NavLink to="/">Về trang lập lá số</NavLink>
                </>
              }
            />
          </Routes>
        </main>
        <footer className="site-footer">
          <div className="site-footer-content">
            <div className="site-footer-identity">
              <Compass size={18} />
              <strong>TuVi Engine 5.0</strong>
              <span>UTC+07:00</span>
            </div>
            <nav aria-label={t('Liên kết cuối trang')}>
              <NavLink to="/truy-xuat-la-so">{t('Truy xuất')}</NavLink>
              <NavLink to="/nguon">{t('Nguồn tham khảo')}</NavLink>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  )
}

function LookupRoute() {
  const location = useLocation()
  const restore = location.state as ChartDraft | null
  return <LookupScreen key={location.key} restore={restore} />
}

function LookupScreen({ restore }: { restore: ChartDraft | null }) {
  const t = useText()
  const { saveChart, rememberChart } = useWorkspace()
  const [mode, setMode] = useState<'solar' | 'lunar'>(restore?.birth?.lunarDate ? 'lunar' : 'solar')
  const [date, setDate] = useState(restore?.birth?.date ?? '')
  const [lunar, setLunar] = useState(
    restore?.birth?.lunarDate ?? { year: currentVietnamYear(), month: 0, day: 0, leap: false },
  )
  const [saved, setSaved] = useState('')
  const birthForm = useRef<HTMLFormElement>(null)
  const opened = useRef(false)
  const lookup = useMutation({
    mutationFn: async ({
      endpoint,
      body,
      birth,
      name,
      forecastYear,
    }: {
      endpoint: 'lookup' | 'solar'
      body: object
      birth: Birth | null
      name: string
      forecastYear: string
    }) => {
      if (birth) {
        const result = await chartRequest<NatalResult>('natal', birth)
        return { result, chart: result.chart, ruleVersion: result.ruleVersion, birth, name, forecastYear }
      }
      const result = await calendarRequest<LookupResult>(endpoint, body)
      return { result, chart: null, ruleVersion: null, birth, name, forecastYear }
    },
    onSuccess: (output) => {
      if (output.chart && output.birth) {
        rememberChart({
          date: output.result.day.solarDate,
          birth: output.birth,
          name: output.name,
          forecastYear: output.forecastYear,
        })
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
    const gender = selected === 'MALE' || selected === 'FEMALE' ? (selected as Gender) : null
    const input = mode === 'solar' ? { date } : { lunarDate: lunar }
    const birth = time && gender ? { ...input, time, gender, leapPolicy: readLeapPolicy(data) } : null
    lookup.mutate({
      endpoint: mode === 'solar' ? 'lookup' : 'solar',
      body: { ...input, time: time || null },
      birth,
      name: read('name'),
      forecastYear: read('forecastYear'),
    })
  }

  useEffect(() => {
    if (restore?.open && !opened.current) {
      opened.current = true
      birthForm.current?.requestSubmit()
    }
  }, [restore?.open])
  const output = lookup.data
  return (
    <section className="natal-page">
      <form className="panel birth-panel" ref={birthForm} onSubmit={submit} aria-label="Thông tin ngày sinh">
        <div className="birth-row">
          {mode === 'solar' ? (
            <label>
              {t('Ngày sinh')}
              <input
                name="date"
                type="date"
                min={firstDate}
                max={lastDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
          ) : (
            <fieldset className="lunar-inputs">
              <legend>{t('Ngày sinh âm lịch')}</legend>
              {(['day', 'month', 'year'] as const).map((field, index) => (
                <label key={field}>
                  {t(['Ngày', 'Tháng', 'Năm'][index]!)}
                  {field === 'year' ? (
                    <YearInput
                      name="lunarYear"
                      defaultValue={lunar.year || currentVietnamYear()}
                      min={1989}
                      onYear={(year) => setLunar({ ...lunar, year })}
                    />
                  ) : (
                    <select
                      required
                      value={lunar[field] || ''}
                      onChange={(event) => setLunar({ ...lunar, [field]: Number(event.target.value) })}
                    >
                      <CalendarNumberOptions max={field === 'day' ? 30 : 12} placeholder="Chọn" />
                    </select>
                  )}
                </label>
              ))}
            </fieldset>
          )}
          <label>
            {t('Giờ sinh')}
            <HourInput defaultValue={restore?.birth?.time} />
          </label>
          <label>
            {t('Giới tính')}
            <select name="gender" defaultValue={restore?.birth?.gender ?? ''}>
              <option value="">{t('Chưa chọn')}</option>
              <option value="MALE">{t('Nam')}</option>
              <option value="FEMALE">{t('Nữ')}</option>
            </select>
          </label>
          <button className="primary-button" type="submit" disabled={lookup.isPending}>
            {lookup.isPending ? 'Đang tra lịch…' : t('Lập lá số')}
          </button>
        </div>
        <div className="birth-option-fields">
          <label>
            {t('Họ tên')}
            <input name="name" defaultValue={restore?.name} maxLength={80} autoComplete="off" />
          </label>
          <label>
            {t('Loại lịch')}
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value === 'solar' ? 'solar' : 'lunar')}
            >
              <option value="solar">{t('Dương lịch')}</option>
              <option value="lunar">{t('Âm lịch')}</option>
            </select>
          </label>
          {mode === 'lunar' && (
            <label className="check-label">
              <input
                type="checkbox"
                checked={lunar.leap}
                onChange={(event) => setLunar({ ...lunar, leap: event.target.checked })}
              />
              {t('Tháng nhuận')}
            </label>
          )}
          <LeapPolicySelect defaultValue={restore?.birth?.leapPolicy} />
          <label>
            {t('Năm xem')}
            <YearInput
              name="forecastYear"
              defaultValue={restore?.forecastYear || currentVietnamYear()}
              min={1989}
            />
          </label>
        </div>
      </form>
      {lookup.isError && (
        <p className="error chart-note" role="alert">
          {lookup.error.message}
        </p>
      )}
      <div className="chart-frame" aria-busy={lookup.isPending}>
        <Chart
          result={output?.result}
          chart={output?.chart}
          name={output?.name}
          forecastYear={output?.forecastYear}
        />
      </div>
      <ChartLegend />
      {output?.birth && !output.chart && output.result.day.lunarDate.leap && (
        <p className="chart-note" role="status">
          Chọn quy ước tháng nhuận để lập lá số.
        </p>
      )}
      {output?.chart && output.result.day.lunarDate.leap && (
        <p className="chart-note" role="status">
          Tháng dùng để an sao: {output.chart.effectiveMonth}
        </p>
      )}
      {saved && <p role="status">{saved}</p>}
      {output?.chart && output.birth && (
        <div className="chart-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              setSaved(
                saveChart({ ...output, note: restore?.note }, restore?.id)
                  ? 'Đã lưu trên trình duyệt.'
                  : 'Không lưu được trên trình duyệt này.',
              )
            }
          >
            {restore?.id ? t('Cập nhật lá số') : t('Lưu lá số')}
          </button>
          <NavLink
            className="secondary-button"
            to="/van-han"
            state={{ birth: output.birth, forecastYear: output.forecastYear }}
          >
            {t('Xem vận hạn')}
          </NavLink>
          <NavLink className="secondary-button" to="/danh-gia" state={{ birth: output.birth }}>
            {t('Đánh giá')}
          </NavLink>
          <button type="button" className="secondary-button" onClick={() => window.print()}>
            {t('In PDF')}
          </button>
        </div>
      )}
      {output?.chart && output.birth && (
        <NatalInsights birth={output.birth} day={output.result.day} chart={output.chart} />
      )}
    </section>
  )
}

function StarCatalog() {
  const [filter, setFilter] = useState('')
  const groups = starGroups
    .map((group) => ({
      ...group,
      stars: group.stars.filter(
        (star) =>
          normalizeName(star.name).includes(normalizeName(filter)) ||
          normalizeName(group.label).includes(normalizeName(filter)),
      ),
    }))
    .filter((group) => group.stars.length)
  return (
    <>
      <label className="catalog-search">
        Tìm tên hoặc nhóm sao
        <input
          type="search"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          placeholder="Ví dụ: Tử Vi, Lục Cát"
        />
      </label>
      {groups.length === 0 && <p role="status">Không tìm thấy tinh diệu phù hợp.</p>}
      <div className="catalog-grid">
        {groups.map((group) => (
          <section className="panel catalog-group" key={group.label}>
            <h2>{group.label}</h2>
            <ul>
              {group.stars.map((star) => (
                <li key={star.id} style={{ color: star.color }}>
                  {star.name}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <AnnualCatalog filter={filter} />
    </>
  )
}

function Sources() {
  return (
    <div className="reference-layout">
      <section className="panel sources reference-intro">
        <div>
          <h2>Lịch pháp Việt Nam</h2>
          <p>
            Lịch áp dụng múi giờ UTC+07:00 và lấy ngày mới từ nửa đêm. Giờ Tý gồm hai khoảng trong một ngày
            dân sự, từ 00:00 đến 01:00 và từ 23:00 đến 24:00.
          </p>
          <p>
            Dữ liệu Sóc và Trung khí được tính bằng Astronomy Engine và đối chiếu từng ngày với bộ lịch Việt
            của LunarDate dựa trên công trình của Hồ Ngọc Đức.
          </p>
          <ul>
            <li>
              <a href="https://github.com/cosinekitty/astronomy">Astronomy Engine</a>
            </li>
            <li>
              <a href="https://github.com/NghiaCaNgao/LunarDate">LunarDate</a>
            </li>
            <li>
              <a href="https://www.informatik.uni-leipzig.de/~duc/amlich/">Âm lịch Việt Nam, Hồ Ngọc Đức</a>
            </li>
          </ul>
        </div>
        <div>
          <h2>Quy tắc Tử Vi và phép tính liên quan</h2>
          <ul>
            <li>
              <a href="https://pypi.org/project/lasotuvi/0.1.2/">lasotuvi 0.1.2</a> · an cung, an sao và
              Tuần/Triệt
            </li>
            <li>
              <a href="https://www.npmjs.com/package/iztro/v/2.6.5">iztro 2.6.5</a> · đối chiếu chính tinh,
              Trường Sinh và vận hạn
            </li>
            <li>
              <a href="https://www.npmjs.com/package/lunar-javascript/v/1.7.7">lunar-javascript 1.7.7</a> ·
              tiết khí và Bát Tự
            </li>
            <li>
              <a href="https://www.npmjs.com/package/dsh-metaphysics/v/0.90.4">dsh-metaphysics 0.90.4</a> ·
              bảng Cân Xương
            </li>
          </ul>
          <p>
            Bản hiện tại dùng hồ sơ quy tắc vi-natal-reference để an cung và an sao. Sao lưu có phiên bản
            riêng. Bạn có thể chọn quy ước tháng nhuận trong biểu mẫu. Tử Vi là một hệ thống truyền thống và
            không phải dự báo được kiểm chứng khoa học.
          </p>
        </div>
      </section>
      <ReferenceTables />
    </div>
  )
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 5 * 60_000, refetchOnWindowFocus: false } },
})
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </BrowserRouter>,
)
