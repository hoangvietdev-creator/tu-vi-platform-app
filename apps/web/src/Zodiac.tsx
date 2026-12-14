// Twelve Vietnamese zodiac illustrations in Tý–Hợi order.
const zodiacArt = [
  // Tý
  <>
    <path d="M7 22C1 25 2 29 7 28" />
    <path d="M6 21c0-5 4-9 9-10 0-3 2-5 4-4 2 1 2 3 1 5l8 5 1 3-6 2-3 4H12c-4 0-6-2-6-5Z" fill="#cbd1dc" />
    <path d="M17 11c-4 2-7 5-8 8m14 1 7 1m-6 1 5 3" stroke="#7c5963" />
    <circle cx="23" cy="16" r="1" fill="currentColor" stroke="none" />
    <circle cx="29" cy="19" r="1.1" fill="#ab5c6b" stroke="none" />
  </>,
  // Sửu
  <>
    <path d="M9 10C5 10 3 8 3 4c2 2 5 3 8 3m12 3c4 0 6-2 6-6-2 2-5 3-8 3" fill="#f5dfac" />
    <path d="m9 12-6 1 3 5 3-1m14-5 6 1-3 5-3-1M8 12c1-6 15-6 16 0l-1 11a7 7 0 0 1-14 0Z" fill="#82604a" />
    <path d="M9 22c0-3 3-4 7-4s7 1 7 4c0 4-3 6-7 6s-7-2-7-6Z" fill="#edc0a0" />
    <path d="M12 14h.01m8 0h.01m-7 9h.01m6 0h.01" strokeWidth="2.4" />
  </>,
  // Dần
  <>
    <path
      d="M6 10A4 4 0 1 1 11 5c3-1 7-1 10 0a4 4 0 1 1 5 5c3 4 3 10 0 14-3 4-17 5-21-1-3-4-2-9 1-13Z"
      fill="#ed9a4c"
    />
    <path d="M10 19c2-2 4-1 6 0 2-1 4-2 6 0 2 2 0 7-6 7s-8-5-6-7Z" fill="#fff2d1" />
    <path d="M12 7h8m-7 3h6m-3-4v6M5 13l4 2m-5 2 4 1m19-5-4 2m5 2-4 1m-12-3h.01m8 0h.01m-6 4 2 1 2-1m-2 1v2m-2 0h4" />
  </>,
  // Mão
  <>
    <path d="M6 14 5 4l8 5h6l8-5-1 10c3 8-1 12-10 13-9-1-13-5-10-13Z" fill="#e7b178" />
    <path d="m7 7 1 5 3-2m14-3-1 5-3-2" fill="#dc8b90" />
    <path d="M10 17h.01m12 0h.01" strokeWidth="2.1" />
    <path d="m14 20 2 1 2-1m-2 1v2m-2 0h4M3 18l6 2m-6 3 6-1m20-4-6 2m6 3-6-1" />
  </>,
  // Thìn
  <>
    <path d="M9 10 7 4l5 4 2-5 4 5 3-4 1 7" fill="#efcd74" />
    <path d="M9 28c-4-6-3-12 0-16 3-4 8-5 12-2l2 4 5 1 1 5-5 1-5-2c-3 2-4 5-1 9Z" fill="#63bf9e" />
    <path d="M19 19c-3 2-6 5-5 9h4c-2-5 1-7 3-8Z" fill="#f3d68c" />
    <path d="m8 15-4-3 1 6-3 1 4 4m11-9h.01m7 3h.01m3 3 3 3m-16-10 3 1m-6 3 2 2" />
  </>,
  // Tỵ
  <>
    <path
      d="M11 12c-3-4-1-8 4-9 5-1 10 2 10 5 0 3-3 5-7 5h-1c-1 3 2 4 6 4 5 0 7 2 7 5s-4 6-11 6H8c-4 0-6-2-6-5 0-4 5-5 9-3l-3 1c-2 1-2 3 1 3h10c3 0 5-1 5-2l-7-1c-6-1-8-5-6-9Z"
      fill="#9dc877"
    />
    <path d="M15 8h.01m6-1h.01m-6 4 4-1m-6 5 3 1m1 6-3 4m7-2-2 4" />
    <path d="m25 9 4-1 2-2m-2 2 2 1" stroke="#a94250" />
  </>,
  // Ngọ
  <>
    <path d="M6 28c-2-7 0-12 6-18l3-6 2 2 5-2-1 5 6 7c2 3 1 6-2 6l-7-2c-2 3-2 5 0 8Z" fill="#d89b67" />
    <path d="M7 27c-4-6-4-11 2-16l4-4c-1 4 0 5 1 6-4 5-6 9-5 14Z" fill="#744632" />
    <path d="m18 10 2 2m3 7 4 1" />
    <path d="M20 14h.01" strokeWidth="2.2" />
  </>,
  // Mùi
  <>
    <path d="M9 13c-4-2-5-6-3-10 0 4 3 5 6 6m11 4c4-2 5-6 3-10 0 4-3 5-6 6" fill="#c29361" />
    <path d="M10 12 4 10l1 6 5 2m12-6 6-2-1 6-5 2" fill="#dfab8f" />
    <path d="M9 12c2-6 12-6 14 0l-2 10-3 3-2 5-2-5-3-3Z" fill="#f0ddbb" />
    <path d="M12 15h.01m8 0h.01m-6 5h4m-2 0v3" />
  </>,
  // Thân
  <>
    <circle cx="5.5" cy="15" r="4.2" fill="#cb956f" />
    <circle cx="26.5" cy="15" r="4.2" fill="#cb956f" />
    <path d="M6 14a10 10 0 0 1 8-10l2 2 3-2c5 1 7 5 7 10 4 6-1 13-10 13S2 20 6 14Z" fill="#a46e51" />
    <path d="M8 15c0-6 6-7 8-3 2-4 8-3 8 3v4c0 4-3 6-8 6s-8-2-8-6Z" fill="#f5d299" />
    <path d="M12 16h.01m8 0h.01m-6 5q2 2 4 0" />
  </>,
  // Dậu
  <>
    <path d="m7 14 4-8c0-2 2-3 3-1l2-3 3 4 3-1 1 5" fill="#d75955" />
    <path d="M8 13c1-5 9-6 13-3l2 3 6 3-6 3-1 7H5c3-4 1-9 3-13Z" fill="#fff0c9" />
    <path d="m23 13 6 3-6 3Z" fill="#eac05f" />
    <path d="M23 20c4 1 4 6 0 5l-2-3" fill="#d75955" />
    <path d="M19 13h.01m-8 7c2 2 4 2 6 0" />
  </>,
  // Tuất
  <>
    <path d="M10 5C5 4 2 9 2 14s3 7 6 4l5-8m9-5c5-1 8 4 8 9s-3 7-6 4l-5-8" fill="#9b5e42" />
    <path d="M8 13c0-5 4-8 8-8s8 3 8 8l1 7c0 4-5 7-9 7s-9-3-9-7Z" fill="#eabc87" />
    <path d="M10 21c0-3 3-5 6-3 3-2 6 0 6 3s-3 4-6 4-6-1-6-4Z" fill="#fff0d2" />
    <path d="M11 14h.01m10 0h.01m-7 5 2 1 2-1m-2 1v2" />
  </>,
  // Hợi
  <>
    <path d="m7 12-3-8 8 4m13 4 3-8-8 4" fill="#e88f99" />
    <path d="M5 15c1-6 5-9 11-9s10 3 11 9c2 9-3 12-11 12S3 24 5 15Z" fill="#f4aeb6" />
    <ellipse cx="16" cy="20" rx="6.5" ry="4.7" fill="#f5c8c8" />
    <path d="M10 14h.01m12 0h.01m-8 6h.01m4 0h.01" strokeWidth="2.2" />
  </>,
]

export function Zodiac({ branch }: { branch: number }) {
  return (
    <svg
      className="zodiac-icon"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      color="#43332b"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {zodiacArt[branch]}
    </svg>
  )
}
