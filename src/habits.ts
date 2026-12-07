export type Schedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 0 = Sunday
  | { kind: 'everyN'; n: number }
  | { kind: 'perWeek'; n: number }
  | { kind: 'perMonth'; n: number }
export type HabitType = 'yesno' | 'number' | 'timer' | 'checklist'
export type Goal = 'atLeast' | 'atMost' | 'exactly'

export type Habit = {
  id: string
  name: string
  notes: string
  categoryId: string | null
  type: HabitType
  target: number // amount for 'number', minutes for 'timer'
  goal: Goal
  unit: string
  items: string[] // checklist items
  schedule: Schedule
  startDate: string
  endDate: string | null
  reminder: string // HH:MM, '' = none
  priority: number // 0 low, 1 normal, 2 high
  archived: boolean
  log: Record<string, number> // per date: 1 for yes/no, the amount, or timer seconds
  checked: Record<string, number[]> // per date: ticked checklist item indexes
}

export type Task = {
  id: string
  name: string
  notes: string
  categoryId: string | null
  date: string // due date, or first day for a recurring task
  time: string // reminder HH:MM, '' = none
  priority: number
  repeat: Schedule | null
  done: string[] // dates completed
}

export type Category = { id: string; name: string; icon: string; color: string }

export type Data = {
  habits: Habit[]
  tasks: Task[]
  categories: Category[]
  weekStart: number // 0 Sunday, 1 Monday
  reminded: Record<string, string> // item id -> last date a reminder fired
}

// ---- dates (local YYYY-MM-DD strings) ----

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const parts = (date: string) => date.split('-').map(Number)
const toDate = (date: string) => { const [y, m, d] = parts(date); return new Date(y, m - 1, d) }

export function addDays(date: string, n: number) {
  const [y, m, d] = parts(date)
  return localDate(new Date(y, m - 1, d + n))
}
export const addMonths = (date: string, n: number) => { const [y, m] = parts(date); return localDate(new Date(y, m - 1 + n, 1)) }
export const weekday = (date: string) => toDate(date).getDay()
const dayNum = (date: string) => { const [y, m, d] = parts(date); return Date.UTC(y, m - 1, d) / 864e5 }
export const weekStartOf = (date: string, weekStart: number) => addDays(date, -((weekday(date) - weekStart + 7) % 7))
export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
export const fmt = (date: string, opts: Intl.DateTimeFormatOptions) => toDate(date).toLocaleDateString(undefined, opts)

// ---- schedules ----

export const isFlexible = (s: Schedule): s is { kind: 'perWeek' | 'perMonth'; n: number } =>
  s.kind === 'perWeek' || s.kind === 'perMonth'

export function onSchedule(s: Schedule, start: string, date: string) {
  if (date < start) return false
  if (s.kind === 'weekdays') return s.days.includes(weekday(date))
  if (s.kind === 'everyN') return (dayNum(date) - dayNum(start)) % s.n === 0
  return true
}

const periodStart = (s: Schedule, date: string, weekStart: number) =>
  s.kind === 'perMonth' ? `${date.slice(0, 7)}-01` : weekStartOf(date, weekStart)
const nextPeriod = (s: Schedule, p: string) => (s.kind === 'perMonth' ? addMonths(p, 1) : addDays(p, 7))

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export function scheduleLabel(s: Schedule) {
  switch (s.kind) {
    case 'daily': return 'Every day'
    case 'weekdays': return s.days.length === 7 ? 'Every day' : [...s.days].sort().map((d) => DAY_NAMES[d]).join(', ')
    case 'everyN': return s.n === 1 ? 'Every day' : `Every ${s.n} days`
    case 'perWeek': return `${s.n}× a week`
    case 'perMonth': return `${s.n}× a month`
  }
}

// ---- habits ----

export const isDue = (h: Habit, date: string) =>
  !h.archived && (!h.endDate || date <= h.endDate) && onSchedule(h.schedule, h.startDate, date)

export const amount = (h: Habit, date: string) =>
  h.type === 'checklist' ? (h.checked[date]?.length ?? 0) : (h.log[date] ?? 0)

export const goalAmount = (h: Habit) =>
  h.type === 'yesno' ? 1 : h.type === 'timer' ? h.target * 60 : h.type === 'checklist' ? h.items.length : h.target

export function isDone(h: Habit, date: string) {
  const v = amount(h, date)
  switch (h.type) {
    case 'yesno': return v >= 1
    case 'timer': return v >= h.target * 60
    case 'checklist': return h.items.length > 0 && v >= h.items.length
    case 'number':
      if (h.goal === 'atMost') return date in h.log && v <= h.target // logging 0 counts as a success
      return h.goal === 'exactly' ? v === h.target : v >= h.target
  }
}

function doneBetween(h: Habit, from: string, to: string) {
  let n = 0
  for (let d = from; d < to; d = addDays(d, 1)) if (isDone(h, d)) n++
  return n
}

// Done count in the week/month holding `date`, for "3× a week" style habits.
export function periodProgress(h: Habit, date: string, weekStart: number) {
  const p = periodStart(h.schedule, date, weekStart)
  return doneBetween(h, p, nextPeriod(h.schedule, p))
}

// Due on this day and still worth doing (flexible habits stop nagging once the quota is met).
export function needsDoing(h: Habit, date: string, weekStart: number) {
  if (!isDue(h, date) || isDone(h, date)) return false
  return !isFlexible(h.schedule) || periodProgress(h, date, weekStart) < h.schedule.n
}

// One result per scheduled unit (a due day, or a week/month for flexible habits), oldest first.
// A unit that is still open and unmet is left out, so an unfinished today doesn't break the streak.
export function outcomes(h: Habit, today: string, weekStart: number): boolean[] {
  const end = h.endDate && h.endDate < today ? h.endDate : today
  const s = h.schedule
  const out: boolean[] = []
  if (isFlexible(s)) {
    for (let p = periodStart(s, h.startDate, weekStart); p <= end; p = nextPeriod(s, p)) {
      const met = doneBetween(h, p, nextPeriod(s, p)) >= s.n
      if (met || nextPeriod(s, p) <= today) out.push(met)
    }
  } else {
    for (let d = h.startDate; d <= end; d = addDays(d, 1)) {
      if (!onSchedule(s, h.startDate, d)) continue
      const ok = isDone(h, d)
      if (ok || d < today) out.push(ok)
    }
  }
  return out
}

export function stats(h: Habit, today: string, weekStart: number) {
  const o = outcomes(h, today, weekStart)
  let best = 0
  let run = 0
  for (const ok of o) { run = ok ? run + 1 : 0; best = Math.max(best, run) }
  const wins = o.filter(Boolean).length
  const dates = new Set([...Object.keys(h.log), ...Object.keys(h.checked)])
  return {
    streak: run,
    best,
    rate: o.length ? Math.round((100 * wins) / o.length) : 0,
    total: [...dates].filter((d) => isDone(h, d)).length,
    unit: h.schedule.kind === 'perWeek' ? 'weeks' : h.schedule.kind === 'perMonth' ? 'months' : 'days',
  }
}

export function setAmount(h: Habit, date: string, v: number | null): Habit {
  const log = { ...h.log }
  if (v === null) delete log[date]
  else log[date] = v
  return { ...h, log }
}

export function toggleItem(h: Habit, date: string, i: number): Habit {
  const cur = h.checked[date] ?? []
  const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]
  return { ...h, checked: { ...h.checked, [date]: next } }
}

export const newHabit = (today = localDate()): Habit => ({
  id: crypto.randomUUID(), name: '', notes: '', categoryId: null, type: 'yesno', target: 1, goal: 'atLeast',
  unit: '', items: [], schedule: { kind: 'daily' }, startDate: today, endDate: null, reminder: '',
  priority: 1, archived: false, log: {}, checked: {},
})

// ---- tasks ----

export const taskDue = (t: Task, date: string) => (t.repeat ? onSchedule(t.repeat, t.date, date) : t.date === date)
export const isOverdue = (t: Task, today: string) => !t.repeat && t.date < today && !t.done.includes(t.date)
export const toggleTask = (t: Task, date: string): Task =>
  ({ ...t, done: t.done.includes(date) ? t.done.filter((d) => d !== date) : [...t.done, date] })
export const newTask = (date = localDate()): Task => ({
  id: crypto.randomUUID(), name: '', notes: '', categoryId: null, date, time: '', priority: 1, repeat: null, done: [],
})

// ---- reminders ----

// Items whose reminder time has passed today, still undone, not yet reminded today.
export function dueReminders(data: Data, now: Date) {
  const today = localDate(now)
  const t = hhmm(now)
  return [
    ...data.habits.filter((h) => h.reminder && needsDoing(h, today, data.weekStart)).map((h) => ({ id: h.id, at: h.reminder, name: h.name })),
    ...data.tasks.filter((x) => x.time && taskDue(x, today) && !x.done.includes(today)).map((x) => ({ id: x.id, at: x.time, name: x.name })),
  ].filter((r) => t >= r.at && data.reminded[r.id] !== today)
}

// ---- storage ----

export const DEFAULT_CATEGORIES: Category[] = [
  ['Health', '❤️', '#ef4444'], ['Sports', '🏃', '#f97316'], ['Nutrition', '🥗', '#84cc16'], ['Meditation', '🧘', '#14b8a6'],
  ['Study', '📚', '#3b82f6'], ['Work', '💼', '#6366f1'], ['Finance', '💰', '#eab308'], ['Home', '🏠', '#a855f7'],
  ['Social', '👥', '#ec4899'], ['Art', '🎨', '#f43f5e'], ['Quit a bad habit', '🚫', '#64748b'], ['Other', '⭐', '#71717a'],
].map(([name, icon, color], i) => ({ id: `default-${i}`, name, icon, color }))

const KEY = 'habit-data'
const OLD_KEY = 'habits' // v1 format, kept untouched as a backup

export const emptyData = (): Data => ({ habits: [], tasks: [], categories: DEFAULT_CATEGORIES, weekStart: 1, reminded: {} })

export function migrateV1(old: { id: string; name: string; done: string[] }[], today = localDate()): Habit[] {
  return old.map((o) => ({
    ...newHabit(today), id: o.id, name: o.name,
    startDate: [...o.done].sort()[0] ?? today,
    log: Object.fromEntries(o.done.map((d) => [d, 1])),
  }))
}

export function load(): Data {
  const raw = localStorage.getItem(KEY)
  if (raw) {
    try { return { ...emptyData(), ...JSON.parse(raw) } } catch { localStorage.setItem(`${KEY}-corrupt`, raw) }
  }
  try {
    return { ...emptyData(), habits: migrateV1(JSON.parse(localStorage.getItem(OLD_KEY) ?? '[]')) }
  } catch {
    return emptyData()
  }
}
export const save = (data: Data) => localStorage.setItem(KEY, JSON.stringify(data))

export const isData = (x: unknown): x is Data =>
  !!x && typeof x === 'object' && Array.isArray((x as Data).habits) && Array.isArray((x as Data).tasks) && Array.isArray((x as Data).categories)
