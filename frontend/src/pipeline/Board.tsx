/** The pipeline: six columns, and cards that change stage and place when they're dragged (P1 to P6). */
import { DragDropContext, Draggable, Droppable, type DraggableLocation, type DropResult, type ResponderProvided } from '@hello-pangea/dnd'
import { useQueryClient } from '@tanstack/react-query'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { messageOf } from '../api/client'
import { useSaveInTurn } from '../api/queries'
import type { Column as Stack, DealRow, Moved, Pipeline, Stage } from '../api/types'
import { Icon } from '../components/Icon'
import { Late, NoNextStep } from '../components/labels'
import { useMessages, useMoveMessage } from '../components/Messages'
import { StageMenu } from '../components/StageMenu'
import { money, shortDate } from '../lib/format'
import { useAllDrawn } from '../lib/useAllDrawn'
import { withCardMoved } from './moving'

const HOW = 'Press the space bar to lift this deal, the arrow keys to move it, and the space bar again to drop it. Escape puts it back. Press Enter to open it.'

export function Board({ data, add }: { data: Pipeline; add: (stage: Stage) => void }) {
  const queries = useQueryClient()
  const { save, waiting } = useSaveInTurn<Moved>()
  const { show } = useMessages()
  const said = useMoveMessage()
  // Where a card has just landed, until the backend's own board is on screen.
  const [landed, setLanded] = useState<Pipeline | null>(null)
  // While a card is held, the board under it stays as it was.
  const [held, setHeld] = useState<Pipeline | null>(null)
  const board = held ?? landed ?? data
  const latest = useRef(board)
  latest.current = board
  useEffect(() => { if (!waiting) setLanded(null) }, [data, waiting])

  // A card moved from its menu is drawn again in its new column. The keyboard goes on from there.
  const follow = useRef<number | null>(null)
  useEffect(() => {
    if (follow.current === null) return
    document.querySelector<HTMLElement>(`[data-rfd-draggable-id="${follow.current}"]`)?.focus()
    follow.current = null
  }, [board])

  const move = useCallback((id: number, to: Stage, index: number | null, chosen: boolean) => {
    const before = latest.current
    const after = withCardMoved(before, id, to, index ?? 0)
    setLanded(after)
    if (chosen) follow.current = id
    // An answer asked for before the move would put the card back for a moment.
    void queries.cancelQueries({ queryKey: ['pipeline'] })
    const below = after.columns.find((column) => column.stage === to)!.cards[(index ?? 0) + 1]
    save({ method: 'POST', address: `deals/${id}/move`, body: { stage: to, ...(index === null ? {} : { above: below?.id ?? null }) } }, {
      onSuccess: (answer, last) => {
        if (last) {
          setLanded(answer.pipeline!)
          queries.setQueryData(['pipeline'], answer.pipeline)
        }
        // A card that was dragged can be seen in its new place. Winning, losing and moving back say what else changed (W3).
        if (chosen || answer.undo) said(answer)
      },
      onError: (error) => { setLanded(null); show({ text: messageOf(error), problem: true }) },
    })
  }, [queries, save, said, show])
  const pick = useCallback((deal: DealRow, stage: Stage) => move(deal.id, stage, null, true), [move])

  const nameOf = (id: string) => latest.current.columns.flatMap((column) => column.cards).find((card) => card.id === Number(id))?.name ?? 'The deal'
  const place = (at: DraggableLocation) => `${at.droppableId}, place ${at.index + 1}`
  const end = ({ draggableId, source, destination, reason }: DropResult, { announce }: ResponderProvided) => {
    const from = latest.current
    setHeld(null)
    if (reason === 'CANCEL' || !destination || (destination.droppableId === source.droppableId && destination.index === source.index)) {
      announce(`${nameOf(draggableId)} is back at ${place(source)}.`)
      return
    }
    announce(`${nameOf(draggableId)} dropped at ${place(destination)}.`)
    latest.current = from
    move(Number(draggableId), destination.droppableId as Stage, destination.index, false)
  }

  return (
    <DragDropContext
      dragHandleUsageInstructions={HOW}
      onBeforeCapture={() => setHeld(latest.current)}
      onDragStart={({ draggableId, source }, { announce }) => announce(`${nameOf(draggableId)} lifted from ${place(source)}.`)}
      onDragUpdate={({ draggableId, destination }, { announce }) => announce(destination ? `${nameOf(draggableId)} is over ${place(destination)}.` : `${nameOf(draggableId)} isn't over a column.`)}
      onDragEnd={end}
    >
      <div className="board">
        {board.columns.map((column) => <Column key={column.stage} column={column} add={add} pick={pick} />)}
      </div>
    </DragDropContext>
  )
}

/** More cards than a tall window shows. The rest of a longer column follow at once. */
const FIRST = 15

type ColumnProps = { column: Stack; add: (stage: Stage) => void; pick: (deal: DealRow, stage: Stage) => void }

function Column({ column, add, pick }: ColumnProps) {
  const { stage } = column
  const all = useAllDrawn()
  return (
    <section className="col" aria-labelledby={`stage-${stage}`}>
      <div className="head">
        <h2 id={`stage-${stage}`}>{stage} <span className="n">{column.count}</span></h2>
        <b className="n">{money(column.value)}</b>
        {column.expected !== null && <small>Expected <span className="n">{money(column.expected)}</span></small>}
        <button type="button" className="iconbtn" aria-label={`Add a deal at ${stage}`} title="Add a deal here" onClick={() => add(stage)}><Icon name="plus" /></button>
        <i style={{ background: `var(--stage-${stage})` }} />
      </div>
      <Droppable droppableId={stage}>
        {({ innerRef, droppableProps, placeholder }, { isDraggingOver }) => (
          <div ref={innerRef} {...droppableProps} className={isDraggingOver ? 'cards over' : 'cards'}>
            {column.cards.slice(0, all ? undefined : FIRST).map((deal, index) => <Card key={deal.id} deal={deal} index={index} pick={pick} />)}
            {placeholder}
          </div>
        )}
      </Droppable>
    </section>
  )
}

const Card = memo(function Card({ deal, index, pick }: { deal: DealRow; index: number; pick: ColumnProps['pick'] }) {
  const navigate = useNavigate()
  const address = `/deals/${deal.id}`
  return (
    <Draggable draggableId={String(deal.id)} index={index}>
      {({ innerRef, draggableProps, dragHandleProps }, { isDragging }) => (
        <article
          ref={innerRef} {...draggableProps} {...dragHandleProps} role="group" tabIndex={0} aria-label={deal.name} className={isDragging ? 'card lifted' : 'card'}
          onClick={(event) => { if (!event.defaultPrevented && !(event.target as Element).closest('a, button')) void navigate(address) }}
          onKeyDown={(event) => { if (event.key === 'Enter' && event.target === event.currentTarget) void navigate(address) }}
        >
          <strong><Link to={address} draggable={false} tabIndex={-1}>{deal.name}</Link></strong>
          <span className="org">{deal.organization.name}</span>
          <span className="row">
            <span className="n">{deal.value === null ? <span className="novalue">No value yet</span> : money(deal.value)}</span>
            {deal.close_date && <span className="n quiet">{shortDate(deal.close_date)}</span>}
          </span>
          {deal.late && <Late>{deal.late}</Late>}
          {deal.no_next_step && <NoNextStep />}
          <StageMenu name={deal.name} stage={deal.stage} className="iconbtn move" onPick={(stage) => pick(deal, stage)}><Icon name="move" /></StageMenu>
        </article>
      )}
    </Draggable>
  )
})
