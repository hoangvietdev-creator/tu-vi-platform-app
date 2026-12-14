import type { ReactNode } from 'react'

const icons: Record<string, ReactNode> = {
  shield: <path d="m12 3 8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6l8-3Zm-3 9 2 2 4-4" />,
  print: <path d="M7 8V3h10v5M7 17H4V8h16v9h-3m-10-4h10v8H7Zm1-2h.01" />,
  directory: <path d="M5 4h14v16H5zM3 8h4m-4 8h4m4-4a2 2 0 1 0 4 0 2 2 0 0 0-4 0Zm-1 5c1-2 5-2 6 0" />,
  bookmark: <path d="M6 4h12v16l-6-4-6 4V4Zm4 5h4m-2-2v4" />,
  history: <path d="M4 11a8 8 0 1 1 2 6M4 6v5h5m3-4v5l3 1" />,
  scroll: <path d="M7 4h12a2 2 0 0 1 2 2v2h-5v9a3 3 0 1 1-6 0v-2H4V6a2 2 0 0 1 3-2Zm2 5h5m-5 3h5" />,
  message: <path d="M4 5h16v12H9l-5 4V5Zm4 5h8m-8 3h5" />,
  pillars: <path d="M4 4h3v16H4zm6 3h3v13h-3zm6-2h4v15h-4z" />,
  radar: <path d="m12 3 8 4v9l-8 5-8-5V7Zm0 4 5 3-2 5-3 3-4-4 1-4Z" />,
  house: <path d="m3 11 9-8 9 8m-2-1v11H5V10m5 11v-6h4v6" />,
  constellation: <path d="m6 5 6 4 6-3-2 10-7 3-3-14Zm0 0h.01m6 4h.01m6-3h.01m-2 10h.01m-7 3h.01" />,
  compass: <path d="m14 14 3-7-7 3-3 7 7-3ZM12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" />,
  chart: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="1" />
      <path d="M4 9h16M4 15h16M9 4v16m6-16v16" />
    </>
  ),
  archive: (
    <>
      <path d="M5 9h14v11H5zM4 4h16v5H4zM10 13h4" />
    </>
  ),
  compare: (
    <>
      <rect x="3" y="5" width="8" height="14" rx="1" />
      <rect x="13" y="5" width="8" height="14" rx="1" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="7" r="3" />
      <path d="M5 20v-2a7 7 0 0 1 14 0v2Z" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v5l3 1" />
    </>
  ),
  diamond: <path d="m12 4 8 8-8 8-8-8Z" />,
  scales: <path d="M12 3v18m-5 0h10M5 7h14M5 7l-3 7h6L5 7Zm14 0-3 7h6l-3-7Z" />,
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <ellipse cx="12" cy="12" rx="4" ry="9" />
      <path d="M3 12h18" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19" />
    </>
  ),
  moon: <path d="M20.7 14.5A9 9 0 0 1 9.5 3.3 9 9 0 1 0 20.7 14.5Z" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3m0 12v3m9-9h-3M6 12H3m15-6-2 2m-8 8-2 2m12 0-2-2M8 8 6 6" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M8 4v4m8-4v4M4 11h16m-11 4h2m3 0h2" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="5.5" />
      <path d="m15 15 4.5 4.5" />
    </>
  ),
  stars: (
    <>
      <path d="M11 2.5 13 9l6.5 2-6.5 2-2 6.5L9 13l-6.5-2L9 9zm7 13v6m-3-3h6" />
    </>
  ),
  book: (
    <>
      <path d="M12 7c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V6c-3-1-6-1-9 1zm0 0v13" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 2-2c0-1-1-1-1-2s.5-1.5 1.5-1.5H17a4 4 0 0 0 4-4A9 9 0 0 0 12 3Z" />
      <path d="M7.5 11h.01M10 7.5h.01m4 0h.01m3 3h.01" />
    </>
  ),
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8h.01" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  reset: <path d="M4 12a8 8 0 1 1 2 5m-2-5V6m0 6h6" />,
}

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  )
}

export function Compass({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.35" />
      <path
        d="m15.8 7.7-2.2 6.4-5.4 2.2 2.2-6.4 5.4-2.2Z"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path d="m15.8 7.7-2.2 6.4-3.2-4.2 5.4-2.2Z" fill="currentColor" />
    </svg>
  )
}
