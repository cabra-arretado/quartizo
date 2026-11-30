"""Signed lint route: note_lint findings for one note against the folder's index and columns."""

from __future__ import annotations

import tempfile
import time
import unittest
from pathlib import Path
from urllib.parse import urlencode

from tests.backend.test_http import SECRET, _request, _start, _stop
from tests.backend.test_workspace import signed_json

ID = "c" * 32


class LintHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="quartizo-lint-http-")
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name).resolve()
        proc, cls.port = _start(SECRET, home=str(cls.root / "crew"))
        cls.addClassCleanup(_stop, proc)

    def setUp(self):
        self.vault = self.root / self._testMethodName
        self.vault.mkdir()

    def register(self):
        status, body = self.call("POST", "/api/workspaces", {"path": str(self.vault), "companion": True})
        self.assertEqual(status, 201, body)
        self.base = f"/api/workspaces/{body['workspace']['id']}"
        self.addCleanup(self.call, "DELETE", self.base)

    def call(self, method, target, payload=None, **kw):
        return signed_json(self.port, method, target, payload, **kw)

    def put(self, rel: str, text: str) -> None:
        path = self.vault / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(text.encode())

    def lint(self, rel: str):
        return self.call("GET", f"{self.base}/lint?{urlencode({'path': rel})}")

    def wait_indexed(self, count: int) -> None:
        deadline = time.monotonic() + 10
        while True:
            status, body = self.call("GET", f"{self.base}/notes")
            self.assertEqual(status, 200, body)
            if len(body["notes"]) == count and body["index"]["state"] == "ready":
                return
            if time.monotonic() >= deadline:
                self.fail(f"index did not update: {body}")
            time.sleep(0.05)

    def test_findings_use_the_folder_catalog_and_columns(self):
        ticket = f'---\nid: "{ID}"\ntype: ticket\nstatus: qa\norder: "{"7" * 32}"\n---\n# T\n'
        self.put("t.md", ticket + "[[Target]] [[nowhere]] [[dup]]\n")
        self.put("copy.md", ticket)
        self.put("target.md", "# Target\n")
        self.put("a/dup.md", "x\n")
        self.put("b/dup.md", "y\n")
        self.register()
        self.wait_indexed(5)
        status, body = self.lint("t.md")
        self.assertEqual(status, 200, body)
        self.assertEqual(body["path"], "t.md")
        self.assertTrue(body["hasErrors"])
        found = {(f["code"], f["severity"], f["line"]) for f in body["findings"]}
        self.assertEqual(found, {
            ("unknown-status", "error", 4), ("duplicate-id", "error", 2),
            ("dead-link", "warning", 8), ("ambiguous-link", "warning", 8),
        })
        self.assertIn("copy.md", next(f["message"] for f in body["findings"] if f["code"] == "duplicate-id"))
        self.assertEqual(set(body["findings"][0]), {"path", "line", "col", "code", "severity", "message"})

        # With a "qa" column the status is fine.
        columns = [{"id": "backlog", "label": "Backlog"}, {"id": "qa", "label": "QA"}]
        status, result = self.call("PUT", f"{self.base}/columns", {"columns": columns, "columnsVersion": 0})
        self.assertEqual(status, 200, result)
        _, body = self.lint("t.md")
        self.assertNotIn("unknown-status", {f["code"] for f in body["findings"]})

    def test_clean_note_bad_paths_and_owner_check(self):
        self.put("clean.md", "# Clean\n")
        self.register()
        self.wait_indexed(1)
        self.assertEqual(self.lint("clean.md"), (200, {"path": "clean.md", "findings": [], "hasErrors": False}))
        for rel, expected in (("../x.md", (400, "bad_path")), ("x.txt", (400, "not_markdown")),
                              ("missing.md", (404, "not_found"))):
            status, body = self.lint(rel)
            self.assertEqual((status, body.get("code")), expected)
        target = f"{self.base}/lint?path=clean.md"
        self.assertEqual(_request(self.port, "GET", target)[0], 401)
        status, body = self.call("GET", target, kind="agent-tool", owner_id="")
        self.assertEqual((status, body.get("code")), (403, "owner_session_required"))


if __name__ == "__main__":
    unittest.main()
