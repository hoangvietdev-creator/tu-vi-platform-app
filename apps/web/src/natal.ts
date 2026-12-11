import type { components } from './calendar-api.generated'
import type { LunarDate } from './api'

type Schemas = components['schemas']
export type Gender = Schemas['Gender']
export type LeapPolicy = Schemas['LeapPolicy']
export type Birth = ({ date: string; lunarDate?: never } | { lunarDate: LunarDate; date?: never }) &
  Pick<Schemas['ChartBirth'], 'time' | 'gender' | 'leapPolicy'>
export type Star = Schemas['NatalStar']
export type Boundary = Schemas['Boundary']
export type NatalChart = Schemas['NatalChart']
export type NatalResult = Schemas['NatalResult']
export type Rules = Schemas['NatalRules']
export type Condition = Required<Schemas['ChartCondition']>
export type Kind = Condition['kind']
export type Cursor = Schemas['NatalCursor']
export type ChartPage = Schemas['NatalPage']
export type ChartQuery = Omit<Schemas['NatalSearch'], 'after' | 'limit' | 'conditions'> & {
  conditions: Condition[]
}
export type Weighted = { condition: Condition; weight: number }
export type ScoreResult = Schemas['NatalScore']
export type FortuneView = Schemas['FortuneView']
export type Transit = Schemas['Transit']
export type BaziResult = Schemas['BaziResult']
export type BoneResult = Schemas['BoneResult']

export const palaceNames = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
]

export async function chartRequest<T>(route: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/v1/charts/' + route, {
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    signal,
  })
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new Error(
      problem?.detail ??
        (response.status === 429
          ? 'Đang có truy xuất khác. Vui lòng thử lại.'
          : 'Dịch vụ lá số chưa phản hồi.'),
    )
  }
  return (await response.json()) as T
}

export const genderLabel = (gender: Gender) => (gender === 'MALE' ? 'Nam' : 'Nữ')
