/** Keeping the question "What's next?" in its place (N7).
 *
 * Marking an item done refreshes the list, and the next item would take the place where the question should be.
 * So while a question is open, the list on screen stays in the order it had. Only once every question is answered
 * or skipped does the next item move up (F8).
 */
import type { Dashboard, NextItem } from '../api/types'

export const keyOf = (item: NextItem) => (item.activity_id !== null ? `activity ${item.activity_id}` : `deal ${item.deal_id}`)

export type Listed = Pick<Dashboard, 'first' | 'beside' | 'groups' | 'later' | 'upcoming' | 'sunburst'>

const everything = (list: Listed) => [...(list.first ? [list.first] : []), ...list.beside, ...list.groups.flatMap((group) => group.items), ...list.later]

/** The list in the order it had, with what has changed since: new dates shown, and what's gone left out. */
export function held(before: Listed, now: Listed, asking: ReadonlySet<string>): Listed {
  const fresh = new Map(everything(now).map((item) => [keyOf(item), item]))
  const keep = (item: NextItem): NextItem[] => {
    if (asking.has(keyOf(item))) return [item]
    const newer = fresh.get(keyOf(item))
    return newer ? [{ ...newer, group: item.group, number: item.number }] : []
  }
  const drawn = before.sunburst.items.filter((item) => !asking.has(keyOf(item))).flatMap(keep)
  return {
    first: before.first ? (keep(before.first)[0] ?? null) : null,
    beside: before.beside.flatMap(keep),
    groups: before.groups.map((group) => ({ ...group, items: group.items.flatMap(keep) })).filter((group) => group.items.length),
    later: before.later.flatMap(keep),
    upcoming: before.upcoming,
    sunburst: { ...before.sunburst, items: drawn, total: before.sunburst.total - before.sunburst.items.length + drawn.length },
  }
}
