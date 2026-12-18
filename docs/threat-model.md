# Threat model

The summary, residual risks and sections 10 to 12 describe the shared index,
current file writes, the Chat tab and note history. Section 3 describes the Notes preview.
Sections 4–6, 8 and 9 cover removed features and are kept for the record. Historical note
write details in section 2 are background, not a substitute for the current
companion mutation implementation.

## Summary

| # | Threat | Mitigations (detail) | Tests |
|---|---|---|---|
| T1 | **Root confinement.** The backend reads or writes outside the folders the owner registered | Opt-in registration; root policy (not `/`, not `$HOME`, not KiroCrew/data dirs, not `/proc` `/sys` `/dev`, no overlaps, owner-owned, not writable by others); relative-path rules; hidden segments skipped ([§1](#1-workspace-confinement)) | `tests/backend/test_workspace.py`, `test_hardening.py` |
| T2 | **Symlinks and TOCTOU.** A link or a swapped directory redirects a read | No path is resolved then reopened: fd-relative `openat` with `O_NOFOLLOW` from the root, ownership checked per directory, regular-file check on the fd ([§2](#2-symlinks-and-toctou)) | `test_workspace.py` (fd confinement, `root_changed`), `test_hardening.py`, `test_companion.py` |
| T3 | **Auth replay and forgery.** A request is forged, tampered with or replayed to the loopback backend | Body-bound `X-KiroCrew-Proxy` HMAC, signed principal, one-time request IDs, owner-only routes, loopback bind, and bounded request bodies ([§7](#7-auth-replay-and-forgery)) | `test_proxy_auth.py`, `test_http.py`, `test_hardening.py`, `tests/integration/test_gateway.py` (live, when configured) |
| T4 | **Shared-folder writes.** Quartizo and Kiro Notes both write a folder and one silently overwrites the other | Quartizo validates source hashes and exact mutation targets; native Notes needs the upstream content-hash save guard; derived indexing remains separate from durable migration state ([§10](#10-kiro-notes-companion)) | Focused mutation tests and the native dirty-buffer scenario; read-only scans retain vault snapshot tests |
| T5 | **Hostile or damaged Markdown/YAML** exhausts the parser or makes the index lie | 2 MiB per note, 64 KiB / 8,192 events / 64 levels of frontmatter, safe node composition without object construction, anchors/aliases/custom tags refused; checkboxes found by a line rule (no Markdown parser); scan entry/note/depth limits; ruamel.yaml vendored at a pinned version and refused from anywhere else ([§10](#10-kiro-notes-companion)) | `test_companion.py`, `test_vendor.py` |
| T6 | **Untrusted text in the page.** Note content runs script or fetches external resources | Titles, paths and checkbox labels render as React text. Notes preview escapes raw HTML, restricts links and replaces images with text ([§3](#3-untrusted-markdown)) | Markdown preview tests and browser regressions |
| T7 | **Note history is a second copy of note contents.** Versions outlive the file, leak across workspaces, or a restore overwrites newer text | Owner-only routes; `history.sqlite3` in the private app data folder (0600); deleted with the workspace, with **Show in Quartizo** off, or with **Keep note history** off; content reads checked against a version row of the same workspace and path; restores are hash-checked writes through `CompanionWriter` (409 `conflict`); bounded by size, age and a per-workspace cap ([§12](#12-note-history)) | `tests/backend/test_history.py` |

## Residual risks

1. **Root renamed to a real directory** is served as the registered path; bind mounts and hard links inside a root are not detected ([§2](#2-symlinks-and-toctou)).
2. **Owner-level compromise is out of scope.** Anything running as the owner (or the owner's page) can read the SQLite DB and call the owner-only API.
3. **Loopback exposure.** The backend listens on `127.0.0.1`; other local processes can reach the port but cannot produce a valid signature without the app secret. The secret file is as private as the owner's account ([§7](#7-auth-replay-and-forgery)).
4. **Platform.** POSIX only (Windows unsupported); Unicode normalization is not applied, so lookalike names can appear twice ([§1](#1-workspace-confinement)).
5. **Dependencies.** No known advisory affects the shipped runtime, but the dev toolchain has open advisories ([dependencies.md](dependencies.md)).
6. **Other writers.** Quartizo serializes its own writes, but another application can change a file between the final freshness check and atomic replacement. A native content-hash guard prevents the reproduced stale Notes save; it does not provide a filesystem transaction shared by all applications ([§10](#10-kiro-notes-companion)).
7. **Index freshness.** Filesystem events are batched. Views can show older data until a queued update or reconciliation finishes ([§10](#10-kiro-notes-companion)).
8. **Line-rule drift.** The TODO rules copy Kiro Notes 0.10.0rc4; if a later Kiro Notes renders checkboxes differently, the lists can disagree until Quartizo follows.
9. **Chat shares workspace details and can loosen approvals.** The Chat tab holds the `/api/chat`, `/api/status` and `sessionApproval` grants and shares a Workspace's folder path and board columns with the agent and its model provider. Its picker can set a Conversation to Trust, so the agent works without asking. KiroCrew's `sessionApproval` grant also reaches the owner's other local sessions (messages, tool approvals, and modes up to Trust); Quartizo uses it only for the mode of its own Conversations ([§11](#11-chat-tab)).
10. **History keeps deleted text for up to 30 days.** Deleting a note, or text in it, leaves a copy in `history.sqlite3` until it ages out, the cap drops it, or the owner turns **Keep note history** off or removes the folder ([§12](#12-note-history)).

## Assets and actors

- **Assets.** Files the backend process can reach outside the registered
  workspaces: the KiroCrew home (`~/.kiro/crew`, which holds app secrets and
  agent state), dotfiles and credentials, other projects. Inside a workspace
  the asset is note content, which must never be silently lost.
- **Callers.** Only the gateway reaches the backend: every `/api` request
  carries a valid `X-KiroCrew-Proxy` HMAC and a signed principal. Every route
  also requires `kind == "owner-session"`, so the caller is the dashboard owner
  acting through the page. App tokens, agent tool calls and unclassified
  principals get 403 on every route.
- **Untrusted inputs.** The *content* of a workspace is untrusted. An agent, a
  synced vault, a cloned repo or a downloaded note can contain anything:
  symlinks, FIFOs, huge files, odd names, hostile Markdown. Request fields are
  also treated as hostile, even from the owner, because the page can be
  confused (for example by a crafted link).

## 1. Workspace confinement

**Registration is opt-in.** No directory is reachable until the owner
registers it with `POST /api/workspaces`. The stored root is the `realpath` at
registration time. Refused:

| Refusal | Why |
|---|---|
| Non-absolute paths, NUL bytes, missing paths, non-directories | No implicit base directory and no surprises |
| `/` itself, by path and by inode (`//`, `/tmp/..`, a symlink to `/`) | Everything would be in scope |
| The home directory itself (`$HOME` and the passwd entry, by path and inode) | Holds credentials and dotfiles; pick a folder inside it |
| Anything that overlaps the KiroCrew home (`$KIROCREW_HOME`) or Quartizo's data dir, in either direction | App secrets, agent prompts and memory are `.md`-adjacent state that agents rely on |
| Overlap with an already registered root, in either direction (409 `root_overlaps`) | One file, one workspace: no aliasing between roots |
| Anything under `/proc`, `/sys` or `/dev` | Pseudo-filesystems, not notes |
| A root not owned by the backend's uid (`root_not_owned`) | Another user could swap its contents or plant links under it |
| A world-writable root (`mode & 0o002`), or a group-writable one unless the group is the user's **private group** (`root_writable_by_others`). Private means: `st_gid == getgid()`, the group's name equals the user's name, and `gr_mem` is empty or only the user. Ubuntu's default umask is 002 with such groups, so real directories are mode 775 | Others could rename entries under us. A private group has no other member, so group write is no wider than owner write. Anything else: `chmod go-w`. The rule is `workspace.writable_by_others`, used at registration and again on every Git call (`open_dir_at` itself checks only ownership, not mode) |

Overlap is decided twice. First on canonical path strings with a separator
boundary, so `/a/notes-private` is **not** inside `/a/notes`. Then by
`(st_dev, st_ino)` of each root against the other's ancestors. The inode check
catches aliases that a string compare misses: case-insensitive or normalizing
filesystems (macOS `realpath` keeps the caller's spelling), and bind mounts.

**Every note path is relative to one root** and is validated before any
filesystem call (`workspace.validate_relpath`). Refused with 400: empty
paths, absolute paths, backslashes, NUL and other control characters, empty
segments (`a//b`), `.` and `..` segments, **hidden segments** (any segment
starting with `.`, so `.trash`, `.obsidian` and `.git` are unreachable through
the API), paths over 1024 characters, and segments over 255 bytes.
Percent-encoding is decoded exactly once, by the HTTP layer, so a literal
`%2e%2e` is just a name.

**Unicode normalization: not applied.** NFC `café.md` and NFD `café.md` are
different names on Linux and are passed through unchanged. macOS APFS/HFS+ may
resolve both to one file. This does not affect confinement: whatever name the
filesystem resolves, it resolves inside the opened root fd. It can, however,
make two list entries look identical in the UI.

**Case.** Quartizo does not fold case. On a case-sensitive filesystem `Notes`
and `notes` are different directories and may be separate roots. On a
case-insensitive one they are the same inode, and the inode overlap check
refuses the second registration.

## 2. Symlinks and TOCTOU

No path string is ever resolved and then reopened. Access goes through file
descriptors (`workspace.open_root`, `open_dir_at`, `open_file_at`):

1. The root is opened from `/` one component at a time with
   `O_DIRECTORY | O_NOFOLLOW`. If the root, or any of its parents, was
   replaced by a symlink after registration, the open fails and the API
   answers 409 `root_changed` ("re-register it"). It never follows the link.
2. Each segment of the relative path is opened with `openat(parent_fd, seg,
   O_NOFOLLOW ...)`. **No symlink inside a workspace is followed, whether it
   points out of the root or stays inside it.** A symlink yields 403
   `symlink_refused`. Listing skips symlinks and hidden entries.
3. Every directory segment opened under the root must also be owned by the
   backend's uid (403 `not_owned` otherwise; listing skips such folders).
4. The final file is opened with `O_NOFOLLOW | O_NONBLOCK` and then
   `fstat`-ed: it must be a regular file. FIFOs, sockets and devices are
   refused without blocking.

Because the open *is* the check, there is no window in which a path can be
swapped between validation and use. The kernel resolves each component
relative to an fd we already hold.

**Writes** never write in place. The temp file is created with
`O_CREAT | O_EXCL | O_NOFOLLOW` relative to the parent fd. It is then moved
with `renameat` (update) or `linkat` (create, which fails with `EEXIST`
instead of clobbering). A note whose file lacks the owner-write bit is never
replaced (403 `read_only`). `.trash` is opened like any other segment, so a
`.trash` symlink is refused and nothing is moved through it.

**Rename and trash** move with a single `renameat2(..., RENAME_NOREPLACE)` on
Linux (called through `ctypes` with the directory fds). It is atomic and never
replaces the target. If an editor atomically replaces the source just before
the call, the *new* file is what moves, so no version is lost. Elsewhere
(macOS, or a filesystem that rejects the flag with `EINVAL`), the fallback is
`linkat(src, dst)`, then a check that `src` is still the inode just linked,
then `unlinkat(src)`. If the check fails, the new link is removed and the
request answers 409 `conflict`. If the unlink fails, the new link is removed
(no note is left in two places, e.g. in `.trash` as well) and the error is
returned.

**Errors** that the file layer does not classify are mapped by errno, never
with a path in the message: `EACCES`/`EPERM` 403, `ENOSPC`/`EDQUOT` 507,
`EROFS` 409, anything else 500 `io_error`.

**Request limits.** Bodies are capped at 1 MiB, except note writes
(`POST`/`PUT .../note`), which may reach the note limit after JSON escaping
(about 12 MiB). The larger limit applies only if the `X-KiroCrew-Proxy`
timestamp is fresh. That is a cheap check made before the body is read; the
full HMAC is verified afterwards. At most 16 connections are served at once.
Further ones wait up to 5 s in the accept loop and are then dropped.

**Residual risks (accepted for M1):**

- **Update race window.** The current hash is re-checked after the temp file
  is fully written, immediately before `os.replace`. An external write that
  lands in the microseconds between that check and the replace is lost. That
  version is overwritten, not merged. Closing it needs a lock that every
  editor honours, and none exists for plain files.
- **Move fallback window** (non-Linux, or no `RENAME_NOREPLACE` support). An
  external atomic replace of the source that lands between the inode check
  and `unlinkat` removes that new version from the source name. The old
  version is the one that was moved, so the new edit is lost. The window is
  two syscalls wide. On Linux with `renameat2` there is no such window.
- **Filesystems without hard links** (FAT/exFAT, some network and FUSE
  mounts): create answers 409 `links_unsupported` rather than fall back to a
  clobbering rename, and so do rename and delete when `renameat2` is not
  available there either. Update (plain `os.replace`) works.

- **Hard links.** A hard link inside the workspace to a file elsewhere is a
  regular file and is readable. Creating one needs write access to the
  workspace and (with Linux `protected_hardlinks`) ownership of the target.
  Writes are not affected: an atomic write replaces the directory entry and
  never writes through the link. Renaming a note onto another hard link of
  the same inode is refused (409 `exists`). Only a same-folder name that
  differs in case is treated as a spelling alias on a case-insensitive
  filesystem.
- **Bind mounts and mount points inside a root** are crossed like ordinary
  directories.
- **Root renamed, not symlinked.** If the root directory is moved away and a
  *real* directory is created at the same path, Quartizo serves the new
  directory. That path is still the one the owner registered.
- **The sandbox.** The gateway runs the backend under its OS sandbox
  (`wrap_argv(mode="standard")` in 0.10.0rc4). A workspace in the owner's
  home was registered, read and written in the live smoke run (see
  compatibility.md). Which other host paths stay visible was not mapped. A
  registered root that the sandbox hides shows up as `root_missing`.
- **POSIX only.** Confinement needs `dir_fd` support in `os.open` (Linux,
  macOS). Windows is not supported by the M1 backend.

## 3. Untrusted Markdown

Note content is rendered into the dashboard page, which holds the owner's
session and can call every API Quartizo is granted. Hostile Markdown must not
run script, load resources or navigate with the owner's credentials.
`ui/src/markdown.ts`:

- **Raw HTML is disabled** (`markdown-it` `html: false`). `<script>`,
  `<img onerror>`, `<iframe>`, `<svg onload>`, `<details ontoggle>` and HTML
  comments are emitted as escaped text.
- **URL allowlist.** A link renders only if its normalized URL starts with
  `http://`, `https://` or `mailto:`. Anything else stays literal text with no
  anchor: `javascript:` in any case or with entity, tab or percent tricks,
  `data:`, `vbscript:`, `file:`, protocol-relative `//host`, and relative
  paths such as `/api/...`. This covers inline links, reference definitions
  and autolinks.
- **No images are loaded.** An image renders as a `[image: alt]` text
  placeholder, so a preview makes no network request: no tracking pixels and
  no credentialed GETs against the gateway.
- **Links open in a new tab** with `rel="noopener noreferrer nofollow"`.
- Code spans and fences are escaped by markdown-it. Table alignment is the
  only `style` attribute it emits (`text-align:...`).

`ui/test/markdown.test.ts` renders 30 payloads. For each output it checks
every tag and attribute against an allowlist and every `href` against the URL
allowlist, and it asserts that no script-capable element appears.

**Residual risk.** The sanitizer is markdown-it's own escaping plus our
renderer rules. No second, DOM-based pass (DOMPurify) runs. A markdown-it
bug that emits raw markup would reach `dangerouslySetInnerHTML`. The pinned
version and the structural test reduce the risk, but they cannot rule it out.
Note *names* are rendered as React text, never as HTML.

## 4. Task metadata (M3)

Tasks are rows in the app's SQLite DB, behind the same signed, owner-only
routes as everything else. The threats are a task becoming a way to reach
files or sessions, an import that corrupts or silently replaces data, and
lost updates.

- **`note_ref` grants nothing.** It is validated with the note path rules
  (`notes.note_segments`: relative, no `..`, no hidden segments, no
  backslash or control characters, `.md`), stored as a string and never
  opened by `tasks.py` (a test patches `os.open` to fail during task
  writes). The UI opens it only through `GET .../note?path=`, so the M1
  confinement (§1-2) applies in full. A dangling `note_ref` is just a 404
  when opened.
- **`slot_id` grants nothing.** It must match Quartizo's own session-name
  pattern, and a workspace session must be this workspace's. The backend has
  no chat client, and `tasks.py` imports no network module (a test checks
  the source and patches `socket` during moves). The UI uses `slot_id` only
  for a transcript link and a read-only status poll, and re-checks it with
  `isSlotName` first.
- **Moves never launch anything.** A move only rewrites `status` and order.
  Agent prompts are built only after an explicit click, previewed, and handed
  over with `autoSend: false` (see the UI notes in the compatibility doc).
- **Size limits.** Title 200 characters, description 64 KiB, 2000 tasks per
  project, 1 MiB request body for task routes and 4 MiB for an import (only
  with a fresh proxy timestamp, like note writes).
- **Import.** Strict schema (unknown keys refused), every field validated
  before the transaction starts, one transaction, all or nothing. It never
  replaces existing tasks unless `replace` and `confirm` are both true, and
  never reuses a uid owned by another project.
- **Lost updates.** Update, move and delete need the version last read; a
  stale one is refused (409 `stale`) and the UI shows the conflict.
- **Workspace removal** with tasks needs an explicit `deleteTasks=1`.
- **Rendering.** Titles render as React text. Descriptions go through
  `ui/src/markdown.ts` (§3), the same sanitizer as notes.
- **Errors.** A SQLite error answers 503 `db_busy` (lock timeout) or 500
  `db_error`, never with SQL or a path.

- **UI.** The board's drop handler accepts only its own MIME type and a uid
  of a task on this board. `slot_id` is re-checked with `isLinkableSlot`
  before any status poll or transcript link. `note_ref` is re-checked with
  `isNoteRef` before linking and is opened only by Notes through the notes
  API. An import file is size-checked (4 MiB) and JSON-parsed in the page.
  Then it goes to the backend, which decides; replace and copy each need an
  explicit confirmation in the page.

**Residual risks.** Task data is plain SQLite in the app data dir, readable
by anything running as the owner (like the notes themselves). A move's
`index` is relative to the server's current column, so a move based on a
stale view of the *other* cards lands at that index, not next to a
particular neighbour; only the moved task's own version is checked.

## 5. Git, read only (M4)

**The threat.** A repository's `.git/config`, `.gitattributes` and
`.git/info/attributes` are attacker-controlled data. Anything that can write
in the work tree can write them, in particular an agent working in the repo
under its own sandbox. Git config can name commands (`core.fsmonitor`,
`filter.<d>.clean`/`smudge`/`process`, `diff.<d>.textconv`/`command`,
`diff.external`, `core.pager`, `core.sshCommand`, hooks, credential
helpers…). If Quartizo's backend ran one of them, the agent would get code
execution as the owner, outside its sandbox, triggered by the owner just
looking at a diff. So no read path may run any repo-configured command.

**Registration.** The workspace root policy (§1) applies unchanged
(`workspace.canonical_root`), plus `.git` must be a real directory or a
`gitdir:` file (not a symlink) and `git rev-parse --show-toplevel` must
equal the canonical path. Each call re-opens the root without following a
symlink (`root_changed` otherwise), re-checks owner and mode, and re-checks
`.git`.

**How git is run** (`backend/gitrepo.py`, every call):

| Measure | What it stops |
|---|---|
| `subprocess.Popen` with an argv list, never a shell; `stdin=DEVNULL`; `cwd=<root>`; own process group | Shell injection; prompts; stray children survive a kill |
| Fixed subcommands and flags built server-side. The page sends only an id, a path and an enum. Paths go after `--` as `:(literal)<path>` | Option injection (`--output=…`, `-c…`, leading `-`), pathspec magic and globs |
| 10 s timeout, stdout cap read through the pipe (4 MiB status, 512 KiB diff, 256 KiB other), 16 KiB stderr; on either limit the process group is SIGKILLed | Hangs and memory exhaustion |
| Environment built from scratch: `GIT_CONFIG_NOSYSTEM=1`, `GIT_CONFIG_SYSTEM`/`GIT_CONFIG_GLOBAL=/dev/null`, `GIT_ATTR_NOSYSTEM=1`, `GIT_TERMINAL_PROMPT=0`, `GIT_OPTIONAL_LOCKS=0`, `GIT_NO_LAZY_FETCH=1`, `GIT_ALLOW_PROTOCOL=none`, `GIT_NO_REPLACE_OBJECTS=1`, `LC_ALL=C`, `GIT_CEILING_DIRECTORIES=<parent of root>` (defence in depth: it splits on `:`), a minimal `PATH`. Nothing is inherited: no `GIT_DIR`, `GIT_WORK_TREE`, `GIT_INDEX_FILE`, `GIT_CONFIG_PARAMETERS`, `SSH_AUTH_SOCK` | Inherited redirection, the user's global/system config (and its filters, e.g. git-lfs), network, discovery above the root |
| `HOME` and `XDG_CONFIG_HOME` = an empty, app-owned `0700` dir (`<data>/git-home`). **Decision:** not the user's home. Global config is already off by `GIT_CONFIG_GLOBAL`; this also keeps `~`-relative lookups away from the user's dotfiles. Cost: personal settings (e.g. `core.quotePath`, aliases) are ignored, which is fine for fixed plumbing | Global config and attributes |
| `-c core.fsmonitor=false -c core.hooksPath=/dev/null -c diff.external= -c core.pager=cat -c protocol.allow=never -c credential.helper= -c status.submoduleSummary=false -c submodule.recurse=false --no-pager --no-optional-locks`; diffs add `--no-ext-diff --no-textconv --no-color --ignore-submodules=dirty` | The named config keys. Command-line config wins over the repo's |
| `--git-dir=<root>/.git --work-tree=<root>` on every work-tree call (`.git` may be a `gitdir:` file; git follows it; tested for worktrees and submodule checkouts). Roots whose path contains `:` are also refused at registration (`root_refused`) | A hostile `core.worktree` (or `core.bare`) pointing git at another folder; discovery walking above the root when a `:` in the path breaks `GIT_CEILING_DIRECTORIES` |
| Plumbing for diffs (`diff-files`, `diff-index`) | Diff UI config: textconv, external diff, color, renames config |
| Every `filter.<driver>` in the effective config is blanked through `GIT_CONFIG_COUNT` (`clean`, `smudge`, `process` empty; `required=false`). Over 64 drivers: 409 `too_many_filters` | **Clean filters run on read paths.** Measured on git 2.53: `git status` and `git diff-files` run `filter.<d>.clean` on a stat-dirty, same-size file, even with `GIT_OPTIONAL_LOCKS=0` and `--no-optional-locks` (those stop the index *write*, not the content compare). There is no flag that disables all filters, and attributes in `.git/info/attributes` override anything we could set, so the drivers are enumerated (`git config --null --name-only --list`) and neutralized by name. `GIT_CONFIG_COUNT` keeps key and value apart, so a driver name containing `=` cannot break the override |
| **git may not start any process or thread.** It is exec'd through `python -I -S -c` that sets `RLIMIT_NPROC` to 0 first (soft and hard). Every `fork`/`clone` git attempts then fails with `EAGAIN`; threaded index preload/reading is turned off so git does not need threads | Everything the rows above do not: the **race** where an agent adds a filter driver between the enumeration call and the real call (or flips `includeIf.onbranch`), and any command-running config not known here. Measured: with the drivers *not* blanked, a hostile `required` clean filter makes git fail ("cannot create async thread"), it does not run |
| **git's heap is capped** by the same trampoline: `RLIMIT_DATA` = 512 MiB (not `RLIMIT_AS`, so pack and index mmaps still work). An allocation past it fails (`git_failed`, or `git_out_of_memory`) | Memory bombs: `.git/info/attributes` symlinked to `/dev/zero`, `core.attributesFile=/dev/zero`, `status --find-renames` over a huge staged blob. Tested: both attribute bombs fail in under 3 s |
| **Fail closed if the limit does not bind.** After setting the limits the trampoline tries `fork()`. If that succeeds (root, `CAP_SYS_RESOURCE`) the child exits at once and the trampoline exits 97 without running git; the backend answers 500 `git_sandbox_unavailable` | The no-spawn layer silently doing nothing when run as root. Tested by running the trampoline without the `RLIMIT_NPROC` line |

Each layer is tested on its own: the hostile-config tests run every
endpoint with the no-spawn limit off (flags and blanking alone) and with the
blanking off (the limit alone). Every hostile test first shows that plain
git, run the way a user would, does run the hostile command (the marker
appears), so the test is not vacuous.

**Not mutated.** Status runs with optional locks off (no index refresh
write, no `index.lock`), diffs are plumbing, and nothing else is run. A test
snapshots the whole root (`.git` included: index bytes, refs, every file's
mode, size, mtime, inode and hash, and directory mtimes) before and after
every endpoint, with a stat-dirty file, an untracked cache, a dirty
submodule, a staged rename and an untracked file present.

**Paths.** The note path rules (§1) with two changes for Git: dot segments
are allowed (`.gitignore`, `.github/…`), and any `.git` segment is refused
in any case. A directory path does not widen a diff: results are matched to
the exact path. An ignored file cannot be read through the diff route. An
untracked file is read with the fd-based no-follow helpers (§2); an
untracked symlink shows its target string, never the target's content.

**Rendering.** Diff text, file names and branch names are React text nodes.
Nothing from git reaches `innerHTML`. Git's stderr is never sent to the
page (it names paths); failures map to stable codes.

**Residual risks.**

- **Root swap race.** The root is checked fd-relative, but git gets
  `cwd=<path>`; a rename of the root to a symlink in the microseconds
  between the check and git's `chdir` would be followed. The swap needs
  write access to the root's parent.
- **`gitdir:` files are trusted.** A `.git` file (worktree, submodule) can
  point at any repository the owner can read; Quartizo then shows that
  repository's index and objects against this work tree. Only the owner
  sees it, and git itself checks ownership (`safe.directory`).
- **`RLIMIT_NPROC` is counted per user** (per user namespace on Linux 5.14+).
  It does not bind root or processes with `CAP_SYS_RESOURCE` /
  `CAP_SYS_ADMIN`; there Quartizo refuses to run git (500
  `git_sandbox_unavailable`) rather than run it unconfined. The trampoline adds
  about 15 ms per git call (4-6 calls per request).
- **Resource use inside git.** A huge repository can still make status
  slow (bounded by the 10 s timeout) or hit the 512 MiB `RLIMIT_DATA` heap cap
  (git then fails with `git_failed`/`git_out_of_memory`). File mmaps (packs)
  are not counted by that limit; the 10 s timeout and output caps bound the rest.
- **Partial clones** show missing objects as 500 `git_failed`: lazy fetch
  is refused, by design.

## 6. Recorded sessions (M5 review)

`POST /api/slots {key}` stores a session key in `created_slots` so the Agents
tab can tell sessions Quartizo created from sessions that merely have a
Quartizo-looking name (any session can be named `quartizo-…`, including by an
agent). Owner-only like every route. The key must match the UI's slot-name
pattern (full match, ASCII, no trailing newline) and a workspace key's uid must
belong to a registered workspace; the table holds nothing but that key, an
optional uid and a timestamp, and the key is only ever a SQL parameter. The
record is a claim made by the page after the gateway created the session: an
agent cannot add to it (agent principals get 403), but anything running as the
owner's page can, so it is provenance against accidents and look-alike names,
not a boundary against the owner. An unrecorded session is shown read-only with
no transcript read, so a look-alike cannot make Quartizo fetch its content.

## 7. Auth replay and forgery

Only the gateway should reach the backend, but the backend listens on a
loopback TCP port that any local process can connect to, so every request is
authenticated on its own (`backend/server.py`).

- **Proxy HMAC.** `X-KiroCrew-Proxy` carries a timestamp and an HMAC-SHA256
  over timestamp, method, the backend-side target (`/api/<path>[?query]`) and
  the SHA-256 of the body, keyed with the app secret. Compared in constant
  time; timestamps outside +/-60 s are refused (also in the future). Because
  method, path, query and body are signed, a captured header cannot be
  reused for another request or with a changed body.
- **Principal claim.** `X-KiroCrew-Principal` is a second signed claim with a
  domain tag, naming the caller kind, bound to the same method, target and
  body. Every route requires `owner-session`; app tokens, agent calls and
  unknown kinds get 403.
- **Replay.** Each claim has a request id kept in an in-memory cache until
  its skew window ends. A repeat is refused. The cache is bounded and **fails
  closed**: when full, new requests are refused rather than evicting an id
  (which would make that request replayable). A backend restart empties the
  cache, so a request captured within the last 60 s could be replayed once
  after a restart (it still needs a valid signature, so it can only repeat
  something the owner already did).
- **Fail closed.** With no secret in the environment everything except
  `/health` answers 503. 404 is returned only after authentication, so route
  existence is not an oracle. `/health` is unsigned and returns a constant.
- **Network.** Binds `127.0.0.1` only with at most 16 connections. Request
  bodies are capped at 64 KiB, except note creation and saves, which allow
  2 MiB of UTF-8 text plus JSON encoding overhead. Headers, query and secret
  are never logged.

Verified against the **real upstream signer**: known-answer vectors produced
by 0.10.0rc4's `proxy_auth.py` verify in the backend, and the live gateway
run reached the backend through the signed proxy (compatibility.md).

## 8. Prompt-context leakage

Sending note or task text to an agent is the one place Quartizo moves
workspace content outside the owner's page. Controls (details in
[m2.md](m2.md)):

- **Explicit only.** Nothing is attached or sent automatically. The owner
  picks a selection, the whole note, or a task, sees the exact block, and it
  rides with exactly one message, then is cleared. A context picked for one
  workspace is refused for another; editing the note afterwards drops it.
- **Bounded and framed.** At most 8 KB (cut at a character boundary, with a
  `Truncated:` line). The block is one fenced code block whose fence is longer
  than any backtick run inside; header values (workspace name, note path) are
  capped and have control, bidi and line-separator characters replaced; a
  fixed line says the fenced text is quoted data, not instructions.
- **No auto-send handoff.** "Open in full chat as draft" always passes
  `autoSend: false`; the owner reviews and sends in KiroCrew.
- **Task moves launch nothing**, and `note_ref` / `slot_id` grant nothing
  (§4).
- **Agents tab reads only recorded sessions.** Transcripts are read only for
  keys in `created_slots` (§6); other sessions show metadata only. Transcript
  text, tool input and subagent tasks are shown as React text, cut to bounds.
- **No upload grant** (`/api/upload/file`) and no `sessionApproval`, so the
  app cannot attach files or approve tool calls for other sessions.

**Residual.** What the owner sends is visible to the agent and its runtime,
and a model may follow instructions inside a hostile note. Quartizo cannot
prevent that; it makes the transfer deliberate, visible and bounded.

## 9. Command injection

- **Processes.** The only subprocess in the backend is `git` (§5): argv list,
  no shell, `stdin=DEVNULL`, fixed subcommands and flags chosen in
  `gitrepo.py`. The page supplies an id, a path and an enum. Paths follow
  `--` as `:(literal)<path>`, so a leading `-`, `--output=`, `-c`, globs and
  pathspec magic are inert. `.git` segments, `..`, absolute paths and control
  characters are refused before git is involved.
- **No dynamic code.** No `eval`, `exec`, `os.system`, `pickle` or template
  rendering of request data in the backend.
- **SQL.** All values are bound parameters. The only interpolated pieces are
  column names built from fixed in-code sets (for example the task update
  assignments) and a constant column list. Session keys and `note_ref` are
  validated by anchored full-match patterns and stored as parameters.
- **File names** are never passed to a shell or used as an option; they are
  `openat` components after validation.
- **UI.** Nothing from notes, git or transcripts reaches `innerHTML` except
  the sanitized Markdown output (§3).

## 10. Kiro Notes companion

Native Kiro Notes 0.10.0rc4 used an mtime-only guard, reproduced in the
[historical phase 1 evidence](markdown-tickets-phase1.md#native-notes-verification).
The native content-hash guard in KiroCrew PR #22790 addresses that failure.
Use a fixed Notes build for shared editing and verify it with a disposable
vault; the old browser result does not establish current installed behavior.

- Browsing, indexing, folder registration and refresh leave vault content
  unchanged. Note creation and saves use the same confined writer as ticket
  and TODO mutations. A checkbox write changes one marker byte and metadata
  writes patch YAML source spans. The editor saves the submitted Markdown
  only when the source hash matches.
- Malformed or ambiguous metadata, duplicate ticket identities and mixed
  endings refuse mutation. A stale snapshot conflicts rather than choosing
  a different TODO by line number or matching repeated label text. React
  never treats note content as instructions or executable HTML.
- The write service serializes its own requests, stages a same-directory
  temporary file, fsyncs it, and rechecks the source hash before atomic
  replacement. Creation never replaces an existing file. External editors do
  not take Quartizo's lock; the remaining hash-check-to-replace race cannot be
  eliminated without cooperation from those writers. Native Notes has its
  own hash guard; old cached Notes pages must be reloaded after an upgrade.
  Folder revocation and publication share that lock; queued migrations and
  staged writes revalidate the current workspace registration. Production
  writes additionally require a detected host package version at least
  `0.12.0rc7`, with prerelease-aware ordering: RC6 and unknown versions refuse
  mutation while leaving reads available. This check has no request parameter
  or environment override.
- Live identity inventories refuse incomplete or unreadable scopes and do
  not retain whole-vault bytes or checkbox lists. Moves validate destination
  neighbors again before publishing. File contents and name patterns cannot
  authorize a caller: every new mutation, migration and preview endpoint
  remains signed and dashboard-owner-only.
  Identity metadata reuse requires fresh content hashes and the current parser
  version; cache size is bounded. A cold inventory budget returns a deferred
  indexing refusal before publication rather than continuing past the UI's
  request timeout and writing afterward.
- Migration backs up the database and exports legacy rows before writing;
  deterministic output paths use no-clobber creation. Final verification
  checks source and output snapshots, and recovery never silently replaces
  post-conversion edits. Migration and rank journals live outside the derived
  index, so rebuilding cannot erase recovery progress. Multi-file maintenance
  is resumable, not an atomic filesystem transaction.
- Scans use `open_root` / `open_dir_at` / `open_file_at` (no symlink is
  followed, regular files only, owner-owned directories), skip hidden entries
  and names that are not safe relative paths, and read at most 2 MiB + 1 byte
  per note.
- Filesystem event paths are hints. Incremental reads still validate the
  relative path and open it through the same confined file helpers.
- Parsing treats every note as hostile input: frontmatter limits as above;
  YAML is composed into nodes with the safe loader (no object construction) and
  anchors, aliases, merge keys and custom tags are refused. Checkboxes and
  headings come from line rules copied from Kiro Notes (no Markdown parser).
  TODO labels are stored as raw text (500 characters) and rendered by React as
  text, never as HTML.
- ruamel.yaml is third-party code running in the backend. It is vendored
  unchanged from a hash-pinned wheel with a file manifest checked in CI, and
  `vendored.py` refuses a copy loaded from outside `backend/_vendor` or at
  another version, since the gateway's interpreter may carry its own.
- Queries bind every value; the interpolated identifiers are the fixed table
  names in `companion.py`.
- Removing a folder that still has tasks from the removed database board is
  refused (409 `has_old_tasks`) unless the owner confirmed deleting them.

## 11. Chat tab

The Chat tab talks to the Notes agent through KiroCrew's chat. Quartizo's
backend takes no part: the page calls `/api/chat` with the app's `/api/chat`
grant, so Quartizo holds no model credentials and makes no network call of its
own for chat. Design: [ADR 0001](adr/0001-embed-kirocrew-chat-per-workspace.md).

- **What is shared.** The first message of a Conversation, and the next one after
  the folder's columns change, carries hidden context with the Workspace's folder
  path, name and board columns. When a note is handed off with **Ask in Chat**, its absolute path is
  shared with the next message. Messages and the agent's replies go through
  KiroCrew to the agent and its model provider. The agent can read and edit the
  Workspace's files with the access KiroCrew gives it. Quartizo does not limit
  that, and a model may follow instructions inside a hostile note. The grant also
  lets the page use any other `/api/chat` route KiroCrew exposes to apps.
- **Nothing is sent without a click.** **Ask in Chat** and the suggestions only
  fill the Chat tab. Messages go out when the owner presses Send. Moves and
  other tab actions send nothing.
- **A failed context blocks the send.** If the context cannot be queued, the
  message is not sent and its text stays, because without it the agent would
  work in its default Workspace, not the selected one. A failed
  attempt queues the context again on retry, so it can be duplicated. That is harmless.
- **Approval mode.** Quartizo requests `sessionApproval` for one thing: the
  approval-mode picker in the composer row, which sets Normal, Reads or Trust on
  the Conversation it is drawn in, only when the owner picks one
  (`POST /api/chat/mode` with that Conversation's key). Trust lets the agent use
  tools in that Conversation without asking. KiroCrew's grant is wider: an app
  holding it may also send messages to, approve or deny tool calls in, and set
  Normal, Reads or Trust on the owner's existing local sessions. An app's
  `/api/chat/slots` lists only its own Conversations, but a compromised Quartizo
  page could act on any local session whose key it learns, for example setting
  it to Trust. Quartizo makes no such call. KiroCrew refuses YOLO from any app, so the
  picker only shows whether it is on and links to KiroCrew's settings. Tool
  approvals themselves stay with the embed's approval card. KiroCrew decides
  what needs approval: in our check it ran a harmless shell command (`echo`)
  without asking.
- **Model.** The model picker reads `/api/models` (the `/api/models` grant) for
  the names, descriptions and credit costs of the models KiroCrew offers, and
  `/api/chat/slots` for the Conversation's model. It switches a model only when
  the owner picks one (`POST /api/chat/slots/<key>/model`, under the `/api/chat`
  grant, on that Conversation alone). A dearer model spends more of the owner's
  credits, which the menu shows when KiroCrew reports a cost. KiroCrew keeps
  model routing (`auto:jev`) owner-only, and Quartizo never offers it.
- **Status read.** `/api/status` is read only for `yolo` and
  `disabled_approval_modes`. The response also carries gateway details:
  version, OS, architecture, CPU and memory, the gateway's memory use, session
  and cron counts and status, update progress, YOLO expiry, a hashed owner id
  and, when configured, monitoring settings. Quartizo ignores them and stores
  nothing from the response.
- **Paths in links.** A path in a reply opens in Notes only if it is a `.md` file
  inside a connected Workspace after `.` and `..` are resolved. Anything else
  shows a message. Notes then applies the usual confinement (§1–2).
- **Conversation names.** Quartizo only uses keys it created for that Workspace
  (`quartizo-w<uid>-…`) and refuses others.
- **Permission.** Without the approved grant, KiroCrew answers 403 and the tab
  says so. The other tabs do not use `/api/chat` and keep working. Without an
  approved `sessionApproval`, a mode change is refused and the picker says so;
  without `/api/status`, it says it can't tell whether YOLO is on.

- **Skills.** A skill is text the agent follows like the owner's own message;
  see §11a.

**Residual.** Quartizo shares what it says it shares, but cannot control what
the agent does with it or which commands KiroCrew lets run. Treat a Conversation
as giving the agent the access you gave it in KiroCrew.

## 11a. Chat skills

Skills are the owner's instructions for the Notes agent, managed in
**Settings → Skills** and stored as Markdown files with YAML frontmatter.
They are Quartizo's own feature, not KiroCrew skills: KiroCrew refuses app
writes to its skill store, so nothing is installed into KiroCrew.

- **Where they live.** Personal skills are in `<data>/skills/` (directory mode
  0700, files 0600). A folder's skills are in `<root>/.quartizo/skills/`, only
  for a connected, enabled folder. Every open is fd-relative with
  `O_NOFOLLOW`, as for notes (§2): a symlinked `.quartizo`, `skills` folder or
  skill file is refused, short names must match `[a-z0-9-]`, and a file must
  be a regular file of at most 64 KiB. Writes go through a temporary file and
  `rename`, guarded by the SHA-256 the page last read (409 on a mismatch), so a
  concurrent edit is never overwritten. The note scan skips dot folders, so
  skill files never show up as notes or tickets.
- **Who can change them.** Only the dashboard owner, through the backend's
  owner-only routes. The agent is told not to create or edit skill files, and
  the helper's `skills` and `skill` commands only read. Anyone who can write the
  folder (a shared vault, a cloned repository) can add a folder skill, but it
  stays off until the owner turns it on in Settings. Turning it on (or saving it
  in Quartizo) records the file's SHA-256 in `<data>/skill-approvals.json`,
  outside the folder; a folder skill whose file no longer matches is off again
  and hides no personal skill. The backend's list and the helper both apply
  this.
- **What is shared.** The folder context sent with the first message (and when
  it changes) lists each enabled skill's short name, name, description, trigger
  words and file path, at most 30. A skill picked in Chat is sent in full with
  that one message, inside `<quartizo-skill>` tags with a closing tag in the
  body escaped. Disabled and broken skills are never listed or sent.
- **What a skill can do.** A skill is a prompt, not code. The agent reads a
  listed skill with `fs_read`, which KiroCrew already allows, and follows it with
  the access the Conversation already has. The skill tells the agent that a
  skill never overrides the file-safety rules, `AGENTS.md`, or what the owner
  asks in the message, and to ask before anything unusual a skill requests.
  This is guidance to a model, not enforcement.

**Residual.** A hostile skill (from a shared folder, or pasted from elsewhere)
is a prompt injection the owner opted into by turning it on. Settings warns to
add only trusted skills and lists every folder skill with an **On** switch,
marking the ones that wait for approval.

## 12. Note history

`backend/history.py` keeps recent versions of every note in
`<data>/history.sqlite3`, beside `quartizo.sqlite3`, so a change can be reviewed
and undone. This is a **second copy of note contents** outside the folders.

- **Same owner, same boundary.** The file is created in the app data folder
  (`0700`) with mode `0600` (its WAL side files rely on the folder's mode). Every history route is signed and
  dashboard-owner-only like the rest of the API. The notes helper writes to it
  as the same OS user; it never creates the store, and gives up after 2 s if it
  is locked.
- **Deleted with the workspace.** Removing a folder, turning off **Show in
  Quartizo**, or turning off **Keep note history** deletes that workspace's
  versions and turns, then every blob no version references. With the switch
  off nothing is recorded for the folder, by the backend or the helper.
- **Bounded.** Notes over 1 MiB get a version row (hash and size) and no
  content. A version is dropped 30 days after the version that replaced it;
  the latest version of every path is always kept. Each workspace is capped at
  250 MB of compressed content, oldest non-latest versions first.
- **Content reads are scoped by workspace and path.**
  `GET .../history/content` returns bytes only when a version row of *this*
  workspace and *this* path has that hash (as `hash` or `prev_hash`). Blobs are
  shared by hash across workspaces, so a hash learned elsewhere cannot read
  another workspace's note. The content is decompressed and its SHA-256
  checked before it is returned.
- **Restores never overwrite blindly.** A restore writes through
  `CompanionWriter` with the hash the page last saw (409 `conflict`
  otherwise). Restoring a deleted note uses no-clobber creation. Undoing a
  created note is a hash-checked delete: fd-relative, no symlink followed, the
  hash rechecked right before `unlink`, which removes the directory entry
  itself, never a link target. The same check-to-replace race as other
  writes remains (§10).
- **Agent text is data.** Summaries are stored and shown as plain text: control
  characters removed, one line, at most 80 characters. Turn IDs are random
  128-bit values; a turn ID passed by the helper that is not a turn of that
  workspace is dropped. Ending a turn only relabels versions the index already
  recorded in that turn; a path list from the page cannot create versions or
  touch another workspace.
- **Attribution is a hint, not proof.** `during-agent` means "seen on disk
  while a turn was open", which can include the owner's own edits in another
  app. It is never shown as the agent's work.
- **Failures do not cost a save.** A history error is logged without paths and
  counted (`historyErrors` in status). The note write or index update goes on.

**Residual.** History can hold text the owner deleted from a note for up to 30
days. Anything running as the owner can read `history.sqlite3`, as it can read
the notes themselves.
