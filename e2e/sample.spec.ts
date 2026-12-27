/** Criterion 5: clearing the sample data, which stays cleared, keeps what's the salesperson's own, and leaves every screen explained. */
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { expect, message, open, test, useApp } from './app'

const app = useApp()
const line = "You're using sample data."

test('the question says what goes, and cancelling changes nothing', async ({ page }) => {
  await open(page, app)
  await expect(page.getByText(line)).toBeVisible()
  const { going } = await app.get('sample')
  await page.getByRole('button', { name: 'Clear it' }).click()
  const question = page.getByRole('dialog')
  await expect(question).toContainText(`${going} sample records will go, including any you've edited. Records you added stay. A copy of everything is kept first.`)
  await expect(question.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await question.getByRole('button', { name: 'Cancel' }).click()
  expect((await app.get('sample')).going).toBe(going)
})

test('clearing keeps your own records and what they need, and a copy of everything', async ({ page }) => {
  const [harbor] = (await app.get('organizations')).rows
  const { rows: [theirs] } = await app.get('deals')
  await app.deal('My own deal', harbor.id, { value: 700 })
  // From the page of a deal that goes, which then has nothing to show.
  await open(page, app, `/deals/${theirs.id}`)
  await page.getByRole('button', { name: 'Clear it' }).click()
  await expect(page.getByRole('dialog')).toContainText(`${harbor.name} stays too, because your own records need it.`)
  await page.getByRole('button', { name: 'Clear sample data' }).click()
  await expect(message(page)).toContainText(/Cleared \d+ sample records\. A copy is in/)
  await expect(page.getByText(line)).toHaveCount(0)
  const copies = join(dirname(app.database), 'copies')
  expect(existsSync(copies) && readdirSync(copies)).toHaveLength(1)
  await expect(page).toHaveURL(`${app.address}/deals`)
  await expect(page.locator('tbody .name')).toHaveText(['My own deal'])
  await page.getByRole('link', { name: 'Organizations' }).click()
  await expect(page.locator('tbody .name')).toHaveText([harbor.name])
  await page.getByRole('link', { name: 'Contacts' }).click()
  await expect(page.getByText('The people you talk to')).toBeVisible()
})

test('it stays clear after a restart, and every empty screen says what to add first', async ({ page }) => {
  const { rows: [deal] } = await app.get('deals')
  await app.call('DELETE', `deals/${deal.id}`)
  await app.call('DELETE', `organizations/${deal.organization.id}`)
  await app.restart()
  await open(page, app)
  await expect(page.getByRole('heading', { name: 'Add your first deal' })).toBeVisible()
  await expect(page.getByText('The value that reaches each stage will show here.')).toBeVisible()
  await expect(page.getByText(line)).toHaveCount(0)
  for (const [path, words, button] of [
    ['/organizations', 'The companies you sell to', 'Add organization'],
    ['/contacts', 'The people you talk to', 'Add contact'],
    ['/deals', "Everything you're trying to sell", 'Add deal'],
    ['/pipeline', 'Every deal, by stage', 'Add deal'],
  ]) {
    await open(page, app, path)
    await expect(page.getByText(words)).toBeVisible()
    await page.getByRole('button', { name: button }).click()
    await expect(page.getByRole('dialog', { name: button })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
})

test('the first deal can be added from the empty dashboard, with everything it needs', async ({ page }) => {
  await open(page, app)
  await page.getByRole('link', { name: 'Add deal' }).click()
  const form = page.getByRole('dialog')
  await form.getByLabel('Name', { exact: true }).fill('First one')
  // With nothing to choose from, the form asks for a new organization and contact straight away.
  await form.getByLabel('New organization').fill('Cedar Yoga')
  await form.getByRole('button', { name: 'Add deal' }).click()
  await expect(page.locator('tbody .name')).toHaveText(['First one'])
  await expect(page.getByText('What you win each month will show here.')).toBeVisible()
  await page.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.locator('.first h1')).toHaveText('First one')
  await expect(page.locator('.first').getByRole('button', { name: 'Add next step' })).toBeVisible()
})
