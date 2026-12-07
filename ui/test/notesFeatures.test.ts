import { describe, expect, it } from 'vitest'
import type { NoteVersion } from '../src/companionApi'
import { detectTrigger, minimalEdit, tagEdit, wikilinkEdit } from '../src/editorSuggest'
import { firstMatchFrom } from '../src/FindBar'
import { historyEntries } from '../src/HistoryPanel'
import { INSERT_ITEMS } from '../src/insertMenu'
import { renderMarkdown, renderMarkdownBlocks } from '../src/markdown'
import { moveProblem } from '../src/MoveDialog'
import {
  blockIndexForLine, countTags, filterNotes, isDirty, lineOfOffset, lineStartOffset, moveSummary, openDocument, sortedTags,
  versionSourceLabel,
} from '../src/notesModel'
import { displayValue, parseTyped } from '../src/PropertiesPane'
import { shortestWikilinkText } from '../src/suggest'
import { makeWikilinkResolver } from '../src/wikilinks'

const notes = [
  { path: 'projects/launch.md', title: 'Launch plan', tags: ['work', 'q4'] },
  { path: 'projects/budget.md', title: 'Budget', tags: ['work'] },
  { path: 'home/garden.md', title: 'Garden', tags: ['home'] },
  { path: 'inbox.md', title: 'Inbox' },
]

describe('sidebar tag filter', () => {
  it('ANDs the title/path search with an exact tag', () => {
    expect(filterNotes(notes, '', null)).toBe(notes)
    expect(filterNotes(notes, '', 'work').map(n => n.path)).toEqual(['projects/launch.md', 'projects/budget.md'])
    expect(filterNotes(notes, 'budget', 'work').map(n => n.path)).toEqual(['projects/budget.md'])
    expect(filterNotes(notes, 'garden', 'work')).toEqual([])
    expect(filterNotes(notes, 'projects', null)).toHaveLength(2)
    // Tags are case-sensitive, as in Kiro Notes.
    expect(filterNotes(notes, '', 'Work')).toEqual([])
  })

  it('counts tags across the catalog and orders them by use', () => {
    const counts = countTags(notes)
    expect(Object.fromEntries(counts)).toEqual({ work: 2, q4: 1, home: 1 })
    expect(sortedTags(counts)).toEqual(['work', 'home', 'q4'])
  })
})

describe('positions', () => {
  const text = 'a\nbb\n\nccc'
  it('maps lines to offsets and back', () => {
    expect([0, 1, 2, 3, 9].map(line => lineStartOffset(text, line))).toEqual([0, 2, 5, 6, 6])
    expect([0, 1, 2, 4, 5, 6, 9, 99].map(offset => lineOfOffset(text, offset))).toEqual([0, 0, 1, 1, 2, 3, 3, 3])
  })

  it('finds the block that shows a line', () => {
    const blocks = [{}, { start: 3, end: 5 }, { start: 6, end: 9 }, { start: 12, end: 13 }]
    expect(blockIndexForLine(blocks, 4)).toBe(1)
    expect(blockIndexForLine(blocks, 5)).toBe(2) // a blank line between blocks: the next one
    expect(blockIndexForLine(blocks, 0)).toBe(1) // frontmatter: the first block
    expect(blockIndexForLine(blocks, 40)).toBe(3)
    expect(blockIndexForLine([{}], 1)).toBe(-1)
  })

  it('agrees with the rendered blocks of a note with frontmatter', () => {
    const source = '---\na: 1\n---\n# Title\n\nPara one\n\n- x\n- y\n'
    const blocks = renderMarkdownBlocks(source)
    expect(blocks[blockIndexForLine(blocks, 5)].html).toContain('Para one')
    expect(blocks[blockIndexForLine(blocks, 1)].html).toContain('Title')
  })
})

describe('drafts', () => {
  it('keeps conflicts and real changes only', () => {
    const doc = openDocument({ path: 'a.md', content: 'x\r\n', hash: 'h' })
    expect(isDirty(undefined)).toBe(false)
    expect(isDirty(doc)).toBe(false)
    expect(isDirty({ ...doc, text: 'y\n' })).toBe(true)
    expect(isDirty({ ...doc, conflict: true })).toBe(true)
  })
})

describe('suggestion triggers and edits', () => {
  it('picks `[[`, then `/`, then `#`', () => {
    expect(detectTrigger('See [[pro', 9)).toEqual({ kind: 'wikilink', query: 'pro', range: { start: 4, end: 9 } })
    expect(detectTrigger('x\n/hea', 6)).toEqual({ kind: 'insert', query: 'hea', range: { start: 2, end: 6 } })
    expect(detectTrigger('a #wo', 5)).toEqual({ kind: 'tag', query: 'wo', range: { start: 2, end: 5 } })
    expect(detectTrigger('a/usr', 5)).toBeNull()
    expect(detectTrigger('# ', 2)).toBeNull()
  })

  it('finds the smallest replacement', () => {
    expect(minimalEdit('abc', 'abXc')).toEqual({ start: 2, end: 2, insert: 'X' })
    expect(minimalEdit('/h1', '# ')).toEqual({ start: 0, end: 3, insert: '# ' })
    expect(minimalEdit('same', 'same')).toEqual({ start: 4, end: 4, insert: '' })
    expect(minimalEdit('aaa', 'aa')).toEqual({ start: 2, end: 3, insert: '' })
    // Applying it rebuilds the target for every insert item.
    const text = 'Intro\n/ta\nTail'
    const range = { start: 6, end: 9 }
    for (const item of INSERT_ITEMS) {
      const result = item.apply(text, range, new Date(2026, 0, 2))
      const edit = minimalEdit(text, result.text)
      expect(text.slice(0, edit.start) + edit.insert + text.slice(edit.end), item.id).toBe(result.text)
    }
  })

  it('inserts the shortest unambiguous wikilink and reuses a closing `]]`', () => {
    const catalog = [...notes, { path: 'old/budget.md', title: 'Old budget' }]
    const resolve = makeWikilinkResolver(catalog)
    const byPath = (t: string) => resolve(t)?.path ?? null
    expect(shortestWikilinkText(catalog[0], byPath)).toBe('Launch plan')
    // "Budget" is a title, but the stem "budget" is shared; the title still resolves uniquely.
    expect(shortestWikilinkText(catalog[1], byPath)).toBe('Budget')
    expect(shortestWikilinkText(catalog[4], byPath)).toBe('Old budget')
    const text = 'See [[lau]] now'
    expect(wikilinkEdit(text, { start: 4, end: 9 }, 'Launch plan')).toEqual({ start: 4, end: 11, insert: '[[Launch plan]]' })
    expect(wikilinkEdit('See [[lau', { start: 4, end: 9 }, 'Launch plan')).toEqual({ start: 4, end: 9, insert: '[[Launch plan]]' })
    expect(tagEdit({ start: 2, end: 5 }, 'work')).toEqual({ start: 2, end: 5, insert: '#work' })
  })
})

describe('tag chips in the preview', () => {
  it('renders clickable chips, plain spans inside links, and nothing in code', () => {
    const html = renderMarkdown('Hello #work and [see #x](https://example.com) `#code`')
    expect(html).toContain('<button type="button" class="qz-tag" data-tag="work">#work</button>')
    expect(html).toContain('<span class="qz-tag" data-tag="x">#x</span>')
    expect(html).not.toContain('data-tag="code"')
  })

  it('escapes tag text and leaves wikilinks alone', () => {
    const html = renderMarkdown('[[a#b]] #ok')
    expect(html).not.toContain('data-tag="b"')
    expect(html).toContain('data-tag="ok"')
  })
})

describe('find', () => {
  it('starts at the first match at or after the caret', () => {
    const matches = [{ start: 2 }, { start: 10 }, { start: 20 }]
    expect(firstMatchFrom(matches, 0)).toBe(0)
    expect(firstMatchFrom(matches, 11)).toBe(2)
    expect(firstMatchFrom(matches, 25)).toBe(0)
    expect(firstMatchFrom([], 3)).toBe(-1)
  })
})

describe('history', () => {
  const version = (id: number, hash: string | null, prevHash: string | null, source = 'quartizo', extra: Partial<NoteVersion> = {}): NoteVersion => ({
    id, hash, prevHash, seenAt: id * 1000, source, turnId: null, summary: null, size: 10, hasContent: hash !== null, ...extra,
  })

  it('labels sources with the glossary wording', () => {
    expect(['quartizo', 'restore', 'agent', 'during-agent', 'disk'].map(versionSourceLabel)).toEqual([
      'You, in Quartizo', 'Restored', 'Notes agent', 'Changed while the Notes agent was working', 'Changed on disk',
    ])
  })

  it('adds the version before the oldest change once the list is complete', () => {
    const versions = [version(3, 'c', 'b', 'agent'), version(2, 'b', 'a', 'disk', { hasContent: false, size: 2_000_000 })]
    expect(historyEntries(versions, false).map(e => e.key)).toEqual(['3', '2'])
    const entries = historyEntries(versions, true)
    expect(entries.map(e => [e.key, e.hash, e.source])).toEqual([['3', 'c', 'agent'], ['2', 'b', 'disk'], ['before-2', 'a', 'baseline']])
    expect(entries[1].hasContent).toBe(false)
    expect(entries[2].seenAt).toBeNull()
  })

  it('marks created and deleted versions, and adds nothing before a creation', () => {
    const entries = historyEntries([version(5, null, 'x'), version(4, 'x', null, 'disk'), version(1, 'z', null, 'baseline')], true)
    expect(entries.map(e => [e.key, e.created, e.deleted])).toEqual([['5', false, true], ['4', true, false]])
  })
})

describe('move', () => {
  it('summarizes the result', () => {
    expect(moveSummary({ updated: ['a.md'], skipped: [], failed: [] }, false)).toBe('Moved.')
    expect(moveSummary({ updated: ['a.md', 'b.md'], skipped: [], failed: [] }, true)).toBe('Moved. Updated links in 2 notes.')
    expect(moveSummary({ updated: ['a.md'], skipped: [{ reason: 'changed' }], failed: [] }, true))
      .toBe('Moved. Updated links in 1 note, 1 skipped (changed on disk).')
    expect(moveSummary({ updated: [], skipped: [{ reason: 'not_utf8' }], failed: [{}] }, true))
      .toBe('Moved. Updated links in 0 notes, 1 skipped (changed on disk or unreadable), 1 failed.')
  })

  it('explains the backend errors', () => {
    expect(moveProblem({ code: 'exists', message: 'x' }).message).toMatch(/already exists/)
    expect(moveProblem({ code: 'unlinkable_path', message: 'x' }).message).toMatch(/without updating links/)
    expect(moveProblem({ code: 'other', message: 'kept' }).message).toBe('kept')
  })
})

describe('properties', () => {
  it('parses typed values by kind', () => {
    expect(parseTyped('number', ' 3.5 ')).toBe(3.5)
    expect(parseTyped('number', 'x')).toBeNull()
    expect(parseTyped('number', '')).toBeNull()
    expect(parseTyped('bool', 'true')).toBe(true)
    expect(parseTyped('date', '2026-11-30')).toBe('2026-11-30')
    expect(parseTyped('date', '30/11/2026')).toBeNull()
    expect(parseTyped('list', 'a, b,,c ')).toEqual(['a', 'b', 'c'])
    expect(parseTyped('string', ' keep ')).toBe(' keep ')
  })

  it('shows values as text', () => {
    expect(displayValue({ kind: 'list', value: ['a', 2, true] })).toBe('a, 2, true')
    expect(displayValue({ kind: 'bool', value: false })).toBe('No')
    expect(displayValue({ kind: 'other', value: null })).toBe('(edit in Raw)')
    expect(displayValue({ kind: 'number', value: 0 })).toBe('0')
  })
})
