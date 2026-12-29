/** Logging what happened, what to do next, or both (A1 to A3, R5). */
import type { ActivityType, Saved, TimelineItem } from '../api/types'
import { FormPanel, Input } from '../components/form'
import { Icon, type IconName } from '../components/Icon'
import { useMessages } from '../components/Messages'
import { inDays, today } from '../lib/today'

export type On = { deal_id: number } | { contact_id: number }
const TYPES: [ActivityType, IconName][] = [['Note', 'note'], ['Call', 'call'], ['Email', 'email']]

export function ActivityForm({ on, record, onClose }: { on: On; record?: TimelineItem; onClose: () => void }) {
  const { show } = useMessages()
  const start = {
    type: (record?.type ?? 'Note') as string, description: record?.description ?? '', happened_on: record?.happened_on ?? today(),
    follow_up: record?.follow_up?.what ?? '', due_on: record?.follow_up?.due_on ?? inDays(7),
  }
  type Values = typeof start
  const body = (values: Values) => ({
    ...(record ? {} : on), ...values,
    happened_on: values.happened_on || null,
    // The date is suggested, so without anything to do it means nothing.
    due_on: values.follow_up.trim() ? values.due_on || null : null,
  })
  return (
    <FormPanel<Values, Saved> title={record ? 'Edit activity' : 'Log activity'} kind="activities" id={record?.id} start={start} body={body} onClose={onClose} onSaved={(answer, more) => { if (!more) show({ text: answer.message! }) }}>
      {(form) => (
        <>
          <fieldset className="types">
            <legend className="hidden">Type</legend>
            {TYPES.map(([type, icon]) => (
              <label key={type}><input type="radio" name="type" checked={form.values.type === type} onChange={() => form.set('type', type)} /><span><Icon name={icon} />{type}</span></label>
            ))}
          </fieldset>
          <Input form={form} name="description" label="What happened" long first />
          <Input form={form} name="happened_on" label="When" type="date" />
          <div className="stepfields">
            <Input form={form} name="follow_up" label="Next step" placeholder="Send the revised quote" />
            <Input form={form} name="due_on" label="Due" type="date" />
          </div>
        </>
      )}
    </FormPanel>
  )
}
