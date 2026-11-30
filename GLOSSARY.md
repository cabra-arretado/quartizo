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

**Version**:
One saved state of a note in its history, with who made it: you, the Notes agent, a restore or another program.
_Avoid_: Revision, snapshot

**Change**:
A note the Notes agent wrote during one turn, shown in Review with a diff and an Undo.
_Avoid_: Edit, diff

**Turn**:
One message to the Notes agent and everything it does before it stops. Its changes are grouped for Review.
_Avoid_: Run, session

**Tag**:
A `#word` in a note or an entry in its frontmatter `tags`, listed by Kiro Notes' rules.
_Avoid_: Label, category

**Property**:
One key in a note's frontmatter, edited in the Properties pane without rewriting the rest.
_Avoid_: Field, metadata
