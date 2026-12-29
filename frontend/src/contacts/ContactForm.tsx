import { useData } from '../api/queries'
import type { ContactRow, OrganizationRow, Saved, Status, Table } from '../api/types'
import { FormPanel, Input, Select } from '../components/form'
import { useMessages } from '../components/Messages'

export const STATUSES: Status[] = ['Lead', 'Qualified', 'Customer']

export function ContactForm({ record, organization, onClose }: { record?: ContactRow; organization?: number; onClose: () => void }) {
  const { show } = useMessages()
  const { data: organizations } = useData<Table<OrganizationRow>>('organizations')
  const start = {
    name: record?.name ?? '', email: record?.email ?? '', phone: record?.phone ?? '', job_title: record?.job_title ?? '',
    organization_id: String((record ? record.organization?.id : organization) ?? ''), status: (record?.status ?? 'Lead') as string,
  }
  // People from the same place are often added one after another.
  const again = (saved: typeof start) => ({ ...start, organization_id: saved.organization_id })
  return (
    <FormPanel<typeof start, Saved> title={record ? 'Edit contact' : 'Add contact'} kind="contacts" id={record?.id} start={start} again={again} body={(values) => ({ ...values, organization_id: Number(values.organization_id) || null })} onClose={onClose} onSaved={(answer, more) => { if (!more) show({ text: answer.message! }) }}>
      {(form) => (
        <>
          <Input form={form} name="name" label="Name" first />
          <Select form={form} name="organization_id" label="Organization">
            <option value="">None yet</option>
            {organizations?.rows.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
          </Select>
          <Input form={form} name="job_title" label="Job title" />
          <Input form={form} name="email" label="Email" type="email" />
          <Input form={form} name="phone" label="Phone" type="tel" />
          <Select form={form} name="status" label="Status">{STATUSES.map((status) => <option key={status}>{status}</option>)}</Select>
        </>
      )}
    </FormPanel>
  )
}
