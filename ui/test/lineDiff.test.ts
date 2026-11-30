import { describe, expect, it } from 'vitest'
import { diffLines, splitLines, type DiffOk } from '../src/lineDiff'

const ok = (a: string, b: string, cap?: number) => {
  const r = diffLines(a, b, cap)
  if (r.tooDifferent) throw new Error('tooDifferent')
  return r as DiffOk
}

describe('diffLines', () => {
  it('handles empty vs empty', () => {
    const r = ok('', '')
    expect(r).toMatchObject({ hunks: [], added: 0, removed: 0, notes: [] })
  })
  it('identical text has no hunks', () => {
    expect(ok('a\nb\nc\n', 'a\nb\nc\n').hunks).toEqual([])
  })
  it('all new', () => {
    const r = ok('', 'a\nb\n')
    expect(r.added).toBe(2)
    expect(r.removed).toBe(0)
    expect(r.hunks).toHaveLength(1)
    expect(r.hunks[0].lines.map((l) => [l.kind, l.text, l.newLine])).toEqual([['add', 'a', 1], ['add', 'b', 2]])
    expect(r.hunks[0].newStart).toBe(1)
  })
  it('all deleted', () => {
    const r = ok('a\nb\n', '')
    expect(r.removed).toBe(2)
    expect(r.hunks[0].lines.every((l) => l.kind === 'del')).toBe(true)
    expect(r.hunks[0].lines[1].oldLine).toBe(2)
  })
  it('replaces a middle line with 3 lines of context', () => {
    const old = Array.from({ length: 20 }, (_, i) => `l${i + 1}`).join('\n')
    const next = old.replace('l10', 'X')
    const r = ok(old, next)
    expect(r.added).toBe(1)
    expect(r.removed).toBe(1)
    expect(r.hunks).toHaveLength(1)
    const h = r.hunks[0]
    expect(h.oldStart).toBe(7)
    expect(h.newStart).toBe(7)
    expect(h.lines.map((l) => l.text)).toEqual(['l7', 'l8', 'l9', 'l10', 'X', 'l11', 'l12', 'l13'])
  })
  it('splits distant changes into separate hunks and merges near ones', () => {
    const old = Array.from({ length: 30 }, (_, i) => `l${i + 1}`)
    const far = [...old]; far[1] = 'A'; far[27] = 'B'
    expect(ok(old.join('\n'), far.join('\n')).hunks).toHaveLength(2)
    const near = [...old]; near[5] = 'A'; near[10] = 'B'
    expect(ok(old.join('\n'), near.join('\n')).hunks).toHaveLength(1)
  })
  it('reports CRLF to LF without line changes', () => {
    const r = ok('a\r\nb\r\n', 'a\nb\n')
    expect(r.hunks).toEqual([])
    expect(r.notes).toEqual(['Line endings changed from CRLF to LF'])
  })
  it('reports BOM change', () => {
    expect(ok('﻿a', 'a').notes).toEqual(['Byte order mark removed'])
  })
  it('splitLines drops the trailing empty line', () => {
    expect(splitLines('a\n\n')).toEqual(['a', ''])
    expect(splitLines('')).toEqual([])
  })
  it('returns tooDifferent past the cap', () => {
    const a = Array.from({ length: 30 }, (_, i) => `a${i}`).join('\n')
    const b = Array.from({ length: 30 }, (_, i) => `b${i}`).join('\n')
    expect(diffLines(a, b, 10).tooDifferent).toBe(true)
    expect(diffLines(a, b).tooDifferent).toBe(false)
  })
  it('default cap is 2000', () => {
    const a = Array.from({ length: 1100 }, (_, i) => `a${i}`).join('\n')
    const b = Array.from({ length: 1100 }, (_, i) => `b${i}`).join('\n')
    expect(diffLines(a, b).tooDifferent).toBe(true)
  })
  it('reconstructs new text from a random-ish edit', () => {
    const a = 'a\nb\nc\nd\ne\nf\ng'
    const b = 'a\nc\nd\nx\ny\ng\nh'
    const r = ok(a, b)
    const out = r.hunks.flatMap((h) => h.lines).filter((l) => l.kind !== 'del').map((l) => l.text)
    expect(out.join('\n')).toBe(b)
    expect(r.added).toBe(3)
    expect(r.removed).toBe(3)
  })
})
