/**
 * Keeping note drafts safe: a copy in the tab's sessionStorage (so a reload or a crash of the
 * page doesn't lose typing), one save attempt that survives timeouts, the retry schedule after a
 * failed save, and the path for "Save as new note". No React here, so it can be unit tested.
 */
import {
  type ApiFailure, type MutationResult, REQUEST_TIMEOUT_MS, type SourceNote, toFailure, withTimeout,
} from './companionApi'
import { type NoteDocument, openDocument, pendingContent } from './notesModel'

/** Only what's needed to put a draft back: the text and the file version it was typed over. */
export interface StoredDraft {
  text: string
  baseHash: string
  at: number
}

const PREFIX = 'quartizo.draft.v1:'

export function draftStorageKey(noteKey: string): string {
  return PREFIX + noteKey
}

/** sessionStorage, or null where the host forbids it (privacy modes, sandboxed frames). */
export function draftStorage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null
  }
}

/** Keep (or with null, forget) the draft for one note. Never throws: storage is a backup. */
export function storeDraft(storage: Storage | null, noteKey: string, draft: NoteDocument | null | undefined, now = Date.now()): void {
  if (!storage) return
  try {
    if (!draft || draft.lineEnding === 'mixed') storage.removeItem(draftStorageKey(noteKey))
    else storage.setItem(draftStorageKey(noteKey), JSON.stringify({ text: draft.text, baseHash: draft.source.hash, at: now }))
  } catch {
    /* full or unavailable: the in-memory draft and the save on leave still protect it */
  }
}

export function readDraft(storage: Storage | null, noteKey: string): StoredDraft | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(draftStorageKey(noteKey))
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<StoredDraft>
    return typeof value.text === 'string' && typeof value.baseHash === 'string'
      ? { text: value.text, baseHash: value.baseHash, at: typeof value.at === 'number' ? value.at : 0 }
      : null
  } catch {
    return null
  }
}

/**
 * The draft to show for a note just read from disk, or null when there is nothing to recover.
 * Typed over the version still on disk: a normal draft, which autosave writes. Typed over an
 * older version: a draft in conflict, so nothing on disk is overwritten without the person.
 */
export function recoverDraft(stored: StoredDraft | null, disk: NoteDocument): NoteDocument | null {
  if (!stored || disk.lineEnding === 'mixed' || stored.text === disk.text) return null
  return stored.baseHash === disk.source.hash
    ? { ...disk, text: stored.text }
    : { ...disk, text: stored.text, conflict: true }
}

// --- Saving -----------------------------------------------------------------------------------

/** Wait before the next automatic try after `failures` failed saves in a row: 2 s, 4 s, … up to 1 min. */
export function retryDelay(failures: number): number {
  return Math.min(60_000, 2_000 * 2 ** Math.max(0, failures - 1))
}

export type SaveOutcome =
  | { kind: 'saved'; saved: NoteDocument }
  | { kind: 'conflict' }
  | { kind: 'failed'; failure: ApiFailure }

export interface SaveDeps {
  write: (content: string, expectedHash: string, signal: AbortSignal) => Promise<MutationResult>
  read: () => Promise<SourceNote>
}

/**
 * Write one snapshot. A save that times out is cancelled, then the note is read again: the
 * write may have landed anyway (then it counts as saved, so the next save uses the new hash
 * instead of conflicting with itself), the file may be unchanged (try again later), or someone
 * else changed it (a conflict).
 */
export async function saveSnapshot(deps: SaveDeps, snapshot: NoteDocument, ms: number = REQUEST_TIMEOUT_MS): Promise<SaveOutcome> {
  const content = pendingContent(snapshot)
  if (content === null) return { kind: 'saved', saved: snapshot }
  const abort = new AbortController()
  try {
    const result = await withTimeout(deps.write(content, snapshot.source.hash, abort.signal), ms, abort)
    return { kind: 'saved', saved: openDocument({ ...result, content }) }
  } catch (error) {
    const failure = toFailure(error)
    if (failure.code === 'conflict') return { kind: 'conflict' }
    if (failure.code !== 'timeout') return { kind: 'failed', failure }
    let current: SourceNote
    try {
      current = await withTimeout(deps.read(), ms)
    } catch {
      return { kind: 'failed', failure }
    }
    if (current.content === content) return { kind: 'saved', saved: openDocument(current) }
    if (current.hash === snapshot.source.hash) return { kind: 'failed', failure }
    return { kind: 'conflict' }
  }
}

/** A free path next to `path` for "Save as new note": `name (my copy).md`, `name (my copy 2).md`, … */
export function copyPath(path: string, taken: ReadonlySet<string>): string {
  const slash = path.lastIndexOf('/') + 1
  const dir = path.slice(0, slash)
  const base = path.slice(slash).replace(/\.md$/i, '')
  for (let n = 1; ; n++) {
    const candidate = `${dir}${base} (my copy${n === 1 ? '' : ` ${n}`}).md`
    if (!taken.has(candidate)) return candidate
  }
}

const TICKET_TYPE_LINE = /^type[ \t]*:[ \t]*(["']?)ticket\1[ \t]*(?:#.*)?$/
const FRONTMATTER = /^---[ \t]*\n(?:[\s\S]*?\n)?(?:---|\.\.\.)[ \t]*(?:\n|$)/

/**
 * The text for "Save as new note": a ticket's copy becomes a plain note (its `type: ticket`
 * line is dropped), so it can't share the original's ticket ID. Other text is unchanged.
 */
export function plainCopy(text: string): string {
  const head = FRONTMATTER.exec(text)?.[0]
  if (!head) return text
  return head.split('\n').filter(line => !TICKET_TYPE_LINE.test(line)).join('\n') + text.slice(head.length)
}

/**
 * The notes to write to disk when the page is hidden or closed, or Notes is left: every
 * draft that can be saved, except one with a block edit still open (its Cancel must still be
 * able to drop it; the tab keeps its copy).
 */
export function keysToSaveOnLeave(entries: Iterable<[string, { draft?: NoteDocument; saving?: boolean }]>, held: ReadonlySet<string>): string[] {
  return [...entries]
    .filter(([key, entry]) => entry.draft && !entry.draft.conflict && !entry.saving && !held.has(key))
    .map(([key]) => key)
}
