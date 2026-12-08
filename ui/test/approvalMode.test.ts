import type { AppApi } from '@kirocrew/app-sdk'
import { describe, expect, it, vi } from 'vitest'
import {
  APPROVAL_MODES, approvalChoices, describeModeFailure, readApproval, readStatusFlags, shownMode, slotMode, writeMode,
} from '../src/approvalMode'

const KEY = 'quartizo-wabc-000001'
/** Shaped like the SDK's AppApiError: `status`, and the response body as text. */
const http = (status: number, body: unknown = {}) =>
  Object.assign(new Error(`API ${status}`), { status, body: typeof body === 'string' ? body : JSON.stringify(body) })

function apiWith(slots: unknown, status: unknown) {
  const get = vi.fn(async (path: string) => {
    const value = path === '/api/status' ? status : slots
    if (value instanceof Error) throw value
    return value
  })
  const post = vi.fn(async () => ({ ok: true }))
  return { api: { get, post } as unknown as AppApi, get, post }
}

describe('slotMode and shownMode', () => {
  it('reads either kind of trust, then reads', () => {
    expect(slotMode({ trust: true })).toBe('trust')
    expect(slotMode({ trust_scope: 'app:x' })).toBe('trust')
    expect(slotMode({ trust_scope: '', trust_reads: true })).toBe('trust_reads')
    expect(slotMode({})).toBe('normal')
    expect(slotMode(undefined)).toBe('normal')
  })

  it('shows YOLO only when the flag is known to be on', () => {
    expect(shownMode({ slot: 'trust_reads', yolo: true, blocked: [] })).toBe('yolo')
    expect(shownMode({ slot: 'trust_reads', yolo: false, blocked: [] })).toBe('trust_reads')
    expect(shownMode({ slot: 'trust_reads', yolo: null, blocked: [] })).toBe('trust_reads')
  })

  it('offers the four modes in KiroCrew’s order', () => {
    expect(APPROVAL_MODES.map(item => item.label)).toEqual(['Normal', 'Reads', 'Trust', 'YOLO'])
  })
})

describe('readApproval', () => {
  it('finds this Conversation’s row in the slot list', async () => {
    const { api } = apiWith([{ key: 'other', trust: true }, { key: KEY, trust_reads: true }], { yolo: false })
    await expect(readApproval(api, KEY)).resolves.toEqual({ slot: 'trust_reads', yolo: false, blocked: [] })
  })

  it('carries the YOLO flag and the policy-blocked modes', async () => {
    const { api } = apiWith([{ key: KEY }], { yolo: true, disabled_approval_modes: ['yolo', 7] })
    await expect(readApproval(api, KEY)).resolves.toEqual({ slot: 'normal', yolo: true, blocked: ['yolo'] })
  })

  it('keeps YOLO unknown when the status can’t be read, and still reads the Conversation', async () => {
    const { api } = apiWith([{ key: KEY, trust: true }], http(403, { code: 'app_permission_not_approved' }))
    await expect(readApproval(api, KEY)).resolves.toEqual({ slot: 'trust', yolo: null, blocked: [] })
  })

  it('throws when the Conversation is missing, so the picker never guesses Normal', async () => {
    const { api } = apiWith([{ key: 'other' }], { yolo: false })
    await expect(readApproval(api, KEY)).rejects.toThrow()
  })
})

describe('readStatusFlags', () => {
  it('accepts only a real boolean', async () => {
    await expect(readStatusFlags(apiWith([], { yolo: 'yes' }).api)).resolves.toEqual({ yolo: null, blocked: [] })
    await expect(readStatusFlags(apiWith([], { yolo: false }).api)).resolves.toEqual({ yolo: false, blocked: [] })
    await expect(readStatusFlags(apiWith([], http(500)).api)).resolves.toEqual({ yolo: null, blocked: [] })
  })
})

describe('writeMode', () => {
  it('sets the mode on this Conversation alone', async () => {
    const { api, post } = apiWith([], {})
    await writeMode(api, KEY, 'trust')
    expect(post).toHaveBeenCalledWith('/api/chat/mode', { mode: 'trust', slot: KEY }, expect.anything())
  })

  it('explains each refusal by its code, not just its status', () => {
    expect(describeModeFailure(http(403, { code: 'session_approval_not_granted' }))).toMatch(/approve its new permissions/)
    expect(describeModeFailure(http(403, { code: 'mode_disabled_by_policy' }))).toMatch(/policy/)
    expect(describeModeFailure(http(403, 'not json'))).toMatch(/Try again/)
    expect(describeModeFailure(http(404, { code: 'slot_not_found' }))).toMatch(/doesn’t let Quartizo/)
    expect(describeModeFailure(new Error('x'))).toMatch(/Try again/)
  })
})

describe('approvalChoices', () => {
  const view = (state: Parameters<typeof approvalChoices>[0], unsaved = false) => {
    const { rows, tabStop } = approvalChoices(state, unsaved)
    return { rows: rows.map(row => `${row.mode}${row.checked ? '*' : ''}${row.held ? '!' : ''}`), tabStop }
  }

  it('checks the mode in force and puts the Tab stop on it', () => {
    expect(view({ slot: 'trust', yolo: false, blocked: [] })).toEqual({ rows: ['normal', 'trust_reads', 'trust*', 'yolo'], tabStop: 2 })
  })

  it('holds the per-Conversation modes while YOLO is on, and keeps YOLO pickable', () => {
    expect(view({ slot: 'normal', yolo: true, blocked: [] })).toEqual({ rows: ['normal!', 'trust_reads!', 'trust!', 'yolo*'], tabStop: 3 })
  })

  it('holds turning YOLO on while notes are unsaved, and says why', () => {
    const { rows } = approvalChoices({ slot: 'normal', yolo: false, blocked: [] }, true)
    expect(rows.at(-1)).toMatchObject({ mode: 'yolo', held: true, description: expect.stringMatching(/^Save your notes first/) })
    // YOLO already on is not left by picking it, so unsaved notes don't hold it.
    expect(approvalChoices({ slot: 'normal', yolo: true, blocked: [] }, true).rows.at(-1)?.held).toBe(false)
  })

  it('hides a policy-blocked mode unless it is in force, where it stays held', () => {
    expect(view({ slot: 'normal', yolo: false, blocked: ['yolo'] }).rows).toEqual(['normal*', 'trust_reads', 'trust'])
    expect(view({ slot: 'normal', yolo: true, blocked: ['yolo'] })).toEqual({ rows: ['normal!', 'trust_reads!', 'trust!', 'yolo*!'], tabStop: -1 })
  })

  it('puts the Tab stop on the first pickable mode when the mode is unknown', () => {
    expect(view(null)).toEqual({ rows: ['normal', 'trust_reads', 'trust', 'yolo'], tabStop: 0 })
  })
})
