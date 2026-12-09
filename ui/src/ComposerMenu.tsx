import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { usePopupPlacement } from './popupPlacement'
import { Icon } from './ui'

/** One choice in a composer menu. */
export interface MenuRow {
  /** Unique within the menu; handed back to `onPick`. */
  id: string
  label: string
  description: string
  /** The choice in force. */
  checked: boolean
  /** Shown but not pickable. */
  held: boolean
  icon?: ReactNode
}

/**
 * What a pick did. `picked`: the choice is in force, so the menu closes and focus goes back to the
 * composer (if the menu is still open: a save that lands after Escape leaves focus alone). `close`:
 * the menu closes and focus is left to whatever the pick did (it may have left the page). `stay`:
 * the menu stays open, for example to show an error.
 */
export type PickResult = 'picked' | 'close' | 'stay'

/**
 * A menu button over a menu of radio items, drawn in the embed's composer row. Arrow keys, Home and
 * End move between the choices without picking (a pick may be a save), Enter or Space picks, Escape
 * closes and returns to the button, Tab or a click elsewhere closes, and a pick hands focus back to
 * the composer. The popup is `position: fixed` and follows the button, because the embed's control
 * slot scrolls sideways and would clip it.
 *
 * It owns only open/close, focus and placement; what the choices are and what a pick does belong
 * to the caller.
 */
export default function ComposerMenu({
  name, className, triggerLabel, trigger, active, rows, tabStop, busy, notes, error, onOpenChange, onPick, onPicked,
}: {
  /** The menu's accessible name and the button's tooltip, e.g. "Approval mode". */
  name: string
  /** Extra class on the root, for the caller's own styles. */
  className?: string
  /** The button's accessible name, naming the current choice. */
  triggerLabel: string
  /** The button's content. */
  trigger: ReactNode
  /** The pane is on screen. A pane that leaves the screen takes its menu with it. */
  active: boolean
  rows: readonly MenuRow[]
  /** The row that takes Tab focus, or -1 when none can be picked. */
  tabStop: number
  /** A pick is in flight: clicks are ignored, but nothing is disabled, so focus stays put. */
  busy: boolean
  /** Shown under the choices. */
  notes?: ReactNode
  /** Shown under the notes as an alert. */
  error: string
  /** Called on every open and close: callers re-read on open and clear their error. */
  onOpenChange?: (open: boolean) => void
  onPick: (id: string) => PickResult | Promise<PickResult>
  /** Gives focus back to the composer after a pick, so Enter sends instead of reopening the menu. */
  onPicked?: () => void
}) {
  const popupId = useId()
  const [open, setOpenState] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  const openRef = useRef(false)
  const changed = useRef(onOpenChange)
  changed.current = onOpenChange

  const setOpen = (next: boolean) => {
    if (openRef.current === next) return
    openRef.current = next
    setOpenState(next)
    changed.current?.(next)
  }
  const close = () => setOpen(false)

  useEffect(() => { if (!active) close() }, [active])
  useEffect(() => () => { openRef.current = false }, [])

  usePopupPlacement(open, button, popup)

  useEffect(() => {
    if (!open) return
    const outside = (event: MouseEvent) => {
      if (!(event.target instanceof Node && root.current?.contains(event.target))) close()
    }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])

  // Escape is heard on the document: a re-read can hold the focused choice, which drops focus to
  // the page, and the menu must still close from the keyboard.
  useEffect(() => {
    if (!open) return
    const escape = (event: globalThis.KeyboardEvent) => {
      // Only an Escape meant for this menu: from inside it, or from the page itself after a held
      // choice dropped focus. Escape in a dialog or field elsewhere is left to that control, and
      // one from the page still reaches KiroCrew's own listeners.
      const target = event.target
      const inside = target instanceof Node && !!root.current?.contains(target)
      if (event.key !== 'Escape' || !(inside || target === document.body)) return
      if (inside) event.stopPropagation()
      close()
      button.current?.focus()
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

  const pick = async (id: string) => {
    const result = await onPick(id)
    if (result === 'close') close()
    else if (result === 'picked' && openRef.current) {
      close()
      onPicked?.()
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

  return (
    <div ref={root} className={className ? `qz-picker ${className}` : 'qz-picker'}
      onBlur={event => {
        // Tabbing away closes it. Focus going nowhere (a click on a note or a held choice) does not.
        if (open && event.relatedTarget instanceof Node && !root.current?.contains(event.relatedTarget)) close()
      }}>
      <button ref={button} type="button" className="qz-picker-trigger" aria-haspopup="menu" aria-expanded={open}
        aria-controls={open ? popupId : undefined} aria-label={triggerLabel} title={name}
        onClick={() => setOpen(!openRef.current)}>
        {trigger}
      </button>
      {open && <div ref={popup} id={popupId} className="qz-picker-list qz-panel-surface">
        <div role="menu" aria-label={name} aria-busy={busy} className="qz-picker-choices" onKeyDown={onMenuKey}>
          {rows.map((row, index) => {
            const described = `${popupId}-${index}`
            // Held choices are disabled. A pick in flight only ignores clicks: disabling the focused
            // choice would drop focus to the page, and Escape with it.
            return <button key={row.id} type="button" role="menuitemradio" className="qz-picker-option"
              aria-checked={row.checked} aria-label={row.label} aria-describedby={described} disabled={row.held}
              tabIndex={index === tabStop ? 0 : -1}
              onClick={() => { if (!busy) void pick(row.id) }}>
              {row.icon}
              <span className="qz-picker-text">
                <strong>{row.label}</strong>
                <small id={described}>{row.description}</small>
              </span>
              {row.checked && <Icon name="check" />}
            </button>
          })}
        </div>
        {notes}
        {error && <p className="qz-picker-error" role="alert">{error}</p>}
      </div>}
    </div>
  )
}
