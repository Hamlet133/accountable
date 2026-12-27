/** Each test file gets a backend and a database of its own, on a free port, serving the screens built beforehand. */
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { expect, test as base, type Page } from '@playwright/test'
import { python, root, stopTree } from '../scripts/shared.mjs'

export { expect }

export const freePort = () =>
  new Promise<number>((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number }
      server.close(() => resolve(port))
    })
  })

export const temporaryDatabase = () => {
  const path = join(mkdtempSync(join(tmpdir(), 'accountable-e2e-')), 'test.db')
  if (path.startsWith(join(homedir(), 'Accountable'))) throw new Error("Tests must not use the salesperson's folder")
  return path
}

const two = (number: number) => String(number).padStart(2, '0')
/** A date some days from today, as the browser on this computer sees it. */
export const day = (offset = 0) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}
export const dayWords = (offset: number) => {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const text = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return date.getFullYear() === new Date().getFullYear() ? text : `${text}, ${date.getFullYear()}`
}

type Answer = any // eslint-disable-line @typescript-eslint/no-explicit-any

/** A busy computer can take half a minute to start a program. That isn't a fault in Accountable, so tests wait for it,
 *  on top of the time they have for themselves. */
export const STARTING = 60_000
export const allowForStarting = () => test.setTimeout(test.info().timeout + STARTING)

export class App {
  database = ''
  address = ''
  env: Record<string, string> = {}
  private backend?: ChildProcess

  async start() {
    allowForStarting()
    const port = this.address ? Number(new URL(this.address).port) : await freePort()
    this.address = `http://127.0.0.1:${port}`
    let output = ''
    this.backend = spawn(python, ['-m', 'app.main'], {
      cwd: root,
      env: { ...process.env, ...this.env, PYTHONPATH: join(root, 'backend'), ACCOUNTABLE_DB: this.database, ACCOUNTABLE_PORT: String(port) },
    })
    this.backend.stderr!.on('data', (data) => (output += data))
    const answers = async () => { try { return (await fetch(`${this.address}/api/health`)).ok } catch { return false } }
    const until = Date.now() + STARTING
    while (!(await answers())) {
      // One that has stopped will never answer, so there's no point in waiting for it.
      if (this.backend.exitCode !== null) throw new Error(`The backend stopped while starting:\n${output}`)
      if (Date.now() > until) throw new Error(`The backend didn't answer within ${STARTING / 1000} seconds.\n${output}`)
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }

  async stop() {
    const ended = new Promise((resolve) => this.backend!.once('close', resolve))
    stopTree(this.backend!)
    await ended
  }

  async restart() {
    await this.stop()
    await this.start()
  }

  async call(method: string, address: string, body?: unknown, today = day()): Promise<Answer> {
    const response = await fetch(`${this.address}/api/${address}`, {
      method, headers: { 'X-Today': today, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
    })
    const answer = await response.json()
    if (!response.ok) throw new Error(`${method} ${address}: ${JSON.stringify(answer)}`)
    return answer
  }

  get = (address: string, today?: string) => this.call('GET', address, undefined, today)
  post = (address: string, body: unknown = {}, today?: string) => this.call('POST', address, body, today)

  organization = async (name: string, fields = {}) => (await this.post('organizations', { name, ...fields })).id as number
  contact = async (name: string, fields = {}) => (await this.post('contacts', { name, ...fields })).id as number
  deal = async (name: string, organization_id: number, fields = {}) => (await this.post('deals', { name, organization_id, ...fields })).id as number
  step = async (follow_up: string, due: number, on: object) => (await this.post('activities', { follow_up, due_on: day(due), ...on })).id as number
}

/** Starts the app for a file. With `empty`, the sample data is cleared first, for tests that need known records.
 *  With `large`, it starts on a database of the size in Q2. */
export function useApp({ empty = false, large = false, env = {} }: { empty?: boolean; large?: boolean; env?: Record<string, string> } = {}): App {
  // The tests of a file build on each other's records, so one that fails stops the rest of its file.
  test.describe.configure({ mode: 'serial' })
  const app = new App()
  app.env = env
  test.beforeAll(async () => {
    // Not any earlier: a test file is loaded more than once, and each time would leave a folder behind.
    app.database = temporaryDatabase()
    if (large) execFileSync(python, [join('backend', 'tests', 'large.py'), app.database], { cwd: root, env: { ...process.env, PYTHONPATH: join(root, 'backend') } })
    await app.start()
    if (empty) await app.post('sample/clear')
  })
  test.afterAll(async () => {
    await app.stop()
    rmSync(dirname(app.database), { recursive: true, force: true, maxRetries: 5 })
  })
  return app
}

/** Every page is watched: an error in the console, or anything loaded from elsewhere, fails the test (criterion 13). */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) problems.push(message.text()) })
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('request', (request) => {
        const { protocol, hostname } = new URL(request.url())
        if (protocol.startsWith('http') && hostname !== '127.0.0.1') problems.push(`Loaded from elsewhere: ${request.url()}`)
      })
      await use(problems)
      expect(problems, 'The console should be clean, and nothing should come from the internet').toEqual([])
    },
    { auto: true },
  ],
})

/** Chrome itself writes a line when the backend refuses or fails something. A test that causes that on purpose says so. */
export function expectRefused(problems: string[], status = 422, times = 1) {
  const lines = problems.filter((problem) => problem.startsWith('Failed to load resource') && problem.includes(` ${status} `))
  expect(lines, `Expected ${times} refusals with ${status}`).toHaveLength(times)
  for (const line of lines) problems.splice(problems.indexOf(line), 1)
}

/** For a test that stops the backend: the browser says so too, in other words when it was stopped during a request. */
export function expectNotAnswering(problems: string[]) {
  expect(problems.length).toBeGreaterThan(0)
  expect(problems.filter((problem) => !/net::ERR_CONNECTION_(REFUSED|RESET)/.test(problem))).toEqual([])
  problems.length = 0
}

export const open = async (page: Page, app: App, path = '/') => {
  await page.goto(app.address + path)
  await expect(page.locator('main h1').first()).toBeVisible()
}

/** The message at the bottom left. */
export const message = (page: Page) => page.locator('.messages [role=status]')
