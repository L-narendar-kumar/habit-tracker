import { useEffect, useState } from 'react'
import { addDays, load, localDate, save, shouldRemind, streak, toggle, type Habit } from './habits'

const canNotify = 'Notification' in window
const DAY = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' })
const dayLabel = (d: string) => DAY.format(new Date(`${d}T00:00`))

export default function App() {
  const [habits, setHabits] = useState<Habit[]>(load)
  const [name, setName] = useState('')
  const [remindAt, setRemindAt] = useState(() => localStorage.getItem('remindAt') ?? '')
  const [today, setToday] = useState(localDate)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const doneToday = habits.filter((h) => h.done.includes(today)).length

  useEffect(() => save(habits), [habits])
  useEffect(() => localStorage.setItem('remindAt', remindAt), [remindAt])

  // Ticks each minute: rolls the date over at midnight and fires the reminder.
  // shortcut: only runs while the tab is open; needs a service worker + push to remind when closed.
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setToday(localDate(now))
      if (!canNotify || Notification.permission !== 'granted') return
      if (!shouldRemind(now, remindAt, localStorage.getItem('lastReminded'), habits)) return
      const left = habits.filter((h) => !h.done.includes(localDate(now))).length
      new Notification('Habit check-in', { body: `${left} habit${left === 1 ? '' : 's'} left today` })
      localStorage.setItem('lastReminded', localDate(now))
    }
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [habits, remindAt])

  const update = (id: string, f: (h: Habit) => Habit) => setHabits((hs) => hs.map((h) => (h.id === id ? f(h) : h)))

  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Habits</h1>
          <p className="mt-1 text-sm text-zinc-400">
            {habits.length ? `${doneToday} of ${habits.length} done today` : 'Add your first habit below'}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-zinc-400">
          Remind at
          <input
            type="time"
            value={remindAt}
            onChange={(e) => {
              setRemindAt(e.target.value)
              if (e.target.value && canNotify && Notification.permission === 'default') Notification.requestPermission()
            }}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-zinc-100 focus:border-emerald-500 focus:outline-none"
          />
        </label>
      </header>
      {remindAt && canNotify && Notification.permission === 'denied' && (
        <p className="mb-6 rounded-lg border border-amber-900 bg-amber-950/50 px-3 py-2 text-sm text-amber-300">
          Notifications are blocked for this site — allow them in your browser settings to get reminders.
        </p>
      )}

      <form
        className="mb-8 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          setHabits((hs) => [...hs, { id: crypto.randomUUID(), name: name.trim(), done: [] }])
          setName('')
        }}
      >
        <input
          aria-label="New habit"
          className="flex-1 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 placeholder:text-zinc-500 focus:border-emerald-500 focus:outline-none"
          placeholder="e.g. Read 20 minutes"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="rounded-xl bg-emerald-500 px-5 font-semibold text-zinc-950 transition hover:bg-emerald-400">
          Add
        </button>
      </form>

      {habits.length > 0 && (
        <div className="mb-2 flex items-center gap-3 pr-8 text-xs text-zinc-500">
          <span className="flex-1" />
          <span className="w-12" />
          {week.map((d) => (
            <span key={d} className={`w-8 text-center ${d === today ? 'font-bold text-emerald-400' : ''}`}>
              {dayLabel(d)}
            </span>
          ))}
        </div>
      )}

      <ul className="space-y-2">
        {habits.map((h) => (
          <li
            key={h.id}
            className="group flex items-center gap-3 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 px-4 py-3"
          >
            <span className="flex-1 truncate font-medium">{h.name}</span>
            <span className="w-12 text-sm tabular-nums text-amber-400" title="Current streak">
              🔥 {streak(h.done, today)}
            </span>
            {week.map((d) => {
              const on = h.done.includes(d)
              return (
                <button
                  key={d}
                  aria-label={`${h.name} on ${d}`}
                  aria-pressed={on}
                  title={d}
                  onClick={() => update(h.id, (x) => toggle(x, d))}
                  className={`size-8 rounded-lg transition active:scale-90 ${
                    on ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-zinc-800 hover:bg-zinc-700'
                  } ${d === today ? 'ring-2 ring-emerald-500/60 ring-offset-2 ring-offset-zinc-900' : ''}`}
                />
              )
            })}
            <button
              aria-label={`Delete ${h.name}`}
              className="w-5 text-zinc-600 opacity-0 transition hover:text-red-400 focus:opacity-100 group-hover:opacity-100"
              onClick={() => confirm(`Delete "${h.name}"?`) && setHabits((hs) => hs.filter((x) => x.id !== h.id))}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}
