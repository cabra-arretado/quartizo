"""In-place frontmatter property reads and patches (frontmatter_patch)."""

from __future__ import annotations

import unittest

from tests.backend.signing import load_server

load_server()
import frontmatter_patch as fp  # noqa: E402
import mdsource  # noqa: E402
from workspace import ApiError  # noqa: E402

NOTE = (
    b"---\n"
    b"# leading comment\n"
    b"title: Hello # trailing\n"
    b"single: 'quoted'\n"
    b"double: \"quoted\"\n"
    b"count: 3\n"
    b"ratio: 1.5\n"
    b"flag: true\n"
    b"due: 2026-01-01\n"
    b"tags:\n"
    b"  - a\n"
    b"  - b\n"
    b"flow: [x, y]\n"
    b"nested:\n"
    b"  inner: 1\n"
    b"last: end\n"
    b"---\n"
    b"# Body\n\n- [ ] todo\n"
)

TICKET = (
    '---\nid: "' + "a" * 32 + '"\ntype: ticket\nstatus: ready\norder: "' + "7" * 32 + '"\nowner: me\n---\n# T\n'
).encode()


def props(data: bytes) -> dict:
    return {p["key"]: p for p in fp.read_properties("n.md", data)}


class ReadTests(unittest.TestCase):
    def test_kinds_and_values(self):
        got = props(NOTE)
        self.assertEqual(
            {k: (p["kind"], p["value"]) for k, p in got.items()},
            {
                "title": ("string", "Hello"),
                "single": ("string", "quoted"),
                "double": ("string", "quoted"),
                "count": ("number", 3),
                "ratio": ("number", 1.5),
                "flag": ("bool", True),
                "due": ("date", "2026-01-01"),
                "tags": ("list", ["a", "b"]),
                "flow": ("list", ["x", "y"]),
                "nested": ("other", None),
                "last": ("string", "end"),
            },
        )
        self.assertEqual(list(got), ["title", "single", "double", "count", "ratio", "flag", "due", "tags", "flow",
                                     "nested", "last"])
        self.assertFalse(got["nested"]["editable"])
        self.assertEqual(got["nested"]["reason"], "edit_in_raw")
        self.assertTrue(all(p["editable"] for k, p in got.items() if k != "nested"))

    def test_ticket_protected_and_status(self):
        got = props(TICKET)
        for key in ("id", "type", "order"):
            self.assertEqual((got[key]["editable"], got[key]["reason"]), (False, "ticket_identity"))
        self.assertEqual((got["status"]["editable"], got["status"]["reason"]), (False, "ticket_status"))
        self.assertTrue(got["owner"]["editable"])

    def test_no_frontmatter_and_unreadable(self):
        self.assertEqual(fp.read_properties("n.md", b"# just a body\n"), [])
        with self.assertRaises(ApiError) as caught:
            fp.read_properties("n.md", b"---\na: [1\n---\n")
        self.assertEqual(caught.exception.code, "invalid_metadata")


class PatchTests(unittest.TestCase):
    def patched(self, data=NOTE, set=None, unset=None, **kw):
        result = fp.patch("n.md", data, set or {}, unset or [], **kw)
        self.assertFalse(mdsource.parse_note("n.md", result).diagnostics)
        return result

    def refuse(self, code, data=NOTE, set=None, unset=None, **kw):
        with self.assertRaises(ApiError) as caught:
            fp.patch("n.md", data, set or {}, unset or [], **kw)
        self.assertEqual(caught.exception.code, code)
        return caught.exception

    def assertOnlyChanged(self, before: bytes, after: bytes, old: bytes, new: bytes):
        self.assertEqual(before.count(old), 1)
        self.assertEqual(after, before.replace(old, new))

    def test_each_kind(self):
        cases = [
            ("title", "World", b"title: Hello #", b"title: World #"),
            ("count", 42, b"count: 3\n", b"count: 42\n"),
            ("ratio", -0.25, b"ratio: 1.5\n", b"ratio: -0.25\n"),
            ("flag", False, b"flag: true\n", b"flag: false\n"),
            ("due", "2027-12-31", b"due: 2026-01-01\n", b"due: 2027-12-31\n"),
            ("tags", ["c", "d"], b"tags:\n  - a\n  - b\n", b"tags:\n  - c\n  - d\n"),
            ("flow", ["z", "w"], b"flow: [x, y]\n", b"flow: [z, w]\n"),
        ]
        for key, value, old, new in cases:
            with self.subTest(key=key):
                after = self.patched(set={key: value})
                self.assertOnlyChanged(NOTE, after, old, new)
                self.assertEqual(props(after)[key]["value"], value)

    def test_quoting_style_kept(self):
        after = self.patched(set={"single": "it's", "double": 'say "hi"', "title": "plain"})
        self.assertIn(b"single: 'it''s'\n", after)
        self.assertIn(b'double: "say \\"hi\\""\n', after)
        self.assertIn(b"title: plain # trailing\n", after)

    def test_values_needing_quotes(self):
        for value in ("true", "1", "2026-01-01", "null", " padded ", "a: b", "x # y", "yes", "[a]", "-", "", "~",
                      "line\nbreak", "tab\there"):
            with self.subTest(value=value):
                after = self.patched(set={"title": value}, kinds={"title": "string"})
                self.assertEqual(props(after)["title"], {"key": "title", "kind": "string", "value": value,
                                                         "editable": True, "reason": None})
                self.assertIn(b'title: "', after)

    def test_date_string_kept_as_string_on_string_property(self):
        after = self.patched(set={"title": "2026-01-01"})
        self.assertEqual(props(after)["title"]["kind"], "string")
        new = self.patched(set={"when": "2026-01-01", "label": "2026-01-01"}, kinds={"label": "string"})
        self.assertEqual((props(new)["when"]["kind"], props(new)["label"]["kind"]), ("date", "string"))

    def test_add_at_end_with_mapping_indentation(self):
        after = self.patched(set={"new": "v", "list": ["p", "q"], "empty": []})
        self.assertOnlyChanged(NOTE, after, b"last: end\n---", b"last: end\nnew: v\nlist:\n  - p\n  - q\nempty: []\n---")
        indented = b"---\n  a: 1\n  b: 2\n---\nbody\n"
        self.assertEqual(self.patched(indented, set={"c": 3}), b"---\n  a: 1\n  b: 2\n  c: 3\n---\nbody\n")

    def test_add_before_explicit_document_end(self):
        data = b"---\na: 1\n...\n---\nbody\n"
        self.assertEqual(self.patched(data, set={"b": 2}), b"---\na: 1\nb: 2\n...\n---\nbody\n")

    def test_create_frontmatter_keeping_bom_and_crlf(self):
        self.assertEqual(self.patched(b"\xef\xbb\xbf# T\r\nbody\r\n", set={"a": "x"}),
                         b"\xef\xbb\xbf---\r\na: x\r\n---\r\n# T\r\nbody\r\n")
        self.assertEqual(self.patched(b"", set={"a": 1}), b"---\na: 1\n---\n")
        self.assertEqual(fp.patch("n.md", b"body\n", {}, ["missing"]), b"body\n")

    def test_crlf_and_bom_kept(self):
        data = b"\xef\xbb\xbf" + NOTE.replace(b"\n", b"\r\n")
        after = self.patched(data, set={"tags": ["z"], "new": True, "title": "T"}, unset=["count"])
        self.assertTrue(after.startswith(b"\xef\xbb\xbf---\r\n"))
        self.assertNotIn(b"\n", after.replace(b"\r\n", b""))
        self.assertIn(b"tags:\r\n  - z\r\nflow", after)
        self.assertIn(b"last: end\r\nnew: true\r\n---\r\n", after)
        self.assertNotIn(b"count", after)

    def test_remove_scalar_and_block_list(self):
        after = self.patched(unset=["title", "tags"])
        self.assertEqual(after, NOTE.replace(b"title: Hello # trailing\n", b"").replace(b"tags:\n  - a\n  - b\n", b""))
        self.assertEqual(list(props(after)), ["single", "double", "count", "ratio", "flag", "due", "flow", "nested",
                                              "last"])

    def test_remove_nested_mapping_and_empty_value(self):
        self.assertEqual(self.patched(unset=["nested"]), NOTE.replace(b"nested:\n  inner: 1\n", b""))
        data = b"---\na:\n# keep\nb: 1\n---\n"
        self.assertEqual(self.patched(data, unset=["a"]), b"---\n# keep\nb: 1\n---\n")
        self.assertEqual(self.patched(data, set={"a": "x"}), b"---\na: x\n# keep\nb: 1\n---\n")

    def test_shape_changes(self):
        self.assertOnlyChanged(NOTE, self.patched(set={"tags": "one"}), b"tags:\n  - a\n  - b\n", b"tags: one\n")
        self.assertOnlyChanged(NOTE, self.patched(set={"tags": []}), b"tags:\n  - a\n  - b\n", b"tags: []\n")
        self.assertOnlyChanged(NOTE, self.patched(set={"count": ["a"]}), b"count: 3\n", b"count:\n  - a\n")
        self.assertOnlyChanged(NOTE, self.patched(set={"flow": "s"}), b"flow: [x, y]\n", b"flow: s\n")

    def test_list_items_quoted_and_typed(self):
        after = self.patched(set={"flow": ["a, b", "true", 3, False]})
        self.assertIn(b'flow: ["a, b", "true", 3, false]\n', after)
        self.assertEqual(props(after)["flow"]["value"], ["a, b", "true", 3, False])

    def test_comments_and_order_kept(self):
        after = self.patched(set={"count": 9, "last": "x"}, unset=["single"])
        self.assertIn(b"# leading comment\n", after)
        self.assertIn(b"# trailing\n", after)
        self.assertEqual([k for k in props(after)], ["title", "double", "count", "ratio", "flag", "due", "tags",
                                                     "flow", "nested", "last"])

    def test_byte_identical_outside_span(self):
        data = "---\nnote: café ☕ # ünï\nk:   'v'   # spaced\nz: 1\n---\nbody ☕\n".encode()
        after = self.patched(data, set={"k": "w"})
        self.assertEqual(after, data.replace(b"'v'", b"'w'"))

    def test_refuses_structures(self):
        for data, change in [
            (NOTE, {"set": {"nested": "x"}}),
            (b"---\na: |\n  block\n---\n", {"set": {"a": "x"}}),
            (b"---\na: !!str v\n---\n", {"set": {"a": "x"}}),
            (b"---\na:\n  - x # c\n  - y\n---\n", {"set": {"a": ["z"]}}),
            (b"---\na: [[1], 2]\n---\n", {"set": {"a": ["z"]}}),
            (b"---\n{a: 1}\n---\n", {"set": {"a": 2}}),
        ]:
            with self.subTest(data=data):
                err = self.refuse("edit_in_raw", data, **change)
                self.assertEqual(err.message, "Edit this in Raw")

    def test_refuses_anchors(self):
        self.refuse("invalid_metadata", b"---\na: &x 1\nb: *x\n---\n", {"a": 2})

    def test_protected_ticket_keys(self):
        for key in ("id", "type", "order", "status"):
            with self.subTest(key=key):
                self.refuse("protected_property", TICKET, {key: "x"})
                self.refuse("protected_property", TICKET, unset=[key])
        self.assertIn(b"owner: you\n", self.patched(TICKET, {"owner": "you"}))

    def test_override_matches_patch_scalar_use(self):
        after = self.patched(TICKET, {"status": "done", "order": "8" * 32}, allow_protected=True)
        note = mdsource.parse_note("t.md", after)
        self.assertEqual((note.status, note.order), ("done", "8" * 32))
        self.assertEqual(after, TICKET.replace(b"status: ready", b"status: done").replace(b"7" * 32, b"8" * 32))
        plain_rank = TICKET.replace(b'"' + b"7" * 32 + b'"', b"7" * 32)
        after = self.patched(plain_rank, {"order": "1" * 32}, allow_protected=True)
        self.assertIn(b'order: "' + b"1" * 32 + b'"', after)

    def test_refuses_invalid_result(self):
        # Turning a note into a ticket without identity would add diagnostics.
        self.refuse("invalid_metadata", b"---\na: 1\n---\n", {"type": "ticket"})
        self.refuse("invalid_metadata", TICKET, {"status": "Not A Status"}, allow_protected=True)

    def test_bad_input(self):
        for change in [
            {"set": {"bad key": 1}},
            {"set": {"true": 1}},
            {"set": {"a": {"b": 1}}},
            {"set": {"a": [[1]]}},
            {"set": {"a": float("nan")}},
            {"set": {"due": "tomorrow"}},
            {"set": {"a": "\ud800"}},
            {"set": {"a": 1}, "unset": ["a"]},
            {"set": {"a": 1}, "kinds": {"a": "number"}},
        ]:
            with self.subTest(change=change):
                self.refuse("bad_property", **change)


if __name__ == "__main__":
    unittest.main()
