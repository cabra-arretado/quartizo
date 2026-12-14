import { type AppApi, ChatEmbed, type ChatEmbedSendMeta } from '@kirocrew/app-sdk'
import { type KeyboardEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { classifyChatError, needsFreshConversation, NOTES_AGENT, resolveNotePath, type StoredConversation } from './chatSession'
import {
  absoluteNotePath, type ActiveTurn, conversationGone, type ConversationStatus, conversationView, deliver, DeliveryError,
  closeTurn, describeFailure, finishTurn, PERMISSION_MESSAGE, readStatus, type SendFailure, SUGGESTIONS, turnFinished, withSuggestion,
} from './chatView'
import ApprovalPicker from './ApprovalPicker'
import { type SettableMode, writeMode } from './approvalMode'
import { writeModel } from './chatModel'
import { listSkills, skillsFor, type SkillSummary } from './chatSkills'
import SkillPicker, { type AttachedSkill } from './SkillPicker'
import ModelPicker from './ModelPicker'
import ChangesDialog from './ChangesDialog'
import { endTurn, openTurn, REQUEST_TIMEOUT_MS, type TurnChanges, type Workspace } from './companionApi'
import type { NoteLocation } from './noteNav'
import type { Preferences } from './preferences'
import { ConnectFolder, Dialog, Icon, usePageVisible, Loading } from './ui'

const POLL_MS = 5000
const HOST_CONTROLS_WAIT_MS = 1500
const GONE = 'That Conversation was deleted in KiroCrew. Your next message starts a new one.'

interface ChatProps {
  api: AppApi
  active: boolean
  /** Preferences have synced, so an existing Conversation is known. */
  ready: boolean
  /** Connected workspaces, or null while they load. */
  workspaces: Workspace[] | null
  workspaceId: number | null
  conversations: Preferences['conversations']
  onPreferencesChange: (patch: Partial<Preferences>) => void
  /** The note handed off to each workspace's next message, by uid. */
  notes: Readonly<Record<string, string>>
  onNoteDone: (uid: string, path: string) => void
  unsavedNotes: ReadonlySet<string>
  onOpenNote: (note: NoteLocation) => void
  onSettings: () => void
  /** Opens Settings → Skills. */
  onManageSkills: () => void
  /** Bumped by Ask in Chat: put the cursor in the composer once the Conversation is on screen. */
  focusRequest?: number
}

/** One pane per visited workspace. Keeping them mounted preserves drafts and keeps each one's state apart. */
export default function ChatView({ workspaces, workspaceId, active, ready, onSettings, focusRequest, ...props }: ChatProps) {
  const visited = useRef(new Set<string>())
  const current = workspaces?.find(w => w.id === workspaceId)
  if (active && ready && current) visited.current.add(current.uid)

  if (!workspaces || !ready) return <Loading label={workspaces ? 'Loading preferences…' : 'Loading Workspaces…'} />
  if (!current) return <ConnectFolder onSettings={onSettings}>
    The Notes agent works in one Workspace at a time. Connect a Workspace, a folder of Markdown files, to start.
  </ConnectFolder>
  return <>
    {workspaces.filter(w => visited.current.has(w.uid)).map(w => <div key={w.uid} hidden={w !== current}>
      <ConversationPane {...props} workspace={w} workspaces={workspaces} active={active && w === current}
        focusRequest={w === current ? focusRequest : undefined} />
    </div>)}
  </>
}

interface FailedMessage {
  message: string
  meta?: ChatEmbedSendMeta
  failure: SendFailure
}

function ConversationPane({
  api, active, workspace, workspaces, conversations, onPreferencesChange, notes, onNoteDone, unsavedNotes, onOpenNote, onManageSkills,
  focusRequest = 0,
}: Omit<ChatProps, 'ready' | 'workspaceId' | 'onSettings' | 'workspaces'> & { workspace: Workspace; workspaces: Workspace[] }) {
  const { uid } = workspace
  const visible = usePageVisible()
  const stored = conversations[uid]
  const note = notes[uid]
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState<FailedMessage | null>(null)
  const [status, setStatus] = useState<ConversationStatus | null>(null)
  const [notice, setNotice] = useState('')
  const [poll, setPoll] = useState(0)
  const [confirming, setConfirming] = useState(false)
  const [checking, setChecking] = useState(false)
  // The changes of the last finished turn, shown above the composer until the next message or Dismiss.
  const [review, setReview] = useState<{ workspaceId: number; data: TurnChanges } | null>(null)
  const [reviewing, setReviewing] = useState(false)
  // A turn is open: keep polling for its end even while another tab is shown.
  const [tracking, setTracking] = useState(false)
  const activeTurn = useRef<ActiveTurn | null>(null)
  // Bumped by each send, so a turn that finishes after a newer message shows nothing.
  const turnGeneration = useRef(0)
  // Cancels the wait for a finished turn's tail; replaced by each send and aborted on unmount.
  const turnWait = useRef<AbortController | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const region = useRef<HTMLDivElement>(null)
  const moveFocus = useRef(false)
  const inFlight = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  // A message handed back from a deleted Conversation keeps its attachments if it is sent unchanged.
  const recovered = useRef<{ message: string; meta?: ChatEmbedSendMeta } | null>(null)
  // The skill attached to the next message, and the skills this folder can use (null: loading or unreadable).
  const [skill, setSkill] = useState<AttachedSkill | null>(null)
  const [skills, setSkills] = useState<SkillSummary[] | null>(null)
  // The model and approval mode chosen on the start screen, applied when the first message creates the Conversation.
  const [heldModel, setHeldModel] = useState<string>()
  const [heldMode, setHeldMode] = useState<SettableMode>()
  const held = useRef({ model: heldModel, mode: heldMode })
  held.current = { model: heldModel, mode: heldMode }
  // Whether this KiroCrew draws the composer row (null until known). Older hosts ignore composerControls,
  // so the pickers then sit in a row above the composer instead.
  const [hostControls, setHostControls] = useState<boolean | null>(null)
  const skillReads = useRef(0)
  const latest = useRef({ workspace, stored, note, skill, skills })
  useLayoutEffect(() => { latest.current = { workspace, stored, note, skill, skills } })
  const roots = useRef<{ workspaceId: number; root: string }[]>([])
  roots.current = workspaces.filter(w => w.companion).map(w => ({ workspaceId: w.id, root: w.path }))

  /** Close a turn without showing its changes (a newer message, or the Conversation went away). */
  const dropTurn = useCallback((turn: ActiveTurn | null) => {
    if (!turn) return
    if (activeTurn.current === turn) activeTurn.current = null
    void closeTurn(api, turn, roots.current)
  }, [api])

  useEffect(() => () => turnWait.current?.abort(), [])


  const loadSkills = useCallback(async () => {
    const at = ++skillReads.current
    try {
      const list = await listSkills(api, AbortSignal.timeout(REQUEST_TIMEOUT_MS))
      if (at === skillReads.current) setSkills(skillsFor(list.skills, workspace.id, true))
    } catch {
      // The agent can still list them with the notes helper; the picker says they couldn't load.
      if (at === skillReads.current) setSkills(null)
    }
  }, [api, workspace.id])
  // Read when the pane comes on screen: skills are edited in Settings, another tab of this page.
  useEffect(() => { if (active) void loadSkills() }, [active, loadSkills])

  // Called with each status poll: a turn ends once the Conversation stops running.
  const onPolled = useRef<(next: ConversationStatus) => void>(() => {})
  onPolled.current = next => {
    const turn = activeTurn.current
    if (!turn || next.key !== turn.key) return
    if (next.running === true) {
      turn.sawRunning = true
      return
    }
    const stoppedAt = Date.now()
    if (!turnFinished(turn, next, stoppedAt)) return
    activeTurn.current = null
    setTracking(false)
    const generation = turnGeneration.current
    turnWait.current?.abort()
    const wait = new AbortController()
    turnWait.current = wait
    void finishTurn(api, turn, roots.current, { stoppedAt, signal: wait.signal }).then(data => {
      if (turnWait.current === wait) turnWait.current = null
      if (wait.signal.aborted || turnGeneration.current !== generation || !data.changes.length) return
      setReview({ workspaceId: turn.workspaceId, data })
    }, () => {})
  }

  const view = conversationView(stored, workspace, status)
  const key = stored && !needsFreshConversation(stored, workspace) ? stored.key : null
  const known = status?.key === key ? status : null

  // Look for the composer row once the embed has drawn; if it never appears, show the fallback row.
  useEffect(() => {
    if (view !== 'embed' || !key || hostControls !== null) return
    const found = () => !!region.current?.querySelector('[data-qz-composer-controls]')
    if (found()) { setHostControls(true); return }
    const observer = typeof MutationObserver === 'undefined' ? null
      : new MutationObserver(() => { if (found()) { setHostControls(true); observer?.disconnect() } })
    if (region.current) observer?.observe(region.current, { childList: true, subtree: true })
    const timer = window.setTimeout(() => { if (!found()) setHostControls(false) }, HOST_CONTROLS_WAIT_MS)
    return () => { observer?.disconnect(); window.clearTimeout(timer) }
  }, [view, key, hostControls])

  const persist = useCallback((conversation: StoredConversation) => {
    // Visible to the next queued send before the preference change renders.
    latest.current = { ...latest.current, stored: conversation }
    onPreferencesChange({ conversations: { [uid]: conversation } })
  }, [onPreferencesChange, uid])

  const forget = useCallback((target: string) => {
    if (latest.current.stored?.key !== target) return
    if (activeTurn.current?.key === target) {
      dropTurn(activeTurn.current)
      setTracking(false)
    }
    setStatus(null)
    setConfirming(false)
    persist({ key: '', path: latest.current.workspace.path, context: '' })
  }, [dropTurn, persist])

  useEffect(() => {
    if ((!active && !tracking) || !visible || !key) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const tick = async () => {
      // A send reports its own outcome; a status read during it would be out of date.
      if (!inFlight.current) {
        try {
          const next = await readStatus(api, key)
          if (cancelled) return
          if (!inFlight.current) {
            setStatus(next)
            onPolled.current(next)
          }
        } catch (err) {
          if (cancelled) return
          const error = classifyChatError(err)
          if (!inFlight.current) {
            if (error.kind === 'not_found') {
              forget(key)
              setNotice(GONE)
              return
            }
            setStatus(previous => ({ key, running: null, hasMessages: previous?.key === key && previous.hasMessages, error }))
          }
        }
      }
      if (!cancelled) timer = setTimeout(() => void tick(), POLL_MS)
    }
    void tick()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [active, api, forget, key, poll, tracking, visible])

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    if (active) (view === 'embed' ? region.current : box.current)?.focus()
  }, [active, view, key])

  // Ask in Chat: wait until this pane is active and showing a composer (the embed may still be loading).
  const handledFocus = useRef(focusRequest)
  useEffect(() => {
    if (!active || focusRequest === handledFocus.current || (view !== 'start' && view !== 'embed')) return
    let frame = 0
    let tries = 0
    const attemptFocus = () => {
      const target = view === 'start' ? box.current : region.current?.querySelector<HTMLTextAreaElement>('textarea')
      if (target) { handledFocus.current = focusRequest; target.focus(); return }
      if (++tries < 30) frame = requestAnimationFrame(attemptFocus)
      else { handledFocus.current = focusRequest; region.current?.focus() }
    }
    attemptFocus()
    return () => cancelAnimationFrame(frame)
  }, [active, focusRequest, view])

  const attempt = async (message: string, meta: ChatEmbedSendMeta | undefined, expected: string | null) => {
    const { workspace: target, stored: conversation, note: path, skill: picked, skills: usable } = latest.current
    // A newer attempt that carries the failed text replaces it, so it cannot also be retried.
    setFailed(previous => previous && message.includes(previous.message) ? null : previous)
    setNotice('')
    // A new message replaces the last turn's strip, and closes a turn still open for an earlier one.
    turnGeneration.current += 1
    turnWait.current?.abort()
    turnWait.current = null
    setReview(null)
    setReviewing(false)
    dropTurn(activeTurn.current)
    const usesTurns = !!target.companion && target.keepHistory !== false
    const track = (turnId: string, key: string) => {
      activeTurn.current = { turnId, workspaceId: target.id, key, marker: { sendId: meta?.sendId, message }, sentAt: Date.now(), sawRunning: false }
      setTracking(true)
    }
    let usedKey = conversation?.key ?? ''
    try {
      if (expected && (conversation?.key !== expected || needsFreshConversation(conversation, target))) throw conversationGone()
      const delivered = await deliver(api, {
        workspace: { ...target, skills: usable ?? undefined }, stored: conversation, message, meta,
        note: path === undefined ? undefined : absoluteNotePath(target.path, path),
        skill: picked ?? undefined,
        prepare: expected ? undefined : async key => {
          const { model, mode } = held.current
          // An explicit Auto or Normal can undo a successful write from a previous attempt.
          const [modelResult, modeResult] = await Promise.allSettled([
            model === undefined ? undefined : writeModel(api, key, model),
            mode === undefined ? undefined : writeMode(api, key, mode),
          ])
          const refused = []
          if (modelResult.status === 'rejected') refused.push('model')
          if (modeResult.status === 'rejected') refused.push('approval mode')
          if (refused.length) {
            throw new Error(`Message not sent. Couldn’t apply the ${refused.join(' and ')}. Change your selection or retry.`)
          }
          setHeldModel(undefined)
          setHeldMode(undefined)
        },
        openTurn: usesTurns
          ? key => openTurn(api, target.id, key, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) }).then(result => result.turnId)
          : undefined,
        onConversation: value => {
          // Once its message went out, only update the Conversation if it is still the current one.
          if (value.context && latest.current.stored?.key !== value.key) return
          usedKey = value.key
          persist(value)
        },
      })
      if (delivered.turnId) track(delivered.turnId, delivered.key)
      setStatus({ key: delivered.key, running: true, hasMessages: true, error: null })
      setFailed(previous => previous && message.includes(previous.message) ? null : previous)
      // An unconfirmed first message can be retried from the transcript.
      setDraft(value => value.trim() === message ? '' : value)
      if (path !== undefined) onNoteDone(uid, path)
      if (picked) setSkill(current => current?.id === picked.id ? null : current)
    } catch (error) {
      const failure = describeFailure(error)
      const turnId = error instanceof DeliveryError ? error.turnId : null
      if (turnId) {
        // The message may have reached the agent: watch for the end as usual. Otherwise close the turn.
        if (failure.uncertain && usedKey) track(turnId, usedKey)
        else void endTurn(api, target.id, turnId, [], false).catch(() => {})
      }
      if (failure.kind === 'not_found') {
        forget(expected ?? usedKey)
        recovered.current = { message, meta }
        setDraft(message)
        setNotice(GONE)
      } else {
        setFailed({ message, meta, failure })
      }
      throw error
    }
  }

  const send = (message: string, meta?: ChatEmbedSendMeta, expected: string | null = null): Promise<void> => {
    inFlight.current += 1
    setSending(true)
    const run = queue.current.then(() => attempt(message, meta, expected)).finally(() => {
      inFlight.current -= 1
      if (!inFlight.current) setSending(false)
      setPoll(value => value + 1)
    })
    queue.current = run.catch(() => {})
    return run
  }

  const sendDraft = () => {
    const message = draft.trim()
    if (!message || inFlight.current) return
    const meta = recovered.current?.message === message ? recovered.current.meta : undefined
    void send(message, meta).then(() => {
      recovered.current = null
      setDraft('')
      moveFocus.current = true
    }, () => {})
  }

  // The same meta goes out again: its send id lets the embed recognise the message and take back its copy.
  const retry = () => {
    if (!failed || inFlight.current) return
    if (view === 'embed') void send(failed.message, failed.meta, key).catch(() => {})
    else sendDraft()
  }

  const onBoxKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Some browsers end a composition before the Enter that commits it; keyCode 229 still marks that key.
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    sendDraft()
  }

  const startNew = async () => {
    if (!key || checking || inFlight.current) return
    setChecking(true)
    try {
      const next = await readStatus(api, key)
      if (next.running) {
        setStatus(next)
        setConfirming(false)
        setNotice('The agent is still working. Wait for it to finish, then start a new chat.')
        return
      }
    } catch (err) {
      const error = classifyChatError(err)
      // Say so first; a second confirmation goes ahead without the check.
      if (error.kind !== 'not_found' && known?.running !== null) {
        setStatus({ key, running: null, hasMessages: known?.hasMessages ?? false, error })
        return
      }
    } finally {
      setChecking(false)
    }
    if (inFlight.current || latest.current.stored?.key !== key) return
    moveFocus.current = true
    setFailed(null)
    setNotice('')
    setDraft('')
    recovered.current = null
    forget(key)
  }

  const openFile = (path: string) => {
    const target = resolveNotePath(path, workspaces.map(w => ({ id: w.id, path: w.path, companion: !!w.companion })))
    if (!target) {
      setNotice('Quartizo can only open Markdown notes inside a connected Workspace.')
      return
    }
    setNotice('')
    onOpenNote(target)
  }

  const permission = known?.error?.kind === 'permission'
  const unknown = !!known && known.running === null
  /** After a pick in the composer row, Enter should send rather than reopen the menu. */
  const focusComposer = () => region.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus()
  const busy = sending || known?.running === true
  const skillPicker = (onPicked?: () => void) => <SkillPicker api={api} active={active && visible} skills={skills} attached={skill}
    onOpen={() => void loadSkills()} onAttach={setSkill} onPicked={onPicked} onManage={onManageSkills} />
  const unsaved = note !== undefined && unsavedNotes.has(`${workspace.id}:${note}`)
  const pickers = (slot: string | null, onPicked?: () => void) => <>
    <ModelPicker api={api} slot={slot} active={active && visible} running={slot ? known?.running ?? null : null} onPicked={onPicked}
      pending={heldModel} onPending={setHeldModel} />
    <ApprovalPicker api={api} slot={slot} active={active && visible} running={slot ? known?.running ?? null : null}
      unsavedNotes={unsavedNotes.size > 0} onPicked={onPicked} pending={heldMode} onPending={setHeldMode} />
  </>

  const above = <div className="qz-chat-above">
    {view === 'embed' && key && hostControls === false && <div className="qz-chat-controls" role="group" aria-label="Conversation settings">
      {skillPicker(focusComposer)}
      {pickers(key, focusComposer)}
    </div>}
    {review && <div className="qz-notice qz-chat-message qz-chat-changes" role="status">
      <span>
        Changed {review.data.changes.length} {review.data.changes.length === 1 ? 'note' : 'notes'}
        {review.data.turn.omitted && <span className="qz-muted"> (KiroCrew listed only some of the files)</span>}
        {' · '}
        <button type="button" className="qz-link-button" onClick={() => setReviewing(true)}>Review</button>
      </span>
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Dismiss changed notes"
        onClick={() => { setReviewing(false); setReview(null) }}><Icon name="close" /></button>
    </div>}
    {notice && <div className="qz-notice qz-chat-message" role="status">
      <span>{notice}</span>
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" aria-label="Dismiss message"
        onClick={() => setNotice('')}><Icon name="close" /></button>
    </div>}
    {failed && <div className="qz-notice qz-error qz-stack" role="alert" data-code={failed.failure.kind}>
      <p>{failed.failure.message}</p>
      {view === 'embed' && <blockquote className="qz-chat-failed" aria-label="Unconfirmed message">{failed.message}</blockquote>}
      <div className="qz-actions">
        <button type="button" className="qz-button" disabled={sending || (view !== 'embed' && !draft.trim())} onClick={retry}>Retry</button>
        <button type="button" className="qz-button" data-variant="quiet" disabled={sending} onClick={() => setFailed(null)}>Dismiss</button>
      </div>
    </div>}
    {skill && <div className="qz-chat-chip qz-chat-skill">
      <Icon name="spark" />
      <span title={skill.name}>Skill: <strong>{skill.name}</strong></span>
      <button type="button" className="qz-button qz-icon-button" data-variant="quiet" disabled={sending}
        aria-label={`Remove the skill ${skill.name} from the next message`} title="Remove skill"
        onClick={() => setSkill(null)}><Icon name="close" /></button>
    </div>}
    {note !== undefined && <div className="qz-stack qz-chat-note">
      <div className="qz-chat-chip">
        <Icon name="note" />
        <span className="qz-mono qz-path" title={note}>{note}</span>
        <button type="button" className="qz-button qz-icon-button" data-variant="quiet" disabled={sending}
          aria-label={`Remove ${note} from the next message`} title="Remove note"
          onClick={() => onNoteDone(uid, note)}><Icon name="close" /></button>
      </div>
      {unsaved && <p className="qz-notice" role="status">This note has unsaved changes. The agent sees only what is saved on disk.</p>}
    </div>}
  </div>

  return <section className="qz-chat qz-stack" aria-label={`Chat in ${workspace.name}`}>
    <div className="qz-view-heading qz-chat-heading">
      <div>
        <h2 className="qz-section-title">Chat</h2>
        <p className="qz-chat-workspace">
          Working in <strong>{workspace.name}</strong>
          <span className="qz-mono qz-path qz-chat-workspace-path">{workspace.path}</span>
        </p>
      </div>
      {key && <button type="button" className="qz-button" data-variant="quiet" disabled={busy || checking || confirming}
        title={busy ? 'Wait for the agent to finish before starting a new chat' : 'Start a new Conversation in this Workspace'}
        onClick={() => setConfirming(true)}><Icon name="plus" />New chat</button>}
      {confirming && key && <Dialog label="Start a new Conversation" onCancel={() => setConfirming(false)}>
        <p>Start a new Conversation in {workspace.name}? The current one stays in KiroCrew’s chat list.</p>
        {unknown && <p role="status">Quartizo can’t check whether the agent is still working. If it is, it keeps working in the old Conversation.</p>}
        <div className="qz-actions">
          <button type="button" className="qz-button" data-variant="primary" disabled={busy || checking}
            onClick={() => void startNew()}>Start new chat</button>
          <button type="button" className="qz-button" data-variant="quiet" disabled={checking} onClick={() => setConfirming(false)}>Cancel</button>
        </div>
      </Dialog>}
    </div>
    {reviewing && review && <ChangesDialog api={api} workspaceId={review.workspaceId}
      workspaceName={workspaces.find(w => w.id === review.workspaceId)?.name ?? workspace.name} data={review.data}
      onOpenNote={path => { setReviewing(false); onOpenNote({ workspaceId: review.workspaceId, path }) }}
      onClose={() => setReviewing(false)} />}
    {permission ? <div className="qz-notice qz-error qz-stack" role="alert" data-code="permission">
      <p>{PERMISSION_MESSAGE}</p>
      <div><button type="button" className="qz-button" onClick={() => setPoll(value => value + 1)}>Check again</button></div>
    </div> : unknown && <p className="qz-notice" role="status">
      Quartizo can’t check whether the agent is still working. You can start a new chat, but a running reply would continue in the old Conversation.
    </p>}
    {view === 'checking' && <Loading label="Loading Conversation…" />}
    {view === 'embed' && key && !permission && <div ref={region} className="qz-chat-embed qz-panel-surface" role="region"
      aria-label={`Conversation in ${workspace.name}`} tabIndex={-1}>
      <ChatEmbed key={key} slotKey={key} agent={NOTES_AGENT} frameless startAtBottom onFileOpen={openFile} aboveComposer={above}
        placeholder={`Message the Notes agent in ${workspace.name}`}
        composerControls={<span className="qz-chat-composer-controls" data-qz-composer-controls="">
          {skillPicker(focusComposer)}
          {pickers(key, focusComposer)}
        </span>}
        onSend={(message, meta) => send(message, meta, key)} />
    </div>}
    {view === 'start' && <div className="qz-chat-start">
      <div className="qz-empty">
        <span className="qz-empty-icon"><Icon name="chat" /></span>
        <h2>Chat with the Notes agent</h2>
        <p>Ask about the notes, tickets and TODOs in this Workspace.</p>
        <div className="qz-actions qz-chat-suggestions" role="group" aria-label="Suggestions">
          {SUGGESTIONS.map(text => <button key={text} type="button" className="qz-button" disabled={sending} onClick={() => {
            setDraft(value => withSuggestion(value, text))
            box.current?.focus()
          }}>{text.replace(/: $/, '…')}</button>)}
        </div>
      </div>
      {above}
      <form className="qz-chat-composer qz-panel-surface" onSubmit={event => { event.preventDefault(); sendDraft() }}>
        <textarea ref={box} className="qz-input" rows={3} value={draft} readOnly={sending}
          aria-label={`Message the Notes agent in ${workspace.name}`} aria-describedby={`qz-chat-keys-${workspace.id}`}
          placeholder="Ask about your notes, tickets or TODOs…"
          onChange={event => setDraft(event.target.value)} onKeyDown={onBoxKey} />
        <div className="qz-actions">
          {skillPicker(() => box.current?.focus())}
          {pickers(heldModel === undefined && heldMode === undefined ? key : null, () => box.current?.focus())}
          <span id={`qz-chat-keys-${workspace.id}`} className="qz-muted qz-note-message qz-chat-keys">Enter sends · Shift+Enter adds a line</span>
          <span className="qz-muted qz-note-message" role="status">{sending ? 'Sending…' : ''}</span>
          <button type="submit" className="qz-button" data-variant="primary" disabled={sending || !draft.trim()}>Send</button>
        </div>
      </form>
    </div>}
  </section>
}
