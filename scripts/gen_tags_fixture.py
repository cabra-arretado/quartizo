"""Regenerate tests/fixtures/tags.json from native Kiro Notes' own tag parser.

Run by hand with the KiroCrew venv's interpreter, never at test time:

    ~/.kiro/crew-venv-current/bin/python scripts/gen_tags_fixture.py

Each case records the tags Kiro Notes' ``parse_note`` lists for the note
(``tags``) and the inline tags its ``extract_tags`` finds in the body after
its own frontmatter split (``inlineTags``). Quartizo's index
(``backend/mdsource.py``) must give ``tags`` and the preview rule
(``ui/src/tags.ts``) must give ``inlineTags``, apart from the differences the
UI test lists by name. Keep every case under Quartizo's limits (64 tags per
note, 128 characters per tag), which Kiro Notes does not have.
"""
from __future__ import annotations

import importlib.metadata
import json
from pathlib import Path

from kiro_crew.apps.builtins.md_notebook.notes import extract_tags, parse_frontmatter, parse_note

OUT = Path(__file__).resolve().parent.parent / "tests" / "fixtures" / "tags.json"

CASES: list[tuple[str, str]] = [
    ("devanagari", "Notes about #हिन्दी and more\n"),
    ("vowel-pointed hebrew", "#שָׁלוֹם text\n"),
    ("pointed arabic", "Say #مَرْحَبًا\n"),
    ("thai", "#ภาษาไทย\n"),
    ("decomposed accent merges with composed", "#cafe\u0301 and #caf\u00e9\n"),
    ("digit", "#1 first\n"),
    ("year", "Plan #2026\n"),
    ("parenthesis", "(#x)\n"),
    ("tags inside parentheses", "x #a(#b) c\n"),
    ("mid-word", "a#b\n"),
    ("url fragment", "see http://x#frag\n"),
    ("heading", "# Heading\n"),
    ("tag at line start", "#tag at start\n"),
    ("heading text holds a tag", "## Plan #roadmap\n"),
    ("tag in fence", "```\n#infence\n```\n#after\n"),
    ("tag in unclosed fence", "#before\n```\n#infence\n"),
    ("tag in inline code", "use `#code` and #real\n"),
    ("tag in tilde fence", "~~~\n#tilde\n~~~\n"),
    ("tag in indented code", "Text\n\n    #indented\n"),
    ("non-list frontmatter tags", "---\ntags: a, b\n---\n#body\n"),
    ("list frontmatter tags", "---\ntags:\n  - alpha\n  - beta\n---\nText\n"),
    ("flow list frontmatter tags", "---\ntitle: T\ntags: [x, y]\n---\n"),
    ("frontmatter tag repeated inline", "---\ntags: [x]\n---\n#y #x\n"),
    ("frontmatter tags are NFC-normalized", "---\ntags: [cafe\u0301]\n---\n#caf\u00e9\n"),
    ("frontmatter scalars are str()-ed", "---\ntags: [yes, 010, 1.5, 1e3, 2026-01-01, null, 'q', 7]\n---\n"),
    ("frontmatter nested list item", "---\ntags: [[a, b], c]\n---\n"),
    ("frontmatter tags null", "---\ntags:\n---\n#x\n"),
    ("frontmatter duplicate items", "---\ntags: [a, a, b]\n---\n#a\n"),
    ("invalid frontmatter yaml", "---\ntags: [a\n---\n#b\n"),
    ("unclosed frontmatter", "---\ntags: [a]\n#x\n"),
    ("empty frontmatter block is body", "---\n---\n#x\n"),
    ("slash dash underscore", "#a/b-c_d\n"),
    ("underscore cannot start a tag", "#_x #-y\n"),
    ("trailing punctuation", "#tag. and #two, #three!\n"),
    ("hash after a tag", "#tag#second\n"),
    ("zero-width space ends a tag", "#a\u200bb\n"),
    ("case-sensitive", "#Tag #tag\n"),
    ("link label", "[see #x](u)\n"),
    ("escaped hash", "\\#escaped\n"),
    ("emphasis before hash", "*#x* and _#y_\n"),
    ("blockquote marker before hash", ">#quoted\n"),
    ("blockquote with space", "> #quoted\n"),
    ("table cell without space", "|#cell|\n|-|\n"),
    ("table cell with space", "| #cell |\n|---|\n"),
    ("byte order mark", "\ufeff#tag\n"),
    ("crlf", "---\r\ntags: [c]\r\n---\r\n#a\r\n#b\r\n"),
    ("empty", ""),
]


def main() -> None:
    cases = []
    for name, text in CASES:
        _, body = parse_frontmatter(text)
        cases.append({
            "name": name,
            "text": text,
            "tags": parse_note("note.md", text)["tags"],
            "inlineTags": extract_tags(body),
        })
    names = [case["name"] for case in cases]
    assert len(names) == len(set(names)), "case names must be unique"
    fixture = {"kiroCrewVersion": importlib.metadata.version("kirocrew"), "cases": cases}
    OUT.write_text(json.dumps(fixture, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {len(cases)} cases to {OUT}")


if __name__ == "__main__":
    main()
