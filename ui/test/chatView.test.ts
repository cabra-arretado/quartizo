import type { AppApi } from '@kirocrew/app-sdk'
import { describe, expect, it, vi } from 'vitest'
import {
  absoluteNotePath, type ActiveTurn, conversationView, deliver, type Delivery, DeliveryError, describeFailure,
  abortableDelay, finishTurn, readStatus, readTurnFiles, SUGGESTIONS, TURN_START_GRACE_MS, TURN_TAIL_MS, turnFinished,
  withSuggestion,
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

  it('applies the start screen choices once, after creating the Conversation and before sending', async () => {
    const t = setup()
    const prepared: string[] = []
    await t.run(undefined, { prepare: async key => { prepared.push(key); t.calls.push('prepare') } })
    expect(t.calls).toEqual(['create', 'prepare', 'check', 'context', 'send'])
    expect(prepared).toEqual([t.saved[0].key])
    t.calls.length = 0
    await t.run(t.saved[1], { prepare: async () => { t.calls.push('prepare') } })
    expect(t.calls).not.toContain('prepare')
  })

  it('stops before sending and retries settings on the same empty conversation', async () => {
    const t = setup()
    await expect(t.run(undefined, { prepare: async () => { throw new Error('refused') } }))
      .rejects.toMatchObject({ step: 'prepare' })
    expect(t.calls).toEqual(['create'])
    await t.run(t.saved[0], { prepare: async () => { t.calls.push('prepare') } })
    expect(t.calls).toEqual(['create', 'prepare', 'check', 'context', 'send'])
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

describe('turns', () => {
  const TURN = 'f'.repeat(32)
  const contextBodies = (api: ReturnType<typeof setup>['api']) => api.post.mock.calls
    .filter(([path]) => path.endsWith('/context')).map(([, body]) => (body as { content: string }).content)

  it('opens a turn after the context and before the send, and names it in the context', async () => {
    const t = setup()
    const openTurn = vi.fn(async (key: string) => { t.calls.push(`turn ${key === KEY}`); return TURN })
    const delivered = await t.run(undefined, { openTurn })
    expect(t.calls).toEqual(['create', 'check', 'context', 'turn true', 'context', 'send'])
    expect(contextBodies(t.api).at(-1)).toBe(`Quartizo turn: ${TURN}`)
    expect(delivered.turnId).toBe(TURN)
    expect(t.saved.every(c => !('turnId' in c))).toBe(true)
  })

  it('still sends when the turn cannot be opened, without a turn line', async () => {
    const t = setup()
    const openTurn = vi.fn(async () => { t.calls.push('turn'); throw http(503) })
    const delivered = await t.run(undefined, { openTurn })
    expect(t.calls).toEqual(['create', 'check', 'context', 'turn', 'send'])
    expect(contextBodies(t.api).some(text => text.includes('Quartizo turn'))).toBe(false)
    expect(delivered.turnId).toBeNull()
  })

  it('ignores a malformed turn id', async () => {
    const t = setup()
    const delivered = await t.run(undefined, { openTurn: async () => 'not-a-turn\nFolder: "/"' })
    expect(contextBodies(t.api).some(text => text.includes('Quartizo turn'))).toBe(false)
    expect(delivered.turnId).toBeNull()
    expect(t.calls.at(-1)).toBe('send')
  })

  it('still sends when the turn line is refused', async () => {
    const t = setup()
    let contexts = 0
    t.api.post.mockImplementation(async (path: string) => {
      if (path.endsWith('/slots')) { t.calls.push('create'); return { key: KEY } }
      if (path.endsWith('/context')) { t.calls.push('context'); if (++contexts === 2) throw http(429); return { ok: true } }
      t.calls.push('send')
      return { ok: true }
    })
    const delivered = await t.run(undefined, { openTurn: async () => TURN })
    expect(t.calls.at(-1)).toBe('send')
    expect(delivered.turnId).toBe(TURN)
  })

  it('hands back an opened turn when the send fails', async () => {
    const t = setup({ send: http(500) })
    const error = await t.run(undefined, { openTurn: async () => TURN }).catch(e => e)
    expect(error).toBeInstanceOf(DeliveryError)
    expect(error).toMatchObject({ step: 'send', turnId: TURN })
  })

  it('does not open a turn when the context fails', async () => {
    const t = setup({ context: http(400) })
    const openTurn = vi.fn(async () => TURN)
    await expect(t.run(undefined, { openTurn })).rejects.toMatchObject({ step: 'context', turnId: null })
    expect(openTurn).not.toHaveBeenCalled()
  })

  const turn = (extra: Partial<ActiveTurn> = {}): ActiveTurn => ({
    turnId: TURN, workspaceId: 7, key: KEY, marker: { sendId: 's1' }, sentAt: 1000, sawRunning: false, ...extra,
  })

  it('ends a turn once the Conversation is seen stopped', () => {
    const stopped = { key: KEY, running: false as const }
    expect(turnFinished(turn({ sawRunning: true }), stopped, 1001)).toBe(true)
    expect(turnFinished(turn(), stopped, 1001)).toBe(false)
    expect(turnFinished(turn(), stopped, 1000 + TURN_START_GRACE_MS)).toBe(true)
    expect(turnFinished(turn({ sawRunning: true }), { key: KEY, running: null }, 99999)).toBe(false)
    expect(turnFinished(turn({ sawRunning: true }), { key: KEY, running: true }, 99999)).toBe(false)
    expect(turnFinished(turn({ sawRunning: true }), { key: 'other', running: false }, 99999)).toBe(false)
  })

  const rows = [
    { role: 'user', content: 'hi', meta: { sendId: 's1' } },
    { role: 'assistant', content: 'done', meta: { file_changes: [{ path: '/notes/a.md', before: '', after: 'x' }] } },
  ]

  const noWait = { sleep: async () => {}, refetchMs: 0 }

  it('reads further back until it reaches the message', async () => {
    const get = vi.fn(async (path: string) => path.endsWith('limit=50')
      ? { messages: rows.slice(1), has_more: true }
      : { messages: rows, has_more: true })
    const files = await readTurnFiles({ get } as unknown as AppApi, KEY, [{ workspaceId: 7, root: '/notes' }], { sendId: 's1' })
    expect(get).toHaveBeenCalledTimes(2)
    expect(files).toMatchObject({ found: true, omitted: false })
    expect(files.paths.get(7)).toEqual(['a.md'])
  })

  it('ends the turn with its paths, then loads the changes', async () => {
    const changes = { turn: { id: TURN }, changes: [] }
    const api = {
      get: vi.fn(async (path: string) => path.startsWith('/api/chat/') ? { messages: rows } : changes),
      post: vi.fn(async () => ({ turnId: TURN, relabelled: 1 })),
    }
    expect(await finishTurn(api as unknown as AppApi, turn(), [{ workspaceId: 7, root: '/notes' }], noWait)).toBe(changes)
    expect(api.post).toHaveBeenCalledWith(`/apps/quartizo/api/workspaces/7/turns/${TURN}/end`, { paths: ['a.md'], omitted: false })
  })

  it('ends the turn with no paths, marked omitted, when the transcript cannot be read', async () => {
    const api = {
      get: vi.fn(async (path: string) => { if (path.startsWith('/api/chat/')) throw http(403); return { turn: {}, changes: [] } }),
      post: vi.fn(async () => { throw http(500) }),
    }
    await finishTurn(api as unknown as AppApi, turn(), [{ workspaceId: 7, root: '/notes' }], noWait)
    expect(api.post).toHaveBeenCalledWith(expect.stringMatching(/\/end$/), { paths: [], omitted: true })
    expect(api.get).toHaveBeenLastCalledWith(`/apps/quartizo/api/workspaces/7/turns/${TURN}/changes`)
  })
})

describe('turn tail', () => {
  const TURN = 'f'.repeat(32)
  const ROOTS = [{ workspaceId: 7, root: '/notes' }]
  const turn: ActiveTurn = { turnId: TURN, workspaceId: 7, key: KEY, marker: { sendId: 's1' }, sentAt: 0, sawRunning: true }
  const rows = [
    { role: 'user', content: 'hi', meta: { sendId: 's1' } },
    { role: 'assistant', content: 'done', meta: { file_changes: [{ path: '/notes/a.md' }] } },
  ]
  const change = { path: 'a.md', source: 'agent' }

  function tailApi(loads: unknown[][]) {
    const log: string[] = []
    let load = 0
    const api = {
      get: vi.fn(async (path: string) => {
        if (path.startsWith('/api/chat/')) { log.push('transcript'); return { messages: rows } }
        log.push('changes')
        return { turn: { id: TURN }, changes: loads[Math.min(load++, loads.length - 1)] }
      }),
      post: vi.fn(async () => { log.push('end'); return { turnId: TURN, relabelled: 1 } }),
    }
    return { api: api as unknown as AppApi, log }
  }

  it('ends the turn at once and loads its changes only after the tail', async () => {
    const { api, log } = tailApi([[change]])
    let clock = 1000
    const sleep = vi.fn(async (ms: number) => { log.push(`sleep ${ms}`); clock += ms })
    const data = await finishTurn(api, turn, ROOTS, { stoppedAt: 500, now: () => clock, sleep })
    expect(log).toEqual(['transcript', 'end', `sleep ${500 + TURN_TAIL_MS - 1000}`, 'changes'])
    expect(data.changes).toEqual([change])
  })

  it('reads the changes once more when the first load is empty', async () => {
    const { api, log } = tailApi([[], [change]])
    const sleep = vi.fn(async (ms: number) => { log.push(`sleep ${ms}`) })
    const data = await finishTurn(api, turn, ROOTS, { stoppedAt: 0, now: () => 0, tailMs: 10, refetchMs: 7, sleep })
    expect(log).toEqual(['transcript', 'end', 'sleep 10', 'changes', 'sleep 7', 'changes'])
    expect(data.changes).toEqual([change])
  })

  it('stops waiting, without loading, when cancelled', async () => {
    const { api, log } = tailApi([[change]])
    const wait = new AbortController()
    const pending = finishTurn(api, turn, ROOTS, { signal: wait.signal, tailMs: 60000 })
    await vi.waitFor(() => expect(log).toEqual(['transcript', 'end']))
    wait.abort()
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    expect(log).not.toContain('changes')
  })

  it('waits with the real delay unless cancelled', async () => {
    vi.useFakeTimers()
    try {
      const done = vi.fn()
      void abortableDelay(TURN_TAIL_MS).then(done)
      await vi.advanceTimersByTimeAsync(TURN_TAIL_MS - 1)
      expect(done).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(1)
      expect(done).toHaveBeenCalled()
      const wait = new AbortController()
      const cancelled = abortableDelay(TURN_TAIL_MS, wait.signal)
      wait.abort()
      await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' })
    } finally {
      vi.useRealTimers()
    }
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
