import type { components } from './calendar-api.generated'
import { branches } from './api'
import { palaceNames } from './natal'
import type { Condition } from './natal'

type Schemas = components['schemas']
export type OptimizationMetadata = Schemas['OptimizationMetadata']
export type OptimizationQuery = Schemas['OptimizationQuery']
export type OptimizationConfig = Schemas['OptimizationConfig']
export type OptimizationResult = Schemas['OptimizationResult']
export type Candidate = Schemas['OptimizationCandidate']
export type Rank = Schemas['OptimizationRank']
export type PalaceRule = OptimizationConfig['palaces'][number]
export type Objective = OptimizationMetadata['objectives'][number]
export type Target = OptimizationConfig['targets'][number]

export const optimizationPath = '/truy-xuat-la-so/toi-uu'
export const points = (value: number | null) =>
  value === null ? '—' : value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })

export function newPalace(index: number): PalaceRule {
  return { index, priority: 'NORMAL', weight: 20, minimum: 0 }
}

export function newConfig(number: number): OptimizationConfig {
  return {
    name: 'Cấu hình ' + number,
    palaces: [0, 4, 8, 10, 9].map(newPalace),
    objectives: [],
    targets: [{ metric: 'final', start: 10, minimum: 0, fixed: false }],
    ranking: 'WEIGHTED',
    coefficients: { selected: 50, overall: 25, minimum: 15, balance: 10, objective: 0, bone: 0, criteria: 0 },
  }
}

export const rankings: Record<OptimizationConfig['ranking'], string> = {
  WEIGHTED: 'Tổng hợp có trọng số',
  SELECTED: 'Điểm nhóm cung ưu tiên',
  BALANCED: 'Cân bằng toàn lá số',
  MAX_MIN: 'Tối đa hóa cung yếu nhất toàn lá số',
  LEXICOGRAPHIC: 'So lần lượt theo thứ tự cung',
  PARETO: 'Ưu tiên nhóm Pareto',
  HYBRID: 'Kết hợp trọng số, cân bằng và cung yếu nhất',
}

export const coefficientNames: Record<keyof OptimizationConfig['coefficients'], string> = {
  selected: 'Nhóm cung',
  overall: 'Toàn lá số',
  minimum: 'Cung yếu nhất trong nhóm',
  balance: 'Độ cân bằng',
  objective: 'Đa mục tiêu',
  bone: 'Cân Xương',
  criteria: 'Mức khớp điều kiện',
}

export function targetNames(
  config: OptimizationConfig,
  objectives: Objective[],
  includeBone: boolean,
): Record<string, string> {
  const labels: Record<string, string> = {
    final: 'Điểm xếp hạng',
    overall: 'Điểm toàn lá số',
    selected: 'Điểm nhóm cung',
    balance: 'Độ cân bằng',
  }
  if (includeBone) labels.bone = 'Điểm Cân Xương'
  palaceNames.forEach((name, index) => {
    labels['p' + index] = name
  })
  config.objectives.forEach((goal, index) => {
    labels['o' + index] = objectives.find(({ id }) => id === goal.id)?.name ?? goal.id
  })
  return labels
}

export function relaxedTargets(config: OptimizationConfig, step: number, labels: Record<string, string>) {
  const relaxed: string[] = []
  for (const target of config.targets) {
    if (target.fixed || step === 0) continue
    const steps = Math.ceil((target.start - target.minimum) * 20 - 1e-9)
    const applied = Math.min(step, steps)
    step -= applied
    if (applied > 0)
      relaxed.push(
        `${labels[target.metric]} từ ${points(target.start)} xuống ${points(Math.max(target.minimum, target.start - applied / 20))}`,
      )
  }
  return relaxed
}

export function candidateUrl(candidate: Candidate, result: OptimizationResult) {
  const time = candidate.intervals[0]!.startInclusive.slice(11, 16)
  return (
    optimizationPath +
    '/la-so?' +
    new URLSearchParams({
      date: candidate.day.solarDate,
      time,
      gender: candidate.gender,
      leap: result.leapPolicy,
      rules: result.ruleVersion,
      calendar: result.policyVersion,
    })
  )
}

export function conditionLabel(condition: OptimizationQuery['criteria'][number]['condition']) {
  const kind: Record<Condition['kind'], string> = {
    STAR: 'Tinh diệu',
    EMPTY_MAJOR: 'Vô Chính Diệu',
    TUAN: 'Tuần',
    TRIET: 'Triệt',
    LIFE_STAGE: 'Trường Sinh',
    BODY: 'Thân cư',
    PALACE: 'Tên cung',
  }
  return [
    condition.branch == null ? palaceNames[condition.palaceIndex ?? 0] : branches[condition.branch],
    condition.negate ? 'Không có' : '',
    condition.value || kind[condition.kind],
    condition.dignity,
  ]
    .filter(Boolean)
    .join(' · ')
}

export function moveItem<T>(items: T[], from: number, to: number) {
  if (from === to || from < 0 || from >= items.length || to < 0 || to >= items.length) return items
  const next = [...items]
  next.splice(to, 0, next.splice(from, 1)[0]!)
  return next
}

export function downloadOptimization(name: string, contents: BlobPart[], type: string) {
  const file = new Blob(contents, { type })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}
