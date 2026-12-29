/** Criteria 3 and 10: the list is complete and in order, and everything in it works. */
import type { Page } from '@playwright/test'
import { day, dayWords, expect, expectRefused, message, open, test, useApp } from './app'

const app = useApp({ empty: true })

const first = (page: Page) => page.locator('.first h1')
const titles = (page: Page) => page.locator('.item strong').allTextContents()
const group = (page: Page, name: string) => page.locator('.group', { has: page.getByRole('heading', { name, exact: true }) })
let ids: Record<string, number>

test.beforeAll(async () => {
  const harbor = await app.organization('Harbor Lane')
  const dana = await app.contact('Dana Reyes', { organization_id: harbor })
  const make = (name: string, value: number, fields = {}) => app.deal(name, harbor, { value, main_contact_id: dana, stage: 'Proposal', ...fields })
  ids = { large: await make('Large', 40_000), small: await make('Small', 10_000, { close_date: day(-5) }), bare: await make('Bare', 20_000), tiny: await make('Tiny', 500), dana }
  await app.step('Old thing', -3, { deal_id: ids.small })
  await app.step('Large today', 0, { deal_id: ids.large })
  await app.step('Small today', 0, { deal_id: ids.small })
  await app.step('Thank Dana', 0, { contact_id: dana })
  await app.step('In a week', 7, { deal_id: ids.large })
  await app.step('In eight days', 8, { deal_id: ids.large })
  await app.step('In two months', 60, { contact_id: dana })
})

test('the list is in order, says why, and every follow-up can be reached', async ({ page }) => {
  await open(page, app)
  await expect(page.locator('main h1').first()).toHaveText('One thing is overdue, and three are due today.')
  await expect(first(page)).toHaveText('Old thing')
  await expect(page.locator('.first')).toContainText('Overdue by 3 daysDeal is 5 days past its close date')
  await expect(page.locator('.first')).toContainText('Dana Reyes at Harbor Lane')
  await expect(page.locator('.nowlist strong')).toHaveText(['Large today', 'Small today', 'Thank Dana'])
  await expect(page.locator('.nowlist .item').nth(1)).toContainText('Due today.Deal is 5 days past its close date')
  await expect(group(page, 'No next step').locator('strong')).toHaveText(['Bare', 'Tiny'])
  await expect(group(page, 'Coming up').locator('strong')).toHaveText(['In a week'])
  await expect(page.getByText('In eight days')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show 2 later' }).click()
  await expect(group(page, 'Later').locator('strong')).toHaveText(['In eight days', 'In two months'])
})

test('the sunburst and the list agree', async ({ page }) => {
  await open(page, app)
  await page.getByRole('button', { name: 'Show 2 later' }).click()
  const listed = [await first(page).textContent(), ...(await titles(page))]
  const drawn = await page.locator('.ray').evaluateAll((rays) => rays.map((ray) => ray.getAttribute('aria-label')!))
  expect(drawn).toHaveLength(listed.length)
  for (const title of listed) expect(drawn.filter((label) => label.startsWith(`${title}.`) || label.startsWith(`${title},`))).toHaveLength(1)
  // Numbered like the list beside it, with overdue in its own color and no line for deals without a next step.
  await expect(page.locator('.ray text')).toHaveText(['1', '2', '3', '4'])
  await expect(page.locator('.ray.over')).toHaveCount(1)
  await expect(page.locator('.ray.none')).toHaveCount(2)
  await expect(page.locator('.sun line')).toHaveCount(listed.length - 2)

  // The length of a line follows its days, and the area of a dot its deal's value.
  const measure = (label: string) =>
    page.locator(`.ray[aria-label^="${label}"] .dot`).evaluate((dot) => ({ length: Math.hypot(+dot.getAttribute('cx')!, +dot.getAttribute('cy')!), radius: +dot.getAttribute('r')! }))
  const [today, week, old] = [await measure('Large today'), await measure('In a week'), await measure('Old thing')]
  const sun = Number(await page.locator('.disc').getAttribute('r'))
  expect(today.length).toBeCloseTo(sun, 1)
  expect((sun - old.length) / 3).toBeCloseTo((week.length - sun) / 7, 1)
  expect(today.radius ** 2 / old.radius ** 2).toBeCloseTo(4, 1)

  await page.locator('.ray[aria-label^="Large today"]').hover()
  await expect(page.locator('.tip')).toContainText('Large, Harbor Lane, $40,000')
  await page.locator('.ray[aria-label^="Large today"]').click()
  await expect(page).toHaveURL(`${app.address}/deals/${ids.large}`)
})

test('the first four items show at 1280 by 720 without scrolling', async ({ page }) => {
  await open(page, app)
  await expect(first(page)).toBeInViewport({ ratio: 1 })
  const rows = page.locator('.nowlist .item')
  await expect(rows).toHaveCount(3)
  for (const row of await rows.all()) await expect(row).toBeInViewport({ ratio: 1 })
})

test('marking done asks what is next in the same place, and the answer joins the list', async ({ page }) => {
  await open(page, app)
  await page.getByRole('button', { name: 'Mark done', exact: true }).click()
  await expect(page.getByText("Done. What's next for Small?")).toBeVisible()
  await expect(message(page)).toContainText('Marked done.')
  // The list has been refreshed, and the question still holds its place.
  await expect(page.locator('main h1').first()).toHaveText('Three things are due today, and nothing is overdue.')
  await expect(first(page)).toHaveText('Old thing')
  await page.getByRole('textbox', { name: 'What to do next' }).fill('Write to Dana')
  await page.getByLabel('Due date').fill(day(2))
  await page.getByRole('button', { name: 'Add next step', exact: true }).click()
  await expect(first(page)).toHaveText('Large today')
  await expect(group(page, 'Coming up').locator('strong')).toHaveText(['Write to Dana', 'In a week'])
  await page.reload()
  await expect(first(page)).toHaveText('Large today')
})

test('skipping takes one click, and the deal then has no next step', async ({ page }) => {
  await app.step('Only step', -1, { deal_id: ids.tiny })
  await open(page, app)
  await expect(first(page)).toHaveText('Only step')
  await page.getByRole('button', { name: 'Mark done', exact: true }).click()
  await page.getByRole('button', { name: 'Skip' }).click()
  await expect(first(page)).toHaveText('Large today')
  await expect(group(page, 'No next step').locator('strong')).toHaveText(['Bare', 'Tiny'])
})

test('marked done by mistake', async ({ page }) => {
  await open(page, app)
  await page.getByRole('button', { name: 'Mark done: Thank Dana' }).click()
  await message(page).getByRole('button', { name: 'Mark not done' }).click()
  await expect(message(page)).toContainText('Marked not done.')
  await expect(page.getByRole('button', { name: 'Mark done: Thank Dana' })).toBeVisible()
})

test('a new date moves it', async ({ page }) => {
  await open(page, app)
  await page.getByRole('button', { name: 'Change date', exact: true }).click()
  await page.getByLabel('New date').fill(day(3))
  await page.locator('.first').getByRole('button', { name: 'Change date' }).click()
  await expect(message(page)).toContainText(`Date changed to ${dayWords(3)}.`)
  await expect(first(page)).toHaveText('Small today')
  await expect(group(page, 'Coming up').locator('strong')).toHaveText(['Write to Dana', 'Large today', 'In a week'])
  await page.getByRole('button', { name: 'Change date: Large today' }).click()
  await page.getByRole('button', { name: 'Tomorrow' }).click()
  await expect(group(page, 'Coming up').locator('.item').first()).toContainText('Due tomorrow')
})

test('a deal without a next step gets one from the list', async ({ page, problems }) => {
  await open(page, app)
  await page.getByRole('button', { name: 'Add next step: Bare' }).click()
  await page.getByRole('button', { name: 'Add next step', exact: true }).click()
  await expect(page.getByText('Say what to do by that day.')).toBeVisible()
  expectRefused(problems)
  await page.getByRole('textbox', { name: 'What to do next' }).fill('Call them')
  await page.getByLabel('Due date').fill(day(0))
  await page.getByRole('button', { name: 'Add next step', exact: true }).click()
  await expect(group(page, 'No next step').locator('strong')).toHaveText(['Tiny'])
  // Due today, on a deal worth more than the others that are.
  await expect(first(page)).toHaveText('Call them')
})

test('an item opens its deal or its contact', async ({ page }) => {
  await open(page, app)
  await page.getByRole('link', { name: 'Thank Dana', exact: true }).click()
  await expect(page).toHaveURL(`${app.address}/contacts/${ids.dana}`)
})

test('the whole list works with the keyboard alone', async ({ page }) => {
  await open(page, app)
  await page.getByRole('link', { name: 'Call them', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Mark done', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'What to do next' })).toBeFocused()
  await page.keyboard.type('Call again')
  await page.keyboard.press('Enter')
  await expect(first(page)).toHaveText('Small today')
  await expect(page.locator('#first')).toBeFocused()
  await expect(page.locator('.item', { hasText: 'Call again' })).toBeVisible()
})

test('with nothing to do, it says so and shows what comes next', async ({ page }) => {
  const { sunburst } = await app.get('dashboard')
  for (const item of sunburst.items) {
    if (item.activity_id === null) await app.step('Much later', 40, { deal_id: item.deal_id })
    else if (item.days <= 7) await app.post(`activities/${item.activity_id}/date`, { due_on: day(30) })
  }
  await open(page, app)
  await expect(first(page)).toHaveText('Nothing to do right now')
  await expect(page.locator('.first')).toContainText('Next is In eight days')
})
