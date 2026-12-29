import { useEffect, type ReactNode } from 'react'
import type { Figure } from '../api/types'
import { money } from '../lib/format'
import { HelpButton } from '../help/HelpButton'
import type { Screen } from '../help/steps'

export const FigureValue = ({ figure }: { figure: Figure }) => <>{figure.kind === 'money' ? money(figure.value) : figure.value.toLocaleString('en-US')}</>

type Props = { title: string; figures?: Figure[]; actions?: ReactNode; help?: ReactNode; heading?: ReactNode; children: ReactNode }

/** Every screen's frame. The five sections' help goes by their name, and a record's page brings its own.
 *
 * It holds the screen's name, two figures, what can be added, and the one help button in the same corner (H1).
 */
export function Page({ title, figures, actions, help, heading, children }: Props) {
  useEffect(() => { document.title = title === 'Dashboard' ? 'Accountable' : `${title} · Accountable` }, [title])
  return (
    <main>
      <header className={heading ? 'pagehead tall' : 'pagehead'}>
        {heading ?? <h1>{title}</h1>}
        {figures?.map((figure) => <p className="headfigure" key={figure.label}>{figure.label}<span className="n"><FigureValue figure={figure} /></span></p>)}
        <div className="right">{actions}{help ?? <HelpButton key={title} screen={title as Screen} />}</div>
      </header>
      {children}
    </main>
  )
}
