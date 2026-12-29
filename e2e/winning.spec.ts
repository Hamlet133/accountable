/** Criterion 8: won, undone, won again, moved back the next day, and lost with something still to do. */
import { cards, drag, head } from './board'
import { day, expect, message, open, test, useApp } from './app'

const app = useApp({ empty: true })
let ids: Record<string, number>
const deal = () => app.get(`deals/${ids.website}`)
const dana = async () => (await app.get(`contacts/${ids.dana}`)).status

test.beforeAll(async () => {
  const harbor = await app.organization('Harbor Lane')
  const contact = await app.contact('Dana Reyes', { organization_id: harbor, status: 'Qualified' })
  const other = await app.deal('Other', harbor, { stage: 'Proposal', value: 500 })
  const website = await app.deal('Website', harbor, { stage: 'Proposal', value: 18_000, main_contact_id: contact, close_date: day(20), probability: 65 })
  ids = { harbor, dana: contact, website, other }
})

test('dragging to Won says what changed, and Undo puts everything back', async ({ page }) => {
  await open(page, app, '/pipeline')
  await drag(page, 'Website', { stage: 'Won' })
  await expect(message(page)).toContainText('Won. Close date set to today. Dana is now a customer.')
  await expect(message(page).getByLabel('What to do next')).toHaveValue('Agree the first step with Dana')
  await expect(head(page, 'Won')).toContainText('$18,000')
  expect(await deal()).toMatchObject({ stage: 'Won', close_date: day(0), probability: 100 })
  expect(await dana()).toBe('Customer')

  await message(page).getByRole('button', { name: 'Undo' }).click()
  await expect(message(page)).toContainText('Undone.')
  await expect(cards(page, 'Proposal')).toHaveText(['Website', 'Other'])
  expect(await deal()).toMatchObject({ stage: 'Proposal', close_date: day(20), probability: 65 })
  expect(await dana()).toBe('Qualified')
  expect((await deal()).history).toHaveLength(3)
})

test('winning again, and accepting the next step it offers', async ({ page }) => {
  await open(page, app, '/pipeline')
  await drag(page, 'Website', { stage: 'Won' })
  const offer = message(page)
  await expect(offer.getByLabel('What to do next')).toHaveValue('Agree the first step with Dana')
  await expect(offer.getByLabel('Due date')).toHaveValue(day(7))
  await offer.getByLabel('Due date').fill(day(3))
  await offer.getByRole('button', { name: 'Add next step' }).click()
  await expect(offer).toHaveText('')
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.locator('.group', { hasText: 'Coming up' })).toContainText('Agree the first step with Dana')
})

test('moved back the next day, the date and the status return and the next step stays', async ({ page }) => {
  await page.clock.setFixedTime(new Date(`${day(1)}T10:00:00`))
  await open(page, app, `/deals/${ids.website}`)
  await page.getByRole('button', { name: 'Change the stage of Website' }).click()
  await page.getByRole('menuitem', { name: 'Negotiation' }).click()
  await expect(message(page)).toContainText('Moved back to Negotiation.')
  await expect(page.getByRole('complementary')).toContainText('75%')
  expect(await deal()).toMatchObject({ stage: 'Negotiation', close_date: day(20) })
  expect(await dana()).toBe('Qualified')
  await expect(page.getByRole('region', { name: 'Next step' })).toContainText('Agree the first step with Dana')
  const { history } = await deal()
  expect(history).toHaveLength(5)
  expect(history[0].on_date).toBe(day(1))
})

test('losing a deal with something still to do offers to mark it done', async ({ page }) => {
  await open(page, app, '/pipeline')
  await drag(page, 'Website', { stage: 'Lost' })
  await expect(message(page)).toContainText('Lost. Close date set to today.')
  await message(page).getByRole('button', { name: 'Leave as is' }).click()
  expect((await deal()).next_steps).toHaveLength(1)

  await page.getByRole('button', { name: 'Change the stage of Website' }).click()
  await page.getByRole('menuitem', { name: 'Proposal' }).click()
  await expect(message(page)).toContainText('Moved back to Proposal.')
  await drag(page, 'Website', { stage: 'Lost' })
  await message(page).getByRole('button', { name: 'Mark done' }).click()
  await expect(message(page)).toContainText('Marked 1 follow-up done.')
  expect((await deal()).next_steps).toHaveLength(0)
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByText('Agree the first step with Dana')).toHaveCount(0)
})

test("a stage changed in the deal's form is the same move, and a date typed with it is kept", async ({ page }) => {
  await open(page, app, `/deals/${ids.other}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Stage').selectOption('Won')
  await expect(form.getByText('Becomes today, unless you change it')).toBeVisible()
  await form.getByLabel('Close date').fill(day(-6))
  await form.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(message(page)).toContainText('Won.')
  await expect(message(page).getByRole('button', { name: 'Undo' })).toBeVisible()
  await expect(message(page).getByLabel('What to do next')).toHaveValue('Agree the first step with Harbor Lane')
  expect(await app.get(`deals/${ids.other}`)).toMatchObject({ stage: 'Won', close_date: day(-6), probability: 100 })
})

test('an earlier sale can be added straight into Won', async ({ page }) => {
  await open(page, app, '/pipeline')
  await page.getByRole('button', { name: 'Add a deal at Won' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name', { exact: true }).fill('Last month')
  await form.getByLabel('Organization').selectOption('Harbor Lane')
  await form.getByLabel('Main contact').selectOption('Dana Reyes')
  await form.getByLabel('Value').fill('2500')
  await form.getByLabel('Close date').fill(day(-30))
  await expect(form.getByLabel('Probability')).toBeDisabled()
  await form.getByRole('button', { name: 'Add deal' }).click()
  await expect(message(page)).toContainText(/^Added Last month\. Won\. Close date set to .*\. Dana is now a customer\./)
  // Too long ago to suggest a first step (W6).
  await expect(message(page).getByRole('button', { name: 'Add next step' })).toHaveCount(0)
  await expect(cards(page, 'Won')).toHaveText(['Last month', 'Other'])
})
