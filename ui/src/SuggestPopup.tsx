/** The listbox under the caret for wikilink, tag and insert suggestions (ARIA combobox pattern). */
import { useLayoutEffect, useRef } from 'react'

export interface SuggestOption {
  key: string
  label: string
  detail?: string
}

export interface SuggestPopupProps {
  id: string
  label: string
  options: readonly SuggestOption[]
  active: number
  /** Viewport coordinates of the caret line's bottom-left. */
  anchor: { left: number; top: number; bottom: number }
  optionId: (index: number) => string
  onPick: (index: number) => void
  onHover: (index: number) => void
}

export default function SuggestPopup({ id, label, options, active, anchor, optionId, onPick, onHover }: SuggestPopupProps) {
  const list = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    const node = list.current
    if (!node) return
    node.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' })
    // Keep the popup on screen: flip above the caret near the bottom, and clamp sideways.
    const box = node.getBoundingClientRect()
    const width = document.documentElement.clientWidth || window.innerWidth
    const height = document.documentElement.clientHeight || window.innerHeight
    const left = Math.max(8, Math.min(anchor.left, width - box.width - 8))
    const below = anchor.bottom + 4
    const top = below + box.height > height - 8 && anchor.top - box.height - 4 > 8 ? anchor.top - box.height - 4 : below
    node.style.left = `${left}px`
    node.style.top = `${top}px`
  }, [active, anchor, options])
  return <ul ref={list} id={id} role="listbox" aria-label={label} className="qz-suggest qz-panel-surface"
    style={{ left: anchor.left, top: anchor.bottom + 4 }}>
    {options.map((option, index) => <li key={option.key} id={optionId(index)} role="option" aria-selected={index === active}
      className="qz-suggest-option" onMouseDown={event => event.preventDefault()} onMouseMove={() => { if (index !== active) onHover(index) }}
      onClick={() => onPick(index)}>
      <span className="qz-suggest-label">{option.label}</span>
      {option.detail && <span className="qz-suggest-detail qz-muted">{option.detail}</span>}
    </li>)}
  </ul>
}
