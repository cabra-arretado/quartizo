/**
 * Notes → History (plan 1.6): the open note's versions, newest first, a diff of the selected
 * version against the current text, and Restore this version. Summaries are shown as plain text.
 */
import type { AppApi } from '@kirocrew/app-sdk'
import { useEffect, useRef, useState } from 'react'
import {
  type ApiFailure, type NoteVersion, loadHistory, readVersion, restoreVersion, toFailure, withTimeout,
} from './companionApi'
import DiffView from './DiffView'
import { MAX_KEPT_VERSION_BYTES, versionSourceLabel } from './notesModel'
import { Dialog, ErrorLine, Icon } from './ui'

const PAGE = 50
/** Larger texts are not diffed in the page. */
const MAX_DIFF_CHARS = 2 * 1024 * 1024

/** A listed version, plus the earliest kept one (the `prevHash` of the oldest change). */
export interface HistoryEntry {
  key: string
  hash: string | null
  /** null for the earliest kept version, whose time is unknown. */
  seenAt: number | null
  source: string
  summary: string | null
  created: boolean
  deleted: boolean
  /** false: listed without content (too large, or not kept). */
  hasContent: boolean | null
  size: number | null
}

/** Rows for the list: hidden baselines dropped, and the version before the oldest change appended. */
export function historyEntries(versions: readonly NoteVersion[], complete: boolean): HistoryEntry[] {
  const shown = versions.filter(version => version.source !== 'baseline')
  const entries: HistoryEntry[] = shown.map(version => ({
    key: String(version.id),
    hash: version.hash,
    seenAt: version.seenAt,
    source: version.source,
    summary: version.summary,
    created: version.prevHash === null,
    deleted: version.hash === null,
    hasContent: version.hash === null ? null : version.hasContent,
    size: version.size,
  }))
  const oldest = shown[shown.length - 1]
  if (complete && oldest?.prevHash) {
    entries.push({
      key: `before-${oldest.id}`, hash: oldest.prevHash, seenAt: null, source: 'baseline', summary: null,
      created: false, deleted: false, hasContent: null, size: null,
    })
  }
  return entries
}

function unavailable(entry: HistoryEntry): string | null {
  if (entry.hash === null || entry.hasContent !== false) return null
  return entry.size !== null && entry.size > MAX_KEPT_VERSION_BYTES ? 'Too large to keep' : 'Content not kept'
}

function versionProblem(err: unknown): string {
  const failure = toFailure(err)
  if (failure.code === 'content_unavailable' || failure.code === 'version_not_found') return 'Quartizo did not keep this version’s content.'
  if (failure.code === 'not_utf8') return 'This version is not UTF-8 text, so it can’t be shown.'
  return `Could not load this version: ${failure.message}`
}

type Selected =
  | { state: 'loading' }
  | { state: 'ready'; content: string }
  | { state: 'deleted' }
  | { state: 'unavailable'; message: string }

export interface HistoryPanelProps {
  api: AppApi
  workspaceId: number
  path: string
  /** The note's text as shown (draft or file). */
  currentContent: string
  /** The hash of the file on disk. */
  currentHash: string
  hasDraft: boolean
  /** Why the note can't be written now, if it can't. */
  writeProblem: string | null
  onRestored: (deleted: boolean) => void
  onConflict: () => void
  onClose: () => void
}

export default function HistoryPanel({ api, workspaceId, path, currentContent, currentHash, hasDraft, writeProblem, onRestored, onConflict, onClose }: HistoryPanelProps) {
  const [versions, setVersions] = useState<NoteVersion[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [enabled, setEnabled] = useState(true)
  const [failure, setFailure] = useState<ApiFailure | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [selected, setSelected] = useState<Selected | null>(null)
  const [restoring, setRestoring] = useState(false)
  const [restoreFailure, setRestoreFailure] = useState<ApiFailure | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => { heading.current?.focus() }, [])

  // Reload the list whenever the file changes (a save, a restore, a change on disk).
  useEffect(() => {
    let cancelled = false
    setFailure(null)
    withTimeout(loadHistory(api, workspaceId, path, { limit: PAGE })).then(result => {
      if (cancelled) return
      setVersions(result.versions)
      setHasMore(result.hasMore)
      setEnabled(result.enabled)
    }, error => { if (!cancelled) setFailure(toFailure(error)) })
    return () => { cancelled = true }
  }, [api, currentHash, path, workspaceId])

  const entries = historyEntries(versions ?? [], !hasMore)
  const entry = entries.find(item => item.key === selectedKey) ?? null

  useEffect(() => {
    if (!entry) { setSelected(null); return }
    if (entry.hash === null) { setSelected({ state: 'deleted' }); return }
    const missing = unavailable(entry)
    if (missing) { setSelected({ state: 'unavailable', message: `${missing}.` }); return }
    let cancelled = false
    setSelected({ state: 'loading' })
    withTimeout(readVersion(api, workspaceId, path, entry.hash)).then(result => {
      if (cancelled) return
      setSelected(result.content.length > MAX_DIFF_CHARS
        ? { state: 'unavailable', message: 'This version is too large to compare here.' }
        : { state: 'ready', content: result.content })
    }, error => { if (!cancelled) setSelected({ state: 'unavailable', message: versionProblem(error) }) })
    return () => { cancelled = true }
    // The entry's identity changes on every list reload; its key and hash are what matter.
  }, [api, entry?.key, entry?.hash, path, workspaceId])

  const loadMore = async () => {
    const last = versions?.[versions.length - 1]
    if (!last || loadingMore) return
    setLoadingMore(true)
    try {
      const result = await withTimeout(loadHistory(api, workspaceId, path, { limit: PAGE, before: last.id }))
      setVersions(previous => [...(previous ?? []), ...result.versions])
      setHasMore(result.hasMore)
    } catch (error) {
      setFailure(toFailure(error))
    } finally {
      setLoadingMore(false)
    }
  }

  const restore = async () => {
    if (!entry || restoring) return
    setConfirmDelete(false)
    setRestoring(true)
    setRestoreFailure(null)
    try {
      await withTimeout(restoreVersion(api, workspaceId, path, entry.hash, currentHash))
      onRestored(entry.hash === null)
    } catch (error) {
      const problem = toFailure(error)
      if (problem.code === 'conflict') onConflict()
      else setRestoreFailure(problem)
    } finally {
      setRestoring(false)
    }
  }

  const isCurrent = !!entry && entry.hash === currentHash
  const blocked = hasDraft ? 'Save or discard your changes first.'
    : writeProblem ? writeProblem
    : isCurrent ? 'This is the current version.'
    : selected?.state === 'unavailable' ? 'This version’s content was not kept, so it can’t be restored.'
    : selected?.state === 'loading' ? 'Loading this version…'
    : null

  return <aside className="qz-note-history qz-panel-surface" aria-labelledby="qz-note-history-title">
    <div className="qz-note-history-heading">
      <h3 id="qz-note-history-title" ref={heading} tabIndex={-1}>History</h3>
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Close history" title="Close history"
        onClick={onClose}><Icon name="close" /></button>
    </div>
    <ErrorLine failure={failure} />
    {!enabled && <p className="qz-notice" role="note">Note history is off for this Workspace. Turn on Keep note history in Settings to keep versions.</p>}
    {versions === null && !failure && <p className="qz-muted" role="status">Loading versions…</p>}
    {versions !== null && entries.length === 0 && enabled && <p className="qz-muted">No versions kept yet. Quartizo keeps one each time this note changes.</p>}
    {entries.length > 0 && <ul className="qz-version-list" aria-label="Versions">
      {entries.map(item => {
        const time = item.seenAt === null ? 'Before the changes below' : new Date(item.seenAt).toLocaleString()
        const missing = unavailable(item)
        const label = versionSourceLabel(item.source)
        return <li key={item.key}>
          <button type="button" className="qz-version" aria-pressed={item.key === selectedKey}
            aria-label={`${label}, ${time}${item.hash === currentHash ? ', current version' : ''}`}
            onClick={() => { setSelectedKey(item.key === selectedKey ? null : item.key); setRestoreFailure(null); setConfirmDelete(false) }}>
            <span className="qz-version-head">
              <span className="qz-version-source">{label}</span>
              {item.hash === currentHash && <span className="qz-version-badge">Current</span>}
              {item.created && <span className="qz-version-badge">Created</span>}
              {item.deleted && <span className="qz-version-badge">Deleted</span>}
            </span>
            <span className="qz-muted qz-version-time">{time}</span>
            {item.summary && <span className="qz-version-summary">{item.summary}</span>}
            {missing && <span className="qz-muted qz-version-summary">{missing}</span>}
          </button>
        </li>
      })}
    </ul>}
    {hasMore && <button type="button" className="qz-button" data-variant="quiet" disabled={loadingMore} onClick={() => void loadMore()}>
      {loadingMore ? 'Loading…' : 'Show older versions'}
    </button>}
    {entry && <section className="qz-stack qz-version-detail" aria-label="Selected version">
      {selected?.state === 'loading' && <p className="qz-muted" role="status">Loading version…</p>}
      {selected?.state === 'unavailable' && <p className="qz-muted">{selected.message}</p>}
      {selected?.state === 'deleted' && <p className="qz-muted">The note was deleted in this version. Restoring it deletes the note.</p>}
      {selected?.state === 'ready' && <>
        <p className="qz-muted qz-version-caption">What restoring changes: − lines are in the current note, + lines in this version.</p>
        <DiffView oldText={currentContent} newText={selected.content} label={`Restoring ${path}`} height={320} />
      </>}
      <div className="qz-actions">
        <button type="button" className="qz-button" data-variant="primary" disabled={!!blocked || restoring}
          aria-describedby={blocked ? 'qz-restore-blocked' : undefined}
          onClick={() => { if (entry.hash === null) setConfirmDelete(true); else void restore() }}>
          {restoring ? 'Restoring…' : 'Restore this version'}
        </button>
      </div>
      {blocked && <p id="qz-restore-blocked" className="qz-muted qz-note-message">{blocked}</p>}
      {confirmDelete && <Dialog label="Delete note" onCancel={() => setConfirmDelete(false)}>
        <p>Restoring this version deletes <code className="qz-mono">{path}</code>. Delete it?</p>
        <div className="qz-actions">
          <button type="button" className="qz-button qz-destructive" onClick={() => void restore()}>Delete note</button>
          <button type="button" className="qz-button" data-variant="quiet" onClick={() => setConfirmDelete(false)}>Keep note</button>
        </div>
      </Dialog>}
      <ErrorLine failure={restoreFailure} />
    </section>}
  </aside>
}
