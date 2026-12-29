/** Reading and changing data through TanStack Query. Any change makes everything on screen ask again, so no part is out of date. */
import { focusManager, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useRef, useState } from 'react'
import { today } from '../lib/today'
import { call, Refused } from './client'
import type { StageInfo } from './types'

export function createQueries() {
  return new QueryClient({
    defaultOptions: {
      // The app needs no internet, so being offline is no reason to wait.
      queries: { networkMode: 'always', retry: (failures, error) => !(error instanceof Refused && error.status >= 400 && error.status < 500) && failures < 2, retryDelay: 400 },
      mutations: { networkMode: 'always' },
    },
  })
}

/** Q5: a page left open catches up when it's looked at again, or when the date changes while it's in view. */
export function keepUpToDate(queries: QueryClient): () => void {
  focusManager.setEventListener((changed) => {
    const looked = () => changed(document.visibilityState === 'visible')
    const focused = () => { void queries.invalidateQueries() }
    document.addEventListener('visibilitychange', looked)
    window.addEventListener('focus', focused)
    return () => { document.removeEventListener('visibilitychange', looked); window.removeEventListener('focus', focused) }
  })
  let day = today()
  const timer = setInterval(() => {
    if (today() !== day) { day = today(); void queries.invalidateQueries() }
  }, 15_000)
  return () => clearInterval(timer)
}

/** What's at an address of the backend. The address is the key, so the same data is never kept twice. */
export const useData = <Answer>(address: string, options: { enabled?: boolean } = {}) =>
  useQuery({ queryKey: [address], queryFn: () => call<Answer>('GET', address), ...options })

export const useStages = () => useQuery({ queryKey: ['stages'], queryFn: () => call<StageInfo[]>('GET', 'stages'), staleTime: Infinity })

type Request = { method: 'POST' | 'PUT' | 'DELETE'; address: string; body?: unknown }
type Then<Answer> = { onSuccess?: (answer: Answer) => void; onError?: (error: unknown) => void }

/** Save something, then refresh everything on screen.
 *
 * What follows a save runs when the backend has confirmed it, and before the refresh: the refresh may take away the
 * very part of the screen that asked. A second click while the first is on its way does nothing.
 */
export function useSave<Answer>() {
  const queries = useQueryClient()
  const busy = useRef(false)
  const { mutate, isPending, error, reset } = useMutation({
    mutationFn: async ({ method, address, body, then }: Request & { then: Then<Answer> }) => {
      try {
        const answer = await call<Answer>(method, address, body)
        then.onSuccess?.(answer)
        return answer
      } catch (error) {
        then.onError?.(error)
        throw error
      }
    },
    onSettled: (_answer, failed, { method, address }) => {
      busy.current = false
      // What was just deleted isn't asked for again, though it may still be on screen for a moment.
      const gone = method === 'DELETE' && !failed
      void queries.invalidateQueries({ predicate: ({ queryKey: [key] }) => !gone || (key !== address && !String(key).startsWith(`${address}/`)) })
    },
  })
  const save = useCallback((request: Request, then: Then<Answer> = {}) => {
    if (busy.current) return
    busy.current = true
    mutate({ ...request, then })
  }, [mutate])
  return { save, isPending, error, reset }
}

/** Saves that must all count, one after another: a second card can be dropped before the first is saved.
 *
 * `last` says whether nothing else is waiting, so an answer that's already out of date isn't shown.
 */
export function useSaveInTurn<Answer>() {
  const queries = useQueryClient()
  const line = useRef<Promise<void>>(Promise.resolve())
  const left = useRef(0)
  const [waiting, setWaiting] = useState(false)
  const save = useCallback((request: Request, then: { onSuccess: (answer: Answer, last: boolean) => void; onError: (error: unknown) => void }) => {
    left.current += 1
    setWaiting(true)
    line.current = line.current.then(async () => {
      try {
        const answer = await call<Answer>(request.method, request.address, request.body)
        then.onSuccess(answer, left.current === 1)
      } catch (error) {
        then.onError(error)
      }
      left.current -= 1
      if (left.current > 0) return
      setWaiting(false)
      void queries.invalidateQueries()
    })
  }, [queries])
  return { save, waiting }
}
