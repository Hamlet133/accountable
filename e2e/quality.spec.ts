/** Criteria 12 and 13: contrast and names on every screen, the main tasks by keyboard alone, and fonts that come with the app.
 *  Every test in e2e/ also fails when the console shows an error or anything comes from the internet (see app.ts). */
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { card, cards } from './board'
import { expect, message, open, test, useApp } from './app'

const app = useApp()

async function check(page: Page, what: string) {
  // Movement ends first: a panel that's still fading in has less contrast.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)))
  const { violations, incomplete } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(violations.map(({ id, nodes }) => `${what}: ${id}: ${nodes.map((node) => `${node.target} ${node.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([])
  // Text in exactly the color behind it isn't a failure to axe, only something it can't judge.
  const unseen = incomplete.flatMap(({ nodes }) => nodes).filter((node) => node.any.some((reason) => reason.data?.messageKey === 'equalRatio'))
  expect(unseen.map((node) => `${what}: ${node.target} can't be seen`)).toEqual([])
}

test('every screen passes the automatic check', async ({ page }) => {
  const { rows: [deal] } = await app.get('deals')
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', `/organizations/${deal.organization.id}`, `/contacts/${deal.contact.id}`, `/deals/${deal.id}`]) {
    await open(page, app, path)
    await expect(page.locator('main a, main button').nth(3)).toBeVisible()
    await check(page, path)
  }
})

test('so do forms, questions, messages and help', async ({ page, problems }) => {
  const { rows: [deal] } = await app.get('deals')
  await open(page, app, '/deals?add')
  await page.getByRole('dialog').getByRole('button', { name: 'Add deal' }).click()
  await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible()
  problems.length = 0
  await check(page, 'a refused form')
  await open(page, app, `/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Log activity' }).click()
  await check(page, 'logging')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'History and help' }).click()
  await check(page, 'history')
  await page.getByRole('dialog').getByRole('button', { name: 'Help', exact: true }).click()
  await check(page, 'help')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: `Delete ${deal.name}` }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await check(page, 'deleting')
  await open(page, app)
  await page.getByRole('button', { name: 'Mark done', exact: true }).click()
  await expect(page.getByText(/^Done\. What's next/)).toBeVisible()
  await check(page, "what's next")
  await open(page, app, '/pipeline')
  await page.getByRole('button', { name: /^Change the stage of/ }).first().click()
  await check(page, 'the stages')
  await page.getByRole('menuitem', { name: 'Won' }).click()
  await expect(message(page)).toContainText('Won.')
  await expect(page.getByRole('button', { name: 'Dismiss' })).toBeVisible()
  await check(page, 'a win')
  const { columns } = await app.get('pipeline')
  const waiting = columns[0].cards.find((card: { next_step: unknown }) => card.next_step)
  await open(page, app, `/deals/${waiting.id}`)
  await page.getByRole('button', { name: /^Change the stage of/ }).click()
  await page.getByRole('menuitem', { name: 'Lost' }).click()
  await expect(page.getByRole('button', { name: 'Leave as is' })).toBeVisible()
  await check(page, 'a loss')
})

/** Presses Tab until something with this name has the focus, and checks that the focus can be seen on the way. */
async function tabTo(page: Page, name: string | RegExp) {
  for (let presses = 0; presses < 150; presses++) {
    await page.keyboard.press('Tab')
    const { label, seen } = await page.evaluate(() => {
      const focus = document.activeElement!
      const style = getComputedStyle(focus)
      const ringed = [focus, ...focus.querySelectorAll('*'), ...(focus.nextElementSibling ? [focus.nextElementSibling] : [])]
        .some((element) => { const its = getComputedStyle(element); return (its.outlineStyle !== 'none' && parseFloat(its.outlineWidth) >= 2) || (element instanceof SVGElement && parseFloat(its.strokeWidth) >= 3) })
      const labelled = focus.getAttribute('aria-label') ?? (focus as HTMLInputElement).labels?.[0]?.textContent ?? focus.textContent ?? ''
      return { label: labelled.trim(), seen: focus === document.body || ringed || style.outlineStyle !== 'none' }
    })
    expect(seen, `The focus should be visible on "${label}"`).toBe(true)
    if (typeof name === 'string' ? label === name : name.test(label)) return
  }
  throw new Error(`Never reached ${name} with Tab`)
}

test('the main tasks work with the keyboard alone', async ({ page }) => {
  await open(page, app)
  // The first task, right after the sections.
  await tabTo(page, 'Mark done')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'What to do next' })).toBeFocused()
  await page.keyboard.type('Keyboard step')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Keyboard step', exact: true })).toBeVisible()

  // Adding a deal.
  await open(page, app)
  await tabTo(page, 'Deals')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Add deal')
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
  await page.keyboard.type('Keyboard deal')
  await tabTo(page, 'Organization')
  await page.keyboard.type('Harbor')
  await page.keyboard.press('Enter')
  await tabTo(page, 'Value')
  await page.keyboard.type('4,500')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Keyboard deal' })).toBeVisible()

  // Finding it, and changing its stage on the board.
  await tabTo(page, 'Search deals')
  await page.keyboard.type('keyboard deal')
  await expect(page.locator('tbody .name')).toHaveText(['Keyboard deal'])
  await open(page, app, '/pipeline')
  await tabTo(page, 'Keyboard deal')
  await expect(card(page, 'Keyboard deal')).toBeFocused()
  await tabTo(page, 'Change the stage of Keyboard deal')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(cards(page, 'Qualified').first()).toHaveText('Keyboard deal')

  // Opening and closing help gives the focus back.
  await open(page, app, '/contacts')
  await tabTo(page, 'Help')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Help', exact: true })).toBeFocused()
})

test('the fonts come with the app', async ({ page }) => {
  const files: string[] = []
  page.on('response', (response) => { if (response.request().resourceType() === 'font') files.push(response.url()) })
  await open(page, app)
  for (const font of ['Instrument Sans Variable', 'JetBrains Mono Variable', 'Instrument Serif']) await expect.poll(() => page.evaluate((name) => [...document.fonts].some((face) => face.family.includes(name) && face.status === 'loaded'), font), { message: font }).toBe(true)
  // The page can have a font a moment before the test hears of its file.
  await expect.poll(() => files.length).toBeGreaterThanOrEqual(3)
  expect(files.every((file) => file.startsWith(app.address))).toBe(true)
})

test('movement stops for people who ask for that', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open(page, app, '/contacts?add')
  expect(await page.getByRole('dialog').evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
})
