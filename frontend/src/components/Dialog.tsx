import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './Icon'

type Props = { title: string; onClose: () => void; className: 'panelside' | 'window'; children: ReactNode; describedBy?: string }

/** The browser's own dialog: it keeps the focus inside, closes with Escape and gives the focus back. */
export function Dialog({ title, onClose, className, children, describedBy }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current!
    const before = document.activeElement as HTMLElement | null
    if (!element.open) element.showModal()
    element.querySelector<HTMLElement>('[data-first]')?.focus()
    return () => { element.close(); before?.focus?.() }
  }, [])
  return (
    <dialog ref={dialog} className={className} aria-label={title} aria-describedby={describedBy} onCancel={(event) => { event.preventDefault(); onClose() }}>
      {children}
    </dialog>
  )
}

/** A form or some help, at the side, so the page behind stays in view. */
export function SidePanel({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog title={title} onClose={onClose} className="panelside">
      <div className="panelhead">
        <h2>{title}</h2>
        <button type="button" className="iconbtn" aria-label="Close" title="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      {children}
    </Dialog>
  )
}
