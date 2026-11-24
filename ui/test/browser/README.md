# Browser regressions

From `ui/`, run `npm ci`, then `npm run test:browser`. The command builds the
production UI bundle and exercises it in headless Chromium with the real
Quartizo backend, signed HTTP requests, and disposable vaults. Only the host SDK
and navigation shell are replaced. It does not start or modify a KiroCrew
gateway, user profile, installed app, or user vault.

The Python interpreter defaults to the repository's `.venv/bin/python` when
present, otherwise `python3`. Install the repository's `requirements.txt` to
exercise the native filesystem watcher. Override with `PYTHON=/path/to/python`.
On macOS the harness uses an existing Google Chrome installation if available.
Else install Playwright's browser with `npx playwright install chromium`, or set
`QUARTIZO_BROWSER_EXECUTABLE=/path/to/chrome`.

The chat API (`/api/chat/*`) is answered by a scripted mock in `run.mjs` that
records every call and can fail on demand, and the SDK stub's `ChatEmbed` is a
small stand-in with a textarea, a Send button and file-link buttons. The chat
scenarios therefore test Quartizo's own behavior, not KiroCrew's: Chat as the
first and default tab, suggestions, delivery order (check, context, send),
failed context and Retry, New chat, per-Workspace Conversations and drafts,
reload, a deleted Conversation, Ask in Chat hand-off, note links, a missing
`/api/chat` permission, the no-Workspace state and five tabs at 320px. Set
`QUARTIZO_SCREENSHOT_DIR=/some/dir` to also write light, dark and phone
screenshots of the Chat start screen and Conversation.

Other scenarios cover drafts across tabs/modes/workspaces, navigation during an
in-flight write, real mouse self-drop, rank exhaustion and recovery for both
creation and promotion, renamed/edited interrupted migration, inert hostile
HTML, per-folder columns, clipboard copying, exact note
navigation, nested note creation, shared-index updates, stale-draft protection,
wikilink and backlink navigation, and the unfixed-host write prerequisite. A failure keeps a screenshot in
the printed temporary artifact directory; successful runs remove their
temporary bundle and fixtures.
