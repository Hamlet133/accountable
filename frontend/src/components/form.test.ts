import { expect, test } from 'vitest'
import { whole } from './form'

test('a number can be typed with its sign and its thousands', () => {
  for (const text of ['18000', '18,000', '$18,000', ' $ 18 000 ', '18\u00a0000']) expect(whole(text), text).toBe(18_000)
  expect(whole('1,250,000')).toBe(1_250_000)
  expect([whole('65%'), whole('65 %'), whole('0')]).toEqual([65, 65, 0])
  expect([whole(''), whole('  ')]).toEqual([null, null])
})

test('anything else goes to the backend as typed, which refuses it, so no value is saved a hundred times too large (D4)', () => {
  for (const text of ['18000,50', '18,00', '1,8000', '18,000,5', ',500', '18000.50', '18.000', '18 000,50', '-5', '$', 'lots']) expect(whole(text), text).toBe(text)
})
