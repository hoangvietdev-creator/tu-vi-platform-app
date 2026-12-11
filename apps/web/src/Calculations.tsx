import { useText } from './language'
import type { FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { dateLabel, firstDate, lastDate } from './api'
import { HourInput } from './DateFields'
import { currentVietnamYear, yearPair } from './annual-rules'

import type { BaziResult, BoneResult } from './natal'

type Input = { date: string; time: string; repeatLeapMonth?: boolean; male?: boolean }

export async function calculate<T>(
  path: 'bazi' | 'bone-weight',
  values: Input,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch('/api/v1/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
    signal,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.detail ?? 'Không tính được. Vui lòng thử lại.')
  }
  return (await response.json()) as T
}

function useCalculation<T>(path: 'bazi' | 'bone-weight') {
  return useMutation({ mutationFn: (values: Input) => calculate<T>(path, values) })
}

function CalculationForm({
  action,
  onSubmit,
  pending,
  bone,
}: {
  action: string
  onSubmit: (values: Input) => void
  pending: boolean
  bone?: boolean
}) {
  const t = useText()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const male = data.get('gender')
    onSubmit({
      date: String(data.get('date')),
      time: String(data.get('time')),
      ...(bone && { repeatLeapMonth: data.has('repeatLeapMonth') }),
      ...(male && { male: male === 'MALE' }),
    })
  }
  return (
    <form className="panel search-panel calculation-form" onSubmit={submit}>
      <div className="search-fields">
        <label>
          {t('Ngày sinh dương lịch')}
          <input name="date" type="date" min={firstDate} max={lastDate} required />
        </label>
        <label>
          {t('Giờ sinh')}
          <HourInput required />
        </label>
        {!bone && (
          <label>
            {t('Giới tính')}
            <select name="gender" defaultValue="">
              <option value="">Chọn để tính Đại vận</option>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
            </select>
          </label>
        )}
      </div>
      {bone && (
        <label className="bone-option">
          <input type="checkbox" name="repeatLeapMonth" /> Dùng cân lượng cùng số tháng khi là tháng nhuận
        </label>
      )}
      <button type="submit" className="primary-button" disabled={pending}>
        {pending ? 'Đang tính…' : t(action)}
      </button>
    </form>
  )
}

export function BaziScreen() {
  const calculation = useCalculation<BaziResult>('bazi')
  return (
    <>
      <CalculationForm action="Tính Bát Tự" onSubmit={calculation.mutate} pending={calculation.isPending} />
      {calculation.error && (
        <p className="error" role="alert">
          {calculation.error.message}
        </p>
      )}
      {calculation.data && <BaziTable data={calculation.data} />}
    </>
  )
}

export function BoneWeightScreen() {
  const calculation = useCalculation<BoneResult>('bone-weight')
  return (
    <>
      <CalculationForm
        bone
        action="Tính cân lượng"
        onSubmit={calculation.mutate}
        pending={calculation.isPending}
      />
      {calculation.error && (
        <p className="error" role="alert">
          {calculation.error.message}
        </p>
      )}
      {calculation.data && <BoneWeightTable data={calculation.data} />}
    </>
  )
}

export function BaziTable({ data }: { data: BaziResult }) {
  const t = useText()
  const [year, month, day] = data.date.split('-')
  const solar = [year, month, day, data.time.slice(0, 5)]
  const lunar = [
    data.lunarDate.year,
    data.lunarDate.month + (data.lunarDate.leap ? ' nhuận' : ''),
    data.lunarDate.day,
    data.pillars[3]?.branch,
  ]
  const viewYear = currentVietnamYear()
  const startYear =
    data.luck?.periods.find((period) => period.fromYear <= viewYear && period.throughYear >= viewYear)
      ?.fromYear ??
    data.luck?.periods[0]?.fromYear ??
    viewYear
  const annual = Array.from({ length: 10 }, (_, i) => startYear + i)
  return (
    <section className="panel search-panel search-results bazi-panel">
      <div className="bazi-heading">
        <h2>Bát Tự · Tứ trụ</h2>
        <span>Tiết khí {data.solarTerm}</span>
      </div>
      <div className="table-scroll">
        <table className="pillar-table">
          <thead>
            <tr>
              <th scope="col">{t('Tứ trụ')}</th>
              {data.pillars.map((pillar) => (
                <th scope="col" key={pillar.name}>
                  Trụ {pillar.name.toLowerCase()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Lịch dương</th>
              {solar.map((value, i) => (
                <td key={i}>{value}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Lịch âm</th>
              {lunar.map((value, i) => (
                <td key={i}>{value}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Thập Thần')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name}>
                  <strong>{pillar.tenGod}</strong>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Thiên Can')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name} className="pillar-symbols">
                  <strong data-phase={pillar.stemElement}>{pillar.stem}</strong>
                  <small>
                    {pillar.yang ? 'Dương' : 'Âm'} {pillar.stemElement}
                  </small>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Địa Chi')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name} className="pillar-symbols">
                  <strong data-phase={pillar.branchElement}>{pillar.branch}</strong>
                  <small>
                    {pillar.branchYang ? 'Dương' : 'Âm'} {pillar.branchElement}
                  </small>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Nạp Âm')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name}>{pillar.napAm}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Trường Sinh')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name}>{pillar.lifeStage}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Tàng Can')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name}>
                  <ul>
                    {pillar.hidden.map((item) => (
                      <li key={item.stem}>
                        <strong data-phase={item.element}>{item.stem}</strong> · {item.tenGod}
                      </li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">{t('Tuần Không')}</th>
              {data.pillars.map((pillar) => (
                <td key={pillar.name}>{pillar.voidBranches.join(' – ')}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {data.luck && (
        <>
          <h3 className="bazi-period-heading">
            Đại vận · Khởi vận {dateLabel(data.luck.starts.slice(0, 10))}
          </h3>
          <div className="table-scroll">
            <table className="bazi-periods">
              <thead>
                <tr>
                  {data.luck.periods.map((period) => (
                    <th
                      scope="col"
                      key={period.fromYear}
                      data-current={period.fromYear <= viewYear && viewYear <= period.throughYear}
                    >
                      {period.canChi}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  {data.luck.periods.map((period) => (
                    <td key={period.fromYear}>
                      {period.fromAge}–{period.throughAge} tuổi
                    </td>
                  ))}
                </tr>
                <tr>
                  {data.luck.periods.map((period) => (
                    <td key={period.fromYear}>{period.fromYear}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
      <h3 className="bazi-period-heading">{t('Lưu niên')}</h3>
      <div className="table-scroll">
        <table className="bazi-periods">
          <thead>
            <tr>
              {annual.map((value) => (
                <th scope="col" key={value} data-current={value === viewYear}>
                  {yearPair(value).label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {annual.map((value) => (
                <td key={value}>{value}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function BoneWeightTable({ data }: { data: BoneResult }) {
  return (
    <section className="panel search-panel search-results silk-panel">
      <h2>
        {Math.floor(data.totalChi / 10)} lượng {data.totalChi % 10} chỉ
      </h2>
      <p>Cân Xương tính số</p>
      <dl className="calculation-facts">
        <div>
          <dt>Năm</dt>
          <dd>{data.year} chỉ</dd>
        </div>
        <div>
          <dt>Tháng</dt>
          <dd>{data.month} chỉ</dd>
        </div>
        <div>
          <dt>Ngày</dt>
          <dd>{data.day} chỉ</dd>
        </div>
        <div>
          <dt>Giờ</dt>
          <dd>{data.hour} chỉ</dd>
        </div>
      </dl>
    </section>
  )
}
