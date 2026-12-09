/**
 * Which model a Conversation runs on, and the models KiroCrew offers.
 *
 * Gateway contract (KiroCrew `dashboard/chat_api/slot_model.py`, `slot_projection.py`,
 * `handlers/agents.py`), all in KiroCrew 0.13.1:
 *   GET  /api/chat/slots -> rows carrying `key`, `model` (the pin; `""` or `"auto"` = KiroCrew
 *     picks), `served_model` (what the live session resolved to, `""` = not known) and
 *     `model_withheld` (true = the account can't run the pin, so the session is on the default).
 *   GET  /api/models     -> `[{name, description, rateMultiplier?}, ...]`, `auto` first. Needs the
 *     `/api/models` API permission. 503 while the list is cold or kiro-cli is signed out.
 *   POST /api/chat/slots/{slot}/model {model} -> pins the model (`""` = Auto). Covered by the
 *     `/api/chat` permission, on a slot the app owns (404 otherwise). 409 `turn_in_flight` while a
 *     reply runs; 400 `{error}` for a model this backend can't run. The `auto:jev` routing entry is
 *     owner-only and not in the list, so Quartizo never offers it.
 */
import type { AppApi } from '@kirocrew/app-sdk'
import { refusalCode, refusalMessage, refusalStatus } from './gatewayError'

const TIMEOUT_MS = 10000
/** The Auto row's id. KiroCrew stores Auto as `""` and also reads `"auto"` as Auto. */
export const AUTO = 'auto'
const AUTO_LABEL = 'Auto'

export interface ModelState {
  /** The model this Conversation is pinned to, or `''` for Auto. */
  pin: string
  /** The model the live session runs on, or `''` when KiroCrew hasn't said. */
  served: string
  /** The account can't run the pin, so KiroCrew uses its default. Null when not known. */
  withheld: boolean | null
}

export interface ModelOption {
  name: string
  description: string
  /** Credit cost relative to Auto. Absent when KiroCrew didn't say: never guessed. */
  rate?: number
}

/** The model list, or why it couldn't be read. */
export type ModelList = { models: ModelOption[] } | { failure: 'permission' | 'unavailable' }

interface SlotRow { key?: unknown; model?: unknown; served_model?: unknown; model_withheld?: unknown }

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** A pin as Quartizo compares it: Auto in either spelling is `''`. */
export function normalizePin(value: unknown): string {
  const pin = text(value)
  return pin.toLowerCase() === AUTO ? '' : pin
}

/** One slot row's model state. */
export function slotModel(row: SlotRow): ModelState {
  return {
    pin: normalizePin(row.model),
    served: normalizePin(row.served_model),
    withheld: typeof row.model_withheld === 'boolean' ? row.model_withheld : null,
  }
}

/** The Conversation's model. Throws when the list can't be read or doesn't hold it. */
export async function readModelState(api: AppApi, slot: string): Promise<ModelState> {
  const rows = await api.get<unknown>('/api/chat/slots', { signal: AbortSignal.timeout(TIMEOUT_MS) })
  const row = Array.isArray(rows)
    ? rows.find((item): item is SlotRow => typeof item === 'object' && item !== null && (item as SlotRow).key === slot)
    : undefined
  if (!row) throw new Error('KiroCrew did not list this Conversation.')
  return slotModel(row)
}

/** The rows of a `/api/models` answer that name a model, in KiroCrew's order. */
export function parseModels(body: unknown): ModelOption[] {
  const rows = Array.isArray(body) ? body
    : typeof body === 'object' && body !== null && Array.isArray((body as { models?: unknown }).models)
      ? (body as { models: unknown[] }).models : []
  const seen = new Set<string>()
  const models: ModelOption[] = []
  for (const row of rows) {
    if (typeof row !== 'object' || row === null) continue
    const item = row as { name?: unknown; description?: unknown; rateMultiplier?: unknown }
    const name = text(item.name)
    if (!name || seen.has(name)) continue
    seen.add(name)
    const rate = typeof item.rateMultiplier === 'number' && Number.isFinite(item.rateMultiplier) && item.rateMultiplier >= 0
      ? item.rateMultiplier : undefined
    models.push({ name, description: text(item.description), ...(rate === undefined ? {} : { rate }) })
  }
  return models
}

export async function readModels(api: AppApi): Promise<ModelList> {
  try {
    return { models: parseModels(await api.get<unknown>('/api/models', { signal: AbortSignal.timeout(TIMEOUT_MS) })) }
  } catch (error) {
    const status = refusalStatus(error)
    return { failure: status === 401 || status === 403 ? 'permission' : 'unavailable' }
  }
}

/** Pins `pin` on the Conversation (`''` = Auto). */
export async function writeModel(api: AppApi, slot: string, pin: string): Promise<void> {
  await api.post(`/api/chat/slots/${encodeURIComponent(slot)}/model`, { model: pin },
    { signal: AbortSignal.timeout(TIMEOUT_MS) })
}

/** A short reason for a refused switch. */
export function describeModelFailure(error: unknown): string {
  const status = refusalStatus(error)
  if (refusalCode(error) === 'turn_in_flight' || status === 409) {
    return 'The agent is still replying. Switch models when it finishes.'
  }
  if (status === 404) return 'KiroCrew doesn’t let Quartizo change this Conversation.'
  const reason = refusalMessage(error)
  if (status === 400) return reason ? `KiroCrew can’t use that model: ${reason}` : 'KiroCrew can’t use that model.'
  if (status === 403) return reason ? `KiroCrew refused the switch: ${reason}` : 'KiroCrew refused the switch.'
  return 'Couldn’t change the model. Try again.'
}

/** What the button shows: the pin, or Auto with the model it runs on when known. */
export function modelLabel(state: ModelState | null): string {
  if (!state) return 'Model'
  return state.pin || AUTO_LABEL
}

/** One row of the model menu. */
export interface ModelChoice {
  /** The model name, or `AUTO`. */
  id: string
  label: string
  description: string
  checked: boolean
  held: boolean
}

function rateText(rate: number | undefined): string {
  if (rate === undefined) return ''
  const shown = rate.toFixed(2).replace(/\.?0+$/, '')
  return `${shown}× credits`
}

/**
 * The menu's rows and its Tab stop. Auto comes first (KiroCrew's own `auto` row gives its
 * description), then KiroCrew's models in its order. A pin KiroCrew no longer lists stays, checked,
 * so the button's label is explained. While a reply runs nothing can be picked: KiroCrew refuses a
 * switch mid-turn.
 */
export function modelChoices(state: ModelState | null, list: ModelList | null, running: boolean | null): {
  rows: ModelChoice[]
  tabStop: number
} {
  const models = list && 'models' in list ? list.models : []
  const pin = state?.pin ?? null
  const held = running === true
  const listedAuto = models.find(model => model.name.toLowerCase() === AUTO)
  const autoParts = [listedAuto?.description || 'KiroCrew picks the model for each reply']
  if (pin === '' && state?.served) autoParts.push(`Now: ${state.served}`)
  const rows: ModelChoice[] = [{
    id: AUTO, label: AUTO_LABEL, description: autoParts.join('. '), checked: pin === '', held,
  }]
  for (const model of models) {
    if (model.name.toLowerCase() === AUTO) continue
    const parts = [model.description, rateText(model.rate)].filter(Boolean)
    rows.push({ id: model.name, label: model.name, description: parts.join(' · '), checked: model.name === pin, held })
  }
  if (pin && !rows.some(row => row.id === pin)) {
    rows.push({ id: pin, label: pin, description: 'Set for this Conversation. KiroCrew doesn’t list it right now', checked: true, held })
  }
  if (pin && state?.withheld === true) {
    const row = rows.find(item => item.id === pin)
    if (row) row.description = 'Your KiroCrew account can’t run this model, so KiroCrew uses its default'
  }
  const checkedAt = rows.findIndex(row => row.checked && !row.held)
  return { rows, tabStop: checkedAt >= 0 ? checkedAt : rows.findIndex(row => !row.held) }
}
