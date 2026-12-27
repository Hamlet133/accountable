import { useCallback, useState } from 'react'
import { Page } from '../app/Page'
import { useData } from '../api/queries'
import type { Pipeline, Stage } from '../api/types'
import { Icon } from '../components/Icon'
import { CouldNotLoad, Empty } from '../components/states'
import { DealForm } from '../deals/DealForm'
import { Board } from './Board'
import './pipeline.css'

export function PipelinePage() {
  const { data, error, refetch } = useData<Pipeline>('pipeline')
  const [adding, setAdding] = useState<Stage | null>(null)
  const add = useCallback((stage: Stage) => setAdding(stage), [])
  const button = <button type="button" className="btn primary" onClick={() => add('New')}><Icon name="plus" />Add deal</button>
  const none = data?.columns.every((column) => column.count === 0)
  return (
    <Page title="Pipeline" figures={none ? undefined : data?.figures} actions={!none && button}>
      {!data ? error && <CouldNotLoad error={error} retry={refetch} /> : none ? (
        <Empty title="Every deal, by stage" actions={button}>Deals show here as cards. Drag one to the next column when it moves on, and the figures follow. Add the first one to start.</Empty>
      ) : <Board data={data} add={add} />}
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
    </Page>
  )
}
