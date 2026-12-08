/**
 * The Conversation's tool approval mode, as KiroCrew's own chat picker shows it.
 *
 * Gateway contract (KiroCrew `dashboard/chat_api/slot_approval.py`, `slot_projection.py`,
 * `handlers_system.py`):
 *   GET  /api/chat/slots -> rows carrying `key`, `trust`, `trust_scope`, `trust_reads`
 *   GET  /api/status     -> `{yolo: boolean, disabled_approval_modes?: string[], ...}`
 *   POST /api/chat/mode {mode, slot} -> sets `normal` | `trust_reads` | `trust` on ONE slot.
 *     Needs the app's `permissions.sessionApproval` grant (403 `session_approval_not_granted`
 *     without it), and a slot the app may control (404 otherwise). Normal, Reads and Trust are never
 *     policy-deniable today, so `mode_disabled_by_policy` is handled only in case that widens. An
 *     app's `normal` does not end YOLO (the gateway skips that for app callers). `yolo` from an app
 *     is refused (403 `app_yolo_forbidden`): YOLO is process-wide and stays
 *     dashboard-only, so Quartizo only shows it.
 */
import type { AppApi } from '@kirocrew/app-sdk'

export type ApprovalMode = 'normal' | 'trust_reads' | 'trust' | 'yolo'
/** The modes an app may set on its own Conversation. */
export type SettableMode = Exclude<ApprovalMode, 'yolo'>

/** Labels follow KiroCrew's picker (`components.approvalModePicker`); descriptions use Quartizo's words. */
export const APPROVAL_MODES: readonly { mode: ApprovalMode; label: string; description: string }[] = [
  { mode: 'normal', label: 'Normal', description: 'The agent checks with you before doing anything' },
  {
    mode: 'trust_reads',
    label: 'Reads',
    description: 'In this Conversation, the agent runs read-only shell commands on its own, but asks for everything else',
  },
  { mode: 'trust', label: 'Trust', description: 'In this Conversation, the agent works without asking you first' },
  { mode: 'yolo', label: 'YOLO', description: 'In every Conversation and every other KiroCrew chat, the agent works without asking you first' },
]

/** Where KiroCrew lets the person turn YOLO on and set how long it lasts. */
export const YOLO_SETTINGS_PATH = '/settings/security/approval'

const TIMEOUT_MS = 10000

interface SlotRow { key?: unknown; trust?: unknown; trust_scope?: unknown; trust_reads?: unknown }

export interface ApprovalState {
  /** This Conversation's own mode, before YOLO. */
  slot: SettableMode
  /** KiroCrew's app-wide YOLO switch, or null when it can't be read. */
  yolo: boolean | null
  /** Modes KiroCrew's security policy forbids. */
  blocked: readonly string[]
}

/** The mode KiroCrew's header shows for one slot, YOLO aside: either kind of trust, then reads. */
export function slotMode(row: SlotRow | undefined): SettableMode {
  if (row?.trust === true || (typeof row?.trust_scope === 'string' && row.trust_scope !== '')) return 'trust'
  if (row?.trust_reads === true) return 'trust_reads'
  return 'normal'
}

/** What the trigger shows. Only a YOLO flag read as `true` wins; an unknown one shows the chat's mode. */
export function shownMode(state: ApprovalState): ApprovalMode {
  return state.yolo === true ? 'yolo' : state.slot
}

/**
 * The app-wide flags, or null fields when `/api/status` can't be read (for example while the
 * owner has not yet approved the grant). Only a real boolean counts as a YOLO answer.
 */
export async function readStatusFlags(api: AppApi): Promise<Pick<ApprovalState, 'yolo' | 'blocked'>> {
  try {
    const status = await api.get<{ yolo?: unknown; disabled_approval_modes?: unknown } | null>(
      '/api/status', { signal: AbortSignal.timeout(TIMEOUT_MS) })
    const blocked = Array.isArray(status?.disabled_approval_modes)
      ? status.disabled_approval_modes.filter((item): item is string => typeof item === 'string')
      : []
    return { yolo: typeof status?.yolo === 'boolean' ? status.yolo : null, blocked }
  } catch {
    return { yolo: null, blocked: [] }
  }
}

/** The Conversation's current state. Throws when the list can't be read or doesn't hold it. */
export async function readApproval(api: AppApi, slot: string): Promise<ApprovalState> {
  const [rows, flags] = await Promise.all([
    api.get<unknown>('/api/chat/slots', { signal: AbortSignal.timeout(TIMEOUT_MS) }),
    readStatusFlags(api),
  ])
  const row = Array.isArray(rows)
    ? rows.find((item): item is SlotRow => typeof item === 'object' && item !== null && (item as SlotRow).key === slot)
    : undefined
  if (!row) throw new Error('KiroCrew did not list this Conversation.')
  return { slot: slotMode(row), ...flags }
}

export async function writeMode(api: AppApi, slot: string, mode: SettableMode): Promise<void> {
  await api.post('/api/chat/mode', { mode, slot }, { signal: AbortSignal.timeout(TIMEOUT_MS) })
}

/** The `code` of a gateway refusal: AppApiError carries the response body as text. */
function refusalCode(error: unknown): string {
  const body = typeof error === 'object' && error !== null ? (error as { body?: unknown }).body : undefined
  if (typeof body !== 'string') return ''
  try {
    const code = (JSON.parse(body) as { code?: unknown } | null)?.code
    return typeof code === 'string' ? code : ''
  } catch {
    return ''
  }
}

/** A short reason for a refused change, by the gateway's refusal code. */
export function describeModeFailure(error: unknown): string {
  const code = refusalCode(error)
  if (code === 'session_approval_not_granted') {
    return 'Open Quartizo on KiroCrew’s Apps page and approve its new permissions to change modes here.'
  }
  if (code === 'mode_disabled_by_policy') return 'KiroCrew’s security policy doesn’t allow that mode.'
  const status = typeof error === 'object' && error !== null ? (error as { status?: unknown }).status : undefined
  if (status === 404) return 'KiroCrew doesn’t let Quartizo change this Conversation.'
  return 'Couldn’t change the approval mode. Try again.'
}

/** One row of the picker's menu: what it shows and whether it can be picked. */
export interface ApprovalChoice {
  mode: ApprovalMode
  label: string
  description: string
  /** The mode in force. */
  checked: boolean
  /** Shown but not pickable: forbidden by policy, overridden by YOLO, or YOLO with unsaved notes. */
  held: boolean
}

/**
 * The menu's rows and where its one Tab stop sits, from what KiroCrew reported. A mode the policy
 * forbids is hidden unless it is the one in force, which stays (held) to explain the label. While
 * YOLO is on, the per-Conversation modes are held. Turning YOLO on opens KiroCrew's settings and
 * leaves Quartizo, so it is held while notes have unsaved edits.
 */
export function approvalChoices(state: ApprovalState | null, unsavedNotes: boolean): { rows: ApprovalChoice[]; tabStop: number } {
  const shown = state ? shownMode(state) : null
  const yolo = state?.yolo === true
  const blocked = state?.blocked ?? []
  const rows = APPROVAL_MODES.filter(item => !blocked.includes(item.mode) || item.mode === shown).map(item => {
    const policy = blocked.includes(item.mode)
    const leaving = item.mode === 'yolo' && !yolo
    const description = policy ? 'Turned off by KiroCrew’s security policy'
      : leaving && unsavedNotes ? 'Save your notes first: turning it on opens KiroCrew’s settings and leaves Quartizo'
        : leaving ? `${item.description}. Turn it on in KiroCrew’s settings.`
          : item.description
    return {
      mode: item.mode,
      label: item.label,
      description,
      checked: item.mode === shown,
      held: policy || (yolo && item.mode !== 'yolo') || (leaving && unsavedNotes),
    }
  })
  // The checked row, or the first pickable one when that is held or unknown.
  const checkedAt = rows.findIndex(row => row.checked && !row.held)
  return { rows, tabStop: checkedAt >= 0 ? checkedAt : rows.findIndex(row => !row.held) }
}
