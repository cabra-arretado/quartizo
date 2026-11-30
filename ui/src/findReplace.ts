// Find and replace on plain text. Pure; no DOM.
//
// Case folding: Match case off folds BOTH text and query with a per-UTF-16-code-unit
// fold: each code unit is lowercased with toLowerCase(), and kept as-is if the result
// is not exactly one code unit (e.g. "İ" lowercases to two units, so it is left alone).
// The folded text therefore always has the same length as the original, so match
// offsets map back with no adjustment. Astral characters (surrogate pairs) are not
// folded. "Ärger" matches "ärger"; "İ" only matches "İ".

export interface FindOptions { matchCase: boolean; wholeWord: boolean }
export interface Range { start: number; end: number }

function foldUnits(s: string): string {
  let out = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    const l = c.toLowerCase()
    out += l.length === 1 ? l : c
  }
  return out
}

const WORD = /^[\p{L}\p{N}_]$/u

function codePointBefore(text: string, i: number): string {
  if (i <= 0) return ''
  const lo = text.charCodeAt(i - 1)
  if (lo >= 0xdc00 && lo <= 0xdfff && i >= 2) {
    const hi = text.charCodeAt(i - 2)
    if (hi >= 0xd800 && hi <= 0xdbff) return text.slice(i - 2, i)
  }
  return text[i - 1]
}

function codePointAt(text: string, i: number): string {
  if (i >= text.length) return ''
  const cp = text.codePointAt(i) as number
  return String.fromCodePoint(cp)
}

function isWordBoundary(text: string, start: number, end: number): boolean {
  const before = codePointBefore(text, start)
  const after = codePointAt(text, end)
  return !(before && WORD.test(before)) && !(after && WORD.test(after))
}

/** Non-overlapping matches, scanning from the left. Empty query matches nothing. */
export function findAll(text: string, query: string, opts: FindOptions): Range[] {
  if (query === '') return []
  const hay = opts.matchCase ? text : foldUnits(text)
  const needle = opts.matchCase ? query : foldUnits(query)
  const out: Range[] = []
  let i = 0
  while (i <= hay.length - needle.length) {
    const idx = hay.indexOf(needle, i)
    if (idx < 0) break
    const end = idx + needle.length
    if (opts.wholeWord && !isWordBoundary(text, idx, end)) {
      i = idx + 1
      continue
    }
    out.push({ start: idx, end })
    i = end
  }
  return out
}

export function replaceOne(text: string, range: Range, replacement: string): string {
  return text.slice(0, range.start) + replacement + text.slice(range.end)
}

export function replaceAll(text: string, query: string, replacement: string, opts: FindOptions): { text: string; count: number } {
  const matches = findAll(text, query, opts)
  if (matches.length === 0) return { text, count: 0 }
  let out = ''
  let last = 0
  for (const m of matches) {
    out += text.slice(last, m.start) + replacement
    last = m.end
  }
  return { text: out + text.slice(last), count: matches.length }
}
