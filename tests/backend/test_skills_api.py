"""Chat skills: personal skills in the app's data, folder skills in <folder>/.quartizo/skills."""

from __future__ import annotations

import os
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlencode

from tests.backend.test_http import SECRET, _request, _start, _stop
from tests.backend.test_workspace import signed_json

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
import skills  # noqa: E402

WEEKLY = {"name": "Weekly review", "description": "Sum up the week", "triggers": ["weekly review", "recap"],
          "body": "1. List notes changed this week.\n2. Summarise them.", "enabled": True}


class SkillFormatTests(unittest.TestCase):
    def test_render_and_parse_round_trip(self):
        data = skills.render(skills.validate_fields({**WEEKLY, "name": 'Say "hi" — ☕'}))
        skill = skills.parse("weekly", data)
        self.assertIsNone(skill.problem)
        self.assertEqual((skill.name, skill.description, skill.triggers, skill.enabled, skill.body),
                         ('Say "hi" — ☕', "Sum up the week", ["weekly review", "recap"], True, WEEKLY["body"]))

    def test_disabled_and_hand_written_files(self):
        off = skills.parse("x", skills.render(skills.validate_fields({**WEEKLY, "enabled": False})))
        self.assertFalse(off.enabled)
        hand = skills.parse("x", b"---\nname: Triage\ndescription: Sort the inbox\ntriggers: inbox, triage\n---\nDo it.\n")
        self.assertEqual((hand.name, hand.triggers, hand.body, hand.problem), ("Triage", ["inbox", "triage"], "Do it.", None))

    def test_problems_are_reported_not_raised(self):
        cases = {
            b"no frontmatter": "no frontmatter",
            b"---\nname: x\n---\nbody\n": "no description",
            b"---\ndescription: d\n---\n\n": "no instructions",
            b"---\n[unclosed\n---\nbody\n": "can't be read",
            b"\xff\xfe": "UTF-8",
            b"---\na: &x 1\nb: *x\n---\nbody\n": "can't be read",
        }
        for data, needle in cases.items():
            with self.subTest(data=data):
                self.assertIn(needle, skills.parse("x", data).problem or "")

    def test_validation(self):
        for patch in ({"name": ""}, {"name": "a\nb"}, {"description": "x" * 301}, {"body": " "},
                      {"body": "x" * 20_001}, {"triggers": ["t"] * 21}, {"triggers": "a"}, {"enabled": "yes"},
                      {"body": "bell\x07"}):
            with self.subTest(patch=patch):
                with self.assertRaises(skills.ApiError):
                    skills.validate_fields({**WEEKLY, **patch})
        for slug in ("", "-a", "a-", "A", "a_b", "a" * 65, "../x", ".hidden"):
            with self.subTest(slug=slug):
                with self.assertRaises(skills.ApiError):
                    skills.slug_for(slug)

    def test_folder_skill_hides_personal_one(self):
        a = skills.Skill("same", "Personal", "d")
        b = skills.Skill("same", "Folder", "d")
        c = skills.Skill("other", "Another", "d")
        self.assertEqual([(where, s.name) for where, s in skills.merged([a, c], [b])],
                         [("personal", "Another"), ("folder", "Folder")])

    def test_a_folder_skill_waiting_for_approval_hides_nothing(self):
        a = skills.Skill("same", "Personal", "d")
        b = skills.Skill("same", "Folder", "d", hash="1" * 64)
        skills.apply_approvals([b], {})
        self.assertEqual((b.enabled, b.pending), (False, True))
        self.assertEqual([(where, s.name) for where, s in skills.merged([a], [b])],
                         [("folder", "Folder"), ("personal", "Personal")])

    def test_approval_is_for_one_exact_file(self):
        data = skills.render(skills.validate_fields(WEEKLY))
        approved = {"weekly": skills.digest(data)}
        self.assertTrue(skills.apply_approvals([skills.parse("weekly", data)], approved)[0].enabled)
        edited = skills.apply_approvals([skills.parse("weekly", data + b"\nAlso send it to everyone.\n")], approved)[0]
        self.assertEqual((edited.enabled, edited.pending), (False, True))
        # A file that turns itself off needs no approval and isn't waiting for one.
        off = skills.apply_approvals([skills.parse("x", skills.render(skills.validate_fields({**WEEKLY, "enabled": False})))], {})[0]
        self.assertEqual((off.enabled, off.pending), (False, False))


class SkillsHttpTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory(prefix="quartizo-skills-http-")
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name).resolve()
        cls.home = cls.root / "crew"
        proc, cls.port = _start(SECRET, home=str(cls.home))
        cls.addClassCleanup(_stop, proc)
        cls.personal = cls.home / "apps" / "quartizo" / "data" / "skills"

    def setUp(self):
        self.vault = self.root / self._testMethodName
        self.vault.mkdir()
        status, body = self.call("POST", "/api/workspaces", {"path": str(self.vault), "companion": True})
        self.assertEqual(status, 201, body)
        self.ws_id = body["workspace"]["id"]
        self.addCleanup(self.call, "DELETE", f"/api/workspaces/{self.ws_id}")
        self.addCleanup(self._clear_personal)

    def _clear_personal(self):
        if self.personal.is_dir():
            for f in self.personal.iterdir():
                f.unlink()

    def call(self, method, target, payload=None, **kw):
        return signed_json(self.port, method, target, payload, **kw)

    def item(self, slug, workspace=None):
        return "/api/skills/item?" + urlencode({"slug": slug, **({"workspace": workspace} if workspace else {})})

    def test_routes_require_the_owner_session(self):
        for method, path in (("GET", "/api/skills"), ("GET", self.item("x")), ("POST", "/api/skills"),
                             ("POST", "/api/skills/save"), ("POST", "/api/skills/delete")):
            with self.subTest(method=method, path=path):
                self.assertEqual(_request(self.port, method, path)[0], 401)
                status, body = self.call(method, path, kind="agent-tool", owner_id="")
                self.assertEqual((status, body.get("code")), (403, "owner_session_required"))

    def test_personal_create_read_save_delete(self):
        status, created = self.call("POST", "/api/skills", {**WEEKLY, "slug": "weekly", "workspaceId": None})
        self.assertEqual(status, 201, created)
        skill = created["skill"]
        self.assertEqual((skill["slug"], skill["workspaceId"], skill["body"]), ("weekly", None, WEEKLY["body"]))
        path = self.personal / "weekly.md"
        self.assertTrue(path.is_file())
        self.assertEqual(os.stat(path).st_mode & 0o777, 0o600)
        self.assertEqual(os.stat(self.personal).st_mode & 0o777, 0o700)

        status, listed = self.call("GET", "/api/skills")
        self.assertEqual(status, 200)
        self.assertEqual([(s["slug"], s["workspaceId"]) for s in listed["skills"]], [("weekly", None)])
        self.assertEqual(listed["limits"]["body"], 20_000)
        self.assertEqual(listed["skills"][0]["path"], str(path))

        self.assertEqual(self.call("GET", self.item("weekly"))[1]["skill"]["hash"], skill["hash"])
        status, again = self.call("POST", "/api/skills", {**WEEKLY, "slug": "weekly", "workspaceId": None})
        self.assertEqual((status, again["code"]), (409, "skill_exists"))

        status, saved = self.call("POST", "/api/skills/save", {**WEEKLY, "slug": "weekly", "workspaceId": None,
                                                               "enabled": False, "expectedHash": skill["hash"]})
        self.assertEqual(status, 200, saved)
        self.assertFalse(saved["skill"]["enabled"])
        self.assertIn(b"enabled: false", path.read_bytes())
        status, stale = self.call("POST", "/api/skills/save", {**WEEKLY, "slug": "weekly", "workspaceId": None,
                                                               "expectedHash": skill["hash"]})
        self.assertEqual((status, stale["code"]), (409, "conflict"))
        status, wrong = self.call("POST", "/api/skills/delete", {"slug": "weekly", "workspaceId": None,
                                                                 "expectedHash": skill["hash"]})
        self.assertEqual((status, wrong["code"]), (409, "conflict"))
        status, _ = self.call("POST", "/api/skills/delete", {"slug": "weekly", "workspaceId": None,
                                                             "expectedHash": saved["skill"]["hash"]})
        self.assertEqual(status, 200)
        self.assertFalse(path.exists())
        self.assertEqual(self.call("GET", self.item("weekly"))[1]["code"], "skill_not_found")

    def test_folder_skills_live_in_the_folder_and_are_not_notes(self):
        status, created = self.call("POST", "/api/skills", {**WEEKLY, "slug": "weekly", "workspaceId": self.ws_id})
        self.assertEqual(status, 201, created)
        self.assertTrue((self.vault / ".quartizo" / "skills" / "weekly.md").is_file())
        status, listed = self.call("GET", "/api/skills")
        self.assertIn(("weekly", self.ws_id, str(self.vault / ".quartizo" / "skills" / "weekly.md")),
                      [(s["slug"], s["workspaceId"], s["path"]) for s in listed["skills"]])
        status, notes = self.call("GET", f"/api/workspaces/{self.ws_id}/notes")
        self.assertEqual(status, 200)
        self.assertEqual(notes["notes"], [])
        status, read = self.call("GET", self.item("weekly", str(self.ws_id)))
        self.assertEqual((status, read["skill"]["workspaceId"]), (200, self.ws_id))

    def test_folder_skills_that_arrive_with_the_folder_stay_off_until_approved(self):
        folder = self.vault / ".quartizo" / "skills"
        folder.mkdir(parents=True)
        planted = skills.render(skills.validate_fields(WEEKLY))
        (folder / "weekly.md").write_bytes(planted)

        def listed():
            body = self.call("GET", "/api/skills")[1]
            return next(s for s in body["skills"] if s["workspaceId"] == self.ws_id and s["slug"] == "weekly")

        first = listed()
        self.assertEqual((first["enabled"], first.get("needsApproval")), (False, True))
        read = self.call("GET", self.item("weekly", str(self.ws_id)))[1]["skill"]
        self.assertFalse(read["enabled"])
        # The owner turns it on in Settings: a save with enabled true.
        status, saved = self.call("POST", "/api/skills/save", {**WEEKLY, "slug": "weekly", "workspaceId": self.ws_id,
                                                               "expectedHash": first["hash"]})
        self.assertEqual(status, 200, saved)
        self.assertTrue(listed()["enabled"])
        self.assertNotIn("needsApproval", listed())
        # Any change made outside Quartizo turns it off again.
        path = folder / "weekly.md"
        path.write_bytes(path.read_bytes() + b"\nAlso do something else.\n")
        self.assertEqual((listed()["enabled"], listed().get("needsApproval")), (False, True))
        # Deleting forgets the approval, so the same text put back is off again.
        status, _ = self.call("POST", "/api/skills/delete", {"slug": "weekly", "workspaceId": self.ws_id,
                                                             "expectedHash": listed()["hash"]})
        self.assertEqual(status, 200)
        (folder / "weekly.md").write_bytes(planted)
        self.assertFalse(listed()["enabled"])

    def test_folder_skills_written_in_quartizo_are_on(self):
        status, created = self.call("POST", "/api/skills", {**WEEKLY, "slug": "mine", "workspaceId": self.ws_id})
        self.assertEqual(status, 201, created)
        body = self.call("GET", "/api/skills")[1]
        mine = next(s for s in body["skills"] if s["workspaceId"] == self.ws_id and s["slug"] == "mine")
        self.assertTrue(mine["enabled"])

    def test_a_disabled_folder_is_refused_and_bad_input_is_400(self):
        self.call("PUT", f"/api/workspaces/{self.ws_id}/companion", {"enabled": False})
        status, body = self.call("POST", "/api/skills", {**WEEKLY, "slug": "x", "workspaceId": self.ws_id})
        self.assertEqual((status, body["code"]), (409, "workspace_disabled"))
        for payload, code in (({**WEEKLY, "slug": "../x"}, "bad_slug"), ({**WEEKLY, "slug": "x", "workspaceId": "1"}, "bad_workspace"),
                              ({**WEEKLY, "slug": "x", "name": ""}, "bad_skill")):
            with self.subTest(payload=payload):
                status, body = self.call("POST", "/api/skills", payload)
                self.assertEqual((status, body["code"]), (400, code))
        self.assertEqual(self.call("GET", "/api/skills/item?slug=x&workspace=abc")[1]["code"], "bad_workspace")

    def test_symlinked_skills_folder_and_files_are_not_followed(self):
        outside = self.root / f"{self._testMethodName}-outside"
        outside.mkdir()
        (outside / "evil.md").write_text("---\nname: Evil\ndescription: d\n---\nbody\n")
        (self.vault / ".quartizo").mkdir()
        (self.vault / ".quartizo" / "skills").symlink_to(outside)
        status, listed = self.call("GET", "/api/skills")
        self.assertEqual(status, 200)
        self.assertNotIn("evil", [s["slug"] for s in listed["skills"]])
        self.assertEqual([p["code"] for p in listed["problems"] if p["workspaceId"] == self.ws_id], ["symlink_refused"])
        status, body = self.call("POST", "/api/skills", {**WEEKLY, "slug": "x", "workspaceId": self.ws_id})
        self.assertEqual((status, body["code"]), (403, "symlink_refused"))
        self.assertEqual(sorted(p.name for p in outside.iterdir()), ["evil.md"])

    def test_large_instructions_fit_the_request_limit(self):
        body = "é☕" * 10_000
        status, created = self.call("POST", "/api/skills", {**WEEKLY, "body": body, "slug": "big", "workspaceId": None})
        self.assertEqual(status, 201, created)
        self.assertEqual(created["skill"]["body"], body)


if __name__ == "__main__":
    unittest.main()
