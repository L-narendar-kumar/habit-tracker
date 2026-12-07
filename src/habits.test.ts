import { expect, test } from 'vitest'
import { addDays, shouldRemind, streak, toggle } from './habits'

test('addDays crosses month and year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
})

test('streak counts back from today, or yesterday if today is open', () => {
  expect(streak(['2026-12-03', '2026-12-04', '2026-12-05'], '2026-12-05')).toBe(3)
  expect(streak(['2026-12-03', '2026-12-04'], '2026-12-05')).toBe(2)
  expect(streak(['2026-12-02'], '2026-12-05')).toBe(0)
})

test('toggle adds then removes a date', () => {
  const h = { id: '1', name: 'Read', done: [] }
  expect(toggle(toggle(h, '2026-12-05'), '2026-12-05').done).toEqual([])
})

test('shouldRemind fires once per day after the time, only with open habits', () => {
  const open = [{ id: '1', name: 'Read', done: [] }]
  const at = (t: string) => new Date(`2026-12-05T${t}:00`)
  expect(shouldRemind(at('19:59'), '20:00', null, open)).toBe(false)
  expect(shouldRemind(at('20:00'), '20:00', null, open)).toBe(true)
  expect(shouldRemind(at('21:00'), '20:00', '2026-12-05', open)).toBe(false)
  expect(shouldRemind(at('21:00'), '20:00', null, [{ ...open[0], done: ['2026-12-05'] }])).toBe(false)
  expect(shouldRemind(at('21:00'), '', null, open)).toBe(false)
})
