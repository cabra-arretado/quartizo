/** Rules for the Chat tab that need no React: delivery of one message, and what to show for a Conversation. */
import type { AppApi, ChatEmbedSendMeta } from '@kirocrew/app-sdk'
import { endTurn, loadTurnChanges, type TurnChanges, type Workspace } from './companionApi'
import { type TurnFiles, turnFilePaths, type TurnMarker, type TurnRoot } from './turnFiles'
import {
  type ChatError, type ChatWorkspace, classifyChatError, createConversation, needsFreshConversation, sendMessage,
  type SendMessageOptions,
  slotRunning, type StoredConversation,
} from './chatSession'

const TIMEOUT_MS = 30000

export type DeliveryStep = 'create' | 'prepare' | 'check' | 'context' | 'send'

/** A failed delivery and the request that failed. */
export class DeliveryError extends Error {
  readonly step: DeliveryStep
  readonly reason: unknown
  /** A turn opened for this attempt, which the caller may close. */
  readonly turnId: string | null
  constructor(step: DeliveryStep, reason: unknown, turnId: string | null = null) {
    super(reason instanceof Error ? reason.message : String(reason))
    this.step = step
    this.reason = reason
    this.turnId = turnId
  }
}

/** The stored Conversation is no longer the one this message was written in. */
export function conversationGone(): DeliveryError {
  return new DeliveryError('check', Object.assign(new Error('Conversation replaced'), { status: 404 }))
}

function statusOf(error: unknown): number | undefined {
  const status = (error as { status?: unknown } | null)?.status
  return typeof status === 'number' ? status : undefined
}

export interface SendFailure extends ChatError {
  /** The message may have reached the agent even though the request failed. */
  uncertain: boolean
}

export const PERMISSION_MESSAGE = 'Quartizo doesn’t have permission to use chat yet. Open Quartizo on KiroCrew’s Apps page and choose “Approve new permissions”, then try again.'
const UNCERTAIN_MESSAGE = 'KiroCrew didn’t confirm this message, so it may already have arrived. Check the Conversation before you retry.'

export function describeFailure(error: unknown): SendFailure {
  const step = error instanceof DeliveryError ? error.step : undefined
  if (error instanceof DeliveryError && step === 'prepare') {
    return { kind: 'unknown', uncertain: false, message: error.message }
  }
  const failure = classifyChatError(error instanceof DeliveryError ? error.reason : error, { missingIsNotFound: step !== 'create' })
  const uncertain = step === 'send' && failure.kind !== 'permission'
    && (failure.status === undefined || failure.status === 408 || failure.status >= 500)
  return {
    ...failure,
    uncertain,
    message: failure.kind === 'permission' ? PERMISSION_MESSAGE : uncertain ? UNCERTAIN_MESSAGE : failure.message,
  }
}

/** Each request ends at its own deadline, so an abandoned attempt cannot still send behind a retry. */
function trackedApi(api: AppApi, onStep: (step: DeliveryStep) => void): AppApi {
  const init = () => ({ signal: AbortSignal.timeout(TIMEOUT_MS) })
  return {
    ...api,
    get: path => {
      onStep('check')
      return api.get(path, init())
    },
    post: (path, body) => {
      onStep(path.endsWith('/slots') ? 'create' : path.endsWith('/context') ? 'context' : 'send')
      return api.post(path, body, init())
    },
  }
}

export interface Delivery {
  workspace: Pick<Workspace, 'uid' | 'name' | 'path' | 'columns'> & Pick<ChatWorkspace, 'skills'>
  stored: StoredConversation | undefined
  note?: string
  skill?: SendMessageOptions['skill']
  message: string
  meta?: ChatEmbedSendMeta
  /** Called as soon as a Conversation exists, and again with its context once the message went out. */
  onConversation: (conversation: StoredConversation) => void
  /**
   * Opens a Quartizo turn for this Conversation, between the context and send steps. Its failure
   * never blocks the message (see `sendMessage`).
   */
  openTurn?: (key: string) => Promise<string>
  /** Apply start-screen choices before the first send, including retries on an empty slot. */
  prepare?: (key: string) => Promise<void>
}

export interface Delivered extends StoredConversation {
  /** The turn opened for this message, or null. Not part of the stored Conversation. */
  turnId: string | null
}

export async function deliver(api: AppApi, options: Delivery): Promise<Delivered> {
  const { workspace, message, meta, note, skill, onConversation, openTurn, prepare } = options
  const { uid, path } = workspace
  let step: DeliveryStep = 'create'
  const tracked = trackedApi(api, next => { step = next })
  let opened: string | null = null
  try {
    let conversation = options.stored
    if (!conversation || needsFreshConversation(conversation, workspace)) {
      conversation = { key: await createConversation(tracked, uid), path, context: '' }
      onConversation(conversation)
    }
    if (!conversation.context && prepare) {
      step = 'prepare'
      await prepare(conversation.key)
    }
    const { key } = conversation
    // Every attempt queues its context again: a restarted gateway drops what an earlier one queued, and a
    // repeat is harmless, while a message without it would reach the agent's default folder.
    const { context, turnId } = await sendMessage(tracked, {
      key, workspace, lastContext: conversation.context || undefined, note, skill, message, meta,
      ...(openTurn ? { openTurn: async () => (opened = await openTurn(key)) } : {}),
    })
    const delivered = { ...conversation, context }
    onConversation(delivered)
    return { ...delivered, turnId }
  } catch (reason) {
    throw new DeliveryError(step, reason, opened)
  }
}

export interface ConversationStatus {
  key: string
  /** null when KiroCrew could not be asked. */
  running: boolean | null
  hasMessages: boolean
  error: ChatError | null
}

export async function readStatus(api: AppApi, key: string): Promise<ConversationStatus> {
  const row = await api.get<{ messages?: unknown; has_more?: unknown } | null>(
    `/api/chat/slots/${encodeURIComponent(key)}?limit=1`, { signal: AbortSignal.timeout(10000) })
  const hasMessages = (Array.isArray(row?.messages) && row.messages.length > 0) || row?.has_more === true
  return { key, running: slotRunning(row), hasMessages, error: null }
}

/**
 * Start screen, transcript, or a moment to check that the Conversation still exists. A Conversation
 * without context has no confirmed message yet, but may hold one whose confirmation was lost.
 */
export function conversationView(
  stored: StoredConversation | undefined,
  workspace: { uid: string; path: string },
  status: ConversationStatus | null,
): 'start' | 'checking' | 'embed' {
  if (!stored || needsFreshConversation(stored, workspace)) return 'start'
  const known = status?.key === stored.key ? status : null
  if (known?.hasMessages) return 'embed'
  if (!stored.context) return 'start'
  return known ? 'embed' : 'checking'
}

// --- Turns ----------------------------------------------------------------------------------

/** A turn this page opened, until polling sees the Conversation stop. */
export interface ActiveTurn {
  turnId: string
  workspaceId: number
  key: string
  marker: TurnMarker
  sentAt: number
  /** A poll has seen the Conversation running since the send. */
  sawRunning: boolean
}

/** Without seeing it run, a stopped Conversation only counts as finished after this long. */
export const TURN_START_GRACE_MS = 20000

/**
 * Whether a poll result ends the turn: the Conversation is known to be stopped, and either a
 * poll saw it running or the grace period passed (a read just after the send may predate the run).
 */
export function turnFinished(turn: ActiveTurn, status: Pick<ConversationStatus, 'key' | 'running'>, now: number): boolean {
  if (status.key !== turn.key || status.running !== false) return false
  return turn.sawRunning || now - turn.sentAt >= TURN_START_GRACE_MS
}

/** Transcript windows read to reach the message that started a turn. */
export const TURN_ROW_LIMITS = [50, 200, 500] as const

/** The turn's file paths from the transcript, reading further back until its message is found. */
export async function readTurnFiles<Id>(api: AppApi, key: string, roots: readonly TurnRoot<Id>[], marker: TurnMarker): Promise<TurnFiles<Id>> {
  let files: TurnFiles<Id> = { found: false, paths: new Map(), omitted: false }
  for (const limit of TURN_ROW_LIMITS) {
    const row = await api.get<{ messages?: unknown; has_more?: unknown } | null>(
      `/api/chat/slots/${encodeURIComponent(key)}?limit=${limit}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    files = turnFilePaths(Array.isArray(row?.messages) ? row.messages : [], roots, marker)
    if (files.found || row?.has_more !== true) break
  }
  return files
}

/**
 * How long after the Conversation stops the backend keeps tagging disk changes with the turn
 * (history.TURN_TAIL_MS). The watcher and index can report a write that late, so the changes are
 * only loaded once it has passed.
 */
export const TURN_TAIL_MS = 10000
/** When the first load after the tail finds nothing, it is read once more after this long. */
export const TURN_REFETCH_MS = 3000

/** Resolves after `ms`, or rejects with an AbortError when `signal` aborts first. */
export function abortableDelay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'))
    if (signal?.aborted) return abort()
    const timer = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve() }, Math.max(0, ms))
    const onAbort = () => { clearTimeout(timer); abort() }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

/**
 * Close a turn: pass the paths KiroCrew named for its workspace (or, when the transcript could not
 * be read or did not reach the message, none, marked as omitted). Never throws: a failed end leaves
 * the backend to close the turn on its own.
 */
export async function closeTurn(api: AppApi, turn: ActiveTurn, roots: readonly TurnRoot<number>[]): Promise<void> {
  let paths: string[] = []
  let omitted = true
  try {
    const files = await readTurnFiles(api, turn.key, roots, turn.marker)
    if (files.found) {
      paths = files.paths.get(turn.workspaceId) ?? []
      omitted = files.omitted
    }
  } catch {
    /* unread transcript: nothing is relabelled */
  }
  try {
    await endTurn(api, turn.workspaceId, turn.turnId, paths, omitted)
  } catch {
    /* still show what the index recorded */
  }
}

export interface FinishTurnOptions {
  /** When polling saw the Conversation stop (default: now). The tail is counted from here. */
  stoppedAt?: number
  /** Aborts the wait for the tail: a newer message, or the page went away. */
  signal?: AbortSignal
  tailMs?: number
  refetchMs?: number
  now?: () => number
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>
}

/**
 * End a turn right away (so late writes to the listed paths are labelled as the agent's), then wait
 * until the tail after the stop has passed and load its changes, reading once more if the first
 * load is empty. Rejects with an AbortError when `signal` aborts during the wait.
 */
export async function finishTurn(
  api: AppApi, turn: ActiveTurn, roots: readonly TurnRoot<number>[], options: FinishTurnOptions = {},
): Promise<TurnChanges> {
  const { signal, tailMs = TURN_TAIL_MS, refetchMs = TURN_REFETCH_MS, now = Date.now, sleep = abortableDelay } = options
  const stoppedAt = options.stoppedAt ?? now()
  await closeTurn(api, turn, roots)
  signal?.throwIfAborted()
  await sleep(stoppedAt + tailMs - now(), signal)
  signal?.throwIfAborted()
  const first = await loadTurnChanges(api, turn.workspaceId, turn.turnId)
  if (first.changes.length || refetchMs <= 0) return first
  await sleep(refetchMs, signal)
  signal?.throwIfAborted()
  return loadTurnChanges(api, turn.workspaceId, turn.turnId)
}

export function absoluteNotePath(root: string, path: string): string {
  return `${root.replace(/\/+$/, '')}/${path}`
}

export const SUGGESTIONS = [
  'What on the board needs my attention next?',
  'Find my open TODOs and group them by theme.',
  'Create a ticket for something I need to do: ',
] as const

/** Fill the box with a suggestion without discarding anything the person typed. */
export function withSuggestion(draft: string, suggestion: string): string {
  if (!draft.trim() || SUGGESTIONS.some(text => text === draft)) return suggestion
  return `${draft.trimEnd()}\n\n${suggestion}`
}
