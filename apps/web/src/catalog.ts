const groups = [
  {
    label: 'Chính tinh',
    token: 'major',
    names:
      'Tử Vi,Thiên Cơ,Thái Dương,Vũ Khúc,Thiên Đồng,Liêm Trinh,Thiên Phủ,Thái Âm,Tham Lang,Cự Môn,Thiên Tướng,Thiên Lương,Thất Sát,Phá Quân',
  },
  { label: 'Lục Cát', token: 'luc-cat', names: 'Tả Phù,Hữu Bật,Văn Xương,Văn Khúc,Thiên Khôi,Thiên Việt' },
  { label: 'Lục Sát', token: 'luc-sat', names: 'Kình Dương,Đà La,Hỏa Tinh,Linh Tinh,Địa Không,Địa Kiếp' },
  { label: 'Tứ Hóa', token: 'tu-hoa', names: 'Hóa Lộc,Hóa Quyền,Hóa Khoa,Hóa Kỵ' },
  {
    label: 'Vòng Lộc Tồn',
    token: 'loc-ton',
    names:
      'Bác Sĩ,Lực Sĩ,Thanh Long,Tiểu Hao,Tướng Quân,Tấu Thư,Phi Liêm,Hỷ Thần,Bệnh Phù,Đại Hao,Phục Binh,Quan Phủ',
  },
  {
    label: 'Vòng Thái Tuế',
    token: 'thai-tue',
    names:
      'Thái Tuế,Thiếu Dương,Tang Môn,Thiếu Âm,Quan Phù,Tử Phù,Tuế Phá,Long Đức,Bạch Hổ,Phúc Đức,Điếu Khách,Trực Phù',
  },
  {
    label: 'Vòng Trường Sinh',
    token: 'truong-sinh',
    names: 'Trường Sinh,Mộc Dục,Quan Đới,Lâm Quan,Đế Vượng,Suy,Bệnh,Tử,Mộ,Tuyệt,Thai,Dưỡng',
  },
  {
    label: 'Phụ tinh',
    token: 'auxiliary',
    names:
      'Đào Hoa,Hồng Loan,Thiên Hỷ,Cô Thần,Quả Tú,Thiên Khốc,Thiên Hư,Tam Thai,Bát Tọa,Ân Quang,Thiên Quý,Thiên Hình,Thiên Riêu,Kiếp Sát,Hoa Cái,Thiên Mã,Phá Toái,Lưu Hà,Thiên Tài,Thiên Thọ,Quốc Ấn,Đường Phù,Phong Cáo,Thiên Quan,Thiên Phúc,Thiên Trù,Thiên Y,Thiên Giải,Địa Giải,Giải Thần',
  },
]

export function normalizeName(text: string) {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
}

const overrides = new Set([
  'dao-hoa',
  'hong-loan',
  'thien-hy',
  'hy-than',
  'co-than',
  'qua-tu',
  'thien-khoc',
  'thien-hu',
  'tam-thai',
  'bat-toa',
  'an-quang',
  'thien-quy',
])

export const starColor = (id: string, group: string) => `var(--star-${overrides.has(id) ? id : group})`

export const starGroups = groups.map(({ label, token, names }) => ({
  label,
  color: `var(--star-${token})`,
  stars: names.split(',').map((name) => {
    const id = normalizeName(name).replaceAll(' ', '-')
    return { id, name, color: starColor(id, token) }
  }),
}))
