/** Adding or editing a deal. A new organization, contact and next step can be typed right here (T4). */
import { useState } from 'react'
import { useData, useStages } from '../api/queries'
import type { ContactRow, DealRow, Moved, OrganizationRow, Stage, Table } from '../api/types'
import { FormPanel, Input, Select, whole, type Form } from '../components/form'
import { useMoveMessage } from '../components/Messages'
import { inDays } from '../lib/today'

type Props = { record?: DealRow; organization?: number; contact?: number; stage?: Stage; onClose: () => void }

const NOBODY = { contact_name: '', contact_email: '', contact_phone: '', contact_title: '' }

export function DealForm({ record, organization, contact, stage = 'New', onClose }: Props) {
  const { data: stages } = useStages()
  const { data: organizations } = useData<Table<OrganizationRow>>('organizations')
  const { data: contacts } = useData<Table<ContactRow>>('contacts')
  const said = useMoveMessage()
  const [newOrganization, setNewOrganization] = useState(false)
  const [newContact, setNewContact] = useState(false)

  const start = {
    name: record?.name ?? '', organization_id: String(record?.organization.id ?? organization ?? ''), organization_name: '',
    main_contact_id: String((record ? record.contact?.id : contact) ?? ''), ...NOBODY,
    stage: (record?.stage ?? stage) as string, value: record?.value?.toLocaleString('en-US') ?? '', probability: record ? String(record.probability) : '',
    close_date: record?.close_date ?? '', follow_up: '', due_on: inDays(7),
  }
  type Values = typeof start

  const typingOrganization = newOrganization || (!record && organizations?.rows.length === 0)
  const typingContact = newContact || (!record && contacts?.rows.length === 0)
  const body = (values: Values) => ({
    name: values.name,
    organization_id: typingOrganization ? null : Number(values.organization_id) || null,
    new_organization: typingOrganization ? { name: values.organization_name } : null,
    main_contact_id: typingContact ? null : Number(values.main_contact_id) || null,
    // Nothing typed means no main contact, which is allowed (D3).
    new_contact: typingContact && [values.contact_name, values.contact_email, values.contact_phone, values.contact_title].some((text) => text.trim())
      ? { name: values.contact_name, email: values.contact_email, phone: values.contact_phone, job_title: values.contact_title } : null,
    stage: values.stage, value: whole(values.value), probability: whole(values.probability), close_date: values.close_date || null,
    ...(!record && values.follow_up.trim() ? { next_step: { follow_up: values.follow_up, due_on: values.due_on || null } } : {}),
  })

  return (
    <FormPanel<Values, Moved>
      title={record ? 'Edit deal' : 'Add deal'} kind="deals" id={record?.id} start={start} body={body} onClose={onClose}
      again={() => { setNewOrganization(false); setNewContact(false); return start }}
      onSaved={(answer, more) => { if (!more || answer.offers.length) said(answer) }}
    >
      {(form) => {
        const { values, problems } = form
        const info = stages?.find((one) => one.name === values.stage)
        const own = contacts?.rows.filter((row) => values.organization_id && String(row.organization?.id) === values.organization_id) ?? []
        const others = contacts?.rows.filter((row) => !own.includes(row)) ?? []
        return (
          <>
            <Input form={form} name="name" label="Name" first placeholder="Website rebuild" />
            {typingOrganization ? (
              <div>
                <Input form={form} name="organization_name" label="New organization" problem={problems['new_organization.name']} />
                {!!organizations?.rows.length && <Swap onClick={() => setNewOrganization(false)}>Choose one that's already here</Swap>}
              </div>
            ) : (
              <div>
                <Select form={form} name="organization_id" label="Organization">
                  <option value="">Choose one</option>
                  {organizations?.rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
                </Select>
                <Swap onClick={() => setNewOrganization(true)}>Add a new organization</Swap>
              </div>
            )}
            {typingContact ? (
              <fieldset>
                <Input form={form} name="contact_name" label="New main contact" problem={problems['new_contact.name']} hint="Leave it empty if you don't know who yet." />
                <Input form={form} name="contact_title" label="Job title" problem={problems['new_contact.job_title']} />
                <div className="pair">
                  <Input form={form} name="contact_email" label="Email" type="email" problem={problems['new_contact.email']} />
                  <Input form={form} name="contact_phone" label="Phone" type="tel" problem={problems['new_contact.phone']} />
                </div>
                {!!contacts?.rows.length && <Swap onClick={() => { setNewContact(false); form.change(NOBODY) }}>Choose someone who's already here</Swap>}
              </fieldset>
            ) : (
              <div>
                <Select form={form} name="main_contact_id" label="Main contact">
                  <option value="">None yet</option>
                  {own.length > 0 && <optgroup label={own[0].organization!.name}>{own.map(person)}</optgroup>}
                  {own.length > 0 ? <optgroup label="Everyone else">{others.map(person)}</optgroup> : others.map(person)}
                </Select>
                <Swap onClick={() => { setNewContact(true); form.set('main_contact_id', '') }}>Add a new contact</Swap>
              </div>
            )}
            <div className="pair">
              {/* A deal takes its new stage's probability, so one typed for the last stage is cleared. Back at the stage it has, it gets its own again (D6). */}
              <Select form={form} name="stage" label="Stage" onPick={(stage) => form.change({ stage, probability: stage === record?.stage ? start.probability : '' })}>{stages?.map((one) => <option key={one.name}>{one.name}</option>) ?? <option>{values.stage}</option>}</Select>
              <Input form={form} name="value" label="Value" money placeholder="No value yet" />
            </div>
            <div className="pair">
              <Input form={form} name="probability" label="Probability, %" numeric disabled={info && !info.open} placeholder={info && String(info.usual)} hint={info && (info.open ? `Usually ${info.usual}% at this stage` : `Always ${info.usual}% at this stage`)} />
              <Input form={form} name="close_date" label="Close date" type="date" hint={closeHint(form, record, info?.open)} />
            </div>
            {!record && (!info || info.open) && (
              <div className="stepfields">
                <Input form={form} name="follow_up" label="Next step" placeholder="Send the revised quote" problem={problems['next_step.follow_up']} />
                <Input form={form} name="due_on" label="Due" type="date" problem={problems['next_step.due_on'] ?? problems.next_step} />
              </div>
            )}
          </>
        )
      }}
    </FormPanel>
  )
}

const person = (row: ContactRow) => <option key={row.id} value={row.id}>{row.name}</option>
const Swap = ({ onClick, children }: { onClick: () => void; children: string }) => <button type="button" className="link swap" onClick={onClick}>{children}</button>

/** Winning and losing set the date to today unless another one is typed (W1, G5). */
function closeHint(form: Pick<Form<{ stage: string; close_date: string }>, 'values'>, record: DealRow | undefined, open: boolean | undefined) {
  if (open !== false || form.values.stage === record?.stage) return undefined
  return form.values.close_date === (record?.close_date ?? '') ? 'Becomes today, unless you change it' : undefined
}
