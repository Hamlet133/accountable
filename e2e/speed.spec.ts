/** Q2: with 500 organizations, 1,000 contacts, 500 deals and 5,000 activities, every screen opens and responds within a second.
 *  `npm test` runs this by itself at the end, so the other tests don't slow it down. */
import type { Page } from '@playwright/test'
import { column, head } from './board'
import { expect, test, useApp } from './app'

const app = useApp({ large: true })
const LIMIT = 1000
// Recording a page of a thousand rows takes time of its own, which nobody using the app waits for.
test.use({ trace: 'off' })

/** Two frames later, what's on the page has been drawn. */
const drawn = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))

test('every screen opens within a second', { tag: '@alone' }, async ({ page }) => {
  const slow: string[] = []
  for (const [path, thing, count] of [
    ['/', '.item', 100],
    ['/organizations', '.tablepanel tbody tr', 500],
    ['/contacts', '.tablepanel tbody tr', 1000],
    ['/deals', '.tablepanel tbody tr', 500],
    ['/pipeline', '.card', 500],
    ['/organizations/5', '.timeline > ol > li', 5],
    ['/contacts/5', '.timeline > ol > li', 5],
    ['/deals/5', '.timeline > ol > li', 5],
  ] as const) {
    // The best of three, as another program may take a moment of the computer's time.
    let best = Infinity
    for (let turn = 0; turn < 3; turn++) {
      await page.goto('about:blank')
      const started = Date.now()
      await page.goto(app.address + path, { waitUntil: 'commit' })
      await page.locator(thing).first().waitFor()
      await drawn(page)
      best = Math.min(best, Date.now() - started)
    }
    // A long list draws what can be seen first. The rest has to follow.
    await expect.poll(() => page.locator(thing).count(), { message: path }).toBeGreaterThanOrEqual(count)
    console.log(`${path.padEnd(18)} ${best} ms`)
    if (best > LIMIT) slow.push(`${path}: ${best} ms`)
  }
  expect(slow).toEqual([])
})

test('searching, sorting and moving a card respond within a second', { tag: '@alone' }, async ({ page }) => {
  const timed = async (what: string, step: () => Promise<unknown>) => {
    const started = Date.now()
    await step()
    await drawn(page)
    const took = Date.now() - started
    console.log(`${what.padEnd(18)} ${took} ms`)
    expect(took, what).toBeLessThan(LIMIT)
  }
  await page.goto(app.address + '/contacts')
  const rows = page.locator('.tablepanel tbody tr')
  await expect(rows).toHaveCount(1000)
  await timed('sorting', async () => { await page.getByRole('button', { name: 'Status' }).click(); await expect(rows.first()).toContainText('Lead') })
  await timed('searching', async () => { await page.getByRole('searchbox').fill('Contact 999'); await expect(rows).toHaveCount(1) })
  await page.goto(app.address + '/pipeline')
  const first = await column(page, 'New').locator('.card strong').first().innerText()
  const before = await head(page, 'Qualified').innerText()
  await page.getByRole('button', { name: `Change the stage of ${first}`, exact: true }).click()
  await timed('moving a card', async () => { await page.getByRole('menuitem', { name: 'Qualified' }).click(); await expect(head(page, 'Qualified')).not.toHaveText(before, { useInnerText: true }) })
})
