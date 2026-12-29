/** T7: asks first, names the record and says what will happen. The words are the backend's. */
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { messageOf } from '../api/client'
import { useData, useSave } from '../api/queries'
import type { Deletion, Kind } from '../api/types'
import { Dialog } from './Dialog'
import { useMessages } from './Messages'

type Props = { kind: Kind; id: number; onClose: () => void; onDeleted?: () => void }

export function DeleteDialog({ kind, id, onClose, onDeleted }: Props) {
  // Asked again each time, because what goes with a record changes.
  const { data, error, isFetching } = useData<Deletion>(`${kind}/${id}/deletion`)
  const { save, isPending, error: failed } = useSave<{ message: string }>()
  const { show } = useMessages()
  const close = useRef<HTMLButtonElement>(null)
  const ready = data !== undefined
  useEffect(() => { close.current?.focus() }, [ready])
  const remove = () => save({ method: 'DELETE', address: `${kind}/${id}` }, { onSuccess: ({ message }) => { onClose(); show({ text: message }); onDeleted?.() } })
  if (!data && !error) return null
  return (
    <Dialog title={data?.title ?? 'Delete'} className="window" onClose={onClose} describedBy="deletion">
      <h2>{data?.title ?? "This can't be deleted right now"}</h2>
      <div id="deletion">
        <p>{data?.message ?? messageOf(error)}</p>
        {data && data.deals.length > 0 && <ul>{data.deals.map((deal) => <li key={deal.id}><Link className="link" to={`/deals/${deal.id}`} onClick={onClose}>{deal.name}</Link></li>)}</ul>}
      </div>
      {failed && <p className="problem" role="alert">{messageOf(failed)}</p>}
      <div className="actions">
        {data?.allowed && <button type="button" className="btn dark" disabled={isPending || isFetching} onClick={remove}>Delete</button>}
        <button ref={close} type="button" className="btn plain" onClick={onClose}>{data?.allowed ? 'Cancel' : 'Close'}</button>
      </div>
    </Dialog>
  )
}
