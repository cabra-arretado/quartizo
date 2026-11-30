"""Read and patch simple frontmatter properties in place.

A generalization of ``companion_write.patch_scalar``. Values are read from
``mdsource``'s YAML nodes and changed by replacing byte spans: the document is
never reserialized, so comments, key order, quoting and every byte outside the
patched spans stay as they were. Only scalars (string, number, bool, date) and
lists of scalars are edited; anything else is refused with "Edit this in Raw".
Every result is parsed again and refused unless it reads back exactly as
intended.
"""
from __future__ import annotations

import datetime
import math
import re
import warnings

import mdsource
from mdsource import YAML, MappingNode, ScalarNode, SequenceNode, YAMLError, _Source
from workspace import ApiError

KINDS = ("string", "number", "bool", "date", "list", "other")
TICKET_PROTECTED = frozenset({"id", "type", "order"})
RAW = "Edit this in Raw"

_KEY = re.compile(r"[A-Za-z_][A-Za-z0-9_.-]{0,127}")
_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")
_NEWLINE = re.compile(r"\r\n|\r|\n")
# Characters that make a plain scalar mean something else somewhere (block or
# flow context, YAML 1.1 or 1.2), plus non-printables. Quoting is cheap.
_PLAIN_UNSAFE = re.compile(r"[:#,\[\]{}&*!|>'\"%@`\\\x00-\x1f\x7f-\x9f  ﻿]|^[-?~\s]|\s$")
_UNPRINTABLE = re.compile(r"[\x00-\x08\x0a-\x1f\x7f-\x9f  ﻿\ud800-\udfff]")
# Diagnostics that mean the frontmatter itself could not be read.
_UNREADABLE = frozenset({
    "too_large", "not_utf8", "unclosed_frontmatter", "metadata_too_large", "yaml_limit", "yaml_reference",
    "invalid_yaml", "metadata_not_mapping", "unsupported_yaml", "duplicate_yaml_key",
})


def _raw() -> ApiError:
    return ApiError(409, "edit_in_raw", RAW)


def _bad(message: str) -> ApiError:
    return ApiError(400, "bad_property", message)


def _yaml() -> YAML:
    return YAML(typ="safe", pure=True)


def _load(text: str):
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return _yaml().load(text)


class _Doc:
    """One parsed note: its text, frontmatter mapping node and loaded values."""

    def __init__(self, path: str, data: bytes):
        self.note = mdsource.parse_note(path, data)
        unreadable = [d for d in self.note.diagnostics if d.code in _UNREADABLE]
        if unreadable:
            raise ApiError(
                409,
                "invalid_metadata",
                unreadable[0].message,
                diagnostics=[{"code": d.code, "message": d.message} for d in self.note.diagnostics],
            )
        self.text = data.decode("utf-8")
        self.source = _Source(data, self.text, self.note)
        found = _NEWLINE.search(self.text)
        self.newline = found.group() if found else "\n"
        self.raw = ""
        self.node: MappingNode | None = None
        self.values: dict = {}
        if self.source.yaml_start is not None:
            self.raw = self.text[self.source.yaml_start:self.source.yaml_end]
            self.node = _yaml().compose(self.raw)
            self.values = _load(self.raw) or {}
        self.pairs = {key.value: (key, value) for key, value in self.node.value} if self.node else {}
        self.ticket = self.source.field("type") == "ticket"

    def at(self, index: int) -> int:
        """A frontmatter-relative character index as an index into the whole text."""
        return self.source.yaml_start + index


# Reading


def _kind(node, value) -> str:
    if isinstance(node, ScalarNode):
        if isinstance(value, bool):
            return "bool"
        if isinstance(value, int) or (isinstance(value, float) and math.isfinite(value)):
            return "number"
        if isinstance(value, datetime.date) and not isinstance(value, datetime.datetime):
            return "date"
        if isinstance(value, str):
            return "string"
        return "other"
    if isinstance(node, SequenceNode) and all(
        isinstance(child, ScalarNode) and _kind(child, item) in ("string", "number", "bool")
        for child, item in zip(node.value, value, strict=True)
    ):
        return "list"
    return "other"


def _json_value(kind: str, value):
    if kind == "date":
        return value.isoformat()
    if kind in ("string", "number", "bool", "list"):
        return value
    return None


def _single_line_scalar(node) -> bool:
    return (
        isinstance(node, ScalarNode)
        and node.style in (None, "'", '"')
        and node.start_mark.line == node.end_mark.line
    )


def read_properties(path: str, data: bytes) -> list[dict]:
    """Frontmatter properties in file order.

    Each is ``{key, kind, value, editable, reason}``. ``reason`` is None when
    editable, else ``"edit_in_raw"`` (structure the pane can't edit),
    ``"ticket_identity"`` (a ticket's id, type or order) or ``"ticket_status"``
    (a ticket's status, which moves through the board). Raises ApiError
    ``invalid_metadata`` when the frontmatter can't be read.
    """
    doc = _Doc(path, data)
    result = []
    for key, (_, node) in doc.pairs.items():
        value = doc.values.get(key)
        kind = _kind(node, value)
        reason = None
        if doc.ticket and key in TICKET_PROTECTED:
            reason = "ticket_identity"
        elif doc.ticket and key == "status":
            reason = "ticket_status"
        elif kind == "other" or doc.source.flow_mapping:
            reason = "edit_in_raw"
        else:
            try:
                _value_span(doc, node)
            except ApiError:
                reason = "edit_in_raw"
        result.append({"key": key, "kind": kind, "value": _json_value(kind, value), "editable": reason is None,
                       "reason": reason})
    return result


# Formatting values


def _reads_as(text: str, expected) -> bool:
    """True when *text*, as a mapping value, loads as *expected* in YAML 1.1, 1.2 and the default."""
    for prefix in ("", "%YAML 1.1\n---\n", "%YAML 1.2\n---\n"):
        try:
            loaded = _load(f"{prefix}k: {text}\n")
            flow = _load(f"{prefix}k: [{text}]\n")
        except (YAMLError, ValueError):
            return False
        for got in (loaded.get("k") if isinstance(loaded, dict) else None,
                    (flow.get("k") or [None])[0] if isinstance(flow, dict) else None):
            if type(got) is not type(expected) or got != expected:
                return False
    return True


def _double(value: str) -> str:
    out = []
    for ch in value:
        if ch in '\\"':
            out.append("\\" + ch)
        elif _UNPRINTABLE.match(ch) or ch == "\t":
            out.append({"\n": "\\n", "\t": "\\t", "\r": "\\r"}.get(ch, f"\\u{ord(ch):04x}"))
        else:
            out.append(ch)
    return '"' + "".join(out) + '"'


def _string(value: str, style: str | None) -> str:
    if style in (None, "") and value and not _PLAIN_UNSAFE.search(value) and _reads_as(value, value):
        return value
    if style == "'" and not _UNPRINTABLE.search(value):
        return "'" + value.replace("'", "''") + "'"
    return _double(value)


def _scalar(value, kind: str, style: str | None) -> str:
    expected = value
    if kind == "bool":
        text = "true" if value else "false"
    elif kind == "number":
        text = str(value) if isinstance(value, int) else repr(value)
        if isinstance(value, float) and "." not in text:
            text = text.replace("e", ".0e") if "e" in text else text + ".0"
    elif kind == "date":
        text, expected = value, datetime.date.fromisoformat(value)
    else:
        text = _string(value, style)
    if not _reads_as(text, expected):
        raise _bad(f"value {value!r} can't be written as a YAML {kind}")
    return text


def _intent(key: str, value, kind_hint: str | None, existing: str | None) -> tuple[str, object]:
    """The kind a value is written as, and the Python value it must load back as."""
    if isinstance(value, bool):
        return "bool", value
    if isinstance(value, (int, float)):
        if isinstance(value, float) and not math.isfinite(value):
            raise _bad(f"{key}: numbers must be finite")
        return "number", value
    if isinstance(value, str):
        _encodable(key, value)
        kind = kind_hint or ("date" if existing == "date" else "string" if existing else None)
        if kind is None:
            kind = "date" if _is_date(value) else "string"
        if kind == "date":
            if not _is_date(value):
                raise _bad(f"{key}: dates are YYYY-MM-DD")
            return "date", datetime.date.fromisoformat(value)
        if kind != "string":
            raise _bad(f"{key}: a text value can't be written as {kind}")
        return "string", value
    if isinstance(value, list):
        for item in value:
            if isinstance(item, str):
                _encodable(key, item)
            elif not isinstance(item, (bool, int, float)) or (isinstance(item, float) and not math.isfinite(item)):
                raise _bad(f"{key}: list items must be text, numbers or booleans")
        return "list", list(value)
    raise _bad(f"{key}: unsupported value")


def _encodable(key: str, value: str) -> None:
    try:
        value.encode("utf-8")
    except UnicodeEncodeError:
        raise _bad(f"{key}: value is not valid text") from None


def _is_date(value: str) -> bool:
    if not _DATE.fullmatch(value):
        return False
    try:
        datetime.date.fromisoformat(value)
    except ValueError:
        return False
    return True


def _item_kind(item) -> str:
    return "bool" if isinstance(item, bool) else "number" if isinstance(item, (int, float)) else "string"


# Locating spans (frontmatter-relative character indexes)


def _colon_end(doc: _Doc, key_node) -> int:
    index = key_node.end_mark.index
    while index < len(doc.raw) and doc.raw[index] in " \t":
        index += 1
    if index >= len(doc.raw) or doc.raw[index] != ":":
        raise _raw()
    return index + 1


def _value_span(doc: _Doc, node) -> tuple[int, int]:
    """Start and end of a patchable value. Refuses anything this module can't rewrite."""
    if isinstance(node, ScalarNode):
        if not _single_line_scalar(node) or doc.raw[node.start_mark.index:node.start_mark.index + 1] == "!":
            raise _raw()
        return node.start_mark.index, node.end_mark.index
    if not isinstance(node, SequenceNode) or not all(
        _single_line_scalar(child) and node.start_mark.index <= child.start_mark.index for child in node.value
    ):
        raise _raw()
    if doc.raw[node.start_mark.index:node.start_mark.index + 1] == "!":
        raise _raw()
    if node.flow_style:
        end = node.end_mark.index
    elif node.value:
        end = node.value[-1].end_mark.index
    else:
        raise _raw()
    # Comments or tags between items would be lost with the list: refuse.
    gaps, cursor = [], node.start_mark.index
    for child in node.value:
        gaps.append(doc.raw[cursor:child.start_mark.index])
        cursor = child.end_mark.index
        if doc.raw[child.start_mark.index:child.start_mark.index + 1] == "!":
            raise _raw()
    gaps.append(doc.raw[cursor:end])
    if any("#" in gap or "!" in gap for gap in gaps):
        raise _raw()
    return node.start_mark.index, end


def _line_bounds(doc: _Doc, start: int, last: int) -> tuple[int, int]:
    """From the start of *start*'s line to the end (with ending) of *last*'s line."""
    line_start = max(doc.raw.rfind("\n", 0, start), doc.raw.rfind("\r", 0, start)) + 1
    found = _NEWLINE.search(doc.raw, last)
    return line_start, found.end() if found else len(doc.raw)


def _last_index(node) -> int:
    """The index just past the last character a value's content occupies."""
    if isinstance(node, (SequenceNode, MappingNode)) and not node.flow_style and node.value:
        last = node.value[-1]
        return _last_index(last[1] if isinstance(node, MappingNode) else last)
    return node.end_mark.index


def _mapping_indent(doc: _Doc) -> int:
    if doc.node is not None and doc.node.value:
        return doc.node.value[0][0].start_mark.column
    return 0


# Patching


def _list_text(doc: _Doc, items: list, old, flow: bool, item_indent: int) -> str:
    styles = {child.style for child in old.value} if isinstance(old, SequenceNode) else set()
    style = styles.pop() if len(styles) == 1 else None
    texts = [_scalar(item, _item_kind(item), style if isinstance(item, str) else None) for item in items]
    if flow or not items:
        return "[" + ", ".join(texts) + "]"
    return "".join(f"{doc.newline}{' ' * item_indent}- {text}" for text in texts)


def _replacement(doc: _Doc, key: str, kind: str, value, style_hint: str | None) -> tuple[int, int, str]:
    key_node, old = doc.pairs[key]
    empty = isinstance(old, ScalarNode) and old.start_mark.index == old.end_mark.index
    if empty:
        if old.tag != "tag:yaml.org,2002:null":
            raise _raw()
        old_start = end = _colon_end(doc, key_node)  # an empty value: `key:` or `key: # note`
    else:
        old_start, end = _value_span(doc, old)
    block_old = isinstance(old, SequenceNode) and not old.flow_style
    if kind == "list":
        flow = isinstance(old, SequenceNode) and bool(old.flow_style)
        indent = old.start_mark.column if block_old else key_node.start_mark.column + 2
        text = _list_text(doc, value, old, flow, indent)
    else:
        text = _scalar(value, kind, style_hint if isinstance(old, ScalarNode) else None)
    if not text.startswith(doc.newline) and not block_old and not empty:
        start = old_start  # replace the value in place, keeping the spacing before it
    else:
        start = _colon_end(doc, key_node)
        if not text.startswith(doc.newline):
            text = " " + text
    if doc.raw[start:old_start].strip(" \t\r\n"):
        raise _raw()
    return start, end, text


def _same(got, want) -> bool:
    if isinstance(got, list) and isinstance(want, list):
        return len(got) == len(want) and all(_same(a, b) for a, b in zip(got, want, strict=True))
    return type(got) is type(want) and got == want


def patch(
    path: str,
    data: bytes,
    set: dict | None = None,
    unset: list | tuple | None = None,
    *,
    kinds: dict | None = None,
    allow_protected: bool = False,
    styles: dict | None = None,
) -> bytes:
    """Return *data* with properties set and removed, everything else byte-identical.

    *set* maps keys to str, int, float, bool or a list of those. A str is
    written as a date when *kinds* says ``"date"``, when the existing value is a
    date, or (for a new key) when it is a valid ``YYYY-MM-DD``; *kinds* ``"string"``
    forces text. Unsetting a missing key does nothing. A note without
    frontmatter gets a new block. Ticket ``id``/``type``/``order``/``status``
    are refused unless *allow_protected* (for internal ticket writes).
    *styles* overrides the quoting kept for an existing scalar (``'"'``,
    ``"'"`` or None for "as it is"); ``patch_scalar`` uses it to keep quoting
    ranks and custom status IDs.
    """
    set, unset, kinds = dict(set or {}), list(unset or ()), dict(kinds or {})
    for key in [*set, *unset]:
        if not isinstance(key, str) or not key:
            raise _bad("property names must be text")
    if len({*unset}) != len(unset) or {*set} & {*unset}:
        raise _bad("a property can't be both set and removed")
    for key, kind in kinds.items():
        if kind not in ("string", "date") or key not in set:
            raise _bad(f"{key}: kinds may only say string or date for a value being set")
    if not set and not unset:
        return data
    doc = _Doc(path, data)
    if doc.source.flow_mapping:
        raise _raw()
    if doc.ticket and not allow_protected:
        for key in [*set, *unset]:
            if key in TICKET_PROTECTED or key == "status":
                raise ApiError(409, "protected_property", f"a ticket's {key} is changed on the board, not here")

    edits: list[tuple[int, int, str]] = []  # frontmatter-relative spans
    expected = dict(doc.values)
    for key in unset:
        if key not in doc.pairs:
            continue
        key_node, node = doc.pairs[key]
        if isinstance(node, ScalarNode) and node.start_mark.index == node.end_mark.index:
            last = _colon_end(doc, key_node) - 1  # `key:` with nothing after it
        else:
            last = max(_last_index(node) - 1, key_node.end_mark.index)
        start, end = _line_bounds(doc, key_node.start_mark.index, last)
        if doc.raw[start:key_node.start_mark.index].strip(" \t"):
            raise _raw()
        edits.append((start, end, ""))
        del expected[key]
    added = []
    for key, value in set.items():
        existing = None
        if key in doc.pairs:
            existing = _kind(doc.pairs[key][1], doc.values.get(key))
        kind, loaded = _intent(key, value, kinds.get(key), existing)
        if key in doc.pairs:
            node = doc.pairs[key][1]
            style = node.style if isinstance(node, ScalarNode) else None
            if styles and styles.get(key) is not None and isinstance(node, ScalarNode):
                style = styles[key]
            edits.append(_replacement(doc, key, kind, value, style))
        else:
            if not _KEY.fullmatch(key) or not _reads_as(key, key):
                raise _bad(f"{key!r} is not a simple property name")
            added.append((key, kind, value))
        expected[key] = loaded

    text = doc.text
    if added:
        lines = []
        indent = " " * _mapping_indent(doc)
        for key, kind, value in added:
            if kind == "list":
                body = _list_text(doc, value, None, False, len(indent) + 2)
                lines.append(f"{indent}{key}:{body if not body.startswith('[') else ' ' + body}{doc.newline}")
            else:
                lines.append(f"{indent}{key}: {_scalar(value, kind, None)}{doc.newline}")
        block = "".join(lines)
        if doc.source.yaml_start is None:
            at = 1 if text.startswith("﻿") else 0
            text = text[:at] + f"---{doc.newline}{block}---{doc.newline}" + text[at:]
        else:
            end = doc.source.yaml_document_end if doc.source.yaml_document_end is not None else doc.source.yaml_end
            edits.append((end - doc.source.yaml_start, end - doc.source.yaml_start, block))
    if doc.source.yaml_start is not None:
        edits.sort()
        for first, second in zip(edits, edits[1:], strict=False):
            if second[0] < first[1]:
                raise _raw()
        for start, end, piece in reversed(edits):
            text = text[:doc.at(start)] + piece + text[doc.at(end):]

    result = text.encode("utf-8")
    _verify(path, doc, result, expected, [k for k in doc.pairs if k not in unset] + [k for k, _, _ in added])
    return result


def _verify(path: str, before: _Doc, result: bytes, expected: dict, order: list[str]) -> None:
    """Refuse unless the result parses with no new problems and reads back as intended."""
    refused = ApiError(409, "invalid_metadata", "the change would not leave valid frontmatter; nothing was changed")
    old_codes = {d.code for d in before.note.diagnostics}
    try:
        after = _Doc(path, result)
    except ApiError:
        raise refused from None
    if {d.code for d in after.note.diagnostics} - old_codes or list(after.pairs) != order:
        raise refused
    if not all(_same(after.values.get(key), expected.get(key)) for key in order):
        raise refused
