import { useState } from 'react'
import type { FormEvent } from 'react'
import { NavLink } from 'react-router'
import { branches, dateLabel } from './api'
import { ConditionFields, readCondition, useRules } from './NatalAnalysisScreens'
import { palaceNames } from './natal'
import type { Condition, NatalChart } from './natal'
import { useWorkspace } from './workspace'
import type { SavedChart } from './workspace'

type Role = 'required' | 'excluded' | 'preferred'
interface Criterion { condition: Condition; weight: number; role: Role }
interface Ranking { criteria: Criterion[]; minimum: number }

function matches(chart: NatalChart, test: Condition) {
  const index = test.branch ?? (chart.lifeBranch + test.palaceIndex!) % 12
  const palace = chart.palaces[index]!
  const inside = (first: number, second: number) => first === index || second === index
  let result: boolean
  switch (test.kind) {
    case 'STAR': result = palace.stars.some(star => star.name === test.value && (!test.dignity || star.dignity === test.dignity)); break
    case 'EMPTY_MAJOR': result = palace.stars.every(star => star.group !== 'major'); break
    case 'BODY': result = palace.body; break
    case 'LIFE_STAGE': result = palace.lifeStage === test.value; break
    case 'TUAN': result = inside(chart.tuan.firstBranch, chart.tuan.secondBranch); break
    case 'TRIET': result = inside(chart.triet.firstBranch, chart.triet.secondBranch); break
  }
  return result !== test.negate
}

function rank(items: SavedChart[], configuration: Ranking) {
  const total = configuration.criteria.filter(rule => rule.role !== 'excluded').reduce((sum, rule) => sum + rule.weight, 0)
  return items.flatMap(chart => {
    const evidence = configuration.criteria.map(rule => ({ ...rule, matched: matches(chart.chart, rule.condition) }))
    if (evidence.some(rule => (rule.role === 'required' && !rule.matched) || (rule.role === 'excluded' && rule.matched))) return []
    const raw = evidence.filter(rule => rule.role !== 'excluded' && rule.matched).reduce((sum, rule) => sum + rule.weight, 0)
    return raw * 100 >= configuration.minimum * total ? [{ chart, raw, similarity: (raw * 100) / total, evidence }] : []
  }).sort((a, b) => b.raw - a.raw || a.chart.id.localeCompare(b.chart.id))
}

function description(condition: Condition) {
  return [condition.branch === null ? palaceNames[condition.palaceIndex!] : branches[condition.branch],
    condition.negate ? 'Phủ định' : '', condition.value ?? ({
      BODY: 'Thân cư', TUAN: 'Tuần', TRIET: 'Triệt', EMPTY_MAJOR: 'Vô Chính Diệu',
      LIFE_STAGE: 'Trường Sinh', STAR: 'Tinh diệu',
    }[condition.kind]), condition.dignity].filter(Boolean).join(' · ')
}

export function CandidatesScreen({ shortlist = false }: { shortlist?: boolean }) {
  const rules = useRules()
  const { charts, changeCharts } = useWorkspace()
  const [count, setCount] = useState(1)
  const [criteria, setCriteria] = useState<Ranking>()
  const [feedback, setFeedback] = useState('')
  const eligible = charts.filter(chart => chart.consentAt && chart.ruleVersion === rules.data?.version)
  const ranked = criteria ? rank(eligible, criteria) : []
  const saved = charts.filter(chart => chart.consentAt && chart.shortlisted)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const rows = Array.from({ length: count }, (_, index) => ({
      condition: readCondition(data, index),
      weight: Number(data.get(`weight-${index}`)),
      role: String(data.get(`role-${index}`)) as Role,
    }))
    if (rows.every(row => row.role === 'excluded')) {
      setFeedback('Cần ít nhất một tiêu chí ưu tiên hoặc bắt buộc.')
      setCriteria(undefined)
      return
    }
    setFeedback('')
    setCriteria({ criteria: rows, minimum: Number(data.get('minimum')) })
  }

  function changeConsent(item: SavedChart, grant: boolean) {
    if (grant && !window.confirm(`Xác nhận người có lá số “${item.label}” đã đồng ý tham gia tìm kiếm?`)) return
    if (!changeCharts(all => all.map(chart => chart.id === item.id ? { ...chart,
      consentAt: grant ? new Date().toISOString() : undefined, shortlisted: grant && chart.shortlisted,
    } : chart))) setFeedback('Không lưu được thay đổi trên trình duyệt.')
    else setFeedback(grant ? 'Đã ghi nhận đồng ý tham gia.' : 'Đã rút đồng ý và bỏ khỏi danh sách ứng viên.')
  }

  function save(item: SavedChart, value: boolean) {
    if (!changeCharts(all => all.map(chart => chart.id === item.id && chart.consentAt
      ? { ...chart, shortlisted: value } : chart))) setFeedback('Không lưu được thay đổi trên trình duyệt.')
    else setFeedback(value ? 'Đã lưu ứng viên.' : 'Đã bỏ lưu ứng viên.')
  }

  return <>
    <div className="page-heading"><h1>{shortlist ? 'Ứng viên đã lưu' : 'Tìm kiếm ứng viên'}</h1>
      <p>Hồ sơ lưu trên trình duyệt, chỉ đối chiếu hồ sơ đã đồng ý. Không dùng để ra quyết định tuyển dụng, tín dụng hoặc quyết định hệ trọng.</p></div>
    {feedback && <p role="status">{feedback}</p>}
    {shortlist ? <section className="panel search-panel">
      {!saved.length ? <p>Chưa có ứng viên đã lưu. <NavLink to="/ung-vien">Tìm kiếm ứng viên</NavLink></p> :
        <ul>{saved.map(chart => <li key={chart.id}>{chart.label}{' '}
          <NavLink to="/" state={{ birth: chart.birth, name: chart.name }}>Mở thông tin sinh</NavLink>{' '}
          <button className="secondary-button" onClick={() => save(chart, false)}>Bỏ lưu</button></li>)}</ul>}
    </section> : <>
      <section className="panel search-panel">
        <h2>Hồ sơ tham gia</h2>
        {!charts.length && <p>Chưa có hồ sơ. <NavLink to="/kho-la-so">Mở kho lá số</NavLink></p>}
        {charts.map(chart => <div className="chart-actions" key={chart.id}>
          <span>{chart.label} · {dateLabel(chart.result.day.solarDate)}</span>
          <button type="button" className="secondary-button" onClick={() => changeConsent(chart, !chart.consentAt)}>
            {chart.consentAt ? 'Rút đồng ý' : 'Ghi nhận đồng ý'}</button>
        </div>)}
        <p>{eligible.length} hồ sơ cùng phiên bản quy tắc có thể đối chiếu.</p>
      </section>
      {rules.isError && <p role="alert" className="error">{rules.error.message}</p>}
      {rules.data && <form className="panel search-panel search-results" onSubmit={submit}>
        <h2>Điều kiện xếp hạng</h2>
        {Array.from({ length: count }, (_, index) => <ConditionFields key={index} rules={rules.data!} index={index} ranking/>)}
        <label>Ngưỡng tương đồng (%)<input name="minimum" type="number" min="0" max="100" defaultValue={0} required/></label>
        <div className="chart-actions">
          <button className="secondary-button" type="button" disabled={count >= 12} onClick={() => setCount(count + 1)}>Thêm điều kiện</button>
          {count > 1 && <button className="secondary-button" type="button" onClick={() => setCount(count - 1)}>Bỏ điều kiện cuối</button>}
          <button className="primary-button" type="submit">Xếp hạng</button>
        </div>
      </form>}
      {criteria && <section className="panel search-panel search-results">
        <h2>Kết quả xếp hạng</h2>
        {!ranked.length && <p>Không có hồ sơ phù hợp.</p>}
        {ranked.map(item => <article key={item.chart.id}>
          <h3>{item.chart.label} · {item.similarity.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%</h3>
          <ul>{item.evidence.map((rule, index) => <li key={index}>{description(rule.condition)} · {rule.matched ? 'Khớp' : 'Không khớp'}</li>)}</ul>
          <button className="secondary-button" type="button" onClick={() => save(item.chart, !item.chart.shortlisted)}>
            {item.chart.shortlisted ? 'Bỏ lưu' : 'Lưu ứng viên'}</button>
        </article>)}
      </section>}
    </>}
  </>
}
