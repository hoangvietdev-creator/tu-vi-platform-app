import { branches } from './api'
import dates from './annual-dates.json'
import type { Gender } from './natal'

export const minAnnualYear = 1976
export const maxAnnualYear = 2049
export const firstAnnualDay = dates[0]!
export const stems = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý']
export const animals = ['Chuột', 'Trâu', 'Hổ', 'Mèo', 'Rồng', 'Rắn', 'Ngựa', 'Dê', 'Khỉ', 'Gà', 'Chó', 'Lợn']
export const starCycle = {
  MALE: [
    'La Hầu',
    'Thổ Tú',
    'Thủy Diệu',
    'Thái Bạch',
    'Thái Dương',
    'Vân Hớn',
    'Kế Đô',
    'Thái Âm',
    'Mộc Đức',
  ],
  FEMALE: [
    'Kế Đô',
    'Vân Hớn',
    'Mộc Đức',
    'Thái Âm',
    'Thổ Tú',
    'La Hầu',
    'Thái Dương',
    'Thái Bạch',
    'Thủy Diệu',
  ],
}
export const limitNames = {
  MALE: ['Huỳnh Tuyền', 'Tam Kheo', 'Ngũ Mộ', 'Thiên Tinh', 'Toán Tận', 'Thiên La', 'Địa Võng', 'Diêm Vương'],
  FEMALE: [
    'Toán Tận',
    'Thiên Tinh',
    'Ngũ Mộ',
    'Tam Kheo',
    'Huỳnh Tuyền',
    'Diêm Vương',
    'Địa Võng',
    'Thiên La',
  ],
}
// Explicit age rows in the reference. The two-age cells are significant.
export const limitAges = [
  [10, 18, 27, 36, 45, 54, 63, 72, 81, 89, 90],
  [11, 19, 20, 28, 37, 46, 55, 64, 73, 82, 91],
  [12, 21, 29, 30, 38, 47, 56, 65, 74, 83, 92],
  [13, 22, 31, 39, 40, 48, 57, 66, 75, 84, 93],
  [14, 23, 32, 41, 49, 50, 58, 67, 76, 85, 94],
  [15, 24, 33, 42, 51, 59, 60, 68, 77, 86, 95],
  [16, 25, 34, 43, 52, 61, 69, 70, 78, 87, 96],
  [17, 26, 35, 44, 53, 62, 71, 79, 80, 88, 97],
]
export const fortunes = [
  'Ngưu Hồi Sơn',
  'Hổ Nhập Nội',
  'Thố Lộng Nguyệt',
  'Long Đắc Vũ',
  'Xà Hãm Tỉnh',
  'Mã Trúng Đao',
  'Dương Hồi Ngàn',
  'Hầu Thực Quả',
  'Kê Hồi Viên',
  'Cẩu Cuồng Phong',
  'Trư Phùng Hỏa',
  'Thử Quy Điền',
] as const
const elements = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy']
// Order and element variant shared with the natal nạp âm table. Generated calendar boundaries use LunarDate.
const napAmElements = [
  3, 1, 0, 2, 3, 1, 4, 2, 3, 0, 4, 2, 1, 0, 4, 3, 1, 0, 2, 3, 1, 4, 2, 3, 0, 4, 2, 1, 0, 4,
]
const mod = (value: number, by: number) => ((value % by) + by) % by

export function lunarYearFor(date: string) {
  if (date < firstAnnualDay || date >= dates[dates.length - 1]!) return undefined
  const next = dates.findIndex((start) => date < start)
  return minAnnualYear + next - 1
}

export function currentVietnamYear() {
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
  return lunarYearFor(today) ?? Math.min(maxAnnualYear, Number(today.slice(0, 4)))
}

export function birthYearRange(year: number) {
  const from = dates[year - minAnnualYear]
  const next = dates[year - minAnnualYear + 1]
  if (!from || !next) return null
  const through = new Date(new Date(next).getTime() - 86_400_000).toISOString().slice(0, 10)
  return { from, through }
}

export function yearPair(year: number) {
  const stem = mod(year - 4, 10)
  const branch = mod(year - 4, 12)
  return {
    stem,
    branch,
    label: stems[stem] + ' ' + branches[branch],
    element: napAmElements[Math.floor(mod(year - 4, 60) / 2)]!,
  }
}

function elementRelation(first: number, second: number) {
  if (first === second) return 'Bình hòa'
  const distance = mod(second - first, 5)
  return distance === 1 || distance === 4 ? 'Tương sinh' : 'Tương khắc'
}

function branchRelation(first: number, second: number) {
  const distance = mod(second - first, 12)
  if (distance === 0) return 'Cùng chi'
  if (distance === 6) return 'Lục xung'
  if (distance % 4 === 0) return 'Tam hợp'
  if (mod(first + second, 12) === 1) return 'Lục hợp'
  if (mod(first + second, 12) === 7) return 'Lục hại'
  return 'Bình hòa'
}

export const vanNienVersion = 'HOA_CAM_CHUONG_V1'

export function vanNienForBranches(birth: number, target: number) {
  return fortunes[mod(birth - target, 12)]!
}

export function vanNien(birthYear: number, targetYear: number) {
  return targetYear < birthYear
    ? null
    : vanNienForBranches(yearPair(birthYear).branch, yearPair(targetYear).branch)
}

export function annualRow(birthYear: number, year: number, gender: Gender) {
  const person = yearPair(birthYear)
  const view = yearPair(year)
  const age = year - birthYear + 1
  const stemRelation =
    mod(view.stem - person.stem, 10) === 5
      ? 'Tương hợp'
      : elementRelation(Math.floor(person.stem / 2), Math.floor(view.stem / 2))
  return {
    year,
    canChi: view.label,
    age,
    star: age < 10 ? null : (starCycle[gender][mod(age - 1, 9)] ?? null),
    limit: limitNames[gender][limitAges.findIndex((ages) => ages.includes(age))] ?? null,
    fortune: vanNien(birthYear, year),
    elements: `Kết hợp giữa ${elements[person.element]} và ${elements[view.element]} · ${elementRelation(person.element, view.element)}`,
    stem: `${stems[person.stem]} gặp ${stems[view.stem]} · ${stemRelation}`,
    branch: `${branches[person.branch]} gặp ${branches[view.branch]} · ${branchRelation(person.branch, view.branch)}`,
  }
}

const floors = ['Nhất Cát', 'Nhì Nghi', 'Tam Địa Sát', 'Tứ Tấn Tài', 'Ngũ Thọ Tử', 'Lục Hoang Ốc']
const kimLau = new Map([
  [1, 'Kim Lâu Thân'],
  [3, 'Kim Lâu Thê'],
  [6, 'Kim Lâu Tử'],
  [8, 'Kim Lâu Súc'],
])

export function houseAge(birthYear: number, year: number) {
  const age = year - birthYear + 1
  const birth = yearPair(birthYear).branch
  const view = yearPair(year).branch
  const group = mod(birth, 4)
  const firstTai = [5, 2, 11, 8][group]!
  const taiYear = mod(view - firstTai, 12)
  const floor = mod(Math.floor(age / 10) + mod(age, 10) - 1, 6)
  const goodPalace = [0, 1, 3].includes(floor)
  const violations = Number(taiYear < 3) + Number(kimLau.has(mod(age, 9))) + Number(!goodPalace)
  return {
    age,
    violations,
    assessment: violations === 0 ? 'Hợp · Được tuổi' : violations === 1 ? 'Phạm nhẹ' : 'Kiêng kỵ · Phạm nặng',
    tamTai: taiYear < 3 ? `Năm thứ ${taiYear + 1} của Tam Tai` : 'Không phạm',
    kimLau: kimLau.get(mod(age, 9)) ?? 'Không phạm',
    hoangOc: floors[floor],
    hoangOcCategory: goodPalace ? 'Cung tốt' : 'Cung xấu',
  }
}
