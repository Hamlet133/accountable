/** Short messages at the bottom left: what was saved, with Undo when there is one, and what to do next (W2, W3, W5). */
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { messageOf } from '../api/client'
import { useSave } from '../api/queries'
import type { Moved, Offer } from '../api/types'
import { Icon } from './Icon'
import { StepForm } from './StepForm'

type Message = { id: number; text: string; problem?: boolean; stay?: boolean; action?: { label: string; run: () => void }; deal?: number; offers?: Offer[] }
type Show = (message: Omit<Message, 'id'>) => void

const Context = createContext<{ show: Show }>({ show: () => {} })
export const useMessages = () => use(Context)

const SECONDS = { plain: 5, action: 12 }

export function Messages({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([])
  const next = useRef(1)
  const close = useCallback((id: number) => setMessages((all) => all.filter((message) => message.id !== id)), [])
  // One at a time: a new message takes the place of the last, so an old Undo is never left on screen.
  const show = useCallback<Show>((message) => setMessages([{ ...message, id: next.current++ }]), [])
  const context = useMemo(() => ({ show }), [show])
  return (
    <Context value={context}>
      {children}
      <div className="messages">
        <div role="status" aria-live="polite">
          {messages.filter((message) => !message.problem).map((message) => <One key={message.id} message={message} close={() => close(message.id)} />)}
        </div>
        <div role="alert">
          {messages.filter((message) => message.problem).map((message) => <One key={message.id} message={message} close={() => close(message.id)} />)}
        </div>
      </div>
    </Context>
  )
}

function One({ message, close }: { message: Message; close: () => void }) {
  const [held, setHeld] = useState(false)
  const offer = message.offers?.[0]
  const stays = held || message.problem || message.stay || !!offer
  useEffect(() => {
    if (stays) return
    const timer = setTimeout(close, (message.action ? SECONDS.action : SECONDS.plain) * 1000)
    return () => clearTimeout(timer)
  }, [stays, close, message.action])

  const said = (
    <>
      <p>{message.text}</p>
      {message.action && <button type="button" className="link" onClick={() => { close(); message.action!.run() }}>{message.action.label}</button>}
      <button type="button" className="iconbtn" aria-label="Close this message" onClick={close}><Icon name="close" /></button>
    </>
  )
  const hold = { onMouseEnter: () => setHeld(true), onMouseLeave: () => setHeld(false), onFocus: () => setHeld(true), onBlur: () => setHeld(false) }
  if (!offer) return <div className="message" {...hold}>{said}</div>
  return (
    <div className="message offering" {...hold}>
      <div className="said">{said}</div>
      <div className="offer">
        {offer.kind === 'next_step' ? (
          <>
            <p>{offer.text}</p>
            <StepForm on={{ deal_id: message.deal! }} what={offer.what ?? ''} due={offer.due_on ?? undefined} skip="Dismiss" onDone={close} />
          </>
        ) : (
          <MarkAll deal={message.deal!} text={offer.text} close={close} />
        )}
      </div>
    </div>
  )
}

function MarkAll({ deal, text, close }: { deal: number; text: string; close: () => void }) {
  const { save, isPending } = useSave<{ message: string }>()
  const { show } = useMessages()
  const mark = () =>
    save({ method: 'POST', address: `deals/${deal}/follow-ups/done` }, { onSuccess: ({ message }) => show({ text: message }), onError: (error) => show({ text: messageOf(error), problem: true }) })
  return (
    <>
      <p>{text}</p>
      <div className="stepform"><div className="buttons">
        <button type="button" className="btn primary" disabled={isPending} onClick={mark}>Mark done</button>
        <button type="button" className="link" onClick={close}>Leave as is</button>
      </div></div>
    </>
  )
}

/** Say what a move or a saved deal changed, with its Undo and what to do next. */
export function useMoveMessage() {
  const { show } = useMessages()
  const { save: undo } = useSave<Moved>()
  return useCallback((moved: Moved) => {
    if (!moved.message) return
    const run = () =>
      undo(
        { method: 'POST', address: `deals/${moved.id}/undo`, body: { entry_id: moved.undo } },
        { onSuccess: ({ message }) => show({ text: message! }), onError: (error) => show({ text: messageOf(error), problem: true }) },
      )
    show({ text: moved.message, deal: moved.id, offers: moved.offers, action: moved.undo ? { label: 'Undo', run } : undefined })
  }, [show, undo])
}
