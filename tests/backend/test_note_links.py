"""Wikilink resolution, parsing and the move rewrite planner (backend/note_links.py)."""
from __future__ import annotations

import json
import unittest
from pathlib import Path

from tests.backend.signing import load_server

load_server()
import mdsource  # noqa: E402  (importable once server.py has put backend/ on sys.path)
from note_links import (  # noqa: E402
    Edit,
    LinkIndex,
    apply_edits,
    iter_wikilinks,
    make_resolver,
    plan_link_rewrites,
    resolve_candidates,
    target_key,
)

FIXTURE = json.loads((Path(__file__).resolve().parents[1] / "fixtures" / "wikilinks.json").read_text("utf-8"))


def rewrite(notes, old, new, **kw):
    """Apply the plan; return {post-move path: new text} for the notes that changed."""
    texts = {path: text for path, _, text in notes}
    texts[new] = texts.pop(old)
    return {path: apply_edits(texts[path], edits) for path, edits in plan_link_rewrites(notes, old, new, **kw).items()}


class SharedFixtureTests(unittest.TestCase):
    """The same cases run in ui/test/wikilinks.test.ts."""

    def test_resolve(self):
        resolve = make_resolver((note["path"], note["title"]) for note in FIXTURE["notes"])
        for case in FIXTURE["resolve"]:
            with self.subTest(target=case["target"]):
                self.assertEqual(resolve(case["target"]), case["expected"])

    def test_parse(self):
        for case in FIXTURE["parse"]:
            with self.subTest(markdown=case["markdown"]):
                found = iter_wikilinks(case["markdown"])
                self.assertEqual([{"target": link.target, "alias": link.alias} for link in found], case["links"])

    def test_index_stores_targets_of_the_same_links(self):
        for case in FIXTURE["parse"]:
            with self.subTest(markdown=case["markdown"]):
                links = mdsource.parse_note("Note.md", case["markdown"].encode()).links
                self.assertEqual(links, list(dict.fromkeys(target_key(link["target"]) for link in case["links"])))


class ResolverTests(unittest.TestCase):
    def test_candidates_report_ambiguity(self):
        notes = [(note["path"], note["title"]) for note in FIXTURE["notes"]]
        self.assertEqual(resolve_candidates(notes, "Guide"), ["Projects/Guide.md", "Archive/Guide.md"])
        self.assertEqual(resolve_candidates(notes, "weekly SYNC"), ["Notes/Meeting.md", "Notes/Weekly sync.md"])
        self.assertEqual(resolve_candidates(notes, "Meeting"), ["Notes/Meeting.md"])
        self.assertEqual(resolve_candidates(notes, "../x"), [])
        index = LinkIndex([("A.md", "A"), ("a.md", "Other")])
        self.assertEqual(index.candidates("a.md"), ["A.md", "a.md"])
        self.assertIsNone(index.resolve("a.md"))

    def test_same_path_listed_twice_counts_once(self):
        self.assertEqual(make_resolver([("N.md", "T"), ("N.md", "T")])("T"), "N.md")


class ParseTests(unittest.TestCase):
    def test_offsets_map_back_to_the_text(self):
        text = ("﻿---\r\ntitle: x [[front]]\r\n---\r\n# Head [[h]]\r\n\r\n"
                "> - item [[ Spaced | alias ]] éé `[[code]]` [[b|c|d]]\r\n>   lazy [[q]]\r\n\r\n"
                "| x | y |\r\n|---|---|\r\n| [[a]] | [[a\\|A]] |\r\n\r\n\t\t[[tabbed]]\r\n\r\n- \t[[t]]\r\n")
        found = iter_wikilinks(text)
        self.assertEqual([link.target for link in found], ["h", "Spaced", "b", "q", "a", "a", "t"])
        for link in found:
            raw = text[link.start:link.end]
            self.assertTrue(raw.startswith("[[") and raw.endswith("]]"), raw)
            self.assertEqual(text[link.target_start:link.target_end], link.target)
        self.assertEqual(text[found[1].start:found[1].end], "[[ Spaced | alias ]]")
        self.assertEqual(found[1].alias, " alias ")
        self.assertEqual(text[found[5].start:found[5].end], "[[a\\|A]]")
        self.assertEqual(found[4].start + 8, found[5].start)

    def test_lengths_are_utf16_units(self):
        self.assertEqual(len(iter_wikilinks(f"[[{'x' * 256}|{'y' * 256}]]")), 1)
        self.assertEqual(iter_wikilinks(f"[[{'x' * 257}]] [[a|{'y' * 257}]]"), [])
        smile = "\U0001f600"  # two UTF-16 units
        self.assertEqual(len(iter_wikilinks(f"[[{smile * 128}]] [[{smile * 129}]]")), 1)

    def test_unclosed_frontmatter_has_no_links(self):
        self.assertEqual(iter_wikilinks("---\ntitle: x\n[[a]]\n"), [])


class RewritePlannerTests(unittest.TestCase):
    def test_path_title_and_stem_links(self):
        notes = [
            ("Projects/Guide.md", "Project guide", "# Project guide\n"),
            ("Home.md", "Home", "[[Projects/Guide]] [[/projects/guide.md|the guide]] [[Project guide]] [[Guide]]\n"),
        ]
        self.assertEqual(rewrite(notes, "Projects/Guide.md", "Docs/Manual.md"), {
            # The title still resolves; the stem no longer exists, so it becomes the path.
            "Home.md": "[[Docs/Manual]] [[Docs/Manual|the guide]] [[Project guide]] [[Docs/Manual]]\n",
        })

    def test_alias_and_whitespace_kept(self):
        notes = [("A/Old.md", "Old", "x\n"), ("B.md", "B", "See [[  A/Old.md  |  Shown | text ]] now\n")]
        self.assertEqual(rewrite(notes, "A/Old.md", "C/New.md"), {"B.md": "See [[  C/New  |  Shown | text ]] now\n"})

    def test_stem_made_ambiguous_by_the_move_becomes_a_path(self):
        notes = [
            ("Inbox/Plan.md", "Kickoff", "# Kickoff\n"),
            ("Archive/Roadmap.md", "Old roadmap", "# Old roadmap\n"),
            ("Home.md", "Home", "[[Plan]] and [[Roadmap]]\n"),
        ]
        # Moving Plan to Work/Roadmap.md: [[Plan]] no longer exists and [[Roadmap]]
        # would match two stems, so both become paths to the notes they meant.
        self.assertEqual(rewrite(notes, "Inbox/Plan.md", "Work/Roadmap.md"),
                         {"Home.md": "[[Work/Roadmap]] and [[Archive/Roadmap]]\n"})

    def test_heading_less_note_retitled_by_its_new_stem(self):
        notes = [("Notes/Draft.md", "Draft", "no heading\n"), ("Home.md", "Home", "[[draft]] [[Final]]\n")]
        self.assertEqual(rewrite(notes, "Notes/Draft.md", "Notes/Final.md"), {"Home.md": "[[Notes/Final]] [[Final]]\n"})

    def test_code_and_unrelated_links_untouched(self):
        notes = [
            ("Old.md", "Old", "x\n"),
            ("Other.md", "Other", "x\n"),
            ("B.md", "B", "`[[Old]]`\n\n```\n[[Old]]\n```\n\n[[Other]] [[Missing]] [[Old]]\n"),
        ]
        self.assertEqual(rewrite(notes, "Old.md", "Dir/New.md"),
                         {"B.md": "`[[Old]]`\n\n```\n[[Old]]\n```\n\n[[Other]] [[Missing]] [[Dir/New]]\n"})

    def test_root_destination_keeps_md_so_it_stays_a_path(self):
        notes = [("Dir/Old.md", "Old", "x\n"), ("Guide.md", "Guide", "# Guide\n"), ("B.md", "B", "[[Dir/Old]]\n")]
        # Moving to "Guide 2.md" at the root: "Guide 2" would be a name, so keep ".md".
        self.assertEqual(rewrite(notes, "Dir/Old.md", "Guide 2.md"), {"B.md": "[[Guide 2.md]]\n"})

    def test_self_links_are_planned_under_the_new_path(self):
        notes = [("A/Old.md", "Old", "# Old\n[[A/Old]] [[Old]]\n")]
        self.assertEqual(rewrite(notes, "A/Old.md", "B/New.md"), {"B/New.md": "# Old\n[[B/New]] [[Old]]\n"})

    def test_title_link_kept_when_still_unique(self):
        notes = [("A.md", "Alpha", "# Alpha\n"), ("B.md", "B", "[[alpha]]\n")]
        self.assertEqual(plan_link_rewrites(notes, "A.md", "Z/A.md"), {})

    def test_refusals(self):
        notes = [("A.md", "A", ""), ("B.md", "B", "")]
        for new in ("b.md", "Dir/x|y.md", "Dir/[x].md", f"Dir/{'x' * 300}.md"):
            with self.subTest(new=new), self.assertRaises(ValueError):
                plan_link_rewrites(notes, "A.md", new)
        with self.assertRaises(ValueError):
            plan_link_rewrites(notes, "Missing.md", "C.md")

    def test_apply_edits(self):
        self.assertEqual(apply_edits("abcdef", [Edit(4, 5, "E"), Edit(0, 1, "AA")]), "AAbcdEf")
        with self.assertRaises(ValueError):
            apply_edits("abcdef", [Edit(0, 3, ""), Edit(2, 4, "")])


if __name__ == "__main__":
    unittest.main()
