/**
 * Pure rules for one Notes agent turn in the Chat tab: which notes KiroCrew says the agent's file
 * tools wrote (from the transcript rows), and how undoing a turn's changes is planned and reported.
 *
 * Row shape (KiroCrew `GET /api/chat/slots/{key}`, `dashboard/chat_turn/file_changes.py`): the
 * turn's assistant reply row carries `meta.file_changes: [{path, before, after, truncated?}]` and,
 * past the per-turn cap, `meta.file_changes_omitted_files: <count>`. The person's own row carries
 * `meta.sendId` when the embed sent it. Paths are redacted text, so each one is checked again here.
 */
import type { TurnChange } from './companionApi'
import { resolveNotePath } from './chatSession'

/** The backend accepts at most this many paths when a turn ends (history.MAX_TURN_PATHS). */
export const MAX_TURN_PATHS = 1000
const MAX_PATH_CHARS = 4096

/** How to find the message that started the turn among the rows. */
export interface TurnMarker {
  /** The embed's `meta.sendId`, when the message carried one. */
  sendId?: string
  /** The message text as sent; used when there is no send id. */
  message?: string
}

export interface TurnRoot<Id> {
  workspaceId: Id
  /** Absolute folder path of an enabled (companion) workspace. */
  root: string
}

export interface TurnFiles<Id> {
  /** False when the marker's message is not among the rows (read further back, or give up). */
  found: boolean
  /** Workspace-relative `.md` paths per workspace, first-seen order, no duplicates. */
  paths: Map<Id, string[]>
  /** KiroCrew left some files out (`file_changes_omitted_files`), or there were more than we pass on. */
  omitted: boolean
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null
}

function isMarkerRow(row: Record<string, unknown>, marker: TurnMarker): boolean {
  if (row.role !== 'user') return false
  const meta = record(row.meta)
  if (marker.sendId && meta?.sendId === marker.sendId) return true
  const message = marker.message?.trim()
  if (!message || typeof row.content !== 'string') return false
  const content = row.content.trim()
  return content === message || content.endsWith(`\n${message}`)
}

/**
 * An absolute POSIX path that survived redaction intact: no control characters, no `..` segment,
 * no redaction or truncation marker. Anything else may name a different file than the agent wrote.
 */
export function looksLikeAbsolutePath(value: unknown): value is string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.length > MAX_PATH_CHARS) return false
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i)
    if (c < 0x20 || c === 0x7f || c === 0x85 || c === 0x2028 || c === 0x2029) return false
  }
  if (value.split('/').includes('..')) return false
  return !value.includes('[REDACTED') && !value.endsWith('...')
}

/**
 * Note paths named by `meta.file_changes` in the assistant rows after the message that started
 * the turn (the last row matching `marker`). Paths outside every root, or that are not `.md`, are
 * dropped; a path inside nested roots belongs to the longest one, as in `onFileOpen`.
 */
export function turnFilePaths<Id>(rows: readonly unknown[], roots: readonly TurnRoot<Id>[], marker: TurnMarker): TurnFiles<Id> {
  const paths = new Map<Id, string[]>()
  let start = -1
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = record(rows[i])
    if (row && isMarkerRow(row, marker)) { start = i; break }
  }
  if (start < 0) return { found: false, paths, omitted: false }

  const workspaces = roots.map(r => ({ id: r.workspaceId, path: r.root, companion: true }))
  const seen = new Set<string>()
  let omitted = false
  let total = 0
  for (const raw of rows.slice(start + 1)) {
    const row = record(raw)
    if (row?.role !== 'assistant') continue
    const meta = record(row.meta)
    if (!meta) continue
    const dropped = meta.file_changes_omitted_files
    if (typeof dropped === 'number' && dropped > 0) omitted = true
    if (!Array.isArray(meta.file_changes)) continue
    for (const entry of meta.file_changes) {
      const path = record(entry)?.path
      if (!looksLikeAbsolutePath(path)) continue
      const target = resolveNotePath(path, workspaces)
      if (!target) continue
      const key = `${String(target.workspaceId)}\0${target.path}`
      if (seen.has(key)) continue
      if (total >= MAX_TURN_PATHS) { omitted = true; continue }
      seen.add(key)
      total++
      const list = paths.get(target.workspaceId)
      if (list) list.push(target.path)
      else paths.set(target.workspaceId, [target.path])
    }
  }
  return { found: true, paths, omitted }
}

// --- Review and undo --------------------------------------------------------------------------

export type ChangeGroup = 'agent' | 'during-agent' | 'other'

/** `agent` is the Notes agent's own work; `during-agent` was seen on disk while it worked. */
export function changeGroup(change: Pick<TurnChange, 'source'>): ChangeGroup {
  return change.source === 'agent' ? 'agent' : change.source === 'during-agent' ? 'during-agent' : 'other'
}

export interface RestoreRequest {
  path: string
  /** The version to put back; null deletes the note. */
  hash: string | null
  /** What should be on disk now; null means nothing may exist there. */
  expectedHash: string | null
}

/** How to undo one change, or null when there is nothing to undo (created and deleted in the turn). */
export function undoRequest(change: Pick<TurnChange, 'path' | 'prevHash' | 'hash'>): RestoreRequest | null {
  if (change.prevHash === null && change.hash === null) return null
  return { path: change.path, hash: change.prevHash, expectedHash: change.hash }
}

/** Undoing this change deletes the note, so the person must confirm by name. */
export function undoDeletes(change: Pick<TurnChange, 'prevHash' | 'hash'>): boolean {
  return change.prevHash === null && change.hash !== null
}

export type UndoStatus = 'restored' | 'conflict' | 'failed' | 'skipped'

export interface UndoOutcome {
  path: string
  status: UndoStatus
  message?: string
}

function errorStatus(err: unknown): number | undefined {
  const status = (err as { status?: unknown } | null)?.status
  return typeof status === 'number' ? status : undefined
}

function errorCode(err: unknown): string | undefined {
  const body = (err as { body?: unknown } | null)?.body
  if (typeof body !== 'string' || !body) return undefined
  try {
    const parsed = record(JSON.parse(body))
    return typeof parsed?.code === 'string' ? parsed.code : undefined
  } catch {
    return undefined
  }
}

/** A refused restore because the note changed since it was listed. */
export function isConflict(err: unknown): boolean {
  return errorStatus(err) === 409 && (errorCode(err) ?? 'conflict') === 'conflict'
}

/**
 * Undo each change in turn and report each path. One failure never stops the rest. Only pass
 * the changes the person chose (Undo all passes the `agent` group only).
 */
export async function undoChanges(
  changes: readonly Pick<TurnChange, 'path' | 'prevHash' | 'hash'>[],
  restore: (request: RestoreRequest) => Promise<unknown>,
): Promise<UndoOutcome[]> {
  const outcomes: UndoOutcome[] = []
  for (const change of changes) {
    const request = undoRequest(change)
    if (!request) {
      outcomes.push({ path: change.path, status: 'skipped', message: 'Nothing to undo' })
      continue
    }
    try {
      await restore(request)
      outcomes.push({ path: change.path, status: 'restored' })
    } catch (err) {
      if (isConflict(err)) outcomes.push({ path: change.path, status: 'conflict', message: 'The note changed since this list was made' })
      else outcomes.push({ path: change.path, status: 'failed', message: err instanceof Error ? err.message : String(err) })
    }
  }
  return outcomes
}

/** One line for the person, e.g. "2 restored, 1 changed since (not undone), 1 failed". */
export function describeUndo(outcomes: readonly UndoOutcome[]): string {
  const count = (status: UndoStatus) => outcomes.filter(o => o.status === status).length
  const parts: string[] = []
  const restored = count('restored')
  const conflict = count('conflict')
  const failed = count('failed')
  if (restored) parts.push(`${restored} restored`)
  if (conflict) parts.push(`${conflict} changed since (not undone)`)
  if (failed) parts.push(`${failed} failed`)
  return parts.join(', ') || 'Nothing to undo'
}
