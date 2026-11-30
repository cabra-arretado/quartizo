/**
 * Suggestions while typing in a Markdown textarea (plan 5a, 5b, 5c): `[[` offers notes, `#` offers
 * the workspace's tags, `/` at the start of a line offers the insert menu. The textarea becomes the
 * combobox's input (aria-autocomplete, aria-controls, aria-activedescendant); the caller renders
 * `<SuggestPopup {...popup} />` when `popup` is set and routes keydown through `onKeyDown` first.
 */
import { type KeyboardEvent, type SyntheticEvent, useCallback, useId, useMemo, useRef, useState } from 'react'
import type { NoteEntry } from './companionApi'
import { type ActiveTrigger, detectTrigger, minimalEdit, tagEdit, wikilinkEdit } from './editorSuggest'
import { filterInsertItems, type InsertItem } from './insertMenu'
import { rankNotes, rankTags, shortestWikilinkText } from './suggest'
import type { SuggestOption, SuggestPopupProps } from './SuggestPopup'
import { caretViewportRect, insertIntoTextarea } from './textareaCaret'
import type { WikilinkResolver } from './wikilinks'

export interface TextareaSuggestOptions {
  notes: readonly NoteEntry[]
  tagCounts: ReadonlyMap<string, number>
  resolve: WikilinkResolver
  /** False for read-only text: nothing opens. */
  enabled: boolean
}

interface OpenState extends ActiveTrigger {
  anchor: { left: number; top: number; bottom: number }
}

const LABELS = { wikilink: 'Notes to link', tag: 'Tags', insert: 'Insert' } as const

export function useTextareaSuggest({ notes, tagCounts, resolve, enabled }: TextareaSuggestOptions) {
  const baseId = useId()
  const listId = `${baseId}-suggest`
  const textarea = useRef<HTMLTextAreaElement | null>(null)
  const [state, setState] = useState<OpenState | null>(null)
  const [active, setActive] = useState(0)
  // Esc closes until the trigger starts somewhere else.
  const dismissed = useRef<{ kind: string; start: number } | null>(null)
  const composing = useRef(false)
  const lastKey = useRef('')

  const close = useCallback(() => { lastKey.current = ''; setState(null) }, [])

  const update = useCallback((element: HTMLTextAreaElement | null = textarea.current) => {
    if (!element || !enabled || composing.current || element.readOnly) { setState(null); return }
    const caret = element.selectionStart
    if (caret !== element.selectionEnd || element.ownerDocument.activeElement !== element) { setState(null); return }
    const trigger = detectTrigger(element.value, caret)
    if (!trigger) { dismissed.current = null; setState(null); return }
    const skip = dismissed.current
    if (skip && skip.kind === trigger.kind && skip.start === trigger.range.start) { setState(null); return }
    dismissed.current = null
    const anchor = caretViewportRect(element, trigger.range.start)
    const key = `${trigger.kind}:${trigger.range.start}:${trigger.query}`
    if (key !== lastKey.current) setActive(0)
    lastKey.current = key
    setState({ ...trigger, anchor })
  }, [enabled])

  const items = useMemo<{ options: SuggestOption[]; notes?: NoteEntry[]; tags?: string[]; inserts?: InsertItem[] }>(() => {
    if (!state) return { options: [] }
    if (state.kind === 'wikilink') {
      const found = rankNotes(notes, state.query)
      return { notes: found, options: found.map(note => ({ key: note.path, label: note.title || note.path, detail: note.path })) }
    }
    if (state.kind === 'tag') {
      const found = rankTags(tagCounts, state.query)
      return { tags: found, options: found.map(tag => ({ key: tag, label: `#${tag}`, detail: String(tagCounts.get(tag) ?? '') })) }
    }
    const found = filterInsertItems(state.query)
    return { inserts: found, options: found.map(item => ({ key: item.id, label: item.label })) }
  }, [notes, state, tagCounts])

  const open = !!state && items.options.length > 0
  const current = open ? Math.min(active, items.options.length - 1) : -1

  const pick = useCallback((index: number) => {
    const element = textarea.current
    if (!element || !state) return
    const text = element.value
    setState(null)
    if (state.kind === 'wikilink') {
      const note = items.notes?.[index]
      if (!note) return
      const linkText = shortestWikilinkText(note, target => resolve(target)?.path ?? null)
      const edit = wikilinkEdit(text, state.range, linkText)
      insertIntoTextarea(element, edit.start, edit.end, edit.insert)
    } else if (state.kind === 'tag') {
      const tag = items.tags?.[index]
      if (!tag) return
      const edit = tagEdit(state.range, tag)
      insertIntoTextarea(element, edit.start, edit.end, edit.insert)
      // The caret still follows `#tag`; don't offer the same tag again.
      dismissed.current = { kind: 'tag', start: state.range.start }
    } else {
      const item = items.inserts?.[index]
      if (!item) return
      const result = item.apply(text, state.range)
      const edit = minimalEdit(text, result.text)
      insertIntoTextarea(element, edit.start, edit.end, edit.insert, result.caret)
    }
    // "Link to note" leaves `[[` before the caret, which opens note suggestions here.
    update(element)
  }, [items, resolve, state, update])

  /** Returns true when the key was used by the open list; call it first in the textarea's keydown. */
  const onKeyDown = useCallback((event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (event.nativeEvent.isComposing || !open) return false
    const count = items.options.length
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((current + (event.key === 'ArrowDown' ? 1 : count - 1)) % count)
      return true
    }
    if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault()
      pick(current)
      return true
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (state) dismissed.current = { kind: state.kind, start: state.range.start }
      setState(null)
      return true
    }
    return false
  }, [current, items.options.length, open, pick, state])

  const ref = useCallback((element: HTMLTextAreaElement | null) => { textarea.current = element }, [])
  const onCaret = useCallback((event: SyntheticEvent<HTMLTextAreaElement>) => update(event.currentTarget), [update])

  const optionId = useCallback((index: number) => `${listId}-${index}`, [listId])
  const popup: SuggestPopupProps | null = open && state ? {
    id: listId,
    label: LABELS[state.kind],
    options: items.options,
    active: current,
    anchor: state.anchor,
    optionId,
    onPick: pick,
    onHover: setActive,
  } : null

  return {
    ref,
    onKeyDown,
    popup,
    close,
    /** Spread on the textarea, after the caller's own handlers are composed with `onKeyDown`. */
    textareaProps: {
      'aria-autocomplete': 'list' as const,
      'aria-controls': open ? listId : undefined,
      'aria-activedescendant': open ? optionId(current) : undefined,
      onSelect: onCaret,
      onInput: (event: SyntheticEvent<HTMLTextAreaElement>) => {
        if ((event.nativeEvent as InputEvent).isComposing) return
        update(event.currentTarget)
      },
      onScroll: () => { if (state) update() },
      onCompositionStart: () => { composing.current = true; setState(null) },
      onCompositionEnd: (event: SyntheticEvent<HTMLTextAreaElement>) => { composing.current = false; update(event.currentTarget) },
    },
  }
}
