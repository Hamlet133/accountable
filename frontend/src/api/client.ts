/** The one place that calls the backend. It sends today's date (Q5) and turns every failure into a message (Q3). */
import { today } from '../lib/today'

/** Something the backend turned down, or an answer that never came. The message can be shown as it is. */
export class Refused extends Error {
  readonly fields: Record<string, string>
  readonly status: number

  constructor(message: string, fields: Record<string, string> = {}, status = 0) {
    super(message)
    this.fields = fields
    this.status = status
  }
}

const NOT_ANSWERING = "Accountable isn't answering. Check that it's still running in its terminal, then try again."

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'

export async function call<Answer>(method: Method, address: string, body?: unknown): Promise<Answer> {
  const unsaved = method === 'GET' ? '' : ' Nothing was saved.'
  let response: Response
  try {
    response = await fetch(`/api/${address}`, {
      method,
      headers: { 'X-Today': today(), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Refused(NOT_ANSWERING + unsaved)
  }
  const answer = await response.json().catch(() => null)
  if (!response.ok || answer === null) {
    throw answer?.message ? new Refused(answer.message, answer.fields, response.status) : new Refused(NOT_ANSWERING + unsaved, {}, response.status)
  }
  return answer as Answer
}

export const messageOf = (error: unknown) => (error instanceof Refused ? error.message : 'Something went wrong. Refresh the page, then try again.')
