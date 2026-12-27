import { messageOf } from '../api/client'
import { useSave } from '../api/queries'
import type { Done } from '../api/types'
import { useMessages } from './Messages'

/** Marking a follow-up done, and not done again (A4). The same wherever one is shown. */
export function useFollowUp() {
  const { save: done } = useSave<Done>()
  const { save: again } = useSave<{ message: string }>()
  const { show } = useMessages()
  const onError = (error: unknown) => show({ text: messageOf(error), problem: true })
  const markNotDone = (id: number) =>
    again({ method: 'POST', address: `activities/${id}/not-done` }, { onSuccess: ({ message }) => show({ text: message }), onError })
  const markDone = (id: number, then: { onDone: () => void; onNotDone: () => void }) =>
    done({ method: 'POST', address: `activities/${id}/done` }, {
      onSuccess: ({ message }) => { then.onDone(); show({ text: message, action: { label: 'Mark not done', run: () => { then.onNotDone(); markNotDone(id) } } }) },
      onError,
    })
  return { markDone, markNotDone }
}
