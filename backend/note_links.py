"""Wikilink resolution and link rewriting within one registered Markdown workspace.

The resolution rules are specified in docs/markdown-tickets-phase1.md
("Wikilinks") and implemented twice: here and in ``ui/src/wikilinks.ts``
(``makeWikilinkResolver``). ``tests/fixtures/wikilinks.json`` is run by both
test suites so the two can't drift apart.

In short: a target is trimmed; it is a *path* when it holds ``/`` or ends in
``.md`` (any case), else a *name*. A leading ``/`` and a trailing ``.md`` are
dropped and the rest compared without case. A path matches a note's path. A
name matches a note's title (first ``#`` heading, else the file stem) and, only
when no title matches, a file stem. A key that matches two notes resolves to
none, and an ambiguous title hides stems.
"""
from __future__ import annotations

from collections.abc import Callable, Iterable
from typing import TYPE_CHECKING, NamedTuple

if TYPE_CHECKING:
    from mdsource import WikilinkSpan

# Match JavaScript String.trim() for the preview resolver and indexed keys.
_TRIM = "\t\n\v\f\r                  　﻿"
_MAX_TARGET_UNITS = 256  # UTF-16 code units, as in the link pattern


def target_key(target: str) -> str | None:
    text = target.strip(_TRIM)
    explicit = "/" in text or text[-3:].lower() == ".md"
    key = _without_extension(text.removeprefix("/")).lower()
    if any(segment in ("", ".", "..") for segment in key.split("/")):
        return None
    return f"{'path' if explicit else 'name'}:{key}"


def note_keys(path: str, title: str) -> tuple[str, str, str]:
    full = _without_extension(path)
    return full.lower(), title.strip(_TRIM).lower(), full.rsplit("/", 1)[-1].lower()


def _without_extension(text: str) -> str:
    return text[:-3] if text[-3:].lower() == ".md" else text


class LinkIndex:
    """Resolve wikilink targets against a catalog of ``(path, title)`` notes."""

    def __init__(self, notes: Iterable[tuple[str, str]]):
        self._paths: dict[str, list[str]] = {}
        self._titles: dict[str, list[str]] = {}
        self._stems: dict[str, list[str]] = {}
        for path, title in notes:
            full, name, stem = note_keys(path, title)
            for index, key in ((self._paths, full), (self._titles, name), (self._stems, stem)):
                found = index.setdefault(key, [])
                if path not in found:
                    found.append(path)

    def candidates(self, target: str) -> list[str]:
        """Every note path the target matches at the deciding step (path, title or stem).

        More than one means the link is ambiguous and resolves to none.
        """
        key = target_key(target)
        if key is None:
            return []
        kind, _, name = key.partition(":")
        if kind == "path":
            return list(self._paths.get(name, ()))
        return list(self._titles.get(name) or self._stems.get(name, ()))

    def resolve(self, target: str) -> str | None:
        """The one note path the target links to, or None."""
        found = self.candidates(target)
        return found[0] if len(found) == 1 else None


def make_resolver(notes: Iterable[tuple[str, str]]) -> Callable[[str], str | None]:
    """Python twin of ``makeWikilinkResolver``: target -> note path or None."""
    return LinkIndex(notes).resolve


def resolve_candidates(notes: Iterable[tuple[str, str]], target: str) -> list[str]:
    """All note paths *target* matches; see ``LinkIndex.candidates``."""
    return LinkIndex(notes).candidates(target)


def iter_wikilinks(text: str) -> list[WikilinkSpan]:
    """The wikilinks the index counts in *text*, as character offsets into it.

    Each item is ``(start, end, target_start, target_end, target, alias)``:
    the whole ``[[...]]``, the trimmed target and the raw alias after the first
    ``|`` (None without one). Links in code spans, fences, indented code and
    frontmatter are skipped exactly as the index skips them.
    """
    from mdsource import wikilink_spans  # mdsource imports this module

    return wikilink_spans(text)


class Edit(NamedTuple):
    start: int  # character offsets into the note's text
    end: int
    replacement: str


def apply_edits(text: str, edits: Iterable[Edit]) -> str:
    """Apply non-overlapping edits made against the same *text*."""
    out, position = [], 0
    for start, end, replacement in sorted(edits):
        if start < position or end < start or end > len(text):
            raise ValueError("edits overlap or fall outside the text")
        out += (text[position:start], replacement)
        position = end
    out.append(text[position:])
    return "".join(out)


def plan_link_rewrites(notes: Iterable[tuple[str, str, str]], old_path: str, new_path: str,
                       new_title: str | None = None) -> dict[str, list[Edit]]:
    """Plan the wikilink edits that keep links working when *old_path* moves to *new_path*.

    *notes* is the catalog before the move as ``(path, title, text)``, titles as
    the index stores them. *new_title* is the moved note's title after the move;
    by default it is read again from its text under the new path, since a note
    without a ``#`` heading is titled by its file stem.

    For every link that resolved to a note before the move: a path link to the
    moved note becomes the new path; any other link is kept if it still
    resolves to the same note after the move, else it becomes that note's path.
    So a name made ambiguous by the move is replaced by a path, whichever note
    it pointed to. Only the target text changes; the alias, the whitespace
    around the target and links in code are left alone. The written path drops
    ``.md`` unless that would make it a name (a note at the workspace root).

    The result maps each note that needs edits to its edits, keyed by the path
    the note has after the move: the moved note's own links to itself are
    included, under *new_path*. Raises ValueError if *old_path* is not in the
    catalog or *new_path* is taken or can't be written as a link target.
    """
    catalog = [(path, title, text) for path, title, text in notes]
    if old_path not in {path for path, _, _ in catalog}:
        raise ValueError("the moved note is not in the catalog")
    if new_title is None:
        from mdsource import parse_note  # mdsource imports this module

        text = next(text for path, _, text in catalog if path == old_path)
        new_title = parse_note(new_path, text.encode("utf-8")).title
    moved = {old_path: new_path}
    before = LinkIndex((path, title) for path, title, _ in catalog)
    after = LinkIndex((new_path, new_title) if path == old_path else (path, title) for path, title, _ in catalog)
    if _link_text(new_path, after) is None:
        raise ValueError("the new path is taken or can't be written as a wikilink target")
    plan: dict[str, list[Edit]] = {}
    for path, _, text in catalog:
        edits = []
        for link in iter_wikilinks(text):
            target = before.resolve(link.target)
            if target is None:
                continue
            target_after = moved.get(target, target)
            if (target_key(link.target) or "").startswith("path:"):
                if target != old_path:
                    continue  # a path to another note is unaffected
            elif after.resolve(link.target) == target_after:
                continue
            replacement = _link_text(target_after, after)
            if replacement is not None and replacement != link.target:
                edits.append(Edit(link.target_start, link.target_end, replacement))
        if edits:
            plan[moved.get(path, path)] = edits
    return plan


def _link_text(path: str, index: LinkIndex) -> str | None:
    """A link target that resolves to *path* in *index*, or None if there is none."""
    bare = _without_extension(path)
    for text in (bare, path) if "/" in bare else (path,):
        if (text.strip(_TRIM) == text and not any(char in text for char in "|[]\r\n")
                and len(text.encode("utf-16-le")) // 2 <= _MAX_TARGET_UNITS and index.resolve(text) == path):
            return text
    return None

