"""Quartizo backend: a tiny stdlib HTTP server behind the KiroCrew gateway proxy.

The gateway spawns this file (app.json ``backend.entryPoint``) with ``PORT`` and,
when the app has a secret, ``KIROCREW_PROXY_SECRET`` in the environment. It
forwards ``/apps/quartizo/api/<path>`` here as ``/api/<path>`` and signs every
request. Signature format, read at kirodotdev/KiroCrew@f62ab4fd and rechecked
unchanged against the installed kirocrew 0.10.0rc4
(``src/kiro_crew/apps/proxy_auth.py`` and ``apps/routes.py::handle_app_api_proxy``):

    X-KiroCrew-Proxy: <unix-seconds>:<hex hmac_sha256(secret, "<ts>:<METHOD>:<target>:<hex sha256(body)>")>

``<target>`` is the raw request-target this server receives (``self.path``,
query included). With ``backend.signedPrincipal: true`` the gateway also sends

    X-KiroCrew-Principal: <base64url canonical JSON claim>.<hex hmac_sha256(secret, lines)>

where ``lines`` = "\\n".join(["kirocrew-proxy-principal-v1", issuedAt, METHOD,
target, sha256(body), encoded_claim]).

Only ``GET /health`` is unsigned (the gateway probes it directly). Every other
request must carry both valid headers, or it is refused before routing, and
every route is dashboard-owner only (``owner-session`` principal).

The index reads registered folders. Owner actions write note text, ticket
properties and checkboxes through companion_write.py.

Workspace registry state lives in ``<KIROCREW_HOME>/apps/<KIROCREW_APP_NAME>/data``
(the gateway injects both; ``manager.py::app_data_dir`` in 0.10.0rc4).
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import socketserver
import sqlite3
import sys
import threading
import time
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

# The gateway runs this file with `python -I`, which leaves the script's own
# directory off sys.path; put it back (first) so the sibling modules load.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import companion  # noqa: E402
import companion_write  # noqa: E402
import history  # noqa: E402
import host_compat  # noqa: E402
import legacy_migration  # noqa: E402
import preferences  # noqa: E402
from mdsource import MAX_FILE_BYTES  # noqa: E402
from workspace import ApiError, Registry, os_error, root_missing, validate_relpath  # noqa: E402

import skills  # noqa: E402

APP_NAME = "quartizo"
APP_VERSION = "0.12.0"
SECRET_ENV = "KIROCREW_PROXY_SECRET"
PROXY_HEADER = "X-KiroCrew-Proxy"
PRINCIPAL_HEADER = "X-KiroCrew-Principal"
MAX_SKEW_SECONDS = 60
MAX_BODY_BYTES = 64 << 10
# A single UTF-8 byte can expand to a six-byte JSON escape. Reserve the
# ordinary request budget for the path, hash and JSON envelope.
MAX_NOTE_BODY_BYTES = 6 * MAX_FILE_BYTES + MAX_BODY_BYTES
MAX_IN_FLIGHT = 16
MAX_PRINCIPAL_HEADER_BYTES = 4096

_NOTE_BODY_PATHS = {
    "POST": re.compile(r"/api/workspaces/[0-9]{1,12}/notes"),
    "PUT": re.compile(r"/api/workspaces/[0-9]{1,12}/source"),
}
# A skill's instructions are at most 20,000 characters; six-byte escapes plus its other fields fit.
MAX_SKILL_BODY_BYTES = 256 << 10
_SKILL_BODY_PATHS = re.compile(r"/api/skills(?:/save)?")
_TS_RE = re.compile(r"[0-9]{1,12}")
_TURN_ID_RE = re.compile(r"[0-9a-f]{32}")
_HEX64_RE = re.compile(r"[0-9a-f]{64}")
_REQUEST_ID_RE = re.compile(r"[0-9a-f]{32}")
_PRINCIPAL_KINDS = frozenset({"owner-session", "app-token", "agent-tool", "none"})
_PRINCIPAL_KEYS = frozenset({"version", "kind", "ownerId", "issuedAt", "requestId"})
_PRINCIPAL_DOMAIN = "kirocrew-proxy-principal-v1"


def _sha256_hex(body: bytes) -> str:
    return hashlib.sha256(body or b"").hexdigest()


def _hmac_hex(secret: str, message: str) -> str:
    return hmac.new(secret.encode("utf-8"), message.encode("utf-8"), hashlib.sha256).hexdigest()


def _same(expected: str, given: str) -> bool:
    # Bytes, not str: compare_digest raises TypeError on non-ASCII str input.
    return hmac.compare_digest(
        expected.encode("utf-8", "surrogatepass"), given.encode("utf-8", "surrogatepass")
    )


def verify_proxy_signature(
    header: str | None, *, method: str, target: str, body: bytes, secret: str, now: float
) -> bool:
    """True iff *header* is a fresh gateway signature over this exact request."""
    if not secret or not header:
        return False
    ts, sep, sig = header.partition(":")
    if not sep or not _TS_RE.fullmatch(ts) or not _HEX64_RE.fullmatch(sig):
        return False
    if abs(now - int(ts)) > MAX_SKEW_SECONDS:
        return False
    expected = _hmac_hex(secret, f"{ts}:{method}:{target}:{_sha256_hex(body)}")
    return _same(expected, sig)


@dataclass(frozen=True)
class Principal:
    kind: str
    owner_id: str
    issued_at: int
    request_id: str


class ReplayCache:
    """Accepted principal request ids, held until their freshness window closes.

    One instance per process. When full it refuses rather than evicting a live
    id (eviction would make that request replayable).
    """

    def __init__(self, max_entries: int = 4096) -> None:
        self._max = max_entries
        self._seen: dict[str, float] = {}
        self._lock = threading.Lock()

    def accept(self, request_id: str, *, expires_at: float, now: float) -> bool:
        with self._lock:
            for key in [k for k, exp in self._seen.items() if exp < now]:
                del self._seen[key]
            if request_id in self._seen or len(self._seen) >= self._max:
                return False
            self._seen[request_id] = expires_at
            return True


def _decode_claim(encoded: str) -> Principal | None:
    try:
        raw = base64.b64decode(encoded + "=" * (-len(encoded) % 4), altchars=b"-_", validate=True)
        claim = json.loads(raw)
    except (ValueError, UnicodeError):
        return None
    if not isinstance(claim, dict) or set(claim) != _PRINCIPAL_KEYS:
        return None
    kind, owner, issued, rid = claim["kind"], claim["ownerId"], claim["issuedAt"], claim["requestId"]
    if claim["version"] != 1 or not isinstance(kind, str) or kind not in _PRINCIPAL_KINDS:
        return None
    if isinstance(issued, bool) or not isinstance(issued, int):
        return None
    if not isinstance(owner, str) or len(owner) > 256 or any(ord(c) < 32 or ord(c) == 127 for c in owner):
        return None
    if (kind == "owner-session") != bool(owner):
        return None
    if not isinstance(rid, str) or not _REQUEST_ID_RE.fullmatch(rid):
        return None
    return Principal(kind=kind, owner_id=owner, issued_at=issued, request_id=rid)


def verify_principal(
    header: str | None,
    *,
    method: str,
    target: str,
    body: bytes,
    secret: str,
    now: float,
    replay_cache: ReplayCache,
) -> Principal | None:
    """Verify and consume one X-KiroCrew-Principal value; None on any failure."""
    if not secret or not header or "." not in header:
        return None
    if len(header.encode("utf-8", "surrogatepass")) > MAX_PRINCIPAL_HEADER_BYTES:
        return None
    encoded, _, sig = header.rpartition(".")
    if not encoded or not _HEX64_RE.fullmatch(sig):
        return None
    claim = _decode_claim(encoded)
    if claim is None:
        return None
    if not now - MAX_SKEW_SECONDS <= claim.issued_at <= now + MAX_SKEW_SECONDS:
        return None
    message = "\n".join(
        (_PRINCIPAL_DOMAIN, str(claim.issued_at), method, target, _sha256_hex(body), encoded)
    )
    if not _same(_hmac_hex(secret, message), sig):
        return None
    # Last, so only an otherwise-valid claim takes a cache slot.
    if not replay_cache.accept(claim.request_id, expires_at=claim.issued_at + MAX_SKEW_SECONDS, now=now):
        return None
    return claim


class Handler(BaseHTTPRequestHandler):
    server_version = "quartizo"
    # Per-socket read timeout: a client that stalls mid-request (slowloris) is
    # dropped instead of holding a thread forever.
    timeout = 10
    sys_version = ""
    protocol_version = "HTTP/1.1"

    # Set on the server instance by make_server().
    @property
    def _secret(self) -> str:
        return self.server.proxy_secret  # type: ignore[attr-defined]

    def do_GET(self) -> None:
        self._dispatch()

    def do_POST(self) -> None:
        self._dispatch()

    def do_PUT(self) -> None:
        self._dispatch()

    def do_PATCH(self) -> None:
        self._dispatch()

    def do_DELETE(self) -> None:
        self._dispatch()

    def _dispatch(self) -> None:
        if self.command == "GET" and self.path == "/health":
            self._json(200, {"status": "ok", "app": APP_NAME})
            return
        body = self._read_body()
        if body is None:
            return
        self._body = body
        if not self._secret:
            # Fail closed: without a secret no request can be authenticated.
            self._json(503, {"error": "proxy secret not configured", "code": "proxy_secret_missing"})
            return
        now = time.time()
        if not verify_proxy_signature(
            self.headers.get(PROXY_HEADER),
            method=self.command, target=self.path, body=body, secret=self._secret, now=now,
        ):
            self._json(401, {"error": "unauthorized", "code": "proxy_auth_failed"})
            return
        principal = verify_principal(
            self.headers.get(PRINCIPAL_HEADER),
            method=self.command, target=self.path, body=body, secret=self._secret, now=now,
            replay_cache=self.server.replay_cache,  # type: ignore[attr-defined]
        )
        if principal is None:
            self._json(401, {"error": "unauthorized", "code": "principal_auth_failed"})
            return
        self._route(principal)

    def _route(self, principal: Principal) -> None:
        # Dashboard-owner only: agents, app tokens and unclassified callers get
        # nothing from any route.
        if principal.kind != "owner-session":
            self._json(403, {"error": "owner session required", "code": "owner_session_required"})
            return
        split = urlsplit(self.path)
        parts = split.path.split("/")[1:]  # ["api", ...]
        try:
            query = parse_qs(split.query, keep_blank_values=True, strict_parsing=False,
                             max_num_fields=20)
        except ValueError:
            self._json(400, {"error": "bad query string", "code": "bad_query"})
            return
        try:
            result = self._handle(principal, parts, query)
        except ApiError as err:
            self._json(err.status, err.body())
            return
        except OSError as err:
            # Anything the file layer did not classify; the message never names a path.
            refusal = os_error(err)
            self._json(refusal.status, refusal.body())
            return
        except sqlite3.OperationalError as err:
            # Typically "database is locked" past the 10 s busy timeout. Never echo SQL.
            busy = "locked" in str(err) or "busy" in str(err)
            self._json(503 if busy else 500, {"error": "database busy" if busy else "database error",
                                              "code": "db_busy" if busy else "db_error"})
            return
        except sqlite3.Error:
            self._json(500, {"error": "database error", "code": "db_error"})
            return
        except Exception as err:  # never echo the message: it may name a path
            sys.stderr.write(f"{APP_NAME}: unexpected {type(err).__name__}\n")
            self._json(500, {"error": "internal error", "code": "internal"})
            return
        if result is None:
            self._json(404, {"error": "not found"})
        else:
            self._json(*result)

    def _handle(self, principal: Principal, parts: list[str], query: dict) -> tuple[int, dict] | None:
        method = self.command
        registry: Registry = self.server.registry  # type: ignore[attr-defined]
        if parts == ["api", "status"] and method == "GET":
            return 200, {
                "app": APP_NAME,
                "version": APP_VERSION,
                "principal": {"kind": principal.kind, "ownerId": principal.owner_id},
                "hostVersion": self.server.host_version,  # type: ignore[attr-defined]
                "writeBlocked": self.server.companion.write_blocked,  # type: ignore[attr-defined]
                "historyErrors": self._history().errors if self._history() is not None else 0,
            }
        if parts == ["api", "preferences"]:
            if method == "GET":
                return 200, {"preferences": preferences.read(registry.db_path, principal.owner_id)}
            if method == "PATCH":
                saved = preferences.update(registry.db_path, principal.owner_id, self._json_body())
                return 200, {"preferences": saved}
            return None
        if parts[:2] == ["api", "skills"]:
            return self._handle_skills(parts[2:], query)
        if parts == ["api", "workspaces", "validate"] and method == "POST":
            registry.validate_root(self._json_body().get("path"))
            return 200, {"valid": True}
        if parts == ["api", "workspaces"]:
            if method == "GET":
                old = registry.old_task_counts()
                return 200, {"workspaces": [{**w.to_json(), "oldTasks": old.get(w.id, 0), "missing": root_missing(w.path)}
                                             for w in registry.list()]}
            if method == "POST":
                body = self._json_body()
                with self.server.writer.lock:  # type: ignore[attr-defined]
                    ws = registry.register(body.get("path"), body.get("name"), body.get("companion", False))
                if ws.companion:
                    self.server.companion.request(ws, manual=True)  # type: ignore[attr-defined]
                return 201, {"workspace": ws.to_json()}
            return None
        if parts[:2] == ["api", "companion"]:
            return self._handle_companion(registry, parts[2:], query)
        if len(parts) >= 3 and parts[:2] == ["api", "workspaces"]:
            ws_id = _parse_id(parts[2])
            if ws_id is None:
                return None
            if len(parts) == 3:
                if method == "GET":
                    return 200, {"workspace": registry.get(ws_id).to_json()}
                if method == "DELETE":
                    # Its index goes with it, and its old database tasks only with ?deleteOldTasks=1
                    # (409 has_old_tasks otherwise). The folder is untouched.
                    with self.server.writer.lock:  # type: ignore[attr-defined]
                        uid = registry.get(ws_id).uid
                        registry.unregister(ws_id, delete_old_tasks=_q(query, "deleteOldTasks") == "1")
                        self.server.companion.cancel(uid)  # type: ignore[attr-defined]
                        self._forget_history(uid)
                        try:
                            preferences.drop_workspace(registry.db_path, uid)
                        except sqlite3.Error as err:
                            # The folder is already removed. A leftover entry is harmless, and
                            # the owner's next conversation change drops it.
                            sys.stderr.write(f"{APP_NAME}: conversation cleanup failed: {type(err).__name__}\n")
                    return 200, {"ok": True}
                return None
            index: companion.CompanionIndex = self.server.companion  # type: ignore[attr-defined]
            if parts[3:] == ["companion"] and method == "PUT":
                enabled = self._json_body().get("enabled")
                with self.server.writer.lock:  # type: ignore[attr-defined]
                    ws = registry.set_companion(ws_id, enabled)
                    if ws.companion:
                        index.request(ws, manual=True)
                    else:
                        index.forget(ws.uid)  # derived rows only; the folder is untouched
                        self._forget_history(ws.uid)
                return 200, {"workspace": ws.to_json(), "index": index.status(ws)}
            if parts[3:] == ["keep-history"] and method == "PUT":
                enabled = self._json_body().get("enabled")
                with self.server.writer.lock:  # type: ignore[attr-defined]
                    ws = registry.set_keep_history(ws_id, enabled)
                    index.history_reset(ws.uid)
                    if not ws.keep_history:
                        # Off means no copies of this folder's notes: drop what was kept.
                        self._forget_history(ws.uid)
                    elif ws.companion:
                        index.request(ws, manual=True)  # baseline the folder again
                return 200, {"workspace": ws.to_json()}
            if parts[3:] == ["board"] and method == "GET":
                return 200, index.board(registry.get(ws_id))
            if parts[3:] == ["columns"] and method == "PUT":
                ws = self.server.writer.set_columns(ws_id, self._json_body())  # type: ignore[attr-defined]
                return 200, {"workspace": ws.to_json()}
            return self._handle_writes(registry, ws_id, parts[3:], query)
        return None

    def _handle_writes(self, registry: Registry, ws_id: int, rest: list[str], query: dict) -> tuple[int, dict] | None:
        writer: companion_write.CompanionWriter = self.server.writer  # type: ignore[attr-defined]
        migration: legacy_migration.LegacyMigration = self.server.migration  # type: ignore[attr-defined]
        ws = registry.get(ws_id)
        if rest == ["backlinks"] and self.command == "GET":
            return 200, writer.index.backlinks(ws, _q(query, "path", None))
        if rest == ["notes"]:
            if self.command == "GET":
                return 200, writer.index.list_notes(ws)
            if self.command == "POST":
                return 201, writer.create_note(ws, self._json_body())
        if rest == ["source"]:
            if self.command == "PUT":
                return 200, writer.save_note(ws, self._json_body())
            if self.command == "GET":
                writer.index._require(ws)
                path = _q(query, "path", None)
                data = companion_write.read_note(ws, path)
                try:
                    content = data.decode("utf-8")
                except UnicodeDecodeError:
                    raise ApiError(415, "not_utf8", "this note is not valid UTF-8") from None
                return 200, {"path": path, "hash": companion_write.digest(data), "content": content}
        if rest == ["properties"]:
            if self.command == "GET":
                return 200, writer.properties(ws, _q(query, "path", None))
            if self.command == "POST":
                return 200, writer.patch_properties(ws, self._json_body())
        if rest == ["lint"] and self.command == "GET":
            return 200, writer.lint(ws, _q(query, "path", None))
        if rest == ["notes", "move-preview"] and self.command == "GET":
            return 200, writer.move_preview(ws, {"path": _q(query, "path", None), "newPath": _q(query, "newPath", None)})
        if rest == ["notes", "move"] and self.command == "POST":
            return 200, writer.move_note(ws, self._json_body())
        if rest == ["notes", "delete"] and self.command == "POST":
            body = self._json_body()
            return 200, writer.delete_note(ws, body.get("path"), body.get("expectedHash"), source="quartizo")
        found = self._handle_history(writer, ws, rest, query)
        if found is not None:
            return found
        if rest == ["legacy-tasks"] and self.command == "GET":
            return 200, migration.export(ws)
        if rest == ["migration"]:
            if self.command == "GET":
                return 200, migration.preview(ws)
            if self.command == "POST":
                return 200, migration.run(ws, self._json_body())
        if self.command != "POST":
            return None
        operations = {
            ("tickets",): writer.create,
            ("tickets", "promote"): writer.promote,
            ("tickets", "demote"): writer.demote,
            ("tickets", "move"): writer.move,
            ("tickets", "rebalance"): writer.rebalance,
            ("todos", "toggle"): writer.toggle,
        }
        operation = operations.get(tuple(rest))
        if operation is not None:
            return (201 if rest == ["tickets"] else 200), operation(ws, self._json_body())
        return None

    def _handle_skills(self, rest: list[str], query: dict) -> tuple[int, dict] | None:
        store: skills.SkillStore = self.server.skills  # type: ignore[attr-defined]
        method = self.command
        if rest == [] and method == "GET":
            return 200, store.list()
        if rest == ["item"] and method == "GET":
            raw = _q(query, "workspace")
            workspace_id = _parse_id(raw) if raw else None
            if raw and workspace_id is None:
                raise ApiError(400, "bad_workspace", "workspace must be a folder id")
            return 200, store.read(workspace_id, _q(query, "slug"))
        if method != "POST":
            return None
        if rest == []:
            return 201, store.create(self._json_body())
        if rest == ["save"]:
            return 200, store.save(self._json_body())
        if rest == ["delete"]:
            return 200, store.delete(self._json_body())
        return None

    def _history(self) -> history.History | None:
        return getattr(self.server, "history", None)

    def _forget_history(self, uid: str) -> None:
        store = self._history()
        if store is not None:
            store.forget(uid)  # never raises; counted in historyErrors

    def _handle_history(self, writer: companion_write.CompanionWriter, ws, rest: list[str],
                        query: dict) -> tuple[int, dict] | None:
        """Note history, turns and restore (history.py). Restores write through CompanionWriter."""
        method = self.command
        if not rest or rest[0] not in ("history", "turns"):
            return None
        store = self._history()
        if store is None:
            raise ApiError(503, "history_unavailable", "note history is not available")
        if rest == ["history"] and method == "GET":
            limit = _int_query(query, "limit", 50, 1, history.MAX_LIST)
            raw_before = _q(query, "before")
            before = _int_query(query, "before", 0, 1, 2**63 - 1) if raw_before else None
            path = _q(query, "path", None)
            if not ws.keep_history:
                validate_relpath(path)
                return 200, {"versions": [], "hasMore": False, "enabled": False}
            return 200, {**store.versions(ws.uid, path, limit=limit, before=before), "enabled": True}
        if rest == ["history", "content"] and method == "GET":
            path = _q(query, "path", None)
            data = store.content(ws.uid, path, _q(query, "hash", None))
            try:
                content = data.decode("utf-8")
            except UnicodeDecodeError:
                raise ApiError(415, "not_utf8", "this version is not valid UTF-8") from None
            return 200, {"path": path, "hash": companion_write.digest(data), "content": content}
        if rest == ["history", "restore"] and method == "POST":
            return 200, writer.restore(ws, self._json_body())
        if rest == ["turns"] and method == "POST":
            return 201, store.open_turn(ws.uid, self._json_body().get("conversationKey"))
        if len(rest) == 3 and rest[0] == "turns":
            if not _TURN_ID_RE.fullmatch(rest[1]):
                raise ApiError(404, "turn_not_found", "no such turn")
            if rest[2] == "end" and method == "POST":
                body = self._json_body()
                return 200, store.end_turn(ws.uid, rest[1], body.get("paths", []), body.get("omitted", False))
            if rest[2] == "changes" and method == "GET":
                return 200, store.turn_changes(ws.uid, rest[1])
        return None

    def _handle_companion(self, registry: Registry, rest: list[str], query: dict) -> tuple[int, dict] | None:
        """/api/companion[...]: status, refresh and the cross-workspace TODO list. Nothing here writes a file."""
        method = self.command
        index: companion.CompanionIndex = self.server.companion  # type: ignore[attr-defined]
        if rest == [] and method == "GET":
            return 200, {
                "available": index.unavailable is None,
                "error": index.unavailable,
                "writeBlocked": index.write_blocked,
                "workspaces": [{"workspace": w.to_json(), "index": index.status(w)} for w in registry.list()],
            }
        if rest == ["refresh"] and method == "POST":
            body = self._json_body()
            ws_id, rebuild, manual = body.get("workspaceId"), body.get("rebuild", False), body.get("manual", False)
            if not isinstance(rebuild, bool) or not isinstance(manual, bool):
                raise ApiError(400, "bad_refresh", "rebuild and manual must be true or false")
            if ws_id is None:
                targets = [w for w in registry.list() if w.companion]
            elif isinstance(ws_id, int) and not isinstance(ws_id, bool):
                targets = [registry.get(ws_id)]
            else:
                raise ApiError(400, "bad_refresh", "workspaceId must be a workspace id")
            requested = [w.id for w in targets if index.request(w, rebuild=rebuild, manual=manual or rebuild)]
            return 202, {"requested": requested, "skipped": [w.id for w in targets if w.id not in requested]}
        if rest == ["todos"] and method == "GET":
            raw = _q(query, "workspace")
            if raw:
                ws_id = _parse_id(raw)
                if ws_id is None:
                    raise ApiError(400, "bad_query", "workspace must be a workspace id")
                scope = [registry.get(ws_id)]
            else:
                scope = [w for w in registry.list() if w.companion]
            return 200, index.todos(scope, _q(query, "state", "open"))
        return None

    def _json_body(self) -> dict:
        try:
            data = json.loads(self._body or b"{}")
        except (ValueError, UnicodeDecodeError, RecursionError):
            raise ApiError(400, "bad_json", "request body must be JSON") from None
        if not isinstance(data, dict):
            raise ApiError(400, "bad_json", "request body must be a JSON object")
        return data

    def _read_body(self) -> bytes | None:
        if self.headers.get("Transfer-Encoding"):
            self._json(400, {"error": "chunked bodies are not supported"})
            return None
        raw_len = self.headers.get("Content-Length", "0") or "0"
        if not raw_len.isascii() or not raw_len.isdigit():
            self._json(400, {"error": "bad content-length"})
            return None
        note_path = _NOTE_BODY_PATHS.get(self.command)
        target = self.path.partition("?")[0]
        limit = MAX_NOTE_BODY_BYTES if note_path and note_path.fullmatch(target) else MAX_BODY_BYTES
        if self.command == "POST" and _SKILL_BODY_PATHS.fullmatch(target):
            limit = MAX_SKILL_BODY_BYTES
        length = int(raw_len)
        if length > limit:
            self._json(413, {"error": "body too large", "code": "too_large"})
            return None
        return self.rfile.read(length) if length else b""

    def _json(self, code: int, data: dict) -> None:
        payload = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        if code >= 400:
            self.send_header("Connection", "close")
            self.close_connection = True
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        # Request line only (method + path without query); never headers or secret.
        # Also called for timeouts and unparseable request lines, before (or
        # without) command/path being set.
        command = getattr(self, "command", "") or ""
        path = (getattr(self, "path", "") or "").split("?", 1)[0]
        status = args[1] if format.startswith('"%s"') and len(args) > 1 else "-"
        sys.stderr.write(f"{APP_NAME}: {command} {path} {status}\n")


def _q(query: dict, key: str, default: str | None = "") -> str | None:
    values = query.get(key)
    return values[0] if values else default


def _int_query(query: dict, key: str, default: int, low: int, high: int) -> int:
    raw = _q(query, key)
    if not raw:
        return default
    if not raw.isascii() or not raw.isdigit() or len(raw) > 19 or not low <= int(raw) <= high:
        raise ApiError(400, "bad_query", f"{key} must be a whole number from {low} to {high}")
    return int(raw)


def _parse_id(raw: str) -> int | None:
    return int(raw) if raw.isascii() and raw.isdigit() and len(raw) <= 12 else None


class Server(ThreadingHTTPServer):
    # Upstream scaffold note: on Windows SO_REUSEADDR would let a second copy
    # bind a live port; the gateway detects collisions by a failed bind.
    allow_reuse_address = not sys.platform.startswith("win")
    daemon_threads = True

    def __init__(self, *args, **kwargs) -> None:
        super().__init__(*args, **kwargs)
        # At most MAX_IN_FLIGHT connections are served at once; the next one
        # waits (briefly) in the accept loop, then is dropped.
        self._slots = threading.BoundedSemaphore(MAX_IN_FLIGHT)

    def server_bind(self) -> None:
        # HTTPServer.server_bind calls socket.getfqdn(), a reverse DNS lookup
        # that can stall startup for many seconds (seen on macOS CI). The
        # name is only informational, so skip it.
        socketserver.TCPServer.server_bind(self)
        host, port = self.server_address[:2]
        self.server_name = host
        self.server_port = port

    def server_close(self) -> None:
        super().server_close()
        index = getattr(self, "companion", None)
        if index is not None:
            index.close()

    def process_request(self, request, client_address) -> None:
        if not self._slots.acquire(timeout=5):
            self.shutdown_request(request)
            return
        try:
            super().process_request(request, client_address)
        except BaseException:
            self._slots.release()
            raise

    def process_request_thread(self, request, client_address) -> None:
        try:
            super().process_request_thread(request, client_address)
        finally:
            self._slots.release()


def kirocrew_home() -> Path:
    return Path(os.environ.get("KIROCREW_HOME") or os.path.expanduser("~/.kiro/crew"))


def data_dir() -> Path:
    """``<KIROCREW_HOME>/apps/<app>/data``, the dir installs preserve across updates."""
    name = os.environ.get("KIROCREW_APP_NAME") or APP_NAME
    return kirocrew_home() / "apps" / name / "data"


def make_server(port: int, secret: str, registry: Registry, *, host_version: str | None = None) -> Server:
    server = Server(("127.0.0.1", port), Handler)
    server.proxy_secret = secret  # type: ignore[attr-defined]
    server.replay_cache = ReplayCache()  # type: ignore[attr-defined]
    server.registry = registry  # type: ignore[attr-defined]
    server.companion = companion.CompanionIndex(registry)  # type: ignore[attr-defined]
    try:
        server.history = history.History(registry.data_dir)  # type: ignore[attr-defined]
    except Exception as err:  # notes still work without history
        sys.stderr.write(f"{APP_NAME}: note history is unavailable ({type(err).__name__})\n")
        server.history = None  # type: ignore[attr-defined]
    server.companion.history = server.history  # type: ignore[attr-defined]
    server.host_version = host_version if host_version is not None else host_compat.detect_host_version()  # type: ignore[attr-defined]
    server.companion.write_blocked = host_compat.write_blocked(server.host_version)  # type: ignore[attr-defined]
    server.writer = companion_write.CompanionWriter(registry, server.companion)  # type: ignore[attr-defined]
    server.skills = skills.SkillStore(registry.data_dir, registry)  # type: ignore[attr-defined]
    server.migration = legacy_migration.LegacyMigration(registry, server.writer)  # type: ignore[attr-defined]
    server.companion.start()  # type: ignore[attr-defined]
    return server


def _exit_with_parent() -> None:
    """Opt-in (QUARTIZO_EXIT_WITH_PARENT=1, used by tests): exit when reparented."""
    parent = os.getppid()

    def watch() -> None:
        while os.getppid() == parent:
            time.sleep(1)
        os._exit(0)

    threading.Thread(target=watch, daemon=True).start()


def main() -> None:
    if os.environ.get("QUARTIZO_EXIT_WITH_PARENT") == "1":
        _exit_with_parent()
    port = int(os.environ.get("PORT", "9100"))
    secret = os.environ.get(SECRET_ENV, "")
    if not secret:
        sys.stderr.write(f"{APP_NAME}: {SECRET_ENV} not set; all /api routes will refuse (503)\n")
    registry = Registry(data_dir(), protected=(str(kirocrew_home()),))
    with make_server(port, secret, registry) as server:
        sys.stderr.write(f"{APP_NAME} backend on 127.0.0.1:{server.server_address[1]}\n")
        server.serve_forever()


if __name__ == "__main__":
    main()
