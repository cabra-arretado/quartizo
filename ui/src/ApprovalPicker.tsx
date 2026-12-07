import { type AppApi, useNavigate } from '@kirocrew/app-sdk'
import { type KeyboardEvent, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import {
  APPROVAL_MODES, type ApprovalMode, type ApprovalState, describeModeFailure, readApproval, type SettableMode, shownMode,
  writeMode, YOLO_SETTINGS_PATH,
} from './approvalMode'
import { Icon, type IconName } from './ui'

const ICONS: Record<ApprovalMode, IconName> = { normal: 'shield', trust_reads: 'book', trust: 'handshake', yolo: 'rocket' }
const TONE: Record<ApprovalMode, string> = { normal: 'normal', trust_reads: 'reads', trust: 'trust', yolo: 'yolo' }
const GAP = 6
const EDGE = 8

/**
 * Where a fixed popup can be seen. When a contained ancestor (Quartizo's container query root) is
 * its containing block, every clipping ancestor from there up (KiroCrew's scrolling `<main>`)
 * still cuts it off, so the area is the window narrowed by each of those. Clipping boxes below
 * the containing block (the embed's sideways-scrolling control slot) do not apply.
 */
function visibleArea(menu: HTMLElement): { left: number; top: number; right: number; bottom: number } {
  const area = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
  let node = menu.parentElement
  let contained = false
  for (; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node)
    contained ||= style.containerType !== 'normal' || /layout|paint|strict|content/.test(style.contain)
      || style.transform !== 'none' || style.filter !== 'none'
    if (!contained || (style.overflowX === 'visible' && style.overflowY === 'visible')) continue
    const box = node.getBoundingClientRect()
    area.left = Math.max(area.left, box.left)
    area.top = Math.max(area.top, box.top)
    area.right = Math.min(area.right, box.right)
    area.bottom = Math.min(area.bottom, box.bottom)
  }
  return area
}

/**
 * KiroCrew's approval-mode picker (Normal / Reads / Trust / YOLO) for one Conversation, drawn in
 * the embed's composer row. Normal, Reads and Trust apply to this Conversation. YOLO is
 * KiroCrew's app-wide switch, which an app may not turn on, so choosing it opens KiroCrew's
 * approval settings, and while it is on the per-chat choices are held.
 *
 * A disclosure button over a radio group: arrow keys move between the choices, Escape closes and
 * returns to the button, and a pick hands focus back to the composer.
 */
export default function ApprovalPicker({ api, slot, active, running, unsavedNotes, onPicked }: {
  api: AppApi
  slot: string
  /** This pane is the one on screen and the page is visible. */
  active: boolean
  /** The Conversation's last polled running state. Each change re-reads the mode, which can move
   *  outside the picker: a Trust on the embed's approval card, KiroCrew's own picker, YOLO expiring. */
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
  /** Bumped by every write, so a read that started before it can't put the old mode back. */
  const writes = useRef(0)

  const refresh = useCallback(async () => {
    const started = writes.current
    try {
      const next = await readApproval(api, slot)
      if (writes.current === started) setState(next)
    } catch {
      // Unknown stays unknown: the trigger reads "Approval mode" rather than guessing Normal.
      if (writes.current === started) setState(null)
    }
  }, [api, slot])

  // Read when the pane comes on screen and whenever a turn starts or ends; a hidden pane reads nothing.
  useEffect(() => { if (active) void refresh() }, [active, running, refresh])
  // Re-read on open: YOLO can turn on or expire, and another surface can change this chat's mode.
  useEffect(() => { if (open) void refresh() }, [open, refresh])
  // A pane that leaves the screen takes its menu with it, so nothing is left open (or listening) unseen.
  useEffect(() => { if (!active) setOpen(false) }, [active])
  useEffect(() => () => { openRef.current = false }, [])

  /*
   * The embed's control slot scrolls sideways, which clips anything absolutely placed in it, so the
   * popup is `position: fixed`. A contained ancestor (Quartizo's own container query root) can
   * still be its containing block, so it is placed, measured, and moved by whatever offset that
   * adds. It opens above the button, or below when there is no room, and follows the button on
   * scroll and resize instead of closing.
   */
  const place = useCallback(() => {
    const menu = popup.current
    const button = trigger.current
    if (!menu || !button) return
    const anchor = button.getBoundingClientRect()
    menu.style.left = '0px'
    menu.style.top = '0px'
    const origin = menu.getBoundingClientRect()
    const area = visibleArea(menu)
    const left = Math.max(area.left + EDGE, Math.min(anchor.left, area.right - origin.width - EDGE))
    const above = anchor.top - GAP - origin.height
    const top = above >= area.top + EDGE ? above : Math.min(anchor.bottom + GAP, area.bottom - origin.height - EDGE)
    menu.style.left = `${left - origin.left}px`
    menu.style.top = `${Math.max(area.top + EDGE, top) - origin.top}px`
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    place()
    let frame = 0
    const follow = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(place)
    }
    window.addEventListener('resize', follow)
    window.addEventListener('scroll', follow, true)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', follow)
      window.removeEventListener('scroll', follow, true)
    }
  }, [open, place, state, error])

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
      // choice dropped focus. Escape in a dialog or field elsewhere is left to that control.
      const target = event.target
      if (event.key !== 'Escape' || !(target === document.body || (target instanceof Node && root.current?.contains(target)))) return
      event.stopPropagation()
      setOpen(false)
      setError('')
      trigger.current?.focus()
    }
    document.addEventListener('keydown', escape, true)
    return () => document.removeEventListener('keydown', escape, true)
  }, [open])

  const radios = () => [...(popup.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)') ?? [])]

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
  const yolo = state?.yolo === true

  const pick = async (next: ApprovalMode) => {
    if (next === 'yolo') {
      if (yolo || unsavedNotes) return
      close()
      navigate(YOLO_SETTINGS_PATH)
      return
    }
    if (next === shown) { close(); onPicked?.(); return }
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
      setBusy(false)
    }
  }

  const onRadioKey = (event: KeyboardEvent<HTMLDivElement>) => {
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
  const blocked = state?.blocked ?? []
  // A mode policy forbids is hidden, unless it is the one in force, which stays (held) to explain the
  // label. KiroCrew's policy can only forbid YOLO today, but the list is read as it comes.
  const choices = APPROVAL_MODES.filter(item => !blocked.includes(item.mode) || item.mode === shown)
  const isHeld = (item: typeof choices[number]) => blocked.includes(item.mode) || (yolo && item.mode !== 'yolo')
    || (item.mode === 'yolo' && !yolo && unsavedNotes)
  // The one Tab stop: the checked choice, or the first that can be picked when that one is held or unknown.
  const checkedAt = choices.findIndex(item => item.mode === shown && !isHeld(item))
  const tabStop = checkedAt >= 0 ? checkedAt : choices.findIndex(item => !isHeld(item))
  return (
    <div ref={root} className="qz-approval"
      onBlur={event => {
        // Tabbing away closes it. Focus going nowhere (a click on a note or a held choice) does not.
        if (open && event.relatedTarget instanceof Node && !root.current?.contains(event.relatedTarget)) close()
      }}>
      <button ref={trigger} type="button" className="qz-approval-trigger" aria-expanded={open} aria-controls={open ? popupId : undefined}
        aria-label={`Approval mode: ${current?.label ?? 'unknown'}`} title="Approval mode"
        onClick={() => { setError(''); setOpen(value => !value) }}>
        <span data-mode={TONE[shown ?? 'normal']}><Icon name={ICONS[shown ?? 'normal']} /></span>
        {current?.label ?? 'Approval mode'}
      </button>
      {open && <div ref={popup} id={popupId} className="qz-approval-list qz-panel-surface">
        <div role="radiogroup" aria-label="Approval mode" aria-busy={busy} className="qz-approval-choices" onKeyDown={onRadioKey}>
          {choices.map((item, index) => {
            const checked = item.mode === shown
            const policy = blocked.includes(item.mode)
            // Held choices are disabled. A save in flight only ignores clicks: disabling the focused
            // choice would drop focus to the page, and Escape with it.
            const leaving = item.mode === 'yolo' && !yolo
            const held = isHeld(item)
            const description = policy ? 'Turned off by KiroCrew’s security policy'
              : leaving && unsavedNotes ? 'Save your notes first: turning it on opens KiroCrew’s settings and leaves Quartizo'
                : leaving ? `${item.description}. Turn it on in KiroCrew’s settings.`
                  : item.description
            return <button key={item.mode} type="button" role="radio" className="qz-approval-option"
              aria-checked={checked} disabled={held} tabIndex={index === tabStop ? 0 : -1} onClick={() => { if (!busy) void pick(item.mode) }}>
              <span data-mode={TONE[item.mode]}><Icon name={ICONS[item.mode]} /></span>
              <span className="qz-approval-text">
                <strong>{item.label}</strong>
                <small>{description}</small>
              </span>
              {checked && <Icon name="check" />}
            </button>
          })}
        </div>
        {yolo && <p className="qz-approval-note">YOLO is on for every chat. Turn it off in KiroCrew to choose a mode for this one.</p>}
        {state && state.yolo === null && <p className="qz-approval-note">
          Quartizo can’t tell whether YOLO is on in KiroCrew. If it is, it overrides the choice here.
        </p>}
        {!state && <p className="qz-approval-note">Quartizo couldn’t read this Conversation’s mode.</p>}
        {error && <p className="qz-approval-error" role="alert">{error}</p>}
      </div>}
    </div>
  )
}
