# Hand-off: app-managed skills in KiroCrew (option B)

For: an agent working in the KiroCrew repository (`~/Workspace/KiroCrew`).
From: the Quartizo app (`~/Workspace/quartizo`), 2026-12-09.
Background: [chat-skills-research.md](chat-skills-research.md). Quartizo 0.17.0
ships option A, where Quartizo stores the skills and hands them to the agent. This
hand-off is the native follow-up: KiroCrew lets an app manage skills of its own.

## The problem in one paragraph

An app such as Quartizo wants the person to create, edit, turn off and delete
their own skills inside the app, and have the app's chat agent use them as real
KiroCrew skills: in the catalog, matched by triggers, and loaded through
`skill://`. Today KiroCrew refuses every skill write from an app token.
`POST /api/skills`, `PUT`/`DELETE /api/skills/{name}`, pin, inject-on-trigger and
the pending approve/dismiss calls all run `_deny_non_owner_skill_operation`
(`src/kiro_crew/dashboard/handlers/prompts_caller_gates.py:43`), which admits only
`is_owner_dashboard_request`. A `permissions.api: ["/api/skills"]` grant gets
through `app_token_path_allowed` (`dashboard/token_auth_app_scope.py:203`), but
not that handler check. The refusal is deliberate: skill text enters agent context,
so a skill write is an instruction-injection surface. **The design must keep that
property**: no skill text an app wrote may reach an agent until the owner has
agreed to it.

## What exists that you can build on

| Piece | Where | Use |
| --- | --- | --- |
| App skill linking | `apps/bridges_skills.py` `_register_skills`: links `app.json` `skills[]` into `<skills>/<app>/<name>` plus a flat link | The namespace `<skills>/<app>/` already belongs to the app. Its packaged skills are links into the read-only app install |
| Pending auto-skill queue | `skills_review.py`, `skills_auto_model.py` (`AUTO_SKILL_NAMESPACE`), routes `/api/skills/-/pending*` | A ready-made "text nobody vetted waits for the owner" flow, with redaction, script validation, diff preview, approve and dismiss. **This is the model to reuse** |
| Project skill consent | `skill_trust.py`: a per-directory consent store, which fails closed | A pattern for a durable owner grant |
| Owner cards from apps | `permissions.proposeCrewmate` + `apps/crewmate_sdk.py` + `change_card_catalog.py` | An app raises a card, and nothing happens until the owner presses it |
| Permission declaration | `apps/manifest_sections.py:489` `Permissions` | Where a new flag goes. Added grants already hold back for owner approval on update (`manager_install.py:739`, "update added permissions…; approve to grant them") |
| App identity on requests | `request["app"]`, set by token auth | Which app is calling. Never trust a body field for it |
| Skill writes | `SkillsLoader.create_skill` → `skill_runtime/authoring.py`; `_SKILL_WRITE_LOCK` and `base_hash` compare-and-swap in `prompts_skill_edits.py` | Reuse them; don't write files from scratch |
| Readonly prefixes | `READONLY_SKILL_KEY_PREFIXES` (`kiro-user/`, `kiro-workspace/`) | Add an equivalent rule so an app can't write outside its own namespace |

## Proposed design

### 1. Manifest

A new permission, `permissions.skills: "own"`. It defaults to off. Like other
grants, it is shown on install and update and approved by the owner. Validate it in
`apps/permissions.py:validate_permissions`, and show it in
`format_permissions_summary`. Only the value `"own"` exists for now.

### 2. Namespace

An app may write only under `<app>/user/<slug>`, for example
`quartizo/user/weekly-review`. That keeps it apart from the packaged
`<app>/<skill>` links, which app updates replace. A slug is `[a-z0-9-]{1,64}`.
Refuse nesting below `user/`, links, and any `..`. No flat link is made for these,
so an app skill can't shadow a top-level skill name.

### 3. Routes (app tokens only)

Use a separate surface rather than loosening the owner routes, so the owner check
on `/api/skills` stays untouched:

```
GET    /api/apps/-/skills               -> [{slug, name, description, triggers, enabled, status, hash, updatedAt}]
POST   /api/apps/-/skills               {slug, content}           -> 201 {slug, status:"pending", hash}
PUT    /api/apps/-/skills/{slug}        {content, base_hash}      -> 200 {status:"pending", hash} | 409 hash_mismatch
POST   /api/apps/-/skills/{slug}/enabled {enabled}                -> 200
DELETE /api/apps/-/skills/{slug}                                  -> 204
```

- The app comes from `request["app"]`. Dashboard callers get 404 here; they use
  `/api/skills`.
- Each route requires `permissions.skills == "own"` approved. Otherwise 403
  `skills_permission_required`.
- Bounds: `content` is at most the existing SKILL.md limit, with valid
  frontmatter (`name`, `description`, optional `triggers`). No scripts or extra
  files in v1 (text only), which removes the script-validation question. Cap
  each app at about 100 skills and send 429 beyond that.
- SEL-audit every write, as `api_skills_create` does.
- `enabled:false` keeps the file but drops it from the catalog. Disabling must not
  need owner approval; it only removes context.

### 4. Owner approval: the security core

A create or a changed body becomes **pending**, and is not loaded, until the owner
approves it. Reuse the pending queue in `skills_review.py`:

- Store app candidates beside the auto-skill candidates, tagged with the app's
  name, so `/api/skills/-/pending` lists them with an "from app Quartizo" label,
  a redacted body and a diff against the live version.
- Approve: the candidate replaces the live `<app>/user/<slug>/SKILL.md`. Dismiss:
  the candidate is dropped, the live version stays, and the app sees
  `status:"dismissed"`.
- Until approval, an update leaves the **previous approved** body live.
- **Open decision for the owner:** offer a per-app "trust this app's skills"
  grant that auto-approves later writes, stored the way `skill_trust.py` stores
  project grants, owner only and fail closed. Recommendation: offer it, off by
  default, and revocable in the app's settings page.
- Show the app the status, `pending | live | dismissed`, so it can show "Waiting
  for approval in KiroCrew". A `skills.changed` app event (in
  `permissions.events`) avoids polling.

### 5. Loading

- Live, enabled `<app>/user/*` skills join the normal catalog (they're under the
  skills dir already), so triggers and `skill_search` work.
- Let an app agent's `resources` take a namespace glob such as
  `skill://~/.kiro/crew/skills/quartizo/user/*/SKILL.md`. Check how
  `agent_materialization/worker_agent.py` (around lines 707 and 816) expands
  `skill://` entries today, and whether a glob is accepted. If not, add support
  limited to the app's own namespace.
- Removing an app removes `<app>/user/` along with its links
  (`_deregister_skills`), after the uninstall flow's existing confirmation.
  Consider keeping a backup, since these are the person's own words.

### 6. What must not change

- `/api/skills` writes stay owner only.
- No skill text from an app enters any agent context before owner approval
  (unless the owner granted per-app trust).
- An app never reads or writes another app's namespace, or a non-app skill.

## Tests to add (KiroCrew)

- An app token without the grant gets 403 on every route. With the grant, a
  write to another app's slug, to `../x`, to nested paths, or with a symlinked
  `user/` is refused.
- Create gives pending, and the catalog doesn't contain it. Approve gives live,
  and the catalog does. Update gives pending while the old body stays live.
  Dismiss keeps the old body.
- `base_hash` mismatch gives 409. Disable drops it from the catalog with no
  approval.
- The pending list labels the app, and the body is redacted.
- Per-app trust, if built: auto-approve, revoke, and an unreadable store that
  fails closed.
- Uninstall removes `<app>/user/`.
- An app-agent `skill://` glob loads only that app's live skills.

## How Quartizo will use it

Quartizo 0.17.0 keeps skills in its own data home and in each vault's
`.quartizo/skills/`, served by its backend. The agent's helper reads them
(`skills` / `skill <name>` commands), and the Chat composer has a Skills button
that attaches one to the next message. Once B ships, Quartizo will:

1. add `permissions.skills: "own"` and `minKiroCrewVersion` bumped;
2. mirror each personal skill to `/api/apps/-/skills`, and show
   pending/live status in its Skills settings;
3. drop the helper path for skills that are live in KiroCrew, while keeping vault
   skills on the helper path, since they belong to a folder, not to the app.

The file format already matches (`SKILL.md` frontmatter `name`, `description`,
`triggers`), so the mirror is a copy.

## Deliverables

- A KiroCrew PR with the manifest flag, routes, pending-queue integration,
  loading, tests and docs (app SDK docs: permissions and the new routes).
- A short note back to the Quartizo session on the final route shapes and
  status values.
