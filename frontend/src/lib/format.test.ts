import { expect, test } from 'vitest'
import { count, longDate, money, shortDate, shortMoney } from './format'
import { inDays, today } from './today'

test('money shows its currency everywhere, axes included', () => {
  expect([money(0), money(950), money(12400), money(1250000)]).toEqual(['$0', '$950', '$12,400', '$1,250,000'])
  expect([shortMoney(0), shortMoney(500), shortMoney(2500), shortMoney(40000), shortMoney(1500000)]).toEqual(['$0', '$500', '$2.5k', '$40k', '$1.5M'])
})

test("dates have a year only when it isn't this one", () => {
  expect(shortDate('2026-12-28', '2026-12-26')).toBe('Dec 28')
  expect(shortDate('2027-01-02', '2026-12-26')).toBe('Jan 2, 2027')
  expect(shortDate('2026-12-28', '2027-01-01')).toBe('Dec 28, 2026')
  expect(longDate(new Date(2026, 11, 26))).toBe('Saturday, December 26')
})

test('one and many', () => {
  expect([count(1, 'day'), count(3, 'day'), count(0, 'deal'), count(2, 'activity', 'activities')]).toEqual(['1 day', '3 days', '0 deals', '2 activities'])
})

test("today is the date on the salesperson's clock, right up to midnight", () => {
  expect(today(new Date(2026, 11, 31, 23, 59, 59))).toBe('2026-12-31')
  expect(today(new Date(2027, 0, 1, 0, 0, 0))).toBe('2027-01-01')
  expect(inDays(7, new Date(2026, 11, 26, 23, 30))).toBe('2027-01-02')
  expect(inDays(1, new Date(2028, 1, 28))).toBe('2028-02-29')
})
