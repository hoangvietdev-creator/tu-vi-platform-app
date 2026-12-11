import { useId } from 'react'

const silhouettes = {
  wood: 'M204 112C170 126 94 127 82 95C70 65 106 52 133 62C162 72 153 97 132 97C105 95 105 67 121 49C130 38 149 33 169 37L183 29L191 34L209 31L203 42L219 47L208 55L187 53C161 50 150 58 148 71C144 94 178 113 209 96L224 86L218 105Z',
  fire: 'M123 116Q150 91 138 72Q112 40 64 25Q90 23 118 39L108 18Q133 28 152 48Q151 30 165 23Q177 16 191 24L205 27L192 32Q185 42 184 61Q217 47 238 23Q227 64 193 82Q194 101 225 108Q199 120 181 105Q171 130 142 132L156 106Z',
  water: 'M69 109Q81 102 94 103Q77 84 89 66Q103 50 131 50Q167 48 186 77Q195 70 201 73L213 78L207 87L189 91L183 102L201 111L182 115L167 107H115L102 116L81 117Z',
  metal: 'M79 111Q88 97 93 78Q100 54 128 55L161 53L176 44L177 30L188 37L199 35L207 28L210 44L225 58L219 70L203 75L194 92L210 109L190 112L178 93L170 109H152L155 86L128 85L112 109L98 114Z',
  earth: 'M83 109L101 84Q101 66 125 59L164 61Q166 43 179 35L175 22L186 31L195 25L194 37L211 47L221 57L210 66L192 66L182 85L196 111H180L166 93L152 86L145 110H131L131 88L118 88L103 110Z',
} as const

function Details({ animal }: { animal: keyof typeof silhouettes }) {
  switch (animal) {
    case 'wood': return <>
      <path d="M188 39Q177 30 184 14M177 37Q163 27 165 17M211 53Q230 65 238 56M208 52Q227 54 233 43M116 101L104 112L113 116M169 88L175 105L189 105"/>
      <path className="guardian-fine" d="M96 88l9 4 3-7m-1 15 10 4 3-7m-1 11 11 3 2-6m6 9 11 2 1-6m1 6 11 1 2-6m4 8 12-2 2-6m-65-50 6 5 7-3m-4-9 7 5 8-2m1-5 6 4 7-1"/>
      <path d="M196 42l4 1M211 48l-3 1"/>
    </>
    case 'fire': return <>
      <path className="phoenix-wing" d="M157 66Q111 61 80 35Q105 68 131 78Q92 70 75 59Q96 88 150 87M187 72Q219 61 232 39Q226 70 190 87"/>
      <path d="M172 85Q174 106 197 116M166 95Q168 115 154 126M164 83L155 92L146 94M179 29l3 1"/>
    </>
    case 'water': return <>
      <path className="guardian-serpent" d="M110 54Q129 30 150 41Q169 48 157 65Q147 78 151 90Q158 107 179 98Q194 91 192 66Q190 44 211 39L225 44L216 49Q204 46 202 63"/>
      <path d="M91 88Q113 70 130 71Q150 71 175 90M107 58L116 75L112 100M126 53L132 70L134 103M161 64L151 74L155 103M203 79l2 1"/>
    </>
    case 'metal': return <>
      <path className="guardian-tail" d="M99 75Q67 78 63 58Q63 39 78 40Q88 41 88 47"/>
      <path d="M122 57l-9 13 13-4m13-11-7 18 15-11m9-8-3 15 9-8m17-12 6 8-7 3m19-11-2 9 5 3m8-9 5 5m-25 5 5 1m17 4 8 0M111 85l8 3m44-8 10 3"/>
    </>
    case 'earth': return <>
      <path className="guardian-tail" d="M105 80Q71 82 72 63Q67 53 56 53Q62 44 78 45Q93 47 99 63"/>
      <path d="M175 46L162 48L171 52L154 55L163 62L156 70L169 68L166 80M123 66l8 5 6-5m-6 13 8 5 6-7m-25 2 9 5m67-35 4 2m11 7 5-2"/>
    </>
  }
}

export function GuardianArt({ animal }: { animal: keyof typeof silhouettes }) {
  const id = useId()
  return <svg className="guardian-art" viewBox="48 10 200 124" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1=".05" y1="0" x2=".78" y2="1" gradientUnits="objectBoundingBox">
        <stop offset="0" stopColor="var(--relief-light)"/><stop offset=".34" stopColor="var(--relief-tone)"/>
        <stop offset=".56" stopColor="var(--relief-light)"/><stop offset="1" stopColor="var(--relief-shadow)"/>
      </linearGradient>
    </defs>
    <path className="guardian-cloud" d="M51 118h31q5 0 7 4h91m-130 4h62m81-11h48m-26 7h21"/>
    <g className="guardian-motion">
      <path className="guardian-outline" d={silhouettes[animal]} fill={`url(#${id})`}/>
      <g className="guardian-detail"><Details animal={animal}/></g>
    </g>
  </svg>
}
