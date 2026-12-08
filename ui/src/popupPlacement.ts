import { type RefObject, useLayoutEffect } from 'react'

const GAP = 6
const EDGE = 8

interface Area { left: number; top: number; right: number; bottom: number }

/** Styles that make an element the containing block of its `position: fixed` descendants. */
function containsFixed(style: CSSStyleDeclaration): boolean {
  return style.containerType !== 'normal' || /layout|paint|strict|content/.test(style.contain)
    || style.transform !== 'none' || style.filter !== 'none' || style.perspective !== 'none'
    || (style.backdropFilter ?? 'none') !== 'none' || /transform|filter|perspective/.test(style.willChange)
}

/**
 * Where a fixed popup can be seen. When a contained ancestor (Quartizo's container query root) is
 * its containing block, every clipping ancestor from there up (KiroCrew's scrolling `<main>`)
 * still cuts it off, so the area is the window narrowed by each of those. Clipping boxes below
 * the containing block (the embed's sideways-scrolling control slot) do not apply.
 */
export function visibleArea(popup: HTMLElement): Area {
  const area = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }
  let contained = false
  for (let node = popup.parentElement; node && node !== document.body; node = node.parentElement) {
    const style = getComputedStyle(node)
    contained ||= containsFixed(style)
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
 * Places a `position: fixed` popup next to its anchor: above it, or below when there is no room,
 * kept inside the visible area and sized to fit it (so a short pane scrolls the popup instead of
 * cutting it off). A contained ancestor can be the containing block, so the popup is placed at
 * 0,0, measured, and moved by whatever offset that adds.
 */
function place(anchor: HTMLElement, popup: HTMLElement) {
  const area = visibleArea(popup)
  popup.style.maxWidth = `${Math.max(0, area.right - area.left - 2 * EDGE)}px`
  popup.style.maxHeight = `${Math.max(0, area.bottom - area.top - 2 * EDGE)}px`
  popup.style.left = '0px'
  popup.style.top = '0px'
  const button = anchor.getBoundingClientRect()
  const origin = popup.getBoundingClientRect()
  const left = Math.max(area.left + EDGE, Math.min(button.left, area.right - origin.width - EDGE))
  const above = button.top - GAP - origin.height
  const top = above >= area.top + EDGE ? above : Math.min(button.bottom + GAP, area.bottom - origin.height - EDGE)
  popup.style.left = `${left - origin.left}px`
  popup.style.top = `${Math.max(area.top + EDGE, top) - origin.top}px`
}

/**
 * Keeps an open popup placed against its anchor. It re-places when the popup's own size changes
 * (new text in it) and, once a frame, when the anchor moves or the window resizes: scrolling, a
 * composer that grows, or notices appearing above it all move the anchor without any event here.
 */
export function usePopupPlacement(open: boolean, anchor: RefObject<HTMLElement | null>, popup: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const target = anchor.current
    const menu = popup.current
    if (!open || !target || !menu) return
    let last = ''
    const update = () => {
      const box = target.getBoundingClientRect()
      const key = `${box.left},${box.top},${box.width},${box.height},${window.innerWidth},${window.innerHeight}`
      if (key === last) return
      last = key
      place(target, menu)
    }
    place(target, menu)
    const sized = new ResizeObserver(() => { last = ''; update() })
    sized.observe(menu)
    let frame = 0
    const watch = () => {
      update()
      frame = requestAnimationFrame(watch)
    }
    frame = requestAnimationFrame(watch)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
    }
  }, [open, anchor, popup])
}
