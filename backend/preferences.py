"""Durable presentation preferences for one signed owner."""
from __future__ import annotations

import json
import re
import sqlite3
from contextlib import closing
from pathlib import Path

import db
from workspace import ApiError

MAX_PREFERENCES_BYTES = 64 << 10
_MAX_DEPTH = 8
_KEY = re.compile(r"[A-Za-z][A-Za-z0-9]{0,63}")
_MAP_FIELDS = ("noteFolders", "folderAppearance", "laneSort", "conversations")
# Set by the server alone, once it has moved an owner's start tab to Chat.
_MOVED = "chatStartMigrated"
# What that move can add to a row. It never counts against the owner's own limit,
# so a row that was exactly full still loads and saves afterwards.
_MOVE_BYTES = len(',"startOn":"chat","chatStartMigrated":true')


def _read(conn: sqlite3.Connection, owner_id: str) -> dict | None:
    row = conn.execute("SELECT data FROM preferences WHERE owner_id = ?", (owner_id,)).fetchone()
    return json.loads(row["data"]) if row is not None else None


def _write(conn: sqlite3.Connection, owner_id: str, values: dict) -> None:
    conn.execute(
        "INSERT INTO preferences (owner_id, data) VALUES (?, ?) "
        "ON CONFLICT(owner_id) DO UPDATE SET data = excluded.data",
        (owner_id, _encode(values, MAX_PREFERENCES_BYTES + _MOVE_BYTES)),
    )


def _move_to_chat(values: dict) -> dict:
    """Start on Chat, unless the owner picked a tab. Applies once per owner."""
    if values.get(_MOVED) is True:
        return values
    start = "chat" if values.get("startOn", "last") == "last" else values["startOn"]
    return {**values, "startOn": start, _MOVED: True}


def read(path: Path, owner_id: str) -> dict:
    with closing(db.connect(path)) as conn:
        stored = _read(conn, owner_id)
        # Without a row there is no earlier choice to move; the first update stores the marker.
        if stored is None or stored.get(_MOVED) is True:
            return _move_to_chat(stored or {})
        with db.transaction(conn):
            stored = _read(conn, owner_id) or {}
            moved = _move_to_chat(stored)
            if moved != stored:
                _write(conn, owner_id, moved)
            return moved


def drop_workspace(path: Path, uid: str) -> None:
    """Forget every owner's conversation in a removed workspace."""
    with closing(db.connect(path)) as conn, db.transaction(conn):
        for row in conn.execute("SELECT owner_id, data FROM preferences").fetchall():
            values = json.loads(row["data"])
            conversations = values.get("conversations")
            if isinstance(conversations, dict) and conversations.pop(uid, None) is not None:
                _write(conn, row["owner_id"], values)


def _check_depth(value: object, depth: int = 0) -> None:
    if not isinstance(value, (dict, list)):
        return
    if depth >= _MAX_DEPTH:
        raise ApiError(400, "bad_preferences", "preferences are nested too deeply")
    for item in value.values() if isinstance(value, dict) else value:
        _check_depth(item, depth + 1)


def _encode(values: dict, limit: int = MAX_PREFERENCES_BYTES) -> str:
    try:
        data = json.dumps(values, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
        size = len(data.encode("utf-8"))
    except (UnicodeError, ValueError):
        raise ApiError(400, "bad_preferences", "preferences must use valid Unicode and finite numbers") from None
    if size > limit:
        raise ApiError(413, "preferences_too_large", "saved preferences exceed the size limit")
    return data


def update(path: Path, owner_id: str, body: dict) -> dict:
    changes = body.get("changes")
    only_if_missing = body.get("onlyIfMissing", False)
    if (not isinstance(only_if_missing, bool) or not isinstance(changes, dict)
            or any(not _KEY.fullmatch(key) for key in changes)
            or body.keys() - {"changes", "onlyIfMissing"}):
        raise ApiError(400, "bad_preferences", "provide an object of named preference changes and an optional boolean onlyIfMissing")
    _check_depth(changes)
    _encode(changes)
    if any(key in changes and not isinstance(changes[key], dict) for key in _MAP_FIELDS):
        raise ApiError(400, "bad_preferences", "folder, column and conversation preferences must be objects")
    changes = {key: value for key, value in changes.items() if key != _MOVED}
    with closing(db.connect(path)) as conn, db.transaction(conn):
        stored = _read(conn, owner_id)
        current = _move_to_chat(stored or {})
        updated = {**changes, **current} if only_if_missing else {**current, **changes}
        if not only_if_missing:
            # Each folder or column has independent preferences. Preserve entries
            # changed by another browser since this client loaded its settings.
            for key in _MAP_FIELDS:
                if key in changes and isinstance(current.get(key), dict):
                    updated[key] = {**current[key], **changes[key]}
        if "conversations" in changes and isinstance(updated["conversations"], dict):
            # A client that has not noticed a removal may still send that workspace's entry.
            known = {workspace["uid"] for workspace in db.list_workspaces(conn)}
            updated["conversations"] = {uid: entry for uid, entry in updated["conversations"].items() if uid in known}
        moved = stored is not None and current != stored
        if moved or changes and (not only_if_missing or changes.keys() - current.keys()):
            _write(conn, owner_id, updated)
        return updated
