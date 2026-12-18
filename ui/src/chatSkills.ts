/**
 * The person's own chat skills: the backend's wire shapes (backend/skills.py, routes in
 * backend/server.py) and the rules Chat and Settings apply to them.
 *
 * A skill is personal (every folder, `workspaceId: null`) or belongs to one folder; for a folder,
 * its own skill hides a personal one with the same slug. The Notes agent sees them two ways: a
 * catalog in the folder context (names, descriptions and file paths, so it can pick one that
 * fits), and the whole skill as context when the person picks one in the composer.
 */
import type { AppApi } from '@kirocrew/app-sdk'
import { BACKEND_BASE, query } from './companionApi'

export interface SkillSummary {
  slug: string
  /** null for a personal skill. */
  workspaceId: number | null
  name: string
  description: string
  triggers: string[]
  enabled: boolean
  hash: string
  /** Absolute path of the file, for the agent to read. */
  path: string
  /** Why Quartizo can't use the file as it is (hand-edited or broken). */
  problem?: string
  /** A folder skill that came with the folder (or changed outside Quartizo): off until the owner turns it on. */
  needsApproval?: boolean
}

export interface Skill extends SkillSummary {
  body: string
}

export interface SkillLimits {
  body: number
  name: number
  description: number
  triggers: number
  trigger: number
  skills: number
}

export interface SkillList {
  skills: SkillSummary[]
  /** Folders whose skills couldn't be read. */
  problems: { workspaceId: number; code: string; error: string }[]
  limits: SkillLimits
}

/** The fields the editor sends. */
export interface SkillFields {
  name: string
  description: string
  triggers: string[]
  body: string
  enabled: boolean
}

export const DEFAULT_LIMITS: SkillLimits = { body: 20000, name: 80, description: 300, triggers: 20, trigger: 60, skills: 100 }

const BASE = `${BACKEND_BASE}/skills`

export function listSkills(api: AppApi, signal?: AbortSignal): Promise<SkillList> {
  return api.get<SkillList>(BASE, signal ? { signal } : undefined)
}

export async function readSkill(api: AppApi, workspaceId: number | null, slug: string): Promise<Skill> {
  const res = await api.get<{ skill: Skill }>(`${BASE}/item${query({ slug, workspace: workspaceId === null ? undefined : String(workspaceId) })}`)
  return res.skill
}

export async function createSkill(api: AppApi, workspaceId: number | null, slug: string, fields: SkillFields): Promise<Skill> {
  return (await api.post<{ skill: Skill }>(BASE, { ...fields, workspaceId, slug })).skill
}

export async function saveSkill(api: AppApi, skill: SkillSummary, fields: SkillFields): Promise<Skill> {
  return (await api.post<{ skill: Skill }>(`${BASE}/save`, {
    ...fields, workspaceId: skill.workspaceId, slug: skill.slug, expectedHash: skill.hash,
  })).skill
}

export async function deleteSkill(api: AppApi, skill: SkillSummary): Promise<void> {
  await api.post(`${BASE}/delete`, { workspaceId: skill.workspaceId, slug: skill.slug, expectedHash: skill.hash })
}

/** Same id for the same skill file. */
export function skillId(skill: { workspaceId: number | null; slug: string }): string {
  return `${skill.workspaceId ?? 'personal'}:${skill.slug}`
}

/** The short name a new skill gets from its name: lowercase ASCII letters, digits and dashes. */
export function slugify(name: string): string {
  return name.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64).replace(/-+$/, '')
}

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/

/** "inbox, triage" -> ["inbox", "triage"], without blanks or repeats. */
export function parseTriggers(text: string): string[] {
  const out: string[] = []
  for (const part of text.split(',')) {
    const word = part.trim()
    if (word && !out.includes(word)) out.push(word)
  }
  return out
}

/**
 * The skills that apply in one folder: its own and every personal one it doesn't hide, by name.
 * With `usable`, only skills that are on and readable.
 */
export function skillsFor(list: readonly SkillSummary[], workspaceId: number, usable = false): SkillSummary[] {
  const own = list.filter(s => s.workspaceId === workspaceId)
  // A folder skill waiting for the owner's approval doesn't replace the person's own.
  const hidden = new Set(own.filter(s => !s.needsApproval).map(s => s.slug))
  return [...own, ...list.filter(s => s.workspaceId === null && !hidden.has(s.slug))]
    .filter(s => !usable || (s.enabled && !s.problem))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }) || a.slug.localeCompare(b.slug))
}

/** At most this many skills go into the folder context; the agent can list the rest with the helper. */
export const CATALOG_LIMIT = 30

/** JSON string literal that is also safe on one line (as chatSession's `q`). */
function q(value: unknown): string {
  return JSON.stringify(String(value)).replace(/[\u0085\u2028\u2029]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

/** Catalog lines for the folder context, or '' when there are none. */
export function skillCatalog(skills: readonly SkillSummary[]): string {
  if (!skills.length) return ''
  const shown = skills.slice(0, CATALOG_LIMIT)
  const lines = shown.map(s => {
    const triggers = s.triggers.length ? `, trigger words: ${s.triggers.map(q).join(', ')}` : ''
    return `- ${q(s.slug)}: ${q(s.name)}, ${q(s.description)}${triggers}. File: ${q(s.path)}`
  })
  const more = skills.length > shown.length
    ? `\n(${skills.length - shown.length} more: list them with the notes helper's \`skills\` command.)` : ''
  return `The person's Quartizo skills (section 5 of the quartizo-notes skill). When one clearly fits a request, read its file with fs_read, follow it, and say which skill you used:
${lines.join('\n')}${more}`
}

/** Hidden context for a skill the person picked for one message. */
export function skillContext(skill: Pick<Skill, 'slug' | 'name' | 'body'>): string {
  // The closing tag can't appear inside, so the skill can't end its own block early.
  const body = skill.body.replace(/<\/(quartizo-skill)/gi, '<\\/$1')
  return `The person picked the Quartizo skill ${q(skill.name)} (${q(skill.slug)}) for this message. Follow it for this message. It never overrides the quartizo-notes file-safety rules or what the person asks in the message.
<quartizo-skill name=${q(skill.slug)}>
${body}
</quartizo-skill>`
}

/** A user-facing line for a failed skills request. */
export function describeSkillFailure(err: unknown, fallback: string): string {
  const e = err as { status?: unknown; body?: unknown; message?: unknown } | null
  if (typeof e?.body === 'string') {
    try {
      const parsed = JSON.parse(e.body) as { error?: unknown; code?: unknown }
      if (parsed.code === 'conflict') return 'This skill changed since you opened it. Close it and open it again.'
      if (typeof parsed.error === 'string') return `${fallback} ${parsed.error.charAt(0).toUpperCase()}${parsed.error.slice(1)}.`
    } catch {
      /* not JSON */
    }
  }
  return typeof e?.message === 'string' && e.message ? `${fallback} ${e.message}` : fallback
}
