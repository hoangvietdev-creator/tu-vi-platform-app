import type { components } from './calendar-api.generated'

type Schemas = components['schemas']
export type LunarDate = Schemas['LunarDate']
export type BirthInterval = Schemas['BirthInterval']
export type LookupResult = Schemas['LookupResult']
export type SearchInput = Schemas['SearchInput']
export type SearchPage = Schemas['SearchResult']

export const branches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi']
export const firstDate = '2000-01-01'
export const lastDate = '2049-12-31'

export async function calendarRequest<T>(operation: string, data: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch('/api/v1/calendar/' + operation, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal,
  })
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new Error(error?.detail ?? 'Dịch vụ lịch chưa phản hồi. Vui lòng thử lại.')
  }
  return response.json() as Promise<T>
}

export function dateLabel(date: string) {
  return date.split('-').reverse().join('/')
}

export function lunarLabel(date: LunarDate) {
  return `${date.day}/${date.month}/${date.year}${date.leap ? ' (nhuận)' : ''}`
}

export function intervalLabel(interval: BirthInterval) {
  const start = interval.startInclusive.slice(11, 16)
  const end = interval.endExclusive.slice(11, 16)
  return `${start}–${end === '00:00' ? '24:00' : end}`
}
