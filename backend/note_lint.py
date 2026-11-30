"""Checks for one Markdown note or a whole folder, shared by the helper and the server.

``lint_bytes`` checks one note's bytes, ``lint_folder`` a folder (with the folder-wide
checks: wikilinks resolved against every note, duplicate ticket IDs). A finding is
``path:line:col code message``; lines and columns are one-based, columns count Unicode
code points, and a CRLF, CR or LF each end one line. Nothing here writes, and nothing
raises for bad note content.

``iter_notes`` / ``enumerate_notes`` / ``read_note_bytes`` find and read notes as the
app's scanner does: fd-relative, never following a symlink below the folder.

Rules (code, severity):
  invalid-utf8, control-char, mixed-endings    error  (bytes and text)
  <mdsource diagnostic code>                   error, except ``todo_limit`` (warning)
  unknown-status                               error  (status not one of the columns)
  duplicate-id                                 error  (folder-wide)
  dead-link, ambiguous-link                    warning (needs a catalog)
  ignored-checkbox                             warning (``- [ ]`` in a table or fence)
"""
from __future__ import annotations

import os
import re
import stat
from bisect import bisect_right
from collections.abc import Iterable, Iterator
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

import mdsource
from columns import DEFAULT_STATUSES
from note_links import LinkIndex, iter_wikilinks
from workspace import ApiError, open_dir_at, open_file_at, validate_relpath

ERROR, WARNING = "error", "warning"
NOTE_SUFFIX = ".md"  # as the server's scanner (companion.NOTE_SUFFIX): case-sensitive
MAX_PER_RULE = 100  # a binary file must not produce thousands of lines
MAX_DEPTH = 32  # as the server's scanner (companion.MAX_DEPTH)

_C0 = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f]")
_ENDING = re.compile(r"\r\n|\r|\n")
_CHECKBOX = re.compile(r"(?:^|\|)[ \t]*(- )(\[[ xX]\])(?:\s|$)")
_FIELD_OF = {"invalid_id": "id", "invalid_status": "status", "invalid_order": "order"}
_WARNING_DIAGNOSTICS = frozenset({"todo_limit"})
# Reported separately with a position; mdsource's own versions would duplicate them.
_COVERED = frozenset({"not_utf8", "mixed_endings"})


@dataclass(frozen=True, order=True)
class Finding:
    path: str
    line: int
    col: int
    code: str
    severity: str  # 'error' | 'warning'
    message: str

    def format(self) -> str:
        return f"{self.path}:{self.line}:{self.col} {self.code} {self.message}"

    def to_json(self) -> dict[str, object]:
        return {"path": self.path, "line": self.line, "col": self.col, "code": self.code,
                "severity": self.severity, "message": self.message}


def has_errors(findings: Iterable[Finding]) -> bool:
    return any(f.severity == ERROR for f in findings)


class Lines:
    """Offset -> (line, col), both one-based, over the decoded text."""

    def __init__(self, text: str):
        self.text = text
        self.starts = [0] + [m.end() for m in _ENDING.finditer(text)]

    def at(self, offset: int) -> tuple[int, int]:
        line = bisect_right(self.starts, offset) - 1
        return line + 1, offset - self.starts[line] + 1


def lint_bytes(path: str, data: bytes, *, catalog: LinkIndex | None = None,
               columns: list[str] | None = None) -> list[Finding]:
    """Findings for one note. ``catalog`` enables link checks, ``columns`` (status IDs;
    default: the default board) the status check. Sorted by position."""
    return lint_note(path, data, mdsource.parse_note(path, data), catalog, columns)


def lint_note(path: str, data: bytes, note: mdsource.Note, catalog: LinkIndex | None,
          columns: list[str] | None) -> list[Finding]:
    """``lint_bytes`` with the note already parsed (the server reuses its index's parse)."""
    out: list[Finding] = []

    def add(line: int, col: int, code: str, severity: str, message: str) -> None:
        out.append(Finding(path, line, col, code, severity, message))

    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as err:
        prefix = data[:err.start].decode("utf-8", "replace")
        line = prefix.count("\n") + len(re.findall(r"\r(?!\n)", prefix)) + 1
        add(line, len(re.split(r"\r\n|\r|\n", prefix)[-1]) + 1, "invalid-utf8", ERROR,
            f"invalid UTF-8 byte 0x{data[err.start]:02x}")
        return sorted(out)
    lines = Lines(text)

    for match in list(_C0.finditer(text))[:MAX_PER_RULE]:
        add(*lines.at(match.start()), "control-char", ERROR,
            f"control character U+{ord(match[0]):04X} is not allowed")

    endings = [m for m in _ENDING.finditer(text)]
    if endings:
        first = endings[0][0]
        odd = next((m for m in endings if m[0] != first), None)
        if odd is not None:
            name = {"\n": "LF", "\r\n": "CRLF", "\r": "CR"}
            line, col = lines.at(odd.start())
            add(line, col, "mixed-endings", ERROR,
                f"mixed line endings: {name[odd[0]]} after {name[first]} on line 1 onwards")

    for diag in note.diagnostics:
        if diag.code in _COVERED:
            continue
        line = frontmatter_line(lines, _FIELD_OF.get(diag.code))
        add(line, 1, diag.code, WARNING if diag.code in _WARNING_DIAGNOSTICS else ERROR, diag.message)

    allowed = DEFAULT_STATUSES if columns is None else columns
    if note.ticket and note.status is not None and note.status not in allowed:
        add(frontmatter_line(lines, "status"), 1, "unknown-status", ERROR,
            f"ticket status {note.status!r} is not one of the folder's columns ({', '.join(allowed)})")

    if catalog is not None:
        for span in iter_wikilinks(text)[:MAX_PER_RULE * 4]:
            found = catalog.candidates(span.target)
            if len(found) == 1:
                continue
            line, col = lines.at(span.start)
            if found:
                add(line, col, "ambiguous-link", WARNING,
                    f"[[{span.target}]] matches {len(found)} notes ({', '.join(found)}) and links to none")
            else:
                add(line, col, "dead-link", WARNING, f"[[{span.target}]] matches no note")

    for line, col in _ignored_checkboxes(lines)[:MAX_PER_RULE]:
        add(line, col, "ignored-checkbox", WARNING,
            "checkbox inside a table or code fence is not a task in Quartizo")
    return sorted(out)


def frontmatter_line(lines: Lines, key: str | None) -> int:
    """Line of ``key:`` inside the leading frontmatter, else line 1."""
    if key is None:
        return 1
    pattern = re.compile(rf"{re.escape(key)}[ \t]*:")
    physical = lines.text.lstrip("﻿")
    rows = re.split(r"\r\n|\r|\n", physical)
    if not rows or not re.fullmatch(r"---[ \t]*", rows[0]):
        return 1
    for number, row in enumerate(rows[1:], 2):
        if re.fullmatch(r"---[ \t]*", row):
            break
        if pattern.match(row):
            return number
    return 1


def _ignored_checkboxes(lines: Lines) -> list[tuple[int, int]]:
    """``- [ ]`` markers on lines that Quartizo skips as fenced or in a table.

    Walks the body exactly as ``mdsource._todos`` decides what a task is.
    """
    text = lines.text
    frontmatter = mdsource._KIRO_FRONTMATTER.match(text)
    offset = frontmatter.end() if frontmatter else 0
    rows = text[offset:].split("\n")
    starts = []
    for raw in rows:
        starts.append(offset)
        offset += len(raw) + 1
    found: list[tuple[int, int]] = []

    def mark(index: int, pattern: re.Pattern[str]) -> None:
        match = pattern.search(rows[index])
        if match:
            found.append(lines.at(starts[index] + match.start(2 if pattern is _CHECKBOX else 1)))

    fenced, skip_to = False, -1
    for index, raw in enumerate(rows):
        if index <= skip_to:
            continue
        if raw.startswith("```"):
            fenced = not fenced
            continue
        if fenced:
            mark(index, _CHECKBOX)
            continue
        end = mdsource._table_end(rows, index)
        if end is not None:
            skip_to = end
            for row in range(index, end + 1):
                mark(row, _CHECKBOX)
    return found


def _open_root(root: Path) -> int:
    """The folder itself as the caller named it (the caller resolves it); below it nothing
    is followed."""
    return os.open(os.fspath(root), os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC)


def _read_at(dir_fd: int, name: str) -> bytes | None:
    """At most ``MAX_FILE_BYTES + 1`` bytes of a regular file in ``dir_fd`` (no symlink
    followed), else None."""
    try:
        fd, _ = open_file_at(dir_fd, name)
    except ApiError:
        return None
    try:
        chunks, total = [], 0
        while total <= mdsource.MAX_FILE_BYTES:
            chunk = os.read(fd, min(65536, mdsource.MAX_FILE_BYTES + 1 - total))
            if not chunk:
                break
            chunks.append(chunk)
            total += len(chunk)
        return b"".join(chunks)
    except OSError:
        return None
    finally:
        os.close(fd)


def _walk(dir_fd: int, prefix: str, depth: int, read: bool) -> Iterator[tuple[str, bytes | None]]:
    """(relative path, bytes or None) for the notes under ``dir_fd``, sorted per directory."""
    try:
        with os.scandir(dir_fd) as it:
            entries = sorted(it, key=lambda e: e.name)
    except OSError:
        return
    subdirs = []
    for entry in entries:
        name = entry.name
        if name.startswith("."):
            continue
        try:
            if entry.is_symlink():
                continue
            is_dir = entry.is_dir(follow_symlinks=False)
        except OSError:
            continue
        try:
            validate_relpath(prefix + name)
        except ApiError:
            continue  # not a path the app addresses (control characters, too long, ...)
        if is_dir:
            subdirs.append(name)
        elif name.endswith(NOTE_SUFFIX) and len(name) > len(NOTE_SUFFIX):
            if not read:
                try:
                    if stat.S_ISREG(entry.stat(follow_symlinks=False).st_mode):
                        yield prefix + name, None
                except OSError:
                    pass
                continue
            data = _read_at(dir_fd, name)
            if data is not None:
                yield prefix + name, data
    if depth >= MAX_DEPTH:
        return
    for name in subdirs:
        try:
            child = open_dir_at(dir_fd, name)  # O_NOFOLLOW: a directory swapped for a symlink is skipped
        except ApiError:
            continue
        try:
            yield from _walk(child, f"{prefix}{name}/", depth + 1, read)
        finally:
            os.close(child)


def iter_notes(root: Path) -> Iterator[tuple[str, bytes]]:
    """(relative path, bytes) of every readable note under ``root`` as the app scans them:
    dot names, symlinks (files and directories) and non-``.md`` files are skipped, and
    every open below ``root`` is fd-relative with O_NOFOLLOW. Bytes are capped at
    ``mdsource.MAX_FILE_BYTES + 1`` so callers can tell an oversized note."""
    try:
        root_fd = _open_root(root)
    except OSError:
        return
    try:
        yield from _walk(root_fd, "", 0, True)  # type: ignore[misc]  # read=True never yields None
    finally:
        os.close(root_fd)


def enumerate_notes(root: Path) -> list[str]:
    """Relative paths of the notes under ``root``, as ``iter_notes`` finds them (without reading)."""
    try:
        root_fd = _open_root(root)
    except OSError:
        return []
    try:
        return [rel for rel, _ in _walk(root_fd, "", 0, False)]
    finally:
        os.close(root_fd)


def read_note_bytes(root: Path, rel: str) -> bytes | None:
    """One note's bytes (capped as in ``iter_notes``), opening every component of ``rel``
    without following symlinks; None if it is missing, not a regular file, or unreadable."""
    try:
        parts = validate_relpath(rel)
        fd = _open_root(root)
    except (ApiError, OSError):
        return None
    try:
        for part in parts[:-1]:
            try:
                child = open_dir_at(fd, part)
            except ApiError:
                return None
            os.close(fd)
            fd = child
        return _read_at(fd, parts[-1])
    finally:
        os.close(fd)


def lint_folder(root: Path, paths: list[str] | None = None, *,
                columns: list[str] | None = None) -> list[Finding]:
    """Lint ``paths`` (relative to ``root``) or every note. Links resolve against, and
    ticket IDs are compared across, the whole folder either way."""
    root = Path(root)
    contents: dict[str, bytes] = {}
    notes: dict[str, mdsource.Note] = {}
    for rel, data in iter_notes(root):
        contents[rel] = data
        notes[rel] = mdsource.parse_note(rel, data)
    catalog = LinkIndex((rel, note.title) for rel, note in notes.items())

    ids: dict[str, list[str]] = {}
    for rel, note in notes.items():
        if note.ticket_id:
            ids.setdefault(note.ticket_id, []).append(rel)

    out: list[Finding] = []
    for rel in dict.fromkeys(paths if paths is not None else notes):
        if rel not in notes:
            pure = PurePosixPath(rel)
            if pure.is_absolute() or ".." in pure.parts:
                raise ValueError(f"path is outside the folder: {rel}")
            data = read_note_bytes(root, rel)
            if data is None:
                out.append(Finding(rel, 1, 1, "unreadable", ERROR, "note cannot be read"))
                continue
            contents[rel], notes[rel] = data, mdsource.parse_note(rel, data)
        note = notes[rel]
        out += lint_note(rel, contents[rel], note, catalog, columns)
        others = [p for p in ids.get(note.ticket_id or "", []) if p != rel]
        if others:
            line = frontmatter_line(Lines(contents[rel].decode("utf-8", "replace")), "id")
            out.append(Finding(rel, line, 1, "duplicate-id", ERROR,
                               f"ticket id {note.ticket_id} is also used by {', '.join(others)}"))
    return sorted(out)


# Old private names, kept while companion_write.py still imports them.
_lint = lint_note
_Lines = Lines
_frontmatter_line = frontmatter_line
