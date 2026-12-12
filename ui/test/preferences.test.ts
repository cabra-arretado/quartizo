import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_PREFERENCES, loadPreferenceCache, normalizePreferences, savePreferenceCache, TABS,
} from '../src/preferences'
import { changedFields, mergeChanges, quietFields } from '../src/usePreferences'

const CACHE = 'quartizo-preferences-v1'
const uid = 'a'.repeat(32)
const other = 'b'.repeat(32)
const conversation = (id = uid) => ({ key: `quartizo-w${id}-m1x2-abc123`, path: '/notes', context: 'digest' })

describe('start tab', () => {
  it('puts Chat first and starts there', () => {
    expect(TABS).toEqual(['chat', 'tasks', 'todos', 'notes', 'settings'])
    expect(DEFAULT_PREFERENCES).toMatchObject({ startOn: 'chat', lastTab: 'tasks' })
    expect(normalizePreferences({})).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences({ startOn: 'bots', lastTab: 'bots' })).toMatchObject({ startOn: 'chat', lastTab: 'tasks' })
  })

  it.each(['last', ...TABS])('accepts %s', startOn => {
    expect(normalizePreferences({ startOn }).startOn).toBe(startOn)
  })
})

describe('interface text and Settings section', () => {
  it('reads the old switch as the 125% size and keeps a known section', () => {
    expect(normalizePreferences({}).interfaceText).toBe('default')
    expect(normalizePreferences({ largerInterfaceText: true }).interfaceText).toBe('large')
    expect(normalizePreferences({ largerInterfaceText: true, interfaceText: 'largest' }).interfaceText).toBe('largest')
    expect(normalizePreferences({ interfaceText: 'huge' }).interfaceText).toBe('default')
    expect(normalizePreferences({ settingsSection: 'skills' }).settingsSection).toBe('skills')
    expect(normalizePreferences({ settingsSection: 'bots' }).settingsSection).toBeNull()
  })
})

describe('conversations', () => {
  it('keeps well-formed entries, including a workspace with no current conversation', () => {
    const conversations = { [uid]: conversation(), [other]: { key: '', path: '', context: '' } }
    expect(normalizePreferences({ conversations }).conversations).toEqual(conversations)
  })

  it.each([
    ['a short uid', { abc: conversation('abc') }],
    ['an uppercase uid', { [uid.toUpperCase()]: conversation() }],
    ['a key of another workspace', { [uid]: conversation(other) }],
    ['a key with a bad suffix', { [uid]: { ...conversation(), key: `quartizo-w${uid}-1-abc12` } }],
    ['a key with trailing text', { [uid]: { ...conversation(), key: `${conversation().key}\n` } }],
    ['a missing key', { [uid]: { path: '/notes', context: '' } }],
    ['a conversation without a path', { [uid]: { ...conversation(), path: '' } }],
    ['a path that is no string', { [uid]: { ...conversation(), path: 1 } }],
    ['a long context', { [uid]: { ...conversation(), context: 'x'.repeat(65) } }],
    ['a missing context', { [uid]: { key: '', path: '/notes' } }],
    ['no entry', { [uid]: null }],
    ['a list', [conversation()]],
  ])('drops %s', (_, conversations) => {
    expect(normalizePreferences({ conversations }).conversations).toEqual({})
  })

  it('drops unknown fields of an entry', () => {
    expect(normalizePreferences({ conversations: { [uid]: { ...conversation(), extra: 1 } } }).conversations)
      .toEqual({ [uid]: conversation() })
  })

  it('merges and compares per workspace, quietly', () => {
    const base = { ...DEFAULT_PREFERENCES, conversations: { [uid]: conversation() } }
    const added = { conversations: { [other]: conversation(other) } }
    const both = { ...base.conversations, ...added.conversations }
    expect(mergeChanges(base, added).conversations).toEqual(both)
    expect(mergeChanges({}, added)).toEqual(added)
    expect(changedFields(base, { conversations: both })).toEqual(added)
    expect(changedFields(base, { conversations: base.conversations })).toEqual({})
    expect(quietFields.has('conversations')).toBe(true)
  })
})

describe('cached preferences', () => {
  const items = new Map<string, string>()
  const cache = (value: unknown) => items.set(CACHE, JSON.stringify(value))

  beforeEach(() => {
    items.clear()
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    } })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('starts on Chat with no cache', () => {
    expect(loadPreferenceCache()).toEqual({ values: DEFAULT_PREFERENCES, pending: {}, legacy: {} })
  })

  it('moves an old cache off last and drops its pending last', () => {
    cache({
      values: { ...DEFAULT_PREFERENCES, startOn: 'last', lastTab: 'notes' },
      pending: { startOn: 'last', noteView: 'raw' },
      legacy: { startOn: 'last', workspaceId: 3 },
    })
    const loaded = loadPreferenceCache()
    expect(loaded.values).toMatchObject({ startOn: 'chat', lastTab: 'notes' })
    expect(loaded.pending).toEqual({ noteView: 'raw' })
    expect(loaded.legacy).toEqual({ workspaceId: 3 })
    savePreferenceCache(loaded)
    expect(loadPreferenceCache()).toEqual(loaded)
  })

  it('keeps a tab chosen in an old cache, saved or pending', () => {
    cache({ values: { startOn: 'notes' }, pending: { startOn: 'todos' }, legacy: {} })
    expect(loadPreferenceCache()).toMatchObject({ values: { startOn: 'notes' }, pending: { startOn: 'todos' } })
  })

  it('keeps last chosen after the move, saved or pending', () => {
    const chosen = { values: { ...DEFAULT_PREFERENCES, startOn: 'last' as const }, pending: { startOn: 'last' as const }, legacy: {} }
    savePreferenceCache(chosen)
    expect(loadPreferenceCache()).toEqual(chosen)
  })

  it('does not take a malformed marker for the real one', () => {
    cache({ values: { startOn: 'last' }, pending: { startOn: 'last' }, legacy: {}, chatStartMigrated: 'true' })
    expect(loadPreferenceCache()).toMatchObject({ values: { startOn: 'chat' }, pending: {} })
    expect(loadPreferenceCache().pending).toEqual({})
  })

  it('survives a map of conversations that is malformed or of a removed workspace', () => {
    cache({ values: { conversations: { [uid]: conversation(), bad: 1 } }, pending: { conversations: 'bad' }, legacy: {}, chatStartMigrated: true })
    expect(loadPreferenceCache()).toMatchObject({ values: { conversations: { [uid]: conversation() } }, pending: { conversations: {} } })
  })
})
