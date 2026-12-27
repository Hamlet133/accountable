import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Page } from '../app/Page'
import { useData } from '../api/queries'
import type { ContactRow, Status, Table as Answer } from '../api/types'
import { DeleteDialog } from '../components/DeleteDialog'
import { Icon } from '../components/Icon'
import { RowActions } from '../components/RowActions'
import { CouldNotLoad, Empty } from '../components/states'
import { Table, type Column } from '../components/Table'
import { useAdding } from '../components/useAdding'
import { ContactForm, STATUSES } from './ContactForm'

const COLUMNS: Column<ContactRow>[] = [
  { id: 'name', label: 'Name', text: (row) => row.name, show: (row) => <Link className="name" to={`/contacts/${row.id}`}>{row.name}</Link>, width: 18 },
  { id: 'organization', label: 'Organization', text: (row) => row.organization?.name ?? '', show: (row) => row.organization && <Link className="plainlink" to={`/organizations/${row.organization.id}`}>{row.organization.name}</Link>, width: 19 },
  { id: 'job_title', label: 'Job title', text: (row) => row.job_title ?? '', width: 16 },
  { id: 'email', label: 'Email', text: (row) => row.email ?? '', show: (row) => row.email && <a className="plainlink" href={`mailto:${row.email}`}>{row.email}</a>, width: 23 },
  { id: 'phone', label: 'Phone', text: (row) => row.phone ?? '', show: (row) => <span className="n">{row.phone}</span>, width: 15 },
  { id: 'status', label: 'Status', text: (row) => row.status, sort: (row) => STATUSES.indexOf(row.status), width: 9 },
]
const FILTERS: [Status | null, string][] = [[null, 'All'], ['Lead', 'Leads'], ['Qualified', 'Qualified'], ['Customer', 'Customers']]

export function Contacts() {
  const { data, error, refetch } = useData<Answer<ContactRow>>('contacts')
  const { adding, add, stop } = useAdding()
  const [params, setParams] = useSearchParams()
  const status = STATUSES.find((name) => name === params.get('status')) ?? null
  // In the address, so Back and refresh keep it (R6).
  const filter = (to: Status | null) => setParams((now) => { if (to) now.set('status', to); else now.delete('status'); return now }, { replace: true })
  const [editing, setEditing] = useState<ContactRow>()
  const [deleting, setDeleting] = useState<number>()
  const rows = useMemo(() => (data?.rows ?? []).filter((row) => !status || row.status === status), [data, status])
  const button = <button type="button" className="btn primary" onClick={add}><Icon name="plus" />Add contact</button>
  const none = data?.rows.length === 0
  return (
    <Page title="Contacts" figures={none ? undefined : data?.figures} actions={!none && button}>
      {!data ? error && <CouldNotLoad error={error} retry={refetch} /> : none ? (
        <Empty title="The people you talk to" actions={button}>Leads, qualified contacts and customers, with how to reach them and everything you've said to each other. Add the first one to start.</Empty>
      ) : (
        <Table
          name="Contacts" one="contact" rows={rows} columns={COLUMNS} address={(row) => `/contacts/${row.id}`} onClear={() => filter(null)}
          filter={<div className="choices" role="group" aria-label="Status">{FILTERS.map(([value, label]) => <button type="button" key={label} aria-pressed={status === value} onClick={() => filter(value)}>{label}</button>)}</div>}
          actions={(row) => <RowActions name={row.name} onEdit={() => setEditing(row)} onDelete={() => setDeleting(row.id)} />}
        />
      )}
      {adding && <ContactForm onClose={stop} />}
      {editing && <ContactForm record={editing} onClose={() => setEditing(undefined)} />}
      {deleting && <DeleteDialog kind="contacts" id={deleting} onClose={() => setDeleting(undefined)} />}
    </Page>
  )
}
