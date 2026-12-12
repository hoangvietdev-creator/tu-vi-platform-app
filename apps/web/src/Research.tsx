import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { NavLink } from 'react-router'
import { firstDate, lastDate } from './api'
import { HourInput } from './DateFields'
import { chartRequest } from './natal'
import type { components } from './calendar-api.generated'

type Board = components['schemas']['HexagramBoard']
type LiuYaoResult = components['schemas']['LiuYaoResult']
type AnnualStars = components['schemas']['AnnualStars']

const subjects = [
  {
    name: 'Tử Vi Đẩu Số',
    methods: [
      { name: 'Tam Hợp phái', path: '/', coverage: 'Lập lá số theo bộ quy tắc vi-natal-reference' },
      {
        name: 'Phi cung Tứ Hóa · bảng lasotuvi',
        path: '/nghien-cuu/lab?method=ZI_WEI_VI',
        coverage: 'Can cung và sao nhận hóa trên lá số Tam Hợp',
      },
      {
        name: 'Phi cung Tứ Hóa · bảng iztro',
        path: '/nghien-cuu/lab?method=ZI_WEI_IZTRO',
        coverage: 'Đối chiếu dị bản Hóa Khoa của Canh và Nhâm',
      },
      { name: 'Phi Tinh phái' },
      { name: 'Tứ Hóa phái' },
      { name: 'Trung Châu phái' },
      { name: 'Khâm Thiên Tứ Hóa' },
    ],
  },
  {
    name: 'Bát Tự',
    methods: [
      { name: 'Tử Bình', path: '/bat-tu', coverage: 'Tứ Trụ, Tàng Can, Thập Thần và Đại vận' },
      { name: 'Cách Cục' },
      {
        name: 'Vượng Suy',
        path: '/nghien-cuu/lab?method=BAZI_SEASON',
        coverage: 'Vượng Tướng Hưu Tù Tử theo chi tháng tiết khí',
      },
      { name: 'Điều Hậu' },
      { name: 'Manh phái' },
    ],
  },
  {
    name: 'Kỳ Môn Độn Giáp',
    methods: [
      { name: 'Chuyển Bàn' },
      { name: 'Phi Bàn' },
      { name: 'Thời Gia' },
      { name: 'Nhật Gia' },
      { name: 'Nguyệt Gia' },
      { name: 'Niên Gia' },
      { name: 'Trí Nhuận' },
      {
        name: 'Sách Bổ',
        path: '/nghien-cuu/lab?method=QI_MEN',
        coverage: 'Thời Gia, định cục và an địa bàn',
      },
    ],
  },
  {
    name: 'Đại Lục Nhâm',
    methods: [
      { name: 'Cửu Tông Môn' },
      {
        name: 'Các phương pháp lập khóa',
        path: '/nghien-cuu/lab?method=DA_LIU_REN',
        coverage: 'Nguyệt tướng, thiên bàn và Tứ Khóa',
      },
    ],
  },
  {
    name: 'Thái Ất Thần Số',
    methods: [
      {
        name: 'Niên Kế',
        path: '/nghien-cuu/lab?method=TAKE_TONG_ZONG_YEAR',
        coverage: 'Tích số và cục theo ba bản',
      },
      {
        name: 'Nguyệt Kế',
        path: '/nghien-cuu/lab?method=TAKE_TONG_ZONG_MONTH',
        coverage: 'Tích số và cục theo ba bản',
      },
      { name: 'Nhật Kế' },
      { name: 'Thời Kế' },
    ],
  },
  {
    name: 'Lục Hào',
    methods: [
      { name: 'Nạp Giáp', path: '/luc-hao', coverage: 'Can, chi, ngũ hành và Lục Thân từng hào' },
      { name: 'Bát Cung', path: '/luc-hao', coverage: 'Xếp quẻ vào tám cung theo Kinh Phòng' },
      { name: 'Thế Ứng', path: '/luc-hao', coverage: 'Định vị Thế và Ứng theo bậc quẻ' },
    ],
  },
  {
    name: 'Huyền Không',
    methods: [
      { name: 'Phi Tinh', path: '/huyen-khong', coverage: 'Bàn phi tinh năm theo Lập Xuân' },
      {
        name: 'Vận bàn Tam Nguyên',
        path: '/nghien-cuu/lab?method=XUAN_KONG_PERIOD',
        coverage: 'Phi thuận theo vận 20 năm',
      },
      { name: 'Đại Quái' },
      { name: 'Lục Pháp' },
    ],
  },
  {
    name: 'Thất Chính Tứ Dư',
    methods: [
      { name: 'Thất Chính thiên văn', path: '/thien-van', coverage: 'Vị trí biểu kiến của bảy thiên thể' },
      { name: 'Các phương pháp tinh mệnh' },
      { name: 'Hệ thống Quả Lão' },
    ],
  },
]

export function ResearchScreen() {
  return (
    <section className="platform-stack">
      <div className="systems-layout research-systems">
        {subjects.map(({ name, methods }) => (
          <section key={name} className="panel search-panel system-group">
            <h2>{name}</h2>
            <ul>
              {methods.map((item) => (
                <li key={item.name}>
                  {item.path ? <NavLink to={item.path}>{item.name}</NavLink> : <span>{item.name}</span>}
                  <small>{item.coverage ?? 'Chờ đối chiếu quy tắc'}</small>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <NavLink to="/thuat-so">Danh mục 85 hạng mục</NavLink>
    </section>
  )
}

const yao = [
  [6, 'Lão Âm · động'],
  [7, 'Thiếu Dương · tĩnh'],
  [8, 'Thiếu Âm · tĩnh'],
  [9, 'Lão Dương · động'],
] as const

export function LiuYaoScreen() {
  const [values, setValues] = useState([6, 7, 7, 7, 7, 7])
  const calculation = useMutation({
    mutationFn: (lines: number[]) => chartRequest<LiuYaoResult>('research/liu-yao', { lines }),
  })
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    calculation.mutate(values)
  }
  const result = calculation.data

  return (
    <section className="platform-stack">
      <form className="panel search-panel research-form" onSubmit={submit}>
        <fieldset>
          <legend>Sáu hào từ dưới lên</legend>
          <div className="research-line-inputs">
            {values.map((value, index) => (
              <label key={index}>
                Hào {index + 1}
                <select
                  value={value}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    setValues((current) =>
                      current.map((item, position) => (position === index ? next : item)),
                    )
                  }}
                >
                  {yao.map(([code, label]) => (
                    <option key={code} value={code}>
                      {code} · {label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="primary-button" disabled={calculation.isPending}>
          Lập quẻ
        </button>
      </form>
      {calculation.error && (
        <p className="error" role="alert">
          {calculation.error.message}
        </p>
      )}
      {result && (
        <div className="systems-layout">
          <Hexagram title="Quẻ chủ" board={result.base} input={result.input} />
          {result.transformed && <Hexagram title="Quẻ biến" board={result.transformed} />}
          <section className="panel search-panel">
            <h2>Các bước tính</h2>
            <ol>
              <li>
                Đọc hào từ dưới lên. Quẻ chủ có mã <code>{result.base.code}</code>.
              </li>
              {result.transformed ? (
                <li>
                  Đảo hào động 6 hoặc 9 để được mã quẻ biến <code>{result.transformed.code}</code>.
                </li>
              ) : (
                <li>Cả sáu hào tĩnh.</li>
              )}
              <li>
                Xếp quẻ chủ vào cung {result.base.palace}, bậc {result.base.rank}, rồi an Thế và Ứng.
              </li>
              <li>
                Nạp Can Chi theo nội quái và ngoại quái. Lục Thân của hai quẻ quy chiếu hành{' '}
                {result.base.palaceElement} của quẻ chủ.
              </li>
            </ol>
            <small>{result.ruleVersion}</small>
          </section>
        </div>
      )}
      <p className="research-refs">
        <a href="https://ctext.org/book-of-changes">Chu Dịch</a> ·{' '}
        <a href="https://github.com/TaoracleHQ/najia/tree/108d13a5a2c374376718d2df710c3711275a3c49">
          Đối chứng Nạp Giáp
        </a>
      </p>
    </section>
  )
}

function Hexagram({ title, board, input }: { title: string; board: Board; input?: number[] }) {
  return (
    <section className="panel search-panel">
      <h2>
        {title} · {board.name} <span lang="zh-Hant">{board.han}</span>
      </h2>
      <p>
        Quẻ {board.number} · Cung {board.palace} · {board.rank} · {board.palaceElement}
      </p>
      <p>
        {board.upper} trên · {board.lower} dưới
      </p>
      <div className="table-scroll">
        <table className="research-hexagram">
          <thead>
            <tr>
              <th>Hào</th>
              <th>Âm dương</th>
              <th>Can Chi</th>
              <th>Hành</th>
              <th>Lục Thân</th>
              <th>Vị</th>
            </tr>
          </thead>
          <tbody>
            {board.lines
              .slice()
              .reverse()
              .map((line) => {
                const value = input?.[line.position - 1]
                const moving = value === 6 || value === 9
                const mark =
                  line.position === board.worldLine
                    ? 'Thế'
                    : line.position === board.responseLine
                      ? 'Ứng'
                      : ''
                return (
                  <tr key={line.position}>
                    <th scope="row">{line.position}</th>
                    <td>
                      <span className={line.yang ? 'yao-mark' : 'yao-mark yao-yin'} aria-hidden="true">
                        <i />
                        <i />
                      </span>
                      <small>
                        {line.yang ? 'Dương' : 'Âm'}
                        {moving && ' động'}
                      </small>
                    </td>
                    <td>
                      {line.stem} {line.branch}
                    </td>
                    <td>{line.element}</td>
                    <td>{line.relative}</td>
                    <td>{mark || '—'}</td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short',
})

export function AnnualStarsScreen() {
  const calculation = useMutation({
    mutationFn: (input: { date: string; time: string }) =>
      chartRequest<AnnualStars>('research/annual-stars', input),
  })
  const result = calculation.data
  return (
    <section className="platform-stack">
      <form
        className="panel search-panel research-form"
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          calculation.mutate({ date: String(form.get('date')), time: String(form.get('time')) })
        }}
      >
        <div className="research-date-inputs">
          <label>
            Ngày xem <input name="date" type="date" min={firstDate} max={lastDate} required />
          </label>
          <label>
            Giờ xem (UTC+7) <HourInput defaultValue="12:00" required />
          </label>
        </div>
        <button className="primary-button" disabled={calculation.isPending}>
          Lập bàn Phi Tinh năm
        </button>
      </form>
      {calculation.error && (
        <p className="error" role="alert">
          {calculation.error.message}
        </p>
      )}
      {result && (
        <section className="panel search-panel">
          <h2>Phi Tinh năm {result.solarYear}</h2>
          <p>
            Lập Xuân bắt đầu {vietnamTime.format(new Date(result.yearStarts))} (UTC+7). Trung cung số{' '}
            {result.centerStar}.
          </p>
          <table className="flying-stars-board" aria-label="Bàn Phi Tinh năm">
            <caption>Nam ở trên</caption>
            <tbody>
              {[0, 3, 6].map((index) => (
                <tr key={index}>
                  {result.palaces.slice(index, index + 3).map((palace) => (
                    <td key={palace.direction}>
                      <span>{palace.direction}</span>
                      <strong>{palace.star}</strong>
                      <small>{palace.name}</small>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>Phi theo thứ tự Trung cung, Tây Bắc, Tây, Đông Bắc, Nam, Bắc, Tây Nam, Đông, Đông Nam.</p>
          <small>{result.ruleVersion}</small>
        </section>
      )}
      <p className="research-refs">
        <a href="https://www.fengshuiweb.co.uk/advice/flyingstars2026.htm">Bảng đối chứng 2026</a> ·{' '}
        <a href="https://www.fengshuiweb.co.uk/advice/flyingstars2025.htm">Bảng đối chứng 2025</a>
      </p>
    </section>
  )
}
