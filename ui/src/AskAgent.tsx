import type { Workspace } from './companionApi'
import { Icon } from './ui'

/** Continue this workspace's Conversation in the Chat tab. Nothing is sent. */
export function AskAgentButton({ workspace, variant, onAsk }: {
  workspace: Pick<Workspace, 'name' | 'companion'>
  variant?: 'primary' | 'quiet'
  onAsk: () => void
}) {
  return <button type="button" className="qz-button" data-variant={variant} disabled={!workspace.companion}
    aria-label={`Ask in Chat about ${workspace.name}`}
    title={`Opens the Chat tab in ${workspace.name}. Nothing is sent until you press Send.`} onClick={onAsk}>
    <Icon name="chat" />Ask in Chat
  </button>
}
