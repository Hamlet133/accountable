import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { messageOf } from '../api/client'
import { useData, useSave } from '../api/queries'
import type { SampleQuestion } from '../api/types'
import { Dialog } from '../components/Dialog'
import { useMessages } from '../components/Messages'

/** S5: a quiet line that offers to clear the sample data, for as long as there is any. */
export function SampleLine() {
  const { data } = useData<SampleQuestion>('sample')
  const [asking, setAsking] = useState(false)
  if (!data?.count) return null
  return (
    <div className="sampleline">
      <p>You're using sample data. <button type="button" className="link" onClick={() => setAsking(true)}>Clear it</button></p>
      {asking && <ClearSample question={data} onClose={() => setAsking(false)} />}
    </div>
  )
}

function ClearSample({ question, onClose }: { question: SampleQuestion; onClose: () => void }) {
  const { save, isPending, error } = useSave<{ message: string }>()
  const { show } = useMessages()
  const navigate = useNavigate()
  const [, section, record] = useLocation().pathname.split('/')
  const clear = () =>
    save({ method: 'POST', address: 'sample/clear' }, {
      onSuccess: ({ message }) => {
        onClose()
        show({ text: message, stay: true })
        // The record on screen may be among those that went. Leaving happens at once, before everything is asked for again.
        if (record) void navigate(`/${section}`, { replace: true, flushSync: true })
      },
    })
  return (
    <Dialog title="Clear the sample data?" className="window" onClose={onClose} describedBy="clearing">
      <h2>Clear the sample data?</h2>
      <div id="clearing">
        <p>{question.message}</p>
        {question.listed && <ul>{question.staying.map((one) => <li key={`${one.kind} ${one.name}`}>{one.name}</li>)}</ul>}
      </div>
      {error && <p className="problem" role="alert">{messageOf(error)}</p>}
      <div className="actions">
        <button type="button" className="btn dark" disabled={isPending} onClick={clear}>Clear sample data</button>
        <button type="button" className="btn plain" data-first onClick={onClose}>Cancel</button>
      </div>
    </Dialog>
  )
}
