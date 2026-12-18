import { describe, expect, it, vi } from 'vitest'
import { RequestTimeout, type SourceNote, toFailure, withTimeout } from '../src/companionApi'
import {
  copyPath, draftStorageKey, keysToSaveOnLeave, plainCopy, readDraft, recoverDraft, retryDelay, saveSnapshot, storeDraft,
} from '../src/noteDrafts'
import { openDocument } from '../src/notesModel'

function memoryStorage(): Storage {
  const items = new Map<string, string>()
  return {
    get length() { return items.size },
    clear: () => items.clear(),
    getItem: key => items.get(key) ?? null,
    key: index => [...items.keys()][index] ?? null,
    removeItem: key => { items.delete(key) },
    setItem: (key, value) => { items.set(key, String(value)) },
  }
}

const source = (content: string, hash = 'h1'): SourceNote => ({ path: 'a.md', hash, content } as SourceNote)
const http = (status: number, body: object) => Object.assign(new Error(`API ${status}`), { status, body: JSON.stringify(body) })

describe('the tab’s copy of a draft', () => {
  it('keeps the text and the version it was typed over, and forgets it on null', () => {
    const storage = memoryStorage()
    const draft = { ...openDocument(source('old')), text: 'new' }
    storeDraft(storage, '1:a.md', draft, 5)
    expect(readDraft(storage, '1:a.md')).toEqual({ text: 'new', baseHash: 'h1', at: 5 })
    storeDraft(storage, '1:a.md', null)
    expect(readDraft(storage, '1:a.md')).toBeNull()
  })

  it('never throws when storage is missing, full or holds junk', () => {
    const full = { ...memoryStorage(), setItem: () => { throw new Error('QuotaExceededError') } } as Storage
    expect(() => storeDraft(full, 'k', openDocument(source('x')))).not.toThrow()
    expect(() => storeDraft(null, 'k', openDocument(source('x')))).not.toThrow()
    const junk = memoryStorage()
    junk.setItem(draftStorageKey('k'), '{not json')
    expect(readDraft(junk, 'k')).toBeNull()
    junk.setItem(draftStorageKey('k'), JSON.stringify({ text: 1 }))
    expect(readDraft(junk, 'k')).toBeNull()
  })

  it('puts a draft back as a normal draft when the file hasn’t changed since', () => {
    const disk = openDocument(source('old'))
    expect(recoverDraft({ text: 'typed', baseHash: 'h1', at: 0 }, disk)).toEqual({ ...disk, text: 'typed' })
  })

  it('puts a draft back in conflict when the file changed since, so nothing is overwritten', () => {
    const disk = openDocument(source('changed elsewhere', 'h2'))
    expect(recoverDraft({ text: 'typed', baseHash: 'h1', at: 0 }, disk)).toMatchObject({ text: 'typed', conflict: true })
  })

  it('recovers nothing when the copy matches the file or the note is read-only', () => {
    expect(recoverDraft({ text: 'same', baseHash: 'h0', at: 0 }, openDocument(source('same')))).toBeNull()
    expect(recoverDraft(null, openDocument(source('x')))).toBeNull()
    expect(recoverDraft({ text: 'typed', baseHash: 'h1', at: 0 }, openDocument(source('a\r\nb\nc')))).toBeNull()
  })
})

describe('retrying a failed save', () => {
  it('waits longer after each failure, up to a minute', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 20].map(retryDelay)).toEqual([2000, 4000, 8000, 16000, 32000, 60000, 60000, 60000])
  })
})

describe('saving one snapshot', () => {
  const snapshot = { ...openDocument(source('old')), text: 'new' }

  it('saves and returns the new version', async () => {
    const write = vi.fn(async () => ({ path: 'a.md', hash: 'h2' }))
    const outcome = await saveSnapshot({ write, read: vi.fn() }, snapshot, 1000)
    expect(write).toHaveBeenCalledWith('new', 'h1', expect.any(AbortSignal))
    expect(outcome).toMatchObject({ kind: 'saved', saved: { text: 'new', source: { hash: 'h2', content: 'new' } } })
  })

  it('reports a conflict from the backend', async () => {
    const write = vi.fn(async () => { throw http(409, { code: 'conflict' }) })
    await expect(saveSnapshot({ write, read: vi.fn() }, snapshot, 1000)).resolves.toEqual({ kind: 'conflict' })
  })

  it('reports other failures so autosave can try again', async () => {
    const write = vi.fn(async () => { throw http(503, { code: 'unavailable', error: 'busy' }) })
    await expect(saveSnapshot({ write, read: vi.fn() }, snapshot, 1000)).resolves.toMatchObject({ kind: 'failed', failure: { message: 'busy' } })
  })

  describe('after a timeout', () => {
    async function timedOut(read: () => Promise<SourceNote>) {
      vi.useFakeTimers()
      try {
        let signal: AbortSignal | undefined
        const write = vi.fn((_content: string, _hash: string, s: AbortSignal) => { signal = s; return new Promise<never>(() => {}) })
        const outcome = saveSnapshot({ write, read }, snapshot, 1000)
        await vi.advanceTimersByTimeAsync(1000)
        return { outcome: await outcome, aborted: signal?.aborted }
      } finally {
        vi.useRealTimers()
      }
    }

    it('cancels the request and counts it as saved when the write landed anyway', async () => {
      const { outcome, aborted } = await timedOut(async () => source('new', 'h2'))
      expect(aborted).toBe(true)
      expect(outcome).toMatchObject({ kind: 'saved', saved: { source: { hash: 'h2' } } })
    })

    it('tries again later when the file is unchanged', async () => {
      const { outcome } = await timedOut(async () => source('old', 'h1'))
      expect(outcome).toMatchObject({ kind: 'failed', failure: { code: 'timeout' } })
    })

    it('is a conflict when someone else changed the file', async () => {
      const { outcome } = await timedOut(async () => source('theirs', 'h3'))
      expect(outcome).toEqual({ kind: 'conflict' })
    })

    it('tries again later when the file can’t be read either', async () => {
      const { outcome } = await timedOut(async () => { throw new Error('offline') })
      expect(outcome).toMatchObject({ kind: 'failed', failure: { code: 'timeout' } })
    })
  })
})

describe('timeouts', () => {
  it('have their own failure code and abort the request', async () => {
    vi.useFakeTimers()
    try {
      const abort = new AbortController()
      const outcome = withTimeout(new Promise<never>(() => {}), 1000, abort).catch((error: unknown) => error)
      await vi.advanceTimersByTimeAsync(1000)
      const error = await outcome
      expect(error).toBeInstanceOf(RequestTimeout)
      expect(toFailure(error)).toEqual({ code: 'timeout', message: 'request timed out after 1 s' })
      expect(abort.signal.aborted).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Save as new note', () => {
  it('picks a free name next to the note', () => {
    expect(copyPath('notes/plan.md', new Set())).toBe('notes/plan (my copy).md')
    expect(copyPath('plan.md', new Set(['plan (my copy).md', 'plan (my copy 2).md']))).toBe('plan (my copy 3).md')
  })
})

describe('a ticket’s copy', () => {
  it('becomes a plain note, so it can’t reuse the ticket ID', () => {
    const ticket = '---\nid: "aaaa"\ntype: ticket # board\nstatus: ready\n---\n# T\n\ntype: ticket stays in the body\n'
    expect(plainCopy(ticket)).toBe('---\nid: "aaaa"\nstatus: ready\n---\n# T\n\ntype: ticket stays in the body\n')
    expect(plainCopy("---\ntype: 'ticket'\n...\nbody")).toBe('---\n...\nbody')
  })

  it('leaves other notes as they are', () => {
    expect(plainCopy('# Plain\n\ntype: ticket\n')).toBe('# Plain\n\ntype: ticket\n')
    expect(plainCopy('---\ntype: tickets\n---\nx')).toBe('---\ntype: tickets\n---\nx')
  })
})

describe('leaving the page', () => {
  it('writes every saveable draft except one with a block edit still open', () => {
    const doc = openDocument(source('x'))
    const entries: [string, { draft?: typeof doc; saving?: boolean }][] = [
      ['1:a.md', { draft: { ...doc, text: 'a' } }],
      ['1:block.md', { draft: { ...doc, text: 'b' } }],
      ['1:conflict.md', { draft: { ...doc, text: 'c', conflict: true } }],
      ['1:saving.md', { draft: { ...doc, text: 'd' }, saving: true }],
      ['1:clean.md', {}],
    ]
    expect(keysToSaveOnLeave(entries, new Set(['1:block.md']))).toEqual(['1:a.md'])
  })
})
