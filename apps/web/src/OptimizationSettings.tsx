import { useRef } from 'react'
import { palaceNames } from './natal'
import { coefficientNames, moveItem, newPalace, rankings, targetNames } from './optimization'
import type { Objective, OptimizationConfig, PalaceRule } from './optimization'

const priorities: Record<PalaceRule['priority'], string> = {
  CRITICAL: 'Đặc biệt ×4',
  PRIMARY: 'Ưu tiên chính ×3',
  SECONDARY: 'Ưu tiên phụ ×2',
  NORMAL: 'Bình thường ×1',
  CONSTRAINT_ONLY: 'Chỉ kiểm tra ngưỡng',
  IGNORE: 'Bỏ qua điểm cung',
}

export function NumericField({
  label,
  value,
  onChange,
  max = 10,
  min = 0,
  step = 0.05,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  max?: number
  min?: number
  step?: number
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(Number(event.target.value))}
        required
      />
    </label>
  )
}

function MoveButtons({
  label,
  index,
  count,
  move,
}: {
  label: string
  index: number
  count: number
  move: (to: number) => void
}) {
  return (
    <div className="optimization-order">
      <button
        type="button"
        className="secondary-button"
        aria-label={`Đưa ${label} lên`}
        disabled={index === 0}
        onClick={() => move(index - 1)}
      >
        ↑
      </button>
      <button
        type="button"
        className="secondary-button"
        aria-label={`Đưa ${label} xuống`}
        disabled={index === count - 1}
        onClick={() => move(index + 1)}
      >
        ↓
      </button>
    </div>
  )
}

export function OptimizationSettings({
  config,
  update,
  objectives,
  includeBone,
  hasCriteria,
}: {
  config: OptimizationConfig
  update: (config: OptimizationConfig) => void
  objectives: Objective[]
  includeBone: boolean
  hasCriteria: boolean
}) {
  const dragging = useRef<number | null>(null)
  const names = targetNames(config, objectives, includeBone)
  const movePalace = (from: number, to: number) =>
    update({ ...config, palaces: moveItem(config.palaces, from, to) })
  const updatePalace = (index: number, item: PalaceRule) =>
    update({ ...config, palaces: config.palaces.map((palace, offset) => (offset === index ? item : palace)) })
  const addObjective = (objective: Objective) =>
    update({
      ...config,
      objectives: [...config.objectives, { id: objective.id, weight: 25, palaces: objective.palaces }],
      coefficients: { ...config.coefficients, objective: config.coefficients.objective || 30 },
    })
  function removeObjective(index: number) {
    const next = config.objectives.filter((_, offset) => offset !== index)
    const targets = config.targets.flatMap((target) => {
      if (!target.metric.startsWith('o') || target.metric === 'overall') return [target]
      const offset = Number(target.metric.slice(1))
      if (offset === index) return []
      return [{ ...target, metric: 'o' + (offset > index ? offset - 1 : offset) }]
    })
    update({
      ...config,
      objectives: next,
      targets,
      coefficients: { ...config.coefficients, objective: next.length ? config.coefficients.objective : 0 },
    })
  }
  return (
    <div className="optimization-settings">
      <div className="search-fields">
        <label>
          Tên cấu hình
          <input
            value={config.name}
            required
            maxLength={60}
            onChange={(event) => update({ ...config, name: event.target.value })}
          />
        </label>
        <label>
          Cách xếp hạng
          <select
            value={config.ranking}
            onChange={(event) =>
              update({ ...config, ranking: event.target.value as OptimizationConfig['ranking'] })
            }
          >
            {Object.entries(rankings).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Tổ hợp cung</legend>
        <div className="optimization-pills">
          {palaceNames.map((name, index) => {
            const selected = config.palaces.some((palace) => palace.index === index)
            return (
              <button
                type="button"
                key={name}
                aria-pressed={selected}
                className={selected ? 'primary-button' : 'secondary-button'}
                onClick={() =>
                  update({
                    ...config,
                    palaces: selected
                      ? config.palaces.filter((palace) => palace.index !== index)
                      : [...config.palaces, newPalace(index)],
                  })
                }
              >
                {name}
              </button>
            )
          })}
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              update({
                ...config,
                palaces: [
                  ...config.palaces,
                  ...palaceNames.flatMap((_, index) =>
                    config.palaces.some((palace) => palace.index === index) ? [] : [newPalace(index)],
                  ),
                ],
              })
            }
          >
            Chọn cả 12 cung
          </button>
        </div>
        <ol className="optimization-rule-list">
          {config.palaces.map((palace, index) => {
            const name = palaceNames[palace.index]!
            return (
              <li
                key={name}
                onDragOver={(event) => {
                  if (dragging.current !== null) event.preventDefault()
                }}
                onDrop={(event) => {
                  if (dragging.current === null) return
                  event.preventDefault()
                  movePalace(dragging.current, index)
                  dragging.current = null
                }}
              >
                <strong>
                  <span
                    className="optimization-drag"
                    draggable
                    aria-hidden="true"
                    onDragStart={(event) => {
                      dragging.current = index
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/plain', name)
                    }}
                    onDragEnd={() => {
                      dragging.current = null
                    }}
                  >
                    ⋮⋮
                  </span>{' '}
                  {name}
                </strong>
                <label>
                  Mức ưu tiên
                  <select
                    aria-label={`Ưu tiên ${name}`}
                    value={palace.priority}
                    onChange={(event) =>
                      updatePalace(index, {
                        ...palace,
                        priority: event.target.value as PalaceRule['priority'],
                      })
                    }
                  >
                    {Object.entries(priorities).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <NumericField
                  label={`Trọng số ${name}`}
                  value={palace.weight}
                  max={100}
                  step={1}
                  onChange={(weight) => updatePalace(index, { ...palace, weight })}
                />
                <NumericField
                  label={`Điểm sàn ${name}`}
                  value={palace.minimum}
                  onChange={(minimum) => updatePalace(index, { ...palace, minimum })}
                />
                <MoveButtons
                  label={name}
                  index={index}
                  count={config.palaces.length}
                  move={(to) => movePalace(index, to)}
                />
              </li>
            )
          })}
        </ol>
      </fieldset>
      <fieldset>
        <legend>Mục tiêu nghiên cứu</legend>
        <label>
          Thêm mục tiêu
          <select
            value=""
            onChange={(event) => {
              const objective = objectives.find(({ id }) => id === event.target.value)
              if (objective) addObjective(objective)
            }}
          >
            <option value="">Chọn mục tiêu muốn ưu tiên</option>
            {[...new Set(objectives.map(({ category }) => category))].map((category) => (
              <optgroup key={category} label={category}>
                {objectives
                  .filter(
                    (objective) =>
                      objective.category === category &&
                      !config.objectives.some(({ id }) => id === objective.id),
                  )
                  .map((objective) => (
                    <option key={objective.id} value={objective.id}>
                      {objective.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        {config.objectives.map((goal, index) => {
          const label = objectives.find(({ id }) => id === goal.id)?.name ?? goal.id
          function editGoal(patch: Partial<typeof goal>) {
            update({
              ...config,
              objectives: config.objectives.map((item, offset) =>
                offset === index ? { ...item, ...patch } : item,
              ),
            })
          }
          return (
            <details key={goal.id} className="optimization-details">
              <summary>
                {label} · trọng số {goal.weight}
              </summary>
              <NumericField
                label={`Trọng số mục tiêu ${label}`}
                value={goal.weight}
                max={100}
                step={1}
                onChange={(weight) => editGoal({ weight })}
              />
              <div className="search-fields">
                {palaceNames.map((name, palace) => (
                  <NumericField
                    key={name}
                    label={name}
                    value={goal.palaces[palace] ?? 0}
                    max={100}
                    step={1}
                    onChange={(weight) => editGoal({ palaces: { ...goal.palaces, [palace]: weight } })}
                  />
                ))}
              </div>
              <button type="button" className="secondary-button" onClick={() => removeObjective(index)}>
                Bỏ mục tiêu {label}
              </button>
            </details>
          )
        })}
      </fieldset>
      <details className="optimization-details">
        <summary>Ngưỡng tìm kiếm và thứ tự nới lỏng</summary>
        <p>
          Giảm từng bước 0,05 điểm theo thứ tự dưới đây. Điểm sàn của cung và ngưỡng được khóa luôn bắt buộc.
        </p>
        {config.targets.map((target, index) => (
          <div key={target.metric} className="optimization-target">
            <strong>{names[target.metric]}</strong>
            <NumericField
              label="Bắt đầu"
              value={target.start}
              onChange={(start) =>
                update({
                  ...config,
                  targets: config.targets.map((item) => (item === target ? { ...item, start } : item)),
                })
              }
            />
            <NumericField
              label="Tối thiểu"
              value={target.minimum}
              max={target.start}
              onChange={(minimum) =>
                update({
                  ...config,
                  targets: config.targets.map((item) => (item === target ? { ...item, minimum } : item)),
                })
              }
            />
            <label className="check-label">
              <input
                type="checkbox"
                checked={target.fixed}
                onChange={(event) =>
                  update({
                    ...config,
                    targets: config.targets.map((item) =>
                      item === target ? { ...item, fixed: event.target.checked } : item,
                    ),
                  })
                }
              />{' '}
              Giữ nguyên
            </label>
            <MoveButtons
              label={names[target.metric] ?? target.metric}
              index={index}
              count={config.targets.length}
              move={(to) => update({ ...config, targets: moveItem(config.targets, index, to) })}
            />
            <button
              type="button"
              className="secondary-button"
              onClick={() =>
                update({
                  ...config,
                  targets: config.targets.filter((item) => item !== target),
                })
              }
            >
              Bỏ ngưỡng
            </button>
          </div>
        ))}
        <label>
          Thêm một ngưỡng
          <select
            value=""
            onChange={(event) => {
              if (event.target.value)
                update({
                  ...config,
                  targets: [
                    ...config.targets,
                    { metric: event.target.value, start: 10, minimum: 0, fixed: false },
                  ],
                })
            }}
          >
            <option value="">Chọn chỉ số</option>
            {Object.entries(names)
              .filter(([metric]) => !config.targets.some((target) => target.metric === metric))
              .map(([metric, name]) => (
                <option key={metric} value={metric}>
                  {name}
                </option>
              ))}
          </select>
        </label>
      </details>
      <details className="optimization-details">
        <summary>Hệ số điểm tổng hợp</summary>
        <div className="search-fields">
          {(Object.keys(coefficientNames) as (keyof typeof coefficientNames)[])
            .filter(
              (field) =>
                (field !== 'objective' || config.objectives.length) &&
                (field !== 'bone' || includeBone) &&
                (field !== 'criteria' || hasCriteria),
            )
            .map((field) => (
              <NumericField
                key={field}
                label={coefficientNames[field]}
                value={config.coefficients[field]}
                max={100}
                step={1}
                onChange={(weight) =>
                  update({ ...config, coefficients: { ...config.coefficients, [field]: weight } })
                }
              />
            ))}
        </div>
      </details>
    </div>
  )
}
