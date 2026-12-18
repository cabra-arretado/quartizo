import type { AppApi } from '@kirocrew/app-sdk'
import { useCallback, useEffect, useId, useState } from 'react'
import {
  createSkill, DEFAULT_LIMITS, deleteSkill, listSkills, parseTriggers, readSkill, saveSkill, type SkillFields, skillId,
  type SkillLimits, type SkillList, type SkillSummary, SLUG_RE, slugify,
} from './chatSkills'
import { type ApiFailure, toFailure, type Workspace } from './companionApi'
import { Dialog, ErrorLine, Icon, Loading } from './ui'

/** What the editor shows: a new skill (with where to save it) or an existing one. */
type Editing =
  | { kind: 'new'; workspaceId: number | null }
  | { kind: 'edit'; skill: SkillSummary; fields: SkillFields }

/**
 * Settings → Skills: the person's own instructions for the Notes agent. Personal skills are kept
 * in Quartizo's data and apply in every folder; a folder's own skills are files in that folder
 * (.quartizo/skills) and win over a personal skill with the same short name.
 */
export default function SkillsSettings({ api, workspaces }: { api: AppApi; workspaces: readonly Workspace[] }) {
  const [list, setList] = useState<SkillList | null>(null)
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [deleting, setDeleting] = useState<SkillSummary | null>(null)
  const [failure, setFailure] = useState<ApiFailure | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setList(await listSkills(api))
      setLoadFailure(null)
    } catch (err) {
      setLoadFailure(toFailure(err))
    }
  }, [api])
  useEffect(() => { void load() }, [load])

  const limits = list?.limits ?? DEFAULT_LIMITS
  const places: { workspaceId: number | null; label: string }[] = [
    { workspaceId: null, label: 'Personal' },
    ...workspaces.map(w => ({ workspaceId: w.id, label: w.name })),
  ]

  const run = async (id: string, action: () => Promise<unknown>) => {
    setBusy(id)
    setFailure(null)
    try {
      await action()
      await load()
      return true
    } catch (err) {
      setFailure(toFailure(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  const open = (skill: SkillSummary) => run(skillId(skill), async () => {
    const full = await readSkill(api, skill.workspaceId, skill.slug)
    setEditing({ kind: 'edit', skill: full, fields: {
      name: full.name, description: full.description, triggers: full.triggers, body: full.body, enabled: full.enabled,
    } })
  })

  const toggle = (skill: SkillSummary, enabled: boolean) => run(skillId(skill), async () => {
    const full = await readSkill(api, skill.workspaceId, skill.slug)
    await saveSkill(api, full, { name: full.name, description: full.description, triggers: full.triggers, body: full.body, enabled })
  })

  return (
    <div className="qz-stack qz-skills">
      <section className="qz-panel-surface qz-settings-panel" aria-labelledby="qz-skills-title">
        <div className="qz-settings-heading">
          <h3 id="qz-skills-title">Skills</h3>
          {!editing && <button type="button" className="qz-button" data-variant="primary"
            onClick={() => { setFailure(null); setEditing({ kind: 'new', workspaceId: null }) }}><Icon name="plus" />New skill</button>}
        </div>
        <p className="qz-muted">
          Skills are instructions the Notes agent follows in Chat, for things you ask often. Pick one with the
          {' '}<strong>Skill</strong> button next to the message box, or let the agent use one when it clearly fits.
          Personal skills work in every folder. A folder’s own skills are saved inside it, in <code>.quartizo/skills</code>,
          and replace a personal skill with the same short name there.
        </p>
        <p className="qz-muted">The agent follows a skill like a message from you, so only add skills you wrote or trust.</p>
        <ErrorLine failure={loadFailure} />
        {editing && <SkillEditor key={editing.kind === 'edit' ? skillId(editing.skill) : 'new'} editing={editing} places={places}
          limits={limits} existing={list?.skills ?? []}
          onCancel={() => setEditing(null)}
          onSave={async (where, slug, fields) => {
            const ok = await run('editor', () => editing.kind === 'edit'
              ? saveSkill(api, editing.skill, fields)
              : createSkill(api, where, slug, fields))
            if (ok) setEditing(null)
          }}
          busy={busy === 'editor'} failure={busy === null ? failure : null} />}
        {!editing && <ErrorLine failure={failure} />}
      </section>

      {!list && !loadFailure && <Loading label="Loading skills…" />}
      {list && places.map(place => {
        const own = list.skills.filter(s => s.workspaceId === place.workspaceId)
        const problem = place.workspaceId === null ? undefined : list.problems.find(p => p.workspaceId === place.workspaceId)
        if (!own.length && !problem && place.workspaceId !== null) return null
        return <section key={place.workspaceId ?? 'personal'} className="qz-panel-surface qz-settings-panel qz-skills-place"
          aria-label={place.workspaceId === null ? 'Personal skills' : `Skills in ${place.label}`}>
          <div className="qz-settings-heading"><h3>{place.workspaceId === null ? 'Personal skills' : `In ${place.label}`}</h3></div>
          {problem && <p className="qz-notice qz-error" role="alert">Quartizo couldn’t read this Workspace’s skills: {problem.error}</p>}
          {!own.length && !problem && <p className="qz-muted">No personal skills yet. Use New skill to write one.</p>}
          {!!own.length && <ul className="qz-skills-list">
            {own.map(skill => {
              const id = skillId(skill)
              const shadowed = place.workspaceId === null
                ? workspaces.filter(w => list.skills.some(s => s.workspaceId === w.id && s.slug === skill.slug && !s.needsApproval)).map(w => w.name)
                : []
              return <li key={id} className="qz-skills-item" data-skill={id}>
                <div className="qz-skills-text">
                  <strong>{skill.name}</strong> <span className="qz-mono qz-muted">{skill.slug}</span>
                  <p className="qz-muted">{skill.description || 'No description'}</p>
                  {!!skill.triggers.length && <p className="qz-muted qz-skills-triggers">Trigger words: {skill.triggers.join(', ')}</p>}
                  {skill.problem && <p className="qz-notice" role="status">{skill.problem}</p>}
                  {skill.needsApproval && !skill.problem && <p className="qz-notice" role="status">
                    This skill came with the Workspace or was changed outside Quartizo, so the agent doesn’t use it.
                    Read it with Edit, then turn it on if you trust it.</p>}
                  {!!shadowed.length && <p className="qz-muted">Replaced in {shadowed.join(', ')} by that Workspace’s skill.</p>}
                </div>
                <div className="qz-settings-actions">
                  <label className="qz-settings-check">
                    <input className="qz-settings-toggle" type="checkbox" role="switch" checked={skill.enabled}
                      disabled={busy !== null || !!skill.problem || !!editing}
                      aria-label={`${skill.name} is on`} onChange={e => void toggle(skill, e.currentTarget.checked)} />On
                  </label>
                  <button type="button" className="qz-button" disabled={busy !== null || !!editing}
                    aria-label={`Edit ${skill.name}`} onClick={() => void open(skill)}><Icon name="edit" />Edit</button>
                  <button type="button" className="qz-button" data-variant="quiet" disabled={busy !== null || !!editing}
                    aria-label={`Delete ${skill.name}`} onClick={() => setDeleting(skill)}>Delete</button>
                </div>
                {deleting && skillId(deleting) === id && <Dialog label={`Delete ${skill.name}`} onCancel={() => setDeleting(null)}>
                  <p>Delete the skill <strong>{skill.name}</strong>? Its file is removed{place.workspaceId === null ? '' : ` from ${place.label}`}, and it can’t be restored from Quartizo.</p>
                  <div className="qz-actions">
                    <button type="button" className="qz-button qz-destructive" disabled={busy !== null}
                      onClick={() => void run(id, () => deleteSkill(api, skill)).then(ok => ok && setDeleting(null))}>Delete skill</button>
                    <button type="button" className="qz-button" data-variant="quiet" onClick={() => setDeleting(null)}>Cancel</button>
                  </div>
                </Dialog>}
              </li>
            })}
          </ul>}
        </section>
      })}
    </div>
  )
}

function SkillEditor({ editing, places, limits, existing, busy, failure, onCancel, onSave }: {
  editing: Editing
  places: readonly { workspaceId: number | null; label: string }[]
  limits: SkillLimits
  existing: readonly SkillSummary[]
  busy: boolean
  failure: ApiFailure | null
  onCancel: () => void
  onSave: (workspaceId: number | null, slug: string, fields: SkillFields) => Promise<void>
}) {
  const id = useId()
  const start = editing.kind === 'edit' ? editing.fields : { name: '', description: '', triggers: [], body: '', enabled: true }
  const [where, setWhere] = useState<number | null>(editing.kind === 'edit' ? editing.skill.workspaceId : editing.workspaceId)
  const [name, setName] = useState(start.name)
  const [slug, setSlug] = useState(editing.kind === 'edit' ? editing.skill.slug : '')
  const [slugEdited, setSlugEdited] = useState(false)
  const [description, setDescription] = useState(start.description)
  const [triggers, setTriggers] = useState(start.triggers.join(', '))
  const [body, setBody] = useState(start.body)
  const [enabled, setEnabled] = useState(start.enabled)
  const isNew = editing.kind === 'new'
  const shortName = isNew && !slugEdited ? slugify(name) : slug
  const taken = isNew && existing.some(s => s.workspaceId === where && s.slug === shortName)
  const words = parseTriggers(triggers)
  const problem = !name.trim() ? 'Give the skill a name.'
    : isNew && !SLUG_RE.test(shortName) ? 'The short name uses a–z, 0–9 and dashes, and starts and ends with a letter or digit.'
      : taken ? 'There is already a skill with this short name here.'
        : !description.trim() ? 'Describe when the agent should use it.'
          : !body.trim() ? 'Write the instructions.'
            : body.length > limits.body ? `Instructions are limited to ${limits.body.toLocaleString()} characters.`
              : words.length > limits.triggers ? `Use at most ${limits.triggers} trigger words.`
                : words.some(w => w.length > limits.trigger) ? `Each trigger word is limited to ${limits.trigger} characters.`
                  : ''
  const place = places.find(p => p.workspaceId === where)?.label ?? 'Personal'

  return (
    <form className="qz-stack qz-skills-editor" aria-label={isNew ? 'New skill' : `Edit ${editing.skill.name}`}
      onSubmit={event => {
        event.preventDefault()
        if (problem || busy) return
        void onSave(where, shortName, { name: name.trim(), description: description.trim(), triggers: words, body, enabled })
      }}>
      <div className="qz-settings-fields">
        {isNew ? <label className="qz-field">Where
          <select className="qz-input" value={where ?? ''} onChange={e => setWhere(e.currentTarget.value ? Number(e.currentTarget.value) : null)}>
            {places.map(p => <option key={p.workspaceId ?? ''} value={p.workspaceId ?? ''}>
              {p.workspaceId === null ? 'Personal: every Workspace' : `Only in ${p.label}`}
            </option>)}
          </select>
        </label> : <p className="qz-muted">{where === null ? 'Personal skill, used in every Workspace.' : `Saved in ${place}.`}</p>}
        <label className="qz-field">Name
          <input className="qz-input" value={name} maxLength={limits.name} required onChange={e => setName(e.currentTarget.value)}
            placeholder="Weekly review" />
        </label>
        <div className="qz-skills-field">
          <label className="qz-field">Short name
          <input className="qz-input qz-mono" value={shortName} maxLength={64} readOnly={!isNew} aria-describedby={`${id}-slug`}
            onChange={e => { setSlugEdited(true); setSlug(e.currentTarget.value) }} />
          </label>
          <small id={`${id}-slug`} className="qz-muted">{isNew ? 'The file name, and how the agent refers to it. It can’t be changed later.' : 'The file name. It can’t be changed.'}</small>
        </div>
      </div>
      <div className="qz-skills-field">
        <label className="qz-field">Description
        <input className="qz-input" value={description} maxLength={limits.description} required aria-describedby={`${id}-description`}
          onChange={e => setDescription(e.currentTarget.value)} placeholder="Sum up what changed in my notes and tickets this week" />
        </label>
        <small id={`${id}-description`} className="qz-muted">What it does and when to use it. The agent reads this to decide whether the skill fits.</small>
      </div>
      <div className="qz-skills-field">
        <label className="qz-field">Trigger words
        <input className="qz-input" value={triggers} onChange={e => setTriggers(e.currentTarget.value)} aria-describedby={`${id}-triggers`}
          placeholder="weekly review, week recap" />
        </label>
        <small id={`${id}-triggers`} className="qz-muted">Optional, separated by commas: words in a message that mean this skill fits.</small>
      </div>
      <div className="qz-skills-field">
        <label className="qz-field">Instructions
        <textarea className="qz-input qz-mono qz-skills-body" rows={12} value={body} required aria-describedby={`${id}-count`}
          onChange={e => setBody(e.currentTarget.value)}
          placeholder={'1. Find the notes changed in the last 7 days.\n2. List finished tickets and what is still in progress.\n3. Write the summary to daily/<today>.md under "## Week".'} />
        </label>
        <small id={`${id}-count`} className="qz-muted" data-over={body.length > limits.body || undefined}>
          {body.length.toLocaleString()} / {limits.body.toLocaleString()} characters. Markdown, written as you would ask the agent.
        </small>
      </div>
      <label className="qz-settings-check">
        <input className="qz-settings-toggle" type="checkbox" role="switch" checked={enabled} onChange={e => setEnabled(e.currentTarget.checked)} />On
      </label>
      {problem && (name || body || description) && <p className="qz-muted" role="status">{problem}</p>}
      <ErrorLine failure={failure} />
      <div className="qz-settings-actions">
        <button type="submit" className="qz-button" data-variant="primary" disabled={!!problem || busy}>
          {busy ? 'Saving…' : isNew ? 'Add skill' : 'Save skill'}
        </button>
        <button type="button" className="qz-button" data-variant="quiet" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}
