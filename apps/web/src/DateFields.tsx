import { useId } from 'react'

export function HourInput({ defaultValue, required = false }: { defaultValue?: string; required?: boolean }) {
  return (
    <input
      type="text"
      name="time"
      inputMode="numeric"
      placeholder="00:00–23:59"
      title="HH:mm · 00:00–23:59"
      pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9]"
      maxLength={5}
      defaultValue={defaultValue?.slice(0, 5)}
      required={required}
      onChange={(event) => {
        const input = event.currentTarget
        const [hours, minutes] = input.value.replace(/[^0-9:]/g, '').split(':', 2)
        if (minutes !== undefined && hours && hours.length <= 2) {
          input.value = (minutes.length === 2 ? hours.padStart(2, '0') : hours) + ':' + minutes.slice(0, 2)
          return
        }
        const digits = (hours ?? '').slice(0, 4)
        input.value = digits.length > 2 ? digits.slice(0, 2) + ':' + digits.slice(2) : digits
      }}
    />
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
