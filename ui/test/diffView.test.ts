import { expect, it } from 'vitest'
import { DIFF_ROW_HEIGHT, diffRows, visibleRange } from '../src/DiffView'
import { diffLines } from '../src/lineDiff'

it('flattens hunks into rows with a header per hunk', () => {
  const rows = diffRows(diffLines('a\nb\nc\n', 'a\nB\nc\n'))
  expect(rows.map(r => [r.kind, r.text])).toEqual([
    ['hunk', '@@ -1,3 +1,3 @@'], ['same', 'a'], ['del', 'b'], ['add', 'B'], ['same', 'c'],
  ])
  expect(diffRows({ tooDifferent: true, notes: [] })).toEqual([])
})

it('renders only the rows in view plus a margin', () => {
  expect(visibleRange(0, 360, 30000)).toEqual([0, 360 / DIFF_ROW_HEIGHT + 20])
  const [start, end] = visibleRange(100000 * DIFF_ROW_HEIGHT, 360, 30000)
  expect([start, end]).toEqual([30000, 30000])
  const [s, e] = visibleRange(1000 * DIFF_ROW_HEIGHT, 360, 30000)
  expect(s).toBe(980)
  expect(e - s).toBeLessThan(100)
})
