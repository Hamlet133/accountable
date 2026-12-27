import type { DealRow, Pipeline, Stage } from '../api/types'

/** The board with one card somewhere else. Only the place changes: every figure waits for the backend's answer (K2). */
export function withCardMoved(board: Pipeline, id: number, to: Stage, index: number): Pipeline {
  const card = board.columns.flatMap((column) => column.cards).find((one) => one.id === id)
  if (!card) return board
  return {
    ...board,
    columns: board.columns.map((column) => {
      const cards: DealRow[] = column.cards.filter((one) => one.id !== id)
      if (column.stage === to) cards.splice(index, 0, card)
      return { ...column, cards }
    }),
  }
}
