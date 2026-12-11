import type { NatalChart } from './natal'
import { palaceNames } from './natal'

// iztro 2.6.5 general algorithm. The northwest branches Tý/Sửu are excluded from Lai Nhân.
const lifeMasters = [
  'Tham Lang',
  'Cự Môn',
  'Lộc Tồn',
  'Văn Khúc',
  'Liêm Trinh',
  'Vũ Khúc',
  'Phá Quân',
  'Vũ Khúc',
  'Liêm Trinh',
  'Văn Khúc',
  'Lộc Tồn',
  'Cự Môn',
]
const bodyMasters = ['Hỏa Tinh', 'Thiên Tướng', 'Thiên Lương', 'Thiên Đồng', 'Văn Xương', 'Thiên Cơ']

export function chartMasters(chart: NatalChart, yearStem: number, yearBranch: number) {
  const tigerStem = ((yearStem % 5) + 1) * 2
  const original = chart.palaces.find(
    (palace) => palace.branch >= 2 && (tigerStem + palace.branch - 2) % 10 === yearStem,
  )
  return {
    life: lifeMasters[chart.lifeBranch],
    body: bodyMasters[yearBranch % 6],
    original: original ? palaceNames[original.palaceIndex] : undefined,
  }
}

export const phaseFromNapAm = (napAm?: string) =>
  ({
    Mộc: 'wood',
    Hỏa: 'fire',
    Thổ: 'earth',
    Kim: 'metal',
    Thủy: 'water',
  })[napAm?.trim().split(/\s+/).at(-1) ?? '']
