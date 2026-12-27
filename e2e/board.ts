/** Using the board the way a person does. */
import { expect, type Page } from '@playwright/test'

export const column = (page: Page, stage: string) => page.getByRole('region', { name: new RegExp(`^${stage} `) })
export const card = (page: Page, name: string) => page.getByRole('group', { name, exact: true })
export const cards = (page: Page, stage: string) => column(page, stage).locator('.card strong')
export const head = (page: Page, stage: string) => column(page, stage).locator('.head')

/** Takes a card with the mouse, carries it to another column or above another card, and lets go. */
export async function drag(page: Page, name: string, to: { stage: string } | { above: string }) {
  const from = (await card(page, name).boundingBox())!
  await page.mouse.move(from.x + 40, from.y + 20)
  await page.mouse.down()
  await page.mouse.move(from.x + 48, from.y + 28, { steps: 4 })
  await expect(card(page, name)).toHaveClass(/lifted/)
  if ('above' in to) {
    const target = (await card(page, to.above).boundingBox())!
    await page.mouse.move(target.x + 40, target.y + 4, { steps: 15 })
  } else {
    const target = (await column(page, to.stage).locator('.cards').boundingBox())!
    await page.mouse.move(target.x + 40, target.y + target.height - 60, { steps: 15 })
    await expect(column(page, to.stage).locator('.cards')).toHaveClass(/over/)
  }
  // The other cards make room before a person lets go.
  await page.waitForTimeout(250)
  await page.mouse.up()
  await expect(card(page, name)).not.toHaveClass(/lifted/)
}
