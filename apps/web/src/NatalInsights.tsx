import { useQuery } from '@tanstack/react-query'
import { BaziTable, BoneWeightTable, calculate } from './Calculations'
import { AnnualResults, currentVietnamYear } from './Annual'
import type { LookupResult } from './api'
import type { BaziResult, Birth, BoneResult, NatalChart } from './natal'

const axes = [
  { name: 'Sự nghiệp', palace: 4 }, { name: 'Tài lộc', palace: 8 }, { name: 'Tình duyên', palace: 10 },
  { name: 'Sức khỏe', palace: 7 }, { name: 'Gia đạo', palace: 1 }, { name: 'Phúc đức', palace: 2 },
]
const dignityPoints = { M: 5, V: 4, Đ: 3, B: 2, H: 1 }

export function NatalRadar({ chart }: { chart: NatalChart }) {
  const scores = axes.map(axis => {
    const palace = chart.palaces.find(palace => palace.palaceIndex === axis.palace)
    const stars = palace?.stars.filter(star => star.group === 'major') ?? []
    return { ...axis, stars, score: Math.min(10, stars.reduce((sum, star) => sum + (star.dignity ? dignityPoints[star.dignity] : 0), 0)) }
  })
  const average = scores.reduce((sum, axis) => sum + axis.score, 0) / axes.length
  function point(index: number, scale: number) {
    const angle = (index / 6 - .25) * 2 * Math.PI
    return [113 + Math.cos(angle) * 73 * scale, 99 + Math.sin(angle) * 73 * scale]
  }
  function polygon(values: number[]) { return values.map((value, index) => point(index, value).join(',')).join(' ') }
  return <section className="panel search-panel search-results silk-panel">
    <h2>Đánh giá lá số · Lục giác</h2>
    <div className="radar-report">
      <svg viewBox="0 0 226 198" role="img" aria-label="Biểu đồ lục giác điểm độ sáng chính tinh">
        {[.2, .4, .6, .8, 1].map(level => <polygon key={level} points={polygon(axes.map(() => level))} className="radar-grid"/>)}
        {axes.map((axis, i) => {
          const [x, y] = point(i, 1)
          return <line key={axis.name} x1={113} y1={99} x2={x} y2={y} className="radar-grid"/>
        })}
        <polygon points={polygon(scores.map(axis => axis.score / 10))} className="radar-shape"/>
        {scores.map((axis, i) => {
          const [x, y] = point(i, axis.score / 10)
          const [labelX, labelY] = point(i, 1.23)
          return <g key={axis.name}><circle cx={x} cy={y} r={3}/><text x={labelX} y={labelY} textAnchor="middle">{axis.name}</text></g>
        })}
      </svg>
      <div><dl className="radar-values">{scores.map(axis => <div key={axis.name}>
        <dt>{axis.name}</dt><dd><meter aria-label={axis.name} value={axis.score} min={0} max={10}/><strong>{axis.score}/10</strong></dd>
      </div>)}</dl>
        <p>Trung bình {average.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}/10</p>
      </div>
    </div>
    <p className="chart-note">Điểm cấu hình theo độ sáng chính tinh của từng cung. Thang này dùng để đối chiếu lá số.</p>
  </section>
}

export function NatalInsights({ birth, day, chart }: { birth: Birth; day: LookupResult['day']; chart: NatalChart }) {
  const input = { date: day.solarDate, time: birth.time }
  const bazi = useQuery({ queryKey: ['bazi', input], queryFn: ({ signal }) => calculate<BaziResult>('bazi', input, signal) })
  const bone = useQuery({ queryKey: ['bone-weight', input], queryFn: ({ signal }) => calculate<BoneResult>('bone-weight', input, signal),
    enabled: !day.lunarDate.leap })
  return <div className="natal-insights">
    {bone.data && <BoneWeightTable data={bone.data}/>}
    {day.lunarDate.leap && <p className="chart-note">Cân lượng tháng nhuận cần chọn quy ước trên trang Cân Xương.</p>}
    {bone.error && <p className="error" role="alert">{bone.error.message}</p>}
    {bazi.data && <BaziTable data={bazi.data}/>}
    {bazi.error && <p className="error" role="alert">{bazi.error.message}</p>}
    <AnnualResults birthYear={day.lunarDate.year} gender={birth.gender} currentYear={currentVietnamYear()}/>
    <NatalRadar chart={chart}/>
  </div>
}
