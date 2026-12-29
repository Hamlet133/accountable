/** One thing to do: the first task in large type, and every other one as a row (N4, N5, N7). */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { NextItem } from '../api/types'
import { Icon } from '../components/Icon'
import { Late, NoNextStep } from '../components/labels'
import { useMessages } from '../components/Messages'
import { DateForm, StepForm } from '../components/StepForm'
import { useFollowUp } from '../components/useFollowUp'
import { money } from '../lib/format'
import { pageOf } from '../lib/links'
import { keyOf } from './hold'

export type Asking = { asking: ReadonlySet<string>; ask: (item: NextItem) => void; answered: (item: NextItem) => void }

const placeOf = (item: NextItem) => (item.deal_id !== null ? { deal_id: item.deal_id } : { contact_id: item.contact_id! })

export function Reason({ item }: { item: NextItem }) {
  return (
    <>
      {item.days === null ? <NoNextStep /> : item.days < 0 ? <Late>{item.reason}</Late> : <span>{item.reason}{item.late && '.'}</span>}
      {item.late && <span className="warn">{item.late}</span>}
    </>
  )
}

function useTask(item: NextItem, { ask, answered }: Asking) {
  const [open, setOpen] = useState<'date' | 'step' | null>(null)
  const { show } = useMessages()
  const { markDone: mark } = useFollowUp()
  const markDone = () => mark(item.activity_id!, { onDone: () => ask(item), onNotDone: () => answered(item) })
  return { open, setOpen, markDone, show }
}

/** The question that takes a finished task's place. */
function WhatsNext({ item, answered }: { item: NextItem } & Pick<Asking, 'answered'>) {
  return (
    <div className="whatsnext">
      <p><strong>Done. What's next for {item.deal ?? item.contact}?</strong></p>
      <StepForm on={placeOf(item)} skip="Skip" focus onDone={() => answered(item)} />
    </div>
  )
}

type Props = { item: NextItem; state: Asking }

export function FirstTask({ item, state }: Props) {
  const { open, setOpen, markDone, show } = useTask(item, state)
  const asking = state.asking.has(keyOf(item))
  const noStep = item.days === null
  return (
    <section className="first" aria-labelledby="first">
      <div className="lead"><h2 id="first" tabIndex={-1}>Do this first</h2><Reason item={item} /></div>
      <h1 className={asking ? 'finished' : ''}><Link to={pageOf(item)}>{item.title}</Link></h1>
      <p>
        {item.contact && item.organization ? `${item.contact} at ${item.organization}` : (item.contact ?? item.organization)}
        {item.deal && <><br />{noStep ? null : <>{item.deal}{item.value !== null && ', '}</>}{item.value !== null ? <span className="n">{money(item.value)}</span> : <span className="quiet"> No value yet</span>}</>}
      </p>
      {asking ? (
        <WhatsNext item={item} answered={state.answered} />
      ) : open === 'date' ? (
        <DateForm activity={item.activity_id!} due={item.due_on!} onDone={(message) => { setOpen(null); if (message) show({ text: message }) }} />
      ) : open === 'step' ? (
        <StepForm on={placeOf(item)} skip="Cancel" focus onDone={() => setOpen(null)} />
      ) : (
        <div className="do">
          {noStep ? (
            <button type="button" className="btn dark" onClick={() => setOpen('step')}>Add next step</button>
          ) : (
            <>
              <button type="button" className="btn dark" onClick={markDone}>Mark done</button>
              <button type="button" className="btn white" onClick={() => setOpen('date')}>Change date</button>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export function Task({ item, state }: Props) {
  const { open, setOpen, markDone, show } = useTask(item, state)
  const asking = state.asking.has(keyOf(item))
  const noStep = item.days === null
  const who = [item.contact, item.organization].filter(Boolean).join(', ')

  let mark: ReactNode
  if (asking) mark = <span className="tick finished"><Icon name="check" /></span>
  else if (noStep) mark = <button type="button" className="iconbtn" tabIndex={-1} aria-hidden="true" onClick={() => setOpen('step')}><Icon name="plus" /></button>
  else
    mark = (
      <button type="button" className={`tick ${item.number ? 'num' : ''}`} aria-label={`Mark done: ${item.title}${item.number ? `, number ${item.number}` : ''}`} title="Mark done" onClick={markDone}>
        {item.number && <b>{item.number}</b>}<Icon name="check" />
      </button>
    )

  return (
    <li className="item">
      {mark}
      <div className="what">
        <strong className={asking ? 'finished' : ''}><Link className="plainlink" to={pageOf(item)}>{item.title}</Link></strong>
        <p className="meta">{who}{item.deal && !noStep && `. ${item.deal}`}</p>
        {asking ? (
          <WhatsNext item={item} answered={state.answered} />
        ) : open === 'date' ? (
          <DateForm activity={item.activity_id!} due={item.due_on!} onDone={(message) => { setOpen(null); if (message) show({ text: message }) }} />
        ) : open === 'step' ? (
          <StepForm on={placeOf(item)} skip="Cancel" focus onDone={() => setOpen(null)} />
        ) : (
          <p className="why"><Reason item={item} />{noStep && <button type="button" className="link" aria-label={`Add next step: ${item.title}`} onClick={() => setOpen('step')}>Add next step</button>}</p>
        )}
      </div>
      <span className="n v">{item.deal && (item.value === null ? '' : money(item.value))}</span>
      {noStep || asking ? <span className="end" /> : (
        <button type="button" className="iconbtn end" aria-label={`Change date: ${item.title}`} title="Change date" onClick={() => setOpen(open === 'date' ? null : 'date')}><Icon name="date" /></button>
      )}
    </li>
  )
}

/** After an answer, the keyboard goes on from the top of the list instead of from nowhere. */
export function useFocusAfter(asking: ReadonlySet<string>) {
  const before = useRef(asking.size)
  useEffect(() => {
    if (before.current > 0 && asking.size === 0 && (document.activeElement === document.body || document.activeElement === null)) document.getElementById('first')?.focus()
    before.current = asking.size
  }, [asking])
}
