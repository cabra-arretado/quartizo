import { useCallback, useRef, useState } from 'react'

/**
 * State read from the gateway that the person can also change from here. A read that answers after
 * a newer read, or that overlapped a save, is dropped, so a slow read from before a save never puts
 * the old value back. A failed read leaves `null`: unknown stays unknown rather than a guess.
 */
export function useGuardedState<T>(read: () => Promise<T>) {
  const [state, setState] = useState<T | null>(null)
  /** The newest read: an older one that answers later is dropped. */
  const reads = useRef(0)
  /** Bumped when a save starts and again when it ends, so no read that overlaps a save is applied. */
  const writes = useRef(0)

  const refresh = useCallback(async () => {
    const at = ++reads.current
    const epoch = writes.current
    const fresh = () => at === reads.current && epoch === writes.current
    try {
      const next = await read()
      if (fresh()) setState(next)
    } catch {
      if (fresh()) setState(null)
    }
  }, [read])

  /** Runs `write`, then applies what it changed. A failed write leaves the state alone and rethrows. */
  const save = useCallback(async (write: () => Promise<unknown>, apply: (previous: T | null) => T | null) => {
    writes.current += 1
    try {
      await write()
      setState(apply)
    } finally {
      writes.current += 1
    }
  }, [])

  return { state, refresh, save }
}
