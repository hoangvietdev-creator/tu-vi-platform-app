import type { ReactNode } from 'react'

const icons: Record<string, ReactNode> = {
  calendar: <><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v4m8-4v4M4 11h16m-11 4h2m3 0h2"/></>,
  search: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4.5 4.5"/></>,
  stars: <><path d="M11 2.5 13 9l6.5 2-6.5 2-2 6.5L9 13l-6.5-2L9 9zm7 13v6m-3-3h6"/></>,
  book: <><path d="M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zm0 0v13"/></>,
  palette: <><path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 2-2c0-1-1-1-1-2s.5-1.5 1.5-1.5H17a4 4 0 0 0 4-4A9 9 0 0 0 12 3Z"/><path d="M7.5 11h.01M10 7.5h.01m4 0h.01m3 3h.01"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  reset: <path d="M4 12a8 8 0 1 1 2 5m-2-5V6m0 6h6"/>,
}

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

export function Compass({ size = 40, className }: { size?: number; className?: string }) {
  return <svg className={className} viewBox="0 0 80 80" width={size} height={size} fill="none" aria-hidden="true">
    <circle cx="40" cy="40" r="37" stroke="currentColor" strokeWidth="1.4"/>
    <circle cx="40" cy="40" r="29" stroke="currentColor" strokeWidth=".8" strokeDasharray="1.6 4.1"/>
    <circle cx="40" cy="40" r="24" stroke="currentColor" strokeWidth=".65"/>
    <path d="m40 7 5 28 28 5-28 5-5 28-5-28-28-5 28-5Z" stroke="currentColor" strokeWidth="1.2"/>
    <path d="M40 7v33H7l28-5ZM73 40H40v33l5-28Z" fill="currentColor"/>
    <path d="m22 22 15 11 3 7-7-3Zm36 0-11 15-7 3 3-7Zm0 36L43 47l-3-7 7 3ZM22 58l11-15 7-3-3 7Z"
      stroke="currentColor" strokeWidth=".8"/>
    <circle cx="40" cy="40" r="4.5" fill="currentColor"/>
  </svg>
}

// Simple line drawings for the Vietnamese Earthly Branch animals, in Tý–Hợi order.
const zodiacPaths = [
  'M5 15c0-4 3-7 7-7l2-3 4 1 1 3 3 3-3 2h-4c-1 3-3 5-6 5-3 0-4-1-4-4Zm0 2c-2 1-4 1-4-2m16-5h.01',
  'M8 7c-2 1-4-1-5-3-1 4 1 6 4 7m9-4c2 1 4-1 5-3 1 4-1 6-4 7M7 11l1 6c1 3 7 3 8 0l1-6c0-3-10-3-10 0Zm3 5h.01m4 0h.01',
  'M6 7c-1-3 2-4 4-2h4c2-2 5-1 4 2 3 2 3 7 1 10-3 4-11 4-14 0-2-3-2-8 1-10Zm6 0v4M8 8l2 2m6-2-2 2m-6 4h.01m8 0h.01m-6 3 2 1 2-1',
  'm5 11 1-6 5 4h2l5-4 1 6c3 5-1 9-7 9s-10-4-7-9Zm3 3h.01m8 0h.01m-5 2 1 1 1-1m-6 0-4-1m14 1 4-1',
  'M4 18c-1-4 2-7 6-7l1-5 3 2 3-4v4l4 2v4l-5-1-2 2c1 3-1 5-5 5H4m13-10h.01m-7 4-2 3',
  'M5 17c-3 0-3-4 0-4h8c3 0 3-4 0-4h-3c-3 0-2-4 1-4h4l4 2-4 2m3-2h4m-2 0 1-2m-1 2 1 2M5 17h8c3 0 4 2 2 3H9',
  'M5 20h13c-1-4-1-7-4-9l2-3 3 1 2-2-4-3-2 1-2-2-2 3C6 7 4 12 5 20Zm7-10c-3 1-4 4-4 8m7-11h.01',
  'M7 8C4 7 4 4 6 3l2 4m9 1c3-1 3-4 1-5l-2 4M7 8l-3 2 3 2 1 5 4 3 4-3 1-5 3-2-3-2Zm3 4h.01m4 0h.01m-3 4h2m-1 3v2',
  'M6 10a3 3 0 1 0 0 6m12-6a3 3 0 1 1 0 6M6 10c2-6 10-6 12 0l-1 7c-2 4-8 4-10 0Zm4 2h.01m4 0h.01m-5 4c1 3 5 3 6 0Z',
  'M6 15c2-4 4-6 8-6l1-3 3 1 1 3 3 2-4 1-2 4H7Zm0 0c-3-1-5-4-5-7 3 0 5 2 8 4m2 5-1 4m4-4 1 4m2-11h.01',
  'M7 7 4 8l-1 6 2 1 3-4m9-4 3 1 1 6-2 1-3-4m-9-4c2-3 8-3 10 0l1 9c-1 5-11 5-12 0Zm2 6h.01m6 0h.01m-5 4h4',
  'M6 8 4 5l-1 5 2 4c1 7 13 7 14 0l2-4-1-5-2 3c-4-2-8-2-12 0Zm3 5h.01m6 0h.01m-6 4c0-3 6-3 6 0s-6 3-6 0Z',
]

export function Zodiac({ branch }: { branch: number }) {
  return <svg className="zodiac-icon" viewBox="0 0 24 24" width="24" height="24" fill="none"
    stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={zodiacPaths[branch]}/>
  </svg>
}
