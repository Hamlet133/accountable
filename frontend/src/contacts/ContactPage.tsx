import { useState } from 'react'
import { Link } from 'react-router'
import { useRecord, DealList, Detail, Record } from '../record/Record'
import type { ContactPage as Answer } from '../api/types'
import { DealForm } from '../deals/DealForm'
import { NextSteps } from '../record/NextSteps'
import { ActivityForm } from '../timeline/ActivityForm'
import { HelpButton } from '../help/HelpButton'
import { Timeline } from '../timeline/Timeline'
import { ContactForm } from './ContactForm'

export function ContactPage() {
  const { id, data, error, refetch } = useRecord<Answer>('contacts')
  const [open, setOpen] = useState<'edit' | 'activity' | 'deal' | null>(null)
  const close = () => setOpen(null)
  return (
    <Record
      kind="contacts" title="Contacts" section="/contacts" id={id} name={data?.name} error={error} retry={refetch} onEdit={() => setOpen('edit')}
      help={<HelpButton screen="contact" />}
      above={data && <>{data.job_title ?? data.status}{data.organization && <> at <Link className="plainlink" to={`/organizations/${data.organization.id}`}>{data.organization.name}</Link></>}</>}
      actions={<button type="button" className="btn primary" onClick={() => setOpen('activity')}>Log activity</button>}
      details={data && (
        <>
          <dl>
            <Detail label="Status">{data.status}</Detail>
            <Detail label="Email">{data.email && <a className="link" href={`mailto:${data.email}`}>{data.email}</a>}</Detail>
            <Detail label="Phone">{data.phone && <span className="n">{data.phone}</span>}</Detail>
            <Detail label="Job title">{data.job_title}</Detail>
            <Detail label="Organization">{data.organization && <Link className="link" to={`/organizations/${data.organization.id}`}>{data.organization.name}</Link>}</Detail>
          </dl>
          <DealList deals={data.deals} add={() => setOpen('deal')} />
        </>
      )}
    >
      {data && (
        <>
          <NextSteps steps={data.next_steps} on={{ contact_id: id }} name={data.name} />
          <Timeline items={data.timeline} on={`/contacts/${id}`} />
        </>
      )}
      {open === 'edit' && <ContactForm record={data} onClose={close} />}
      {open === 'activity' && <ActivityForm on={{ contact_id: id }} onClose={close} />}
      {open === 'deal' && <DealForm contact={id} organization={data?.organization?.id} onClose={close} />}
    </Record>
  )
}
