/**
 * The Conversation's tool approval mode, as KiroCrew's own chat picker shows it.
 *
 * Gateway contract (KiroCrew `dashboard/chat_api/slot_approval.py`, `slot_projection.py`):
 *   GET  /api/chat/slots -> rows carrying `key`, `trust`, `trust_scope`, `trust_reads`
 *   GET  /api/status     -> `{yolo: boolean, ...}`, the app-wide auto-approve switch
 *   POST /api/chat/mode {mode, slot} -> sets `normal` | `trust_reads` | `trust` on ONE slot.
 *     An app must name a slot it may control, and `yolo` from an app is refused:
 *     YOLO is process-wide and stays dashboard-only, so Quartizo only shows it.
 */
import type { AppApi } from '@kirocrew/app-sdk'

export type ApprovalMode = 'normal' | 'trust_reads' | 'trust' | 'yolo'
/** The modes an app may set on its own Conversation. */
export type SettableMode = Exclude<ApprovalMode, 'yolo'>

/** Labels and descriptions follow KiroCrew's picker (`components.approvalModePicker`). */
export const APPROVAL_MODES: readonly { mode: ApprovalMode; label: string; description: string }[] = [
  { mode: 'normal', label: 'Normal', description: 'The agent checks with you before doing anything' },
  {
    mode: 'trust_reads',
    label: 'Reads',
    description: 'In this chat, the agent runs read-only shell commands on its own, but asks for everything else',
  },
  { mode: 'trust', label: 'Trust', description: 'In this chat, the agent works without asking you first' },
  { mode: 'yolo', label: 'YOLO', description: 'In every chat, the agent works without asking you first' },
]

/** Where KiroCrew lets the person turn YOLO on and set how long it lasts. */
export const YOLO_SETTINGS_PATH = '/settings/security/approval'

const TIMEOUT_MS = 10000

interface SlotRow { key?: unknown; trust?: unknown; trust_scope?: unknown; trust_reads?: unknown }

/** The mode KiroCrew's header shows for one slot: YOLO wins, then either kind of trust, then reads. */
export function slotMode(yolo: boolean, row: SlotRow | undefined): ApprovalMode {
  if (yolo) return 'yolo'
  if (row?.trust === true || (typeof row?.trust_scope === 'string' && row.trust_scope !== '')) return 'trust'
  if (row?.trust_reads === true) return 'trust_reads'
  return 'normal'
}

/**
 * The app-wide YOLO flag, or null when it can't be read. Only a real boolean counts: an unknown
 * flag must not read as "off", which would offer a per-chat pick that YOLO overrides anyway.
 */
export async function readYolo(api: AppApi): Promise<boolean | null> {
  try {
    const status = await api.get<{ yolo?: unknown } | null>('/api/status', { signal: AbortSignal.timeout(TIMEOUT_MS) })
    return typeof status?.yolo === 'boolean' ? status.yolo : null
  } catch {
    return null
  }
}

/** The Conversation's current mode. Throws when the slot list can't be read or doesn't hold the slot. */
export async function readMode(api: AppApi, slot: string): Promise<ApprovalMode> {
  const [rows, yolo] = await Promise.all([
    api.get<unknown>('/api/chat/slots', { signal: AbortSignal.timeout(TIMEOUT_MS) }),
    readYolo(api),
  ])
  const row = Array.isArray(rows)
    ? rows.find((item): item is SlotRow => typeof item === 'object' && item !== null && (item as SlotRow).key === slot)
    : undefined
  if (!row) throw new Error('This Conversation is not in KiroCrew’s session list.')
  return slotMode(yolo === true, row)
}

export async function writeMode(api: AppApi, slot: string, mode: SettableMode): Promise<void> {
  await api.post('/api/chat/mode', { mode, slot }, { signal: AbortSignal.timeout(TIMEOUT_MS) })
}

/** A short reason for a refused change. The gateway answers 403 for a policy-blocked mode. */
export function describeModeFailure(error: unknown): string {
  const status = typeof error === 'object' && error !== null ? (error as { status?: unknown }).status : undefined
  if (status === 403) return 'KiroCrew’s security policy doesn’t allow that mode.'
  if (status === 404) return 'KiroCrew doesn’t let Quartizo change this Conversation.'
  return 'Couldn’t change the approval mode. Try again.'
}
