import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { branches } from './api'
import { starGroups } from './catalog'
import { Chart } from './Chart'
import { starPhase } from './chart-tradition'
import type { ChartQuery, Condition, Kind, Rules } from './natal'

type Section = 'PALACE' | 'MAJORS' | 'AUXILIARY' | 'LIFE_STAGE' | 'BORDER'
export interface SheetRow {
  condition: Condition
  group: string
  required: boolean
}
interface Cycle {
  branch: number
  start: string
  direction: 1 | -1
}
const mod = (value: number) => (value + 120) % 12
const majors = new Set(starGroups[0]?.stars.map(({ name }) => name))
const ratings = new Set([
  ...majors,
  'Văn Xương',
  'Văn Khúc',
  'Kình Dương',
  'Đà La',
  'Địa Không',
  'Địa Kiếp',
  'Hỏa Tinh',
  'Linh Tinh',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
])
const labels: Record<Kind, string> = {
  STAR: 'Sao',
  EMPTY_MAJOR: 'Vô Chính Diệu',
  PALACE: 'Tên cung',
  BODY: 'Thân cư',
  LIFE_STAGE: 'Trường Sinh',
  TUAN: 'Tuần',
  TRIET: 'Triệt',
}

export function restoreSheet(query?: ChartQuery): SheetRow[] {
  return (
    query?.conditions.map((condition, index) => ({
      condition,
      group: query.groups
        ? String(query.groups.findIndex((members) => members.includes(index)))
        : `branch-${condition.branch ?? index}`,
      required: query.required?.includes(index) ?? false,
    })) ?? []
  )
}

function compileCycle(cycle: Cycle, lifeStages: string[], branch: number) {
  return lifeStages[mod(lifeStages.indexOf(cycle.start) + (branch - cycle.branch) * cycle.direction)]
}

function restoreCycle(rows: SheetRow[], stages: string[]): Cycle | null {
  const saved = rows.filter(({ condition }) => condition.kind === 'LIFE_STAGE' && !condition.negate)
  const origin = saved[0]?.condition
  if (origin?.branch == null || !origin.value || !stages.includes(origin.value)) return null
  const adjacent = saved.find(({ condition }) => condition.branch === mod(origin.branch! + 1))?.condition
    .value
  if (!adjacent) return null
  const direction = adjacent === stages[mod(stages.indexOf(origin.value) + 1)] ? 1 : -1
  return { branch: origin.branch, start: origin.value, direction }
}

export function SheetSearchEditor({
  rules,
  rows,
  onChange,
  mode,
}: {
  rules: Rules
  rows: SheetRow[]
  onChange: (rows: SheetRow[]) => void
  mode: 'ALL' | 'ANY'
}) {
  const [active, setActive] = useState<{ branch: number; section: Section; left: number; top: number }>()
  const [cycle, setCycle] = useState(() => restoreCycle(rows, rules.lifeStages))
  const [major, setMajor] = useState('')
  const [auxiliary, setAuxiliary] = useState('')
  const [dignity, setDignity] = useState<Condition['dignity']>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (active && !dialog.current?.open) dialog.current?.showModal()
    else if (!active && dialog.current?.open) dialog.current.close()
  }, [active])

  function show(event: MouseEvent<HTMLButtonElement>, branch: number, section: Section) {
    const box = event.currentTarget.getBoundingClientRect()
    const left = Math.max(8, Math.min(box.left - 12, window.innerWidth - 380))
    const top = Math.max(8, Math.min(box.bottom + 5, window.innerHeight - 460))
    setMajor('')
    setAuxiliary('')
    setDignity(null)
    setActive({ branch, section, left, top })
  }
  const branch = active?.branch ?? 0
  const group =
    rows.find(
      (row) =>
        row.condition.branch === branch &&
        !['PALACE', 'LIFE_STAGE', 'TUAN', 'TRIET'].includes(row.condition.kind),
    )?.group ?? `branch-${branch}`
  const required = rows.some((row) => row.condition.branch === branch && row.group === group && row.required)
  const selected = rows.filter((row) => row.condition.branch === branch)
  const fixedPairs = new Map<number, string[]>()
  for (const kind of ['TUAN', 'TRIET'] as const) {
    for (const row of rows) {
      const pos = row.condition.branch
      if (row.condition.kind !== kind || row.condition.negate || pos == null || pos % 2 !== 0) continue
      if (
        rows.some(
          ({ condition }) => condition.kind === kind && condition.branch === pos + 1 && !condition.negate,
        )
      ) {
        fixedPairs.set(pos, [...(fixedPairs.get(pos) ?? []), labels[kind]])
      }
    }
  }

  function newRow(
    at: number,
    kind: Kind,
    value: string | null,
    rating: Condition['dignity'] = null,
    rowGroup = group,
    mandatory = required,
  ): SheetRow {
    return {
      condition: { branch: at, palaceIndex: null, kind, value, dignity: rating, negate: false },
      group: rowGroup,
      required: mandatory,
    }
  }
  function setPalaceRing(value: string) {
    const remaining = rows.filter(({ condition }) => condition.kind !== 'PALACE')
    onChange(value ? [...remaining, newRow(branch, 'PALACE', value, null, 'palace-circle', true)] : remaining)
  }

  function palaceAt(target: number) {
    const anchors = rows.filter(
      ({ condition }) =>
        condition.kind === 'PALACE' && condition.branch != null && !condition.negate && condition.value,
    )
    const origin = anchors[0]?.condition
    if (!origin || origin.branch == null) return null
    const life = mod(origin.branch - rules.palaces.indexOf(origin.value ?? ''))
    if (
      anchors.some(
        ({ condition }) => mod(condition.branch! - rules.palaces.indexOf(condition.value ?? '')) !== life,
      )
    ) {
      return anchors.find(({ condition }) => condition.branch === target)?.condition.value
    }
    return rules.palaces[mod(target - life)]
  }

  function setRing(next: Cycle | null) {
    const remaining = rows.filter(({ condition }) => condition.kind !== 'LIFE_STAGE')
    const other = next ? mod(next.branch + 1) : 0
    setCycle(next)
    onChange(
      next
        ? [
            ...remaining,
            newRow(next.branch, 'LIFE_STAGE', next.start, null, 'life-circle', true),
            newRow(
              other,
              'LIFE_STAGE',
              compileCycle(next, rules.lifeStages, other)!,
              null,
              'life-circle',
              true,
            ),
          ]
        : remaining,
    )
  }
  function setBorder(kind: 'TUAN' | 'TRIET', add: boolean) {
    const remaining = rows.filter(({ condition }) => condition.kind !== kind)
    const start = branch - (branch % 2)
    onChange(
      add
        ? [
            ...remaining,
            newRow(start, kind, null, null, kind, true),
            newRow(start + 1, kind, null, null, kind, true),
          ]
        : remaining,
    )
  }
  function addStar(value: string) {
    if (
      !value ||
      rows.length >= 128 ||
      rows.some(
        ({ condition }) => condition.kind === 'STAR' && !condition.negate && condition.value === value,
      )
    )
      return
    const remaining = majors.has(value)
      ? rows.filter(({ condition }) => condition.branch !== branch || condition.kind !== 'EMPTY_MAJOR')
      : rows
    onChange([...remaining, newRow(branch, 'STAR', value, ratings.has(value) ? dignity : null)])
    setMajor('')
    setAuxiliary('')
    setDignity(null)
  }
  const stars = selected.filter(({ condition }) => condition.kind === 'STAR')
  const noMajor = selected.some(({ condition }) => condition.kind === 'EMPTY_MAJOR')
  const majorCount = stars.filter(({ condition }) => majors.has(condition.value ?? '')).length
  const palace = palaceAt(branch)
  const unavailable = new Set(
    rows
      .filter(({ condition }) => condition.kind === 'STAR' && !condition.negate)
      .map(({ condition }) => condition.value),
  )
  const compatible = rows.filter((row) => mode === 'ALL' || row.required || row.group === group)
  const layouts = Object.entries(rules.majorLayouts ?? {})
  function matchingPositions(eligible: SheetRow[]) {
    return Array.from({ length: 12 }, (_, index) => index).filter((anchor) =>
      eligible.every(({ condition }) => {
        if (condition.branch == null || condition.negate) return true
        const star = condition.value && rules.majorLayouts?.[condition.value]
        if (condition.kind === 'STAR' && star) {
          return (
            star[anchor] === condition.branch &&
            (!condition.dignity ||
              rules.majorDignities?.[condition.value!]?.[condition.branch] === condition.dignity)
          )
        }
        if (condition.kind === 'EMPTY_MAJOR')
          return layouts.every(([, targets]) => targets[anchor] !== condition.branch)
        return true
      }),
    )
  }
  const positions = matchingPositions(compatible)
  const canBeEmpty = matchingPositions(
    compatible.filter(({ condition }) => condition.branch !== branch || !majors.has(condition.value ?? '')),
  ).some((anchor) => layouts.every(([, places]) => places[anchor] !== branch))
  const projected = matchingPositions(rows)
  const majorAnchor = projected.length === 1 ? projected[0] : undefined
  const majorPanel = active?.section === 'MAJORS'
  const starPanel = majorPanel || active?.section === 'AUXILIARY'
  const shownStars = stars.filter(({ condition }) => majors.has(condition.value ?? '') === majorPanel)
  const ratedMajor = rules.majorDignities?.[major]?.[branch]
  const ratingOptions =
    major && ratedMajor !== undefined ? (ratedMajor === '.' ? [] : [ratedMajor]) : ['M', 'V', 'Đ', 'B', 'H']
  const selectedStage = cycle
    ? compileCycle(cycle, rules.lifeStages, branch)
    : selected.find(({ condition }) => condition.kind === 'LIFE_STAGE')?.condition.value
  function directionsFor(at: number, stage: string) {
    const index = rules.lifeStages.indexOf(stage)
    return ([1, -1] as const).filter((direction) =>
      rules.lifeStageStarts.includes(mod(at - index * direction)),
    )
  }
  const possibleDirections = cycle ? directionsFor(cycle.branch, cycle.start) : []
  const possibleStages = rules.lifeStages.filter((stage) => directionsFor(branch, stage).length > 0)
  const stageValue = selectedStage ?? ''
  const boundary = branch - (branch % 2)
  const currentMarks = fixedPairs.get(boundary) ?? []

  function question(at: number, section: Section, label: string, value?: string | null) {
    return (
      <button
        className="chart-question"
        type="button"
        aria-label={`${label} tại ${branches[at]}`}
        aria-haspopup="dialog"
        onClick={(event) => show(event, at, section)}
      >
        {value || '?'}
      </button>
    )
  }

  return (
    <>
      <Chart
        branchHeader={(index) => question(index, 'PALACE', 'Chọn tên cung', palaceAt(index))}
        highlight={active ? [branch] : []}
        branchContent={(index) => {
          const data = rows.filter(({ condition }) => condition.branch === index)
          const stars = data.filter(
            ({ condition }) => condition.kind === 'STAR' || condition.kind === 'EMPTY_MAJOR',
          )
          const explicit = stars.filter(
            ({ condition }) => majors.has(condition.value ?? '') || condition.kind === 'EMPTY_MAJOR',
          )
          const inferred =
            majorAnchor === undefined
              ? []
              : layouts.filter(
                  ([name, layout]) =>
                    layout[majorAnchor] === index &&
                    !explicit.some(({ condition }) => condition.value === name),
                )
          const secondary = stars.filter(
            ({ condition }) => condition.kind === 'STAR' && !majors.has(condition.value ?? ''),
          )
          return (
            <div className="sheet-search-cell">
              <div className="sheet-search-stars">
                {question(index, 'MAJORS', 'Chọn chính tinh')}
                <ul className="branch-selections">
                  {explicit.map(({ condition }) => (
                    <li
                      key={condition.value ?? 'empty'}
                      data-major
                      data-phase={starPhase(condition.value ?? '')}
                    >
                      {condition.negate && '¬ '}
                      {condition.value || labels[condition.kind]}
                      {condition.dignity ? ` (${condition.dignity})` : ''}
                    </li>
                  ))}
                  {inferred.map(([name]) => (
                    <li
                      key={name}
                      data-major
                      data-phase={starPhase(name)}
                      data-inferred
                      title="Vị trí tự an theo vòng chính tinh"
                    >
                      {name}
                    </li>
                  ))}
                  {majorAnchor !== undefined && !explicit.length && !inferred.length && (
                    <li data-inferred>Vô Chính Diệu</li>
                  )}
                </ul>
                {question(index, 'AUXILIARY', 'Chọn phụ tinh')}
                {!!secondary.length && (
                  <ul className="branch-selections">
                    {secondary.map(({ condition }) => (
                      <li key={condition.value} data-phase={starPhase(condition.value ?? '')}>
                        {condition.value}
                        {condition.dignity ? ` (${condition.dignity})` : ''}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <footer>
                {question(index, 'BORDER', 'Chọn Tuần hoặc Triệt')}
                {question(
                  index,
                  'LIFE_STAGE',
                  'Chọn vòng Trường Sinh',
                  cycle
                    ? compileCycle(cycle, rules.lifeStages, index)
                    : data.find(({ condition }) => condition.kind === 'LIFE_STAGE')?.condition.value,
                )}
              </footer>
            </div>
          )
        }}
        searchBoundaries={[...fixedPairs].map(([firstBranch, names]) => ({ firstBranch, names }))}
        centerContent={
          <div className="sheet-search-guide">
            <h2>Truy xuất lá số</h2>
            <p>Chọn dấu hỏi tại từng vị trí của cung.</p>
            <small>{rows.length} điều kiện đã đặt</small>
          </div>
        }
      />
      <dialog
        ref={dialog}
        className="sheet-question-dialog"
        style={{ left: active?.left, top: active?.top }}
        aria-labelledby="sheet-question-title"
        onClose={() => setActive(undefined)}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
      >
        {active && (
          <section>
            <header>
              <h2 id="sheet-question-title">Địa chi {branches[branch]}</h2>
              <button
                type="button"
                className="secondary-button"
                onClick={() => dialog.current?.close()}
                aria-label="Đóng chỉnh sửa"
              >
                ×
              </button>
            </header>
            {active.section === 'PALACE' && (
              <>
                <label>
                  Tên cung{' '}
                  <select value={palace ?? ''} onChange={(event) => setPalaceRing(event.target.value)}>
                    <option value="">Bất kỳ</option>
                    {rules.palaces.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={selected.some(({ condition }) => condition.kind === 'BODY')}
                    onChange={(event) =>
                      onChange(
                        event.target.checked
                          ? [
                              ...rows.filter(({ condition }) => condition.kind !== 'BODY'),
                              newRow(branch, 'BODY', null),
                            ]
                          : rows.filter(
                              ({ condition }) => condition.kind !== 'BODY' || condition.branch !== branch,
                            ),
                      )
                    }
                  />{' '}
                  Thân cư
                </label>
              </>
            )}
            {starPanel && (
              <>
                {majorPanel && (
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={noMajor}
                      disabled={!noMajor && !canBeEmpty}
                      onChange={(event) =>
                        onChange(
                          event.target.checked
                            ? [
                                ...rows.filter(
                                  ({ condition }) =>
                                    condition.branch !== branch || !majors.has(condition.value ?? ''),
                                ),
                                newRow(branch, 'EMPTY_MAJOR', null),
                              ]
                            : rows.filter(
                                ({ condition }) =>
                                  condition.branch !== branch || condition.kind !== 'EMPTY_MAJOR',
                              ),
                        )
                      }
                    />{' '}
                    Vô Chính Diệu
                  </label>
                )}
                {majorPanel ? (
                  <label>
                    Chính tinh{' '}
                    <select
                      value={major}
                      disabled={noMajor || majorCount >= 2}
                      onChange={(event) => {
                        setMajor(event.target.value)
                        setAuxiliary('')
                        setDignity(null)
                      }}
                    >
                      <option value="">Chọn chính tinh</option>
                      {rules.stars
                        .filter(
                          (name) =>
                            majors.has(name) &&
                            !unavailable.has(name) &&
                            (!rules.majorLayouts?.[name] ||
                              positions.some((anchor) => rules.majorLayouts?.[name]?.[anchor] === branch)),
                        )
                        .map((name) => (
                          <option key={name}>{name}</option>
                        ))}
                    </select>
                  </label>
                ) : (
                  <label>
                    Phụ tinh{' '}
                    <select
                      value={auxiliary}
                      onChange={(event) => {
                        setAuxiliary(event.target.value)
                        setMajor('')
                        setDignity(null)
                      }}
                    >
                      <option value="">Chọn phụ tinh</option>
                      {starGroups.slice(1).map((item) => (
                        <optgroup key={item.label} label={item.label}>
                          {item.stars
                            .filter(({ name }) => rules.stars.includes(name) && !unavailable.has(name))
                            .map(({ name }) => (
                              <option key={name}>{name}</option>
                            ))}
                        </optgroup>
                      ))}
                      <optgroup label="Sao bổ sung">
                        {rules.stars
                          .filter(
                            (name) =>
                              !unavailable.has(name) &&
                              !starGroups.some((item) => item.stars.some((star) => star.name === name)),
                          )
                          .map((name) => (
                            <option key={name}>{name}</option>
                          ))}
                      </optgroup>
                    </select>
                  </label>
                )}
                <label>
                  Độ sáng{' '}
                  <select
                    value={dignity ?? ''}
                    disabled={!ratings.has(major || auxiliary) || !ratingOptions.length}
                    onChange={(event) => setDignity((event.target.value || null) as Condition['dignity'])}
                  >
                    <option value="">Bất kỳ</option>
                    {ratingOptions.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </label>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={!(major || auxiliary) || rows.length >= 128}
                  onClick={() => addStar(major || auxiliary)}
                >
                  Thêm sao
                </button>
                {shownStars.map((row) => (
                  <div className="sheet-star-entry" key={row.condition.value}>
                    <span data-phase={starPhase(row.condition.value ?? '')}>{row.condition.value}</span>
                    {row.condition.value && ratings.has(row.condition.value) && (
                      <select
                        aria-label={`Độ sáng ${row.condition.value}`}
                        value={row.condition.dignity ?? ''}
                        onChange={(event) => {
                          const next = (event.target.value || null) as Condition['dignity']
                          onChange(
                            rows.map((item) =>
                              item === row
                                ? { ...item, condition: { ...item.condition, dignity: next } }
                                : item,
                            ),
                          )
                        }}
                      >
                        <option value="">Bất kỳ</option>
                        {(majorPanel
                          ? [rules.majorDignities?.[row.condition.value]?.[branch]]
                          : ['M', 'V', 'Đ', 'B', 'H']
                        )
                          .filter((state) => state && state !== '.')
                          .map((state) => (
                            <option key={state}>{state}</option>
                          ))}
                      </select>
                    )}
                    <button
                      type="button"
                      className="secondary-button"
                      aria-label={`Bỏ sao ${row.condition.value}`}
                      onClick={() => onChange(rows.filter((item) => item !== row))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </>
            )}
            {active.section === 'LIFE_STAGE' && (
              <>
                <label>
                  Vòng Trường Sinh{' '}
                  <select
                    value={possibleStages.includes(stageValue) ? stageValue : ''}
                    onChange={(event) => {
                      const start = event.target.value
                      const directions = directionsFor(branch, start)
                      const preferred = cycle?.direction ?? 1
                      const direction = directions.includes(preferred) ? preferred : directions[0]
                      setRing(start && direction ? { branch, start, direction } : null)
                    }}
                  >
                    <option value="">Bất kỳ</option>
                    {possibleStages.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Chiều an vòng{' '}
                  <select
                    value={cycle?.direction ?? 1}
                    disabled={!cycle}
                    onChange={(event) =>
                      cycle && setRing({ ...cycle, direction: event.target.value === '1' ? 1 : -1 })
                    }
                  >
                    {possibleDirections.map((direction) => (
                      <option key={direction} value={direction}>{direction === 1 ? 'Thuận' : 'Nghịch'}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {active.section === 'BORDER' && (
              <>
                <p>
                  Đường kẻ {branches[boundary]} · {branches[boundary + 1]}
                </p>
                {(['TUAN', 'TRIET'] as const).map((kind) => (
                  <label className="check-label" key={kind}>
                    <input
                      type="checkbox"
                      disabled={kind === 'TRIET' && boundary > 8}
                      checked={currentMarks.includes(labels[kind])}
                      onChange={(event) => setBorder(kind, event.target.checked)}
                    />{' '}
                    {labels[kind]}
                  </label>
                ))}
              </>
            )}
            {(active.section === 'PALACE' || starPanel) && (
              <>
                <label>
                  Nhóm khớp{' '}
                  <select
                    value={group.startsWith('branch-') ? '' : group}
                    onChange={(event) => {
                      const nextGroup = event.target.value || `branch-${branch}`
                      onChange(
                        rows.map((item) =>
                          item.condition.branch === branch &&
                          item.group === group &&
                          item.condition.kind !== 'PALACE'
                            ? { ...item, group: nextGroup }
                            : item,
                        ),
                      )
                    }}
                  >
                    <option value="">Theo riêng cung này</option>
                    {Array.from({ length: 12 }, (_, id) => (
                      <option key={id} value={id}>
                        Nhóm {id + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={required}
                    onChange={(event) =>
                      onChange(
                        rows.map((item) =>
                          item.condition.branch === branch &&
                          item.group === group &&
                          item.condition.kind !== 'PALACE'
                            ? { ...item, required: event.target.checked }
                            : item,
                        ),
                      )
                    }
                  />{' '}
                  Cung bắt buộc
                </label>
              </>
            )}
          </section>
        )}
      </dialog>
    </>
  )
}
