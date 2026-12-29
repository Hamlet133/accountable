import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { allowForStarting, expect, freePort, STARTING, temporaryDatabase, test } from './app'
import { root, stopTree } from '../scripts/shared.mjs'

let dev: ChildProcess
let output = ''
let address = ''
let database = ''
let cache = ''

test.beforeAll(async () => {
  allowForStarting()
  const [backend, web] = [await freePort(), await freePort()]
  database = temporaryDatabase()
  cache = mkdtempSync(join(tmpdir(), 'accountable-vite-'))
  dev = spawn(process.execPath, ['scripts/dev.mjs'], {
    cwd: root,
    env: { ...process.env, ACCOUNTABLE_DB: database, ACCOUNTABLE_PORT: String(backend), ACCOUNTABLE_WEB_PORT: String(web), ACCOUNTABLE_VITE_CACHE: cache },
  })
  dev.stdout!.on('data', (data) => (output += data))
  dev.stderr!.on('data', (data) => (output += data))
  await expect.poll(() => output, { timeout: STARTING }).toContain('Accountable is running')
  address = output.match(/Open (http:\S+)/)![1]
})

test.afterAll(async () => {
  stopTree(dev)
  // Nothing is left running.
  await expect.poll(async () => { try { await fetch(address); return 'answers' } catch { return 'stopped' } }).toBe('stopped')
  for (const folder of [dirname(database), cache]) rmSync(folder, { recursive: true, force: true, maxRetries: 5 })
})

test('the one command prints an address that opens on the dashboard, with sample data', async ({ page }) => {
  await page.goto(address)
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('heading', { name: /overdue/ })).toBeVisible()
  await expect(page.locator('.item').first()).toBeVisible()
  await expect(page.locator('.ray').first()).toBeVisible()
  // And on every other screen.
  for (const section of ['Organizations', 'Contacts', 'Deals']) {
    await page.getByRole('link', { name: section }).click()
    await expect(page.locator('.tablepanel tbody tr').nth(9)).toBeAttached()
    await page.locator('.tablepanel .name').first().click()
    await expect(page.locator('.timeline > ol > li').first()).toBeVisible()
  }
  await page.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.locator('.card').nth(20)).toBeAttached()
})

test("a change to the backend's code starts the backend again", async ({ page }) => {
  // Only the time of the file's last change is set. What's in it stays as it is.
  utimesSync(join(root, 'backend', 'app', 'config.py'), new Date(), new Date())
  await expect.poll(() => output).toContain('The backend has changed, so it starts again.')
  await expect.poll(async () => { try { return (await fetch(`${address}/api/health`)).status } catch { return 0 } }, { timeout: 15_000 }).toBe(200)
  await page.goto(address)
  await expect(page.locator('.item').first()).toBeVisible()
})
