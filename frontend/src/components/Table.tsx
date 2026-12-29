/** The three tables: searching, sorting with empty cells last, and opening a row (T1, T2). */
import {
  columnFilteringFeature, createFilteredRowModel, createSortedRowModel, globalFilteringFeature, rowSortingFeature, tableFeatures, useTable,
  type ColumnDef, type Row,
} from '@tanstack/react-table'
import { useDeferredValue, useMemo, useState, type MouseEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { count } from '../lib/format'
import { useAllDrawn } from '../lib/useAllDrawn'
import { Icon } from './Icon'

/** More rows than a tall window shows. The rest follow at once, and their height is kept free until then. */
const FIRST = 40
const ROW = 44

export type Column<Record> = {
  id: string
  label: string
  /** What the cell shows, as plain text. Searching looks through exactly this. */
  text: (record: Record) => string
  /** What the column sorts by, when that isn't its text. Null means the cell is empty. */
  sort?: (record: Record) => string | number | null
  show?: (record: Record) => ReactNode
  number?: boolean
  width?: number
}

type Props<Record> = {
  name: string
  one: string
  rows: Record[]
  /** Kept outside the component, or in useMemo: a new list on every render would start the table again. */
  columns: Column<Record>[]
  address: (record: Record) => string
  actions: (record: Record) => ReactNode
  filter?: ReactNode
  onClear?: () => void
}

const features = tableFeatures({
  rowSortingFeature, sortedRowModel: createSortedRowModel(),
  columnFilteringFeature, globalFilteringFeature, filteredRowModel: createFilteredRowModel(),
})
type Features = typeof features

const letters = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
const compare = (one: unknown, other: unknown) => (typeof one === 'number' && typeof other === 'number' ? one - other : letters.compare(String(one), String(other)))

export function Table<Record extends { id: number }>({ name, one, rows, columns, address, actions, filter, onClear }: Props<Record>) {
  const [search, setSearch] = useState('')
  const wanted = useDeferredValue(search.trim())
  const navigate = useNavigate()

  const definitions = useMemo<ColumnDef<Features, Record>[]>(
    () => columns.map((column) => ({
      id: column.id,
      // An empty cell is undefined to the library, which keeps those last in both directions.
      accessorFn: (record: Record) => (column.sort ? column.sort(record) : column.text(record) || null) ?? undefined,
      sortFn: (a: Row<Features, Record>, b: Row<Features, Record>, id: string) => compare(a.getValue(id), b.getValue(id)),
      sortUndefined: 'last' as const,
      sortDescFirst: false,
    })),
    [columns],
  )
  // Every word has to be somewhere in the row, whatever its column and capitals.
  const matches = useMemo(() => {
    const texts = new Map(rows.map((record) => [record.id, columns.map((column) => column.text(record)).join(' ').toLowerCase()]))
    return (row: Row<Features, Record>, _: string, value: string) => value.toLowerCase().split(/\s+/).every((word) => texts.get(row.original.id)!.includes(word))
  }, [rows, columns])

  const table = useTable({
    features,
    columns: definitions,
    data: rows,
    state: { globalFilter: wanted },
    globalFilterFn: matches,
    getColumnCanGlobalFilter: (column) => column.id === columns[0].id,
    enableSortingRemoval: false,
    initialState: { sorting: [{ id: columns[0].id, desc: false }] },
  })
  const shown = table.getRowModel().rows
  const drawn = useAllDrawn() ? shown : shown.slice(0, FIRST)

  const open = (event: MouseEvent, record: Record) => {
    // A link, a button or selected text in the row keeps its own meaning.
    if ((event.target as Element).closest('a, button') || String(window.getSelection())) return
    void navigate(address(record))
  }
  const clear = () => { setSearch(''); onClear?.() }

  return (
    <section className="tablepart" aria-label={name}>
      <div className="tabletools">
        <label className="search">
          <Icon name="search" />
          <input type="search" aria-label={`Search ${name.toLowerCase()}`} placeholder={`Search ${name.toLowerCase()}`} value={search} onChange={(event) => setSearch(event.target.value)} />
        </label>
        {filter}
        <p className="quietnote" role="status">{shown.length === rows.length ? count(rows.length, one) : `${shown.length.toLocaleString('en-US')} of ${count(rows.length, one)}`}</p>
      </div>
      {shown.length === 0 ? (
        <div className="empty nothingfound">
          <h2>{wanted ? `Nothing matches "${wanted}"` : 'Nothing matches'}</h2>
          <p className="quiet">The search looks through everything the table shows.</p>
          <div className="actions"><button type="button" className="btn white" onClick={clear}>{wanted ? 'Clear the search' : 'Show all'}</button></div>
        </div>
      ) : (
        <div className="tablepanel">
          <table aria-label={name}>
            <colgroup>{columns.map((column) => <col key={column.id} style={{ width: column.width && `${column.width}%` }} />)}<col style={{ width: 84 }} /></colgroup>
            <thead>
              <tr>
                {columns.map((column) => {
                  const sorted = table.getColumn(column.id)!.getIsSorted()
                  return (
                    <th key={column.id} scope="col" className={column.number ? 'right' : undefined} aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}>
                      <button type="button" onClick={() => table.getColumn(column.id)!.toggleSorting()}>
                        {column.label}{sorted && <Icon name={sorted === 'asc' ? 'up' : 'down'} />}
                      </button>
                    </th>
                  )
                })}
                <td />
              </tr>
            </thead>
            <tbody>
              {drawn.map(({ original: record }) => (
                <tr key={record.id} onClick={(event) => open(event, record)}>
                  {columns.map((column) => <td key={column.id} className={column.number ? 'right' : undefined} title={column.text(record)}>{column.show ? column.show(record) : column.number ? <span className="n">{column.text(record)}</span> : column.text(record)}</td>)}
                  <td><span className="rowactions">{actions(record)}</span></td>
                </tr>
              ))}
              {drawn.length < shown.length && <tr aria-hidden="true"><td colSpan={columns.length + 1} style={{ height: (shown.length - drawn.length) * ROW }} /></tr>}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
