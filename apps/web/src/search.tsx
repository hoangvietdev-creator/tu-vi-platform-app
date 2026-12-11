import { SearchExport } from './SearchExport'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useLocation } from 'react-router'
import { useWorkspace } from './workspace'
import type { CalendarFilters } from './workspace'
import { useQuery } from '@tanstack/react-query'
import { branches, calendarRequest, dateLabel, firstDate, intervalLabel, lastDate, lunarLabel } from './api'
import type { SearchInput, SearchPage } from './api'
import { Icon } from './icons'

function BranchSelect({ label, name, initial }: { label: string; name: string; initial?: number | null }) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={initial ?? ''}>
        <option value="">Tất cả</option>
        {branches.map((branch, index) => (
          <option key={branch} value={index}>
            {branch}
          </option>
        ))}
      </select>
    </label>
  )
}

export function CalendarSearchScreen() {
  const restored = (useLocation().state as { filters?: CalendarFilters } | null)?.filters
  const { saveSearch } = useWorkspace()
  const [feedback, setFeedback] = useState('')
  const [filters, setFilters] = useState<Omit<SearchInput, 'after' | 'limit'> | null>(restored ?? null)
  const [cursors, setCursors] = useState<(string | null)[]>([null])
  const after = cursors.at(-1) ?? null
  const query = useQuery({
    queryKey: ['calendar-search', filters, after],
    enabled: filters !== null,
    queryFn: ({ signal }) => calendarRequest<SearchPage>('search', { ...filters, after, limit: 25 }, signal),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback('')
    const form = new FormData(event.currentTarget)
    const text = (key: string) => String(form.get(key) ?? '')
    const number = (key: string) => (text(key) ? Number(text(key)) : null)
    const next = {
      from: text('from'),
      through: text('through'),
      lunarMonth: number('lunarMonth'),
      lunarDay: number('lunarDay'),
      yearBranch: number('yearBranch'),
      dayBranch: number('dayBranch'),
      hourBranch: number('hourBranch'),
      leap: text('leap') ? text('leap') === 'yes' : null,
    }
    if (JSON.stringify(next) === JSON.stringify(filters) && after === null) void query.refetch()
    setFilters(next)
    setCursors([null])
  }

  const page = query.data?.page
  return (
    <>
      <section className="panel search-panel">
        <div className="panel-heading">
          <span className="icon-frame">
            <Icon name="search" />
          </span>
          <div>
            <h2>Điều kiện truy xuất</h2>
            <p>Các điều kiện đã chọn phải đồng thời thỏa mãn.</p>
          </div>
        </div>
        <form onSubmit={submit}>
          <div className="search-fields">
            <label>
              Từ ngày
              <input
                name="from"
                type="date"
                min={firstDate}
                max={lastDate}
                defaultValue={restored?.from ?? '2025-01-01'}
                required
              />
            </label>
            <label>
              Đến ngày
              <input
                name="through"
                type="date"
                min={firstDate}
                max={lastDate}
                defaultValue={restored?.through ?? '2025-12-31'}
                required
              />
            </label>
            <label>
              Ngày âm
              <input
                name="lunarDay"
                type="number"
                defaultValue={restored?.lunarDay ?? ''}
                min={1}
                max={30}
                placeholder="Tất cả"
              />
            </label>
            <label>
              Tháng âm
              <input
                name="lunarMonth"
                type="number"
                defaultValue={restored?.lunarMonth ?? ''}
                min={1}
                max={12}
                placeholder="Tất cả"
              />
            </label>
            <label>
              Loại tháng
              <select name="leap" defaultValue={restored?.leap == null ? '' : restored.leap ? 'yes' : 'no'}>
                <option value="">Tất cả</option>
                <option value="yes">Tháng nhuận</option>
                <option value="no">Tháng thường</option>
              </select>
            </label>
            <BranchSelect name="yearBranch" initial={restored?.yearBranch} label="Địa chi năm" />
            <BranchSelect name="dayBranch" initial={restored?.dayBranch} label="Địa chi ngày" />
            <BranchSelect name="hourBranch" initial={restored?.hourBranch} label="Khung giờ hiển thị" />
          </div>
          <button type="submit" className="primary-button" disabled={query.isFetching}>
            <Icon name="search" size={16} /> {query.isFetching ? 'Đang tìm…' : 'Tìm ngày'}
          </button>
        </form>
      </section>
      {query.isError && (
        <p className="error" role="alert">
          {query.error.message}
        </p>
      )}
      {feedback && <p role="status">{feedback}</p>}
      {page && (
        <section className="panel search-panel search-results">
          <div className="result-heading">
            <div>
              <h2>Kết quả truy xuất</h2>
              <p>
                Trang {cursors.length} · {page.matches.length} ngày
                {page.complete ? ' · Đã đến cuối danh sách' : ''}
              </p>
            </div>
          </div>
          {page.matches.length === 0 ? (
            <p role="status">Không có ngày nào phù hợp.</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Ngày dương</th>
                    <th>Ngày âm</th>
                    <th>Can Chi năm</th>
                    <th>Can Chi ngày</th>
                    <th>Khung giờ</th>
                  </tr>
                </thead>
                <tbody>
                  {page.matches.map(({ day, intervals }) => (
                    <tr key={day.solarDate}>
                      <td>{dateLabel(day.solarDate)}</td>
                      <td>{lunarLabel(day.lunarDate)}</td>
                      <td>{day.yearCanChi.label}</td>
                      <td>{day.dayCanChi.label}</td>
                      <td>
                        {intervals.map((interval) => (
                          <div key={interval.startInclusive}>
                            {interval.hourCanChi.label} · {intervalLabel(interval)}
                          </div>
                        ))}
                        {intervals.length === 0 && '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="pagination">
            {filters && <SearchExport query={filters} family="calendar" />}
            <button
              className="secondary-button"
              disabled={!filters}
              onClick={() => {
                if (filters)
                  setFeedback(
                    saveSearch(filters) ? 'Đã lưu truy vấn trên trình duyệt.' : 'Không lưu được truy vấn.',
                  )
              }}
            >
              Lưu truy vấn
            </button>
            <button
              className="secondary-button"
              disabled={cursors.length === 1}
              onClick={() => setCursors(cursors.slice(0, -1))}
            >
              Trang trước
            </button>
            <button
              className="secondary-button"
              disabled={page.nextAfter === null}
              onClick={() => setCursors([...cursors, page.nextAfter])}
            >
              Trang sau <Icon name="arrow" size={16} />
            </button>
          </div>
        </section>
      )}
    </>
  )
}
