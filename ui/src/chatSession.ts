/**
 * Logic for the Chat tab's Conversation with the Notes agent, kept free of React and of runtime
 * SDK imports so it can be tested with a mocked AppApi.
 *
 * Wire shapes (measured on KiroCrew 0.13.1):
 *   POST /api/chat/slots {name, agent, agent_kind:'template', app_agent_owner:'quartizo'} -> row with `key`
 *     (409 `agent_choice_unavailable` when the agent is missing)
 *   POST /api/chat/slots/{key}/context {content, source} -> {ok, pending}. Silent; the next message
 *     consumes it. 400 `context_secret_shaped`; 429 `context_not_queued` / `capacity_reached`
 *     (at most 10 pending entries per source, content at most 40000 characters)
 *   GET  /api/chat/slots/{key}?limit=1 -> 404 when missing
 *   POST /api/chat?ws=1 {message, slot, agent, meta?}, which silently RECREATES a missing slot
 */
import type { AppApi, ChatEmbedSendMeta } from '@kirocrew/app-sdk'
import { type Skill, skillCatalog, skillContext, type SkillSummary } from './chatSkills'

export const NOTES_AGENT = 'quartizo-notes'
export const CONTEXT_SOURCE = 'quartizo'
const SLOTS_PATH = '/api/chat/slots'
const SEND_PATH = '/api/chat?ws=1'
/** Pending note context older than this (seconds) is dropped by KiroCrew instead of surprising a later message. */
const NOTE_CONTEXT_MAX_AGE = 86400
/** A turn line is useless once the backend closes the turn (30 minutes), so it expires sooner than a note. */
const TURN_CONTEXT_MAX_AGE = 1800

// --- Conversation names ---------------------------------------------------------------------

const UID_RE = /^[0-9a-z]{1,64}$/
const CONVERSATION_RE = /^quartizo-w([0-9a-z]{1,64})-[0-9a-z]+-[0-9a-z]{6}$/

function requireUid(uid: unknown): string {
  if (typeof uid !== 'string' || !UID_RE.test(uid)) throw new Error(`invalid workspace uid: ${JSON.stringify(uid)}`)
  return uid
}

/** quartizo-w<uid>-<base36 time>-<6 base36>. */
export function newConversationName(uid: string, now: number = Date.now(), rand: () => number = Math.random): string {
  const suffix = Math.floor(rand() * 36 ** 6).toString(36).padStart(6, '0')
  return `quartizo-w${requireUid(uid)}-${now.toString(36)}-${suffix}`
}

/** Whether `key` is a Conversation name Quartizo made for the workspace with this uid. */
export function isConversationKey(key: unknown, uid: unknown): key is string {
  if (typeof key !== 'string' || typeof uid !== 'string' || !UID_RE.test(uid)) return false
  return CONVERSATION_RE.exec(key)?.[1] === uid
}

function isAnyConversationKey(key: unknown): key is string {
  return typeof key === 'string' && CONVERSATION_RE.test(key)
}

// --- Errors ---------------------------------------------------------------------------------

export type ChatErrorKind =
  | 'permission'
  | 'agent_unavailable'
  | 'not_found'
  | 'unauthorized'
  | 'context_rejected'
  | 'timeout'
  | 'unknown'

export interface ChatError {
  kind: ChatErrorKind
  status?: number
  message: string
}

const MESSAGES: Record<ChatErrorKind, string> = {
  permission: 'Quartizo does not have permission to use chat. Check its access in KiroCrew settings, then try again.',
  agent_unavailable: 'The Notes agent is not available. Reinstall or re-enable it in KiroCrew, then start a new Conversation.',
  not_found: 'This Conversation no longer exists. Start a new Conversation to continue.',
  unauthorized: 'You are signed out of KiroCrew. Reload the page and sign in again.',
  context_rejected: 'Quartizo could not share your folder, note or skill with the agent, so nothing was sent. Try again in a moment.',
  timeout: 'KiroCrew took too long to respond. Check your connection and try again.',
  unknown: 'Something went wrong.',
}

function codeFromBody(body: unknown): string | undefined {
  if (typeof body !== 'string' || !body) return undefined
  try {
    const parsed: unknown = JSON.parse(body)
    if (parsed && typeof parsed === 'object' && 'code' in parsed) {
      const code = (parsed as { code: unknown }).code
      return typeof code === 'string' ? code : undefined
    }
  } catch {
    /* not JSON */
  }
  return undefined
}

/**
 * Map anything AppApi throws to a user-facing failure. A 404 means the Conversation is gone
 * unless `missingIsNotFound` is false (creating a Conversation has nothing that can be missing).
 */
export function classifyChatError(err: unknown, opts: { missingIsNotFound?: boolean } = {}): ChatError {
  const e = err as { name?: string; status?: unknown; body?: unknown; message?: unknown } | null
  const detail = typeof e?.message === 'string' ? e.message : String(err)
  const fail = (kind: ChatErrorKind, status?: number): ChatError => ({
    kind,
    ...(status === undefined ? {} : { status }),
    message: kind === 'unknown' ? `${MESSAGES.unknown} ${detail}` : MESSAGES[kind],
  })
  if (e?.name === 'AppApiPermissionError') return fail('permission')
  if (e?.name === 'AbortError' || e?.name === 'TimeoutError') return fail('timeout')
  const status = typeof e?.status === 'number' ? e.status : undefined
  const code = codeFromBody(e?.body)
  if (code === 'agent_choice_unavailable' || (status === 409 && code === undefined)) return fail('agent_unavailable', status)
  if (code === 'context_secret_shaped' || code === 'context_not_queued' || code === 'capacity_reached') {
    return fail('context_rejected', status)
  }
  if (code === 'slot_not_found' || (status === 404 && opts.missingIsNotFound !== false)) return fail('not_found', status)
  if (status === 401 || code === 'unauthorized') return fail('unauthorized', status)
  if (status === 403) return fail('permission', status)
  if (status === 408 || status === 504) return fail('timeout', status)
  return fail('unknown', status)
}

// --- Hidden context -------------------------------------------------------------------------

/** JSON string literal that is also safe on one line: U+2028/2029 and other line breakers are escaped too. */
function q(value: unknown): string {
  return JSON.stringify(String(value)).replace(/[\u0085\u2028\u2029]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

export interface ChatWorkspace {
  name: string
  path: string
  columns: readonly { id: string; label: string }[]
  /** The usable skills for this folder (chatSkills `skillsFor`), listed for the agent to pick from. */
  skills?: readonly SkillSummary[]
}

/** Hidden context naming the folder (as skills/quartizo-notes/SKILL.md reads "Folder:") and the board columns. */
export function workspaceContext(workspace: ChatWorkspace): string {
  const ids = workspace.columns.map(c => `${q(c.id)} (${q(c.label)})`).join(', ')
  const catalog = skillCatalog(workspace.skills ?? [])
  return `Folder: ${q(workspace.path)}
Workspace name: ${q(workspace.name)}
Board columns, in order: ${ids}

When you mention a note in a reply, write its path as an absolute path inside that folder, because only absolute paths there are clickable.${catalog ? `\n\n${catalog}` : ''}`
}

/** Hidden context that the person's message is about this note. */
export function noteContext(absolutePath: string): string {
  return `The person is referring to this note: ${q(absolutePath)}`
}

/** Hidden context naming the Quartizo turn, so the Notes agent can pass `--turn` to the notes helper. */
export function turnContext(turnId: string): string {
  return `Quartizo turn: ${turnId}`
}

const TURN_ID_RE = /^[0-9a-f]{32}$/

/** Short deterministic non-crypto digest: two FNV-1a variants plus the length, base36, at most 64 characters. */
export function contextDigest(text: string): string {
  let a = 0x811c9dc5
  let b = 0x01000193
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 0x01000193) >>> 0
    b = Math.imul(b + c + 0x9e3779b9, 0x85ebca6b) >>> 0
    b ^= b >>> 13
  }
  return `${text.length.toString(36)}-${a.toString(36)}${(b >>> 0).toString(36)}`
}

// --- Conversation lifecycle -----------------------------------------------------------------

export interface StoredConversation {
  key: string
  path: string
  context: string
}

/** True when there is no usable Conversation for this workspace: none stored, a foreign key, or the folder changed. */
export function needsFreshConversation(
  conversation: StoredConversation | undefined,
  workspace: { uid: string; path: string },
): boolean {
  if (!conversation) return true
  if (!isConversationKey(conversation.key, workspace.uid)) return true
  return conversation.path !== workspace.path
}

/** Create a Conversation for the workspace with this uid; resolves to its validated key. */
export async function createConversation(api: AppApi, uid: string): Promise<string> {
  const name = newConversationName(uid)
  const row = await api.post<{ key?: unknown } | undefined>(SLOTS_PATH, {
    name,
    agent: NOTES_AGENT,
    agent_kind: 'template',
    app_agent_owner: 'quartizo',
  })
  const key = row?.key
  if (!isConversationKey(key, uid)) {
    throw new Error(`KiroCrew returned an unexpected Conversation key: ${JSON.stringify(key)}`)
  }
  return key
}

/** A Conversation is busy while it runs, is stopping, or waits for an approval. */
export function slotRunning(row: unknown): boolean {
  const r = row as { running?: unknown; stopping?: unknown; pending_approval?: unknown } | null
  return !!(r && (r.running || r.stopping || r.pending_approval))
}

export interface SendMessageOptions {
  key: string
  workspace: ChatWorkspace
  /** Digest of the workspace context the Conversation already received (from a previous send). */
  lastContext?: string
  note?: string
  /** A skill the person picked for this message. */
  skill?: Pick<Skill, 'slug' | 'name' | 'body'>
  message: string
  meta?: ChatEmbedSendMeta
  /**
   * Opens a Quartizo turn right before the send. A failure (or a malformed id) never blocks the
   * message: the turn line is then left out of the context.
   */
  openTurn?: () => Promise<string>
}

/**
 * Check the Conversation exists, queue workspace context (only when its digest differs from
 * `lastContext`) and note context, then send. Any failing step throws before the message is sent:
 * without its context the agent would fall back to its default folder. Resolves to the workspace
 * context digest, for the caller to store as the next `lastContext`, and the turn id when
 * `openTurn` opened one (the turn line itself is best effort).
 */
export async function sendMessage(api: AppApi, opts: SendMessageOptions): Promise<{ context: string; turnId: string | null }> {
  const { key, workspace, lastContext, note, skill, message, meta, openTurn } = opts
  if (!isAnyConversationKey(key)) throw new Error(`refusing to use a key not named by Quartizo: ${JSON.stringify(key)}`)
  const slot = encodeURIComponent(key)
  // /api/chat recreates a missing slot, so confirm it exists first. A 404 here propagates as-is.
  await api.get(`${SLOTS_PATH}/${slot}?limit=1`)

  const queue = (content: string, maxAge?: number) =>
    api.post(`${SLOTS_PATH}/${slot}/context`, { content, source: CONTEXT_SOURCE, ...(maxAge ? { maxAge } : {}) })

  const wsText = workspaceContext(workspace)
  const context = contextDigest(wsText)
  if (context !== lastContext) await queue(wsText)
  if (note) await queue(noteContext(note), NOTE_CONTEXT_MAX_AGE)
  if (skill) await queue(skillContext(skill), NOTE_CONTEXT_MAX_AGE)
  let turnId: string | null = null
  if (openTurn) {
    try {
      const id = await openTurn()
      if (typeof id === 'string' && TURN_ID_RE.test(id)) turnId = id
    } catch {
      /* the message goes out without a turn */
    }
    // Best effort too: without the line the agent's helper writes only count as "during the turn".
    if (turnId) await queue(turnContext(turnId), TURN_CONTEXT_MAX_AGE).catch(() => {})
  }
  await api.post(SEND_PATH, { message, slot: key, agent: NOTES_AGENT, ...(meta ? { meta } : {}) })
  return { context, turnId }
}

// --- Note paths -----------------------------------------------------------------------------

/** Absolute POSIX path with '.', '..' and empty segments resolved; null if relative, escaping '/', or malformed. */
function normalizeAbsolute(input: string): string | null {
  let p = input
  if (/^file:\/\//i.test(p)) {
    try {
      p = decodeURIComponent(new URL(p).pathname)
    } catch {
      return null
    }
  }
  if (!p.startsWith('/') || p.includes('\0')) return null
  const out: string[] = []
  for (const seg of p.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') {
      if (!out.pop()) return null
    } else out.push(seg)
  }
  return '/' + out.join('/')
}

/**
 * The workspace and relative path of an absolute `.md` path inside an enabled (companion)
 * workspace; the longest matching root wins. null for anything else.
 */
export function resolveNotePath<Id = unknown>(
  absolutePath: string,
  workspaces: readonly { id: Id; path: string; companion: boolean }[],
): { workspaceId: Id; path: string } | null {
  const full = normalizeAbsolute(absolutePath)
  if (full === null || !/[^/]\.md$/i.test(full) || /\/$/.test(absolutePath)) return null
  let best: { id: Id; root: string } | null = null
  for (const w of workspaces) {
    if (!w.companion) continue
    const root = normalizeAbsolute(w.path)
    if (root === null) continue
    const prefix = root === '/' ? '/' : root + '/'
    if (!full.startsWith(prefix) || full.length === prefix.length) continue
    if (!best || root.length > best.root.length) best = { id: w.id, root }
  }
  if (!best) return null
  return { workspaceId: best.id, path: full.slice(best.root === '/' ? 1 : best.root.length + 1) }
}
