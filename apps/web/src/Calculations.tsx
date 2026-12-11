import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { NavLink } from 'react-router'
import { firstDate, lastDate } from './api'

import type { BaziResult, BoneResult } from './natal'

type Input = { date: string; time: string; repeatLeapMonth?: boolean }

export async function calculate<T>(path: 'bazi' | 'bone-weight', values: Input, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/v1/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values), signal,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.detail ?? 'Không tính được. Vui lòng thử lại.')
  }
  return await response.json() as T
}

function useCalculation<T>(path: 'bazi' | 'bone-weight') {
  return useMutation({ mutationFn: (values: Input) => calculate<T>(path, values) })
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
    {calculation.data && <BaziTable data={calculation.data}/>}
  </>
}

export function BoneWeightScreen() {
  const calculation = useCalculation<BoneResult>('bone-weight')
  return <>
    <div className="page-heading"><h1>Cân Xương</h1><p>Tính bốn thành phần theo bảng Cân Xương đã ghi nguồn. 1 lượng bằng 10 chỉ.</p>
      <NavLink to="/truy-xuat-la-so" state={{ onlyBone: true }}>Truy xuất theo cân lượng</NavLink></div>
    <CalculationForm bone action="Tính cân lượng" onSubmit={calculation.mutate} pending={calculation.isPending}/>
    {calculation.error && <p className="error" role="alert">{calculation.error.message}</p>}
    {calculation.data && <BoneWeightTable data={calculation.data}/>}
  </>
}

export function BaziTable({ data }: { data: BaziResult }) {
  return <section className="panel search-panel search-results silk-panel">
      <h2>Bát Tự · Tứ trụ</h2><p>{data.solarTerm}</p>
      <div className="table-scroll"><table className="pillar-table"><thead><tr>
        <th scope="col">Tứ trụ</th>
        {data.pillars.map(pillar => <th scope="col" key={pillar.name}>{pillar.name}</th>)}
      </tr></thead><tbody>
        <tr><th scope="row">Can Chi</th>{data.pillars.map(pillar => <td key={pillar.name} className="pillar-symbols">
          <strong data-phase={pillar.stemElement}>{pillar.stem}</strong>{' '}
          <strong data-phase={pillar.branchElement}>{pillar.branch}</strong>
        </td>)}</tr>
        <tr><th scope="row">Ngũ hành Can / Chi</th>{data.pillars.map(pillar => <td key={pillar.name}>{pillar.stemElement} / {pillar.branchElement}</td>)}</tr>
        <tr><th scope="row">Âm dương Can</th>{data.pillars.map(pillar => <td key={pillar.name}>{pillar.yang ? 'Dương' : 'Âm'}</td>)}</tr>
        <tr><th scope="row">Thập thần</th>{data.pillars.map(pillar => <td key={pillar.name}>{pillar.tenGod}</td>)}</tr>
        <tr><th scope="row">Tàng Can</th>{data.pillars.map(pillar => <td key={pillar.name}>
          <ul>{pillar.hidden.map(item => <li key={item.stem}><strong data-phase={item.element}>{item.stem}</strong> · {item.tenGod}</li>)}</ul>
        </td>)}</tr>
      </tbody></table></div>
    </section>
}

export function BoneWeightTable({ data }: { data: BoneResult }) {
  return <section className="panel search-panel search-results silk-panel">
      <h2>{Math.floor(data.totalChi / 10)} lượng {data.totalChi % 10} chỉ</h2>
      <p>Cân Xương tính số</p>
      <dl className="calculation-facts">
        <div><dt>Năm</dt><dd>{data.year} chỉ</dd></div>
        <div><dt>Tháng</dt><dd>{data.month} chỉ</dd></div>
        <div><dt>Ngày</dt><dd>{data.day} chỉ</dd></div>
        <div><dt>Giờ</dt><dd>{data.hour} chỉ</dd></div>
      </dl>
    </section>
}
