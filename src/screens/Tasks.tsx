import { useState } from 'react'
import { fmt, isOverdue, scheduleLabel, taskDue, toggleTask, type Data, type Task } from '../habits'
import { CatIcon, Choice, Empty, type SetData } from '../ui'
import type { Actions } from '../App'

export function Tasks({ data, set, today, act }: { data: Data; set: SetData; today: string; act: Actions }) {
  const [view, setView] = useState<'pending' | 'recurring' | 'done'>('pending')
  const single = data.tasks.filter((t) => !t.repeat)
  const groups: [string, Task[]][] =
    view === 'recurring'
      ? [['', data.tasks.filter((t) => t.repeat)]]
      : view === 'done'
        ? [['', single.filter((t) => t.done.includes(t.date)).sort((a, b) => b.date.localeCompare(a.date))]]
        : [
            ['Overdue', single.filter((t) => isOverdue(t, today))],
            ['Today', single.filter((t) => t.date === today && !t.done.includes(t.date))],
            ['Upcoming', single.filter((t) => t.date > today && !t.done.includes(t.date))],
          ]
  const sorted = (ts: Task[]) => [...ts].sort((a, b) => a.date.localeCompare(b.date) || b.priority - a.priority)

  return (
    <>
      <div className="mb-4">
        <Choice value={view} options={[['pending', 'Pending'], ['recurring', 'Recurring'], ['done', 'Completed']]} onChange={setView} />
      </div>
      {groups.every(([, ts]) => !ts.length) && <Empty>No tasks here. Tap + to add one.</Empty>}
      {groups.map(([label, ts]) => ts.length > 0 && (
        <section key={label} className="mb-5">
          {label && <h3 className={`mb-2 text-sm font-semibold ${label === 'Overdue' ? 'text-red-400' : 'text-zinc-400'}`}>{label}</h3>}
          <ul className="space-y-2">
            {(view === 'done' ? ts : sorted(ts)).map((t) => {
              // recurring tasks are ticked off for today; one-off tasks for their own date
              const day = t.repeat ? today : t.date
              const done = t.done.includes(day)
              const canTick = !t.repeat || taskDue(t, today)
              return (
                <li key={t.id} className="flex items-center gap-3 rounded-2xl bg-zinc-900 p-3">
                  <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => act.editTask(t)}>
                    <CatIcon cat={data.categories.find((c) => c.id === t.categoryId)} />
                    <span className="min-w-0">
                      <span className={`block truncate font-medium ${done ? 'text-zinc-500 line-through' : ''}`}>{t.name}</span>
                      <span className="block truncate text-xs text-zinc-500">
                        {[t.repeat ? scheduleLabel(t.repeat) : fmt(t.date, { weekday: 'short', day: 'numeric', month: 'short' }), t.time, t.priority === 2 && '❗ High'].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                  </button>
                  {canTick && (
                    <button
                      aria-label={`Complete ${t.name}`}
                      aria-pressed={done}
                      onClick={() => set((x) => ({ ...x, tasks: x.tasks.map((y) => (y.id === t.id ? toggleTask(y, day) : y)) }))}
                      className={`grid size-10 shrink-0 place-items-center rounded-xl font-bold transition active:scale-90 ${done ? 'bg-emerald-500 text-zinc-950' : 'border-2 border-zinc-700'}`}
                    >
                      {done ? '✓' : ''}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </>
  )
}
