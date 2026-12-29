import type { OrganizationRow, Saved } from '../api/types'
import { FormPanel, Input } from '../components/form'
import { useMessages } from '../components/Messages'

export function OrganizationForm({ record, onClose }: { record?: OrganizationRow; onClose: () => void }) {
  const { show } = useMessages()
  const start = { name: record?.name ?? '', website: record?.website ?? '', industry: record?.industry ?? '', notes: record?.notes ?? '' }
  return (
    <FormPanel<typeof start, Saved> title={record ? 'Edit organization' : 'Add organization'} kind="organizations" id={record?.id} start={start} body={(values) => values} onClose={onClose} onSaved={(answer, more) => { if (!more) show({ text: answer.message! }) }}>
      {(form) => (
        <>
          <Input form={form} name="name" label="Name" first />
          <Input form={form} name="website" label="Website" placeholder="harborlane.example.com" />
          <Input form={form} name="industry" label="Industry" />
          <Input form={form} name="notes" label="Notes" long />
        </>
      )}
    </FormPanel>
  )
}
