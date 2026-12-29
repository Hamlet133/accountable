import { lazy, Suspense, useState } from 'react'
import { Link } from 'react-router'
import { Page } from '../app/Page'
import { useData } from '../api/queries'
import type { DealRow, Table as Answer } from '../api/types'
import { DeleteDialog } from '../components/DeleteDialog'
import { Icon } from '../components/Icon'
import { Late, NoNextStep, StageName } from '../components/labels'
import { RowActions } from '../components/RowActions'
import { CouldNotLoad, Empty } from '../components/states'
import { Table, type Column } from '../components/Table'
import { useAdding } from '../components/useAdding'
import { money, shortDate } from '../lib/format'
import { DealForm } from './DealForm'
import './charts.css'

// The chart library is large and only this page uses it, so it loads by itself and the table doesn't wait for it.
const MonthlyCharts = lazy(() => import('./MonthlyCharts').then((file) => ({ default: file.MonthlyCharts })))

const COLUMNS: Column<DealRow>[] = [
  { id: 'name', label: 'Name', text: (row) => row.name, show: (row) => <Link className="name" to={`/deals/${row.id}`}>{row.name}</Link>, width: 16 },
  { id: 'organization', label: 'Organization', text: (row) => row.organization.name, show: (row) => <Link className="plainlink" to={`/organizations/${row.organization.id}`}>{row.organization.name}</Link>, width: 14.5 },
  { id: 'contact', label: 'Main contact', text: (row) => row.contact?.name ?? '', show: (row) => row.contact && <Link className="plainlink" to={`/contacts/${row.contact.id}`}>{row.contact.name}</Link>, width: 12 },
  { id: 'stage', label: 'Stage', text: (row) => row.stage, sort: (row) => row.stage_order, show: (row) => <StageName stage={row.stage} />, width: 12.5 },
  { id: 'value', label: 'Value', text: (row) => (row.value === null ? 'No value yet' : money(row.value)), sort: (row) => row.value, show: (row) => (row.value === null ? <span className="quiet small">No value yet</span> : <span className="n">{money(row.value)}</span>), number: true, width: 10 },
  { id: 'probability', label: 'Probability', text: (row) => `${row.probability}%`, sort: (row) => row.probability, number: true, width: 9.5 },
  { id: 'close_date', label: 'Close date', text: (row) => [row.close_date && shortDate(row.close_date), row.late].filter(Boolean).join(' '), sort: (row) => row.close_date, show: (row) => <span className="two">{row.close_date && <span className="n">{shortDate(row.close_date)}</span>}{row.late && <Late>{row.late}</Late>}</span>, width: 12.5 },
  { id: 'next_step', label: 'Next step', text: (row) => (row.next_step ? `${row.next_step.what} ${shortDate(row.next_step.due_on)}` : row.no_next_step ? 'No next step' : ''), sort: (row) => row.next_step?.due_on ?? null, show: (row) => (row.next_step ? <span className="two"><span>{row.next_step.what}</span><span className="n small quiet">{shortDate(row.next_step.due_on)}</span></span> : row.no_next_step && <NoNextStep />), width: 15 },
]

export function Deals() {
  const { data, error, refetch } = useData<Answer<DealRow>>('deals')
  const { adding, add, stop } = useAdding()
  const [editing, setEditing] = useState<DealRow>()
  const [deleting, setDeleting] = useState<number>()
  const button = <button type="button" className="btn primary" onClick={add}><Icon name="plus" />Add deal</button>
  const none = data?.rows.length === 0
  return (
    <Page title="Deals" figures={none ? undefined : data?.figures} actions={!none && button}>
      {!data ? error && <CouldNotLoad error={error} retry={refetch} /> : none ? (
        <Empty title="Everything you're trying to sell" actions={button}>Each deal has a value, a stage and a next step, so you always know what to do about it. Add the first one to start. Its organization and contact can be added with it.</Empty>
      ) : (
        <>
        <Suspense fallback={<div className="monthly" />}><MonthlyCharts /></Suspense>
        <Table name="Deals" one="deal" rows={data.rows} columns={COLUMNS} address={(row) => `/deals/${row.id}`} actions={(row) => <RowActions name={row.name} onEdit={() => setEditing(row)} onDelete={() => setDeleting(row.id)} />} />
        </>
      )}
      {adding && <DealForm onClose={stop} />}
      {editing && <DealForm record={editing} onClose={() => setEditing(undefined)} />}
      {deleting && <DeleteDialog kind="deals" id={deleting} onClose={() => setDeleting(undefined)} />}
    </Page>
  )
}
