"""Signed frontmatter properties routes: read, patch in place, conflicts and refusals."""

from __future__ import annotations

import hashlib
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlencode

from tests.backend.test_http import SECRET, _request, _start, _stop
from tests.backend.test_workspace import signed_json

NOTE = "---\n# keep this comment\ntitle: 'Plan'\ncount: 3\ndue: 2026-01-02\ntags: [a, b]\nnested: {x: 1}\n---\n# Body\n"
TICKET = (f'---\nid: "{"a" * 32}"\ntype: ticket\nstatus: ready\norder: "{"7" * 32}"\nowner: ana\n---\n# T\n')


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class PropertiesHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="quartizo-properties-http-")
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name).resolve()
        proc, cls.port = _start(SECRET, home=str(cls.root / "crew"))
        cls.addClassCleanup(_stop, proc)

    def setUp(self):
        self.vault = self.root / self._testMethodName
        self.vault.mkdir()
        status, body = self.call("POST", "/api/workspaces", {"path": str(self.vault), "companion": True})
        self.assertEqual(status, 201, body)
        self.base = f"/api/workspaces/{body['workspace']['id']}"
        self.addCleanup(self.call, "DELETE", self.base)

    def call(self, method, target, payload=None, **kw):
        return signed_json(self.port, method, target, payload, **kw)

    def put(self, rel: str, text: str) -> bytes:
        data = text.encode()
        (self.vault / rel).write_bytes(data)
        return data

    def get(self, rel: str):
        return self.call("GET", f"{self.base}/properties?{urlencode({'path': rel})}")

    def post(self, rel: str, **body):
        data = (self.vault / rel).read_bytes()
        return self.call("POST", f"{self.base}/properties", {"path": rel, "expectedHash": sha(data), **body})

    def test_routes_require_the_owner_session(self):
        for method in ("GET", "POST"):
            target = f"{self.base}/properties?path=n.md"
            self.assertEqual(_request(self.port, method, target)[0], 401)
            status, body = self.call(method, target, kind="agent-tool", owner_id="")
            self.assertEqual((status, body.get("code")), (403, "owner_session_required"))

    def test_get_lists_properties_with_kinds_and_editability(self):
        data = self.put("n.md", NOTE)
        status, body = self.get("n.md")
        self.assertEqual(status, 200, body)
        self.assertEqual(body["path"], "n.md")
        self.assertEqual(body["hash"], sha(data))
        self.assertNotIn("error", body)
        self.assertEqual([(p["key"], p["kind"], p["value"], p["editable"]) for p in body["properties"]], [
            ("title", "string", "Plan", True), ("count", "number", 3, True), ("due", "date", "2026-01-02", True),
            ("tags", "list", ["a", "b"], True), ("nested", "other", None, False),
        ])
        self.assertEqual(body["properties"][-1]["reason"], "edit_in_raw")

    def test_unparsable_frontmatter_gives_no_properties_and_an_error(self):
        data = self.put("bad.md", "---\nkey: [unclosed\n---\n# Body\n")
        status, body = self.get("bad.md")
        self.assertEqual(status, 200, body)
        self.assertEqual((body["properties"], body["hash"], body["error"]["code"]), ([], sha(data), "invalid_metadata"))
        self.assertTrue(body["error"]["message"])
        status, body = self.get("../x.md")
        self.assertEqual((status, body["code"]), (400, "bad_path"))
        status, body = self.get("missing.md")
        self.assertEqual(status, 404)

    def test_post_patches_in_place_and_returns_the_new_hash(self):
        self.put("n.md", NOTE)
        status, body = self.post("n.md", set={"title": "Plan B", "due": "2026-02-03", "when": "2026-05-06",
                                              "label": "2026-05-06"},
                                 unset=["count"], kinds={"label": "string"})
        self.assertEqual(status, 200, body)
        expected = NOTE.replace("'Plan'", "'Plan B'").replace("count: 3\n", "").replace("2026-01-02", "2026-02-03")
        expected = expected.replace("nested: {x: 1}\n", 'nested: {x: 1}\nwhen: 2026-05-06\nlabel: "2026-05-06"\n')
        written = (self.vault / "n.md").read_bytes()
        self.assertEqual(written.decode(), expected)
        self.assertEqual((body["path"], body["hash"]), ("n.md", sha(written)))
        kinds = {p["key"]: (p["kind"], p["value"]) for p in body["properties"]}
        self.assertEqual(kinds["when"], ("date", "2026-05-06"))
        self.assertEqual(kinds["label"], ("string", "2026-05-06"))
        self.assertNotIn("count", kinds)

    def test_stale_hash_is_a_conflict_and_nothing_is_written(self):
        data = self.put("n.md", NOTE)
        status, body = self.call("POST", f"{self.base}/properties",
                                 {"path": "n.md", "expectedHash": "0" * 64, "set": {"title": "X"}})
        self.assertEqual((status, body["code"], body["currentHash"]), (409, "conflict", sha(data)))
        status, body = self.call("POST", f"{self.base}/properties",
                                 {"path": "gone.md", "expectedHash": "0" * 64, "set": {"title": "X"}})
        self.assertEqual((status, body["code"]), (409, "conflict"))
        status, body = self.call("POST", f"{self.base}/properties", {"path": "n.md", "set": {"title": "X"}})
        self.assertEqual((status, body["code"]), (400, "bad_hash"))
        self.assertEqual((self.vault / "n.md").read_bytes(), data)

    def test_refusals(self):
        data = self.put("n.md", NOTE)
        ticket = self.put("t.md", TICKET)
        for rel, body, expected in (
            ("n.md", {"set": {"nested": "flat"}}, (409, "edit_in_raw")),
            ("n.md", {"set": {"title": {"a": 1}}}, (400, "bad_property")),
            ("n.md", {"set": ["title"]}, (400, "bad_property")),
            ("n.md", {"set": {"type": "ticket", "id": "b" * 32}}, (409, "invalid_metadata")),
            # A complete ticket identity is Promote's job, which keeps IDs unique.
            ("n.md", {"set": {"type": "ticket", "id": "b" * 32, "status": "ready", "order": "7" * 32},
                      "kinds": {"order": "string"}}, (409, "protected_property")),
            ("t.md", {"set": {"status": "done"}}, (409, "protected_property")),
            ("t.md", {"unset": ["order"]}, (409, "protected_property")),
        ):
            with self.subTest(rel=rel, body=body):
                status, response = self.post(rel, **body)
                self.assertEqual((status, response.get("code")), expected, response)
        self.assertEqual((self.vault / "n.md").read_bytes(), data)
        self.assertEqual((self.vault / "t.md").read_bytes(), ticket)
        # Other properties of a ticket can still be edited here.
        status, body = self.post("t.md", set={"owner": "bea"})
        self.assertEqual(status, 200, body)
        self.assertEqual((self.vault / "t.md").read_bytes(), ticket.replace(b"owner: ana", b"owner: bea"))


if __name__ == "__main__":
    unittest.main()
