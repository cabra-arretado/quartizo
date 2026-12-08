import { type AppApi, useNavigate } from '@kirocrew/app-sdk'
import { type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from 'react'
import {
  APPROVAL_MODES, type ApprovalMode, approvalChoices, type ApprovalState, describeModeFailure, readApproval, type SettableMode,
  shownMode, writeMode, YOLO_SETTINGS_PATH,
} from './approvalMode'
import { usePopupPlacement } from './popupPlacement'
import { Icon, type IconName } from './ui'

const ICONS: Record<ApprovalMode, IconName> = { normal: 'shield', trust_reads: 'book', trust: 'handshake', yolo: 'rocket' }
const TONE: Record<ApprovalMode, string> = { normal: 'normal', trust_reads: 'reads', trust: 'trust', yolo: 'yolo' }
/** How often the mode is re-read while a turn runs: an approval card's Trust changes it mid-turn. */
const RUNNING_REFRESH_MS = 5000

/**
 * KiroCrew's approval-mode picker (Normal / Reads / Trust / YOLO) for one Conversation, drawn in
 * the embed's composer row. Normal, Reads and Trust apply to this Conversation. YOLO is
 * KiroCrew's app-wide switch, which an app may not turn on, so choosing it opens KiroCrew's
 * approval settings, and while it is on the per-Conversation choices are held.
 *
 * A menu button over a menu of radio items: arrow keys, Home and End move between the choices
 * without picking (a pick is a save that can loosen approvals), Enter or Space picks, Escape closes
 * and returns to the button, Tab closes, and a pick hands focus back to the composer.
 */
export default function ApprovalPicker({ api, slot, active, running, unsavedNotes, onPicked }: {
  api: AppApi
  slot: string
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
  const popupId = useId()
  const [state, setState] = useState<ApprovalState | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const openRef = useRef(false)
  openRef.current = open
  /** The newest read: an older one that answers later is dropped. */
  const reads = useRef(0)
  /** Bumped when a save starts and again when it ends, so no read that overlaps a save is applied. */
  const writes = useRef(0)

  const refresh = useCallback(async () => {
    const read = ++reads.current
    const epoch = writes.current
    const fresh = () => read === reads.current && epoch === writes.current
    try {
      const next = await readApproval(api, slot)
      if (fresh()) setState(next)
    } catch {
      // Unknown stays unknown: the trigger reads "Approval mode" rather than guessing Normal.
      if (fresh()) setState(null)
    }
  }, [api, slot])

  // Read when the pane comes on screen and whenever a turn starts or ends; a hidden pane reads nothing.
  useEffect(() => { if (active) void refresh() }, [active, running, refresh])
  // While a turn runs, keep reading: a Trust on the embed's approval card changes the mode mid-turn.
  useEffect(() => {
    if (!active || running !== true) return
    const timer = window.setInterval(() => { void refresh() }, RUNNING_REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [active, running, refresh])
  // Re-read on open: YOLO can turn on or expire, and another surface can change this Conversation's mode.
  useEffect(() => { if (open) void refresh() }, [open, refresh])
  // A pane that leaves the screen takes its menu with it, so nothing is left open (or listening) unseen.
  useEffect(() => { if (!active) setOpen(false) }, [active])
  useEffect(() => () => { openRef.current = false }, [])

  // The embed's control slot scrolls sideways, which clips anything absolutely placed in it, so the
  // popup is `position: fixed` and follows the button.
  usePopupPlacement(open, trigger, popup)

  useEffect(() => {
    if (!open) return
    const outside = (event: MouseEvent) => {
      if (!(event.target instanceof Node && root.current?.contains(event.target))) setOpen(false)
    }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])

  // Escape is heard on the document: a re-read can hold the focused choice (YOLO turning on), which
  // drops focus to the page, and the menu must still close from the keyboard.
  useEffect(() => {
    if (!open) return
    const escape = (event: globalThis.KeyboardEvent) => {
      // Only an Escape meant for the picker: from inside it, or from the page itself after a held
      // choice dropped focus. Escape in a dialog or field elsewhere is left to that control, and
      // one from the page still reaches KiroCrew's own listeners.
      const target = event.target
      const inside = target instanceof Node && !!root.current?.contains(target)
      if (event.key !== 'Escape' || !(inside || target === document.body)) return
      if (inside) event.stopPropagation()
      setOpen(false)
      setError('')
      trigger.current?.focus()
    }
    document.addEventListener('keydown', escape, true)
    return () => document.removeEventListener('keydown', escape, true)
  }, [open])

  const radios = () => [...(popup.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]:not(:disabled)') ?? [])]

  // Opening moves focus to the current choice (or the first one that can be picked).
  useEffect(() => {
    if (!open) return
    const choices = radios()
    ;(choices.find(item => item.getAttribute('aria-checked') === 'true') ?? choices[0])?.focus()
  }, [open])

  const close = () => {
    setOpen(false)
    setError('')
  }

  const shown = state ? shownMode(state) : null
  const { rows, tabStop } = approvalChoices(state, unsavedNotes)

  const pick = async (next: ApprovalMode) => {
    if (next === shown) { close(); onPicked?.(); return }
    if (next === 'yolo') {
      if (unsavedNotes) return
      close()
      navigate(YOLO_SETTINGS_PATH)
      return
    }
    writes.current += 1
    setBusy(true)
    setError('')
    try {
      await writeMode(api, slot, next as SettableMode)
      setState(value => ({ yolo: value?.yolo ?? null, blocked: value?.blocked ?? [], slot: next as SettableMode }))
      // A save that lands after Escape or a click away leaves focus where the person put it.
      if (openRef.current) {
        close()
        onPicked?.()
      }
    } catch (failure) {
      setError(describeModeFailure(failure))
    } finally {
      writes.current += 1
      setBusy(false)
    }
  }

  const onMenuKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[event.key]
    const choices = radios()
    if (!choices.length) return
    const at = choices.indexOf(document.activeElement as HTMLButtonElement)
    let target: HTMLButtonElement | undefined
    if (step) target = choices[(at + step + choices.length) % choices.length]
    else if (event.key === 'Home') target = choices[0]
    else if (event.key === 'End') target = choices[choices.length - 1]
    if (!target) return
    event.preventDefault()
    target.focus()
  }

  const current = APPROVAL_MODES.find(item => item.mode === shown)
  return (
    <div ref={root} className="qz-approval"
      onBlur={event => {
        // Tabbing away closes it. Focus going nowhere (a click on a note or a held choice) does not.
        if (open && event.relatedTarget instanceof Node && !root.current?.contains(event.relatedTarget)) close()
      }}>
      <button ref={trigger} type="button" className="qz-approval-trigger" aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? popupId : undefined} aria-label={`Approval mode: ${current?.label ?? 'unknown'}`} title="Approval mode"
        onClick={() => { setError(''); setOpen(value => !value) }}>
        <span data-mode={TONE[shown ?? 'normal']}><Icon name={ICONS[shown ?? 'normal']} /></span>
        {current?.label ?? 'Approval mode'}
      </button>
      {open && <div ref={popup} id={popupId} className="qz-approval-list qz-panel-surface">
        <div role="menu" aria-label="Approval mode" aria-busy={busy} className="qz-approval-choices" onKeyDown={onMenuKey}>
          {rows.map((row, index) => {
            const described = `${popupId}-${row.mode}`
            // Held choices are disabled. A save in flight only ignores clicks: disabling the focused
            // choice would drop focus to the page, and Escape with it.
            return <button key={row.mode} type="button" role="menuitemradio" className="qz-approval-option"
              aria-checked={row.checked} aria-label={row.label} aria-describedby={described} disabled={row.held} tabIndex={index === tabStop ? 0 : -1}
              onClick={() => { if (!busy) void pick(row.mode) }}>
              <span data-mode={TONE[row.mode]}><Icon name={ICONS[row.mode]} /></span>
              <span className="qz-approval-text">
                <strong>{row.label}</strong>
                <small id={described}>{row.description}</small>
              </span>
              {row.checked && <Icon name="check" />}
            </button>
          })}
        </div>
        {state?.yolo === true && <p className="qz-approval-note">
          YOLO is on for every Conversation. Turn it off in KiroCrew to choose a mode for this one.
        </p>}
        {state && state.yolo === null && <p className="qz-approval-note">
          Quartizo can’t tell whether YOLO is on in KiroCrew. If it is, it overrides the choice here.
        </p>}
        {!state && <p className="qz-approval-note">Quartizo couldn’t read this Conversation’s mode.</p>}
        {error && <p className="qz-approval-error" role="alert">{error}</p>}
      </div>}
    </div>
  )
}
