import { describe, expect, it, vi } from 'vitest'
import {
  changeGroup, describeUndo, isConflict, looksLikeAbsolutePath, MAX_TURN_PATHS, turnFilePaths, undoChanges, undoDeletes,
  undoRequest,
} from '../src/turnFiles'

// Rows shaped like KiroCrew's `GET /api/chat/slots/{key}` (dashboard/chat_turn/file_changes.py): the
// reply row's meta carries `file_changes` and, past the cap, `file_changes_omitted_files`. Not yet
// checked against a real 0.13.1 gateway (plan, Checked questions §1).
const change = (path: string) => ({ path, before: 'old', after: 'new' })
const roots = [{ workspaceId: 1, root: '/home/me/notes' }, { workspaceId: 2, root: '/home/me/notes/work' }]

const rows = [
  { role: 'user', content: 'earlier', meta: { sendId: 'old' } },
  { role: 'assistant', content: 'earlier reply', meta: { file_changes: [change('/home/me/notes/before.md')] } },
  { role: 'user', content: 'tidy my notes', meta: { sendId: 'send-1' } },
  { role: 'tool', content: 'fs_write', meta: { file_changes: [change('/home/me/notes/tool.md')] } },
  { role: 'assistant', content: 'Done.', meta: {
    file_changes: [
      change('/home/me/notes/a.md'),
      change('/home/me/notes/work/b.md'),
      change('/home/me/notes/a.md'),
      change('/home/me/other/c.md'),
      change('/home/me/notes/image.png'),
      change('relative/d.md'),
      change('/home/me/notes/[REDACTED: credential].md'),
      change('/home/me/notes/x/../e.md'),
      change('/home/me/notes/f\u0000.md'),
      change('/home/me/notes/long...'),
      { before: 'no path' },
      'not an object',
    ],
  } },
]

describe('turnFilePaths', () => {
  it('collects note paths from assistant rows after the message', () => {
    const files = turnFilePaths(rows, roots, { sendId: 'send-1' })
    expect(files.found).toBe(true)
    expect(files.omitted).toBe(false)
    expect(files.paths.get(1)).toEqual(['a.md'])
    // The longest root wins, as in onFileOpen.
    expect(files.paths.get(2)).toEqual(['b.md'])
  })

  it('ignores rows from before the turn and non-assistant rows', () => {
    const all = [...turnFilePaths(rows, roots, { sendId: 'send-1' }).paths.values()].flat()
    expect(all).not.toContain('before.md')
    expect(all).not.toContain('tool.md')
  })

  it('drops paths outside every root and text that is not a clean absolute path', () => {
    const all = [...turnFilePaths(rows, roots, { sendId: 'send-1' }).paths.values()].flat()
    expect(all).toEqual(['a.md', 'b.md'])
  })

  it('finds the message by its text when it has no send id, using the last match', () => {
    const plain = [
      { role: 'user', content: 'go' },
      { role: 'assistant', meta: { file_changes: [change('/home/me/notes/one.md')] } },
      { role: 'user', content: '  go\n' },
      { role: 'assistant', meta: { file_changes: [change('/home/me/notes/two.md')] } },
    ]
    expect(turnFilePaths(plain, roots, { message: 'go' }).paths.get(1)).toEqual(['two.md'])
  })

  it('reports a message it cannot find', () => {
    expect(turnFilePaths(rows, roots, { sendId: 'missing' })).toMatchObject({ found: false, omitted: false })
    expect(turnFilePaths(rows, roots, {}).found).toBe(false)
    expect(turnFilePaths([null, 3, 'x'], roots, { message: 'x' }).found).toBe(false)
  })

  it('sets the omitted flag', () => {
    const omitted = [...rows, { role: 'assistant', meta: { file_changes: [], file_changes_omitted_files: 3 } }]
    expect(turnFilePaths(omitted, roots, { sendId: 'send-1' }).omitted).toBe(true)
    const zero = [...rows, { role: 'assistant', meta: { file_changes_omitted_files: 0 } }]
    expect(turnFilePaths(zero, roots, { sendId: 'send-1' }).omitted).toBe(false)
  })

  it('caps the paths it passes on and marks the rest omitted', () => {
    const many = [
      { role: 'user', meta: { sendId: 's' } },
      { role: 'assistant', meta: { file_changes: Array.from({ length: MAX_TURN_PATHS + 5 }, (_, i) => change(`/home/me/notes/n${i}.md`)) } },
    ]
    const files = turnFilePaths(many, roots, { sendId: 's' })
    expect(files.paths.get(1)).toHaveLength(MAX_TURN_PATHS)
    expect(files.omitted).toBe(true)
  })
})

it('accepts only clean absolute paths', () => {
  expect(looksLikeAbsolutePath('/a/b.md')).toBe(true)
  for (const bad of ['a.md', '/a/../b.md', '/a\nb.md', `/a${String.fromCharCode(0x2028)}b.md`, '/[REDACTED: credential]/a.md', 7, null]) {
    expect(looksLikeAbsolutePath(bad)).toBe(false)
  }
})

describe('undo', () => {
  const modified = { path: 'm.md', prevHash: 'p', hash: 'h' }
  const created = { path: 'c.md', prevHash: null, hash: 'h' }
  const deleted = { path: 'd.md', prevHash: 'p', hash: null }
  const transient = { path: 't.md', prevHash: null, hash: null }
  const http = (status: number, body = '') => Object.assign(new Error(`API ${status}`), { status, body })

  it('plans each kind of change', () => {
    expect(undoRequest(modified)).toEqual({ path: 'm.md', hash: 'p', expectedHash: 'h' })
    expect(undoRequest(created)).toEqual({ path: 'c.md', hash: null, expectedHash: 'h' })
    expect(undoRequest(deleted)).toEqual({ path: 'd.md', hash: 'p', expectedHash: null })
    expect(undoRequest(transient)).toBeNull()
    expect([modified, created, deleted, transient].map(undoDeletes)).toEqual([false, true, false, false])
  })

  it('groups by source', () => {
    expect(['agent', 'during-agent', 'disk'].map(source => changeGroup({ source }))).toEqual(['agent', 'during-agent', 'other'])
  })

  it('reports every path and never stops at the first failure', async () => {
    const restore = vi.fn(async (request: { path: string }) => {
      if (request.path === 'm.md') throw http(409, JSON.stringify({ code: 'conflict', currentHash: 'z' }))
      if (request.path === 'c.md') throw new Error('offline')
      return { restored: true }
    })
    const outcomes = await undoChanges([modified, created, deleted, transient], restore)
    expect(outcomes.map(o => [o.path, o.status])).toEqual([
      ['m.md', 'conflict'], ['c.md', 'failed'], ['d.md', 'restored'], ['t.md', 'skipped'],
    ])
    expect(restore).toHaveBeenCalledTimes(3)
    expect(describeUndo(outcomes)).toBe('1 restored, 1 changed since (not undone), 1 failed')
    expect(describeUndo([])).toBe('Nothing to undo')
  })

  it('tells a conflict from other refusals', () => {
    expect(isConflict(http(409, '{"code":"conflict"}'))).toBe(true)
    expect(isConflict(http(409))).toBe(true)
    expect(isConflict(http(409, '{"code":"too_large"}'))).toBe(false)
    expect(isConflict(http(500))).toBe(false)
  })
})
