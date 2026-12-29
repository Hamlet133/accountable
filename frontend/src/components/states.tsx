import type { ReactNode } from 'react'
import { messageOf } from '../api/client'

/** An answer that never came. What was on screen before stays, and this shows only when there's nothing yet. */
export function CouldNotLoad({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="empty" role="alert">
      <h2>This can't be shown right now</h2>
      <p className="quiet">{messageOf(error)}</p>
      <div className="actions"><button type="button" className="btn primary" onClick={retry}>Try again</button></div>
    </div>
  )
}

/** E1: what a screen is for, and what to add first. */
export function Empty({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="empty">
      <p className="serif">{title}</p>
      <p className="quiet">{children}</p>
      {actions && <div className="actions">{actions}</div>}
    </section>
  )
}
