import type { AppApi } from '@kirocrew/app-sdk'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AUTO, describeModelFailure, type ModelList, modelChoices, modelLabel, readModels, readModelState, writeModel,
} from './chatModel'
import ComposerMenu, { type PickResult } from './ComposerMenu'
import { Icon } from './ui'
import { useGuardedState } from './useGuardedState'

/**
 * The model one Conversation runs on, drawn in the embed's composer row next to the approval
 * picker. Auto leaves the choice to KiroCrew; any other row pins that model for this Conversation
 * only. KiroCrew refuses a switch while a reply runs, so the choices are held until it ends.
 */
export default function ModelPicker({ api, slot, active, running, onPicked }: {
  api: AppApi
  slot: string
  /** This pane is the one on screen and the page is visible. */
  active: boolean
  /** The Conversation's last polled running state. Each change re-reads the model. */
  running: boolean | null
  /** Gives focus back to the composer after a pick, so Enter sends instead of reopening the menu. */
  onPicked?: () => void
}) {
  const read = useCallback(() => readModelState(api, slot), [api, slot])
  const { state, refresh, save } = useGuardedState(read)
  const [list, setList] = useState<ModelList | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  /** The newest list read, so an older one that answers later is dropped. */
  const listReads = useRef(0)

  const refreshList = useCallback(async () => {
    const at = ++listReads.current
    const next = await readModels(api)
    if (at === listReads.current) setList(next)
  }, [api])

  // Read when the pane comes on screen and whenever a turn starts or ends (KiroCrew can fall back to
  // another model during a reply); a hidden pane reads nothing.
  useEffect(() => { if (active) void refresh() }, [active, running, refresh])

  const { rows, tabStop } = modelChoices(state, list, running)

  const pick = async (id: string): Promise<PickResult> => {
    const pin = id === AUTO ? '' : id
    if (state && pin === state.pin) return 'picked'
    setBusy(true)
    setError('')
    try {
      // What the live session runs on, and whether the account can run the pin, are unknown until
      // KiroCrew reports them again.
      await save(() => writeModel(api, slot, pin), () => ({ pin, served: '', withheld: null }))
      return 'picked'
    } catch (failure) {
      setError(describeModelFailure(failure))
      return 'stay'
    } finally {
      setBusy(false)
    }
  }

  const label = modelLabel(state)
  const unavailable = !!state?.pin && state.withheld === true
  return (
    <ComposerMenu name="Model" className="qz-model" active={active} busy={busy} error={error}
      triggerLabel={state ? `Model: ${label}${unavailable ? ' (not available)' : ''}` : 'Model: unknown'}
      trigger={<>
        <Icon name="chip" />
        <span className="qz-picker-label">{label}</span>
      </>}
      rows={rows}
      tabStop={tabStop}
      // Re-read on open: the list can change (sign-in, plan) and so can the model, from KiroCrew.
      onOpenChange={open => { setError(''); if (open) { void refresh(); void refreshList() } }}
      onPick={pick} onPicked={onPicked}
      notes={<>
        {running === true && <p className="qz-picker-note">You can switch models when the agent finishes this reply.</p>}
        {list && 'failure' in list && list.failure === 'permission' && <p className="qz-picker-note">
          Open Quartizo on KiroCrew’s Apps page and approve its new permissions to see every model.
        </p>}
        {list && 'failure' in list && list.failure === 'unavailable' && <p className="qz-picker-note">
          KiroCrew’s model list isn’t ready. Close and reopen this menu in a moment.
        </p>}
        {!list && <p className="qz-picker-note">Loading models…</p>}
        {!state && <p className="qz-picker-note">Quartizo couldn’t read this Conversation’s model.</p>}
      </>} />
  )
}
