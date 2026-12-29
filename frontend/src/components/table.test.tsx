import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { money } from '../lib/format'
import { show } from '../test-tools'
import { Table, type Column } from './Table'

type Thing = { id: number; name: string; town: string | null; value: number | null }
const THINGS: Thing[] = [
  { id: 1, name: 'Birch', town: 'Oslo', value: 9000 },
  { id: 2, name: 'alder', town: null, value: 18000 },
  { id: 3, name: 'Cedar', town: 'Bergen', value: null },
  { id: 4, name: 'Dogwood 10', town: 'Årdal', value: 0 },
  { id: 5, name: 'Dogwood 9', town: '', value: 700 },
]
const COLUMNS: Column<Thing>[] = [
  { id: 'name', label: 'Name', text: (row) => row.name },
  { id: 'town', label: 'Town', text: (row) => row.town ?? '' },
  { id: 'value', label: 'Value', text: (row) => (row.value === null ? 'No value yet' : money(row.value)), sort: (row) => row.value, number: true },
]
const names = () => screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[0].textContent)
const sortBy = (label: string) => userEvent.click(within(screen.getByRole('columnheader', { name: new RegExp(label) })).getByRole('button'))

function table(more = {}) {
  return show(<Table name="Things" one="thing" rows={THINGS} columns={COLUMNS} address={(row) => `/things/${row.id}`} actions={(row) => <button>Edit {row.name}</button>} {...more} />)
}

test('starts by name, ignoring capitals, with numbers inside names in order', () => {
  table()
  expect(names()).toEqual(['alder', 'Birch', 'Cedar', 'Dogwood 9', 'Dogwood 10'])
  expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending')
})

test('a heading sorts, and sorts the other way when clicked again', async () => {
  table()
  await sortBy('Name')
  expect(names()).toEqual(['Dogwood 10', 'Dogwood 9', 'Cedar', 'Birch', 'alder'])
})

test('numbers sort as numbers, and empty cells are last both ways', async () => {
  table()
  await sortBy('Value')
  expect(names()).toEqual(['Dogwood 10', 'Dogwood 9', 'Birch', 'alder', 'Cedar'])
  await sortBy('Value')
  expect(names()).toEqual(['alder', 'Birch', 'Dogwood 9', 'Dogwood 10', 'Cedar'])
  await sortBy('Town')
  expect(names().slice(0, 3)).toEqual(['Dogwood 10', 'Cedar', 'Birch'])
  await sortBy('Town')
  expect(names().slice(0, 3)).toEqual(['Birch', 'Cedar', 'Dogwood 10'])
})

test('searching covers what the table shows, ignores capitals and filters while typing', async () => {
  table()
  const search = screen.getByRole('searchbox', { name: 'Search things' })
  await userEvent.type(search, 'oSl')
  expect(names()).toEqual(['Birch'])
  expect(screen.getByText('1 of 5 things')).toBeVisible()
  await userEvent.clear(search)
  await userEvent.type(search, '$18,0')
  expect(names()).toEqual(['alder'])
  await userEvent.clear(search)
  await userEvent.type(search, 'dog 700')
  expect(names()).toEqual(['Dogwood 9'])
})

test('a search that finds nothing says so and can be cleared', async () => {
  const onClear = vi.fn()
  table({ onClear })
  await userEvent.type(screen.getByRole('searchbox'), 'zebra')
  expect(screen.getByRole('heading', { name: 'Nothing matches "zebra"' })).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Clear the search' }))
  expect(names()).toHaveLength(5)
  expect(onClear).toHaveBeenCalled()
})
