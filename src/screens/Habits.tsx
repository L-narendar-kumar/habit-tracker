import { useState } from 'react'
import {
  addDays, addMonths, amount, fmt, isDone, isDue, scheduleLabel, stats, weekStartOf, type Data,
} from '../habits'
import { CatIcon, Choice, Empty, ghostBtn, type SetData } from '../ui'
import type { Actions } from '../App'

export function Habits({ data, today, act }: { data: Data; today: string; act: Actions }) {
  const [archived, setArchived] = useState(false)
  const list = data.habits
    .filter((h) => h.archived === archived)
    .sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name))
  return (
    <>
      <div className="mb-4">
        <Choice value={archived} options={[[false, 'Active'], [true, 'Archived']]} onChange={setArchived} />
      </div>
      {list.length ? (
        <ul className="space-y-2">
          {list.map((h) => {
            const st = stats(h, today, data.weekStart)
            return (
              <li key={h.id}>
                <button onClick={() => act.viewHabit(h.id)} className="flex w-full items-center gap-3 rounded-2xl bg-zinc-900 p-3 text-left transition hover:bg-zinc-800/80">
                  <CatIcon cat={data.categories.find((c) => c.id === h.categoryId)} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{h.name}</span>
                    <span className="block truncate text-xs text-zinc-500">{scheduleLabel(h.schedule)}</span>
                  </span>
                  <span className="text-right text-sm tabular-nums">
                    <span className="block text-amber-400">🔥 {st.streak}</span>
                    <span className="block text-xs text-zinc-500">{st.rate}%</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <Empty>{archived ? 'No archived habits.' : 'No habits yet. Tap + to create one.'}</Empty>
      )}
    </>
  )
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-zinc-900 p-3">
      <div className="text-2xl font-bold tabular-nums">{value}</div>
      <div className="text-xs text-zinc-500">{label}</div>
    </div>
  )
}

export function HabitDetail({ data, set, id, today, act, onBack }: {
  data: Data; set: SetData; id: string; today: string; act: Actions; onBack: () => void
}) {
  const [month, setMonth] = useState(`${today.slice(0, 7)}-01`)
  const h = data.habits.find((x) => x.id === id)
  if (!h) return null
  const ws = data.weekStart
  const st = stats(h, today, ws)
  const cat = data.categories.find((c) => c.id === h.categoryId)

  const gridStart = weekStartOf(month, ws)
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const weeks = Array.from({ length: 12 }, (_, i) => weekStartOf(addDays(today, -7 * (11 - i)), ws))
  const perWeek = weeks.map((w) => Array.from({ length: 7 }, (_, i) => addDays(w, i)).filter((d) => isDone(h, d)).length)
  const maxBar = Math.max(1, ...perWeek)

  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        <button aria-label="Back" className="size-9 rounded-full text-xl hover:bg-zinc-800" onClick={onBack}>←</button>
        <CatIcon cat={cat} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold">{h.name}</h2>
          <p className="truncate text-xs text-zinc-500">{[cat?.name, scheduleLabel(h.schedule), h.reminder && `⏰ ${h.reminder}`].filter(Boolean).join(' · ')}</p>
        </div>
        <button className={ghostBtn} onClick={() => act.editHabit(h)}>Edit</button>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2">
        <Tile label={`Current streak (${st.unit})`} value={`🔥 ${st.streak}`} />
        <Tile label={`Best streak (${st.unit})`} value={`🏆 ${st.best}`} />
        <Tile label="Success rate" value={`${st.rate}%`} />
        <Tile label="Times completed" value={String(st.total)} />
      </div>

      <section className="mb-5 rounded-2xl bg-zinc-900 p-4">
        <div className="mb-3 flex items-center justify-between">
          <button aria-label="Previous month" className="size-8 rounded-full hover:bg-zinc-800" onClick={() => setMonth(addMonths(month, -1))}>‹</button>
          <h3 className="font-semibold">{fmt(month, { month: 'long', year: 'numeric' })}</h3>
          <button aria-label="Next month" className="size-8 rounded-full hover:bg-zinc-800" onClick={() => setMonth(addMonths(month, 1))}>›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {cells.slice(0, 7).map((d) => <span key={d} className="pb-1 text-zinc-500">{fmt(d, { weekday: 'narrow' })}</span>)}
          {cells.map((d) => {
            const inMonth = d.slice(0, 7) === month.slice(0, 7)
            const done = isDone(h, d)
            const missed = !done && isDue(h, d) && d < today && h.schedule.kind !== 'perWeek' && h.schedule.kind !== 'perMonth'
            const partial = !done && amount(h, d) > 0
            return (
              <button
                key={d}
                disabled={d > today}
                aria-label={`${fmt(d, { day: 'numeric', month: 'long' })}${done ? ', done' : missed ? ', missed' : ''}`}
                onClick={() => act.logHabit(h, d)}
                className={`aspect-square rounded-full text-sm transition disabled:cursor-default ${inMonth ? '' : 'opacity-30'} ${
                  done ? 'bg-emerald-500 font-bold text-zinc-950'
                    : partial ? 'border-2 border-emerald-500 text-emerald-400'
                      : missed ? 'bg-red-500/15 text-red-400'
                        : d === today ? 'border border-zinc-500' : 'text-zinc-400'
                }`}
              >
                {Number(d.slice(8))}
              </button>
            )
          })}
        </div>
      </section>

      <section className="mb-5 rounded-2xl bg-zinc-900 p-4">
        <h3 className="mb-3 font-semibold">Days done per week</h3>
        <div className="flex h-32 items-end gap-1.5" role="img" aria-label={`Last 12 weeks: ${perWeek.join(', ')}`}>
          {perWeek.map((n, i) => (
            <div key={weeks[i]} className="flex h-full flex-1 flex-col justify-end gap-1 text-center">
              <span className="text-[10px] text-zinc-500">{n || ''}</span>
              <div className="rounded-t bg-emerald-500" style={{ height: `${(100 * n) / maxBar}%`, minHeight: n ? 4 : 0 }} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
          <span>{fmt(weeks[0], { day: 'numeric', month: 'short' })}</span>
          <span>This week</span>
        </div>
      </section>

      {h.notes && <p className="mb-5 rounded-2xl bg-zinc-900 p-4 whitespace-pre-wrap text-zinc-300">{h.notes}</p>}
      <p className="mb-5 text-sm text-zinc-500">
        Started {fmt(h.startDate, { day: 'numeric', month: 'long', year: 'numeric' })}
        {h.endDate && ` · ends ${fmt(h.endDate, { day: 'numeric', month: 'long', year: 'numeric' })}`}
      </p>

      <div className="flex gap-2">
        <button className={`${ghostBtn} flex-1`} onClick={() => set((x) => ({ ...x, habits: x.habits.map((y) => (y.id === id ? { ...y, archived: !y.archived } : y)) }))}>
          {h.archived ? 'Restore' : 'Archive'}
        </button>
        <button
          className={`${ghostBtn} flex-1 text-red-400`}
          onClick={() => {
            if (!confirm(`Delete "${h.name}" and all its history?`)) return
            onBack()
            set((x) => ({ ...x, habits: x.habits.filter((y) => y.id !== id) }))
          }}
        >
          Delete
        </button>
      </div>
    </>
  )
}
