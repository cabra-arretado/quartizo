import type { AppApi } from '@kirocrew/app-sdk'
import { useState } from 'react'
import { describeSkillFailure, readSkill, skillId, type SkillSummary } from './chatSkills'
import ComposerMenu, { type MenuRow, type PickResult } from './ComposerMenu'
import { Icon } from './ui'

/** A skill attached to the next message: its text as read when it was picked. */
export interface AttachedSkill {
  id: string
  workspaceId: number | null
  slug: string
  name: string
  body: string
}

const NONE = 'none'

/**
 * The Skills button in the composer row. It lists the skills that apply to this folder; picking
 * one attaches it to the next message (shown as a chip above the composer), and "No skill" takes
 * it off. The skill is read again on pick, so the agent gets what is on disk now.
 */
export default function SkillPicker({ api, active, skills, attached, onOpen, onAttach, onPicked, onManage }: {
  api: AppApi
  active: boolean
  /** Usable skills for this folder, or null while they load or couldn't be read. */
  skills: readonly SkillSummary[] | null
  attached: AttachedSkill | null
  /** Called when the menu opens, to read the list again. */
  onOpen: () => void
  onAttach: (skill: AttachedSkill | null) => void
  onPicked?: () => void
  /** Opens Settings → Skills. */
  onManage: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const list = skills ?? []
  const rows: MenuRow[] = [
    { id: NONE, label: 'No skill', description: 'The agent uses one of your skills only when it clearly fits.', checked: !attached, held: false },
    ...list.map(s => ({
      id: skillId(s), label: s.name, checked: attached?.id === skillId(s), held: false,
      description: `${s.description}${s.workspaceId === null ? '' : ' · This Workspace’s skill'}`,
    })),
  ]
  const checked = rows.findIndex(r => r.checked)

  const pick = async (id: string): Promise<PickResult> => {
    if (id === NONE) {
      onAttach(null)
      return 'picked'
    }
    const summary = list.find(s => skillId(s) === id)
    if (!summary) return 'stay'
    if (attached?.id === id) return 'picked'
    setBusy(true)
    setError('')
    try {
      const skill = await readSkill(api, summary.workspaceId, summary.slug)
      if (!skill.enabled || skill.problem) {
        setError(skill.problem ?? 'This skill is turned off. Turn it on in Settings → Skills.')
        return 'stay'
      }
      onAttach({ id, workspaceId: skill.workspaceId, slug: skill.slug, name: skill.name, body: skill.body })
      return 'picked'
    } catch (failure) {
      setError(describeSkillFailure(failure, 'Quartizo couldn’t read this skill.'))
      return 'stay'
    } finally {
      setBusy(false)
    }
  }

  return (
    <ComposerMenu name="Skill" className="qz-skill" active={active} busy={busy} error={error}
      triggerLabel={attached ? `Skill: ${attached.name}` : 'Skill: none'}
      trigger={<>
        <Icon name="spark" />
        <span className="qz-picker-label">{attached ? attached.name : 'Skill'}</span>
      </>}
      rows={rows} tabStop={checked}
      onOpenChange={open => { setError(''); if (open) onOpen() }}
      onPick={pick} onPicked={onPicked}
      notes={<>
        {skills === null && <p className="qz-picker-note">Loading your skills…</p>}
        {skills?.length === 0 && <p className="qz-picker-note">You have no skills yet.</p>}
        <p className="qz-picker-note">
          <button type="button" className="qz-link-button" onClick={onManage}>Manage skills in Settings</button>
        </p>
      </>} />
  )
}
