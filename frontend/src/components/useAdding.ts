import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

/** Whether the form for a new record is open. It's part of the address, so other screens can link straight to it. */
export function useAdding() {
  const [params, setParams] = useSearchParams()
  const set = useCallback((open: boolean) => setParams((now) => { if (open) now.set('add', ''); else now.delete('add'); return now }, { replace: true, preventScrollReset: true }), [setParams])
  return { adding: params.has('add'), add: useCallback(() => set(true), [set]), stop: useCallback(() => set(false), [set]) }
}
