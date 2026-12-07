import type { NoteEntry, SourceNote } from './companionApi'

export interface NoteTree {
  folders: Map<string, NoteTree>
  notes: NoteEntry[]
}

export function makeNoteTree(notes: readonly NoteEntry[]): NoteTree {
  const root: NoteTree = { folders: new Map(), notes: [] }
  for (const note of notes) {
    let parent = root
    for (const name of note.path.split('/').slice(0, -1)) {
      let folder = parent.folders.get(name)
      if (!folder) {
        folder = { folders: new Map(), notes: [] }
        parent.folders.set(name, folder)
      }
      parent = folder
    }
    parent.notes.push(note)
  }
  return root
}

export interface NoteDocument {
  source: SourceNote
  text: string
  bom: string
  lineEnding: '\n' | '\r\n' | 'mixed'
  conflict?: boolean
}

/** A textarea normalizes newlines. Preserve the file's uniform style and BOM on save. */
export function openDocument(source: SourceNote): NoteDocument {
  const bom = source.content.startsWith('\ufeff') ? '\ufeff' : ''
  const body = source.content.slice(bom.length)
  const other = body.replace(/\r\n/g, '')
  const hasCrlf = other.length !== body.length
  const lineEnding = other.includes('\r') || (hasCrlf && other.includes('\n')) ? 'mixed' : hasCrlf ? '\r\n' : '\n'
  return { source, text: body.replace(/\r\n?/g, '\n'), bom, lineEnding }
}

export function documentContent(doc: NoteDocument): string {
  if (doc.lineEnding === 'mixed') return doc.source.content
  return doc.bom + (doc.lineEnding === '\r\n' ? doc.text.replace(/\n/g, '\r\n') : doc.text)
}

/** Map a nonempty range of normalized source lines to its content, excluding the final newline. */
export function noteBlockOffsets(text: string, start: number, end: number): { from: number; to: number } | null {
  const lines = text.split('\n')
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start || end > lines.length) return null
  let from = 0
  for (let line = 0; line < start; line++) from += lines[line].length + 1
  let to = from + lines[start].length
  for (let line = start + 1; line < end; line++) to += 1 + lines[line].length
  return { from, to }
}

/** Change only the marker of a task on the specified normalized source line. */
export function setNoteTaskChecked(text: string, line: number, checked: boolean): string {
  const offsets = noteBlockOffsets(text, line, line + 1)
  if (!offsets) return text
  const match = /^([ \t]*- \[)( |x)(\] )/.exec(text.slice(offsets.from, offsets.to))
  if (!match) return text
  const marker = offsets.from + match[1].length
  return text.slice(0, marker) + (checked ? 'x' : ' ') + text.slice(marker + 1)
}

// --- Saving -----------------------------------------------------------------------------------

/** The content a save of `doc` would write, or null when it matches the file (the save is skipped). */
export function pendingContent(doc: NoteDocument): string | null {
  const content = documentContent(doc)
  return content === doc.source.content ? null : content
}

/** A draft worth keeping: in conflict, or different from the file. */
export function isDirty(draft: NoteDocument | undefined): draft is NoteDocument {
  return !!draft && (!!draft.conflict || pendingContent(draft) !== null)
}

// --- Block editing ----------------------------------------------------------------------------

/** One block of the rendered view open as Markdown: its line range, offsets and the text it opened on. */
export interface BlockEdit {
  start: number
  end: number
  from: number
  to: number
  original: string
}

export function beginBlockEdit(text: string, start: number, end: number): BlockEdit | null {
  const offsets = noteBlockOffsets(text, start, end)
  return offsets ? { start, end, ...offsets, original: text } : null
}

/** The block's current Markdown inside the whole note text, which only that block changes. */
export function blockEditText(edit: BlockEdit, text: string): string {
  return text.slice(edit.from, text.length - (edit.original.length - edit.to))
}

/** The whole note text with the block replaced; everything around it is the text it opened on. */
export function spliceBlockEdit(edit: BlockEdit, blockText: string): string {
  return edit.original.slice(0, edit.from) + blockText + edit.original.slice(edit.to)
}

// --- Sidebar filter and tags ------------------------------------------------------------------

/** Title or path substring (lowercase `query`) AND, when set, an exact tag. */
export function filterNotes<T extends NoteEntry>(notes: readonly T[], query: string, tag: string | null): T[] {
  if (!query && !tag) return notes as T[]
  return notes.filter(note => (!tag || (note.tags ?? []).includes(tag))
    && (!query || note.title.toLowerCase().includes(query) || note.path.toLowerCase().includes(query)))
}

/** How many notes use each tag. */
export function countTags(notes: readonly NoteEntry[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const note of notes) for (const tag of note.tags ?? []) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  return counts
}

/** Tags by use, most used first, then by name. */
export function sortedTags(counts: ReadonlyMap<string, number>): string[] {
  return [...counts].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map(([tag]) => tag)
}

// --- Positions --------------------------------------------------------------------------------

/** Offset of the start of normalized line `line` (clamped). */
export function lineStartOffset(text: string, line: number): number {
  let offset = 0
  for (let i = 0; i < line; i++) {
    const next = text.indexOf('\n', offset)
    if (next < 0) return offset
    offset = next + 1
  }
  return offset
}

/** The 0-based line of an offset. */
export function lineOfOffset(text: string, offset: number): number {
  let line = 0
  const end = Math.min(Math.max(0, offset), text.length)
  for (let i = text.indexOf('\n'); i >= 0 && i < end; i = text.indexOf('\n', i + 1)) line++
  return line
}

/**
 * The rendered block that shows `line`: the one whose [start, end) holds it, else the first that
 * starts after it, else the last block with a range. -1 when no block has a range.
 */
export function blockIndexForLine(blocks: readonly { start?: number; end?: number }[], line: number): number {
  let after = -1
  let last = -1
  blocks.forEach((block, index) => {
    if (block.start === undefined || block.end === undefined) return
    last = index
    if (after < 0 && block.start > line) after = index
  })
  const inside = blocks.findIndex(block => block.start !== undefined && block.end !== undefined && block.start <= line && line < block.end)
  return inside >= 0 ? inside : after >= 0 ? after : last
}

// --- History and move wording -----------------------------------------------------------------

const SOURCE_LABELS: Record<string, string> = {
  quartizo: 'You, in Quartizo',
  restore: 'Restored',
  agent: 'Notes agent',
  'during-agent': 'Changed while the Notes agent was working',
  disk: 'Changed on disk',
  baseline: 'Earliest kept version',
}

export function versionSourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source
}

/** Versions above this size are listed but their content is not kept (backend/history.py). */
export const MAX_KEPT_VERSION_BYTES = 1024 * 1024

export function moveSummary(result: { updated: readonly string[]; skipped: readonly { reason: string }[]; failed: readonly unknown[] }, updateLinks: boolean): string {
  if (!updateLinks) return 'Moved.'
  const notes = (n: number) => `${n} ${n === 1 ? 'note' : 'notes'}`
  const parts = [`Updated links in ${notes(result.updated.length)}`]
  if (result.skipped.length) {
    const changed = result.skipped.every(item => item.reason === 'changed')
    parts.push(`${result.skipped.length} skipped (${changed ? 'changed on disk' : 'changed on disk or unreadable'})`)
  }
  if (result.failed.length) parts.push(`${result.failed.length} failed`)
  return `Moved. ${parts.join(', ')}.`
}
