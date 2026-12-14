/** Icons, error feedback, and browser storage shared by the views. */
import { type ReactNode, useEffect, useRef, useState } from 'react'
import type { ApiFailure } from './companionApi'

const icons = {
  gem: <path d="M8 4h8l4.5 5L12 21 3.5 9 8 4Zm-4.5 5h17M8 4l1 5 3 12 3-12 1-5" />,
  chat: <path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  board: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16m6-16v16M6 8h.1M12 8h.1m6 0h.1" /></>,
  checklist: <path d="m3 6 2 2 3-4m3 3h10M3 13l2 2 3-4m3 3h10M3 20h5m3 0h10" />,
  settings: <><path d="M4 6h7m4 0h5M4 12h3m4 0h9M4 18h11m4 0h1" /><circle cx="13" cy="6" r="2" /><circle cx="9" cy="12" r="2" /><circle cx="17" cy="18" r="2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  note: <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8m-8 4h6" />,
  external: <path d="M13 5h6v6m0-6-9 9m8-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  refresh: <path d="M20 11a8 8 0 1 0-2.2 6.6M20 4v7h-7" />,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />,
  more: <><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 4H6a2 2 0 0 0-2 2v10" /></>,
  search: <><circle cx="10.5" cy="10.5" r="5.5" /><path d="m15 15 5 5" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  up: <path d="m6 14 6-6 6 6" />,
  down: <path d="m6 10 6 6 6-6" />,
  check: <path d="m5 12 4 4L19 6" />,
  edit: <path d="m14 6 4 4M4 20l4.7-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" />,
  minus: <path d="M5 12h14" />,
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  pin: <path d="m16 3 5 5-3 1-3 4v3l-2 2-3-3-5 5m5-5-4-4 2-2h3l4-3 1-3Z" />,
  shield: <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4" />,
  book: <path d="M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h14v-4M8 7h8" />,
  handshake: <path d="m11 17 2 2a1.4 1.4 0 0 0 2-2m-4-4 2.5 2.5a1.4 1.4 0 0 0 2-2L12 10l-2 2a1.4 1.4 0 0 1-2-2l3-3h3l5 5-4 4M3 11l4-4h4M3 11l6 6a1.4 1.4 0 0 0 2-2" />,
  rocket: <path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2m-1-4 4 4m-4-4c1-4 4-9 11-10-1 7-6 10-10 11m-3-5H4l2-3h4m4 4v3l-3 2v-4" />,
  chip: <path d="M5 5h14v14H5zm4 4h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3" />,
  spark: <path d="M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8L10 3Zm8 11 .8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14Z" />,
}

export type IconName = keyof typeof icons

/** The same "no folder yet" panel on every tab, with a line about what that tab needs it for. */
export function ConnectFolder({ children, onSettings }: { children: ReactNode; onSettings: () => void }) {
  return (
    <div className="qz-empty">
      <span className="qz-empty-icon"><Icon name="folder" /></span>
      <h2>Connect a Workspace</h2>
      <p>{children}</p>
      <button type="button" className="qz-button" data-variant="primary" onClick={onSettings}>Connect a Workspace</button>
    </div>
  )
}

export function Icon({ name }: { name: IconName }) {
  return <svg className="qz-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

export function ErrorLine({ failure }: { failure: ApiFailure | null }) {
  const node = useRef<HTMLDivElement>(null)
  // An error raised by a control far from the top of the view must not appear off-screen.
  useEffect(() => { if (failure) node.current?.scrollIntoView?.({ block: 'nearest' }) }, [failure])
  if (!failure) return null
  return (
    <div ref={node} role="alert" className="qz-notice qz-error" data-code={failure.code}>
      {failure.message}
    </div>
  )
}

/** A button that discloses a short list of secondary actions. Closes on Escape, outside click, or choosing one. */
export function Menu({ label, icon = 'more', children }: {
  label: string
  icon?: IconName
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: MouseEvent) => {
      if (!(event.target instanceof Node && root.current?.contains(event.target))) setOpen(false)
    }
    document.addEventListener('mousedown', outside)
    return () => document.removeEventListener('mousedown', outside)
  }, [open])
  return (
    <div ref={root} className="qz-menu" onKeyDown={event => {
      if (event.key !== 'Escape' || !open) return
      event.stopPropagation()
      setOpen(false)
      root.current?.querySelector<HTMLElement>('.qz-menu-trigger')?.focus()
    }}>
      <button type="button" className="qz-button qz-icon-button qz-menu-trigger" data-variant="quiet"
        aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <Icon name={icon} />
      </button>
      {open && <div className="qz-menu-list qz-panel-surface" role="group" aria-label={label}>
        {children(() => setOpen(false))}
      </div>}
    </div>
  )
}

/** True when focus moved into an in-page confirmation, which must not count as leaving an editor. */
export function inDialog(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('[role="alertdialog"]')
}

/**
 * Inline confirmation. Takes focus when it opens, cancels on Escape, and gives focus
 * back to the control that opened it, so keyboard and screen-reader users land on it.
 */
export function Dialog({ label, onCancel, className = 'qz-stack', children }: {
  label: string
  onCancel: () => void
  className?: string
  children: ReactNode
}) {
  const root = useRef<HTMLDialogElement>(null)
  const cancel = useRef(onCancel)
  cancel.current = onCancel
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const node = root.current
    // A real modal: the page behind is inert and the sheet sits above it, centered.
    // Where showModal is missing (old engines, jsdom), it still opens in place.
    if (node && !node.open) {
      try { node.showModal() } catch { node.setAttribute('open', '') }
    }
    node?.focus()
    return () => {
      try { if (node?.open) node.close() } catch { /* already closed */ }
      if (opener?.isConnected) opener.focus()
    }
  }, [])
  return (
    <dialog ref={root} role="alertdialog" aria-modal="true" aria-label={label} tabIndex={-1}
      className={`qz-dialog ${className.replace(/\bqz-notice\b/g, '').trim()}`}
      onCancel={event => {
        // Escape and other close requests go through onCancel, so the caller's state decides.
        event.preventDefault()
        cancel.current()
      }}
      onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        cancel.current()
      }}>
      {children}
    </dialog>
  )
}

/**
 * A loading placeholder. Short loads show nothing; after a moment, a few quiet bars in the shape of
 * the content take the place of a line of text. Screen readers hear the label either way.
 */
export function Loading({ label, rows = 3 }: { label: string; rows?: number }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setShown(true), LOADING_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [])
  return <div className="qz-loading" role="status">
    <span className="qz-visually-hidden">{label}</span>
    {shown && <div className="qz-skeleton" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className="qz-skeleton-bar" />)}
    </div>}
  </div>
}
const LOADING_DELAY_MS = 300

/** localStorage, or nothing where the browser refuses it. */
export function storage(): Storage | undefined {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

export function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden')
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return visible
}
