"""Note history: versions, attribution, turns, retention, restore and the HTTP routes."""
from __future__ import annotations

import hashlib
import shutil
import sqlite3
import tempfile
import time
import unittest
from contextlib import closing
from pathlib import Path
from unittest import mock
from urllib.parse import urlencode

from tests.backend.signing import load_server
from tests.backend.test_http import SECRET, _request, _start, _stop
from tests.backend.test_workspace import signed_json

load_server()
import companion  # noqa: E402
import companion_write as writes  # noqa: E402
import history  # noqa: E402
from workspace import ApiError, Registry  # noqa: E402

WS, OTHER = "a" * 32, "b" * 32
DAY = 24 * 3600


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class Clock:
    def __init__(self, start: float = 1_000_000.0) -> None:
        self.now = start

    def __call__(self) -> float:
        return self.now


class StoreTestCase(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="quartizo-history-")).resolve()
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.clock = Clock()
        self.store = history.History(self.tmp, clock=self.clock)

    def rows(self, ws=WS, path=None):
        with closing(sqlite3.connect(self.store.path)) as conn:
            conn.row_factory = sqlite3.Row
            sql, args = "SELECT * FROM versions WHERE workspace_uid = ?", [ws]
            if path is not None:
                sql, args = sql + " AND path = ?", [ws, path]
            return [dict(r) for r in conn.execute(sql + " ORDER BY id", args)]

    def blob_count(self):
        with closing(sqlite3.connect(self.store.path)) as conn:
            return conn.execute("SELECT COUNT(*) FROM blobs").fetchone()[0]

    def refused(self, status, code, fn, *args, **kw):
        with self.assertRaises(ApiError) as ctx:
            fn(*args, **kw)
        self.assertEqual((ctx.exception.status, ctx.exception.code), (status, code))
        return ctx.exception


class RecordTests(StoreTestCase):
    def test_record_dedupes_on_the_latest_hash(self):
        first = self.store.record(WS, "a.md", b"one\n", None, "disk")
        self.assertIsNotNone(first)
        self.assertIsNone(self.store.record(WS, "a.md", b"one\n", None, "disk"))
        self.assertIsNotNone(self.store.record(WS, "a.md", b"two\n", sha(b"one\n"), "disk"))
        # Back to an older hash is a new version: only the latest one dedupes.
        self.assertIsNotNone(self.store.record(WS, "a.md", b"one\n", sha(b"two\n"), "disk"))
        self.assertEqual([r["hash"] for r in self.rows()], [sha(b"one\n"), sha(b"two\n"), sha(b"one\n")])
        self.assertEqual(self.blob_count(), 2)  # identical content is stored once

    def test_create_modify_delete_chain(self):
        self.store.record(WS, "a.md", b"v1", None, "disk")
        self.store.record(WS, "a.md", b"v2", sha(b"v1"), "disk")
        self.store.record(WS, "a.md", None, sha(b"v2"), "disk")
        self.assertIsNone(self.store.record(WS, "a.md", None, None, "disk"))  # already deleted
        self.assertIsNone(self.store.record(WS, "never.md", None, None, "disk"))  # never seen
        listed = self.store.versions(WS, "a.md")["versions"]
        self.assertEqual([(v["prevHash"], v["hash"]) for v in listed],
                         [(sha(b"v2"), None), (sha(b"v1"), sha(b"v2")), (None, sha(b"v1"))])
        self.assertEqual([v["hasContent"] for v in listed], [False, True, True])
        self.assertEqual(set(listed[0]), {"id", "hash", "prevHash", "seenAt", "source", "turnId", "summary",
                                         "size", "hasContent"})

    def test_baseline_is_hidden_and_is_the_first_before(self):
        self.store.record_many(WS, [history.item("a.md", b"base", None)], "disk", baseline_if_new=True)
        self.assertEqual(self.store.versions(WS, "a.md")["versions"], [])
        self.store.record(WS, "a.md", b"edited", sha(b"base"), "disk")
        (version,) = self.store.versions(WS, "a.md")["versions"]
        self.assertEqual(version["prevHash"], sha(b"base"))
        self.assertEqual(self.store.content(WS, "a.md", sha(b"base")), b"base")

    def test_large_notes_get_a_version_without_content(self):
        big = b"x" * (history.MAX_BLOB_BYTES + 1)
        self.store.record(WS, "big.md", big, None, "disk")
        (version,) = self.store.versions(WS, "big.md")["versions"]
        self.assertEqual((version["hash"], version["size"], version["hasContent"]), (sha(big), len(big), False))
        self.assertEqual(self.blob_count(), 0)
        self.refused(404, "content_unavailable", self.store.content, WS, "big.md", sha(big))

    def test_known_author_relabels_a_recent_identical_disk_version(self):
        self.store.record(WS, "a.md", b"v1", None, "disk")
        self.store.record(WS, "a.md", b"v1", None, "agent", summary="Fix\x00 the\ttypo\n" + "y" * 200)
        (row,) = self.rows()
        self.assertEqual(row["source"], "agent")
        self.assertEqual(row["summary"], ("Fix the typo " + "y" * 200)[:80])
        self.clock.now += 120
        self.store.record(WS, "a.md", b"v2", None, "disk")
        self.clock.now += 120
        self.store.record(WS, "a.md", b"v2", None, "quartizo")  # too late: stays a disk change
        self.assertEqual([r["source"] for r in self.rows()], ["agent", "disk"])

    def test_summaries_are_plain_bounded_text(self):
        self.assertIsNone(history.clean_summary(None))
        self.assertIsNone(history.clean_summary("\x07\x1b "))
        self.assertEqual(history.clean_summary("a\x1b[31mb\u0085c"), "a[31mbc")
        self.assertEqual(len(history.clean_summary("é" * 300)), 80)

    def test_record_failure_is_counted_not_raised(self):
        with mock.patch.object(history, "_record", side_effect=sqlite3.OperationalError("disk I/O error")):
            self.assertIsNone(self.store.record(WS, "a.md", b"x", None, "disk"))
        self.assertEqual(self.store.errors, 1)


class TurnTests(StoreTestCase):
    def test_disk_versions_in_an_open_turn_and_its_10s_tail_are_during_agent(self):
        self.store.record(WS, "before.md", b"x", None, "disk")
        turn = self.store.open_turn(WS, "quartizo-w1-key")["turnId"]
        self.clock.now += 1
        self.store.record(WS, "a.md", b"1", None, "disk")
        self.store.record(OTHER, "a.md", b"1", None, "disk")  # another workspace: untouched
        self.store.record(WS, "q.md", b"1", None, "quartizo")  # a known author keeps its label
        self.clock.now += 5
        self.store.end_turn(WS, turn, [], False)
        self.clock.now += 9
        self.store.record(WS, "tail.md", b"1", None, "disk")
        self.clock.now += 2
        self.store.record(WS, "late.md", b"1", None, "disk")
        got = {r["path"]: (r["source"], r["turn_id"]) for r in self.rows()}
        self.assertEqual(got, {"before.md": ("disk", None), "a.md": ("during-agent", turn),
                               "q.md": ("quartizo", None), "tail.md": ("during-agent", turn),
                               "late.md": ("disk", None)})
        self.assertEqual(self.rows(OTHER)[0]["source"], "disk")

    def test_writes_seen_in_the_tail_after_end_are_agent_only_for_listed_paths(self):
        turn = self.store.open_turn(WS, "k")["turnId"]
        self.clock.now += 1
        self.store.end_turn(WS, turn, ["listed.md", "late.md"], False)
        self.clock.now += 3
        self.store.record(WS, "listed.md", b"1", None, "disk")
        self.store.record(WS, "unlisted.md", b"1", None, "disk")
        self.store.record(OTHER, "listed.md", b"1", None, "disk")  # another workspace: no turn there
        self.clock.now += 8  # 11 s after the end: past the tail
        self.store.record(WS, "late.md", b"1", None, "disk")
        got = {r["path"]: (r["source"], r["turn_id"]) for r in self.rows()}
        self.assertEqual(got, {"listed.md": ("agent", turn), "unlisted.md": ("during-agent", turn),
                               "late.md": ("disk", None)})
        self.assertEqual(self.rows(OTHER)[0]["source"], "disk")
        self.assertEqual([(c["path"], c["source"]) for c in self.store.turn_changes(WS, turn)["changes"]],
                         [("listed.md", "agent"), ("unlisted.md", "during-agent")])
        self.store.prune()  # listed paths are dropped once the tail is over; versions stay
        with closing(sqlite3.connect(self.store.path)) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM turn_paths").fetchone()[0], 0)
        self.store.forget(WS)
        self.assertEqual(self.rows(), [])

    def test_turns_open_longer_than_30_minutes_stop_tagging_and_auto_close_without_relabel(self):
        turn = self.store.open_turn(WS, "k")["turnId"]
        self.clock.now += 10
        self.store.record(WS, "a.md", b"1", None, "disk")
        self.clock.now += 31 * 60
        self.store.record(WS, "b.md", b"1", None, "disk")
        self.store.prune()
        changes = self.store.turn_changes(WS, turn)
        self.assertFalse(changes["turn"]["open"])
        self.assertEqual([(c["path"], c["source"]) for c in changes["changes"]], [("a.md", "during-agent")])
        self.assertEqual(self.rows(path="b.md")[0]["source"], "disk")

    def test_end_relabels_only_listed_paths_and_never_creates_versions(self):
        turn = self.store.open_turn(WS, "k")["turnId"]
        self.store.record(WS, "a.md", b"1", None, "disk")
        self.store.record(WS, "b.md", b"1", None, "disk")
        before = len(self.rows())
        result = self.store.end_turn(WS, turn, ["a.md", "never-changed.md", "../escape.md", 7, "/abs.md"], True)
        self.assertEqual(result, {"turnId": turn, "relabelled": 1})
        self.assertEqual(len(self.rows()), before)
        self.assertEqual({r["path"]: r["source"] for r in self.rows()}, {"a.md": "agent", "b.md": "during-agent"})
        changes = self.store.turn_changes(WS, turn)
        self.assertTrue(changes["turn"]["omitted"])
        self.assertEqual([(c["path"], c["source"], c["sources"]) for c in changes["changes"]],
                         [("a.md", "agent", ["agent"]), ("b.md", "during-agent", ["during-agent"])])
        self.refused(404, "turn_not_found", self.store.end_turn, OTHER, turn, [], False)
        self.refused(404, "turn_not_found", self.store.turn_changes, OTHER, turn)
        self.refused(400, "bad_omitted", self.store.end_turn, WS, turn, [], "yes")
        self.refused(400, "bad_paths", self.store.end_turn, WS, turn, "a.md", False)
        self.refused(400, "bad_conversation_key", self.store.open_turn, WS, "")

    def test_turn_changes_report_first_before_last_after_and_line_counts(self):
        self.store.record(WS, "a.md", b"one\ntwo\nthree\n", None, "disk")
        turn = self.store.open_turn(WS, "k")["turnId"]
        self.store.record(WS, "a.md", b"one\n2\nthree\n", None, "disk")
        self.store.record(WS, "a.md", b"one\n2\nthree\nfour\n", None, "agent", turn_id=turn, summary="Add four")
        self.store.record(WS, "new.md", b"x\ny\n", None, "disk")
        (a, new) = self.store.turn_changes(WS, turn)["changes"]
        self.assertEqual((a["prevHash"], a["hash"]), (sha(b"one\ntwo\nthree\n"), sha(b"one\n2\nthree\nfour\n")))
        self.assertEqual((a["added"], a["removed"], a["source"], a["summaries"]), (2, 1, "agent", ["Add four"]))
        self.assertEqual(a["sources"], ["during-agent", "agent"])
        self.assertEqual((new["prevHash"], new["added"], new["removed"]), (None, 2, 0))

    def test_startup_closes_open_turns(self):
        turn = self.store.open_turn(WS, "k")["turnId"]
        again = history.History(self.tmp, clock=self.clock)
        again.record(WS, "a.md", b"1", None, "disk")
        self.assertEqual(self.rows()[0]["source"], "disk")
        self.assertFalse(again.turn_changes(WS, turn)["turn"]["open"])


class RetentionTests(StoreTestCase):
    def test_versions_go_30_days_after_they_were_replaced_and_the_latest_stays(self):
        self.store.record(WS, "old.md", b"v1", None, "disk")
        self.store.record(WS, "kept.md", b"only", None, "disk")
        self.store.record(WS, "recent.md", b"r1", None, "disk")
        self.clock.now += 1
        self.store.record(WS, "old.md", b"v2", None, "disk")
        self.clock.now += 40 * DAY
        # Seen 40 days ago, replaced just now: still the "before" of this change.
        self.store.record(WS, "recent.md", b"r2", None, "disk")
        self.store.prune()
        self.assertEqual([r["hash"] for r in self.rows(path="old.md")], [sha(b"v2")])
        self.assertEqual([r["hash"] for r in self.rows(path="kept.md")], [sha(b"only")])
        self.assertEqual([r["hash"] for r in self.rows(path="recent.md")], [sha(b"r1"), sha(b"r2")])
        self.assertEqual(self.blob_count(), 4)  # v1's blob is gone with its version

    def test_size_cap_drops_the_oldest_non_latest_versions_first(self):
        for i in range(5):
            self.store.record(WS, "a.md", f"{i}".encode() * 5000 + bytes(range(256)) * i, None, "disk")
        self.store.record(OTHER, "a.md", b"other" * 5000, None, "disk")
        self.store.prune(cap_bytes=1)
        self.assertEqual(len(self.rows()), 1)  # only the latest survives, even over the cap
        self.assertEqual(self.rows()[0]["hash"], sha(b"4" * 5000 + bytes(range(256)) * 4))
        self.assertEqual(len(self.rows(OTHER)), 1)

    def test_maybe_prune_runs_at_most_hourly(self):
        with mock.patch.object(self.store, "prune") as prune:
            self.store.maybe_prune()
            self.store.maybe_prune()
            self.clock.now += 3601
            self.store.maybe_prune()
        self.assertEqual(prune.call_count, 2)

    def test_forget_drops_one_workspace(self):
        self.store.record(WS, "a.md", b"mine", None, "disk")
        self.store.record(OTHER, "a.md", b"theirs", None, "disk")
        self.store.open_turn(WS, "k")
        self.assertTrue(self.store.forget(WS))
        self.assertEqual(self.rows(), [])
        self.assertEqual(len(self.rows(OTHER)), 1)
        self.assertEqual(self.blob_count(), 1)


class ContentScopeTests(StoreTestCase):
    def test_a_hash_from_another_workspace_or_path_is_refused(self):
        self.store.record(OTHER, "secret.md", b"theirs", None, "disk")
        self.store.record(WS, "a.md", b"mine", None, "disk")
        self.refused(404, "version_not_found", self.store.content, WS, "secret.md", sha(b"theirs"))
        self.refused(404, "version_not_found", self.store.content, WS, "a.md", sha(b"theirs"))
        self.refused(400, "bad_hash", self.store.content, WS, "a.md", "nope")
        self.refused(400, "bad_path", self.store.content, WS, "../a.md", sha(b"mine"))
        self.assertEqual(self.store.content(WS, "a.md", sha(b"mine")), b"mine")


class ExternalTests(StoreTestCase):
    def setUp(self):
        super().setUp()
        self.vault = self.tmp / "vault"
        self.vault.mkdir()
        self.data = self.tmp / "data"
        self.registry = Registry(self.data)
        self.store = history.History(self.data, clock=self.clock)
        self.ws = self.registry.register(str(self.vault), companion=True)

    def test_helper_finds_the_workspace_by_folder_and_records_as_agent(self):
        self.assertEqual(history.workspace_for_folder(self.data, str(self.vault)),
                         {"uid": self.ws.uid, "companion": True, "keepHistory": True})
        self.assertIsNone(history.workspace_for_folder(self.data, str(self.tmp)))
        turn = self.store.open_turn(self.ws.uid, "k")["turnId"]
        ok, warning = history.record_for_folder(str(self.vault), "n.md", b"new", None, turn_id=turn,
                                                summary="Create n", data_dir=self.data)
        self.assertEqual((ok, warning), (True, None))
        (row,) = self.rows(self.ws.uid)
        self.assertEqual((row["source"], row["turn_id"], row["summary"]), ("agent", turn, "Create n"))
        # A turn of another workspace is dropped rather than trusted.
        history.record_external(self.data, self.ws.uid, "n.md", b"newer", None, turn_id="c" * 32)
        self.assertIsNone(self.rows(self.ws.uid)[-1]["turn_id"])

    def test_helper_fails_soft_and_respects_the_folder_switch(self):
        ok, warning = history.record_for_folder(str(self.tmp), "n.md", b"x", None, data_dir=self.data)
        self.assertFalse(ok)
        self.assertIn("not connected", warning)
        self.registry.set_keep_history(self.ws.id, False)
        self.assertEqual(history.record_for_folder(str(self.vault), "n.md", b"x", None, data_dir=self.data),
                         (True, None))
        self.assertEqual(self.rows(self.ws.uid), [])
        empty = self.tmp / "empty"
        empty.mkdir()
        ok, warning = history.record_external(empty, self.ws.uid, "n.md", b"x", None)
        self.assertFalse(ok)
        self.assertFalse((empty / history.HISTORY_FILENAME).exists())  # never created by the helper
        ok, _ = history.record_external(self.data, self.ws.uid, "../n.md", b"x", None)
        self.assertFalse(ok)

    def test_helper_gives_up_on_a_locked_store(self):
        locker = sqlite3.connect(self.store.path, isolation_level=None)
        self.addCleanup(locker.close)
        locker.execute("BEGIN IMMEDIATE")
        started = time.monotonic()
        ok, warning = history.record_external(self.data, self.ws.uid, "n.md", b"x", None, timeout=0.2)
        self.assertLess(time.monotonic() - started, 5)
        self.assertEqual((ok, warning), (False, "note history was busy; the change was not recorded"))


class IndexAndWriterTests(unittest.TestCase):
    """History hooks in the index worker and CompanionWriter."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="quartizo-history-index-")).resolve()
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.vault = self.tmp / "vault"
        self.vault.mkdir()
        (self.vault / "base.md").write_bytes(b"# Base\n")
        self.registry = Registry(self.tmp / "data")
        self.ws = self.registry.register(str(self.vault), companion=True)
        self.store = history.History(self.registry.data_dir)
        self.index = companion.CompanionIndex(self.registry)
        self.index.history = self.store
        self.addCleanup(self.index.close)
        self.writer = writes.CompanionWriter(self.registry, self.index)
        self.index.start()
        self.assertTrue(self.index.wait_idle())

    def versions(self, path):
        return self.store.versions(self.ws.uid, path)["versions"]

    def settle(self, *paths):
        if paths:
            self.index.request_paths(self.ws, paths)
        self.assertTrue(self.index.wait_idle())

    def restore(self, **body):
        return self.writer.restore(self.registry.get(self.ws.id), body)

    def test_first_scan_is_a_hidden_baseline(self):
        self.assertEqual(self.versions("base.md"), [])
        self.assertEqual(self.store.content(self.ws.uid, "base.md", sha(b"# Base\n")), b"# Base\n")
        with closing(sqlite3.connect(self.store.path)) as conn:
            self.assertEqual(conn.execute("SELECT source FROM versions").fetchall(), [("baseline",)])

    def test_a_quartizo_write_followed_by_the_watcher_event_is_one_version(self):
        saved = self.writer.save_note(self.ws, {"path": "base.md", "content": "# Edited\n",
                                                "expectedHash": sha(b"# Base\n")})
        self.settle("base.md")
        self.index.request(self.ws, manual=True)  # and a full reconciliation
        self.settle()
        (version,) = self.versions("base.md")
        self.assertEqual((version["source"], version["prevHash"], version["hash"]),
                         ("quartizo", sha(b"# Base\n"), saved["hash"]))
        created = self.writer.create_note(self.ws, {"path": "new/n.md", "content": "hi"})
        self.settle("new/n.md")
        self.assertEqual([(v["source"], v["prevHash"]) for v in self.versions("new/n.md")], [("quartizo", None)])
        self.assertEqual(created["hash"], sha(b"hi"))

    def test_external_create_modify_and_delete_are_disk_versions(self):
        (self.vault / "ext.md").write_bytes(b"one")
        self.settle("ext.md")
        (self.vault / "ext.md").write_bytes(b"two")
        self.settle("ext.md")
        (self.vault / "ext.md").unlink()
        self.settle("ext.md")
        self.assertEqual([(v["source"], v["prevHash"], v["hash"]) for v in self.versions("ext.md")],
                         [("disk", sha(b"two"), None), ("disk", sha(b"one"), sha(b"two")), ("disk", None, sha(b"one"))])

    def test_a_deletion_found_by_a_full_scan_is_recorded(self):
        (self.vault / "base.md").unlink()
        self.index.request(self.ws, manual=True)
        self.settle()
        (version,) = self.versions("base.md")
        self.assertEqual((version["prevHash"], version["hash"]), (sha(b"# Base\n"), None))

    def test_changes_during_a_turn_are_tagged_and_end_relabels(self):
        turn = self.store.open_turn(self.ws.uid, "k")["turnId"]
        (self.vault / "base.md").write_bytes(b"# Agent\n")
        (self.vault / "person.md").write_bytes(b"typed in Kiro Notes")
        self.settle("base.md", "person.md")
        self.store.end_turn(self.ws.uid, turn, ["base.md"], False)
        changes = {c["path"]: c for c in self.store.turn_changes(self.ws.uid, turn)["changes"]}
        self.assertEqual((changes["base.md"]["source"], changes["base.md"]["added"], changes["base.md"]["removed"]),
                         ("agent", 1, 1))
        self.assertEqual(changes["person.md"]["source"], "during-agent")

    def test_restore_conflicts_like_a_save(self):
        self.writer.save_note(self.ws, {"path": "base.md", "content": "# Mine\n", "expectedHash": sha(b"# Base\n")})
        (self.vault / "base.md").write_bytes(b"# Changed meanwhile\n")
        with self.assertRaises(ApiError) as ctx:
            self.restore(path="base.md", hash=sha(b"# Base\n"), expectedHash=sha(b"# Mine\n"))
        self.assertEqual((ctx.exception.status, ctx.exception.code), (409, "conflict"))
        self.assertEqual(ctx.exception.extra["currentHash"], sha(b"# Changed meanwhile\n"))
        self.assertEqual((self.vault / "base.md").read_bytes(), b"# Changed meanwhile\n")

    def test_restore_modified_note_and_undo_the_undo(self):
        self.writer.save_note(self.ws, {"path": "base.md", "content": "# Mine\n", "expectedHash": sha(b"# Base\n")})
        result = self.restore(path="base.md", hash=sha(b"# Base\n"), expectedHash=sha(b"# Mine\n"))
        self.assertEqual(result, {"path": "base.md", "hash": sha(b"# Base\n"), "restored": True})
        self.assertEqual((self.vault / "base.md").read_bytes(), b"# Base\n")
        self.restore(path="base.md", hash=sha(b"# Mine\n"), expectedHash=sha(b"# Base\n"))
        self.assertEqual((self.vault / "base.md").read_bytes(), b"# Mine\n")
        self.settle("base.md")
        self.assertEqual([v["source"] for v in self.versions("base.md")], ["restore", "restore", "quartizo"])

    def test_restoring_a_created_note_deletes_it(self):
        (self.vault / "made.md").write_bytes(b"agent made this")
        self.settle("made.md")
        (version,) = self.versions("made.md")
        self.assertIsNone(version["prevHash"])
        with self.assertRaises(ApiError) as ctx:
            self.restore(path="made.md", hash=None, expectedHash=sha(b"something else"))
        self.assertEqual(ctx.exception.code, "conflict")
        self.assertTrue((self.vault / "made.md").exists())
        result = self.restore(path="made.md", hash=None, expectedHash=version["hash"])
        self.assertEqual(result, {"path": "made.md", "hash": None, "restored": True})
        self.assertFalse((self.vault / "made.md").exists())
        self.settle("made.md")
        self.assertEqual([(v["source"], v["hash"]) for v in self.versions("made.md")][0], ("restore", None))
        with self.assertRaises(ApiError) as ctx:  # already gone
            self.restore(path="made.md", hash=None, expectedHash=version["hash"])
        self.assertEqual(ctx.exception.code, "conflict")

    def test_delete_refuses_a_symlink(self):
        (self.tmp / "outside.md").write_bytes(b"x")
        (self.vault / "link.md").symlink_to(self.tmp / "outside.md")
        with self.assertRaises(ApiError) as ctx:
            self.writer.delete_note(self.ws, "link.md", sha(b"x"))
        self.assertEqual(ctx.exception.code, "symlink_refused")
        self.assertTrue((self.vault / "link.md").is_symlink())

    def test_restoring_a_deleted_note_creates_it_without_clobbering(self):
        (self.vault / "base.md").unlink()
        self.settle("base.md")
        with self.assertRaises(ApiError) as ctx:
            self.restore(path="base.md", hash=sha(b"# Base\n"), expectedHash=sha(b"# Base\n"))
        self.assertEqual((ctx.exception.code, ctx.exception.extra["currentHash"]), ("conflict", None))
        (self.vault / "base.md").write_bytes(b"someone recreated it")
        with self.assertRaises(ApiError) as ctx:
            self.restore(path="base.md", hash=sha(b"# Base\n"), expectedHash=None)
        self.assertEqual((ctx.exception.code, ctx.exception.extra["currentHash"]),
                         ("conflict", sha(b"someone recreated it")))
        (self.vault / "base.md").unlink()
        result = self.restore(path="base.md", hash=sha(b"# Base\n"), expectedHash=None)
        self.assertEqual(result["hash"], sha(b"# Base\n"))
        self.assertEqual((self.vault / "base.md").read_bytes(), b"# Base\n")

    def test_restore_refuses_versions_this_note_never_had(self):
        with self.assertRaises(ApiError) as ctx:
            self.restore(path="base.md", hash=sha(b"unknown"), expectedHash=sha(b"# Base\n"))
        self.assertEqual(ctx.exception.code, "version_not_found")
        with self.assertRaises(ApiError) as ctx:
            self.restore(path="base.md", hash=None, expectedHash=None)
        self.assertEqual(ctx.exception.code, "bad_restore")

    def test_keep_history_off_records_no_blobs(self):
        self.store.forget(self.ws.uid)
        self.ws = self.registry.set_keep_history(self.ws.id, False)
        self.index.history_reset(self.ws.uid)
        self.writer.save_note(self.ws, {"path": "base.md", "content": "x", "expectedHash": sha(b"# Base\n")})
        (self.vault / "ext.md").write_bytes(b"external")
        self.settle("base.md", "ext.md")
        self.index.request(self.ws, manual=True)
        self.settle()
        with closing(sqlite3.connect(self.store.path)) as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM blobs").fetchone()[0], 0)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM versions").fetchone()[0], 0)

    def test_a_history_failure_never_breaks_a_save_or_the_index(self):
        with mock.patch.object(history, "_record", side_effect=sqlite3.OperationalError("database is locked")):
            saved = self.writer.save_note(self.ws, {"path": "base.md", "content": "# Saved\n",
                                                    "expectedHash": sha(b"# Base\n")})
            self.settle("base.md")
        self.assertEqual((self.vault / "base.md").read_bytes(), b"# Saved\n")
        self.assertEqual(saved["hash"], sha(b"# Saved\n"))
        self.assertGreaterEqual(self.store.errors, 1)
        self.assertEqual(self.index.status(self.ws)["historyErrors"], self.store.errors)
        self.assertEqual([n["title"] for n in self.index.list_notes(self.ws)["notes"]], ["Saved"])

    def test_forgetting_the_index_resets_the_baseline(self):
        self.index.forget(self.ws.uid)
        self.store.forget(self.ws.uid)
        self.ws = self.registry.set_companion(self.ws.id, True)
        self.index.request(self.ws, manual=True)
        self.settle()
        with closing(sqlite3.connect(self.store.path)) as conn:
            self.assertEqual(conn.execute("SELECT path, source FROM versions").fetchall(), [("base.md", "baseline")])


class KeepHistoryRaceTests(unittest.TestCase):
    """Switching "Keep note history" off while a scan is recording batches."""

    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="quartizo-history-race-")).resolve()
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.vault = self.tmp / "vault"
        self.vault.mkdir()
        for i in range(5):
            (self.vault / f"n{i}.md").write_bytes(f"# Note {i}\n".encode())
        self.registry = Registry(self.tmp / "data")
        self.ws = self.registry.register(str(self.vault), companion=True)
        self.store = history.History(self.registry.data_dir)
        self.index = companion.CompanionIndex(self.registry)
        self.index.history = self.store
        self.addCleanup(self.index.close)

    def count(self):
        with closing(sqlite3.connect(self.store.path)) as conn:
            return conn.execute("SELECT COUNT(*) FROM versions").fetchone()[0]

    def test_switching_off_between_batches_records_nothing_after_the_switch(self):
        scan = companion._Scan(True)
        scan.history_generation = self.store.generation(self.ws.uid)
        scan.keep_history = True  # read at job start, before the switch
        record_many = self.store.record_many
        calls = []

        def record_then_switch_off(*args, **kw):
            ids = record_many(*args, **kw)
            calls.append(len(ids))
            if len(calls) == 1:
                # What the keep-history route does between two batches.
                self.registry.set_keep_history(self.ws.id, False)
                self.index.history_reset(self.ws.uid)
                self.store.forget(self.ws.uid)
            return ids

        with mock.patch.object(companion, "BATCH_NOTES", 2), \
                mock.patch.object(self.store, "record_many", side_effect=record_then_switch_off):
            self.index.scan(self.registry.get(self.ws.id), scan)
        self.assertEqual(calls[0], 2)
        self.assertGreaterEqual(len(calls), 2)
        self.assertEqual(calls[1:], [0] * (len(calls) - 1))
        self.assertEqual(self.count(), 0)

    def test_a_job_started_after_the_switch_records_nothing(self):
        generation = self.store.generation(self.ws.uid)
        self.store.forget(self.ws.uid)
        self.assertEqual(self.store.record_many(self.ws.uid, [history.item("n0.md", b"x", None)], "disk",
                                                generation=generation), [])
        self.assertEqual(len(self.store.record_many(self.ws.uid, [history.item("n0.md", b"x", None)], "disk",
                                                    generation=self.store.generation(self.ws.uid))), 1)


class HistoryHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="quartizo-history-http-")
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name).resolve()
        proc, cls.port = _start(SECRET, home=str(cls.root / "crew"))
        cls.addClassCleanup(_stop, proc)

    def call(self, method, target, payload=None, **kw):
        return signed_json(self.port, method, target, payload, **kw)

    def workspace(self, name):
        vault = self.root / f"{self._testMethodName}-{name}"
        vault.mkdir()
        status, body = self.call("POST", "/api/workspaces", {"path": str(vault), "companion": True})
        self.assertEqual(status, 201, body)
        base = f"/api/workspaces/{body['workspace']['id']}"
        self.addCleanup(self.call, "DELETE", base)
        self.assertIs(body["workspace"]["keepHistory"], True)
        return vault, base

    def wait_for(self, target, predicate):
        deadline = time.monotonic() + 10
        while True:
            status, body = self.call("GET", target)
            if status == 200 and predicate(body):
                return body
            if time.monotonic() >= deadline:
                self.fail(f"history did not update: {status} {body}")
            time.sleep(0.05)

    def test_routes_are_owner_only(self):
        _, base = self.workspace("owner")
        for method, path in (("GET", "history?path=a.md"), ("GET", "history/content?path=a.md&hash=" + "0" * 64),
                             ("POST", "history/restore"), ("POST", "turns"), ("POST", f"turns/{'0' * 32}/end"),
                             ("GET", f"turns/{'0' * 32}/changes")):
            with self.subTest(method=method, path=path):
                target = f"{base}/{path}"
                self.assertEqual(_request(self.port, method, target)[0], 401)
                status, body = self.call(method, target, kind="agent-tool", owner_id="")
                self.assertEqual((status, body.get("code")), (403, "owner_session_required"))

    def test_turn_history_content_and_restore_round_trip(self):
        vault, base = self.workspace("main")
        other_vault, other = self.workspace("other")
        status, created = self.call("POST", f"{base}/notes", {"path": "n.md", "content": "one\n"})
        self.assertEqual(status, 201, created)
        status, turn = self.call("POST", f"{base}/turns", {"conversationKey": "quartizo-w1-x"})
        self.assertEqual(status, 201, turn)
        self.assertRegex(turn["turnId"], r"^[0-9a-f]{32}$")
        (vault / "n.md").write_bytes(b"one\ntwo\n")
        changes_url = f"{base}/turns/{turn['turnId']}/changes"
        self.wait_for(changes_url, lambda body: len(body["changes"]) == 1)
        status, ended = self.call("POST", f"{base}/turns/{turn['turnId']}/end", {"paths": ["n.md"], "omitted": False})
        self.assertEqual((status, ended), (200, {"turnId": turn["turnId"], "relabelled": 1}))
        status, changes = self.call("GET", changes_url)
        (change,) = changes["changes"]
        self.assertEqual((change["path"], change["prevHash"], change["hash"], change["source"], change["added"],
                          change["removed"]), ("n.md", created["hash"], sha(b"one\ntwo\n"), "agent", 1, 0))

        status, listed = self.call("GET", f"{base}/history?{urlencode({'path': 'n.md', 'limit': 1})}")
        self.assertEqual(status, 200, listed)
        self.assertEqual((listed["enabled"], listed["hasMore"]), (True, True))
        self.assertEqual(listed["versions"][0]["source"], "agent")
        status, older = self.call("GET", f"{base}/history?{urlencode({'path': 'n.md', 'before': listed['versions'][0]['id']})}")
        self.assertEqual([v["source"] for v in older["versions"]], ["quartizo"])
        self.assertEqual(self.call("GET", f"{base}/history?path=n.md&limit=0")[1]["code"], "bad_query")

        content = f"{base}/history/content?{urlencode({'path': 'n.md', 'hash': created['hash']})}"
        self.assertEqual(self.call("GET", content), (200, {"path": "n.md", "hash": created["hash"], "content": "one\n"}))
        # The same hash through another workspace is refused, even for the same path.
        (other_vault / "n.md").write_bytes(b"x")
        status, body = self.call("GET", content.replace(base, other))
        self.assertEqual((status, body["code"]), (404, "version_not_found"))

        restore = {"path": "n.md", "hash": change["prevHash"], "expectedHash": sha(b"stale")}
        status, body = self.call("POST", f"{base}/history/restore", restore)
        self.assertEqual((status, body["code"], body["currentHash"]), (409, "conflict", change["hash"]))
        status, body = self.call("POST", f"{base}/history/restore", {**restore, "expectedHash": change["hash"]})
        self.assertEqual((status, body), (200, {"path": "n.md", "hash": created["hash"], "restored": True}))
        self.assertEqual((vault / "n.md").read_bytes(), b"one\n")

    def test_keep_history_switch(self):
        vault, base = self.workspace("switch")
        self.call("POST", f"{base}/notes", {"path": "n.md", "content": "one\n"})
        self.wait_for(f"{base}/history?path=n.md", lambda body: len(body["versions"]) == 1)
        status, body = self.call("PUT", f"{base}/keep-history", {"enabled": False})
        self.assertEqual((status, body["workspace"]["keepHistory"]), (200, False))
        self.assertEqual(self.call("GET", f"{base}/history?path=n.md")[1],
                         {"versions": [], "hasMore": False, "enabled": False})
        self.assertEqual(self.call("PUT", f"{base}/keep-history", {"enabled": "no"})[1]["code"], "bad_keep_history")
        status, body = self.call("PUT", f"{base}/keep-history", {"enabled": True})
        self.assertEqual((status, body["workspace"]["keepHistory"]), (200, True))
        # Its earlier versions were deleted when it was switched off.
        self.assertEqual(self.call("GET", f"{base}/history?path=n.md")[1]["versions"], [])


if __name__ == "__main__":
    unittest.main()
