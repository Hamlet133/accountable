/** Q5: "today" is the browser's date, whatever the backend's clock says, just before and just after midnight. */
import type { Page } from '@playwright/test'
import { type App, expect, message, open, test, useApp } from './app'

const DUE = '2027-03-10'
const app = useApp({ empty: true, env: { TZ: 'UTC0' } })
let deal: number

test.beforeAll(async () => {
  const today = '2027-03-01'
  const { id: organization } = await app.post('organizations', { name: 'Harbor Lane' }, today)
  deal = (await app.post('deals', { name: 'Website', organization_id: organization, stage: 'Proposal', close_date: DUE, value: 100 }, today)).id
  await app.post('activities', { deal_id: deal, follow_up: 'Call them', due_on: DUE }, today)
})

const reason = (page: Page) => page.locator('.first .lead')
const closing = async (page: Page, app: App) => { await open(page, app, `/deals/${deal}`); return page.getByRole('complementary') }

// Los Angeles is behind the backend's clock, and Kiritimati is 14 hours ahead of it.
for (const [zone, before, after] of [
  ['America/Los_Angeles', '2027-03-10T23:59:00-08:00', '2027-03-11T00:01:00-08:00'],
  ['Pacific/Kiritimati', '2027-03-10T23:59:00+14:00', '2027-03-11T00:01:00+14:00'],
]) {
  test.describe(zone, () => {
    test.use({ timezoneId: zone })

    test('a minute before midnight it is due today, and the deal is not late', async ({ page }) => {
      await page.clock.setFixedTime(new Date(before))
      await open(page, app)
      await expect(page.locator('.summary')).toContainText('Wednesday, March 10')
      await expect(reason(page)).toContainText('Due today')
      await expect(await closing(page, app)).not.toContainText('late')
    })

    test('a minute after midnight it is overdue, and the deal is late', async ({ page }) => {
      await page.clock.setFixedTime(new Date(after))
      await open(page, app)
      await expect(page.locator('.summary')).toContainText('Thursday, March 11')
      await expect(reason(page)).toContainText('Overdue by 1 day')
      await expect(await closing(page, app)).toContainText('1 day late')
    })
  })
}

test.describe('left open overnight', () => {
  test.use({ timezoneId: 'Pacific/Kiritimati' })

  test('the page catches up by itself, and a win gets the new date', async ({ page }) => {
    await page.clock.install({ time: new Date('2027-03-10T23:59:00+14:00') })
    await open(page, app)
    await expect(reason(page)).toContainText('Due today')
    await page.clock.fastForward('02:00')
    await expect(reason(page)).toContainText('Overdue by 1 day')
    await expect(page.locator('.summary')).toContainText('Thursday, March 11')
    await page.clock.resume()
    await open(page, app, `/deals/${deal}`)
    await page.getByRole('button', { name: 'Change the stage of Website' }).click()
    await page.getByRole('menuitem', { name: 'Won' }).click()
    await expect(message(page)).toContainText('Won. Close date set to today.')
    expect((await app.get(`deals/${deal}`)).close_date).toBe('2027-03-11')
  })
})
