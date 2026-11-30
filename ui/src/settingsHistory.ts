import type { Workspace } from './companionApi'

/** History only runs for folders shown in Quartizo (companion folders). */
export function keepHistoryControl(w: Pick<Workspace, 'companion' | 'keepHistory'>): { checked: boolean; disabled: boolean; reason: string | null } {
  const disabled = !w.companion
  return {
    checked: w.keepHistory !== false,
    disabled,
    reason: disabled ? 'Note history only applies to folders included in Tasks, Notes, and TODOs.' : null,
  }
}
