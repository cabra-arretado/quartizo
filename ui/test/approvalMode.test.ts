import type { AppApi } from '@kirocrew/app-sdk'
import { describe, expect, it, vi } from 'vitest'
import { APPROVAL_MODES, describeModeFailure, readMode, readYolo, slotMode, writeMode } from '../src/approvalMode'

const KEY = 'quartizo-wabc-000001'
const http = (status: number) => Object.assign(new Error(`API ${status}`), { status })

function apiWith(slots: unknown, status: unknown) {
  const get = vi.fn(async (path: string) => {
    const value = path === '/api/status' ? status : slots
    if (value instanceof Error) throw value
    return value
  })
  const post = vi.fn(async () => ({ ok: true }))
  return { api: { get, post } as unknown as AppApi, get, post }
}

describe('slotMode', () => {
  it('reads YOLO first, then either kind of trust, then reads', () => {
    expect(slotMode(true, { trust_reads: true })).toBe('yolo')
    expect(slotMode(false, { trust: true })).toBe('trust')
    expect(slotMode(false, { trust_scope: 'app:x' })).toBe('trust')
    expect(slotMode(false, { trust_scope: '', trust_reads: true })).toBe('trust_reads')
    expect(slotMode(false, {})).toBe('normal')
    expect(slotMode(false, undefined)).toBe('normal')
  })

  it('offers the four modes in KiroCrew’s order', () => {
    expect(APPROVAL_MODES.map(item => item.label)).toEqual(['Normal', 'Reads', 'Trust', 'YOLO'])
  })
})

describe('readMode', () => {
  it('finds this Conversation’s row in the slot list', async () => {
    const { api } = apiWith([{ key: 'other', trust: true }, { key: KEY, trust_reads: true }], { yolo: false })
    await expect(readMode(api, KEY)).resolves.toBe('trust_reads')
  })

  it('reports YOLO when the app-wide flag is on', async () => {
    const { api } = apiWith([{ key: KEY }], { yolo: true })
    await expect(readMode(api, KEY)).resolves.toBe('yolo')
  })

  it('treats an unreadable status as not YOLO and still reads the slot', async () => {
    const { api } = apiWith([{ key: KEY, trust: true }], http(403))
    await expect(readMode(api, KEY)).resolves.toBe('trust')
  })

  it('throws when the slot is missing, so the picker never guesses Normal', async () => {
    const { api } = apiWith([{ key: 'other' }], { yolo: false })
    await expect(readMode(api, KEY)).rejects.toThrow()
  })
})

describe('readYolo', () => {
  it('accepts only a real boolean', async () => {
    await expect(readYolo(apiWith([], { yolo: 'yes' }).api)).resolves.toBeNull()
    await expect(readYolo(apiWith([], { yolo: false }).api)).resolves.toBe(false)
    await expect(readYolo(apiWith([], http(500)).api)).resolves.toBeNull()
  })
})

describe('writeMode', () => {
  it('sets the mode on this slot alone', async () => {
    const { api, post } = apiWith([], {})
    await writeMode(api, KEY, 'trust')
    expect(post).toHaveBeenCalledWith('/api/chat/mode', { mode: 'trust', slot: KEY }, expect.anything())
  })

  it('explains policy and ownership refusals', () => {
    expect(describeModeFailure(http(403))).toMatch(/policy/)
    expect(describeModeFailure(http(404))).toMatch(/doesn’t let Quartizo/)
    expect(describeModeFailure(new Error('x'))).toMatch(/Try again/)
  })
})
