import { expect, test } from 'vitest'
import { dotRadius, lineLength, rays, SIZE } from './sunburst'

const item = (days: number | null, value: number | null = 1000, number: number | null = null) => ({ days, value, number })
const distance = ({ x, y }: { x: number; y: number }) => Math.hypot(x, y)

test('a line ends on the edge of the sun today, inside it when overdue, and further out for later', () => {
  expect(lineLength(0)).toBe(SIZE.today)
  expect(lineLength(-3)).toBe(SIZE.today - 27)
  expect(lineLength(7) - lineLength(0)).toBe(7 * SIZE.day)
  expect(lineLength(14) - lineLength(7)).toBe(7 * SIZE.day)
})

test('a line stops at a week overdue and at 19 days away', () => {
  expect(lineLength(-8)).toBe(lineLength(-7))
  expect(lineLength(-300)).toBeGreaterThan(0)
  expect(lineLength(20)).toBe(lineLength(19))
  expect(lineLength(400)).toBeLessThan(SIZE.rim)
})

test("a dot's area follows the deal's value", () => {
  const area = (value: number) => dotRadius(value, 40_000) ** 2
  expect(area(40_000)).toBeCloseTo(SIZE.largest ** 2)
  expect(area(20_000)).toBeCloseTo(area(40_000) / 2)
  expect(area(10_000)).toBeCloseTo(area(40_000) / 4)
})

test('no deal, no value and tiny deals get the smallest dot, and nothing is larger than the largest', () => {
  for (const value of [null, 0, 1]) expect(dotRadius(value, 40_000)).toBe(SIZE.smallest)
  expect(dotRadius(90_000, 40_000)).toBe(SIZE.largest)
})

test('with no value among the open deals, a won deal is larger than all of them (G6)', () => {
  expect(dotRadius(500, 0)).toBe(SIZE.largest)
  for (const value of [null, 0]) expect(dotRadius(value, 0)).toBe(SIZE.smallest)
})

test('lines go clockwise from the top, and a deal without a next step is a ring without a line', () => {
  const drawn = rays([item(-3), item(0), item(5), item(null)], 1000)
  expect(drawn.map((ray) => ray.line)).toEqual([true, true, true, false])
  expect(distance(drawn[3])).toBeCloseTo(SIZE.rim)
  expect(drawn[0].x).toBeGreaterThan(0)
  expect(drawn[0].y).toBeLessThan(0)
  expect(drawn[1].x).toBeGreaterThan(0)
  expect(drawn[1].y).toBeGreaterThan(drawn[0].y)
})

test('one item alone, and none', () => {
  expect(distance(rays([item(0)], 1000)[0])).toBeCloseTo(SIZE.today)
  expect(rays([], 0)).toEqual([])
})

test('a number sits in its dot, or next to it when the dot is too small', () => {
  const [large, small, none] = rays([item(0, 1000, 1), item(0, 10, 2), item(3)], 1000)
  expect(large.number).toMatchObject({ x: large.x, y: large.y, inside: true })
  expect(small.number!.inside).toBe(false)
  expect(distance(small.number!)).toBeGreaterThan(distance(small) + small.radius)
  expect(none.number).toBeNull()
})

test('24 lines all fit on the drawing, and dots that touch are known', () => {
  const drawn = rays(Array.from({ length: 24 }, (_, place) => item(0, place < 2 ? 1000 : 1)), 1000)
  for (const ray of drawn) expect(distance(ray) + ray.radius).toBeLessThan(312)
  expect(drawn[0].touches).toBe(true)
  expect(drawn[12].touches).toBe(false)
})
