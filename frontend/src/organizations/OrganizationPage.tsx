import { useState } from 'react'
import { useRecord, ContactList, DealList, Detail, Record } from '../record/Record'
import type { OrganizationPage as Answer } from '../api/types'
import { ContactForm } from '../contacts/ContactForm'
import { DealForm } from '../deals/DealForm'
import { HelpButton } from '../help/HelpButton'
import { Timeline } from '../timeline/Timeline'
import { OrganizationForm } from './OrganizationForm'

export function OrganizationPage() {
  const { id, data, error, refetch } = useRecord<Answer>('organizations')
  const [open, setOpen] = useState<'edit' | 'contact' | 'deal' | null>(null)
  const close = () => setOpen(null)
  return (
    <Record
      kind="organizations" title="Organizations" section="/organizations" id={id} name={data?.name} above={data?.industry ?? 'Organization'} error={error} retry={refetch} onEdit={() => setOpen('edit')}
      help={<HelpButton screen="organization" />}
      details={data && (
        <>
          <dl>
            <Detail label="Website">{data.website_link ? <a className="link" href={data.website_link} target="_blank" rel="noreferrer">{data.website}</a> : data.website}</Detail>
            <Detail label="Industry">{data.industry}</Detail>
            <Detail label="Notes">{data.notes && <span className="notes">{data.notes}</span>}</Detail>
          </dl>
          <ContactList people={data.people} add={() => setOpen('contact')} />
          <DealList deals={data.deals} add={() => setOpen('deal')} />
        </>
      )}
    >
      {data && <Timeline items={data.timeline} on={`/organizations/${id}`} />}
      {open === 'edit' && <OrganizationForm record={data} onClose={close} />}
      {open === 'contact' && <ContactForm organization={id} onClose={close} />}
      {open === 'deal' && <DealForm organization={id} onClose={close} />}
    </Record>
  )
}
