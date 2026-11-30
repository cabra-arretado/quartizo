// Slash insert menu: item list, filtering and trigger detection. Pure; no DOM.

export interface TextRange { start: number; end: number }

export interface InsertResult {
  text: string
  caret: number
  /** Set by "Link to note": the caller should open the wikilink suggestions. */
  openWikilinkSuggest?: true
}

export interface InsertItem {
  id: string
  label: string
  keywords: string[]
  apply: (text: string, range: TextRange, now?: Date) => InsertResult
}

function replaceWith(text: string, range: TextRange, insert: string, caretOffset = insert.length): InsertResult {
  return {
    text: text.slice(0, range.start) + insert + text.slice(range.end),
    caret: range.start + caretOffset,
  }
}

const prefix = (insert: string) => (text: string, range: TextRange) => replaceWith(text, range, insert)

function divider(text: string, range: TextRange): InsertResult {
  const before = text.slice(0, range.start)
  const lineStart = before.lastIndexOf('\n') + 1
  const pre = before.slice(0, lineStart)
  // A blank line before keeps `---` from being frontmatter (document start) or a setext underline.
  const lead = pre === '' || !pre.endsWith('\n\n') ? '\n' : ''
  let tail = text.slice(range.end)
  if (tail.startsWith('\n')) tail = tail.slice(1)
  const head = pre + lead + '---\n'
  const blank = tail.startsWith('\n')
  const out = head + (blank ? '' : '\n') + tail
  return { text: out, caret: head.length + (blank ? 0 : 1) }
}

function pad(n: number): string { return String(n).padStart(2, '0') }
export function formatDate(d: Date): string { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` }

export const INSERT_ITEMS: readonly InsertItem[] = [
  { id: 'h1', label: 'Heading 1', keywords: ['h1', 'heading', 'title'], apply: prefix('# ') },
  { id: 'h2', label: 'Heading 2', keywords: ['h2', 'heading', 'subtitle'], apply: prefix('## ') },
  { id: 'h3', label: 'Heading 3', keywords: ['h3', 'heading'], apply: prefix('### ') },
  { id: 'todo', label: 'TODO', keywords: ['todo', 'task', 'checkbox', 'checklist'], apply: prefix('- [ ] ') },
  { id: 'bullet', label: 'Bullet list', keywords: ['bullet', 'list', 'ul', 'unordered'], apply: prefix('- ') },
  { id: 'numbered', label: 'Numbered list', keywords: ['numbered', 'list', 'ol', 'ordered'], apply: prefix('1. ') },
  { id: 'quote', label: 'Quote', keywords: ['quote', 'blockquote', 'cite'], apply: prefix('> ') },
  { id: 'code', label: 'Code block', keywords: ['code', 'fence', 'snippet'], apply: (t, r) => replaceWith(t, r, '```\n\n```', 4) },
  {
    id: 'table',
    label: 'Table',
    keywords: ['table', 'grid'],
    apply: (t, r) => replaceWith(t, r, '| Column | Column |\n| --- | --- |\n|  |  |\n|  |  |', 2),
  },
  { id: 'divider', label: 'Divider', keywords: ['divider', 'rule', 'hr', 'line', 'separator'], apply: divider },
  {
    id: 'link',
    label: 'Link to note',
    keywords: ['link', 'note', 'wikilink', 'wiki'],
    apply: (t, r) => ({ ...replaceWith(t, r, '[['), openWikilinkSuggest: true as const }),
  },
  {
    id: 'date',
    label: "Today's date",
    keywords: ['date', 'today', 'now'],
    apply: (t, r, now = new Date()) => replaceWith(t, r, formatDate(now)),
  },
]

/** Items whose label or keywords match: prefix matches first, then substring; stable. */
export function filterInsertItems(query: string): InsertItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return [...INSERT_ITEMS]
  const tier = (item: InsertItem): number => {
    const names = [item.label.toLowerCase(), ...item.label.toLowerCase().split(/\s+/), ...item.keywords]
    if (names.some((n) => n.startsWith(q))) return 0
    if (names.some((n) => n.includes(q))) return 1
    return 2
  }
  return INSERT_ITEMS.map((item, i) => ({ item, i, t: tier(item) }))
    .filter((x) => x.t < 2)
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map((x) => x.item)
}

/** `/` at line start (after optional spaces or tabs) followed by letters up to the caret. */
export function slashTrigger(text: string, caret: number): { query: string; range: TextRange } | null {
  if (caret < 1 || caret > text.length) return null
  const lineStart = text.lastIndexOf('\n', caret - 1) + 1
  const m = /^([ \t]*)\/(\p{L}*)$/u.exec(text.slice(lineStart, caret))
  if (!m) return null
  return { query: m[2], range: { start: lineStart + m[1].length, end: caret } }
}
