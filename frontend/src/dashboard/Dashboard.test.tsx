import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import type { Dashboard, NextItem } from '../api/types'
import { answer, nextItem, show } from '../test-tools'
import { Dashboard as Screen, Sections } from './Dashboard'
import { held, keyOf } from './hold'

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'] as const

const dashboard = (fields: Partial<Dashboard> = {}, drawn: NextItem[] = []): Dashboard => ({
  summary: 'Nothing is overdue or due today.', first: null, beside: [], groups: [], later: [], upcoming: null,
  sunburst: { items: drawn, total: drawn.length, largest: 1000 },
  figures: [{ label: 'Open pipeline', value: 1000, kind: 'money' }, { label: 'Expected revenue', value: 500, kind: 'money' }],
  funnel: STAGES.map((stage) => ({ stage, value: 1000, count: 1 })), recent: [], has_deals: true, has_contacts: true, ...fields,
})

test('nothing to do says so, and shows the next follow-up that comes up', () => {
  answer()
  const upcoming = nextItem({ title: 'Send a card', group: 'Later', days: 20, reason: 'Due Jan 15, 2027' })
  show(<Sections data={dashboard({ upcoming, later: [upcoming] }, [upcoming])} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Nothing to do right now')
  expect(screen.getByRole('link', { name: 'Send a card' })).toHaveAttribute('href', `/deals/${upcoming.deal_id}`)
  expect(screen.getByText(/Due Jan 15, 2027/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Mark done' })).toBeNull()
})

test('left open past midnight, the date moves on even when nothing else on the page does (Q5)', async () => {
  vi.useFakeTimers({ now: new Date(2027, 2, 10, 23, 59) })
  const recent = [{ kind: 'stage', id: 1, title: 'Added at New', day: '2027-03-10', about: { kind: 'deals', id: 1, name: 'Website', organization: null } }] as unknown as Dashboard['recent']
  answer({ 'GET dashboard': dashboard({ recent }) })
  const { container } = show(<Screen />)
  await act(() => vi.advanceTimersByTimeAsync(1000))
  expect(screen.getByText('Wednesday, March 10')).toBeVisible()
  expect(container.querySelector('.recent')).toHaveTextContent('Today')
  await act(() => vi.advanceTimersByTimeAsync(120_000))
  expect(screen.getByText('Thursday, March 11')).toBeVisible()
  expect(container.querySelector('.recent')).toHaveTextContent('Mar 10')
})

test('nothing to do and nothing planned', () => {
  answer()
  const { container } = show(<Sections data={dashboard()} />)
  expect(screen.getByText(/Every follow-up is done/)).toBeVisible()
  expect(container.querySelectorAll('.ray, .sun line')).toHaveLength(0)
  expect(container.querySelector('.disc')).not.toBeNull()
})

test('with no deal at all it says what to add first, and the charts say what they will show', () => {
  answer()
  show(<Sections data={dashboard({ has_deals: false, has_contacts: false })} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Add your first deal')
  expect(screen.getByRole('link', { name: 'Add deal' })).toBeVisible()
  expect(screen.getByText('The value that reaches each stage will show here.')).toBeVisible()
  expect(screen.getByText('Calls, emails, notes and moves will show here.')).toBeVisible()
})

test('one item stands alone, with its reason, who it is for and its buttons', () => {
  answer()
  const only = nextItem({ title: 'Send the quote', deal: 'Website', value: 18000, number: 1, late: 'Deal is 5 days past its close date' })
  show(<Sections data={dashboard({ first: only }, [only])} />)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Send the quote')
  expect(screen.getByText('Due today.')).toBeVisible()
  expect(screen.getByText('Deal is 5 days past its close date')).toBeVisible()
  expect(screen.getByText('$18,000')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Mark done' })).toBeVisible()
  expect(screen.getByRole('link', { name: /^Send the quote\. Website, Harbor Lane, \$18,000\. Due today/ })).toBeInTheDocument()
})

test('a first item without a next step offers to add one', () => {
  answer()
  show(<Sections data={dashboard({ first: nextItem({ title: 'Website', deal: 'Website', activity_id: null, due_on: null, days: null, group: 'No next step', reason: 'No next step', number: 1 }) })} />)
  expect(screen.getByRole('button', { name: 'Add next step' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Mark done' })).toBeNull()
})

test('with more than four urgent items the rest come first below, and none appears twice', () => {
  answer()
  const urgent = Array.from({ length: 6 }, (_, place) => nextItem({ title: `Urgent ${place + 1}`, number: place < 4 ? place + 1 : null }))
  const bare = nextItem({ title: 'Bare deal', activity_id: null, due_on: null, days: null, group: 'No next step', reason: 'No next step' })
  show(<Sections data={dashboard({ first: urgent[0], beside: urgent.slice(1, 4), groups: [{ name: 'Today', items: urgent.slice(4) }, { name: 'No next step', items: [bare] }] })} />)
  const below = screen.getByRole('region', { name: 'Everything else to do' })
  expect(within(below).getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['Today', 'No next step'])
  expect(within(below).getAllByRole('listitem').map((row) => row.querySelector('strong')!.textContent)).toEqual(['Urgent 5', 'Urgent 6', 'Bare deal'])
  for (const item of urgent) expect(screen.getAllByText(item.title)).toHaveLength(1)
})

test('later follow-ups stay behind one button', async () => {
  answer()
  show(<Sections data={dashboard({ first: nextItem(), later: [nextItem({ title: 'Far off' }), nextItem()] })} />)
  expect(screen.queryByText('Far off')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Show 2 later' }))
  expect(screen.getByText('Far off')).toBeVisible()
})

test('marking done asks what is next in the same place, and saves the answer', async () => {
  const first = nextItem({ title: 'Send the quote', deal: 'Website', number: 1 })
  const sent = answer({ [`POST activities/${first.activity_id}/done`]: { message: 'Marked done.' } })
  show(<Sections data={dashboard({ first, beside: [nextItem({ title: 'Second', number: 2 })] })} />)
  await userEvent.click(screen.getByRole('button', { name: 'Mark done' }))
  expect(await screen.findByText("Done. What's next for Website?")).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'What to do next' })).toHaveFocus()
  await userEvent.type(screen.getByRole('textbox', { name: 'What to do next' }), 'Call Dana{Enter}')
  await waitFor(() => expect(sent.some((request) => request.address === 'activities')).toBe(true))
  expect(sent.find((request) => request.address === 'activities')!.body).toMatchObject({ deal_id: first.deal_id, follow_up: 'Call Dana' })
  await waitFor(() => expect(screen.queryByText("Done. What's next for Website?")).toBeNull())
})

test('a failed save never looks done', async () => {
  const first = nextItem({ title: 'Send the quote', number: 1 })
  answer({ [`POST activities/${first.activity_id}/done`]: new Response('{"message":"Something went wrong, so nothing was changed."}', { status: 500 }) })
  show(<Sections data={dashboard({ first })} />)
  await userEvent.click(screen.getByRole('button', { name: 'Mark done' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('nothing was changed')
  expect(screen.queryByText(/What's next/)).toBeNull()
  expect(screen.getByRole('button', { name: 'Mark done' })).toBeVisible()
})

test('while a question is open the list keeps its order, and shows what else changed', () => {
  const [done, moved, bare, same] = [nextItem({ number: 1 }), nextItem({ number: 2 }), nextItem({ activity_id: null, days: null, group: 'No next step' }), nextItem()]
  const before = dashboard({ first: done, beside: [moved], groups: [{ name: 'No next step', items: [bare] }, { name: 'Coming up', items: [same] }] }, [done, moved, same, bare])
  const now = dashboard({ first: { ...same, number: 1 }, groups: [{ name: 'Coming up', items: [{ ...moved, reason: 'Due Dec 30', number: null }] }] })
  const list = held(before, now, new Set([keyOf(done)]))
  expect(list.first).toBe(done)
  expect(list.beside).toMatchObject([{ title: moved.title, reason: 'Due Dec 30', number: 2 }])
  expect(list.groups.map((group) => group.name)).toEqual(['Coming up'])
  expect(list.sunburst.items.map((item) => item.title)).toEqual([moved.title, same.title])
  expect(list.sunburst.total).toBe(2)
})
