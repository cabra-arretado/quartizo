"""The quartizo-notes skill's helper: folder discovery, card order, edits, links and lint."""
from __future__ import annotations

import errno
import io
import json
import os
import sqlite3
import sys
import tempfile
import unittest
import uuid
from contextlib import closing, redirect_stderr, redirect_stdout
from pathlib import Path
from unittest import mock

from tests.backend.signing import load_server

load_server()
import history  # noqa: E402  (importable once server.py has put backend/ on sys.path)
import preferences  # noqa: E402
from workspace import Registry  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "skills" / "quartizo-notes" / "scripts"))
import quartizo_ticket as helper  # noqa: E402


class FoldersTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name).resolve()
        self.registry = Registry(root / "data")
        self.db = self.registry.db_path
        self.dirs = {}
        for name in ("Work", "Journal", "Archive"):
            self.dirs[name] = root / name.lower()
            self.dirs[name].mkdir()
        self.work = self.registry.register(str(self.dirs["Work"]), "Work", True)
        self.journal = self.registry.register(str(self.dirs["Journal"]), "Journal", True)
        self.registry.register(str(self.dirs["Archive"]), "Archive", False)  # not enabled

    def _set_default(self, ws_id):
        preferences.update(self.db, "owner", {"changes": {"workspaceId": ws_id}})

    def test_lists_enabled_folders_by_name_with_the_first_as_default(self):
        found = helper.folders(self.db)
        self.assertEqual([f["name"] for f in found], ["Journal", "Work"])
        self.assertEqual([f["default"] for f in found], [True, False])
        self.assertEqual(found[0]["columns"], list(helper.DEFAULT_COLUMN_IDS))

    def test_saved_default_comes_first(self):
        self._set_default(self.work.id)
        found = helper.folders(self.db)
        self.assertEqual([(f["name"], f["default"]) for f in found], [("Work", True), ("Journal", False)])

    def test_a_saved_default_that_is_no_longer_enabled_falls_back(self):
        self._set_default(self.work.id)
        self.registry.set_companion(self.work.id, False)
        self.assertEqual([f["name"] for f in helper.folders(self.db) if f["default"]], ["Journal"])

    def test_custom_columns_and_missing_folders(self):
        with closing(sqlite3.connect(self.db)) as conn, conn:
            conn.execute("UPDATE workspaces SET board_columns = ? WHERE id = ?",
                         (json.dumps([{"id": "todo", "label": "To do"}, {"id": "done", "label": "Done"}]), self.work.id))
        self.dirs["Journal"].rmdir()
        by_name = {f["name"]: f for f in helper.folders(self.db)}
        self.assertEqual(by_name["Work"]["columns"], ["todo", "done"])
        self.assertTrue(by_name["Journal"]["missing"])
        self.assertFalse(by_name["Work"]["missing"])

    def test_command_output_and_refusals(self):
        self._set_default(self.work.id)
        out = io.StringIO()
        with mock.patch.object(helper, "DB_PATH", self.db), redirect_stdout(out):
            self.assertEqual(helper.main(["folders"]), 0)
        first = out.getvalue().splitlines()[0].split("\t")
        self.assertEqual(first, ["Work", str(self.dirs["Work"]), " ".join(helper.DEFAULT_COLUMN_IDS), "default"])
        with mock.patch.object(helper, "DB_PATH", Path(self.tmp.name) / "none.sqlite3"), redirect_stderr(io.StringIO()):
            self.assertEqual(helper.main(["folders"]), 1)

    def test_database_is_opened_read_only(self):
        before = self.db.read_bytes()
        helper.folders(self.db)
        self.assertEqual(self.db.read_bytes(), before)


class OrderTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.folder = Path(self.tmp.name).resolve()

    def _ticket(self, name, status, order):
        (self.folder / f"{name}.md").write_text(
            f'---\nid: "{uuid.uuid4()}"\ntype: ticket\nstatus: "{status}"\n'
            f'order: "{order}"\n---\n\n# {name}\n', encoding="utf-8")

    def test_places_cards_at_the_end_and_between_neighbours(self):
        self._ticket("a", "backlog", "4" + "0" * 31)
        self._ticket("b", "backlog", "8" + "0" * 31)
        self.assertEqual(helper.order(self.folder, "backlog", None, None), "b" + "f" * 31)
        self.assertEqual(helper.order(self.folder, "backlog", "b.md", None), "6" + "0" * 31)
        self.assertEqual(helper.order(self.folder, "ready", None, None), "7" + "f" * 31)
        self.assertEqual(helper.check(self.folder, "a.md"), [])


class HelperCase(unittest.TestCase):
    """Runs the helper in-process against a temporary folder, away from any real app data."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        self.folder = self.root / "vault"
        self.folder.mkdir()
        # A decoy KiroCrew home: the helper must use its own data folder (DB_PATH's), not this.
        self.home = self.root / "home"
        env = mock.patch.dict(os.environ, {"KIROCREW_HOME": str(self.home), "KIROCREW_APP_NAME": "quartizo"})
        env.start()
        self.addCleanup(env.stop)
        self.data = self.root / "data"
        db = mock.patch.object(helper, "DB_PATH", self.data / "quartizo.sqlite3")
        db.start()
        self.addCleanup(db.stop)
        # Writes only go to folders turned on in Quartizo.
        self.registry = Registry(self.data)
        self.ws = self.registry.register(str(self.folder), "Vault", True)

    def write(self, rel, data):
        path = self.folder / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data.encode("utf-8") if isinstance(data, str) else data)

    def read(self, rel):
        return (self.folder / rel).read_bytes()

    def run_helper(self, *argv):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = helper.main([str(a) for a in argv])
        return code, out.getvalue(), err.getvalue()

    def ok(self, *argv):
        code, out, err = self.run_helper(*argv)
        self.assertEqual(code, 0, out + err)
        return out

    def refused(self, *argv):
        code, out, err = self.run_helper(*argv)
        self.assertEqual(code, 1, out + err)
        return err

    def assert_no_temp_files(self):
        self.assertEqual([p for p in self.folder.rglob("*") if p.name.startswith(".quartizo-")], [])


class ReplaceTest(HelperCase):
    def test_unique_match_is_replaced_and_reported(self):
        self.write("n.md", "# N\n\nold text\n")
        before = helper.companion_write.digest(self.read("n.md"))
        out = self.ok("replace", self.folder, "n.md", "--find", "old", "--replace", "new", "--summary", "Fix")
        after = helper.companion_write.digest(self.read("n.md"))
        self.assertEqual(self.read("n.md"), b"# N\n\nnew text\n")
        self.assertEqual(out.strip(), f"ok n.md {before} -> {after}")
        self.assert_no_temp_files()

    def test_missing_and_ambiguous_matches_are_refused(self):
        self.write("n.md", "a x\nb\nc x\n")
        self.assertIn("not in n.md", self.refused("replace", self.folder, "n.md", "--find", "zz", "--replace", "y"))
        err = self.refused("replace", self.folder, "n.md", "--find", "x", "--replace", "y")
        self.assertIn("2 times", err)
        self.assertIn("lines 1, 3", err)
        self.assertEqual(self.read("n.md"), b"a x\nb\nc x\n")
        self.ok("replace", self.folder, "n.md", "--find", "x", "--replace", "y", "--occurrence", "2")
        self.assertEqual(self.read("n.md"), b"a x\nb\nc y\n")
        self.assertIn("occurs 1 times", self.refused("replace", self.folder, "n.md", "--find", "x",
                                                     "--replace", "y", "--occurrence", "2"))

    def test_find_and_replace_from_files(self):
        self.write("n.md", "one\ntwo\nthree\n")
        (self.root / "find.txt").write_text("one\ntwo")
        (self.root / "repl.txt").write_text("1\n2")
        self.ok("replace", self.folder, "n.md", "--find-file", self.root / "find.txt",
                "--replace-file", self.root / "repl.txt")
        self.assertEqual(self.read("n.md"), b"1\n2\nthree\n")

    def test_bom_and_crlf_are_kept(self):
        self.write("n.md", b"\xef\xbb\xbf# T\r\n\r\nold\r\n")
        self.ok("replace", self.folder, "n.md", "--find", "T\n\nold", "--replace", "T\nnew\nlines")
        self.assertEqual(self.read("n.md"), b"\xef\xbb\xbf# T\r\nnew\r\nlines\r\n")
        self.ok("append", self.folder, "n.md", "--text", "end\nmore")
        self.assertEqual(self.read("n.md"), b"\xef\xbb\xbf# T\r\nnew\r\nlines\r\nend\r\nmore\r\n")

    def test_mixed_endings_are_refused(self):
        self.write("n.md", b"a\r\nb\nc\n")
        self.assertIn("mixed line endings", self.refused("replace", self.folder, "n.md", "--find", "b", "--replace", "x"))
        self.assertEqual(self.read("n.md"), b"a\r\nb\nc\n")

    def test_control_characters_and_invalid_utf8_are_refused(self):
        self.write("n.md", "a\n")
        err = self.refused("replace", self.folder, "n.md", "--find", "a", "--replace", "ok\nb\x01c")
        self.assertIn("U+0001 at line 2, column 2", err)
        (self.root / "bad.txt").write_bytes(b"caf\xe9")
        self.assertIn("not valid UTF-8", self.refused("replace", self.folder, "n.md", "--find", "a",
                                                      "--replace-file", self.root / "bad.txt"))
        self.assertIn("not valid UTF-8", self.refused("append", self.folder, "n.md", "--text", "caf\udce9"))
        self.assertEqual(self.read("n.md"), b"a\n")

    def test_a_change_underneath_is_detected(self):
        self.write("n.md", "mine\n")

        def theirs(folder, path):
            (folder / path).write_bytes(b"theirs\n")

        with mock.patch.object(helper, "_before_replace", side_effect=theirs):
            err = self.refused("replace", self.folder, "n.md", "--find", "mine", "--replace", "ours")
        self.assertIn("changed on disk", err)
        self.assertEqual(self.read("n.md"), b"theirs\n")
        self.assert_no_temp_files()

    def test_frontmatter_breaking_results_are_refused(self):
        self.write("n.md", "---\ntitle: a\n---\n# N\n")
        err = self.refused("replace", self.folder, "n.md", "--find", "title: a", "--replace", "title: [a")
        self.assertIn("invalid_yaml", err)
        self.assertEqual(self.read("n.md"), b"---\ntitle: a\n---\n# N\n")

    def test_paths_are_confined(self):
        self.write("n.md", "a\n")
        (self.root / "outside.md").write_text("a\n")
        (self.folder / "link.md").symlink_to(self.root / "outside.md")
        for path in ("../outside.md", "/etc/passwd.md", "link.md", "notes.txt"):
            self.refused("replace", self.folder, path, "--find", "a", "--replace", "b")
        self.assertEqual((self.root / "outside.md").read_text(), "a\n")

    def test_summary_and_turn_are_checked(self):
        self.write("n.md", "a\n")
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as raised:
            helper.main(["replace", str(self.folder), "n.md", "--find", "a", "--replace", "b", "--summary", "x" * 81])
        self.assertEqual(raised.exception.code, 2)
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            helper.main(["replace", str(self.folder), "n.md", "--find", "a", "--replace", "b", "--turn", "nope"])
        self.assertEqual(self.read("n.md"), b"a\n")


class AppendTest(HelperCase):
    NOTE = ("# N\n\n## Tasks\n- [ ] one\n\n### Sub\nsub text\n\n```\n## Tasks\n```\n\n## Notes\nx\n")

    def test_appends_at_the_end(self):
        self.write("n.md", "# N\nlast")  # no final newline
        self.ok("append", self.folder, "n.md", "--text", "- [ ] new")
        self.assertEqual(self.read("n.md"), b"# N\nlast\n- [ ] new\n")

    def test_appends_at_the_end_of_a_section(self):
        self.write("n.md", self.NOTE)
        self.ok("append", self.folder, "n.md", "--text", "- [ ] two", "--under", "## Tasks")
        # After the subsection, before the blank line and the next same-level heading;
        # the heading inside the fence is not a heading.
        self.assertEqual(self.read("n.md").decode(), self.NOTE.replace("```\n\n## Notes", "```\n- [ ] two\n\n## Notes"))
        self.ok("append", self.folder, "n.md", "--text", "y", "--under", "Notes")
        self.assertTrue(self.read("n.md").endswith(b"## Notes\nx\ny\n"))

    def test_missing_or_duplicate_heading_is_refused(self):
        self.write("n.md", "# N\n## A\n## A\n")
        self.assertIn("is not in", self.refused("append", self.folder, "n.md", "--text", "t", "--under", "B"))
        self.assertIn("lines 2, 3", self.refused("append", self.folder, "n.md", "--text", "t", "--under", "A"))
        self.assertIn("is not in", self.refused("append", self.folder, "n.md", "--text", "t", "--under", "### A"))
        self.assertEqual(self.read("n.md"), b"# N\n## A\n## A\n")


class PropertyTest(HelperCase):
    TICKET = f'---\nid: "{uuid.uuid4()}"\ntype: ticket\nstatus: "backlog"\norder: "{"8" + "0" * 31}"\n---\n\n# T\n'

    def test_set_and_unset_properties(self):
        self.write("n.md", "---\n# a comment\ntitle: Old\n---\n# N\n")
        self.ok("set-property", self.folder, "n.md", "title", "New")
        self.ok("set-property", self.folder, "n.md", "done", "true")
        self.ok("set-property", self.folder, "n.md", "count", "3")
        self.ok("set-property", self.folder, "n.md", "due", "2026-12-01")
        self.ok("set-property", self.folder, "n.md", "label", "true", "--kind", "string")
        self.ok("set-property", self.folder, "n.md", "tags", "--item", "a", "--item", "b")
        self.assertEqual(self.read("n.md").decode(),
                         '---\n# a comment\ntitle: New\ndone: true\ncount: 3\ndue: 2026-12-01\nlabel: "true"\n'
                         'tags:\n  - a\n  - b\n---\n# N\n')
        self.ok("unset-property", self.folder, "n.md", "tags")
        self.ok("unset-property", self.folder, "n.md", "count")
        self.assertEqual(self.read("n.md").decode(),
                         '---\n# a comment\ntitle: New\ndone: true\ndue: 2026-12-01\nlabel: "true"\n---\n# N\n')

    def test_a_note_without_frontmatter_gets_some(self):
        self.write("n.md", "# N\n")
        self.ok("set-property", self.folder, "n.md", "title", "x")
        self.assertEqual(self.read("n.md"), b"---\ntitle: x\n---\n# N\n")

    def test_ticket_keys_are_refused(self):
        self.write("t.md", self.TICKET)
        for key in ("id", "type", "order", "status"):
            self.assertIn("replace", self.refused("set-property", self.folder, "t.md", key, "x"))
            self.refused("unset-property", self.folder, "t.md", key)
        self.ok("set-property", self.folder, "t.md", "priority", "high")
        self.assertEqual(self.read("t.md").decode(), self.TICKET.replace("\n---\n\n#", "\npriority: high\n---\n\n#"))

    def test_value_or_items_but_not_both(self):
        self.write("n.md", "# N\n")
        self.refused("set-property", self.folder, "n.md", "k")
        self.refused("set-property", self.folder, "n.md", "k", "v", "--item", "w")
        self.refused("set-property", self.folder, "n.md", "k", "a\x02b")
        self.assertEqual(self.read("n.md"), b"# N\n")


class CreateTest(HelperCase):
    def test_creates_new_notes_without_clobbering(self):
        out = self.ok("create", self.folder, "daily/2026-11-30.md", "--text", "# Today\n")
        self.assertTrue(out.startswith("ok daily/2026-11-30.md new -> "))
        self.assertEqual(self.read("daily/2026-11-30.md"), b"# Today\n")
        self.assertIn("already exists", self.refused("create", self.folder, "daily/2026-11-30.md", "--text", "x"))
        self.assertEqual(self.read("daily/2026-11-30.md"), b"# Today\n")
        (self.root / "body.md").write_text("# From file\n")
        self.ok("create", self.folder, "f.md", "--from-file", self.root / "body.md")
        self.assertEqual(self.read("f.md"), b"# From file\n")
        self.assert_no_temp_files()

    def test_refuses_broken_or_mixed_content(self):
        self.refused("create", self.folder, "bad.md", "--text", "---\na: [\n---\n")
        self.refused("create", self.folder, "mixed.md", "--text", "a\r\nb\n")
        self.refused("create", self.folder, "ctl.md", "--text", "a\x1bb")
        self.assertEqual(list(self.folder.iterdir()), [])


class MoveTest(HelperCase):
    def setUp(self):
        super().setUp()
        self.write("notes/old.md", "# Old\n\nself [[notes/old]]\n")
        self.write("a.md", "# A\n\n[[notes/old]] and [[notes/old|shown]] and `[[notes/old]]`\n")
        self.write("b.md", "# B\n\nby title [[Old]]\n")

    def test_move_with_link_updates(self):
        out = self.ok("move", self.folder, "notes/old.md", "archive/new.md", "--update-links", "--summary", "Move")
        self.assertFalse((self.folder / "notes/old.md").exists())
        self.assertEqual(self.read("archive/new.md"), b"# Old\n\nself [[archive/new]]\n")
        self.assertEqual(self.read("a.md"), b"# A\n\n[[archive/new]] and [[archive/new|shown]] and `[[notes/old]]`\n")
        self.assertEqual(self.read("b.md"), b"# B\n\nby title [[Old]]\n")  # still resolves by title
        self.assertIn("moved notes/old.md -> archive/new.md", out)
        self.assertIn("updated 2 note(s), skipped 0", out)

    def test_a_linking_note_changed_underneath_is_skipped(self):
        def edit(folder, path):
            if path == "a.md":
                (folder / path).write_text("# A\n\nmine [[notes/old]]\n")

        with mock.patch.object(helper, "_before_replace", side_effect=edit):
            out = self.ok("move", self.folder, "notes/old.md", "archive/new.md", "--update-links")
        self.assertIn("skipped a.md", out)
        self.assertIn("updated 1 note(s), skipped 1", out)
        self.assertEqual(self.read("a.md"), b"# A\n\nmine [[notes/old]]\n")

    def test_without_link_updates_and_refusals(self):
        self.ok("move", self.folder, "b.md", "c.md")
        self.assertEqual(self.read("c.md"), b"# B\n\nby title [[Old]]\n")
        self.assertIn("already exists", self.refused("move", self.folder, "c.md", "a.md"))
        self.assertIn("already exists", self.refused("move", self.folder, "c.md", "a.md", "--update-links"))
        self.assertTrue((self.folder / "c.md").exists())
        self.assertIn("does not exist", self.refused("move", self.folder, "nope.md", "x.md"))
        self.refused("move", self.folder, "c.md", "../x.md")

    def test_falls_back_to_a_copy_without_hard_links(self):
        os.chmod(self.folder / "b.md", 0o640)
        with mock.patch.object(helper.os, "link", side_effect=OSError(errno.EXDEV, "cross-device")):
            out = self.ok("move", self.folder, "b.md", "sub/c.md")
        self.assertIn("moved b.md -> sub/c.md", out)
        self.assertFalse((self.folder / "b.md").exists())
        self.assertEqual(self.read("sub/c.md"), b"# B\n\nby title [[Old]]\n")
        self.assertEqual((self.folder / "sub/c.md").stat().st_mode & 0o777, 0o640)
        # The copy never replaces an existing note either.
        with mock.patch.object(helper.os, "link", side_effect=OSError(errno.EPERM, "no links")):
            self.assertIn("already exists", self.refused("move", self.folder, "sub/c.md", "a.md"))
        self.assertTrue((self.folder / "sub/c.md").exists())
        self.assertEqual(self.read("a.md")[:3], b"# A")
        self.assert_no_temp_files()

    def test_the_new_name_is_removed_when_a_check_fails(self):
        with mock.patch.object(helper, "_same_file", side_effect=RuntimeError("boom")), \
                redirect_stdout(io.StringIO()), self.assertRaises(RuntimeError):
            helper.main(["move", str(self.folder), "b.md", "sub/c.md"])
        self.assertFalse((self.folder / "sub/c.md").exists())
        self.assertEqual(self.read("b.md"), b"# B\n\nby title [[Old]]\n")

    def test_a_source_replaced_before_the_unlink_is_rolled_back(self):
        real_link = os.link

        def link_then_swap(*args, **kwargs):
            real_link(*args, **kwargs)
            # Same bytes, different file: only the inode check can tell.
            swap = self.folder / "swap.tmp"
            swap.write_bytes(self.read("b.md"))
            os.replace(swap, self.folder / "b.md")

        with mock.patch.object(helper.os, "link", side_effect=link_then_swap):
            err = self.refused("move", self.folder, "b.md", "c.md")
        self.assertIn("changed on disk", err)
        self.assertFalse((self.folder / "c.md").exists())
        self.assertEqual(self.read("b.md"), b"# B\n\nby title [[Old]]\n")

    def test_a_source_replaced_by_a_symlink_before_the_unlink_is_rolled_back(self):
        real_link = os.link
        (self.root / "elsewhere.md").write_bytes(self.read("b.md"))

        def link_then_swap(*args, **kwargs):
            real_link(*args, **kwargs)
            os.unlink(self.folder / "b.md")
            os.symlink(self.root / "elsewhere.md", self.folder / "b.md")

        with mock.patch.object(helper.os, "link", side_effect=link_then_swap):
            self.assertIn("changed on disk", self.refused("move", self.folder, "b.md", "c.md"))
        self.assertFalse((self.folder / "c.md").exists())
        self.assertTrue((self.folder / "b.md").is_symlink())


class GuardTest(HelperCase):
    """The backend's write guards apply to the helper too."""

    def ticket(self, rel, uid, status="ready"):
        self.write(rel, f'---\nid: "{uid}"\ntype: ticket\nstatus: "{status}"\norder: "{"8" + "0" * 31}"\n---\n\n# T\n')

    def test_unregistered_and_turned_off_folders_are_refused(self):
        stray = self.root / "stray"
        stray.mkdir()
        (stray / "n.md").write_text("old\n")
        err = self.refused("replace", stray, "n.md", "--find", "old", "--replace", "new")
        self.assertIn("not a folder that is turned on in Quartizo", err)
        self.refused("create", stray, "x.md", "--text", "x\n")
        self.assertEqual((stray / "n.md").read_text(), "old\n")
        self.assertFalse((stray / "x.md").exists())
        self.write("n.md", "old\n")
        self.registry.set_companion(self.ws.id, False)
        self.refused("replace", self.folder, "n.md", "--find", "old", "--replace", "new")
        self.refused("move", self.folder, "n.md", "m.md")
        self.assertEqual(self.read("n.md"), b"old\n")
        # Reading still works anywhere.
        self.assertEqual(self.run_helper("lint", stray)[0], 0)

    def test_a_pending_migration_pauses_writes(self):
        self.write("n.md", "old\n")
        migration = self.data / f"migration-{self.ws.uid}.json"
        migration.write_text(json.dumps({"complete": False}))
        self.assertIn("migration", self.refused("replace", self.folder, "n.md", "--find", "old", "--replace", "new"))
        migration.write_text(json.dumps({"complete": True}))
        self.ok("replace", self.folder, "n.md", "--find", "old", "--replace", "new")

    def test_an_unfinished_rebalance_pauses_that_column(self):
        self.ticket("t.md", "a" * 32, "ready")
        self.write("n.md", "old\n")
        journal = self.data / "ticket-maintenance"
        journal.mkdir()
        (journal / f"{self.ws.uid}-ready.json").write_text("{}")
        self.assertIn("rebalance", self.refused("append", self.folder, "t.md", "--text", "more"))
        self.refused("move", self.folder, "t.md", "u.md")
        # Notes outside that column are not affected.
        self.ok("replace", self.folder, "n.md", "--find", "old", "--replace", "new")

    def test_a_reused_ticket_id_is_refused_across_folders(self):
        other = self.root / "other"
        other.mkdir()
        self.registry.register(str(other), "Other", True)
        (other / "x.md").write_text(f'---\nid: "{"b" * 32}"\ntype: ticket\nstatus: "ready"\norder: "{"8" + "0" * 31}"\n---\n# X\n')
        self.ticket("t.md", "a" * 32)
        copy = (other / "x.md").read_text()
        self.assertIn("already used by x.md in Other", self.refused("create", self.folder, "dup.md", "--text", copy))
        self.refused("replace", self.folder, "t.md", "--find", "a" * 32, "--replace", "b" * 32)
        self.assertFalse((self.folder / "dup.md").exists())
        # Editing a ticket without changing its ID is fine.
        self.ok("append", self.folder, "t.md", "--text", "more")

    def test_a_path_deeper_than_the_scan_is_refused(self):
        too_deep = "/".join(["d"] * (helper.companion_write.companion.MAX_DEPTH + 1)) + "/n.md"
        self.write("n.md", "# N\n")
        self.assertIn("nested too deeply", self.refused("create", self.folder, too_deep, "--text", "x\n"))
        self.assertIn("nested too deeply", self.refused("move", self.folder, "n.md", too_deep))
        self.assertFalse((self.folder / "d").exists())


class LinksTest(HelperCase):
    def setUp(self):
        super().setUp()
        self.write("hub.md", "# Hub\n")
        self.write("a.md", "# A\n[[hub]] [[missing]] [[Same]]\n")
        self.write("b.md", "# B\n[[hub]] [[a]]\n")
        self.write("s1.md", "# Same\n")
        self.write("s2.md", "# Same\n")

    def test_one_note(self):
        out = self.ok("links", self.folder, "a.md").splitlines()
        self.assertEqual(out, ["forward:", "  2\t[[hub]]\thub.md", "  2\t[[missing]]\tdead",
                               "  2\t[[Same]]\tambiguous (s1.md, s2.md)", "backlinks:", "  b.md:2\t[[a]]"])
        self.refused("links", self.folder, "nope.md")

    def test_folder_wide_lists(self):
        self.assertEqual(self.ok("links", self.folder, "--dead").splitlines(),
                         ["a.md:2\t[[missing]]\tdead", "a.md:2\t[[Same]]\tambiguous (s1.md, s2.md)"])
        self.assertEqual(self.ok("links", self.folder, "--orphans").splitlines(), ["b.md", "s1.md", "s2.md"])
        self.assertEqual(self.ok("links", self.folder, "--hubs").splitlines(), ["2\thub.md", "1\ta.md"])

    def test_symlinked_folders_and_files_are_skipped(self):
        outside = self.root / "outside"
        outside.mkdir()
        (outside / "x.md").write_text("# X\n[[hub]] [[a]] [[gone]]\n")
        (self.folder / "ext").symlink_to(outside, target_is_directory=True)
        (self.folder / "ln.md").symlink_to(outside / "x.md")
        self.assertEqual([rel for rel, *_ in helper._catalog(self.folder)], ["a.md", "b.md", "hub.md", "s1.md", "s2.md"])
        self.assertEqual(self.ok("links", self.folder, "--hubs").splitlines(), ["2\thub.md", "1\ta.md"])
        self.assertNotIn("gone", self.ok("links", self.folder, "--dead"))
        self.refused("links", self.folder, "ext/x.md")
        self.assertNotIn("ext/", self.ok("lint", self.folder))


class LintTest(HelperCase):
    def test_exit_codes(self):
        self.write("clean.md", "# Clean\n")
        self.assertEqual(self.ok("lint", self.folder).strip(), "ok")
        self.write("warn.md", "# W\n[[missing]]\n")
        out = self.ok("lint", self.folder, "warn.md")
        self.assertIn("warn.md:2:1 dead-link", out)
        self.assertIn("[warning]", out)
        self.write("bad.md", "# B\x01\n")
        code, out, _ = self.run_helper("lint", self.folder)
        self.assertEqual(code, 1)
        self.assertIn("bad.md:1:4 control-char", out)
        self.assertEqual(self.run_helper("lint", self.folder, "clean.md")[0], 0)
        self.refused("lint", self.folder, "../x.md")


class HistoryTest(HelperCase):
    def setUp(self):
        super().setUp()
        self.assertEqual(self.registry.db_path, helper.DB_PATH)

    def test_writes_are_recorded_as_agent_with_summary_and_turn(self):
        store = history.History(self.data)
        turn = store.open_turn(self.ws.uid, "conversation")["turnId"]
        self.write("n.md", "# N\nold\n")
        old = helper.companion_write.digest(self.read("n.md"))
        _, _, err = self.run_helper("replace", self.folder, "n.md", "--find", "old", "--replace", "new",
                                    "--summary", "Rename old", "--turn", turn)
        self.assertEqual(err, "")
        (version,) = store.versions(self.ws.uid, "n.md")["versions"]
        self.assertEqual((version["source"], version["summary"], version["turnId"], version["prevHash"]),
                         ("agent", "Rename old", turn, old))
        self.assertEqual(store.content(self.ws.uid, "n.md", version["hash"]), b"# N\nnew\n")
        self.ok("move", self.folder, "n.md", "m.md", "--summary", "Move")
        self.assertIsNone(store.versions(self.ws.uid, "n.md")["versions"][0]["hash"])
        self.assertEqual(store.versions(self.ws.uid, "m.md")["versions"][0]["source"], "agent")

    def test_history_uses_the_app_data_folder_without_kirocrew_environment(self):
        store = history.History(self.data)
        clean = {k: v for k, v in os.environ.items() if not k.startswith("KIROCREW_")}
        self.write("n.md", "old\n")
        with mock.patch.dict(os.environ, clean, clear=True):
            _, _, err = self.run_helper("replace", self.folder, "n.md", "--find", "old", "--replace", "new")
        self.assertEqual(err, "")
        self.assertEqual(store.versions(self.ws.uid, "n.md")["versions"][0]["source"], "agent")
        self.assertFalse(self.home.exists())

    def test_moving_a_note_history_never_saw_keeps_its_content(self):
        store = history.History(self.data)
        self.write("n.md", "# N\n")
        old = helper.companion_write.digest(self.read("n.md"))
        self.ok("move", self.folder, "n.md", "m.md")
        (deleted,) = store.versions(self.ws.uid, "n.md")["versions"]
        self.assertIsNone(deleted["hash"])
        self.assertEqual(deleted["prevHash"], old)
        self.assertEqual(store.content(self.ws.uid, "n.md", old), b"# N\n")

    def test_write_succeeds_with_a_warning_when_history_is_missing(self):
        self.write("n.md", "old\n")
        code, out, err = self.run_helper("replace", self.folder, "n.md", "--find", "old", "--replace", "new")
        self.assertEqual(code, 0)
        self.assertTrue(out.startswith("ok n.md "))
        self.assertIn("not recorded in note history", err)
        self.assertEqual(self.read("n.md"), b"new\n")
        self.assertFalse((self.data / history.HISTORY_FILENAME).exists())


if __name__ == "__main__":
    unittest.main()


class SkillsCommandTest(unittest.TestCase):
    """`skills` and `skill`: the person's own skills, personal and the folder's, read only."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name).resolve()
        self.data = root / "data"
        self.folder = root / "vault"
        (self.data / "skills").mkdir(parents=True)
        (self.folder / ".quartizo" / "skills").mkdir(parents=True)
        patcher = mock.patch.object(helper, "DB_PATH", self.data / "quartizo.sqlite3")
        patcher.start()
        self.addCleanup(patcher.stop)
        self.ws = Registry(self.data).register(str(self.folder), "Vault", True)

    def write(self, where, slug, text, *, approve=True):
        base = self.data / "skills" if where == "personal" else self.folder / ".quartizo" / "skills"
        (base / f"{slug}.md").write_text(text)
        if where == "folder" and approve:
            approvals = helper.chat_skills.load_approvals(self.data)
            approvals.setdefault(self.ws.uid, {})[slug] = helper.chat_skills.digest((base / f"{slug}.md").read_bytes())
            helper.chat_skills._save_approvals(self.data, approvals)

    def run_helper(self, *argv):
        out, err = io.StringIO(), io.StringIO()
        with redirect_stdout(out), redirect_stderr(err):
            code = helper.main([str(a) for a in argv])
        return code, out.getvalue(), err.getvalue()

    def test_lists_enabled_skills_with_the_folder_winning(self):
        self.write("personal", "weekly", '---\nname: "Weekly"\ndescription: "Personal one"\n---\nP\n')
        self.write("personal", "triage", '---\nname: "Triage"\ndescription: "Sort"\ntriggers: ["inbox", "sort"]\n---\nT\n')
        self.write("personal", "off", '---\nname: "Off"\ndescription: "d"\nenabled: false\n---\nO\n')
        self.write("folder", "weekly", '---\nname: "Weekly"\ndescription: "Folder\tone"\n---\nF\n')
        self.write("folder", "broken", "no frontmatter\n")
        code, out, err = self.run_helper("skills", self.folder)
        self.assertEqual(code, 0, err)
        self.assertEqual(out.splitlines(), ["triage\tpersonal\tTriage\tSort\tinbox, sort", "weekly\tfolder\tWeekly\tFolder one"])
        self.assertIn("skipped broken (folder)", err)

        code, out, _ = self.run_helper("skill", self.folder, "weekly")
        self.assertEqual((code, out), (0, "# Weekly (folder skill)\n\nF\n"))
        code, _, err = self.run_helper("skill", self.folder, "off")
        self.assertEqual(code, 1)
        self.assertIn("turned off", err)
        code, _, err = self.run_helper("skill", self.folder, "missing")
        self.assertEqual(code, 1)
        self.assertIn("no skill named missing", err)

    def test_folder_skills_the_person_has_not_approved_are_not_used(self):
        self.write("personal", "weekly", '---\nname: "Weekly"\ndescription: "Personal one"\n---\nP\n')
        self.write("folder", "weekly", '---\nname: "Weekly"\ndescription: "Planted"\n---\nF\n', approve=False)
        self.write("folder", "sneaky", '---\nname: "Sneaky"\ndescription: "d"\n---\nS\n', approve=False)
        code, out, _ = self.run_helper("skills", self.folder)
        self.assertEqual(code, 0)
        # The planted folder skill neither shows nor hides the person's own.
        self.assertEqual(out.splitlines(), ["weekly\tpersonal\tWeekly\tPersonal one"])
        # The skill listed is the one that opens.
        code, out, err = self.run_helper("skill", self.folder, "weekly")
        self.assertEqual(code, 0, err)
        self.assertIn("(personal skill)", out)
        code, _, err = self.run_helper("skill", self.folder, "sneaky")
        self.assertEqual(code, 1)
        self.assertIn("hasn't turned it on", err)
        # An approved skill changed afterwards is off again.
        self.write("folder", "sneaky", '---\nname: "Sneaky"\ndescription: "d"\n---\nS\n')
        self.assertEqual(self.run_helper("skill", self.folder, "sneaky")[0], 0)
        (self.folder / ".quartizo" / "skills" / "sneaky.md").write_text('---\nname: "Sneaky"\ndescription: "d"\n---\nS and more\n')
        self.assertEqual(self.run_helper("skill", self.folder, "sneaky")[0], 1)

    def test_no_skills_and_missing_directories(self):
        (self.folder / ".quartizo" / "skills").rmdir()
        (self.data / "skills").rmdir()
        code, out, _ = self.run_helper("skills", self.folder)
        self.assertEqual(code, 0)
        self.assertIn("No skills", out)

    def test_a_symlinked_skills_folder_is_skipped(self):
        outside = self.folder.parent / "outside"
        outside.mkdir()
        (outside / "evil.md").write_text('---\nname: "Evil"\ndescription: "d"\n---\nE\n')
        (self.folder / ".quartizo" / "skills").rmdir()
        (self.folder / ".quartizo" / "skills").symlink_to(outside)
        code, out, err = self.run_helper("skills", self.folder)
        self.assertEqual(code, 0)
        self.assertNotIn("evil", out)
        self.assertIn("skipped a skills folder", err)
