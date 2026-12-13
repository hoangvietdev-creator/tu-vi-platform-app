import { useId, useState } from 'react'

const twoDigits = (value: number) => String(value).padStart(2, '0')
const hours = Array.from({ length: 24 }, (_, index) => twoDigits(index))
const minutes = Array.from({ length: 60 }, (_, index) => twoDigits(index))

export function HourInput({ defaultValue, required = false }: { defaultValue?: string; required?: boolean }) {
  const [time, setTime] = useState(defaultValue?.slice(0, 5) ?? '')
  const [hour = '', minute = ''] = time.split(':')
  return (
    <span className="hour-picker">
      <select
        aria-label="Giờ (24 giờ)"
        required={required}
        value={hour}
        onChange={(event) => setTime(event.target.value ? event.target.value + ':' + (minute || '00') : '')}
      >
        <option value="">Giờ</option>
        {hours.map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
      <span aria-hidden="true">:</span>
      <select
        aria-label="Phút"
        required={required}
        value={minute}
        onChange={(event) => setTime(event.target.value ? (hour || '00') + ':' + event.target.value : '')}
      >
        <option value="">Phút</option>
        {minutes.map((value) => (
          <option key={value}>{value}</option>
        ))}
      </select>
      <input type="hidden" name="time" value={time} />
    </span>
  )
}

export function CalendarNumberOptions({ max, placeholder }: { max: number; placeholder: string }) {
  return (
    <>
      <option value="">{placeholder}</option>
      {Array.from({ length: max }, (_, index) => (
        <option key={index} value={index + 1}>
          {index + 1}
        </option>
      ))}
    </>
  )
}

export function YearInput({
  name,
  defaultValue,
  min = 1976,
  max = 2049,
  onYear,
}: {
  name: string
  defaultValue: string | number
  min?: number
  max?: number
  onYear?: (year: number) => void
}) {
  const id = useId()
  function validate(input: HTMLInputElement) {
    const year = Number(input.value)
    input.setCustomValidity(input.value.length === 4 && (year < min || year > max) ? `${min}–${max}` : '')
  }
  return (
    <>
      <input
        name={name}
        type="text"
        inputMode="numeric"
        list={id}
        defaultValue={defaultValue}
        required
        pattern="[0-9]{4}"
        maxLength={4}
        title={`${min}–${max}`}
        onChange={(event) => {
          event.currentTarget.value = event.currentTarget.value.replace(/[^0-9]/g, '')
          validate(event.currentTarget)
          onYear?.(Number(event.currentTarget.value))
        }}
      />
      <datalist id={id}>
        {Array.from({ length: max - min + 1 }, (_, index) => (
          <option key={index} value={max - index} />
        ))}
      </datalist>
    </>
  )
}
