/** Criterion 11: help on every screen, a deal's history, and nothing that opens by itself. */
import { expect, open, test, useApp } from './app'

const app = useApp()

test('every screen has its own few steps, behind a button in the same place', async ({ page }) => {
  const { rows: [deal] } = await app.get('deals')
  const seen = new Set<string>()
  const places = new Set<string>()
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', `/organizations/${deal.organization.id}`, `/contacts/${deal.contact.id}`]) {
    await open(page, app, path)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    const button = page.getByRole('button', { name: 'Help', exact: true })
    const box = (await button.boundingBox())!
    places.add(`${Math.round(box.x + box.width)}, ${Math.round(box.y)}`)
    await button.click()
    const steps = page.getByRole('dialog', { name: 'Help' }).locator('.steps li')
    expect(await steps.count(), path).toBeGreaterThanOrEqual(3)
    expect(await steps.count(), path).toBeLessThanOrEqual(5)
    seen.add(await steps.first().innerText())
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(button).toBeFocused()
  }
  expect(seen.size).toBe(7)
  expect(places.size).toBe(1)
})

test("a deal's history lists every move and what changed with it, and can't be edited", async ({ page }) => {
  const harbor = await app.organization('My own')
  const dana = await app.contact('Dana Own', { organization_id: harbor })
  const id = await app.deal('Tracked', harbor, { stage: 'Proposal', main_contact_id: dana, value: 100 })
  await app.post(`deals/${id}/move`, { stage: 'Won' })
  await open(page, app, `/deals/${id}`)
  await page.getByRole('button', { name: 'History and help' }).click()
  const panel = page.getByRole('dialog', { name: 'History and help' })
  const entries = panel.locator('.history > li')
  await expect(entries).toHaveCount(2)
  await expect(entries.first()).toContainText('Moved from Proposal to Won')
  await expect(entries.first()).toContainText(', You')
  await expect(entries.first()).toContainText('Probability: 50% to 100%, by Accountable')
  await expect(entries.first()).toContainText("Dana Own's status: Lead to Customer, by Accountable")
  await expect(entries.last()).toContainText('Added at Proposal')
  await expect(panel.locator('.history').getByRole('button')).toHaveCount(0)
  await panel.getByRole('button', { name: 'Help', exact: true }).click()
  await expect(panel.locator('.steps li').first()).toBeVisible()
})
