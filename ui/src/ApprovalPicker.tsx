import { type AppApi, useNavigate } from '@kirocrew/app-sdk'
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react'
import {
  APPROVAL_MODES, type ApprovalMode, describeModeFailure, readMode, type SettableMode, writeMode, YOLO_SETTINGS_PATH,
} from './approvalMode'
import { Icon, type IconName } from './ui'

const ICONS: Record<ApprovalMode, IconName> = { normal: 'shield', trust_reads: 'book', trust: 'handshake', yolo: 'rocket' }
const MENU_WIDTH = 280
const TONE: Record<ApprovalMode, string> = { normal: 'normal', trust_reads: 'reads', trust: 'trust', yolo: 'yolo' }

/**
 * KiroCrew's approval-mode picker (Normal / Reads / Trust / YOLO) for one Conversation, drawn in
 * the embed's composer row. Normal, Reads and Trust apply to this Conversation. YOLO is
 * KiroCrew's app-wide switch, which an app may not turn on, so choosing it opens KiroCrew's
 * approval settings, and while it is on the per-chat rows are held.
 */
export default function ApprovalPicker({ api, slot, onPicked }: {
  api: AppApi
  slot: string
  /** Gives focus back to the composer after a pick, so Enter sends instead of reopening the menu. */
  onPicked?: () => void
}) {
  const navigate = useNavigate()
  const [mode, setMode] = useState<ApprovalMode | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [place, setPlace] = useState<CSSProperties>({})
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  const refresh = useCallback(async () => {
    try {
      setMode(await readMode(api, slot))
    } catch {
      // Unknown stays unknown: the trigger reads "Approval mode" rather than guessing Normal.
      setMode(null)
    }
  }, [api, slot])

  useEffect(() => { void refresh() }, [refresh])
  // Re-read on open: YOLO can turn on or expire, and another surface can change this chat's mode.
  useEffect(() => { if (open) void refresh() }, [open, refresh])

  // The embed's control slot scrolls sideways, which clips anything absolutely placed in it, so
  // the menu is fixed to the viewport above the trigger. It closes on scroll or resize rather
  // than drift away from the trigger.
  useEffect(() => {
    if (!open) return
    const rect = trigger.current?.getBoundingClientRect()
    if (rect) setPlace({
      position: 'fixed',
      left: Math.max(8, Math.min(rect.left, window.innerWidth - MENU_WIDTH - 8)),
      bottom: window.innerHeight - rect.top + 6,
    })
    const away = (event: Event) => {
      if (!(event.target instanceof Node && root.current?.contains(event.target))) setOpen(false)
    }
    window.addEventListener('resize', away)
    window.addEventListener('scroll', away, true)
    return () => {
      window.removeEventListener('resize', away)
      window.removeEventListener('scroll', away, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const outside = (event: MouseEvent) => {
      if (!(event.target instanceof Node && root.current?.contains(event.target))) setOpen(false)
    }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])

  const close = (refocus: boolean) => {
    setOpen(false)
    setError('')
    if (refocus) trigger.current?.focus()
  }

  const pick = async (next: ApprovalMode) => {
    if (next === 'yolo') {
      if (mode === 'yolo') return
      close(false)
      navigate(YOLO_SETTINGS_PATH)
      return
    }
    if (next === mode) { close(false); onPicked?.(); return }
    setBusy(true)
    setError('')
    try {
      await writeMode(api, slot, next as SettableMode)
      setMode(next)
      close(false)
      onPicked?.()
    } catch (failure) {
      setError(describeModeFailure(failure))
    } finally {
      setBusy(false)
    }
  }

  const current = APPROVAL_MODES.find(item => item.mode === mode)
  const yolo = mode === 'yolo'
  return (
    <div ref={root} className="qz-approval" onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.stopPropagation()
      close(true)
    }}>
      <button ref={trigger} type="button" className="qz-approval-trigger" aria-haspopup="menu" aria-expanded={open}
        aria-label={`Approval mode: ${current?.label ?? 'unknown'}`} title="Approval mode"
        onClick={() => setOpen(value => !value)}>
        <span data-mode={TONE[mode ?? 'normal']}><Icon name={ICONS[mode ?? 'normal']} /></span>
        {current?.label ?? 'Approval mode'}
      </button>
      {open && <div className="qz-approval-list qz-panel-surface" role="menu" aria-label="Approval mode" style={place}>
        {APPROVAL_MODES.map(item => {
          const held = busy || (yolo && item.mode !== 'yolo')
          return <button key={item.mode} type="button" role="menuitemradio" className="qz-approval-option"
            aria-checked={item.mode === mode} disabled={held} onClick={() => void pick(item.mode)}>
            <span data-mode={TONE[item.mode]}><Icon name={ICONS[item.mode]} /></span>
            <span className="qz-approval-text">
              <strong>{item.label}</strong>
              <small>{item.mode === 'yolo' && !yolo ? `${item.description}. Turn it on in KiroCrew’s settings.` : item.description}</small>
            </span>
            {item.mode === mode && <Icon name="check" />}
          </button>
        })}
        {yolo && <p className="qz-approval-note" role="note">
          YOLO is on for every chat. Turn it off in KiroCrew to choose a mode for this one.
        </p>}
        {error && <p className="qz-approval-error" role="alert">{error}</p>}
      </div>}
    </div>
  )
}
