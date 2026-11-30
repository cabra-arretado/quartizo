# Plan: ideas taken from OpenKnowledge

Status: implemented on branch chat-tab (2026-11-30), not yet released. Open
questions checked 2026-11-30 (see [Checked questions](#checked-questions)).

Still unverified: `file_changes` paths through Quartizo's grant on a 0.13.1
gateway; whether `ChatEmbed` already shows KiroCrew's file chips (see
`SHOW_INLINE_DIFF` in `ui/src/ChangesDialog.tsx`); `execCommand` undo in
KiroCrew's webview.

These features come from reading the public docs of
[OpenKnowledge](https://github.com/inkeep/open-knowledge) (GPL-3.0). We take
**ideas only**. Do not read their implementation files while building any of
this, and do not copy or closely paraphrase their code, tests or docs. Every
design below is written for Quartizo's own architecture (stdlib HTTP backend,
`CompanionWriter`, the derived index, the `<textarea>` editor, KiroCrew
`ChatEmbed`).

| # | Feature | Value | Size | Depends on |
|---|---|---|---|---|
| 1 | Note history, agent changes and undo | High | L | — |
| 2 | Precise edit tools for the Notes agent | High | M | 1 (for attribution), 6 (move) |
| 3 | Byte-for-byte guarantee and tests | Medium | S | — |
| 4 | Checking what the agent wrote | Medium | S–M | 1, 2 |
| 5a | `[[` wikilink autocomplete | Medium | S | — |
| 5b | Tags and `#` autocomplete | Low–Medium | M | — |
| 5c | `/` insert menu | Low | S | 5a (shared popup) |
| 5d | Find and replace in a note | Medium | S | — |
| 5e | Frontmatter properties pane | Medium | M | — |
| 5f | Rendered/Raw toggle: keep position | Low | S | — |
| 6 | Move or rename a note, updating links (and wikilink aliases) | Medium | M | — |

Suggested order: **3 → 1 → 6 → 2 → 4 → 5a → 5d → 5e → 5c → 5f → 5b**.
Item 3 is cheap and protects everything after it. Item 1 is the main feature.
Items 6 and 2 share the link-rewrite code. The 5x items are independent and can
go in any order.

Every item ends with `make check` green, `ui/dist` rebuilt and committed, and
updates to `docs/architecture.md`, `docs/threat-model.md` (where noted),
`docs/CHANGELOG.md` and `GLOSSARY.md` (new terms).

## Checked questions

Checked against the installed KiroCrew packages 0.13.0rc3 and 0.14.0rc3 in
`~/.kiro/crew-venv-*`. The code involved is the same in both.

**1. Does KiroCrew record which files the agent wrote? Yes, for its file
tools.** At the end of each turn, KiroCrew attaches `meta.file_changes` to the
turn's assistant row (`dashboard/chat_turn/file_changes.py`). It is a list of
`{path, before, after, truncated?, omitted_reason?}`. Files past the per-turn
cap are counted in `meta.file_changes_omitted_files`. KiroCrew's own "Files"
panel is built from these rows (`dashboard/session_files.py`).

- It covers `fs_write`, `fs_append` and `str_replace`. It does **not** cover
  files changed by shell commands (`execute_bash`), so the helper's writes
  (item 2) never appear in it.
- `before` and `after` are redacted (credential and URL scrubbing) and cut at
  200,000 characters per side, with at most 200 files per turn. So they can be
  used to say *which* files changed, but not to restore exact bytes. Quartizo
  still needs its own version store (1.1).
- The slot detail route that Quartizo already reads
  (`GET /api/chat/slots/{key}`) returns rows through the generic display
  redaction (`chat_utils_display._prepare_messages`). There is no app-specific
  removal of `meta` there. **Still to measure:** read a real turn's rows on an
  isolated 0.13.1 gateway, as `docs/compatibility.md` did for Chat, and confirm
  that `meta.file_changes[].path` arrives through Quartizo's grant, and whether
  paths are absolute.
- KiroCrew's chat UI renders these as file chips with diffs under the reply
  (`fileChanges` in the host bundle, unless `hideFileChanges` is set). The
  `ChatEmbed` in the Chat tab probably shows them too. **Still to check**
  visually. If it does, Quartizo's strip (1.6) should not repeat the diffs.

Effect on the plan: attribution in 1.2 is now exact for the agent's file tools
and for the helper. A separate "changed while the Notes agent was working" label is kept only for changes on disk that
neither source names.

**2. Does Kiro Notes have tags? Yes.** Native Kiro Notes (the built-in
`md-notebook` app, `apps/builtins/md_notebook/notes.py`, identical in 0.13.0rc3
and 0.14.0rc3) defines them:

- Frontmatter `tags:` as a **YAML list** only. Any other value is ignored. Each
  item is turned into a string and NFC-normalized.
- Inline tags: `(?:^|[\s(])#([^\W_][\w/-]*)`. The tag starts at a letter or
  digit in any script (so `#1` and `#2026` are tags) and continues through
  letters, digits, `_`, `/` and `-`, and also through combining marks, so
  `#हिन्दी` is one whole tag. NFC-normalized. It must follow the start of a line,
  whitespace or `(`. That excludes `# Heading` (space after `#`) and
  `http://x#frag`.
- Code is blanked before scanning: fenced blocks (a simple ```` ``` …``` ````
  match) and inline code spans.
- The result is unique tags in first-seen order, frontmatter tags first. They
  are case-sensitive.

Effect on the plan: 5b no longer defines its own syntax. It ports these rules
exactly, the way `mdsource.py` already ports Kiro Notes' TODO rules.

**Found along the way: wikilink aliases.** Kiro Notes accepts
`[[target|alias]]` (`WIKILINK_RE`), and resolves a target by frontmatter `title`
or else the file name. Quartizo's `wikilinks.ts` and `mdsource.py` treat `|` as
part of the target, so `[[a|b]]` never resolves in Quartizo. Items 2 and 6 now
handle aliases (see 6).

---

## 1. Note history, agent changes and undo

### Goal

After the Notes agent replies in Chat, the person can see which notes changed,
a diff for each one, and undo one note or all of them. Every note also gets a
**History** view in Notes: recent versions, who made each one, a diff, and
Restore.

### What exists today

- The Notes agent writes files directly with KiroCrew's `fs_write`
  (`agents/quartizo-notes.json`). Quartizo's backend never sees those writes,
  only their effects, through `note_watcher.py` and the index worker
  (`companion.py`).
- The index reads and hashes every changed note (`_index_paths`,
  `_replace_paths`), but keeps only metadata (`companion_notes.hash`), not
  content. So by the time a change is seen, the old bytes are gone.
- Quartizo's own writes all go through `CompanionWriter`
  (`companion_write.py`), which knows the path, the old hash and the new hash.
- The Chat tab knows when a Conversation is running (it polls
  `GET /api/chat/slots/{key}?limit=1` every 5 s, `chatSession.slotRunning`).
  The backend has no part in chat.
- KiroCrew records the files its file tools changed in each turn
  (`meta.file_changes` on the reply row), with redacted, cut copies. It does not
  record shell writes (see [Checked questions](#checked-questions)).

### Design

**1.1 Version store (backend).** Keep a copy of every note version the index
reads, so the previous version is always on hand when the next change arrives.

- New SQLite file `data/history.sqlite3`, separate from `quartizo.sqlite3`, so
  the main database stays small and history can be deleted on its own.
  New module `backend/history.py` owns it, with its own numbered migrations in
  the same style as `db.py`.
- Tables:
  - `blobs(hash TEXT PRIMARY KEY, size INTEGER, data BLOB)`: zlib-compressed
    note bytes, keyed by the same SHA-256 `companion_write.digest` already uses.
    Identical content is stored once.
  - `versions(id INTEGER PRIMARY KEY, workspace_uid, path, hash NULL, prev_hash
    NULL, seen_at, source, turn_id NULL, summary NULL)`. `hash` NULL means
    deleted; `prev_hash` NULL means created. Index on
    `(workspace_uid, path, id)` and `(workspace_uid, turn_id)`.
  - `turns(id TEXT PRIMARY KEY, workspace_uid, conversation_key, started_at,
    ended_at NULL)`: see 1.2.
- Where versions are written:
  - In the index worker, whenever `_replace_paths` reads a path whose hash
    differs from the active generation's row (or is new, or disappeared), call
    `history.record(ws, path, new_bytes, prev_hash, source="disk")`. The bytes
    are already in memory, so this adds a compress and an insert, no extra read.
  - In `CompanionWriter._finish` (after a successful atomic replace), record
    `source="quartizo"` with the bytes it just wrote. When the watcher later
    reports the same path with the same hash, `record` sees that the latest
    version already has this hash and does nothing. That is how a Quartizo
    write is not also counted as an outside change.
  - The first full scan of a workspace stores the current blob of every note as
    a baseline (`source="baseline"`, not shown in History). Without it the
    first change to any note would have no "before".
- Limits and retention, so the store cannot grow without bound:
  - Skip notes over 1 MiB (record the version row with `hash` and no blob, and
    show "too large to keep").
  - Prune on a timer in the worker: drop versions older than 30 days, except
    the latest one per path. Then drop blobs no version references.
  - A hard cap per workspace (default 250 MB of compressed blobs). Beyond it,
    prune the oldest non-latest versions first.
  - Removing a workspace or turning off **Show in Quartizo** deletes its rows
    (call `history.forget(uid)` next to `index.forget`).
- A setting **Keep note history** (on by default) in Settings → each folder. Off
    means no blobs for that folder and History says so.
- Failures: a history write error must never fail a note save or an index
  update. Log, count it in `status()`, carry on.

**1.2 Attribution.** Every version gets a `source`:

| source | How we know |
|---|---|
| `quartizo` | Written by `CompanionWriter` |
| `restore` | Written by a History restore (1.4) |
| `agent` | Named in the turn's `meta.file_changes` (KiroCrew file tools), or written by the helper's write commands (item 2) with the turn ID |
| `during-agent` | Seen on disk while a turn was open, but named by neither source (could be the agent's shell, or the person in Kiro Notes) |
| `disk` | Seen on disk at any other time (Kiro Notes, a text editor, sync) |

Turns group changes and tell Quartizo which transcript rows to read, even
though the backend has no part in chat:

- `POST /api/workspaces/{id}/turns` `{conversationKey}` returns `{turnId}`. The
  Chat tab calls it right before `POST /api/chat` in the send sequence
  (`chatView.ts` delivery, between the `context` and `send` steps). A failure to
  open a turn must not block sending. Then the turn's changes just show as
  `disk`.
- The index worker tags each `disk` version seen while a turn is open in that
  workspace as `during-agent` with that `turn_id`. The watcher reports up to a
  few seconds late, so a turn stays "open" for 10 s after it ends, for tagging
  only.
- When polling sees the Conversation stop running, the Chat tab reads the
  turn's rows (`GET /api/chat/slots/{key}?limit=N`, N enough to reach back to
  the message it sent, at most 500). From each assistant row it collects
  `meta.file_changes[].path`, plus a flag if `meta.file_changes_omitted_files` is
  above 0. It maps each absolute path to a workspace path with the same
  longest-root rule as `onFileOpen`. Paths outside the workspace, or that do not
  look like a path (redaction can change text), are dropped.
- Then it calls `POST /api/workspaces/{id}/turns/{turnId}/end`
  `{paths: [...], omitted: bool}`. The backend changes that turn's
  `during-agent` versions for those paths to `agent`. Helper writes are already
  `agent`. The page reads the transcript because the backend has no chat grant,
  and the backend doesn't trust the list beyond relabelling versions it already
  recorded: a path the index never saw change gets no version.
- The backend also closes any turn open for more than 30 minutes (without the
  list, so nothing is relabelled), and closes all open turns on startup.
- `during-agent` is shown as "Changed while the Notes agent was working". It is
  never shown as the agent's work, and `disk` changes are never hidden. If
  `omitted` is set, the strip says "KiroCrew listed only some of the files", so
  the person knows some `during-agent` entries may be the agent's.
- Until the 0.13.1 gateway measurement in [Checked questions](#checked-questions)
  confirms the paths arrive, build this behind the turn grouping: if no
  `file_changes` are found, everything from the turn stays `during-agent`, which
  is still correct.

**1.3 API.**

- `GET /api/workspaces/{id}/history?path=…&limit=50&before=<versionId>`: the
  versions of one note, newest first: `{id, hash, prevHash, seenAt, source,
  turnId, summary, hasContent}`.
- `GET /api/workspaces/{id}/turns/{turnId}/changes`: per path in that turn, the
  first `prev_hash` and the last `hash`, with counts of added and removed lines
  (computed on the backend with `difflib`, limited to 2 MiB per side).
- `GET /api/workspaces/{id}/history/content?hash=…&path=…`: one version's text
  (UTF-8 decode, 415 if not). It checks that a version row for *this workspace
  and path* has that hash, so a hash cannot be used to read another
  workspace's content.
- `POST /api/workspaces/{id}/history/restore` `{path, hash | null,
  expectedHash | null}`: see 1.4.

All routes go in `server.py` `_handle_writes`, behind the same owner check as
the rest. Paths are checked with `validate_relpath`.

**1.4 Undo and restore.**

- Restore always goes through `CompanionWriter`, with the current hash as the
  expected hash. If the note changed since the person looked, the response is
  409 `conflict`, the same as a normal save. Nothing is overwritten
  automatically.
- Cases:
  - Note modified: `write_note(ws, path, old_bytes, expected=current_hash)`.
  - Note created by the agent (`prev_hash` NULL): restoring means deleting it.
    This needs a delete operation on `CompanionWriter` (hash-checked, then
    unlink). The UI asks for confirmation and names the file.
  - Note deleted by the agent (`hash` NULL): `create_file(ws, path, old_bytes)`.
    It fails with 409 if something now exists at that path.
- The restore is recorded as a new `restore` version, so undoing an undo works.
- "Undo all" in a turn restores each path in turn and reports per path
  (restored, conflict, failed). Do not stop at the first failure.

**1.5 Diff (UI).** New module `ui/src/lineDiff.ts`:

- A Myers O(ND) line diff with a cap (if D grows past 2,000, give up and show
  "too different to compare, showing both versions"). Pure function, tested in
  vitest.
- Output hunks with 3 lines of context. Render rows as React text nodes (never
  `innerHTML`), with add/remove classes in `chat.css`/`ui.tsx` styles. For long
  diffs, reuse the fixed-height virtual-list approach described in
  architecture.md (M4 diff viewer).
- Compare normalized LF text, but state it when line endings changed
  ("Line endings changed from CRLF to LF").

**1.6 UI.**

- **Chat tab.** `ChatEmbed` already takes `aboveComposer` (`Chat.tsx:313`).
  After a turn ends with changes, show a strip there: "Changed 3 notes ·
  Review". It opens a dialog listing each path with +/− counts, an expandable
  diff, **Open in Notes**, **Undo this note**, and **Undo all**. `agent` and
  `during-agent` changes are listed in separate groups. **Undo all** covers only
  `agent` changes, and each `during-agent` change has its own undo button. The
  strip stays until the next message or **Dismiss**.
- If `ChatEmbed` already shows KiroCrew's file chips with diffs under the reply
  (still to check, see [Checked questions](#checked-questions)), the strip
  shows the list and undo buttons only, not a second diff. Our diff is still
  needed in Notes → History, and for exact byte comparisons, because KiroCrew's
  copies are redacted and cut.
- **Notes tab.** A **History** button in the note toolbar opens a side panel:
  versions newest first (time, source label, summary), select one to see its
  diff against the current text, **Restore this version**. When the note has an
  unsaved draft, Restore is disabled with "Save or discard your changes first".
- Wording follows the glossary: "Notes agent", not "assistant". New terms:
  **Version** and **Change** (add them to `GLOSSARY.md`).

### Security and privacy (threat-model.md)

- History is a second copy of note contents in the app data folder. Say so in
  Settings next to the toggle, and add it to the threat model. It has the same
  owner-only access as the notes and is deleted with the workspace.
- Content reads are scoped by workspace and path, as above.
- Summaries (item 2) are agent-written text: stored and displayed as plain
  text, at most 80 characters, control characters removed.

### Tests

- `tests/backend/test_history.py`: record and dedupe; a Quartizo write followed
  by the watcher event gives one version; create, modify, delete; turn tagging,
  including the 10 s tail; turn end relabels only listed paths, and ignores
  paths with no recorded version; retention and the size cap; `forget`; a content read
  with a hash from another workspace is refused; restore conflict (409),
  restore of a created file (delete), restore of a deleted file (create).
- `ui/test/lineDiff.test.ts`: empty, identical, all-new, CRLF changes, the cap.
- `ui/test/chatView.test.ts`: opening a turn happens before send, and a failure
  to open it does not block sending. A new pure function
  `turnFilePaths(rows, roots)` collects `file_changes` paths: rows from before
  the turn are ignored, non-assistant rows are ignored, paths outside every root
  are dropped, and the omitted flag is set. Use row fixtures shaped like the
  0.13.1 measurement.
- A browser test (`ui/test/browser`): change a note on disk during a fake turn,
  see the strip, undo, and check the file is back byte for byte.

---

## 2. Precise edit tools for the Notes agent

### Goal

The agent makes small, exact, checked edits instead of rewriting whole files,
and each edit is recorded with a short summary (item 1).

### What exists today

`skills/quartizo-notes/scripts/quartizo_ticket.py` only reads: `folders`,
`new-id`, `order`, `column`, `check`. The agent edits with `fs_write`.
`execute_bash` is in the agent's `tools` but not `allowedTools`, so each helper
run already asks the person to approve it.

### Design

Rename the helper's role from "ticket helper" to "notes helper" in
`SKILL.md`, keeping the file name, so installed skills keep working. Add
commands. Each write command:

- Takes the absolute folder and a relative path, and confines it like the
  backend does (reuse `workspace.validate_relpath` and the fd-based no-follow
  opens from `companion_write`, importing them as the helper already imports
  `mdsource`).
- Reads the file, computes its hash, applies the change in memory, re-reads the
  hash right before replacing, and fails (exit 1) if it changed in between.
  Writes with the same atomic replace used by `CompanionWriter._write`
  (temp file, fsync, rename).
- Keeps the file's BOM and line endings. It refuses files with mixed line
  endings, as the editor does.
- Takes `--summary TEXT` (at most 80 characters) and `--turn ID` (the Chat tab
  puts the turn ID in the hidden context it already queues: step 3 in
  architecture.md). It records a version through `history.record(...,
  source="agent")`. If `history.sqlite3` is missing or locked for more than 2 s,
  it still writes the note and prints a warning.
- Prints a one-line result: `ok <path> <old-hash> -> <new-hash>`.

Commands:

| Command | Behaviour |
|---|---|
| `replace FOLDER PATH --find TEXT --replace TEXT [--occurrence N]` | Literal match. Exit 1 if not found. Exit 1 if found more than once and `--occurrence` is not given, listing the line numbers of each match. `--find`/`--replace` can also be read from files (`--find-file`), so multi-line text needs no shell quoting. |
| `append FOLDER PATH --text TEXT [--under HEADING]` | Adds text at the end, or at the end of the section under that heading (up to the next heading of the same or higher level). Exit 1 if the heading is missing or appears twice. |
| `set-property FOLDER PATH KEY VALUE` / `unset-property FOLDER PATH KEY` | Frontmatter change through `companion_write.patch_scalar`'s byte-span approach (generalize it, see 5e). Only scalar values. Refuses `id`, `type` and `order` on tickets (use `order` and the board). |
| `create FOLDER PATH [--from-file F]` | New note, no-clobber (the same link-based create as `create_file`). Refuses an existing path. |
| `move FOLDER OLD NEW [--update-links]` | See item 6. With `--update-links` it also rewrites links in other notes, each as its own recorded version. |
| `links FOLDER PATH` | Backlinks and forward links of one note, resolved the way the app does. |
| `links FOLDER --dead` / `--orphans` / `--hubs` | Folder-wide: links that resolve to nothing or to more than one note; notes nothing links to; the 20 most-linked notes. |
| `lint FOLDER [PATH]` | See item 4. |

Link resolution must match the UI's `makeWikilinkResolver` (`wikilinks.ts`)
exactly: path, then title, then file stem, and a name shared by two notes
resolves to none. Move the rules into one documented spec and implement them
twice (Python in `note_links.py`, TypeScript in `wikilinks.ts`), with a shared
fixture file `tests/fixtures/wikilinks.json` that both test suites run.
Sharing the data keeps the two from drifting apart.

`SKILL.md` changes:

- Section 6: "Prefer the helper's `replace`, `append` and `set-property` over
  `fs_write` for existing notes. Use `fs_write` only for new notes or large
  rewrites the person asked for."
- Always pass `--summary`, and pass `--turn` when the draft context gives one.
- Run `lint` on every note you changed before you reply.

### Tests

Extend `tests/backend/test_ticket_helper.py`: unique, missing and ambiguous
`replace`; `--occurrence`; BOM and CRLF kept; mixed refused; changed-underneath
detected (patch the file between read and replace); `append --under`;
property set/unset, including ticket key refusal; create no-clobber; the shared
wikilink fixture; dead, orphan and hub lists.

---

## 3. Byte-for-byte guarantee and tests

### Goal

Opening a note, or editing one part of it, never changes bytes you did not
edit.

### What exists today

Most of this already holds by construction:

- `openDocument`/`documentContent` (`notesModel.ts`) keep BOM and uniform line
  endings, and mixed files open read-only.
- `useNoteEdits.save` skips the write when the content equals the source.
- Block editing splices only the block's character range
  (`noteBlockOffsets`), and task toggles change one character
  (`setNoteTaskChecked`).
- Backend patches are exact byte patches (`companion_write`).

What's missing is a test that pins all of this down across awkward files.

### Design

- Fixture corpus `ui/test/fixtures/roundtrip/` with about 15 notes: CRLF, BOM,
  no final newline, trailing spaces, tabs, frontmatter (with comments and odd
  quoting), nested and loose lists, tables, fences containing `- [ ]`, HTML
  (disabled but present), non-ASCII, very long lines, an empty file.
- `ui/test/roundtrip.test.ts`, for every fixture:
  - `documentContent(openDocument(x)) === x`, except mixed.
  - For every block from `renderMarkdownBlocks`: open a block edit, finish
    without changes, and the text is unchanged. Change one character in the
    block, and the diff against the original lies within that block's line
    range.
  - For every task checkbox line, toggling twice gives the original, and one
    toggle changes exactly one character.
- Backend: `test_companion_write.py`: saving content identical to what is on
  disk returns success without rewriting (mtime and inode unchanged). Check
  what `_write` does today, and make it a no-op if it isn't one.
- Add a sentence to architecture.md ("Conflict UX" or "Editor") stating the
  guarantee and naming the test.

---

## 4. Checking what the agent wrote

### Goal

Problems in agent-written notes are caught and shown, instead of being
discovered later on the board.

### What exists today

`check` in the helper validates ticket metadata and duplicate IDs. The index
records `diagnostics` per note (bad YAML, repair lane).

### Design

Quartizo cannot block `fs_write`, so checks happen in three places:

1. **Helper writes refuse bad input** (item 2): text containing C0 control
   characters other than tab, LF and CR (exit 1, naming the line and column),
   invalid UTF-8, or a frontmatter change that would make `mdsource` reject the
   note (parse the result before writing).
2. **`lint FOLDER [PATH]`** in the helper, which generalizes `check` to any
   note. It reports, one finding per line (`path:line:col code message`):
   - control characters, invalid UTF-8, mixed line endings;
   - every `mdsource` diagnostic (frontmatter, ticket fields);
   - duplicate ticket IDs in the folder;
   - wikilinks that resolve to nothing or to more than one note;
   - `- [ ]` lines inside tables or fences (Quartizo ignores them there, as
     SKILL.md says);
   - a ticket `status` that is not one of the folder's columns.

   Exit 1 if any finding is an error. Without `PATH`, it lints the whole folder.
3. **In the UI**, the Chat changes dialog (item 1) runs the same checks on each
   changed note, through a new `GET /api/workspaces/{id}/lint?path=…` backed by
   the same Python module. A small warning icon on a changed note lists its
   findings. The checks live in a new `backend/note_lint.py` that both the
   helper and the server import, so they cannot disagree.

### Tests

`tests/backend/test_note_lint.py`, one case per rule, plus "a clean note gives
no findings". Helper tests for the exit codes.

---

## 5a. `[[` wikilink autocomplete

### Goal

Typing `[[` in the Raw editor or a block editor offers matching notes, and
choosing one inserts a link that resolves to that note.

### Design

- New `ui/src/useTextareaSuggest.ts`: a hook shared by 5a, 5b and 5c. It
  watches a textarea's input and caret, finds a trigger before the caret
  (`[[` followed by up to 256 characters with no `]`, a newline or `[`), and
  returns `{open, query, range, anchorRect}`.
- Caret position on screen: a hidden mirror `<div>` with the textarea's
  computed font, padding and wrapping, filled with the text up to the caret plus
  a marker `<span>`. Measure the span. This is the standard approach and needs
  no dependency.
- Popup component `ui/src/SuggestPopup.tsx`: ARIA combobox pattern. The
  textarea gets `aria-autocomplete="list"`, `aria-controls`,
  `aria-activedescendant`, and the list is `role="listbox"`. ↑/↓ moves,
  Enter or Tab accepts, Esc closes and leaves the typed text. Ignore keys
  while `isComposing` (IME), as the block editor already does.
- Candidates come from the catalog `notes` Notes already holds (`NoteEntry`:
  path, title). Rank by prefix match on title, then on file stem, then
  substring on path. Show at most 20, with title and dimmed path.
- What gets inserted: the shortest text that `makeWikilinkResolver` resolves
  to the chosen note. Try the title, then the stem, then the path without
  `.md`, and check each with the resolver, so an ambiguous name is never
  inserted. Then `]]` and the caret after it.
- Inserting text: use `setRangeText` plus a synthetic `input` event so React's
  `onChange` sees it. Check whether `document.execCommand('insertText')` keeps
  native undo in the textarea in KiroCrew's webview. Use it if so, because
  `setRangeText` clears the undo stack in some browsers.
- Works in both textareas in `Notes.tsx` (Raw at the `qz-note-text` textarea and
  the block editor).

### Tests

The trigger detection and ranking are pure functions (vitest). A browser test
types `[[pro`, picks a suggestion and checks the inserted text and the preview
link.

---

## 5b. Tags and `#` autocomplete

### Goal

Notes can have tags. Typing `#` suggests existing tags, tags are shown as chips
in the preview, and the Notes sidebar can filter by tag.

### Syntax: Kiro Notes' rules, exactly

Quartizo has no tags today, and native Kiro Notes, which opens the same
folders, already has them (see [Checked questions](#checked-questions)). Port
its rules so both apps list the same tags for every note:

- frontmatter `tags:` as a YAML list only, each item `str()`-ed and NFC-normalized;
- inline `(?:^|[\s(])#` followed by a letter or digit, then letters, digits,
  `_`, `/`, `-` and combining marks, NFC-normalized;
- fenced blocks and inline code blanked first, **using Kiro Notes' simple code
  masks, not `mdsource`'s fence and table rules** (which follow Kiro Notes'
  *Preview* TODO rules). Tags come from a different Kiro Notes function, and
  matching it is the point;
- unique, first-seen order, frontmatter first, case-sensitive.

Document these rules in `docs/markdown-tickets-phase1.md` next to the other
format rules, citing the Kiro Notes function they mirror
(`md_notebook/notes.py` `extract_tags` and `parse_note`). Re-check it on each
KiroCrew upgrade, like the TODO rules.

Points to note in that doc:
- `#1` and `#2026` are tags.
- A line starting `#tag` is a tag, not a heading.
- A tag inside a link label (`[see #x](…)`) counts, because Kiro Notes doesn't
  mask links.

### Design

- `mdsource.py`: new `_tags(source, note)` implementing the rules above, on the
  frontmatter nodes it already parses and on the body text. Store at most 64 per
  note, and at most 128 characters per tag (drop longer ones).
- Test fixture `tests/fixtures/tags.json`: input notes and expected tag lists,
  generated once by running Kiro Notes' `parse_note` from an installed KiroCrew
  over the inputs (a small script in `scripts/`, run by hand, never at test
  time). Quartizo's parser must give the same lists. Include Devanagari and
  vowel-pointed Hebrew tags, a decomposed accent, `#1`, `(#x)`, `a#b`, a URL
  fragment, a tag inside a fence and inside inline code, a non-list `tags:`
  value, and a frontmatter tag repeated inline.
- Migration in `db.py`: `ALTER TABLE companion_notes ADD COLUMN tags TEXT NOT
  NULL DEFAULT '[]'`, filled on the next update (a manual rebuild fills
  everything). `list_notes` returns tags.
- `markdown.ts`: an inline rule (like `installWikilinks`) renders `#tag` as
  `<button class="qz-tag" data-tag="…">`. Clicking filters the sidebar.
  Escaping goes through `markdown.utils.escapeHtml`. markdown-it already keeps
  code spans and fences out of inline rules. The rule uses the same character
  classes as the backend: JS `\p{L}\p{N}\p{M}` with the `u` flag, and NFC on
  the `data-tag` value. A vitest case runs the same `tags.json` fixture over
  rendered output, so the chips and the index agree.
- Notes sidebar: a tag filter next to the title/path search. Combine the two
  with AND.
- Autocomplete: the same hook as 5a with trigger `#` after whitespace or at the
  start of a line, with candidates from every tag in the workspace, ranked by
  how often they're used.

### Tests

The `tags.json` fixture in both suites, the migration, the preview rule's
escaping, and the filter.

---

## 5c. `/` insert menu

### Goal

Typing `/` at the start of a line (or after only whitespace) in Raw or a block
editor shows a short menu of things to insert.

### Design

- Same hook and popup as 5a. Trigger: `/` at the start of a line, and only when
  the line before the caret is `/` plus letters. Esc, or typing a space,
  closes it, so typing a path like `/usr/bin` mid-line never opens it.
- Items, inserted as plain Markdown replacing the `/query`:
  Heading 1–3 (`# `), TODO (`- [ ] `), bullet list, numbered list, quote,
  code block (fence, caret inside), table (a 2×2 skeleton), divider (`---` with
  blank lines around it, so it isn't read as frontmatter or a setext heading),
  link to note (inserts `[[` and opens 5a), today's date (`YYYY-MM-DD`).
- The list is a constant in `ui/src/insertMenu.ts` with pure `apply(text,
  range) -> {text, caret}` functions, so each item is unit-tested.

---

## 5d. Find and replace in a note

### Goal

Find and replace inside the open note's Markdown.

### Design

- A **Find** button in the note toolbar, and Ctrl/Cmd+F while focus is inside
  the note editor section (not page-wide, so the browser's own find still works
  elsewhere). Opening it from Rendered mode switches to Raw, since replace works
  on the source.
- A bar above the textarea with: find field, replace field, match count ("3 of
  12"), previous, next, **Replace**, **Replace all**, **Match case**, **Whole
  word**. No regular expressions at first.
- Pure module `ui/src/findReplace.ts`: `findAll(text, query, opts) ->
  ranges[]` and `replaceAll(...)`. Tested in vitest, including overlapping
  matches (`aa` in `aaa` gives 1 non-overlapping match from the left) and
  non-ASCII case folding (use `toLocaleLowerCase` consistently on both sides
  and map ranges back, or restrict Match case off to a simple per-character fold
  so ranges stay aligned. Pick one and test it).
- Selecting a match: `setSelectionRange` and scroll it into view (mirror-div
  measurement from 5a gives the position).
- Replace all is one edit through `editText`, so it is one draft change and one
  save, and the conflict rules apply unchanged.
- Read-only notes (mixed line endings, write blocked) allow Find, not Replace.

---

## 5e. Frontmatter properties pane

### Goal

The rendered view shows a note's frontmatter as a small properties table, and
simple values can be edited there without opening Raw.

### What exists today

`renderMarkdownBlocks` strips frontmatter from the preview. `mdsource.py`
parses frontmatter as YAML nodes with byte spans (never reserialized), and
`companion_write.patch_scalar` already patches one scalar in place for ticket
fields.

### Design

- Backend:
  - `GET /api/workspaces/{id}/properties?path=…` returns `{hash, properties:
    [{key, kind, value, editable}]}` from `mdsource`: `kind` is `string`,
    `number`, `bool`, `date`, `list` (of scalars) or `other`. `editable` is false
    for `other`, for ticket `id`/`type`/`order`, and when the note can't be
    parsed.
  - `POST /api/workspaces/{id}/properties` `{path, expectedHash, set: {key:
    value}, unset: [key]}`. Generalize `patch_scalar` into a module
    `frontmatter_patch.py`: replace a scalar's byte span, keeping its quoting
    style when the new value allows it (otherwise use double quotes); add a new
    key at the end of the mapping, using the mapping's indentation; remove a
    key's whole line(s). Lists of scalars are edited as a whole (replace the
    node span with a flow list `[a, b]` only when the original was a flow list,
    otherwise one `- item` per line). Anything else is refused with "Edit this
    in Raw". After patching, re-parse with `mdsource` and refuse if the note
    would become invalid. Write through `CompanionWriter` with the expected hash.
  - `status` on a ticket is not edited here. The pane shows a column select that
    calls the existing `tickets/move` endpoint.
- UI: a collapsible **Properties** section at the top of the rendered view.
  Each row is key and value. Click a value to edit it inline (text, number,
  checkbox, date input, or chips for lists). **Add property** at the end. Errors
  use `ErrorLine`, and 409 shows the normal "changed on disk" notice. While a
  draft is unsaved, the pane is read-only ("Save first"), because property
  writes go straight to disk and would conflict with the draft.

### Tests

`tests/backend/test_frontmatter_patch.py`: each kind; quoting kept; comments
and key order kept; add and remove; refusals; result byte-identical outside the
patched span. A UI test for editing one value.

---

## 5f. Rendered/Raw toggle: keep position

### What exists today

The toggle exists (`SegmentedControl`, `Rendered` / `Raw` in `Notes.tsx`). It
saves before switching but loses the reading position.

### Design

- Rendered → Raw: find the first block whose element is at or below the top of
  the scroll area, take its `start` line (blocks already carry it), and put the
  caret and scroll at that line in the textarea (mirror-div measurement from 5a,
  or line height × line for a first version).
- Raw → Rendered: take the line at the top of the textarea's scroll, find the
  block whose `[start, end)` contains it, and `scrollIntoView` that block.
- Keep it best-effort: no error if it can't be found.

---

## 6. Move or rename a note, updating links

### Goal

Renaming or moving a note in Notes (and through the helper's `move`) keeps
every wikilink to it working.

### What exists today

The current backend has no note move or rename operation (`_handle_writes`
covers create, save, tickets and TODOs). The index stores outgoing link targets
per note (`companion_notes.links`), and `backlinks()` finds the notes that link
to a path.

### Design

- `CompanionWriter.move_note(ws, {path, newPath, expectedHash, updateLinks})`:
  - Validate both paths. Refuse an existing destination (no-clobber link then
    unlink, same as `create_file`). Recheck the source hash right before.
  - If `updateLinks`, before moving: compute the backlinks with the same logic as
    `backlinks()`, then, for each linking note, plan the rewrite:
    - A link by path (`[[old/path]]`) becomes the new path without `.md`.
    - A link by title or stem keeps its text if, after the move, the resolver
      still sends it to the same note. Otherwise it becomes the new path.
    - Only the target part between `[[` and `]]` changes. An alias after `|`
      (`[[old/path|Shown text]]`) is kept as it is. Text in code spans and fences
      is left alone (the index already ignores those links).
  - Apply: the move first, then each linking note as an exact byte patch with
    its own expected hash. A note that changed in between is skipped and
    reported. The response lists `updated`, `skipped` and `failed` paths. Each
    write is recorded in history (item 1), so the whole move can be undone note
    by note.
  - Ticket notes keep their `id`, so the board is unaffected apart from the path.
- Endpoint `POST /api/workspaces/{id}/notes/move`.
- UI: **Rename or move…** in the note toolbar opens a dialog with the path, a
  checkbox **Update N links in other notes** (N from backlinks), and a preview
  list of the notes that will change. After moving, Notes opens the new path and
  shows "Moved. Updated 4 links, 1 skipped (changed on disk)".
- The link rewrite lives in `backend/note_links.py` and is shared with the
  helper's `move --update-links` (item 2).

### Wikilink aliases (do this first, as part of item 6)

Kiro Notes accepts `[[target|alias]]`. Quartizo treats `|` as part of the target,
so these links show as unresolved in Quartizo, never appear in backlinks, and a
rewrite would break them. Before the move work:

- `wikilinks.ts` (`WIKILINK` and the inline rule) and `mdsource.py`
  (`_LINK_TOKEN`, `_wikilink`): split at the first `|`. The target is the part
  before it, the label shown is the part after it (or the target when there is
  no alias). Matching Kiro Notes, the target may not contain `|`, and an alias
  may contain anything but `]` and a newline.
- The index stores targets only, as now, so backlinks start including aliased
  links after the next index update (or a manual rebuild).
- Keep Quartizo's own resolution order (path, then title from the first `#`
  heading, then stem). Kiro Notes resolves by frontmatter `title`, else the file
  name. A link can therefore resolve differently in the two apps when a note's
  heading and frontmatter `title` differ. Note this in the format doc, and don't
  change resolution in this plan. Changing it would change which existing links
  resolve.
- Add alias cases to the shared `tests/fixtures/wikilinks.json` (item 2).

### Tests

Path, title and stem links; aliased links keep their alias and gain a backlink
(both suites); a stem that becomes ambiguous after the move gets rewritten to a
path; code spans untouched; destination exists (409); a linking
note changed underneath gets skipped; the shared wikilink fixture.

---

## Not planned

These came up from the same reading and are left out on purpose:

- **Real-time co-editing** (CRDT, shared cursors). It would replace the
  `<textarea>` editor and the hash-based conflict model. History and undo
  (item 1) cover the practical need.
- **MDX and embedded components**. They conflict with the untrusted-content
  rules in `threat-model.md` §3. If richer blocks are wanted later, use fenced
  blocks with a reserved language (` ```mermaid `) that Quartizo chooses to draw.
- **An MCP server for agents**. The Notes agent uses KiroCrew tools and the
  helper. Revisit only if other agents outside KiroCrew need to work in the
  folders.
- **Git-based sharing** and a **skills marketplace**. Not Quartizo's job.
- **Full-text search** across notes (today Notes searches titles and paths).
  Worth its own plan: an SQLite FTS5 table filled by the index worker.
