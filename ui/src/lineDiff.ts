// Myers O(ND) line diff on LF-normalized text. Pure; no DOM.

export type DiffKind = 'same' | 'add' | 'del'

export interface DiffLine {
  kind: DiffKind
  text: string
  /** 1-based line number in the old text (same, del). */
  oldLine?: number
  /** 1-based line number in the new text (same, add). */
  newLine?: number
}

export interface DiffHunk {
  oldStart: number
  newStart: number
  lines: DiffLine[]
}

export interface DiffOk {
  tooDifferent: false
  hunks: DiffHunk[]
  added: number
  removed: number
  /** Human-readable notes about differences that LF-normalized lines hide. */
  notes: string[]
}

export interface DiffTooDifferent {
  tooDifferent: true
  notes: string[]
}

export type DiffResult = DiffOk | DiffTooDifferent

export const MAX_EDIT_DISTANCE = 2000
export const CONTEXT_LINES = 3

type EolStyle = 'CRLF' | 'LF' | 'CR' | 'mixed' | 'none'

export function eolStyle(text: string): EolStyle {
  let crlf = 0
  let lf = 0
  let cr = 0
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    if (c === 13) {
      if (text.charCodeAt(i + 1) === 10) { crlf++; i++ } else cr++
    } else if (c === 10) lf++
  }
  const kinds = (crlf ? 1 : 0) + (lf ? 1 : 0) + (cr ? 1 : 0)
  if (kinds === 0) return 'none'
  if (kinds > 1) return 'mixed'
  return crlf ? 'CRLF' : lf ? 'LF' : 'CR'
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

export function splitLines(text: string): string[] {
  const norm = stripBom(text).replace(/\r\n?/g, '\n')
  if (norm === '') return []
  const lines = norm.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

type Op = 'same' | 'add' | 'del'

/** Returns ops for a vs b, or null when the edit distance exceeds `cap`. */
function myers(a: string[], b: string[], cap: number): Op[] | null {
  const n = a.length
  const m = b.length
  if (n === 0) return b.map(() => 'add')
  if (m === 0) return a.map(() => 'del')
  const max = Math.min(n + m, cap)
  const off = max + 1
  const v = new Int32Array(2 * max + 3)
  const trace: Int32Array[] = []
  let found = -1
  for (let d = 0; d <= max && found < 0; d++) {
    trace.push(v.slice(off - d, off + d + 1))
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1]) ? v[off + k + 1] : v[off + k - 1] + 1
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) { x++; y++ }
      v[off + k] = x
      if (x >= n && y >= m) { found = d; break }
    }
  }
  if (found < 0) return null
  const ops: Op[] = []
  let x = n
  let y = m
  for (let d = found; d > 0; d--) {
    const prev = trace[d]
    const k = x - y
    const prevK = k === -d || (k !== d && prev[k - 1 + d] < prev[k + 1 + d]) ? k + 1 : k - 1
    const prevX = prev[prevK + d]
    const prevY = prevX - prevK
    while (x > prevX && y > prevY) { ops.push('same'); x--; y-- }
    ops.push(x === prevX ? 'add' : 'del')
    x = prevX
    y = prevY
  }
  while (x > 0 && y > 0) { ops.push('same'); x--; y-- }
  return ops.reverse()
}

function describeNotes(oldText: string, newText: string): string[] {
  const notes: string[] = []
  const oldBom = oldText.charCodeAt(0) === 0xfeff
  const newBom = newText.charCodeAt(0) === 0xfeff
  if (oldBom !== newBom) notes.push(newBom ? 'Byte order mark added' : 'Byte order mark removed')
  const oldEol = eolStyle(oldText)
  const newEol = eolStyle(newText)
  if (oldEol !== newEol && oldEol !== 'none' && newEol !== 'none') {
    notes.push(`Line endings changed from ${oldEol} to ${newEol}`)
  }
  const endsNl = (t: string) => /[\r\n]$/.test(t)
  if (oldText !== '' && newText !== '' && endsNl(oldText) !== endsNl(newText)) {
    notes.push(endsNl(newText) ? 'Final newline added' : 'Final newline removed')
  }
  return notes
}

export function diffLines(oldText: string, newText: string, cap: number = MAX_EDIT_DISTANCE): DiffResult {
  const notes = describeNotes(oldText, newText)
  const a = splitLines(oldText)
  const b = splitLines(newText)
  let pre = 0
  while (pre < a.length && pre < b.length && a[pre] === b[pre]) pre++
  let suf = 0
  while (suf < a.length - pre && suf < b.length - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++
  const mid = myers(a.slice(pre, a.length - suf), b.slice(pre, b.length - suf), cap)
  if (!mid) return { tooDifferent: true, notes }
  const ops: Op[] = [...Array<Op>(pre).fill('same'), ...mid, ...Array<Op>(suf).fill('same')]

  const lines: DiffLine[] = []
  let o = 0
  let nn = 0
  let added = 0
  let removed = 0
  for (const op of ops) {
    if (op === 'same') { lines.push({ kind: 'same', text: a[o], oldLine: o + 1, newLine: nn + 1 }); o++; nn++ }
    else if (op === 'del') { lines.push({ kind: 'del', text: a[o], oldLine: o + 1 }); o++; removed++ }
    else { lines.push({ kind: 'add', text: b[nn], newLine: nn + 1 }); nn++; added++ }
  }

  const hunks: DiffHunk[] = []
  let i = 0
  while (i < lines.length) {
    while (i < lines.length && lines[i].kind === 'same') i++
    if (i >= lines.length) break
    const start = Math.max(0, i - CONTEXT_LINES)
    let end = i
    let lastChange = i
    while (end < lines.length && end - lastChange <= CONTEXT_LINES * 2) {
      if (lines[end].kind !== 'same') lastChange = end
      end++
    }
    const stop = Math.min(lines.length, lastChange + CONTEXT_LINES + 1)
    const slice = lines.slice(start, stop)
    const first = slice[0]
    hunks.push({
      oldStart: first.oldLine ?? firstNumber(slice, 'oldLine'),
      newStart: first.newLine ?? firstNumber(slice, 'newLine'),
      lines: slice,
    })
    i = stop
  }
  return { tooDifferent: false, hunks, added, removed, notes }
}

function firstNumber(slice: DiffLine[], key: 'oldLine' | 'newLine'): number {
  for (const l of slice) if (l[key] !== undefined) return l[key] as number
  return 0
}
