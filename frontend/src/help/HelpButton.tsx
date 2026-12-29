/** H1 to H3: one button in the same corner of every screen. On a deal it also opens its history. */
import { useState } from 'react'
import type { HistoryEntry } from '../api/types'
import { SidePanel } from '../components/Dialog'
import { Icon } from '../components/Icon'
import { shortDate } from '../lib/format'
import { STEPS, type Screen } from './steps'
import './help.css'

export function HelpButton({ screen, history }: { screen: Screen; history?: HistoryEntry[] }) {
  const [open, setOpen] = useState(false)
  const [showing, setShowing] = useState<'History' | 'Help'>(history ? 'History' : 'Help')
  const name = history ? 'History and help' : 'Help'
  return (
    <>
      <button type="button" className="btn white help" onClick={() => setOpen(true)}><Icon name={history ? 'history' : 'help'} />{name}</button>
      {open && (
        <SidePanel title={name} onClose={() => setOpen(false)}>
          <div className="panelbody">
            {history && <div className="choices" role="group" aria-label="Show">{(['History', 'Help'] as const).map((part) => <button key={part} type="button" aria-pressed={showing === part} onClick={() => setShowing(part)}>{part}</button>)}</div>}
            {showing === 'Help' ? <ol className="steps">{STEPS[screen].map((step) => <li key={step}>{step}</li>)}</ol> : <History entries={history!} />}
          </div>
        </SidePanel>
      )}
    </>
  )
}

function History({ entries }: { entries: HistoryEntry[] }) {
  return (
    <ol className="history">
      {entries.map((entry) => (
        <li key={entry.id}>
          <p><strong>{entry.title}</strong></p>
          <p className="small quiet"><span className="n">{shortDate(entry.on_date)}</span>, {entry.who}</p>
          {entry.changes.length > 0 && (
            <ul>
              {entry.changes.map((change) => <li key={change.what}>{change.what}: {change.before} to {change.after}<span className="quiet">, by {change.who === 'You' ? 'you' : change.who}</span></li>)}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}
