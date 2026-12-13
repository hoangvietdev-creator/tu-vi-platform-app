import { useText } from './language'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useLocation } from 'react-router'
import { branches, firstDate, lastDate, lunarLabel } from './api'
import { LeapPolicySelect, readLeapPolicy } from './LeapPolicy'
import { HourInput, YearInput } from './DateFields'
import { Chart } from './Chart'
import { AnnualResults } from './Annual'
import {
  currentVietnamYear,
  firstAnnualDay,
  lunarYearFor,
  vanNienForBranches,
  vanNienVersion,
  yearPair,
} from './annual-rules'
import { chartRequest, palaceNames } from './natal'
import type { Birth, FortuneView, Gender } from './natal'

export function FortuneScreen() {
  const t = useText()
  const restored = useLocation().state as { birth?: Birth; forecastYear?: string } | null
  const birth = restored?.birth
  const currentYear = currentVietnamYear()
  const [natal, setNatal] = useState(true)
  const [annual, setAnnual] = useState(true)
  const [monthly, setMonthly] = useState(false)
  const [periods, setPeriods] = useState(true)
  const [selection, setSelection] = useState<{
    birthYear: number
    year: number
    gender: Gender
    birth?: Birth
    month: number
  }>()
  const [invalid, setInvalid] = useState('')
  const request = useMutation({
    mutationFn: (body: { birth: Birth; year: number; month: number }) =>
      chartRequest<FortuneView>('fortune', body),
  })
  const output = request.data?.fortune

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const date = String(fields.get('date') ?? '')
    const time = String(fields.get('time') ?? '')
    const year = Number(fields.get('year'))
    const month = Number(fields.get('month'))
    const gender = String(fields.get('gender')) as Gender
    const birthYear = birth?.lunarDate?.year ?? lunarYearFor(date)
    if (birthYear === undefined || year < birthYear) {
      setInvalid('Năm xem phải từ năm sinh âm lịch trở đi.')
      return
    }
    setInvalid('')
    request.reset()
    const dateInput = birth?.lunarDate ? { lunarDate: birth.lunarDate } : { date }
    const canCalculate = Boolean(time && (birth?.lunarDate || (date >= firstDate && date <= lastDate)))
    const natalBirth: Birth | undefined = canCalculate
      ? { ...dateInput, time, gender, leapPolicy: readLeapPolicy(fields) }
      : undefined
    setSelection({ birthYear, year, gender, birth: natalBirth, month })
    if (natalBirth) request.mutate({ birth: natalBirth, year, month })
  }

  return (
    <>
      <form className="panel search-panel silk-panel" onSubmit={submit}>
        <div className="search-fields">
          {birth?.lunarDate ? (
            <p>Ngày sinh âm lịch {lunarLabel(birth.lunarDate)}</p>
          ) : (
            <label>
              {t('Ngày sinh dương lịch')}
              <input
                name="date"
                type="date"
                min={firstAnnualDay}
                max={lastDate}
                defaultValue={birth?.date}
                required
              />
            </label>
          )}
          <label>
            {t('Giờ sinh')}
            <HourInput defaultValue={birth?.time} />
          </label>
          <label>
            {t('Giới tính')}
            <select name="gender" required defaultValue={birth?.gender ?? ''}>
              <option value="">Chọn giới tính</option>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
            </select>
          </label>
          <LeapPolicySelect defaultValue={birth?.leapPolicy} />
          <label>
            {t('Năm xem sao hạn')}
            <YearInput name="year" defaultValue={restored?.forecastYear || currentYear} />
          </label>
          <label>
            {t('Tháng âm lịch xem')}
            <select name="month" defaultValue={1}>
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit" className="primary-button" disabled={request.isPending}>
          {t('Xem niên vận và sao lưu')}
        </button>
      </form>
      <VanNienByBranch />
      {invalid && (
        <p className="error" role="alert">
          {invalid}
        </p>
      )}
      {selection && (
        <AnnualResults
          key={`${selection.birthYear}-${selection.gender}-${selection.year}`}
          currentYear={currentYear}
          birthYear={selection.birthYear}
          gender={selection.gender}
          selectedYear={selection.year}
          onSelectYear={(year) => {
            if (selection.birth && year >= selection.birthYear) {
              request.mutate({ birth: selection.birth, year, month: selection.month })
            }
          }}
        />
      )}
      {request.isPending && <p role="status">Đang tính sao lưu…</p>}
      {request.error && (
        <p className="error" role="alert">
          {request.error.message}
        </p>
      )}
      {output && request.data && (
        <>
          <section className="panel search-panel search-results silk-panel">
            <h2>{t('Sao lưu · Đại hạn và Tiểu hạn')}</h2>
            <p>
              {output.year} · {output.canChi} · {output.nominalAge} tuổi mụ
            </p>
            <dl className="calculation-facts">
              <div>
                <dt>Lưu niên</dt>
                <dd>{branches[output.annualBranch]}</dd>
              </div>
              <div>
                <dt>Tiểu hạn</dt>
                <dd>{branches[output.minorBranch]}</dd>
              </div>
              <div>
                <dt>Lưu nguyệt · tháng {output.month}</dt>
                <dd>{branches[output.monthBranch]}</dd>
              </div>
              <div>
                <dt>Đại hạn</dt>
                <dd>
                  {output.decade
                    ? `${output.decade.fromAge}–${output.decade.throughAge} tuổi · ${palaceNames[output.decade.palaceIndex]} (${branches[output.decade.branch]})`
                    : 'Tuổi xem chưa vào Đại hạn'}
                </dd>
              </div>
            </dl>
            <div className="chart-actions">
              <label>
                <input type="checkbox" checked={natal} onChange={(e) => setNatal(e.target.checked)} /> Sao gốc
              </label>
              <label>
                <input type="checkbox" checked={annual} onChange={(e) => setAnnual(e.target.checked)} /> Sao
                lưu niên
              </label>
              <label>
                <input type="checkbox" checked={monthly} onChange={(e) => setMonthly(e.target.checked)} /> Sao
                lưu nguyệt
              </label>
              <label>
                <input type="checkbox" checked={periods} onChange={(e) => setPeriods(e.target.checked)} /> Đại
                hạn và Tiểu hạn
              </label>
            </div>
          </section>
          <div className="chart-frame">
            <Chart
              result={request.data.natal}
              chart={request.data.natal.chart}
              forecastYear={String(output.year)}
              transits={[...(annual ? output.annualStars : []), ...(monthly ? output.monthlyStars : [])]}
              showNatal={natal}
              highlight={
                periods ? [output.minorBranch, ...(output.decade ? [output.decade.branch] : [])] : []
              }
            />
          </div>
        </>
      )}
    </>
  )
}

function VanNienByBranch() {
  const [birth, setBirth] = useState('')
  const [year, setYear] = useState(String(yearPair(currentVietnamYear()).branch))
  return (
    <details className="panel search-panel silk-panel">
      <summary>Vận niên theo Địa Chi · Hóa Cầm Chưởng</summary>
      <div className="search-fields">
        <label>
          Địa Chi năm sinh
          <select value={birth} onChange={(event) => setBirth(event.target.value)}>
            <option value="">Chọn địa chi</option>
            {branches.map((name, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Địa Chi năm xem
          <select value={year} onChange={(event) => setYear(event.target.value)}>
            {branches.map((name, index) => (
              <option key={name} value={index}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <output aria-label="Vận niên Hóa Cầm Chưởng">
          {!!birth && vanNienForBranches(Number(birth), Number(year))}
        </output>
      </div>
      <small>{vanNienVersion} · Đếm từ chi năm xem về chi năm sinh</small>
    </details>
  )
}
