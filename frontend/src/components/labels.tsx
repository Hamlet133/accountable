import type { Stage } from '../api/types'
import { HollowIcon } from './Icon'

/** Late and overdue: a filled label with words, never color alone (B5). */
export const Late = ({ children }: { children: string }) => <span className="label">{children}</span>

export const NoNextStep = () => <span className="nostep"><HollowIcon />No next step</span>

/** A stage's name is always beside its color (B3). */
export const StageName = ({ stage }: { stage: Stage }) => (
  <span className="stage"><i style={{ background: `var(--stage-${stage})` }} />{stage}</span>
)
