import { describe, expect, it } from 'vitest'
import { findAll, replaceAll, replaceOne } from '../src/findReplace'

const ci = { matchCase: false, wholeWord: false }
const cs = { matchCase: true, wholeWord: false }
const ww = { matchCase: false, wholeWord: true }

describe('findAll', () => {
  it('empty query or text gives nothing', () => {
    expect(findAll('abc', '', ci)).toEqual([])
    expect(findAll('', 'a', ci)).toEqual([])
  })
  it('non-overlapping from the left', () => {
    expect(findAll('aaa', 'aa', ci)).toEqual([{ start: 0, end: 2 }])
    expect(findAll('aaaa', 'aa', ci)).toHaveLength(2)
  })
  it('match case', () => {
    expect(findAll('Foo foo', 'foo', cs)).toEqual([{ start: 4, end: 7 }])
    expect(findAll('Foo foo', 'foo', ci)).toHaveLength(2)
  })
  it('folds non-ASCII', () => {
    expect(findAll('Ärger ärger', 'ÄRGER', ci)).toEqual([{ start: 0, end: 5 }, { start: 6, end: 11 }])
    expect(findAll('Ärger ärger', 'Ärger', cs)).toEqual([{ start: 0, end: 5 }])
  })
  it('keeps ranges aligned with a length-changing lowercase', () => {
    expect('İ'.toLowerCase().length).toBe(2)
    const text = 'İx İx x'
    const ms = findAll(text, 'x', ci)
    expect(ms.map((m) => text.slice(m.start, m.end))).toEqual(['x', 'x', 'x'])
    expect(ms.map((m) => m.start)).toEqual([1, 4, 6])
    expect(findAll(text, 'İx', ci)).toEqual([{ start: 0, end: 2 }, { start: 3, end: 5 }])
    expect(findAll(text, 'ix', ci)).toEqual([])
  })
  it('whole word uses Unicode letters, digits and underscore', () => {
    const text = 'cat concat cat_ cats éat cat. 9cat cat'
    const ms = findAll(text, 'cat', ww)
    expect(ms.map((m) => m.start)).toEqual([0, 25, 35])
    expect(findAll('Ärger', 'rger', ww)).toEqual([])
    expect(findAll('(Ärger)', 'ärger', ww)).toHaveLength(1)
  })
  it('whole word treats astral letters as word characters', () => {
    expect(findAll('𝒳cat', 'cat', ww)).toEqual([])
  })
})

describe('replace', () => {
  it('replaceAll counts and replaces', () => {
    expect(replaceAll('a-A-a', 'a', 'bb', ci)).toEqual({ text: 'bb-bb-bb', count: 3 })
    expect(replaceAll('a-A-a', 'a', 'x', cs)).toEqual({ text: 'x-A-x', count: 2 })
    expect(replaceAll('abc', 'z', 'x', ci)).toEqual({ text: 'abc', count: 0 })
    expect(replaceAll('aaa', 'aa', 'b', ci)).toEqual({ text: 'ba', count: 1 })
  })
  it('replacement is literal', () => {
    expect(replaceAll('a', 'a', '$&$1', ci).text).toBe('$&$1')
  })
  it('replaceOne', () => {
    expect(replaceOne('hello world', { start: 6, end: 11 }, 'there')).toBe('hello there')
  })
})
