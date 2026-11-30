import { describe, expect, it } from 'vitest'
import { rankNotes, rankTags, shortestWikilinkText, tagTrigger, wikilinkTrigger } from '../src/suggest'

describe('wikilinkTrigger', () => {
  it('detects [[ with query', () => {
    expect(wikilinkTrigger('see [[pro', 9)).toEqual({ query: 'pro', range: { start: 4, end: 9 } })
    expect(wikilinkTrigger('[[', 2)).toEqual({ query: '', range: { start: 0, end: 2 } })
  })
  it('rejects closed, nested and multi-line', () => {
    expect(wikilinkTrigger('[[a]] b', 7)).toBeNull()
    expect(wikilinkTrigger('[[a\nb', 5)).toBeNull()
    expect(wikilinkTrigger('[[a[b', 5)).toBeNull()
    expect(wikilinkTrigger('[a', 2)).toBeNull()
  })
  it('uses the last [[ in a run', () => {
    expect(wikilinkTrigger('[[[a', 4)).toEqual({ query: 'a', range: { start: 1, end: 4 } })
  })
  it('caps the query at 256 characters', () => {
    expect(wikilinkTrigger('[[' + 'a'.repeat(256), 258)).not.toBeNull()
    expect(wikilinkTrigger('[[' + 'a'.repeat(257), 259)).toBeNull()
  })
  it('ignores text after the caret', () => {
    expect(wikilinkTrigger('[[ab]] x', 3)).toEqual({ query: 'a', range: { start: 0, end: 3 } })
  })
})

describe('tagTrigger', () => {
  it('detects at line start, after space and after (', () => {
    expect(tagTrigger('#ab', 3)).toEqual({ query: 'ab', range: { start: 0, end: 3 } })
    expect(tagTrigger('x #a/b-c_d', 10)).toEqual({ query: 'a/b-c_d', range: { start: 2, end: 10 } })
    expect(tagTrigger('(#é', 3)).toEqual({ query: 'é', range: { start: 1, end: 3 } })
    expect(tagTrigger('a\n#1', 4)).toEqual({ query: '1', range: { start: 2, end: 4 } })
  })
  it('bare # triggers at the end but not before a space', () => {
    expect(tagTrigger('x #', 3)).toEqual({ query: '', range: { start: 2, end: 3 } })
    expect(tagTrigger('# title', 1)).toBeNull()
  })
  it('rejects mid-word, headings and bad first char', () => {
    expect(tagTrigger('a#b', 3)).toBeNull()
    expect(tagTrigger('## h', 4)).toBeNull()
    expect(tagTrigger('x #_a', 5)).toBeNull()
    expect(tagTrigger('x #-a', 5)).toBeNull()
    expect(tagTrigger('http://x/#frag', 14)).toBeNull()
  })
  it('accepts combining marks inside tags', () => {
    expect(tagTrigger('#éx', 4)?.query).toBe('éx')
  })
})

describe('rankNotes', () => {
  const notes = [
    { path: 'a/zeta.md', title: 'Project plan' },
    { path: 'b/project.md', title: 'Other' },
    { path: 'c/notes.md', title: 'Project ideas' },
    { path: 'projects/x.md', title: 'X' },
    { path: 'd/none.md', title: 'None' },
  ]
  it('ranks title prefix, stem prefix, then path substring', () => {
    expect(rankNotes(notes, 'PROJ').map((n) => n.path)).toEqual(['a/zeta.md', 'c/notes.md', 'b/project.md', 'projects/x.md'])
  })
  it('empty query returns all in order, limited', () => {
    expect(rankNotes(notes, '')).toHaveLength(5)
    expect(rankNotes(notes, '', 2).map((n) => n.path)).toEqual(['a/zeta.md', 'b/project.md'])
  })
  it('path substring matches directories', () => {
    expect(rankNotes(notes, 'rojects/').map((n) => n.path)).toEqual(['projects/x.md'])
  })
})

describe('rankTags', () => {
  const counts = new Map([['work', 3], ['workout', 9], ['homework', 20], ['art', 1]])
  it('prefix then frequency, substring last', () => {
    expect(rankTags(counts, 'work')).toEqual(['workout', 'work', 'homework'])
  })
  it('accepts a record and limit', () => {
    expect(rankTags({ a1: 1, a2: 2, b: 5 }, 'a', 1)).toEqual(['a2'])
    expect(rankTags({ b: 5, a: 5 }, '')).toEqual(['a', 'b'])
  })
})

describe('shortestWikilinkText', () => {
  const note = { path: 'dir/My Note.md', title: 'Big Title' }
  const resolverFor = (map: Record<string, string>) => (t: string) => map[t] ?? null
  it('prefers the title', () => {
    expect(shortestWikilinkText(note, resolverFor({ 'Big Title': note.path }))).toBe('Big Title')
  })
  it('falls back to stem when the title is ambiguous', () => {
    expect(shortestWikilinkText(note, resolverFor({ 'My Note': note.path }))).toBe('My Note')
  })
  it('falls back to the path without .md', () => {
    expect(shortestWikilinkText(note, resolverFor({ 'dir/My Note': note.path }))).toBe('dir/My Note')
    expect(shortestWikilinkText(note, () => null)).toBe('dir/My Note')
  })
  it('skips candidates resolving to another note', () => {
    expect(shortestWikilinkText(note, resolverFor({ 'Big Title': 'other.md', 'My Note': note.path }))).toBe('My Note')
  })
  it('skips titles that cannot be written inside a wikilink', () => {
    for (const title of ['A|B', 'A]B', 'A[B', 'A\nB']) {
      expect(shortestWikilinkText({ path: 'dir/My Note.md', title }, t => (t === title || t === 'My Note' ? 'dir/My Note.md' : null))).toBe('My Note')
    }
  })
  it('uses name.md for a root note whose path is the fallback', () => {
    const root = { path: 'Plan.md', title: 'x|y' }
    expect(shortestWikilinkText(root, () => null)).toBe('Plan.md')
    expect(shortestWikilinkText(root, t => (t === 'Plan.md' ? 'Plan.md' : null))).toBe('Plan.md')
  })
})
