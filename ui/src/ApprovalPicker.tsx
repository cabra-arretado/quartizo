import { type AppApi, useNavigate } from '@kirocrew/app-sdk'
import { useCallback, useEffect, useState } from 'react'
import {
  APPROVAL_MODES, type ApprovalMode, approvalChoices, describeModeFailure, readApproval, type SettableMode,
  readStatusFlags, shownMode, writeMode, YOLO_SETTINGS_PATH,
} from './approvalMode'
import ComposerMenu, { type PickResult } from './ComposerMenu'
import { Icon, type IconName } from './ui'
import { useGuardedState } from './useGuardedState'

const ICONS: Record<ApprovalMode, IconName> = { normal: 'shield', trust_reads: 'book', trust: 'handshake', yolo: 'rocket' }
const TONE: Record<ApprovalMode, string> = { normal: 'normal', trust_reads: 'reads', trust: 'trust', yolo: 'yolo' }
/** How often the mode is re-read while a turn runs: an approval card's Trust changes it mid-turn. */
const RUNNING_REFRESH_MS = 5000

/**
 * KiroCrew's approval-mode picker (Normal / Reads / Trust / YOLO) for one Conversation, drawn in
 * the embed's composer row. Normal, Reads and Trust apply to this Conversation. YOLO is
 * KiroCrew's app-wide switch, which an app may not turn on, so choosing it opens KiroCrew's
 * approval settings, and while it is on the per-Conversation choices are held.
 */
export default function ApprovalPicker({ api, slot, active, running, unsavedNotes, onPicked, pending, onPending }: {
  api: AppApi
  /** The Conversation, or null before one exists: the pick is then held in `pending` and applied
   *  by the caller once the first message creates the Conversation. */
  slot: string | null
  pending?: SettableMode
  onPending?: (mode: SettableMode) => void
  /** This pane is the one on screen and the page is visible. */
  active: boolean
  /** The Conversation's last polled running state. Each change re-reads the mode, and so does a
   *  timer while it runs: the mode can move outside the picker (a Trust on the embed's approval
   *  card, KiroCrew's own picker, YOLO expiring). */
  running: boolean | null
  /** Some note has unsaved edits. Opening KiroCrew's settings leaves Quartizo and would drop them. */
  unsavedNotes: boolean
  /** Gives focus back to the composer after a pick, so Enter sends instead of reopening the menu. */
  onPicked?: () => void
}) {
  const navigate = useNavigate()
  const read = useCallback(() => slot ? readApproval(api, slot)
    : readStatusFlags(api).then(flags => ({ ...flags, slot: 'normal' as SettableMode })), [api, slot])
  // A failed read leaves the trigger reading "Approval mode" rather than guessing Normal.
  const guarded = useGuardedState(read)
  const { refresh, save } = guarded
  // Before a Conversation exists, the app-wide flags are read and the held mode is shown.
  const state = !slot && guarded.state ? { ...guarded.state, slot: pending ?? 'normal' } : guarded.state
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Read when the pane comes on screen and whenever a turn starts or ends; a hidden pane reads nothing.
  useEffect(() => { if (active) void refresh() }, [active, running, refresh])
  // While a turn runs, keep reading: a Trust on the embed's approval card changes the mode mid-turn.
  useEffect(() => {
    if (!active || running !== true || !slot) return
    const timer = window.setInterval(() => { void refresh() }, RUNNING_REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [active, running, refresh])

  const shown = state ? shownMode(state) : null
  const { rows, tabStop } = approvalChoices(state, unsavedNotes)

  const pick = async (id: string): Promise<PickResult> => {
    const next = id as ApprovalMode
    if (next === shown) return 'picked'
    if (next === 'yolo') {
      if (unsavedNotes) return 'stay'
      navigate(YOLO_SETTINGS_PATH)
      return 'close'
    }
    if (!slot) { onPending?.(next as SettableMode); return 'picked' }
    setBusy(true)
    setError('')
    try {
      await save(() => writeMode(api, slot, next as SettableMode),
        value => ({ yolo: value?.yolo ?? null, blocked: value?.blocked ?? [], slot: next as SettableMode }))
      return 'picked'
    } catch (failure) {
      setError(describeModeFailure(failure))
      return 'stay'
    } finally {
      setBusy(false)
    }
  }

  const current = APPROVAL_MODES.find(item => item.mode === shown)
  return (
    <ComposerMenu name="Approval mode" className="qz-approval" active={active} busy={busy} error={error}
      triggerLabel={`Approval mode: ${current?.label ?? 'unknown'}`}
      trigger={<>
        <span data-mode={TONE[shown ?? 'normal']}><Icon name={ICONS[shown ?? 'normal']} /></span>
        {current?.label ?? 'Approval mode'}
      </>}
      rows={rows.map(row => ({
        id: row.mode, label: row.label, description: row.description, checked: row.checked, held: row.held,
        icon: <span data-mode={TONE[row.mode]}><Icon name={ICONS[row.mode]} /></span>,
      }))}
      tabStop={tabStop}
      // Re-read on open: YOLO can turn on or expire, and another surface can change this Conversation's mode.
      onOpenChange={open => { setError(''); if (open) void refresh() }}
      onPick={pick} onPicked={onPicked}
      notes={<>
        {state?.yolo === true && <p className="qz-picker-note">
          YOLO is on for every Conversation. Turn it off in KiroCrew to choose a mode for this one.
        </p>}
        {state && state.yolo === null && <p className="qz-picker-note">
          Quartizo can’t tell whether YOLO is on in KiroCrew. If it is, it overrides the choice here.
        </p>}
        {!state && <p className="qz-picker-note">Quartizo couldn’t read this Conversation’s mode.</p>}
      </>} />
  )
}
