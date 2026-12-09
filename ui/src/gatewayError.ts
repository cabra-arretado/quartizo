/** Reading a KiroCrew gateway refusal. AppApiError carries `status` and the response body as text. */

/** The `code` of a gateway refusal, or `''`. */
export function refusalCode(error: unknown): string {
  const body = refusalBody(error)
  const code = body?.code
  return typeof code === 'string' ? code : ''
}

/** The `error` text of a gateway refusal, or `''`. */
export function refusalMessage(error: unknown): string {
  const message = refusalBody(error)?.error
  return typeof message === 'string' ? message : ''
}

/** The HTTP status of a refusal, or undefined when it is not one. */
export function refusalStatus(error: unknown): number | undefined {
  const status = typeof error === 'object' && error !== null ? (error as { status?: unknown }).status : undefined
  return typeof status === 'number' ? status : undefined
}

function refusalBody(error: unknown): { code?: unknown; error?: unknown } | null {
  const body = typeof error === 'object' && error !== null ? (error as { body?: unknown }).body : undefined
  if (typeof body !== 'string') return null
  try {
    const parsed = JSON.parse(body) as unknown
    return typeof parsed === 'object' && parsed !== null ? parsed as { code?: unknown; error?: unknown } : null
  } catch {
    return null
  }
}
