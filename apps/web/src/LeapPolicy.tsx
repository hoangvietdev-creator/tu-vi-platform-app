import type { LeapPolicy } from './natal'

export function readLeapPolicy(form: FormData): LeapPolicy {
  const value = form.get('leapPolicy')
  return value === 'REPEAT_MONTH' || value === 'SPLIT_AFTER_15' ? value : 'EXCLUDE'
}

export function LeapPolicySelect({ defaultValue }: { defaultValue?: LeapPolicy }) {
  return <label>Quy ước tháng nhuận<select name="leapPolicy" aria-label="Quy ước tháng nhuận" defaultValue={defaultValue ?? 'EXCLUDE'}>
    <option value="EXCLUDE">Bỏ qua tháng nhuận</option>
    <option value="REPEAT_MONTH">Dùng cùng số tháng</option>
    <option value="SPLIT_AFTER_15">Từ ngày 16 tính sang tháng kế</option>
  </select></label>
}
