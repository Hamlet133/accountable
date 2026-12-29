import { useSyncExternalStore } from 'react'

/** Q5: the date where the salesperson is, as 2026-12-28. Every request sends it. */
export function today(now = new Date()): string {
  const two = (number: number) => String(number).padStart(2, '0')
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** Draws the part that uses it again when the date changes, also when none of its data did. */
export const useToday = () => useSyncExternalStore(watch, () => today())

function watch(changed: () => void) {
  const timer = setInterval(changed, 15_000)
  window.addEventListener('focus', changed)
  document.addEventListener('visibilitychange', changed)
  return () => { clearInterval(timer); window.removeEventListener('focus', changed); document.removeEventListener('visibilitychange', changed) }
}

/** A date some days later, for suggesting one in a form. */
export function inDays(days: number, now = new Date()): string {
  return today(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days))
}
