/** Criterion 7: cards really dragged, with the mouse and with the keyboard, and figures that follow. */
import { card, cards, column, drag, head } from './board'
import { day, expect, expectRefused, message, open, test, useApp } from './app'

const app = useApp({ empty: true })
let ids: Record<string, number>

test.beforeAll(async () => {
  const harbor = await app.organization('Harbor Lane')
  // Each new deal goes to the top of its column, so they're added from the bottom up.
  ids = {}
  for (const [name, value, stage, fields] of [
    ['Third', 3000, 'New', {}], ['Second', 2000, 'New', {}], ['First', 1000, 'New', { close_date: day(-4) }], ['Quote', 10_000, 'Proposal', {}], ['Talks', 20_000, 'Negotiation', {}],
  ] as const) ids[name] = await app.deal(name, harbor, { value, stage, ...fields })
  await app.step('Call them', 1, { deal_id: ids.Second })
})

test('six columns fit at 1280 wide, each with its figures', async ({ page }) => {
  await open(page, app, '/pipeline')
  await expect(page.locator('.col h2')).toHaveText(['New 3', 'Qualified 0', 'Proposal 1', 'Negotiation 1', 'Won 0', 'Lost 0'])
  for (const one of await page.locator('.col').all()) await expect(one).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.documentElement.scrollHeight <= window.innerHeight)).toBe(true)
  await expect(head(page, 'New')).toContainText('$6,000Expected $600')
  await expect(head(page, 'Proposal')).toContainText('$10,000Expected $5,000')
  await expect(head(page, 'Won')).not.toContainText('Expected')
  await expect(page.locator('.pagehead')).toContainText('Open pipeline$36,000Expected revenue$20,600')
  // Late, and without a next step (T6, P2).
  await expect(card(page, 'First')).toContainText('4 days late')
  await expect(card(page, 'First')).toContainText('No next step')
  await expect(card(page, 'Second')).not.toContainText('No next step')
  await expect(card(page, 'Second')).toContainText('Harbor Lane$2,000')
})

test('dragging to another column changes the stage, and the figures follow', async ({ page }) => {
  await open(page, app, '/pipeline')
  await drag(page, 'Second', { stage: 'Proposal' })
  await expect(cards(page, 'Proposal')).toHaveText(['Quote', 'Second'])
  await expect(cards(page, 'New')).toHaveText(['First', 'Third'])
  await expect(head(page, 'Proposal')).toContainText('$12,000Expected $6,000')
  await expect(head(page, 'New')).toContainText('$4,000Expected $400')
  await expect(page.locator('.pagehead')).toContainText('$21,400')
  await page.reload()
  await expect(cards(page, 'Proposal')).toHaveText(['Quote', 'Second'])
  expect(await app.get(`deals/${ids.Second}`)).toMatchObject({ stage: 'Proposal', probability: 50 })
  // An empty column takes a card too.
  await drag(page, 'Third', { stage: 'Qualified' })
  await expect(cards(page, 'Qualified')).toHaveText(['Third'])
})

test('dragging inside a column changes the place, and the card stays there', async ({ page }) => {
  await open(page, app, '/pipeline')
  await drag(page, 'Second', { above: 'Quote' })
  await expect(cards(page, 'Proposal')).toHaveText(['Second', 'Quote'])
  await expect.poll(async () => (await app.get('pipeline')).columns[2].cards.map((one: { name: string }) => one.name)).toEqual(['Second', 'Quote'])
  await page.reload()
  await expect(cards(page, 'Proposal')).toHaveText(['Second', 'Quote'])
  // Nothing about the deal has changed, so its history hasn't either.
  expect((await app.get(`deals/${ids.Second}`)).history).toHaveLength(2)
})

test('the keyboard does the same', async ({ page }) => {
  await open(page, app, '/pipeline')
  await card(page, 'First').focus()
  await page.keyboard.press('Space')
  await expect(card(page, 'First')).toHaveClass(/lifted/)
  await page.keyboard.press('ArrowRight')
  await expect(column(page, 'Qualified').locator('.cards')).toHaveClass(/over/)
  await page.waitForTimeout(250)
  await page.keyboard.press('Space')
  await expect(cards(page, 'Qualified')).toHaveText([/First|Third/, /First|Third/])
  await expect(head(page, 'Qualified')).toContainText('$4,000')
  await expect(card(page, 'First')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(card(page, 'First')).toHaveClass(/lifted/)
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  await expect(cards(page, 'Qualified')).toHaveCount(2)
  await expect(card(page, 'First')).not.toHaveClass(/lifted/)
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(`${app.address}/deals/${ids.First}`)
})

test("the stage changes without dragging, from a card and from the deal's page", async ({ page }) => {
  await open(page, app, '/pipeline')
  await page.getByRole('button', { name: 'Change the stage of Quote' }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('menuitem', { name: 'Negotiation' })).toBeFocused()
  await page.keyboard.press('Enter')
  // To the top of its new column (P6), and the keyboard goes with it.
  await expect(card(page, 'Quote')).toBeFocused()
  await expect(cards(page, 'Negotiation')).toHaveText(['Quote', 'Talks'])
  await expect(message(page)).toContainText('Moved to Negotiation.')
  await card(page, 'Quote').click()
  await expect(page).toHaveURL(`${app.address}/deals/${ids.Quote}`)
  await page.getByRole('button', { name: 'Change the stage of Quote' }).click()
  await page.getByRole('menuitem', { name: 'Proposal' }).click()
  await expect(page.locator('.stageline')).toContainText('Proposal')
  await expect(page.getByRole('complementary')).toContainText('50%')
})

test('a deal can be added at any stage, and goes to the top', async ({ page }) => {
  await open(page, app, '/pipeline')
  await page.getByRole('button', { name: 'Add a deal at Negotiation' }).click()
  const form = page.getByRole('dialog')
  await expect(form.getByLabel('Stage')).toHaveValue('Negotiation')
  await form.getByLabel('Name', { exact: true }).fill('Newest')
  await form.getByLabel('Organization').selectOption('Harbor Lane')
  await form.getByLabel('Value').fill('4000')
  await form.getByRole('button', { name: 'Add deal' }).click()
  await expect(cards(page, 'Negotiation')).toHaveText(['Newest', 'Talks'])
  await expect(head(page, 'Negotiation')).toContainText('$24,000Expected $18,000')
})

test('a long column scrolls by itself', async ({ page }) => {
  const harbor = (await app.get('organizations')).rows[0].id
  for (let number = 1; number <= 12; number++) await app.deal(`Lost ${number}`, harbor, { stage: 'Lost', close_date: day(-number) })
  await open(page, app, '/pipeline')
  const list = column(page, 'Lost').locator('.cards')
  expect(await list.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true)
  await card(page, 'Lost 1').scrollIntoViewIfNeeded()
  await expect(card(page, 'Lost 1')).toBeInViewport()
  await expect(head(page, 'New')).toBeInViewport()
})

test('a move that fails to save puts the card back and says so', async ({ page, problems }) => {
  await open(page, app, '/pipeline')
  await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, json: { message: 'Something went wrong, so nothing was changed. Try again.', fields: {} } }))
  await drag(page, 'Newest', { stage: 'Qualified' })
  await expect(page.locator('.messages [role=alert]')).toContainText('nothing was changed')
  await expect(cards(page, 'Negotiation')).toHaveText(['Newest', 'Talks'])
  await expect(cards(page, 'Qualified')).toHaveCount(2)
  expectRefused(problems, 500)
  await page.unroute('**/api/deals/*/move')
  await drag(page, 'Newest', { stage: 'Qualified' })
  await expect(cards(page, 'Qualified')).toHaveCount(3)
})

test('two cards dropped quickly are both saved', async ({ page }) => {
  await open(page, app, '/pipeline')
  await page.route('**/api/deals/*/move', async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue() })
  for (const name of ['Newest', 'First']) {
    await page.getByRole('button', { name: `Change the stage of ${name}` }).click()
    await page.getByRole('menuitem', { name: 'Proposal' }).click()
  }
  await expect(cards(page, 'Proposal')).toHaveText([/First/, /Newest/, /Quote/, /Second/])
  await expect.poll(async () => (await app.get('pipeline')).columns[2].count).toBe(4)
  await expect(head(page, 'Proposal')).toContainText('Proposal 4')
})
