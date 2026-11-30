// Trigger detection and ranking for wikilink and tag autocomplete. Pure; no DOM.

export interface Trigger { query: string; range: { start: number; end: number } }
export interface NoteRef { path: string; title: string }

export const MAX_WIKILINK_QUERY = 256

/** `[[` followed by up to 256 characters with no `]`, `[` or newline before the caret. */
export function wikilinkTrigger(text: string, caret: number): Trigger | null {
  if (caret < 2 || caret > text.length) return null
  const open = text.lastIndexOf('[[', caret - 2)
  if (open < 0) return null
  const query = text.slice(open + 2, caret)
  if (query.length > MAX_WIKILINK_QUERY || /[\][\r\n]/.test(query)) return null
  return { query, range: { start: open, end: caret } }
}

/** `#` after whitespace, `(` or line start, then tag characters up to the caret. */
export function tagTrigger(text: string, caret: number): Trigger | null {
  if (caret < 1 || caret > text.length) return null
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1
  const m = /(?:^|[\s(])#([\p{L}\p{N}\p{M}_/-]*)$/u.exec(text.slice(lineStart, caret))
  if (!m) return null
  const query = m[1]
  if (query === '') {
    // `# ` is a heading, not a tag.
    if (text[caret] === ' ' || text[caret] === '\t') return null
  } else if (!/^[\p{L}\p{N}]/u.test(query)) {
    return null
  }
  return { query, range: { start: caret - query.length - 1, end: caret } }
}

function stemOf(path: string): string {
  const noExt = path.replace(/\.md$/i, '')
  return noExt.slice(noExt.lastIndexOf('/') + 1)
}

/** Title prefix, then file-stem prefix, then path substring (case-insensitive); stable within tiers. */
export function rankNotes<T extends NoteRef>(notes: readonly T[], query: string, limit = 20): T[] {
  const q = query.toLowerCase()
  const scored: { note: T; tier: number; i: number }[] = []
  notes.forEach((note, i) => {
    let tier = -1
    if (note.title.toLowerCase().startsWith(q)) tier = 0
    else if (stemOf(note.path).toLowerCase().startsWith(q)) tier = 1
    else if (note.path.toLowerCase().includes(q)) tier = 2
    if (tier >= 0) scored.push({ note, tier, i })
  })
  scored.sort((a, b) => a.tier - b.tier || a.i - b.i)
  return scored.slice(0, limit).map((s) => s.note)
}

/** Prefix matches first, then substring; within a tier by frequency, then name. */
export function rankTags(counts: ReadonlyMap<string, number> | Record<string, number>, query: string, limit = 20): string[] {
  const entries = counts instanceof Map ? [...counts.entries()] : Object.entries(counts)
  const q = query.toLowerCase()
  const scored: { tag: string; count: number; tier: number }[] = []
  for (const [tag, count] of entries) {
    const l = tag.toLowerCase()
    const tier = l.startsWith(q) ? 0 : l.includes(q) ? 1 : -1
    if (tier >= 0) scored.push({ tag, count, tier })
  }
  scored.sort((a, b) => a.tier - b.tier || b.count - a.count || (a.tag < b.tag ? -1 : a.tag > b.tag ? 1 : 0))
  return scored.slice(0, limit).map((s) => s.tag)
}

const MAX_TARGET_UNITS = 256

function writable(text: string): boolean {
  return !!text && text.trim() === text && !/[|[\]\r\n]/.test(text) && text.length <= MAX_TARGET_UNITS
}

/**
 * Shortest wikilink text that `resolve` maps back to this note: title, then file stem,
 * then the path. Mirrors `_link_text` in backend/note_links.py for the path forms: a nested
 * note tries the path without `.md` then with it; a root note only the full name, since the
 * bare form would be read as a name. Candidates containing `[`, `]`, `|` or a newline are skipped.
 * `resolve` returns the resolved note's path, or null when missing or ambiguous.
 * Last resort (nothing resolves): the first path form.
 */
export function shortestWikilinkText(note: NoteRef, resolve: (target: string) => string | null): string {
  const bare = note.path.replace(/\.md$/i, '')
  const paths = bare.includes('/') ? [bare, note.path] : [note.path]
  for (const candidate of [note.title, stemOf(note.path), ...paths]) {
    if (writable(candidate) && resolve(candidate) === note.path) return candidate
  }
  return paths[0]
}
