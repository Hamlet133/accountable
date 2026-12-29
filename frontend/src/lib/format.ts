/** B7: how money, dates and counts read. */
import { today } from './today'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const money = (dollars: number) => `$${dollars.toLocaleString('en-US')}`

/** For a chart's axis: $40k. */
export function shortMoney(dollars: number): string {
  if (dollars >= 1_000_000) return `$${Number((dollars / 1_000_000).toFixed(1))}M`
  return dollars >= 1000 ? `$${Number((dollars / 1000).toFixed(1))}k` : `$${dollars}`
}

/** "Dec 28", with the year when it isn't this one. */
export function shortDate(date: string, now = today()): string {
  const [year, month, day] = date.split('-')
  const text = `${MONTHS[Number(month) - 1]} ${Number(day)}`
  return year === now.slice(0, 4) ? text : `${text}, ${year}`
}

export function longDate(now = new Date()): string {
  return now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export const count = (number: number, one: string, many = `${one}s`) => `${number.toLocaleString('en-US')} ${number === 1 ? one : many}`
