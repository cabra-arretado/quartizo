/** Find and replace in the open note's Markdown (plan 5d). Replace all is one edit, so one draft change. */
import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { findAll, replaceAll, replaceOne } from './findReplace'
import { caretPosition, scrollTextareaTo } from './textareaCaret'
import { Icon } from './ui'

export interface FindBarProps {
  text: string
  textarea: RefObject<HTMLTextAreaElement>
  /** False for read-only notes: Find works, Replace does not. */
  canReplace: boolean
  /** Opened with this text (the selection), if any. */
  initialQuery?: string
  /** Bumped by Ctrl/Cmd+F while open, to focus the find field again. */
  focusToken: number
  onReplace: (next: string) => void
  onClose: () => void
}

/** The match to start from: the first at or after the caret, else the first. */
export function firstMatchFrom(matches: readonly { start: number }[], caret: number): number {
  if (!matches.length) return -1
  const index = matches.findIndex(match => match.start >= caret)
  return index < 0 ? 0 : index
}

/** The vertical band where the textarea is actually on screen: inside it and inside every scrolling ancestor. */
function visibleBand(element: HTMLElement): { top: number; bottom: number } {
  const box = element.getBoundingClientRect()
  let top = Math.max(box.top, 0)
  let bottom = Math.min(box.bottom, window.innerHeight)
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'hidden') {
      const rect = node.getBoundingClientRect()
      top = Math.max(top, rect.top)
      bottom = Math.min(bottom, rect.bottom)
    }
  }
  return { top, bottom }
}

export default function FindBar({ text, textarea, canReplace, initialQuery = '', focusToken, onReplace, onClose }: FindBarProps) {
  const [query, setQuery] = useState(initialQuery)
  const [replacement, setReplacement] = useState('')
  const [matchCase, setMatchCase] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [current, setCurrent] = useState(-1)
  const [status, setStatus] = useState('')
  // The current match drawn over the textarea: an unfocused textarea hides its own selection.
  const [mark, setMark] = useState<{ top: number; left: number; width: number; height: number } | null>(null)
  const marked = useRef<{ start: number; end: number } | null>(null)
  const findField = useRef<HTMLInputElement>(null)
  // Only a find action moves the textarea's selection, never typing in the note.
  const wantSelect = useRef(false)
  const options = useMemo(() => ({ matchCase, wholeWord }), [matchCase, wholeWord])
  const matches = useMemo(() => findAll(text, query, options), [options, query, text])
  const index = matches.length ? Math.min(Math.max(current, 0), matches.length - 1) : -1

  useEffect(() => {
    findField.current?.focus()
    findField.current?.select()
  }, [focusToken])

  // A new search starts at the caret.
  useEffect(() => {
    wantSelect.current = true
    setCurrent(firstMatchFrom(findAll(textarea.current?.value ?? '', query, options), textarea.current?.selectionStart ?? 0))
    setStatus('')
  }, [options, query, textarea])

  const placeMark = useCallback(() => {
    const element = textarea.current
    const range = marked.current
    if (!element || !range || range.end > element.value.length) { setMark(null); return }
    const box = element.getBoundingClientRect()
    const start = caretPosition(element, range.start)
    const end = caretPosition(element, range.end)
    const top = box.top + start.top - element.scrollTop
    // A match that wraps is marked to the end of its first line.
    const right = end.top === start.top ? end.left : element.clientWidth
    const left = box.left + start.left - element.scrollLeft
    const visible = visibleBand(element)
    if (top < visible.top || top + start.height > visible.bottom) { setMark(null); return }
    setMark({ top, left, width: Math.max(2, right - start.left), height: start.height })
  }, [textarea])

  const select = (at: number) => {
    const match = matches[at]
    const element = textarea.current
    if (!match || !element) return
    element.setSelectionRange(match.start, match.end)
    scrollTextareaTo(element, match.start)
    marked.current = { start: match.start, end: match.end }
    placeMark()
  }

  // Follow the textarea as it scrolls or resizes; drop the mark once the note is edited.
  useEffect(() => {
    const element = textarea.current
    if (!element) return
    const update = () => placeMark()
    element.addEventListener('scroll', update)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    // Layout changes that move or narrow the textarea without a window event: History opening, Full width, Properties.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update)
    observer?.observe(element)
    const editor = element.closest('.qz-note-editor')
    if (editor) observer?.observe(editor)
    return () => {
      observer?.disconnect()
      element.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [placeMark, textarea])
  useLayoutEffect(() => {
    const range = marked.current
    if (range && !matches.some(match => match.start === range.start && match.end === range.end)) {
      marked.current = null
      setMark(null)
    } else if (range) {
      placeMark()  // an edit after the match can still rewrap the line it is on
    }
  }, [matches, placeMark])

  useEffect(() => {
    if (!wantSelect.current || index < 0) return
    wantSelect.current = false
    select(index)
  }, [index, matches])

  const move = (step: number) => {
    if (!matches.length) return
    const next = (index + step + matches.length) % matches.length
    if (next === index) { select(index); return }
    wantSelect.current = true
    setCurrent(next)
  }

  const replaceCurrent = () => {
    const match = matches[index]
    if (!canReplace || !match) return
    const next = replaceOne(text, match, replacement)
    if (next === text) { move(1); return }
    wantSelect.current = true
    onReplace(next)
    setStatus('Replaced 1.')
  }

  const replaceEverything = () => {
    if (!canReplace || !matches.length) return
    const result = replaceAll(text, query, replacement, options)
    onReplace(result.text)
    setStatus(`Replaced ${result.count}.`)
  }

  const close = () => {
    onClose()
    textarea.current?.focus()
  }

  const count = !query ? '' : matches.length ? `${index + 1} of ${matches.length}` : 'No matches'
  return <div className="qz-find-bar" role="search" aria-label="Find in note" onKeyDown={event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() }
  }}>
    <label className="qz-field qz-find-field">Find
      <input ref={findField} type="text" className="qz-input" value={query} spellCheck={false}
        onChange={event => setQuery(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); move(event.shiftKey ? -1 : 1) } }} />
    </label>
    <span className="qz-muted qz-find-count" role="status" aria-live="polite">{status || count}</span>
    <div className="qz-actions">
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Previous match" title="Previous match (Shift+Enter)"
        disabled={!matches.length} onClick={() => move(-1)}><Icon name="up" /></button>
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Next match" title="Next match (Enter)"
        disabled={!matches.length} onClick={() => move(1)}><Icon name="down" /></button>
    </div>
    {canReplace && <label className="qz-field qz-find-field">Replace with
      <input type="text" className="qz-input" value={replacement} spellCheck={false}
        onChange={event => setReplacement(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); replaceCurrent() } }} />
    </label>}
    {canReplace && <div className="qz-actions">
      <button type="button" className="qz-button" disabled={index < 0} onClick={replaceCurrent}>Replace</button>
      <button type="button" className="qz-button" disabled={!matches.length} onClick={replaceEverything}>Replace all</button>
    </div>}
    <div className="qz-actions qz-find-options">
      <label className="qz-check-label"><input type="checkbox" checked={matchCase} onChange={event => setMatchCase(event.target.checked)} />Match case</label>
      <label className="qz-check-label"><input type="checkbox" checked={wholeWord} onChange={event => setWholeWord(event.target.checked)} />Whole word</label>
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Close find" title="Close (Esc)"
        onClick={close}><Icon name="close" /></button>
    </div>
    {!canReplace && <p className="qz-muted qz-find-note">This note is read-only, so Replace is off.</p>}
    {mark && <span className="qz-find-mark" aria-hidden="true" style={mark} />}
  </div>
}
