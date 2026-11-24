# Quartizo

Markdown notes, tickets and TODOs in local folders, and the agent that works on them.

## Language

**Workspace**:
A local folder connected to Quartizo.
_Avoid_: Vault, project, root

**Notes agent**:
The agent supplied by Quartizo that works on the notes, tickets and TODOs in a Workspace.
_Avoid_: Assistant, Bot

**Bot**:
A KiroCrew Bot built on an agent, with its own chat, memory and name.
_Avoid_: Agent, Notes agent

**Conversation**:
One chat thread between the person and the Notes agent, belonging to exactly one Workspace.
_Avoid_: Session, slot
