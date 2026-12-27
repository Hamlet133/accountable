import { expect, test } from 'vitest'
import type { DealRow, Pipeline, Stage } from '../api/types'
import { withCardMoved } from './moving'

const column = (stage: Stage, ...ids: number[]) => ({ stage, count: ids.length, value: 100, expected: 10, cards: ids.map((id) => ({ id, stage }) as DealRow) })
const board: Pipeline = { figures: [], columns: [column('New', 1, 2, 3), column('Proposal', 4, 5)] }
const ids = (moved: Pipeline) => moved.columns.map((one) => one.cards.map((card) => card.id))

test('a card goes where it was dropped, in its own column or another', () => {
  expect(ids(withCardMoved(board, 1, 'Proposal', 1))).toEqual([[2, 3], [4, 1, 5]])
  expect(ids(withCardMoved(board, 1, 'New', 2))).toEqual([[2, 3, 1], [4, 5]])
  expect(ids(withCardMoved(board, 5, 'New', 0))).toEqual([[5, 1, 2, 3], [4]])
})

test('no figure is worked out on screen, and the board before the move is untouched', () => {
  const moved = withCardMoved(board, 1, 'Proposal', 0)
  expect(moved.columns.map((one) => [one.count, one.value, one.expected])).toEqual(board.columns.map((one) => [one.count, one.value, one.expected]))
  expect(ids(board)).toEqual([[1, 2, 3], [4, 5]])
  expect(withCardMoved(board, 99, 'New', 0)).toBe(board)
})
