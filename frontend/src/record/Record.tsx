/** The frame of a page about one organization, contact or deal: what to do and what happened on the left, details on the right. */
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Page } from '../app/Page'
import { useData } from '../api/queries'
import type { ContactRow, DealRow, Kind } from '../api/types'
import { DeleteDialog } from '../components/DeleteDialog'
import { Icon } from '../components/Icon'
import { Late, NoNextStep, StageName } from '../components/labels'
import { CouldNotLoad } from '../components/states'
import { money } from '../lib/format'
import './record.css'

/** A page of its own for each record, so nothing left open on one shows on the next. */
export function useRecord<Answer>(kind: Kind) {
  const { id } = useParams()
  return { id: Number(id), ...useData<Answer>(`${kind}/${Number(id) || 0}`) }
}
export function PerRecord({ children }: { children: ReactNode }) {
  const { id } = useParams()
  return <div className="contents" key={id}>{children}</div>
}

type Props = {
  kind: Kind; title: string; section: string; id: number; name?: string; above?: ReactNode; error: unknown; retry: () => void
  onEdit: () => void; actions?: ReactNode; help: ReactNode; details: ReactNode; children: ReactNode
}

export function Record({ kind, title, section, id, name, above, error, retry, onEdit, actions, help, details, children }: Props) {
  const navigate = useNavigate()
  const [deleting, setDeleting] = useState(false)
  if (!name) return <Page title={title} help={help}>{!!error && <><CouldNotLoad error={error} retry={retry} /><p><Link className="link" to={section}>See all {title.toLowerCase()}</Link></p></>}</Page>
  return (
    <Page
      title={name}
      heading={<div className="recordname"><p className="quiet">{above}</p><h1>{name}</h1></div>}
      help={help}
      actions={
        <>
          {actions}
          <button type="button" className="btn white" onClick={onEdit}><Icon name="edit" />Edit</button>
          <button type="button" className="btn white square" aria-label={`Delete ${name}`} title="Delete" onClick={() => setDeleting(true)}><Icon name="delete" /></button>
        </>
      }
    >
      <div className="record">
        <div className="recordmain">{children}</div>
        <aside aria-label="Details">{details}</aside>
      </div>
      {deleting && <DeleteDialog kind={kind} id={id} onClose={() => setDeleting(false)} onDeleted={() => void navigate(section, { replace: true })} />}
    </Page>
  )
}

export const Detail = ({ label, children }: { label: string; children: ReactNode }) => <div><dt>{label}</dt><dd>{children || <span className="quiet">None yet</span>}</dd></div>

export function DealList({ deals, add }: { deals: DealRow[]; add: () => void }) {
  return (
    <section>
      <div className="listhead"><h2>Deals</h2><button type="button" className="link" onClick={add}>Add deal</button></div>
      {deals.length === 0 ? <p className="quiet">None yet</p> : (
        <ul className="linked">
          {deals.map((deal) => (
            <li key={deal.id}>
              <Link to={`/deals/${deal.id}`}><b>{deal.name}</b><span className="n">{deal.value === null ? '' : money(deal.value)}</span></Link>
              <p className="small"><StageName stage={deal.stage} />{deal.late && <Late>{deal.late}</Late>}{deal.no_next_step && <NoNextStep />}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function ContactList({ people, add }: { people: ContactRow[]; add: () => void }) {
  return (
    <section>
      <div className="listhead"><h2>Contacts</h2><button type="button" className="link" onClick={add}>Add contact</button></div>
      {people.length === 0 ? <p className="quiet">None yet</p> : (
        <ul className="linked">
          {people.map((person) => (
            <li key={person.id}>
              <Link to={`/contacts/${person.id}`}><b>{person.name}</b></Link>
              <p className="small quiet">{[person.job_title, person.status].filter(Boolean).join(', ')}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
