import { describe, expect, it } from 'vitest'
import { keepHistoryControl } from '../src/settingsHistory'

describe('keepHistoryControl', () => {
  it('defaults to on and enabled for companion folders', () => {
    expect(keepHistoryControl({ companion: true })).toEqual({ checked: true, disabled: false, reason: null })
  })
  it('reflects an explicit off', () => {
    expect(keepHistoryControl({ companion: true, keepHistory: false }).checked).toBe(false)
  })
  it('is disabled with a reason when the folder is not shown', () => {
    const c = keepHistoryControl({ companion: false, keepHistory: true })
    expect(c.disabled).toBe(true)
    expect(c.reason).toMatch(/only applies/)
  })
})
