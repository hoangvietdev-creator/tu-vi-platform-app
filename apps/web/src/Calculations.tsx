import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { NavLink } from 'react-router'
import { firstDate, lastDate } from './api'

import type { BaziResult, BoneResult } from './natal'

type Input = { date: string; time: string; repeatLeapMonth?: boolean }

function useCalculation<T>(path: string) {
  return useMutation({
    mutationFn: async (values: Input) => {
      const response = await fetch('/api/v1/' + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values),
      })
      if (!response.ok) {
        const error = await response.json().catch(() => null)
        throw new Error(error?.detail ?? 'Không tính được. Vui lòng thử lại.')
      }
      return await response.json() as T
    },
  })
}

function CalculationForm({ action, onSubmit, pending, bone }: {
  action: string; onSubmit: (values: Input) => void; pending: boolean; bone?: boolean
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onSubmit({ date: String(data.get('date')), time: String(data.get('time')), ...(bone && { repeatLeapMonth: data.has('repeatLeapMonth') }) })
  }
  return <form className="panel search-panel" onSubmit={submit}>
    <div className="search-fields">
      <label>Ngày sinh dương lịch<input name="date" type="date" min={firstDate} max={lastDate} required/></label>
      <label>Giờ sinh<input name="time" type="time" required/></label>
    </div>
    {bone && <label><input type="checkbox" name="repeatLeapMonth"/> Dùng cân lượng cùng số tháng khi là tháng nhuận</label>}
    <button type="submit" className="primary-button" disabled={pending}>{pending ? 'Đang tính…' : action}</button>
  </form>
}

export function BaziScreen() {
  const calculation = useCalculation<BaziResult>('bazi')
  return <>
    <div className="page-heading"><h1>Bát Tự</h1><p>Tứ trụ theo tiết khí, giờ dân sự Việt Nam UTC+07:00.</p></div>
    <CalculationForm action="Tính Bát Tự" onSubmit={calculation.mutate} pending={calculation.isPending}/>
    {calculation.error && <p className="error" role="alert">{calculation.error.message}</p>}
    {calculation.data && <section className="panel search-panel search-results">
      <h2>Tứ trụ</h2><p>{calculation.data.solarTerm} · {calculation.data.ruleVersion}</p>
      <div className="table-scroll"><table><thead><tr>
        <th>Trụ</th><th>Can Chi</th><th>Ngũ hành Can / Chi</th><th>Âm dương Can</th><th>Thập thần</th><th>Tàng Can</th>
      </tr></thead><tbody>{calculation.data.pillars.map(pillar =>
        <tr key={pillar.name}><th scope="row">{pillar.name}</th><td>{pillar.stem} {pillar.branch}</td>
          <td>{pillar.stemElement} / {pillar.branchElement}</td><td>{pillar.yang ? 'Dương' : 'Âm'}</td>
          <td>{pillar.tenGod}</td><td>{pillar.hidden.map(item => `${item.stem} (${item.tenGod})`).join(' · ')}</td></tr>,
      )}</tbody></table></div>
    </section>}
  </>
}

export function BoneWeightScreen() {
  const calculation = useCalculation<BoneResult>('bone-weight')
  return <>
    <div className="page-heading"><h1>Cân Xương</h1><p>Tính bốn thành phần theo bảng Cân Xương đã ghi nguồn. 1 lượng bằng 10 chỉ.</p>
      <NavLink to="/truy-xuat-la-so" state={{ onlyBone: true }}>Truy xuất theo cân lượng</NavLink></div>
    <CalculationForm bone action="Tính cân lượng" onSubmit={calculation.mutate} pending={calculation.isPending}/>
    {calculation.error && <p className="error" role="alert">{calculation.error.message}</p>}
    {calculation.data && <section className="panel search-panel search-results">
      <h2>{Math.floor(calculation.data.totalChi / 10)} lượng {calculation.data.totalChi % 10} chỉ</h2>
      <p>{calculation.data.ruleVersion}</p>
      <dl><dt>Năm</dt><dd>{calculation.data.year} chỉ</dd><dt>Tháng</dt><dd>{calculation.data.month} chỉ</dd>
        <dt>Ngày</dt><dd>{calculation.data.day} chỉ</dd><dt>Giờ</dt><dd>{calculation.data.hour} chỉ</dd></dl>
    </section>}
  </>
}
