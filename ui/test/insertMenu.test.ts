import { describe, expect, it } from 'vitest'
import { filterInsertItems, INSERT_ITEMS, slashTrigger } from '../src/insertMenu'

const run = (id: string, text: string, query = '/x', now?: Date) => {
  const start = text.indexOf(query)
  const item = INSERT_ITEMS.find((i) => i.id === id)!
  return item.apply(text, { start, end: start + query.length }, now)
}

describe('insert items', () => {
  it('has the expected ids', () => {
    expect(INSERT_ITEMS.map((i) => i.id)).toEqual(
      ['h1', 'h2', 'h3', 'todo', 'bullet', 'numbered', 'quote', 'code', 'table', 'divider', 'link', 'date'])
  })
  it.each([
    ['h1', '# '], ['h2', '## '], ['h3', '### '], ['todo', '- [ ] '], ['bullet', '- '], ['numbered', '1. '], ['quote', '> '],
  ])('%s inserts a prefix', (id, p) => {
    expect(run(id, 'a\n/x\nb')).toEqual({ text: `a\n${p}\nb`, caret: 2 + p.length })
  })
  it('code block puts the caret inside the fence', () => {
    const r = run('code', '/x')
    expect(r.text).toBe('```\n\n```')
    expect(r.caret).toBe(4)
  })
  it('table is a 2x2 skeleton', () => {
    const r = run('table', '/x')
    expect(r.text.split('\n')).toHaveLength(4)
    expect(r.text.startsWith('| Column | Column |\n| --- | --- |')).toBe(true)
    expect(r.caret).toBe(2)
  })
  it('link to note inserts [[ and flags suggestions', () => {
    expect(run('link', 'x /x')).toEqual({ text: 'x [[', caret: 4, openWikilinkSuggest: true })
  })
  it('date uses local YYYY-MM-DD', () => {
    expect(run('date', '/x', '/x', new Date(2026, 0, 5))).toEqual({ text: '2026-01-05', caret: 10 })
  })
  it('divider at document start gets a blank line before it', () => {
    const r = run('divider', '/x')
    expect(r.text).toBe('\n---\n\n')
    expect(r.caret).toBe(r.text.length)
  })
  it('divider at document start before more text is not frontmatter', () => {
    const r = run('divider', '/x\ntitle: a\n---\n')
    expect(r.text.startsWith('\n---\n')).toBe(true)
    expect(r.text).toBe('\n---\n\ntitle: a\n---\n')
  })
  it('divider after a paragraph is not a setext heading', () => {
    expect(run('divider', 'para\n/x\nnext').text).toBe('para\n\n---\n\nnext')
  })
  it('divider after a blank line adds no extra blank', () => {
    const r = run('divider', 'para\n\n/x\n\nnext')
    expect(r.text).toBe('para\n\n---\n\nnext')
    expect(r.caret).toBe('para\n\n---\n'.length)
  })
  it('divider drops leading whitespace of its line', () => {
    expect(run('divider', 'a\n\n  /x').text).toBe('a\n\n---\n\n')
  })
})

describe('filterInsertItems', () => {
  it('empty returns all', () => expect(filterInsertItems('')).toHaveLength(INSERT_ITEMS.length))
  it('matches label prefix first', () => {
    expect(filterInsertItems('he').map((i) => i.id).slice(0, 3)).toEqual(['h1', 'h2', 'h3'])
  })
  it('matches keywords and is case-insensitive', () => {
    expect(filterInsertItems('CHECK').map((i) => i.id)).toEqual(['todo'])
    expect(filterInsertItems('zzz')).toEqual([])
  })
  it('substring ranks after prefix', () => {
    const ids = filterInsertItems('list').map((i) => i.id)
    expect(ids.slice(0, 2)).toEqual(['bullet', 'numbered'])
  })
})

describe('slashTrigger', () => {
  it('detects at line start', () => {
    expect(slashTrigger('/', 1)).toEqual({ query: '', range: { start: 0, end: 1 } })
    expect(slashTrigger('a\n/hea', 6)).toEqual({ query: 'hea', range: { start: 2, end: 6 } })
  })
  it('allows leading whitespace', () => {
    expect(slashTrigger('  \t/to', 6)).toEqual({ query: 'to', range: { start: 3, end: 6 } })
  })
  it('rejects mid-line, spaces, paths and digits', () => {
    expect(slashTrigger('see /usr', 8)).toBeNull()
    expect(slashTrigger('/usr/bin', 8)).toBeNull()
    expect(slashTrigger('/he lp', 6)).toBeNull()
    expect(slashTrigger('/h1', 3)).toBeNull()
    expect(slashTrigger('abc', 3)).toBeNull()
    expect(slashTrigger('', 0)).toBeNull()
  })
  it('only considers text before the caret', () => {
    expect(slashTrigger('/he rest', 3)).toEqual({ query: 'he', range: { start: 0, end: 3 } })
  })
})
