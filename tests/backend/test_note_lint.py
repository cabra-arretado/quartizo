"""Note checks (backend/note_lint.py): one case per rule, positions, folder-wide rules."""
from __future__ import annotations

import os
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from tests.backend.signing import load_server

load_server()
import note_lint  # noqa: E402
from note_links import LinkIndex  # noqa: E402
from note_lint import Finding, has_errors, lint_bytes, lint_folder  # noqa: E402

ID_A = "11111111-1111-4111-8111-111111111111"
ID_B = "22222222-2222-4222-8222-222222222222"
RANK = "a" + "0" * 31


def ticket(ident: str = ID_A, status: str = "ready", body: str = "# Task\n") -> bytes:
    return f"---\ntype: ticket\nid: {ident}\nstatus: {status}\norder: {RANK}\n---\n{body}".encode()


def codes(findings: list[Finding]) -> list[str]:
    return [f.code for f in findings]


class LintBytesTest(unittest.TestCase):
    def test_clean_notes_have_no_findings(self):
        index = LinkIndex([("a.md", "Alpha"), ("b.md", "Beta")])
        self.assertEqual(lint_bytes("a.md", b"# Alpha\n\n- [ ] do it\nSee [[Beta]].\n", catalog=index, columns=None), [])
        self.assertEqual(lint_bytes("t.md", ticket(body="# T\n- [x] ok\n"), catalog=index, columns=None), [])
        self.assertEqual(lint_bytes("e.md", b"", catalog=None, columns=None), [])

    def test_control_character_has_line_and_column(self):
        found = lint_bytes("a.md", "ok\nhéllo\x07 there\n".encode(), catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.col, f.severity) for f in found], [("control-char", 2, 6, "error")])
        self.assertEqual(found[0].format(), f"a.md:2:6 control-char {found[0].message}")

    def test_tab_lf_cr_are_allowed(self):
        self.assertEqual(lint_bytes("a.md", b"a\tb\nc\n", catalog=None, columns=None), [])
        self.assertEqual(lint_bytes("a.md", b"a\r\nb\r\n", catalog=None, columns=None), [])

    def test_invalid_utf8_position(self):
        found = lint_bytes("a.md", "one\r\ncafé \xff\n".encode("latin-1", "ignore")[:0] + b"one\r\ncaf\xc3\xa9 \xff\n",
                           catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.col) for f in found], [("invalid-utf8", 2, 6)])
        self.assertTrue(has_errors(found))

    def test_mixed_line_endings_point_at_first_odd_ending(self):
        found = lint_bytes("a.md", b"a\r\nb\nc\r\n", catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.col) for f in found], [("mixed-endings", 2, 2)])

    def test_mdsource_diagnostics_are_reported(self):
        bad = b"---\ntype: ticket\nid: nope\nstatus: ready\norder: " + RANK.encode() + b"\n---\n# T\n"
        found = lint_bytes("a.md", bad, catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.severity) for f in found], [("invalid_id", 3, "error")])
        unclosed = lint_bytes("a.md", b"---\ntype: ticket\n", catalog=None, columns=None)
        self.assertEqual(codes(unclosed), ["unclosed_frontmatter"])

    def test_todo_limit_is_a_warning(self):
        many = b"- [ ] x\n" * (note_lint.mdsource.MAX_TODOS_PER_NOTE + 1)
        found = lint_bytes("a.md", many, catalog=None, columns=None)
        self.assertEqual([(f.code, f.severity) for f in found], [("todo_limit", "warning")])
        self.assertFalse(has_errors(found))

    def test_unknown_status(self):
        found = lint_bytes("t.md", ticket(status="blocked"), catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.severity) for f in found], [("unknown-status", 4, "error")])
        self.assertEqual(lint_bytes("t.md", ticket(status="blocked"), catalog=None, columns=["blocked", "done"]), [])
        self.assertEqual(codes(lint_bytes("t.md", ticket(status="ready"), catalog=None, columns=["todo"])), ["unknown-status"])

    def test_dead_and_ambiguous_links(self):
        index = LinkIndex([("a.md", "Same"), ("b.md", "Same"), ("c.md", "Other")])
        text = b"# Me\nfine [[Other]]\nbad [[Missing]] and [[Same|alias]]\n"
        found = lint_bytes("x.md", text, catalog=index, columns=None)
        self.assertEqual([(f.code, f.line, f.col, f.severity) for f in found],
                         [("dead-link", 3, 5, "warning"), ("ambiguous-link", 3, 21, "warning")])
        self.assertIn("a.md", found[1].message)
        self.assertEqual(lint_bytes("x.md", text, catalog=None, columns=None), [])

    def test_links_in_code_are_not_checked(self):
        index = LinkIndex([])
        text = b"`[[nothing]]`\n```\n[[nothing]]\n```\n"
        self.assertEqual(lint_bytes("x.md", text, catalog=index, columns=None), [])

    def test_checkboxes_in_tables_and_fences(self):
        text = (b"# T\n- [ ] real\n```\n- [ ] fenced\n```\n"
                b"| a | b |\n|---|---|\n| - [ ] cell | x |\n")
        found = lint_bytes("a.md", text, catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.col, f.severity) for f in found],
                         [("ignored-checkbox", 4, 3, "warning"), ("ignored-checkbox", 8, 5, "warning")])

    def test_positions_with_crlf_and_non_ascii(self):
        index = LinkIndex([])
        text = "# Título\r\n\r\néè 日本 [[Gone]]\r\n".encode()
        found = lint_bytes("a.md", text, catalog=index, columns=None)
        self.assertEqual([(f.code, f.line, f.col) for f in found], [("dead-link", 3, 7)])
        ctrl = lint_bytes("a.md", "日本\r\né\x01\r\n".encode(), catalog=None, columns=None)
        self.assertEqual([(f.code, f.line, f.col) for f in ctrl], [("control-char", 2, 2)])

    def test_frontmatter_line_with_crlf(self):
        text = ticket(status="blocked").replace(b"\n", b"\r\n")
        found = lint_bytes("t.md", text, catalog=None, columns=None)
        self.assertEqual([(f.code, f.line) for f in found], [("unknown-status", 4)])


class LintFolderTest(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.root = Path(self._tmp.name) / "vault"
        self.root.mkdir()
        self.outside = Path(self._tmp.name) / "outside"
        self.outside.mkdir()
        (self.outside / "x.md").write_bytes(b"# X\n\x01 [[nowhere]]\n")

    def write(self, rel: str, data: bytes | str) -> None:
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data if isinstance(data, bytes) else data.encode())

    def test_clean_folder(self):
        self.write("a.md", "# Alpha\n[[Beta]]\n")
        self.write("sub/b.md", "# Beta\n[[sub/b]]\n")
        self.write("t.md", ticket())
        self.assertEqual(lint_folder(self.root), [])

    def test_duplicate_ticket_ids_in_every_note_involved(self):
        self.write("a.md", ticket(ID_A))
        self.write("b/c.md", ticket(ID_A))
        self.write("d.md", ticket(ID_B))
        found = lint_folder(self.root)
        self.assertEqual([(f.path, f.code, f.line) for f in found],
                         [("a.md", "duplicate-id", 3), ("b/c.md", "duplicate-id", 3)])
        self.assertIn("b/c.md", found[0].message)
        only = lint_folder(self.root, ["a.md"])
        self.assertEqual([f.path for f in only], ["a.md"])
        self.assertEqual(lint_folder(self.root, ["d.md"]), [])

    def test_links_resolve_against_the_folder_and_paths_filter(self):
        self.write("a.md", "# A\n[[B]] [[Nope]]\n")
        self.write("b.md", "# B\n")
        self.write("c.md", "# C\n[[Nope]]\n")
        self.assertEqual([(f.path, f.code) for f in lint_folder(self.root)],
                         [("a.md", "dead-link"), ("c.md", "dead-link")])
        self.assertEqual([f.path for f in lint_folder(self.root, ["c.md"])], ["c.md"])

    def test_columns_apply(self):
        self.write("t.md", ticket(status="blocked"))
        self.assertEqual(codes(lint_folder(self.root)), ["unknown-status"])
        self.assertEqual(lint_folder(self.root, columns=["blocked"]), [])

    def test_ignored_files_are_not_linted_or_cataloged(self):
        self.write(".hidden/x.md", b"\x00")
        self.write(".dot.md", b"\x00")
        self.write("notes.txt", b"\x00")
        self.write("a.md", "# A\n[[x]]\n")
        self.assertEqual(codes(lint_folder(self.root)), ["dead-link"])

    def test_bad_bytes_found_in_folder(self):
        self.write("a.md", b"ok\n\xff\n")
        self.assertEqual(codes(lint_folder(self.root)), ["invalid-utf8"])

    def test_missing_and_outside_paths(self):
        self.assertEqual(codes(lint_folder(self.root, ["nope.md"])), ["unreadable"])
        with self.assertRaises(ValueError):
            lint_folder(self.root, ["../x.md"])


    def test_symlinked_folders_and_files_are_skipped(self):
        self.write("a.md", "# A\n[[X]]\n")
        self.write("sub/b.md", "# B\n")
        (self.root / "ext").symlink_to(self.outside, target_is_directory=True)
        (self.root / "sub" / "deep").symlink_to(self.outside, target_is_directory=True)
        (self.root / "ln.md").symlink_to(self.outside / "x.md")
        self.assertEqual(note_lint.enumerate_notes(self.root), ["a.md", "sub/b.md"])
        self.assertEqual([rel for rel, _ in note_lint.iter_notes(self.root)], ["a.md", "sub/b.md"])
        self.assertEqual([(f.path, f.code) for f in lint_folder(self.root)], [("a.md", "dead-link")])
        # Named explicitly, a note behind a symlink is unreadable, not followed.
        self.assertEqual(codes(lint_folder(self.root, ["ext/x.md", "ln.md"])), ["unreadable", "unreadable"])
        self.assertIsNone(note_lint.read_note_bytes(self.root, "ext/x.md"))
        self.assertIsNone(note_lint.read_note_bytes(self.root, "ln.md"))
        self.assertEqual(note_lint.read_note_bytes(self.root, "sub/b.md"), b"# B\n")

    def test_a_folder_swapped_for_a_symlink_during_the_walk_is_not_followed(self):
        self.write("a.md", "# A\n")
        self.write("sub/b.md", "# B\n")
        real_open_dir_at = note_lint.open_dir_at

        def swap(parent_fd, name):
            if name == "sub":
                os.rename(self.root / "sub", self.root / "moved")
                os.symlink(self.outside, self.root / "sub")
            return real_open_dir_at(parent_fd, name)

        with mock.patch.object(note_lint, "open_dir_at", side_effect=swap):
            self.assertEqual([rel for rel, _ in note_lint.iter_notes(self.root)], ["a.md"])


class FindingTest(unittest.TestCase):
    def test_format_and_has_errors(self):
        warn = Finding("a.md", 2, 3, "dead-link", "warning", "m")
        self.assertEqual(warn.format(), "a.md:2:3 dead-link m")
        self.assertFalse(has_errors([warn]))
        self.assertTrue(has_errors([warn, Finding("a.md", 1, 1, "x", "error", "m")]))
        self.assertFalse(has_errors([]))


if __name__ == "__main__":
    unittest.main()
