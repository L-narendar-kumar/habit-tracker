import { useEffect, useState } from 'react'
import { setAmount, type Data, type Habit } from '../habits'
import { Choice, Field, fmtSeconds, ghostBtn, input, primaryBtn, type SetData } from '../ui'

export type TimerState = { habitId: string | null; mode: 'stopwatch' | 'countdown'; minutes: number; startedAt: number | null; acc: number }
export const idleTimer: TimerState = { habitId: null, mode: 'stopwatch', minutes: 25, startedAt: null, acc: 0 }

export const elapsedMs = (t: TimerState, now = Date.now()) => {
  const ms = t.acc + (t.startedAt ? now - t.startedAt : 0)
  return t.mode === 'countdown' ? Math.min(ms, t.minutes * 60_000) : ms
}

// Adds the timed seconds to the habit's log for `date` and resets the timer.
export function commitTimer(set: SetData, t: TimerState, date: string) {
  const secs = Math.round(elapsedMs(t) / 1000)
  if (t.habitId && secs > 0) {
    set((d) => ({ ...d, habits: d.habits.map((h) => (h.id === t.habitId ? setAmount(h, date, (h.log[date] ?? 0) + secs) : h)) }))
  }
  return { ...t, startedAt: null, acc: 0 }
}

export function Timer({ data, set, today, timer, setTimer }: {
  data: Data; set: SetData; today: string; timer: TimerState; setTimer: (t: TimerState) => void
}) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!timer.startedAt) return
    const id = setInterval(() => tick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [timer.startedAt])

  const running = !!timer.startedAt
  const ms = elapsedMs(timer)
  const shown = timer.mode === 'countdown' ? timer.minutes * 60_000 - ms : ms
  const timerHabits = data.habits.filter((h) => h.type === 'timer' && !h.archived)
  const habit: Habit | undefined = data.habits.find((h) => h.id === timer.habitId)
  const idle = !running && timer.acc === 0
  const progress = timer.mode === 'countdown' ? ms / (timer.minutes * 60_000) : 0

  return (
    <>
      <Field label="Habit">
        <select className={`${input} w-full`} value={timer.habitId ?? ''} disabled={!idle} onChange={(e) => setTimer({ ...timer, habitId: e.target.value || null })}>
          <option value="">No habit (just a timer)</option>
          {timerHabits.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </Field>
      {habit && (
        <p className="-mt-2 mb-4 text-sm text-zinc-400">
          Today: {fmtSeconds(habit.log[today] ?? 0)} of {habit.target} min
        </p>
      )}
      {idle && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Choice value={timer.mode} options={[['stopwatch', 'Stopwatch'], ['countdown', 'Countdown']]} onChange={(mode) => setTimer({ ...timer, mode })} />
          {timer.mode === 'countdown' && (
            <label className="flex items-center gap-2 text-zinc-300">
              <input type="number" inputMode="numeric" min={1} aria-label="Countdown minutes" className={`${input} w-20`} value={timer.minutes}
                onChange={(e) => setTimer({ ...timer, minutes: Math.max(1, Number(e.target.value) || 1) })} />
              min
            </label>
          )}
        </div>
      )}

      <div className="relative mx-auto my-8 grid size-64 place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="46" fill="none" stroke="#27272a" strokeWidth="4" />
          <circle cx="50" cy="50" r="46" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round"
            strokeDasharray={289} strokeDashoffset={289 * (1 - (timer.mode === 'countdown' ? progress : running ? 1 : 0))} className="transition-all" />
        </svg>
        <span className="text-5xl font-bold tabular-nums" role="timer">{fmtSeconds(Math.max(0, shown) / 1000)}</span>
      </div>

      <div className="flex gap-2">
        <button className={`${ghostBtn} flex-1`} disabled={idle} onClick={() => setTimer({ ...timer, startedAt: null, acc: 0 })}>Reset</button>
        <button
          className={`${primaryBtn} flex-1`}
          onClick={() => setTimer(running ? { ...timer, startedAt: null, acc: ms } : { ...timer, startedAt: Date.now() })}
        >
          {running ? 'Pause' : timer.acc ? 'Resume' : 'Start'}
        </button>
      </div>
      {habit && !idle && (
        <button className={`${ghostBtn} mt-2 w-full`} onClick={() => setTimer(commitTimer(set, timer, today))}>
          Save {fmtSeconds(ms / 1000)} to “{habit.name}”
        </button>
      )}
    </>
  )
}
