/** Changing a deal's stage without dragging, from its card and from its page (P6). */
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useStages } from '../api/queries'
import type { Stage } from '../api/types'
import { StageName } from './labels'

type Props = { name: string; stage: Stage; className: string; children: ReactNode; onPick: (stage: Stage) => void; disabled?: boolean }

export function StageMenu({ name, stage, className, children, onPick, disabled }: Props) {
  const { data: stages } = useStages()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const id = useId()

  const items = () => [...menu.current!.querySelectorAll('button')]
  // The browser's own popover: it's never cut off by a column, and it closes with Escape or a click elsewhere.
  const show = () => {
    const [place, list] = [button.current!.getBoundingClientRect(), menu.current!]
    list.showPopover()
    list.style.left = `${Math.max(8, Math.min(place.right - list.offsetWidth, window.innerWidth - list.offsetWidth - 8))}px`
    list.style.top = `${place.bottom + 4 + list.offsetHeight > window.innerHeight ? place.top - list.offsetHeight - 4 : place.bottom + 4}px`
    items()[0]?.focus()
  }
  const keys = (event: KeyboardEvent) => {
    // The board lifts cards with the keyboard, so keys pressed in here stay in here.
    event.stopPropagation()
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (!step) return
    event.preventDefault()
    const all = items()
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length].focus()
  }

  return (
    <>
      <button ref={button} type="button" className={className} disabled={disabled} aria-haspopup="menu" aria-expanded={open} aria-controls={id} aria-label={`Change the stage of ${name}`} title="Change stage" onClick={() => (open ? menu.current!.hidePopover() : show())}>
        {children}
      </button>
      <div ref={menu} id={id} popover="auto" role="menu" aria-label={`Move ${name} to`} className="stagemenu" onToggle={(event) => { setOpen(event.newState === 'open') }} onKeyDown={keys} onClick={(event) => event.stopPropagation()}>
        {stages?.filter((one) => one.name !== stage).map((one) => (
          <button key={one.name} type="button" role="menuitem" tabIndex={-1} onClick={() => { menu.current!.hidePopover(); onPick(one.name) }}><StageName stage={one.name} /></button>
        ))}
      </div>
    </>
  )
}
