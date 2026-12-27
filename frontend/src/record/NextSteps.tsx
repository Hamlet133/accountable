/** What to do next about one deal or one contact, at the top of its page, in the dashboard's style (R3). */
import { useState } from 'react'
import type { TimelineItem } from '../api/types'
import { Icon } from '../components/Icon'
import { Late, NoNextStep } from '../components/labels'
import { useMessages } from '../components/Messages'
import { DateForm, StepForm } from '../components/StepForm'
import { useFollowUp } from '../components/useFollowUp'
import type { On } from '../timeline/ActivityForm'

type Props = { steps: TimelineItem[]; on: On; name: string; missing?: boolean }

export function NextSteps({ steps, on, name, missing }: Props) {
  const [open, setOpen] = useState<'add' | 'next' | null>(null)
  const { markDone } = useFollowUp()
  return (
    <section className="nextsteps" aria-labelledby="nextsteps">
      <h2 id="nextsteps">Next step</h2>
      {open === 'next' && (
        <div className="whatsnext">
          <p><strong>Done. What's next for {name}?</strong></p>
          <StepForm on={on} skip="Skip" focus onDone={() => setOpen(null)} />
        </div>
      )}
      {steps.map((step, place) => (
        <Step key={step.id} step={step} large={place === 0} onMark={() => markDone(step.id, { onDone: () => setOpen('next'), onNotDone: () => setOpen(null) })} />
      ))}
      {open === 'add' ? <StepForm on={on} skip="Cancel" focus onDone={() => setOpen(null)} /> : open === null && (
        <p className="none">
          {steps.length === 0 && (missing ? <NoNextStep /> : <span className="quiet">Nothing planned</span>)}
          <button type="button" className="link" onClick={() => setOpen('add')}>{steps.length === 0 ? 'Add next step' : 'Add another'}</button>
        </p>
      )}
    </section>
  )
}

function Step({ step, large, onMark }: { step: TimelineItem; large: boolean; onMark: () => void }) {
  const { what, due_on: due, overdue, reason } = step.follow_up!
  const [changing, setChanging] = useState(false)
  const { show } = useMessages()
  return (
    <div className={large ? 'nextstep large' : 'nextstep'}>
      <p className="what">{what}</p>
      <p>{overdue ? <Late>{reason}</Late> : reason}</p>
      {changing ? <DateForm activity={step.id} due={due} onDone={(message) => { setChanging(false); if (message) show({ text: message }) }} /> : (
        <div className="do">
          <button type="button" className={large ? 'btn dark' : 'btn white'} aria-label={large ? undefined : `Mark done: ${what}`} onClick={onMark}>Mark done</button>
          {large
            ? <button type="button" className="btn white" onClick={() => setChanging(true)}>Change date</button>
            : <button type="button" className="iconbtn" aria-label={`Change date: ${what}`} title="Change date" onClick={() => setChanging(true)}><Icon name="date" /></button>}
        </div>
      )}
    </div>
  )
}
