import { useState, type ReactNode } from 'react'
import {
  addDays, amount, fmt, isDone, isDue, isFlexible, isOverdue, periodProgress, stats, taskDue, toggleTask, weekStartOf,
  type Data, type Habit, type Task,
} from '../habits'
import { CatIcon, Empty, fmtSeconds, type SetData } from '../ui'
import type { Actions } from '../App'

export function progressText(h: Habit, date: string, weekStart: number) {
  const v = amount(h, date)
  const parts = [
    h.type === 'number' && `${v} / ${h.target} ${h.unit}`.trim(),
    h.type === 'timer' && `${fmtSeconds(v)} / ${h.target} min`,
    h.type === 'checklist' && `${v}/${h.items.length} items`,
    isFlexible(h.schedule) && `${periodProgress(h, date, weekStart)}/${h.schedule.n} this ${h.schedule.kind === 'perWeek' ? 'week' : 'month'}`,
  ]
  return parts.filter(Boolean).join(' · ')
}

function Row({ icon, title, sub, done, onOpen, control, danger }: {
  icon: ReactNode; title: string; sub: string; done: boolean; onOpen: () => void; control: ReactNode; danger?: boolean
}) {
  return (
    <li className={`flex items-center gap-3 rounded-2xl bg-zinc-900 py-2.5 pr-3 pl-3 transition ${done ? 'opacity-60' : ''}`}>
      <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={onOpen}>
        {icon}
        <span className="min-w-0">
          <span className={`block truncate font-medium ${done ? 'text-zinc-400 line-through' : ''}`}>{title}</span>
          <span className={`block truncate text-xs ${danger ? 'text-red-400' : 'text-zinc-500'}`}>{sub}</span>
        </span>
      </button>
      {control}
    </li>
  )
}

export function Today({ data, set, today, act }: { data: Data; set: SetData; today: string; act: Actions }) {
  const [sel, setSel] = useState(today)
  const ws = data.weekStart
  const start = weekStartOf(sel, ws)
  const week = Array.from({ length: 7 }, (_, i) => addDays(start, i))
  const future = sel > today
  const cat = (id: string | null) => data.categories.find((c) => c.id === id)

  const habits = data.habits.filter((h) => isDue(h, sel))
  const tasks = data.tasks.filter((t) => taskDue(t, sel) || (sel === today && isOverdue(t, today)))
  const taskDay = (t: Task) => (t.repeat ? sel : t.date)
  type Item = { done: boolean; priority: number; node: ReactNode }
  const items: Item[] = [
    ...habits.map((h): Item => {
      const done = isDone(h, sel)
      const st = stats(h, today, ws)
      const partial = !done && amount(h, sel) > 0
      return {
        done,
        priority: h.priority,
        node: (
          <Row
            key={h.id}
            icon={<CatIcon cat={cat(h.categoryId)} />}
            title={h.name}
            sub={[cat(h.categoryId)?.name ?? 'Habit', progressText(h, sel, ws), st.streak > 0 && `🔥 ${st.streak}`].filter(Boolean).join(' · ')}
            done={done}
            onOpen={() => act.viewHabit(h.id)}
            control={
              <button
                disabled={future}
                aria-label={`Log ${h.name}`}
                aria-pressed={h.type === 'yesno' ? done : undefined}
                onClick={() => act.logHabit(h, sel)}
                className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold transition active:scale-90 disabled:opacity-30 ${
                  done ? 'bg-emerald-500 text-zinc-950' : partial ? 'border-2 border-emerald-500 text-emerald-400' : 'border-2 border-zinc-700 text-zinc-500'
                }`}
              >
                {done ? '✓' : h.type === 'yesno' ? '' : h.type === 'timer' ? '⏱' : '+'}
              </button>
            }
          />
        ),
      }
    }),
    ...tasks.map((t): Item => {
      const d = taskDay(t)
      const done = t.done.includes(d)
      const overdue = isOverdue(t, today)
      return {
        done,
        priority: t.priority,
        node: (
          <Row
            key={t.id}
            icon={<CatIcon cat={cat(t.categoryId)} />}
            title={t.name}
            sub={[t.repeat ? 'Recurring task' : 'Task', t.time, overdue && `Overdue · ${fmt(t.date, { day: 'numeric', month: 'short' })}`].filter(Boolean).join(' · ')}
            danger={overdue}
            done={done}
            onOpen={() => act.editTask(t)}
            control={
              <button
                disabled={future && !!t.repeat}
                aria-label={`Complete ${t.name}`}
                aria-pressed={done}
                onClick={() => set((x) => ({ ...x, tasks: x.tasks.map((y) => (y.id === t.id ? toggleTask(y, d) : y)) }))}
                className={`grid size-10 shrink-0 place-items-center rounded-xl font-bold transition active:scale-90 disabled:opacity-30 ${
                  done ? 'bg-emerald-500 text-zinc-950' : 'border-2 border-zinc-700'
                }`}
              >
                {done ? '✓' : ''}
              </button>
            }
          />
        ),
      }
    }),
  ].sort((a, b) => Number(a.done) - Number(b.done) || b.priority - a.priority)
  const doneCount = items.filter((i) => i.done).length

  return (
    <>
      <div className="mb-4 flex items-center gap-1">
        <button aria-label="Previous week" className="size-8 shrink-0 rounded-full text-zinc-400 hover:bg-zinc-800" onClick={() => setSel(addDays(sel, -7))}>‹</button>
        <div className="grid flex-1 grid-cols-7 gap-1">
          {week.map((d) => (
            <button
              key={d}
              aria-pressed={d === sel}
              aria-label={fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}
              onClick={() => setSel(d)}
              className={`flex flex-col items-center rounded-xl py-1.5 transition ${
                d === sel ? 'bg-emerald-500 text-zinc-950' : d === today ? 'bg-zinc-800 text-emerald-400' : 'text-zinc-400 hover:bg-zinc-900'
              }`}
            >
              <span className="text-[11px] uppercase">{fmt(d, { weekday: 'short' })}</span>
              <span className="text-lg font-bold">{Number(d.slice(8))}</span>
            </button>
          ))}
        </div>
        <button aria-label="Next week" className="size-8 shrink-0 rounded-full text-zinc-400 hover:bg-zinc-800" onClick={() => setSel(addDays(sel, 7))}>›</button>
      </div>

      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-semibold">{sel === today ? 'Today' : fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          {sel !== today && <button className="text-emerald-400" onClick={() => setSel(today)}>Back to today</button>}
          {items.length > 0 && <span>{doneCount}/{items.length} done</span>}
        </div>
      </div>
      {items.length > 0 && (
        <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(100 * doneCount) / items.length}%` }} />
        </div>
      )}

      {items.length ? <ul className="space-y-2">{items.map((i) => i.node)}</ul> : <Empty>Nothing scheduled. Tap + to add a habit or task.</Empty>}
    </>
  )
}
