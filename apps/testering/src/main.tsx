import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { Verification } from './Verification'
import './style.css'

interface Snapshot {
  status: string
  observedAt: string
  uptimeSeconds: number | null
  cpuFraction: number | null
  heapBytes: number | null
  liveThreads: number | null
}

function SystemHealth() {
  const [snapshot, setSnapshot] = useState<Snapshot>()
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    fetch('/api/v1/internal/diagnostics/health', { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải chỉ số hệ thống.')
        setSnapshot((await response.json()) as Snapshot)
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSnapshot(undefined)
          setError(error instanceof Error ? error.message : 'Không thể tải chỉ số hệ thống.')
        }
      })
    return () => controller.abort()
  }, [refresh])

  const metrics = [
    ['Thời gian hoạt động', snapshot?.uptimeSeconds, 'giây', 1],
    ['CPU tiến trình', snapshot?.cpuFraction, '%', 100],
    ['Bộ nhớ heap JVM', snapshot?.heapBytes, 'MiB', 1 / (1024 * 1024)],
    ['Luồng JVM', snapshot?.liveThreads, '', 1],
  ] as const

  return (
    <main>
      <div className="heading">
        <div>
          <h1>Giám sát hệ thống</h1>
          <p>Chỉ số Spring Boot Actuator và Micrometer.</p>
        </div>
        <button onClick={() => setRefresh(refresh + 1)}>Làm mới</button>
      </div>
      {error && <p role="alert">{error}</p>}
      <section aria-label="Trạng thái dịch vụ" className="status">
        <strong>{snapshot?.status ?? 'Chưa có dữ liệu'}</strong>
        {snapshot && (
          <time dateTime={snapshot.observedAt}>{new Date(snapshot.observedAt).toLocaleString('vi-VN')}</time>
        )}
      </section>
      <section aria-label="Chỉ số tiến trình" className="metrics">
        {metrics.map(([label, value, unit, multiplier]) => (
          <article key={label}>
            <h2>{label}</h2>
            <p>
              {value == null
                ? 'Chưa có dữ liệu'
                : `${(value * multiplier).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} ${unit}`}
            </p>
          </article>
        ))}
      </section>
    </main>
  )
}

function Testering() {
  const checks = window.location.pathname === '/api/testering/checks'
  return (
    <>
      <header>
        <a href="/api/testering">TuVi Testering</a>
        <a href="/api/testering/health" aria-current={!checks ? 'page' : undefined}>
          Giám sát hệ thống
        </a>
        <a href="/api/testering/checks" aria-current={checks ? 'page' : undefined}>
          Kiểm thử tự động
        </a>
      </header>
      {checks ? <Verification /> : <SystemHealth />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Testering />)
