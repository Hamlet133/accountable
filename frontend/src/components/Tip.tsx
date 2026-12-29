import { useState, type ReactNode } from 'react'

type Shown = { x: number; y: number; content: ReactNode }

/** Exact figures and names while hovering over or focusing on part of a graph (F2, F4). */
export function useTip() {
  const [shown, setShown] = useState<Shown | null>(null)
  const show = (target: Element, content: ReactNode) => {
    const box = target.getBoundingClientRect()
    const x = Math.max(170, Math.min(window.innerWidth - 170, box.left + box.width / 2))
    setShown({ x, y: Math.max(76, box.top - 8), content })
  }
  const hide = () => setShown(null)
  const on = (content: ReactNode) => ({
    onMouseEnter: (event: { currentTarget: Element }) => show(event.currentTarget, content),
    onMouseLeave: hide,
    onFocus: (event: { currentTarget: Element }) => show(event.currentTarget, content),
    onBlur: hide,
  })
  // Hidden from screen readers, because what it's about already carries the same words.
  return { on, tip: shown && <div className="tip" aria-hidden="true" style={{ left: shown.x, top: shown.y }}>{shown.content}</div> }
}
