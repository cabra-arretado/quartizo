# Architecture

```
dashboard page (ui/dist/index.mjs, rendered by the host)
  App.tsx          in-page tabs, workspace switcher, and return from linked notes
  Companion.tsx    editable ticket board and TODO lists
  Notes.tsx        folder tree, title/path search, Markdown editor and preview
  Settings.tsx     preferences, folder administration, and board columns
  usePreferences.ts typed preferences, legacy migration, and browser fallback
  companionApi.ts  typed client for the backend, failures, timeouts, lanes, index wording
  noteNav.ts       workspace ID and note path for exact navigation
  ui.tsx           shared styles, ErrorLine, storage
        |
        | same-origin fetch, owner cookie (gateway signs + forwards)
        v
backend (stdlib HTTP, vendored ruamel.yaml, optional native file events)
  server.py      HMAC + signed principal (owner-session only), routing
  workspace.py   root registry, path validation, fd-based no-follow opens
  preferences.py owner-scoped SQLite preferences and atomic updates
  companion.py   worker + shared rebuildable index (generations and changed paths)
  note_watcher.py  native directory event adapter
  companion_write.py  shared write lock, exact byte patches, atomic publication, rank journals
  legacy_migration.py preview and snapshot verification, backups, resumable conversion journals
  mdsource.py    one note -> ticket fields, title, checkboxes (Kiro Notes' line rules)
  vendored.py    loads ruamel.yaml from backend/_vendor only
  db.py          sqlite3 registry + companion index + migrations ($KIROCREW_HOME/apps/quartizo/data)
        |
        v
plain .md files in registered folders
```

The views check index status while visible and load results as needed. Chat (once
visited), Tasks, Notes, and TODOs stay mounted across tab switches so drafts,
searches, and in-flight writes survive navigation.

> **History.** Quartizo started as a notes editor with a database task board,
> a chat tab, a Git view and an agent monitor (M1-M5); that chat tab was later
> removed and a new one came back (see [Chat](#chat)). The sections below
> from "Editor" to "Agents" describe that original design. The current Notes
> tab uses the Markdown-ticket data model and shared index described below.

## Pages and routing

`app.json` keeps its single `ui.pages` entry (`/apps/quartizo`). Every
builtin app in 0.10.0rc4 declares exactly one page. Extra pages would each
add a sidebar entry, and the host's handling of sub-routes was not verified.
Chat, Tasks, TODOs, Notes and Settings are **in-page tabs** (`role="tablist"`,
arrow keys switch). The grants are `/apps/quartizo/api`, the app's own backend,
and `/api/chat`, used only by the Chat tab (see [Chat](#chat)).

## Chat

The Chat tab is the default tab. It talks to the Notes agent (`quartizo-notes`)
in one Workspace, using KiroCrew's `ChatEmbed` for the transcript, approvals and
composer. The backend has no part in it: the page calls `/api/chat` directly
through the SDK. The decision is recorded in
[ADR 0001](adr/0001-embed-kirocrew-chat-per-workspace.md); terms are in the
[glossary](../GLOSSARY.md).

**Data flow.** Each Workspace has at most one current Conversation, stored by
Workspace `uid` in the `conversations` preference as `{key, path, context}`:
the KiroCrew slot key (`quartizo-w<uid>-<time>-<rand>`), the folder path it was
created for, and a digest of the context it last received. An empty `key` means
none. A Workspace with no Conversation, or whose folder changed, shows the start
screen. The first message then runs, in order:

1. `POST /api/chat/slots` creates the Conversation (`agent_kind: "template"`,
   so KiroCrew refuses a missing Notes agent) and the key is stored at once.
2. `GET /api/chat/slots/{key}?limit=1` confirms it exists. `POST /api/chat`
   would silently recreate a missing slot, so this check comes first.
3. `POST /api/chat/slots/{key}/context` queues the **hidden context**: the
   folder path, Workspace name, board column IDs and a request to write note
   paths as absolute paths (only absolute paths reach `onFileOpen`). A note
   handed off from Notes adds a second, shorter entry naming that note, which
   KiroCrew drops after a day if no message consumes it.
4. `POST /api/chat?ws=1` sends the message. The next message consumes the
   queued context; the transcript does not show it.

Once a Conversation has a message, the embed shows it and later sends go
through `ChatEmbed`'s `onSend`, which runs steps 2 to 4. If any step before the
send fails, nothing is sent: without the context the agent would work in its
default folder. Step 3 sends the Workspace context only until a message carrying it goes out, and
again when its digest changes. A failed attempt queues it again, because a
restarted gateway forgets what an earlier one queued. A repeat is harmless. The note entry is queued only with the message it
was handed off for, and the chip is cleared once that message is delivered.

**Turns and review.** Around step 4 the page also tracks the Notes agent's turn
for [note history](#note-history). Before the send it calls `POST turns` with
the Conversation key and adds a hidden context entry `Quartizo turn: <id>`, so
the agent can pass the ID to the notes helper (`--turn`). If that call fails the
message is still sent, without attribution. When the turn stops, the page reads
the transcript row's `meta.file_changes` paths (each checked again as a note path
inside the Workspace), sends them to `POST turns/{id}/end`, which relabels the
turn's `during-agent` versions of those paths as `agent`, and shows a strip under
the transcript. **Review** opens a dialog with a line diff per note, lint
findings, **Open in Notes**, and **Undo** per note or for all of the agent's
changes (undo is a restore, so it is itself recorded and can be undone). Undo
refuses a note that changed since the agent wrote it. The backend waits about
10 s after a turn ends before it stops tagging disk changes as `during-agent`,
and the page waits as long before loading the changes, so late writes are not
lost.

The page polls `GET /api/chat/slots/{key}?limit=1` every 5 s while Chat is
visible. A Conversation that is running, stopping or waiting for approval
disables **New chat**. A 404 clears the stored key and the next message starts
a new Conversation. A 403 shows the permission message and the other tabs keep
working. A failure to read status allows **New chat** with a warning.

**Skills.** `backend/skills.py` keeps the owner's skills as Markdown files:
personal ones in `<data>/skills/`, a folder's in `<root>/.quartizo/skills/`
(the folder's win on the same short name). Frontmatter holds `name`,
`description`, `triggers` and `enabled: false` when off; the body is the
instructions. The owner-only `/api/skills` routes list, read, create, save and
delete them with hash checks, using the same fd-relative helpers as notes.
**Settings → Skills** (`SkillsSettings.tsx`) edits them. In Chat, the pane
loads the list when it becomes active and when the **Skill** menu
(`SkillPicker.tsx`) opens. `chatSkills.ts` builds two context entries: a
catalog of the enabled skills for the folder, appended to the Workspace
context so a change in the list re-queues it, and, for a picked skill, a
`<quartizo-skill>` entry queued after the note entry with the next message only.
The agent reads catalog entries with `fs_read`, because running the helper
would need an approval each time. The research and the KiroCrew-native
alternative are in [chat-skills-research.md](chat-skills-research.md) and
[handoff-kirocrew-app-skills.md](handoff-kirocrew-app-skills.md).

**Links.** `onFileOpen` receives an absolute path from a reply. Quartizo opens it
in Notes only if it is a `.md` file inside a connected Workspace (the longest
matching root wins); otherwise it shows a message.

**Start on.** `startOn` now defaults to `chat`. The backend moves an owner's
stored `startOn` once: `last` (or absent) becomes `chat`, an explicit tab is
kept, and the server then sets `chatStartMigrated` so the move never repeats.
Choosing **Last used tab** afterwards is respected. The browser cache carries the
same marker, so an old cached `last` cannot undo the move. Removing a Workspace
also drops its `conversations` entry.

## Editor: plain `<textarea>` (not CodeMirror 6)

Only the host's eight import-map modules are external (`HOST_MODULES` in
`ui/vite.config.ts`). Anything else we import is bundled into
`ui/dist/index.mjs`.

| | `<textarea>` | CodeMirror 6 |
|---|---|---|
| Bundle cost | 0 | Measured with esbuild (minified): `codemirror` 6.0.2 `basicSetup` + `@codemirror/lang-markdown` = **613 KB, 208 KB gzip**. A hand-trimmed setup is smaller but still several hundred KB. For scale, the whole M1 bundle with markdown-it is 173 KB (60 KB gzip) |
| Host sharing | n/a | Not in the import map, so every app that uses it ships its own copy |
| Line endings | Normalizes to LF (HTML "API value") | Also normalizes by default (`lineSeparator`) |
| IME, spellcheck, a11y, undo | Native | Good, but its own implementation |
| Markdown highlighting, folding, vim keys | No | Yes |

**Choice: `<textarea>`.** M1 needs correct editing of real files more than
rich editing. CodeMirror would more than quadruple the bundle for syntax
highlighting, and it would not fix the line-ending problem either. Line
endings are handled explicitly instead (`lineEndings.ts`): LF and CRLF files
are edited as LF and written back in their own style, so an edit round-trips
byte for byte. A file that **mixes** styles (or uses lone `\r`) cannot
survive any normalizing editor, so it opens read-only with a notice.
Revisit if highlighting becomes a requirement; the editor is one element in
`NoteEditor`.

**Editing aids** (all plain text, none touches the file until Save):

- `[[` suggests notes by title or path (`suggest.ts`), `#` suggests tags from
  the index, and `/` at a line start opens an insert menu (`insertMenu.ts`:
  heading, task, table, code block, link to note, date and so on). They share one
  popup (`SuggestPopup.tsx`, positioned from `textareaCaret.ts`). Inserted text
  goes through `execCommand('insertText')` so native undo keeps working.
- **Find and replace** (`FindBar.tsx`, `findReplace.ts`): match case, whole
  word, replace one or all, as one undo step.
- **Properties pane** (`PropertiesPane.tsx`): frontmatter as a table above the
  Rendered view. Edits go straight to disk through `POST properties` with the
  file's hash, so the pane is read-only while the note has an unsaved draft.
  Only scalars and lists of scalars are editable; anything else says "Edit this
  in Raw". A ticket's `id`, `type` and `order` are protected, and its status uses
  the board's columns.
- **Rendered/Raw** keeps your place (the first source line in view) when you switch.

## Markdown preview

`markdown-it` 15.0.2 (its prebuilt minified ESM build, `markdown-it/browser`),
configured for untrusted input. See [threat-model.md](threat-model.md) §3. It
was chosen over `marked` + DOMPurify because sanitization happens while the
HTML is generated (html disabled, URL allowlist), not by cleaning HTML after
the fact. It runs without a DOM, so the XSS tests run in plain Node.

## Conflict UX

Every save sends the hash of the content last read or saved. On 409 the
editor keeps the user's text and shows a notice with three choices:

- **Reload from disk**: discard mine and load the current file.
- **Keep editing**: hide the notice. The base hash is unchanged, so the next
  save conflicts again.
- **Overwrite with my version…**: an explicit decision that only *arms* the
  next Save with the hash now on disk (or re-creates a deleted note).

Nothing is ever overwritten automatically (`editorDoc.ts`, tested).

**Byte-for-byte.** Opening a note, editing one block, toggling a task, or saving
unchanged content never alters bytes you did not edit (BOM, CRLF and trailing
whitespace included), and an unchanged save does not touch the file; this is
pinned by `ui/test/roundtrip.test.ts` (fixtures in
`ui/test/fixtures/roundtrip/`) and
`test_saving_identical_content_does_not_rewrite_the_file` in
`tests/backend/test_companion_write.py`.
Delete asks for confirmation inline, and a rename onto an existing note asks
again before sending `overwrite` + `confirm`.

## Projects and tasks (M3)

**Decision: one project is one registered workspace**, keyed by the
workspace `uid` (`tasks.project_id = workspaces.uid`, a foreign key).

- It is the simplest model that matches what already exists. A workspace is
  already the unit of confinement (note paths are relative to it), of the
  chat session (`quartizo-w<uid>-…`, M2) and of the UI selection. A task's
  `note_ref` and `slot_id` only make sense inside one workspace, and with
  this model they can be validated against it.
- The `uid`, not the numeric id, is the key for the same reason as the M2
  chat: it is random and never reused, so a later registration can never
  inherit the tasks of an earlier one.
- No extra registry, no project CRUD and no project picker. Several projects
  per workspace, or a project that spans folders, can be added later as a
  `projects` table whose default row per workspace keeps today's ids.
- Removing a workspace would orphan its tasks, so the FK cascades and the
  backend refuses the removal (409 `project_has_tasks`) unless the caller
  asks to delete the tasks too. The UI says how many and offers an export
  first.

**Storage.** `db.py` migration 3 adds `tasks` with a `CHECK` on `status` and
an index on `(project_id, status, sort_order)`. Every write is one `BEGIN
IMMEDIATE` transaction (`db.transaction`), so the version check, the write
and any reindex happen under the write lock. `sort_order` is an integer
index, rewritten densely (0..n-1) for the source and target columns in the
move's transaction. Fractional keys would avoid touching siblings, but a
column holds at most a few hundred cards, a dense reindex is a handful of
`UPDATE`s, and integers never run out of precision. Siblings that are only
reindexed keep their `version`, so an open edit of a neighbour does not
conflict.

**Concurrency.** `version` (an integer bumped by each write), not
`updated_at`: a millisecond clock can repeat, and the client never has to
compare times. A stale update, move or delete gets 409 `stale` with the
current task.

**Status vs runtime state.** `status` is set only by the user, through
`/move`. The backend has no chat client at all, so it cannot infer or store
a runtime state; the UI shows a linked session's state read-only next to
the human status.

## Board UI (M3)

- **Tabs.** Tasks sits between Notes and Chat on the same page, mounted on
  first visit and then kept (hidden) like Chat. It shows the board of the
  workspace selected in Notes, so there is one selection on the page. App
  relays two things: Notes reports its workspace and open note
  (`NotesState`), and Tasks sends Notes a one-shot request (`NotesRequest`,
  by `seq`) to select a workspace and open a note or the chat column. A
  switch asks first when the open note has unsaved edits.
- **Drag and drop: native HTML5**, no library. A drag carries the task uid
  under a private MIME type (`application/x-quartizo-task`), so drops from
  elsewhere are ignored. The drop index comes from the card midpoints
  (`board.dropIndex`). A DnD library (not measured here; dnd-kit and similar add
  tens of KB) would add touch and animation, but nothing the board needs, and
  it would ship inside our bundle, since the host import map does not have
  one. The bundle is now 225 KB (74 KB gzip).
- **Keyboard.** Each card has ← ↑ ↓ → buttons with labels such as
  "Move “x” to Ready" (`board.moveLabel`). Impossible moves are disabled.
  Focus returns to the same button on the moved card.
- **Optimistic moves.** `board.applyMove` mirrors the backend reindex
  exactly. The board updates at once, then takes the server's list. On a
  failure it reverts, and on 409 `stale` it reloads and says so.
- **Edits.** The detail form edits title and description against the
  version it was loaded from. A newer version with the same title and
  description (a move, a link change) is adopted silently. Anything else
  is a real conflict, handled like the note editor (Reload, Keep editing,
  Overwrite…). Link and unlink are immediate PATCHes on the live version.
- **Agent prompt.** `taskContext.formatTaskContext` builds the block:
  header, framing line, a description fence it cannot close, a hard 8 KB
  cap with the cut stated. It reuses `context.ts` helpers. The block is
  shown first. *Open in full chat as draft* calls
  `openChat({slotKey?, message, autoSend: false})`. The session is the
  task's linked session, else the workspace chat, else a new chat. The
  board has no other path to the chat API, and a move calls only
  `POST .../move` (tested).

## Git, read only (M4)

**Repos are their own registry** (`repos`, migration 4), not a property of
a notes workspace. A notes workspace is a folder of `.md` files that
Quartizo writes; a repo is a folder Quartizo only reads through `git`.
Coupling them would force one to be the other (a vault that is not a repo,
a repo that has no notes). Same id/uid scheme as workspaces.

**Overlap decisions.**

| Case | Decision | Why |
|---|---|---|
| Repo overlaps the KiroCrew home or the data dir | Refused | Same as workspaces: secrets and agent state |
| Same path (or same inode) twice | Refused, 409 `repo_exists` | One registration per repo |
| A notes workspace inside a repo, a repo inside a workspace, or one folder as both | **Allowed** | Read-only Git cannot alias or clobber a note write. The note confinement (hidden segments, no `.git` access) is unchanged |
| A nested repo or a submodule inside a registered repo | **Allowed**, as a separate registration | They are separate repositories. The outer repo's status shows a nested repo as an untracked `dir/` and a submodule as one entry, and descends into neither |
| A subfolder of a repo | Refused, 400 `not_repo_toplevel` | Status and paths are relative to the top level |
| A bare repo, or the `.git` folder itself | Refused | No work tree |

**Layouts.** Linked worktrees (`.git` is a `gitdir:` file) and submodule
checkouts can be registered; `info.gitDir` says which. A `.git` symlink is
refused. Submodules are shown, not descended into
(`--ignore-submodules=dirty`): a changed submodule commit appears as one
entry (`submoduleCommitChanged`) and its diff is `Subproject commit …`;
changes inside the submodule's own work tree are not looked at, because
that would run git there. Ignored files are not listed
(`--ignored=no`), and an ignored path cannot be diffed (404). Untracked
folders are listed as `dir/` (`--untracked-files=normal`), not expanded.
Renames come from `--find-renames` for staged changes (index vs HEAD); a
work tree rename that is not staged shows as a deletion plus an untracked
file, which is what git itself reports.

**Status is parsed in the backend** (porcelain v2, `-z`), so the page gets
structured entries and never parses git output. Names that are not UTF-8
are shown lossy and marked `diffable: false`.

**Diffs** use plumbing (`diff-files -p`, `diff-index --cached -p -M`), which
reads none of git's diff UI config. Before the first commit, staged diffs
are against the empty tree. Untracked files have no git diff, so the
backend reads them itself (fd-relative, no symlink followed, 8 MiB cap) and
builds an all-added diff; a symlink shows its target string.

**Diff viewer.** Lines are classified by `diffView.parseDiff` (headers only
outside hunks, combined diffs from conflicts included) and rendered as
React text nodes with add/remove backgrounds. The viewer is a fixed-height
virtual list (`visibleRange`, 18 px rows), so a 512 KiB diff (about 30 000
lines) keeps a few dozen rows in the DOM; parsing it takes a few
milliseconds (tested under 500 ms in Node). Long lines scroll sideways
(`white-space: pre`), no wrapping, so row heights stay fixed.

**No stage, commit or task-branch link** in M4. `branch_ref` on tasks was
not added: the task schema, import format and board UI would all need it,
which is more than "cheap"; the repo `uid` is ready to key it later.

## Agents, read only (M5)

See [m5.md](m5.md) for the gateway routes and the permission decision.

- **Source of truth is the gateway's own list and transcript.** The tab
  derives nothing the gateway does not say: `running` / `stopping` are its
  flags, `error` is a trailing error row, a tool is `ended` only when the
  row says so, and a silent session is `idle`, never "done".
- **Polling, not events.** The 0.10.0rc4 host relays only `mc:app:slots` to
  pages, so that hint just triggers an earlier poll. One `GET /api/chat/slots`
  every 5 s while visible; transcript reads (`limit=50`) only for the
  selected and the 12 most recent Quartizo sessions whose list fingerprint
  changed. Backoff and staleness rules live in `freshness.ts` (tested).
- **Visibility classes.** Quartizo-created sessions are the names the page
  generates; anything else the owner's list returns is shown read-only and
  never read in detail.
- **Cross-tab navigation.** App keeps one-shot requests (`AgentsRequest`,
  `TaskFocus`, `GitRequest`, by `seq`) and a short trail of tabs for "Back".
  Notes still owns the workspace selection; opening a task in another
  workspace asks Notes to switch first.

## Kiro Notes companion

Notes, Tasks and TODOs use the same registered folders and file writers.
Native Kiro Notes can also attach those folders. See the
[Markdown-ticket format](markdown-tickets-phase1.md).

- **Shared writes.** The original read-only delivery waited for native Notes'
  content-hash conflict guard. With that upstream fix merged, the editable
  companion uses source hashes, exact byte patches, confined file replacement,
  and serialization of its own writes. Native Notes remains an independent
  writer; its unsaved buffers are not accessible to Quartizo. File conflicts
  require a refresh rather than an automatic overwrite. The historical native
  failure is retained in phase 1 evidence.
- **Write service.** `CompanionWriter` serializes Quartizo mutations through
  one reentrant lock. Target hashes are checked before preparing a patch and
  immediately before atomic replacement; moves also recheck destination
  hashes. New files use no-clobber linking. Identity checks scan live files
  across all companion folders, fail closed on incomplete inventories, and
  retain only note metadata rather than the vault's contents. Duplicate lookup
  uses an inventory counter. YAML patches use parser node byte spans, and TODO
  toggles reparse the production native grammar before replacing one byte.
  Folder registration, unsharing and removal use the same lock as writes;
  publication and queued migrations also refresh their scope authorization.
  The production server checks the installed host package version with
  prerelease-aware comparison before enabling writes, independently of the
  gateway's permissive manifest check. Unknown or unfixed versions stay
  browsable with `writeBlocked` surfaced in status and controls.
  Fresh byte hashes can reuse a bounded identity metadata cache or a matching
  current-version index row. Cache misses parse metadata only. A five-second
  cold-inventory budget defers to background indexing before publication.
- **Durable maintenance.** Rank exhaustion is explicit. Column rebalancing
  records each path, identity, before/after hash and proposed rank under
  `data/ticket-maintenance/`. A restart recognizes already-applied hashes.
  Conflicting external edits pause the journal; explicit reconciliation keeps
  the current contents and changes only the planned ordering scalar. The
  journal is removed only after all resulting files are verified.
  Journal paths are reconciled by unique persistent IDs after a rename;
  duplicate identities refuse recovery rather than guessing a file.
- **Legacy migration.** Preview derives a plan hash from full legacy rows.
  A SQLite backup and JSON export precede all note creation. Each old card
  becomes a separate deterministic note preserving its UID, status, relative
  order, description, linked note and session. `data/migration-<uid>.json`
  records planned hashes and verified steps. Legacy rows are never deleted;
  incomplete conversion disables ordinary writes. Retry creates no duplicate
  files, and completed conversion never rewrites a later user edit. Recovery
  journals and backups are application state, separate from `companion_*`.
  Preview uses the same ID resolution as execution so renamed, edited outputs
  expose the required consent. Generated notes consistently use LF and must
  pass production parsing; normalization is disclosed and backups retain the
  original database strings.
- **Per-folder opt-in.** Settings enables the index when it adds a folder.
  Turning off **Show in Quartizo** drops its index. Removing forgets it. A folder that still has
  tasks from the removed database board shows their count, and removing it
  deletes them only after that confirmation.
- **Files are authoritative; the index is derived.** `companion.py` scans
  with fd-relative, no-follow opens. A reconciliation reads and hashes every
  note, re-parses changed hashes, and atomically swaps in a new generation. A failed
  root keeps the previous generation; an incomplete scan or an unreadable note
  keeps last-known rows (`retained`), so nothing is inferred deleted from
  damaged or missing input. Interrupted generations are dropped at startup.
  Dropping every `companion_*` row and rebuilding gives the same results
  (tested).
- **One worker.** Filesystem events and successful edits enqueue the affected
  paths. The worker batches updates and publishes changed notes and TODO rows
  in one transaction. Startup, occasional reconciliation and manual refresh
  repair missed changes. Without native events it compares file metadata
  between reconciliations.
- **Parsing.** `mdsource.py` reads frontmatter as YAML nodes (never
  reserialized) with Quartizo's own lenient delimiter rule, which also gives
  the title (first `# ` heading, else the file name). Checkboxes and their
  headings follow Kiro Notes' Preview rules line for line (frontmatter regex,
  `\n` splitting, ``` fences, tables, `- [ ]`/`- [x]`, list rails with tab
  stops), so both list the same TODOs. Unreadable metadata that still says
  `type: ticket` puts the note in the repair lane instead of hiding it.
- **Duplicates** are computed at query time over every companion workspace and
  reported on every copy; nothing is merged.
- **Navigation.** Cards and TODOs open the exact source in Quartizo's Notes
  tab using its workspace ID and relative path. Notes lists paths and titles
  from the index and reads the Markdown source when the user opens a file.
- **Wikilinks.** Preview resolves each link within the selected workspace.
  The shared index stores outgoing link targets during each note update.
  A per-note read resolves backlinks against the same workspace and returns
  up to 200 source notes.
- **Wikilink aliases.** `[[target|alias]]` links to `target` and shows `alias`;
  the first `|` splits them. The resolution rules live in
  [markdown-tickets-phase1.md](markdown-tickets-phase1.md) and are implemented
  twice, in `backend/note_links.py` and `ui/src/wikilinks.ts`. Both test suites
  run the same cases from `tests/fixtures/wikilinks.json`, so they cannot drift.
- **Tags.** `mdsource.py` lists a note's tags by Kiro Notes' rules (frontmatter
  `tags`, then inline `#tag` after code is blanked, unique, NFC). The index
  stores them in `companion_notes.tags` (migration 11, `INDEX_VERSION` 7, so
  existing rows are re-parsed on the next scan). `tests/fixtures/tags.json` is
  generated from Kiro Notes' own parser by `scripts/gen_tags_fixture.py` (run by
  hand with KiroCrew 0.14.0rc3's interpreter, never in tests); the index and the
  preview rule in `ui/src/tags.ts` are both tested against it. The preview shows
  tags as chips, and the Notes sidebar can filter by tag.
- **Properties and lint.** `frontmatter_patch.py` reads and patches simple
  frontmatter values by byte span, never reserializing, and refuses any result
  that does not read back as intended; `patch_scalar` is built on it. It backs
  `GET/POST /api/workspaces/{id}/properties` and the notes helper's
  `set-property` and `unset-property`. `note_lint.py` checks one note or a
  folder (invalid UTF-8, control characters, mixed endings, parser diagnostics,
  unknown status, duplicate IDs, dead or ambiguous links, ignored checkboxes)
  for `GET .../lint` and the helper's `lint`.
- **Move and rename.** `POST .../notes/move` (`path`, `newPath`, optional
  `expectedHash`, `updateLinks`) and `GET .../notes/move-preview` (what links
  would change, and which notes would be skipped). The note is hard-linked at
  the new path (no clobber, no symlink followed) and only then unlinked at the
  old one, so bytes, mode and timestamps are kept. With `updateLinks`,
  `plan_link_rewrites` edits only link targets: a path link to the moved note
  becomes the new path; any other link is kept if it still resolves to the same
  note, else it becomes that note's path (so a name the move made ambiguous gets
  a path). Aliases, spacing and links in code are untouched. A linking note that
  changed since planning is reported in `skipped` rather than overwritten. Every
  write is a history row.

## Note history

`backend/history.py` keeps recent versions of every note in
`data/history.sqlite3` (tables `blobs`, `versions`, `turns`), separate from
`quartizo.sqlite3` so it can be deleted on its own. The files stay
authoritative; history only stores what the index worker and `CompanionWriter`
already hold. Blobs are zlib-compressed and keyed by SHA-256, so identical
content is stored once.

- **Sources.** `quartizo` (saves from the app), `restore`, `agent` (the notes
  helper, or a turn's file written by the Notes agent), `during-agent` (a disk
  change seen while a turn was open, until the page names the notes the agent
  wrote), and `disk` (any other change the index sees). The first scan of a
  folder records a hidden `baseline` that is never listed.
- **Limits.** A note over 1 MiB gets a version row without content. A version is
  kept 30 days from when it was replaced by a newer one, and the stored blobs of
  a folder are capped at 250 MB; the oldest go first.
- **Per folder.** `workspaces.keep_history` (migration 10, default on),
  `PUT /api/workspaces/{id}/keep-history`. Turning it off deletes that folder's
  history, and the switch applies only to folders shown in Quartizo. Removing a
  folder also deletes its history.
- **Never blocks a save.** A history failure is logged and counted;
  `historyErrors` in `/api/status` shows the count. A disk change the backend sees
  late for a path a turn lists is labeled `agent`.
- **Endpoints** (under `/api/workspaces/{id}/`): `history?path=` (versions, newest
  first, paged), `history/content?path=&hash=`, `history/restore` (written through
  `CompanionWriter` with the hash guard, so it conflicts instead of overwriting),
  `POST turns`, `POST turns/{id}/end`, `GET turns/{id}/changes`.
- **Notes helper.** `quartizo_ticket.py` records its own writes through
  `record_for_folder` in the app data dir, without creating the store, with
  `--summary` (80 characters, shown in History) and `--turn` (from the chat
  context). Its write commands are `replace`, `append`, `set-property`,
  `unset-property`, `create` and `move`; reading commands include `links` and
  `lint`. All are hash-guarded and keep the BOM and line endings.
- **UI.** The Notes **History** panel lists versions with who made them, shows a
  diff against the current note or the previous version (`lineDiff.ts`,
  `DiffView.tsx`) and restores one. **Settings** has the per-folder
  **Keep note history** switch. Threats are in [threat-model.md](threat-model.md).
