/** For tests: show part of the app with answers given here instead of by the backend. */
import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { createQueries } from './api/queries'
import type { NextItem } from './api/types'
import { Messages } from './components/Messages'

export type Sent = { method: string; address: string; body: unknown }

/** Answers by address, such as { 'GET dashboard': {...} }. Anything else gets an empty answer. */
export function answer(answers: Record<string, unknown> = {}) {
  const sent: Sent[] = []
  vi.stubGlobal('fetch', vi.fn(async (address: string, options: RequestInit) => {
    const request = { method: options.method!, address: address.replace('/api/', ''), body: options.body ? JSON.parse(String(options.body)) : undefined }
    sent.push(request)
    const found = answers[`${request.method} ${request.address}`] ?? {}
    return found instanceof Response ? found.clone() : new Response(JSON.stringify(found))
  }))
  return sent
}

export function show(children: ReactNode, at = '/') {
  const wrap = (inside: ReactNode) => <QueryClientProvider client={createQueries()}><Messages><MemoryRouter initialEntries={[at]}>{inside}</MemoryRouter></Messages></QueryClientProvider>
  return render(wrap(children))
}

let ids = 100
export const nextItem = (fields: Partial<NextItem> = {}): NextItem => {
  const id = ids++
  return {
    group: 'Today', title: `Task ${id}`, activity_id: id, deal_id: id, contact_id: null, contact: 'Dana Reyes', organization: 'Harbor Lane', deal: `Deal ${id}`,
    value: 1000, due_on: '2026-12-26', days: 0, reason: 'Due today', late: null, number: null, ...fields,
  }
}
