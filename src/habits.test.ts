import { expect, test } from 'vitest'
import {
  addDays, dueReminders, emptyData, isDone, isDue, migrateV1, needsDoing, newHabit, newTask, setAmount, stats,
  taskDue, toggleItem, type Habit,
} from './habits'

const habit = (p: Partial<Habit>): Habit => ({ ...newHabit('2026-12-01'), name: 'Read', ...p })
const logged = (...dates: string[]) => Object.fromEntries(dates.map((d) => [d, 1]))

test('addDays crosses month and year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
})

test('daily streak counts back from today, an open today does not break it', () => {
  const h = habit({ log: logged('2026-12-03', '2026-12-04', '2026-12-05') })
  expect(stats(h, '2026-12-05', 1).streak).toBe(3)
  expect(stats(h, '2026-12-06', 1).streak).toBe(3)
  expect(stats(h, '2026-12-07', 1).streak).toBe(0)
  expect(stats(h, '2026-12-07', 1).best).toBe(3)
  expect(stats(h, '2026-12-05', 1).rate).toBe(60) // 3 of 5 days since Dec 1
})

test('specific weekdays only count scheduled days', () => {
  // Mon/Wed/Fri; 2026-12-07 is a Monday
  const h = habit({ schedule: { kind: 'weekdays', days: [1, 3, 5] }, startDate: '2026-12-07', log: logged('2026-12-07', '2026-12-09') })
  expect(isDue(h, '2026-12-08')).toBe(false)
  expect(stats(h, '2026-12-10', 1).streak).toBe(2)
})

test('every N days is anchored to the start date', () => {
  const h = habit({ schedule: { kind: 'everyN', n: 3 } })
  expect([1, 2, 3, 4].map((d) => isDue(h, `2026-12-0${d}`))).toEqual([true, false, false, true])
})

test('x times a week counts weeks and stops nagging once met', () => {
  const h = habit({ schedule: { kind: 'perWeek', n: 2 }, startDate: '2026-11-30', log: logged('2026-11-30', '2026-12-02', '2026-12-08') })
  expect(needsDoing(h, '2026-12-03', 1)).toBe(false) // week already has 2
  expect(needsDoing(h, '2026-12-09', 1)).toBe(true)
  expect(stats(h, '2026-12-09', 1)).toMatchObject({ streak: 1, unit: 'weeks' }) // this week still open
})

test('number goals', () => {
  const atLeast = habit({ type: 'number', target: 8 })
  expect(isDone(setAmount(atLeast, '2026-12-01', 8), '2026-12-01')).toBe(true)
  expect(isDone(setAmount(atLeast, '2026-12-01', 7), '2026-12-01')).toBe(false)
  const atMost = habit({ type: 'number', target: 2, goal: 'atMost' })
  expect(isDone(atMost, '2026-12-01')).toBe(false) // nothing logged yet
  expect(isDone(setAmount(atMost, '2026-12-01', 0), '2026-12-01')).toBe(true)
  expect(isDone(setAmount(atMost, '2026-12-01', 3), '2026-12-01')).toBe(false)
})

test('timer and checklist goals', () => {
  expect(isDone(setAmount(habit({ type: 'timer', target: 10 }), '2026-12-01', 600), '2026-12-01')).toBe(true)
  let c = habit({ type: 'checklist', items: ['a', 'b'] })
  c = toggleItem(c, '2026-12-01', 0)
  expect(isDone(c, '2026-12-01')).toBe(false)
  expect(isDone(toggleItem(c, '2026-12-01', 1), '2026-12-01')).toBe(true)
})

test('archived and ended habits are not due', () => {
  expect(isDue(habit({ archived: true }), '2026-12-02')).toBe(false)
  expect(isDue(habit({ endDate: '2026-12-01' }), '2026-12-02')).toBe(false)
})

test('recurring and one-off tasks', () => {
  expect(taskDue({ ...newTask('2026-12-01'), repeat: { kind: 'everyN', n: 2 } }, '2026-12-03')).toBe(true)
  expect(taskDue(newTask('2026-12-01'), '2026-12-03')).toBe(false)
})

test('reminders fire once a day after their time, only for undone items', () => {
  const data = { ...emptyData(), habits: [habit({ reminder: '20:00' })], tasks: [{ ...newTask('2026-12-05'), time: '09:00' }] }
  const at = (t: string) => new Date(`2026-12-05T${t}:00`)
  expect(dueReminders(data, at('08:00'))).toHaveLength(0)
  expect(dueReminders(data, at('20:00'))).toHaveLength(2)
  expect(dueReminders({ ...data, reminded: { [data.habits[0].id]: '2026-12-05' } }, at('21:00'))).toHaveLength(1)
  expect(dueReminders({ ...data, habits: [{ ...data.habits[0], log: logged('2026-12-05') }] }, at('21:00'))).toHaveLength(1)
})

test('v1 habits migrate with their history', () => {
  const [h] = migrateV1([{ id: 'x', name: 'Walk', done: ['2026-12-04', '2026-12-02'] }], '2026-12-07')
  expect(h).toMatchObject({ id: 'x', name: 'Walk', startDate: '2026-12-02', type: 'yesno' })
  expect(isDone(h, '2026-12-04')).toBe(true)
})
