/**
 * Hand-written types for the host-provided SDK. There is no npm package
 * (`@kirocrew/app-sdk` 404s on the registry; the host serves it via its import
 * map), so this is the ONE place Quartizo asserts the SDK's shape.
 *
 * Transcribed from kirodotdev/KiroCrew@f62ab4fd and rechecked against the
 * kirocrew 0.10.0rc4 bundled host assets, and the ChatEmbed props and
 * ChatEmbedSendMeta rechecked against 0.13.1:
 *   website/src/app-sdk/scopedApi.ts   (AppApi, AppApiError)
 *   website/public/vendor/kirocrew-ui.mjs + website/src/components/AppHost.tsx
 *                                      (PageHeader, Btn usage)
 *   useNavigate(): the AppHost's `e => navigate(e)` (react-router); path string.
 * Only the members Quartizo uses are declared. UI component props are inferred
 * from upstream call sites, not from a published type: UNVERIFIED.
 */
declare module '@kirocrew/app-sdk' {
  import type { ReactNode, ReactElement } from 'react'

  export interface AppApi {
    raw(path: string, init?: RequestInit): Promise<Response>
    request<T = unknown>(path: string, init?: RequestInit): Promise<T>
    get<T = unknown>(path: string, init?: RequestInit): Promise<T>
    post<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>
    put<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>
    patch<T = unknown>(path: string, body?: unknown, init?: RequestInit): Promise<T>
    del<T = unknown>(path: string, init?: RequestInit): Promise<T>
  }

  /** Non-2xx from AppApi: name 'AppApiError', message `API <status>: <body>`. */
  export interface AppApiError extends Error {
    readonly status: number
    readonly body: string
  }

  export function useAppApi(): AppApi

  export interface ChatEmbedSendMeta {
    /** Added by the embed. The sent message carries it back, which is how the embed recognises its own sends. */
    sendId?: string
    files?: string[]
    pastes?: unknown
  }

  export interface ChatEmbedProps {
    slotKey: string
    agent?: string
    placeholder?: string
    frameless?: boolean
    startAtBottom?: boolean
    onSend?: (message: string, meta?: ChatEmbedSendMeta) => Promise<unknown> | void
    aboveComposer?: ReactNode
    /** KiroCrew with kirodotdev/KiroCrew#48821 (expected 0.16.0): controls on the left of the composer row, beside attach. Older hosts ignore it. */
    composerControls?: ReactNode
    composerMaxHeight?: number
    onFileOpen?: (path: string, opts?: { line?: number; endLine?: number }) => void
  }

  export function ChatEmbed(props: ChatEmbedProps): ReactElement | null

  export function useNavigate(): (path: string) => void
}

declare module '@kirocrew/app-sdk/ui' {
  import type { ReactNode, ReactElement } from 'react'

  export function PageHeader(props: { title: string; subtitle?: string }): ReactElement
  export function Btn(props: { children?: ReactNode; onClick?: () => void; disabled?: boolean }): ReactElement
  export function SegmentedControl<T extends string>(props: {
    segments: { key: T; label: string }[]
    value: T
    onChange: (value: T) => void
    ariaLabel?: string
    collapse?: boolean
  }): ReactElement
}
