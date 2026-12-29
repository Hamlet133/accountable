import type { NextItem } from '../api/types'

/** The page an item in the list opens (N5). */
export const pageOf = (item: Pick<NextItem, 'deal_id' | 'contact_id'>) => (item.deal_id !== null ? `/deals/${item.deal_id}` : `/contacts/${item.contact_id}`)
