"""Note history: recent versions of every note, who made them, and turns.

A second, bounded copy of note contents in ``data/history.sqlite3``, separate
from ``quartizo.sqlite3`` so the main database stays small and history can be
deleted on its own. The note files stay authoritative; history only records
what the index worker and ``CompanionWriter`` already hold in memory.

Tables (numbered migrations, applied once, like ``db.py``):

- ``blobs(hash, size, data)``: zlib-compressed note bytes keyed by SHA-256
  (``companion_write.digest``). Identical content is stored once.
- ``versions``: one row per observed version of a path. ``hash`` NULL means the
  note was deleted, ``prev_hash`` NULL means it was created. ``source`` is one
  of ``SOURCES``. ``baseline`` rows (the first full scan) are never listed.
- ``turns``: one row per Notes agent turn the Chat tab opened. Disk versions
  seen while a turn is open (and for ``TURN_TAIL_MS`` after it ends) are
  tagged ``during-agent`` with its id; ending the turn relabels the paths the
  transcript names as ``agent``.
- ``turn_paths``: the paths a turn's end listed. A disk version seen in the
  turn's tail whose path is listed is recorded as ``agent`` straight away
  (the watcher can report a write after the Chat tab ended the turn).

Writes from the backend go through ``History`` and never raise: a failure is
logged and counted (``errors``) so a note save or an index update is never
lost to history. A separate process (the notes helper) records through
``record_for_folder`` / ``record_external``, which also never raise and never
create the store.
"""
from __future__ import annotations

import difflib
import hashlib
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
import unicodedata
import zlib
from collections.abc import Callable, Iterable, Iterator
from contextlib import closing, contextmanager
from pathlib import Path
from urllib.parse import quote

from workspace import ApiError, validate_relpath

HISTORY_FILENAME = "history.sqlite3"
MAIN_DB_FILENAME = "quartizo.sqlite3"  # db.DB_FILENAME, repeated so the helper needs no db import
MAX_BLOB_BYTES = 1 << 20  # larger notes get a version row without content
MAX_DIFF_BYTES = 2 << 20
RETENTION_MS = 30 * 24 * 3600 * 1000
CAP_BYTES = 250 * 1000 * 1000  # compressed blobs per workspace
PRUNE_INTERVAL_MS = 3600 * 1000
TURN_TAIL_MS = 10_000
TURN_MAX_MS = 30 * 60 * 1000
UPGRADE_WINDOW_MS = 60_000
MAX_SUMMARY_CHARS = 80
MAX_KEY_CHARS = 256
MAX_LIST = 200
MAX_TURN_PATHS = 1000
SOURCES = frozenset({"baseline", "disk", "during-agent", "agent", "quartizo", "restore"})
# A write we know the author of. When it lands after the watcher already
# recorded the same bytes as a plain disk change, the row takes this label.
_KNOWN_AUTHORS = frozenset({"agent", "quartizo", "restore"})
_HEX64 = re.compile(r"[0-9a-f]{64}")
_TURN_ID = re.compile(r"[0-9a-f]{32}")

MIGRATIONS: tuple[str, ...] = (
    # 1: blobs, versions and turns. AUTOINCREMENT keeps version ids unique for
    # paging (`before`) even after pruning. `size` on a version is the note's
    # byte size, so a version too large to keep can still say so.
    """
    CREATE TABLE blobs (
        hash TEXT PRIMARY KEY,
        size INTEGER NOT NULL,
        data BLOB NOT NULL
    );
    CREATE TABLE versions (
        id            INTEGER PRIMARY KEY AUTOINCREMENT,
        workspace_uid TEXT    NOT NULL,
        path          TEXT    NOT NULL,
        hash          TEXT,
        prev_hash     TEXT,
        seen_at       INTEGER NOT NULL,
        source        TEXT    NOT NULL,
        turn_id       TEXT,
        summary       TEXT,
        size          INTEGER
    );
    CREATE INDEX versions_path ON versions (workspace_uid, path, id);
    CREATE INDEX versions_turn ON versions (workspace_uid, turn_id);
    CREATE INDEX versions_hash ON versions (hash);
    CREATE TABLE turns (
        id               TEXT    PRIMARY KEY,
        workspace_uid    TEXT    NOT NULL,
        conversation_key TEXT    NOT NULL,
        started_at       INTEGER NOT NULL,
        ended_at         INTEGER,
        closed           TEXT,
        omitted          INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX turns_workspace ON turns (workspace_uid, started_at);
    """,
    # 2: the note paths the transcript listed when a turn ended, so a disk
    # version the index sees during the turn's tail (after end_turn) is
    # labelled `agent` when its path is listed. Never a source of versions.
    """
    CREATE TABLE turn_paths (
        turn_id TEXT NOT NULL,
        path    TEXT NOT NULL,
        PRIMARY KEY (turn_id, path)
    ) WITHOUT ROWID;
    """,
)

# (path, hash or None if deleted, bytes to keep or None, size or None, prev_hash)
Item = tuple[str, "str | None", "bytes | None", "int | None", "str | None"]


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def item(path: str, data: bytes | None, prev_hash: str | None) -> Item:
    """One observed version. Content over ``MAX_BLOB_BYTES`` is not kept."""
    if data is None:
        return (path, None, None, None, prev_hash)
    return (path, digest(data), data if len(data) <= MAX_BLOB_BYTES else None, len(data), prev_hash)


def clean_summary(summary: object) -> str | None:
    """Agent-written text: plain, one line, control characters removed, at most 80 characters."""
    if not isinstance(summary, str):
        return None
    text = "".join(" " if c in "\t\n\r" else c for c in summary
                   if c in "\t\n\r" or unicodedata.category(c) not in ("Cc", "Cs"))
    text = " ".join(text.split())[:MAX_SUMMARY_CHARS].strip()
    return text or None


def _connect(path: Path, *, timeout: float = 10.0, create: bool = True) -> sqlite3.Connection:
    if create:
        conn = sqlite3.connect(path, timeout=timeout, isolation_level=None)
    else:
        conn = sqlite3.connect(f"file:{quote(str(path))}?mode=rw", uri=True, timeout=timeout,
                               isolation_level=None)
    conn.row_factory = sqlite3.Row
    return conn


def migrate(conn: sqlite3.Connection) -> int:
    # Before the first table: lets prune return freed pages to the filesystem.
    conn.execute("PRAGMA auto_vacuum = INCREMENTAL")
    # The notes helper writes from another process; WAL keeps readers unblocked.
    conn.execute("PRAGMA journal_mode = WAL")
    conn.execute("BEGIN IMMEDIATE")
    try:
        conn.execute("CREATE TABLE IF NOT EXISTS schema_migrations ("
                     " version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)")
        current = conn.execute("SELECT COALESCE(MAX(version), 0) FROM schema_migrations").fetchone()[0]
        for version, sql in enumerate(MIGRATIONS, start=1):
            if version <= current:
                continue
            for statement in filter(str.strip, sql.split(";")):
                conn.execute(statement)
            conn.execute("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)",
                         (version, int(time.time())))
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return len(MIGRATIONS)


@contextmanager
def _transaction(conn: sqlite3.Connection, *, write: bool = True) -> Iterator[sqlite3.Connection]:
    conn.execute("BEGIN IMMEDIATE" if write else "BEGIN")
    try:
        yield conn
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise


def _open_turn_id(conn: sqlite3.Connection, ws_uid: str, now: int) -> str | None:
    """The turn a disk change seen *now* belongs to: open (and younger than 30 min), or ended within 10 s."""
    row = conn.execute(
        "SELECT id FROM turns WHERE workspace_uid = ? AND started_at <= ? AND"
        " ((ended_at IS NULL AND started_at > ?) OR (closed = 'ended' AND ended_at >= ?))"
        " ORDER BY started_at DESC, rowid DESC LIMIT 1",
        (ws_uid, now, now - TURN_MAX_MS, now - TURN_TAIL_MS)).fetchone()
    return row["id"] if row else None


def _record(conn: sqlite3.Connection, ws_uid: str, items: Iterable[Item], source: str, *, now: int,
            turn_id: str | None = None, summary: str | None = None, baseline_if_new: bool = False) -> list[int]:
    """Insert versions in one transaction; returns the new version ids.

    A path whose latest version already has this hash gets nothing (that is
    how a Quartizo write followed by the watcher's event is one version). If
    that latest version is a recent plain disk change and *source* names the
    author, it is relabelled instead.
    """
    if source not in SOURCES:
        raise ValueError(f"unknown history source {source!r}")
    summary = clean_summary(summary)
    ids: list[int] = []
    with _transaction(conn):
        tag = _open_turn_id(conn, ws_uid, now) if source == "disk" else None
        for path, new_hash, blob, size, prev_hash in items:
            latest = conn.execute(
                "SELECT id, hash, source, seen_at FROM versions WHERE workspace_uid = ? AND path = ?"
                " ORDER BY id DESC LIMIT 1", (ws_uid, path)).fetchone()
            if latest is not None and latest["hash"] == new_hash:
                if (source in _KNOWN_AUTHORS and latest["source"] in ("disk", "during-agent")
                        and now - latest["seen_at"] <= UPGRADE_WINDOW_MS):
                    conn.execute("UPDATE versions SET source = ?, turn_id = COALESCE(?, turn_id),"
                                 " summary = COALESCE(?, summary) WHERE id = ?",
                                 (source, turn_id, summary, latest["id"]))
                continue
            if latest is None and new_hash is None:
                continue  # a note history never saw was removed: nothing to keep
            row_source, row_turn, row_summary = source, turn_id, summary
            if latest is None and baseline_if_new:
                row_source, row_turn, row_summary = "baseline", None, None
            elif tag is not None:
                listed = conn.execute("SELECT 1 FROM turn_paths WHERE turn_id = ? AND path = ?",
                                      (tag, path)).fetchone() is not None
                row_source, row_turn = ("agent" if listed else "during-agent"), tag
            if latest is not None:
                # The history chain is the before of record: it holds the blob.
                prev_hash = latest["hash"]
            if blob is not None:
                conn.execute("INSERT OR IGNORE INTO blobs (hash, size, data) VALUES (?, ?, ?)",
                             (new_hash, len(blob), zlib.compress(blob, 6)))
            cur = conn.execute(
                "INSERT INTO versions (workspace_uid, path, hash, prev_hash, seen_at, source, turn_id, summary, size)"
                " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (ws_uid, path, new_hash, prev_hash, now, row_source, row_turn, row_summary, size))
            ids.append(int(cur.lastrowid))
    return ids


def _line_counts(before: bytes, after: bytes) -> tuple[int, int] | None:
    if len(before) > MAX_DIFF_BYTES or len(after) > MAX_DIFF_BYTES:
        return None
    a = before.decode("utf-8", "replace").splitlines()
    b = after.decode("utf-8", "replace").splitlines()
    added = removed = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b).get_opcodes():
        if op in ("replace", "delete"):
            removed += i2 - i1
        if op in ("replace", "insert"):
            added += j2 - j1
    return added, removed


def _blob(conn: sqlite3.Connection, content_hash: str) -> bytes | None:
    row = conn.execute("SELECT data FROM blobs WHERE hash = ?", (content_hash,)).fetchone()
    if row is None:
        return None
    try:
        data = zlib.decompress(row["data"])
    except zlib.error:
        return None
    return data if digest(data) == content_hash else None


def _version_json(row: sqlite3.Row) -> dict:
    return {"id": row["id"], "hash": row["hash"], "prevHash": row["prev_hash"], "seenAt": row["seen_at"],
            "source": row["source"], "turnId": row["turn_id"], "summary": row["summary"],
            "size": row["size"], "hasContent": bool(row["has_content"])}


def _check_hash(value: object, field: str = "hash") -> str:
    if not isinstance(value, str) or not _HEX64.fullmatch(value):
        raise ApiError(400, "bad_hash", f"{field} must be a SHA-256 hex digest")
    return value


def _check_turn_id(value: object) -> str:
    if not isinstance(value, str) or not _TURN_ID.fullmatch(value):
        raise ApiError(404, "turn_not_found", "no such turn")
    return value


class History:
    """The backend's handle on ``history.sqlite3``. Thread-safe; one connection per call."""

    def __init__(self, data_dir: Path, *, clock: Callable[[], float] = time.time) -> None:
        self.path = Path(data_dir) / HISTORY_FILENAME
        self.clock = clock
        self.errors = 0
        self._lock = threading.Lock()
        # Held around every in-process record and every forget, so a record
        # that checked a workspace's generation cannot land after a forget.
        self._write_lock = threading.Lock()
        # Bumped by forget(): a recorder that captured an older value (an index
        # scan started before "Keep note history" was switched off) records nothing.
        self._generations: dict[str, int] = {}
        self._last_prune: int | None = None
        with self._conn() as conn:
            migrate(conn)
            # Turns cannot outlive the process that tracked their Conversation.
            conn.execute("UPDATE turns SET ended_at = ?, closed = 'startup' WHERE ended_at IS NULL",
                         (self.now_ms(),))
        try:
            os.chmod(self.path, 0o600)
        except OSError:
            pass

    def now_ms(self) -> int:
        return int(self.clock() * 1000)

    @contextmanager
    def _conn(self) -> Iterator[sqlite3.Connection]:
        conn = _connect(self.path)
        try:
            yield conn
        finally:
            conn.close()

    def _failed(self, what: str, err: BaseException) -> None:
        with self._lock:
            self.errors += 1
        sys.stderr.write(f"quartizo: note history {what} failed ({type(err).__name__})\n")

    # ------------------------------------------------------------------
    # Recording (never raises)
    # ------------------------------------------------------------------

    def record(self, ws_uid: str, path: str, data: bytes | None, prev_hash: str | None, source: str,
               turn_id: str | None = None, summary: str | None = None) -> int | None:
        """Record one version; returns its id, or None when deduplicated or on failure."""
        ids = self.record_many(ws_uid, [item(path, data, prev_hash)], source, turn_id=turn_id, summary=summary)
        return ids[0] if ids else None

    def generation(self, ws_uid: str) -> int:
        """The workspace's forget counter. Capture it *before* reading the "Keep note history" switch."""
        with self._lock:
            return self._generations.get(ws_uid, 0)

    def record_many(self, ws_uid: str, items: Iterable[Item], source: str, *, turn_id: str | None = None,
                    summary: str | None = None, baseline_if_new: bool = False,
                    generation: int | None = None) -> list[int]:
        """Record versions. With *generation*, nothing is recorded once forget() ran after it was captured."""
        try:
            with self._write_lock:
                if generation is not None and generation != self.generation(ws_uid):
                    return []
                with self._conn() as conn:
                    return _record(conn, ws_uid, items, source, now=self.now_ms(), turn_id=turn_id,
                                   summary=summary, baseline_if_new=baseline_if_new)
        except Exception as err:
            self._failed("write", err)
            return []

    def forget(self, ws_uid: str) -> bool:
        """Delete every version and turn of a workspace, then unreferenced blobs.

        Also bumps the workspace's generation, so in-flight recorders that
        captured the old one (see ``record_many``) record nothing afterwards.
        """
        try:
            with self._write_lock:
                with self._lock:
                    self._generations[ws_uid] = self._generations.get(ws_uid, 0) + 1
                with self._conn() as conn:
                    with _transaction(conn):
                        conn.execute("DELETE FROM versions WHERE workspace_uid = ?", (ws_uid,))
                        conn.execute("DELETE FROM turn_paths WHERE turn_id IN"
                                     " (SELECT id FROM turns WHERE workspace_uid = ?)", (ws_uid,))
                        conn.execute("DELETE FROM turns WHERE workspace_uid = ?", (ws_uid,))
                        self._drop_orphans(conn)
                    conn.execute("PRAGMA incremental_vacuum")
            return True
        except Exception as err:
            self._failed("cleanup", err)
            return False

    # ------------------------------------------------------------------
    # Retention
    # ------------------------------------------------------------------

    @staticmethod
    def _drop_orphans(conn: sqlite3.Connection) -> None:
        conn.execute("DELETE FROM blobs WHERE NOT EXISTS (SELECT 1 FROM versions v WHERE v.hash = blobs.hash)")

    def maybe_prune(self) -> None:
        """Prune at most once per ``PRUNE_INTERVAL_MS`` (the index worker calls this after each job)."""
        now = self.now_ms()
        with self._lock:
            if self._last_prune is not None and now - self._last_prune < PRUNE_INTERVAL_MS:
                return
            self._last_prune = now
        try:
            self.prune()
        except Exception as err:
            self._failed("prune", err)

    def prune(self, *, cap_bytes: int = CAP_BYTES) -> None:
        """Retention, then the per-workspace cap, then unreferenced blobs.

        A version is dropped once the version that replaced it is older than
        30 days, so a note's "before" stays for 30 days after it changed (not
        30 days after the before was first seen). The latest version of every
        path is always kept. Over the cap, the oldest non-latest versions of
        that workspace go first.
        """
        now = self.now_ms()
        with self._conn() as conn:
            with _transaction(conn):
                conn.execute(
                    "UPDATE turns SET ended_at = started_at + ?, closed = 'timeout'"
                    " WHERE ended_at IS NULL AND started_at <= ?", (TURN_MAX_MS, now - TURN_MAX_MS))
                conn.execute(
                    "DELETE FROM versions WHERE id IN (SELECT v.id FROM versions v WHERE EXISTS ("
                    " SELECT 1 FROM versions n WHERE n.workspace_uid = v.workspace_uid AND n.path = v.path"
                    " AND n.id > v.id AND n.seen_at < ?))", (now - RETENTION_MS,))
                conn.execute(
                    "DELETE FROM turns WHERE ended_at IS NOT NULL AND ended_at < ? AND NOT EXISTS ("
                    " SELECT 1 FROM versions v WHERE v.workspace_uid = turns.workspace_uid AND v.turn_id = turns.id)",
                    (now - RETENTION_MS,))
                # Listed paths only matter during a turn's tail.
                conn.execute(
                    "DELETE FROM turn_paths WHERE turn_id NOT IN (SELECT id FROM turns WHERE ended_at >= ?)",
                    (now - TURN_TAIL_MS,))
                self._drop_orphans(conn)
            for (uid,) in conn.execute("SELECT DISTINCT workspace_uid FROM versions").fetchall():
                while self._stored_bytes(conn, uid) > cap_bytes:
                    with _transaction(conn):
                        ids = [r[0] for r in conn.execute(
                            "SELECT v.id FROM versions v WHERE v.workspace_uid = ? AND v.id < ("
                            " SELECT MAX(n.id) FROM versions n WHERE n.workspace_uid = v.workspace_uid"
                            " AND n.path = v.path) ORDER BY v.id LIMIT 100", (uid,))]
                        if not ids:
                            break
                        conn.executemany("DELETE FROM versions WHERE id = ?", [(i,) for i in ids])
                        self._drop_orphans(conn)
            conn.execute("PRAGMA incremental_vacuum")

    @staticmethod
    def _stored_bytes(conn: sqlite3.Connection, ws_uid: str) -> int:
        return conn.execute(
            "SELECT COALESCE(SUM(length(b.data)), 0) FROM blobs b WHERE b.hash IN ("
            " SELECT hash FROM versions WHERE workspace_uid = ? AND hash IS NOT NULL)", (ws_uid,)).fetchone()[0]

    # ------------------------------------------------------------------
    # Turns
    # ------------------------------------------------------------------

    def open_turn(self, ws_uid: str, conversation_key: object) -> dict:
        if (not isinstance(conversation_key, str) or not conversation_key or len(conversation_key) > MAX_KEY_CHARS
                or not conversation_key.isprintable()):
            raise ApiError(400, "bad_conversation_key", "conversationKey must be a printable string")
        turn_id = secrets.token_hex(16)
        now = self.now_ms()
        with self._conn() as conn, _transaction(conn):
            conn.execute(
                "UPDATE turns SET ended_at = started_at + ?, closed = 'timeout'"
                " WHERE ended_at IS NULL AND started_at <= ?", (TURN_MAX_MS, now - TURN_MAX_MS))
            conn.execute("INSERT INTO turns (id, workspace_uid, conversation_key, started_at) VALUES (?, ?, ?, ?)",
                         (turn_id, ws_uid, conversation_key, now))
        return {"turnId": turn_id, "startedAt": now}

    def end_turn(self, ws_uid: str, turn_id: object, paths: object, omitted: object) -> dict:
        """Close a turn and relabel its ``during-agent`` versions of *paths* as ``agent``.

        Never creates a version: a path the index did not see change is ignored.
        *paths* are also stored, so a version of one of them that the index
        records later, within the turn's tail, is labelled ``agent`` too.
        """
        turn_id = _check_turn_id(turn_id)
        if not isinstance(paths, list) or len(paths) > MAX_TURN_PATHS:
            raise ApiError(400, "bad_paths", f"paths must be a list of at most {MAX_TURN_PATHS} note paths")
        if not isinstance(omitted, bool):
            raise ApiError(400, "bad_omitted", "omitted must be true or false")
        valid = set()
        for path in paths:
            try:
                validate_relpath(path)
            except ApiError:
                continue  # redaction can turn a path into text; it relabels nothing
            valid.add(path)
        now = self.now_ms()
        relabelled = 0
        with self._conn() as conn, _transaction(conn):
            if conn.execute("SELECT 1 FROM turns WHERE id = ? AND workspace_uid = ?",
                            (turn_id, ws_uid)).fetchone() is None:
                raise ApiError(404, "turn_not_found", "no such turn")
            conn.execute(
                "UPDATE turns SET closed = CASE WHEN ended_at IS NULL THEN 'ended' ELSE closed END,"
                " ended_at = COALESCE(ended_at, ?), omitted = ? WHERE id = ?", (now, 1 if omitted else 0, turn_id))
            ordered = sorted(valid)
            # Kept for the tail: later disk versions of these paths are `agent`.
            conn.executemany("INSERT OR IGNORE INTO turn_paths (turn_id, path) VALUES (?, ?)",
                             [(turn_id, p) for p in ordered])
            for start in range(0, len(ordered), 200):
                chunk = ordered[start:start + 200]
                marks = ",".join("?" for _ in chunk)
                relabelled += conn.execute(
                    "UPDATE versions SET source = 'agent' WHERE workspace_uid = ? AND turn_id = ?"
                    f" AND source = 'during-agent' AND path IN ({marks})", (ws_uid, turn_id, *chunk)).rowcount
        return {"turnId": turn_id, "relabelled": relabelled}

    def turn_changes(self, ws_uid: str, turn_id: object) -> dict:
        """Per path in the turn: first before, last after, sources and line counts."""
        turn_id = _check_turn_id(turn_id)
        with self._conn() as conn, _transaction(conn, write=False):
            turn = conn.execute("SELECT * FROM turns WHERE id = ? AND workspace_uid = ?",
                                (turn_id, ws_uid)).fetchone()
            if turn is None:
                raise ApiError(404, "turn_not_found", "no such turn")
            rows = conn.execute(
                "SELECT id, path, hash, prev_hash, source, summary, seen_at FROM versions"
                " WHERE workspace_uid = ? AND turn_id = ? ORDER BY id", (ws_uid, turn_id)).fetchall()
            groups: dict[str, list[sqlite3.Row]] = {}
            for row in rows:
                groups.setdefault(row["path"], []).append(row)
            changes = []
            for path, versions in groups.items():
                first, last = versions[0], versions[-1]
                sources = list(dict.fromkeys(v["source"] for v in versions))
                before = _blob(conn, first["prev_hash"]) if first["prev_hash"] else b""
                after = _blob(conn, last["hash"]) if last["hash"] else b""
                counts = _line_counts(before, after) if before is not None and after is not None else None
                changes.append({
                    "path": path, "prevHash": first["prev_hash"], "hash": last["hash"],
                    "source": "agent" if "agent" in sources else sources[-1], "sources": sources,
                    "added": counts[0] if counts else None, "removed": counts[1] if counts else None,
                    "beforeAvailable": before is not None, "afterAvailable": after is not None,
                    "summaries": [v["summary"] for v in versions if v["summary"]],
                    "firstVersionId": first["id"], "lastVersionId": last["id"], "seenAt": last["seen_at"],
                })
        return {
            "turn": {"id": turn["id"], "conversationKey": turn["conversation_key"], "startedAt": turn["started_at"],
                     "endedAt": turn["ended_at"], "open": turn["ended_at"] is None, "omitted": bool(turn["omitted"])},
            "changes": changes,
        }

    # ------------------------------------------------------------------
    # Reading versions
    # ------------------------------------------------------------------

    def versions(self, ws_uid: str, path: object, *, limit: int = 50, before: int | None = None) -> dict:
        """Versions of one note, newest first, without the hidden baseline rows."""
        validate_relpath(path)
        limit = max(1, min(MAX_LIST, limit))
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT v.*, EXISTS (SELECT 1 FROM blobs b WHERE b.hash = v.hash) AS has_content FROM versions v"
                " WHERE v.workspace_uid = ? AND v.path = ? AND v.source != 'baseline' AND v.id < ?"
                " ORDER BY v.id DESC LIMIT ?",
                (ws_uid, path, before if before is not None else 2**63 - 1, limit + 1)).fetchall()
        return {"versions": [_version_json(r) for r in rows[:limit]], "hasMore": len(rows) > limit}

    def content(self, ws_uid: str, path: object, content_hash: object) -> bytes:
        """The bytes of one version, only if *this* workspace's *path* had that hash."""
        validate_relpath(path)
        content_hash = _check_hash(content_hash)
        with self._conn() as conn:
            known = conn.execute(
                "SELECT 1 FROM versions WHERE workspace_uid = ? AND path = ? AND (hash = ? OR prev_hash = ?) LIMIT 1",
                (ws_uid, path, content_hash, content_hash)).fetchone()
            if known is None:
                raise ApiError(404, "version_not_found", "this note has no such version")
            data = _blob(conn, content_hash)
        if data is None:
            raise ApiError(404, "content_unavailable", "this version's content was not kept")
        return data


# ----------------------------------------------------------------------
# Helper-facing API (a separate process, e.g. the notes helper)
# ----------------------------------------------------------------------

def default_data_dir() -> Path:
    """``$KIROCREW_HOME/apps/$KIROCREW_APP_NAME/data``, the same folder ``server.data_dir`` uses."""
    home = os.environ.get("KIROCREW_HOME") or os.path.expanduser("~/.kiro/crew")
    return Path(home) / "apps" / (os.environ.get("KIROCREW_APP_NAME") or "quartizo") / "data"


def workspace_for_folder(data_dir: Path, folder: str, *, timeout: float = 2.0) -> dict | None:
    """The registered workspace whose root is *folder* (realpath), read-only; None if unknown.

    Returns ``{"uid", "companion", "keepHistory"}``. Never creates or migrates
    the main database.
    """
    real = os.path.realpath(folder)
    path = Path(data_dir) / MAIN_DB_FILENAME
    if not path.exists():
        return None
    uri = f"file:{quote(str(path))}?mode=ro"
    with closing(sqlite3.connect(uri, uri=True, timeout=timeout)) as conn:
        try:
            row = conn.execute("SELECT uid, companion, keep_history FROM workspaces WHERE path = ?", (real,)).fetchone()
        except sqlite3.OperationalError:
            return None  # a database older than note history
    if row is None:
        return None
    return {"uid": row[0], "companion": bool(row[1]), "keepHistory": bool(row[2])}


def record_external(data_dir: Path, ws_uid: str, path: str, data: bytes | None, prev_hash: str | None, *,
                    source: str = "agent", turn_id: str | None = None, summary: str | None = None,
                    baseline_if_new: bool = False, timeout: float = 2.0,
                    clock: Callable[[], float] = time.time) -> tuple[bool, str | None]:
    """Record one version from another process. Never raises; returns ``(ok, warning)``.

    The store is never created here: if Quartizo has not created it, or it is
    locked for longer than *timeout* seconds, nothing is recorded and the
    warning says why. A *turn_id* that is not a turn of this workspace is
    dropped. Callers check the folder's "Keep note history" switch first
    (``record_for_folder`` does). With *baseline_if_new*, a path that has no
    version yet gets *data* as a hidden baseline (e.g. a note's last content
    before the helper moves it away, so the deletion has a "before").
    """
    try:
        validate_relpath(path)
        if source not in SOURCES - {"baseline"}:
            return False, "unknown history source"
        store = Path(data_dir) / HISTORY_FILENAME
        if not store.exists():
            return False, "note history is not set up (open Quartizo once)"
        with closing(_connect(store, timeout=timeout, create=False)) as conn:
            conn.execute(f"PRAGMA busy_timeout = {int(timeout * 1000)}")
            version = conn.execute("SELECT COALESCE(MAX(version), 0) FROM schema_migrations").fetchone()[0]
            if version < len(MIGRATIONS):
                return False, "note history needs a newer Quartizo"
            if turn_id is not None and (not isinstance(turn_id, str) or not _TURN_ID.fullmatch(turn_id)
                                        or conn.execute("SELECT 1 FROM turns WHERE id = ? AND workspace_uid = ?",
                                                        (turn_id, ws_uid)).fetchone() is None):
                turn_id = None
            _record(conn, ws_uid, [item(path, data, prev_hash)], source, now=int(clock() * 1000),
                    turn_id=turn_id, summary=summary, baseline_if_new=baseline_if_new)
        return True, None
    except sqlite3.OperationalError as err:
        busy = "locked" in str(err) or "busy" in str(err)
        return False, "note history was busy; the change was not recorded" if busy else "note history could not be written"
    except Exception as err:  # never fail the caller's write
        return False, f"note history could not be written ({type(err).__name__})"


def record_for_folder(folder: str, path: str, data: bytes | None, prev_hash: str | None, *,
                      source: str = "agent", turn_id: str | None = None, summary: str | None = None,
                      baseline_if_new: bool = False, data_dir: Path | None = None,
                      timeout: float = 2.0) -> tuple[bool, str | None]:
    """Find the workspace registered at *folder* and record one version there. Never raises."""
    try:
        data_dir = Path(data_dir) if data_dir is not None else default_data_dir()
        ws = workspace_for_folder(data_dir, folder, timeout=timeout)
    except Exception as err:
        return False, f"the Quartizo registry could not be read ({type(err).__name__})"
    if ws is None:
        return False, "this folder is not connected to Quartizo"
    if not ws["companion"] or not ws["keepHistory"]:
        return True, None  # the owner turned history (or Quartizo) off for this folder: nothing to keep
    return record_external(data_dir, ws["uid"], path, data, prev_hash, source=source, turn_id=turn_id,
                           summary=summary, baseline_if_new=baseline_if_new, timeout=timeout)
