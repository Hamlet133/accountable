/** What to do and by when: adding a next step wherever one is asked for or offered (N5, N7, W2). */
import { useEffect, useId, useRef, useState } from 'react'
import { messageOf, Refused } from '../api/client'
import { useSave } from '../api/queries'
import type { Saved } from '../api/types'
import { inDays } from '../lib/today'

type Props = {
  on: { deal_id: number } | { contact_id: number }
  what?: string
  due?: string
  skip: string
  focus?: boolean
  onDone: (added: boolean) => void
}

export function StepForm({ on, what: first = '', due: firstDue = inDays(7), skip, focus, onDone }: Props) {
  const [what, setWhat] = useState(first)
  const [due, setDue] = useState(firstDue)
  const { save, isPending, error } = useSave<Saved>()
  const input = useRef<HTMLInputElement>(null)
  const problem = useId()
  const fields = error instanceof Refused ? error.fields : {}
  useEffect(() => { if (focus) input.current!.focus() }, [focus])

  return (
    <form
      className="stepform"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        save({ method: 'POST', address: 'activities', body: { ...on, follow_up: what, due_on: due } }, { onSuccess: () => onDone(true) })
      }}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onDone(false) } }}
    >
      <input ref={input} aria-label="What to do next" placeholder="Such as: Send the revised quote" value={what} maxLength={300} aria-invalid={'follow_up' in fields} aria-describedby={error ? problem : undefined} onChange={(event) => setWhat(event.target.value)} />
      <input type="date" aria-label="Due date" value={due} aria-invalid={'due_on' in fields} onChange={(event) => setDue(event.target.value)} />
      {error && <p className="problem" id={problem} role="alert">{messageOf(error)}</p>}
      <div className="buttons">
        <button type="submit" className="btn primary" disabled={isPending}>Add next step</button>
        <button type="button" className="link" onClick={() => onDone(false)}>{skip}</button>
      </div>
    </form>
  )
}

/** A new date for a follow-up that's already there. */
export function DateForm({ activity, due, onDone }: { activity: number; due: string; onDone: (message?: string) => void }) {
  const [date, setDate] = useState(due)
  const { save, isPending, error } = useSave<{ message: string }>()
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => { input.current!.focus() }, [])
  const change = (to: string) => save({ method: 'POST', address: `activities/${activity}/date`, body: { due_on: to } }, { onSuccess: ({ message }) => onDone(message) })
  return (
    <form
      className="dateform"
      noValidate
      onSubmit={(event) => { event.preventDefault(); change(date) }}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onDone() } }}
    >
      <input ref={input} type="date" aria-label="New date" value={date} aria-invalid={!!error} onChange={(event) => setDate(event.target.value)} />
      <button type="submit" className="btn primary" disabled={isPending}>Change date</button>
      <button type="button" className="btn white" disabled={isPending} onClick={() => change(inDays(1))}>Tomorrow</button>
      <button type="button" className="btn white" disabled={isPending} onClick={() => change(inDays(7))}>In a week</button>
      <button type="button" className="link" onClick={() => onDone()}>Cancel</button>
      {error && <p className="problem" role="alert">{messageOf(error)}</p>}
    </form>
  )
}
