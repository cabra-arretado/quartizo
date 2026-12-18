import type { AppApi } from '@kirocrew/app-sdk'
import { useEffect, useRef, useState } from 'react'
import { type ApiFailure, type SourceNote, readSource, saveNote } from './companionApi'
import { draftStorage, keysToSaveOnLeave, readDraft, recoverDraft, saveSnapshot, storeDraft } from './noteDrafts'
import type { NoteLocation } from './noteNav'
import { type NoteDocument, isDirty } from './notesModel'

export interface NoteEdits {
  draft?: NoteDocument
  saved?: NoteDocument
  saving?: boolean
  didSave?: boolean
  failure?: ApiFailure
  /** Failed saves in a row; autosave waits longer after each (noteDrafts.retryDelay). */
  failures?: number
  /** The draft was put back from the tab's copy after a reload or a lost page. */
  recovered?: boolean
}

function dirty(draft: NoteDocument | undefined) {
  return isDirty(draft) ? draft : undefined
}

export function noteKey(note: NoteLocation): string {
  return `${note.workspaceId}:${note.path}`
}

function locationOf(key: string): NoteLocation {
  const colon = key.indexOf(':')
  return { workspaceId: Number(key.slice(0, colon)), path: key.slice(colon + 1) }
}

/** The tab's copy of a draft is written this long after the last keystroke (and at once on leave). */
const STORE_DELAY_MS = 300

export function useNoteEdits(api: AppApi, onSaved: () => void) {
  const [edits, setEdits] = useState(() => new Map<string, NoteEdits>())
  const latest = useRef(edits)
  const saves = useRef(new Map<string, { next?: NoteDocument }>())
  const storing = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const storage = useRef(draftStorage())
  /** Notes with a block edit open: not written on leave, so its Cancel can still drop it. */
  const held = useRef(new Set<string>())

  function writeStored(key: string) {
    const pending = storing.current.get(key)
    if (pending !== undefined) clearTimeout(pending)
    storing.current.delete(key)
    storeDraft(storage.current, key, latest.current.get(key)?.draft)
  }

  function update(key: string, change: (current: NoteEdits) => NoteEdits) {
    const before = latest.current.get(key)?.draft
    const next = new Map(latest.current)
    next.set(key, change(next.get(key) ?? {}))
    latest.current = next
    setEdits(next)
    const draft = next.get(key)?.draft
    if (draft === before) return
    if (!draft) writeStored(key)  // saved or dropped: forget the copy now
    else if (!storing.current.has(key)) storing.current.set(key, setTimeout(() => writeStored(key), STORE_DELAY_MS))
  }

  function edit(key: string, next: NoteDocument | null, expected?: NoteDocument | null) {
    // An earlier reload may finish after navigating away and editing the note again.
    if (expected !== undefined && (latest.current.get(key)?.draft ?? null) !== expected) return
    update(key, current => {
      const base = current.draft ?? current.saved
      const draft = next && base ? { ...next, source: base.source, conflict: base.conflict } : next ?? undefined
      return {
        ...current, draft: current.saving ? draft : dirty(draft), didSave: false,
        failure: next ? current.failure : undefined, failures: next ? current.failures : 0, recovered: next ? current.recovered : false,
      }
    })
  }

  /** Put the draft on top of `source` (the version now on disk) and out of conflict: Overwrite. */
  function rebase(key: string, source: SourceNote) {
    update(key, current => current.draft
      ? { ...current, draft: { ...current.draft, source, conflict: false }, failure: undefined, failures: 0 }
      : current)
  }

  /** A note was read from disk with no draft in memory: put back the tab's copy, if one is left. */
  function recover(key: string, disk: NoteDocument): boolean {
    if (latest.current.get(key)?.draft) return false
    const draft = recoverDraft(readDraft(storage.current, key), disk)
    if (!draft) {
      storeDraft(storage.current, key, null)
      return false
    }
    update(key, current => ({ ...current, draft, recovered: true }))
    return true
  }

  function loaded(key: string, saved: NoteDocument | undefined) {
    if (saved && latest.current.get(key)?.saved === saved) {
      update(key, current => ({ ...current, saved: undefined }))
    }
  }

  async function save(location: NoteLocation) {
    const key = noteKey(location)
    const draft = latest.current.get(key)?.draft
    if (!draft || draft.conflict || draft.lineEnding === 'mixed') return
    const running = saves.current.get(key)
    if (running) {
      running.next = draft
      return
    }

    // Keep writes per file serialized across navigation. Each request captures
    // the text at the save gesture, independently of subsequent typing.
    const queue: { next?: NoteDocument } = { next: draft }
    saves.current.set(key, queue)
    update(key, current => ({ ...current, saving: true, didSave: false, failure: undefined }))
    const deps = {
      write: (content: string, hash: string, signal: AbortSignal) => saveNote(api, location.workspaceId, location.path, content, hash, signal),
      read: () => readSource(api, location.workspaceId, location.path),
    }
    try {
      let snapshot: NoteDocument | undefined
      while ((snapshot = queue.next)) {
        queue.next = undefined
        const outcome = await saveSnapshot(deps, snapshot)
        if (outcome.kind === 'conflict') {
          update(key, current => current.draft ? { ...current, draft: { ...current.draft, conflict: true } } : current)
          break
        }
        if (outcome.kind === 'failed') {
          // Autosave tries again later (and Retry at once); the draft and its copy stay.
          update(key, current => ({ ...current, failure: outcome.failure, failures: (current.failures ?? 0) + 1 }))
          break
        }
        const { saved } = outcome
        // The next write must use the hash returned by the preceding write.
        const queued = saves.current.get(key)?.next
        if (queued) queue.next = { ...queued, source: saved.source }
        update(key, current => ({
          ...current,
          saved,
          draft: dirty(current.draft && { ...current.draft, source: saved.source }),
          didSave: true,
          failures: 0,
          recovered: false,
        }))
        onSaved()
      }
    } finally {
      saves.current.delete(key)
      update(key, current => ({ ...current, saving: false, draft: dirty(current.draft) }))
    }
  }

  function hold(key: string, open: boolean) {
    if (open) held.current.add(key)
    else held.current.delete(key)
  }

  /** Save every draft that can be saved now (leaving the page or Notes). */
  function saveAll() {
    for (const key of latest.current.keys()) writeStored(key)
    for (const key of keysToSaveOnLeave(latest.current, held.current)) void save(locationOf(key))
  }

  const saveAllRef = useRef(saveAll)
  saveAllRef.current = saveAll
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') saveAllRef.current() }
    const onPageHide = () => saveAllRef.current()
    // Ask before the page goes away with text that isn't on disk yet. Browsers show their own words.
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      saveAllRef.current()
      if (![...latest.current.values()].some(entry => entry.draft || entry.saving)) return
      event.preventDefault()
      event.returnValue = ''
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
      window.removeEventListener('beforeunload', onBeforeUnload)
      // Leaving Notes (another KiroCrew page): save what can be saved; the tab keeps a copy.
      saveAllRef.current()
    }
  }, [])

  return { edits, edit, rebase, recover, hold, loaded, save }
}
