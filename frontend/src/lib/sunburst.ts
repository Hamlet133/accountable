/** Turns days and values into lines and dots (F2). Drawing only: what's in it and in which order comes from the backend. */

export const SIZE = { today: 110, day: 9, rim: 292, largest: 18, smallest: 4 }
const MOST_OVERDUE = -7
const FURTHEST = 19
/** The gap at the top holds the words on the scale. */
const GAP = 60
const WIDEST_STEP = 30
const FITS_A_NUMBER = 9.5

/** From the center: the shorter, the sooner. More than a week overdue, or almost three weeks away, stops there. */
export const lineLength = (days: number) => SIZE.today + SIZE.day * Math.max(MOST_OVERDUE, Math.min(FURTHEST, days))

/** A dot's area follows the value, compared with the largest open deal. Nothing is drawn beyond the largest size (G6). */
export function dotRadius(value: number | null, largest: number): number {
  if (!value) return SIZE.smallest
  // No open deal has a value, so this one is larger than all of them.
  if (!largest) return SIZE.largest
  return Math.max(SIZE.smallest, SIZE.largest * Math.sqrt(Math.min(1, value / largest)))
}

export type Ray<T> = {
  item: T
  x: number
  y: number
  radius: number
  /** False for a deal with no next step, which is a ring without a line. */
  line: boolean
  touches: boolean
  number: { x: number; y: number; inside: boolean } | null
}

type Drawable = { days: number | null; value: number | null; number: number | null }

/** Clockwise from the top, in the order given. */
export function rays<T extends Drawable>(items: T[], largest: number): Ray<T>[] {
  const step = items.length > 1 ? Math.min(WIDEST_STEP, (360 - GAP) / (items.length - 1)) : 0
  const placed = items.map((item, place) => {
    const angle = ((GAP / 2 + step * place) * Math.PI) / 180
    const length = item.days === null ? SIZE.rim : lineLength(item.days)
    const radius = dotRadius(item.value, largest)
    const at = (distance: number) => ({ x: distance * Math.sin(angle), y: -distance * Math.cos(angle) })
    const inside = radius >= FITS_A_NUMBER
    const number = item.number === null ? null : { ...at(inside ? length : length + radius + 9), inside }
    return { item, ...at(length), radius, line: item.days !== null, number }
  })
  return placed.map((ray) => ({
    ...ray,
    touches: placed.some((other) => other !== ray && Math.hypot(other.x - ray.x, other.y - ray.y) < other.radius + ray.radius + 1),
  }))
}
