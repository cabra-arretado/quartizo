"""Read-only parsing of one note's ticket properties, title, checkboxes and wikilinks.

A port of the read half of the phase 1 spike (``spikes/markdown_tickets/source.py``);
the contracts are in docs/markdown-tickets-phase1.md. Nothing here writes or
patches bytes: this delivery only indexes. YAML nodes, never a reserialized
document, are inspected. Checkboxes and their headings follow native Kiro
Notes' line rules (``_todos``), so Quartizo lists exactly the checkboxes Kiro
Notes shows. Wikilinks use the Markdown parser's inline and block contexts.

Every problem becomes a ``Diagnostic`` on the note rather than an exception,
so a damaged note stays visible.
"""
from __future__ import annotations

import base64
import binascii
import datetime
import hashlib
import math
import re
import unicodedata
from bisect import bisect_right
from dataclasses import dataclass, field
from typing import NamedTuple

import vendored
from columns import valid_status_id
from markdown_it import MarkdownIt
from markdown_it.rules_inline import StateInline
from note_links import target_key

vendored.activate()

from ruamel.yaml import YAML  # noqa: E402
from ruamel.yaml.error import YAMLError  # noqa: E402
from ruamel.yaml.events import (  # noqa: E402
    AliasEvent,
    DocumentEndEvent,
    MappingEndEvent,
    MappingStartEvent,
    SequenceEndEvent,
    SequenceStartEvent,
)
from ruamel.yaml.nodes import MappingNode, ScalarNode, SequenceNode  # noqa: E402

MAX_FILE_BYTES = 2 * 1024 * 1024
MAX_FRONTMATTER_BYTES = 64 * 1024
MAX_YAML_EVENTS = 8192
MAX_YAML_DEPTH = 64
MAX_TODOS_PER_NOTE = 2000
MAX_LABEL_CHARS = 500
MIN_RANK, MAX_RANK = 0, (1 << 128) - 1

_STRING_TAG = "tag:yaml.org,2002:str"
_SAFE_TAGS = frozenset({"str", "int", "float", "bool", "null", "timestamp", "binary", "map", "seq"})
_TICKET_ID = re.compile(r"(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})")
_RANK = re.compile(r"[0-9a-f]{32}")
# Native Kiro Notes' rules (kirocrew 0.10.0rc4, md-notebook utils.ts and Preview.tsx), as JavaScript
# reads them: JS ``\s`` also matches U+FEFF and ``.`` stops at ``\r``, so a CRLF line is never a checkbox.
_JS_SPACE = "[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]"
_JS_DOT = "[^\n\r\u2028\u2029]"
_KIRO_FRONTMATTER = re.compile(r"---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|\Z)")  # FM_RE
_KIRO_LIST = re.compile(rf"({_JS_SPACE}*)(- \[[ x]\] |[-*] |([0-9]+)\. )")  # LIST_MARKER_RE (JS \d is ASCII)
_KIRO_CHECKBOX = re.compile(rf"({_JS_SPACE}*)- \[( |x)\] ({_JS_DOT}*)\Z")
_KIRO_HEADING = re.compile(rf"(#{{1,6}}) ({_JS_DOT}*)\Z")
_JS_TRIM = "\t\n\v\f\r \u00a0\u1680\u2000\u2001\u2002\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200a\u2028\u2029\u202f\u205f\u3000\ufeff"
_TABLE_SEP_CELL = re.compile(r":?-+:?\Z")  # SEP_CELL_RE
_TAB_STOP = 4
_DELIMITER = re.compile(r"---[ \t]*$")
# ``[[target]]`` or ``[[target|alias]]``: the target stops at the first ``|``
# and may not hold ``[`` or ``]``; the alias may hold anything but ``]``. Each
# part is at most 256 UTF-16 code units, as in the preview (``wikilinks.ts``).
_LINK_TOKEN = re.compile(r"\[\[([^\[\]|\r\n]{1,256})(?:\|([^\]\r\n]{0,256}))?\]\]")
_LINK_SCHEME = re.compile(r"^(https?://|mailto:)", re.IGNORECASE)
_MAX_LINKS_PER_NOTE = 64
# Unparseable metadata can still say it is a ticket; such a note goes to the
# board's repair lane instead of disappearing.
_TYPE_TICKET_LINE = re.compile(r"""^type[ \t]*:[ \t]*(["']?)ticket\1[ \t]*(?:#.*)?$""", re.MULTILINE)


@dataclass(frozen=True)
class Diagnostic:
    code: str
    message: str


@dataclass(frozen=True)
class Todo:
    marker_start: int  # zero-based UTF-8 byte offset of '[' in the file
    line: int  # one-based physical line
    column: int  # one-based Unicode code-point column of '['
    checked: bool
    text: str  # raw inline Markdown label, trimmed and bounded
    depth: int  # 0 for a top-level list item
    heading: str | None  # nearest preceding heading (any level), outside fences and tables


@dataclass
class Note:
    hash: str
    size: int
    title: str
    # True when `type: ticket` was read, or claimed by unparseable metadata.
    ticket: bool = False
    ticket_id: str | None = None
    status: str | None = None
    order: str | None = None
    diagnostics: list[Diagnostic] = field(default_factory=list)
    todos: list[Todo] = field(default_factory=list)
    links: list[str] = field(default_factory=list)
    # Unique tags, frontmatter first, as native Kiro Notes lists them (``_tags``).
    tags: list[str] = field(default_factory=list)

    def diagnose(self, code: str, message: str) -> None:
        if not any(d.code == code for d in self.diagnostics):
            self.diagnostics.append(Diagnostic(code, message))


class _Refused(ValueError):
    def __init__(self, code: str, message: str):
        super().__init__(message)
        self.code = code


def valid_rank(rank: object) -> bool:
    return isinstance(rank, str) and bool(_RANK.fullmatch(rank)) and MIN_RANK < int(rank, 16) < MAX_RANK


def _indent_columns(indent: str) -> int:
    """Kiro Notes' indentPx in columns: tabs expand to the next tab stop."""
    col = 0
    for ch in indent:
        col = col + _TAB_STOP - col % _TAB_STOP if ch == "\t" else col + 1
    return col


def _stem(path: str) -> str:
    name = path.rsplit("/", 1)[-1]
    return name[:-3] if name.endswith(".md") else name


class _Source:
    def __init__(self, data: bytes, text: str, note: Note):
        self.data, self.text, self.note = data, text, note
        self.lines = re.findall(r"[^\r\n]*(?:\r\n|\r|\n|$)", text)
        if self.lines[-1:] == [""]:
            self.lines.pop()
        self.char_starts, self.byte_starts = [0], [0]
        for line in self.lines:
            self.char_starts.append(self.char_starts[-1] + len(line))
            self.byte_starts.append(self.byte_starts[-1] + len(line.encode("utf-8")))
        if len(set(re.findall(r"\r\n|\r|\n", text))) > 1:
            note.diagnose("mixed_endings", "mixed line endings")
        self.body_line = 0
        self.body_start = 1 if text.startswith("﻿") else 0
        self.yaml_start: int | None = None
        self.yaml_end: int | None = None
        self.yaml_document_end: int | None = None
        self.flow_mapping = False
        self.fields: dict[str, object] = {}
        self._frontmatter()

    def byte_offset(self, char_offset: int) -> int:
        line = bisect_right(self.char_starts, char_offset) - 1
        if line == len(self.lines):
            return len(self.data)
        return self.byte_starts[line] + len(self.lines[line][:char_offset - self.char_starts[line]].encode("utf-8"))

    def _frontmatter(self) -> None:
        if not self.lines or not _DELIMITER.fullmatch(self.lines[0].lstrip("﻿").rstrip("\r\n")):
            return
        yaml_start, yaml_end = self.char_starts[1], None
        self.yaml_start = yaml_start
        for index, line in enumerate(self.lines[1:], 1):
            if _DELIMITER.fullmatch(line.rstrip("\r\n")):
                yaml_end = self.char_starts[index]
                self.yaml_end = yaml_end
                self.body_line = index + 1
                self.body_start = self.char_starts[index + 1]
                break
        if yaml_end is None:
            # Unclosed: nothing after the opening delimiter is body, so it yields no TODOs.
            self.body_line, self.body_start = len(self.lines), len(self.text)
            self.note.diagnose("unclosed_frontmatter", "frontmatter has no closing --- delimiter")
            self._claimed_ticket(self.text[yaml_start:])
            return
        raw = self.text[yaml_start:yaml_end]
        if len(raw.encode("utf-8")) > MAX_FRONTMATTER_BYTES:
            self.note.diagnose("metadata_too_large", "frontmatter exceeds 64 KiB")
            self._claimed_ticket(raw)
            return
        try:
            depth = 0
            for count, event in enumerate(YAML(typ="safe", pure=True).parse(raw), 1):
                if count > MAX_YAML_EVENTS:
                    raise _Refused("yaml_limit", "frontmatter contains too many YAML events")
                if isinstance(event, AliasEvent) or getattr(event, "anchor", None) is not None:
                    raise _Refused("yaml_reference", "YAML anchors and aliases need repair before Quartizo can use this metadata")
                if isinstance(event, DocumentEndEvent) and event.explicit:
                    self.yaml_document_end = yaml_start + event.start_mark.index
                if isinstance(event, (MappingStartEvent, SequenceStartEvent)):
                    depth += 1
                    if depth > MAX_YAML_DEPTH:
                        raise _Refused("yaml_limit", "frontmatter nesting exceeds 64 levels")
                elif isinstance(event, (MappingEndEvent, SequenceEndEvent)):
                    depth -= 1
            node = YAML(typ="safe", pure=True).compose(raw)
            if node is None:
                return
            self._validate_yaml(node)
            if not isinstance(node, MappingNode):
                raise _Refused("metadata_not_mapping", "frontmatter must be a YAML mapping")
            self.flow_mapping = bool(node.flow_style)
            self.fields = {key.value: value for key, value in node.value}
        except _Refused as err:
            self.note.diagnose(err.code, str(err))
            self._claimed_ticket(raw)
        except (YAMLError, RecursionError):
            self.note.diagnose("invalid_yaml", "frontmatter is not unambiguous, valid YAML")
            self._claimed_ticket(raw)

    def _claimed_ticket(self, raw: str) -> None:
        if _TYPE_TICKET_LINE.search(raw):
            self.note.ticket = True

    def _validate_yaml(self, node) -> None:
        if not node.tag.startswith("tag:yaml.org,2002:") or node.tag.rsplit(":", 1)[-1] not in _SAFE_TAGS:
            raise _Refused("unsupported_yaml", "custom tags, merge keys and special YAML types are not supported")
        if isinstance(node, MappingNode):
            seen: set[str] = set()
            for key, value in node.value:
                if not isinstance(key, ScalarNode) or key.tag != _STRING_TAG:
                    raise _Refused("unsupported_yaml", "frontmatter keys must be strings; merge keys are not supported")
                if key.value in seen:
                    raise _Refused("duplicate_yaml_key", "frontmatter contains a duplicate property")
                seen.add(key.value)
                self._validate_yaml(value)
        elif isinstance(node, SequenceNode):
            for child in node.value:
                self._validate_yaml(child)

    def field(self, key: str) -> str | None:
        node = self.fields.get(key)
        return node.value if isinstance(node, ScalarNode) and node.tag == _STRING_TAG else None

    def position(self, char_offset: int) -> tuple[int, int]:
        """Zero-based physical line and column of a character offset."""
        line = bisect_right(self.char_starts, char_offset) - 1
        return line, char_offset - self.char_starts[line]


def _ticket_fields(source: _Source, note: Note) -> None:
    if source.field("type") != "ticket":
        return
    note.ticket = True
    note.ticket_id, note.status, note.order = (source.field(key) for key in ("id", "status", "order"))
    if note.ticket_id is None or not _TICKET_ID.fullmatch(note.ticket_id):
        note.diagnose("invalid_id", "ticket requires a UUID or a preserved 32-hex legacy UID")
        note.ticket_id = None
    if not valid_status_id(note.status):
        note.diagnose("invalid_status", "ticket status is missing or has an invalid ID")
        note.status = None
    if not valid_rank(note.order):
        note.diagnose("invalid_order", "ticket order is missing or invalid")
        note.order = None


def _has_pipe(line: str) -> bool:
    """Kiro Notes' hasPipe: a pipe that is not backslash-escaped."""
    return "|" in line.replace("\\|", "")


def _table_cells(line: str) -> list[str]:
    """Kiro Notes' splitTableRow: cells split on unescaped pipes, edge pipes dropped, trimmed."""
    cells = re.split(r"(?<!\\)\|", line)
    if len(cells) > 1 and not cells[0].strip(_JS_TRIM):
        cells.pop(0)
    if len(cells) > 1 and not cells[-1].strip(_JS_TRIM):
        cells.pop()
    return [c.strip(_JS_TRIM) for c in cells]


def _table_end(lines: list[str], start: int) -> int | None:
    """Kiro Notes' parseTable: the last line of the table starting at *start*, or None."""
    if start + 1 >= len(lines) or not _has_pipe(lines[start]) or not _has_pipe(lines[start + 1]):
        return None
    sep = _table_cells(lines[start + 1])
    if len(sep) != len(_table_cells(lines[start])) or not all(_TABLE_SEP_CELL.match(c) for c in sep):
        return None
    end = start + 1
    for i in range(start + 2, len(lines)):
        if not lines[i].strip(_JS_TRIM) or not _has_pipe(lines[i]):
            break
        end = i
    return end


def _todos(source: _Source, note: Note) -> None:
    """Checkboxes exactly as native Kiro Notes renders them, so both show the same TODOs.

    Like Kiro Notes (Preview.tsx): drop a frontmatter block that starts the
    file, split the rest on ``\\n``, and for each line, in this order: skip lines
    a table already took, end the list rails on a line that is not a list item,
    toggle ```` ``` ```` fences and skip their content, take a whole table (a
    header and a matching delimiter row, then rows while they carry a pipe),
    then match ``- [ ] text`` / ``- [x] text`` at any indentation, then
    headings. ``*``/``+``/numbered items, ``[X]``, quoted items, ``~~~``
    fences, table rows and CRLF lines are not checkboxes there, while an
    indented line is one.
    """
    text = source.text
    frontmatter = _KIRO_FRONTMATTER.match(text)
    offset = frontmatter.end() if frontmatter else 0
    lines = text[offset:].split("\n")
    starts = []
    for raw in lines:
        starts.append(offset)
        offset += len(raw) + 1
    fenced, heading, indents, skip_to = False, None, [], -1
    for index, raw in enumerate(lines):
        if index <= skip_to:
            continue
        if not _KIRO_LIST.match(raw):
            indents = []
        if raw.startswith("```"):
            fenced = not fenced
            continue
        if fenced:
            continue
        table_end = _table_end(lines, index)
        if table_end is not None:
            skip_to = table_end
            continue
        match = _KIRO_CHECKBOX.match(raw)
        if not match:
            head = _KIRO_HEADING.match(raw)
            if head:
                heading = head[2].strip() or None
            continue
        if len(note.todos) >= MAX_TODOS_PER_NOTE:
            note.diagnose("todo_limit", f"only the first {MAX_TODOS_PER_NOTE} checkboxes are indexed")
            return
        indent = _indent_columns(match[1])
        while indents and indents[-1] >= indent:
            indents.pop()
        depth = len(indents)
        indents.append(indent)
        marker = starts[index] + len(match[1]) + 2  # the '[' after "- "
        line, column = source.position(marker)
        note.todos.append(Todo(source.byte_offset(marker), line + 1, column + 1, match[2] == "x",
                               match[3].strip()[:MAX_LABEL_CHARS], depth, heading))


def _title(source: _Source) -> str | None:
    """The first ``# `` heading after Quartizo's own frontmatter reading, outside ``` fences."""
    fenced = False
    for raw in source.lines[source.body_line:]:
        line = raw.rstrip("\r\n").lstrip("\ufeff")
        if line.startswith("```"):
            fenced = not fenced
        elif not fenced and line.startswith("# "):
            return line[2:].strip().rstrip("#").strip() or None
    return None


# Tags follow native Kiro Notes (kirocrew 0.14.0rc3, md_notebook/notes.py ``TAG_RE``,
# ``_tag_end``, ``mask_code``, ``extract_tags``, ``parse_frontmatter`` and ``parse_note``),
# so both apps list the same tags for a note. These are NOT the TODO rules above:
# Kiro Notes blanks code with two simple patterns before it looks for tags.
MAX_TAGS_PER_NOTE = 64
MAX_TAG_CHARS = 128
_KIRO_TAG = re.compile(r"(?:^|[\s(])#([^\W_][\w/-]*)", re.MULTILINE)
_KIRO_FENCED = re.compile(r"```.*?(?:```|$)", re.DOTALL)
_KIRO_INLINE_CODE = re.compile(r"`[^`\n]*`")
# Kiro Notes reads frontmatter with PyYAML's ``safe_load``: YAML 1.1 implicit
# types, so ``yes`` is True and ``010`` is 8. The ruamel nodes mdsource keeps
# were resolved as YAML 1.2, so plain scalars in ``tags`` are resolved again
# with PyYAML's patterns (``yaml/resolver.py``) and built like its SafeConstructor.
_YAML11_BOOL = re.compile(r"yes|Yes|YES|no|No|NO|true|True|TRUE|false|False|FALSE|on|On|ON|off|Off|OFF")
_YAML11_FLOAT = re.compile(
    r"[-+]?(?:[0-9][0-9_]*)\.[0-9_]*(?:[eE][-+][0-9]+)?|\.[0-9][0-9_]*(?:[eE][-+][0-9]+)?"
    r"|[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*|[-+]?\.(?:inf|Inf|INF)|\.(?:nan|NaN|NAN)")
_YAML11_INT = re.compile(
    r"[-+]?0b[0-1_]+|[-+]?0[0-7_]+|[-+]?(?:0|[1-9][0-9_]*)|[-+]?0x[0-9a-fA-F_]+|[-+]?[1-9][0-9_]*(?::[0-5]?[0-9])+")
_YAML11_NULL = re.compile(r"~|null|Null|NULL|")
_YAML11_TIMESTAMP = re.compile(
    r"(?P<year>[0-9]{4})-(?P<month>[0-9][0-9]?)-(?P<day>[0-9][0-9]?)"
    r"(?:(?:[Tt]|[ \t]+)(?P<hour>[0-9][0-9]?):(?P<minute>[0-9][0-9]):(?P<second>[0-9][0-9])"
    r"(?:\.(?P<fraction>[0-9]*))?(?:[ \t]*(?P<tz>Z|(?P<tz_sign>[-+])(?P<tz_hour>[0-9][0-9]?)"
    r"(?::(?P<tz_minute>[0-9][0-9]))?))?)?")
_YAML11_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
_YAML11_IMPLICIT = (("bool", _YAML11_BOOL), ("float", _YAML11_FLOAT), ("int", _YAML11_INT), ("null", _YAML11_NULL))


class _NoFrontmatterTags(ValueError):
    """PyYAML would reject the document (or raise) here, so Kiro Notes reads no frontmatter tags."""


def _yaml11_tag(value: str) -> str:
    for tag, pattern in _YAML11_IMPLICIT:
        if pattern.fullmatch(value):
            return tag
    if _YAML11_DATE.fullmatch(value) or (_YAML11_TIMESTAMP.fullmatch(value) and ":" in value):
        return "timestamp"
    if value in ("<<", "="):  # merge and value types: SafeConstructor has no constructor for them
        raise _NoFrontmatterTags(value)
    return "str"


def _sexagesimal(text: str, number: type) -> int | float:
    total, base = number(0), 1
    for part in reversed(text.split(":")):
        total += number(part) * base
        base *= 60
    return total


def _yaml11_scalar(tag: str, value: str) -> object:
    """One scalar as PyYAML's SafeConstructor builds it, then made JSON-safe like Kiro Notes' ``_json_safe``."""
    try:
        if tag == "null":
            return None
        if tag == "bool":
            return {"yes": True, "no": False, "true": True, "false": False, "on": True, "off": False}[value.lower()]
        if tag in ("int", "float"):
            digits = value.replace("_", "")
            if tag == "float":
                digits = digits.lower()
            sign = -1 if digits[0] == "-" else 1
            if digits[0] in "+-":
                digits = digits[1:]
            if tag == "int":
                if digits == "0":
                    return 0
                if digits.startswith("0b"):
                    return sign * int(digits[2:], 2)
                if digits.startswith("0x"):
                    return sign * int(digits[2:], 16)
                if digits[0] == "0":
                    return sign * int(digits, 8)
                return sign * (_sexagesimal(digits, int) if ":" in digits else int(digits))
            if digits == ".inf":
                return str(sign * math.inf)
            if digits == ".nan":
                return str(math.nan)
            number = sign * (_sexagesimal(digits, float) if ":" in digits else float(digits))
            return number if math.isfinite(number) else str(number)
        if tag == "timestamp":
            match = _YAML11_TIMESTAMP.fullmatch(value)
            if match is None:
                raise _NoFrontmatterTags(value)
            year, month, day = int(match["year"]), int(match["month"]), int(match["day"])
            if not match["hour"]:
                return datetime.date(year, month, day).isoformat()
            fraction = int((match["fraction"] or "")[:6].ljust(6, "0"))
            tzinfo = None
            if match["tz_sign"]:
                delta = datetime.timedelta(hours=int(match["tz_hour"]), minutes=int(match["tz_minute"] or 0))
                tzinfo = datetime.timezone(-delta if match["tz_sign"] == "-" else delta)
            elif match["tz"]:
                tzinfo = datetime.timezone.utc
            return datetime.datetime(year, month, day, int(match["hour"]), int(match["minute"]),
                                     int(match["second"]), fraction, tzinfo=tzinfo).isoformat()
        if tag == "binary":
            return base64.decodebytes(value.encode("ascii")).decode("utf-8", "replace")
    except (ValueError, IndexError, KeyError, OverflowError, binascii.Error) as err:
        raise _NoFrontmatterTags(value) from err
    return value


def _yaml11_value(node, raw: str) -> object:
    if isinstance(node, SequenceNode):
        return [_yaml11_value(child, raw) for child in node.value]
    if isinstance(node, MappingNode):
        return {str(_yaml11_value(key, raw)): _yaml11_value(value, raw) for key, value in node.value}
    explicit = raw.startswith("!", node.start_mark.index)
    tag = _yaml11_tag(node.value) if node.style is None and not explicit else node.tag.rsplit(":", 1)[-1]
    return _yaml11_scalar(tag, node.value)


def _frontmatter_tags(source: _Source, kiro_end: int) -> list[str]:
    # Only when Quartizo read the same block Kiro Notes found, and accepted it.
    if source.yaml_start is None or source.yaml_end is None or source.body_start != kiro_end:
        return []
    node = source.fields.get("tags")
    if not isinstance(node, SequenceNode):
        return []
    try:
        items = _yaml11_value(node, source.text[source.yaml_start:source.yaml_end])
        # str() of an int past Python's digit limit raises (Kiro Notes fails the whole read there).
        return [unicodedata.normalize("NFC", str(item)) for item in items]
    except (_NoFrontmatterTags, ValueError):
        return []


def _blank_code(match: re.Match[str]) -> str:
    return re.sub(r"[^\n]", " ", match[0])


def _inline_tags(body: str) -> list[str]:
    """Kiro Notes' ``extract_tags``: blank code, NFC, then ``#tag`` after a line start, whitespace or ``(``."""
    text = unicodedata.normalize("NFC", _KIRO_INLINE_CODE.sub(_blank_code, _KIRO_FENCED.sub(_blank_code, body)))
    tags: list[str] = []
    for match in _KIRO_TAG.finditer(text):
        end = match.end(1)
        # Python's \w has no combining marks, so continue through them: #हिन्दी is one tag, not #ह.
        while end < len(text) and (text[end].isalnum() or text[end] in "_/-" or unicodedata.category(text[end])[0] == "M"):
            end += 1
        tags.append(text[match.start(1):end])
    return tags


def _tags(source: _Source, note: Note) -> None:
    """Frontmatter ``tags:`` (a YAML list only) then inline ``#tags``, unique, first seen, case-sensitive."""
    frontmatter = _KIRO_FRONTMATTER.match(source.text)
    body_start = frontmatter.end() if frontmatter else 0
    fm_tags = _frontmatter_tags(source, body_start) if frontmatter else []
    tags: dict[str, None] = {}
    for tag in [*fm_tags, *_inline_tags(source.text[body_start:])]:
        if len(tag) > MAX_TAG_CHARS or tag in tags:
            continue
        if len(tags) == MAX_TAGS_PER_NOTE:
            note.diagnose("tag_limit", f"only the first {MAX_TAGS_PER_NOTE} tags are indexed")
            break
        tags[tag] = None
    note.tags = list(tags)


def _utf16_units(text: str) -> int:
    return len(text.encode("utf-16-le")) // 2


def _wikilink(state: StateInline, silent: bool) -> bool:
    if silent or state.linkLevel or not state.src.startswith("[[", state.pos):
        return False
    match = _LINK_TOKEN.match(state.src, state.pos, state.posMax)
    if not match or _utf16_units(match[1]) > 256 or _utf16_units(match[2] or "") > 256:
        return False
    key = target_key(match[1])
    if key is None:
        return False
    token = state.push("wikilink", "", 0)
    token.content = key
    # Where the link sits in this inline source, for wikilink_spans().
    token.meta = {"start": match.start(), "end": match.end(), "target": match.span(1), "alias": match[2]}
    state.pos = match.end()
    return True


# The preview gives ordinary Markdown links and images precedence. Use that
# same ordering and link policy so an ignored destination or alt can't add a backlink.
_LINK_MARKDOWN = MarkdownIt("default", {"html": False, "maxNesting": 20})
_LINK_MARKDOWN.validateLink = lambda url: bool(_LINK_SCHEME.match(url))
_LINK_MARKDOWN.inline.ruler.after("image", "wikilink", _wikilink)


def _links(source: _Source) -> list[str]:
    """Collect bounded, unique wikilink lookup keys from Markdown prose."""
    body = source.text[source.body_start:]
    if "[[" not in body:
        return []
    targets: dict[str, None] = {}
    for block in _LINK_MARKDOWN.parse(body):
        for token in block.children or ():
            if token.type == "wikilink":
                targets[token.content] = None
                if len(targets) == _MAX_LINKS_PER_NOTE:
                    return list(targets)
    return list(targets)


class WikilinkSpan(NamedTuple):
    """One wikilink the index counts, as character offsets into the full text."""

    start: int  # offset of the first '['
    end: int  # offset just after the closing ']]'
    target_start: int  # the target without surrounding whitespace
    target_end: int
    target: str
    alias: str | None  # raw text after the first '|', or None


def wikilink_spans(text: str) -> list[WikilinkSpan]:
    """Every wikilink ``_links`` would index in *text*, with exact offsets.

    Uses the same parser and rule as the index, so links in code spans, fences,
    indented code, link labels and frontmatter are skipped the same way. Each
    inline source line is mapped back to its physical line; a link that cannot
    be placed exactly is left out rather than guessed.
    """
    source = _Source(text.encode("utf-8"), text, Note(hash="", size=0, title=""))
    body = text[source.body_start:]
    if "[[" not in body:
        return []
    spans: list[WikilinkSpan] = []
    cursors: dict[int, int] = {}  # table row -> where its next cell may start
    tokens = _LINK_MARKDOWN.parse(body)
    for index, block in enumerate(tokens):
        if block.type != "inline" or not block.children or block.map is None:
            continue
        links = [child for child in block.children if child.type == "wikilink" and child.meta]
        cell = index > 0 and tokens[index - 1].type in ("th_open", "td_open")
        if links or cell:
            spans.extend(_place_links(source, block.content, block.map[0], cursors if cell else None, links))
    return spans


def _place_links(source: _Source, content: str, first_line: int, cursors: dict[int, int] | None,
                 links: list) -> list[WikilinkSpan]:
    # A table cell is one trimmed slice of its row in which the parser turned
    # each ``\|`` into ``|``; any other inline source is a run of physical
    # lines, each missing only its indentation and block markers. The cells of
    # one row are placed left to right, so equal cells don't share a place.
    cell = cursors is not None
    placed: list[tuple[int, int, int | None, str]] = []  # content start, shift, text offset, stripped line
    content_start = 0
    for number, line in enumerate(content.split("\n")):
        stripped = line.lstrip(" \t")
        physical = source.body_line + first_line + number
        at = None
        if physical < len(source.lines):
            line_start = source.char_starts[physical]
            if physical == 0 and source.body_start == 1:
                line_start = 1  # after the BOM
            original = source.text[line_start:source.char_starts[physical + 1]].rstrip("\r\n").replace("\0", "\ufffd")
            wanted = stripped.replace("|", "\\|") if cell else stripped
            found = original.find(wanted, cursors.get(physical, 0) if cursors is not None else 0)
            if found >= 0:
                at = line_start + found
                if cursors is not None:
                    cursors[physical] = found + len(wanted)
        placed.append((content_start, len(line) - len(stripped), at, stripped))
        content_start += len(line) + 1

    def locate(position: int) -> int | None:
        for begin, shift, at, stripped in reversed(placed):
            if begin <= position:
                column = position - begin - shift
                if at is None or not 0 <= column <= len(stripped):
                    return None
                return at + column + (stripped[:column].count("|") if cell else 0)
        return None

    spans = []
    for link in links:
        meta = link.meta
        raw_start, raw_end = meta["target"]
        raw_target = content[raw_start:raw_end]
        target = raw_target.strip(_JS_TRIM)
        start, last = locate(meta["start"]), locate(meta["end"] - 1)
        target_start = locate(raw_start + len(raw_target) - len(raw_target.lstrip(_JS_TRIM)))
        if start is None or last is None or target_start is None:
            continue
        original = source.text[start:last + 1]
        if cell:
            original = original.replace("\\|", "|")
        if original.replace("\0", "\ufffd") != content[meta["start"]:meta["end"]]:
            continue
        if source.text[target_start:target_start + len(target)] != target:
            continue
        spans.append(WikilinkSpan(start, last + 1, target_start, target_start + len(target), target, meta["alias"]))
    return spans


def parse_note(path: str, data: bytes) -> Note:
    """Everything the index stores for one note. Never raises for bad content."""
    note = Note(hash=hashlib.sha256(data).hexdigest(), size=len(data), title=_stem(path))
    if len(data) > MAX_FILE_BYTES:
        note.diagnose("too_large", "note exceeds 2 MiB and is not indexed")
        return note
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        note.diagnose("not_utf8", "note is not valid UTF-8 and is not indexed")
        return note
    source = _Source(data, text, note)
    _ticket_fields(source, note)
    note.title = _title(source) or note.title
    _todos(source, note)
    note.links = _links(source)
    _tags(source, note)
    return note


def parse_metadata(data: bytes) -> Note:
    """Validate identity metadata without extracting body headings or TODOs.

    Writers still hash the live complete file. This lightweight result may be
    reused only while that complete-file hash and parser version match.
    """
    note = Note(hash=hashlib.sha256(data).hexdigest(), size=len(data), title="")
    if len(data) > MAX_FILE_BYTES:
        note.diagnose("too_large", "note exceeds 2 MiB and is not indexed")
        return note
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        note.diagnose("not_utf8", "note is not valid UTF-8 and is not indexed")
        return note
    source = _Source(data, text, note)
    _ticket_fields(source, note)
    return note
