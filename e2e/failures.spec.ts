/** Q3 and Q4: a save that fails never looks saved, and what's typed is only ever text. (A card that goes back is in pipeline.spec.ts.) */
import { expect, expectNotAnswering, expectRefused, message, open, test, useApp } from './app'

const app = useApp({ empty: true })
const CODE = '<img src=x onerror="window.ran=1"><script>window.ran=1</script>'

test('a form that fails to save says so, keeps what was typed, and saves when tried again', async ({ page, problems }) => {
  await open(page, app, '/organizations?add')
  const form = page.getByRole('dialog')
  await page.route('**/api/organizations', (route) => (route.request().method() === 'POST' ? route.fulfill({ status: 500, json: { message: 'Something went wrong, so nothing was changed. Try again.', fields: {} } }) : route.continue()))
  await form.getByLabel('Name').fill('Harbor Lane')
  await form.getByLabel('Notes').fill('Two dentists\nand a front desk')
  await form.getByRole('button', { name: 'Add organization' }).click()
  await expect(form.getByRole('alert')).toHaveText('Something went wrong, so nothing was changed. Try again.')
  await expect(form.getByLabel('Name')).toHaveValue('Harbor Lane')
  await expect(form.getByLabel('Notes')).toHaveValue('Two dentists\nand a front desk')
  await expect(message(page)).toHaveText('')
  expectRefused(problems, 500)
  await page.unroute('**/api/organizations')
  await form.getByRole('button', { name: 'Add organization' }).click()
  await expect(message(page)).toContainText('Added Harbor Lane.')
})

test('when Accountable has stopped, a save says so and works once it runs again', async ({ page, problems }) => {
  const [organization] = (await app.get('organizations')).rows
  const deal = await app.deal('Website', organization.id, { value: 100 })
  await app.step('Call them', 0, { deal_id: deal })
  await open(page, app)
  await expect(page.locator('.first h1')).toHaveText('Call them')
  await app.stop()
  await page.getByRole('button', { name: 'Mark done', exact: true }).click()
  await expect(page.locator('.messages [role=alert]')).toContainText("Accountable isn't answering. Check that it's still running in its terminal, then try again. Nothing was saved.")
  await expect(page.getByText(/What's next/)).toHaveCount(0)
  await expect(page.locator('.first h1')).toHaveText('Call them')
  await app.start()
  await page.getByRole('button', { name: 'Mark done', exact: true }).click()
  await expect(page.getByText("Done. What's next for Website?")).toBeVisible()
  expectNotAnswering(problems)
})

test("a screen that can't load says so and can be tried again", async ({ page, problems }) => {
  await page.route('**/api/contacts', (route) => route.fulfill({ status: 500, json: { message: 'Something went wrong, so nothing was changed. Try again.', fields: {} } }))
  await open(page, app, '/contacts')
  await expect(page.getByRole('heading', { name: "This can't be shown right now" })).toBeVisible()
  expectRefused(problems, 500, 3)
  await page.unroute('**/api/contacts')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByText('The people you talk to')).toBeVisible()
})

test('text that looks like code stays text on every screen', async ({ page }) => {
  const organization = await app.organization(CODE, { website: 'javascript:alert(1)', notes: CODE, industry: CODE })
  const contact = await app.contact(CODE, { organization_id: organization, job_title: CODE })
  const deal = await app.deal(CODE, organization, { main_contact_id: contact, value: 5 })
  await app.post('activities', { deal_id: deal, description: CODE, happened_on: (await app.get('dashboard')).recent[0].day, follow_up: CODE, due_on: '2020-01-01' })
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', `/organizations/${organization}`, `/contacts/${contact}`, `/deals/${deal}`]) {
    await open(page, app, path)
    await expect(page.getByText(CODE).first(), path).toBeVisible()
  }
  await page.getByRole('button', { name: `Delete ${CODE}` }).click()
  await expect(page.getByRole('dialog')).toContainText(CODE)
  expect(await page.evaluate(() => 'ran' in window)).toBe(false)
  expect(await page.locator('main img, main script').count()).toBe(0)
})

test('only web addresses open', async ({ page }) => {
  await app.organization('With a site', { website: 'example.com/about' })
  await app.organization('With another', { website: 'http://example.com' })
  await app.organization('With a file', { website: 'file:///C:/secret.txt' })
  await open(page, app, '/organizations')
  await expect(page.locator('tbody a[href^="http"]')).toHaveText(['example.com/about', 'http://example.com'])
  await expect(page.locator('tbody')).toContainText('file:///C:/secret.txt')
  await expect(page.locator('tbody')).toContainText('javascript:alert(1)')
  for (const link of await page.locator('tbody a').all()) expect(await link.getAttribute('href')).toMatch(/^(https?:|\/)/)
})
