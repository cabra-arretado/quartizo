/** Rules for the Chat tab that need no React: delivery of one message, and what to show for a Conversation. */
import type { AppApi, ChatEmbedSendMeta } from '@kirocrew/app-sdk'
import type { Workspace } from './companionApi'
import {
  type ChatError, classifyChatError, createConversation, needsFreshConversation, sendMessage,
  slotRunning, type StoredConversation,
} from './chatSession'

const TIMEOUT_MS = 30000

export type DeliveryStep = 'create' | 'check' | 'context' | 'send'

/** A failed delivery and the request that failed. */
export class DeliveryError extends Error {
  readonly step: DeliveryStep
  readonly reason: unknown
  constructor(step: DeliveryStep, reason: unknown) {
    super(reason instanceof Error ? reason.message : String(reason))
    this.step = step
    this.reason = reason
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
  workspace: Pick<Workspace, 'uid' | 'name' | 'path' | 'columns'>
  stored: StoredConversation | undefined
  note?: string
  message: string
  meta?: ChatEmbedSendMeta
  /** Called as soon as a Conversation exists, and again with its context once the message went out. */
  onConversation: (conversation: StoredConversation) => void
}

export async function deliver(api: AppApi, options: Delivery): Promise<StoredConversation> {
  const { workspace, message, meta, note, onConversation } = options
  const { uid, path } = workspace
  let step: DeliveryStep = 'create'
  const tracked = trackedApi(api, next => { step = next })
  try {
    let conversation = options.stored
    if (!conversation || needsFreshConversation(conversation, workspace)) {
      conversation = { key: await createConversation(tracked, uid), path, context: '' }
      onConversation(conversation)
    }
    const { key } = conversation
    // Every attempt queues its context again: a restarted gateway drops what an earlier one queued, and a
    // repeat is harmless, while a message without it would reach the agent's default folder.
    const { context } = await sendMessage(tracked, {
      key, workspace, lastContext: conversation.context || undefined, note, message, meta,
    })
    const delivered = { ...conversation, context }
    onConversation(delivered)
    return delivered
  } catch (reason) {
    throw new DeliveryError(step, reason)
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
