/** Everything that has happened, newest first (R4). Activities can be edited and deleted here, stage entries can't. */
import { useState } from 'react'
import { Link } from 'react-router'
import type { TimelineItem } from '../api/types'
import { DeleteDialog } from '../components/DeleteDialog'
import { Icon, type IconName } from '../components/Icon'
import { Late } from '../components/labels'
import { StepForm } from '../components/StepForm'
import { useFollowUp } from '../components/useFollowUp'
import { shortDate } from '../lib/format'
import { ActivityForm, type On } from './ActivityForm'
import './timeline.css'

export const placeOf = ({ about }: TimelineItem): On => (about.kind === 'deals' ? { deal_id: about.id } : { contact_id: about.id })
const iconOf = (item: TimelineItem): IconName => (item.kind === 'stage' ? 'stage' : item.description ? (item.type!.toLowerCase() as IconName) : 'date')

/** `on` is the page it's shown on. Anything about another record says so and links to it. */
export function Timeline({ items, on }: { items: TimelineItem[]; on: string }) {
  const [editing, setEditing] = useState<TimelineItem>()
  const [deleting, setDeleting] = useState<TimelineItem>()
  return (
    <section className="timeline" aria-labelledby="timeline">
      <h2 id="timeline">Timeline</h2>
      {items.length === 0 ? <p className="quiet">Nothing has happened yet. Calls, emails, notes and moves show here.</p> : (
        <ol>
          {items.map((item) => <Happened key={`${item.kind}-${item.id}`} item={item} on={on} onEdit={() => setEditing(item)} onDelete={() => setDeleting(item)} />)}
        </ol>
      )}
      {editing && <ActivityForm on={placeOf(editing)} record={editing} onClose={() => setEditing(undefined)} />}
      {deleting && <DeleteDialog kind="activities" id={deleting.id} onClose={() => setDeleting(undefined)} />}
    </section>
  )
}

function Happened({ item, on, onEdit, onDelete }: { item: TimelineItem; on: string; onEdit: () => void; onDelete: () => void }) {
  const { about, follow_up: step } = item
  const address = `/${about.kind}/${about.id}`
  const [asking, setAsking] = useState(false)
  const { markDone, markNotDone } = useFollowUp()
  const subject = step && !item.description ? step.what : `${item.title}, ${shortDate(item.day)}`
  return (
    <li className={item.kind}>
      <span className="sign"><Icon name={iconOf(item)} /></span>
      <div>
        <p><strong>{item.title}</strong> <span className="n quiet">{shortDate(item.day)}</span></p>
        {address !== on && <p className="small quiet"><Link className="plainlink" to={address}>{about.name}</Link>{about.kind === 'deals' && about.organization && !on.startsWith('/organizations') && `, ${about.organization}`}</p>}
        {item.description && <p className="said">{item.description}</p>}
        {step && (
          <div className="step">
            {step.done
              ? <span className="tick finished"><Icon name="check" /></span>
              : <button type="button" className="tick" aria-label={`Mark done: ${step.what}`} title="Mark done" onClick={() => markDone(item.id, { onDone: () => setAsking(true), onNotDone: () => setAsking(false) })}><Icon name="check" /></button>}
            <div>
              <p>{step.what}</p>
              <p className="small">
                {step.overdue ? <Late>{step.reason}</Late> : <span className="quiet">{step.reason}</span>}
                {step.done && !asking && <> <button type="button" className="link small" aria-label={`Mark not done: ${step.what}`} onClick={() => markNotDone(item.id)}>Mark not done</button></>}
              </p>
              {asking && (
                <div className="whatsnext">
                  <p><strong>Done. What's next for {about.name}?</strong></p>
                  <StepForm on={placeOf(item)} skip="Skip" focus onDone={() => setAsking(false)} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {item.kind === 'activity' && (
        <span className="rowactions">
          <button type="button" className="iconbtn" aria-label={`Edit: ${subject}`} title="Edit" onClick={onEdit}><Icon name="edit" /></button>
          <button type="button" className="iconbtn" aria-label={`Delete: ${subject}`} title="Delete" onClick={onDelete}><Icon name="delete" /></button>
        </span>
      )}
    </li>
  )
}
