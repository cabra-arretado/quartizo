"""Signed preferences API round trips and atomic persistence."""
from __future__ import annotations

import json
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from unittest import mock

from tests.backend.test_http import SECRET, _request, _start, _stop
from tests.backend.test_workspace import TmpTree, signed_json

# isort: split
import db  # noqa: E402  (test_workspace put backend/ on sys.path)
import preferences  # noqa: E402

PREFERENCES = "/api/preferences"
MOVED = {"startOn": "chat", "chatStartMigrated": True}
UNKNOWN = "f" * 32


def conversation(uid, key="1"):
    return {"key": f"quartizo-w{uid}-{key}-abc123", "path": "/notes", "context": ""}


class PreferencesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        home = tempfile.TemporaryDirectory(prefix="quartizo-preferences-")
        cls.addClassCleanup(home.cleanup)
        proc, cls.port = _start(SECRET, home=home.name)
        cls.addClassCleanup(_stop, proc)

    def call(self, method, payload=None, owner_id=None):
        return signed_json(self.port, method, PREFERENCES, payload, owner_id=owner_id or self.id())

    def test_concurrent_changes_merge_and_migration_preserves_saved_values(self):
        self.assertEqual(self.call("GET"), (200, {"preferences": MOVED}))
        changes = [
            {"lastTab": "notes"},
            {"todoState": "done"},
            {"noteFolders": {"10": {"lastNote": "some/note.md", "pinned": ["other.md"]}}},
            {"noteFolders": {"20": {"lastNote": "in-a-different-folder.md"}}},
        ]
        with ThreadPoolExecutor(max_workers=len(changes)) as pool:
            statuses = list(pool.map(lambda change: self.call("PATCH", {"changes": change})[0], changes))
        self.assertEqual(statuses, [200, 200, 200, 200])
        expected = MOVED | {key: value for change in changes for key, value in change.items()}
        expected["noteFolders"] = {**changes[2]["noteFolders"], **changes[3]["noteFolders"]}
        code, body = self.call("PATCH", {"changes": {"todoState": "open", "noteWidth": "wide"}, "onlyIfMissing": True})
        self.assertEqual((code, body), (200, {"preferences": {**expected, "noteWidth": "wide"}}))
        self.assertEqual(self.call("GET", owner_id="different-owner"), (200, {"preferences": MOVED}))
        self.assertEqual(self.call("GET"), (code, body))

    def test_restart_restores_preferences(self):
        with tempfile.TemporaryDirectory(prefix="quartizo-preferences-restart-") as home:
            proc, port = _start(SECRET, home=home)
            changes = {"folderAppearance": {"10": {"emoji": "📁", "color": "#123abc"}}}
            expected = {"preferences": MOVED | changes}
            try:
                code, body = signed_json(port, "PATCH", PREFERENCES, {"changes": changes})
                self.assertEqual((code, body), (200, expected))
            finally:
                _stop(proc)
            proc, port = _start(SECRET, home=home)
            try:
                self.assertEqual(signed_json(port, "GET", PREFERENCES), (200, expected))
            finally:
                _stop(proc)

    def test_invalid_and_oversized_changes_leave_saved_preferences_intact(self):
        for payload in (
            {"changes": []},
            {"changes": {"lastTab": "notes"}, "onlyIfMissing": 1},
            {"changes": {"__proto__": {}}},
            {"changes": {"conversations": []}},
            {"changes": {"nested": [[[[[[[[[]]]]]]]]]}},
            {"changes": {"value": float("nan")}},
            {"changes": {"value": "\ud800"}},
        ):
            with self.subTest(payload=payload):
                code, body = self.call("PATCH", payload)
                self.assertEqual((code, body["code"]), (400, "bad_preferences"))
        first = {"first": "a" * (40 << 10)}
        self.assertEqual(self.call("PATCH", {"changes": first}), (200, {"preferences": MOVED | first}))
        code, body = self.call("PATCH", {"changes": {"second": "b" * (40 << 10)}})
        self.assertEqual((code, body["code"]), (413, "preferences_too_large"))
        self.assertEqual(self.call("GET"), (200, {"preferences": MOVED | first}))

    def test_preferences_require_a_signed_owner(self):
        for method in ("GET", "PATCH"):
            with self.subTest(method=method):
                self.assertEqual(_request(self.port, method, PREFERENCES)[0], 401)
                code, body = signed_json(self.port, method, PREFERENCES, kind="app-token", owner_id="")
                self.assertEqual((code, body["code"]), (403, "owner_session_required"))

    def test_removing_a_workspace_drops_its_conversation_for_every_owner(self):
        with tempfile.TemporaryDirectory(prefix="quartizo-conversations-") as folder:
            added = []
            for name in ("one", "two"):
                root = Path(folder).resolve() / name
                root.mkdir()
                code, body = signed_json(self.port, "POST", "/api/workspaces", {"path": str(root)})
                self.assertEqual(code, 201, body)
                added.append(body["workspace"])
            one, two = added
            entries = {ws["uid"]: conversation(ws["uid"]) for ws in added}
            for uid, entry in entries.items():  # each in its own request: entries merge
                self.assertEqual(self.call("PATCH", {"changes": {"conversations": {uid: entry}}})[0], 200)
            self.call("PATCH", {"changes": {"conversations": entries}}, owner_id="conversation-owner")
            self.assertEqual(self.call("GET")[1]["preferences"]["conversations"], entries)

            self.assertEqual(signed_json(self.port, "DELETE", f"/api/workspaces/{one['id']}")[0], 200)
            left = {two["uid"]: entries[two["uid"]]}
            for owner in (self.id(), "conversation-owner"):
                self.assertEqual(self.call("GET", owner_id=owner)[1]["preferences"]["conversations"], left)
            # A client still holding the old map neither fails nor brings the entry back.
            code, body = self.call("PATCH", {"changes": {"conversations": entries, "lastTab": "chat"}})
            self.assertEqual((code, body["preferences"]["conversations"], body["preferences"]["lastTab"]), (200, left, "chat"))


class ChatStartTests(TmpTree):
    @property
    def path(self):
        return self.registry.db_path

    def store(self, values, owner="owner"):
        with closing(db.connect(self.path)) as conn:
            conn.execute("INSERT INTO preferences (owner_id, data) VALUES (?, ?)",
                         (owner, json.dumps(values, separators=(",", ":"))))

    def stored(self, owner="owner"):
        with closing(db.connect(self.path)) as conn:
            row = conn.execute("SELECT data FROM preferences WHERE owner_id = ?", (owner,)).fetchone()
        return None if row is None else json.loads(row["data"])

    def patch(self, owner="owner", **changes):
        return preferences.update(self.path, owner, {"changes": changes})

    def test_first_read_or_update_moves_absent_and_last_but_keeps_a_chosen_tab(self):
        cases = [({}, "chat"), ({"startOn": "last"}, "chat"),
                 *(({"startOn": tab}, tab) for tab in ("tasks", "todos", "notes", "settings"))]
        uses = {
            "read": lambda owner: preferences.read(self.path, owner),
            "update": lambda owner: self.patch(owner, lastTab="notes"),
            "no changes": lambda owner: self.patch(owner),
            "import": lambda owner: preferences.update(
                self.path, owner, {"changes": {"startOn": "last", "noteView": "raw"}, "onlyIfMissing": True}),
        }
        for number, (old, start) in enumerate(cases):
            for use, call in uses.items():
                with self.subTest(old=old, use=use):
                    owner = f"{use}{number}"
                    self.store({"accent": "red", **old}, owner)
                    result = call(owner)
                    self.assertEqual((result["startOn"], result["chatStartMigrated"], result["accent"]), (start, True, "red"))
                    self.assertEqual(self.stored(owner), result)

    def test_last_chosen_after_the_move_sticks(self):
        self.store({"startOn": "last"})
        self.assertEqual(preferences.read(self.path, "owner")["startOn"], "chat")
        self.patch(startOn="last")
        self.patch(lastTab="notes")
        preferences.update(self.path, "owner", {"changes": {"startOn": "chat"}, "onlyIfMissing": True})
        for _ in range(2):
            self.assertEqual(preferences.read(self.path, "owner")["startOn"], "last")

    def test_new_owner_ends_up_the_same_without_a_write_on_read(self):
        self.assertEqual(preferences.read(self.path, "owner"), MOVED)
        self.assertIsNone(self.stored())
        imported = preferences.update(self.path, "owner", {"changes": {"startOn": "last", "noteView": "raw"}, "onlyIfMissing": True})
        self.assertEqual(imported, {**MOVED, "noteView": "raw"})
        self.assertEqual(self.stored(), imported)
        self.assertEqual(self.patch("other", startOn="last"), {"startOn": "last", "chatStartMigrated": True})
        self.assertEqual(preferences.read(self.path, "other")["startOn"], "last")

    def test_clients_cannot_change_the_marker(self):
        self.store({"startOn": "last", "chatStartMigrated": True})
        for value in (False, None, "no"):
            for only_if_missing in (False, True):
                body = {"changes": {"chatStartMigrated": value}, "onlyIfMissing": only_if_missing}
                self.assertEqual(preferences.update(self.path, "owner", body), {"startOn": "last", "chatStartMigrated": True})
        self.assertEqual(preferences.read(self.path, "owner")["startOn"], "last")
        # Nor claim that the move already happened.
        self.store({"startOn": "last"}, "unmoved")
        self.assertEqual(self.patch("unmoved", chatStartMigrated=True), MOVED)

    def test_concurrent_first_requests_never_undo_a_choice_of_last(self):
        for number in range(10):
            owner = f"owner{number}"
            self.store({"startOn": "last"}, owner)
            calls = [lambda owner=owner: preferences.read(self.path, owner)] * 4 + [lambda owner=owner: self.patch(owner, startOn="last")]
            with ThreadPoolExecutor(max_workers=len(calls)) as pool:
                for future in [pool.submit(call) for call in calls]:
                    future.result()
            self.assertEqual(self.stored(owner), {"startOn": "last", "chatStartMigrated": True})

    def test_a_read_rechecks_the_marker_inside_its_transaction(self):
        self.store({"startOn": "last"})
        real = preferences._read
        calls = []

        def racing(conn, owner):
            values = real(conn, owner)
            calls.append(conn.in_transaction)
            if len(calls) == 1:  # another browser moves and chooses before this read takes the lock
                self.patch(startOn="last")
            return values

        with mock.patch.object(preferences, "_read", racing):
            self.assertEqual(preferences.read(self.path, "owner")["startOn"], "last")
        self.assertEqual(calls, [False, True, True])

    def test_a_row_at_the_size_limit_still_moves_and_saves(self):
        overhead = len('{"lastTab":"notes","value":""}')
        self.store({"lastTab": "notes", "value": "a" * (preferences.MAX_PREFERENCES_BYTES - overhead)})
        self.assertEqual(preferences.read(self.path, "owner")["startOn"], "chat")
        self.assertEqual(self.patch(lastTab="tasks")["lastTab"], "tasks")
        with self.assertRaises(preferences.ApiError) as refused:
            self.patch(more="value")
        self.assertEqual(refused.exception.status, 413)

    def test_conversations_merge_per_entry_and_skip_unknown_workspaces(self):
        one = self.registry.register(str(self.a / "notes"), None)
        two = self.registry.register(str(self.a / "notes-private"), None)
        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(lambda ws: self.patch(conversations={ws.uid: conversation(ws.uid)}), (one, two)))
        saved = self.patch(conversations={one.uid: conversation(one.uid, "2"), UNKNOWN: conversation(UNKNOWN)})
        self.assertEqual(saved["conversations"], {one.uid: conversation(one.uid, "2"), two.uid: conversation(two.uid)})
        imported = preferences.update(self.path, "other", {
            "changes": {"conversations": {UNKNOWN: conversation(UNKNOWN)}}, "onlyIfMissing": True})
        self.assertEqual(imported["conversations"], {})
