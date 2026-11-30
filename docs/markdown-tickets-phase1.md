# Markdown tickets: phase 1 contracts and evidence

Current implementation and 2026-11-06 verification are recorded in
[compatibility.md](compatibility.md#editable-companion-verification-2026-11-06).
The fixed native save function now passes the preserved-mtime backend probe
with a hash token; the historical browser failure below remains the record
of the original blocker. This does not claim a repeated live native-browser
or sync test.

Historical experiment date: 2026-10-20. Implements the format spike in
[the release plan](markdown-tickets-plan.md). These experiments are not
imported by the backend. The production companion now has its own parser and
index; see the November update below for the writable resumption.

## October 20 experiment state

| Acceptance check | Evidence | State |
|---|---|---|
| Recognize a ticket; change its status without touching unrelated bytes | `spikes/markdown_tickets/test_source.py` | Passed |
| Toggle the intended checkbox, preserving all other bytes | Source-location, repeated-text, Unicode, BOM, LF/CRLF/lone-CR tests | Passed |
| Report duplicate identities without merging notes | Complete fixture-snapshot inspection retains both paths and diagnostics | Passed |
| Pin parser dependencies and finalize ordering | Isolated requirements, rank tests, and contracts below | Passed |
| Native Notes navigation and concurrent editing | Shared fixture attached in both apps; normal refresh/conflicts pass; real Notes editor silently overwrites timestamp-preserving edits | Blocked |

At the time, phase 2 shared-write integration was blocked by the native save
bug. The evidence below records that old version's behavior, not the status
of newer KiroCrew releases.

## Run the experiment

From the repository root, using Python 3.12 or newer:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r spikes/markdown_tickets/requirements.txt
make test-formats PYTHON=.venv/bin/python
.venv/bin/python -m spikes.markdown_tickets.fixtures /tmp/quartizo-markdown-fixture-new
```

The fixture command refuses an existing destination. It creates eleven notes,
including deliberately malformed metadata, duplicated ticket IDs, existing
unrelated properties, nested/alternate list markers, code examples, repeated
checkbox text, Unicode, BOM/CRLF, mixed endings, and a missing final newline.
Do not attach the source-code directory as a test vault.

The format suite is included in `make check` and CI. Its dependencies are
installed separately from backend tests so the existing application is still
tested with its stdlib-only runtime. For the whole check locally, install Ruff
0.17.1 in the venv and run `make check PYTHON=.venv/bin/python RUFF=.venv/bin/ruff`.

## File and metadata contract

Files are UTF-8, at most 2 MiB, with an optional UTF-8 BOM. Frontmatter starts
on the first physical line (after the BOM) with `---`, optionally followed by
spaces/tabs, and ends at the next such delimiter. An unclosed block is a
diagnostic; its contents must not produce TODOs. Frontmatter is limited to
64 KiB, 8,192 parser events, and 64 collection levels.

YAML is parsed with the pinned pure-Python safe parser, using nodes rather
than object constructors. Duplicate keys at any depth, non-string keys,
merge keys, anchors/aliases, custom tags, malformed YAML, and non-mapping
documents produce diagnostics and refuse mutations. The conservative
anchor/alias restriction is a spike limitation, not a claim that these are
invalid YAML. Notes remain readable. Body TODOs can still be extracted from
a closed block with invalid metadata, but cannot be toggled until repair.

| Property | Contract |
|---|---|
| `type` | Exact string `ticket` selects a board note. Ordinary notes need no properties. |
| `id` | Canonical lowercase hyphenated UUID, or preserved lowercase 32-hex legacy UID. New tickets will use UUIDv4. IDs are persistent, case-sensitive strings; native vault IDs never substitute for them. |
| `status` | Exact string: `backlog`, `ready`, `in_progress`, `review`, or `done`. |
| `order` | A quoted, fixed-width 32-character lowercase hexadecimal string, excluding the two boundary values below. |
| `quartizo_session` (reserved optional field) | A Quartizo session key under the existing slot-name rules, scoped to the workspace when applicable. The spike preserves it but does not validate or change it. Runtime session state stays in application storage. |

The first real top-level body H1 supplies the title, using its inline text
(without emphasis/link markup). Without an H1, use the filename without `.md`.
Code and quoted headings do not supply titles. The future description is the
body with that H1 source range omitted; it is not an authoritative SQLite
copy. The spike demonstrates title extraction, not description editing.

Explicit promotion refuses any pre-existing `id`, `type`, `status`, or `order`
property, even one that looks compatible. Resolving those meanings requires a
separate repair decision. Promotion preserves existing block properties and
the original body. Adding fields to flow-style frontmatter is unsupported in
the spike; changing a simple scalar already inside a flow mapping is tested.

Status updates replace only the selected scalar's source span. Plain, single-
and double-quoted string scalars are supported; multiline status values are
refused. No full-document serialization occurs. This preserves unrelated
comments, whitespace, quoting, nested YAML, Markdown, BOM, and final-newline
state. Mixed line endings remain readable but all mutations are refused.

Malformed or missing ticket fields keep the path and diagnostics visible.
Duplicate IDs must be checked over all registered workspace scopes in the
production service, and all copies must be quarantined from identity-based
writes until repaired. The prototype inspects an explicit complete fixture
snapshot, retains every path, and reports every duplicate. Its byte-transform
helpers alone do not enforce a cross-workspace duplicate guard.

## Ordering contract

Ranks encode unsigned 128-bit integers as fixed-width lowercase hexadecimal.
Compare using ASCII/binary lexical order, then persistent ticket ID for equal
ranks. Do not use a locale collation or convert the rank to a JavaScript number.

```text
reserved lower boundary: 00000000000000000000000000000000
initial rank:            7fffffffffffffffffffffffffffffff
reserved upper boundary: ffffffffffffffffffffffffffffffff
```

For a move, remove the moving ticket from its old position, validate the
destination neighbours and their source hashes, and choose the integer
midpoint between their ranks. A missing neighbour uses the appropriate
reserved boundary. A successful ordinary move changes one file. Keys never
grow beyond 32 characters. Repeated insertions into the narrowest gap can
exhaust it; the spike returns `RankExhausted`, never equal or truncated ranks.

The pure rebalance planner assigns evenly spaced ranks in the existing total
order. Production maintenance must be resumable:

1. Record the column snapshot, ordered IDs, paths, hashes, proposed ranks,
   and progress in durable application state, separate from the derived index.
2. Mark the column as under maintenance and block Quartizo moves there.
3. Validate and patch one file at a time, recording each resulting hash. On
   restart, recognize already-applied patches by their resulting content.
4. On an unrelated external change, stop and reconcile before continuing.
   Clear maintenance only after every planned file is verified and reindexed.

This is not a multi-file filesystem transaction. Other editors can observe a
partially applied rebalance. The companion must show the maintenance state;
there is no automatic rollback that rewrites intervening user edits. Journals,
column locking, and production rebalance execution belong to phase 2.

## TODO and source-location contract

Use CommonMark block parsing. A TODO is a list item's first paragraph beginning
with `[ ]`, `[x]`, or `[X]`, followed by whitespace or the end of the paragraph.
Recognize `-`, `+`, `*`, ordered `.`/`)` markers, nested items, quoted lists,
tabs, and a first paragraph beginning on the line after an empty list marker.
Ignore fenced/indented code, inline examples, escaped list markers,
frontmatter, later paragraphs in a list item, and unsupported states such as
`[/]`. Empty labels are valid. Each marker appears once, including in tickets.

The pinned paragraph rule is wrapped to capture its physical source position
after the Markdown parser removes list/blockquote prefixes. Parser upgrades
must rerun these position tests. No substring search guesses among repeated
TODO text. Parser nesting/resource limits need additional large-vault testing
before this spike becomes a production indexer.

Each result contains the entire-file SHA-256, UTF-8 byte offset of `[`,
one-based physical line, one-based Unicode code-point column, checked state,
raw inline Markdown label, list depth, and nearest preceding top-level heading.
Line/column are for display/navigation adapters, not mutation identity. A
future editor adapter must explicitly convert to UTF-16 coordinates if needed.

Toggle requests carry a source hash and the indexed source reference. Reread
and parse the current file, match the complete source snapshot, and patch only
the single ASCII byte inside the brackets. A stale hash, mismatched marker,
or forged location is refused. A request that already matches the checked
state is byte-for-byte idempotent, including an existing uppercase `X`.
Checkbox completion never changes ticket status.

The spike applies patches through the existing confined note writer in a
disposable-file integration test. That proves compatibility with its hash
checks and byte-preserving atomic replacement. It does not implement per-file
Quartizo write serialization, derived indexing, HTTP routes, or external-writer
coordination; those remain phase 2 work. Preserve the existing late hash check
and documented residual check-to-replace race when integrating it.

## Native Notes verification

The installed version examined is KiroCrew 0.10.0rc4. Reading the Notes
manifest, Python backend, and current frontend bundle establishes candidates
to test, not a supported embedding or navigation API. Installed bundle hashes
must not become a runtime integration dependency.

An isolated gateway was started with a new home under `/tmp`, no tunnel, and
crons disabled. Authentication worked, but `/md-notebook` showed the coding-
agent setup gate because no supported agent was installed. Existing user
vaults and installed Notes code were not changed. The user's normal gateway
was then started and authenticated at `http://localhost:5476`. Notes initially
reported that it was disabled, then became available during the session.

A fresh local-only Git fixture at
`/tmp/quartizo-notes-phase1-dgol0jq6/vault` was attached through native Notes'
**Attach a folder** form and registered in Quartizo as **Phase 1 disposable
vault**. Knowledge indexing remained off. The fixture has no remote. Existing
user vaults were not edited.

### Real browser results

| Scenario | Actual result |
|---|---|
| Open `ticket.md` in native Notes and Quartizo | Both show the same original file, including its frontmatter and Markdown body |
| Clean native buffer; change status to `review` and check the first TODO through Quartizo's existing confined file writer | Native Notes refreshes automatically and shows both changes |
| Add native unsaved text, then atomically replace the file with a new status and checkbox state 34 ms later (before the 1,000 ms autosave debounce) | Notes shows **This note changed on disk since you opened it** with **Use the version on disk** / **Keep my version**; the draft stays in the editor and external bytes remain on disk |
| Resolve that disposable conflict using the disk version | Native Notes loads status `in_progress` and all four completed checkboxes |
| Add native unsaved text; atomically replace the file 24 ms later with status `done` and its final checkbox unchecked, preserving the prior mtime exactly | Native autosave succeeds without a conflict alert; disk and Quartizo show stale status `in_progress`, the final checkbox checked, and the native text. Both external changes are lost |

The normal conflict screenshot and timestamp-preserving reproduction screenshot
were saved as local chat artifacts. Input text and the external version for the
last test are also retained beside the disposable fixture. The installed backend
SHA-256 below was rechecked before browser testing and was unchanged.

Native selection leaves the URL at `/md-notebook`; its notes are buttons rather
than file links. No supported file/line deep-link contract was established.
The initial navigation adapter must therefore show workspace-relative source
path/heading and an explicitly labeled **Open Kiro Notes** action. App navigation
is verified; precise note/line targeting remains unsupported. Rename, sync and
restart scenarios were not completed after the shared-write blocker was
reproduced.

The installed backend probe completed against KiroCrew 0.10.0rc4, with Notes
`server.py` SHA-256
`b7c9ada2cc28b78adb8ffbbd1d93655454412e228686c3a09b1056dbb22c20a1`:

| Reproduction | Actual result |
|---|---|
| Read note; change its status externally; advance its mtime by 10 ms; save the stale editor contents with the original `baseMtime` | 409; external content preserved |
| Read note; change its status externally; preserve the original mtime with `os.utime`; save the stale editor contents with the original `baseMtime` | Save succeeds; the externally changed status is lost |

The backend table records calls to the installed production save function on
disposable files. The real browser reproduction above independently confirms
the second case through native autosave. This proves a limit of the timestamp
guard, including timestamp-preserving tools or coarse timestamp clocks; it
does not imply every ordinary save loses changes. Quartizo's hash guard cannot
strengthen the other application's stale-write check.

Per the release plan, this is a blocker for unrestricted concurrent writes.
The next decision is a narrow upstream hash-based freshness change, or an
explicitly reduced workflow that prevents simultaneous native and companion
writes. A visual warning alone does not establish exclusive access. This spike
does not patch the installed package or change the agreed release workflow.

Real-host checklist:

1. Done: attach a disposable fixture folder in both native Notes and Quartizo.
2. App/vault/file opening works; no supported exact source-range navigation
   was established. The source-path/heading and app-opening fallback is required.
3. Clean refresh and ordinary dirty-buffer conflicts pass. Timestamp-preserving
   external edits are silently overwritten; this acceptance check fails.
4. Pending: after resolving the write-workflow decision, repeat after rename,
   native sync, and restart before changing the production board.

`probe_native_backend.py` optionally calls the installed backend save function
on temporary notes. It checks normal stale timestamps and timestamp-preserving
external changes. Run it with the interpreter that has KiroCrew installed.
It never modifies installed source, uses only its test-state-directory hook,
and is not a substitute for browser tests or a native dirty-buffer contract.

The report is retained in `markdown-tickets-native-probe.json`.

## Repository validation

`make check` passed with `PYTHON=.venv/bin/python`, `RUFF=.venv/bin/ruff`, and
the inherited `GIT_PAGER`/`PAGER` overrides removed (`TERM=xterm`). Ruff, strict
UI type checking, 233 backend/integration test cases (12 live-gateway cases
skipped without their explicit credentials), 227 UI tests, 23 format tests,
and the rebuilt-bundle drift check completed successfully. The UI bundle has
no diff. An earlier run with `GIT_PAGER=cat` failed the existing pager-control
test; socket-restricted runs also could not start HTTP test servers. No test
was changed to work around either environment restriction.

## Dependency decision

Pin `ruamel.yaml==0.19.1`, `markdown-it-py==4.0.0`, and its transitive
`mdurl==0.1.2` in `spikes/markdown_tickets/requirements.txt` for the spike.
The production backend uses only ruamel.yaml 0.19.1, vendored unchanged from
its hash-pinned wheel in `backend/_vendor/`; markdown-it-py and mdurl remain
isolated spike dependencies (see [dependencies](dependencies.md)). After the
spike, `backend/mdsource.py` adopted native Kiro Notes' line rules for TODOs
rather than CommonMark. Its display and mutation targets must agree with
that production grammar. The spike retains the broader parsing experiment
and mutation prototypes.

The [ruamel.yaml API](https://yaml.dev/doc/ruamel.yaml/api/) provides safe
loading, and its [round-trip documentation](https://yaml.dev/doc/ruamel.yaml/detail/)
explicitly describes formatting normalization. This is why exact node-span
patching is required. The [Markdown token documentation](https://markdown-it-py.readthedocs.io/en/latest/api/markdown_it.token.html)
defines line maps; column capture additionally depends on the pinned paragraph
rule and is verified by the fixture tests.

## November 6 resumption

The Notes content-hash guard in [KiroCrew PR #22790](https://github.com/kirodotdev/KiroCrew/pull/22790)
merged on November 4. The user authorized the original editable companion
on November 6. The current release scope and acceptance checks are in the
[plan update](markdown-tickets-plan.md#update--2026-11-06-resume-the-editable-companion).

Preserve the historical failure report. Do not present its 0.10.0rc4 result
as a current failure, and do not claim local native acceptance solely from
the upstream merge. Verify the fixed installed Notes editor with a
disposable vault, including a timestamp-preserving external edit before a
dirty buffer autosaves. The expected result is a conflict that preserves
the external bytes until the user resolves it.

## Wikilinks

Quartizo reads `[[target]]` and `[[target|alias]]` in Markdown prose. The
preview (`ui/src/wikilinks.ts`) and the index (`backend/mdsource.py`) use the
same pattern and the same Markdown parser rules, and `backend/note_links.py`
resolves targets exactly as `makeWikilinkResolver` does. The shared cases in
`tests/fixtures/wikilinks.json` run in both test suites.

Syntax:

- The target ends at the first `|`. It may not contain `|`, `[`, `]` or a line
  break. The alias is everything after that `|` up to `]]`, and may contain
  anything but `]` and a line break (so `[[a|b|c]]` shows `b|c`). Each part is
  at most 256 UTF-16 code units; a longer one is not a link.
- The preview shows the alias, trimmed. With no alias, or an empty one, it
  shows the target as typed, or the note's title when the target is a path.
- Links in code spans, fenced and indented code, Markdown link labels and
  frontmatter are not links. In a table cell, write the alias pipe as `\|`
  (`[[target\|alias]]`), because a bare `|` ends the cell.
- The index stores lookup keys for targets only; aliases never affect
  resolution or backlinks.

Resolution order:

1. The target is trimmed. It is a path when it contains `/` or ends in `.md`
   (any case); otherwise it is a name. A leading `/` and a trailing `.md` are
   dropped, and comparison ignores case. Empty, `.` and `..` segments resolve
   to nothing.
2. A path matches a note's workspace path, and never falls back to a name.
3. A name matches a note's title: its first `# ` heading outside fences, or its
   file stem when it has none.
4. Only when no title matches, a name matches a file stem.
5. A path, title or stem shared by two notes resolves to nothing. A shared title
   also hides any stem with the same name.

Kiro Notes resolves names by frontmatter `title`, else the file name. A link
can therefore resolve differently in the two apps when a note's first heading
and its frontmatter `title` differ. Quartizo keeps its own order so existing
links keep resolving the same way.

When a note moves, `note_links.plan_link_rewrites` keeps links working: a path
link to the moved note gets the new path (without `.md`, unless the note is at
the workspace root where that would make it a name); a title or stem link is
kept while it still resolves to the same note, else replaced by that note's
path. This also covers links to other notes that the move makes ambiguous. Only
the target text changes; the alias, the spaces around the target and links in
code stay as they are. The moved note's links to itself are planned too.

## Tags

Quartizo reads tags with native Kiro Notes' rules, so both apps list the same
tags for a note. The rules mirror `md_notebook/notes.py` in KiroCrew 0.14.0rc3
(`TAG_RE`, `_tag_end`, `mask_code`, `extract_tags`, `parse_frontmatter` and
`parse_note`; the same code is in 0.13.0rc3). They are not the TODO rules
above, which follow Kiro Notes' Preview. Re-check them on each KiroCrew upgrade
by running `~/.kiro/crew-venv-current/bin/python scripts/gen_tags_fixture.py`
and the tests: the fixture `tests/fixtures/tags.json` holds Kiro Notes' own
output.

1. Frontmatter is Kiro Notes' block: `---` and a line break at the very start
   of the file (no byte order mark, no spaces after `---`), up to the first
   later line that is `---` plus optional spaces or tabs. `---` directly
   followed by `---` is not frontmatter, so both lines are body. Without such a
   block, the whole file is body, even when it starts with an unclosed `---`.
2. Frontmatter `tags:` counts only when it is a YAML list. Any other value
   (`tags: a, b`, a mapping, null) gives no frontmatter tags. Each item is read
   the way PyYAML's `safe_load` reads it (YAML 1.1), turned into a string with
   Python's `str()` and NFC-normalized: `yes` is `True`, `010` is `8`, `null`
   is `None`, a date is `2026-01-01`, a nested list is `['a', 'b']`.
3. Inline tags come from the body after code is blanked with two simple
   patterns: ```` ``` ```` to the next ```` ``` ```` (or the end), then a
   backtick span on one line. `~~~` fences, indented code and links are not
   blanked. The text is then NFC-normalized.
4. A tag is `#` after the start of a line, whitespace or `(`, then a letter or
   digit in any script, then letters, digits, combining marks, `_`, `/` and
   `-`. Combining marks keep `#हिन्दी` and vowel-pointed Hebrew whole.
5. The result is unique tags in first-seen order, frontmatter first. Tags are
   case-sensitive (`#Tag` and `#tag` are two tags).

Points to note:

- `#1` and `#2026` are tags.
- A line starting `#tag` is a tag, not a heading. `# Heading` is neither.
- `a#b`, `http://x#frag`, `*#x*` and `\#x` hold no tag; `(#x)` does.
- A tag inside a link label (`[see #x](…)`) counts, because Kiro Notes doesn't
  mask links.
- A tag stops at punctuation (`#tag.` is `tag`) and at a zero-width space.

Limits Kiro Notes does not have: the index keeps at most 64 tags per note
(diagnostic `tag_limit`) and drops tags longer than 128 characters (code
points, after NFC).

Where the index can differ from Kiro Notes (`backend/mdsource.py` `_tags`):

- Frontmatter Quartizo refuses (a duplicate key, anchors, custom tags, non-string
  keys, over 64 KiB; see the metadata contract) gives no frontmatter tags. Kiro
  Notes may still read them, for example the last of two `tags:` keys.
- Quartizo's own frontmatter reading must end at the same place as Kiro Notes'
  block; when it doesn't (lines ending in a bare carriage return), there are no
  frontmatter tags.
- Where Kiro Notes fails the whole note read (an invalid date such as
  `2026-13-01`, `!!int x` or a huge integer in `tags:`), Quartizo lists the
  inline tags only. A plain `<<` or `=` item makes PyYAML reject the
  frontmatter, and both then give no frontmatter tags, but Quartizo checks for
  them only inside `tags:`.
- A lenient `!!binary` item can give an empty tag, as in Kiro Notes.

The preview (`ui/src/tags.ts`) renders inline tags as
`<button type="button" class="qz-tag" data-tag="…">`, a `<span>` with the same
class inside a link, and leaves tags over 128 characters as text. It reads
Markdown structure, so it differs from the index where markdown-it does:
`~~~` fences and indented code have no chips, and a tag right after a
blockquote marker or table pipe (`>#x`, `|#x|`) gets one, because the inline
text starts there. `extractTags` in the same file gives exactly Kiro Notes'
inline tags for a body.
