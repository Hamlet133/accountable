/** What every form shares: fields with their problem beside them, saving, and "Save and add another" (T5). */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { messageOf, Refused } from '../api/client'
import { useSave } from '../api/queries'
import type { Kind } from '../api/types'
import { SidePanel } from './Dialog'

export type Form<Values> = {
  values: Values
  set: <Name extends keyof Values>(name: Name, value: Values[Name]) => void
  change: (values: Partial<Values>) => void
  problems: Record<string, string>
}

type PanelProps<Values, Answer> = {
  title: string
  kind: Kind
  /** The record being edited. Without it, the form adds one. */
  id?: number
  start: Values
  /** What "Save and add another" begins with. */
  again?: (saved: Values) => Values
  body: (values: Values) => unknown
  onSaved: (answer: Answer, more: boolean) => void
  onClose: () => void
  children: (form: Form<Values>) => ReactNode
}

export function FormPanel<Values extends object, Answer extends { message: string | null }>({ title, kind, id, start, again, body, onSaved, onClose, children }: PanelProps<Values, Answer>) {
  const [values, setValues] = useState(start)
  const [added, setAdded] = useState<string | null>(null)
  const { save, isPending, error, reset } = useSave<Answer>()
  const element = useRef<HTMLFormElement>(null)
  const problems = error instanceof Refused ? error.fields : {}

  const change = (some: Partial<Values>) => { setAdded(null); setValues((all) => ({ ...all, ...some })) }
  const submit = (more: boolean) =>
    save({ method: id ? 'PUT' : 'POST', address: id ? `${kind}/${id}` : kind, body: body(values) }, {
      onSuccess: (answer) => {
        onSaved(answer, more)
        if (!more) return onClose()
        reset()
        setValues(again ? again(values) : start)
        setAdded(answer.message ?? 'Saved.')
        element.current?.querySelector<HTMLElement>('[data-first]')?.focus()
      },
    })
  // What was typed stays, and the first field to put right gets the focus.
  useEffect(() => { if (error) element.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus() }, [error])

  return (
    <SidePanel title={title} onClose={onClose}>
      <form ref={element} noValidate onSubmit={(event: FormEvent) => { event.preventDefault(); submit(false) }}>
        <div className="panelbody">{children({ values, set: (name, value) => change({ [name]: value } as unknown as Partial<Values>), change, problems })}</div>
        <div className="panelfoot">
          {error && <p className="problem" role="alert">{messageOf(error)}</p>}
          <p className="added" role="status">{added && `${added} You can add the next one.`}</p>
          <button type="submit" className="btn primary" disabled={isPending}>{id ? 'Save' : title}</button>
          {!id && <button type="button" className="btn plain" disabled={isPending} onClick={() => submit(true)}>Save and add another</button>}
          <button type="button" className="btn plain end" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </SidePanel>
  )
}

type FieldProps = { label: string; hint?: ReactNode; problem?: string; children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }

export function Field({ label, hint, problem, children }: FieldProps) {
  const id = useId()
  return (
    <div className="field">
      <label className="fieldlabel" htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': !!problem, 'aria-describedby': problem || hint ? `${id}-more` : undefined })}
      {problem ? <p className="problem" id={`${id}-more`}>{problem}</p> : hint ? <p className="hint" id={`${id}-more`}>{hint}</p> : null}
    </div>
  )
}

type Words<Values> = { [Name in keyof Values]: Values[Name] extends string ? Name : never }[keyof Values] & string
type InputProps<Values> = {
  form: Form<Values>; name: Words<Values>; label: string; hint?: ReactNode; type?: 'text' | 'email' | 'tel' | 'date'
  first?: boolean; problem?: string; long?: boolean; placeholder?: string; money?: boolean; numeric?: boolean; disabled?: boolean
}

export function Input<Values>({ form, name, label, hint, type = 'text', first, problem, long, placeholder, money, numeric, disabled }: InputProps<Values>) {
  const value = form.values[name] as string
  const change = (event: { target: { value: string } }) => form.set(name, event.target.value as Values[typeof name])
  return (
    <Field label={label} hint={hint} problem={problem ?? form.problems[name]}>
      {(props) => {
        const shared = { ...props, value, onChange: change, placeholder, disabled, ...(first ? { 'data-first': true } : {}) }
        if (long) return <textarea {...shared} />
        const input = <input {...shared} type={type} inputMode={money || numeric ? 'numeric' : undefined} className={money || numeric ? 'mono' : undefined} autoComplete="off" />
        return money ? <span className="moneyfield"><b>$</b>{input}</span> : input
      }}
    </Field>
  )
}

export function Select<Values>({ form, name, label, hint, problem, children, onPick }: Pick<InputProps<Values>, 'form' | 'name' | 'label' | 'hint' | 'problem'> & { children: ReactNode; onPick?: (value: string) => void }) {
  return (
    <Field label={label} hint={hint} problem={problem ?? form.problems[name]}>
      {(props) => (
        <select {...props} value={form.values[name] as string} onChange={(event) => (onPick ?? ((value) => form.set(name, value as Values[typeof name])))(event.target.value)}>
          {children}
        </select>
      )}
    </Field>
  )
}

/** "18,000", "$18,000" and "18 000" mean 18000. Anything else, such as "18000,50", goes to the backend as typed, which
 * says what's wrong with it: a comma only counts as thousands with three digits after it (D4). */
export function whole(text: string): number | string | null {
  if (!text.trim()) return null
  const plain = text.trim().replace(/^\$\s*|\s*%$/g, '')
  return /^(\d+|\d{1,3}(,\d{3})+|\d{1,3}(\s\d{3})+)$/.test(plain) ? Number(plain.replace(/\D/g, '')) : text
}
