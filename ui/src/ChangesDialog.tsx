/**
 * Review of one Notes agent turn: which notes changed, a diff for each, lint findings, Open in
 * Notes, and undo per note or for all of the Notes agent's changes. Everything is shown as text.
 */
import type { AppApi } from '@kirocrew/app-sdk'
import { useEffect, useRef, useState } from 'react'
import {
  type LintFinding, lintNote, readVersion, restoreVersion, toFailure, type TurnChange, type TurnChanges,
} from './companionApi'
import DiffView from './DiffView'
import {
  changeGroup, describeUndo, type RestoreRequest, undoChanges, undoDeletes, type UndoOutcome,
} from './turnFiles'
import { Dialog, Icon } from './ui'

/**
 * Whether the dialog shows its own diff under each note. KiroCrew's ChatEmbed may already show
 * file chips with diffs under the reply (unverified, plan "Checked questions" §1); if it does, set
 * this to false (or pass `showDiff={false}`) so the person sees the list and undo buttons only.
 */
export const SHOW_INLINE_DIFF = true

/** Larger texts are not diffed in the page. */
const MAX_DIFF_CHARS = 2 * 1024 * 1024
/** Lint is fetched for at most this many notes per turn. */
const MAX_LINT = 50

interface ChangesDialogProps {
  api: AppApi
  workspaceId: number
  workspaceName: string
  data: TurnChanges
  showDiff?: boolean
  onOpenNote: (path: string) => void
  onClose: () => void
}

type DiffState =
  | { state: 'loading' }
  | { state: 'ready'; oldText: string; newText: string }
  | { state: 'unavailable'; message: string }

function versionProblem(err: unknown): string {
  const failure = toFailure(err)
  if (failure.code === 'content_unavailable' || failure.code === 'version_not_found') {
    return 'Quartizo did not keep this version’s content (too large, pruned, or history was off).'
  }
  if (failure.code === 'not_utf8') return 'This version is not UTF-8 text, so it can’t be shown.'
  return `Could not load this version: ${failure.message}`
}

function counts(change: TurnChange): string {
  if (change.added === null || change.removed === null) return ''
  return `+${change.added} −${change.removed}`
}

function kindOf(change: TurnChange): string {
  if (change.prevHash === null && change.hash === null) return 'created and deleted'
  if (change.prevHash === null) return 'created'
  if (change.hash === null) return 'deleted'
  return ''
}

function WarningIcon() {
  return <svg className="qz-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4 2.5 20h19L12 4Zm0 6v4m0 3h.01" /></svg>
}

const OUTCOME_LABEL: Record<UndoOutcome['status'], string> = {
  restored: 'Undone',
  conflict: 'Not undone: the note changed since',
  failed: 'Undo failed',
  skipped: 'Nothing to undo',
}

function ChangeRow({ api, workspaceId, change, showDiff, lint, outcome, busy, onOpen, onUndo }: {
  api: AppApi
  workspaceId: number
  change: TurnChange
  showDiff: boolean
  lint: LintFinding[] | undefined
  outcome: UndoOutcome | undefined
  busy: boolean
  onOpen: () => void
  onUndo: () => void
}) {
  const [open, setOpen] = useState(false)
  const [diff, setDiff] = useState<DiffState | null>(null)
  // Loaded once, the first time the row is expanded (a failed load stays shown).
  const started = useRef(false)
  const [showLint, setShowLint] = useState(false)
  const id = `qz-change-${change.firstVersionId}`

  useEffect(() => {
    if (!open || started.current) return
    started.current = true
    if ((change.prevHash && !change.beforeAvailable) || (change.hash && !change.afterAvailable)) {
      setDiff({ state: 'unavailable', message: 'Quartizo did not keep the content of one side (too large, pruned, or history was off), so there is no diff.' })
      return
    }
    let cancelled = false
    let done = false
    setDiff({ state: 'loading' })
    const side = (hash: string | null) => hash ? readVersion(api, workspaceId, change.path, hash).then(v => v.content) : Promise.resolve('')
    Promise.all([side(change.prevHash), side(change.hash)]).then(([oldText, newText]) => {
      if (cancelled) return
      done = true
      if (oldText.length > MAX_DIFF_CHARS || newText.length > MAX_DIFF_CHARS) {
        setDiff({ state: 'unavailable', message: 'This note is too large to compare here.' })
      } else setDiff({ state: 'ready', oldText, newText })
    }, err => {
      if (cancelled) return
      done = true
      setDiff({ state: 'unavailable', message: versionProblem(err) })
    })
    return () => {
      cancelled = true
      // Collapsed before it loaded: load again next time.
      if (!done) started.current = false
    }
  }, [api, change, open, workspaceId])

  const kind = kindOf(change)
  const findings = lint ?? []
  const undone = outcome?.status === 'restored'
  const canUndo = !undone && !(change.prevHash === null && change.hash === null)
  return <li className="qz-change">
    <div className="qz-change-head">
      {showDiff ? <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-expanded={open} aria-controls={id}
        aria-label={`${open ? 'Hide' : 'Show'} changes in ${change.path}`} onClick={() => setOpen(value => !value)}>
        <Icon name={open ? 'up' : 'down'} />
      </button> : null}
      <span className="qz-mono qz-change-path" title={change.path}>{change.path}</span>
      {kind && <span className="qz-muted">{kind}</span>}
      {counts(change) && <span className="qz-mono qz-change-counts" aria-label={`${change.added} lines added, ${change.removed} removed`}>{counts(change)}</span>}
      {findings.length > 0 && <button type="button" className="qz-button qz-icon-button qz-change-lint" data-variant="quiet"
        aria-expanded={showLint} aria-label={`${findings.length} ${findings.length === 1 ? 'problem' : 'problems'} found in ${change.path}`}
        title="Problems found in this note" onClick={() => setShowLint(value => !value)}><WarningIcon /></button>}
      <span className="qz-change-actions">
        {change.hash !== null && !undone && <button type="button" className="qz-button" data-variant="quiet" onClick={onOpen}>Open in Notes</button>}
        {canUndo && <button type="button" className="qz-button" disabled={busy} onClick={onUndo}>Undo this note</button>}
      </span>
    </div>
    {change.summaries.length > 0 && <p className="qz-muted qz-change-summary">{change.summaries.join(' · ')}</p>}
    {outcome && <p className="qz-change-outcome" data-status={outcome.status} role="status">
      {OUTCOME_LABEL[outcome.status]}{outcome.status === 'failed' && outcome.message ? `: ${outcome.message}` : ''}
    </p>}
    {showLint && findings.length > 0 && <ul className="qz-change-findings">
      {findings.map((f, i) => <li key={i} data-severity={f.severity}>
        <span className="qz-mono">{f.line}:{f.col}</span> {f.message} <span className="qz-muted">({f.code})</span>
      </li>)}
    </ul>}
    {showDiff && open && <div id={id} className="qz-change-diff">
      {!diff || diff.state === 'loading' ? <p className="qz-muted" role="status">Loading diff…</p>
        : diff.state === 'unavailable' ? <p className="qz-muted">{diff.message}</p>
          : <DiffView oldText={diff.oldText} newText={diff.newText} label={change.path} />}
    </div>}
  </li>
}

interface Confirm {
  label: string
  files: string[]
  run: () => void
}

export default function ChangesDialog({
  api, workspaceId, workspaceName, data, showDiff = SHOW_INLINE_DIFF, onOpenNote, onClose,
}: ChangesDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const [outcomes, setOutcomes] = useState<Record<string, UndoOutcome>>({})
  const [busy, setBusy] = useState(false)
  const [report, setReport] = useState('')
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [lint, setLint] = useState<Record<string, LintFinding[]>>({})

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!dialog.open) dialog.showModal?.()
    return () => {
      if (dialog.open) dialog.close()
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const targets = data.changes.filter(c => c.hash !== null).slice(0, MAX_LINT)
    void (async () => {
      for (const change of targets) {
        try {
          const result = await lintNote(api, workspaceId, change.path)
          if (cancelled) return
          if (result.findings.length) setLint(previous => ({ ...previous, [change.path]: result.findings }))
        } catch (err) {
          // A note that is gone shows nothing; a 404 without a code means no lint route, so stop asking.
          const failure = toFailure(err)
          if (cancelled || (failure.status === 404 && !failure.code)) return
        }
      }
    })()
    return () => { cancelled = true }
  }, [api, data, workspaceId])

  const agent = data.changes.filter(c => changeGroup(c) === 'agent')
  const during = data.changes.filter(c => changeGroup(c) !== 'agent')
  const pendingAgent = agent.filter(c => outcomes[c.path]?.status !== 'restored')

  const restore = (request: RestoreRequest) => restoreVersion(api, workspaceId, request.path, request.hash, request.expectedHash)

  const run = async (changes: TurnChange[]) => {
    setBusy(true)
    setReport('')
    try {
      const results = await undoChanges(changes, restore)
      setOutcomes(previous => ({ ...previous, ...Object.fromEntries(results.map(r => [r.path, r])) }))
      setReport(describeUndo(results))
    } finally {
      setBusy(false)
    }
  }

  const ask = (changes: TurnChange[], label: string) => {
    const deletes = changes.filter(undoDeletes).map(c => c.path)
    if (deletes.length) setConfirm({ label, files: deletes, run: () => void run(changes) })
    else void run(changes)
  }

  const row = (change: TurnChange) => <ChangeRow key={change.path} api={api} workspaceId={workspaceId} change={change}
    showDiff={showDiff} lint={lint[change.path]} outcome={outcomes[change.path]} busy={busy}
    onOpen={() => onOpenNote(change.path)} onUndo={() => ask([change], `Undo ${change.path}`)} />

  return <dialog ref={ref} className="qz-changes-dialog" aria-labelledby="qz-changes-title"
    onCancel={event => { event.preventDefault(); if (!confirm) close.current() }}>
    <div className="qz-stack">
      <div className="qz-changes-heading">
        <h2 id="qz-changes-title">Changed notes in {workspaceName}</h2>
        <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Close" onClick={() => close.current()}>
          <Icon name="close" />
        </button>
      </div>
      {data.turn.omitted && <p className="qz-notice" role="note">
        KiroCrew listed only some of the files, so some changes below “Changed while the Notes agent was working” may be the Notes agent’s.
      </p>}
      {agent.length > 0 && <section className="qz-stack" aria-labelledby="qz-changes-agent">
        <div className="qz-changes-group">
          <h3 id="qz-changes-agent">Notes agent</h3>
          <button type="button" className="qz-button" disabled={busy || pendingAgent.length === 0}
            onClick={() => ask(pendingAgent, 'Undo all of the Notes agent’s changes')}>Undo all</button>
        </div>
        <ul className="qz-change-list">{agent.map(row)}</ul>
      </section>}
      {during.length > 0 && <section className="qz-stack" aria-labelledby="qz-changes-during">
        <h3 id="qz-changes-during">Changed while the Notes agent was working</h3>
        <p className="qz-muted">These may be the Notes agent’s shell commands, or edits made elsewhere (Kiro Notes, an editor, sync). Undo all leaves them alone.</p>
        <ul className="qz-change-list">{during.map(row)}</ul>
      </section>}
      {data.changes.length === 0 && <p className="qz-muted">No notes changed.</p>}
      <p className="qz-muted" role="status" aria-live="polite">{busy ? 'Undoing…' : report}</p>
      {confirm && <Dialog label={confirm.label} onCancel={() => setConfirm(null)}>
        <p>{confirm.files.length === 1 ? 'This note was created during the turn. Undoing deletes it:' : 'These notes were created during the turn. Undoing deletes them:'}</p>
        <ul>{confirm.files.map(path => <li key={path} className="qz-mono">{path}</li>)}</ul>
        <div className="qz-actions">
          <button type="button" className="qz-button" data-variant="primary" onClick={() => { const next = confirm; setConfirm(null); next.run() }}>
            {confirm.files.length === 1 ? 'Delete and undo' : 'Delete them and undo'}
          </button>
          <button type="button" className="qz-button" data-variant="quiet" onClick={() => setConfirm(null)}>Cancel</button>
        </div>
      </Dialog>}
    </div>
  </dialog>
}
