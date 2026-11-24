import type { AppApi } from '@kirocrew/app-sdk'
import { describe, expect, it, vi } from 'vitest'
import {
  absoluteNotePath, conversationView, deliver, type Delivery, DeliveryError, describeFailure,
  readStatus, SUGGESTIONS, withSuggestion,
} from '../src/chatView'
import type { StoredConversation } from '../src/chatSession'

const workspace = { uid: 'a'.repeat(32), name: 'Work', path: '/notes', columns: [] }
const KEY = `quartizo-w${workspace.uid}-abc-000001`
const http = (status: number, detail = 'x') => Object.assign(new Error(detail), { status })

function setup(fail: { create?: unknown; check?: unknown; context?: unknown; send?: unknown } = {}) {
  const calls: string[] = []
  const answer = async (step: keyof typeof fail, value: unknown) => {
    calls.push(step)
    if (fail[step]) throw fail[step]
    return value
  }
  const api = {
    get: vi.fn(() => answer('check', { key: KEY, messages: [] })),
    post: vi.fn((path: string, _body?: unknown) => path.endsWith('/slots') ? answer('create', { key: KEY })
      : path.endsWith('/context') ? answer('context', { ok: true, queued: 1 }) : answer('send', { ok: true })),
  }
  const saved: StoredConversation[] = []
  const run = (stored: StoredConversation | undefined, extra: Partial<Delivery> = {}) => deliver(api as unknown as AppApi, {
    workspace, stored, message: 'hi', onConversation: value => saved.push(value), ...extra,
  })
  return { api, calls, fail, saved, run }
}

describe('deliver', () => {
  it('saves a new conversation before sending and its context after', async () => {
    const t = setup()
    await t.run(undefined)
    expect(t.calls).toEqual(['create', 'check', 'context', 'send'])
    expect(t.saved.map(c => !!c.context)).toEqual([false, true])
    expect(new Set(t.saved.map(c => c.key)).size).toBe(1)
  })

  it('reuses the saved conversation when the first send failed', async () => {
    const t = setup({ send: http(500) })
    await expect(t.run(undefined)).rejects.toBeInstanceOf(DeliveryError)
    t.fail.send = undefined
    t.calls.length = 0
    await t.run(t.saved[0])
    expect(t.calls).toEqual(['check', 'context', 'send'])
  })

  it.each([['check', http(404)], ['context', http(400)], ['send', new TypeError('offline')], ['send', http(400)], ['send', http(502)]] as const)(
    'queues context again after %s fails with %s', async (step, error) => {
      const t = setup({ [step]: error })
      await expect(t.run(undefined)).rejects.toThrow()
      t.fail[step] = undefined
      t.calls.length = 0
      await t.run(t.saved[0])
      expect(t.calls).toEqual(['check', 'context', 'send'])
    })

  it('never sends when the context was refused', async () => {
    const t = setup({ context: http(400) })
    await expect(t.run(undefined)).rejects.toMatchObject({ step: 'context' })
    expect(t.calls).not.toContain('send')
  })
})

describe('failures', () => {
  it('warns that an unconfirmed message may have arrived', () => {
    expect(describeFailure(new DeliveryError('send', new TypeError('offline'))).uncertain).toBe(true)
    expect(describeFailure(new DeliveryError('send', http(409))).uncertain).toBe(false)
    expect(describeFailure(new DeliveryError('context', new TypeError('offline'))).uncertain).toBe(false)
  })

  it('does not treat a missing route on create as a deleted conversation', () => {
    expect(describeFailure(new DeliveryError('create', http(404))).kind).not.toBe('not_found')
    expect(describeFailure(new DeliveryError('check', http(404))).kind).toBe('not_found')
  })
})

describe('conversationView', () => {
  const stored = { key: KEY, path: '/notes', context: 'abc' }
  const status = { key: KEY, running: false, hasMessages: false, error: null }
  it('chooses a start screen, check or transcript', () => {
    expect(conversationView(undefined, workspace, null)).toBe('start')
    expect(conversationView({ ...stored, key: '' }, workspace, null)).toBe('start')
    expect(conversationView({ ...stored, path: '/moved' }, workspace, status)).toBe('start')
    expect(conversationView(stored, workspace, null)).toBe('checking')
    expect(conversationView(stored, workspace, { ...status, key: 'other' })).toBe('checking')
    expect(conversationView(stored, workspace, status)).toBe('embed')
    expect(conversationView({ ...stored, context: '' }, workspace, status)).toBe('start')
    expect(conversationView({ ...stored, context: '' }, workspace, { ...status, hasMessages: true })).toBe('embed')
  })
})

it('reads messages and turn state', async () => {
  const read = (row: unknown) => readStatus({ get: async () => row } as unknown as AppApi, 'k')
  expect(await read({ running: true, messages: [{}] })).toMatchObject({ running: true, hasMessages: true })
  expect(await read({ messages: [], has_more: true })).toMatchObject({ running: false, hasMessages: true })
  expect(await read({ messages: [] })).toMatchObject({ hasMessages: false })
})

it('fills suggestions without losing typed text', () => {
  const [first, second] = SUGGESTIONS
  expect(withSuggestion(' ', first)).toBe(first)
  expect(withSuggestion(first, second)).toBe(second)
  expect(withSuggestion('mine', second)).toBe(`mine\n\n${second}`)
})

it('joins note paths', () => {
  expect(absoluteNotePath('/notes/', 'a/b.md')).toBe('/notes/a/b.md')
  expect(absoluteNotePath('/', 'a.md')).toBe('/a.md')
})
