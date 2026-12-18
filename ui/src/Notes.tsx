import type { AppApi } from '@kirocrew/app-sdk'
import { SegmentedControl } from '@kirocrew/app-sdk/ui'
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AskAgentButton } from './AskAgent'
import {
  type ApiFailure,
  type BacklinksData,
  type BoardColumn,
  type CompanionWorkspace,
  type MoveNoteResult,
  type NoteEntry,
  type SourceNote,
  type Workspace,
  companionStatus,
  createNote,
  deleteNote,
  indexWarning,
  listBacklinks,
  listNotes,
  readSource,
  restoreVersion,
  toFailure,
  withTimeout,
} from './companionApi'
import DiffView from './DiffView'
import FindBar from './FindBar'
import HistoryPanel from './HistoryPanel'
import { renderMarkdownBlocks } from './markdown'
import MoveDialog from './MoveDialog'
import { headingColorCss } from './noteAppearance'
import { copyPath, retryDelay } from './noteDrafts'
import type { NoteLocation } from './noteNav'
import {
  type BlockEdit, type NoteDocument, type NoteTree, beginBlockEdit, blockEditText, blockIndexForLine, countTags,
  documentContent, filterNotes, makeNoteTree, moveSummary, openDocument, setNoteTaskChecked, sortedTags, spliceBlockEdit,
} from './notesModel'
import { DEFAULT_NOTE_FOLDER, type NoteFolderPreferences, type NoteWidth, type Preferences } from './preferences'
import PropertiesPane from './PropertiesPane'
import SuggestPopup from './SuggestPopup'
import { placeCaretAtLine, topVisibleLine } from './textareaCaret'
import { ConnectFolder, Dialog, ErrorLine, Icon, inDialog, Menu, usePageVisible, Loading } from './ui'
import { type NoteEdits, noteKey, useNoteEdits } from './useNoteEdits'
import { useTextareaSuggest } from './useTextareaSuggest'
import { makeWikilinkResolver } from './wikilinks'

const POLL_MS = 3000
const isApple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const EMPTY_NOTES: NoteEntry[] = []
const MAX_PINNED_NOTES = 25
const AUTOSAVE_DELAY_MS = 800
const MAX_EXPANDED_FOLDERS = 50
const MAX_LIST_LIMIT = 50_000

function openFolders(expanded: string[], path: string): string[] {
  const segments = path.split('/').slice(0, -1)
  const folders = segments.map((_, index) => `${segments.slice(0, index + 1).join('/')}/`)
  return [...expanded.filter(folder => !folders.includes(folder)), ...folders].slice(-MAX_EXPANDED_FOLDERS)
}

/** Poll the index revision, and fetch the catalog only if that revision changed. */
function useCatalog(api: AppApi, active: boolean, workspaceId: number | null) {
  const visible = usePageVisible()
  const [workspaces, setWorkspaces] = useState<CompanionWorkspace[] | null>(null)
  const [catalog, setCatalog] = useState<{ workspaceId: number; notes: NoteEntry[] } | null>(null)
  const [failure, setFailure] = useState<ApiFailure | null>(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!active || !visible) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let listedRevision: string | undefined
    let reported: string | undefined
    const load = async () => {
      try {
        const status = await withTimeout(companionStatus(api))
        if (cancelled) return
        const enabled = status.workspaces.filter(item => item.workspace.companion)
        const nextReported = JSON.stringify(enabled)
        if (reported !== nextReported) {
          setWorkspaces(enabled)
          reported = nextReported
        }
        const selected = enabled.find(item => item.workspace.id === workspaceId)
        if (!status.available) throw new Error(status.error ?? 'The Markdown index is unavailable.')
        if (selected) {
          const revision = `${selected.workspace.id}:${selected.index.indexedAt ?? ''}`
          if (revision !== listedRevision) {
            const result = await withTimeout(listNotes(api, selected.workspace.id))
            if (cancelled) return
            setCatalog({ workspaceId: selected.workspace.id, notes: result.notes })
            listedRevision = revision
          }
        } else {
          setCatalog(null)
        }
        setFailure(null)
      } catch (error) {
        if (!cancelled) setFailure(toFailure(error))
      } finally {
        if (!cancelled) timer = setTimeout(load, POLL_MS)
      }
    }
    void load()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [active, api, reload, visible, workspaceId])

  const current = workspaces?.find(item => item.workspace.id === workspaceId)
  return {
    current,
    failure,
    workspaces,
    notes: current && catalog?.workspaceId === current.workspace.id ? catalog.notes : null,
    refresh: () => setReload(value => value + 1),
    visible,
  }
}

export default function NotesView({ api, active, workspaceId, request, preferences, onPreferencesChange, onSettings, onAskChat, onUnsavedChange, noteViewReset = 0 }: {
  api: AppApi
  active: boolean
  workspaceId: number | null
  request: NoteLocation | null
  preferences: Preferences
  onPreferencesChange: (patch: Partial<Preferences>) => void
  onSettings: () => void
  onAskChat: (workspace: Workspace, note: string | null) => void
  /** Keys (see noteKey) of notes whose text is not on disk yet. */
  onUnsavedChange: (keys: ReadonlySet<string>) => void
  /** Bumped when Settings sets the Note view, even to the saved value. */
  noteViewReset?: number
}) {
  const [newNoteKey, setNewNoteKey] = useState<string | null>(null)
  // The toolbar's Rendered/Raw choice (and Find's switch to Raw) lasts for this visit; only Settings saves the default.
  const [viewChoice, setViewChoice] = useState<Preferences['noteView'] | null>(null)
  useEffect(() => setViewChoice(null), [preferences.noteView, noteViewReset])
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [movedNotice, setMovedNotice] = useState<{ key: string; message: string } | null>(null)
  // The note just deleted from the toolbar, offered back with Undo while it is still the last thing done.
  // `hash` is null when the note can't be brought back (history off, or too large to keep).
  const [deleted, setDeleted] = useState<{ workspaceId: number; path: string; hash: string | null; undoing?: boolean; failure?: ApiFailure } | null>(null)
  // Left out of the tree until the index catches up with the delete.
  const [gone, setGone] = useState<string | null>(null)
  const deletedNotice = useRef<HTMLDivElement>(null)
  const [adding, setAdding] = useState(false)
  const [path, setPath] = useState('')
  const [createFailure, setCreateFailure] = useState<ApiFailure | null>(null)
  const [creating, setCreating] = useState(false)
  const createPending = useRef(false)
  const { workspaces, current, notes, failure, refresh, visible } = useCatalog(api, active, workspaceId)
  const { edits, edit, rebase, recover, loaded, save } = useNoteEdits(api, refresh)
  const unsaved = [...edits].filter(([, edit]) => edit.draft || edit.saving).map(([key]) => key).join('\n')
  useEffect(() => onUnsavedChange(new Set(unsaved ? unsaved.split('\n') : [])), [onUnsavedChange, unsaved])
  const viewRoot = useRef<HTMLElement>(null)
  const createField = useRef<HTMLInputElement>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const handledRequest = useRef<NoteLocation | null>(null)
  const latestFolders = useRef(preferences.noteFolders)
  const latestWorkspace = useRef(workspaceId)
  const readingWidth = useRef<Exclude<NoteWidth, 'full'>>('standard')
  const folder = preferences.noteFolders[String(workspaceId)] ?? DEFAULT_NOTE_FOLDER
  const { limit } = folder
  const pinnedPaths = useMemo(() => new Set(folder.pinned), [folder.pinned])
  const expanded = useMemo(() => new Set(folder.expanded), [folder.expanded])
  const query = useDeferredValue(search.trim().toLowerCase())
  const listed = useMemo(() => gone && notes ? notes.filter(note => noteKey({ workspaceId: workspaceId ?? -1, path: note.path }) !== gone) : notes, [gone, notes, workspaceId])
  const matches = useMemo(() => filterNotes(listed ?? EMPTY_NOTES, query, tagFilter), [listed, query, tagFilter])
  const tagCounts = useMemo(() => countTags(notes ?? EMPTY_NOTES), [notes])
  const tagOptions = useMemo(() => sortedTags(tagCounts), [tagCounts])
  const filtering = !!query || !!tagFilter
  const pinned = useMemo(() => matches.filter(note => pinnedPaths.has(note.path)), [matches, pinnedPaths])
  const unpinned = useMemo(() => matches.filter(note => !pinnedPaths.has(note.path)), [matches, pinnedPaths])
  const tree = useMemo(() => makeNoteTree(unpinned.slice(0, limit)), [unpinned, limit])
  const writeBlocked = current?.index.writeBlocked?.message

  useLayoutEffect(() => {
    latestFolders.current = preferences.noteFolders
    latestWorkspace.current = workspaceId
    if (preferences.noteWidth !== 'full') readingWidth.current = preferences.noteWidth
  }, [preferences.noteFolders, preferences.noteWidth, workspaceId])

  const updateFolder = useCallback((id: number, change: (previous: NoteFolderPreferences) => NoteFolderPreferences) => {
    const previous = latestFolders.current[id] ?? DEFAULT_NOTE_FOLDER
    const next = change(previous)
    latestFolders.current = { ...latestFolders.current, [id]: next }
    onPreferencesChange({ noteFolders: { [id]: next } })
  }, [onPreferencesChange])

  const selectNote = useCallback((note: NoteLocation, created = false) => {
    setNewNoteKey(created ? noteKey(note) : null)
    setDeleted(null)  // the Undo offer lasts only until the next thing the user opens
    updateFolder(note.workspaceId, previous => ({
      ...previous, lastNote: note.path, expanded: openFolders(previous.expanded, note.path),
    }))
  }, [updateFolder])

  useEffect(() => {
    if (gone && notes && !notes.some(note => noteKey({ workspaceId: workspaceId ?? -1, path: note.path }) === gone)) setGone(null)
  }, [gone, notes, workspaceId])
  // Focus goes to the notice when the editor that held the confirmation disappears.
  useEffect(() => {
    if (deleted && !deleted.undoing && !deleted.failure) {
      (deletedNotice.current?.querySelector<HTMLElement>('button') ?? deletedNotice.current)?.focus()
    }
  }, [deleted?.path, deleted?.workspaceId])
  useEffect(() => {
    setSearch('')
    setTagFilter(null)
    setAdding(false)
    setPath('')
    setCreateFailure(null)
    setNewNoteKey(null)
  }, [workspaceId])
  useEffect(() => {
    if (!active || !request || request.workspaceId !== workspaceId || request === handledRequest.current) return
    handledRequest.current = request
    selectNote(request)
    setSearch('')
    setAdding(false)
  }, [active, request, selectNote, workspaceId])
  useEffect(() => {
    if (adding) createField.current?.focus()
  }, [adding])
  useEffect(() => {
    if (!active || !current) return
    const handleShortcut = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey) return
      const target = event.target instanceof Element ? event.target : null
      if (target && target !== document.body && !viewRoot.current?.closest('.qz-app')?.contains(target)) return
      if (event.key === '/' && !event.metaKey && !event.ctrlKey) {
        if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return
        event.preventDefault()
        searchField.current?.focus()
      }
      if (!event.shiftKey && event.key.toLowerCase() === 'n' && (event.metaKey || event.ctrlKey) && !creating && !writeBlocked) {
        event.preventDefault()
        setAdding(true)
        setCreateFailure(null)
        createField.current?.focus()
      }
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [active, creating, current, writeBlocked])

  if (!workspaces) return failure
    ? <ErrorLine failure={failure} />
    : <Loading label="Loading Workspaces…" />
  if (!current) return (
    <div className="qz-stack">
      <ErrorLine failure={failure} />
      <NotesHeading />
      <ConnectFolder onSettings={onSettings}>Connect a Workspace, a folder of Markdown files, to browse and edit your notes.</ConnectFolder>
    </div>
  )

  const wsId = current.workspace.id
  const location = folder.lastNote ? { workspaceId: wsId, path: folder.lastNote } : null
  const key = location ? noteKey(location) : ''
  const openNote = (path: string) => selectNote({ workspaceId: wsId, path })
  const folderStyle = preferences.folderAppearance[wsId]
  const folderColor = folderStyle && headingColorCss(folderStyle.color)
  const warning = indexWarning(current.index)
  const toggleFolder = (directory: string) => updateFolder(wsId, previous => ({
    ...previous,
    expanded: previous.expanded.includes(directory)
      ? previous.expanded.filter(item => item !== directory)
      : openFolders(previous.expanded, directory),
  }))
  const togglePin = (path: string) => updateFolder(wsId, previous => ({
    ...previous,
    pinned: previous.pinned.includes(path)
      ? previous.pinned.filter(item => item !== path)
      : [...previous.pinned, path].slice(0, MAX_PINNED_NOTES),
  }))
  const showMore = () => updateFolder(wsId, previous => ({
    ...previous, limit: Math.min(MAX_LIST_LIMIT, previous.limit + DEFAULT_NOTE_FOLDER.limit),
  }))
  const moved = (oldPath: string, result: MoveNoteResult, updateLinks: boolean) => {
    const next = { workspaceId: wsId, path: result.path }
    setMovedNotice({ key: noteKey(next), message: moveSummary(result, updateLinks) })
    updateFolder(wsId, previous => ({ ...previous, pinned: previous.pinned.map(item => item === oldPath ? result.path : item) }))
    selectNote(next)
    refresh()
  }
  const undoDelete = async () => {
    if (!deleted?.hash || deleted.undoing) return
    const target = deleted
    const hash = deleted.hash
    setDeleted({ ...target, undoing: true, failure: undefined })
    try {
      await withTimeout(restoreVersion(api, target.workspaceId, target.path, hash, null))
      setDeleted(null)
      setGone(null)
      const restored = { workspaceId: target.workspaceId, path: target.path }
      setMovedNotice({ key: noteKey(restored), message: 'Note restored.' })
      if (latestWorkspace.current === target.workspaceId) selectNote(restored)
      refresh()
    } catch (error) {
      setDeleted({ ...target, undoing: false, failure: toFailure(error) })
    }
  }
  const create = async () => {
    const typed = path.trim()
    // Notes are Markdown files; add the extension (lowercase, as the backend wants) rather than refuse the name.
    const newPath = !typed ? typed : /\.md$/i.test(typed) ? `${typed.slice(0, -3)}.md` : `${typed.replace(/\.+$/, '')}.md`
    if (!newPath || createPending.current || writeBlocked) return
    createPending.current = true
    setCreating(true)
    setCreateFailure(null)
    try {
      const result = await withTimeout(createNote(api, wsId, newPath))
      if (latestWorkspace.current === wsId) {
        setPath('')
        setAdding(false)
        setGone(null)
        const latestFolder = latestFolders.current[wsId] ?? DEFAULT_NOTE_FOLDER
        if (latestFolder.lastNote === folder.lastNote) selectNote({ workspaceId: wsId, path: result.path }, true)
      }
      refresh()
    } catch (error) {
      if (latestWorkspace.current === wsId) setCreateFailure(toFailure(error))
    } finally {
      createPending.current = false
      setCreating(false)
    }
  }

  return (
    <section ref={viewRoot} className="qz-stack qz-notes-view" aria-label="Notes">
      <div className="qz-view-heading">
        <NotesHeading />
        <div className="qz-actions">
          <AskAgentButton workspace={current.workspace} variant="quiet" onAsk={() => onAskChat(current.workspace, location?.path ?? null)} />
          <button type="button" className="qz-button" data-variant="primary" aria-expanded={adding}
            aria-keyshortcuts="Meta+N Control+N" title="New note (Cmd/Ctrl+N)" onClick={() => { setAdding(value => !value); setCreateFailure(null) }}
            disabled={creating || !!writeBlocked}><Icon name="plus" />New note</button>
        </div>
      </div>
      <ErrorLine failure={failure} />
      {warning && <div className="qz-notice" role="note">{warning}</div>}
      {deleted?.workspaceId === wsId && <div ref={deletedNotice} className="qz-notice qz-note-deleted" role="status" tabIndex={-1}>
        <span>Deleted <code className="qz-mono">{deleted.path}</code>.{!deleted.hash && ' It can’t be brought back from Quartizo.'}</span>
        {deleted.hash && <button type="button" className="qz-button" disabled={deleted.undoing} onClick={() => void undoDelete()}>Undo</button>}
        <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Dismiss"
          onClick={() => setDeleted(null)}><Icon name="close" /></button>
        <ErrorLine failure={deleted.failure ?? null} />
      </div>}
      {adding && (
        <form className="qz-note-create qz-panel-surface" onSubmit={event => { event.preventDefault(); void create() }}>
          <label className="qz-field">Note path
            <input ref={createField} className="qz-input" value={path} placeholder="folder/note-name" aria-describedby="qz-note-path-hint"
              disabled={creating} onChange={event => setPath(event.target.value)} required />
          </label>
          <div className="qz-actions">
            <button type="submit" className="qz-button" data-variant="primary" disabled={!path.trim() || creating || !!writeBlocked}>Create note</button>
            <button type="button" className="qz-button" data-variant="quiet" disabled={creating} onClick={() => setAdding(false)}>Cancel</button>
          </div>
          <p id="qz-note-path-hint" className="qz-muted qz-note-message">Folders are created as needed, and .md is added if you leave it off.</p>
          <ErrorLine failure={createFailure} />
        </form>
      )}
      <div className="qz-notes-layout" data-note-open={location ? '' : undefined}>
        {/* Narrow screens show the list or the note, never both stacked. */}
        {location && <button type="button" className="qz-button qz-notes-back" data-variant="quiet"
          onClick={() => updateFolder(wsId, previous => ({ ...previous, lastNote: null }))}><Icon name="back" />All notes</button>}
        <aside className="qz-note-browser qz-panel-surface" aria-label="Notes browser">
          <h3 className="qz-note-browser-heading">
            {folderColor && <span className="qz-folder-dot" aria-hidden="true" style={{ backgroundColor: folderColor }} />}
            <span className="qz-note-browser-icon" aria-hidden="true" style={{ color: folderColor }}>
              {folderStyle?.emoji || <Icon name="folder" />}
            </span>
            {current.workspace.name}
          </h3>
          <label className="qz-field">
            Search notes
            <input ref={searchField} type="search" className="qz-input" value={search} placeholder="Title or path (press / to focus)"
              aria-keyshortcuts="/" onChange={event => setSearch(event.target.value)} />
          </label>
          {(tagOptions.length > 0 || tagFilter) && <section className="qz-note-tag-filter" aria-labelledby="qz-note-tags">
            <h4 id="qz-note-tags" className="qz-note-browser-section">Tags</h4>
            <div className="qz-note-tag-row">
            <label className="qz-field">
              <span className="qz-visually-hidden">Filter by tag</span>
              <select className="qz-input" value={tagFilter ?? ''} onChange={event => setTagFilter(event.target.value || null)}>
                <option value="">All tags</option>
                {tagFilter && !tagCounts.has(tagFilter) && <option value={tagFilter}>#{tagFilter} (0)</option>}
                {tagOptions.map(tag => <option key={tag} value={tag}>#{tag} ({tagCounts.get(tag)})</option>)}
              </select>
            </label>
            {tagFilter && <button type="button" className="qz-button qz-icon-button" data-variant="quiet"
              aria-label={`Clear tag filter #${tagFilter}`} title="Clear tag filter" onClick={() => setTagFilter(null)}><Icon name="close" /></button>}
          </div></section>}
          {notes === null && !failure && <Loading label="Loading notes…" />}
          {notes !== null && matches.length === 0 && (
            <p className="qz-muted">{filtering ? 'No notes match your search.' : current.index.state === 'scanning' ? 'Indexing notes…' : 'No notes in this Workspace yet.'}</p>
          )}
          {pinned.length > 0 && <section className="qz-note-pins" aria-labelledby="qz-pinned-notes">
            <h4 id="qz-pinned-notes" className="qz-note-browser-section">Pinned</h4>
            <ul className="qz-note-tree">
              {pinned.map(note => <NoteTreeItem key={note.path} note={note} icon="pin" selected={location?.path} onOpen={openNote} />)}
            </ul>
          </section>}
          {unpinned.length > 0 && pinned.length > 0 && <h4 className="qz-note-browser-section">{filtering ? 'Results' : 'All notes'}</h4>}
          {unpinned.length > 0 && <Tree key={filtering ? 'search' : 'browse'} branch={tree} prefix="" selected={location?.path}
            searching={filtering} expanded={expanded} onOpen={openNote} onToggle={toggleFolder} />}
          {unpinned.length > limit && <button type="button" className="qz-button" data-variant="quiet"
            onClick={showMore}>Show more notes ({Math.min(limit, unpinned.length)} of {unpinned.length} shown)</button>}
        </aside>
        {location ? <NoteEditor key={key} api={api} active={active} location={location}
          edits={edits.get(key)} onDraft={(next, expected) => edit(key, next, expected)} onLoaded={saved => loaded(key, saved)}
          onRecover={disk => recover(key, disk)} onRebase={source => rebase(key, source)}
          onSave={() => { if (!writeBlocked) void save(location) }} writeBlocked={!!writeBlocked}
          notes={notes ?? EMPTY_NOTES} tagCounts={tagCounts} columns={current.workspace.columns} onOpen={openNote}
          onTag={tag => setTagFilter(tag)} onWritten={refresh} initialNotice={movedNotice?.key === key ? movedNotice.message : undefined}
          onMoved={(result, updateLinks) => moved(location.path, result, updateLinks)}
          historyOn={current.workspace.keepHistory !== false}
          onDeleted={deletion => { if (deletion) { setDeleted({ workspaceId: wsId, path: location.path, hash: deletion.hash }); setGone(key) } setNewNoteKey(null); setMovedNotice(null); updateFolder(wsId, previous => ({ ...previous, lastNote: null, pinned: previous.pinned.filter(item => item !== location.path) })); refresh() }}
          loadBacklinks={active && visible}
          indexRevision={current.index.indexedAt} view={newNoteKey === key ? 'raw' : viewChoice ?? preferences.noteView}
          focusEditor={newNoteKey === key} width={preferences.noteWidth}
          pinned={pinnedPaths.has(location.path)} pinLimitReached={folder.pinned.length >= MAX_PINNED_NOTES}
          onPin={() => togglePin(location.path)}
          onViewChange={noteView => { setNewNoteKey(null); setViewChoice(noteView) }}
          onWidthChange={() => onPreferencesChange({ noteWidth: preferences.noteWidth === 'full' ? readingWidth.current : 'full' })} /> : (
          <div className="qz-empty">
            <span className="qz-empty-icon"><Icon name="note" /></span>
            <h3>Open a note</h3>
            <p>Choose one from the list, or start a new one.</p>
            {/* A different name from the heading's New note, so the two buttons can be told apart. */}
            <button type="button" className="qz-button" disabled={creating || !!writeBlocked}
              onClick={() => { setAdding(true); setCreateFailure(null) }}><Icon name="plus" />Create a note</button>
          </div>
        )}
      </div>
    </section>
  )
}

/** Matches history.MAX_BLOB_BYTES: larger notes are recorded without content, so a delete can't be undone. */
const MAX_HISTORY_BYTES = 1 << 20
function tooLargeForHistory(text: string): boolean {
  return text.length > MAX_HISTORY_BYTES / 4 && new TextEncoder().encode(text).length > MAX_HISTORY_BYTES
}

function NotesHeading() {
  return <div>
    <h2 className="qz-section-title">Notes</h2>
  </div>
}

function NoteTreeItem({ note, icon = 'note', selected, onOpen }: {
  note: NoteEntry
  icon?: 'note' | 'pin'
  selected?: string
  onOpen: (path: string) => void
}) {
  return <li>
    <button type="button" aria-current={note.path === selected ? 'true' : undefined} title={note.path}
      onClick={() => onOpen(note.path)}><Icon name={icon} />{note.title}</button>
  </li>
}

function Tree({ branch, prefix, selected, searching, expanded, onOpen, onToggle }: {
  branch: NoteTree
  prefix: string
  selected: string | undefined
  searching: boolean
  expanded: ReadonlySet<string>
  onOpen: (path: string) => void
  onToggle: (directory: string) => void
}) {
  return (
    <ul className="qz-note-tree">
      {[...branch.folders].map(([name, child]) => {
        const directory = `${prefix}${name}/`
        return <li key={directory}>
          <details open={searching || expanded.has(directory)}>
            <summary title={name} onClick={event => {
              if (searching) return
              event.preventDefault()
              onToggle(directory)
            }}>
              <span className="qz-note-tree-arrow"><Icon name="down" /></span>
              <Icon name="folder" />
              <span className="qz-note-tree-name">{name}</span>
            </summary>
            <Tree branch={child} prefix={directory} selected={selected} searching={searching}
              expanded={expanded} onOpen={onOpen} onToggle={onToggle} />
          </details>
        </li>
      })}
      {branch.notes.map(note => <NoteTreeItem key={note.path} note={note} selected={selected} onOpen={onOpen} />)}
    </ul>
  )
}

/** The nearest scrolling ancestor, or null for the page. */
function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight) return node
  }
  return null
}

/** The first source line of the first rendered block still in view, or 0 when the preview is not scrolled. */
function firstVisibleBlockLine(preview: HTMLElement | null): number {
  if (!preview) return 0
  const scroller = scrollParent(preview)
  const top = scroller ? scroller.getBoundingClientRect().top : 0
  if (preview.getBoundingClientRect().top >= top) return 0
  for (const element of preview.querySelectorAll<HTMLElement>('[data-block-start]')) {
    if (element.getBoundingClientRect().bottom > top + 1) return Number(element.dataset.blockStart) || 0
  }
  return 0
}

function NoteEditor({ api, active, location, edits, onDraft, onLoaded, onRecover, onRebase, onSave, writeBlocked, notes, tagCounts, columns, onOpen, onTag, onMoved, onDeleted, historyOn, onWritten, initialNotice, loadBacklinks, indexRevision, view, focusEditor, width, pinned, pinLimitReached, onPin, onViewChange, onWidthChange }: {
  api: AppApi
  active: boolean
  location: NoteLocation
  edits?: NoteEdits
  onDraft: (next: NoteDocument | null, expected?: NoteDocument | null) => void
  onLoaded: (saved: NoteDocument | undefined) => void
  /** Put back the tab's copy of a draft lost to a reload; true when one was put back. */
  onRecover: (disk: NoteDocument) => boolean
  /** Move the draft onto the version now on disk (Overwrite). */
  onRebase: (source: SourceNote) => void
  onSave: () => void
  writeBlocked: boolean
  notes: readonly NoteEntry[]
  tagCounts: ReadonlyMap<string, number>
  columns: readonly BoardColumn[]
  onOpen: (path: string) => void
  onTag: (tag: string) => void
  onMoved: (result: MoveNoteResult, updateLinks: boolean) => void
  /** Set when deleted from the toolbar; `hash` is what Undo restores, or null when it can't. */
  onDeleted: (deletion?: { hash: string | null }) => void
  historyOn: boolean
  /** Something other than a save wrote the file (restore, properties). */
  onWritten: () => void
  initialNotice?: string
  loadBacklinks: boolean
  indexRevision?: number | null
  view: Preferences['noteView']
  focusEditor: boolean
  width: NoteWidth
  pinned: boolean
  pinLimitReached: boolean
  onPin: () => void
  onViewChange: (view: Preferences['noteView']) => void
  onWidthChange: () => void
}) {
  const { workspaceId, path } = location
  const { draft, saved, saving } = edits ?? {}
  const [source, setSource] = useState<NoteDocument | null>(null)
  const preview = view === 'rendered'
  const [notice, setNotice] = useState(initialNotice ?? '')
  const [failure, setFailure] = useState<ApiFailure | null>(null)
  const [loading, setLoading] = useState(false)
  const [reloading, setReloading] = useState(false)
  const [confirmReload, setConfirmReload] = useState(false)
  const [backlinks, setBacklinks] = useState<BacklinksData | null>(null)
  const [backlinkFailure, setBacklinkFailure] = useState<ApiFailure | null>(null)
  const [blockEdit, setBlockEdit] = useState<BlockEdit | null>(null)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [moving, setMoving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteFailure, setDeleteFailure] = useState<ApiFailure | null>(null)
  const [find, setFind] = useState<{ token: number; initial: string } | null>(null)
  const [diskChanged, setDiskChanged] = useState(false)
  const [comparing, setComparing] = useState<string | null>(null)
  const [confirmOverwrite, setConfirmOverwrite] = useState(false)
  const [resolving, setResolving] = useState(false)
  const [conflictFailure, setConflictFailure] = useState<ApiFailure | null>(null)
  const wasActive = useRef(false)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const menuTrigger = () => toolbarRef.current?.querySelector<HTMLButtonElement>('.qz-menu-trigger') ?? null
  const previewRef = useRef<HTMLDivElement>(null)
  const rawRef = useRef<HTMLTextAreaElement | null>(null)
  const restoreFocus = useRef<string | null>(null)
  const pendingPosition = useRef<{ line: number; target: Preferences['noteView'] } | null>(null)
  const hasDraft = !!draft
  const doc = draft ?? saved ?? source
  const text = doc?.text
  const readOnly = loading || reloading || writeBlocked || doc?.lineEnding === 'mixed'
  const writeProblem = writeBlocked ? 'Quartizo can’t write to this Workspace right now.'
    : doc?.lineEnding === 'mixed' ? 'This note has mixed line endings and opens read-only.'
    : loading || reloading ? 'Loading the note…' : null
  const blockText = blockEdit && text !== undefined ? blockEditText(blockEdit, text) : ''
  // Keep the block boundaries stable while typing changes its Markdown structure.
  const renderedText = blockEdit?.original ?? text
  const previewEditable = !readOnly && !blockEdit
  const resolveWikilink = useMemo(() => makeWikilinkResolver(notes), [notes])
  const blocks = useMemo(() => preview && renderedText !== undefined
    ? renderMarkdownBlocks(renderedText, resolveWikilink, { editable: !readOnly }) : [],
    [preview, renderedText, resolveWikilink, readOnly])
  const rawSuggest = useTextareaSuggest({ notes, tagCounts, resolve: resolveWikilink, enabled: !readOnly })
  const blockSuggest = useTextareaSuggest({ notes, tagCounts, resolve: resolveWikilink, enabled: !readOnly })
  const columnClass = `qz-note-column qz-note-column-${width}`
  const pinLimitMessage = `Up to ${MAX_PINNED_NOTES} notes can be pinned per Workspace. Unpin one first.`

  useLayoutEffect(() => {
    const selector = restoreFocus.current
    if (!selector) return
    restoreFocus.current = null
    const target = previewRef.current?.querySelector<HTMLElement>(selector) ?? previewRef.current
    target?.focus({ preventScroll: true })
  }, [blocks, blockEdit])

  // Keep the reading position across Rendered/Raw (best effort).
  useLayoutEffect(() => {
    const pending = pendingPosition.current
    if (!pending || !doc) return
    if (pending.target === 'raw' && !preview && rawRef.current) {
      pendingPosition.current = null
      placeCaretAtLine(rawRef.current, pending.line)
    } else if (pending.target === 'rendered' && preview && previewRef.current && blocks.length) {
      pendingPosition.current = null
      const block = blocks[blockIndexForLine(blocks, pending.line)]
      if (block?.start !== undefined) previewRef.current.querySelector(`[data-block-start="${block.start}"]`)?.scrollIntoView?.({ block: 'start' })
    }
  }, [blocks, doc, preview])

  useEffect(() => {
    const opening = active && !wasActive.current
    wasActive.current = active
    if (!active || hasDraft || saving) return
    if (saved && !opening && source) {
      setSource(saved)
      onLoaded(saved)
      return
    }
    let cancelled = false
    setLoading(true)
    setFailure(null)
    withTimeout(readSource(api, workspaceId, path)).then(result => {
      if (cancelled) return
      const disk = openDocument(result)
      setSource(disk)
      onLoaded(saved)
      onRecover(disk)
      if (doc?.source.hash !== result.hash) setBlockEdit(null)
    }).catch(error => {
      if (!cancelled) setFailure(toFailure(error))
    }).finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true; setLoading(false) }
  }, [active, api, hasDraft, path, saving, workspaceId])

  useEffect(() => {
    if (!loadBacklinks || indexRevision == null) return
    let cancelled = false
    withTimeout(listBacklinks(api, workspaceId, path)).then(value => {
      if (cancelled) return
      setBacklinks(value)
      setBacklinkFailure(null)
    }).catch(error => {
      if (cancelled) return
      setBacklinks(null)
      setBacklinkFailure(toFailure(error))
    })
    return () => { cancelled = true }
  }, [api, indexRevision, loadBacklinks, path, workspaceId])

  // Autosave: a short pause after typing writes the draft, so there is no Save button to remember.
  // A failed write is tried again, waiting longer each time (Retry tries at once). A conflict or a
  // read-only note waits for the person. Leaving the note, or Notes, saves straight away.
  const failures = edits?.failures ?? 0
  useEffect(() => {
    // A block edit saves on Done or when focus leaves it, and Cancel must still be able to drop it.
    if (!draft && confirmReload) setConfirmReload(false)
    if (confirmReload || !draft || draft.conflict || readOnly || saving || blockEdit) return
    if (!active) {
      if (!failures) onSave()
      return
    }
    const timer = window.setTimeout(onSave, failures ? retryDelay(failures) : AUTOSAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [active, draft, readOnly, saving, failures, blockEdit, confirmReload])

  // Opening another note unmounts this editor: save what can be saved now rather than on return.
  const saveOnLeave = useRef(onSave)
  saveOnLeave.current = onSave
  const canSaveOnLeave = useRef(false)
  canSaveOnLeave.current = !!draft && !draft.conflict && !readOnly && !saving
  useEffect(() => () => { if (canSaveOnLeave.current) saveOnLeave.current() }, [])

  const compare = async () => {
    setConflictFailure(null)
    try {
      setComparing(openDocument(await withTimeout(readSource(api, workspaceId, path))).text)
    } catch (error) {
      setConflictFailure(toFailure(error))
    }
  }

  /** Keep the draft and replace what's on disk with it. */
  const overwrite = async () => {
    if (resolving) return
    setResolving(true)
    setConflictFailure(null)
    try {
      onRebase(await withTimeout(readSource(api, workspaceId, path)))
      setConfirmOverwrite(false)
      setComparing(null)
      onSave()
    } catch (error) {
      setConflictFailure(toFailure(error))
    } finally {
      setResolving(false)
    }
  }

  /** Keep both: the draft goes to a new note next to this one, which stays as it is on disk. */
  const saveAsNew = async () => {
    if (!draft || resolving) return
    setResolving(true)
    setConflictFailure(null)
    const target = copyPath(path, new Set(notes.map(note => note.path)))
    try {
      await withTimeout(createNote(api, workspaceId, target, documentContent(draft)))
      onDraft(null, draft)
      onWritten()
      onOpen(target)
    } catch (error) {
      setConflictFailure(toFailure(error))
    } finally {
      setResolving(false)
    }
  }

  const reload = async (confirmed = false, message = 'Note reloaded.') => {
    if (loading || saving || reloading) return
    if (draft && !confirmed) { setConfirmReload(true); return }
    setConfirmReload(false)
    setReloading(true)
    setFailure(null)
    setNotice('')
    try {
      setSource(openDocument(await withTimeout(readSource(api, workspaceId, path))))
      onDraft(null, draft ?? null)
      onLoaded(saved)
      setBlockEdit(null)
      setDiskChanged(false)
      setNotice(message)
    } catch (error) {
      setFailure(toFailure(error))
    } finally {
      setReloading(false)
    }
  }

  const editText = (nextText: string) => {
    if (!doc || readOnly || nextText === doc.text) return
    setNotice('')
    onDraft({ ...doc, text: nextText })
  }

  const startBlockEdit = (start: number, end: number) => {
    if (readOnly || blockEdit || !doc) return
    const next = beginBlockEdit(doc.text, start, end)
    if (next) setBlockEdit(next)
  }

  const finishBlockEdit = (cancel: boolean, focus = true) => {
    if (!blockEdit) return
    if (cancel) editText(blockEdit.original)
    else if (!readOnly) onSave()
    if (focus) restoreFocus.current = `[data-edit-start="${blockEdit.start}"]`
    setBlockEdit(null)
  }

  const changeView = (next: Preferences['noteView']) => {
    if (next !== view) {
      const line = preview ? firstVisibleBlockLine(previewRef.current) : rawRef.current ? topVisibleLine(rawRef.current) : 0
      pendingPosition.current = line > 0 ? { line, target: next } : null
    }
    if (blockEdit) finishBlockEdit(false, false)
    else if (!readOnly) onSave()
    if (next === 'rendered') setFind(null)
    onViewChange(next)
  }

  const openFind = () => {
    if (!doc) return
    const raw = rawRef.current
    const selected = raw && !preview ? raw.value.slice(raw.selectionStart, raw.selectionEnd) : ''
    if (preview) changeView('raw')
    setFind(previous => ({ token: (previous?.token ?? 0) + 1, initial: previous ? previous.initial : selected.includes('\n') ? '' : selected }))
  }

  const afterRestore = (deleted: boolean) => {
    onWritten()
    if (deleted) { setHistoryOpen(false); setFind(null); onDeleted() }
    else void reload(true, 'Version restored.')
  }

  const remove = async () => {
    if (!doc || deleting) return
    const hash = doc.source.hash
    setDeleting(true)
    setDeleteFailure(null)
    try {
      const result = await withTimeout(deleteNote(api, workspaceId, path, hash))
      setConfirmDelete(false)
      setHistoryOpen(false)
      setFind(null)
      onWritten()
      onDeleted({ hash: result.restorable ? hash : null })
    } catch (error) {
      const failed = toFailure(error)
      if (failed.code === 'conflict') { setConfirmDelete(false); setDiskChanged(true) }
      else setDeleteFailure(failed)
    } finally {
      setDeleting(false)
    }
  }

  const moveBlocked = draft ? 'Wait for your changes to save first' : writeProblem
  return (
    <section className="qz-note-editor qz-panel-surface" aria-label="Note editor" onKeyDown={event => {
      if (event.defaultPrevented || event.nativeEvent.isComposing || event.altKey || event.shiftKey) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
        if (event.target instanceof Element && event.target.closest('dialog,[role=dialog],[role=alertdialog],.qz-note-history')) return
        event.preventDefault()
        openFind()
      }
    }}>
      <div ref={toolbarRef} className="qz-toolbar qz-note-toolbar">
        <div className="qz-note-toolbar-file">
          {pinned && <span className="qz-note-pinned-mark" title="Pinned"><Icon name="pin" /><span className="qz-visually-hidden">Pinned</span></span>}
          <code className="qz-mono qz-path" title={path}>{path}</code>
          <span className="qz-muted qz-note-message qz-note-save-status" role="status">
            {saving ? 'Saving…' : draft ? (draft.conflict || edits?.failure ? 'Not saved' : 'Edited') : notice || (edits?.didSave ? 'Saved' : '')}
          </span>
        </div>
        <div className="qz-actions" role="group" aria-label="Note actions">
          <SegmentedControl segments={[{ key: 'rendered', label: 'Rendered' }, { key: 'raw', label: 'Raw' }]}
            value={view} onChange={next => changeView(next as Preferences['noteView'])} ariaLabel="Note view" collapse={false} />
          <Menu label="More note actions">{close => <>
            <button type="button" className="qz-button" data-variant="quiet"
              aria-pressed={pinned} aria-disabled={!pinned && pinLimitReached ? true : undefined}
              title={!pinned && pinLimitReached ? pinLimitMessage : undefined}
              onClick={() => { if (pinned || !pinLimitReached) { close(); onPin() } }}><Icon name="pin" />{pinned ? 'Unpin note' : 'Pin note'}</button>
            <button type="button" className="qz-button" data-variant="quiet" aria-pressed={width === 'full'}
              onClick={() => { close(); onWidthChange() }}>Full width</button>
            <button type="button" className="qz-button" data-variant="quiet" aria-label="Find in note" aria-keyshortcuts="Meta+F Control+F" disabled={!doc}
              onClick={() => { close(); openFind() }}><Icon name="search" />Find in note<span className="qz-menu-shortcut">{isApple ? '⌘' : 'Ctrl+'}F</span></button>
            <button type="button" className="qz-button" data-variant="quiet" aria-pressed={historyOpen}
              disabled={!doc} onClick={() => { close(); setHistoryOpen(value => !value) }}>History</button>
            <button type="button" className="qz-button" data-variant="quiet" aria-disabled={moveBlocked ? true : undefined}
              title={moveBlocked ?? undefined} disabled={!doc}
              onClick={() => { if (!moveBlocked) { close(); setMoving(true) } }}>Rename or move…</button>
            <button type="button" className="qz-button" data-variant="quiet"
              disabled={loading || saving || reloading} onClick={() => { close(); void reload() }}><Icon name="refresh" />Reload from disk</button>
            <button type="button" className="qz-button qz-destructive" data-variant="quiet" aria-disabled={moveBlocked ? true : undefined}
              title={moveBlocked ?? undefined} disabled={!doc}
              onClick={() => { if (!moveBlocked) { close(); setDeleteFailure(null); setConfirmDelete(true) } }}>Delete…</button>
          </>}</Menu>
          {(draft || blockEdit) && <button type="button" className="qz-button" data-variant="primary"
            disabled={!!draft?.conflict || readOnly}
            onClick={() => { if (blockEdit) finishBlockEdit(false); else { onSave(); rawRef.current?.blur() } }}>Done</button>}
        </div>
      </div>
      {confirmReload && draft && <Dialog label="Replace unsaved draft" onCancel={() => setConfirmReload(false)}>
        <p>Replace your unsaved draft with the version on disk?</p>
        <div className="qz-actions">
          <button type="button" className="qz-button qz-destructive" onClick={() => void reload(true)}>Replace draft</button>
          <button type="button" className="qz-button" data-variant="quiet" onClick={() => setConfirmReload(false)}>Keep draft</button>
        </div>
      </Dialog>}
      {confirmDelete && doc && <Dialog label="Delete note" onCancel={() => setConfirmDelete(false)}>
        <p>Delete <code className="qz-mono">{path}</code>? {!historyOn
          ? 'Note history is off for this Workspace, so this can’t be undone.'
          : tooLargeForHistory(doc.text)
            ? 'This note is too large for note history (over 1 MiB), so this can’t be undone.'
            : 'You can undo it right after.'}</p>
        <div className="qz-actions">
          <button type="button" className="qz-button qz-destructive" disabled={deleting} onClick={() => void remove()}>Delete note</button>
          <button type="button" className="qz-button" data-variant="quiet" disabled={deleting} onClick={() => setConfirmDelete(false)}>Cancel</button>
        </div>
        <ErrorLine failure={deleteFailure} />
      </Dialog>}
      {moving && doc && <MoveDialog api={api} workspaceId={workspaceId} path={path} hash={doc.source.hash}
        onClose={() => setMoving(false)} onMoved={(result, updateLinks) => { setMoving(false); onMoved(result, updateLinks) }} />}
      <ErrorLine failure={failure ?? edits?.failure ?? null} />
      {loading && !doc && <p className="qz-muted" role="status">Loading note…</p>}
      {edits?.failure && draft && !draft.conflict && !saving && <div className="qz-notice" role="alert">
        Your changes aren’t saved yet. Quartizo will try again by itself.{' '}
        <button type="button" className="qz-button" data-variant="quiet" disabled={readOnly || !!blockEdit} onClick={onSave}>Retry now</button>
      </div>}
      {edits?.recovered && draft && <div className="qz-notice" role="status">
        Your unsaved changes from before were put back{draft.conflict ? '.' : ' and will be saved.'}
      </div>}
      {draft?.conflict && <div className="qz-notice" role="alert">
        <p>The note changed on disk while you were editing. Your draft is still here.</p>
        <div className="qz-actions">
          <button type="button" className="qz-button" disabled={resolving} onClick={() => void compare()}>Compare</button>
          <button type="button" className="qz-button" disabled={resolving || readOnly} onClick={() => void saveAsNew()}>Save as new note</button>
          <button type="button" className="qz-button qz-destructive" disabled={resolving || readOnly}
            onClick={() => { setConflictFailure(null); setConfirmOverwrite(true) }}>Overwrite…</button>
        </div>
        <ErrorLine failure={conflictFailure} />
      </div>}
      {comparing !== null && draft && <Dialog label="Your draft and the note on disk" onCancel={() => setComparing(null)}>
        <p>Lines removed are only on disk. Lines added are only in your draft.</p>
        <DiffView oldText={comparing} newText={draft.text} label={path} height={320} />
        <div className="qz-actions">
          <button type="button" className="qz-button" data-variant="quiet" onClick={() => setComparing(null)}>Close</button>
        </div>
      </Dialog>}
      {confirmOverwrite && draft?.conflict && <Dialog label="Overwrite the note on disk" onCancel={() => setConfirmOverwrite(false)}>
        <p>Replace the version on disk with your draft? The changes made on disk will be lost.</p>
        <div className="qz-actions">
          <button type="button" className="qz-button qz-destructive" disabled={resolving} onClick={() => void overwrite()}>Overwrite</button>
          <button type="button" className="qz-button" data-variant="quiet" disabled={resolving} onClick={() => setConfirmOverwrite(false)}>Cancel</button>
        </div>
        <ErrorLine failure={conflictFailure} />
      </Dialog>}
      {diskChanged && !draft?.conflict && <div className="qz-notice" role="alert">
        The note changed on disk. Reload from disk, then try again.
      </div>}
      {doc?.lineEnding === 'mixed' && <div className="qz-notice" role="note">This note has mixed line endings and opens read-only to preserve them.</div>}
      <div className="qz-note-split" data-side={historyOpen && doc ? '' : undefined}>
        <div className="qz-note-main">
          {doc && preview && <div className={columnClass}>
            <PropertiesPane api={api} workspaceId={workspaceId} path={path} hash={doc.source.hash} locked={hasDraft || !!blockEdit}
              writeProblem={writeProblem} columns={columns} onConflict={() => setDiskChanged(true)}
              onWritten={() => { onWritten(); void reload(true, 'Properties saved.') }} />
          </div>}
          {doc && (preview
            ? <div ref={previewRef} className={`qz-notes-rendered qz-note-headings ${columnClass}`} aria-label="Markdown preview" tabIndex={-1}
              onClick={event => {
                if (!(event.target instanceof Element)) return
                const tagChip = event.target.closest<HTMLButtonElement>('button.qz-tag[data-tag]')
                if (tagChip?.dataset.tag) { onTag(tagChip.dataset.tag); return }
                const wikiLink = event.target.closest<HTMLButtonElement>('button.qz-wikilink[data-note-path]')
                const destination = wikiLink?.dataset.notePath
                if (destination && notes.some(note => note.path === destination)) onOpen(destination)
                const checkbox = event.target.closest<HTMLInputElement>('input.qz-note-task-checkbox[data-note-task-line]')
                if (checkbox && !readOnly) {
                  let line = Number(checkbox.dataset.noteTaskLine)
                  if (blockEdit && line >= blockEdit.end) {
                    line += blockText.split('\n').length - (blockEdit.end - blockEdit.start)
                  }
                  const next = setNoteTaskChecked(doc.text, line, checkbox.checked)
                  if (next !== doc.text) {
                    restoreFocus.current = `input[data-note-task-line="${line}"]`
                    setBlockEdit(null)
                    editText(next)
                    onSave()
                  }
                }
              }}>
              {!blocks.length && <p className="qz-muted">No content yet.</p>}
              {blocks.map(({ html, start, end }, index) => {
                if (blockEdit && start === blockEdit.start) {
                  return <div className="qz-note-block-editor" key={index} data-block-start={start} onBlur={event => {
                    const target = event.relatedTarget
                    if (target === menuTrigger() || inDialog(target) || (target instanceof Node && event.currentTarget.contains(target))) return
                    blockSuggest.close()
                    finishBlockEdit(false, false)
                  }}>
                    <textarea ref={blockSuggest.ref} aria-label="Block Markdown" className="qz-input qz-note-block-text" autoFocus spellCheck={false}
                      rows={Math.max(2, (end ?? start + 1) - start)} readOnly={readOnly}
                      value={blockText}
                      {...blockSuggest.textareaProps}
                      onChange={event => editText(spliceBlockEdit(blockEdit, event.target.value))}
                      onKeyDown={event => {
                        if (blockSuggest.onKeyDown(event) || event.nativeEvent.isComposing) return
                        if (event.key === 'Escape' || (event.key === 'Enter' && (event.metaKey || event.ctrlKey))) {
                          event.preventDefault()
                          event.stopPropagation()
                          finishBlockEdit(event.key === 'Escape')
                        }
                      }} />
                    {blockSuggest.popup && <SuggestPopup {...blockSuggest.popup} />}
                    <div className="qz-actions">
                      <span className="qz-muted qz-note-message qz-block-hint">Esc to cancel · {isApple ? '⌘' : 'Ctrl'}+Enter for Done</span>
                      <button type="button" className="qz-button" onMouseDown={event => event.preventDefault()}
                        onClick={() => finishBlockEdit(false)}>Done</button>
                      <button type="button" className="qz-button" data-variant="quiet" onMouseDown={event => event.preventDefault()}
                        onClick={() => finishBlockEdit(true)}>Cancel</button>
                    </div>
                  </div>
                }
                const editable = previewEditable && start !== undefined && end !== undefined
                return <div className="qz-note-block" key={index} data-block-start={start}>
                  <div className={editable ? 'qz-note-block-content' : undefined}
                    onDoubleClick={editable ? event => {
                      // A single click reads, selects or follows a link; a double-click opens the block's Markdown.
                      if (event.target instanceof Element && event.target.closest('a, button, input, summary')) return
                      window.getSelection()?.removeAllRanges()
                      startBlockEdit(start, end)
                    } : undefined}
                    dangerouslySetInnerHTML={{ __html: html }} />
                  {editable && <button type="button" className="qz-button qz-note-edit-block" data-edit-start={start}
                    aria-label={`Edit block at line ${start + 1}`} title="Edit block (or double-click it)"
                    onClick={() => startBlockEdit(start, end)}><Icon name="edit" /></button>}
                </div>
              })}
            </div>
            : <>
              {find && <div className={columnClass}>
                <FindBar text={doc.text} textarea={rawRef} canReplace={!readOnly} initialQuery={find.initial}
                  focusToken={find.token} onReplace={editText} onClose={() => setFind(null)} />
              </div>}
              <label className={`qz-field qz-note-source ${columnClass}`}>Note Markdown
                <textarea ref={element => { rawRef.current = element; rawSuggest.ref(element) }} autoFocus={focusEditor}
                  className="qz-input qz-note-text" spellCheck={false} value={doc.text}
                  readOnly={readOnly} {...rawSuggest.textareaProps}
                  onChange={event => editText(event.target.value)}
                  onKeyDown={event => { rawSuggest.onKeyDown(event) }}
                  onBlur={event => {
                    rawSuggest.close()
                    if (!readOnly && event.relatedTarget !== menuTrigger() && !inDialog(event.relatedTarget)
                      && !(event.relatedTarget instanceof Element && event.relatedTarget.closest('.qz-find-bar'))) onSave()
                  }} />
              </label>
              {rawSuggest.popup && <SuggestPopup {...rawSuggest.popup} />}
            </>)}
          {doc && (backlinkFailure || !!backlinks?.notes.length) && (
            <section className="qz-note-backlinks" aria-label="Backlinks">
              <h3>Backlinks</h3>
              <ErrorLine failure={backlinkFailure} />
              {backlinks && <ul>
                {backlinks.notes.map(note => <li key={note.path}>
                  <button type="button" className="qz-wikilink" title={note.path} onClick={() => onOpen(note.path)}>
                    {note.title}
                  </button>
                </li>)}
              </ul>}
              {backlinks?.truncated && <p className="qz-muted">Only the first {backlinks.notes.length} backlinks are shown.</p>}
            </section>
          )}
        </div>
        {historyOpen && doc && <HistoryPanel api={api} workspaceId={workspaceId} path={path}
          currentContent={documentContent(doc)} currentHash={doc.source.hash} hasDraft={hasDraft} writeProblem={writeProblem}
          onRestored={afterRestore} onConflict={() => setDiskChanged(true)}
          onClose={() => { setHistoryOpen(false); menuTrigger()?.focus() }} />}
      </div>
    </section>
  )
}
