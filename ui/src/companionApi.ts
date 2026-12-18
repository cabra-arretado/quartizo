/**
 * Client for Quartizo's backend (reached through the gateway proxy at
 * /apps/quartizo/api/...; wire shapes in backend/server.py and
 * backend/companion.py) and the pure rules the views apply to its answers.
 *
 * Mutations carry file hashes and source snapshots; files remain authoritative.
 */
import type { AppApi } from '@kirocrew/app-sdk'

export const BACKEND_BASE = '/apps/quartizo/api'

/** Each request gives up after this long; a timeout counts as a failure. */
export const REQUEST_TIMEOUT_MS = 15000

export type TaskStatus = string
export interface BoardColumn { id: TaskStatus; label: string; color?: string }
export const REPAIR_COLUMN: BoardColumn = { id: 'repair', label: 'Needs a column' }

export interface Workspace {
  id: number
  /** 32 random hex chars, unique per registration (ids are never reused either). */
  uid: string
  name: string
  path: string
  columns: BoardColumn[]
  columnsVersion: number
  /** Included in the shared Quartizo index. */
  companion?: boolean
  /** Tasks left from the removed database board; removing the folder deletes them. */
  oldTasks?: number
  /** The folder no longer exists on disk (reported for disabled folders too). */
  missing?: boolean
  /** Keep note history (versions) for this folder; on by default. */
  keepHistory?: boolean
}

export interface ApiFailure {
  status?: number
  code?: string
  message: string
}

/** Map anything AppApi throws to a displayable failure, keeping the backend's code. */
export function toFailure(err: unknown): ApiFailure {
  const e = err as { name?: string; status?: unknown; body?: unknown; message?: unknown } | null
  if (err instanceof RequestTimeout) return { code: 'timeout', message: err.message }
  if (e?.name === 'AppApiPermissionError') {
    return { code: 'permission_denied', message: 'Quartizo has not declared access to this API in app.json.' }
  }
  const status = typeof e?.status === 'number' ? e.status : undefined
  let parsed: Record<string, unknown> | undefined
  if (typeof e?.body === 'string' && e.body) {
    try {
      const v: unknown = JSON.parse(e.body)
      if (v && typeof v === 'object' && !Array.isArray(v)) parsed = v as Record<string, unknown>
    } catch {
      /* not JSON */
    }
  }
  const code = typeof parsed?.code === 'string' ? parsed.code : undefined
  const message =
    typeof parsed?.error === 'string' ? parsed.error : typeof e?.message === 'string' ? e.message : String(err)
  return { status, code, message }
}

/** What withTimeout rejects with; toFailure maps it to the code `timeout`. */
export class RequestTimeout extends Error {
  override name = 'RequestTimeout'
}

/**
 * Reject if `p` has not settled within `ms`; the late result is ignored. With `abort`, the
 * request is also cancelled, so a late save can't land after the caller has moved on. (The
 * backend may still have written it: a caller that retries reads the note again first.)
 */
export function withTimeout<T>(p: Promise<T>, ms: number = REQUEST_TIMEOUT_MS, abort?: AbortController): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      abort?.abort()
      reject(new RequestTimeout(`request timed out after ${Math.round(ms / 1000)} s`))
    }, ms)
  })
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer))
}

/** Query string with encodeURIComponent (the backend's parse_qs reads a raw `+` as a space). */
export function query(params: Record<string, string | undefined>): string {
  const parts = Object.entries(params)
    .filter((kv): kv is [string, string] => kv[1] !== undefined && kv[1] !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
  return parts.length ? `?${parts.join('&')}` : ''
}

export async function listWorkspaces(api: AppApi): Promise<Workspace[]> {
  const res = await api.get<{ workspaces: Workspace[] }>(`${BACKEND_BASE}/workspaces`)
  return res.workspaces
}

/** Register and enable a folder in one request. */
export async function addWorkspace(api: AppApi, path: string, name?: string): Promise<Workspace> {
  const res = await api.post<{ workspace: Workspace }>(`${BACKEND_BASE}/workspaces`, name ? { path, name, companion: true } : { path, companion: true })
  return res.workspace
}

export async function saveColumns(api: AppApi, wsId: number, columns: BoardColumn[], columnsVersion: number): Promise<Workspace> {
  const res = await api.put<{ workspace: Workspace }>(workspacePath(wsId, 'columns'), { columns, columnsVersion })
  return res.workspace
}

/**
 * Call only after the user confirmed in the UI. The folder and its files are not touched. A folder
 * with old database tasks is refused (409 `has_old_tasks`) unless `deleteOldTasks`, which deletes them.
 */
export async function removeWorkspace(api: AppApi, wsId: number, deleteOldTasks = false): Promise<void> {
  await api.del(`${BACKEND_BASE}/workspaces/${wsId}${deleteOldTasks ? '?deleteOldTasks=1' : ''}`)
}

export interface Diagnostic {
  code: string
  message: string
  /** `duplicate_id` only: the other notes using the same ticket ID. */
  others?: { workspaceId: number; workspace: string; path: string }[]
}

export type IndexState = 'off' | 'unavailable' | 'unindexed' | 'scanning' | 'ready' | 'stale' | 'error'

export interface IndexStatus {
  state: IndexState
  queued?: boolean
  progress?: { notes: number; startedAt: number; rebuild: boolean } | null
  /** When the generation being shown finished (epoch ms). */
  indexedAt?: number | null
  /** False when a limit or an unreadable folder stopped the scan early. */
  complete?: boolean
  files?: number
  /** Notes shown from an earlier scan because this one could not read or reach them. */
  retained?: number
  error?: { code: string; message: string; at: number | null } | string | null
  outdated?: boolean
  maintenance?: TaskStatus[]
  migrationPending?: boolean
  writeBlocked?: ApiFailure | null
}

export interface CompanionWorkspace {
  workspace: Workspace
  index: IndexStatus
}

export interface CompanionStatus {
  available: boolean
  error: string | null
  writeBlocked?: ApiFailure | null
  workspaces: CompanionWorkspace[]
}

export interface NoteItem {
  path: string
  title: string
  hash: string | null
  mtimeMs: number | null
  diagnostics: Diagnostic[]
  retained: boolean
}

export interface Ticket extends NoteItem {
  id: string | null
  status: TaskStatus | null
  order: string | null
  todos: { total: number; done: number }
  lane: TaskStatus
}

export interface BoardData {
  workspace: Workspace
  index: IndexStatus
  /** Sorted by the backend: rank (ASCII), then ticket ID, then path. */
  tickets: Ticket[]
}

export interface TodoItem {
  markerStart?: number
  ordinal: number
  line: number
  column: number
  checked: boolean
  text: string
  depth: number
  heading: string | null
}

export interface TodoGroup {
  workspaceId: number
  workspace: string
  path: string
  title: string
  ticket: boolean
  ticketId: string | null
  status: TaskStatus | null
  statusLabel?: string | null
  hash: string | null
  retained: boolean
  diagnostics?: Diagnostic[]
  items: TodoItem[]
}

export type TodoState = 'open' | 'done' | 'all'

export interface TodoData {
  groups: TodoGroup[]
  truncated: boolean
  index: Record<string, IndexStatus>
}

const COMPANION = `${BACKEND_BASE}/companion`

export function companionStatus(api: AppApi): Promise<CompanionStatus> {
  return api.get<CompanionStatus>(COMPANION)
}

/** Call only after the user confirmed in the UI. Changes application state only. */
export function setCompanion(api: AppApi, wsId: number, enabled: boolean): Promise<{ workspace: Workspace; index: IndexStatus }> {
  return api.put(`${BACKEND_BASE}/workspaces/${wsId}/companion`, { enabled })
}

/** Ask for a rescan. `manual` bypasses the backend's throttle; `rebuild` re-parses every note. */
export function requestRefresh(
  api: AppApi,
  opts: { workspaceId?: number; rebuild?: boolean; manual?: boolean } = {},
): Promise<{ requested: number[]; skipped: number[] }> {
  const body: Record<string, unknown> = {}
  if (opts.workspaceId !== undefined) body.workspaceId = opts.workspaceId
  if (opts.rebuild) body.rebuild = true
  if (opts.manual) body.manual = true
  return api.post(`${COMPANION}/refresh`, body)
}

export function loadBoard(api: AppApi, wsId: number): Promise<BoardData> {
  return api.get<BoardData>(`${BACKEND_BASE}/workspaces/${wsId}/board`)
}

export function loadTodos(api: AppApi, state: TodoState, wsId?: number): Promise<TodoData> {
  return api.get<TodoData>(`${COMPANION}/todos${query({ workspace: wsId === undefined ? undefined : String(wsId), state })}`)
}

/** Tickets per lane, keeping the backend's order inside each. */
export function groupLanes(columns: readonly BoardColumn[], tickets: readonly Ticket[]): Record<TaskStatus, Ticket[]> {
  const repair: Ticket[] = []
  const lanes = new Map(columns.map(column => [column.id, [] as Ticket[]]))
  lanes.set(REPAIR_COLUMN.id, repair)
  for (const t of tickets) (lanes.get(t.lane) ?? repair).push(t)
  return Object.fromEntries(lanes)
}

/** Whether the status should be called out next to the data (not "ready"). */
export function indexWarning(index: IndexStatus | undefined): string | null {
  if (!index) return null
  if (index.writeBlocked) return index.writeBlocked.message
  switch (index.state) {
    case 'off':
      return 'This folder is hidden in Quartizo.'
    case 'unavailable':
      return `The Markdown index is unavailable: ${typeof index.error === 'string' ? index.error : 'parsers failed to load'}.`
    case 'unindexed':
      return 'Not indexed yet.'
    case 'error':
    case 'stale': {
      const message = index.error && typeof index.error === 'object' ? index.error.message : 'the last scan failed'
      return index.state === 'stale'
        ? `The last scan failed (${message}); showing the previous scan.`
        : `Indexing failed: ${message}.`
    }
    default:
      break
  }
  const parts: string[] = []
  if (index.migrationPending) parts.push('Old task migration is unfinished. Resume it in Settings before editing this workspace.')
  if (index.maintenance?.length) parts.push('Some columns have unfinished ordering maintenance. Resume it in Tasks before editing those tickets.')
  if (index.complete === false) parts.push('The last scan was incomplete (a limit was reached or a folder could not be read): notes it did not reach are shown as last indexed, and none were treated as deleted.')
  else if (index.retained) parts.push(`${index.retained} note(s) could not be read and are shown as last indexed.`)
  if (index.outdated) parts.push('This index was built by an older version; refresh to update it.')
  return parts.length ? parts.join(' ') : null
}

export function describeIndex(index: IndexStatus | undefined, now: number = Date.now()): string {
  if (!index) return ''
  if (index.state === 'scanning') {
    if (!index.progress) return 'Scan queued…'
    const { notes, rebuild } = index.progress
    return `Scanning… ${notes} ${notes === 1 ? 'note' : 'notes'} read${rebuild ? ' (rebuild)' : ''}`
  }
  if (!index.indexedAt) return ''
  const files = index.files ?? 0
  return `${files} ${files === 1 ? 'note' : 'notes'} indexed ${ago(index.indexedAt, now)}`
}

export function ago(at: number, now: number): string {
  const s = Math.max(0, Math.round((now - at) / 1000))
  if (s < 5) return 'just now'
  if (s < 60) return `${s} s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m} min ago`
  return new Date(at).toLocaleString()
}

/** Matches TODOs by label, note title, path or heading (case-insensitive). */
export function filterTodos(groups: readonly TodoGroup[], needle: string): TodoGroup[] {
  const q = needle.trim().toLocaleLowerCase()
  if (!q) return [...groups]
  const out: TodoGroup[] = []
  for (const g of groups) {
    const whole = `${g.title}\n${g.path}`.toLocaleLowerCase().includes(q)
    const items = whole ? g.items : g.items.filter(i => `${i.text}\n${i.heading ?? ''}`.toLocaleLowerCase().includes(q))
    if (items.length) out.push({ ...g, items })
  }
  return out
}

/** A readable label for a checkbox's raw inline Markdown (shown as text, never rendered). */
export function todoLabel(text: string): string {
  return text.trim() || '(empty)'
}

export interface SourceNote { path: string; hash: string; content: string }
export interface MutationResult { path: string; hash: string; id?: string; status?: TaskStatus; order?: string }
export interface NoteEntry {
  path: string
  title: string
  /** Kiro Notes' tag rules (backend/mdsource.py `_tags`); absent from older backends. */
  tags?: string[]
}
export interface NotesData { notes: NoteEntry[]; index: IndexStatus }
export interface BacklinksData { notes: NoteEntry[]; truncated: boolean }
export interface NoteSnapshot { path: string; hash: string }
export interface MoveRequest {
  path: string
  expectedHash: string
  status: TaskStatus
  /** Previous and next destination neighbours, after removing the moving card. */
  before?: NoteSnapshot
  after?: NoteSnapshot
}

function workspacePath(wsId: number, action: string): string {
  return `${BACKEND_BASE}/workspaces/${wsId}/${action}`
}

export function readSource(api: AppApi, wsId: number, path: string): Promise<SourceNote> {
  return api.get(workspacePath(wsId, 'source') + query({ path }))
}

export function listNotes(api: AppApi, wsId: number): Promise<NotesData> {
  return api.get(workspacePath(wsId, 'notes'))
}

export function listBacklinks(api: AppApi, wsId: number, path: string): Promise<BacklinksData> {
  return api.get(workspacePath(wsId, 'backlinks') + query({ path }))
}

/** A new note; refused (409 `exists`) if something is already at `path`. */
/** `plain`: a ticket's text is saved as a plain note (its ticket properties dropped), as for "Save as new note". */
export function createNote(api: AppApi, wsId: number, path: string, content?: string, options?: { plain?: boolean }): Promise<MutationResult> {
  const body = content === undefined ? { path } : { path, content }
  return api.post(workspacePath(wsId, 'notes'), options?.plain ? { ...body, plain: true } : body)
}

export function saveNote(api: AppApi, wsId: number, path: string, content: string, expectedHash: string, signal?: AbortSignal): Promise<MutationResult> {
  const body = { path, content, expectedHash }
  return signal ? api.put(workspacePath(wsId, 'source'), body, { signal }) : api.put(workspacePath(wsId, 'source'), body)
}

export function createTicket(api: AppApi, wsId: number, body: { path: string; title: string; body?: string; status?: TaskStatus }): Promise<MutationResult> {
  return api.post(workspacePath(wsId, 'tickets'), body)
}
export function promoteNote(api: AppApi, wsId: number, note: SourceNote, status?: TaskStatus): Promise<MutationResult> {
  return api.post(workspacePath(wsId, 'tickets/promote'), { path: note.path, expectedHash: note.hash, ...(status === undefined ? {} : { status }) })
}
export function moveTicket(api: AppApi, wsId: number, body: MoveRequest): Promise<MutationResult> {
  return api.post(workspacePath(wsId, 'tickets/move'), body)
}
export function toggleTodo(api: AppApi, group: TodoGroup, item: TodoItem, checked: boolean): Promise<MutationResult> {
  return api.post(workspacePath(group.workspaceId, 'todos/toggle'), {
    path: group.path, expectedHash: group.hash, markerStart: item.markerStart,
    line: item.line, column: item.column, checked,
  })
}
export function rebalanceTickets(api: AppApi, wsId: number, status: TaskStatus, reconcile = false): Promise<unknown> {
  return api.post(workspacePath(wsId, 'tickets/rebalance'), { status, confirm: true, reconcile })
}

/** Writes require a complete current snapshot; last-known rows remain browsable. */
export function mutationProblem(index: IndexStatus | undefined, note?: { hash: string | null; retained: boolean; diagnostics?: Diagnostic[]; status?: TaskStatus | null }): string | null {
  if (index?.writeBlocked) return index.writeBlocked.message
  if (index?.migrationPending) return 'Finish the old task migration in Settings before editing this workspace.'
  if (!index || index.state !== 'ready' || index.complete !== true || !!index.retained || index.outdated || index.error) {
    return 'Wait for a complete, current index before editing. Refresh if needed.'
  }
  if (note?.status && index.maintenance?.includes(note.status)) return 'This column has unfinished order maintenance. Resume maintenance before moving cards.'
  if (note && (!note.hash || note.retained || note.diagnostics?.some(d => d.code !== 'unconfigured_status'))) return 'Repair or refresh this note before editing it.'
  return null
}

/** Build a move against the displayed source hashes, never JavaScript-number ranks. */
export function planMove(tickets: readonly Ticket[], ticket: Ticket, status: TaskStatus, position?: number): MoveRequest {
  if (!ticket.hash) throw new Error('Refresh this ticket before moving it.')
  const destination = tickets.filter(t => t.path !== ticket.path && t.lane === status)
  if (position !== undefined && (!Number.isInteger(position) || position < 0 || position > destination.length)) {
    throw new Error('The destination card changed. Refresh before moving this ticket.')
  }
  const at = position ?? destination.length
  const previous = destination[at - 1]
  const next = destination[at]
  const snapshot = (t: Ticket): NoteSnapshot => {
    if (!t.hash || t.retained || t.diagnostics.length || !t.id || !t.order) throw new Error('Refresh or repair the destination column before moving cards.')
    return { path: t.path, hash: t.hash }
  }
  return {
    path: ticket.path, expectedHash: ticket.hash, status,
    ...(previous ? { before: snapshot(previous) } : {}),
    ...(next ? { after: snapshot(next) } : {}),
  }
}

export interface MigrationTask { id: number; uid: string; title: string; status: TaskStatus; path: string; noteRef: string | null; slotId: string | null; migrated?: boolean; changed?: boolean }
export interface MigrationPreview { workspace: Workspace; planHash: string; tasks: MigrationTask[]; warnings: string[]; backupRequired: boolean; complete?: boolean; backup?: MigrationBackup | null }
export interface MigrationBackup { directory: string; database: string; export: string }
export interface MigrationResult { backup: MigrationBackup; migrated: { uid: string; path: string }[]; remaining: number; complete: boolean }
export function previewMigration(api: AppApi, wsId: number): Promise<MigrationPreview> {
  return api.get(workspacePath(wsId, 'migration'))
}
export function migrateTasks(api: AppApi, wsId: number, planHash: string, acceptCurrent = false): Promise<MigrationResult> {
  return api.post(workspacePath(wsId, 'migration'), { planHash, confirm: true, ...(acceptCurrent ? { acceptCurrent: true } : {}) })
}
export function exportLegacyTasks(api: AppApi, wsId: number): Promise<unknown> {
  return api.get(workspacePath(wsId, 'legacy-tasks'))
}

export function demoteTicket(api: AppApi, wsId: number, ticket: Ticket): Promise<MutationResult> {
  return api.post(workspacePath(wsId, 'tickets/demote'), { path: ticket.path, expectedHash: ticket.hash })
}

// --- Note history, turns, restore and lint (plan item 1) -------------------------------------
// Wire shapes in backend/history.py and backend/server.py `_handle_history`.

export type VersionSource = 'quartizo' | 'restore' | 'agent' | 'during-agent' | 'disk' | 'baseline' | (string & {})

export interface NoteVersion {
  id: number
  /** null: the note was deleted. */
  hash: string | null
  /** null: the note was created. */
  prevHash: string | null
  seenAt: number
  source: VersionSource
  turnId: string | null
  summary: string | null
  size: number | null
  hasContent: boolean
}

export interface NoteHistory { versions: NoteVersion[]; hasMore: boolean; enabled: boolean }

export interface TurnInfo {
  id: string
  conversationKey: string
  startedAt: number
  endedAt: number | null
  open: boolean
  omitted: boolean
}

export interface TurnChange {
  path: string
  /** null: created during the turn. */
  prevHash: string | null
  /** null: deleted during the turn. */
  hash: string | null
  source: VersionSource
  sources: VersionSource[]
  /** null when either side's content was not kept. */
  added: number | null
  removed: number | null
  beforeAvailable: boolean
  afterAvailable: boolean
  summaries: string[]
  firstVersionId: number
  lastVersionId: number
  seenAt: number
}

export interface TurnChanges { turn: TurnInfo; changes: TurnChange[] }
export interface VersionContent { path: string; hash: string; content: string }
export interface RestoreResult { path: string; hash: string | null; restored: true }

export interface LintFinding {
  path: string
  line: number
  col: number
  code: string
  severity: 'error' | 'warning' | 'info' | (string & {})
  message: string
}
export interface LintReport { path: string; findings: LintFinding[]; hasErrors: boolean }

/** Opens a turn for one Conversation; the index tags what changes on disk while it is open. */
export function openTurn(api: AppApi, wsId: number, conversationKey: string, init?: RequestInit): Promise<{ turnId: string; startedAt: number }> {
  return api.post(workspacePath(wsId, 'turns'), { conversationKey }, init)
}

/** Closes a turn; its `during-agent` versions of `paths` become `agent`. */
export function endTurn(api: AppApi, wsId: number, turnId: string, paths: readonly string[], omitted: boolean): Promise<{ turnId: string; relabelled: number }> {
  return api.post(workspacePath(wsId, `turns/${encodeURIComponent(turnId)}/end`), { paths, omitted })
}

export function loadTurnChanges(api: AppApi, wsId: number, turnId: string): Promise<TurnChanges> {
  return api.get(workspacePath(wsId, `turns/${encodeURIComponent(turnId)}/changes`))
}

export function loadHistory(api: AppApi, wsId: number, path: string, opts: { limit?: number; before?: number } = {}): Promise<NoteHistory> {
  return api.get(workspacePath(wsId, 'history') + query({
    path, limit: opts.limit === undefined ? undefined : String(opts.limit), before: opts.before === undefined ? undefined : String(opts.before),
  }))
}

/** 404 `version_not_found` / `content_unavailable`, 415 `not_utf8`. */
export function readVersion(api: AppApi, wsId: number, path: string, hash: string): Promise<VersionContent> {
  return api.get(workspacePath(wsId, 'history/content') + query({ hash, path }))
}

/**
 * Call only after the user asked for it (and confirmed a delete). `hash` null deletes the note,
 * `expectedHash` null requires that nothing exists there. 409 `conflict` carries `currentHash`.
 */
export function restoreVersion(api: AppApi, wsId: number, path: string, hash: string | null, expectedHash: string | null): Promise<RestoreResult> {
  return api.post(workspacePath(wsId, 'history/restore'), { path, hash, expectedHash })
}

export function setKeepHistory(api: AppApi, wsId: number, enabled: boolean): Promise<{ workspace: Workspace }> {
  return api.put(workspacePath(wsId, 'keep-history'), { enabled })
}

export function lintNote(api: AppApi, wsId: number, path: string): Promise<LintReport> {
  return api.get(workspacePath(wsId, 'lint') + query({ path }))
}

// --- Frontmatter properties (plan 5e) and note move (plan 6) ---------------------------------
// Wire shapes in backend/frontmatter_patch.py and backend/companion_write.py.

export type PropertyKind = 'string' | 'number' | 'bool' | 'date' | 'list' | 'other'
export type PropertyScalar = string | number | boolean
export type PropertyValue = PropertyScalar | PropertyScalar[] | null

export interface NoteProperty {
  key: string
  kind: PropertyKind
  /** `date` is `YYYY-MM-DD`; `other` is null. */
  value: PropertyValue
  editable: boolean
  /** null when editable; else `edit_in_raw`, `ticket_identity` or `ticket_status`. */
  reason: string | null
}

export interface NoteProperties {
  path: string
  hash: string
  properties: NoteProperty[]
  /** The frontmatter could not be read (e.g. `invalid_metadata`); `properties` is then empty. */
  error?: { code: string; message: string }
}

export interface PropertyPatch {
  path: string
  expectedHash: string
  set?: Record<string, PropertyScalar | PropertyScalar[]>
  unset?: string[]
  /** Force text or a date for a value being set. */
  kinds?: Record<string, 'string' | 'date'>
}

export function loadProperties(api: AppApi, wsId: number, path: string): Promise<NoteProperties> {
  return api.get(workspacePath(wsId, 'properties') + query({ path }))
}

/** 409 `conflict` (with `currentHash`), `edit_in_raw`, `invalid_metadata`, `protected_property`; 400 `bad_property`. */
export function patchProperties(api: AppApi, wsId: number, body: PropertyPatch): Promise<NoteProperties> {
  return api.post(workspacePath(wsId, 'properties'), { set: {}, unset: [], ...body })
}

export interface MovePreview {
  /** Wikilinks that would be rewritten. */
  links: number
  /** Notes (current paths) that would change. */
  notes: string[]
  /** Notes that could not be read: `unreadable`, `not_utf8`. */
  skipped: { path: string; reason: string }[]
}

export interface MoveNoteResult {
  path: string
  hash: string
  updated: string[]
  /** `changed` (changed on disk since the plan), `unreadable`, `not_utf8`. */
  skipped: { path: string; reason: string }[]
  failed: { path: string; error: string }[]
}

/** 409 `exists`, 400 `same_path`/`bad_path`/`not_markdown`/`unlinkable_path`, 409 `index_not_ready`. */
export function previewNoteMove(api: AppApi, wsId: number, path: string, newPath: string, init?: RequestInit): Promise<MovePreview> {
  return api.get(workspacePath(wsId, 'notes/move-preview') + query({ path, newPath }), init)
}

/** Call only after the user confirmed. Hash-checked: 409 `conflict` when the note changed on disk. `restorable`: Undo can bring it back. */
export function deleteNote(api: AppApi, wsId: number, path: string, expectedHash: string): Promise<{ path: string; hash: null; restorable: boolean }> {
  return api.post(workspacePath(wsId, 'notes/delete'), { path, expectedHash })
}

/** Call only after the user asked for it. 409 `exists`/`conflict`, 400 `unlinkable_path` (retry without link updates). */
export function moveNote(api: AppApi, wsId: number, body: { path: string; newPath: string; expectedHash: string; updateLinks: boolean }): Promise<MoveNoteResult> {
  return api.post(workspacePath(wsId, 'notes/move'), body)
}
