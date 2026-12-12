import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { firstDate, lastDate } from './api'
import { HourInput } from './DateFields'
import { chartRequest } from './natal'
import type { components } from './calendar-api.generated'

type Method = components['schemas']['ResearchMethod']
type Input = components['schemas']['ResearchInput']
type Batch = components['schemas']['ResearchBatch']

function parseBatch(raw: string, requiresGender: boolean): Input[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (!lines.length || lines.length > 64) throw new Error('Nhập từ 1 đến 64 dòng.')
  return lines.map((line, index) => {
    const [date = '', time = '', sex, ...extra] = line.split(/\s+/)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) ||
      (sex && sex !== 'nam' && sex !== 'nữ') ||
      (requiresGender && !sex) ||
      extra.length
    ) {
      throw new Error(
        `Dòng ${index + 1} cần đúng định dạng ngày giờ${requiresGender ? ' và giới tính' : ''}.`,
      )
    }
    return { date, time, ...(sex ? { gender: sex === 'nam' ? 'MALE' : 'FEMALE' } : {}) }
  })
}

export function ResearchLabScreen() {
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<'single' | 'batch'>('single')
  const [inputError, setInputError] = useState('')
  const methods = useQuery({
    queryKey: ['research-methods'],
    queryFn: () => chartRequest<Method[]>('research/methods'),
    staleTime: Infinity,
  })
  const method = methods.data?.find(({ id }) => id === params.get('method')) ?? methods.data?.[0]
  const calculation = useMutation({
    mutationFn: ({ method, inputs }: { method: Method; inputs: Input[] }) =>
      chartRequest<Batch>('research/batch', { method: method.id, version: method.version, inputs }),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!method) return
    setInputError('')
    const form = new FormData(event.currentTarget)
    try {
      const inputs =
        mode === 'batch'
          ? parseBatch(String(form.get('births')), method.requiresGender)
          : [
              {
                date: String(form.get('date')),
                time: String(form.get('time')),
                ...(method.requiresGender ? { gender: form.get('gender') as Input['gender'] } : {}),
              },
            ]
      calculation.mutate({ method, inputs })
    } catch (error) {
      setInputError(error instanceof Error ? error.message : 'Kiểm tra lại dữ liệu nhập.')
    }
  }

  const result = calculation.data
  return (
    <section className="platform-stack">
      <Link to="/nghien-cuu">Tất cả phương pháp</Link>
      {methods.isPending && <p role="status">Đang tải quy tắc</p>}
      {methods.error && (
        <p role="alert" className="error">
          {methods.error.message}
        </p>
      )}
      {method && (
        <form className="panel search-panel research-form" onSubmit={submit}>
          <label>
            Phương pháp
            <select
              value={method.id}
              onChange={(event) => {
                setParams({ method: event.currentTarget.value })
                setInputError('')
                calculation.reset()
              }}
            >
              {methods.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <div className="research-date-inputs">
            <label>
              Chế độ tính
              <select
                value={mode}
                onChange={(event) => {
                  setMode(event.target.value === 'batch' ? 'batch' : 'single')
                  setInputError('')
                  calculation.reset()
                }}
              >
                <option value="single">Một thời điểm</option>
                <option value="batch">Hàng loạt</option>
              </select>
            </label>
          </div>
          {mode === 'batch' ? (
            <label>
              Dữ liệu hàng loạt
              <textarea
                name="births"
                rows={5}
                maxLength={4096}
                placeholder={method.requiresGender ? '2026-02-05 12:00 nữ' : '2026-02-05 12:00'}
                aria-describedby="research-batch-format"
                required
              />
              <small id="research-batch-format">
                Tối đa 64 dòng. Mỗi dòng nhập YYYY-MM-DD HH:mm{method.requiresGender ? ' nam/nữ' : ''}{' '}
                (UTC+7).
              </small>
            </label>
          ) : (
            <div className="research-date-inputs">
              <label>
                Ngày <input type="date" name="date" min={firstDate} max={lastDate} required />
              </label>
              <label>
                Giờ (UTC+7) <HourInput defaultValue="12:00" required />
              </label>
              {method.requiresGender && (
                <label>
                  Giới tính dùng khi an sao
                  <select name="gender" required defaultValue="">
                    <option value="" disabled>
                      Chọn
                    </option>
                    <option value="MALE">Nam</option>
                    <option value="FEMALE">Nữ</option>
                  </select>
                </label>
              )}
            </div>
          )}
          <small>
            <code>{method.version}</code> · <a href={method.source}>Nguồn đối chiếu</a>
          </small>
          <button className="primary-button" disabled={calculation.isPending}>
            {calculation.isPending ? 'Đang tính' : 'Tính kết quả'}
          </button>
        </form>
      )}
      {(inputError || calculation.error) && (
        <p className="error" role="alert">
          {inputError || calculation.error?.message}
        </p>
      )}
      {result && (
        <section className="panel search-panel platform-stack" aria-label="Kết quả nghiên cứu">
          <h2>{result.method.label}</h2>
          <small>
            {result.method.version} · {result.calendarVersion} · {result.solarTermsVersion}
          </small>
          <p>
            {result.rows.length} dòng · {result.uniqueInputs} đầu vào khác nhau
          </p>
          {result.rows.map((row) => (
            <details key={row.index} open={result.rows.length === 1}>
              <summary>
                Dòng {row.index} · {row.input.date} · {row.input.time.slice(0, 5)}
                {row.error && ' · Lỗi'}
              </summary>
              {row.error && <p className="error">{row.error}</p>}
              {row.result && (
                <>
                  <div className="systems-layout">
                    {row.result.sections.map(({ title, cells }) => (
                      <section key={title} className="system-group">
                        <h3>{title}</h3>
                        <dl className="research-result-cells">
                          {cells.map(({ id, label, value }) => (
                            <div key={id}>
                              <dt>{label}</dt>
                              <dd>{value}</dd>
                            </div>
                          ))}
                        </dl>
                      </section>
                    ))}
                  </div>
                  <h3>Các bước tính</h3>
                  <ol>
                    {row.result.trace.map((step, index) => (
                      <li key={index}>{step}</li>
                    ))}
                  </ol>
                </>
              )}
            </details>
          ))}
        </section>
      )}
    </section>
  )
}
