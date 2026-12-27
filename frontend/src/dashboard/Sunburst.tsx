/** F2: the next steps as lines from one center. The list holds everything it shows, so nobody needs it to work. */
import { Fragment } from 'react'
import { Link } from 'react-router'
import type { NextItem } from '../api/types'
import { useTip } from '../components/Tip'
import { money } from '../lib/format'
import { pageOf } from '../lib/links'
import { rays, SIZE } from '../lib/sunburst'

const about = (item: NextItem) => [item.deal, item.organization ?? item.contact, item.value === null ? null : money(item.value)].filter(Boolean).join(', ')
const when = (item: NextItem) => [item.reason, item.late].filter(Boolean).join('. ')

export function Sunburst({ items, total, largest }: { items: NextItem[]; total: number; largest: number }) {
  const { on, tip } = useTip()
  const drawn = rays(items, largest)
  const week = (weeks: number) => SIZE.today + weeks * 7 * SIZE.day
  const kind = (item: NextItem) => (item.days === null ? 'none' : item.days < 0 ? 'over' : '')
  return (
    <figure className="burst">
      <svg className="sun" viewBox="-312 -306 624 612" role="group" aria-label="Every next step, by when it's due and the deal's value">
        <circle className="week" r={week(1)} />
        <circle className="week" r={week(2)} />
        <circle className="disc" r={SIZE.today} />
        {drawn.map((ray, place) => ray.line && <line key={place} x2={ray.x} y2={ray.y} />)}
        {items.length > 0 && <circle className="center" r={5} />}
        <text y={20 - SIZE.today} textAnchor="middle">Today</text>
        <text className="scale" y={5 - week(1)} textAnchor="middle">1 week</text>
        <text className="scale" y={5 - week(2)} textAnchor="middle">2 weeks</text>
        {drawn.map(({ item, x, y, radius, line, touches, number }) => {
          const title = item.days === null ? null : item.title
          const edge = 1 - radius / Math.hypot(x, y)
          return (
            <Fragment key={`${item.activity_id}-${item.deal_id}`}>
              <Link
                to={pageOf(item)}
                className={`ray ${kind(item)}`}
                aria-label={[title, about(item), when(item), item.number && `Number ${item.number} in the list`].filter(Boolean).join('. ')}
                {...on(<>{title && <b>{title}</b>}{about(item)}<br />{when(item)}</>)}
              >
                <circle className="reach" cx={x} cy={y} r={Math.max(radius, 13)} />
                {touches && <circle className="apart" cx={x} cy={y} r={radius + 1.5} />}
                <circle className="dot" cx={x} cy={y} r={line ? radius : radius - 1} />
                {number && <text className={number.inside ? 'inside' : 'beside'} x={number.x} y={number.y + 4.6} textAnchor="middle" aria-hidden="true">{item.number}</text>}
              </Link>
              {line && <path className="thick" d={`M0 0L${x * edge} ${y * edge}`} />}
            </Fragment>
          )
        })}
      </svg>
      <figcaption>
        {items.length > 0 ? (
          <>The shorter the line, the sooner it's due. The bigger the dot, the larger the deal.<br />{items.some((item) => item.days === null) && 'A ring without a line has no next step. '}{total > items.length && `Showing the first ${items.length} of ${total}.`}</>
        ) : (
          'Each next step will be a line here: the shorter the line, the sooner it’s due.'
        )}
      </figcaption>
      {tip}
    </figure>
  )
}
