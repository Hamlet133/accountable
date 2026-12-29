import { Icon } from './Icon'

export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <button type="button" className="iconbtn" aria-label={`Edit ${name}`} title="Edit" onClick={onEdit}><Icon name="edit" /></button>
      <button type="button" className="iconbtn" aria-label={`Delete ${name}`} title="Delete" onClick={onDelete}><Icon name="delete" /></button>
    </>
  )
}
