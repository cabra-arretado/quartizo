# Changelog

## Unreleased

- **Notes** keeps what you type. A draft is saved when you leave the note or the page,
  kept in the tab if that save can't finish, and offered back when you open the note
  again. Leaving with unsaved text asks first. A block you are still editing is kept in
  the tab, not saved, so its **Cancel** still works.
- **Notes** keeps autosaving after a failed save: it shows *Not saved* with **Retry**,
  tries again on its own, and a save that times out is cancelled so it can't collide
  with the next one. A save conflict now offers **Compare**, where you can overwrite the
  version you were shown, and **Save as new note** (a ticket's copy is a plain note, without its ticket properties).
  Creating a note with a ticket ID that's already in use is refused.
- **Tasks**: no note or ticket can be created deeper than 32 folders, the limit the scan
  reaches. Before, one such ticket paused ticket writes in every Workspace.
- **Skills**: a folder's own skill that arrived with the folder stays off until you turn
  it on in Settings → Skills, and goes off again if its file changes outside Quartizo.
- **Notes helper**: writes only to Workspaces that are turned on, and respects a pending
  card migration, an unfinished column rebalance and ticket IDs already in use.
- Delete, Replace and Remove buttons in dialogs are red again.

## 0.18.0 - 2026-12-14

Quartizo 0.18.0 simplifies the desktop layout and adds autosave for Markdown notes.

- **Notes** saves after a short pause. Autosave waits while you decide whether to reload from disk. Double-click a block or use its pencil to edit Markdown. The **⋯** menu holds pinning, search, history, rename, reload and delete.
- **Tasks** lets you drag cards or move them from the **⋯** menu. The open-note and menu icons have separate, aligned click targets in both board densities. Tickets without a matching column keep their column picker.
- **TODOs** groups search options and saved filters under **Filter**. Each item shows its heading and line number. Click the text to open the note or the checkbox to mark it complete.
- **Chat** lets you choose a model and approval mode before the first message. If either setting fails, your draft stays unsent so you can change the selection or retry.
- **Settings** remembers your last section and adds 125% and 150% interface text sizes. Navigation adapts to larger text, and long workspace paths fit narrow windows.
- **Across the app**, connected folders are called Workspaces. Dialogs support Escape and restore focus. Longer loads show placeholders.

## 0.17.0 - 2026-12-09

- **Skills for the Notes agent.** Write your own instructions for things you
  ask often in **Settings → Skills**: a name, when to use it, optional trigger
  words and the instructions, with an On switch. Personal skills work in every
  folder; a folder can have its own in `.quartizo/skills`, which travel with it
  and replace a personal skill of the same short name.
- **Use a skill in Chat.** The **Skill** button next to the message box attaches
  one to your next message. Otherwise the agent sees the list of skills that are
  on and uses one when it clearly fits, saying which.
- The notes helper can list and read skills (`skills`, `skill`).

## 0.16.0 - 2026-12-09

- **Pick the model for each Conversation.** A model button next to the
  approval mode lists KiroCrew's models, with their credit cost when KiroCrew
  reports it. Auto, the default, lets KiroCrew choose. Your pick applies to that
  Conversation only and can't change while the agent is replying.
- **New permission.** Quartizo now asks to read KiroCrew's model list
  (`/api/models`). Approve it on KiroCrew's Apps page; until then the menu
  offers only Auto and the current model.

## 0.15.1 - 2026-12-08

- **The approval-mode button stays right.** A check that started while a new
  mode was saving could put the old, stricter mode back on the button. The mode
  is also re-read every few seconds while the agent works, so a Trust on an
  approval card shows right away.
- **The approval-mode menu fits small panes.** In a short or narrow window it
  shrinks and scrolls instead of being cut off, and it follows the button when
  the message box grows.
- **Better with screen readers and high-contrast mode.** The picker is announced
  as a menu, each mode's description is read on its own, and the open, checked
  and unavailable states show in Windows high-contrast mode. Escape pressed
  elsewhere on the page still reaches KiroCrew.

## 0.15.0 - 2026-12-07

- **Your messages and the agent's look different in Chat.** Yours are tinted
  bubbles on the right; the agent's replies sit on the left behind a thin rule.
- **Approval mode in Chat.** With a KiroCrew that ships kirodotdev/KiroCrew#48821
  (expected 0.16.0), the composer row
  has KiroCrew's picker: **Normal**, **Reads** or **Trust** for this
  Conversation, and **YOLO**, which Quartizo shows and links to KiroCrew's
  settings to turn on (apps can't turn it on).
- **New permissions: `sessionApproval` and `/api/status`.** After this update
  KiroCrew turns Quartizo off until you enable it again on the Apps page, then
  asks you to approve `/api/status`. `sessionApproval` lets an app control your
  other local sessions too; Quartizo only uses it for this picker. This
  happens on older KiroCrew too, where the picker doesn't show yet. See
  Permissions in the README.

## 0.14.0 - 2026-12-07

- **Delete a note.** The note toolbar has **Delete…**, with a confirmation and
  an **Undo** right after (while note history is on for the folder). Undo also
  works for notes that history had never recorded. When a note can't be
  brought back (history off, or the note is over 1 MiB), the confirmation and
  the notice say so.
- **The Rendered/Raw switch and Find no longer change your default.** The
  toolbar choice lasts until you reopen Quartizo; **Settings → Notes** sets the
  default.
- **Find shows the current match in Raw view** with a highlight, even while
  you type in the Find field.
- **Rename or move and Review changes open centred** instead of in the
  top-left corner.
- **Adding a folder keeps you in Settings → Folders** and says it was added.
  Only your first folder becomes the current one.
- **The header keeps its height on every tab**, so the tabs no longer jump on
  phones when the Workspace picker isn't needed.
- **New note adds `.md`** when you leave it off.
- The board column for tickets without a configured status is called
  **Needs a column** everywhere.
- The save status sits beside the note's name, so the toolbar wraps cleanly,
  and tag chips have enough contrast in dark themes.
- **Smaller polish.**
  - Every tab starts at the same left edge.
  - The "no folder yet" panel is the same on every tab.
  - Settings shows **Saved** only after a change.
  - The Get started steps are numbered.
  - **Settings → Board** edits the folder chosen in the Workspace picker.
  - **Copy agent prompt** is right on each folder card, and **Remove…** looks
    destructive.
  - The ticket Properties pane names the fields Quartizo manages once, instead
    of on every row.
  - The New chat confirmation floats instead of pushing the composer down.
  - **Ask in Chat** puts the cursor in the composer.
  - Card titles are easier to click.
  - Long folder names show in full on hover.
  - On phones the Tasks board starts higher.
  - Clearer wording: TODOs search, "connected folders", "Use in Chat, Tasks,
    Notes, and TODOs", and "You, in Quartizo" in note history.
- **More fixes.**
  - On phones the Raw editor is tall enough to write in.
  - Unsaved **Settings → Board** edits survive switching folders.
  - Chat has a heading showing the current folder, and the composer says what
    Enter and Shift+Enter do.
  - The TODOs tab says it is showing all folders.
  - Find's highlight follows the text when the editor resizes or History opens.
  - Changing the default view in Settings applies it right away.
  - Bursts of preference changes are saved in one request.

## 0.13.1 - 2026-11-30

- **Steady note toolbar.** The save status no longer pushes the Rendered/Raw
  switch aside when a note gets unsaved changes, so a click right after typing
  lands where you aimed.
- **Python 3.12 or newer** is now the stated requirement (it said 3.10, which CI
  never tested). CI tests 3.12 on macOS and Linux, and 3.13 on Linux.

## 0.13.0 - 2026-11-30

- **Note history.** Quartizo keeps recent versions of each note (30 days, 250 MB
  per folder, notes over 1 MiB without content) and shows who made each: you,
  the Notes agent, a restore, or another program. The Notes **History** panel
  shows a diff and restores a version. **Keep note history** in Settings is per
  folder; turning it off deletes that folder's history. A failure never blocks a
  save.
- **Review the agent's changes.** After a Chat turn, a strip lists the notes the
  Notes agent changed. **Review** shows a diff and lint findings per note and can
  undo one note or all of them.
- **Move or rename a note** and update the wikilinks that point to it, with a
  preview. Wikilinks accept aliases, `[[note|shown text]]`.
- The Notes agent has precise commands: replace, append, set or unset a
  property, create, move, links and lint, each with a short summary.
- **Editor:** `[[` suggests notes, `#` suggests tags, `/` opens an insert menu,
  find and replace, a **Properties** pane for frontmatter, and Rendered/Raw keeps
  your position. Tags (Kiro Notes rules) show as chips in the preview and filter
  the sidebar.
- Opening, editing a block, toggling a task or saving unchanged content never
  changes bytes you did not edit, and an unchanged save does not touch the file.
- New **Chat** tab, now the first tab and where Quartizo opens. Chat with the
  Notes agent in the selected Workspace. Each Workspace keeps its own
  Conversation and unsent text, and the Conversation is remembered across
  reloads. **New chat** starts a fresh one.
- **Ask in Chat** replaces **Ask a Bot or agent** in the Tasks **More actions**
  menu and the Notes header, and Settings no longer has an Ask button. It opens
  Chat and sends nothing. From Notes it adds the open note to your next message,
  and warns if that note has unsaved edits.
- Links to Markdown notes in replies open in Notes, with **Back to Chat**.
- Quartizo now requires KiroCrew 0.13.1 and asks for the `/api/chat`
  permission. After updating, make sure the gateway runs 0.13.1 (restart it if
  not), then choose **Approve new permissions** on KiroCrew's Apps page.
- **Start on** offers Chat. If you had **Last used tab** (or no choice), it
  moves once to Chat; a tab you picked is kept.

## 0.12.8 - 2026-11-20

- Fix an intermittent CI failure in the Notes browser regression when opening
  a block editor right after cancelling another edit.

## 0.12.7 - 2026-11-20

- The quartizo-notes agent uses your default workspace when a request names no
  folder, so the Command Bar and the agent picker work without a folder path.
- New **Settings → Bots & agents** explains the agent and how to keep it as a
  KiroCrew Bot built on it, with commands to copy.
- The agent's prompt now defers to its skill, so the rules live in one place.

## 0.12.6 - 2026-11-17

- Quartizo now installs a KiroCrew agent, **quartizo-notes**, and its skill.
  **Ask a Bot or agent** opens a chat with that agent and a short draft
  naming the folder, and the Command Bar has **Ask the Quartizo notes agent**.
- Add an `AGENTS.md` to a folder to describe how that vault works. The agent
  reads it first, and offers to create one from a template if it's missing.
- The agent places and checks tickets with a helper that uses Quartizo's own
  parser, so card order matches the board.

## 0.12.5 - 2026-11-17

- A deleted or moved folder no longer blocks creating and moving tickets in
  your other folders. Errors name the folder, and **Settings → Folders** marks
  every missing folder, including ones switched off.
- **Ask a Bot or agent** is now in the Tasks **More actions** menu, the Notes
  header and each Settings folder. The KiroCrew chat draft ends with
  "My request:", so you can type your request right away.
- Tasks: a short confirmation after creating, moving or removing a ticket, old
  errors clear after a later success, Escape closes the View panel, and the
  ticket path follows the title.
- Notes: list or note on narrow screens, and wikilinks show the note title.
  Links are easier to read in dark themes.
- TODOs: only the item being saved is disabled, and index warnings name the
  folder.
- Settings opens straight on the right section and no longer shows "Saving…"
  when you only switched tabs.
- Larger touch targets for card titles, and steadier header tabs.

Requires KiroCrew 0.12.0 or later.

## 0.12.4 - 2026-11-17

- Personalize Quartizo in **Settings**: choose the start tab and default
  workspace, an accent color, high contrast, larger interface text and reduced
  motion; set note view, reading width, text size, line spacing and font; give
  each folder an emoji and color. Preferences are saved with Quartizo and
  follow you across browsers.
- Customize the board with card density, visible card fields, hidden empty
  columns, column colors and per-column sorting. Pin notes and save TODO
  filters.
- Open the app right away from saved preferences instead of waiting for them
  to load.
- Confirm removing a ticket, replacing a draft, removing a folder and
  migration steps in the page, with focus moved to the confirmation.
- Show the note save status in the editor toolbar.
- Show drop targets while dragging tickets, and scroll cues on wide boards.
- Move secondary board actions into a **More actions** menu.
- Clearer labels and names for screen readers and voice control, larger touch
  targets, and text that scales consistently with **Larger interface text**.

Requires KiroCrew 0.12.0 or later.

## 0.12.3 - 2026-11-17

- Customize heading text and line colors in **Settings → Notes appearance**.
  Keep the theme's rules, underline every heading, or hide heading lines.
- Preview changes in Settings, reset to the theme defaults, and keep your
  preferences across reloads in the same browser.

Requires KiroCrew 0.12.0 or later.

## 0.12.2 - 2026-11-16

- Save Raw and inline note edits when you leave the editor. Checking or
  unchecking a task in a rendered note saves immediately. Conflicts keep
  the draft available for review.
- Fill the available pane height in the Raw Markdown editor.
- Keep each folder's disclosure arrow, icon, and name on one line in the
  Notes browser.

Requires KiroCrew 0.12.0 or later.

## 0.12.1 - 2026-11-16

- Open existing notes in **Rendered** view by default, with KiroCrew-style
  typography and a centered reading column. Quartizo remembers the
  **Rendered / Raw** and reading-width preferences.
- Toggle Markdown checkboxes and edit rendered blocks in place. Edits use
  the existing draft and **Save note** flow, including conflict detection.
- Highlight fenced code in supported languages, including JavaScript,
  TypeScript, Python, Bash, JSON, YAML, SQL, CSS, and HTML/XML.

Requires KiroCrew 0.12.0 or later.

## 0.12.0 - 2026-11-16

- Browse, create, preview and edit Markdown in Quartizo's Notes tab. Tasks
  and TODOs open their exact source note.
- Update the shared index for Notes, Tasks and TODOs from filesystem changes
  and reconcile it periodically.
- Navigate between notes with `[[wikilinks]]` in Markdown preview and follow
  backlinks from the open note.
- Customize board columns for each connected folder. Tickets keep their
  Markdown status IDs when columns are renamed and remain recoverable when
  a column is removed.
- Draft a KiroCrew Bot request from a connected folder with its path and
  current board columns already in the prompt.
- Preserve unsaved edits when switching notes or when an external writer
  changes the same file. Existing folders and Markdown files carry forward.

Requires KiroCrew 0.12.0 or later.

## 0.0.4 - 2026-11-10

- Use Quartizo’s gem icon in the KiroCrew app catalog and sidebar.

## 0.0.3 - 2026-11-10

- Show **Ask a Bot or agent** directly on each connected folder card.

## 0.0.2 - 2026-11-09

- Add, rename, reorder, and remove board columns per connected folder. The
  first column is the default for new tickets. Tickets in a removed column
  remain in **Needs repair** until moved or the original status ID is restored.
- Start an unsent notes request from Settings and choose a Bot or agent in
  KiroCrew chat. Copy the same folder-specific instructions into an existing
  conversation.

## 0.0.2-rc.0 - 2026-11-09

### Updated interface

- The Tasks board shows column counts, checklist progress and a compact menu
  for reordering cards, copying note names and removing tickets.
- TODOs groups tasks by note, with search and completion filters at the top.
  Click a TODO's label to update its checkbox in the source note.
- Settings separates connected folders from the add-folder form. All three
  views adapt to narrow layouts and KiroCrew's light and dark themes.
- Cancelling a pending note preview discards its response.

### Fixed after editable-companion review

- Enforce the native save-guard runtime prerequisite with prerelease-aware
  version checks; unknown/old hosts remain readable and refuse writes.
- Preserve explicit YAML document terminators during promotion and validate
  transformed metadata before publication.
- Serialize folder sharing/removal with mutations and revalidate queued
  migrations and publication against current registration.
- Validate migration output using uniform LF notes, with previewed
  normalization and unchanged legacy backups. Preview and rank maintenance
  resolve renamed files by persistent IDs for resumable recovery.
- Preserve per-workspace drafts across tabs and form modes; reject self-drops
  and make ordering maintenance available after creation/promotion exhaustion.
- Reuse hash-checked identity metadata and defer expensive cold inventories
  before publication. Add committed browser regressions alongside unit tests.

### Added: editable Kiro Notes companion (2026-11-06)

- Create ticket notes, promote existing notes after a source preview, move
  cards by status or position, and remove ticket properties while keeping the
  note. TODO controls update their exact source checkbox independently.
- Whole-file hash checks, byte-preserving YAML edits, live cross-vault
  duplicate checks, confined atomic writes and stale/incomplete-state refusals.
- Durable resumable ordering maintenance, including explicit reconciliation
  that preserves intervening external note edits.
- Previewable legacy-card conversion with SQLite/JSON backups, preserved
  identities and links, crash recovery and final verification. Legacy rows
  and linked notes are retained.
- `minKiroCrewVersion: 0.12.0`; native Notes needs its content-hash save fix
  and a reloaded editor page. Rebuilt UI bundle. The following read-only
  delivery notes describe the preceding implementation.

### Changed: Quartizo is now only a read-only Kiro Notes companion

- **Three tabs:** Tasks (the board of ticket notes), TODOs and Settings.
  Clicking a card or TODO opens Kiro Notes; each has a **Copy name** button.
  Settings adds a folder already shared with Kiro Notes (one request), can
  unshare it, rebuild its index or remove it.
- **TODOs follow native Kiro Notes' rules** line for line (its frontmatter
  regex, `\n` splitting, ``` fences, tables, `- [ ]`/`- [x]` only), so both
  list the same checkboxes. `*`/`+`/numbered items, `[X]`, `~~~` fences, table
  rows and CRLF lines are no longer TODOs; an indented `- [ ]` line now is.
  Index version 4 re-parses existing indexes.
- **Removed:** the notes editor and preview, database task board, Chat tab,
  Git view and Agents monitor, with their backend routes (`/note`, `/rename`,
  `/delete`, `/notes`, `/tasks*`, `/repos*`, `/slots`). The database keeps the
  old tables (nothing is dropped). Removing a folder that still has old
  database tasks shows their count and deletes them only once confirmed
  (`DELETE ...?deleteOldTasks=1`, otherwise 409 `has_old_tasks`).
- **Permissions:** `app.json` no longer requests `/api/chat`.
- **Dependencies:** markdown-it-py and mdurl are no longer vendored (only
  ruamel.yaml); the UI no longer depends on markdown-it, and its bundle has no
  third-party code.
- Request bodies are capped at 64 KiB.

### Fixed

- The companion scan worker no longer dies when recording a failed scan also
  fails (views stayed "scanning" forever).
- Adding a shared folder is one insert, so it can no longer end up registered
  but unshared; a non-boolean `companion` is refused.
- Removing a folder stops its running scan; unexpected backend errors answer a
  JSON 500 instead of dropping the connection.
- macOS CI: a spike test used a non-canonical temp path (`/var` is a symlink).
- Settings clears a stale load error after a successful reload; cards show the
  file name when their title differs from it.

### Added

- **Kiro Notes companion, read only** (release 1's first delivery,
  [plan](markdown-tickets-plan.md#update--2026-10-20-read-only-companion-first-with-clickable-sources)).
  A workspace can be switched to companion mode for a folder also attached in
  native Kiro Notes. Quartizo then only reads it: the Tasks tab shows its
  ticket notes (frontmatter `type: ticket`) by status and rank with a Needs
  repair lane, and a new TODOs tab lists the Markdown checkboxes of every
  companion folder. Both come from a rebuildable index that is reconciled by
  content hash (so timestamp-preserving edits are seen), swapped in by
  generation, and keeps last-known rows instead of inferring deletions from
  incomplete scans. Selecting an item shows its path, line and heading, with
  **Open Kiro Notes** (app-level navigation only: exact note targeting is not
  supported by Kiro Notes).
- The backend now vendors three pure-Python, MIT-licensed parsers from
  hash-pinned wheels (`backend/_vendor/`): ruamel.yaml 0.19.1, markdown-it-py
  4.0.0, mdurl 0.1.2. Nothing is installed; `backend/vendored.py` refuses
  copies loaded from anywhere else (the 0.10.0rc4 gateway venv has
  markdown-it-py 4.2.0) and `tests/backend/test_vendor.py` checks the tree
  against its manifest. Re-create with `scripts/vendor_parsers.py`.

### Changed

- Every note write route (`POST`/`PUT /note`, `/rename`, `/delete`) refuses a
  companion workspace with 409 `companion_read_only`; its notes open read-only.
- `GET /api/workspaces` items gain `companion`.

### Migration notes

- **Migration 6** (forward-only) adds `workspaces.companion` (default off) and
  the derived `companion_generations`, `companion_index`, `companion_notes`
  and `companion_todos` tables. Existing workspaces, tasks and notes are
  unchanged; nothing is converted.
- An older backend still starts against a migrated DB (it ignores the new
  column and tables), but it no longer refuses note writes in companion
  folders. Restore the pre-upgrade backup to go back, as below.

## 0.0.1 - 2026-10-20

First release. Written against KiroCrew `f62ab4fd`, verified against
**kirocrew 0.10.0rc4** (see [compatibility.md](compatibility.md)). `app.json`
is at version 0.0.1. License: MIT.

### Added

- **M0 (QTZ-001..003).** App Kit manifest and routed page, Vite lib-mode bundle
  with host externals, stdlib Python backend verifying the gateway's signed
  proxy (`X-KiroCrew-Proxy` HMAC and signed principal, replay refusal, owner
  only), and a Chat tab with a page-created session in `ChatEmbed`.
- **M1 (QTZ-004..006).** Workspaces: registered folders with fd-based path
  confinement; Markdown notes API (list, search, read, create, update with
  hash conflicts, rename, delete to `.trash`, atomic writes); notes UI with
  editor, split/preview, sanitized Markdown.
- **M2 (QTZ-007).** Explicit note context (selection or whole note) handed to a
  per-workspace chat session, or to the full chat as an unsent draft.
- **M3 (QTZ-008, 009).** Per-workspace task metadata in SQLite and a Kanban
  board with ordered and keyboard moves, note/session links, agent-prompt
  preview, JSON import/export.
- **M4 (QTZ-010, 011).** Read-only Git view of several registered
  repositories: status and diff through hardened git, with a keyboard-driven
  changed-files list and diff viewer. Quartizo never stages, commits or writes.
- **M5 (QTZ-012).** Read-only Agents tab: Quartizo's sessions, tool calls,
  errors and subagents, with bounded polling and stale markers.
- **M6 (QTZ-013).** Release hardening: ruff lint, `make check`, CI on
  ubuntu and macOS (Python 3.12/3.13, Node 22) with a `ui/dist` drift check,
  consolidated threat model, compatibility matrix, install docs and
  dependency audit.

### Fixed during M6 (found by macOS CI)

- `ui/src/agents.ts` renamed `agentsModel.ts`: it clashed with `Agents.tsx` on
  case-insensitive filesystems.
- Backend start no longer stalls on a reverse-DNS lookup in
  `HTTPServer.server_bind`.
- Git runner on macOS: `RLIMIT_DATA` is applied on Linux only (macOS rejects
  it), and the real git behind the `/usr/bin/git` Xcode shim is found with
  `xcrun --find git` (the shim cannot run under `RLIMIT_NPROC=0`).

### Migration notes

- The backend keeps its data in `quartizo.sqlite3` under
  `$KIROCREW_HOME/apps/quartizo/data/` (default
  `~/.kiro/crew/apps/quartizo/data/`).
- **DB migrations 1-5 are forward-only and applied automatically** at backend
  start, each in one transaction and recorded in `schema_migrations`:
  1 workspaces, 2 never-reused ids and workspace `uid`, 3 tasks, 4 Git repos,
  5 recorded sessions. There are no down migrations.
- **Back up `quartizo.sqlite3` before upgrading** (stop the app first, or copy
  the file with `sqlite3 quartizo.sqlite3 ".backup backup.sqlite3"`).
- Updating through `kirocrew app uninstall` clears the trust for the app
  (measured on 0.10.0rc4): re-trust before re-enabling. Data in `data/` is
  kept. See the README.
- `app.json` permissions are unchanged since M0 (`/api/chat`,
  `/apps/quartizo/api`), so an update needs no new approval.

### Rollback notes

1. Disable the app and stop it.
2. Restore the backed-up `quartizo.sqlite3` over the data-dir copy (a newer
   schema cannot be read by an older backend).
3. Install the older version of the app, then re-trust and enable it.
4. Notes are plain files and were never converted; nothing to restore there.
   Task data created after the backup is lost with the restore (export tasks
   as JSON first if you need them).

### Known limitations

See [compatibility.md](compatibility.md) ("Not verified" and "Known behaviour
and limits") and the residual risks in [threat-model.md](threat-model.md):
POSIX only, no chat reply verified (no `kiro-cli` on the test host), Tasks,
Git and Agents tabs not yet checked in a real host, dev toolchain advisories
([dependencies.md](dependencies.md)).
