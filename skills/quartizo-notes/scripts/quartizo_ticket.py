#!/usr/bin/env python3
"""Notes helper for agents working in a Quartizo folder.

It reads notes with Quartizo's own parser (backend/mdsource.py) and link rules
(backend/note_links.py), so the answers match what the app shows. Its write commands make
small, exact, checked edits through the same no-follow, hash-guarded, atomic writes the
app uses (backend/companion_write.py), and record each change in note history.

Reading:
  folders                              enabled folders (name, path, column IDs), default first
  new-id                               a fresh ticket ID (UUID)
  order FOLDER STATUS [--before PATH | --after PATH]
                                       the `order` that places a card last in STATUS, or
                                       just before/after the ticket at PATH
  column FOLDER STATUS                 tickets in STATUS in board order (order, path, title)
  check FOLDER PATH                    one note's ticket metadata and duplicate IDs
  links FOLDER PATH                    forward links and backlinks of one note
  links FOLDER --dead|--orphans|--hubs dead or ambiguous links; notes nothing links to;
                                       the 20 most-linked notes
  lint FOLDER [PATH ...]               findings `path:line:col code message [severity]`

Skills (the person's own instructions, kept in Quartizo → Settings → Skills):
  skills FOLDER                        enabled skills for FOLDER, one per line:
                                       slug, where (folder|personal), name, description,
                                       trigger words; a folder skill hides a personal one
                                       with the same slug
  skill FOLDER SLUG                    one skill's instructions

Writing (PATH is relative to FOLDER; every write command takes --summary TEXT, at most
80 characters, and --turn ID, the `Quartizo turn: <id>` from the chat context):
  replace FOLDER PATH (--find TEXT | --find-file F) (--replace TEXT | --replace-file F)
          [--occurrence N]             literal text; N is 1-based
  append FOLDER PATH (--text TEXT | --text-file F) [--under HEADING]
                                       at the end of the note, or of the section under
                                       HEADING ("Tasks" or "## Tasks")
  set-property FOLDER PATH KEY (VALUE | --item X [--item Y ...]) [--kind string|date]
                                       VALUE true/false -> bool, 12 / 1.5 -> number, else
                                       text; --item (repeatable) writes a list
  unset-property FOLDER PATH KEY
  create FOLDER PATH [--text TEXT | --from-file F]
                                       a new note; refuses an existing path
  move FOLDER OLD NEW [--update-links] rename or move a note; refuses an existing NEW;
                                       --update-links rewrites links in other notes

Writes go only to folders that are turned on in Quartizo (see `folders`), and are refused
while that folder's card migration waits to be verified, while a column rebalance the
ticket belongs to is unfinished, or when the result would reuse another note's ticket ID.
Each write reads the note, applies the change in memory, keeps the BOM and the note's line
ending (inserted text is converted to it), refuses notes with mixed line endings, text
with control characters or invalid UTF-8, and results Quartizo would read as broken, then
replaces the file atomically only if it did not change in between. It prints
`ok PATH OLD-HASH -> NEW-HASH`. If note history cannot be written, the note is still
written and a warning goes to stderr.

Exit status: 0 on success, 1 when the request cannot be done safely (the reason is
printed; nothing was written), 2 on bad usage or when Quartizo's code cannot be loaded.
"""
from __future__ import annotations

import argparse
import errno
import inspect
import json
import os
import re
import sqlite3
import stat
import sys
import uuid
from bisect import bisect_right
from collections import Counter
from contextlib import closing
from pathlib import Path
from types import SimpleNamespace

# skills/quartizo-notes/scripts/ -> app root. KiroCrew links the skill directory, so
# resolve() lands in the installed app, next to backend/ and its provisioned packages.
APP_ROOT = Path(__file__).resolve().parents[3]
for extra in (APP_ROOT / "data" / ".kirocrew-deps", APP_ROOT / "backend"):
    if extra.is_dir() and str(extra) not in sys.path:
        sys.path.insert(0, str(extra))

try:
    import companion_write  # noqa: E402
    import history  # noqa: E402
    import mdsource  # noqa: E402
    import note_lint  # noqa: E402
    from frontmatter_patch import patch as patch_frontmatter  # noqa: E402
    from note_links import LinkIndex, apply_edits, iter_wikilinks, plan_link_rewrites  # noqa: E402
    from workspace import ApiError, validate_relpath  # noqa: E402

    import skills as chat_skills  # noqa: E402
except Exception as exc:  # noqa: BLE001 -- any import failure means "cannot read notes safely"
    print(f"cannot load Quartizo's note code from {APP_ROOT / 'backend'}: {exc}", file=sys.stderr)
    sys.exit(2)

MAX_RANK = mdsource.MAX_RANK
DB_PATH = APP_ROOT / "data" / "quartizo.sqlite3"
DEFAULT_COLUMN_IDS = ("backlog", "ready", "in_progress", "review", "done")
MAX_SUMMARY = 80
HUBS = 20
_TURN = re.compile(r"[0-9a-f]{32}")
_C0 = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
_ENDING = re.compile(r"\r\n|\r|\n")
_INT = re.compile(r"[-+]?[0-9]+")
_FLOAT = re.compile(r"[-+]?(?:[0-9]+\.[0-9]*|\.[0-9]+)(?:[eE][-+]?[0-9]+)?|[-+]?[0-9]+[eE][-+]?[0-9]+")
_FENCE = re.compile(r" {0,3}(`{3,}|~{3,})")
_HEADING = re.compile(r" {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*")
# Diagnostics a write may add without being refused: limits on what is indexed, not damage.
_HARMLESS = frozenset({"todo_limit", "tag_limit"})


class Refusal(Exception):
    pass


def _notes(folder: Path):
    """Yield (relative path, parsed note) for every Markdown note, as Quartizo scans them."""
    for rel, data in note_lint.iter_notes(folder):
        if len(data) <= mdsource.MAX_FILE_BYTES:
            yield rel, mdsource.parse_note(rel, data)


def folders(db_path: Path | None = None) -> list[dict]:
    """Enabled folders as Quartizo lists them (by name), the default first.

    The default matches the app: the folder saved in Settings → Defaults if it is still
    enabled, else the first enabled folder. Reads the database read-only.
    """
    db_path = db_path or DB_PATH
    if not db_path.is_file():
        raise Refusal(f"Quartizo has no folder list yet ({db_path} is missing). "
                      "Connect a folder in Quartizo → Settings → Folders.")
    with closing(sqlite3.connect(f"{db_path.as_uri()}?mode=ro", uri=True)) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute("SELECT * FROM workspaces WHERE companion = 1 ORDER BY name, id").fetchall()
        prefs = [json.loads(r["data"]) for r in conn.execute("SELECT data FROM preferences")]
    saved = {p.get("workspaceId") for p in prefs}
    preferred = saved.pop() if len(saved) == 1 else None  # one dashboard owner, as usual
    out = []
    for row in rows:
        columns = json.loads(row["board_columns"]) if row["board_columns"] else None
        out.append({"id": row["id"], "name": row["name"], "path": row["path"],
                    "columns": [c["id"] for c in columns] if columns else list(DEFAULT_COLUMN_IDS),
                    "missing": not os.path.isdir(row["path"]), "default": False})
    if out:
        default = next((f for f in out if f["id"] == preferred), out[0])
        default["default"] = True
        out.sort(key=lambda f: not f["default"])
    return out


def _column(folder: Path, status: str) -> list[tuple[str, mdsource.Note]]:
    tickets = [(rel, note) for rel, note in _notes(folder) if note.ticket and note.status == status]
    broken = [rel for rel, note in tickets if note.diagnostics or not mdsource.valid_rank(note.order)]
    if broken:
        raise Refusal(f"column {status!r} has tickets with invalid metadata: {', '.join(broken)}. "
                      "Repair them in Quartizo before placing cards.")
    # Board order: rank, then ID (ties are possible after concurrent edits).
    return sorted(tickets, key=lambda item: (item[1].order, item[1].ticket_id or ""))


def _between(lower: str | None, upper: str | None) -> str:
    left = int(lower, 16) if lower else 0
    right = int(upper, 16) if upper else MAX_RANK
    if right - left <= 1:
        raise Refusal("no space left between these cards. Rebalance the column in Quartizo "
                      "(Tasks → More actions → Rebalance…).")
    return f"{(left + right) // 2:032x}"


def order(folder: Path, status: str, before: str | None, after: str | None) -> str:
    tickets = [(rel, note) for rel, note in _column(folder, status)]
    paths = [rel for rel, _ in tickets]
    ranks = [note.order for _, note in tickets]
    anchor = before or after
    if anchor is None:
        return _between(ranks[-1] if ranks else None, None)
    if anchor not in paths:
        raise Refusal(f"{anchor} is not a ticket in column {status!r}")
    i = paths.index(anchor)
    if before:
        return _between(ranks[i - 1] if i > 0 else None, ranks[i])
    return _between(ranks[i], ranks[i + 1] if i + 1 < len(ranks) else None)


def check(folder: Path, path: str) -> list[str]:
    note = mdsource.parse_note(path, _load(folder, path))
    problems = [f"{d.code}: {d.message}" for d in note.diagnostics]
    if not note.ticket:
        return problems + ["not a ticket (no `type: ticket` in the frontmatter)"]
    if note.ticket_id:
        clashes = [rel for rel, other in _notes(folder) if rel != path and other.ticket_id == note.ticket_id]
        problems += [f"duplicate ticket id also used by {rel}" for rel in clashes]
    return problems


# --------------------------------------------------------------------------
# Text checks
# --------------------------------------------------------------------------

def _position(text: str, offset: int) -> tuple[int, int]:
    """One-based (line, column) of a character offset; CRLF, CR and LF each end a line."""
    starts = [0] + [m.end() for m in _ENDING.finditer(text, 0, offset)]
    line = bisect_right(starts, offset) - 1
    return line + 1, offset - starts[line] + 1


def _valid_text(text: str, what: str) -> str:
    """Refuse lone surrogates (bytes that were not UTF-8) and C0 controls other than tab/CR/LF."""
    try:
        text.encode("utf-8")
    except UnicodeEncodeError as err:
        line, col = _position(text, err.start)
        raise Refusal(f"{what} is not valid UTF-8 (line {line}, column {col})") from None
    found = _C0.search(text)
    if found:
        line, col = _position(text, found.start())
        raise Refusal(f"{what} contains control character U+{ord(found[0]):04X} at line {line}, column {col}")
    return text


def _decode(data: bytes, what: str) -> str:
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError as err:
        prefix = data[:err.start].decode("utf-8", "replace")
        line, col = _position(prefix, len(prefix))
        raise Refusal(f"{what} is not valid UTF-8 (line {line}, column {col})") from None


def _newline(text: str, what: str) -> str:
    """The text's one line ending (LF if it has none); refuse mixed endings."""
    found = set(_ENDING.findall(text))
    if len(found) > 1:
        raise Refusal(f"{what} has mixed line endings. Ask the person before converting it "
                      "(Quartizo opens such notes read-only).")
    return found.pop() if found else "\n"


def _in_style(text: str, newline: str) -> str:
    return _ENDING.sub(newline, text)


def _argument_text(value: str | None, file: str | None, what: str) -> str | None:
    if file is not None:
        try:
            data = Path(file).expanduser().read_bytes()
        except OSError as err:
            raise Refusal(f"cannot read {what} file {file}: {err.strerror}") from None
        if len(data) > mdsource.MAX_FILE_BYTES:
            raise Refusal(f"{what} file is larger than a note may be")
        return _valid_text(_decode(data, f"{what} file"), what)
    return None if value is None else _valid_text(value, what)


def _broken_by(path: str, before: bytes | None, after: bytes) -> None:
    """Refuse a result Quartizo would read with new problems (frontmatter, ticket fields)."""
    old = {d.code for d in mdsource.parse_note(path, before).diagnostics} if before is not None else set()
    new = [d for d in mdsource.parse_note(path, after).diagnostics if d.code not in old | _HARMLESS]
    if new:
        raise Refusal(f"the change would leave {path} with problems Quartizo reports "
                      f"({'; '.join(f'{d.code}: {d.message}' for d in new)}). Nothing was written.")


# --------------------------------------------------------------------------
# Files
# --------------------------------------------------------------------------

def _workspace(folder: Path):
    """The minimal stand-in for a registered Workspace that companion_write needs."""
    return SimpleNamespace(path=str(folder), name=folder.name)


def _same_folder(a: str, b: Path) -> bool:
    if os.path.realpath(a) == str(b):
        return True
    try:
        return os.path.samefile(a, b)  # case-insensitive or normalizing filesystems
    except OSError:
        return False


def _registration(folder: Path) -> SimpleNamespace:
    """The enabled Quartizo folder at *folder*, or a Refusal.

    Writes go only to folders the person connected and turned on in Quartizo, like the
    app's own writes (CompanionWriter._require). Reads the database read-only.
    """
    try:
        found = [f for f in folders() if _same_folder(f["path"], folder)]
    except sqlite3.Error as err:
        raise Refusal(f"cannot read Quartizo's folder list: {err}") from None
    if not found:
        raise Refusal(f"{folder} is not a folder that is turned on in Quartizo, so nothing was written. "
                      "Run `folders` to see where you can write, or ask the person to connect it in "
                      "Quartizo → Settings → Folders.")
    with closing(sqlite3.connect(f"{DB_PATH.as_uri()}?mode=ro", uri=True)) as conn:
        row = conn.execute("SELECT uid FROM workspaces WHERE id = ?", (found[0]["id"],)).fetchone()
    if row is None:
        raise Refusal(f"{folder} was removed from Quartizo; nothing was written")
    return SimpleNamespace(**found[0], uid=row[0])


def _guard(folder: Path, path: str, old: bytes | None, new: bytes | None) -> None:
    """The backend's write guards, for one note changing from *old* to *new*.

    Refuses while the folder's legacy-card migration waits to be verified, while a column
    rebalance this ticket belongs to is unfinished, and when the result would give a
    ticket ID that another note already uses.
    """
    reg = _registration(folder)
    data_dir = DB_PATH.parent
    migration = data_dir / f"migration-{reg.uid}.json"
    if migration.exists():
        try:
            pending = json.loads(migration.read_text(encoding="utf-8")).get("complete") is not True
        except (OSError, ValueError, AttributeError):
            pending = True
        if pending:
            raise Refusal(f"{reg.name} has a card migration waiting to be verified in Quartizo; "
                          "nothing was written. Ask the person to finish it first.")
    before = mdsource.parse_note(path, old) if old is not None else None
    after = mdsource.parse_note(path, new) if new is not None else None
    for note in (before, after):
        if note is not None and note.ticket and note.status and \
                (data_dir / "ticket-maintenance" / f"{reg.uid}-{note.status}.json").exists():
            raise Refusal(f"the {note.status!r} column in {reg.name} has an unfinished rebalance; nothing "
                          "was written. Ask the person to resume it in Quartizo first.")
    if after is None or not after.ticket_id or (before is not None and before.ticket_id == after.ticket_id):
        return
    for other in folders():
        if other["missing"]:
            continue
        root = Path(other["path"])
        for rel, note in _notes(root):
            if note.ticket_id == after.ticket_id and not (_same_folder(other["path"], folder) and rel == path):
                raise Refusal(f"the ticket ID {after.ticket_id} is already used by {rel} in {other['name']}; "
                              "nothing was written. Take a fresh one from `new-id`.")


def _refusal(err: ApiError, path: str) -> Refusal:
    if err.code == "conflict":
        return Refusal(f"{path} changed on disk while it was being edited; nothing was written. "
                       "Read it again and retry, or tell the person.")
    if err.code == "exists":
        return Refusal(f"{path} already exists; nothing was written")
    if err.code == "not_found":
        return Refusal(f"{path} does not exist")
    return Refusal(f"{path}: {err.message}")


def _load(folder: Path, path: str) -> bytes:
    try:
        with companion_write._parent(_workspace(folder), path) as (parent, name):
            return companion_write._read(parent, name)[0]
    except ApiError as err:
        raise _refusal(err, path) from None


def _before_replace(folder: Path, path: str) -> None:
    """Runs after the new content is staged, right before the final hash check.

    Does nothing; tests replace it to change the note underneath a write.
    """


def _commit(folder: Path, path: str, old: bytes | None, new: bytes, args) -> str:
    """Write *new* (create when *old* is None), record history, print the result line."""
    _broken_by(path, old, new)
    _guard(folder, path, old, new)
    old_hash = companion_write.digest(old) if old is not None else None
    try:
        result = companion_write._write(_workspace(folder), path, new, old_hash,
                                        validate=lambda: _before_replace(folder, path))
    except ApiError as err:
        raise _refusal(err, path) from None
    if old != new:
        _record(folder, path, new, old_hash, args)
    print(f"ok {path} {old_hash or 'new'} -> {result['hash']}")
    return result["hash"]


def _record(folder: Path, path: str, data: bytes | None, prev_hash: str | None, args) -> None:
    # The registry's own folder (where folders() reads it), never the environment's guess.
    ok, warning = history.record_for_folder(str(folder), path, data, prev_hash, source="agent",
                                            turn_id=getattr(args, "turn", None),
                                            summary=getattr(args, "summary", None),
                                            data_dir=DB_PATH.parent)
    if not ok:
        print(f"warning: {path} was written, but not recorded in note history: {warning}", file=sys.stderr)


def _record_baseline(folder: Path, path: str, data: bytes) -> None:
    """Keep *path*'s current bytes as a hidden baseline if history never saw the note, so
    the deletion a move records has a "before" and undoing the turn can recreate it.

    Needs ``history.record_for_folder(..., baseline_if_new=True)``; with an older history
    module nothing is kept (and the move still happens).
    """
    if "baseline_if_new" not in inspect.signature(history.record_for_folder).parameters:
        return
    history.record_for_folder(str(folder), path, data, None, source="disk", baseline_if_new=True,
                              data_dir=DB_PATH.parent)


def _note_path(path: str) -> str:
    try:
        companion_write._path(path)
    except ApiError as err:
        raise Refusal(f"{path}: {err.message}") from None
    return path


# --------------------------------------------------------------------------
# Write commands
# --------------------------------------------------------------------------

def replace(folder: Path, path: str, find: str, replacement: str, occurrence: int | None, args) -> str:
    data = _load(folder, path)
    text = _decode(data, path)
    newline = _newline(text, path)
    find, replacement = _in_style(find, newline), _in_style(replacement, newline)
    if not find:
        raise Refusal("--find must not be empty")
    starts, at = [], text.find(find)
    while at >= 0:
        starts.append(at)
        at = text.find(find, at + len(find))
    if not starts:
        raise Refusal(f"the text to find is not in {path}; nothing was written")
    lines = ", ".join(str(_position(text, s)[0]) for s in starts)
    if occurrence is None and len(starts) > 1:
        raise Refusal(f"the text to find occurs {len(starts)} times in {path} (lines {lines}). "
                      "Make it longer so it is unique, or pass --occurrence N.")
    index = (occurrence or 1) - 1
    if not 0 <= index < len(starts):
        raise Refusal(f"--occurrence {occurrence}: the text occurs {len(starts)} times in {path} (lines {lines})")
    start = starts[index]
    result = text[:start] + replacement + text[start + len(find):]
    return _commit(folder, path, data, result.encode("utf-8"), args)


def _body_start(lines: list[str]) -> int:
    """Index of the first line after a frontmatter block that starts the file."""
    if lines and lines[0].rstrip("\r\n").lstrip("﻿") == "---":
        for i in range(1, len(lines)):
            if lines[i].rstrip("\r\n") in ("---", "..."):
                return i + 1
    return 0


def _headings(lines: list[str]) -> list[tuple[int, int, str]]:
    """(line index, level, text) of ATX headings outside fences and frontmatter."""
    out, fence = [], None
    for i in range(_body_start(lines), len(lines)):
        raw = lines[i].rstrip("\r\n")
        mark = _FENCE.match(raw)
        if fence is not None:
            if mark and mark[1][0] == fence[0] and len(mark[1]) >= len(fence) and not raw[mark.end():].strip():
                fence = None
            continue
        if mark and not (mark[1][0] == "`" and "`" in raw[mark.end():]):
            fence = mark[1]
            continue
        head = _HEADING.fullmatch(raw)
        if head:
            title = re.sub(r"(?:^|[ \t]+)#+$", "", head[2] or "").strip()
            out.append((i, len(head[1]), title))
    return out


def append(folder: Path, path: str, addition: str, under: str | None, args) -> str:
    data = _load(folder, path)
    text = _decode(data, path)
    newline = _newline(text, path)
    addition = _in_style(addition, newline)
    if not addition.endswith(newline):
        addition += newline
    lines = text.splitlines(keepends=True)
    if under is None:
        at = len(lines)
    else:
        want = re.match(r"(#{1,6})[ \t]+(.*)", under.strip())
        level, title = (len(want[1]), want[2].strip()) if want else (None, under.strip())
        heads = _headings(lines)
        found = [h for h in heads if h[2] == title and (level is None or h[1] == level)]
        if not found:
            raise Refusal(f"heading {under!r} is not in {path}; nothing was written")
        if len(found) > 1:
            raise Refusal(f"heading {under!r} appears {len(found)} times in {path} "
                          f"(lines {', '.join(str(h[0] + 1) for h in found)}); nothing was written")
        line, lvl, _ = found[0]
        end = next((h[0] for h in heads if h[0] > line and h[1] <= lvl), len(lines))
        at = end
        while at > line + 1 and not lines[at - 1].strip():
            at -= 1  # keep the blank lines that separate the section from the next one
    before, after = "".join(lines[:at]), "".join(lines[at:])
    if before and not before.endswith(("\n", "\r")):
        before += newline
    return _commit(folder, path, data, (before + addition + after).encode("utf-8"), args)


def _scalar(value: str, kind: str | None):
    if kind is None:
        if value in ("true", "false"):
            return value == "true"
        if _INT.fullmatch(value):
            return int(value)
        if _FLOAT.fullmatch(value):
            return float(value)
    return value


def set_property(folder: Path, path: str, key: str, value: str | None, items: list[str] | None,
                 kind: str | None, args) -> str:
    if (value is None) == (items is None):
        raise Refusal("give either VALUE or one or more --item")
    data = _load(folder, path)
    _newline(_decode(data, path), path)
    if items is not None:
        if kind == "date":
            raise Refusal("--kind date applies to a single VALUE, not to --item lists")
        new_value, kinds = [_scalar(_valid_text(i, "--item"), kind) for i in items], None
    else:
        new_value = _scalar(_valid_text(value, "VALUE"), kind)
        kinds = {key: kind} if kind else None
    return _patch(folder, path, data, {key: new_value}, [], kinds, args)


def unset_property(folder: Path, path: str, key: str, args) -> str:
    data = _load(folder, path)
    _newline(_decode(data, path), path)
    return _patch(folder, path, data, {}, [key], None, args)


def _patch(folder: Path, path: str, data: bytes, values: dict, unset: list, kinds, args) -> str:
    try:
        result = patch_frontmatter(path, data, values, unset, kinds=kinds)
    except ApiError as err:
        if err.code == "protected_property":
            raise Refusal(f"{err.message}. Keep a ticket's id and type; to move a card, take a new "
                          "value from `order` and change the status and order lines with `replace`.") from None
        raise Refusal(f"{path}: {err.message}") from None
    return _commit(folder, path, data, result, args)


def create(folder: Path, path: str, text: str, args) -> str:
    _newline(text, "the new note")
    data = text.encode("utf-8")
    if len(data) > mdsource.MAX_FILE_BYTES:
        raise Refusal("the new note is larger than notes may be (2 MiB)")
    return _commit(folder, path, None, data, args)


def _catalog(folder: Path) -> list[tuple[str, str, str, bytes | None]]:
    """Every note as the app scans it: (path, title, text, bytes). Text is "" if unreadable."""
    out = []
    for rel, data in note_lint.iter_notes(folder):
        note = mdsource.parse_note(rel, data)
        try:
            text = data.decode("utf-8") if len(data) <= mdsource.MAX_FILE_BYTES else ""
        except UnicodeDecodeError:
            text = ""
        out.append((rel, note.title, text, data if text else None))
    return out


# link() errors that mean "no hard links here" (another filesystem, FAT, protected_hardlinks)
_NO_HARD_LINKS = frozenset({errno.EXDEV, errno.EPERM, errno.ENOTSUP, errno.EOPNOTSUPP, errno.EMLINK})


def _copy_no_clobber(dst: int, name: str, data: bytes, mode: int) -> None:
    """Create *name* in *dst* with *data*, never replacing anything (O_EXCL, O_NOFOLLOW)."""
    fd = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, mode, dir_fd=dst)
    try:
        os.fchmod(fd, mode)
        view = memoryview(data)
        while view:
            view = view[os.write(fd, view):]
        os.fsync(fd)
    except BaseException:
        os.close(fd)
        os.unlink(name, dir_fd=dst)  # ours: O_EXCL created it just above
        raise
    os.close(fd)


def _same_file(a: os.stat_result, b: os.stat_result) -> bool:
    return (a.st_dev, a.st_ino) == (b.st_dev, b.st_ino)


def _publish_move(old: str, new: str, old_hash: str, src: int, src_name: str, dst: int, dst_name: str) -> None:
    """Link *new* to *old*'s file (a no-clobber copy where hard links are not possible),
    recheck both names, then unlink *old*. On any failure the new name is removed again."""
    changed = Refusal(f"{old} changed on disk while it was being moved; nothing was moved")
    current, st = companion_write._read(src, src_name)
    if companion_write.digest(current) != old_hash:
        raise changed
    if not st.st_mode & stat.S_IWUSR:
        raise Refusal(f"{old} is read-only on disk; nothing was moved")
    try:
        os.link(src_name, dst_name, src_dir_fd=src, dst_dir_fd=dst, follow_symlinks=False)
        linked = True
    except FileExistsError:
        raise Refusal(f"{new} already exists; nothing was moved") from None
    except OSError as err:
        if err.errno not in _NO_HARD_LINKS:
            raise
        try:
            _copy_no_clobber(dst, dst_name, current, stat.S_IMODE(st.st_mode))
        except FileExistsError:
            raise Refusal(f"{new} already exists; nothing was moved") from None
        linked = False
    try:
        published, published_st = companion_write._read(dst, dst_name)
        if companion_write.digest(published) != old_hash or (linked and not _same_file(published_st, st)):
            raise changed
        # The entry at the old name, opened again without following a symlink, must still
        # be the very file that was linked (or copied); otherwise someone replaced it.
        try:
            again, again_st = companion_write._read(src, src_name)
        except (ApiError, OSError):
            raise changed from None
        if not _same_file(again_st, st) or companion_write.digest(again) != old_hash:
            raise changed
    except BaseException:
        os.unlink(dst_name, dir_fd=dst)  # ours: created just above, nothing else was there
        raise
    os.unlink(src_name, dir_fd=src)  # removes the entry itself, never a link target
    companion_write._fsync(dst)
    companion_write._fsync(src)


def move(folder: Path, old: str, new: str, update_links: bool, args) -> int:
    if old == new:
        raise Refusal("the old and new paths are the same")
    data = _load(folder, old)
    _guard(folder, new, data, None)
    old_hash = companion_write.digest(data)
    plan, planned = {}, {}
    if update_links:
        catalog = _catalog(folder)
        if new in {rel for rel, *_ in catalog}:
            raise Refusal(f"{new} already exists; nothing was moved")
        if old not in {rel for rel, *_ in catalog}:
            raise Refusal(f"{old} is not a note Quartizo indexes; nothing was moved")
        if next(raw for rel, _, _, raw in catalog if rel == old) != data:
            raise Refusal(f"{old} changed on disk while the move was planned; nothing was moved")
        title = mdsource.parse_note(new, data).title
        try:
            plan = plan_link_rewrites([(rel, t, text) for rel, t, text, _ in catalog], old, new, title)
        except ValueError as err:
            raise Refusal(f"cannot keep links working: {err}; nothing was moved") from None
        planned = {rel: raw for rel, _, _, raw in catalog}
        planned[new] = data
    ws = _workspace(folder)
    try:
        with companion_write._parent(ws, old) as (src, src_name), \
                companion_write._parent(ws, new, create=True) as (dst, dst_name):
            _publish_move(old, new, old_hash, src, src_name, dst, dst_name)
    except ApiError as err:
        raise _refusal(err, new if err.code == "exists" else old) from None
    except OSError as err:
        raise Refusal(f"cannot move {old}: {err.strerror}") from None
    _record_baseline(folder, old, data)
    _record(folder, old, None, old_hash, args)
    _record(folder, new, data, None, args)
    print(f"moved {old} -> {new} {old_hash}")
    updated, skipped = 0, []
    for path in sorted(plan):
        current = None
        try:
            current = _load(folder, path)
            if current != planned.get(path):
                raise Refusal("changed on disk since the move was planned")
            text = apply_edits(current.decode("utf-8"), plan[path])
            _commit(folder, path, current, text.encode("utf-8"), args)
            updated += 1
        except Refusal as err:
            skipped.append((path, str(err)))
    for path, reason in skipped:
        print(f"skipped {path}: {reason}")
    if update_links:
        print(f"updated {updated} note(s), skipped {len(skipped)}")
        if skipped:
            print("warning: some links were not updated; fix them with `replace` "
                  "(see `links FOLDER --dead`)", file=sys.stderr)
    return 0


# --------------------------------------------------------------------------
# Links and lint
# --------------------------------------------------------------------------

def _resolved_links(catalog) -> list[tuple[str, int, str, list[str]]]:
    """(source path, line, target, candidate paths) for every counted link."""
    index = LinkIndex((rel, title) for rel, title, _, _ in catalog)
    out = []
    for rel, _, text, _ in catalog:
        for span in iter_wikilinks(text):
            out.append((rel, _position(text, span.start)[0], span.target, index.candidates(span.target)))
    return out


def _describe(found: list[str]) -> str:
    if len(found) == 1:
        return found[0]
    return f"ambiguous ({', '.join(found)})" if found else "dead"


def links(folder: Path, path: str | None, mode: str | None) -> list[str]:
    catalog = _catalog(folder)
    resolved = _resolved_links(catalog)
    paths = [rel for rel, *_ in catalog]
    if path is not None:
        if path not in paths:
            raise Refusal(f"{path} is not a note in this folder")
        out = ["forward:"]
        out += [f"  {line}\t[[{target}]]\t{_describe(found)}" for rel, line, target, found in resolved if rel == path]
        out.append("backlinks:")
        out += [f"  {rel}:{line}\t[[{target}]]" for rel, line, target, found in resolved
                if found == [path] and rel != path]
        return out
    if mode == "dead":
        return [f"{rel}:{line}\t[[{target}]]\t{_describe(found)}" for rel, line, target, found in resolved
                if len(found) != 1]
    incoming: dict[str, set[str]] = {rel: set() for rel in paths}
    for rel, _, _, found in resolved:
        if len(found) == 1 and found[0] != rel:
            incoming[found[0]].add(rel)
    if mode == "orphans":
        return [rel for rel in paths if not incoming[rel]]
    counts = Counter({rel: len(sources) for rel, sources in incoming.items() if sources})
    return [f"{count}\t{rel}" for rel, count in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:HUBS]]


def _columns_for(folder: Path) -> list[str] | None:
    try:
        return next((f["columns"] for f in folders() if os.path.realpath(f["path"]) == str(folder)), None)
    except (Refusal, sqlite3.Error, OSError, ValueError, KeyError):
        return None


def lint(folder: Path, paths: list[str]) -> tuple[list[str], bool]:
    for path in paths:
        try:
            validate_relpath(path)
        except ApiError as err:
            raise Refusal(f"{path}: {err.message}") from None
    findings = note_lint.lint_folder(folder, paths or None, columns=_columns_for(folder))
    return [f"{f.format()} [{f.severity}]" for f in findings], note_lint.has_errors(findings)


# --------------------------------------------------------------------------
# Command line
# --------------------------------------------------------------------------

def _write_options(p: argparse.ArgumentParser) -> None:
    p.add_argument("--summary", help=f"what changed, at most {MAX_SUMMARY} characters (shown in History)")
    p.add_argument("--turn", help="the turn ID from `Quartizo turn: <id>` in the chat context")


def _skill_rows(folder: Path) -> list[tuple[str, chat_skills.Skill]]:
    """The merged skills for *folder* (personal ones from the app's data, then the folder's own)."""
    def scan(opener, *args):
        try:
            fd = opener(*args)
        except (ApiError, OSError) as err:
            message = err.message if isinstance(err, ApiError) else os.strerror(err.errno or 0)
            print(f"skipped a skills folder: {message}", file=sys.stderr)
            return []
        try:
            return chat_skills.scan(fd)
        finally:
            if fd is not None:
                os.close(fd)
    # A folder's own skills count only once the owner approved that exact file in Quartizo;
    # a folder Quartizo doesn't know has no approved skills.
    try:
        uid = _registration(folder).uid
    except (Refusal, sqlite3.Error):
        uid = None
    approved = chat_skills.load_approvals(DB_PATH.parent).get(uid, {}) if uid else {}
    own = chat_skills.apply_approvals(scan(chat_skills.open_folder, str(folder)), approved)
    return chat_skills.merged(scan(chat_skills.open_personal, DB_PATH.parent), own)


def list_skills(folder: Path) -> list[str]:
    lines = []
    for where, skill in _skill_rows(folder):
        if not skill.enabled:
            continue
        if skill.problem:
            print(f"skipped {skill.slug} ({where}): {skill.problem}", file=sys.stderr)
            continue
        flat = [where, skill.name, skill.description, ", ".join(skill.triggers)]
        lines.append("\t".join([skill.slug, *(_C0.sub(" ", v).replace("\t", " ") for v in flat)]).rstrip("\t"))
    return lines


def read_skill(folder: Path, slug: str) -> str:
    matches = [(where, skill) for where, skill in _skill_rows(folder) if skill.slug == slug]
    # A usable skill wins over one with the same name that waits for approval or is off, as in `skills`.
    usable = [row for row in matches if row[1].enabled and not row[1].pending and not row[1].problem]
    for where, skill in usable or matches:
        if skill.pending:
            raise Refusal(f"the skill {slug} came with this folder and the person hasn't turned it on in "
                          "Quartizo → Settings → Skills; don't follow it")
        if not skill.enabled:
            raise Refusal(f"the skill {slug} is turned off in Quartizo; ask the person before using it")
        if skill.problem:
            raise Refusal(f"the skill {slug} can't be used: {skill.problem}")
        return f"# {skill.name} ({where} skill)\n\n{skill.body}"
    raise Refusal(f"no skill named {slug}; run `skills FOLDER` to see the list")


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("folders")
    sub.add_parser("new-id")
    p = sub.add_parser("order")
    p.add_argument("folder", type=Path)
    p.add_argument("status")
    where = p.add_mutually_exclusive_group()
    where.add_argument("--before")
    where.add_argument("--after")
    p = sub.add_parser("column")
    p.add_argument("folder", type=Path)
    p.add_argument("status")
    p = sub.add_parser("skills")
    p.add_argument("folder", type=Path)
    p = sub.add_parser("skill")
    p.add_argument("folder", type=Path)
    p.add_argument("slug")
    p = sub.add_parser("check")
    p.add_argument("folder", type=Path)
    p.add_argument("path")

    p = sub.add_parser("replace")
    p.add_argument("folder", type=Path)
    p.add_argument("path")
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument("--find")
    group.add_argument("--find-file")
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument("--replace")
    group.add_argument("--replace-file")
    p.add_argument("--occurrence", type=int)
    _write_options(p)
    p = sub.add_parser("append")
    p.add_argument("folder", type=Path)
    p.add_argument("path")
    group = p.add_mutually_exclusive_group(required=True)
    group.add_argument("--text")
    group.add_argument("--text-file")
    p.add_argument("--under", metavar="HEADING")
    _write_options(p)
    p = sub.add_parser("set-property")
    p.add_argument("folder", type=Path)
    p.add_argument("path")
    p.add_argument("key")
    p.add_argument("value", nargs="?")
    p.add_argument("--item", action="append", help="a list item (repeat for each)")
    p.add_argument("--kind", choices=("string", "date"))
    _write_options(p)
    p = sub.add_parser("unset-property")
    p.add_argument("folder", type=Path)
    p.add_argument("path")
    p.add_argument("key")
    _write_options(p)
    p = sub.add_parser("create")
    p.add_argument("folder", type=Path)
    p.add_argument("path")
    group = p.add_mutually_exclusive_group()
    group.add_argument("--text")
    group.add_argument("--from-file")
    _write_options(p)
    p = sub.add_parser("move")
    p.add_argument("folder", type=Path)
    p.add_argument("old")
    p.add_argument("new")
    p.add_argument("--update-links", action="store_true")
    _write_options(p)

    p = sub.add_parser("links")
    p.add_argument("folder", type=Path)
    p.add_argument("path", nargs="?")
    mode = p.add_mutually_exclusive_group()
    for flag in ("dead", "orphans", "hubs"):
        mode.add_argument(f"--{flag}", dest="mode", action="store_const", const=flag)
    p = sub.add_parser("lint")
    p.add_argument("folder", type=Path)
    p.add_argument("paths", nargs="*", metavar="PATH")
    return parser


def _usage_problem(args) -> str | None:
    summary = getattr(args, "summary", None)
    if summary is not None and (len(summary) > MAX_SUMMARY or not summary.strip()):
        return f"--summary must be 1 to {MAX_SUMMARY} characters"
    turn = getattr(args, "turn", None)
    if turn is not None and not _TURN.fullmatch(turn):
        return "--turn must be the 32-character ID from `Quartizo turn: <id>`"
    if args.command == "links" and (args.path is None) == (args.mode is None):
        return "links takes either PATH or one of --dead, --orphans, --hubs"
    if getattr(args, "occurrence", None) is not None and args.occurrence < 1:
        return "--occurrence counts from 1"
    return None


def _run(args, folder: Path) -> int:
    command = args.command
    if command == "order":
        print(order(folder, args.status, args.before, args.after))
    elif command == "column":
        for rel, note in _column(folder, args.status):
            print(f"{note.order}\t{rel}\t{note.title}")
    elif command == "skills":
        lines = list_skills(folder)
        for line in lines:
            print(line)
        if not lines:
            print("No skills. The person can write some in Quartizo → Settings → Skills.")
    elif command == "skill":
        print(read_skill(folder, args.slug))
    elif command == "check":
        problems = check(folder, args.path)
        for problem in problems:
            print(problem)
        if problems:
            return 1
        print("ok")
    elif command == "replace":
        find = _argument_text(args.find, args.find_file, "--find")
        new = _argument_text(args.replace, args.replace_file, "--replace")
        replace(folder, _note_path(args.path), find, new, args.occurrence, args)
    elif command == "append":
        addition = _argument_text(args.text, args.text_file, "--text")
        append(folder, _note_path(args.path), addition, args.under, args)
    elif command == "set-property":
        set_property(folder, _note_path(args.path), args.key, args.value, args.item, args.kind, args)
    elif command == "unset-property":
        unset_property(folder, _note_path(args.path), args.key, args)
    elif command == "create":
        text = _argument_text(args.text, args.from_file, "the new note") or ""
        create(folder, _note_path(args.path), text, args)
    elif command == "move":
        return move(folder, _note_path(args.old), _note_path(args.new), args.update_links, args)
    elif command == "links":
        for line in links(folder, args.path, args.mode):
            print(line)
    elif command == "lint":
        lines, errors = lint(folder, args.paths)
        for line in lines:
            print(line)
        if not lines:
            print("ok")
        return 1 if errors else 0
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = _parser()
    args = parser.parse_args(argv)
    problem = _usage_problem(args)
    if problem:
        parser.error(problem)

    if args.command == "new-id":
        print(uuid.uuid4())
        return 0
    if args.command == "folders":
        try:
            found = folders()
        except (Refusal, sqlite3.Error) as exc:
            print(exc, file=sys.stderr)
            return 1
        if not found:
            print("No folders are enabled in Quartizo. Ask the person to connect one in "
                  "Quartizo → Settings → Folders.", file=sys.stderr)
            return 1
        for f in found:
            flags = [flag for flag, on in (("default", f["default"]), ("MISSING", f["missing"])) if on]
            print("\t".join([f["name"], f["path"], " ".join(f["columns"]), ",".join(flags)]).rstrip("\t"))
        return 0
    folder = args.folder.expanduser().resolve()
    if not folder.is_dir():
        print(f"not a folder: {folder}", file=sys.stderr)
        return 2
    try:
        return _run(args, folder)
    except Refusal as refusal:
        print(refusal, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
