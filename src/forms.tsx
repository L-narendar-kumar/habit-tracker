import { useState } from 'react'
import {
  fmt, goalAmount, setAmount, toggleItem, type Category, type Data, type Goal, type Habit, type HabitType,
  type Schedule, type Task,
} from './habits'
import { CategoryPicker, Choice, Field, PRIORITIES, Sheet, fmtSeconds, ghostBtn, input, primaryBtn } from './ui'

const toNum = (v: string, min = 1) => Math.max(min, Number(v) || min)

const DEFAULT_SCHEDULE: Record<Schedule['kind'], Schedule> = {
  daily: { kind: 'daily' },
  weekdays: { kind: 'weekdays', days: [1, 2, 3, 4, 5] },
  everyN: { kind: 'everyN', n: 2 },
  perWeek: { kind: 'perWeek', n: 3 },
  perMonth: { kind: 'perMonth', n: 10 },
}
const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

function ScheduleEditor({ value, onChange, flexible }: { value: Schedule; onChange: (s: Schedule) => void; flexible: boolean }) {
  const kinds: [Schedule['kind'], string][] = [['daily', 'Every day'], ['weekdays', 'Specific days'], ['everyN', 'Every N days']]
  if (flexible) kinds.push(['perWeek', 'Times a week'], ['perMonth', 'Times a month'])
  return (
    <>
      <Choice value={value.kind} options={kinds} onChange={(k) => onChange(DEFAULT_SCHEDULE[k])} />
      {value.kind === 'weekdays' && (
        <div className="mt-3 flex justify-between gap-1">
          {WEEKDAYS.map((d, i) => {
            const on = value.days.includes(i)
            return (
              <button
                key={i}
                type="button"
                aria-pressed={on}
                aria-label={['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}
                onClick={() => {
                  const days = on ? value.days.filter((x) => x !== i) : [...value.days, i]
                  if (days.length) onChange({ kind: 'weekdays', days })
                }}
                className={`size-10 rounded-full font-semibold transition ${on ? 'bg-emerald-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}`}
              >
                {d}
              </button>
            )
          })}
        </div>
      )}
      {(value.kind === 'everyN' || value.kind === 'perWeek' || value.kind === 'perMonth') && (
        <div className="mt-3 flex items-center gap-2 text-zinc-300">
          {value.kind === 'everyN' ? 'Every' : ''}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={value.kind === 'perWeek' ? 7 : value.kind === 'perMonth' ? 31 : 365}
            aria-label="Number"
            className={`${input} w-20`}
            value={value.n}
            onChange={(e) => onChange({ ...value, n: toNum(e.target.value) })}
          />
          {value.kind === 'everyN' ? 'days' : value.kind === 'perWeek' ? 'times a week' : 'times a month'}
        </div>
      )}
    </>
  )
}

export function HabitForm({ data, initial, isNew, onSave, onClose }: {
  data: Data; initial: Habit; isNew: boolean; onSave: (h: Habit) => void; onClose: () => void
}) {
  const [h, setH] = useState(initial)
  const set = (p: Partial<Habit>) => setH((x) => ({ ...x, ...p }))
  const valid = h.name.trim() && (h.type !== 'checklist' || h.items.length > 0)
  return (
    <Sheet title={isNew ? 'New habit' : 'Edit habit'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) onSave({ ...h, name: h.name.trim() })
        }}
      >
        <Field label="Name">
          <input autoFocus={isNew} className={`${input} w-full`} placeholder="e.g. Drink water" value={h.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="Category">
          <CategoryPicker data={data} value={h.categoryId} onChange={(categoryId) => set({ categoryId })} />
        </Field>
        <Field label="How do you track it?">
          {isNew ? (
            <Choice<HabitType>
              value={h.type}
              options={[['yesno', 'Yes / No'], ['number', 'Amount'], ['timer', 'Timer'], ['checklist', 'Checklist']]}
              onChange={(type) => set({ type, target: type === 'timer' ? 15 : type === 'number' ? 8 : 1 })}
            />
          ) : (
            <p className="text-zinc-300">{{ yesno: 'Yes / No', number: 'Amount', timer: 'Timer', checklist: 'Checklist' }[h.type]}</p>
          )}
        </Field>
        {h.type === 'number' && (
          <Field label="Goal">
            <div className="flex flex-wrap items-center gap-2">
              <select className={`${input} w-auto`} aria-label="Goal type" value={h.goal} onChange={(e) => set({ goal: e.target.value as Goal })}>
                <option value="atLeast">At least</option>
                <option value="atMost">At most</option>
                <option value="exactly">Exactly</option>
              </select>
              <input type="number" inputMode="decimal" min={0} aria-label="Target" className={`${input} w-24`} value={h.target}
                onChange={(e) => set({ target: Math.max(0, Number(e.target.value) || 0) })} />
              <input aria-label="Unit" className={`${input} w-32`} placeholder="glasses" value={h.unit} onChange={(e) => set({ unit: e.target.value })} />
            </div>
          </Field>
        )}
        {h.type === 'timer' && (
          <Field label="Goal (minutes a day)">
            <input type="number" inputMode="numeric" min={1} className={`${input} w-28`} value={h.target} onChange={(e) => set({ target: toNum(e.target.value) })} />
          </Field>
        )}
        {h.type === 'checklist' && (
          <Field label="Items (one per line)">
            <textarea
              rows={4}
              className={`${input} w-full`}
              placeholder={'Stretch\nPush-ups\nPlank'}
              defaultValue={h.items.join('\n')}
              onChange={(e) => set({ items: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
            />
          </Field>
        )}
        <Field label="Frequency">
          <ScheduleEditor value={h.schedule} onChange={(schedule) => set({ schedule })} flexible />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start date">
            <input type="date" className={`${input} w-full`} value={h.startDate} onChange={(e) => e.target.value && set({ startDate: e.target.value })} />
          </Field>
          <Field label="End date">
            <input type="date" className={`${input} w-full`} min={h.startDate} value={h.endDate ?? ''} onChange={(e) => set({ endDate: e.target.value || null })} />
          </Field>
        </div>
        <Field label="Reminder">
          <input type="time" className={`${input} w-36`} value={h.reminder} onChange={(e) => set({ reminder: e.target.value })} />
        </Field>
        <Field label="Priority">
          <Choice value={h.priority} options={PRIORITIES} onChange={(priority) => set({ priority })} />
        </Field>
        <Field label="Notes">
          <textarea rows={2} className={`${input} w-full`} value={h.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
        <button disabled={!valid} className={`${primaryBtn} w-full`}>Save</button>
      </form>
    </Sheet>
  )
}

export function TaskForm({ data, initial, isNew, onSave, onDelete, onClose }: {
  data: Data; initial: Task; isNew: boolean; onSave: (t: Task) => void; onDelete: () => void; onClose: () => void
}) {
  const [t, setT] = useState(initial)
  const set = (p: Partial<Task>) => setT((x) => ({ ...x, ...p }))
  return (
    <Sheet title={isNew ? 'New task' : 'Edit task'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (t.name.trim()) onSave({ ...t, name: t.name.trim() })
        }}
      >
        <Field label="Name">
          <input autoFocus={isNew} className={`${input} w-full`} placeholder="e.g. Pay rent" value={t.name} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label="Category">
          <CategoryPicker data={data} value={t.categoryId} onChange={(categoryId) => set({ categoryId })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.repeat ? 'Starts' : 'Date'}>
            <input type="date" className={`${input} w-full`} value={t.date} onChange={(e) => e.target.value && set({ date: e.target.value })} />
          </Field>
          <Field label="Reminder">
            <input type="time" className={`${input} w-full`} value={t.time} onChange={(e) => set({ time: e.target.value })} />
          </Field>
        </div>
        <Field label="Repeat">
          <label className="mb-3 flex items-center gap-2 text-zinc-300">
            <input type="checkbox" className="size-4 accent-emerald-500" checked={!!t.repeat} onChange={(e) => set({ repeat: e.target.checked ? { kind: 'daily' } : null })} />
            Recurring task
          </label>
          {t.repeat && <ScheduleEditor value={t.repeat} onChange={(repeat) => set({ repeat })} flexible={false} />}
        </Field>
        <Field label="Priority">
          <Choice value={t.priority} options={PRIORITIES} onChange={(priority) => set({ priority })} />
        </Field>
        <Field label="Notes">
          <textarea rows={2} className={`${input} w-full`} value={t.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
        <div className="flex gap-2">
          {!isNew && (
            <button type="button" className={`${ghostBtn} text-red-400`} onClick={() => confirm(`Delete "${t.name}"?`) && onDelete()}>
              Delete
            </button>
          )}
          <button disabled={!t.name.trim()} className={`${primaryBtn} flex-1`}>Save</button>
        </div>
      </form>
    </Sheet>
  )
}

const COLORS = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#10b981', '#14b8a6', '#3b82f6', '#6366f1', '#a855f7', '#ec4899', '#64748b', '#71717a']

export function CategoryForm({ initial, isNew, onSave, onDelete, onClose }: {
  initial: Category; isNew: boolean; onSave: (c: Category) => void; onDelete: () => void; onClose: () => void
}) {
  const [c, setC] = useState(initial)
  return (
    <Sheet title={isNew ? 'New category' : 'Edit category'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (c.name.trim()) onSave({ ...c, name: c.name.trim(), icon: c.icon.trim() || '⭐' })
        }}
      >
        <div className="flex gap-3">
          <Field label="Icon">
            <input aria-label="Icon (emoji)" className={`${input} w-16 text-center text-xl`} value={c.icon} onChange={(e) => setC({ ...c, icon: [...e.target.value].slice(-2).join('') })} />
          </Field>
          <div className="flex-1">
            <Field label="Name">
              <input autoFocus={isNew} className={`${input} w-full`} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
            </Field>
          </div>
        </div>
        <Field label="Color">
          <div className="flex flex-wrap gap-2">
            {COLORS.map((col) => (
              <button key={col} type="button" aria-label={col} aria-pressed={c.color === col} onClick={() => setC({ ...c, color: col })}
                className={`size-9 rounded-full ${c.color === col ? 'ring-2 ring-zinc-100 ring-offset-2 ring-offset-zinc-900' : ''}`} style={{ background: col }} />
            ))}
          </div>
        </Field>
        <div className="flex gap-2">
          {!isNew && (
            <button type="button" className={`${ghostBtn} text-red-400`} onClick={() => confirm(`Delete "${c.name}"? Its habits and tasks stay, without a category.`) && onDelete()}>
              Delete
            </button>
          )}
          <button disabled={!c.name.trim()} className={`${primaryBtn} flex-1`}>Save</button>
        </div>
      </form>
    </Sheet>
  )
}

// Log an amount, minutes or checklist items for one habit on one day.
export function LogSheet({ habit, date, onChange, onClose, onTimer }: {
  habit: Habit; date: string; onChange: (h: Habit) => void; onClose: () => void; onTimer?: () => void
}) {
  const timer = habit.type === 'timer'
  const cur = habit.log[date]
  const [val, setVal] = useState(cur === undefined ? '' : String(timer ? Math.round((cur / 60) * 10) / 10 : cur))
  const title = `${habit.name} · ${fmt(date, { weekday: 'short', day: 'numeric', month: 'short' })}`

  if (habit.type === 'checklist') {
    const checked = habit.checked[date] ?? []
    return (
      <Sheet title={title} onClose={onClose}>
        <p className="mb-3 text-sm text-zinc-400">{checked.length} of {habit.items.length} done</p>
        <ul className="space-y-2">
          {habit.items.map((item, i) => (
            <li key={i}>
              <label className="flex items-center gap-3 rounded-xl bg-zinc-800/60 px-4 py-3">
                <input type="checkbox" className="size-5 accent-emerald-500" checked={checked.includes(i)} onChange={() => onChange(toggleItem(habit, date, i))} />
                <span className={checked.includes(i) ? 'text-zinc-500 line-through' : ''}>{item}</span>
              </label>
            </li>
          ))}
        </ul>
      </Sheet>
    )
  }

  const step = timer ? 5 : 1
  const save = (v: string) => {
    onChange(setAmount(habit, date, v === '' ? null : Math.max(0, timer ? Math.round(Number(v) * 60) : Number(v))))
    onClose()
  }
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="mb-4 text-sm text-zinc-400">
        Goal: {timer ? fmtSeconds(goalAmount(habit)) : `${{ atLeast: 'at least', atMost: 'at most', exactly: 'exactly' }[habit.goal]} ${habit.target} ${habit.unit}`}
      </p>
      <form onSubmit={(e) => { e.preventDefault(); save(val) }}>
        <div className="mb-5 flex items-center justify-center gap-3">
          <button type="button" aria-label={`Minus ${step}`} className="size-12 rounded-full bg-zinc-800 text-2xl" onClick={() => setVal(String(Math.max(0, Number(val || 0) - step)))}>−</button>
          <input autoFocus type="number" inputMode="decimal" min={0} step="any" aria-label={timer ? 'Minutes' : habit.unit || 'Amount'}
            className={`${input} w-28 text-center text-2xl font-bold`} value={val} onChange={(e) => setVal(e.target.value)} />
          <button type="button" aria-label={`Plus ${step}`} className="size-12 rounded-full bg-zinc-800 text-2xl" onClick={() => setVal(String(Number(val || 0) + step))}>+</button>
        </div>
        <p className="-mt-3 mb-5 text-center text-sm text-zinc-500">{timer ? 'minutes' : habit.unit}</p>
        <div className="flex gap-2">
          <button type="button" className={ghostBtn} onClick={() => save('')}>Clear</button>
          {onTimer && <button type="button" className={ghostBtn} onClick={onTimer}>⏱ Timer</button>}
          <button className={`${primaryBtn} flex-1`}>Save</button>
        </div>
      </form>
    </Sheet>
  )
}
