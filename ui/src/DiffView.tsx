/**
 * A line diff rendered as React text nodes (never HTML), reusable by any view that has two texts
 * or a `lineDiff.DiffResult`. Long diffs use a fixed-row-height virtual list, so only the rows in
 * view (plus a margin) are in the DOM; long lines scroll sideways instead of wrapping.
 */
import { type UIEvent, useMemo, useState } from 'react'
import { type DiffResult, diffLines, splitLines } from './lineDiff'

export const DIFF_ROW_HEIGHT = 18
/** Rows rendered outside the visible window on each side. */
const OVERSCAN = 20
/** Below this many rows everything is rendered. */
const VIRTUAL_FROM = 300
const DEFAULT_HEIGHT = 360

export type DiffRowKind = 'same' | 'add' | 'del' | 'hunk' | 'plain'

export interface DiffRow {
  kind: DiffRowKind
  text: string
  oldLine?: number
  newLine?: number
}

/** Flatten hunks into rows with a header row before each hunk. */
export function diffRows(diff: DiffResult): DiffRow[] {
  if (diff.tooDifferent) return []
  const rows: DiffRow[] = []
  for (const hunk of diff.hunks) {
    const oldCount = hunk.lines.filter(l => l.kind !== 'add').length
    const newCount = hunk.lines.filter(l => l.kind !== 'del').length
    rows.push({ kind: 'hunk', text: `@@ -${hunk.oldStart},${oldCount} +${hunk.newStart},${newCount} @@` })
    for (const line of hunk.lines) rows.push({ kind: line.kind, text: line.text, oldLine: line.oldLine, newLine: line.newLine })
  }
  return rows
}

/** The rows to render for a scroll position: [start, end). */
export function visibleRange(scrollTop: number, viewport: number, total: number, rowHeight = DIFF_ROW_HEIGHT): [number, number] {
  const first = Math.min(total, Math.max(0, Math.floor(scrollTop / rowHeight) - OVERSCAN))
  const last = Math.min(total, Math.ceil((scrollTop + viewport) / rowHeight) + OVERSCAN)
  return [first, Math.max(first, last)]
}

const SIGN: Record<DiffRowKind, string> = { same: ' ', add: '+', del: '−', hunk: '', plain: '' }
const SPOKEN: Record<DiffRowKind, string> = { same: '', add: 'Added: ', del: 'Removed: ', hunk: '', plain: '' }

function Row({ row }: { row: DiffRow }) {
  return <div className="qz-diff-row" data-kind={row.kind} style={{ height: DIFF_ROW_HEIGHT }}>
    {row.kind !== 'hunk' && row.kind !== 'plain' && <>
      <span className="qz-diff-num" aria-hidden="true">{row.oldLine ?? ''}</span>
      <span className="qz-diff-num" aria-hidden="true">{row.newLine ?? ''}</span>
      <span className="qz-diff-sign" aria-hidden="true">{SIGN[row.kind]}</span>
    </>}
    {row.kind === 'plain' && <span className="qz-diff-num" aria-hidden="true">{row.newLine ?? ''}</span>}
    <span className="qz-diff-text">
      {SPOKEN[row.kind] && <span className="qz-visually-hidden">{SPOKEN[row.kind]}</span>}
      {row.text || ' '}
    </span>
  </div>
}

/** Rows in a scrolling box; virtual once there are many. */
export function DiffRows({ rows, label, height = DEFAULT_HEIGHT }: { rows: readonly DiffRow[]; label: string; height?: number }) {
  const [scrollTop, setScrollTop] = useState(0)
  const virtual = rows.length > VIRTUAL_FROM
  const boxHeight = Math.min(height, rows.length * DIFF_ROW_HEIGHT + 2)
  const [start, end] = virtual ? visibleRange(scrollTop, height, rows.length) : [0, rows.length]
  const onScroll = virtual ? (event: UIEvent<HTMLDivElement>) => setScrollTop(event.currentTarget.scrollTop) : undefined
  return <div className="qz-diff qz-mono" role="region" aria-label={label} tabIndex={0}
    style={{ maxHeight: height, height: virtual ? height : boxHeight }} onScroll={onScroll}>
    <div className="qz-diff-body" style={virtual ? { height: rows.length * DIFF_ROW_HEIGHT, position: 'relative' } : undefined}>
      <div style={virtual ? { position: 'absolute', top: start * DIFF_ROW_HEIGHT, left: 0, minWidth: '100%' } : undefined}>
        {rows.slice(start, end).map((row, i) => <Row key={start + i} row={row} />)}
      </div>
    </div>
  </div>
}

function plainRows(text: string): DiffRow[] {
  return splitLines(text).map((line, i) => ({ kind: 'plain', text: line, newLine: i + 1 }))
}

export interface DiffViewProps {
  oldText: string
  newText: string
  /** A diff already computed from these texts. */
  diff?: DiffResult
  /** Accessible name prefix, e.g. the note path. */
  label?: string
  height?: number
}

/** The diff of two texts, or both texts when they are too different to compare. */
export default function DiffView({ oldText, newText, diff: given, label = 'Changes', height }: DiffViewProps) {
  const diff = useMemo(() => given ?? diffLines(oldText, newText), [given, oldText, newText])
  const rows = useMemo(() => diffRows(diff), [diff])
  return <div className="qz-diff-view qz-stack">
    {diff.notes.length > 0 && <ul className="qz-diff-notes qz-muted">
      {diff.notes.map(note => <li key={note}>{note}</li>)}
    </ul>}
    {diff.tooDifferent ? <>
      <p className="qz-muted">Too different to compare, showing both versions.</p>
      <div className="qz-diff-both">
        <div className="qz-stack"><strong>Before</strong><DiffRows rows={plainRows(oldText)} label={`${label}: before`} height={height} /></div>
        <div className="qz-stack"><strong>After</strong><DiffRows rows={plainRows(newText)} label={`${label}: after`} height={height} /></div>
      </div>
    </> : rows.length === 0
      ? <p className="qz-muted">No line changes.</p>
      : <DiffRows rows={rows} label={`${label}: ${diff.added} added, ${diff.removed} removed`} height={height} />}
  </div>
}
