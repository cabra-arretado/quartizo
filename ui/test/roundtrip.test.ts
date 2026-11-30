import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderMarkdownBlocks } from '../src/markdown'
import {
  beginBlockEdit, blockEditText, documentContent, openDocument, pendingContent, setNoteTaskChecked, spliceBlockEdit,
} from '../src/notesModel'

const dir = join(__dirname, 'fixtures', 'roundtrip')
const MIXED = new Set(['mixed-endings.md', 'lone-cr.md'])
const fixtures = readdirSync(dir).filter(name => name.endsWith('.md')).sort()

function diffRange(a: string, b: string): { from: number; toA: number } {
  let p = 0
  while (p < a.length && p < b.length && a[p] === b[p]) p++
  let s = 0
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++
  return { from: p, toA: a.length - s }
}

describe('byte-for-byte round trips', () => {
  it('has the expected corpus', () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(15)
  })

  for (const name of fixtures) {
    describe(name, () => {
      // Node keeps a leading BOM as U+FEFF, matching what the API serves.
      const content = readFileSync(join(dir, name), 'utf8')
      const source = { path: name, content, hash: 'h' }
      const doc = openDocument(source)

      if (MIXED.has(name)) {
        it('opens read-only and returns the source verbatim', () => {
          expect(doc.lineEnding).toBe('mixed')
          expect(documentContent(doc)).toBe(content)
          expect(documentContent({ ...doc, text: doc.text + 'x' })).toBe(content)
          expect(pendingContent({ ...doc, text: doc.text + 'x' })).toBeNull()
        })
        return
      }

      it('opens and serializes to the same bytes, so a save is skipped', () => {
        expect(documentContent(doc)).toBe(content)
        expect(pendingContent(doc)).toBeNull()
      })

      const blocks = renderMarkdownBlocks(doc.text, undefined, { editable: true })

      it('leaves text unchanged when a block edit finishes untouched', () => {
        for (const { start, end } of blocks) {
          if (start === undefined || end === undefined) continue
          const edit = beginBlockEdit(doc.text, start, end)
          expect(edit, `block ${start}-${end}`).not.toBeNull()
          const text = spliceBlockEdit(edit!, blockEditText(edit!, doc.text))
          expect(text).toBe(doc.text)
          expect(documentContent({ ...doc, text })).toBe(content)
          // Finishing the edit saves nothing.
          expect(pendingContent({ ...doc, text })).toBeNull()
        }
      })

      it('confines a one-character block edit to the block line range', () => {
        for (const { start, end } of blocks) {
          if (start === undefined || end === undefined) continue
          const edit = beginBlockEdit(doc.text, start, end)!
          const { from, to } = edit
          const block = blockEditText(edit, doc.text)
          const at = [...block].findIndex(ch => ch !== '\n')
          if (at < 0) continue
          const replacement = block[at] === 'Z' ? 'Y' : 'Z'
          const typed = block.slice(0, at) + replacement + block.slice(at + 1)
          const text = spliceBlockEdit(edit, typed)
          expect(blockEditText(edit, text)).toBe(typed)
          const out = documentContent({ ...doc, text })
          expect(pendingContent({ ...doc, text })).toBe(out)
          const lineStart = doc.bom.length + (doc.lineEnding === '\r\n' ? from + doc.text.slice(0, from).split('\n').length - 1 : from)
          const lineEnd = lineStart + (doc.lineEnding === '\r\n' ? to - from + block.split('\n').length - 1 : to - from)
          const range = diffRange(content, out)
          expect(range.from, `block ${start}-${end}`).toBeGreaterThanOrEqual(lineStart)
          expect(range.toA, `block ${start}-${end}`).toBeLessThanOrEqual(lineEnd)
          // Everything outside the block is byte-identical.
          expect(out.slice(0, lineStart)).toBe(content.slice(0, lineStart))
          expect(out.slice(out.length - (content.length - lineEnd))).toBe(content.slice(lineEnd))
        }
      })

      it('toggles each rendered task by exactly one character, and back', () => {
        const lines = new Set<number>()
        for (const { html } of blocks) {
          for (const m of html.matchAll(/data-note-task-line="(\d+)"/g)) lines.add(Number(m[1]))
        }
        for (const line of lines) {
          const original = doc.text
          const checked = /^[ \t]*- \[x\]/.test(original.split('\n')[line])
          const once = setNoteTaskChecked(original, line, !checked)
          expect(once, `line ${line}`).not.toBe(original)
          expect(once.length).toBe(original.length)
          let changed = 0
          for (let i = 0; i < original.length; i++) if (original[i] !== once[i]) changed++
          expect(changed).toBe(1)
          expect(setNoteTaskChecked(once, line, checked)).toBe(original)
          expect(documentContent({ ...doc, text: setNoteTaskChecked(once, line, checked) })).toBe(content)
        }
      })
    })
  }

  it('finds tasks in task fixtures and none inside fences', () => {
    const tasks = (name: string) => {
      const text = openDocument({ path: name, content: readFileSync(join(dir, name), 'utf8'), hash: 'h' }).text
      return renderMarkdownBlocks(text, undefined, { editable: true })
        .flatMap(({ html }) => [...html.matchAll(/data-note-task-line="(\d+)"/g)].map(m => Number(m[1])))
    }
    expect(tasks('crlf.md')).toHaveLength(2)
    expect(tasks('fences.md')).toHaveLength(1)
  })
})
