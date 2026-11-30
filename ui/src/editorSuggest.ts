// Glue between the textarea suggestion hook and the pure trigger/insert modules. Pure; no DOM.
import { slashTrigger } from './insertMenu'
import { tagTrigger, wikilinkTrigger } from './suggest'

export type SuggestKind = 'wikilink' | 'tag' | 'insert'

export interface ActiveTrigger {
  kind: SuggestKind
  query: string
  range: { start: number; end: number }
}

/** The suggestion trigger before the caret: `[[` first, then a `/` line, then `#`. */
export function detectTrigger(text: string, caret: number): ActiveTrigger | null {
  const wikilink = wikilinkTrigger(text, caret)
  if (wikilink) return { kind: 'wikilink', ...wikilink }
  const slash = slashTrigger(text, caret)
  if (slash) return { kind: 'insert', ...slash }
  const tag = tagTrigger(text, caret)
  if (tag) return { kind: 'tag', ...tag }
  return null
}

export interface TextEdit { start: number; end: number; insert: string }

/** The smallest single replacement that turns `before` into `after` (shared prefix and suffix kept). */
export function minimalEdit(before: string, after: string): TextEdit {
  let start = 0
  while (start < before.length && start < after.length && before[start] === after[start]) start++
  let tail = 0
  while (tail < before.length - start && tail < after.length - start
    && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++
  return { start, end: before.length - tail, insert: after.slice(start, after.length - tail) }
}

/** Replace `[[query` with `[[text]]`, reusing a `]]` that already follows the caret. */
export function wikilinkEdit(text: string, range: { start: number; end: number }, linkText: string): TextEdit {
  const end = text.startsWith(']]', range.end) ? range.end + 2 : range.end
  return { start: range.start, end, insert: `[[${linkText}]]` }
}

/** Replace `#query` with `#tag`. */
export function tagEdit(range: { start: number; end: number }, tag: string): TextEdit {
  return { start: range.start, end: range.end, insert: `#${tag}` }
}
