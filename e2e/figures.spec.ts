/** Criterion 10: the figures are right for known records, and agree with each other wherever they show. */
import type { Page } from '@playwright/test'
import { day, expect, open, test, useApp } from './app'

const app = useApp({ empty: true })

/** The last day of the month so many months ago. */
const monthsBack = (months: number) => {
  const now = new Date()
  const last = new Date(Date.UTC(now.getFullYear(), now.getMonth() - months + 1, 0))
  return last.toISOString().slice(0, 10)
}

test.beforeAll(async () => {
  const harbor = await app.organization('Harbor Lane')
  // Open: 10,001 at 10%, 20,000 at 50% and 5,000 at 33%, set by hand. Expected: 1,000.10 + 10,000 + 1,650 = 12,650.
  await app.deal('First', harbor, { value: 10_001, stage: 'New' })
  await app.deal('Second', harbor, { value: 20_000, stage: 'Proposal' })
  await app.deal('Third', harbor, { value: 5_000, stage: 'Qualified', probability: 33 })
  await app.deal('No value', harbor, { stage: 'Negotiation' })
  await app.deal('Won', harbor, { value: 7_000, stage: 'Won', close_date: day(0) })
  const lost = await app.deal('Lost', harbor, { value: 3_000, stage: 'Negotiation' })
  await app.post(`deals/${lost}/move`, { stage: 'Lost' })
  // Earlier wins, so the months have something to show. The last day of a month before never falls in another one.
  for (const [back, value] of [[1, 4_000], [1, 6_000], [11, 1_234], [12, 99_999]]) await app.deal(`Won ${back} back, ${value}`, harbor, { value, stage: 'Won', close_date: monthsBack(back) })
})

const figure = (page: Page, label: string) => page.locator('.fig', { hasText: label }).locator('.n')

test('the dashboard shows the two figures and the funnel', async ({ page }) => {
  await open(page, app)
  await expect(figure(page, 'Open pipeline')).toHaveText('$35,001')
  await expect(figure(page, 'Expected revenue')).toHaveText('$12,650')
  const funnel = page.locator('.funnel li')
  await expect(funnel).toHaveText([/New.*\$156,234/, /Qualified.*\$146,233/, /Proposal.*\$141,233/, /Negotiation.*\$121,233/, /Won.*\$118,233/])
  const widths = await funnel.locator('i').evaluateAll((bars) => bars.map((bar) => bar.getBoundingClientRect().width))
  expect(widths[1] / widths[0]).toBeCloseTo(146233 / 156234, 2)
  expect(widths[4] / widths[0]).toBeCloseTo(118233 / 156234, 2)
})

test('the dashboard, the board and the Deals page agree', async ({ page }) => {
  for (const path of ['/pipeline', '/deals']) {
    await open(page, app, path)
    await expect(page.locator('.pagehead')).toContainText('Open pipeline$35,001Expected revenue$12,650')
  }
  await open(page, app, '/pipeline')
  const heads = page.locator('.col .head')
  // Each column is rounded by itself (G9): 1,000.10 and 1,650 and 10,000.
  await expect(heads).toContainText(['$10,001Expected $1,000', '$5,000Expected $1,650', '$20,000Expected $10,000', '$0Expected $0', '$118,233', '$3,000'])
})

const CHART = '.monthly > section'

test('the monthly charts show the last 12 months by close date, and searching leaves them alone', async ({ page }) => {
  await open(page, app, '/deals')
  await expect(page.locator(CHART).first()).toContainText(/\$7,000 in \w{3} so far/)
  await expect(page.locator(CHART).last()).toContainText(/1 in \w{3} so far/)
  await expect(page.locator(CHART).first().locator('.monthname')).toHaveCount(12)
  await expect(page.locator(CHART).first().locator('.monthname').last()).toContainText('so far')
  await page.getByRole('searchbox').fill('Third')
  await expect(page.locator('tbody .name')).toHaveText(['Third'])
  await expect(page.locator(CHART).first()).toContainText('$7,000')

  await page.getByRole('button', { name: 'Show as a table' }).click()
  const table = page.locator('.astable tbody tr')
  const months = ['$1,234', ...Array(9).fill('$0'), '$10,000', '$7,000']
  await expect(table.first().getByRole('cell')).toHaveText(months)
  await expect(table.last().getByRole('cell')).toHaveText(['1', ...Array(9).fill('0'), '2', '1'])
  await page.getByRole('button', { name: 'Show as charts' }).click()
  await expect(page.locator('.recharts-bar-rectangle path')).toHaveCount(3)
})

test('pointing at a month, or reaching it with the keyboard, shows the exact figure', async ({ page }) => {
  await open(page, app, '/deals')
  const bars = page.locator('.recharts-bar-rectangle path')
  await bars.nth(1).hover()
  await expect(page.locator('.charttip:visible')).toContainText('2 deals')
  const line = page.locator(CHART).first().getByRole('application')
  await line.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator(CHART).first().locator('.charttip')).toContainText('$1,234')
})

test('five rows of the table show at 1280 by 720', async ({ page }) => {
  await open(page, app, '/deals')
  await expect(page.locator('.recharts-surface').first()).toBeVisible()
  const heights = await page.locator('.monthly').evaluate((element) => element.getBoundingClientRect().height)
  expect(heights).toBeLessThanOrEqual(150)
  for (let row = 0; row < 5; row++) await expect(page.locator('.tablepanel tbody tr').nth(row)).toBeInViewport({ ratio: 1 })
})
