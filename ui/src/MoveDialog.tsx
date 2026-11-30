/**
 * Rename or move a note (plan 6), optionally rewriting the wikilinks in other notes that point to
 * it. The preview of which notes would change is fetched as the path is typed (debounced).
 */
import type { AppApi } from '@kirocrew/app-sdk'
import { useEffect, useId, useRef, useState } from 'react'
import {
  type ApiFailure, type MoveNoteResult, type MovePreview, moveNote, previewNoteMove, toFailure, withTimeout,
} from './companionApi'
import { ErrorLine, Icon } from './ui'

const PREVIEW_DELAY_MS = 300

const SKIP_REASONS: Record<string, string> = {
  unreadable: 'could not be read',
  not_utf8: 'not UTF-8 text',
  changed: 'changed on disk',
}

/** Friendlier text for the errors a move or its preview can give. */
export function moveProblem(failure: ApiFailure): ApiFailure {
  switch (failure.code) {
    case 'exists': return { ...failure, message: 'A note already exists at this path. Choose another.' }
    case 'conflict': return { ...failure, message: 'The note changed on disk. Close this, reload the note, and try again.' }
    case 'unlinkable_path': return { ...failure, message: 'Links can’t point to this path, so other notes can’t be updated. You can still move the note without updating links.' }
    case 'not_markdown': return { ...failure, message: 'The new path must end in .md.' }
    case 'index_not_ready': return { ...failure, message: 'Wait for the notes index to finish, then try again.' }
    default: return failure
  }
}

type Preview =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'ready'; data: MovePreview }
  | { state: 'failed'; failure: ApiFailure }

export interface MoveDialogProps {
  api: AppApi
  workspaceId: number
  path: string
  hash: string
  onMoved: (result: MoveNoteResult, updateLinks: boolean) => void
  onClose: () => void
}

export default function MoveDialog({ api, workspaceId, path, hash, onMoved, onClose }: MoveDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const titleId = useId()
  const [newPath, setNewPath] = useState(path)
  const [preview, setPreview] = useState<Preview>({ state: 'idle' })
  const [updateLinks, setUpdateLinks] = useState(true)
  const [moving, setMoving] = useState(false)
  const [failure, setFailure] = useState<ApiFailure | null>(null)
  const target = newPath.trim()

  useEffect(() => {
    const node = dialog.current
    if (!node) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!node.open) node.showModal?.()
    const input = field.current
    if (input) {
      input.focus()
      // Select the file name, which is what a rename usually changes.
      const slash = path.lastIndexOf('/') + 1
      const dot = path.toLowerCase().endsWith('.md') ? path.length - 3 : path.length
      input.setSelectionRange(slash, dot)
    }
    return () => {
      if (node.open) node.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [path])

  useEffect(() => {
    setFailure(null)
    if (!target || target === path) { setPreview({ state: 'idle' }); return }
    const controller = new AbortController()
    setPreview({ state: 'loading' })
    const timer = setTimeout(() => {
      withTimeout(previewNoteMove(api, workspaceId, path, target, { signal: controller.signal })).then(
        data => { if (!controller.signal.aborted) setPreview({ state: 'ready', data }) },
        error => { if (!controller.signal.aborted) setPreview({ state: 'failed', failure: moveProblem(toFailure(error)) }) },
      )
    }, PREVIEW_DELAY_MS)
    return () => { clearTimeout(timer); controller.abort() }
  }, [api, path, target, workspaceId])

  const unlinkable = preview.state === 'failed' && preview.failure.code === 'unlinkable_path'
  const links = preview.state === 'ready' ? preview.data.links : 0
  const withLinks = updateLinks && !unlinkable && links > 0

  const submit = async (linkUpdates = withLinks) => {
    if (!target || target === path || moving) return
    setMoving(true)
    setFailure(null)
    try {
      const result = await withTimeout(moveNote(api, workspaceId, { path, newPath: target, expectedHash: hash, updateLinks: linkUpdates }))
      onMoved(result, linkUpdates)
    } catch (error) {
      setFailure(moveProblem(toFailure(error)))
    } finally {
      setMoving(false)
    }
  }

  const blocking = preview.state === 'failed' && !unlinkable ? preview.failure : null
  return <dialog ref={dialog} className="qz-changes-dialog qz-move-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); if (!moving) close.current() }}>
    <form className="qz-stack" onSubmit={event => { event.preventDefault(); void submit() }}>
      <div className="qz-changes-heading">
        <h2 id={titleId}>Rename or move note</h2>
        <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Close" disabled={moving}
          onClick={() => close.current()}><Icon name="close" /></button>
      </div>
      <p className="qz-muted">From <code className="qz-mono">{path}</code></p>
      <label className="qz-field">New path
        <input ref={field} className="qz-input qz-mono" value={newPath} spellCheck={false} disabled={moving}
          onChange={event => setNewPath(event.target.value)} required />
      </label>
      <label className="qz-check-label">
        <input type="checkbox" checked={withLinks} disabled={moving || unlinkable || links === 0 || preview.state !== 'ready'}
          onChange={event => setUpdateLinks(event.target.checked)} />
        {preview.state === 'ready' && links > 0
          ? `Update ${links} ${links === 1 ? 'link' : 'links'} in other notes`
          : 'Update links in other notes'}
      </label>
      {preview.state === 'loading' && <p className="qz-muted" role="status">Checking links…</p>}
      {preview.state === 'ready' && links === 0 && <p className="qz-muted" role="status">No other notes link to this note.</p>}
      {unlinkable && <p className="qz-notice" role="note">{preview.failure.message}</p>}
      {preview.state === 'ready' && preview.data.notes.length > 0 && withLinks && <section className="qz-stack" aria-label="Notes that will change">
        <strong>Notes that will change</strong>
        <ul className="qz-move-preview">
          {preview.data.notes.map(note => <li key={note} className="qz-mono">{note}</li>)}
        </ul>
      </section>}
      {preview.state === 'ready' && preview.data.skipped.length > 0 && <section className="qz-stack" aria-label="Notes that can’t be updated">
        <strong>Can’t update</strong>
        <ul className="qz-move-preview">
          {preview.data.skipped.map(item => <li key={item.path}><span className="qz-mono">{item.path}</span>
            <span className="qz-muted"> ({SKIP_REASONS[item.reason] ?? item.reason})</span></li>)}
        </ul>
      </section>}
      <ErrorLine failure={blocking ?? failure} />
      <div className="qz-actions">
        <button type="submit" className="qz-button" data-variant="primary"
          disabled={moving || !target || target === path || !!blocking || preview.state === 'loading'}>
          {moving ? 'Moving…' : 'Move'}
        </button>
        {failure?.code === 'unlinkable_path' && <button type="button" className="qz-button" disabled={moving}
          onClick={() => void submit(false)}>Move without updating links</button>}
        <button type="button" className="qz-button" data-variant="quiet" disabled={moving} onClick={() => close.current()}>Cancel</button>
      </div>
    </form>
  </dialog>
}
