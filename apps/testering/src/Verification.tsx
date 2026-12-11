import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

interface Schedule {
  enabled: boolean
  intervalMinutes: number
  nextRunAt: string | null
}
interface Run {
  id: number
  startedAt: string
  trigger: 'MANUAL' | 'SCHEDULED'
  durationMs: number
  checks: { id: string; status: 'PASSED' | 'FAILED' | 'ERROR' }[]
}
interface Overview {
  schedule: Schedule
  runs: Run[]
}
const base = '/api/v1/internal/diagnostics/checks'
const checkNames: Record<string, string> = {
  'calendar-tet-2025': 'Quy đổi Tết Ất Tỵ',
  'calendar-leap-month': 'Quy đổi tháng nhuận',
  'natal-demo': 'An lá số ngày 15/06/1998',
  'bazi-demo': 'Tứ trụ ngày 15/06/1998',
  'bone-tet-2025': 'Cân Xương ngày Tết Ất Tỵ',
}
const statuses = { PASSED: 'Đạt', FAILED: 'Sai kết quả', ERROR: 'Lỗi tính toán' }
const dateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'medium',
  timeZone: 'Asia/Ho_Chi_Minh',
})

async function read(response: Response): Promise<Overview> {
  if (response.status === 401 || response.status === 403)
    throw new Error('Tài khoản cần quyền vận hành kiểm thử.')
  if (response.status === 404) throw new Error('Lịch kiểm thử cần cấu hình lưu trữ PostgreSQL.')
  if (!response.ok)
    throw new Error(
      response.status === 409 ? 'Một lượt kiểm thử đang chạy.' : 'Không tải được dữ liệu kiểm thử.',
    )
  return (await response.json()) as Overview
}

export function Verification() {
  const [overview, setOverview] = useState<Overview>()
  const [enabled, setEnabled] = useState(false)
  const [minutes, setMinutes] = useState('60')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refresh, setRefresh] = useState(0)

  function apply(value: Overview) {
    setOverview(value)
    setEnabled(value.schedule.enabled)
    setMinutes(String(value.schedule.intervalMinutes))
  }

  useEffect(() => {
    const request = new AbortController()
    fetch(base, { cache: 'no-store', signal: request.signal })
      .then(read)
      .then((value) => {
        apply(value)
        setError('')
      })
      .catch((error: Error) => {
        if (!request.signal.aborted) setError(error.message)
      })
    return () => request.abort()
  }, [refresh])

  async function change(path: '/run' | '/schedule', body?: object) {
    setLoading(true)
    setNotice('')
    setError('')
    try {
      const csrf = await fetch(base + '/csrf', { cache: 'no-store' })
      if (!csrf.ok) throw new Error('Tài khoản cần quyền vận hành kiểm thử.')
      const { header, token } = (await csrf.json()) as { header: string; token: string }
      apply(
        await read(
          await fetch(base + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', [header]: token },
            body: body ? JSON.stringify(body) : undefined,
          }),
        ),
      )
      setNotice(path === '/run' ? 'Đã chạy bộ đối chứng phía máy chủ.' : 'Đã lưu lịch kiểm thử.')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Không hoàn tất thao tác.')
    } finally {
      setLoading(false)
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void change('/schedule', { enabled, intervalMinutes: Number(minutes) })
  }

  return (
    <main>
      <div className="heading">
        <div>
          <h1>Kiểm thử tự động</h1>
          <p>Bộ ca đối chứng chạy trên máy chủ. Thời gian hiển thị theo giờ Việt Nam.</p>
        </div>
        <button type="button" onClick={() => setRefresh((current) => current + 1)} disabled={loading}>
          Làm mới lịch sử
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {overview && (
        <>
          <section className="verification-panel">
            <h2>Lịch kiểm thử</h2>
            <form onSubmit={save} className="schedule-form">
              <label>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(event) => setEnabled(event.target.checked)}
                />{' '}
                Bật lịch
              </label>
              <label>
                Chu kỳ (phút)
                <input
                  type="number"
                  value={minutes}
                  min="1"
                  max="10080"
                  required
                  onChange={(event) => setMinutes(event.target.value)}
                />
              </label>
              <button type="submit" disabled={loading}>
                Lưu lịch
              </button>
              <button type="button" disabled={loading} onClick={() => void change('/run')}>
                Chạy kiểm thử ngay
              </button>
            </form>
            <p>
              {overview.schedule.nextRunAt
                ? `Lượt kế tiếp: ${dateTime.format(new Date(overview.schedule.nextRunAt))}`
                : 'Lịch đang tắt.'}
            </p>
          </section>
          <section className="verification-panel">
            <h2>Lịch sử kiểm thử</h2>
            {overview.runs.length === 0 && <p>Chưa có lượt chạy.</p>}
            {overview.runs.map((run, index) => (
              <details key={run.id} open={index === 0 || undefined}>
                <summary>
                  <time dateTime={run.startedAt}>{dateTime.format(new Date(run.startedAt))}</time>
                  {' · '}
                  {run.trigger === 'MANUAL' ? 'Chạy ngay' : 'Theo lịch'}
                  {' · '}
                  {run.checks.filter((check) => check.status === 'PASSED').length}/{run.checks.length} đạt
                  {' · '}
                  {run.durationMs} ms
                </summary>
                <ul>
                  {run.checks.map((check) => (
                    <li key={check.id}>
                      {checkNames[check.id] ?? check.id} · {statuses[check.status]}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </section>
        </>
      )}
    </main>
  )
}
