import { useEffect, useState } from 'react'
import {
  dueReminders, isDone, load, localDate, newHabit, newTask, save, setAmount, type Category, type Data, type Habit, type Task,
} from './habits'
import { CategoryForm, HabitForm, LogSheet, TaskForm } from './forms'
import { Sheet, Fab, ghostBtn, type SetData } from './ui'
import { Today } from './screens/Today'
import { HabitDetail, Habits } from './screens/Habits'
import { Tasks } from './screens/Tasks'
import { Categories } from './screens/Categories'
import { Timer, commitTimer, elapsedMs, idleTimer, type TimerState } from './screens/Timer'
import { Settings } from './screens/Settings'

export type Actions = {
  viewHabit: (id: string) => void
  editHabit: (h: Habit | null) => void
  editTask: (t: Task | null) => void
  editCategory: (c: Category | null) => void
  logHabit: (h: Habit, date: string) => void
}

const TABS = [
  ['today', 'Today', '📅'],
  ['habits', 'Habits', '🏆'],
  ['tasks', 'Tasks', '✅'],
  ['categories', 'Categories', '🗂️'],
  ['timer', 'Timer', '⏱️'],
] as const
type Tab = (typeof TABS)[number][0] | 'settings'

async function notify(body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return
  // Android Chrome only allows notifications through the service worker.
  const reg = await navigator.serviceWorker?.getRegistration()
  const opts = { body, icon: `${import.meta.env.BASE_URL}icons/icon-192.png` }
  if (reg) reg.showNotification('Habit Tracker', opts)
  else new Notification('Habit Tracker', opts)
}
const askPermission = () => 'Notification' in window && Notification.permission === 'default' && Notification.requestPermission()

const loadTimer = (): TimerState => { try { return { ...idleTimer, ...JSON.parse(localStorage.getItem('timer') ?? '{}') } } catch { return idleTimer } }

export default function App() {
  const [data, setData] = useState<Data>(load)
  const set: SetData = setData
  const [today, setToday] = useState(localDate)
  const [tab, setTab] = useState<Tab>('today')
  const [detail, setDetail] = useState<string | null>(null)
  const [habitForm, setHabitForm] = useState<{ h: Habit; isNew: boolean } | null>(null)
  const [taskForm, setTaskForm] = useState<{ t: Task; isNew: boolean } | null>(null)
  const [catForm, setCatForm] = useState<{ c: Category; isNew: boolean } | null>(null)
  const [logging, setLogging] = useState<{ id: string; date: string } | null>(null)
  const [adding, setAdding] = useState(false)
  const [timer, setTimer] = useState<TimerState>(loadTimer)

  useEffect(() => save(data), [data])
  useEffect(() => localStorage.setItem('timer', JSON.stringify(timer)), [timer])

  // Ticks each minute: rolls the date over at midnight and fires reminders.
  // shortcut: only runs while the app is open; reminders with the app closed need a push server.
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setToday(localDate(now))
      if (!('Notification' in window) || Notification.permission !== 'granted') return
      const due = dueReminders(data, now)
      if (!due.length) return
      due.forEach((r) => notify(`Time for: ${r.name}`))
      setData((d) => ({ ...d, reminded: { ...d.reminded, ...Object.fromEntries(due.map((r) => [r.id, localDate(now)])) } }))
    }
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [data])

  // Countdown finished: log it to the habit and notify.
  useEffect(() => {
    if (!timer.startedAt || timer.mode !== 'countdown') return
    const left = timer.minutes * 60_000 - elapsedMs(timer)
    const id = setTimeout(() => {
      setTimer(commitTimer(set, timer, localDate()))
      notify(`Countdown finished (${timer.minutes} min)`)
    }, Math.max(0, left))
    return () => clearTimeout(id)
  }, [timer, set])

  const act: Actions = {
    viewHabit: (id) => setDetail(id),
    editHabit: (h) => setHabitForm(h ? { h, isNew: false } : { h: newHabit(today), isNew: true }),
    editTask: (t) => setTaskForm(t ? { t, isNew: false } : { t: newTask(today), isNew: true }),
    editCategory: (c) => setCatForm(c ? { c, isNew: false } : { c: { id: crypto.randomUUID(), name: '', icon: '⭐', color: '#10b981' }, isNew: true }),
    logHabit: (h, date) => {
      if (h.type === 'yesno') set((d) => ({ ...d, habits: d.habits.map((x) => (x.id === h.id ? setAmount(x, date, isDone(x, date) ? null : 1) : x)) }))
      else setLogging({ id: h.id, date })
    },
  }
  const updateHabit = (h: Habit) => set((d) => ({ ...d, habits: d.habits.map((x) => (x.id === h.id ? h : x)) }))
  const logged = logging && data.habits.find((h) => h.id === logging.id)

  const title = detail ? '' : tab === 'settings' ? 'Settings' : TABS.find(([t]) => t === tab)![1]
  const fab = !detail && (tab === 'today' ? () => setAdding(true) : tab === 'habits' ? () => act.editHabit(null)
    : tab === 'tasks' ? () => act.editTask(null) : tab === 'categories' ? () => act.editCategory(null) : null)

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <main className="px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {title && (
          <header className="mb-5 flex items-center justify-between">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <button aria-label="Settings" aria-pressed={tab === 'settings'} className="size-10 rounded-full text-xl hover:bg-zinc-800" onClick={() => setTab('settings')}>⚙️</button>
          </header>
        )}
        {detail ? <HabitDetail data={data} set={set} id={detail} today={today} act={act} onBack={() => setDetail(null)} />
          : tab === 'today' ? <Today data={data} set={set} today={today} act={act} />
            : tab === 'habits' ? <Habits data={data} today={today} act={act} />
              : tab === 'tasks' ? <Tasks data={data} set={set} today={today} act={act} />
                : tab === 'categories' ? <Categories data={data} act={act} />
                  : tab === 'timer' ? <Timer data={data} set={set} today={today} timer={timer} setTimer={setTimer} />
                    : <Settings data={data} set={set} />}
      </main>

      {fab && <Fab label="Add" onClick={fab} />}

      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-md">
          {TABS.map(([t, label, icon]) => (
            <button
              key={t}
              aria-current={tab === t && !detail ? 'page' : undefined}
              onClick={() => { setTab(t); setDetail(null) }}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] transition ${tab === t && !detail ? 'text-emerald-400' : 'text-zinc-500'}`}
            >
              <span aria-hidden className={`text-xl ${tab === t && !detail ? '' : 'opacity-60 grayscale'}`}>{icon}</span>
              {label}
            </button>
          ))}
        </div>
      </nav>

      {adding && (
        <Sheet title="Add" onClose={() => setAdding(false)}>
          <div className="grid gap-2">
            <button className={`${ghostBtn} text-left`} onClick={() => { setAdding(false); act.editHabit(null) }}>
              <span className="block font-semibold">🏆 Habit</span>
              <span className="block text-sm text-zinc-400">Something you repeat, with streaks and stats</span>
            </button>
            <button className={`${ghostBtn} text-left`} onClick={() => { setAdding(false); act.editTask(null) }}>
              <span className="block font-semibold">✅ Task</span>
              <span className="block text-sm text-zinc-400">A to-do for one day, or a recurring one</span>
            </button>
          </div>
        </Sheet>
      )}
      {habitForm && (
        <HabitForm
          data={data}
          initial={habitForm.h}
          isNew={habitForm.isNew}
          onClose={() => setHabitForm(null)}
          onSave={(h) => {
            set((d) => ({ ...d, habits: habitForm.isNew ? [...d.habits, h] : d.habits.map((x) => (x.id === h.id ? h : x)) }))
            if (h.reminder) askPermission()
            setHabitForm(null)
          }}
        />
      )}
      {taskForm && (
        <TaskForm
          data={data}
          initial={taskForm.t}
          isNew={taskForm.isNew}
          onClose={() => setTaskForm(null)}
          onSave={(t) => {
            set((d) => ({ ...d, tasks: taskForm.isNew ? [...d.tasks, t] : d.tasks.map((x) => (x.id === t.id ? t : x)) }))
            if (t.time) askPermission()
            setTaskForm(null)
          }}
          onDelete={() => {
            set((d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== taskForm.t.id) }))
            setTaskForm(null)
          }}
        />
      )}
      {catForm && (
        <CategoryForm
          initial={catForm.c}
          isNew={catForm.isNew}
          onClose={() => setCatForm(null)}
          onSave={(c) => {
            set((d) => ({ ...d, categories: catForm.isNew ? [...d.categories, c] : d.categories.map((x) => (x.id === c.id ? c : x)) }))
            setCatForm(null)
          }}
          onDelete={() => {
            const id = catForm.c.id
            const clear = <T extends { categoryId: string | null }>(x: T) => (x.categoryId === id ? { ...x, categoryId: null } : x)
            set((d) => ({ ...d, categories: d.categories.filter((x) => x.id !== id), habits: d.habits.map(clear), tasks: d.tasks.map(clear) }))
            setCatForm(null)
          }}
        />
      )}
      {logging && logged && (
        <LogSheet
          key={`${logging.id}-${logging.date}`}
          habit={logged}
          date={logging.date}
          onChange={updateHabit}
          onClose={() => setLogging(null)}
          onTimer={logged.type === 'timer' && logging.date === today ? () => {
            if (!timer.startedAt && !timer.acc) setTimer({ ...timer, habitId: logged.id })
            setLogging(null)
            setDetail(null)
            setTab('timer')
          } : undefined}
        />
      )}
    </div>
  )
}
