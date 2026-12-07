/**
 * The note's frontmatter as a small table at the top of the rendered view (plan 5e). Simple values
 * are edited in place and written straight to disk with the file's hash, so the pane is read-only
 * while the note has an unsaved draft. A ticket's status moves through the board's columns.
 */
import type { AppApi } from '@kirocrew/app-sdk'
import { useEffect, useId, useRef, useState } from 'react'
import {
  type ApiFailure, type BoardColumn, type NoteProperties, type NoteProperty, type PropertyScalar, type PropertyValue,
  loadProperties, moveTicket, patchProperties, toFailure, withTimeout,
} from './companionApi'
import { ErrorLine, Icon } from './ui'

export type NewPropertyKind = 'string' | 'number' | 'bool' | 'date' | 'list'

const LIST = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

const REASONS: Record<string, string> = {
  edit_in_raw: 'Edit this in Raw',
  ticket_identity: 'Quartizo manages this ticket field',
}

/** A value as shown when not editing. */
export function displayValue(property: Pick<NoteProperty, 'kind' | 'value'>): string {
  const { value } = property
  if (value === null || value === undefined) return property.kind === 'other' ? '(edit in Raw)' : ''
  if (Array.isArray(value)) return value.map(String).join(', ')
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return String(value)
}

/** Parse what was typed into the value to send for a kind; null when it isn't valid. */
export function parseTyped(kind: NewPropertyKind, raw: string): PropertyScalar | PropertyScalar[] | null {
  switch (kind) {
    case 'number': {
      const text = raw.trim()
      if (!text) return null
      const value = Number(text)
      return Number.isFinite(value) ? value : null
    }
    case 'bool': return raw === 'true'
    case 'date': return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null
    case 'list': return raw.split(',').map(item => item.trim()).filter(Boolean)
    default: return raw
  }
}

function errorMessage(failure: ApiFailure): ApiFailure {
  if (failure.code === 'edit_in_raw') return { ...failure, message: 'Edit this in Raw: Quartizo can’t change it in place.' }
  if (failure.code === 'protected_property') return { ...failure, message: `${failure.message}.` }
  return failure
}

export interface PropertiesPaneProps {
  api: AppApi
  workspaceId: number
  path: string
  /** The hash of the file on disk; the pane reloads when it changes. */
  hash: string
  /** Unsaved draft: show the values but don't edit them. */
  locked: boolean
  /** Why nothing can be written now (index, line endings), if anything. */
  writeProblem: string | null
  columns: readonly BoardColumn[]
  /** A property or status write changed the file. */
  onWritten: () => void
  /** The file changed since it was shown. */
  onConflict: () => void
}

export default function PropertiesPane({ api, workspaceId, path, hash, locked, writeProblem, columns, onWritten, onConflict }: PropertiesPaneProps) {
  const [data, setData] = useState<NoteProperties | null>(null)
  const [open, setOpen] = useState<boolean | null>(null)
  const [failure, setFailure] = useState<ApiFailure | null>(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const bodyId = useId()

  useEffect(() => {
    let cancelled = false
    withTimeout(loadProperties(api, workspaceId, path)).then(result => {
      if (cancelled) return
      setData(result)
      setFailure(null)
    }, error => { if (!cancelled) setFailure(toFailure(error)) })
    return () => { cancelled = true }
  }, [api, hash, path, workspaceId])

  const properties = data?.properties ?? []
  const managed = properties.filter(p => p.reason === 'ticket_identity').map(p => p.key)
  const expanded = open ?? properties.length > 0
  const readOnly = locked || !!writeProblem || busy || data?.hash !== hash

  const write = async (run: (expectedHash: string) => Promise<unknown>) => {
    if (!data || readOnly) return false
    setBusy(true)
    setFailure(null)
    try {
      await withTimeout(run(data.hash))
      setEditing(null)
      onWritten()
      return true
    } catch (error) {
      const problem = toFailure(error)
      if (problem.code === 'conflict') onConflict()
      else setFailure(errorMessage(problem))
      return false
    } finally {
      setBusy(false)
    }
  }

  const set = (key: string, value: PropertyScalar | PropertyScalar[], kind?: 'string' | 'date') =>
    write(expectedHash => patchProperties(api, workspaceId, { path, expectedHash, set: { [key]: value }, ...(kind ? { kinds: { [key]: kind } } : {}) }))
  const unset = (key: string) => write(expectedHash => patchProperties(api, workspaceId, { path, expectedHash, unset: [key] }))
  const moveStatus = (status: string) => write(expectedHash => moveTicket(api, workspaceId, { path, expectedHash, status }))

  const count = properties.length
  return <section className="qz-properties" aria-label="Properties">
    <button type="button" className="qz-properties-toggle" aria-expanded={expanded} aria-controls={bodyId}
      onClick={() => setOpen(!expanded)}>
      <span className="qz-note-tree-arrow" data-open={expanded ? '' : undefined}><Icon name="down" /></span>
      Properties{count ? <span className="qz-muted"> ({count})</span> : null}
    </button>
    {expanded && <div id={bodyId} className="qz-properties-body">
      {locked && <p className="qz-muted qz-note-message">Save first to edit properties: they are written straight to the file.</p>}
      {data?.error && <p className="qz-notice" role="note">The frontmatter can’t be read ({data.error.message}). Edit it in Raw.</p>}
      {count > 0 && <table className="qz-properties-table">
        <tbody>
          {properties.map(property => <tr key={property.key}>
            <th scope="row" className="qz-mono">{property.key}</th>
            <td>
              {property.reason === 'ticket_status'
                ? <StatusSelect property={property} columns={columns} disabled={readOnly} onChange={moveStatus} />
                : editing === property.key && property.editable && !readOnly
                  ? <ValueEditor property={property} onCancel={() => setEditing(null)}
                      onCommit={(value, kind) => set(property.key, value, kind)} />
                  : <ValueView property={property} readOnly={readOnly}
                      onEdit={() => setEditing(property.key)} onToggle={checked => void set(property.key, checked)} />}
            </td>
            <td className="qz-properties-actions">
              {property.editable && !readOnly && <button type="button" className="qz-button qz-icon-button" data-variant="quiet"
                aria-label={`Remove property ${property.key}`} title="Remove property"
                onClick={() => void unset(property.key)}><Icon name="close" /></button>}
            </td>
          </tr>)}
        </tbody>
      </table>}
      {!readOnly && managed.length > 0 && <p className="qz-muted qz-note-message">
        Quartizo manages {LIST.formatToParts(managed).map((part, index) => part.type === 'element'
          ? <code key={index} className="qz-mono">{part.value}</code> : <span key={index}>{part.value}</span>)} for
        this ticket, so {managed.length === 1 ? 'it is' : 'they are'} read-only here.
      </p>}
      {count === 0 && !data?.error && data && <p className="qz-muted qz-note-message">No properties.</p>}
      {adding && !readOnly
        ? <AddProperty existing={properties.map(p => p.key)} onCancel={() => setAdding(false)}
            onAdd={async (key, value, kind) => { if (await set(key, value, kind)) setAdding(false) }} />
        : <button type="button" className="qz-button" data-variant="quiet" disabled={readOnly || !!data?.error}
            onClick={() => setAdding(true)}><Icon name="plus" />Add property</button>}
      <ErrorLine failure={failure} />
    </div>}
  </section>
}

function ValueView({ property, readOnly, onEdit, onToggle }: {
  property: NoteProperty
  readOnly: boolean
  onEdit: () => void
  onToggle: (checked: boolean) => void
}) {
  if (property.kind === 'bool' && property.editable) {
    return <input type="checkbox" checked={property.value === true} disabled={readOnly}
      aria-label={property.key} onChange={event => onToggle(event.target.checked)} />
  }
  if (property.kind === 'list' && Array.isArray(property.value)) {
    const chips = <span className="qz-property-chips">
      {property.value.length ? property.value.map((item, index) => <span key={index} className="qz-property-chip">{String(item)}</span>)
        : <span className="qz-muted">(empty)</span>}
    </span>
    return property.editable && !readOnly
      ? <button type="button" className="qz-property-value" aria-label={`Edit ${property.key}`} onClick={onEdit}>{chips}</button>
      : chips
  }
  const text = displayValue(property)
  if (!property.editable || readOnly) {
    const reason = property.reason ? REASONS[property.reason] : undefined
    // Ticket fields get one note under the table instead of the same reason on every row.
    const inline = reason && !readOnly && property.reason !== 'ticket_identity'
    return <span className="qz-property-text" title={reason}>{text}{inline
      ? <span className="qz-muted qz-property-reason"> · {reason}</span> : null}</span>
  }
  return <button type="button" className="qz-property-value" aria-label={`Edit ${property.key}`} onClick={onEdit}>
    {text || <span className="qz-muted">(empty)</span>}
  </button>
}

function ValueEditor({ property, onCommit, onCancel }: {
  property: NoteProperty
  onCommit: (value: PropertyScalar | PropertyScalar[], kind?: 'string' | 'date') => Promise<boolean>
  onCancel: () => void
}) {
  if (property.kind === 'list') {
    return <ListEditor label={property.key} initial={Array.isArray(property.value) ? property.value : []}
      onCommit={value => onCommit(value)} onCancel={onCancel} />
  }
  return <ScalarEditor property={property} onCommit={onCommit} onCancel={onCancel} />
}

function ScalarEditor({ property, onCommit, onCancel }: {
  property: NoteProperty
  onCommit: (value: PropertyScalar, kind?: 'string' | 'date') => Promise<boolean>
  onCancel: () => void
}) {
  const kind = property.kind === 'number' || property.kind === 'date' ? property.kind : 'string'
  const [text, setText] = useState(property.value === null ? '' : String(property.value))
  const [invalid, setInvalid] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const done = useRef(false)
  useEffect(() => { field.current?.focus(); field.current?.select?.() }, [])
  const commit = async () => {
    if (done.current) return
    if (text === (property.value === null ? '' : String(property.value))) { done.current = true; onCancel(); return }
    const value = parseTyped(kind, text)
    if (value === null || Array.isArray(value)) { setInvalid(true); return }
    // 1.0 and 1 are the same number to the editor but not to the file; leave the original spelling.
    if (kind === 'number' && typeof property.value === 'number' && value === property.value) { done.current = true; onCancel(); return }
    done.current = true
    if (!await onCommit(value, kind === 'number' ? undefined : kind)) done.current = false
  }
  return <span className="qz-property-edit">
    <input ref={field} className="qz-input" aria-label={property.key} aria-invalid={invalid || undefined}
      type={kind === 'number' ? 'number' : kind === 'date' ? 'date' : 'text'} step={kind === 'number' ? 'any' : undefined}
      value={text} onChange={event => { setText(event.target.value); setInvalid(false) }}
      onBlur={() => void commit()}
      onKeyDown={event => {
        if (event.key === 'Enter') { event.preventDefault(); void commit() }
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); done.current = true; onCancel() }
      }} />
    {invalid && <span className="qz-muted qz-note-message">{kind === 'number' ? 'Enter a number.' : 'Enter a date.'}</span>}
  </span>
}

function ListEditor({ label, initial, onCommit, onCancel }: {
  label: string
  initial: readonly PropertyScalar[]
  onCommit: (value: PropertyScalar[]) => Promise<boolean>
  onCancel: () => void
}) {
  const [items, setItems] = useState<PropertyScalar[]>([...initial])
  const [draft, setDraft] = useState('')
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => { field.current?.focus() }, [])
  const add = () => {
    const value = draft.trim()
    if (!value) return
    setItems(previous => [...previous, value])
    setDraft('')
  }
  const save = () => {
    const value = draft.trim()
    void onCommit(value ? [...items, value] : items)
  }
  return <span className="qz-property-edit qz-property-list-edit" role="group" aria-label={`Edit ${label}`}>
    <span className="qz-property-chips">
      {items.map((item, index) => <span key={index} className="qz-property-chip">{String(item)}
        <button type="button" className="qz-property-chip-remove" aria-label={`Remove ${String(item)}`}
          onClick={() => setItems(previous => previous.filter((_, i) => i !== index))}><Icon name="close" /></button>
      </span>)}
    </span>
    <input ref={field} className="qz-input" aria-label={`Add to ${label}`} value={draft} placeholder="Add an item"
      onChange={event => setDraft(event.target.value)}
      onKeyDown={event => {
        if (event.key === 'Enter') { event.preventDefault(); if (draft.trim()) add(); else save() }
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCancel() }
        if (event.key === 'Backspace' && !draft && items.length) setItems(previous => previous.slice(0, -1))
      }} />
    <span className="qz-actions">
      <button type="button" className="qz-button" data-variant="primary" onClick={save}>Save</button>
      <button type="button" className="qz-button" data-variant="quiet" onClick={onCancel}>Cancel</button>
    </span>
  </span>
}

function StatusSelect({ property, columns, disabled, onChange }: {
  property: NoteProperty
  columns: readonly BoardColumn[]
  disabled: boolean
  onChange: (status: string) => void
}) {
  const value = typeof property.value === 'string' ? property.value : ''
  const known = columns.some(column => column.id === value)
  return <select className="qz-input qz-property-status" aria-label="Ticket column" value={value} disabled={disabled}
    onChange={event => onChange(event.target.value)}>
    {!known && <option value={value}>{value || '(none)'}</option>}
    {columns.map(column => <option key={column.id} value={column.id}>{column.label}</option>)}
  </select>
}

function AddProperty({ existing, onAdd, onCancel }: {
  existing: readonly string[]
  onAdd: (key: string, value: PropertyScalar | PropertyScalar[], kind?: 'string' | 'date') => Promise<void>
  onCancel: () => void
}) {
  const [key, setKey] = useState('')
  const [kind, setKind] = useState<NewPropertyKind>('string')
  const [text, setText] = useState('')
  const [problem, setProblem] = useState('')
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => { field.current?.focus() }, [])
  const submit = () => {
    const name = key.trim()
    if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,127}$/.test(name)) { setProblem('Use letters, digits, _, . or -, starting with a letter or _.'); return }
    if (existing.includes(name)) { setProblem('This note already has that property.'); return }
    const value: PropertyValue = parseTyped(kind, text)
    if (value === null) { setProblem(kind === 'number' ? 'Enter a number.' : 'Enter a date.'); return }
    setProblem('')
    void onAdd(name, value, kind === 'string' || kind === 'date' ? kind : undefined)
  }
  return <form className="qz-property-add" aria-label="Add property" onSubmit={event => { event.preventDefault(); submit() }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onCancel() } }}>
    <label className="qz-field">Name
      <input ref={field} className="qz-input" value={key} onChange={event => setKey(event.target.value)} />
    </label>
    <label className="qz-field">Type
      <select className="qz-input" value={kind} onChange={event => { setKind(event.target.value as NewPropertyKind); setText('') }}>
        <option value="string">Text</option>
        <option value="number">Number</option>
        <option value="bool">Checkbox</option>
        <option value="date">Date</option>
        <option value="list">List</option>
      </select>
    </label>
    {kind === 'bool'
      ? <label className="qz-check-label"><input type="checkbox" checked={text === 'true'}
          onChange={event => setText(event.target.checked ? 'true' : 'false')} />Value</label>
      : <label className="qz-field">{kind === 'list' ? 'Items (comma-separated)' : 'Value'}
        <input className="qz-input" type={kind === 'number' ? 'number' : kind === 'date' ? 'date' : 'text'}
          step={kind === 'number' ? 'any' : undefined} value={text} onChange={event => setText(event.target.value)} />
      </label>}
    <div className="qz-actions">
      <button type="submit" className="qz-button" data-variant="primary">Add</button>
      <button type="button" className="qz-button" data-variant="quiet" onClick={onCancel}>Cancel</button>
    </div>
    {problem && <p className="qz-muted qz-note-message" role="alert">{problem}</p>}
  </form>
}
