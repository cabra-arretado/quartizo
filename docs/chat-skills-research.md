# Chat skills you can manage in Quartizo: research

Status: research, nothing built. Measured against KiroCrew at `bdb1c87ff6`
(after 0.13.1) and Quartizo 0.16.0, 2026-12-09.

## The goal

The person writes their own skills (for example "weekly review", "triage my
inbox note", "write a ticket in our team's style"). They:

1. **work in the Chat tab**: the Notes agent follows a skill when asked, or
   when it fits the request;
2. **are managed in Quartizo**: listed, created, edited, turned off and deleted
   in the app, with no trip to KiroCrew's Skills page.

## What KiroCrew gives an app today

| Need | KiroCrew today | Usable by Quartizo? |
| --- | --- | --- |
| Ship fixed skills with the app | `app.json` `skills: [...]`; KiroCrew links them into `~/.kiro/crew/skills/quartizo/<name>` (`apps/bridges_skills.py`) | Yes, we already ship `quartizo-notes` this way. But these are package files: an app update replaces them, so they can't hold the person's skills |
| List skills | `GET /api/skills` | Readable if we add `/api/skills` to `permissions.api` |
| Create, edit, delete skills | `POST /api/skills`, `PUT`/`DELETE /api/skills/{name}` | **No.** Every write goes through `_deny_non_owner_skill_operation` (`dashboard/handlers/prompts_caller_gates.py`), which refuses any app token. KiroCrew says why: skill text goes into agent context, so a skill write is an instruction-injection surface, and only the dashboard owner may make one. A `permissions.api` grant opens the route but doesn't get past that check |
| Project skills | `<project>/.kiro/skills/*/SKILL.md` load for a chat slot whose project is that folder, **after the owner trusts the folder** (`/api/skills/-/trust`, owner only) | Partly: see option C |
| Put text into the next turn | `POST /api/chat/slots/{key}/context {content, source}`: silent, consumed by the next message, at most 40,000 characters and 10 pending per source | Yes, Quartizo already uses it to attach notes |
| Agent resources | `agents/quartizo-notes.json` `resources: ["skill://…/SKILL.md"]`: a fixed list chosen at install | Fixed, so it can't follow a list the person edits |

So KiroCrew will not let Quartizo write into its skill catalog, and it does that
on purpose. Any design either keeps the skills in Quartizo, or gets the owner to
approve them in KiroCrew.

## Options

### A. Quartizo keeps the skills and hands them to the agent (recommended)

Skills are Markdown files that Quartizo owns, in the same shape as a KiroCrew
skill (`SKILL.md` frontmatter: `name`, `description`, `triggers`, then the
body), so the person can move one to KiroCrew later unchanged.

- **Storage.** Either Quartizo's data home (`skills/<name>.md`, applies to every
  folder) or the vault itself (`<vault>/.quartizo/skills/`, travels with the
  vault and its git history). Both is reasonable: personal skills in the data
  home, vault skills in the vault, where a vault skill wins on a name clash.
- **Managing them.** A Skills section in Settings (or its own tab): list, new,
  edit (the same Markdown editor the Notes tab uses), on/off, delete. All
  through Quartizo's own backend, which already reads and writes these
  folders. No new KiroCrew permission.
- **Using one on purpose.** A Skills button in the Chat composer row, next to
  Model and Approvals (the same `ComposerMenu` and `composerControls` slot).
  Picking one sends the skill body through `POST /api/chat/slots/{key}/context`
  with a short header ("The person asked you to follow the skill *Weekly
  review* for this message"), and the composer shows a chip until the message
  is sent. A `/name` typed in the composer can do the same.
- **Using one when it fits.** Running the helper needs `execute_bash`, which
  is not in the agent's `allowedTools`, so every call would ask for approval.
  Instead, the folder context Quartizo already queues lists each enabled skill
  (short name, name, description, trigger words and file path, at most 30).
  `SKILL.md` gains one rule: "if one clearly fits the request, read its file
  with `fs_read`, follow it, and say which one you used". `fs_read` is in
  `allowedTools`, so this needs no approval prompt. The helper also gets
  read-only `skills` and `skill <name>` commands for when no list is in the
  context.

Why: it works on KiroCrew 0.13.1 with no upstream change, it is fully in
Quartizo's hands, and it matches how Quartizo already treats a vault's
`AGENTS.md`, which is the person's own instructions read at run time.

Costs and limits:

- The skills reach the agent as message context or a helper's output, not as
  KiroCrew skills. They don't show on KiroCrew's Skills page, KiroCrew's
  trigger matching doesn't fire them, and other KiroCrew agents don't see them.
- The "when it fits" path depends on the agent running `skills`. That costs one
  tool call per turn, and the agent may skip it. Picking a skill on purpose is
  the dependable path.
- Threat model: a skill is instructions the agent follows. Only the person, in
  Quartizo's UI, writes them (the agent must not, unless the person asks). The
  file-safety rules in `SKILL.md` still come first. A vault shared with other
  people means their skills reach your agent. `docs/threat-model.md` needs a
  section, like the one for `AGENTS.md`.

### B. Ask KiroCrew for app-managed skills (upstream)

A KiroCrew change that lets an app create, edit and delete skills **only under
its own namespace** (`skills/quartizo/user/*`), with:

- an `app.json` permission such as `permissions.skills: "own"`, approved by the
  owner at install time like other grants;
- a KiroCrew notice or approval the first time an app-written skill loads, since
  KiroCrew's reason for the owner-only rule still applies;
- the app agent loading its own namespace (a `skill://…/quartizo/user/*` glob, or
  KiroCrew's normal selection).

This is the "native" answer: the skills become real KiroCrew skills, with
trigger matching and a Skills page entry. But it changes a deliberate security
rule, so expect review and time, and Quartizo would need a fallback until it
ships. It suits a later move from A to B, because A's files already use the
`SKILL.md` format.

### C. Vault project skills (`<vault>/.kiro/skills`)

Quartizo writes skills into `<vault>/.kiro/skills/<name>/SKILL.md`, which it can
already do, and binds the chat slot's project to the vault, so KiroCrew loads
them as project skills.

- Needs the owner to trust each vault folder in KiroCrew (owner only, outside
  Quartizo).
- Binding a project to the slot changes more than skills: the agent's working
  folder and its sandbox scope. It needs its own measurement.
- Kiro Notes, or any Kiro agent opened in that folder, sees the same skills,
  which can be good or bad.
- One vault per Conversation; skills for "all my folders" don't fit.

Worth a spike, but too many side effects to be the main design.

### D. Quartizo writes into `~/.kiro/crew/skills` directly. Rejected

The backend could write there through the filesystem. That gets around the
owner-only rule KiroCrew enforces on purpose, the next app reconcile or
`skills_dedupe` pass may undo it, and it breaks the app's trust contract.

## Recommendation

Build **A**, in two releases:

1. Skills stored in Quartizo, managed in Settings, and picked on purpose from a
   Skills button in the Chat composer (context endpoint).
2. The helper's `skills` and `skill <name>` commands plus the `SKILL.md` rule, so
   the agent can choose one when it fits.

At the same time, open a KiroCrew issue for **B** describing A, so the skills can
become native later without changing their format.

## Open questions for the person

- Where should skills live: Quartizo's data home (every folder), the vault (the
  vault's own, versioned with it), or both?
- Should the agent pick skills by itself, or only when the person picks one?
- Should the agent be allowed to draft a new skill when asked ("save this as a
  skill"), with the person confirming in the UI?
- A starter set (weekly review, ticket triage, meeting note), or start empty?
