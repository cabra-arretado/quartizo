"""The person's own chat skills: Markdown instructions the Notes agent follows.

A skill is one file, ``<slug>.md``, in the same shape as a KiroCrew ``SKILL.md``::

    ---
    name: "Weekly review"
    description: "Sum up the week's notes and tickets"
    triggers: ["weekly review", "week recap"]
    enabled: false          # only written when the skill is off
    ---

    The instructions...

They live in two places:

* **personal** skills in ``<app data>/skills/``, for every folder;
* **folder** skills in ``<folder>/.quartizo/skills/``, which travel with the folder (and
  its git history). Quartizo's note scan skips dot folders, so they never show as notes.

A folder skill arrives with the folder (a cloned repo, a shared vault), so it stays off
until the owner turns it on in Settings → Skills. Turning it on records the file's hash in
``<app data>/skill-approvals.json``, outside the folder; any later change to the file, by
anyone but Quartizo's own editor, turns it off again until the owner looks at it. Skills
the owner writes or saves in Quartizo are approved as they are saved.

When both have the same slug, the folder's skill wins for that folder, unless it is
still waiting for the owner's approval. KiroCrew does not
let an app write its skill catalog (skill writes are owner only), so the agent gets these
through the quartizo-notes helper (``skills`` / ``skill``) or as message context when
the person picks one in Chat. See docs/chat-skills-research.md.

Every path is opened without following symlinks (workspace.open_root / open_dir_at /
open_file_at). Writes are hash-guarded and atomic, like note writes.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import stat
import threading
import warnings
from dataclasses import dataclass, field
from pathlib import Path

import mdsource
from ruamel.yaml import YAML
from ruamel.yaml.error import YAMLError
from workspace import ApiError, Registry, Workspace, open_dir_at, open_file_at, open_root, os_error

SUFFIX = ".md"
PERSONAL_DIR = "skills"
FOLDER_DIRS = (".quartizo", "skills")
SLUG_RE = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?")
MAX_FILE_BYTES = 64 << 10
MAX_BODY_CHARS = 20_000
MAX_NAME_CHARS = 80
MAX_DESCRIPTION_CHARS = 300
MAX_TRIGGERS = 20
MAX_TRIGGER_CHARS = 60
MAX_SKILLS = 100
_CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_LINE_BREAK = re.compile(r"[\r\n\u0085\u2028\u2029]")
_HEX = re.compile(r"[0-9a-f]{64}")
# Diagnostics _Source may report that don't make a skill unreadable.
_HARMLESS = frozenset({"mixed_endings"})


@dataclass
class Skill:
    slug: str
    name: str
    description: str
    triggers: list[str] = field(default_factory=list)
    enabled: bool = True
    body: str = ""
    hash: str = ""
    problem: str | None = None
    # A folder skill that is on in its file, but whose current file the owner has not approved.
    pending: bool = False

    def summary(self, workspace_id: int | None, directory: str = "") -> dict:
        out = {"slug": self.slug, "workspaceId": workspace_id, "name": self.name, "description": self.description,
               "triggers": self.triggers, "enabled": self.enabled, "hash": self.hash,
               "path": os.path.join(directory, self.slug + SUFFIX) if directory else ""}
        if self.problem:
            out["problem"] = self.problem
        if self.pending:
            out["needsApproval"] = True
        return out

    def detail(self, workspace_id: int | None, directory: str = "") -> dict:
        return {**self.summary(workspace_id, directory), "body": self.body}


# --- File format ---------------------------------------------------------------------------

def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _load_yaml(text: str) -> object:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        return YAML(typ="safe", pure=True).load(text)


def parse(slug: str, data: bytes) -> Skill:
    """Read one skill file. A file Quartizo can't use comes back with ``problem`` set."""
    skill = Skill(slug=slug, name=slug, description="", hash=digest(data))
    if len(data) > MAX_FILE_BYTES:
        skill.problem = "This skill file is larger than 64 KiB."
        return skill
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError:
        skill.problem = "This skill file is not valid UTF-8."
        return skill
    note = mdsource.Note(hash=skill.hash, size=len(data), title=slug)
    source = mdsource._Source(data, text, note)
    broken = [d for d in note.diagnostics if d.code not in _HARMLESS]
    if broken:
        skill.problem = f"Its frontmatter can't be read: {broken[0].message}."
        return skill
    skill.body = text[source.body_start:].strip("\r\n")
    if source.yaml_start is None or source.yaml_end is None:
        skill.problem = "It has no frontmatter with a name and description."
        return skill
    try:
        meta = _load_yaml(text[source.yaml_start:source.yaml_end])
    except YAMLError:
        skill.problem = "Its frontmatter is not valid YAML."
        return skill
    if not isinstance(meta, dict):
        skill.problem = "Its frontmatter is not a list of properties."
        return skill
    name, description = meta.get("name"), meta.get("description")
    if isinstance(name, str) and name.strip():
        skill.name = name.strip()[:MAX_NAME_CHARS]
    if isinstance(description, str):
        skill.description = description.strip()[:MAX_DESCRIPTION_CHARS]
    triggers = meta.get("triggers")
    if isinstance(triggers, str):
        triggers = [t for t in triggers.split(",")]
    if isinstance(triggers, list):
        skill.triggers = [t.strip()[:MAX_TRIGGER_CHARS] for t in triggers if isinstance(t, str) and t.strip()][:MAX_TRIGGERS]
    enabled = meta.get("enabled", True)
    skill.enabled = enabled is not False
    if not skill.description:
        skill.problem = "It has no description, so the agent can't tell when to use it."
    elif not skill.body.strip():
        skill.problem = "It has no instructions."
    return skill


def _one_line(value: object, what: str, limit: int, *, required: bool = True) -> str:
    if not isinstance(value, str):
        raise ApiError(400, "bad_skill", f"{what} must be text")
    value = value.strip()
    if required and not value:
        raise ApiError(400, "bad_skill", f"{what} is required")
    if len(value) > limit:
        raise ApiError(400, "bad_skill", f"{what} is limited to {limit} characters")
    if _CONTROL.search(value) or _LINE_BREAK.search(value):
        raise ApiError(400, "bad_skill", f"{what} must be one line of plain text")
    return value


def validate_fields(body: dict) -> dict:
    """The editable fields of a create or save request, checked."""
    name = _one_line(body.get("name"), "Name", MAX_NAME_CHARS)
    description = _one_line(body.get("description"), "Description", MAX_DESCRIPTION_CHARS)
    triggers = body.get("triggers", [])
    if not isinstance(triggers, list) or len(triggers) > MAX_TRIGGERS:
        raise ApiError(400, "bad_skill", f"Trigger words are limited to {MAX_TRIGGERS}")
    cleaned: list[str] = []
    for trigger in triggers:
        word = _one_line(trigger, "A trigger word", MAX_TRIGGER_CHARS, required=False)
        if word and word not in cleaned:
            cleaned.append(word)
    instructions = body.get("body")
    if not isinstance(instructions, str) or not instructions.strip():
        raise ApiError(400, "bad_skill", "Instructions are required")
    instructions = instructions.replace("\r\n", "\n").replace("\r", "\n").strip("\n")
    if len(instructions) > MAX_BODY_CHARS:
        raise ApiError(400, "bad_skill", f"Instructions are limited to {MAX_BODY_CHARS:,} characters")
    if _CONTROL.search(instructions):
        raise ApiError(400, "bad_skill", "Instructions contain control characters")
    enabled = body.get("enabled", True)
    if not isinstance(enabled, bool):
        raise ApiError(400, "bad_skill", "enabled must be true or false")
    return {"name": name, "description": description, "triggers": cleaned, "body": instructions, "enabled": enabled}


def render(fields: dict) -> bytes:
    """The file for checked fields. JSON strings are valid YAML double-quoted scalars."""
    q = lambda v: json.dumps(v, ensure_ascii=False)  # noqa: E731
    lines = ["---", f"name: {q(fields['name'])}", f"description: {q(fields['description'])}"]
    if fields["triggers"]:
        lines.append(f"triggers: [{', '.join(q(t) for t in fields['triggers'])}]")
    if not fields["enabled"]:
        lines.append("enabled: false")
    lines += ["---", "", fields["body"], ""]
    return "\n".join(lines).encode("utf-8")


def slug_for(value: object) -> str:
    if not isinstance(value, str) or not SLUG_RE.fullmatch(value):
        raise ApiError(400, "bad_slug", "A skill's short name uses a–z, 0–9 and dashes (at most 64), "
                                        "and starts and ends with a letter or digit")
    return value


# --- Directories ---------------------------------------------------------------------------

def _descend(fd: int, parts: tuple[str, ...], create: bool, mode: int) -> int:
    """Open *parts* below *fd* (which this call takes over and closes), no symlinks."""
    try:
        for part in parts:
            if create:
                try:
                    os.mkdir(part, mode, dir_fd=fd)
                except FileExistsError:
                    pass
            child = open_dir_at(fd, part)
            os.close(fd)
            fd = child
        return fd
    except BaseException:
        os.close(fd)
        raise


def open_personal(data_dir: Path | str, *, create: bool = False) -> int | None:
    """The personal skills directory, or None when it doesn't exist yet. Caller closes."""
    fd = open_root(os.path.realpath(str(data_dir)))
    try:
        return _descend(fd, (PERSONAL_DIR,), create, 0o700)
    except ApiError as err:
        if err.status == 404 and not create:
            return None
        raise


def open_folder(root: str, *, create: bool = False) -> int | None:
    """``<root>/.quartizo/skills``, or None when it doesn't exist yet. Caller closes."""
    fd = open_root(root)
    try:
        return _descend(fd, FOLDER_DIRS, create, 0o755)
    except ApiError as err:
        if err.status == 404 and not create:
            return None
        raise


def _read(parent: int, name: str) -> bytes:
    fd, st = open_file_at(parent, name)
    try:
        if not stat.S_ISREG(st.st_mode):
            raise ApiError(400, "not_a_file", "not a regular file")
        chunks, total = [], 0
        while total <= MAX_FILE_BYTES:
            chunk = os.read(fd, MAX_FILE_BYTES + 1 - total)
            if not chunk:
                break
            chunks.append(chunk)
            total += len(chunk)
        return b"".join(chunks)
    finally:
        os.close(fd)


def scan(dir_fd: int | None) -> list[Skill]:
    """Every skill file in the directory, by slug. Symlinks and odd names are skipped."""
    if dir_fd is None:
        return []
    found: list[Skill] = []
    try:
        with os.scandir(dir_fd) as it:
            entries = sorted(it, key=lambda e: e.name)
    except OSError:
        return []
    for entry in entries:
        if not entry.name.endswith(SUFFIX):
            continue
        slug = entry.name[:-len(SUFFIX)]
        if not SLUG_RE.fullmatch(slug):
            continue
        try:
            if entry.is_symlink() or not entry.is_file(follow_symlinks=False):
                continue
            data = _read(dir_fd, entry.name)
        except (OSError, ApiError):
            continue
        found.append(parse(slug, data))
        if len(found) >= MAX_SKILLS:
            break
    return found


def read_one(dir_fd: int | None, slug: str) -> Skill:
    if dir_fd is None:
        raise ApiError(404, "skill_not_found", "no such skill")
    try:
        data = _read(dir_fd, slug + SUFFIX)
    except ApiError as err:
        if err.status == 404:
            raise ApiError(404, "skill_not_found", "no such skill") from None
        raise
    return parse(slug, data)


def merged(personal: list[Skill], folder: list[Skill]) -> list[tuple[str, Skill]]:
    """(``"folder"`` | ``"personal"``, skill) by name; a folder skill hides a personal one of the
    same slug, once the owner has approved it."""
    seen = {s.slug for s in folder if not s.pending}
    rows = [("folder", s) for s in folder] + [("personal", s) for s in personal if s.slug not in seen]
    return sorted(rows, key=lambda r: (r[1].name.casefold(), r[1].slug))


# --- Owner approval of folder skills ------------------------------------------------------

APPROVALS_FILE = "skill-approvals.json"
MAX_APPROVALS_BYTES = 4 << 20


def load_approvals(data_dir: Path | str) -> dict[str, dict[str, str]]:
    """``{workspace uid: {slug: approved file hash}}``; empty when missing or unreadable."""
    try:
        fd = open_root(os.path.realpath(str(data_dir)))
    except (ApiError, OSError):
        return {}
    try:
        file_fd, st = open_file_at(fd, APPROVALS_FILE)
    except (ApiError, OSError):
        os.close(fd)
        return {}
    try:
        if not stat.S_ISREG(st.st_mode) or st.st_size > MAX_APPROVALS_BYTES:
            return {}
        chunks = []
        while chunk := os.read(file_fd, 1 << 16):
            chunks.append(chunk)
        raw = json.loads(b"".join(chunks).decode("utf-8"))
    except (OSError, ValueError):
        return {}
    finally:
        os.close(file_fd)
        os.close(fd)
    if not isinstance(raw, dict):
        return {}
    return {uid: {slug: h for slug, h in slugs.items() if isinstance(h, str) and _HEX.fullmatch(h)}
            for uid, slugs in raw.items() if isinstance(uid, str) and isinstance(slugs, dict)}


def apply_approvals(found: list[Skill], approved: dict[str, str]) -> list[Skill]:
    """Turn off each folder skill whose current file the owner has not approved."""
    for skill in found:
        if skill.enabled and approved.get(skill.slug) != skill.hash:
            skill.enabled = False
            skill.pending = True
    return found


def _save_approvals(data_dir: Path | str, approvals: dict[str, dict[str, str]]) -> None:
    fd = open_root(os.path.realpath(str(data_dir)))
    try:
        data = json.dumps({uid: slugs for uid, slugs in approvals.items() if slugs}, sort_keys=True).encode()
        temp = f".quartizo-{secrets.token_hex(12)}.tmp"
        out = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600, dir_fd=fd)
        try:
            try:
                view = memoryview(data)
                while view:
                    view = view[os.write(out, view):]
                os.fsync(out)
            finally:
                os.close(out)
            os.replace(temp, APPROVALS_FILE, src_dir_fd=fd, dst_dir_fd=fd)
        finally:
            try:
                os.unlink(temp, dir_fd=fd)
            except FileNotFoundError:
                pass
    finally:
        os.close(fd)


# --- Writes --------------------------------------------------------------------------------

def _check_hash(current: bytes, expected: object) -> None:
    if not isinstance(expected, str) or not _HEX.fullmatch(expected):
        raise ApiError(400, "bad_hash", "expectedHash must be the SHA-256 last read")
    actual = digest(current)
    if actual != expected:
        raise ApiError(409, "conflict", "the skill changed; reload it before saving", currentHash=actual)


def _write_new(parent: int, name: str, data: bytes) -> None:
    try:
        fd = os.open(name, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600, dir_fd=parent)
    except FileExistsError:
        raise ApiError(409, "skill_exists", "a skill with this short name already exists here") from None
    try:
        view = memoryview(data)
        while view:
            view = view[os.write(fd, view):]
        os.fsync(fd)
    except BaseException:
        os.close(fd)
        os.unlink(name, dir_fd=parent)
        raise
    os.close(fd)


def _replace(parent: int, name: str, data: bytes, expected: object) -> None:
    current = _read(parent, name)
    _check_hash(current, expected)
    if current == data:
        return
    temp = f".quartizo-{secrets.token_hex(12)}.tmp"
    fd = os.open(temp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_CLOEXEC, 0o600, dir_fd=parent)
    try:
        try:
            view = memoryview(data)
            while view:
                view = view[os.write(fd, view):]
            os.fsync(fd)
        finally:
            os.close(fd)
        _check_hash(_read(parent, name), expected)
        os.replace(temp, name, src_dir_fd=parent, dst_dir_fd=parent)
    finally:
        try:
            os.unlink(temp, dir_fd=parent)
        except FileNotFoundError:
            pass


class SkillStore:
    """The backend's view: personal skills plus each enabled folder's, behind one lock."""

    def __init__(self, data_dir: Path, registry: Registry) -> None:
        self.data_dir = data_dir
        self.registry = registry
        self.lock = threading.Lock()

    def _workspace(self, workspace_id: object) -> Workspace | None:
        if workspace_id is None:
            return None
        if not isinstance(workspace_id, int) or isinstance(workspace_id, bool):
            raise ApiError(400, "bad_workspace", "workspaceId must be a folder id or null")
        ws = self.registry.get(workspace_id)
        if not ws.companion:
            raise ApiError(409, "workspace_disabled", "turn this folder on in Settings → Folders first")
        return ws

    def _directory(self, ws: Workspace | None) -> str:
        """Where the agent can read this place's skill files (shown in its context)."""
        if ws is None:
            return os.path.join(os.path.realpath(str(self.data_dir)), PERSONAL_DIR)
        return os.path.join(ws.path, *FOLDER_DIRS)

    def _open(self, ws: Workspace | None, *, create: bool = False) -> int | None:
        try:
            return open_personal(self.data_dir, create=create) if ws is None else open_folder(ws.path, create=create)
        except OSError as err:
            raise os_error(err) from None

    def _approve(self, ws: Workspace | None, slug: str, approved_hash: str | None) -> None:
        """Record (or, with None, forget) the owner's approval of a folder skill. Caller holds the lock."""
        if ws is None:
            return
        approvals = load_approvals(self.data_dir)
        slugs = approvals.setdefault(ws.uid, {})
        if approved_hash is None:
            if slugs.pop(slug, None) is None:
                return
        else:
            slugs[slug] = approved_hash
        try:
            _save_approvals(self.data_dir, approvals)
        except OSError as err:
            raise os_error(err) from None

    def _approved(self, ws: Workspace | None, found: list[Skill]) -> list[Skill]:
        return found if ws is None else apply_approvals(found, load_approvals(self.data_dir).get(ws.uid, {}))

    def list(self) -> dict:
        skills: list[dict] = []
        problems: list[dict] = []
        locations: list[Workspace | None] = [None, *[w for w in self.registry.list() if w.companion]]
        for ws in locations:
            try:
                fd = self._open(ws)
            except ApiError as err:
                if ws is not None:
                    problems.append({"workspaceId": ws.id, "code": err.code, "error": err.message})
                continue
            try:
                skills += [s.summary(ws.id if ws else None, self._directory(ws)) for s in self._approved(ws, scan(fd))]
            finally:
                if fd is not None:
                    os.close(fd)
        return {"skills": skills, "problems": problems,
                "limits": {"body": MAX_BODY_CHARS, "name": MAX_NAME_CHARS, "description": MAX_DESCRIPTION_CHARS,
                           "triggers": MAX_TRIGGERS, "trigger": MAX_TRIGGER_CHARS, "skills": MAX_SKILLS}}

    def read(self, workspace_id: object, slug: object) -> dict:
        ws = self._workspace(workspace_id)
        slug = slug_for(slug)
        fd = self._open(ws)
        try:
            skill = self._approved(ws, [read_one(fd, slug)])[0]
            return {"skill": skill.detail(ws.id if ws else None, self._directory(ws))}
        finally:
            if fd is not None:
                os.close(fd)

    def create(self, body: dict) -> dict:
        ws = self._workspace(body.get("workspaceId"))
        slug = slug_for(body.get("slug"))
        data = render(validate_fields(body))
        with self.lock:
            fd = self._open(ws, create=True)
            try:
                if len(scan(fd)) >= MAX_SKILLS:
                    raise ApiError(409, "too_many_skills", f"a place can hold at most {MAX_SKILLS} skills")
                try:
                    _write_new(fd, slug + SUFFIX, data)
                except OSError as err:
                    raise os_error(err) from None
                self._approve(ws, slug, digest(data))  # the owner wrote it here
                return {"skill": parse(slug, data).detail(ws.id if ws else None, self._directory(ws))}
            finally:
                os.close(fd)

    def save(self, body: dict) -> dict:
        ws = self._workspace(body.get("workspaceId"))
        slug = slug_for(body.get("slug"))
        data = render(validate_fields(body))
        with self.lock:
            fd = self._open(ws)
            if fd is None:
                raise ApiError(404, "skill_not_found", "no such skill")
            try:
                try:
                    _replace(fd, slug + SUFFIX, data, body.get("expectedHash"))
                except ApiError as err:
                    if err.status == 404:
                        raise ApiError(404, "skill_not_found", "no such skill") from None
                    raise
                except OSError as err:
                    raise os_error(err) from None
                # Saving in Quartizo is the owner looking at this exact text.
                self._approve(ws, slug, digest(data))
                return {"skill": parse(slug, data).detail(ws.id if ws else None, self._directory(ws))}
            finally:
                os.close(fd)

    def delete(self, body: dict) -> dict:
        ws = self._workspace(body.get("workspaceId"))
        slug = slug_for(body.get("slug"))
        with self.lock:
            fd = self._open(ws)
            if fd is None:
                raise ApiError(404, "skill_not_found", "no such skill")
            try:
                name = slug + SUFFIX
                try:
                    _check_hash(_read(fd, name), body.get("expectedHash"))
                    os.unlink(name, dir_fd=fd)
                    self._approve(ws, slug, None)
                except ApiError as err:
                    if err.status == 404:
                        raise ApiError(404, "skill_not_found", "no such skill") from None
                    raise
                except OSError as err:
                    raise os_error(err) from None
                return {"ok": True}
            finally:
                os.close(fd)
