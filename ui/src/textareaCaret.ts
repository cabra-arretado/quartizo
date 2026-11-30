// Textarea measurement and editing helpers. A hidden mirror <div> copies the textarea's box and
// font, holds the text up to an offset and a marker <span>, and the span's position is the
// caret's. No dependency; the standard technique.
import { lineStartOffset } from './notesModel'

const COPIED = [
  'boxSizing', 'width', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderStyle',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'fontStyle', 'fontVariant', 'fontWeight', 'fontStretch', 'fontSize', 'fontSizeAdjust', 'lineHeight', 'fontFamily',
  'textAlign', 'textTransform', 'textIndent', 'letterSpacing', 'wordSpacing', 'tabSize', 'direction',
] as const

export interface CaretPosition {
  /** From the top-left of the textarea's border box, ignoring its scroll. */
  top: number
  left: number
  height: number
}

/** Where `offset` sits in the textarea's content. */
export function caretPosition(textarea: HTMLTextAreaElement, offset: number): CaretPosition {
  const doc = textarea.ownerDocument
  const mirror = doc.createElement('div')
  const style = getComputedStyle(textarea)
  const target = mirror.style as unknown as Record<string, string>
  const source = style as unknown as Record<string, string>
  for (const property of COPIED) target[property] = source[property]
  Object.assign(mirror.style, {
    position: 'absolute', visibility: 'hidden', top: '0', left: '-9999px', overflow: 'hidden',
    whiteSpace: 'pre-wrap', overflowWrap: 'break-word', wordWrap: 'break-word', height: 'auto',
  })
  // The scrollbar narrows the textarea's text area; match it.
  if (textarea.clientWidth) mirror.style.width = `${textarea.clientWidth + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)}px`
  mirror.textContent = textarea.value.slice(0, offset)
  const marker = doc.createElement('span')
  marker.textContent = textarea.value.slice(offset, offset + 1) || '.'
  mirror.appendChild(marker)
  doc.body.appendChild(mirror)
  const lineHeight = parseFloat(style.lineHeight)
  const result = {
    top: marker.offsetTop,
    left: marker.offsetLeft,
    height: Number.isFinite(lineHeight) ? lineHeight : marker.offsetHeight,
  }
  mirror.remove()
  return result
}

/** The caret's box in viewport coordinates, for placing a popup under it. */
export function caretViewportRect(textarea: HTMLTextAreaElement, offset: number): { top: number; left: number; bottom: number } {
  const box = textarea.getBoundingClientRect()
  const caret = caretPosition(textarea, offset)
  const top = box.top + caret.top - textarea.scrollTop
  return { top, left: box.left + caret.left - textarea.scrollLeft, bottom: top + caret.height }
}

/** Scroll the textarea so `offset` is visible, about a third of the way down when it was not. */
export function scrollTextareaTo(textarea: HTMLTextAreaElement, offset: number, align: 'third' | 'top' = 'third'): void {
  const { top, height } = caretPosition(textarea, offset)
  const visibleTop = textarea.scrollTop
  const visibleBottom = visibleTop + textarea.clientHeight
  if (align === 'top') {
    textarea.scrollTop = Math.max(0, top - parseFloat(getComputedStyle(textarea).paddingTop || '0'))
    return
  }
  if (top >= visibleTop && top + height <= visibleBottom) return
  textarea.scrollTop = Math.max(0, top - textarea.clientHeight / 3)
}

/** The first line (normalized, 0-based) whose top is at or below the textarea's scroll position. */
export function topVisibleLine(textarea: HTMLTextAreaElement): number {
  if (textarea.scrollTop <= 0) return 0
  const text = textarea.value
  let lo = 0
  let hi = text.split('\n').length - 1
  const padding = parseFloat(getComputedStyle(textarea).paddingTop || '0')
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (caretPosition(textarea, lineStartOffset(text, mid)).top - padding < textarea.scrollTop) lo = mid + 1
    else hi = mid
  }
  return lo
}

/** Put the caret at the start of `line` and scroll that line to the top. */
export function placeCaretAtLine(textarea: HTMLTextAreaElement, line: number): void {
  const offset = lineStartOffset(textarea.value, line)
  textarea.setSelectionRange(offset, offset)
  scrollTextareaTo(textarea, offset, 'top')
}

/**
 * Replace [start, end) with `text` and put the caret at `caret` (default: after the text).
 * Uses execCommand('insertText') where it works, so the browser's undo keeps the change;
 * otherwise setRangeText plus an `input` event so React's onChange still sees it.
 */
export function insertIntoTextarea(textarea: HTMLTextAreaElement, start: number, end: number, text: string, caret?: number): void {
  const doc = textarea.ownerDocument
  if (doc.activeElement !== textarea) textarea.focus({ preventScroll: true })
  textarea.setSelectionRange(start, end)
  const before = textarea.value
  let inserted = false
  try {
    inserted = text !== '' && typeof doc.execCommand === 'function' && doc.execCommand('insertText', false, text)
  } catch {
    inserted = false
  }
  // Some hosts report success without editing (no focus, a read-only field): fall back then too.
  if (!inserted || textarea.value === before) {
    textarea.setRangeText(text, start, end, 'end')
    textarea.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const at = caret ?? start + text.length
  textarea.setSelectionRange(at, at)
}
