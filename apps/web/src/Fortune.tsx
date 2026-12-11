import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useLocation } from 'react-router'
import { branches, firstDate, lastDate, lunarLabel } from './api'
import { LeapPolicySelect, readLeapPolicy } from './LeapPolicy'
import { Chart } from './Chart'
import { AnnualForm } from './Annual'
import { chartRequest, palaceNames } from './natal'
import type { Birth, FortuneView, Gender } from './natal'

export function FortuneScreen() {
  const restored = (useLocation().state as { birth?: Birth; forecastYear?: string } | null)
  const birth = restored?.birth
  const [natal, setNatal] = useState(true)
  const [annual, setAnnual] = useState(true)
  const [monthly, setMonthly] = useState(false)
  const [periods, setPeriods] = useState(true)
  const request = useMutation({
    mutationFn: (body: { birth: Birth; year: number; month: number }) => chartRequest<FortuneView>('fortune', body),
  })
  const output = request.data?.fortune

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const date = birth?.lunarDate ? { lunarDate: birth.lunarDate } : { date: String(fields.get('date')) }
    request.mutate({ birth: { ...date, time: String(fields.get('time')), gender: String(fields.get('gender')) as Gender, leapPolicy: readLeapPolicy(fields) },
      year: Number(fields.get('year')), month: Number(fields.get('month')) })
  }

  return <>
    <div className="page-heading"><h1>Sao lưu &amp; vận hạn</h1></div>
    <AnnualForm initialDate={birth?.date} initialGender={birth?.gender} initialYear={restored?.forecastYear}/>
    <details className="panel search-panel search-results silk-panel">
    <summary>Sao lưu · Đại hạn và Tiểu hạn</summary>
    <form className="panel search-panel" onSubmit={submit}>
      <div className="search-fields">
        {birth?.lunarDate ? <p>Ngày sinh âm lịch {lunarLabel(birth.lunarDate)}</p> :
          <label>Ngày sinh dương lịch<input name="date" type="date" min={firstDate} max={lastDate} defaultValue={birth?.date} required/></label>}
        <label>Giờ sinh<input name="time" type="time" defaultValue={birth?.time} required/></label>
        <label>Giới tính<select name="gender" required defaultValue={birth?.gender ?? ''}>
          <option value="">Chọn giới tính</option><option value="MALE">Nam</option><option value="FEMALE">Nữ</option></select></label>
        <LeapPolicySelect defaultValue={birth?.leapPolicy}/>
        <label>Năm âm lịch xem<input name="year" type="number" min="1989" max="2049"
          defaultValue={restored?.forecastYear || Math.min(2049, new Date().getFullYear())} required/></label>
        <label>Tháng âm lịch xem<input name="month" type="number" min="1" max="12" defaultValue={1} required/></label>
      </div>
      <button type="submit" className="primary-button" disabled={request.isPending}>Xem sao lưu</button>
    </form>
    {request.error && <p className="error" role="alert">{request.error.message}</p>}
    {output && request.data && <>
      <section className="panel search-panel search-results silk-panel">
        <h2>{output.year} · {output.canChi} · {output.nominalAge} tuổi mụ</h2>
        <dl className="calculation-facts">
          <div><dt>Lưu niên</dt><dd>{branches[output.annualBranch]}</dd></div>
          <div><dt>Tiểu hạn</dt><dd>{branches[output.minorBranch]}</dd></div>
          <div><dt>Lưu nguyệt · tháng {output.month}</dt><dd>{branches[output.monthBranch]}</dd></div>
          <div><dt>Đại hạn</dt><dd>{output.decade
            ? `${output.decade.fromAge}–${output.decade.throughAge} tuổi · ${palaceNames[output.decade.palaceIndex]} (${branches[output.decade.branch]})`
            : 'Tuổi xem chưa vào Đại hạn'}</dd></div>
        </dl>
        <div className="chart-actions">
          <label><input type="checkbox" checked={natal} onChange={e => setNatal(e.target.checked)}/> Sao gốc</label>
          <label><input type="checkbox" checked={annual} onChange={e => setAnnual(e.target.checked)}/> Sao lưu niên</label>
          <label><input type="checkbox" checked={monthly} onChange={e => setMonthly(e.target.checked)}/> Sao lưu nguyệt</label>
          <label><input type="checkbox" checked={periods} onChange={e => setPeriods(e.target.checked)}/> Đại hạn và Tiểu hạn</label>
        </div>
      </section>
      <div className="chart-frame"><Chart result={request.data.natal} chart={request.data.natal.chart} forecastYear={String(output.year)}
        transits={[...annual ? output.annualStars : [], ...monthly ? output.monthlyStars : []]} showNatal={natal}
        highlight={periods ? [output.minorBranch, ...(output.decade ? [output.decade.branch] : [])] : []}/></div>
    </>}
    </details>
  </>
}
