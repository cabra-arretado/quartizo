import type { AppApi } from '@kirocrew/app-sdk'
import { describe, expect, it, vi } from 'vitest'
import {
  describeModelFailure, modelChoices, modelLabel, normalizePin, parseModels, readModels, readModelState, slotModel, writeModel,
} from '../src/chatModel'

const KEY = 'quartizo-wabc-000001'
/** Shaped like the SDK's AppApiError: `status`, and the response body as text. */
const http = (status: number, body: unknown = {}) =>
  Object.assign(new Error(`API ${status}`), { status, body: typeof body === 'string' ? body : JSON.stringify(body) })

const LIST = { models: [
  { name: 'auto', description: 'Picks per task' },
  { name: 'fast-1', description: 'Quick', rate: 0.1 },
  { name: 'deep-2', description: 'Careful', rate: 2.5 },
] }

describe('chat model state', () => {
  it('reads Auto in either spelling as no pin', () => {
    expect(normalizePin('')).toBe('')
    expect(normalizePin('auto')).toBe('')
    expect(normalizePin(' AUTO ')).toBe('')
    expect(normalizePin('deep-2')).toBe('deep-2')
    expect(normalizePin(42)).toBe('')
  })

  it('reads a slot row, keeping withheld unknown unless it is a boolean', () => {
    expect(slotModel({ model: 'deep-2', served_model: 'deep-2', model_withheld: false }))
      .toEqual({ pin: 'deep-2', served: 'deep-2', withheld: false })
    expect(slotModel({ model: 'auto', served_model: 'fast-1' })).toEqual({ pin: '', served: 'fast-1', withheld: null })
  })

  it('reads its own Conversation and throws when it is not listed', async () => {
    const get = vi.fn(async () => [{ key: 'other', model: 'x' }, { key: KEY, model: 'deep-2' }])
    const api = { get } as unknown as AppApi
    expect((await readModelState(api, KEY)).pin).toBe('deep-2')
    await expect(readModelState(api, 'missing')).rejects.toThrow()
  })

  it('parses the model list, dropping blanks and repeats and never guessing a cost', () => {
    expect(parseModels([
      { name: 'auto', description: 'A', rateMultiplier: 1 },
      { name: 'fast-1', rateMultiplier: 0.1 },
      { name: 'fast-1', description: 'again' },
      { name: '' }, null, 'x',
      { name: 'odd', rateMultiplier: Number.NaN },
    ])).toEqual([
      { name: 'auto', description: 'A', rate: 1 },
      { name: 'fast-1', description: '', rate: 0.1 },
      { name: 'odd', description: '' },
    ])
    expect(parseModels({ models: [{ name: 'm' }] })).toEqual([{ name: 'm', description: '' }])
    expect(parseModels(null)).toEqual([])
  })

  it('tells a missing permission from a list that is not ready', async () => {
    const failing = (error: Error) => ({ get: vi.fn(async () => { throw error }) }) as unknown as AppApi
    expect(await readModels(failing(http(403)))).toEqual({ failure: 'permission' })
    expect(await readModels(failing(http(503, { code: 'model_list_unavailable' })))).toEqual({ failure: 'unavailable' })
    expect(await readModels({ get: vi.fn(async () => [{ name: 'auto' }]) } as unknown as AppApi))
      .toEqual({ models: [{ name: 'auto', description: '' }] })
  })

  it('posts the pin to the Conversation, with Auto as an empty pin', async () => {
    const post = vi.fn(async () => ({ ok: true }))
    const api = { post } as unknown as AppApi
    await writeModel(api, 'a b/c', '')
    expect(post).toHaveBeenCalledWith('/api/chat/slots/a%20b%2Fc/model', { model: '' }, expect.anything())
  })

  it('names each refusal', () => {
    expect(describeModelFailure(http(409, { code: 'turn_in_flight' }))).toMatch(/still replying/)
    expect(describeModelFailure(http(404, { code: 'slot_not_found' }))).toMatch(/doesn’t let Quartizo/)
    expect(describeModelFailure(http(400, { error: 'not on this plan' }))).toBe('KiroCrew can’t use that model: not on this plan')
    expect(describeModelFailure(http(400, 'not json'))).toBe('KiroCrew can’t use that model.')
    expect(describeModelFailure(new Error('offline'))).toMatch(/Try again/)
  })
})

describe('modelChoices', () => {
  it('puts Auto first with KiroCrew’s description and the model it runs on, then each model with its cost', () => {
    const { rows, tabStop } = modelChoices({ pin: '', served: 'fast-1', withheld: null }, LIST, false)
    expect(rows.map(row => [row.id, row.label, row.checked, row.held])).toEqual([
      ['auto', 'Auto', true, false], ['fast-1', 'fast-1', false, false], ['deep-2', 'deep-2', false, false],
    ])
    expect(rows[0].description).toBe('Picks per task. Now: fast-1')
    expect(rows[1].description).toBe('Quick · 0.1× credits')
    expect(rows[2].description).toBe('Careful · 2.5× credits')
    expect(tabStop).toBe(0)
  })

  it('keeps a pin KiroCrew no longer lists, checked, and says when the account can’t run it', () => {
    const gone = modelChoices({ pin: 'old-0', served: '', withheld: null }, LIST, false)
    expect(gone.rows.at(-1)).toMatchObject({ id: 'old-0', checked: true })
    expect(gone.rows.at(-1)?.description).toMatch(/doesn’t list it/)
    expect(gone.tabStop).toBe(gone.rows.length - 1)
    const withheld = modelChoices({ pin: 'deep-2', served: 'fast-1', withheld: true }, LIST, false)
    expect(withheld.rows.find(row => row.id === 'deep-2')?.description).toMatch(/can’t run this model/)
    expect(withheld.rows[0].description).not.toMatch(/Now:/)
  })

  it('offers Auto and the current pin when the list can’t be read', () => {
    const { rows } = modelChoices({ pin: 'deep-2', served: '', withheld: false }, { failure: 'permission' }, false)
    expect(rows.map(row => row.id)).toEqual(['auto', 'deep-2'])
  })

  it('holds every row while a reply runs, leaving no Tab stop', () => {
    const { rows, tabStop } = modelChoices({ pin: '', served: '', withheld: null }, LIST, true)
    expect(rows.every(row => row.held)).toBe(true)
    expect(tabStop).toBe(-1)
  })

  it('checks nothing while the Conversation’s model is unknown', () => {
    const { rows, tabStop } = modelChoices(null, LIST, null)
    expect(rows.some(row => row.checked)).toBe(false)
    expect(tabStop).toBe(0)
    expect(modelLabel(null)).toBe('Model')
    expect(modelLabel({ pin: '', served: 'x', withheld: null })).toBe('Auto')
    expect(modelLabel({ pin: 'deep-2', served: '', withheld: null })).toBe('deep-2')
  })
})
