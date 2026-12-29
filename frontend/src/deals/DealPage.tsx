import { useState } from 'react'
import { Link } from 'react-router'
import { useRecord, Detail, Record } from '../record/Record'
import { messageOf } from '../api/client'
import { useSave } from '../api/queries'
import type { DealPage as Answer, Moved, Stage } from '../api/types'
import { Late, StageName } from '../components/labels'
import { useMessages, useMoveMessage } from '../components/Messages'
import { StageMenu } from '../components/StageMenu'
import { money, shortDate } from '../lib/format'
import { NextSteps } from '../record/NextSteps'
import { ActivityForm } from '../timeline/ActivityForm'
import { HelpButton } from '../help/HelpButton'
import { Timeline } from '../timeline/Timeline'
import { DealForm } from './DealForm'

export function DealPage() {
  const { id, data, error, refetch } = useRecord<Answer>('deals')
  const [open, setOpen] = useState<'edit' | 'activity' | null>(null)
  const close = () => setOpen(null)
  const { save, isPending } = useSave<Moved>()
  const { show } = useMessages()
  const said = useMoveMessage()
  const move = (stage: Stage) => save({ method: 'POST', address: `deals/${id}/move`, body: { stage } }, { onSuccess: said, onError: (error) => show({ text: messageOf(error), problem: true }) })
  return (
    <Record
      kind="deals" title="Deals" section="/deals" id={id} name={data?.name} error={error} retry={refetch} onEdit={() => setOpen('edit')}
      help={<HelpButton key={String(!!data)} screen="deal" history={data?.history} />}
      above={data && <>Deal with <Link className="plainlink" to={`/organizations/${data.organization.id}`}>{data.organization.name}</Link></>}
      actions={<button type="button" className="btn primary" onClick={() => setOpen('activity')}>Log activity</button>}
      details={data && (
        <dl>
          <Detail label="Value">{data.value === null ? <span className="quiet">No value yet</span> : <span className="n big">{money(data.value)}</span>}</Detail>
          <Detail label="Stage"><span className="stageline"><StageName stage={data.stage} /><StageMenu name={data.name} stage={data.stage} className="link" disabled={isPending} onPick={move}>Change</StageMenu></span></Detail>
          <Detail label="Probability"><span className="n">{data.probability}%</span></Detail>
          <Detail label="Close date">{data.close_date && <><span className="n">{shortDate(data.close_date)}</span>{data.late && <Late>{data.late}</Late>}</>}</Detail>
          <Detail label="Organization"><Link className="link" to={`/organizations/${data.organization.id}`}>{data.organization.name}</Link></Detail>
          <Detail label="Main contact">{data.contact && <Link className="link" to={`/contacts/${data.contact.id}`}>{data.contact.name}</Link>}</Detail>
        </dl>
      )}
    >
      {data && (
        <>
          <NextSteps steps={data.next_steps} on={{ deal_id: id }} name={data.name} missing={data.no_next_step} />
          <Timeline items={data.timeline} on={`/deals/${id}`} />
        </>
      )}
      {open === 'edit' && <DealForm record={data} onClose={close} />}
      {open === 'activity' && <ActivityForm on={{ deal_id: id }} onClose={close} />}
    </Record>
  )
}
