import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../src/quartizo.css', import.meta.url), 'utf8')

/** Every top-level rule as [selectors, body], comments removed. */
function rules(text: string): [string[], string][] {
  const out: [string[], string][] = []
  for (const match of text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    out.push([match[1].split(',').map(s => s.trim()).filter(Boolean), match[2]])
  }
  return out
}

describe('destructive buttons', () => {
  const red = rules(css).filter(([, body]) => /color:\s*var\(--qz-danger\)/.test(body))
  const selectors = red.flatMap(([sel]) => sel).filter(s => s.includes('.qz-destructive'))

  it('are red wherever they sit, dialogs included', () => {
    // #2 moved confirmations into <dialog class="qz-dialog"> without qz-notice, and the
    // container-scoped rules stopped matching Delete note, Replace draft and Remove ticket.
    expect(selectors).toContain('.qz-app .qz-destructive:not(:disabled)')
  })

  it('stay red on hover, over the quiet variant', () => {
    expect(selectors).toContain('.qz-app .qz-destructive:not(:disabled):hover')
    const quietHover = css.indexOf('.qz-button[data-variant="quiet"]:not(:disabled):hover')
    const ours = css.indexOf('.qz-app .qz-destructive:not(:disabled):hover')
    expect(quietHover).toBeGreaterThan(-1)
    expect(ours).toBeGreaterThan(quietHover) // same specificity, so the later rule wins
  })
})
