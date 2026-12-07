/** The host SDK boundary is the only browser stub; Quartizo's data uses the real backend. */
import React, { useState } from 'react'

async function request(path, method = 'GET', payload, init) {
  const response = await fetch(path, {
    method, headers: { 'Content-Type': 'application/json' }, signal: init?.signal,
    ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
  })
  const body = await response.text()
  if (!response.ok) {
    const error = new Error(body)
    Object.assign(error, { name: 'AppApiError', status: response.status, body })
    throw error
  }
  return body ? JSON.parse(body) : null
}
const api = {
  get: (path, init) => request(path, 'GET', undefined, init),
  post: (path, body, init) => request(path, 'POST', body, init),
  put: (path, body, init) => request(path, 'PUT', body, init),
  patch: (path, body, init) => request(path, 'PATCH', body, init),
  del: (path, init) => request(path, 'DELETE', undefined, init),
}
export function useAppApi() { return api }
const navigate = path => { window.testNavigation = path }
export function useNavigate() { return navigate }

/**
 * A stand-in for KiroCrew's embedded chat: a composer that reports through onSend, shows the unconfirmed
 * note when onSend rejects, keeps the text, and offers file links from window.testFilePaths.
 */
export function ChatEmbed({ slotKey, agent, placeholder, onSend, aboveComposer, composerControls, onFileOpen }) {
  const [text, setText] = useState('')
  const [unconfirmed, setUnconfirmed] = useState(false)
  const send = async () => {
    const message = text.trim()
    if (!message) return
    setUnconfirmed(false)
    try {
      await onSend?.(message, { sendId: `send-${Math.random().toString(36).slice(2)}` })
      setText('')
    } catch {
      setUnconfirmed(true)
    }
  }
  return <div data-testid="chat-embed" data-slot={slotKey} data-agent={agent}>
    <p>Embedded chat {slotKey}</p>
    {/* KiroCrew's transcript markup for one exchange (UserMessage / AssistantMessage), for the bubble styling. */}
    <div data-role="user" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
      <div className="message-bubble user-bubble" data-testid="stub-user-bubble">A question</div>
    </div>
    <div data-role="assistant"><div className="message-bubble" data-testid="stub-agent-bubble">An answer</div></div>
    {(window.testFilePaths ?? []).map(file => <button key={file} type="button" onClick={() => onFileOpen?.(file)}>Open file {file}</button>)}
    {aboveComposer}
    {unconfirmed && <p role="status">delivery unconfirmed</p>}
    <div data-testid="chat-embed-composer-controls" style={{ display: 'flex', height: 32, maxWidth: '50%', overflowX: 'auto' }}>{composerControls}</div>
    <textarea aria-label="Embed message" placeholder={placeholder} value={text} onChange={event => setText(event.target.value)} />
    <button type="button" onClick={() => void send()}>Send</button>
  </div>
}
