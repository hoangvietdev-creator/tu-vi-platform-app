import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { branches, dateLabel } from './api'
import { normalizeName } from './catalog'
import type { Gender } from './natal'
import { YearInput } from './DateFields'
import {
  animals,
  annualRow,
  birthYearRange,
  currentVietnamYear,
  firstAnnualDay,
  fortunes,
  houseAge,
  limitAges,
  limitNames,
  lunarYearFor,
  maxAnnualYear,
  minAnnualYear,
  starCycle,
  yearPair,
  vanNienVersion,
} from './annual-rules'

export { currentVietnamYear } from './annual-rules'

export function AnnualResults({
  birthYear,
  gender,
  currentYear,
  selectedYear,
  onSelectYear,
}: {
  birthYear: number
  gender: Gender
  currentYear: number
  selectedYear?: number
  onSelectYear?: (year: number) => void
}) {
  const [year, setYear] = useState(selectedYear ?? currentYear)
  function chooseYear(value: number) {
    setYear(value)
    onSelectYear?.(value)
  }
  const result = annualRow(birthYear, year, gender)
  const span = birthYearRange(birthYear)
  const beginning = Math.max(minAnnualYear, currentYear - 10)
  const ending = Math.min(maxAnnualYear, currentYear + 10)
  const years = Array.from({ length: ending - beginning + 1 }, (_, i) => beginning + i)

  return (
    <>
      <section className="panel search-panel search-results silk-panel">
        <h2>
          Niên vận {year} · {result.canChi}
        </h2>
        <div className="table-scroll">
          <table className="annual-summary">
            <tbody>
              <tr>
                <th scope="row">{gender === 'MALE' ? 'Nam mạng' : 'Nữ mạng'}</th>
                <td>
                  {result.age > 0 ? `${result.age} tuổi mụ` : 'Chưa sinh'}
                  {span && (
                    <span className="annual-birth-span">
                      {' '}
                      (sinh từ {dateLabel(span.from)} đến {dateLabel(span.through)})
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">Sao</th>
                <td>{result.star ?? 'Ngoài độ tuổi của bảng'}</td>
              </tr>
              <tr>
                <th scope="row">Hạn</th>
                <td>{result.limit ?? 'Ngoài độ tuổi của bảng'}</td>
              </tr>
              <tr>
                <th scope="row">Vận niên</th>
                <td>{result.fortune ?? 'Chưa sinh'}</td>
              </tr>
              <tr>
                <th scope="row">Mạng</th>
                <td>{result.elements}</td>
              </tr>
              <tr>
                <th scope="row">Thiên Can</th>
                <td>{result.stem}</td>
              </tr>
              <tr>
                <th scope="row">Địa Chi</th>
                <td>{result.branch}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel search-panel search-results silk-panel">
        <h2>Tra cứu theo từng năm</h2>
        <div className="table-scroll annual-timeline">
          <table className="timeline-table">
            <thead>
              <tr>
                <th>Năm</th>
                <th>Can Chi</th>
                <th>Tuổi mụ</th>
                <th>Sao</th>
                <th>Hạn</th>
                <th>Vận niên</th>
              </tr>
            </thead>
            <tbody>
              {years.map((item) => {
                const row = annualRow(birthYear, item, gender)
                return (
                  <tr
                    key={item}
                    className={item === year ? 'timeline-current' : undefined}
                    onClick={() => chooseYear(item)}
                  >
                    <td>
                      <button
                        className="secondary-button"
                        type="button"
                        aria-pressed={item === year}
                        onClick={(event) => {
                          event.stopPropagation()
                          chooseYear(item)
                        }}
                      >
                        {item}
                      </button>
                    </td>
                    <td>{row.canChi}</td>
                    <td>{row.age > 0 ? row.age : '—'}</td>
                    <td>{row.star ?? '—'}</td>
                    <td>{row.limit ?? '—'}</td>
                    <td>{row.fortune ?? '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

export function HouseAgeScreen() {
  const [selection, setSelection] = useState<{ birth: number; year: number; horizon: number }>()
  const [error, setError] = useState('')
  return (
    <>
      <form
        className="panel search-panel silk-panel"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const birth = lunarYearFor(String(data.get('birthday')))
          const year = Number(data.get('year'))
          if (birth === undefined || year - birth + 1 < 18) {
            setError('Cần chọn năm xem từ 18 tuổi mụ trở đi.')
            return
          }
          setError('')
          setSelection({ birth, year, horizon: Number(data.get('horizon')) })
        }}
      >
        <div className="search-fields">
          <label>
            Ngày sinh dương lịch
            <input type="date" name="birthday" min={firstAnnualDay} max="2049-12-31" required />
          </label>
          <label>
            Năm dự kiến
            <YearInput name="year" defaultValue={currentVietnamYear()} max={2199} />
          </label>
          <label>
            Số năm sau{' '}
            <select name="horizon" defaultValue={10}>
              {[10, 20, 30, 40, 50].map((years) => (
                <option key={years} value={years}>
                  {years} năm
                </option>
              ))}
            </select>
          </label>
        </div>
        <button className="primary-button" type="submit">
          Xem tuổi làm nhà
        </button>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>
      {selection && (
        <section className="panel search-panel search-results silk-panel">
          <h2>
            Tuổi {yearPair(selection.birth).label} xem năm {selection.year}
          </h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Năm</th>
                  <th>Tuổi mụ</th>
                  <th>Tam Tai</th>
                  <th>Kim Lâu</th>
                  <th>Hoang Ốc</th>
                  <th>Cung tốt/xấu</th>
                  <th>Số điều phạm</th>
                  <th>Đánh giá</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: selection.horizon + 1 }, (_, index) => {
                  const year = selection.year + index
                  const row = houseAge(selection.birth, year)
                  return (
                    <tr key={year}>
                      <th scope="row">
                        {year} · {yearPair(year).label}
                      </th>
                      <td>{row.age}</td>
                      <td>{row.tamTai}</td>
                      <td>{row.kimLau}</td>
                      <td>{row.hoangOc}</td>
                      <td>{row.hoangOcCategory}</td>
                      <td>{row.violations}/3</td>
                      <td>
                        <strong className="house-assessment" data-violations={row.violations}>
                          {row.assessment}
                        </strong>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  )
}

export function AnnualCatalog({ filter }: { filter: string }) {
  const sections = [
    { name: 'Cửu Diệu', items: starCycle.MALE },
    { name: 'Niên hạn', items: limitNames.MALE },
    { name: 'Vận niên', items: fortunes },
    { name: 'Con giáp', items: branches.map((name, index) => name + ' · ' + animals[index]) },
  ]
  return (
    <div className="catalog-grid">
      {sections.map((section) => {
        const items = section.items.filter((item) =>
          normalizeName(item + ' ' + section.name).includes(normalizeName(filter)),
        )
        return (
          items.length > 0 && (
            <section className="panel catalog-group" key={section.name}>
              <h2>{section.name}</h2>
              <ul>
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          )
        )
      })}
    </div>
  )
}

type WeightTables = {
  years: number[]
  months: number[]
  days: number[]
  hours: number[]
  ruleVersion: string
}

export function ReferenceTables() {
  const weights = useQuery({
    queryKey: ['bone-weight', 'tables'],
    queryFn: async ({ signal }) => {
      const response = await fetch('/api/v1/bone-weight/tables', { signal })
      if (!response.ok) throw new Error('Chưa tải được các bảng Cân Xương.')
      return (await response.json()) as WeightTables
    },
  })
  const tables =
    weights.data &&
    ([
      ['Năm', weights.data.years, (index: number) => yearPair(index + 4).label],
      ['Tháng âm', weights.data.months, (index: number) => String(index + 1)],
      ['Ngày âm', weights.data.days, (index: number) => String(index + 1)],
      ['Giờ', weights.data.hours, (index: number) => branches[index]],
    ] as const)
  return (
    <>
      <section className="panel search-panel search-results silk-panel">
        <h2>Cân Xương · Bốn bảng cân lượng</h2>
        <p>
          Cộng số chỉ của năm âm, tháng âm, ngày âm và địa chi giờ. Mười chỉ bằng một lượng. Quy ước dùng cùng
          trọng lượng tháng thường phải được chọn riêng nếu sinh tháng nhuận.
        </p>
        {weights.error && (
          <p role="alert" className="error">
            {weights.error.message}
          </p>
        )}
        {tables && (
          <div className="weight-reference-grid">
            {tables.map(([title, values, name]) => (
              <details key={title}>
                <summary>
                  {title} · {values.length} mục
                </summary>
                <table>
                  <thead>
                    <tr>
                      <th>{title}</th>
                      <th>Chỉ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {values.map((value, i) => (
                      <tr key={i}>
                        <th scope="row">{name(i)}</th>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            ))}
          </div>
        )}
      </section>
      <section className="panel search-panel search-results silk-panel">
        <h2>Bát Tự · Tiết khí và Tứ trụ</h2>
        <p>
          Trụ năm lấy Lập Xuân. Trụ tháng đổi ở tiết đầu tháng. Trụ ngày theo ngày dân sự UTC+07:00. Can giờ
          được tính từ can ngày và địa chi giờ. Kết quả ghi can chi của từng trụ, âm dương can, hành can/chi,
          Tàng Can và Thập Thần theo can ngày.
        </p>
      </section>
      <section className="panel search-panel search-results silk-panel">
        <h2>Đánh giá cấu hình lá số</h2>
        <p>
          Sáu trục lần lượt dùng Quan Lộc, Tài Bạch, Phu Thê, Tật Ách, Phụ Mẫu và Phúc Đức. Chính tinh có độ
          sáng dùng M = 10, V = 8, Đ = 6, B = 4, H = 2. Mỗi cung lấy trung bình các sao có dữ liệu. Tổng hợp
          chỉ lấy trung bình các cung có điểm. Cung Vô Chính Diệu dùng 70% điểm của sao xung chiếu. Điểm tùy
          chỉnh dùng trọng số đã chọn.
        </p>
        <p>
          Truy xuất tối ưu chấm cả 12 cung theo thang độ sáng này. Vô Chính Diệu mượn chính tinh xung chiếu
          với hệ số 70%. Cung thiếu dữ liệu độ sáng nhận 0 điểm trong mô hình thử nghiệm. Các mục tiêu dùng
          bình quân gia quyền theo cung. Độ cân bằng lấy 10 trừ chênh lệch giữa cung cao nhất và thấp nhất.
        </p>
      </section>
      <section className="panel search-panel search-results silk-panel">
        <h2>Niên vận &amp; tuổi làm nhà</h2>
        <p>
          Tuổi mụ bằng năm âm lịch xem trừ năm âm lịch sinh cộng một. Sao Cửu Diệu lặp theo chu kỳ chín. Niên
          hạn tra đúng bảng tuổi đã đối chiếu, kể cả các ô chứa hai tuổi.
        </p>
        <p>
          Hóa Cầm Chưởng ({vanNienVersion}) lấy phần dư không âm của năm âm sinh trừ năm âm xem khi chia cho
          12. Chỉ số 0 là Ngưu Hồi Sơn. Ứng dụng đổi năm tại Tết âm lịch.
        </p>
        <p>
          <a href="https://lichngaytot.com/tu-vi/cach-tinh-sao-han-hang-nam-304-200278.html">
            Bảng Cửu Diệu và niên hạn
          </a>{' '}
          ·{' '}
          <a href="https://lichngaytot.com/tu-vi/bang-sao-han-nam-2024-304-222333.html">Đối chiếu năm 2024</a>
        </p>
        <details>
          <summary>Bảng chu kỳ Cửu Diệu Nam / Nữ</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Số dư tuổi mụ ÷ 9</th>
                  <th>Nam</th>
                  <th>Nữ</th>
                </tr>
              </thead>
              <tbody>
                {starCycle.MALE.map((star, i) => (
                  <tr key={star}>
                    <td>{(i + 1) % 9}</td>
                    <td>{star}</td>
                    <td>{starCycle.FEMALE[i]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <details>
          <summary>Bảng tuổi niên hạn Nam / Nữ</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Nam</th>
                  <th>Nữ</th>
                  <th>Tuổi mụ</th>
                </tr>
              </thead>
              <tbody>
                {limitAges.map((ages, i) => (
                  <tr key={limitNames.MALE[i]}>
                    <td>{limitNames.MALE[i]}</td>
                    <td>{limitNames.FEMALE[i]}</td>
                    <td>{ages.join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        <p>
          Tam Tai dùng nhóm tam hợp của chi năm sinh. Kim Lâu dùng số dư khi chia tuổi mụ cho chín. Hoang Ốc
          đi qua sáu cung, bắt đầu theo hàng chục tuổi và đếm tiếp theo số lẻ.
        </p>
        <p>
          <a href="https://lichngaytot.com/phong-thuy/han-hoang-oc-la-gi-284-217857.html">
            Sáu cung Hoang Ốc
          </a>{' '}
          ·{' '}
          <a href="https://lichngaytot.com/tu-vi/han-tam-tai-kim-lau-hoang-oc-2022-304-212954.html">
            Bảng đối chiếu Tam Tai, Kim Lâu và Hoang Ốc
          </a>
        </p>
      </section>
    </>
  )
}
