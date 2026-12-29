import { useCallback, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { FigureValue, Page } from '../app/Page'
import { useData } from '../api/queries'
import type { Dashboard as Answer, NextItem } from '../api/types'
import { CouldNotLoad } from '../components/states'
import { longDate, money, shortDate } from '../lib/format'
import { pageOf } from '../lib/links'
import { today, useToday } from '../lib/today'
import { useAllDrawn } from '../lib/useAllDrawn'
import './dashboard.css'
import { held, keyOf, type Listed } from './hold'
import { Sunburst } from './Sunburst'
import { FirstTask, Task, useFocusAfter, type Asking } from './Task'

/** More of a group than a tall window shows. The rest of a longer one follow at once. */
const FIRST = 20

export function Dashboard() {
  const { data, error, refetch } = useData<Answer>('dashboard')
  useToday()
  const heading = (
    <div className="summary">
      <p className="quiet">{longDate()}</p>
      <h1 className="serif">{data && !data.has_deals && !data.has_contacts ? 'Welcome to Accountable.' : (data?.summary ?? '\u00a0')}</h1>
    </div>
  )
  return (
    <Page title="Dashboard" heading={heading}>
      <div className="dashboard">{data ? <Sections data={data} /> : error ? <CouldNotLoad error={error} retry={refetch} /> : null}</div>
    </Page>
  )
}

export function Sections({ data }: { data: Answer }) {
  const [asking, setAsking] = useState<ReadonlySet<string>>(new Set())
  const before = useRef<Listed>(data)
  if (asking.size === 0) before.current = data

  const ask = useCallback((item: NextItem) => setAsking((keys) => new Set(keys).add(keyOf(item))), [])
  const answered = useCallback((item: NextItem) => setAsking((keys) => new Set([...keys].filter((key) => key !== keyOf(item)))), [])
  const state = useMemo<Asking>(() => ({ asking, ask, answered }), [asking, ask, answered])
  useFocusAfter(asking)

  const list = asking.size === 0 ? data : held(before.current, data, asking)
  const [showLater, setShowLater] = useState(false)
  const later = list.later.length
  const all = useAllDrawn()

  return (
    <>
      <div className="top">
        <div className="now">
          {list.first ? <FirstTask key={keyOf(list.first)} item={list.first} state={state} /> : <NothingToDo data={data} />}
          {list.beside.length > 0 && <ul className="nowlist">{list.beside.map((item) => <Task key={keyOf(item)} item={item} state={state} />)}</ul>}
        </div>
        <Sunburst {...list.sunburst} />
      </div>
      <div className="rest">
        <section aria-label="Everything else to do">
          {list.groups.map((group) => (
            <div className="group" key={group.name}>
              <h2>{group.name}</h2>
              <ul>{group.items.slice(0, all ? undefined : FIRST).map((item) => <Task key={keyOf(item)} item={item} state={state} />)}</ul>
            </div>
          ))}
          {later > 0 && showLater && (
            <div className="group"><h2>Later</h2><ul>{list.later.map((item) => <Task key={keyOf(item)} item={item} state={state} />)}</ul></div>
          )}
          {later > 0 && <button type="button" className="link more" aria-expanded={showLater} onClick={() => setShowLater(!showLater)}>{showLater ? 'Hide later' : `Show ${later} later`}</button>}
        </section>
        <Side data={data} />
      </div>
    </>
  )
}

/** N8. */
function NothingToDo({ data }: { data: Answer }) {
  const { upcoming } = data
  const nobody = !data.has_deals && !data.has_contacts
  return (
    <section className="first" aria-labelledby="first">
      <h2 id="first" tabIndex={-1}>{nobody ? 'Start here' : 'Do this first'}</h2>
      <h1>{nobody ? 'Add your first deal' : 'Nothing to do right now'}</h1>
      {nobody ? (
        <>
          <p>This page tells you what to do next. Add a deal you're working on, with its next step, and it shows up here.</p>
          <div className="do"><Link className="btn primary" to="/deals?add">Add deal</Link><Link className="btn white" to="/contacts?add">Add contact</Link></div>
        </>
      ) : upcoming ? (
        <p>Next is <Link className="link" to={pageOf(upcoming)}>{upcoming.title}</Link><br />{upcoming.deal ?? upcoming.contact}. {upcoming.reason}</p>
      ) : (
        <p>Every follow-up is done, and no open deal is waiting for a next step.</p>
      )}
    </section>
  )
}

function Side({ data }: { data: Answer }) {
  const most = data.funnel[0].value
  return (
    <div className="aside">
      <section aria-label="Figures">
        {data.figures.map((figure) => <div className="fig" key={figure.label}><p className="quiet">{figure.label}</p><span className="n"><FigureValue figure={figure} /></span></div>)}
      </section>
      <section>
        <h2>Sales funnel</h2>
        <p className="quiet small">{data.has_deals ? 'Value that reached each stage' : 'The value that reaches each stage will show here.'}</p>
        {data.has_deals && (
          <ul className="funnel">
            {data.funnel.map((step) => (
              <li key={step.stage}><div><span>{step.stage}</span><span className="n">{money(step.value)}</span></div><i style={{ width: `${most ? (step.value / most) * 100 : 0}%` }} /></li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2>Recent activity</h2>
        {data.recent.length === 0 && <p className="quiet small">Calls, emails, notes and moves will show here.</p>}
        <ul className="recent">
          {data.recent.map((item) => (
            <li key={`${item.kind} ${item.id}`}>
              <Link to={`/${item.about.kind}/${item.about.id}`}>
                <b>{item.title}</b>
                <small>{[item.about.name, item.about.organization].filter(Boolean).join(', ')}. <span className="n">{item.day === today() ? 'Today' : shortDate(item.day)}</span></small>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
