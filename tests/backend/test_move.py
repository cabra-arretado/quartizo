"""Moving or renaming a note: no-clobber publication, wikilink rewrites and history."""

from __future__ import annotations

import errno
import os
import shutil
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from tests.backend.signing import load_server
from tests.backend.test_http import SECRET, _request, _start, _stop
from tests.backend.test_workspace import signed_json

load_server()
import companion  # noqa: E402
import companion_write as writes  # noqa: E402
import history  # noqa: E402
from workspace import ApiError, Registry  # noqa: E402

MOVED = "# Old Title\nSelf: [[notes/old]]\n"
LINKING = (
    "Path [[notes/old]], title [[Old Title|shown]], stem [[ old ]] and [[notes/old.md|Alias]].\n"
    "Code `[[notes/old]]` stays.\n"
    "```\n[[old]]\n```\n"
    "Other [[other]].\n"
)


class MoveTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="quartizo-move-")).resolve()
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.vault = self.tmp / "vault"
        self.vault.mkdir()
        self.registry = Registry(self.tmp / "data", protected=())
        self.ws = self.registry.register(str(self.vault), companion=True)
        self.index = companion.CompanionIndex(self.registry)
        self.addCleanup(self.index.close)
        self.store = history.History(self.registry.data_dir)
        self.index.history = self.store
        self.writer = writes.CompanionWriter(self.registry, self.index)
        self.put("notes/old.md", MOVED)
        self.put("a.md", LINKING)
        self.put("other.md", "# Other\n")

    def put(self, rel: str, text: str | bytes) -> bytes:
        data = text.encode() if isinstance(text, str) else text
        path = self.vault / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        return data

    def read(self, rel: str) -> str:
        return (self.vault / rel).read_text(encoding="utf-8", errors="strict")

    def scan(self) -> None:
        self.index.scan(self.ws, companion._Scan(False))

    def body(self, path="notes/old.md", new="archive/new.md", **extra):
        return {"path": path, "newPath": new, "expectedHash": writes.digest((self.vault / path).read_bytes()),
                "updateLinks": True, **extra}

    def refuse(self, code, fn, *args):
        with self.assertRaises(ApiError) as ctx:
            fn(*args)
        self.assertEqual(ctx.exception.code, code, ctx.exception.message)
        return ctx.exception

    def test_path_title_and_stem_links_are_rewritten_keeping_aliases_and_code(self):
        self.scan()
        before = (self.vault / "notes/old.md").stat()
        result = self.writer.move_note(self.ws, self.body())
        self.assertFalse((self.vault / "notes/old.md").exists())
        moved = self.vault / "archive/new.md"
        self.assertEqual(self.read("archive/new.md"), "# Old Title\nSelf: [[archive/new]]\n")
        self.assertEqual(self.read("a.md"), (
            "Path [[archive/new]], title [[Old Title|shown]], stem [[ archive/new ]] and [[archive/new|Alias]].\n"
            "Code `[[notes/old]]` stays.\n"
            "```\n[[old]]\n```\n"
            "Other [[other]].\n"
        ))
        self.assertEqual(result, {
            "path": "archive/new.md", "hash": writes.digest(moved.read_bytes()),
            "updated": ["a.md", "archive/new.md"], "skipped": [], "failed": [],
        })
        self.assertNotEqual(moved.stat().st_ino, before.st_ino)  # rewritten through an atomic replace

    def test_moving_without_updating_links_keeps_the_file_itself(self):
        self.put("t.md", f'---\nid: "{"a" * 32}"\ntype: ticket\nstatus: ready\norder: "{"7" * 32}"\n---\n# T\n')
        os.chmod(self.vault / "t.md", 0o640)
        before = (self.vault / "t.md").stat()
        data = (self.vault / "t.md").read_bytes()
        result = self.writer.move_note(self.ws, self.body("t.md", "done/t2.md", updateLinks=False))
        after = (self.vault / "done/t2.md").stat()
        self.assertEqual((after.st_ino, after.st_mode, after.st_mtime_ns), (before.st_ino, before.st_mode, before.st_mtime_ns))
        self.assertEqual((self.vault / "done/t2.md").read_bytes(), data)  # the ticket keeps its id
        self.assertEqual(result, {"path": "done/t2.md", "hash": writes.digest(data), "updated": [], "skipped": [],
                                  "failed": []})
        self.assertEqual(self.read("a.md"), LINKING)

    def test_a_name_made_ambiguous_by_the_move_becomes_a_path(self):
        self.put("b/target.md", "# Target\n")
        self.put("x/foo.md", "no heading, titled by its stem\n")
        self.put("c.md", "[[Target]] and [[foo]]\n")
        self.scan()
        result = self.writer.move_note(self.ws, self.body("x/foo.md", "x/target.md"))
        # "Target" now names two notes; [[foo]] lost its note.
        self.assertEqual(self.read("c.md"), "[[b/target]] and [[x/target]]\n")
        self.assertEqual(result["updated"], ["c.md"])

    def test_bom_and_crlf_are_kept(self):
        self.put("crlf.md", "﻿# CRLF\r\nSee [[notes/old]]\r\n")
        self.scan()
        self.writer.move_note(self.ws, self.body())
        self.assertEqual((self.vault / "crlf.md").read_bytes(), "﻿# CRLF\r\nSee [[archive/new]]\r\n".encode())

    def test_existing_destination_is_never_replaced(self):
        self.put("archive/new.md", "keep me\n")
        os.symlink(self.vault / "other.md", self.vault / "link.md")
        self.scan()
        for new in ("archive/new.md", "link.md"):
            self.refuse("exists", self.writer.move_note, self.ws, self.body(new=new))
            self.refuse("exists", self.writer.move_preview, self.ws, {"path": "notes/old.md", "newPath": new})
        self.assertEqual(self.read("archive/new.md"), "keep me\n")
        self.assertEqual(self.read("notes/old.md"), MOVED)
        self.assertEqual(self.read("a.md"), LINKING)

    def test_source_hash_mismatch_is_a_conflict_and_nothing_moves(self):
        self.scan()
        error = self.refuse("conflict", self.writer.move_note, self.ws, {**self.body(), "expectedHash": "0" * 64})
        self.assertEqual(error.extra["currentHash"], writes.digest(MOVED.encode()))
        self.assertTrue((self.vault / "notes/old.md").exists())
        self.assertFalse((self.vault / "archive").exists())
        self.assertEqual(self.read("a.md"), LINKING)
        self.refuse("conflict", self.writer.move_note, self.ws, self.body() | {"path": "gone.md"})

    def test_a_linking_note_changed_after_planning_is_skipped(self):
        self.scan()
        publish = self.writer._publish_move

        def edit_then_publish(*args):
            self.put("a.md", LINKING + "edited meanwhile\n")
            return publish(*args)

        with mock.patch.object(self.writer, "_publish_move", side_effect=edit_then_publish):
            result = self.writer.move_note(self.ws, self.body())
        self.assertEqual(result["skipped"], [{"path": "a.md", "reason": "changed"}])
        self.assertEqual(result["updated"], ["archive/new.md"])
        self.assertEqual(self.read("a.md"), LINKING + "edited meanwhile\n")

    def test_history_records_the_move_and_each_link_update(self):
        self.scan()  # baselines every note
        old_hash = writes.digest(MOVED.encode())
        a_hash = writes.digest(LINKING.encode())
        result = self.writer.move_note(self.ws, self.body())
        old = self.store.versions(self.ws.uid, "notes/old.md")["versions"]
        self.assertEqual([(v["hash"], v["prevHash"], v["source"], v["summary"]) for v in old],
                         [(None, old_hash, "quartizo", "Moved to archive/new.md")])
        new = self.store.versions(self.ws.uid, "archive/new.md")["versions"]
        self.assertEqual([(v["hash"], v["prevHash"], v["source"]) for v in new],
                         [(result["hash"], old_hash, "quartizo"), (old_hash, None, "quartizo")])
        self.assertEqual(new[1]["summary"], "Moved from notes/old.md")
        linking = self.store.versions(self.ws.uid, "a.md")["versions"]
        self.assertEqual([(v["prevHash"], v["source"]) for v in linking], [(a_hash, "quartizo")])

    def test_history_records_the_deletion_even_without_a_baseline(self):
        self.index.history = None
        self.scan()  # nothing kept yet
        self.index.history = self.store
        self.writer.move_note(self.ws, self.body(updateLinks=False))
        old = self.store.versions(self.ws.uid, "notes/old.md")["versions"]
        self.assertEqual([(v["hash"], v["prevHash"]) for v in old], [(None, writes.digest(MOVED.encode()))])

    def _swap_source_before_removal(self):
        """Patch the removal step so an atomic save replaces the source just before it runs."""
        remove = writes._remove_moved_source

        def save_then_remove(*args):
            temp = self.vault / "notes/.editor-save.tmp"
            temp.write_text("# Saved meanwhile\n", encoding="utf-8")
            os.replace(temp, self.vault / "notes/old.md")
            return remove(*args)

        return mock.patch.object(writes, "_remove_moved_source", side_effect=save_then_remove)

    def assert_save_survived(self):
        self.assertEqual(self.read("notes/old.md"), "# Saved meanwhile\n")
        self.assertFalse((self.vault / "archive/new.md").exists())
        self.assertEqual(self.read("a.md"), LINKING)
        self.assertEqual([p.name for p in (self.vault / "notes").iterdir()], ["old.md"])

    def test_an_atomic_save_landing_before_the_unlink_is_kept_and_the_move_is_undone(self):
        self.scan()
        with self._swap_source_before_removal():
            error = self.refuse("conflict", self.writer.move_note, self.ws, self.body())
        self.assertEqual(error.extra["currentHash"], writes.digest(b"# Saved meanwhile\n"))
        self.assert_save_survived()

    def test_copy_fallback_moves_and_keeps_a_racing_save(self):
        self.scan()
        no_links = OSError(errno.EXDEV, "cross-device link")  # e.g. FAT: no hard links at all
        (self.vault / "notes/old.md").chmod(0o640)
        with mock.patch.object(writes.os, "link", side_effect=no_links):
            result = self.writer.move_note(self.ws, self.body(updateLinks=False))
        self.assertEqual(result["path"], "archive/new.md")
        self.assertFalse((self.vault / "notes/old.md").exists())
        self.assertEqual(self.read("archive/new.md"), MOVED)
        self.assertEqual((self.vault / "archive/new.md").stat().st_mode & 0o777, 0o640)
        self.assertEqual(sorted(p.name for p in self.vault.rglob(".quartizo-*")), [])

        self.put("notes/old.md", MOVED)
        (self.vault / "archive/new.md").unlink()
        with self._swap_source_before_removal(), mock.patch.object(writes.os, "link", side_effect=no_links):
            self.refuse("conflict", self.writer.move_note, self.ws, self.body(updateLinks=False))
        self.assert_save_survived()

    def test_preview_lists_the_notes_that_would_change(self):
        self.scan()
        preview = self.writer.move_preview(self.ws, {"path": "notes/old.md", "newPath": "archive/new.md"})
        self.assertEqual(preview, {"links": 4, "notes": ["a.md", "notes/old.md"], "skipped": []})
        self.assertEqual(self.read("a.md"), LINKING)
        self.assertTrue((self.vault / "notes/old.md").exists())

    def test_bad_requests_are_refused(self):
        self.scan()
        self.refuse("same_path", self.writer.move_note, self.ws, self.body(new="notes/old.md"))
        self.refuse("not_markdown", self.writer.move_note, self.ws, self.body(new="notes/old.txt"))
        for bad in ("../out.md", "/abs.md", ".trash/x.md"):
            with self.assertRaises(ApiError) as ctx:
                self.writer.move_note(self.ws, self.body(new=bad))
            self.assertEqual(ctx.exception.status, 400, bad)
        self.refuse("bad_hash", self.writer.move_note, self.ws, {**self.body(), "expectedHash": None})
        self.refuse("bad_update_links", self.writer.move_note, self.ws, self.body(updateLinks="yes"))
        self.refuse("unlinkable_path", self.writer.move_note, self.ws, self.body(new="a[b].md"))
        self.assertEqual(self.read("notes/old.md"), MOVED)

    def test_updating_links_needs_an_index(self):
        self.refuse("index_not_ready", self.writer.move_note, self.ws, self.body())
        self.assertTrue((self.vault / "notes/old.md").exists())


class MoveHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="quartizo-move-http-")
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name).resolve()
        proc, cls.port = _start(SECRET, home=str(cls.root / "crew"))
        cls.addClassCleanup(_stop, proc)

    def call(self, method, target, payload=None, **kw):
        return signed_json(self.port, method, target, payload, **kw)

    def wait_for(self, target, predicate):
        deadline = time.monotonic() + 10
        while True:
            status, body = self.call("GET", target)
            self.assertEqual(status, 200, body)
            if predicate(body):
                return body
            if time.monotonic() >= deadline:
                self.fail(f"index did not update: {body}")
            time.sleep(0.05)

    def test_preview_then_move_a_ticket_and_the_board_follows(self):
        vault = self.root / "vault"
        (vault / "notes").mkdir(parents=True)
        ticket = f'---\nid: "{"d" * 32}"\ntype: ticket\nstatus: ready\norder: "{"7" * 32}"\n---\n# Old Title\n'
        (vault / "notes/old.md").write_text(ticket, encoding="utf-8")
        (vault / "a.md").write_text(LINKING, encoding="utf-8")
        status, body = self.call("POST", "/api/workspaces", {"path": str(vault), "companion": True})
        self.assertEqual(status, 201, body)
        base = f"/api/workspaces/{body['workspace']['id']}"
        self.addCleanup(self.call, "DELETE", base)
        self.wait_for(f"{base}/notes", lambda b: len(b["notes"]) == 2 and b["index"]["state"] == "ready")

        preview = f"{base}/notes/move-preview?path=notes/old.md&newPath=archive/new.md"
        self.assertEqual(self.call("GET", preview), (200, {"links": 3, "notes": ["a.md"], "skipped": []}))
        for method, target in (("GET", preview), ("POST", f"{base}/notes/move")):
            self.assertEqual(_request(self.port, method, target)[0], 401)
            status, body = self.call(method, target, kind="agent-tool", owner_id="")
            self.assertEqual((status, body.get("code")), (403, "owner_session_required"))

        digest = writes.digest(ticket.encode())
        status, body = self.call("POST", f"{base}/notes/move", {"path": "notes/old.md", "newPath": "archive/new.md",
                                                                 "expectedHash": digest, "updateLinks": True})
        self.assertEqual(status, 200, body)
        self.assertEqual(body, {"path": "archive/new.md", "hash": digest, "updated": ["a.md"], "skipped": [],
                                "failed": []})
        self.assertIn("[[archive/new]]", (vault / "a.md").read_text(encoding="utf-8"))
        board = self.wait_for(f"{base}/board", lambda b: [t["path"] for t in b["tickets"]] == ["archive/new.md"])
        self.assertEqual(board["tickets"][0]["id"], "d" * 32)
        self.wait_for(f"{base}/notes", lambda b: [n["path"] for n in b["notes"]] == ["a.md", "archive/new.md"])

        status, body = self.call("POST", f"{base}/notes/move", {"path": "archive/new.md", "newPath": "a.md",
                                                                 "expectedHash": digest})
        self.assertEqual((status, body["code"]), (409, "exists"))


if __name__ == "__main__":
    unittest.main()
