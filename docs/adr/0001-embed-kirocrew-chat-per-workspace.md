---
status: accepted
---

# Embed KiroCrew chat, with one current Conversation per Workspace

Quartizo removed its Chat tab in October 2026 and is bringing one back as its default tab. This one is limited to the Notes agent working in a single Workspace. KiroCrew's `ChatEmbed` supplies the transcript, approvals and composer. Each Workspace has one current Conversation, and Quartizo sends the Workspace's path and columns as hidden context through KiroCrew's slot context endpoint.

A spike on an isolated KiroCrew 0.13.1 gateway with a scripted agent confirmed owner approvals without `sessionApproval`, and delivery of hidden context on the first turn.

## Considered Options

- **Our own chat UI, or a model called from Quartizo's backend**: rejected. The first rebuilds what the host provides; the second gives the backend credentials and network access.
- **Conversations across Workspaces**: rejected, since an edit could land in the wrong folder.
- **A visible folder header on the first message**: rejected for a cleaner transcript.

## Consequences

- The embed polls rather than streams, and its composer cannot be prefilled.
- If hidden context cannot be queued, the send is blocked: without it the agent falls back to the default Workspace.
- Quartizo must request `/api/chat`, which people approve after updating.
- Sessions are created with `agent_kind: "template"`, so KiroCrew refuses a missing Notes agent. A name alone is stored as given while another agent answers.
- Only absolute paths in replies reach `onFileOpen`, so the hidden context asks for them.
- KiroCrew decides what needs approval. It ran a harmless shell command (`echo`) without asking, and the embed's approval card includes a lasting Trust button.
