/** What the backend answers. Its rules decide everything in here (K2). */

export type Kind = 'organizations' | 'contacts' | 'deals' | 'activities'
export type Stage = 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost'
export type Status = 'Lead' | 'Qualified' | 'Customer'
export type ActivityType = 'Note' | 'Call' | 'Email'
export type Ref = { id: number; name: string }

export type Figure = { label: string; value: number; kind: 'money' | 'count' }

export type NextItem = {
  group: 'Overdue' | 'Today' | 'No next step' | 'Coming up' | 'Later'
  title: string
  activity_id: number | null
  deal_id: number | null
  contact_id: number | null
  contact: string | null
  organization: string | null
  deal: string | null
  value: number | null
  due_on: string | null
  days: number | null
  reason: string
  late: string | null
  number: number | null
}

export type FollowUp = { what: string; due_on: string; done: boolean; overdue: boolean; reason: string }

export type TimelineItem = {
  kind: 'activity' | 'stage'
  id: number
  type: ActivityType | null
  title: string
  description: string | null
  day: string
  happened_on: string | null
  follow_up: FollowUp | null
  about: { kind: 'deals' | 'contacts'; id: number; name: string; organization: string | null }
}

export type Dashboard = {
  summary: string
  first: NextItem | null
  beside: NextItem[]
  groups: { name: NextItem['group']; items: NextItem[] }[]
  later: NextItem[]
  upcoming: NextItem | null
  sunburst: { items: NextItem[]; total: number; largest: number }
  figures: Figure[]
  funnel: { stage: Stage; value: number; count: number }[]
  recent: TimelineItem[]
  has_deals: boolean
  has_contacts: boolean
}

export type OrganizationRow = {
  id: number
  name: string
  website: string | null
  website_link: string | null
  industry: string | null
  notes: string | null
  contacts: number
  open_deals: number
  open_value: number
}

export type ContactRow = {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: Status
  organization: Ref | null
}

export type DealRow = {
  id: number
  name: string
  organization: Ref
  contact: Ref | null
  stage: Stage
  stage_order: number
  value: number | null
  probability: number
  close_date: string | null
  late: string | null
  next_step: { what: string; due_on: string; reason: string } | null
  no_next_step: boolean
}

export type Table<Row> = { rows: Row[]; figures: Figure[] }

export type OrganizationPage = OrganizationRow & { people: ContactRow[]; deals: DealRow[]; timeline: TimelineItem[] }
export type ContactPage = ContactRow & { deals: DealRow[]; next_steps: TimelineItem[]; timeline: TimelineItem[] }
export type HistoryEntry = {
  id: number
  title: string
  on_date: string
  at: string
  who: string
  changes: { what: string; before: string; after: string; who: string }[]
}
export type DealPage = DealRow & { next_steps: TimelineItem[]; timeline: TimelineItem[]; history: HistoryEntry[] }

export type Column = { stage: Stage; count: number; value: number; expected: number | null; cards: DealRow[] }
export type Pipeline = { figures: Figure[]; columns: Column[] }

export type Month = { year: number; month: number; label: string; revenue: number; count: number; so_far: boolean }
export type StageInfo = { name: Stage; usual: number; open: boolean }

export type Offer = { kind: 'next_step' | 'mark_done'; text: string; what: string | null; due_on: string | null }
export type Saved = { id: number; message: string | null }
export type Moved = Saved & { undo: number | null; offers: Offer[]; pipeline?: Pipeline }
export type Done = { message: string; deal_id: number | null; contact_id: number | null }
export type Deletion = { title: string; message: string; allowed: boolean; deals: Ref[] }
export type SampleQuestion = { count: number; going: number; staying: { kind: string; name: string }[]; listed: boolean; message: string }
