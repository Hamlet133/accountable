import { useState } from 'react'
import { Link } from 'react-router'
import { Page } from '../app/Page'
import { useData } from '../api/queries'
import type { OrganizationRow, Table as Answer } from '../api/types'
import { DeleteDialog } from '../components/DeleteDialog'
import { Icon } from '../components/Icon'
import { RowActions } from '../components/RowActions'
import { CouldNotLoad, Empty } from '../components/states'
import { Table, type Column } from '../components/Table'
import { useAdding } from '../components/useAdding'
import { money } from '../lib/format'
import { OrganizationForm } from './OrganizationForm'

const COLUMNS: Column<OrganizationRow>[] = [
  { id: 'name', label: 'Name', text: (row) => row.name, show: (row) => <Link className="name" to={`/organizations/${row.id}`}>{row.name}</Link>, width: 25 },
  { id: 'industry', label: 'Industry', text: (row) => row.industry ?? '', width: 18 },
  { id: 'website', label: 'Website', text: (row) => row.website ?? '', show: (row) => (row.website_link ? <a className="plainlink" href={row.website_link} target="_blank" rel="noreferrer">{row.website}</a> : row.website), width: 25 },
  { id: 'contacts', label: 'Contacts', text: (row) => String(row.contacts), sort: (row) => row.contacts, number: true, width: 10 },
  { id: 'open_deals', label: 'Open deals', text: (row) => String(row.open_deals), sort: (row) => row.open_deals, number: true, width: 10 },
  { id: 'open_value', label: 'Open value', text: (row) => money(row.open_value), sort: (row) => row.open_value, number: true, width: 12 },
]

export function Organizations() {
  const { data, error, refetch } = useData<Answer<OrganizationRow>>('organizations')
  const { adding, add, stop } = useAdding()
  const [editing, setEditing] = useState<OrganizationRow>()
  const [deleting, setDeleting] = useState<number>()
  const button = <button type="button" className="btn primary" onClick={add}><Icon name="plus" />Add organization</button>
  const none = data?.rows.length === 0
  return (
    <Page title="Organizations" figures={none ? undefined : data?.figures} actions={!none && button}>
      {!data ? error && <CouldNotLoad error={error} retry={refetch} /> : none ? (
        <Empty title="The companies you sell to" actions={button}>Each one keeps its contacts, its deals and everything that has happened with them in one place. Add the first one to start.</Empty>
      ) : (
        <Table name="Organizations" one="organization" rows={data.rows} columns={COLUMNS} address={(row) => `/organizations/${row.id}`} actions={(row) => <RowActions name={row.name} onEdit={() => setEditing(row)} onDelete={() => setDeleting(row.id)} />} />
      )}
      {adding && <OrganizationForm onClose={stop} />}
      {editing && <OrganizationForm record={editing} onClose={() => setEditing(undefined)} />}
      {deleting && <DeleteDialog kind="organizations" id={deleting} onClose={() => setDeleting(undefined)} />}
    </Page>
  )
}
