"""Hash-guarded writes for Quartizo's Markdown workspaces.

Board and TODO actions change only the requested YAML scalars or checkbox
byte. The Notes editor writes the owner's supplied Markdown. All mutations
serialize through one lock. External writers do not take that lock; the final
hash check narrows, but cannot eliminate, the check-to-replace race.
"""

from __future__ import annotations

import errno
import hashlib
import json
import os
import re
import secrets
import stat
import threading
import time
import uuid
from collections import Counter, OrderedDict
from contextlib import contextmanager
from dataclasses import replace

import companion
import frontmatter_patch
import history as note_history
import mdsource
import note_links
import note_lint
from columns import DEFAULT_STATUSES, valid_status_id
from mdsource import MAX_RANK, _Source
from workspace import (
    ApiError,
    Registry,
    Workspace,
    open_dir_at,
    open_file_at,
    open_root,
    os_error,
    validate_columns,
    validate_relpath,
)

_HEX = re.compile(r"[0-9a-f]{64}")
_ID = re.compile(r"(?:[0-9a-f]{32}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})")
SNAPSHOT_SECONDS = 5.0


TICKET_FIELDS = ("id", "type", "status", "order")


class Snapshot(list):
    """One live identity inventory with constant-time duplicate checks."""

    def __init__(self, rows):
        super().__init__(rows)
        self.identities = Counter(note.ticket_id for _, _, note in rows if note.ticket_id)


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _path(value: object) -> list[str]:
    """A note path's parts. Every writer goes through here, so every writer shares the
    depth limit: a note nested deeper than the scan reaches would mark the scan incomplete
    and pause ticket writes until someone removed it by hand."""
    parts = validate_relpath(value)
    if not parts[-1].endswith(".md") or parts[-1] == ".md":
        raise ApiError(400, "not_markdown", "Only Markdown (.md) notes are supported.")
    if len(parts) > companion.MAX_DEPTH + 1:
        raise ApiError(400, "bad_path", "note folders are nested too deeply to index")
    return parts


@contextmanager
def _parent(ws: Workspace, path: object, *, create: bool = False):
    parts = _path(path)
    try:
        fd = open_root(ws.path)
    except ApiError as err:
        if err.code == "root_missing":
            raise ApiError(404, "root_missing", f"The folder “{ws.name}” no longer exists on disk. Restore it or remove it in Settings.") from None
        raise
    try:
        for part in parts[:-1]:
            if create:
                try:
                    os.mkdir(part, 0o755, dir_fd=fd)
                except FileExistsError:
                    pass
            child = open_dir_at(fd, part)
            os.close(fd)
            fd = child
        yield fd, parts[-1]
    except OSError as err:
        raise os_error(err) from None
    finally:
        os.close(fd)


def _read(parent: int, name: str) -> tuple[bytes, os.stat_result]:
    fd, st = open_file_at(parent, name)
    try:
        chunks, total = [], 0
        while total <= mdsource.MAX_FILE_BYTES:
            chunk = os.read(fd, min(65536, mdsource.MAX_FILE_BYTES + 1 - total))
            if not chunk:
                break
            chunks.append(chunk)
            total += len(chunk)
        if total > mdsource.MAX_FILE_BYTES:
            raise ApiError(413, "too_large", "notes are limited to 2 MiB")
        return b"".join(chunks), st
    finally:
        os.close(fd)


def read_note(ws: Workspace, path: object) -> bytes:
    with _parent(ws, path) as (parent, name):
        return _read(parent, name)[0]


def _expected_hash(expected: object) -> str:
    if not isinstance(expected, str) or not _HEX.fullmatch(expected):
        raise ApiError(400, "bad_hash", "expectedHash must be the SHA-256 last read")
    return expected


def _check_hash(data: bytes, expected: object) -> None:
    expected = _expected_hash(expected)
    current = digest(data)
    if current != expected:
        raise ApiError(409, "conflict", "the note changed; refresh before retrying", currentHash=current)


def _note_data(content: object) -> bytes:
    if not isinstance(content, str):
        raise ApiError(400, "bad_content", "content must be Markdown text")
    try:
        return content.encode("utf-8")
    except UnicodeEncodeError:
        raise ApiError(400, "bad_content", "note content must be valid Unicode") from None


def _fsync(fd: int) -> None:
    try:
        os.fsync(fd)
    except OSError:
        pass


_NO_LINK_ERRNOS = (errno.EXDEV, errno.EPERM, errno.ENOTSUP, errno.EOPNOTSUPP, errno.EMLINK)


def _create_exclusive(parent: int, name: str, data: bytes, mode: int) -> None:
    """Create *name* under *parent* with *data*, never replacing anything (no hard links needed).

    ``O_CREAT | O_EXCL | O_NOFOLLOW`` refuses an existing file or symlink. Unlike
    the link-based publish in ``_write``, readers can see the file while it is
    being written; the caller rechecks its bytes before going on.
    """
    try:
        fd = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, mode,
                     dir_fd=parent)
    except FileExistsError:
        raise ApiError(409, "exists", "a note already exists at this path") from None
    try:
        os.fchmod(fd, mode)
        view = memoryview(data)
        while view:
            view = view[os.write(fd, view):]
        os.fsync(fd)
    except BaseException:
        os.close(fd)
        os.unlink(name, dir_fd=parent)
        raise
    os.close(fd)


def _remove_moved_source(src: int, name: str, expected: str, linked: os.stat_result | None) -> None:
    """Remove the moved note's old entry, but only if it is still the file that was moved.

    An atomic save (a rename onto *name*) can land after the move rechecked the
    source; unlinking *name* then would delete that save. So the entry is first
    renamed to a private name in the same directory, which captures exactly one
    entry atomically, and only the captured file is inspected: the same inode
    as the new link (*linked*), or for a copied move the expected bytes. If it
    is ours it is unlinked. If not, it goes back under *name* without replacing
    anything and the move fails with 409, so the caller removes the new path.

    Residual window: between the capture and putting a foreign file back, the
    old name is briefly absent. If something creates *name* in that window the
    captured file is kept under its private name (the error says which). On a
    filesystem without hard links the put-back is an existence check then a
    rename (stdlib has no ``renameat2(RENAME_NOREPLACE)``), so a file created
    between those two calls would be replaced.
    """
    capture = f".quartizo-move-{secrets.token_hex(12)}.tmp"
    try:
        os.rename(name, capture, src_dir_fd=src, dst_dir_fd=src)
    except FileNotFoundError:
        raise ApiError(409, "conflict", "the note was removed or moved", currentHash=None) from None
    try:
        data, st = _read(src, capture)
        ours = digest(data) == expected and (
            linked is None or (st.st_dev, st.st_ino) == (linked.st_dev, linked.st_ino))
    except BaseException:
        ours = False
        current = None
    else:
        current = digest(data)
    if ours:
        try:
            os.unlink(capture, dir_fd=src)
        except OSError:
            pass  # the move stands; a hidden leftover copy is harmless
        return
    kept = f"; the version found there was kept as {capture}"
    try:
        os.link(capture, name, src_dir_fd=src, dst_dir_fd=src, follow_symlinks=False)
    except FileExistsError:
        raise ApiError(409, "conflict", "the note changed while it was being moved" + kept,
                       currentHash=None) from None
    except OSError as err:
        if err.errno not in _NO_LINK_ERRNOS:
            raise ApiError(409, "conflict", "the note changed while it was being moved" + kept,
                           currentHash=None) from None
        try:
            os.stat(name, dir_fd=src, follow_symlinks=False)
        except FileNotFoundError:
            os.rename(capture, name, src_dir_fd=src, dst_dir_fd=src)
        else:
            raise ApiError(409, "conflict", "the note changed while it was being moved" + kept,
                           currentHash=None) from None
    else:
        os.unlink(capture, dir_fd=src)
    raise ApiError(409, "conflict", "the note changed while it was being moved", currentHash=current)


def _write(ws: Workspace, path: str, data: bytes, expected: str | None, *, validate=None) -> dict:
    if len(data) > mdsource.MAX_FILE_BYTES:
        raise ApiError(413, "too_large", "notes are limited to 2 MiB")
    with _parent(ws, path, create=expected is None) as (parent, name):
        mode = 0o600
        if expected is not None:
            current, st = _read(parent, name)
            _check_hash(current, expected)
            if not st.st_mode & stat.S_IWUSR:
                raise ApiError(403, "read_only", "the note is read-only on disk")
            mode = stat.S_IMODE(st.st_mode) & 0o777
            if current == data:
                # Identical bytes: leave the file (inode, mtime) untouched.
                if validate is not None:
                    validate()
                return {"path": path, "hash": digest(data)}
        temp = f".quartizo-{secrets.token_hex(12)}.tmp"
        fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, mode, dir_fd=parent)
        try:
            os.fchmod(fd, mode)
            view = memoryview(data)
            while view:
                view = view[os.write(fd, view) :]
            os.fsync(fd)
        except BaseException:
            os.close(fd)
            os.unlink(temp, dir_fd=parent)
            raise
        os.close(fd)
        try:
            if validate is not None:
                validate()
            if expected is None:
                try:
                    os.link(temp, name, src_dir_fd=parent, dst_dir_fd=parent, follow_symlinks=False)
                except FileExistsError:
                    raise ApiError(409, "exists", "a note already exists at this path") from None
            else:
                _check_hash(_read(parent, name)[0], expected)
                os.replace(temp, name, src_dir_fd=parent, dst_dir_fd=parent)
            _fsync(parent)
        finally:
            try:
                os.unlink(temp, dir_fd=parent)
            except FileNotFoundError:
                pass
    return {"path": path, "hash": digest(data)}


def _exists(ws: Workspace, path: str) -> bool:
    """Whether anything (file, folder or symlink) is at *path*, without following symlinks."""
    try:
        with _parent(ws, path) as (parent, name):
            try:
                os.stat(name, dir_fd=parent, follow_symlinks=False)
            except FileNotFoundError:
                return False
            return True
    except ApiError as err:
        if err.status == 404:
            return False
        raise


def write_note(ws: Workspace, path: str, data: bytes, expected_hash: str) -> dict:
    return _write(ws, path, data, expected_hash)


def create_file(ws: Workspace, path: str, data: bytes) -> dict:
    return _write(ws, path, data, None)


def _source(path: str, data: bytes, expected: object | None = None) -> tuple[_Source, mdsource.Note]:
    if expected is not None:
        _check_hash(data, expected)
    note = mdsource.parse_note(path, data)
    if note.diagnostics:
        raise ApiError(
            409,
            "invalid_metadata",
            note.diagnostics[0].message,
            diagnostics=[{"code": d.code, "message": d.message} for d in note.diagnostics],
        )
    return _Source(data, data.decode("utf-8"), note), note


def patch_scalar(path: str, data: bytes, key: str, value: str) -> bytes:
    source, _ = _source(path, data)
    node = source.fields.get(key)
    if (
        not isinstance(node, mdsource.ScalarNode)
        or node.tag != mdsource._STRING_TAG
        or node.style not in (None, "'", '"')
        or node.start_mark.line != node.end_mark.line
    ):
        raise ApiError(409, "unsupported_scalar", "only single-line string properties can be changed")
    if not re.fullmatch(r"[a-z0-9_]+", value):
        raise ApiError(400, "bad_value", "unsupported property value")
    # YAML can infer types from plain ranks and some custom status IDs.
    quote = node.style or ('"' if key == "order" or (key == "status" and value not in DEFAULT_STATUSES) else None)
    return frontmatter_patch.patch(path, data, {key: value}, kinds={key: "string"}, allow_protected=True,
                                   styles={key: quote})


def promote_bytes(path: str, data: bytes, uid: str, rank: str, status: str = "backlog") -> bytes:
    source, _ = _source(path, data)
    if not _ID.fullmatch(uid) or not mdsource.valid_rank(rank) or not valid_status_id(status):
        raise ApiError(400, "bad_ticket", "invalid ticket identity, rank or status")
    if any(k in source.fields for k in ("id", "type", "status", "order")):
        raise ApiError(409, "property_collision", "existing id/type/status/order properties require explicit repair")
    if source.flow_mapping:
        raise ApiError(409, "unsupported_yaml", "adding ticket properties requires block-style frontmatter")
    endings = re.findall(r"\r\n|\r|\n", source.text)
    newline = endings[0] if endings else "\n"
    status_yaml = status if status in DEFAULT_STATUSES else f'"{status}"'
    fields = newline.join((f'id: "{uid}"', "type: ticket", f"status: {status_yaml}", f'order: "{rank}"', ""))
    if source.yaml_end is not None:
        # An explicit YAML document terminator belongs before the Markdown
        # delimiter. Appending after it would start invalid trailing YAML.
        end = source.yaml_document_end if source.yaml_document_end is not None else source.yaml_end
        at = source.byte_offset(end)
        result = data[:at] + fields.encode() + data[at:]
    else:
        at = 3 if data.startswith(b"\xef\xbb\xbf") else 0
        result = data[:at] + f"---{newline}{fields}---{newline}".encode() + data[at:]
    note = mdsource.parse_note(path, result)
    if note.diagnostics or (note.ticket_id, note.status, note.order) != (uid, status, rank):
        raise ApiError(409, "invalid_metadata", "ticket promotion could not preserve valid metadata; nothing was changed")
    return result


def between(lower: str | None = None, upper: str | None = None) -> str:
    if any(rank is not None and not mdsource.valid_rank(rank) for rank in (lower, upper)):
        raise ApiError(409, "invalid_order", "invalid destination rank")
    left, right = int(lower, 16) if lower else 0, int(upper, 16) if upper else MAX_RANK
    if right - left <= 1:
        raise ApiError(409, "rank_exhausted", "destination ranks need rebalancing before this move")
    return f"{(left + right) // 2:032x}"


class CompanionWriter:
    def __init__(self, registry: Registry, index: companion.CompanionIndex):
        self.registry, self.index = registry, index
        self.lock = threading.RLock()
        self.journal_dir = registry.data_dir / "ticket-maintenance"
        self._metadata_cache: OrderedDict[tuple[str, str], tuple[int, mdsource.Note]] = OrderedDict()
        self._metadata_cache_limit = 4096

    def _require(self, ws: Workspace) -> Workspace:
        ws = self.registry.get(ws.id)
        self.index.require_writes(ws)
        path = self.registry.data_dir / f"migration-{ws.uid}.json"
        if path.exists():
            try:
                pending = json.loads(path.read_text(encoding="utf-8")).get("complete") is not True
            except (OSError, ValueError, AttributeError):
                pending = True
            if pending:
                raise ApiError(409, "migration_pending", "finish verifying the legacy-card migration before editing")
        return ws

    def _snapshot(self) -> list[tuple[Workspace, str, mdsource.Note]]:
        """Check live files, never trust cached IDs or a timestamp-only scan."""
        result = []
        deadline = time.monotonic() + SNAPSHOT_SECONDS

        def check_budget(ws: Workspace) -> None:
            if time.monotonic() > deadline:
                self.index.request(ws, manual=True)
                raise ApiError(409, "index_not_ready", "the companion inventory needs more indexing time; refresh after its background scan finishes",
                               workspaceId=ws.id)

        with self.index._conn() as conn:
            for ws in self.registry.list():
                if not ws.companion:
                    continue
                scan = companion._Scan(False)
                try:
                    for path, st, data in self.index._walk(ws, scan):
                        check_budget(ws)
                        scan.notes += 1
                        if st is None or data is None:
                            raise ApiError(409, "incomplete_scan", "a companion note could not be read; writes are paused")
                        note = self._identity_metadata(conn, ws, path, data)
                        check_budget(ws)
                        if any(d.code in ("too_large", "not_utf8") for d in note.diagnostics):
                            raise ApiError(409, "incomplete_scan", "a companion note could not be inspected; writes are paused")
                        result.append((ws, path, note))
                except ApiError as err:
                    # A folder whose root is gone has no live files, so it cannot
                    # hold a colliding ID. It must not block writes elsewhere.
                    if err.code != "root_missing":
                        raise
                    continue
                if not scan.complete:
                    raise ApiError(409, "incomplete_scan", "a companion scan is incomplete; writes are paused")
        return Snapshot(result)

    def _identity_metadata(self, conn, ws: Workspace, path: str, data: bytes) -> mdsource.Note:
        current_hash = digest(data)
        key = (ws.uid, path)
        cached = self._metadata_cache.get(key)
        if cached is not None and cached[0] == companion.INDEX_VERSION and cached[1].hash == current_hash:
            note = cached[1]
            self._metadata_cache.move_to_end(key)
        else:
            # The background index already parsed unchanged files. Its row is
            # useful only after comparing it to the freshly read live hash;
            # retained rows and timestamp-only matches never authorize reuse.
            row = conn.execute(
                "SELECT n.ticket, n.ticket_id, n.status, n.sort_key, n.diagnostics"
                " FROM companion_notes n JOIN companion_index i"
                " ON i.workspace_uid = n.workspace_uid AND i.generation = n.generation"
                " WHERE n.workspace_uid = ? AND n.path = ? AND n.hash = ?"
                " AND n.retained = 0 AND i.version = ?",
                (ws.uid, path, current_hash, companion.INDEX_VERSION),
            ).fetchone()
            if row is None:
                note = mdsource.parse_metadata(data)
            else:
                note = mdsource.Note(
                    hash=current_hash, size=len(data), title="", ticket=bool(row["ticket"]),
                    ticket_id=row["ticket_id"], status=row["status"], order=row["sort_key"],
                    diagnostics=[mdsource.Diagnostic(d["code"], d["message"]) for d in json.loads(row["diagnostics"])],
                )
            self._metadata_cache[key] = (companion.INDEX_VERSION, note)
            self._metadata_cache.move_to_end(key)
            while len(self._metadata_cache) > self._metadata_cache_limit:
                self._metadata_cache.popitem(last=False)
        return replace(note, diagnostics=list(note.diagnostics))

    def snapshot(self) -> list[tuple[Workspace, str, mdsource.Note]]:
        """Live, bounded cross-workspace identity inventory (caller holds ``lock``)."""
        return self._snapshot()

    @staticmethod
    def _unique(snapshot, ws: Workspace, path: str, note: mdsource.Note) -> None:
        if note.ticket_id and snapshot.identities[note.ticket_id] != 1:
            raise ApiError(409, "duplicate_id", "this ticket ID is used by more than one note")

    def _journal_path(self, ws: Workspace, status: str):
        return self.journal_dir / f"{ws.uid}-{status}.json"

    def _not_maintaining(self, ws: Workspace, status: str) -> None:
        if self._journal_path(ws, status).exists():
            raise ApiError(409, "maintenance_pending", "resume this column rebalance before moving tickets")

    def maintenance(self, ws: Workspace) -> list[str]:
        return [s for s in ws.statuses if self._journal_path(ws, s).exists()]

    def set_columns(self, ws_id: int, body: dict) -> Workspace:
        columns = validate_columns(body.get("columns"))
        with self.lock:
            ws = self.registry.get(ws_id)
            if set(self.maintenance(ws)) - {column.id for column in columns}:
                raise ApiError(409, "maintenance_pending", "finish the pending rebalance before removing that column")
            return self.registry.set_columns(ws_id, columns, body.get("columnsVersion"))

    def _scope_check(self, ws: Workspace, validate=None):
        def validate_scope() -> None:
            current = self._require(ws)
            if current.uid != ws.uid:
                raise ApiError(409, "workspace_changed", "the workspace registration changed; reopen it before writing")
            if validate is not None:
                validate()

        return validate_scope

    def _record(self, ws: Workspace, path: str, data: bytes | None, prev_hash: str | None, source: str,
                *, summary: str | None = None) -> None:
        """Keep the version just written in note history. Never fails the write (history.py)."""
        history = self.index.history
        if history is not None and ws.keep_history:
            history.record(ws.uid, path, data, prev_hash, source, summary=summary)

    def _write_source(self, ws: Workspace, path: str, data: bytes, expected: str | None, *, validate=None,
                      source: str = "quartizo") -> dict:
        validate_scope = self._scope_check(ws, validate)
        # Validate before even creating parent directories, and once more
        # immediately before publishing the staged file.
        validate_scope()
        result = _write(ws, path, data, expected, validate=validate_scope)
        self._record(ws, path, data, expected, source)
        self.index.request_paths(ws, (path,))
        return result

    def delete_note(self, ws: Workspace, path: str, expected: object, *, source: str = "restore") -> dict:
        """Hash-checked delete: fd-relative, no symlink followed, rechecked right before unlinking."""
        with self.lock:
            expected = _expected_hash(expected)
            validate_scope = self._scope_check(ws)
            validate_scope()
            with _parent(ws, path) as (parent, name):
                current, st = _read(parent, name)
                _check_hash(current, expected)
                if not st.st_mode & stat.S_IWUSR:
                    raise ApiError(403, "read_only", "the note is read-only on disk")
                validate_scope()
                _check_hash(_read(parent, name)[0], expected)
                self._keep_before_delete(ws, path, current)
                os.unlink(name, dir_fd=parent)  # removes the entry itself, never a link target
                _fsync(parent)
            self._record(ws, path, None, expected, source)
            self.index.request_paths(ws, (path,))
            return {"path": path, "hash": None, "restorable": self._restorable(ws, path, expected)}

    def _keep_before_delete(self, ws: Workspace, path: str, data: bytes) -> None:
        """Store the bytes about to be deleted, so Undo works even if the watcher never saw them."""
        history = self.index.history
        if history is None or not ws.keep_history:
            return
        try:
            history.record_many(ws.uid, [note_history.item(path, data, None)], "disk", baseline_if_new=True)
        except Exception:  # noqa: BLE001 - history never blocks a write
            pass

    def _restorable(self, ws: Workspace, path: str, content_hash: str) -> bool:
        history = self.index.history
        if history is None or not ws.keep_history:
            return False
        try:
            history.content(ws.uid, path, content_hash)
        except Exception:  # noqa: BLE001 - too large to keep, pruned, or history unavailable
            return False
        return True

    def restore(self, ws: Workspace, body: dict) -> dict:
        """Put a recorded version back (History restore and Chat undo).

        ``hash`` is the version to restore (null deletes the note);
        ``expectedHash`` is what the caller saw on disk (null: nothing may
        exist there). A mismatch is 409 ``conflict``, like a save.
        """
        path, target, expected = body.get("path"), body.get("hash"), body.get("expectedHash")
        _path(path)
        if target is None and expected is None:
            raise ApiError(400, "bad_restore", "hash and expectedHash cannot both be null")
        history = self.index.history
        if history is None:
            raise ApiError(503, "history_unavailable", "note history is not available")
        with self.lock:
            ws = self.registry.get(ws.id)
            try:
                if target is None:
                    deleted = self.delete_note(ws, path, expected)
                    return {"path": deleted["path"], "hash": None, "restored": True}
                data = history.content(ws.uid, path, target)
                if expected is None:
                    try:
                        result = self._write_source(ws, path, data, None, source="restore")
                    except ApiError as err:
                        if err.code != "exists":
                            raise
                        try:
                            current = digest(read_note(ws, path))
                        except ApiError:
                            current = None
                        raise ApiError(409, "conflict", "a note now exists at this path", currentHash=current) from None
                else:
                    result = self._write_source(ws, path, data, _expected_hash(expected), source="restore")
            except ApiError as err:
                if err.status == 404 and err.code == "not_found":
                    raise ApiError(409, "conflict", "the note was removed or moved", currentHash=None) from None
                raise
            return {"path": path, "hash": result["hash"], "restored": True}

    def _finish(self, ws: Workspace, path: str, data: bytes, expected: str | None, *, validate=None) -> dict:
        result = self._write_source(ws, path, data, expected, validate=validate)
        note = mdsource.parse_note(path, data)
        result.update(id=note.ticket_id, status=note.status, order=note.order)
        return result

    def create_note(self, ws: Workspace, body: dict) -> dict:
        with self.lock:
            path = body.get("path")
            _path(path)
            data = _note_data(body.get("content", ""))
            plain = body.get("plain", False)
            if not isinstance(plain, bool):
                raise ApiError(400, "bad_content", "plain must be true or false")
            if plain and mdsource.parse_metadata(data).ticket:
                # Notes' "Save as new note": the copy of a ticket is a plain note. The same
                # YAML reading as Demote decides what a ticket is, quoted keys included.
                data = frontmatter_patch.patch(path, data, unset=list(TICKET_FIELDS), allow_protected=True)
            # A copy of a ticket must not reuse its ID.
            ticket_id = mdsource.parse_metadata(data).ticket_id
            if ticket_id and self._snapshot().identities[ticket_id]:
                raise ApiError(409, "duplicate_id", "this ticket ID is already used by another note")
            return self._write_source(ws, path, data, None)

    def save_note(self, ws: Workspace, body: dict) -> dict:
        with self.lock:
            expected = _expected_hash(body.get("expectedHash"))
            try:
                return self._write_source(ws, body.get("path"), _note_data(body.get("content")), expected)
            except ApiError as err:
                if err.status == 404 and err.code == "not_found":
                    raise ApiError(409, "conflict", "the note was removed or moved") from None
                raise

    # ------------------------------------------------------------------
    # Frontmatter properties (frontmatter_patch.py)
    # ------------------------------------------------------------------

    def properties(self, ws: Workspace, path: object) -> dict:
        """The note's frontmatter properties; an unreadable block gives none and an ``error``."""
        self.index._require(ws)
        data = read_note(ws, path)
        result: dict = {"path": path, "hash": digest(data)}
        try:
            result["properties"] = frontmatter_patch.read_properties(path, data)
        except ApiError as err:
            result.update(properties=[], error={"code": err.code, "message": err.message})
        return result

    def patch_properties(self, ws: Workspace, body: dict) -> dict:
        """Set and remove simple properties in place, hash-checked like a save.

        A ticket's id/type/order/status are refused (the board moves status).
        A change that would turn a note into a ticket or back is refused too:
        that is Promote/Demote, which keep IDs unique.
        """
        path, changes, removed, kinds = body.get("path"), body.get("set", {}), body.get("unset", []), body.get("kinds")
        if not isinstance(changes, dict) or not isinstance(removed, list) or not isinstance(kinds, (dict, type(None))):
            raise ApiError(400, "bad_property", "set must be an object, unset a list and kinds an object")
        with self.lock:
            expected = _expected_hash(body.get("expectedHash"))
            try:
                data = read_note(ws, path)
            except ApiError as err:
                if err.status == 404 and err.code == "not_found":
                    raise ApiError(409, "conflict", "the note was removed or moved", currentHash=None) from None
                raise
            _check_hash(data, expected)
            result = frontmatter_patch.patch(path, data, changes, removed, kinds=kinds)
            before, after = mdsource.parse_metadata(data), mdsource.parse_metadata(result)
            if (before.ticket, before.ticket_id) != (after.ticket, after.ticket_id):
                raise ApiError(409, "protected_property", "use Promote or Demote to make a note a ticket or not")
            try:
                saved = self._write_source(ws, path, result, expected)
            except ApiError as err:
                if err.status == 404 and err.code == "not_found":
                    raise ApiError(409, "conflict", "the note was removed or moved", currentHash=None) from None
                raise
            return {**saved, "properties": frontmatter_patch.read_properties(path, result)}

    # ------------------------------------------------------------------
    # Lint (note_lint.py)
    # ------------------------------------------------------------------

    def lint(self, ws: Workspace, path: object) -> dict:
        """The note_lint findings for one note, with links resolved against the index catalog.

        The catalog (paths, titles, ticket IDs) comes from the derived index
        rather than a fresh walk of the folder, so a check costs one file read.
        The note itself is read live and its fresh title replaces the indexed one.
        """
        self.index._require(ws)
        _path(path)
        data = read_note(ws, path)
        note = mdsource.parse_note(path, data)
        catalog = [row for row in self.index.note_catalog(ws) if row["path"] != path]
        links = note_links.LinkIndex([*((r["path"], r["title"]) for r in catalog), (path, note.title)])
        findings = note_lint.lint_note(path, data, note, links, list(ws.statuses))
        others = sorted(r["path"] for r in catalog if note.ticket_id and r["ticketId"] == note.ticket_id)
        if others:
            lines = note_lint.Lines(data.decode("utf-8", "replace"))
            findings.append(note_lint.Finding(path, note_lint.frontmatter_line(lines, "id"), 1, "duplicate-id",
                                              note_lint.ERROR,
                                              f"ticket id {note.ticket_id} is also used by {', '.join(others)}"))
        findings.sort()
        return {"path": path, "findings": [f.to_json() for f in findings], "hasErrors": note_lint.has_errors(findings)}

    # ------------------------------------------------------------------
    # Move or rename a note, updating wikilinks (note_links.py)
    # ------------------------------------------------------------------

    def _move_paths(self, body: dict) -> tuple[str, str]:
        old, new = body.get("path"), body.get("newPath")
        for value in (old, new):
            _path(value)
        if old == new:
            raise ApiError(400, "same_path", "the new path is the note's current path")
        return old, new

    def _plan_links(self, ws: Workspace, old: str, new: str, data: bytes) -> tuple[dict, dict, list]:
        """Plan the link edits for moving *old* to *new*, reading only the notes that could change.

        Returns ``(plan, hashes, skipped)``: the edits per post-move path, the
        hash each of those notes had when it was read, and the notes that
        could not be read (``{path, reason}``). A note is read when the index
        says one of its links names the moved note's old path, title or stem,
        or its new title or stem (a name the move could make ambiguous), or
        when its indexed link list is full and might be missing one.
        """
        old_note, new_title = mdsource.parse_note(old, data), mdsource.parse_note(new, data).title
        catalog = {row["path"]: row for row in self.index.note_catalog(ws) if row["path"] != new}
        titles = {path: row["title"] for path, row in catalog.items()}
        titles[old] = old_note.title
        full, title, stem = note_links.note_keys(old, old_note.title)
        _, title_after, stem_after = note_links.note_keys(new, new_title)
        needles = {f"path:{full}", *(f"name:{name}" for name in (title, stem, title_after, stem_after) if name)}
        texts: dict[str, str] = {}
        hashes: dict[str, str] = {old: digest(data)}
        skipped: list[dict] = []
        try:
            texts[old] = data.decode("utf-8")
        except UnicodeDecodeError:
            skipped.append({"path": old, "reason": "not_utf8"})
        for path, row in catalog.items():
            if path == old or not (needles.intersection(row["links"]) or len(row["links"]) >= mdsource._MAX_LINKS_PER_NOTE):
                continue
            try:
                content = read_note(ws, path)
            except ApiError as err:
                if err.status != 404:
                    skipped.append({"path": path, "reason": "unreadable"})
                continue
            try:
                texts[path] = content.decode("utf-8")
            except UnicodeDecodeError:
                skipped.append({"path": path, "reason": "not_utf8"})
                continue
            hashes[path] = digest(content)
        try:
            plan = note_links.plan_link_rewrites(((p, t, texts.get(p, "")) for p, t in titles.items()), old, new,
                                                 new_title)
        except ValueError:
            raise ApiError(400, "unlinkable_path", "links can't point to this path; move without updating links") from None
        after = {(new if path == old else path): h for path, h in hashes.items()}
        return plan, after, skipped

    def move_preview(self, ws: Workspace, query: dict) -> dict:
        """What ``move_note`` with ``updateLinks`` would change: ``{links, notes, skipped}`` (current paths)."""
        self.index._require(ws)
        old, new = self._move_paths(query)
        data = read_note(ws, old)
        if _exists(ws, new):
            raise ApiError(409, "exists", "a note already exists at this path")
        plan, _, skipped = self._plan_links(ws, old, new, data)
        return {"links": sum(len(edits) for edits in plan.values()),
                "notes": sorted(old if path == new else path for path in plan), "skipped": skipped}

    def move_note(self, ws: Workspace, body: dict) -> dict:
        """Rename or move a note without clobbering, then rewrite the wikilinks that pointed to it.

        The note is hard-linked at the new path (no-clobber, no symlink
        followed) and only then unlinked at the old one, so its bytes, mode
        and timestamps stay as they were. Each linking note is patched only if
        it still has the hash it had when the edits were planned; otherwise it
        is reported in ``skipped``. Every write is recorded in note history.
        """
        old, new = self._move_paths(body)
        update_links = body.get("updateLinks", False)
        if not isinstance(update_links, bool):
            raise ApiError(400, "bad_update_links", "updateLinks must be true or false")
        with self.lock:
            expected = _expected_hash(body.get("expectedHash"))
            ws = self._require(ws)
            validate_scope = self._scope_check(ws)
            try:
                data = read_note(ws, old)
            except ApiError as err:
                if err.status == 404 and err.code == "not_found":
                    raise ApiError(409, "conflict", "the note was removed or moved", currentHash=None) from None
                raise
            _check_hash(data, expected)
            plan, hashes, skipped = self._plan_links(ws, old, new, data) if update_links else ({}, {}, [])
            self._publish_move(ws, old, new, expected, validate_scope)
            if self.index.history is not None and ws.keep_history:
                # A note history never saw gets its last content as a hidden
                # baseline first, so the deletion below has a "before".
                self.index.history.record_many(ws.uid, [note_history.item(old, data, None)], "disk",
                                               baseline_if_new=True)
            self._record(ws, old, None, expected, "quartizo", summary=f"Moved to {new}")
            self._record(ws, new, data, None, "quartizo", summary=f"Moved from {old}")
            self.index.request_paths(ws, (old, new))
            result = {"path": new, "hash": expected, "updated": [], "skipped": skipped, "failed": []}
            for path in sorted(plan):
                try:
                    current = read_note(ws, path)
                    if digest(current) != hashes[path]:
                        result["skipped"].append({"path": path, "reason": "changed"})
                        continue
                    text = note_links.apply_edits(current.decode("utf-8"), plan[path])
                    saved = self._write_source(ws, path, text.encode("utf-8"), hashes[path])
                except ApiError as err:
                    if err.code in ("conflict", "not_found"):
                        result["skipped"].append({"path": path, "reason": "changed"})
                    else:
                        result["failed"].append({"path": path, "error": err.code})
                    continue
                except (ValueError, UnicodeError):
                    result["failed"].append({"path": path, "error": "bad_edit"})
                    continue
                result["updated"].append(path)
                if path == new:
                    result["hash"] = saved["hash"]
            return result

    def _publish_move(self, ws: Workspace, old: str, new: str, expected: str, validate_scope) -> None:
        """Link *new* to *old*'s file (never replacing anything), recheck it, then unlink *old*."""
        validate_scope()
        with _parent(ws, old) as (src, src_name), _parent(ws, new, create=True) as (dst, dst_name):
            current, st = _read(src, src_name)
            _check_hash(current, expected)
            if not st.st_mode & stat.S_IWUSR:
                raise ApiError(403, "read_only", "the note is read-only on disk")
            validate_scope()
            linked = True
            try:
                os.link(src_name, dst_name, src_dir_fd=src, dst_dir_fd=dst, follow_symlinks=False)
            except FileExistsError:
                raise ApiError(409, "exists", "a note already exists at this path") from None
            except OSError as err:
                if err.errno not in _NO_LINK_ERRNOS:
                    raise
                # No hard links here (another filesystem, FAT, protected_hardlinks):
                # publish a copy without clobbering instead.
                _create_exclusive(dst, dst_name, current, stat.S_IMODE(st.st_mode) & 0o777)
                linked = False
            try:
                dst_data, dst_st = _read(dst, dst_name)
                _check_hash(dst_data, expected)
                _check_hash(_read(src, src_name)[0], expected)
                _remove_moved_source(src, src_name, expected, dst_st if linked else None)
            except BaseException:
                os.unlink(dst_name, dir_fd=dst)  # ours: created just above, nothing else is there
                raise
            _fsync(dst)
            _fsync(src)

    def create(self, ws: Workspace, body: dict) -> dict:
        with self.lock:
            ws = self._require(ws)
            path = body.get("path")
            _path(path)
            title, description = body.get("title"), body.get("body", "")
            status = body.get("status", ws.columns[0].id)
            if not isinstance(title, str) or not title.strip() or len(title) > 200 or any(ord(c) < 32 for c in title):
                raise ApiError(400, "bad_title", "title must be a nonempty single line of at most 200 characters")
            if not isinstance(description, str) or status not in ws.statuses:
                raise ApiError(400, "bad_ticket", "invalid description or status")
            self._not_maintaining(ws, status)
            snapshot = self._snapshot()
            rank = self._append_rank(snapshot, ws, status)
            try:
                data = f"# {title.strip()}\n\n{description}".encode()
            except UnicodeEncodeError:
                raise ApiError(400, "bad_content", "ticket content must be valid Unicode") from None
            data = promote_bytes(path, data, str(uuid.uuid4()), rank, status)
            return self._finish(ws, path, data, None)

    def _append_rank(self, snapshot, ws: Workspace, status: str) -> str:
        column = [(p, n) for w, p, n in snapshot if w.uid == ws.uid and n.ticket and n.status == status]
        for path, note in column:
            if note.diagnostics:
                raise ApiError(409, "invalid_metadata", "repair destination column metadata before adding a ticket")
            self._unique(snapshot, ws, path, note)
        return between(max(n.order for _, n in column) if column else None)

    def promote(self, ws: Workspace, body: dict) -> dict:
        with self.lock:
            ws = self._require(ws)
            path = body.get("path")
            data = read_note(ws, path)
            _check_hash(data, body.get("expectedHash"))
            status = body.get("status", ws.columns[0].id)
            if status not in ws.statuses:
                raise ApiError(400, "bad_status", "this status has no column in the workspace")
            self._not_maintaining(ws, status)
            snapshot = self._snapshot()
            uid = str(uuid.uuid4())
            result = promote_bytes(path, data, uid, self._append_rank(snapshot, ws, status), status)
            return self._finish(ws, path, result, digest(data))

    def demote(self, ws: Workspace, body: dict) -> dict:
        """Remove only ticket properties, keeping the note and body intact."""
        with self.lock:
            ws = self._require(ws)
            path = body.get("path")
            data = read_note(ws, path)
            _check_hash(data, body.get("expectedHash"))
            source, note = _source(path, data, body.get("expectedHash"))
            if not note.ticket:
                raise ApiError(409, "not_ticket", "note is not a ticket")
            self._not_maintaining(ws, note.status)
            self._unique(self._snapshot(), ws, path, note)
            if source.flow_mapping:
                raise ApiError(409, "unsupported_yaml", "removing ticket properties requires block frontmatter")
            spans = []
            for key, node in source.fields.items():
                if key not in ("id", "type", "status", "order"):
                    continue
                line = source.position(source.yaml_start + node.start_mark.index)[0]
                end_line = source.position(source.yaml_start + node.end_mark.index)[0]
                if line != end_line or not re.match(rf"{key}[ \t]*:", source.lines[line]):
                    raise ApiError(409, "unsupported_scalar", "ticket properties must occupy their own lines")
                spans.append((source.byte_starts[line], source.byte_starts[line + 1]))
            for start, end in sorted(spans, reverse=True):
                data = data[:start] + data[end:]
            return self._finish(ws, path, data, body["expectedHash"])

    def move(self, ws: Workspace, body: dict) -> dict:
        with self.lock:
            ws = self._require(ws)
            path, status = body.get("path"), body.get("status")
            if status not in ws.statuses:
                raise ApiError(400, "bad_status", "unsupported status")
            data = read_note(ws, path)
            _check_hash(data, body.get("expectedHash"))
            _, note = _source(path, data, body.get("expectedHash"))
            if not note.ticket:
                raise ApiError(409, "not_ticket", "note is not a ticket")
            self._not_maintaining(ws, status)
            self._not_maintaining(ws, note.status)
            snapshot = self._snapshot()
            self._unique(snapshot, ws, path, note)
            column = sorted(
                [
                    (p, n)
                    for w, p, n in snapshot
                    if w.uid == ws.uid and p != path and n.ticket and n.status == status
                ],
                key=lambda item: (item[1].order or "", item[1].ticket_id or "", item[0]),
            )
            if any(n.diagnostics for _, n in column):
                raise ApiError(409, "invalid_metadata", "repair destination column ticket metadata before moving")
            lower, upper = body.get("before"), body.get("after")
            if lower is None and upper is None:
                rank = between(column[-1][1].order if column else None)
            else:
                positions = []
                for ref, fallback in ((lower, -1), (upper, len(column))):
                    if ref is None:
                        positions.append(fallback)
                        continue
                    if not isinstance(ref, dict):
                        raise ApiError(400, "bad_neighbor", "destination neighbor must contain path and hash")
                    at = next((i for i, (p, _) in enumerate(column) if p == ref.get("path")), None)
                    if at is None or column[at][1].hash != ref.get("hash"):
                        raise ApiError(409, "conflict", "destination neighbor changed; refresh before moving")
                    self._unique(snapshot, ws, column[at][0], column[at][1])
                    positions.append(at)
                if positions[1] != positions[0] + 1:
                    raise ApiError(409, "conflict", "destination neighbors are no longer adjacent")
                rank = between(
                    column[positions[0]][1].order if positions[0] >= 0 else None,
                    column[positions[1]][1].order if positions[1] < len(column) else None,
                )
            references = [(p, n.hash) for p, n in column]

            def check_neighbors():
                for neighbor_path, neighbor_hash in references:
                    _check_hash(read_note(ws, neighbor_path), neighbor_hash)

            changed = patch_scalar(path, data, "status", status)
            changed = patch_scalar(path, changed, "order", rank)
            return self._finish(ws, path, changed, digest(data), validate=check_neighbors)

    def toggle(self, ws: Workspace, body: dict) -> dict:
        with self.lock:
            ws = self._require(ws)
            path = body.get("path")
            data = read_note(ws, path)
            _check_hash(data, body.get("expectedHash"))
            _, note = _source(path, data, body.get("expectedHash"))
            checked = body.get("checked")
            if not isinstance(checked, bool):
                raise ApiError(400, "bad_checked", "checked must be a boolean")
            coords = tuple(body.get(k) for k in ("markerStart", "line", "column"))
            if any(not isinstance(v, int) or isinstance(v, bool) for v in coords):
                raise ApiError(400, "bad_location", "checkbox byte offset, line and column are required")
            todo = next((t for t in note.todos if (t.marker_start, t.line, t.column) == coords), None)
            if todo is None:
                raise ApiError(409, "stale_location", "this source no longer identifies a checkbox")
            if note.ticket:
                self._not_maintaining(ws, note.status)
                snapshot = self._snapshot()
                self._unique(snapshot, ws, path, note)
            if todo.checked == checked:
                return {"path": path, "hash": digest(data)}
            at = todo.marker_start + 1
            changed = data[:at] + (b"x" if checked else b" ") + data[at + 1 :]
            return self._finish(ws, path, changed, digest(data))

    def _save_journal(self, path, journal: dict) -> None:
        self.journal_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
        temporary = path.with_suffix(".tmp")
        with temporary.open("w", encoding="utf-8") as stream:
            json.dump(journal, stream)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temporary, path)
        fd = os.open(self.journal_dir, os.O_RDONLY | os.O_DIRECTORY)
        try:
            _fsync(fd)
        finally:
            os.close(fd)

    def rebalance(self, ws: Workspace, body: dict) -> dict:
        """Resume one durable column plan; never roll back an intervening user edit."""
        with self.lock:
            ws = self._require(ws)
            status = body.get("status")
            if status not in ws.statuses:
                raise ApiError(400, "bad_status", "unsupported status")
            if not isinstance(body.get("reconcile", False), bool):
                raise ApiError(400, "bad_reconcile", "reconcile must be true or false")
            path = self._journal_path(ws, status)
            snapshot = self._snapshot()
            if path.exists():
                journal = json.loads(path.read_text(encoding="utf-8"))
            else:
                column = sorted(
                    [(p, n) for w, p, n in snapshot if w.uid == ws.uid and n.ticket and n.status == status],
                    key=lambda item: (item[1].order or "", item[1].ticket_id or "", item[0]),
                )
                steps = []
                for i, (p, note) in enumerate(column):
                    data = read_note(ws, p)
                    _check_hash(data, note.hash)
                    _source(p, data)
                    self._unique(snapshot, ws, p, note)
                    rank = f"{(MAX_RANK // (len(column) + 1)) * (i + 1):032x}"
                    result = patch_scalar(p, data, "order", rank)
                    steps.append(
                        {
                            "path": p,
                            "before": digest(data),
                            "after": digest(result),
                            "rank": rank,
                            "id": note.ticket_id,
                            "done": False,
                        }
                    )
                journal = {"workspace": ws.uid, "status": status, "steps": steps}
                self._save_journal(path, journal)
            # Filenames can change while the process is down; the journal's
            # stable identity is the recovery reference. Resolve all steps
            # before continuing so an ambiguous/missing ticket cannot cause
            # another partial pass at stale paths.
            current_paths = {
                note.ticket_id: (current_path, note)
                for owner, current_path, note in snapshot
                if owner.uid == ws.uid and note.ticket_id
            }
            renamed = False
            for step in journal["steps"]:
                if snapshot.identities[step["id"]] > 1:
                    raise ApiError(409, "duplicate_id", "a maintenance ticket ID is used by more than one note")
                target = current_paths.get(step["id"])
                if target is None:
                    raise ApiError(409, "maintenance_ticket_missing", "a maintenance ticket is missing; restore its identity before resuming")
                current_path, note = target
                if note.status != status:
                    raise ApiError(409, "conflict", "ticket changed column during maintenance; repair before resuming")
                if step["path"] != current_path:
                    step["path"] = current_path
                    renamed = True
            if renamed:
                self._save_journal(path, journal)
            for step in journal["steps"]:
                data = read_note(ws, step["path"])
                current = digest(data)
                _, note = _source(step["path"], data)
                self._unique(snapshot, ws, step["path"], note)
                if note.ticket_id != step["id"] or note.status != status:
                    raise ApiError(409, "conflict", "ticket changed during maintenance; repair before resuming")
                if current != step["after"]:
                    if current != step["before"]:
                        if body.get("reconcile") is not True:
                            raise ApiError(409, "conflict", "external edit stopped rebalance; file was not overwritten")
                        # The owner explicitly chose to keep the latest note
                        # contents. Rebase only this scalar patch, retaining
                        # the journal's intended identity and column order.
                        step["before"] = current
                        step["after"] = digest(patch_scalar(step["path"], data, "order", step["rank"]))
                        self._save_journal(path, journal)
                    changed = patch_scalar(step["path"], data, "order", step["rank"])
                    _write(ws, step["path"], changed, current)
                    self._record(ws, step["path"], changed, current, "quartizo")
                step["done"] = True
                self._save_journal(path, journal)
            for step in journal["steps"]:
                _check_hash(read_note(ws, step["path"]), step["after"])
            path.unlink()
            fd = os.open(self.journal_dir, os.O_RDONLY | os.O_DIRECTORY)
            try:
                _fsync(fd)
            finally:
                os.close(fd)
            self.index.request(ws, manual=True)
            return {"ok": True, "status": status, "updated": len(journal["steps"])}
