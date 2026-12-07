export type Habit = { id: string; name: string; done: string[] } // done: local YYYY-MM-DD dates

export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function addDays(date: string, n: number) {
  const [y, m, d] = date.split('-').map(Number)
  return localDate(new Date(y, m - 1, d + n))
}

// Consecutive done days ending today, or yesterday if today isn't checked yet.
export function streak(done: string[], today = localDate()) {
  const set = new Set(done)
  let day = set.has(today) ? today : addDays(today, -1)
  let n = 0
  while (set.has(day)) { n++; day = addDays(day, -1) }
  return n
}

export function toggle(h: Habit, date: string): Habit {
  return { ...h, done: h.done.includes(date) ? h.done.filter((d) => d !== date) : [...h.done, date] }
}

const KEY = 'habits'
export const load = (): Habit[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}
export const save = (habits: Habit[]) => localStorage.setItem(KEY, JSON.stringify(habits))

// Remind once per day, after the chosen HH:MM, only if some habit is unchecked today.
export function shouldRemind(now: Date, time: string, lastReminded: string | null, habits: Habit[]) {
  const today = localDate(now)
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  return !!time && hhmm >= time && lastReminded !== today && habits.some((h) => !h.done.includes(today))
}
