import { afterEach, expect, test, vi } from 'vitest'
import { call, messageOf, Refused } from './client'

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

const answering = (status: number, body: string) => {
  const fetching = vi.fn(async (_address: string, _options: RequestInit) => new Response(body, { status }))
  vi.stubGlobal('fetch', fetching)
  return fetching
}

test("sends today's date with every request, as it is on the salesperson's clock", async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 31, 23, 59) })
  const fetching = answering(200, '{"id":1}')
  await call('GET', 'dashboard')
  expect(fetching.mock.calls[0][0]).toBe('/api/dashboard')
  expect(fetching.mock.calls[0][1].headers).toMatchObject({ 'X-Today': '2026-12-31' })
  vi.setSystemTime(new Date(2027, 0, 1, 0, 1))
  expect(await call('POST', 'deals', { name: 'A' })).toEqual({ id: 1 })
  expect(fetching.mock.calls[1][1]).toMatchObject({ method: 'POST', body: '{"name":"A"}', headers: { 'X-Today': '2027-01-01' } })
})

test("a refusal carries the backend's words and the fields they're about", async () => {
  answering(422, '{"message":"Give it a name.","fields":{"name":"Give it a name."}}')
  const error = await call('POST', 'deals', {}).catch((error: Refused) => error)
  expect(error).toBeInstanceOf(Refused)
  expect(error).toMatchObject({ message: 'Give it a name.', fields: { name: 'Give it a name.' }, status: 422 })
})

test('no answer, or one that makes no sense, becomes a message that says nothing was saved', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch') }))
  await expect(call('POST', 'deals', {})).rejects.toThrow("isn't answering. Check that it's still running in its terminal, then try again. Nothing was saved.")
  answering(502, '<html>Bad gateway</html>')
  await expect(call('GET', 'deals')).rejects.toThrow(/then try again\.$/)
  answering(200, '<html>Something else</html>')
  await expect(call('PUT', 'deals/1', {})).rejects.toThrow('Nothing was saved.')
})

test("an error that isn't a refusal still reads as a sentence", () => {
  expect(messageOf(new TypeError('x is undefined'))).toBe('Something went wrong. Refresh the page, then try again.')
})
