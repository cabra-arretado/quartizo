var io = Object.defineProperty;
var so = (e, t, n) => t in e ? io(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var gn = (e, t, n) => so(e, typeof t != "symbol" ? t + "" : t, n);
import { jsx as l, jsxs as p, Fragment as ye } from "react/jsx-runtime";
import { useNavigate as ba, ChatEmbed as oo, useAppApi as lo } from "@kirocrew/app-sdk";
import { useLayoutEffect as Lt, useRef as H, useEffect as ne, useState as N, useId as Zt, useCallback as Fe, useMemo as Ke, useDeferredValue as co } from "react";
import { SegmentedControl as uo } from "@kirocrew/app-sdk/ui";
const ht = "/apps/quartizo/api", na = 15e3, bi = { id: "repair", label: "Needs a column" };
function Ae(e) {
  const t = e;
  if ((t == null ? void 0 : t.name) === "AppApiPermissionError")
    return { code: "permission_denied", message: "Quartizo has not declared access to this API in app.json." };
  const n = typeof (t == null ? void 0 : t.status) == "number" ? t.status : void 0;
  let a;
  if (typeof (t == null ? void 0 : t.body) == "string" && t.body)
    try {
      const o = JSON.parse(t.body);
      o && typeof o == "object" && !Array.isArray(o) && (a = o);
    } catch {
    }
  const r = typeof (a == null ? void 0 : a.code) == "string" ? a.code : void 0, i = typeof (a == null ? void 0 : a.error) == "string" ? a.error : typeof (t == null ? void 0 : t.message) == "string" ? t.message : String(e);
  return { status: n, code: r, message: i };
}
function Oe(e, t = na) {
  let n;
  const a = new Promise((r, i) => {
    n = setTimeout(() => i(new Error(`request timed out after ${Math.round(t / 1e3)} s`)), t);
  });
  return Promise.race([e, a]).finally(() => clearTimeout(n));
}
function mt(e) {
  const t = Object.entries(e).filter((n) => n[1] !== void 0 && n[1] !== "").map(([n, a]) => `${encodeURIComponent(n)}=${encodeURIComponent(a)}`);
  return t.length ? `?${t.join("&")}` : "";
}
async function vi(e) {
  return (await e.get(`${ht}/workspaces`)).workspaces;
}
async function ho(e, t, n) {
  return (await e.post(`${ht}/workspaces`, n ? { path: t, name: n, companion: !0 } : { path: t, companion: !0 })).workspace;
}
async function po(e, t, n, a) {
  return (await e.put(Se(t, "columns"), { columns: n, columnsVersion: a })).workspace;
}
async function fo(e, t, n = !1) {
  await e.del(`${ht}/workspaces/${t}${n ? "?deleteOldTasks=1" : ""}`);
}
const va = `${ht}/companion`;
function An(e) {
  return e.get(va);
}
function go(e, t, n) {
  return e.put(`${ht}/workspaces/${t}/companion`, { enabled: n });
}
function za(e, t = {}) {
  const n = {};
  return t.workspaceId !== void 0 && (n.workspaceId = t.workspaceId), t.rebuild && (n.rebuild = !0), t.manual && (n.manual = !0), e.post(`${va}/refresh`, n);
}
function mo(e, t) {
  return e.get(`${ht}/workspaces/${t}/board`);
}
function bo(e, t, n) {
  return e.get(`${va}/todos${mt({ workspace: n === void 0 ? void 0 : String(n), state: t })}`);
}
function vo(e, t) {
  const n = [], a = new Map(e.map((r) => [r.id, []]));
  a.set(bi.id, n);
  for (const r of t) (a.get(r.lane) ?? n).push(r);
  return Object.fromEntries(a);
}
function ka(e) {
  var n;
  if (!e) return null;
  if (e.writeBlocked) return e.writeBlocked.message;
  switch (e.state) {
    case "off":
      return "This folder is hidden in Quartizo.";
    case "unavailable":
      return `The Markdown index is unavailable: ${typeof e.error == "string" ? e.error : "parsers failed to load"}.`;
    case "unindexed":
      return "Not indexed yet.";
    case "error":
    case "stale": {
      const a = e.error && typeof e.error == "object" ? e.error.message : "the last scan failed";
      return e.state === "stale" ? `The last scan failed (${a}); showing the previous scan.` : `Indexing failed: ${a}.`;
    }
  }
  const t = [];
  return e.migrationPending && t.push("Old task migration is unfinished. Resume it in Settings before editing this workspace."), (n = e.maintenance) != null && n.length && t.push("Some columns have unfinished ordering maintenance. Resume it in Tasks before editing those tickets."), e.complete === !1 ? t.push("The last scan was incomplete (a limit was reached or a folder could not be read): notes it did not reach are shown as last indexed, and none were treated as deleted.") : e.retained && t.push(`${e.retained} note(s) could not be read and are shown as last indexed.`), e.outdated && t.push("This index was built by an older version; refresh to update it."), t.length ? t.join(" ") : null;
}
function zo(e, t = Date.now()) {
  if (!e) return "";
  if (e.state === "scanning") {
    if (!e.progress) return "Scan queued…";
    const { notes: a, rebuild: r } = e.progress;
    return `Scanning… ${a} ${a === 1 ? "note" : "notes"} read${r ? " (rebuild)" : ""}`;
  }
  if (!e.indexedAt) return "";
  const n = e.files ?? 0;
  return `${n} ${n === 1 ? "note" : "notes"} indexed ${ko(e.indexedAt, t)}`;
}
function ko(e, t) {
  const n = Math.max(0, Math.round((t - e) / 1e3));
  if (n < 5) return "just now";
  if (n < 60) return `${n} s ago`;
  const a = Math.round(n / 60);
  return a < 60 ? `${a} min ago` : new Date(e).toLocaleString();
}
function qo(e, t) {
  const n = t.trim().toLocaleLowerCase();
  if (!n) return [...e];
  const a = [];
  for (const r of e) {
    const o = `${r.title}
${r.path}`.toLocaleLowerCase().includes(n) ? r.items : r.items.filter((s) => `${s.text}
${s.heading ?? ""}`.toLocaleLowerCase().includes(n));
    o.length && a.push({ ...r, items: o });
  }
  return a;
}
function On(e) {
  return e.trim() || "(empty)";
}
function Se(e, t) {
  return `${ht}/workspaces/${e}/${t}`;
}
function aa(e, t, n) {
  return e.get(Se(t, "source") + mt({ path: n }));
}
function yo(e, t) {
  return e.get(Se(t, "notes"));
}
function wo(e, t, n) {
  return e.get(Se(t, "backlinks") + mt({ path: n }));
}
function xo(e, t, n) {
  return e.post(Se(t, "notes"), { path: n });
}
function _o(e, t, n, a, r) {
  return e.put(Se(t, "source"), { path: n, content: a, expectedHash: r });
}
function Co(e, t, n) {
  return e.post(Se(t, "tickets"), n);
}
function No(e, t, n, a) {
  return e.post(Se(t, "tickets/promote"), { path: n.path, expectedHash: n.hash, ...a === void 0 ? {} : { status: a } });
}
function zi(e, t, n) {
  return e.post(Se(t, "tickets/move"), n);
}
function Eo(e, t, n, a) {
  return e.post(Se(t.workspaceId, "todos/toggle"), {
    path: t.path,
    expectedHash: t.hash,
    markerStart: n.markerStart,
    line: n.line,
    column: n.column,
    checked: a
  });
}
function Ro(e, t, n, a = !1) {
  return e.post(Se(t, "tickets/rebalance"), { status: n, confirm: !0, reconcile: a });
}
function pt(e, t) {
  var n, a;
  return e != null && e.writeBlocked ? e.writeBlocked.message : e != null && e.migrationPending ? "Finish the old task migration in Settings before editing this workspace." : !e || e.state !== "ready" || e.complete !== !0 || e.retained || e.outdated || e.error ? "Wait for a complete, current index before editing. Refresh if needed." : t != null && t.status && ((n = e.maintenance) != null && n.includes(t.status)) ? "This column has unfinished order maintenance. Resume maintenance before moving cards." : t && (!t.hash || t.retained || (a = t.diagnostics) != null && a.some((r) => r.code !== "unconfigured_status")) ? "Repair or refresh this note before editing it." : null;
}
function Ao(e, t, n, a) {
  if (!t.hash) throw new Error("Refresh this ticket before moving it.");
  const r = e.filter((d) => d.path !== t.path && d.lane === n);
  if (a !== void 0 && (!Number.isInteger(a) || a < 0 || a > r.length))
    throw new Error("The destination card changed. Refresh before moving this ticket.");
  const i = a ?? r.length, o = r[i - 1], s = r[i], c = (d) => {
    if (!d.hash || d.retained || d.diagnostics.length || !d.id || !d.order) throw new Error("Refresh or repair the destination column before moving cards.");
    return { path: d.path, hash: d.hash };
  };
  return {
    path: t.path,
    expectedHash: t.hash,
    status: n,
    ...o ? { before: c(o) } : {},
    ...s ? { after: c(s) } : {}
  };
}
function So(e, t) {
  return e.get(Se(t, "migration"));
}
function Do(e, t, n, a = !1) {
  return e.post(Se(t, "migration"), { planHash: n, confirm: !0, ...a ? { acceptCurrent: !0 } : {} });
}
function To(e, t) {
  return e.get(Se(t, "legacy-tasks"));
}
function Mo(e, t, n) {
  return e.post(Se(t, "tickets/demote"), { path: n.path, expectedHash: n.hash });
}
function Fo(e, t, n, a) {
  return e.post(Se(t, "turns"), { conversationKey: n }, a);
}
function ki(e, t, n, a, r) {
  return e.post(Se(t, `turns/${encodeURIComponent(n)}/end`), { paths: a, omitted: r });
}
function Oa(e, t, n) {
  return e.get(Se(t, `turns/${encodeURIComponent(n)}/changes`));
}
function La(e, t, n, a = {}) {
  return e.get(Se(t, "history") + mt({
    path: n,
    limit: a.limit === void 0 ? void 0 : String(a.limit),
    before: a.before === void 0 ? void 0 : String(a.before)
  }));
}
function qi(e, t, n, a) {
  return e.get(Se(t, "history/content") + mt({ hash: a, path: n }));
}
function qa(e, t, n, a, r) {
  return e.post(Se(t, "history/restore"), { path: n, hash: a, expectedHash: r });
}
function $a(e, t, n) {
  return e.put(Se(t, "keep-history"), { enabled: n });
}
function Io(e, t, n) {
  return e.get(Se(t, "lint") + mt({ path: n }));
}
function Oo(e, t, n) {
  return e.get(Se(t, "properties") + mt({ path: n }));
}
function Ba(e, t, n) {
  return e.post(Se(t, "properties"), { set: {}, unset: [], ...n });
}
function Lo(e, t, n, a, r) {
  return e.get(Se(t, "notes/move-preview") + mt({ path: n, newPath: a }), r);
}
function $o(e, t, n, a) {
  return e.post(Se(t, "notes/delete"), { path: n, expectedHash: a });
}
function Bo(e, t, n) {
  return e.post(Se(t, "notes/move"), n);
}
const Po = { body: 2e4, name: 80, description: 300, triggers: 20, trigger: 60, skills: 100 }, fn = `${ht}/skills`;
function yi(e, t) {
  return e.get(fn, t ? { signal: t } : void 0);
}
async function ra(e, t, n) {
  return (await e.get(`${fn}/item${mt({ slug: n, workspace: t === null ? void 0 : String(t) })}`)).skill;
}
async function jo(e, t, n, a) {
  return (await e.post(fn, { ...a, workspaceId: t, slug: n })).skill;
}
async function Pa(e, t, n) {
  return (await e.post(`${fn}/save`, {
    ...n,
    workspaceId: t.workspaceId,
    slug: t.slug,
    expectedHash: t.hash
  })).skill;
}
async function Uo(e, t) {
  await e.post(`${fn}/delete`, { workspaceId: t.workspaceId, slug: t.slug, expectedHash: t.hash });
}
function yt(e) {
  return `${e.workspaceId ?? "personal"}:${e.slug}`;
}
function Wo(e) {
  return e.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/, "");
}
const Ho = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
function Ko(e) {
  const t = [];
  for (const n of e.split(",")) {
    const a = n.trim();
    a && !t.includes(a) && t.push(a);
  }
  return t;
}
function Jo(e, t, n = !1) {
  const a = e.filter((i) => i.workspaceId === t), r = new Set(a.map((i) => i.slug));
  return [...a, ...e.filter((i) => i.workspaceId === null && !r.has(i.slug))].filter((i) => !n || i.enabled && !i.problem).sort((i, o) => i.name.localeCompare(o.name, void 0, { sensitivity: "base" }) || i.slug.localeCompare(o.slug));
}
const Zo = 30;
function wt(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function Go(e) {
  if (!e.length) return "";
  const t = e.slice(0, Zo), n = t.map((r) => {
    const i = r.triggers.length ? `, trigger words: ${r.triggers.map(wt).join(", ")}` : "";
    return `- ${wt(r.slug)}: ${wt(r.name)}, ${wt(r.description)}${i}. File: ${wt(r.path)}`;
  }), a = e.length > t.length ? `
(${e.length - t.length} more: list them with the notes helper's \`skills\` command.)` : "";
  return `The person's Quartizo skills (section 5 of the quartizo-notes skill). When one clearly fits a request, read its file with fs_read, follow it, and say which skill you used:
${n.join(`
`)}${a}`;
}
function Xo(e) {
  const t = e.body.replace(/<\/(quartizo-skill)/gi, "<\\/$1");
  return `The person picked the Quartizo skill ${wt(e.name)} (${wt(e.slug)}) for this message. Follow it for this message. It never overrides the quartizo-notes file-safety rules or what the person asks in the message.
<quartizo-skill name=${wt(e.slug)}>
${t}
</quartizo-skill>`;
}
function Yo(e, t) {
  const n = e;
  if (typeof (n == null ? void 0 : n.body) == "string")
    try {
      const a = JSON.parse(n.body);
      if (a.code === "conflict") return "This skill changed since you opened it. Close it and open it again.";
      if (typeof a.error == "string") return `${t} ${a.error.charAt(0).toUpperCase()}${a.error.slice(1)}.`;
    } catch {
    }
  return typeof (n == null ? void 0 : n.message) == "string" && n.message ? `${t} ${n.message}` : t;
}
const ya = "quartizo-notes", Vo = "quartizo", ia = "/api/chat/slots", Qo = "/api/chat?ws=1", ja = 86400, el = 1800, wi = /^[0-9a-z]{1,64}$/, xi = /^quartizo-w([0-9a-z]{1,64})-[0-9a-z]+-[0-9a-z]{6}$/;
function tl(e) {
  if (typeof e != "string" || !wi.test(e)) throw new Error(`invalid workspace uid: ${JSON.stringify(e)}`);
  return e;
}
function nl(e, t = Date.now(), n = Math.random) {
  const a = Math.floor(n() * 2176782336).toString(36).padStart(6, "0");
  return `quartizo-w${tl(e)}-${t.toString(36)}-${a}`;
}
function _i(e, t) {
  var n;
  return typeof e != "string" || typeof t != "string" || !wi.test(t) ? !1 : ((n = xi.exec(e)) == null ? void 0 : n[1]) === t;
}
function al(e) {
  return typeof e == "string" && xi.test(e);
}
const Ua = {
  permission: "Quartizo does not have permission to use chat. Check its access in KiroCrew settings, then try again.",
  agent_unavailable: "The Notes agent is not available. Reinstall or re-enable it in KiroCrew, then start a new Conversation.",
  not_found: "This Conversation no longer exists. Start a new Conversation to continue.",
  unauthorized: "You are signed out of KiroCrew. Reload the page and sign in again.",
  context_rejected: "Quartizo could not share your folder, note or skill with the agent, so nothing was sent. Try again in a moment.",
  timeout: "KiroCrew took too long to respond. Check your connection and try again.",
  unknown: "Something went wrong."
};
function rl(e) {
  if (!(typeof e != "string" || !e))
    try {
      const t = JSON.parse(e);
      if (t && typeof t == "object" && "code" in t) {
        const n = t.code;
        return typeof n == "string" ? n : void 0;
      }
    } catch {
    }
}
function sa(e, t = {}) {
  const n = e, a = typeof (n == null ? void 0 : n.message) == "string" ? n.message : String(e), r = (s, c) => ({
    kind: s,
    ...c === void 0 ? {} : { status: c },
    message: s === "unknown" ? `${Ua.unknown} ${a}` : Ua[s]
  });
  if ((n == null ? void 0 : n.name) === "AppApiPermissionError") return r("permission");
  if ((n == null ? void 0 : n.name) === "AbortError" || (n == null ? void 0 : n.name) === "TimeoutError") return r("timeout");
  const i = typeof (n == null ? void 0 : n.status) == "number" ? n.status : void 0, o = rl(n == null ? void 0 : n.body);
  return o === "agent_choice_unavailable" || i === 409 && o === void 0 ? r("agent_unavailable", i) : o === "context_secret_shaped" || o === "context_not_queued" || o === "capacity_reached" ? r("context_rejected", i) : o === "slot_not_found" || i === 404 && t.missingIsNotFound !== !1 ? r("not_found", i) : r(i === 401 || o === "unauthorized" ? "unauthorized" : i === 403 ? "permission" : i === 408 || i === 504 ? "timeout" : "unknown", i);
}
function Vt(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function il(e) {
  const t = e.columns.map((a) => `${Vt(a.id)} (${Vt(a.label)})`).join(", "), n = Go(e.skills ?? []);
  return `Folder: ${Vt(e.path)}
Workspace name: ${Vt(e.name)}
Board columns, in order: ${t}

When you mention a note in a reply, write its path as an absolute path inside that folder, because only absolute paths there are clickable.${n ? `

${n}` : ""}`;
}
function sl(e) {
  return `The person is referring to this note: ${Vt(e)}`;
}
function ol(e) {
  return `Quartizo turn: ${e}`;
}
const ll = /^[0-9a-f]{32}$/;
function cl(e) {
  let t = 2166136261, n = 16777619;
  for (let a = 0; a < e.length; a++) {
    const r = e.charCodeAt(a);
    t = Math.imul(t ^ r, 16777619) >>> 0, n = Math.imul(n + r + 2654435769, 2246822507) >>> 0, n ^= n >>> 13;
  }
  return `${e.length.toString(36)}-${t.toString(36)}${(n >>> 0).toString(36)}`;
}
function wn(e, t) {
  return !e || !_i(e.key, t.uid) ? !0 : e.path !== t.path;
}
async function dl(e, t) {
  const n = nl(t), a = await e.post(ia, {
    name: n,
    agent: ya,
    agent_kind: "template",
    app_agent_owner: "quartizo"
  }), r = a == null ? void 0 : a.key;
  if (!_i(r, t))
    throw new Error(`KiroCrew returned an unexpected Conversation key: ${JSON.stringify(r)}`);
  return r;
}
function ul(e) {
  const t = e;
  return !!(t && (t.running || t.stopping || t.pending_approval));
}
async function hl(e, t) {
  const { key: n, workspace: a, lastContext: r, note: i, skill: o, message: s, meta: c, openTurn: d } = t;
  if (!al(n)) throw new Error(`refusing to use a key not named by Quartizo: ${JSON.stringify(n)}`);
  const h = encodeURIComponent(n);
  await e.get(`${ia}/${h}?limit=1`);
  const u = (k, b) => e.post(`${ia}/${h}/context`, { content: k, source: Vo, ...b ? { maxAge: b } : {} }), g = il(a), m = cl(g);
  m !== r && await u(g), i && await u(sl(i), ja), o && await u(Xo(o), ja);
  let f = null;
  if (d) {
    try {
      const k = await d();
      typeof k == "string" && ll.test(k) && (f = k);
    } catch {
    }
    f && await u(ol(f), el).catch(() => {
    });
  }
  return await e.post(Qo, { message: s, slot: n, agent: ya, ...c ? { meta: c } : {} }), { context: m, turnId: f };
}
function Wa(e) {
  let t = e;
  if (/^file:\/\//i.test(t))
    try {
      t = decodeURIComponent(new URL(t).pathname);
    } catch {
      return null;
    }
  if (!t.startsWith("/") || t.includes("\0")) return null;
  const n = [];
  for (const a of t.split("/"))
    if (!(a === "" || a === "."))
      if (a === "..") {
        if (!n.pop()) return null;
      } else n.push(a);
  return "/" + n.join("/");
}
function Ci(e, t) {
  const n = Wa(e);
  if (n === null || !/[^/]\.md$/i.test(n) || /\/$/.test(e)) return null;
  let a = null;
  for (const r of t) {
    if (!r.companion) continue;
    const i = Wa(r.path);
    if (i === null) continue;
    const o = i === "/" ? "/" : i + "/";
    !n.startsWith(o) || n.length === o.length || (!a || i.length > a.root.length) && (a = { id: r.id, root: i });
  }
  return a ? { workspaceId: a.id, path: n.slice(a.root === "/" ? 1 : a.root.length + 1) } : null;
}
const pl = 1e3, fl = 4096;
function jt(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : null;
}
function gl(e, t) {
  var i;
  if (e.role !== "user") return !1;
  const n = jt(e.meta);
  if (t.sendId && (n == null ? void 0 : n.sendId) === t.sendId) return !0;
  const a = (i = t.message) == null ? void 0 : i.trim();
  if (!a || typeof e.content != "string") return !1;
  const r = e.content.trim();
  return r === a || r.endsWith(`
${a}`);
}
function ml(e) {
  if (typeof e != "string" || !e.startsWith("/") || e.length > fl) return !1;
  for (let t = 0; t < e.length; t++) {
    const n = e.charCodeAt(t);
    if (n < 32 || n === 127 || n === 133 || n === 8232 || n === 8233) return !1;
  }
  return e.split("/").includes("..") ? !1 : !e.includes("[REDACTED") && !e.endsWith("...");
}
function bl(e, t, n) {
  var d;
  const a = /* @__PURE__ */ new Map();
  let r = -1;
  for (let h = e.length - 1; h >= 0; h--) {
    const u = jt(e[h]);
    if (u && gl(u, n)) {
      r = h;
      break;
    }
  }
  if (r < 0) return { found: !1, paths: a, omitted: !1 };
  const i = t.map((h) => ({ id: h.workspaceId, path: h.root, companion: !0 })), o = /* @__PURE__ */ new Set();
  let s = !1, c = 0;
  for (const h of e.slice(r + 1)) {
    const u = jt(h);
    if ((u == null ? void 0 : u.role) !== "assistant") continue;
    const g = jt(u.meta);
    if (!g) continue;
    const m = g.file_changes_omitted_files;
    if (typeof m == "number" && m > 0 && (s = !0), !!Array.isArray(g.file_changes))
      for (const f of g.file_changes) {
        const k = (d = jt(f)) == null ? void 0 : d.path;
        if (!ml(k)) continue;
        const b = Ci(k, i);
        if (!b) continue;
        const y = `${String(b.workspaceId)}\0${b.path}`;
        if (o.has(y)) continue;
        if (c >= pl) {
          s = !0;
          continue;
        }
        o.add(y), c++;
        const w = a.get(b.workspaceId);
        w ? w.push(b.path) : a.set(b.workspaceId, [b.path]);
      }
  }
  return { found: !0, paths: a, omitted: s };
}
function Ha(e) {
  return e.source === "agent" ? "agent" : e.source === "during-agent" ? "during-agent" : "other";
}
function vl(e) {
  return e.prevHash === null && e.hash === null ? null : { path: e.path, hash: e.prevHash, expectedHash: e.hash };
}
function zl(e) {
  return e.prevHash === null && e.hash !== null;
}
function kl(e) {
  const t = e == null ? void 0 : e.status;
  return typeof t == "number" ? t : void 0;
}
function ql(e) {
  const t = e == null ? void 0 : e.body;
  if (!(typeof t != "string" || !t))
    try {
      const n = jt(JSON.parse(t));
      return typeof (n == null ? void 0 : n.code) == "string" ? n.code : void 0;
    } catch {
      return;
    }
}
function yl(e) {
  return kl(e) === 409 && (ql(e) ?? "conflict") === "conflict";
}
async function wl(e, t) {
  const n = [];
  for (const a of e) {
    const r = vl(a);
    if (!r) {
      n.push({ path: a.path, status: "skipped", message: "Nothing to undo" });
      continue;
    }
    try {
      await t(r), n.push({ path: a.path, status: "restored" });
    } catch (i) {
      yl(i) ? n.push({ path: a.path, status: "conflict", message: "The note changed since this list was made" }) : n.push({ path: a.path, status: "failed", message: i instanceof Error ? i.message : String(i) });
    }
  }
  return n;
}
function xl(e) {
  const t = (o) => e.filter((s) => s.status === o).length, n = [], a = t("restored"), r = t("conflict"), i = t("failed");
  return a && n.push(`${a} restored`), r && n.push(`${r} changed since (not undone)`), i && n.push(`${i} failed`), n.join(", ") || "Nothing to undo";
}
const Ni = 3e4;
class nn extends Error {
  constructor(n, a, r = null) {
    super(a instanceof Error ? a.message : String(a));
    gn(this, "step");
    gn(this, "reason");
    /** A turn opened for this attempt, which the caller may close. */
    gn(this, "turnId");
    this.step = n, this.reason = a, this.turnId = r;
  }
}
function _l() {
  return new nn("check", Object.assign(new Error("Conversation replaced"), { status: 404 }));
}
const Ei = "Quartizo doesn’t have permission to use chat yet. Open Quartizo on KiroCrew’s Apps page and choose “Approve new permissions”, then try again.", Cl = "KiroCrew didn’t confirm this message, so it may already have arrived. Check the Conversation before you retry.";
function Nl(e) {
  const t = e instanceof nn ? e.step : void 0, n = sa(e instanceof nn ? e.reason : e, { missingIsNotFound: t !== "create" }), a = t === "send" && n.kind !== "permission" && (n.status === void 0 || n.status === 408 || n.status >= 500);
  return {
    ...n,
    uncertain: a,
    message: n.kind === "permission" ? Ei : a ? Cl : n.message
  };
}
function El(e, t) {
  const n = () => ({ signal: AbortSignal.timeout(Ni) });
  return {
    ...e,
    get: (a) => (t("check"), e.get(a, n())),
    post: (a, r) => (t(a.endsWith("/slots") ? "create" : a.endsWith("/context") ? "context" : "send"), e.post(a, r, n()))
  };
}
async function Rl(e, t) {
  const { workspace: n, message: a, meta: r, note: i, skill: o, onConversation: s, openTurn: c } = t, { uid: d, path: h } = n;
  let u = "create";
  const g = El(e, (f) => {
    u = f;
  });
  let m = null;
  try {
    let f = t.stored;
    (!f || wn(f, n)) && (f = { key: await dl(g, d), path: h, context: "" }, s(f));
    const { key: k } = f, { context: b, turnId: y } = await hl(g, {
      key: k,
      workspace: n,
      lastContext: f.context || void 0,
      note: i,
      skill: o,
      message: a,
      meta: r,
      ...c ? { openTurn: async () => m = await c(k) } : {}
    }), w = { ...f, context: b };
    return s(w), { ...w, turnId: y };
  } catch (f) {
    throw new nn(u, f, m);
  }
}
async function Ka(e, t) {
  const n = await e.get(
    `/api/chat/slots/${encodeURIComponent(t)}?limit=1`,
    { signal: AbortSignal.timeout(1e4) }
  ), a = Array.isArray(n == null ? void 0 : n.messages) && n.messages.length > 0 || (n == null ? void 0 : n.has_more) === !0;
  return { key: t, running: ul(n), hasMessages: a, error: null };
}
function Al(e, t, n) {
  if (!e || wn(e, t)) return "start";
  const a = (n == null ? void 0 : n.key) === e.key ? n : null;
  return a != null && a.hasMessages ? "embed" : e.context ? a ? "embed" : "checking" : "start";
}
const Sl = 2e4;
function Dl(e, t, n) {
  return t.key !== e.key || t.running !== !1 ? !1 : e.sawRunning || n - e.sentAt >= Sl;
}
const Tl = [50, 200, 500];
async function Ml(e, t, n, a) {
  let r = { found: !1, paths: /* @__PURE__ */ new Map(), omitted: !1 };
  for (const i of Tl) {
    const o = await e.get(
      `/api/chat/slots/${encodeURIComponent(t)}?limit=${i}`,
      { signal: AbortSignal.timeout(Ni) }
    );
    if (r = bl(Array.isArray(o == null ? void 0 : o.messages) ? o.messages : [], n, a), r.found || (o == null ? void 0 : o.has_more) !== !0) break;
  }
  return r;
}
const Fl = 1e4, Il = 3e3;
function Ol(e, t) {
  return new Promise((n, a) => {
    const r = () => a((t == null ? void 0 : t.reason) ?? new DOMException("Aborted", "AbortError"));
    if (t != null && t.aborted) return r();
    const i = setTimeout(() => {
      t == null || t.removeEventListener("abort", o), n();
    }, Math.max(0, e)), o = () => {
      clearTimeout(i), r();
    };
    t == null || t.addEventListener("abort", o, { once: !0 });
  });
}
async function Ri(e, t, n) {
  let a = [], r = !0;
  try {
    const i = await Ml(e, t.key, n, t.marker);
    i.found && (a = i.paths.get(t.workspaceId) ?? [], r = i.omitted);
  } catch {
  }
  try {
    await ki(e, t.workspaceId, t.turnId, a, r);
  } catch {
  }
}
async function Ll(e, t, n, a = {}) {
  const { signal: r, tailMs: i = Fl, refetchMs: o = Il, now: s = Date.now, sleep: c = Ol } = a, d = a.stoppedAt ?? s();
  await Ri(e, t, n), r == null || r.throwIfAborted(), await c(d + i - s(), r), r == null || r.throwIfAborted();
  const h = await Oa(e, t.workspaceId, t.turnId);
  return h.changes.length || o <= 0 ? h : (await c(o, r), r == null || r.throwIfAborted(), Oa(e, t.workspaceId, t.turnId));
}
function $l(e, t) {
  return `${e.replace(/\/+$/, "")}/${t}`;
}
const Ai = [
  "What on the board needs my attention next?",
  "Find my open TODOs and group them by theme.",
  "Create a ticket for something I need to do: "
];
function Bl(e, t) {
  return !e.trim() || Ai.some((n) => n === e) ? t : `${e.trimEnd()}

${t}`;
}
function Si(e) {
  const t = Di(e), n = t == null ? void 0 : t.code;
  return typeof n == "string" ? n : "";
}
function Pl(e) {
  var n;
  const t = (n = Di(e)) == null ? void 0 : n.error;
  return typeof t == "string" ? t : "";
}
function wa(e) {
  const t = typeof e == "object" && e !== null ? e.status : void 0;
  return typeof t == "number" ? t : void 0;
}
function Di(e) {
  const t = typeof e == "object" && e !== null ? e.body : void 0;
  if (typeof t != "string") return null;
  try {
    const n = JSON.parse(t);
    return typeof n == "object" && n !== null ? n : null;
  } catch {
    return null;
  }
}
const Ti = [
  { mode: "normal", label: "Normal", description: "The agent checks with you before doing anything" },
  {
    mode: "trust_reads",
    label: "Reads",
    description: "In this Conversation, the agent runs read-only shell commands on its own, but asks for everything else"
  },
  { mode: "trust", label: "Trust", description: "In this Conversation, the agent works without asking you first" },
  { mode: "yolo", label: "YOLO", description: "In every Conversation and every other KiroCrew chat, the agent works without asking you first" }
], jl = "/settings/security/approval", xa = 1e4;
function Ul(e) {
  return (e == null ? void 0 : e.trust) === !0 || typeof (e == null ? void 0 : e.trust_scope) == "string" && e.trust_scope !== "" ? "trust" : (e == null ? void 0 : e.trust_reads) === !0 ? "trust_reads" : "normal";
}
function Mi(e) {
  return e.yolo === !0 ? "yolo" : e.slot;
}
async function Wl(e) {
  try {
    const t = await e.get(
      "/api/status",
      { signal: AbortSignal.timeout(xa) }
    ), n = Array.isArray(t == null ? void 0 : t.disabled_approval_modes) ? t.disabled_approval_modes.filter((a) => typeof a == "string") : [];
    return { yolo: typeof (t == null ? void 0 : t.yolo) == "boolean" ? t.yolo : null, blocked: n };
  } catch {
    return { yolo: null, blocked: [] };
  }
}
async function Hl(e, t) {
  const [n, a] = await Promise.all([
    e.get("/api/chat/slots", { signal: AbortSignal.timeout(xa) }),
    Wl(e)
  ]), r = Array.isArray(n) ? n.find((i) => typeof i == "object" && i !== null && i.key === t) : void 0;
  if (!r) throw new Error("KiroCrew did not list this Conversation.");
  return { slot: Ul(r), ...a };
}
async function Kl(e, t, n) {
  await e.post("/api/chat/mode", { mode: n, slot: t }, { signal: AbortSignal.timeout(xa) });
}
function Jl(e) {
  const t = Si(e);
  return t === "session_approval_not_granted" ? "Open Quartizo on KiroCrew’s Apps page and approve its new permissions to change modes here." : t === "mode_disabled_by_policy" ? "KiroCrew’s security policy doesn’t allow that mode." : wa(e) === 404 ? "KiroCrew doesn’t let Quartizo change this Conversation." : "Couldn’t change the approval mode. Try again.";
}
function Zl(e, t) {
  const n = e ? Mi(e) : null, a = (e == null ? void 0 : e.yolo) === !0, r = (e == null ? void 0 : e.blocked) ?? [], i = Ti.filter((s) => !r.includes(s.mode) || s.mode === n).map((s) => {
    const c = r.includes(s.mode), d = s.mode === "yolo" && !a, h = c ? "Turned off by KiroCrew’s security policy" : d && t ? "Save your notes first: turning it on opens KiroCrew’s settings and leaves Quartizo" : d ? `${s.description}. Turn it on in KiroCrew’s settings.` : s.description;
    return {
      mode: s.mode,
      label: s.label,
      description: h,
      checked: s.mode === n,
      held: c || a && s.mode !== "yolo" || d && t
    };
  }), o = i.findIndex((s) => s.checked && !s.held);
  return { rows: i, tabStop: o >= 0 ? o : i.findIndex((s) => !s.held) };
}
const Ja = 6, At = 8;
function Gl(e) {
  return e.containerType !== "normal" || /layout|paint|strict|content/.test(e.contain) || e.transform !== "none" || e.filter !== "none" || e.perspective !== "none" || (e.backdropFilter ?? "none") !== "none" || /transform|filter|perspective/.test(e.willChange);
}
function Xl(e) {
  const t = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  let n = !1;
  for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
    const r = getComputedStyle(a);
    if (n || (n = Gl(r)), !n || r.overflowX === "visible" && r.overflowY === "visible") continue;
    const i = a.getBoundingClientRect();
    t.left = Math.max(t.left, i.left), t.top = Math.max(t.top, i.top), t.right = Math.min(t.right, i.right), t.bottom = Math.min(t.bottom, i.bottom);
  }
  return t;
}
function Za(e, t) {
  const n = Xl(t);
  t.style.maxWidth = `${Math.max(0, n.right - n.left - 2 * At)}px`, t.style.maxHeight = `${Math.max(0, n.bottom - n.top - 2 * At)}px`, t.style.left = "0px", t.style.top = "0px";
  const a = e.getBoundingClientRect(), r = t.getBoundingClientRect(), i = Math.max(n.left + At, Math.min(a.left, n.right - r.width - At)), o = a.top - Ja - r.height, s = o >= n.top + At ? o : Math.min(a.bottom + Ja, n.bottom - r.height - At);
  t.style.left = `${i - r.left}px`, t.style.top = `${Math.max(n.top + At, s) - r.top}px`;
}
function Yl(e, t, n) {
  Lt(() => {
    const a = t.current, r = n.current;
    if (!e || !a || !r) return;
    let i = "";
    const o = () => {
      const h = a.getBoundingClientRect(), u = `${h.left},${h.top},${h.width},${h.height},${window.innerWidth},${window.innerHeight}`;
      u !== i && (i = u, Za(a, r));
    };
    Za(a, r);
    const s = new ResizeObserver(() => {
      i = "", o();
    });
    s.observe(r);
    let c = 0;
    const d = () => {
      o(), c = requestAnimationFrame(d);
    };
    return c = requestAnimationFrame(d), () => {
      cancelAnimationFrame(c), s.disconnect();
    };
  }, [e, t, n]);
}
const Vl = {
  gem: /* @__PURE__ */ l("path", { d: "M8 4h8l4.5 5L12 21 3.5 9 8 4Zm-4.5 5h17M8 4l1 5 3 12 3-12 1-5" }),
  chat: /* @__PURE__ */ l("path", { d: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" }),
  close: /* @__PURE__ */ l("path", { d: "M6 6l12 12M18 6 6 18" }),
  board: /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M9 4v16m6-16v16M6 8h.1M12 8h.1m6 0h.1" })
  ] }),
  checklist: /* @__PURE__ */ l("path", { d: "m3 6 2 2 3-4m3 3h10M3 13l2 2 3-4m3 3h10M3 20h5m3 0h10" }),
  settings: /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l("path", { d: "M4 6h7m4 0h5M4 12h3m4 0h9M4 18h11m4 0h1" }),
    /* @__PURE__ */ l("circle", { cx: "13", cy: "6", r: "2" }),
    /* @__PURE__ */ l("circle", { cx: "9", cy: "12", r: "2" }),
    /* @__PURE__ */ l("circle", { cx: "17", cy: "18", r: "2" })
  ] }),
  plus: /* @__PURE__ */ l("path", { d: "M12 5v14M5 12h14" }),
  note: /* @__PURE__ */ l("path", { d: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Zm0 0v6h6M8 13h8m-8 4h6" }),
  external: /* @__PURE__ */ l("path", { d: "M13 5h6v6m0-6-9 9m8-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" }),
  refresh: /* @__PURE__ */ l("path", { d: "M20 11a8 8 0 1 0-2.2 6.6M20 4v7h-7" }),
  folder: /* @__PURE__ */ l("path", { d: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" }),
  more: /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l("circle", { cx: "5", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "12", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "19", cy: "12", r: "1" })
  ] }),
  copy: /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M16 4H6a2 2 0 0 0-2 2v10" })
  ] }),
  search: /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l("circle", { cx: "10.5", cy: "10.5", r: "5.5" }),
    /* @__PURE__ */ l("path", { d: "m15 15 5 5" })
  ] }),
  up: /* @__PURE__ */ l("path", { d: "m6 14 6-6 6 6" }),
  down: /* @__PURE__ */ l("path", { d: "m6 10 6 6 6-6" }),
  check: /* @__PURE__ */ l("path", { d: "m5 12 4 4L19 6" }),
  edit: /* @__PURE__ */ l("path", { d: "m14 6 4 4M4 20l4.7-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" }),
  minus: /* @__PURE__ */ l("path", { d: "M5 12h14" }),
  back: /* @__PURE__ */ l("path", { d: "M19 12H5m6-6-6 6 6 6" }),
  pin: /* @__PURE__ */ l("path", { d: "m16 3 5 5-3 1-3 4v3l-2 2-3-3-5 5m5-5-4-4 2-2h3l4-3 1-3Z" }),
  shield: /* @__PURE__ */ l("path", { d: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4" }),
  book: /* @__PURE__ */ l("path", { d: "M4 19V5a2 2 0 0 1 2-2h14v14H6a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h14v-4M8 7h8" }),
  handshake: /* @__PURE__ */ l("path", { d: "m11 17 2 2a1.4 1.4 0 0 0 2-2m-4-4 2.5 2.5a1.4 1.4 0 0 0 2-2L12 10l-2 2a1.4 1.4 0 0 1-2-2l3-3h3l5 5-4 4M3 11l4-4h4M3 11l6 6a1.4 1.4 0 0 0 2-2" }),
  rocket: /* @__PURE__ */ l("path", { d: "M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2m-1-4 4 4m-4-4c1-4 4-9 11-10-1 7-6 10-10 11m-3-5H4l2-3h4m4 4v3l-3 2v-4" }),
  chip: /* @__PURE__ */ l("path", { d: "M5 5h14v14H5zm4 4h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3" }),
  spark: /* @__PURE__ */ l("path", { d: "M10 3l1.8 5.2L17 10l-5.2 1.8L10 17l-1.8-5.2L3 10l5.2-1.8L10 3Zm8 11 .8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8L18 14Z" })
};
function Sn({ children: e, onSettings: t }) {
  return /* @__PURE__ */ p("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ee, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Connect a notes folder" }),
    /* @__PURE__ */ l("p", { children: e }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: t, children: "Connect a folder" })
  ] });
}
function ee({ name: e }) {
  return /* @__PURE__ */ l(
    "svg",
    {
      className: "qz-icon",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: Vl[e]
    }
  );
}
function xe({ failure: e }) {
  const t = H(null);
  return ne(() => {
    var n, a;
    e && ((a = (n = t.current) == null ? void 0 : n.scrollIntoView) == null || a.call(n, { block: "nearest" }));
  }, [e]), e ? /* @__PURE__ */ l("div", { ref: t, role: "alert", className: "qz-notice qz-error", "data-code": e.code, children: e.message }) : null;
}
function Ql({ label: e, icon: t = "more", children: n }) {
  const [a, r] = N(!1), i = H(null);
  return ne(() => {
    if (!a) return;
    const o = (s) => {
      var c;
      s.target instanceof Node && ((c = i.current) != null && c.contains(s.target)) || r(!1);
    };
    return document.addEventListener("mousedown", o), () => document.removeEventListener("mousedown", o);
  }, [a]), /* @__PURE__ */ p("div", { ref: i, className: "qz-menu", onKeyDown: (o) => {
    var s, c;
    o.key !== "Escape" || !a || (o.stopPropagation(), r(!1), (c = (s = i.current) == null ? void 0 : s.querySelector(".qz-menu-trigger")) == null || c.focus());
  }, children: [
    /* @__PURE__ */ l(
      "button",
      {
        type: "button",
        className: "qz-button qz-icon-button qz-menu-trigger",
        "data-variant": "quiet",
        "aria-label": e,
        title: e,
        "aria-expanded": a,
        onClick: () => r((o) => !o),
        children: /* @__PURE__ */ l(ee, { name: t })
      }
    ),
    a && /* @__PURE__ */ l("div", { className: "qz-menu-list qz-panel-surface", role: "group", "aria-label": e, children: n(() => r(!1)) })
  ] });
}
function Ga(e) {
  return e instanceof Element && !!e.closest('[role="alertdialog"]');
}
function it({ label: e, onCancel: t, className: n = "qz-notice qz-stack", children: a }) {
  const r = H(null), i = H(t);
  return i.current = t, ne(() => {
    var s;
    const o = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return (s = r.current) == null || s.focus(), () => {
      o != null && o.isConnected && o.focus();
    };
  }, []), /* @__PURE__ */ l(
    "div",
    {
      ref: r,
      role: "alertdialog",
      "aria-label": e,
      tabIndex: -1,
      className: n,
      onKeyDown: (o) => {
        o.key === "Escape" && (o.preventDefault(), o.stopPropagation(), i.current());
      },
      children: a
    }
  );
}
function Fi() {
  try {
    return window.localStorage;
  } catch {
    return;
  }
}
function _a() {
  const [e, t] = N(() => typeof document > "u" || document.visibilityState !== "hidden");
  return ne(() => {
    const n = () => t(document.visibilityState !== "hidden");
    return document.addEventListener("visibilitychange", n), () => document.removeEventListener("visibilitychange", n);
  }, []), e;
}
function Ca({
  name: e,
  className: t,
  triggerLabel: n,
  trigger: a,
  active: r,
  rows: i,
  tabStop: o,
  busy: s,
  notes: c,
  error: d,
  onOpenChange: h,
  onPick: u,
  onPicked: g
}) {
  const m = Zt(), [f, k] = N(!1), b = H(null), y = H(null), w = H(null), x = H(!1), z = H(h);
  z.current = h;
  const C = (q) => {
    var S;
    x.current !== q && (x.current = q, k(q), (S = z.current) == null || S.call(z, q));
  }, v = () => C(!1);
  ne(() => {
    r || v();
  }, [r]), ne(() => () => {
    x.current = !1;
  }, []), Yl(f, y, w), ne(() => {
    if (!f) return;
    const q = (S) => {
      var $;
      S.target instanceof Node && (($ = b.current) != null && $.contains(S.target)) || v();
    };
    return document.addEventListener("mousedown", q), () => document.removeEventListener("mousedown", q);
  }, [f]), ne(() => {
    if (!f) return;
    const q = (S) => {
      var D, F;
      const $ = S.target, P = $ instanceof Node && !!((D = b.current) != null && D.contains($));
      S.key !== "Escape" || !(P || $ === document.body) || (P && S.stopPropagation(), v(), (F = y.current) == null || F.focus());
    };
    return document.addEventListener("keydown", q, !0), () => document.removeEventListener("keydown", q, !0);
  }, [f]);
  const R = () => {
    var q;
    return [...((q = w.current) == null ? void 0 : q.querySelectorAll('[role="menuitemradio"]:not(:disabled)')) ?? []];
  };
  ne(() => {
    var S;
    if (!f) return;
    const q = R();
    (S = q.find(($) => $.getAttribute("aria-checked") === "true") ?? q[0]) == null || S.focus();
  }, [f]);
  const M = async (q) => {
    const S = await u(q);
    S === "close" ? v() : S === "picked" && x.current && (v(), g == null || g());
  }, E = (q) => {
    const S = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[q.key], $ = R();
    if (!$.length) return;
    const P = $.indexOf(document.activeElement);
    let D;
    S ? D = $[(P + S + $.length) % $.length] : q.key === "Home" ? D = $[0] : q.key === "End" && (D = $[$.length - 1]), D && (q.preventDefault(), D.focus());
  };
  return /* @__PURE__ */ p(
    "div",
    {
      ref: b,
      className: t ? `qz-picker ${t}` : "qz-picker",
      onBlur: (q) => {
        var S;
        f && q.relatedTarget instanceof Node && !((S = b.current) != null && S.contains(q.relatedTarget)) && v();
      },
      children: [
        /* @__PURE__ */ l(
          "button",
          {
            ref: y,
            type: "button",
            className: "qz-picker-trigger",
            "aria-haspopup": "menu",
            "aria-expanded": f,
            "aria-controls": f ? m : void 0,
            "aria-label": n,
            title: e,
            onClick: () => C(!x.current),
            children: a
          }
        ),
        f && /* @__PURE__ */ p("div", { ref: w, id: m, className: "qz-picker-list qz-panel-surface", children: [
          /* @__PURE__ */ l("div", { role: "menu", "aria-label": e, "aria-busy": s, className: "qz-picker-choices", onKeyDown: E, children: i.map((q, S) => {
            const $ = `${m}-${S}`;
            return /* @__PURE__ */ p(
              "button",
              {
                type: "button",
                role: "menuitemradio",
                className: "qz-picker-option",
                "aria-checked": q.checked,
                "aria-label": q.label,
                "aria-describedby": $,
                disabled: q.held,
                tabIndex: S === o ? 0 : -1,
                onClick: () => {
                  s || M(q.id);
                },
                children: [
                  q.icon,
                  /* @__PURE__ */ p("span", { className: "qz-picker-text", children: [
                    /* @__PURE__ */ l("strong", { children: q.label }),
                    /* @__PURE__ */ l("small", { id: $, children: q.description })
                  ] }),
                  q.checked && /* @__PURE__ */ l(ee, { name: "check" })
                ]
              },
              q.id
            );
          }) }),
          c,
          d && /* @__PURE__ */ l("p", { className: "qz-picker-error", role: "alert", children: d })
        ] })
      ]
    }
  );
}
function Ii(e) {
  const [t, n] = N(null), a = H(0), r = H(0), i = Fe(async () => {
    const s = ++a.current, c = r.current, d = () => s === a.current && c === r.current;
    try {
      const h = await e();
      d() && n(h);
    } catch {
      d() && n(null);
    }
  }, [e]), o = Fe(async (s, c) => {
    r.current += 1;
    try {
      await s(), n(c);
    } finally {
      r.current += 1;
    }
  }, []);
  return { state: t, refresh: i, save: o };
}
const Xa = { normal: "shield", trust_reads: "book", trust: "handshake", yolo: "rocket" }, Ya = { normal: "normal", trust_reads: "reads", trust: "trust", yolo: "yolo" }, ec = 5e3;
function tc({ api: e, slot: t, active: n, running: a, unsavedNotes: r, onPicked: i }) {
  const o = ba(), s = Fe(() => Hl(e, t), [e, t]), { state: c, refresh: d, save: h } = Ii(s), [u, g] = N(!1), [m, f] = N("");
  ne(() => {
    n && d();
  }, [n, a, d]), ne(() => {
    if (!n || a !== !0) return;
    const z = window.setInterval(() => {
      d();
    }, ec);
    return () => window.clearInterval(z);
  }, [n, a, d]);
  const k = c ? Mi(c) : null, { rows: b, tabStop: y } = Zl(c, r), w = async (z) => {
    const C = z;
    if (C === k) return "picked";
    if (C === "yolo")
      return r ? "stay" : (o(jl), "close");
    g(!0), f("");
    try {
      return await h(
        () => Kl(e, t, C),
        (v) => ({ yolo: (v == null ? void 0 : v.yolo) ?? null, blocked: (v == null ? void 0 : v.blocked) ?? [], slot: C })
      ), "picked";
    } catch (v) {
      return f(Jl(v)), "stay";
    } finally {
      g(!1);
    }
  }, x = Ti.find((z) => z.mode === k);
  return /* @__PURE__ */ l(
    Ca,
    {
      name: "Approval mode",
      className: "qz-approval",
      active: n,
      busy: u,
      error: m,
      triggerLabel: `Approval mode: ${(x == null ? void 0 : x.label) ?? "unknown"}`,
      trigger: /* @__PURE__ */ p(ye, { children: [
        /* @__PURE__ */ l("span", { "data-mode": Ya[k ?? "normal"], children: /* @__PURE__ */ l(ee, { name: Xa[k ?? "normal"] }) }),
        (x == null ? void 0 : x.label) ?? "Approval mode"
      ] }),
      rows: b.map((z) => ({
        id: z.mode,
        label: z.label,
        description: z.description,
        checked: z.checked,
        held: z.held,
        icon: /* @__PURE__ */ l("span", { "data-mode": Ya[z.mode], children: /* @__PURE__ */ l(ee, { name: Xa[z.mode] }) })
      })),
      tabStop: y,
      onOpenChange: (z) => {
        f(""), z && d();
      },
      onPick: w,
      onPicked: i,
      notes: /* @__PURE__ */ p(ye, { children: [
        (c == null ? void 0 : c.yolo) === !0 && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "YOLO is on for every Conversation. Turn it off in KiroCrew to choose a mode for this one." }),
        c && c.yolo === null && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Quartizo can’t tell whether YOLO is on in KiroCrew. If it is, it overrides the choice here." }),
        !c && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Quartizo couldn’t read this Conversation’s mode." })
      ] })
    }
  );
}
const Va = "none";
function nc({ api: e, active: t, skills: n, attached: a, onOpen: r, onAttach: i, onPicked: o, onManage: s }) {
  const [c, d] = N(!1), [h, u] = N(""), g = n ?? [], m = [
    { id: Va, label: "No skill", description: "The agent uses one of your skills only when it clearly fits.", checked: !a, held: !1 },
    ...g.map((b) => ({
      id: yt(b),
      label: b.name,
      checked: (a == null ? void 0 : a.id) === yt(b),
      held: !1,
      description: `${b.description}${b.workspaceId === null ? "" : " · This folder’s skill"}`
    }))
  ], f = m.findIndex((b) => b.checked), k = async (b) => {
    if (b === Va)
      return i(null), "picked";
    const y = g.find((w) => yt(w) === b);
    if (!y) return "stay";
    if ((a == null ? void 0 : a.id) === b) return "picked";
    d(!0), u("");
    try {
      const w = await ra(e, y.workspaceId, y.slug);
      return !w.enabled || w.problem ? (u(w.problem ?? "This skill is turned off. Turn it on in Settings → Skills."), "stay") : (i({ id: b, workspaceId: w.workspaceId, slug: w.slug, name: w.name, body: w.body }), "picked");
    } catch (w) {
      return u(Yo(w, "Quartizo couldn’t read this skill.")), "stay";
    } finally {
      d(!1);
    }
  };
  return /* @__PURE__ */ l(
    Ca,
    {
      name: "Skill",
      className: "qz-skill",
      active: t,
      busy: c,
      error: h,
      triggerLabel: a ? `Skill: ${a.name}` : "Skill: none",
      trigger: /* @__PURE__ */ p(ye, { children: [
        /* @__PURE__ */ l(ee, { name: "spark" }),
        /* @__PURE__ */ l("span", { className: "qz-picker-label", children: a ? a.name : "Skill" })
      ] }),
      rows: m,
      tabStop: f,
      onOpenChange: (b) => {
        u(""), b && r();
      },
      onPick: k,
      onPicked: o,
      notes: /* @__PURE__ */ p(ye, { children: [
        n === null && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Loading your skills…" }),
        (n == null ? void 0 : n.length) === 0 && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "You have no skills yet." }),
        /* @__PURE__ */ l("p", { className: "qz-picker-note", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-link-button", onClick: s, children: "Manage skills in Settings" }) })
      ] })
    }
  );
}
const Na = 1e4, en = "auto", Oi = "Auto";
function oa(e) {
  return typeof e == "string" ? e.trim() : "";
}
function Qa(e) {
  const t = oa(e);
  return t.toLowerCase() === en ? "" : t;
}
function ac(e) {
  return {
    pin: Qa(e.model),
    served: Qa(e.served_model),
    withheld: typeof e.model_withheld == "boolean" ? e.model_withheld : null
  };
}
async function rc(e, t) {
  const n = await e.get("/api/chat/slots", { signal: AbortSignal.timeout(Na) }), a = Array.isArray(n) ? n.find((r) => typeof r == "object" && r !== null && r.key === t) : void 0;
  if (!a) throw new Error("KiroCrew did not list this Conversation.");
  return ac(a);
}
function ic(e) {
  const t = Array.isArray(e) ? e : typeof e == "object" && e !== null && Array.isArray(e.models) ? e.models : [], n = /* @__PURE__ */ new Set(), a = [];
  for (const r of t) {
    if (typeof r != "object" || r === null) continue;
    const i = r, o = oa(i.name);
    if (!o || n.has(o)) continue;
    n.add(o);
    const s = typeof i.rateMultiplier == "number" && Number.isFinite(i.rateMultiplier) && i.rateMultiplier >= 0 ? i.rateMultiplier : void 0;
    a.push({ name: o, description: oa(i.description), ...s === void 0 ? {} : { rate: s } });
  }
  return a;
}
async function sc(e) {
  try {
    return { models: ic(await e.get("/api/models", { signal: AbortSignal.timeout(Na) })) };
  } catch (t) {
    const n = wa(t);
    return { failure: n === 401 || n === 403 ? "permission" : "unavailable" };
  }
}
async function oc(e, t, n) {
  await e.post(
    `/api/chat/slots/${encodeURIComponent(t)}/model`,
    { model: n },
    { signal: AbortSignal.timeout(Na) }
  );
}
function lc(e) {
  const t = wa(e);
  if (Si(e) === "turn_in_flight" || t === 409)
    return "The agent is still replying. Switch models when it finishes.";
  if (t === 404) return "KiroCrew doesn’t let Quartizo change this Conversation.";
  const n = Pl(e);
  return t === 400 ? n ? `KiroCrew can’t use that model: ${n}` : "KiroCrew can’t use that model." : t === 403 ? n ? `KiroCrew refused the switch: ${n}` : "KiroCrew refused the switch." : "Couldn’t change the model. Try again.";
}
function cc(e) {
  return e ? e.pin || Oi : "Model";
}
function dc(e) {
  return e === void 0 ? "" : `${e.toFixed(2).replace(/\.?0+$/, "")}× credits`;
}
function uc(e, t, n) {
  const a = t && "models" in t ? t.models : [], r = (e == null ? void 0 : e.pin) ?? null, i = n === !0, o = a.find((h) => h.name.toLowerCase() === en), s = [(o == null ? void 0 : o.description) || "KiroCrew picks the model for each reply"];
  r === "" && (e != null && e.served) && s.push(`Now: ${e.served}`);
  const c = [{
    id: en,
    label: Oi,
    description: s.join(". "),
    checked: r === "",
    held: i
  }];
  for (const h of a) {
    if (h.name.toLowerCase() === en) continue;
    const u = [h.description, dc(h.rate)].filter(Boolean);
    c.push({ id: h.name, label: h.name, description: u.join(" · "), checked: h.name === r, held: i });
  }
  if (r && !c.some((h) => h.id === r) && c.push({ id: r, label: r, description: "Set for this Conversation. KiroCrew doesn’t list it right now", checked: !0, held: i }), r && (e == null ? void 0 : e.withheld) === !0) {
    const h = c.find((u) => u.id === r);
    h && (h.description = "Your KiroCrew account can’t run this model, so KiroCrew uses its default");
  }
  const d = c.findIndex((h) => h.checked && !h.held);
  return { rows: c, tabStop: d >= 0 ? d : c.findIndex((h) => !h.held) };
}
function hc({ api: e, slot: t, active: n, running: a, onPicked: r }) {
  const i = Fe(() => rc(e, t), [e, t]), { state: o, refresh: s, save: c } = Ii(i), [d, h] = N(null), [u, g] = N(!1), [m, f] = N(""), k = H(0), b = Fe(async () => {
    const v = ++k.current, R = await sc(e);
    v === k.current && h(R);
  }, [e]);
  ne(() => {
    n && s();
  }, [n, a, s]);
  const { rows: y, tabStop: w } = uc(o, d, a), x = async (v) => {
    const R = v === en ? "" : v;
    if (o && R === o.pin) return "picked";
    g(!0), f("");
    try {
      return await c(() => oc(e, t, R), () => ({ pin: R, served: "", withheld: null })), "picked";
    } catch (M) {
      return f(lc(M)), "stay";
    } finally {
      g(!1);
    }
  }, z = cc(o), C = !!(o != null && o.pin) && o.withheld === !0;
  return /* @__PURE__ */ l(
    Ca,
    {
      name: "Model",
      className: "qz-model",
      active: n,
      busy: u,
      error: m,
      triggerLabel: o ? `Model: ${z}${C ? " (not available)" : ""}` : "Model: unknown",
      trigger: /* @__PURE__ */ p(ye, { children: [
        /* @__PURE__ */ l(ee, { name: "chip" }),
        /* @__PURE__ */ l("span", { className: "qz-picker-label", children: z })
      ] }),
      rows: y,
      tabStop: w,
      onOpenChange: (v) => {
        f(""), v && (s(), b());
      },
      onPick: x,
      onPicked: r,
      notes: /* @__PURE__ */ p(ye, { children: [
        a === !0 && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "You can switch models when the agent finishes this reply." }),
        d && "failure" in d && d.failure === "permission" && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Open Quartizo on KiroCrew’s Apps page and approve its new permissions to see every model." }),
        d && "failure" in d && d.failure === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "KiroCrew’s model list isn’t ready. Close and reopen this menu in a moment." }),
        !d && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Loading models…" }),
        !o && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Quartizo couldn’t read this Conversation’s model." })
      ] })
    }
  );
}
const pc = 2e3, Ln = 3;
function er(e) {
  let t = 0, n = 0, a = 0;
  for (let i = 0; i < e.length; i++) {
    const o = e.charCodeAt(i);
    o === 13 ? e.charCodeAt(i + 1) === 10 ? (t++, i++) : a++ : o === 10 && n++;
  }
  const r = (t ? 1 : 0) + (n ? 1 : 0) + (a ? 1 : 0);
  return r === 0 ? "none" : r > 1 ? "mixed" : t ? "CRLF" : n ? "LF" : "CR";
}
function fc(e) {
  return e.charCodeAt(0) === 65279 ? e.slice(1) : e;
}
function la(e) {
  const t = fc(e).replace(/\r\n?/g, `
`);
  if (t === "") return [];
  const n = t.split(`
`);
  return n[n.length - 1] === "" && n.pop(), n;
}
function gc(e, t, n) {
  const a = e.length, r = t.length;
  if (a === 0) return t.map(() => "add");
  if (r === 0) return e.map(() => "del");
  const i = Math.min(a + r, n), o = i + 1, s = new Int32Array(2 * i + 3), c = [];
  let d = -1;
  for (let m = 0; m <= i && d < 0; m++) {
    c.push(s.slice(o - m, o + m + 1));
    for (let f = -m; f <= m; f += 2) {
      let k = f === -m || f !== m && s[o + f - 1] < s[o + f + 1] ? s[o + f + 1] : s[o + f - 1] + 1, b = k - f;
      for (; k < a && b < r && e[k] === t[b]; )
        k++, b++;
      if (s[o + f] = k, k >= a && b >= r) {
        d = m;
        break;
      }
    }
  }
  if (d < 0) return null;
  const h = [];
  let u = a, g = r;
  for (let m = d; m > 0; m--) {
    const f = c[m], k = u - g, b = k === -m || k !== m && f[k - 1 + m] < f[k + 1 + m] ? k + 1 : k - 1, y = f[b + m], w = y - b;
    for (; u > y && g > w; )
      h.push("same"), u--, g--;
    h.push(u === y ? "add" : "del"), u = y, g = w;
  }
  for (; u > 0 && g > 0; )
    h.push("same"), u--, g--;
  return h.reverse();
}
function mc(e, t) {
  const n = [], a = e.charCodeAt(0) === 65279, r = t.charCodeAt(0) === 65279;
  a !== r && n.push(r ? "Byte order mark added" : "Byte order mark removed");
  const i = er(e), o = er(t);
  i !== o && i !== "none" && o !== "none" && n.push(`Line endings changed from ${i} to ${o}`);
  const s = (c) => /[\r\n]$/.test(c);
  return e !== "" && t !== "" && s(e) !== s(t) && n.push(s(t) ? "Final newline added" : "Final newline removed"), n;
}
function bc(e, t, n = pc) {
  const a = mc(e, t), r = la(e), i = la(t);
  let o = 0;
  for (; o < r.length && o < i.length && r[o] === i[o]; ) o++;
  let s = 0;
  for (; s < r.length - o && s < i.length - o && r[r.length - 1 - s] === i[i.length - 1 - s]; ) s++;
  const c = gc(r.slice(o, r.length - s), i.slice(o, i.length - s), n);
  if (!c) return { tooDifferent: !0, notes: a };
  const d = [...Array(o).fill("same"), ...c, ...Array(s).fill("same")], h = [];
  let u = 0, g = 0, m = 0, f = 0;
  for (const y of d)
    y === "same" ? (h.push({ kind: "same", text: r[u], oldLine: u + 1, newLine: g + 1 }), u++, g++) : y === "del" ? (h.push({ kind: "del", text: r[u], oldLine: u + 1 }), u++, f++) : (h.push({ kind: "add", text: i[g], newLine: g + 1 }), g++, m++);
  const k = [];
  let b = 0;
  for (; b < h.length; ) {
    for (; b < h.length && h[b].kind === "same"; ) b++;
    if (b >= h.length) break;
    const y = Math.max(0, b - Ln);
    let w = b, x = b;
    for (; w < h.length && w - x <= Ln * 2; )
      h[w].kind !== "same" && (x = w), w++;
    const z = Math.min(h.length, x + Ln + 1), C = h.slice(y, z), v = C[0];
    k.push({
      oldStart: v.oldLine ?? tr(C, "oldLine"),
      newStart: v.newLine ?? tr(C, "newLine"),
      lines: C
    }), b = z;
  }
  return { tooDifferent: !1, hunks: k, added: m, removed: f, notes: a };
}
function tr(e, t) {
  for (const n of e) if (n[t] !== void 0) return n[t];
  return 0;
}
const tn = 18, nr = 20, vc = 300, zc = 360;
function kc(e) {
  if (e.tooDifferent) return [];
  const t = [];
  for (const n of e.hunks) {
    const a = n.lines.filter((i) => i.kind !== "add").length, r = n.lines.filter((i) => i.kind !== "del").length;
    t.push({ kind: "hunk", text: `@@ -${n.oldStart},${a} +${n.newStart},${r} @@` });
    for (const i of n.lines) t.push({ kind: i.kind, text: i.text, oldLine: i.oldLine, newLine: i.newLine });
  }
  return t;
}
function qc(e, t, n, a = tn) {
  const r = Math.min(n, Math.max(0, Math.floor(e / a) - nr)), i = Math.min(n, Math.ceil((e + t) / a) + nr);
  return [r, Math.max(r, i)];
}
const yc = { same: " ", add: "+", del: "−", hunk: "", plain: "" }, ar = { same: "", add: "Added: ", del: "Removed: ", hunk: "", plain: "" };
function wc({ row: e }) {
  return /* @__PURE__ */ p("div", { className: "qz-diff-row", "data-kind": e.kind, style: { height: tn }, children: [
    e.kind !== "hunk" && e.kind !== "plain" && /* @__PURE__ */ p(ye, { children: [
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.oldLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-sign", "aria-hidden": "true", children: yc[e.kind] })
    ] }),
    e.kind === "plain" && /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
    /* @__PURE__ */ p("span", { className: "qz-diff-text", children: [
      ar[e.kind] && /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: ar[e.kind] }),
      e.text || " "
    ] })
  ] });
}
function $n({ rows: e, label: t, height: n = zc }) {
  const [a, r] = N(0), i = e.length > vc, o = Math.min(n, e.length * tn + 2), [s, c] = i ? qc(a, n, e.length) : [0, e.length];
  return /* @__PURE__ */ l(
    "div",
    {
      className: "qz-diff qz-mono",
      role: "region",
      "aria-label": t,
      tabIndex: 0,
      style: { maxHeight: n, height: i ? n : o },
      onScroll: i ? (h) => r(h.currentTarget.scrollTop) : void 0,
      children: /* @__PURE__ */ l("div", { className: "qz-diff-body", style: i ? { height: e.length * tn, position: "relative" } : void 0, children: /* @__PURE__ */ l("div", { style: i ? { position: "absolute", top: s * tn, left: 0, minWidth: "100%" } : void 0, children: e.slice(s, c).map((h, u) => /* @__PURE__ */ l(wc, { row: h }, s + u)) }) })
    }
  );
}
function rr(e) {
  return la(e).map((t, n) => ({ kind: "plain", text: t, newLine: n + 1 }));
}
function Li({ oldText: e, newText: t, diff: n, label: a = "Changes", height: r }) {
  const i = Ke(() => n ?? bc(e, t), [n, e, t]), o = Ke(() => kc(i), [i]);
  return /* @__PURE__ */ p("div", { className: "qz-diff-view qz-stack", children: [
    i.notes.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-diff-notes qz-muted", children: i.notes.map((s) => /* @__PURE__ */ l("li", { children: s }, s)) }),
    i.tooDifferent ? /* @__PURE__ */ p(ye, { children: [
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Too different to compare, showing both versions." }),
      /* @__PURE__ */ p("div", { className: "qz-diff-both", children: [
        /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "Before" }),
          /* @__PURE__ */ l($n, { rows: rr(e), label: `${a}: before`, height: r })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "After" }),
          /* @__PURE__ */ l($n, { rows: rr(t), label: `${a}: after`, height: r })
        ] })
      ] })
    ] }) : o.length === 0 ? /* @__PURE__ */ l("p", { className: "qz-muted", children: "No line changes." }) : /* @__PURE__ */ l($n, { rows: o, label: `${a}: ${i.added} added, ${i.removed} removed`, height: r })
  ] });
}
const xc = !0, ir = 2 * 1024 * 1024, _c = 50;
function Cc(e) {
  const t = Ae(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content (too large, pruned, or history was off)." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function sr(e) {
  return e.added === null || e.removed === null ? "" : `+${e.added} −${e.removed}`;
}
function Nc(e) {
  return e.prevHash === null && e.hash === null ? "created and deleted" : e.prevHash === null ? "created" : e.hash === null ? "deleted" : "";
}
function Ec() {
  return /* @__PURE__ */ l(
    "svg",
    {
      className: "qz-icon",
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      children: /* @__PURE__ */ l("path", { d: "M12 4 2.5 20h19L12 4Zm0 6v4m0 3h.01" })
    }
  );
}
const Rc = {
  restored: "Undone",
  conflict: "Not undone: the note changed since",
  failed: "Undo failed",
  skipped: "Nothing to undo"
};
function Ac({ api: e, workspaceId: t, change: n, showDiff: a, lint: r, outcome: i, busy: o, onOpen: s, onUndo: c }) {
  const [d, h] = N(!1), [u, g] = N(null), m = H(!1), [f, k] = N(!1), b = `qz-change-${n.firstVersionId}`;
  ne(() => {
    if (!d || m.current) return;
    if (m.current = !0, n.prevHash && !n.beforeAvailable || n.hash && !n.afterAvailable) {
      g({ state: "unavailable", message: "Quartizo did not keep the content of one side (too large, pruned, or history was off), so there is no diff." });
      return;
    }
    let C = !1, v = !1;
    g({ state: "loading" });
    const R = (M) => M ? qi(e, t, n.path, M).then((E) => E.content) : Promise.resolve("");
    return Promise.all([R(n.prevHash), R(n.hash)]).then(([M, E]) => {
      C || (v = !0, M.length > ir || E.length > ir ? g({ state: "unavailable", message: "This note is too large to compare here." }) : g({ state: "ready", oldText: M, newText: E }));
    }, (M) => {
      C || (v = !0, g({ state: "unavailable", message: Cc(M) }));
    }), () => {
      C = !0, v || (m.current = !1);
    };
  }, [e, n, d, t]);
  const y = Nc(n), w = r ?? [], x = (i == null ? void 0 : i.status) === "restored", z = !x && !(n.prevHash === null && n.hash === null);
  return /* @__PURE__ */ p("li", { className: "qz-change", children: [
    /* @__PURE__ */ p("div", { className: "qz-change-head", children: [
      a ? /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-expanded": d,
          "aria-controls": b,
          "aria-label": `${d ? "Hide" : "Show"} changes in ${n.path}`,
          onClick: () => h((C) => !C),
          children: /* @__PURE__ */ l(ee, { name: d ? "up" : "down" })
        }
      ) : null,
      /* @__PURE__ */ l("span", { className: "qz-mono qz-change-path", title: n.path, children: n.path }),
      y && /* @__PURE__ */ l("span", { className: "qz-muted", children: y }),
      sr(n) && /* @__PURE__ */ l("span", { className: "qz-mono qz-change-counts", "aria-label": `${n.added} lines added, ${n.removed} removed`, children: sr(n) }),
      w.length > 0 && /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button qz-change-lint",
          "data-variant": "quiet",
          "aria-expanded": f,
          "aria-label": `${w.length} ${w.length === 1 ? "problem" : "problems"} found in ${n.path}`,
          title: "Problems found in this note",
          onClick: () => k((C) => !C),
          children: /* @__PURE__ */ l(Ec, {})
        }
      ),
      /* @__PURE__ */ p("span", { className: "qz-change-actions", children: [
        n.hash !== null && !x && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: s, children: "Open in Notes" }),
        z && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: o, onClick: c, children: "Undo this note" })
      ] })
    ] }),
    n.summaries.length > 0 && /* @__PURE__ */ l("p", { className: "qz-muted qz-change-summary", children: n.summaries.join(" · ") }),
    i && /* @__PURE__ */ p("p", { className: "qz-change-outcome", "data-status": i.status, role: "status", children: [
      Rc[i.status],
      i.status === "failed" && i.message ? `: ${i.message}` : ""
    ] }),
    f && w.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-change-findings", children: w.map((C, v) => /* @__PURE__ */ p("li", { "data-severity": C.severity, children: [
      /* @__PURE__ */ p("span", { className: "qz-mono", children: [
        C.line,
        ":",
        C.col
      ] }),
      " ",
      C.message,
      " ",
      /* @__PURE__ */ p("span", { className: "qz-muted", children: [
        "(",
        C.code,
        ")"
      ] })
    ] }, v)) }),
    a && d && /* @__PURE__ */ l("div", { id: b, className: "qz-change-diff", children: !u || u.state === "loading" ? /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading diff…" }) : u.state === "unavailable" ? /* @__PURE__ */ l("p", { className: "qz-muted", children: u.message }) : /* @__PURE__ */ l(Li, { oldText: u.oldText, newText: u.newText, label: n.path }) })
  ] });
}
function Sc({
  api: e,
  workspaceId: t,
  workspaceName: n,
  data: a,
  showDiff: r = xc,
  onOpenNote: i,
  onClose: o
}) {
  const s = H(null), c = H(o);
  c.current = o;
  const [d, h] = N({}), [u, g] = N(!1), [m, f] = N(""), [k, b] = N(null), [y, w] = N({});
  ne(() => {
    var $;
    const q = s.current;
    if (!q) return;
    const S = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return q.open || ($ = q.showModal) == null || $.call(q), () => {
      q.open && q.close(), S != null && S.isConnected && S.focus();
    };
  }, []), ne(() => {
    let q = !1;
    const S = a.changes.filter(($) => $.hash !== null).slice(0, _c);
    return (async () => {
      for (const $ of S)
        try {
          const P = await Io(e, t, $.path);
          if (q) return;
          P.findings.length && w((D) => ({ ...D, [$.path]: P.findings }));
        } catch (P) {
          const D = Ae(P);
          if (q || D.status === 404 && !D.code) return;
        }
    })(), () => {
      q = !0;
    };
  }, [e, a, t]);
  const x = a.changes.filter((q) => Ha(q) === "agent"), z = a.changes.filter((q) => Ha(q) !== "agent"), C = x.filter((q) => {
    var S;
    return ((S = d[q.path]) == null ? void 0 : S.status) !== "restored";
  }), v = (q) => qa(e, t, q.path, q.hash, q.expectedHash), R = async (q) => {
    g(!0), f("");
    try {
      const S = await wl(q, v);
      h(($) => ({ ...$, ...Object.fromEntries(S.map((P) => [P.path, P])) })), f(xl(S));
    } finally {
      g(!1);
    }
  }, M = (q, S) => {
    const $ = q.filter(zl).map((P) => P.path);
    $.length ? b({ label: S, files: $, run: () => void R(q) }) : R(q);
  }, E = (q) => /* @__PURE__ */ l(
    Ac,
    {
      api: e,
      workspaceId: t,
      change: q,
      showDiff: r,
      lint: y[q.path],
      outcome: d[q.path],
      busy: u,
      onOpen: () => i(q.path),
      onUndo: () => M([q], `Undo ${q.path}`)
    },
    q.path
  );
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: s,
      className: "qz-changes-dialog",
      "aria-labelledby": "qz-changes-title",
      onCancel: (q) => {
        q.preventDefault(), k || c.current();
      },
      children: /* @__PURE__ */ p("div", { className: "qz-stack", children: [
        /* @__PURE__ */ p("div", { className: "qz-changes-heading", children: [
          /* @__PURE__ */ p("h2", { id: "qz-changes-title", children: [
            "Changed notes in ",
            n
          ] }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": "Close", onClick: () => c.current(), children: /* @__PURE__ */ l(ee, { name: "close" }) })
        ] }),
        a.turn.omitted && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "KiroCrew listed only some of the files, so some changes below “Changed while the Notes agent was working” may be the Notes agent’s." }),
        x.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-labelledby": "qz-changes-agent", children: [
          /* @__PURE__ */ p("div", { className: "qz-changes-group", children: [
            /* @__PURE__ */ l("h3", { id: "qz-changes-agent", children: "Notes agent" }),
            /* @__PURE__ */ l(
              "button",
              {
                type: "button",
                className: "qz-button",
                disabled: u || C.length === 0,
                onClick: () => M(C, "Undo all of the Notes agent’s changes"),
                children: "Undo all"
              }
            )
          ] }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: x.map(E) })
        ] }),
        z.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-labelledby": "qz-changes-during", children: [
          /* @__PURE__ */ l("h3", { id: "qz-changes-during", children: "Changed while the Notes agent was working" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "These may be the Notes agent’s shell commands, or edits made elsewhere (Kiro Notes, an editor, sync). Undo all leaves them alone." }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: z.map(E) })
        ] }),
        a.changes.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No notes changed." }),
        /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", "aria-live": "polite", children: u ? "Undoing…" : m }),
        k && /* @__PURE__ */ p(it, { label: k.label, onCancel: () => b(null), children: [
          /* @__PURE__ */ l("p", { children: k.files.length === 1 ? "This note was created during the turn. Undoing deletes it:" : "These notes were created during the turn. Undoing deletes them:" }),
          /* @__PURE__ */ l("ul", { children: k.files.map((q) => /* @__PURE__ */ l("li", { className: "qz-mono", children: q }, q)) }),
          /* @__PURE__ */ p("div", { className: "qz-actions", children: [
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: () => {
              const q = k;
              b(null), q.run();
            }, children: k.files.length === 1 ? "Delete and undo" : "Delete them and undo" }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => b(null), children: "Cancel" })
          ] })
        ] })
      ] })
    }
  );
}
const Dc = 5e3, or = "That Conversation was deleted in KiroCrew. Your next message starts a new one.";
function Tc({ workspaces: e, workspaceId: t, active: n, ready: a, onSettings: r, focusRequest: i, ...o }) {
  const s = H(/* @__PURE__ */ new Set()), c = e == null ? void 0 : e.find((d) => d.id === t);
  return n && a && c && s.current.add(c.uid), !e || !a ? /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: e ? "Loading preferences…" : "Loading folders…" }) : c ? /* @__PURE__ */ l(ye, { children: e.filter((d) => s.current.has(d.uid)).map((d) => /* @__PURE__ */ l("div", { hidden: d !== c, children: /* @__PURE__ */ l(
    Mc,
    {
      ...o,
      workspace: d,
      workspaces: e,
      active: n && d === c,
      focusRequest: d === c ? i : void 0
    }
  ) }, d.uid)) }) : /* @__PURE__ */ l(Sn, { onSettings: r, children: "The Notes agent works in one Workspace at a time. Connect a folder of Markdown files to start." });
}
function Mc({
  api: e,
  active: t,
  workspace: n,
  workspaces: a,
  conversations: r,
  onPreferencesChange: i,
  notes: o,
  onNoteDone: s,
  unsavedNotes: c,
  onOpenNote: d,
  onManageSkills: h,
  focusRequest: u = 0
}) {
  var Et, vt;
  const { uid: g } = n, m = _a(), f = r[g], k = o[g], [b, y] = N(""), [w, x] = N(!1), [z, C] = N(null), [v, R] = N(null), [M, E] = N(""), [q, S] = N(0), [$, P] = N(!1), [D, F] = N(!1), [_, I] = N(null), [A, O] = N(!1), [K, J] = N(!1), te = H(null), fe = H(0), he = H(null), qe = H(null), De = H(null), Be = H(!1), Te = H(0), Le = H(Promise.resolve()), j = H(null), [B, ge] = N(null), [be, me] = N(null), _e = H(0), Ce = H({ workspace: n, stored: f, note: k, skill: B, skills: be });
  Lt(() => {
    Ce.current = { workspace: n, stored: f, note: k, skill: B, skills: be };
  });
  const Pe = H([]);
  Pe.current = a.filter((U) => U.companion).map((U) => ({ workspaceId: U.id, root: U.path }));
  const ae = Fe((U) => {
    U && (te.current === U && (te.current = null), Ri(e, U, Pe.current));
  }, [e]);
  ne(() => () => {
    var U;
    return (U = he.current) == null ? void 0 : U.abort();
  }, []);
  const Xe = Fe(async () => {
    const U = ++_e.current;
    try {
      const le = await yi(e, AbortSignal.timeout(na));
      U === _e.current && me(Jo(le.skills, n.id, !0));
    } catch {
      U === _e.current && me(null);
    }
  }, [e, n.id]);
  ne(() => {
    t && Xe();
  }, [t, Xe]);
  const Ne = H(() => {
  });
  Ne.current = (U) => {
    var we;
    const le = te.current;
    if (!le || U.key !== le.key) return;
    if (U.running === !0) {
      le.sawRunning = !0;
      return;
    }
    const L = Date.now();
    if (!Dl(le, U, L)) return;
    te.current = null, J(!1);
    const X = fe.current;
    (we = he.current) == null || we.abort();
    const re = new AbortController();
    he.current = re, Ll(e, le, Pe.current, { stoppedAt: L, signal: re.signal }).then((Ge) => {
      he.current === re && (he.current = null), !(re.signal.aborted || fe.current !== X || !Ge.changes.length) && I({ workspaceId: le.workspaceId, data: Ge });
    }, () => {
    });
  };
  const se = Al(f, n, v), ze = f && !wn(f, n) ? f.key : null, ve = (v == null ? void 0 : v.key) === ze ? v : null, Ze = Fe((U) => {
    Ce.current = { ...Ce.current, stored: U }, i({ conversations: { [g]: U } });
  }, [i, g]), Ue = Fe((U) => {
    var le, L;
    ((le = Ce.current.stored) == null ? void 0 : le.key) === U && (((L = te.current) == null ? void 0 : L.key) === U && (ae(te.current), J(!1)), R(null), P(!1), Ze({ key: "", path: Ce.current.workspace.path, context: "" }));
  }, [ae, Ze]);
  ne(() => {
    if (!t && !K || !m || !ze) return;
    let U = !1, le;
    const L = async () => {
      if (!Te.current)
        try {
          const X = await Ka(e, ze);
          if (U) return;
          Te.current || (R(X), Ne.current(X));
        } catch (X) {
          if (U) return;
          const re = sa(X);
          if (!Te.current) {
            if (re.kind === "not_found") {
              Ue(ze), E(or);
              return;
            }
            R((we) => ({ key: ze, running: null, hasMessages: (we == null ? void 0 : we.key) === ze && we.hasMessages, error: re }));
          }
        }
      U || (le = setTimeout(() => void L(), Dc));
    };
    return L(), () => {
      U = !0, clearTimeout(le);
    };
  }, [t, e, Ue, ze, q, K, m]), ne(() => {
    var U;
    Be.current && (Be.current = !1, t && ((U = se === "embed" ? De.current : qe.current) == null || U.focus()));
  }, [t, se, ze]);
  const W = H(u);
  ne(() => {
    if (!t || u === W.current || se !== "start" && se !== "embed") return;
    let U = 0, le = 0;
    const L = () => {
      var re, we;
      const X = se === "start" ? qe.current : (re = De.current) == null ? void 0 : re.querySelector("textarea");
      if (X) {
        W.current = u, X.focus();
        return;
      }
      ++le < 30 ? U = requestAnimationFrame(L) : (W.current = u, (we = De.current) == null || we.focus());
    };
    return L(), () => cancelAnimationFrame(U);
  }, [t, u, se]);
  const Y = async (U, le, L) => {
    var Xt;
    const { workspace: X, stored: re, note: we, skill: Ge, skills: Qe } = Ce.current;
    C((We) => We && U.includes(We.message) ? null : We), E(""), fe.current += 1, (Xt = he.current) == null || Xt.abort(), he.current = null, I(null), O(!1), ae(te.current);
    const st = !!X.companion && X.keepHistory !== !1, Gt = (We, Me) => {
      te.current = { turnId: We, workspaceId: X.id, key: Me, marker: { sendId: le == null ? void 0 : le.sendId, message: U }, sentAt: Date.now(), sawRunning: !1 }, J(!0);
    };
    let tt = (re == null ? void 0 : re.key) ?? "";
    try {
      if (L && ((re == null ? void 0 : re.key) !== L || wn(re, X))) throw _l();
      const We = await Rl(e, {
        workspace: { ...X, skills: Qe ?? void 0 },
        stored: re,
        message: U,
        meta: le,
        note: we === void 0 ? void 0 : $l(X.path, we),
        skill: Ge ?? void 0,
        openTurn: st ? (Me) => Fo(e, X.id, Me, { signal: AbortSignal.timeout(na) }).then((ot) => ot.turnId) : void 0,
        onConversation: (Me) => {
          var ot;
          Me.context && ((ot = Ce.current.stored) == null ? void 0 : ot.key) !== Me.key || (tt = Me.key, Ze(Me));
        }
      });
      We.turnId && Gt(We.turnId, We.key), R({ key: We.key, running: !0, hasMessages: !0, error: null }), C((Me) => Me && U.includes(Me.message) ? null : Me), y((Me) => Me.trim() === U ? "" : Me), we !== void 0 && s(g, we), Ge && ge((Me) => (Me == null ? void 0 : Me.id) === Ge.id ? null : Me);
    } catch (We) {
      const Me = Nl(We), ot = We instanceof nn ? We.turnId : null;
      throw ot && (Me.uncertain && tt ? Gt(ot, tt) : ki(e, X.id, ot, [], !1).catch(() => {
      })), Me.kind === "not_found" ? (Ue(L ?? tt), j.current = { message: U, meta: le }, y(U), E(or)) : C({ message: U, meta: le, failure: Me }), We;
    }
  }, de = (U, le, L = null) => {
    Te.current += 1, x(!0);
    const X = Le.current.then(() => Y(U, le, L)).finally(() => {
      Te.current -= 1, Te.current || x(!1), S((re) => re + 1);
    });
    return Le.current = X.catch(() => {
    }), X;
  }, T = () => {
    var L;
    const U = b.trim();
    if (!U || Te.current) return;
    const le = ((L = j.current) == null ? void 0 : L.message) === U ? j.current.meta : void 0;
    de(U, le).then(() => {
      j.current = null, y(""), Be.current = !0;
    }, () => {
    });
  }, V = () => {
    !z || Te.current || (se === "embed" ? de(z.message, z.meta, ze).catch(() => {
    }) : T());
  }, ue = (U) => {
    U.key !== "Enter" || U.shiftKey || U.nativeEvent.isComposing || U.keyCode === 229 || (U.preventDefault(), T());
  }, pe = async () => {
    var U;
    if (!(!ze || D || Te.current)) {
      F(!0);
      try {
        const le = await Ka(e, ze);
        if (le.running) {
          R(le), P(!1), E("The agent is still working. Wait for it to finish, then start a new chat.");
          return;
        }
      } catch (le) {
        const L = sa(le);
        if (L.kind !== "not_found" && (ve == null ? void 0 : ve.running) !== null) {
          R({ key: ze, running: null, hasMessages: (ve == null ? void 0 : ve.hasMessages) ?? !1, error: L });
          return;
        }
      } finally {
        F(!1);
      }
      Te.current || ((U = Ce.current.stored) == null ? void 0 : U.key) !== ze || (Be.current = !0, C(null), E(""), y(""), j.current = null, Ue(ze));
    }
  }, Q = (U) => {
    const le = Ci(U, a.map((L) => ({ id: L.id, path: L.path, companion: !!L.companion })));
    if (!le) {
      E("Quartizo can only open Markdown notes inside a connected Workspace.");
      return;
    }
    E(""), d(le);
  }, oe = ((Et = ve == null ? void 0 : ve.error) == null ? void 0 : Et.kind) === "permission", Ee = !!ve && ve.running === null, $e = () => {
    var U, le;
    return (le = (U = De.current) == null ? void 0 : U.querySelector("textarea")) == null ? void 0 : le.focus();
  }, Je = w || (ve == null ? void 0 : ve.running) === !0, ie = (U) => /* @__PURE__ */ l(
    nc,
    {
      api: e,
      active: t && m,
      skills: be,
      attached: B,
      onOpen: () => void Xe(),
      onAttach: ge,
      onPicked: U,
      onManage: h
    }
  ), Nt = k !== void 0 && c.has(`${n.id}:${k}`), je = `The Notes agent is given this folder’s path, ${n.path}, and its board columns.`, bt = /* @__PURE__ */ p("div", { className: "qz-chat-above", children: [
    _ && /* @__PURE__ */ p("div", { className: "qz-notice qz-chat-message qz-chat-changes", role: "status", children: [
      /* @__PURE__ */ p("span", { children: [
        "Changed ",
        _.data.changes.length,
        " ",
        _.data.changes.length === 1 ? "note" : "notes",
        _.data.turn.omitted && /* @__PURE__ */ l("span", { className: "qz-muted", children: " (KiroCrew listed only some of the files)" }),
        " · ",
        /* @__PURE__ */ l("button", { type: "button", className: "qz-link-button", onClick: () => O(!0), children: "Review" })
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss changed notes",
          onClick: () => {
            O(!1), I(null);
          },
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      )
    ] }),
    M && /* @__PURE__ */ p("div", { className: "qz-notice qz-chat-message", role: "status", children: [
      /* @__PURE__ */ l("span", { children: M }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss message",
          onClick: () => E(""),
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      )
    ] }),
    z && /* @__PURE__ */ p("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": z.failure.kind, children: [
      /* @__PURE__ */ l("p", { children: z.failure.message }),
      se === "embed" && /* @__PURE__ */ l("blockquote", { className: "qz-chat-failed", "aria-label": "Unconfirmed message", children: z.message }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: w || se !== "embed" && !b.trim(), onClick: V, children: "Retry" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: w, onClick: () => C(null), children: "Dismiss" })
      ] })
    ] }),
    B && /* @__PURE__ */ p("div", { className: "qz-chat-chip qz-chat-skill", children: [
      /* @__PURE__ */ l(ee, { name: "spark" }),
      /* @__PURE__ */ p("span", { title: B.name, children: [
        "Skill: ",
        /* @__PURE__ */ l("strong", { children: B.name })
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          disabled: w,
          "aria-label": `Remove the skill ${B.name} from the next message`,
          title: "Remove skill",
          onClick: () => ge(null),
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      )
    ] }),
    k !== void 0 && /* @__PURE__ */ p("div", { className: "qz-stack qz-chat-note", children: [
      /* @__PURE__ */ p("div", { className: "qz-chat-chip", children: [
        /* @__PURE__ */ l(ee, { name: "note" }),
        /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: k, children: k }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            disabled: w,
            "aria-label": `Remove ${k} from the next message`,
            title: "Remove note",
            onClick: () => s(g, k),
            children: /* @__PURE__ */ l(ee, { name: "close" })
          }
        )
      ] }),
      Nt && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "This note has unsaved changes. The agent sees only what is saved on disk." })
    ] })
  ] });
  return /* @__PURE__ */ p("section", { className: "qz-chat qz-stack", "aria-label": `Chat in ${n.name}`, children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading qz-chat-heading", children: [
      /* @__PURE__ */ p("div", { children: [
        /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Chat" }),
        /* @__PURE__ */ p("p", { className: "qz-section-description qz-chat-workspace", title: je, children: [
          "Working in ",
          /* @__PURE__ */ l("strong", { children: n.name }),
          /* @__PURE__ */ p("span", { className: "qz-visually-hidden", children: [
            ". ",
            je
          ] })
        ] })
      ] }),
      ze && /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: Je || D || $,
          title: Je ? "Wait for the agent to finish before starting a new chat" : "Start a new Conversation in this Workspace",
          onClick: () => P(!0),
          children: [
            /* @__PURE__ */ l(ee, { name: "plus" }),
            "New chat"
          ]
        }
      ),
      $ && ze && /* @__PURE__ */ p(it, { label: "Start a new Conversation", className: "qz-notice qz-stack qz-chat-confirm", onCancel: () => P(!1), children: [
        /* @__PURE__ */ p("p", { children: [
          "Start a new Conversation in ",
          n.name,
          "? The current one stays in KiroCrew’s chat list."
        ] }),
        Ee && /* @__PURE__ */ l("p", { role: "status", children: "Quartizo can’t check whether the agent is still working. If it is, it keeps working in the old Conversation." }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "primary",
              disabled: Je || D,
              onClick: () => void pe(),
              children: "Start new chat"
            }
          ),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: D, onClick: () => P(!1), children: "Cancel" })
        ] })
      ] })
    ] }),
    A && _ && /* @__PURE__ */ l(
      Sc,
      {
        api: e,
        workspaceId: _.workspaceId,
        workspaceName: ((vt = a.find((U) => U.id === _.workspaceId)) == null ? void 0 : vt.name) ?? n.name,
        data: _.data,
        onOpenNote: (U) => {
          O(!1), d({ workspaceId: _.workspaceId, path: U });
        },
        onClose: () => O(!1)
      }
    ),
    oe ? /* @__PURE__ */ p("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": "permission", children: [
      /* @__PURE__ */ l("p", { children: Ei }),
      /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => S((U) => U + 1), children: "Check again" }) })
    ] }) : Ee && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "Quartizo can’t check whether the agent is still working. You can start a new chat, but a running reply would continue in the old Conversation." }),
    se === "checking" && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading Conversation…" }),
    se === "embed" && ze && !oe && /* @__PURE__ */ l(
      "div",
      {
        ref: De,
        className: "qz-chat-embed qz-panel-surface",
        role: "region",
        "aria-label": `Conversation in ${n.name}`,
        tabIndex: -1,
        children: /* @__PURE__ */ l(
          oo,
          {
            slotKey: ze,
            agent: ya,
            frameless: !0,
            startAtBottom: !0,
            onFileOpen: Q,
            aboveComposer: bt,
            placeholder: `Message the Notes agent in ${n.name}`,
            composerControls: /* @__PURE__ */ p(ye, { children: [
              ie($e),
              /* @__PURE__ */ l(hc, { api: e, slot: ze, active: t && m, running: (ve == null ? void 0 : ve.running) ?? null, onPicked: $e }),
              /* @__PURE__ */ l(
                tc,
                {
                  api: e,
                  slot: ze,
                  active: t && m,
                  running: (ve == null ? void 0 : ve.running) ?? null,
                  unsavedNotes: c.size > 0,
                  onPicked: $e
                }
              )
            ] }),
            onSend: (U, le) => de(U, le, ze)
          },
          ze
        )
      }
    ),
    se === "start" && /* @__PURE__ */ p("div", { className: "qz-chat-start", children: [
      /* @__PURE__ */ p("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ee, { name: "chat" }) }),
        /* @__PURE__ */ l("h2", { children: "Chat with the Notes agent" }),
        /* @__PURE__ */ l("p", { children: "Ask about the notes, tickets and TODOs in this Workspace." }),
        /* @__PURE__ */ l("div", { className: "qz-actions qz-chat-suggestions", role: "group", "aria-label": "Suggestions", children: Ai.map((U) => /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: w, onClick: () => {
          var le;
          y((L) => Bl(L, U)), (le = qe.current) == null || le.focus();
        }, children: U.replace(/: $/, "…") }, U)) })
      ] }),
      bt,
      /* @__PURE__ */ p("form", { className: "qz-chat-composer qz-panel-surface", onSubmit: (U) => {
        U.preventDefault(), T();
      }, children: [
        /* @__PURE__ */ l(
          "textarea",
          {
            ref: qe,
            className: "qz-input",
            rows: 3,
            value: b,
            readOnly: w,
            "aria-label": `Message the Notes agent in ${n.name}`,
            "aria-describedby": `qz-chat-keys-${n.id}`,
            placeholder: "Ask about your notes, tickets or TODOs…",
            onChange: (U) => y(U.target.value),
            onKeyDown: ue
          }
        ),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          ie(() => {
            var U;
            return (U = qe.current) == null ? void 0 : U.focus();
          }),
          /* @__PURE__ */ l("span", { id: `qz-chat-keys-${n.id}`, className: "qz-muted qz-note-message qz-chat-keys", children: "Enter sends · Shift+Enter adds a line" }),
          /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", role: "status", children: w ? "Sending…" : "" }),
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: w || !b.trim(), children: "Send" })
        ] })
      ] })
    ] })
  ] });
}
function $i({ workspace: e, variant: t, onAsk: n }) {
  return /* @__PURE__ */ p(
    "button",
    {
      type: "button",
      className: "qz-button",
      "data-variant": t,
      disabled: !e.companion,
      "aria-label": `Ask in Chat about ${e.name}`,
      title: `Opens the Chat tab in ${e.name}. Nothing is sent until you press Send.`,
      onClick: n,
      children: [
        /* @__PURE__ */ l(ee, { name: "chat" }),
        "Ask in Chat"
      ]
    }
  );
}
const Bi = "/md-notebook";
function Fc(e) {
  return (e.split("/").pop() ?? e).replace(/\.md$/i, "");
}
const Bn = "#6757c7", Pi = {
  headingColor: "theme",
  headingLines: "theme",
  lineColor: "theme"
};
function Ct(e) {
  return e === "accent" ? "accent" : typeof e == "string" && /^#[\da-f]{6}$/i.test(e) ? e : "theme";
}
function ji(e) {
  return e === "all" || e === "none" ? e : "theme";
}
function xt(e) {
  if (e !== "theme")
    return e === "accent" ? "var(--qz-accent)" : e;
}
function Pn(e) {
  const t = e / 255;
  return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4;
}
function ca(e, t, n) {
  return 0.2126 * Pn(e) + 0.7152 * Pn(t) + 0.0722 * Pn(n);
}
function Ic(e) {
  if (!e.startsWith("#")) return;
  const t = parseInt(e.slice(1, 3), 16), n = parseInt(e.slice(3, 5), 16), a = parseInt(e.slice(5, 7), 16);
  return ca(t, n, a) >= Math.sqrt(1.05 * 0.05) - 0.05 ? "#000" : "#fff";
}
const Oc = 1500, Lc = 3e3;
function Ui(e, t, n) {
  const [a, r] = N(null), [i, o] = N(null);
  return ne(() => {
    if (!t) return;
    let s = !1;
    return An(e).then((c) => {
      s || (r(c.workspaces.filter((d) => d.workspace.companion)), o(c.available ? null : { message: c.error ?? "The Markdown index is unavailable." }));
    }).catch((c) => !s && o(Ae(c))), () => {
      s = !0;
    };
  }, [e, t, n]), { companions: a, failure: i };
}
function Wi(e, t, n, a, r, i, o) {
  const s = _a(), [c, d] = N(null), h = (c == null ? void 0 : c.key) === n ? c.data : null, [u, g] = N(null), [m, f] = N(0), [k, b] = N(!1), y = H(r), w = H(i), x = H(o);
  y.current = r, w.current = i, x.current = o, ne(() => {
    d(null), g(null);
  }, [n]), ne(() => {
    if (!t || !s) return;
    let v = !1, R, M, E;
    const q = async () => {
      let S = !1;
      try {
        const $ = await Oe(An(e));
        if (v) return;
        if (!$.available) throw new Error($.error ?? "The Markdown index is unavailable.");
        const P = $.workspaces.filter(({ workspace: A }) => A.companion), D = P.filter(({ workspace: A }) => a === void 0 || A.id === a), F = Object.fromEntries(D.map(({ workspace: A, index: O }) => [A.id, O]));
        S = D.some(({ index: A }) => A.state === "scanning");
        const _ = JSON.stringify(P.map(({ workspace: A, index: O }) => [A.id, A.columnsVersion, O.indexedAt])), I = JSON.stringify(F);
        if (M !== _) {
          const A = await Oe(y.current());
          if (v) return;
          d({ key: n, data: A }), M = _, E = void 0;
        } else if (E !== I) {
          const A = x.current;
          d((O) => (O == null ? void 0 : O.key) === n ? { key: n, data: A(O.data, F) } : O), E = I;
        }
        g(null), b(!1);
      } catch ($) {
        v || (g(Ae($)), b(!1));
      }
      v || (R = setTimeout(q, S ? Oc : Lc));
    };
    return q(), () => {
      v = !0, clearTimeout(R);
    };
  }, [t, e, s, n, m, a]);
  const z = Fe(async () => {
    b(!0);
    try {
      await Oe(w.current()), g(null), f((v) => v + 1);
    } catch (v) {
      g(Ae(v));
    } finally {
      b(!1);
    }
  }, []), C = Fe(() => {
    b(!0), f((v) => v + 1);
  }, []);
  return { data: h, failure: u, busy: k, refresh: z, reload: C };
}
function Hi({ statuses: e }) {
  const t = Date.now(), n = e.map((a) => zo(a, t)).filter(Boolean);
  return /* @__PURE__ */ l("span", { className: "qz-index", role: "status", children: n.length > 0 && /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l("span", { className: "qz-dot", "data-attention": e.some((a) => a.state === "scanning" || !!ka(a)) }),
    n.join(" · ")
  ] }) });
}
function Ki({ statuses: e, names: t, onSettings: n }) {
  const a = new Set(e.map((i, o) => {
    const s = ka(i);
    return s && (t != null && t[o]) ? `${t[o]}: ${s}` : s;
  }).filter(Boolean)), r = e.some((i) => i.state === "stale" || i.state === "error");
  return /* @__PURE__ */ l(ye, { children: [...a].map((i) => /* @__PURE__ */ p("div", { role: "note", className: "qz-notice qz-notice-action", children: [
    /* @__PURE__ */ l("span", { children: i }),
    r && n && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: n, children: "Check folders in Settings" })
  ] }, i)) });
}
function $c() {
  const [e, t] = N("");
  return ne(() => {
    if (!e) return;
    const n = setTimeout(() => t(""), 4e3);
    return () => clearTimeout(n);
  }, [e]), [e, t];
}
function Ji({ path: e, compact: t = !1 }) {
  const n = Fc(e), [a, r] = N("idle");
  ne(() => {
    if (a === "idle") return;
    const o = setTimeout(() => r("idle"), 1500);
    return () => clearTimeout(o);
  }, [a]);
  const i = async () => {
    try {
      await navigator.clipboard.writeText(n), r("copied");
    } catch {
      r("failed");
    }
  };
  return /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ p(
      "button",
      {
        type: "button",
        className: `qz-button${t ? " qz-icon-button" : ""}`,
        "data-variant": "quiet",
        onClick: () => void i(),
        "aria-label": `Copy note name “${n}”`,
        title: `Copy note name “${n}”`,
        children: [
          /* @__PURE__ */ l(ee, { name: a === "copied" ? "check" : "copy" }),
          (!t || a !== "idle") && (a === "copied" ? "Copied" : a === "failed" ? "Copy failed" : "Copy name")
        ]
      }
    ),
    /* @__PURE__ */ l("span", { className: "qz-visually-hidden", role: "status", children: a === "copied" ? "Note name copied." : a === "failed" ? "Could not copy note name." : "" })
  ] });
}
function Bc(e, t) {
  return e === "unconfigured_status" ? t ? `no column for “${t}”` : "needs a column" : e.replace(/_/g, " ");
}
function Pc(e) {
  var i;
  const t = e.active ?? !0, { companions: n, failure: a } = Ui(e.api, t, e.workspaceId), r = (i = n == null ? void 0 : n.find((o) => o.workspace.id === e.workspaceId)) == null ? void 0 : i.workspace;
  return a && !n ? /* @__PURE__ */ l(xe, { failure: a }) : n ? /* @__PURE__ */ p("div", { className: "qz-stack qz-tasks-view", children: [
    /* @__PURE__ */ l(xe, { failure: a }),
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: /* @__PURE__ */ p("div", { children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Tasks" }),
      /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Plan and track tickets stored in your notes." })
    ] }) }),
    n.length === 0 && /* @__PURE__ */ l(Sn, { onSettings: e.onSettings, children: "Tickets are Markdown notes. Connect a folder of Markdown files to plan and track them here." }),
    n.length > 0 && !r && !a && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the selected folder…" }),
    n.map(({ workspace: o }) => /* @__PURE__ */ l("div", { hidden: o.id !== (r == null ? void 0 : r.id), children: /* @__PURE__ */ l(
      Hc,
      {
        api: e.api,
        workspace: o,
        active: t && o.id === (r == null ? void 0 : r.id),
        preferences: e.preferences,
        onPreferencesChange: e.onPreferencesChange,
        onSettings: e.onBoardSettings ?? e.onSettings,
        onOpenNote: e.onOpenNote,
        onAskChat: e.onAskChat
      }
    ) }, o.uid))
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
}
const jc = [
  ["progress", "Checklist progress"],
  ["path", "Note path"],
  ["badges", "Ticket badges"]
];
function Zi({ preferences: e, onPreferencesChange: t, workspace: n }) {
  return /* @__PURE__ */ p("div", { className: "qz-board-view-settings", children: [
    /* @__PURE__ */ p("label", { className: "qz-field", children: [
      "Card density",
      /* @__PURE__ */ p("select", { className: "qz-input", value: e.boardDensity, onChange: (a) => t({ boardDensity: a.target.value === "compact" ? "compact" : "comfortable" }), children: [
        /* @__PURE__ */ l("option", { value: "comfortable", children: "Comfortable" }),
        /* @__PURE__ */ l("option", { value: "compact", children: "Compact" })
      ] })
    ] }),
    /* @__PURE__ */ p("fieldset", { className: "qz-board-setting-group", children: [
      /* @__PURE__ */ l("legend", { children: "Show on cards" }),
      jc.map(([a, r]) => /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: e.boardFields[a], onChange: (i) => t({ boardFields: { ...e.boardFields, [a]: i.target.checked } }) }),
        r
      ] }, a))
    ] }),
    /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
      /* @__PURE__ */ l("input", { type: "checkbox", checked: e.hideEmptyLanes, onChange: (a) => t({ hideEmptyLanes: a.target.checked }) }),
      "Hide empty columns"
    ] }),
    n && /* @__PURE__ */ p("fieldset", { className: "qz-board-setting-group qz-board-order-group", children: [
      /* @__PURE__ */ p("legend", { children: [
        "Column order in ",
        n.name
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-board-order-fields", children: n.columns.map((a) => {
        const r = `${n.id}:${a.id}`;
        return /* @__PURE__ */ p("label", { className: "qz-field", children: [
          a.label,
          " order",
          /* @__PURE__ */ p("select", { className: "qz-input", value: e.laneSort[r] ?? "manual", onChange: (i) => {
            t({ laneSort: { [r]: i.target.value === "title" ? "title" : "manual" } });
          }, children: [
            /* @__PURE__ */ l("option", { value: "manual", children: "Manual" }),
            /* @__PURE__ */ l("option", { value: "title", children: "Title (A–Z)" })
          ] })
        ] }, a.id);
      }) }),
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Select Manual to rearrange cards within a column." })
    ] })
  ] });
}
function Ea(e) {
  const [t, n] = N(!1), [a, r] = N(null), i = H(!0), o = H(!1);
  ne(() => (i.current = !0, () => {
    i.current = !1;
  }), []);
  const s = async (d) => {
    if (o.current) return !1;
    o.current = !0, n(!0), r(null);
    try {
      return await Oe(d()), i.current && e(), !0;
    } catch (h) {
      if (i.current) {
        const u = Ae(h);
        u.status === 409 && (u.message += " Refresh to review the current file, then retry your change."), (u.message.includes("timed out") || !u.status) && (u.message += " The result may be unknown; refresh and check the file before retrying."), r(u);
      }
      return !1;
    } finally {
      o.current = !1, i.current && n(!1);
    }
  }, c = Fe(() => r(null), []);
  return { pending: t, failure: a, run: s, clear: c };
}
const Uc = new Intl.Collator(void 0, { numeric: !0, sensitivity: "base" });
function Wc(e) {
  return e ? { "--qz-status": e } : void 0;
}
function Gi({ name: e, appearance: t }) {
  const n = t && xt(t.color);
  return /* @__PURE__ */ p("span", { className: "qz-folder-label", style: n ? { "--qz-folder-label-color": n } : void 0, children: [
    n && /* @__PURE__ */ l("span", { className: "qz-folder-label-dot", "aria-hidden": "true" }),
    (t == null ? void 0 : t.emoji) && /* @__PURE__ */ l("span", { "aria-hidden": "true", children: t.emoji }),
    e
  ] });
}
function Hc(e) {
  var ve, Ze, Ue, W, Y, de;
  const { api: t, workspace: n, active: a, preferences: r } = e, i = n.id, o = ba(), { data: s, failure: c, busy: d, refresh: h, reload: u } = Wi(
    t,
    a,
    String(i),
    i,
    () => mo(t, i),
    () => za(t, { workspaceId: i, manual: !0 }),
    (T, V) => ({ ...T, index: V[String(i)] ?? T.index })
  ), g = Ea(u), [m, f] = $c(), k = (s == null ? void 0 : s.workspace.columns) ?? n.columns, { laneSort: b, hideEmptyLanes: y } = r, w = Ke(() => {
    const T = vo(k, (s == null ? void 0 : s.tickets) ?? []);
    for (const V of k)
      b[`${i}:${V.id}`] === "title" && T[V.id].sort((ue, pe) => Uc.compare(ue.title, pe.title));
    return T;
  }, [k, s, b, i]), [x, z] = N(!1), C = H(null), [v, R] = N(!1);
  ne(() => {
    R(!1);
  }, [y]);
  const M = k.filter((T) => w[T.id].length === 0).length, E = [
    ...k.filter((T) => !y || v || w[T.id].length > 0),
    ...w.repair.length > 0 ? [bi] : []
  ], q = H(null), S = H(null), [$, P] = N({ start: !1, end: !1 }), D = !!s && E.length > 0;
  ne(() => {
    const T = q.current;
    if (!T) return;
    const V = () => {
      const pe = Math.abs(T.scrollLeft) > 1, Q = T.scrollWidth - T.clientWidth - Math.abs(T.scrollLeft) > 1;
      P((oe) => oe.start === pe && oe.end === Q ? oe : { start: pe, end: Q });
    };
    V(), T.addEventListener("scroll", V, { passive: !0 });
    const ue = typeof ResizeObserver > "u" ? null : new ResizeObserver(V);
    return ue == null || ue.observe(T), () => {
      T.removeEventListener("scroll", V), ue == null || ue.disconnect();
    };
  }, [D, E.length]);
  const [F, _] = N(null), [I, A] = N(null), [O, K] = N(null), J = H(null);
  ne(() => {
    var T;
    O && ((T = J.current) == null || T.focus());
  }, [O]);
  const [te, fe] = N(!1), he = !a || !!c || d || g.pending || te || !!pt(s == null ? void 0 : s.index), [qe, De] = N(""), Be = ((ve = k.find((T) => T.id === qe)) == null ? void 0 : ve.id) ?? ((Ze = s == null ? void 0 : s.index.maintenance) == null ? void 0 : Ze[0]) ?? k[0].id, [Te, Le] = N(!1), [j, B] = N(!1), [ge, be] = N(!1), me = s ? [s.index] : [], _e = Fe((T) => {
    De(T), be(!0);
  }, []), [Ce, Pe] = N(null);
  ne(() => {
    var V;
    if (!Ce || he || !s) return;
    const T = Array.from(((V = q.current) == null ? void 0 : V.querySelectorAll("[data-note-path]")) ?? []).find((ue) => ue.dataset.notePath === Ce);
    T == null || T.focus(), Pe(null);
  }, [Ce, he, s]);
  const ae = (T, V, ue) => {
    var Q;
    if (he || pt(s == null ? void 0 : s.index, T) || !s || (Q = s.index.maintenance) != null && Q.includes(V)) return;
    const pe = b[`${i}:${V}`] === "title";
    pe && T.lane === V || g.run(() => zi(t, i, Ao(s.tickets, T, V, pe ? void 0 : ue))).then((oe) => {
      var $e;
      if (!oe) return;
      Pe(T.path);
      const Ee = (($e = k.find((Je) => Je.id === V)) == null ? void 0 : $e.label) ?? V;
      f(T.lane === V ? `Reordered “${T.title}”.` : `Moved “${T.title}” to ${Ee}.`);
    });
  }, Xe = (T) => () => {
    g.clear(), f(T), K(null), u();
  }, Ne = (T, V) => {
    var Q;
    const ue = S.current;
    if (he || !ue || V === "repair" || ue.lane === V && b[`${i}:${V}`] === "title") return;
    T.preventDefault(), T.stopPropagation();
    const pe = ((Q = T.target.closest("li[data-ticket-path]")) == null ? void 0 : Q.getAttribute("data-ticket-path")) ?? void 0;
    _((oe) => (oe == null ? void 0 : oe.lane) === V && oe.before === pe ? oe : { lane: V, before: pe });
  }, se = (T, V, ue) => {
    T.preventDefault(), T.stopPropagation();
    const pe = S.current;
    if (S.current = null, _(null), !pe || (ue == null ? void 0 : ue.path) === pe.path) return;
    const Q = ue && b[`${i}:${V}`] !== "title" ? w[V].filter((oe) => oe.path !== pe.path).findIndex((oe) => oe.path === ue.path) : void 0;
    Q !== void 0 && Q < 0 || ae(pe, V, Q);
  }, ze = (T) => {
    var $e, Je;
    const V = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"], ue = T.target;
    if (!ue.hasAttribute("data-lane")) return;
    const pe = Number(ue.dataset.lane), Q = Number(ue.dataset.index);
    if (!V.includes(T.key) || Number.isNaN(pe) || Number.isNaN(Q)) return;
    let oe = pe, Ee = Q;
    if (T.key === "ArrowUp" && (Ee = Math.max(0, Q - 1)), T.key === "ArrowDown" && (Ee = Q + 1), T.key === "Home" && (Ee = 0), T.key === "End" && (Ee = Number.MAX_SAFE_INTEGER), T.key === "ArrowLeft" || T.key === "ArrowRight") {
      const ie = T.key === "ArrowLeft" ? -1 : 1;
      do
        oe += ie;
      while (oe >= 0 && oe < E.length && w[E[oe].id].length === 0);
      if (oe < 0 || oe >= E.length) return;
    }
    Ee = Math.min(Ee, w[E[oe].id].length - 1), T.preventDefault(), (Je = ($e = q.current) == null ? void 0 : $e.querySelector(`[data-lane="${oe}"][data-index="${Ee}"]`)) == null || Je.focus();
  };
  return /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ p("div", { className: "qz-toolbar", children: [
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": O === "create",
            onClick: () => {
              z(!1), K(O === "create" ? null : "create");
            },
            disabled: g.pending || te,
            children: [
              /* @__PURE__ */ l(ee, { name: "plus" }),
              "New ticket"
            ]
          }
        ),
        /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "aria-expanded": O === "promote",
            onClick: () => {
              z(!1), K(O === "promote" ? null : "promote");
            },
            disabled: g.pending || te,
            children: [
              /* @__PURE__ */ l(ee, { name: "note" }),
              "Use existing note"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ p(
          "button",
          {
            ref: C,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": x,
            "aria-controls": `qz-board-view-${i}`,
            onClick: () => {
              K(null), z((T) => !T);
            },
            onKeyDown: (T) => {
              T.key === "Escape" && x && (T.stopPropagation(), z(!1));
            },
            children: [
              /* @__PURE__ */ l(ee, { name: "settings" }),
              "View"
            ]
          }
        ),
        /* @__PURE__ */ l(Ql, { label: "More actions", children: (T) => /* @__PURE__ */ p(ye, { children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            T(), e.onSettings();
          }, children: "Customize columns" }),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              disabled: he,
              onClick: () => {
                T(), be(!0);
              },
              children: "Rebalance…"
            }
          ),
          /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            T(), o(Bi);
          }, children: [
            /* @__PURE__ */ l(ee, { name: "external" }),
            "Open Kiro Notes"
          ] }),
          /* @__PURE__ */ l($i, { workspace: (s == null ? void 0 : s.workspace) ?? n, variant: "quiet", onAsk: () => {
            T(), e.onAskChat((s == null ? void 0 : s.workspace) ?? n);
          } })
        ] }) })
      ] })
    ] }),
    /* @__PURE__ */ l(
      "section",
      {
        id: `qz-board-view-${i}`,
        className: "qz-panel-surface qz-board-view-panel",
        "aria-label": "Board view settings",
        hidden: !x,
        onKeyDown: (T) => {
          var V;
          T.key === "Escape" && (T.stopPropagation(), z(!1), (V = C.current) == null || V.focus());
        },
        children: /* @__PURE__ */ l(Zi, { preferences: r, onPreferencesChange: e.onPreferencesChange, workspace: (s == null ? void 0 : s.workspace) ?? n })
      }
    ),
    ["create", "promote"].map((T) => /* @__PURE__ */ l("div", { hidden: O !== T, children: /* @__PURE__ */ l(Jc, { mode: T, api: t, workspace: n, columns: k, firstField: O === T ? J : void 0, disabled: !a || !!c || d || g.pending || !!pt(s == null ? void 0 : s.index), maintenance: (s == null ? void 0 : s.index.maintenance) ?? [], onBusy: fe, onChanged: Xe(T === "create" ? "Ticket created. It is in the first column." : "Note added to the board."), onClose: () => K(null), onMaintenanceNeeded: _e }) }, T)),
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-board-meta", children: [
      s && /* @__PURE__ */ p("span", { className: "qz-result-count", children: [
        s.tickets.length,
        " ",
        s.tickets.length === 1 ? "ticket" : "tickets"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        s && y && M > 0 && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": v,
            onClick: () => R((T) => !T),
            children: v ? "Hide empty columns" : `Show empty columns (${M})`
          }
        ),
        /* @__PURE__ */ l(Hi, { statuses: me }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": "Refresh", title: "Refresh", onClick: () => void h(), disabled: d || g.pending, children: [
          /* @__PURE__ */ l(ee, { name: "refresh" }),
          /* @__PURE__ */ l("span", { className: "qz-narrow-hide", children: "Refresh" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(Ki, { statuses: me, names: [n.name], onSettings: e.onSettings }),
    /* @__PURE__ */ l(xe, { failure: c }),
    /* @__PURE__ */ l(xe, { failure: g.failure }),
    m && !g.failure && /* @__PURE__ */ p("p", { className: "qz-success", role: "status", children: [
      /* @__PURE__ */ l(ee, { name: "check" }),
      m
    ] }),
    pt(s == null ? void 0 : s.index) && s && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: pt(s.index) }),
    ge || ((Ue = g.failure) == null ? void 0 : Ue.code) === "rank_exhausted" || ((W = g.failure) == null ? void 0 : W.code) === "maintenance_pending" || (Y = s == null ? void 0 : s.index.maintenance) != null && Y.length ? /* @__PURE__ */ p("div", { className: "qz-notice qz-stack", children: [
      /* @__PURE__ */ l("p", { children: "Rebalance a column to restore space between card positions. Progress is saved if interrupted." }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("select", { className: "qz-input", "aria-label": "Column to rebalance", value: Be, onChange: (T) => De(T.target.value), children: k.map((T) => /* @__PURE__ */ l("option", { value: T.id, children: T.label }, T.id)) }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => Le(!0), disabled: !a || g.pending || !!(s != null && s.index.writeBlocked), children: "Review column…" })
      ] }),
      Te && /* @__PURE__ */ p(it, { label: "Rebalance column", className: "qz-stack", onCancel: () => Le(!1), children: [
        /* @__PURE__ */ l("p", { children: "Update ordering in each note of this column? Other editors may see progress before all files finish." }),
        !!((de = s == null ? void 0 : s.index.maintenance) != null && de.includes(Be)) && /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l("input", { type: "checkbox", checked: j, onChange: (T) => B(T.target.checked), disabled: g.pending }),
          "Keep the latest note contents and resume ordering after an external edit"
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !a || g.pending || !!(s != null && s.index.writeBlocked), onClick: () => void g.run(() => Ro(t, i, Be, j)).then((T) => {
            T && (Le(!1), B(!1));
          }), children: "Rebalance column" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: g.pending, onClick: () => Le(!1), children: "Cancel" })
        ] })
      ] })
    ] }) : null,
    I && /* @__PURE__ */ p(it, { label: "Remove ticket", className: "qz-notice qz-stack", onCancel: () => A(null), children: [
      /* @__PURE__ */ p("p", { children: [
        "Remove “",
        I.title,
        "” from the board? Its note and TODOs will remain."
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-destructive",
            disabled: g.pending,
            onClick: () => {
              const T = I;
              A(null), g.run(() => Mo(t, i, T)).then((V) => {
                V && f(`Removed “${T.title}” from the board. The note is untouched.`);
              });
            },
            children: "Remove ticket"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => A(null), children: "Cancel" })
      ] })
    ] }),
    !s && !c && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the board…" }),
    s && s.tickets.length === 0 && s.index.state !== "scanning" && /* @__PURE__ */ p("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ee, { name: "board" }) }),
      /* @__PURE__ */ p("h3", { children: [
        "No tickets in “",
        n.name,
        "” yet"
      ] }),
      /* @__PURE__ */ l("p", { children: "Create a ticket, or turn an existing note into one." }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "primary", disabled: g.pending || te, onClick: () => K("create"), children: [
          /* @__PURE__ */ l(ee, { name: "plus" }),
          "New ticket"
        ] }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", disabled: g.pending || te, onClick: () => K("promote"), children: [
          /* @__PURE__ */ l(ee, { name: "note" }),
          "Use existing note"
        ] })
      ] })
    ] }),
    s && E.length > 0 && /* @__PURE__ */ p("p", { className: "qz-muted qz-board-hint", children: [
      "Tip: focus a card title, then use the arrow keys to move between cards.",
      ($.start || $.end) && " Scroll sideways for more columns."
    ] }),
    s && E.length > 0 && /* @__PURE__ */ l("div", { className: "qz-board-wrap", "data-more-start": $.start || void 0, "data-more-end": $.end || void 0, children: /* @__PURE__ */ l("div", { ref: q, className: "qz-board", "data-density": r.boardDensity, tabIndex: 0, onKeyDown: ze, "aria-label": `Board of ${n.name}`, role: "group", children: E.map(({ id: T, label: V, color: ue }, pe) => /* @__PURE__ */ p(
      "section",
      {
        "aria-label": V,
        className: "qz-lane",
        "data-lane-status": T,
        style: Wc(ue),
        "data-drop-target": (F == null ? void 0 : F.lane) === T || void 0,
        onDragOver: (Q) => Ne(Q, T),
        onDragLeave: (Q) => {
          Q.relatedTarget instanceof Node && Q.currentTarget.contains(Q.relatedTarget) || _((oe) => (oe == null ? void 0 : oe.lane) === T ? null : oe);
        },
        onDrop: (Q) => {
          T !== "repair" && se(Q, T);
        },
        children: [
          /* @__PURE__ */ p("h3", { className: "qz-lane-heading", children: [
            /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
            V,
            /* @__PURE__ */ l("span", { className: "qz-count", children: w[T].length })
          ] }),
          T === "repair" && /* @__PURE__ */ l("p", { className: "qz-lane-help qz-muted", children: "Choose a column for tickets with an old status. Open a note to fix other ticket details." }),
          w[T].length === 0 && /* @__PURE__ */ l("p", { className: "qz-lane-empty", children: "No tickets" }),
          /* @__PURE__ */ l("ul", { className: "qz-cards", children: w[T].map((Q, oe) => /* @__PURE__ */ l(
            "li",
            {
              "data-ticket-path": Q.path,
              "data-drop-before": (F == null ? void 0 : F.lane) === T && F.before === Q.path || void 0,
              draggable: !he && !pt(s.index, Q),
              onDragStart: (Ee) => {
                S.current = Q, Ee.dataTransfer.setData("text/plain", Q.path), Ee.dataTransfer.effectAllowed = "move";
              },
              onDragEnd: () => {
                S.current = null, _(null);
              },
              onDrop: (Ee) => {
                T !== "repair" && se(Ee, T, Q);
              },
              children: /* @__PURE__ */ l(
                Zc,
                {
                  ticket: Q,
                  lane: pe,
                  index: oe,
                  columns: k,
                  onOpen: () => e.onOpenNote({ workspaceId: i, path: Q.path }),
                  disabled: he || !!pt(s.index, Q),
                  maintenance: s.index.maintenance ?? [],
                  canReorder: b[`${i}:${T}`] !== "title",
                  fields: r.boardFields,
                  folder: n.name,
                  folderAppearance: r.folderAppearance[String(i)],
                  onMove: (Ee, $e) => ae(Q, Ee, $e),
                  onDemote: () => A(Q),
                  count: w[T].length
                }
              )
            },
            Q.path
          )) })
        ]
      },
      T
    )) }) })
  ] });
}
function Kc(e) {
  const t = e.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return t ? `tickets/${t}.md` : "";
}
function Jc(e) {
  const [t, n] = N(""), [a, r] = N(!1), [i, o] = N(""), [s, c] = N(""), [d, h] = N(""), u = (e.columns.find((F) => F.id === d) ?? e.columns[0]).id, [g, m] = N(null), [f, k] = N(null), [b, y] = N(!1), w = H(0), x = H(!0);
  ne(() => (x.current = !0, () => {
    x.current = !1, w.current++;
  }), []);
  const z = Ea(e.onChanged);
  ne(() => (e.onBusy(z.pending), () => e.onBusy(!1)), [z.pending, e.onBusy]);
  const C = e.disabled || z.pending || b, v = e.maintenance.includes(u);
  ne(() => {
    var F, _;
    (((F = z.failure) == null ? void 0 : F.code) === "rank_exhausted" || ((_ = z.failure) == null ? void 0 : _.code) === "maintenance_pending") && e.onMaintenanceNeeded(u);
  }, [z.failure, e.onMaintenanceNeeded, u]);
  const R = () => {
    w.current++, y(!1), n(""), r(!1), o(""), c(""), m(null), k(null), e.onClose();
  }, M = t.trim().endsWith(".md") ? t.trim() : `${t.trim()}.md`, E = async () => {
    const F = ++w.current;
    y(!0), k(null), m(null);
    try {
      const _ = await Oe(aa(e.api, e.workspace.id, M));
      x.current && F === w.current && m(_);
    } catch (_) {
      x.current && F === w.current && k(Ae(_));
    } finally {
      x.current && F === w.current && y(!1);
    }
  }, q = async () => {
    await z.run(() => e.mode === "create" ? Co(e.api, e.workspace.id, { path: M, title: i.trim(), body: s, status: u }) : No(e.api, e.workspace.id, g, u)) && x.current && (n(""), r(!1), o(""), c(""), m(null), e.onClose());
  }, S = e.mode === "create", $ = S ? "New ticket" : "Use existing note", P = !C && !v && !!t.trim() && (S ? !!i.trim() : !!g), D = S ? i.trim() ? t.trim() ? "" : "Enter a note path" : "Enter a title" : t.trim() ? g ? "" : "Preview the note first" : "Enter the note’s path";
  return /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-ticket-form", "aria-label": $, children: [
    /* @__PURE__ */ l("h3", { children: $ }),
    /* @__PURE__ */ p("form", { className: "qz-stack", onSubmit: (F) => {
      F.preventDefault(), P && q();
    }, children: [
      S && /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Title",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: e.firstField,
            placeholder: "Fix login",
            value: i,
            disabled: z.pending,
            onChange: (F) => {
              o(F.target.value), a || n(Kc(F.target.value));
            }
          }
        )
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Note path in ",
        e.workspace.name,
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: S ? void 0 : e.firstField,
            placeholder: "tickets/fix-login.md",
            value: t,
            disabled: z.pending,
            onChange: (F) => {
              w.current++, y(!1), n(F.target.value), r(!!F.target.value), m(null);
            }
          }
        ),
        S && !a && !!t && /* @__PURE__ */ l("span", { className: "qz-muted qz-field-hint", children: "Suggested from the title. Edit it to choose another location." })
      ] }),
      S ? /* @__PURE__ */ p("label", { className: "qz-field", children: [
        /* @__PURE__ */ p("span", { children: [
          "Description ",
          /* @__PURE__ */ l("span", { className: "qz-muted", children: "· Optional Markdown" })
        ] }),
        /* @__PURE__ */ l("textarea", { className: "qz-input", placeholder: "What needs to happen?", value: s, disabled: z.pending, onChange: (F) => c(F.target.value), rows: 4 })
      ] }) : /* @__PURE__ */ p(ye, { children: [
        /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: C || !t.trim(), onClick: () => void E(), children: "Preview note" }) }),
        g && /* @__PURE__ */ p(ye, { children: [
          /* @__PURE__ */ l("pre", { className: "qz-mono qz-note-preview", children: g.content }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note’s content and existing properties are preserved." })
        ] })
      ] }),
      (S || g) && /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Initial status",
        /* @__PURE__ */ l("select", { className: "qz-input", value: u, disabled: z.pending, onChange: (F) => h(F.target.value), children: e.columns.map((F) => /* @__PURE__ */ l("option", { value: F.id, children: F.label }, F.id)) })
      ] }),
      v && /* @__PURE__ */ l("span", { className: "qz-notice", children: "Resume ordering maintenance for this column before adding a ticket." }),
      /* @__PURE__ */ l(xe, { failure: f }),
      /* @__PURE__ */ l(xe, { failure: z.failure }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !P, children: S ? "Create ticket" : "Add to board" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: z.pending, onClick: R, children: "Cancel" }),
        !P && D && /* @__PURE__ */ p("span", { className: "qz-muted qz-form-hint", children: [
          D,
          " to continue."
        ] })
      ] })
    ] })
  ] });
}
function Zc(e) {
  const { ticket: t, fields: n, folderAppearance: a } = e, r = t.lane === "repair" ? "" : t.lane, i = a && (a.emoji || a.color !== "theme"), o = H(null);
  return ne(() => {
    const s = (c) => {
      const d = o.current;
      d != null && d.open && !(c.target instanceof Node && d.contains(c.target)) && (d.open = !1);
    };
    return document.addEventListener("mousedown", s), () => document.removeEventListener("mousedown", s);
  }, []), /* @__PURE__ */ p("article", { className: "qz-ticket", children: [
    /* @__PURE__ */ p("div", { className: "qz-ticket-content", children: [
      /* @__PURE__ */ p("button", { type: "button", className: "qz-note-link", "data-lane": e.lane, "data-index": e.index, "data-note-path": t.path, "aria-label": `Open note: ${t.title}`, onClick: e.onOpen, children: [
        t.title,
        /* @__PURE__ */ l(ee, { name: "external" })
      ] }),
      n.path && /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: t.path, children: t.path }),
      n.progress && t.todos.total > 0 && /* @__PURE__ */ p("div", { className: "qz-ticket-progress", children: [
        /* @__PURE__ */ l("progress", { value: t.todos.done, max: t.todos.total, "aria-label": `Checklist progress for ${t.title}` }),
        /* @__PURE__ */ p("span", { title: "Completed TODOs", children: [
          t.todos.done,
          "/",
          t.todos.total
        ] })
      ] }),
      n.badges && (i || t.diagnostics.length > 0) && /* @__PURE__ */ p("div", { className: "qz-actions qz-ticket-badges", children: [
        i && /* @__PURE__ */ l(Gi, { name: e.folder, appearance: a }),
        t.diagnostics.map((s) => /* @__PURE__ */ l("span", { className: "qz-badge", title: s.message, children: Bc(s.code, t.status) }, s.code))
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-ticket-footer", children: [
      /* @__PURE__ */ l("div", { className: "qz-ticket-status", children: /* @__PURE__ */ p(
        "select",
        {
          className: "qz-input",
          "aria-label": `Move ${t.title} to column`,
          value: r,
          disabled: e.disabled,
          title: !r && t.status ? `Status “${t.status}” has no column. Move it to one.` : "Move to column",
          onChange: (s) => e.onMove(s.target.value),
          children: [
            !r && /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose…" }),
            e.columns.map((s) => /* @__PURE__ */ l("option", { value: s.id, disabled: e.maintenance.includes(s.id), children: s.label }, s.id))
          ]
        }
      ) }),
      /* @__PURE__ */ p("details", { ref: o, className: "qz-ticket-actions", onKeyDown: (s) => {
        var c, d;
        s.key !== "Escape" || !((c = o.current) != null && c.open) || (s.stopPropagation(), o.current.open = !1, (d = o.current.querySelector("summary")) == null || d.focus());
      }, children: [
        /* @__PURE__ */ l("summary", { className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": `Actions for ${t.title}`, title: "Ticket actions", children: /* @__PURE__ */ l(ee, { name: "more" }) }),
        /* @__PURE__ */ p("div", { className: "qz-ticket-action-list", children: [
          /* @__PURE__ */ l(Ji, { path: t.path }),
          e.canReorder && /* @__PURE__ */ p(ye, { children: [
            /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} up`, disabled: e.disabled || e.index === 0 || !r, onClick: () => e.onMove(r, e.index - 1), children: [
              /* @__PURE__ */ l(ee, { name: "up" }),
              "Move up"
            ] }),
            /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} down`, disabled: e.disabled || e.index >= e.count - 1 || !r, onClick: () => e.onMove(r, e.index + 1), children: [
              /* @__PURE__ */ l(ee, { name: "down" }),
              "Move down"
            ] })
          ] }),
          /* @__PURE__ */ p("button", { type: "button", className: "qz-button qz-destructive", "data-variant": "quiet", "aria-label": `Remove ${t.title} from board`, disabled: e.disabled, onClick: e.onDemote, children: [
            /* @__PURE__ */ l(ee, { name: "minus" }),
            "Remove ticket…"
          ] })
        ] })
      ] })
    ] })
  ] });
}
const lr = 20, Gc = 40, Xc = 200;
function Yc(e) {
  var Le;
  const { api: t, preferences: n, onPreferencesChange: a, workspaceId: r, active: i = !0 } = e, o = ba(), { companions: s, failure: c } = Ui(t, i, r), { todoScope: d, todoState: h, todoFilters: u } = n, [g, m] = N(""), f = H(null), [k, b] = N(""), [y, w] = N(""), x = u.find((j) => j.name.toLocaleLowerCase() === y.trim().toLocaleLowerCase()), z = !!y.trim() && (u.length < lr || !!x), C = u.find((j) => j.name === k), v = (C == null ? void 0 : C.scope) === d && (C == null ? void 0 : C.state) === h && (C == null ? void 0 : C.search) === g ? C.name : "", R = (j) => {
    const B = u.find((ge) => ge.name === j);
    b(j), B && (a({ todoScope: B.scope, todoState: B.state }), m(B.search));
  }, M = (j) => {
    if (j.preventDefault(), !z) return;
    const B = { name: (x == null ? void 0 : x.name) ?? y.trim(), scope: d, state: h, search: g };
    a({ todoFilters: x ? u.map((ge) => ge === x ? B : ge) : [...u, B] }), b(B.name), w("");
  }, E = () => {
    a({ todoFilters: u.filter((j) => j.name !== v) }), b("");
  }, q = (Le = s == null ? void 0 : s.find((j) => j.workspace.id === r)) == null ? void 0 : Le.workspace.name, S = d === "workspace" ? r ?? void 0 : void 0, $ = i && !!(s != null && s.length) && (d === "all" || S !== void 0), { data: P, failure: D, busy: F, refresh: _, reload: I } = Wi(
    t,
    $,
    `${d}:${S ?? ""}:${h}`,
    S,
    () => bo(t, h, S),
    () => za(t, { workspaceId: S, manual: !0 }),
    (j, B) => ({ ...j, index: B })
  ), A = Ke(() => qo((P == null ? void 0 : P.groups) ?? [], g), [P, g]), O = A.reduce((j, B) => j + B.items.length, 0), K = P ? Object.entries(P.index) : [], J = K.map(([, j]) => j), te = K.map(([j]) => {
    var B;
    return (B = s == null ? void 0 : s.find((ge) => String(ge.workspace.id) === j)) == null ? void 0 : B.workspace.name;
  }), fe = Ea(I), [he, qe] = N(null), De = (j, B) => `${j.workspaceId}:${j.path}:${B.ordinal}`, Be = (j, B, ge) => {
    !i || fe.pending || D || F || pt(P == null ? void 0 : P.index[String(j.workspaceId)], j) || B.markerStart === void 0 || (qe(De(j, B)), fe.run(() => Eo(t, j, B, ge)).finally(() => qe(null)));
  };
  if (c) return /* @__PURE__ */ l(xe, { failure: c });
  if (!s) return /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
  const Te = /* @__PURE__ */ p("div", { children: [
    /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "TODOs" }),
    /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Find and complete Markdown TODOs across your connected folders." })
  ] });
  return s.length === 0 ? /* @__PURE__ */ p("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: Te }),
    /* @__PURE__ */ l(Sn, { onSettings: e.onSettings, children: "Connect a folder of Markdown files to find and complete its TODOs." })
  ] }) : /* @__PURE__ */ p("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      Te,
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => o(Bi), children: [
        /* @__PURE__ */ l(ee, { name: "external" }),
        "Open Kiro Notes"
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-todo-filters qz-panel-surface", children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Search",
        /* @__PURE__ */ p("span", { className: "qz-search", children: [
          /* @__PURE__ */ l(ee, { name: "search" }),
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input",
              ref: f,
              type: "search",
              placeholder: "Search TODOs or notes…",
              value: g,
              maxLength: Xc,
              onChange: (j) => m(j.target.value)
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Folder scope",
        /* @__PURE__ */ p("select", { className: "qz-input", value: d, onChange: (j) => a({ todoScope: j.target.value === "workspace" ? "workspace" : "all" }), children: [
          /* @__PURE__ */ l("option", { value: "all", children: "All folders" }),
          /* @__PURE__ */ l("option", { value: "workspace", children: q ? `Current folder (${q})` : "Current folder" })
        ] })
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Show",
        /* @__PURE__ */ p("select", { className: "qz-input", value: h, onChange: (j) => a({ todoState: j.target.value }), children: [
          /* @__PURE__ */ l("option", { value: "open", children: "Open" }),
          /* @__PURE__ */ l("option", { value: "done", children: "Completed" }),
          /* @__PURE__ */ l("option", { value: "all", children: "All" })
        ] })
      ] }),
      /* @__PURE__ */ p("details", { className: "qz-todo-saved-filters", children: [
        /* @__PURE__ */ l("summary", { className: "qz-button", "data-variant": "quiet", children: "Saved filters" }),
        /* @__PURE__ */ p("div", { className: "qz-todo-saved-controls", children: [
          u.length > 0 && /* @__PURE__ */ p("div", { className: "qz-todo-saved-row", children: [
            /* @__PURE__ */ p("label", { className: "qz-field", children: [
              "Saved filter",
              /* @__PURE__ */ p("select", { className: "qz-input", value: v, onChange: (j) => R(j.target.value), children: [
                /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose a filter" }),
                u.map((j) => /* @__PURE__ */ l("option", { value: j.name, children: j.name }, j.name))
              ] })
            ] }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: !v, onClick: E, children: "Remove saved filter" })
          ] }),
          /* @__PURE__ */ p("form", { className: "qz-todo-saved-row", onSubmit: M, children: [
            /* @__PURE__ */ p("label", { className: "qz-field", children: [
              "Filter name",
              /* @__PURE__ */ l("input", { className: "qz-input", value: y, maxLength: Gc, onChange: (j) => w(j.target.value) })
            ] }),
            /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: !z, children: x ? "Update saved filter" : "Save current filter" }),
            u.length >= lr && !x && /* @__PURE__ */ l("p", { className: "qz-muted", children: "Remove a saved filter to add another." })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-board-meta", children: [
      P && /* @__PURE__ */ p("span", { className: "qz-result-count", role: "status", children: [
        O,
        " ",
        O === 1 ? "item" : "items",
        " in ",
        A.length,
        " ",
        A.length === 1 ? "note" : "notes"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(Hi, { statuses: J }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => void _(), disabled: F || fe.pending, children: [
          /* @__PURE__ */ l(ee, { name: "refresh" }),
          "Refresh"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(Ki, { statuses: J, names: te, onSettings: e.onSettings }),
    /* @__PURE__ */ l(xe, { failure: D }),
    /* @__PURE__ */ l(xe, { failure: fe.failure }),
    (P == null ? void 0 : P.truncated) && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: "Only the first items are listed. Narrow the list by folder or completion status." }),
    !P && !D && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading TODOs…" }),
    P && A.length === 0 && /* @__PURE__ */ p("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ee, { name: g.trim() ? "search" : "checklist" }) }),
      /* @__PURE__ */ l("h3", { children: g.trim() ? "No matching TODOs" : "No TODOs to show" }),
      /* @__PURE__ */ l("p", { children: g.trim() ? "Try a different search or clear the filter." : "Choose a different folder or completion status to see more." }),
      g.trim() && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => {
        var j;
        m(""), (j = f.current) == null || j.focus();
      }, children: "Clear search" })
    ] }),
    /* @__PURE__ */ l("div", { className: "qz-stack", children: A.map((j) => /* @__PURE__ */ p("section", { "aria-label": j.title, className: "qz-todo-note qz-panel-surface", children: [
      /* @__PURE__ */ p("header", { className: "qz-todo-header", children: [
        /* @__PURE__ */ l("span", { className: "qz-note-icon", children: /* @__PURE__ */ l(ee, { name: "note" }) }),
        /* @__PURE__ */ p("div", { className: "qz-todo-identity", children: [
          /* @__PURE__ */ p("h3", { children: [
            j.title,
            j.ticket && j.status && /* @__PURE__ */ p("span", { className: "qz-status-pill", "data-lane-status": j.status, children: [
              /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
              j.statusLabel ?? j.status
            ] })
          ] }),
          /* @__PURE__ */ p("p", { className: "qz-todo-meta", children: [
            /* @__PURE__ */ l(Gi, { name: j.workspace, appearance: n.folderAppearance[String(j.workspaceId)] }),
            /* @__PURE__ */ l("span", { "aria-hidden": "true", children: "/" }),
            /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: j.path, children: j.path })
          ] })
        ] }),
        /* @__PURE__ */ l(Ji, { path: j.path, compact: !0 })
      ] }),
      /* @__PURE__ */ l("ul", { className: "qz-todo-list", children: j.items.map((B) => /* @__PURE__ */ p("li", { className: "qz-todo-row", "data-checked": B.checked, style: { paddingInlineStart: `${Math.min(B.depth, 4) * 0.8}rem` }, children: [
        /* @__PURE__ */ p("label", { className: "qz-todo-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              "aria-label": `Complete ${On(B.text)}`,
              checked: B.checked,
              disabled: he === De(j, B) || !!D || !!pt(P == null ? void 0 : P.index[String(j.workspaceId)], j) || B.markerStart === void 0,
              "aria-busy": he === De(j, B) || void 0,
              onChange: (ge) => Be(j, B, ge.target.checked)
            }
          ),
          /* @__PURE__ */ p("span", { children: [
            On(B.text),
            B.heading && /* @__PURE__ */ p("span", { className: "qz-todo-heading", children: [
              " · ",
              B.heading
            ] })
          ] })
        ] }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            title: `Open note · ${j.path}:${B.line}:${B.column}${B.heading ? ` · ${B.heading}` : ""}`,
            "aria-label": `Open note: ${On(B.text)}`,
            onClick: () => e.onOpenNote({ workspaceId: j.workspaceId, path: j.path }),
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            children: /* @__PURE__ */ l(ee, { name: "external" })
          }
        )
      ] }, B.ordinal)) })
    ] }, `${j.workspaceId}:${j.path}`)) })
  ] });
}
function cr(e) {
  let t = "";
  for (let n = 0; n < e.length; n++) {
    const a = e[n], r = a.toLowerCase();
    t += r.length === 1 ? r : a;
  }
  return t;
}
const dr = /^[\p{L}\p{N}_]$/u;
function Vc(e, t) {
  if (t <= 0) return "";
  const n = e.charCodeAt(t - 1);
  if (n >= 56320 && n <= 57343 && t >= 2) {
    const a = e.charCodeAt(t - 2);
    if (a >= 55296 && a <= 56319) return e.slice(t - 2, t);
  }
  return e[t - 1];
}
function Qc(e, t) {
  if (t >= e.length) return "";
  const n = e.codePointAt(t);
  return String.fromCodePoint(n);
}
function ed(e, t, n) {
  const a = Vc(e, t), r = Qc(e, n);
  return !(a && dr.test(a)) && !(r && dr.test(r));
}
function da(e, t, n) {
  if (t === "") return [];
  const a = n.matchCase ? e : cr(e), r = n.matchCase ? t : cr(t), i = [];
  let o = 0;
  for (; o <= a.length - r.length; ) {
    const s = a.indexOf(r, o);
    if (s < 0) break;
    const c = s + r.length;
    if (n.wholeWord && !ed(e, s, c)) {
      o = s + 1;
      continue;
    }
    i.push({ start: s, end: c }), o = c;
  }
  return i;
}
function td(e, t, n) {
  return e.slice(0, t.start) + n + e.slice(t.end);
}
function nd(e, t, n, a) {
  const r = da(e, t, a);
  if (r.length === 0) return { text: e, count: 0 };
  let i = "", o = 0;
  for (const s of r)
    i += e.slice(o, s.start) + n, o = s.end;
  return { text: i + e.slice(o), count: r.length };
}
function ad(e) {
  const t = { folders: /* @__PURE__ */ new Map(), notes: [] };
  for (const n of e) {
    let a = t;
    for (const r of n.path.split("/").slice(0, -1)) {
      let i = a.folders.get(r);
      i || (i = { folders: /* @__PURE__ */ new Map(), notes: [] }, a.folders.set(r, i)), a = i;
    }
    a.notes.push(n);
  }
  return t;
}
function ua(e) {
  const t = e.content.startsWith("\uFEFF") ? "\uFEFF" : "", n = e.content.slice(t.length), a = n.replace(/\r\n/g, ""), r = a.length !== n.length, i = a.includes("\r") || r && a.includes(`
`) ? "mixed" : r ? `\r
` : `
`;
  return { source: e, text: n.replace(/\r\n?/g, `
`), bom: t, lineEnding: i };
}
function Xi(e) {
  return e.lineEnding === "mixed" ? e.source.content : e.bom + (e.lineEnding === `\r
` ? e.text.replace(/\n/g, `\r
`) : e.text);
}
function Yi(e, t, n) {
  const a = e.split(`
`);
  if (!Number.isInteger(t) || !Number.isInteger(n) || t < 0 || n <= t || n > a.length) return null;
  let r = 0;
  for (let o = 0; o < t; o++) r += a[o].length + 1;
  let i = r + a[t].length;
  for (let o = t + 1; o < n; o++) i += 1 + a[o].length;
  return { from: r, to: i };
}
function rd(e, t, n) {
  const a = Yi(e, t, t + 1);
  if (!a) return e;
  const r = /^([ \t]*- \[)( |x)(\] )/.exec(e.slice(a.from, a.to));
  if (!r) return e;
  const i = a.from + r[1].length;
  return e.slice(0, i) + (n ? "x" : " ") + e.slice(i + 1);
}
function Vi(e) {
  const t = Xi(e);
  return t === e.source.content ? null : t;
}
function id(e) {
  return !!e && (!!e.conflict || Vi(e) !== null);
}
function sd(e, t, n) {
  const a = Yi(e, t, n);
  return a ? { start: t, end: n, ...a, original: e } : null;
}
function od(e, t) {
  return t.slice(e.from, t.length - (e.original.length - e.to));
}
function ld(e, t) {
  return e.original.slice(0, e.from) + t + e.original.slice(e.to);
}
function cd(e, t, n) {
  return !t && !n ? e : e.filter((a) => (!n || (a.tags ?? []).includes(n)) && (!t || a.title.toLowerCase().includes(t) || a.path.toLowerCase().includes(t)));
}
function dd(e) {
  const t = /* @__PURE__ */ new Map();
  for (const n of e) for (const a of n.tags ?? []) t.set(a, (t.get(a) ?? 0) + 1);
  return t;
}
function ud(e) {
  return [...e].sort((t, n) => n[1] - t[1] || (t[0] < n[0] ? -1 : t[0] > n[0] ? 1 : 0)).map(([t]) => t);
}
function Qi(e, t) {
  let n = 0;
  for (let a = 0; a < t; a++) {
    const r = e.indexOf(`
`, n);
    if (r < 0) return n;
    n = r + 1;
  }
  return n;
}
function hd(e, t) {
  let n = -1, a = -1;
  e.forEach((i, o) => {
    i.start === void 0 || i.end === void 0 || (a = o, n < 0 && i.start > t && (n = o));
  });
  const r = e.findIndex((i) => i.start !== void 0 && i.end !== void 0 && i.start <= t && t < i.end);
  return r >= 0 ? r : n >= 0 ? n : a;
}
const pd = {
  quartizo: "You, in Quartizo",
  restore: "Restored",
  agent: "Notes agent",
  "during-agent": "Changed while the Notes agent was working",
  disk: "Changed on disk",
  baseline: "Earliest kept version"
};
function fd(e) {
  return pd[e] ?? e;
}
const gd = 1024 * 1024;
function md(e, t) {
  if (!t) return "Moved.";
  const a = [`Updated links in ${((r) => `${r} ${r === 1 ? "note" : "notes"}`)(e.updated.length)}`];
  if (e.skipped.length) {
    const r = e.skipped.every((i) => i.reason === "changed");
    a.push(`${e.skipped.length} skipped (${r ? "changed on disk" : "changed on disk or unreadable"})`);
  }
  return e.failed.length && a.push(`${e.failed.length} failed`), `Moved. ${a.join(", ")}.`;
}
const bd = [
  "boxSizing",
  "width",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderStyle",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "fontStretch",
  "fontSize",
  "fontSizeAdjust",
  "lineHeight",
  "fontFamily",
  "textAlign",
  "textTransform",
  "textIndent",
  "letterSpacing",
  "wordSpacing",
  "tabSize",
  "direction"
];
function an(e, t) {
  const n = e.ownerDocument, a = n.createElement("div"), r = getComputedStyle(e), i = a.style, o = r;
  for (const h of bd) i[h] = o[h];
  Object.assign(a.style, {
    position: "absolute",
    visibility: "hidden",
    top: "0",
    left: "-9999px",
    overflow: "hidden",
    whiteSpace: "pre-wrap",
    overflowWrap: "break-word",
    wordWrap: "break-word",
    height: "auto"
  }), e.clientWidth && (a.style.width = `${e.clientWidth + parseFloat(r.borderLeftWidth) + parseFloat(r.borderRightWidth)}px`), a.textContent = e.value.slice(0, t);
  const s = n.createElement("span");
  s.textContent = e.value.slice(t, t + 1) || ".", a.appendChild(s), n.body.appendChild(a);
  const c = parseFloat(r.lineHeight), d = {
    top: s.offsetTop,
    left: s.offsetLeft,
    height: Number.isFinite(c) ? c : s.offsetHeight
  };
  return a.remove(), d;
}
function vd(e, t) {
  const n = e.getBoundingClientRect(), a = an(e, t), r = n.top + a.top - e.scrollTop;
  return { top: r, left: n.left + a.left - e.scrollLeft, bottom: r + a.height };
}
function es(e, t, n = "third") {
  const { top: a, height: r } = an(e, t), i = e.scrollTop, o = i + e.clientHeight;
  if (n === "top") {
    e.scrollTop = Math.max(0, a - parseFloat(getComputedStyle(e).paddingTop || "0"));
    return;
  }
  a >= i && a + r <= o || (e.scrollTop = Math.max(0, a - e.clientHeight / 3));
}
function zd(e) {
  if (e.scrollTop <= 0) return 0;
  const t = e.value;
  let n = 0, a = t.split(`
`).length - 1;
  const r = parseFloat(getComputedStyle(e).paddingTop || "0");
  for (; n < a; ) {
    const i = n + a >> 1;
    an(e, Qi(t, i)).top - r < e.scrollTop ? n = i + 1 : a = i;
  }
  return n;
}
function kd(e, t) {
  const n = Qi(e.value, t);
  e.setSelectionRange(n, n), es(e, n, "top");
}
function jn(e, t, n, a, r) {
  const i = e.ownerDocument;
  i.activeElement !== e && e.focus({ preventScroll: !0 }), e.setSelectionRange(t, n);
  const o = e.value;
  let s = !1;
  try {
    s = a !== "" && typeof i.execCommand == "function" && i.execCommand("insertText", !1, a);
  } catch {
    s = !1;
  }
  (!s || e.value === o) && (e.setRangeText(a, t, n, "end"), e.dispatchEvent(new Event("input", { bubbles: !0 })));
  const c = r ?? t + a.length;
  e.setSelectionRange(c, c);
}
function qd(e, t) {
  if (!e.length) return -1;
  const n = e.findIndex((a) => a.start >= t);
  return n < 0 ? 0 : n;
}
function yd(e) {
  const t = e.getBoundingClientRect();
  let n = Math.max(t.top, 0), a = Math.min(t.bottom, window.innerHeight);
  for (let r = e.parentElement; r; r = r.parentElement) {
    const { overflowY: i } = getComputedStyle(r);
    if (i === "auto" || i === "scroll" || i === "hidden") {
      const o = r.getBoundingClientRect();
      n = Math.max(n, o.top), a = Math.min(a, o.bottom);
    }
  }
  return { top: n, bottom: a };
}
function wd({ text: e, textarea: t, canReplace: n, initialQuery: a = "", focusToken: r, onReplace: i, onClose: o }) {
  const [s, c] = N(a), [d, h] = N(""), [u, g] = N(!1), [m, f] = N(!1), [k, b] = N(-1), [y, w] = N(""), [x, z] = N(null), C = H(null), v = H(null), R = H(!1), M = Ke(() => ({ matchCase: u, wholeWord: m }), [u, m]), E = Ke(() => da(e, s, M), [M, s, e]), q = E.length ? Math.min(Math.max(k, 0), E.length - 1) : -1;
  ne(() => {
    var A, O;
    (A = v.current) == null || A.focus(), (O = v.current) == null || O.select();
  }, [r]), ne(() => {
    var A, O;
    R.current = !0, b(qd(da(((A = t.current) == null ? void 0 : A.value) ?? "", s, M), ((O = t.current) == null ? void 0 : O.selectionStart) ?? 0)), w("");
  }, [M, s, t]);
  const S = Fe(() => {
    const A = t.current, O = C.current;
    if (!A || !O || O.end > A.value.length) {
      z(null);
      return;
    }
    const K = A.getBoundingClientRect(), J = an(A, O.start), te = an(A, O.end), fe = K.top + J.top - A.scrollTop, he = te.top === J.top ? te.left : A.clientWidth, qe = K.left + J.left - A.scrollLeft, De = yd(A);
    if (fe < De.top || fe + J.height > De.bottom) {
      z(null);
      return;
    }
    z({ top: fe, left: qe, width: Math.max(2, he - J.left), height: J.height });
  }, [t]), $ = (A) => {
    const O = E[A], K = t.current;
    !O || !K || (K.setSelectionRange(O.start, O.end), es(K, O.start), C.current = { start: O.start, end: O.end }, S());
  };
  ne(() => {
    const A = t.current;
    if (!A) return;
    const O = () => S();
    A.addEventListener("scroll", O), window.addEventListener("resize", O), window.addEventListener("scroll", O, !0);
    const K = typeof ResizeObserver > "u" ? null : new ResizeObserver(O);
    K == null || K.observe(A);
    const J = A.closest(".qz-note-editor");
    return J && (K == null || K.observe(J)), () => {
      K == null || K.disconnect(), A.removeEventListener("scroll", O), window.removeEventListener("resize", O), window.removeEventListener("scroll", O, !0);
    };
  }, [S, t]), Lt(() => {
    const A = C.current;
    A && !E.some((O) => O.start === A.start && O.end === A.end) ? (C.current = null, z(null)) : A && S();
  }, [E, S]), ne(() => {
    !R.current || q < 0 || (R.current = !1, $(q));
  }, [q, E]);
  const P = (A) => {
    if (!E.length) return;
    const O = (q + A + E.length) % E.length;
    if (O === q) {
      $(q);
      return;
    }
    R.current = !0, b(O);
  }, D = () => {
    const A = E[q];
    if (!n || !A) return;
    const O = td(e, A, d);
    if (O === e) {
      P(1);
      return;
    }
    R.current = !0, i(O), w("Replaced 1.");
  }, F = () => {
    if (!n || !E.length) return;
    const A = nd(e, s, d, M);
    i(A.text), w(`Replaced ${A.count}.`);
  }, _ = () => {
    var A;
    o(), (A = t.current) == null || A.focus();
  }, I = s ? E.length ? `${q + 1} of ${E.length}` : "No matches" : "";
  return /* @__PURE__ */ p("div", { className: "qz-find-bar", role: "search", "aria-label": "Find in note", onKeyDown: (A) => {
    A.key === "Escape" && (A.preventDefault(), A.stopPropagation(), _());
  }, children: [
    /* @__PURE__ */ p("label", { className: "qz-field qz-find-field", children: [
      "Find",
      /* @__PURE__ */ l(
        "input",
        {
          ref: v,
          type: "text",
          className: "qz-input",
          value: s,
          spellCheck: !1,
          onChange: (A) => c(A.target.value),
          onKeyDown: (A) => {
            A.key === "Enter" && (A.preventDefault(), P(A.shiftKey ? -1 : 1));
          }
        }
      )
    ] }),
    /* @__PURE__ */ l("span", { className: "qz-muted qz-find-count", role: "status", "aria-live": "polite", children: y || I }),
    /* @__PURE__ */ p("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Previous match",
          title: "Previous match (Shift+Enter)",
          disabled: !E.length,
          onClick: () => P(-1),
          children: /* @__PURE__ */ l(ee, { name: "up" })
        }
      ),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Next match",
          title: "Next match (Enter)",
          disabled: !E.length,
          onClick: () => P(1),
          children: /* @__PURE__ */ l(ee, { name: "down" })
        }
      )
    ] }),
    n && /* @__PURE__ */ p("label", { className: "qz-field qz-find-field", children: [
      "Replace with",
      /* @__PURE__ */ l(
        "input",
        {
          type: "text",
          className: "qz-input",
          value: d,
          spellCheck: !1,
          onChange: (A) => h(A.target.value),
          onKeyDown: (A) => {
            A.key === "Enter" && (A.preventDefault(), D());
          }
        }
      )
    ] }),
    n && /* @__PURE__ */ p("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: q < 0, onClick: D, children: "Replace" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !E.length, onClick: F, children: "Replace all" })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-actions qz-find-options", children: [
      /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: u, onChange: (A) => g(A.target.checked) }),
        "Match case"
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: m, onChange: (A) => f(A.target.checked) }),
        "Whole word"
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Close find",
          title: "Close (Esc)",
          onClick: _,
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      )
    ] }),
    !n && /* @__PURE__ */ l("p", { className: "qz-muted qz-find-note", children: "This note is read-only, so Replace is off." }),
    x && /* @__PURE__ */ l("span", { className: "qz-find-mark", "aria-hidden": "true", style: x })
  ] });
}
const ur = 50, xd = 2 * 1024 * 1024;
function _d(e, t) {
  const n = e.filter((i) => i.source !== "baseline"), a = n.map((i) => ({
    key: String(i.id),
    hash: i.hash,
    seenAt: i.seenAt,
    source: i.source,
    summary: i.summary,
    created: i.prevHash === null,
    deleted: i.hash === null,
    hasContent: i.hash === null ? null : i.hasContent,
    size: i.size
  })), r = n[n.length - 1];
  return t && (r != null && r.prevHash) && a.push({
    key: `before-${r.id}`,
    hash: r.prevHash,
    seenAt: null,
    source: "baseline",
    summary: null,
    created: !1,
    deleted: !1,
    hasContent: null,
    size: null
  }), a;
}
function hr(e) {
  return e.hash === null || e.hasContent !== !1 ? null : e.size !== null && e.size > gd ? "Too large to keep" : "Content not kept";
}
function Cd(e) {
  const t = Ae(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function Nd({ api: e, workspaceId: t, path: n, currentContent: a, currentHash: r, hasDraft: i, writeProblem: o, onRestored: s, onConflict: c, onClose: d }) {
  const [h, u] = N(null), [g, m] = N(!1), [f, k] = N(!0), [b, y] = N(null), [w, x] = N(!1), [z, C] = N(null), [v, R] = N(null), [M, E] = N(!1), [q, S] = N(null), [$, P] = N(!1), D = H(null);
  ne(() => {
    var J;
    (J = D.current) == null || J.focus();
  }, []), ne(() => {
    let J = !1;
    return y(null), Oe(La(e, t, n, { limit: ur })).then((te) => {
      J || (u(te.versions), m(te.hasMore), k(te.enabled));
    }, (te) => {
      J || y(Ae(te));
    }), () => {
      J = !0;
    };
  }, [e, r, n, t]);
  const F = _d(h ?? [], !g), _ = F.find((J) => J.key === z) ?? null;
  ne(() => {
    if (!_) {
      R(null);
      return;
    }
    if (_.hash === null) {
      R({ state: "deleted" });
      return;
    }
    const J = hr(_);
    if (J) {
      R({ state: "unavailable", message: `${J}.` });
      return;
    }
    let te = !1;
    return R({ state: "loading" }), Oe(qi(e, t, n, _.hash)).then((fe) => {
      te || R(fe.content.length > xd ? { state: "unavailable", message: "This version is too large to compare here." } : { state: "ready", content: fe.content });
    }, (fe) => {
      te || R({ state: "unavailable", message: Cd(fe) });
    }), () => {
      te = !0;
    };
  }, [e, _ == null ? void 0 : _.key, _ == null ? void 0 : _.hash, n, t]);
  const I = async () => {
    const J = h == null ? void 0 : h[h.length - 1];
    if (!(!J || w)) {
      x(!0);
      try {
        const te = await Oe(La(e, t, n, { limit: ur, before: J.id }));
        u((fe) => [...fe ?? [], ...te.versions]), m(te.hasMore);
      } catch (te) {
        y(Ae(te));
      } finally {
        x(!1);
      }
    }
  }, A = async () => {
    if (!(!_ || M)) {
      P(!1), E(!0), S(null);
      try {
        await Oe(qa(e, t, n, _.hash, r)), s(_.hash === null);
      } catch (J) {
        const te = Ae(J);
        te.code === "conflict" ? c() : S(te);
      } finally {
        E(!1);
      }
    }
  }, O = !!_ && _.hash === r, K = i ? "Save or discard your changes first." : o || (O ? "This is the current version." : (v == null ? void 0 : v.state) === "unavailable" ? "This version’s content was not kept, so it can’t be restored." : (v == null ? void 0 : v.state) === "loading" ? "Loading this version…" : null);
  return /* @__PURE__ */ p("aside", { className: "qz-note-history qz-panel-surface", "aria-labelledby": "qz-note-history-title", children: [
    /* @__PURE__ */ p("div", { className: "qz-note-history-heading", children: [
      /* @__PURE__ */ l("h3", { id: "qz-note-history-title", ref: D, tabIndex: -1, children: "History" }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Close history",
          title: "Close history",
          onClick: d,
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      )
    ] }),
    /* @__PURE__ */ l(xe, { failure: b }),
    !f && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "Note history is off for this folder. Turn on Keep note history in Settings to keep versions." }),
    h === null && !b && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading versions…" }),
    h !== null && F.length === 0 && f && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No versions kept yet. Quartizo keeps one each time this note changes." }),
    F.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-version-list", "aria-label": "Versions", children: F.map((J) => {
      const te = J.seenAt === null ? "Before the changes below" : new Date(J.seenAt).toLocaleString(), fe = hr(J), he = fd(J.source);
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-version",
          "aria-pressed": J.key === z,
          "aria-label": `${he}, ${te}${J.hash === r ? ", current version" : ""}`,
          onClick: () => {
            C(J.key === z ? null : J.key), S(null), P(!1);
          },
          children: [
            /* @__PURE__ */ p("span", { className: "qz-version-head", children: [
              /* @__PURE__ */ l("span", { className: "qz-version-source", children: he }),
              J.hash === r && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Current" }),
              J.created && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Created" }),
              J.deleted && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Deleted" })
            ] }),
            /* @__PURE__ */ l("span", { className: "qz-muted qz-version-time", children: te }),
            J.summary && /* @__PURE__ */ l("span", { className: "qz-version-summary", children: J.summary }),
            fe && /* @__PURE__ */ l("span", { className: "qz-muted qz-version-summary", children: fe })
          ]
        }
      ) }, J.key);
    }) }),
    g && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: w, onClick: () => void I(), children: w ? "Loading…" : "Show older versions" }),
    _ && /* @__PURE__ */ p("section", { className: "qz-stack qz-version-detail", "aria-label": "Selected version", children: [
      (v == null ? void 0 : v.state) === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading version…" }),
      (v == null ? void 0 : v.state) === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-muted", children: v.message }),
      (v == null ? void 0 : v.state) === "deleted" && /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note was deleted in this version. Restoring it deletes the note." }),
      (v == null ? void 0 : v.state) === "ready" && /* @__PURE__ */ p(ye, { children: [
        /* @__PURE__ */ l("p", { className: "qz-muted qz-version-caption", children: "What restoring changes: − lines are in the current note, + lines in this version." }),
        /* @__PURE__ */ l(Li, { oldText: a, newText: v.content, label: `Restoring ${n}`, height: 320 })
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "primary",
          disabled: !!K || M,
          "aria-describedby": K ? "qz-restore-blocked" : void 0,
          onClick: () => {
            _.hash === null ? P(!0) : A();
          },
          children: M ? "Restoring…" : "Restore this version"
        }
      ) }),
      K && /* @__PURE__ */ l("p", { id: "qz-restore-blocked", className: "qz-muted qz-note-message", children: K }),
      $ && /* @__PURE__ */ p(it, { label: "Delete note", onCancel: () => P(!1), children: [
        /* @__PURE__ */ p("p", { children: [
          "Restoring this version deletes ",
          /* @__PURE__ */ l("code", { className: "qz-mono", children: n }),
          ". Delete it?"
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void A(), children: "Delete note" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => P(!1), children: "Keep note" })
        ] })
      ] }),
      /* @__PURE__ */ l(xe, { failure: q })
    ] })
  ] });
}
/*! markdown-it 15.0.3 https://github.com/markdown-it/markdown-it @license MIT */
var pr = Object.defineProperty, Dn = (e, t) => {
  let n = {};
  for (var a in e) pr(n, a, {
    get: e[a],
    enumerable: !0
  });
  return pr(n, Symbol.toStringTag, { value: "Module" }), n;
}, fr = {};
function Ed(e) {
  let t = fr[e];
  if (t) return t;
  t = fr[e] = [];
  for (let n = 0; n < 128; n++) {
    let a = String.fromCharCode(n);
    t.push(a);
  }
  for (let n = 0; n < e.length; n++) {
    let a = e.charCodeAt(n);
    t[a] = "%" + ("0" + a.toString(16).toUpperCase()).slice(-2);
  }
  return t;
}
function Ht(e, t) {
  typeof t != "string" && (t = Ht.defaultChars);
  let n = Ed(t);
  return e.replace(/(%[a-f0-9]{2})+/gi, function(a) {
    let r = "";
    for (let i = 0, o = a.length; i < o; i += 3) {
      let s = parseInt(a.slice(i + 1, i + 3), 16);
      if (s < 128) r += n[s];
      else {
        if ((s & 224) == 192 && i + 3 < o) {
          let c = parseInt(a.slice(i + 4, i + 6), 16);
          if ((c & 192) == 128) {
            let d = s << 6 & 1984 | c & 63;
            r += d < 128 ? "��" : String.fromCharCode(d), i += 3;
            continue;
          }
        }
        if ((s & 240) == 224 && i + 6 < o) {
          let c = parseInt(a.slice(i + 4, i + 6), 16), d = parseInt(a.slice(i + 7, i + 9), 16);
          if ((c & 192) == 128 && (d & 192) == 128) {
            let h = s << 12 & 61440 | c << 6 & 4032 | d & 63;
            r += h < 2048 || h >= 55296 && h <= 57343 ? "���" : String.fromCharCode(h), i += 6;
            continue;
          }
        }
        if ((s & 248) == 240 && i + 9 < o) {
          let c = parseInt(a.slice(i + 4, i + 6), 16), d = parseInt(a.slice(i + 7, i + 9), 16), h = parseInt(a.slice(i + 10, i + 12), 16);
          if ((c & 192) == 128 && (d & 192) == 128 && (h & 192) == 128) {
            let u = s << 18 & 1835008 | c << 12 & 258048 | d << 6 & 4032 | h & 63;
            u < 65536 || u > 1114111 ? r += "����" : (u -= 65536, r += String.fromCharCode(55296 + (u >> 10), 56320 + (u & 1023))), i += 9;
            continue;
          }
        }
        r += "�";
      }
    }
    return r;
  });
}
Ht.defaultChars = ";/?:@&=+$,#", Ht.componentChars = "";
var gr = {};
function Rd(e) {
  let t = gr[e];
  if (t) return t;
  t = gr[e] = [];
  for (let n = 0; n < 128; n++) {
    let a = String.fromCharCode(n);
    /^[0-9a-z]$/i.test(a) ? t.push(a) : t.push("%" + ("0" + n.toString(16).toUpperCase()).slice(-2));
  }
  for (let n = 0; n < e.length; n++) t[e.charCodeAt(n)] = e[n];
  return t;
}
function ft(e, t, n) {
  typeof t != "string" && (n = t, t = ft.defaultChars), n === void 0 && (n = !0);
  let a = Rd(t), r = "";
  for (let i = 0, o = e.length; i < o; i++) {
    let s = e.charCodeAt(i);
    if (n && s === 37 && i + 2 < o && /^[0-9a-f]{2}$/i.test(e.slice(i + 1, i + 3))) r += e.slice(i, i + 3), i += 2;
    else if (s < 128) r += a[s];
    else if (s >= 55296 && s <= 57343) {
      if (s >= 55296 && s <= 56319 && i + 1 < o) {
        let c = e.charCodeAt(i + 1);
        if (c >= 56320 && c <= 57343) {
          r += encodeURIComponent(e[i] + e[i + 1]), i++;
          continue;
        }
      }
      r += "%EF%BF%BD";
    } else r += encodeURIComponent(e[i]);
  }
  return r;
}
ft.defaultChars = ";/?:@&=+$,-_.!~*'()#", ft.componentChars = "-_.!~*'()";
function ha(e) {
  let t = "";
  return t += e.protocol || "", t += e.slashes ? "//" : "", t += e.auth ? e.auth + "@" : "", e.hostname && e.hostname.indexOf(":") !== -1 ? t += "[" + e.hostname + "]" : t += e.hostname || "", t += e.port ? ":" + e.port : "", t += e.pathname || "", t += e.search || "", t += e.hash || "", t;
}
function xn() {
  this.protocol = null, this.slashes = null, this.auth = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.pathname = null;
}
var Ad = /^([a-z0-9.+-]+:)/i, Sd = /:[0-9]*$/, Dd = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/, mr = [
  "%",
  "/",
  "?",
  ";",
  "#",
  "'",
  "{",
  "}",
  "|",
  "\\",
  "^",
  "`",
  "<",
  ">",
  '"',
  "`",
  " ",
  "\r",
  `
`,
  "	"
], br = [
  "/",
  "?",
  "#"
], Td = 255, vr = /^[+a-z0-9A-Z_-]{0,63}$/, Md = /^([+a-z0-9A-Z_-]{0,63})(.*)$/, zr = {
  javascript: !0,
  "javascript:": !0
}, kr = {
  http: !0,
  https: !0,
  ftp: !0,
  gopher: !0,
  file: !0,
  "http:": !0,
  "https:": !0,
  "ftp:": !0,
  "gopher:": !0,
  "file:": !0
};
function pa(e, t) {
  if (e && e instanceof xn) return e;
  let n = new xn();
  return n.parse(e, t), n;
}
xn.prototype.parse = function(e, t) {
  let n, a, r, i = e;
  if (i = i.trim(), !t && e.split("#").length === 1) {
    let d = Dd.exec(i);
    if (d) return this.pathname = d[1], d[2] && (this.search = d[2]), this;
  }
  let o = Ad.exec(i);
  if (o && (o = o[0], n = o.toLowerCase(), this.protocol = o, i = i.substr(o.length)), (t || o || i.match(/^\/\/[^@\/]+@[^@\/]+/)) && (r = i.substr(0, 2) === "//", r && !(o && zr[o]) && (i = i.substr(2), this.slashes = !0)), !zr[o] && (r || o && !kr[o])) {
    let d = -1;
    for (let f = 0; f < br.length; f++) a = i.indexOf(br[f]), a !== -1 && (d === -1 || a < d) && (d = a);
    let h, u;
    u = d === -1 ? i.lastIndexOf("@") : i.lastIndexOf("@", d), u !== -1 && (h = i.slice(0, u), i = i.slice(u + 1), this.auth = h), d = -1;
    for (let f = 0; f < mr.length; f++) a = i.indexOf(mr[f]), a !== -1 && (d === -1 || a < d) && (d = a);
    d === -1 && (d = i.length), i[d - 1] === ":" && d--;
    let g = i.slice(0, d);
    i = i.slice(d), this.parseHost(g), this.hostname = this.hostname || "";
    let m = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
    if (!m) {
      let f = this.hostname.split(/\./);
      for (let k = 0, b = f.length; k < b; k++) {
        let y = f[k];
        if (y && !y.match(vr)) {
          let w = "";
          for (let x = 0, z = y.length; x < z; x++) y.charCodeAt(x) > 127 ? w += "x" : w += y[x];
          if (!w.match(vr)) {
            let x = f.slice(0, k), z = f.slice(k + 1), C = y.match(Md);
            C && (x.push(C[1]), z.unshift(C[2])), z.length && (i = z.join(".") + i), this.hostname = x.join(".");
            break;
          }
        }
      }
    }
    this.hostname.length > Td && (this.hostname = ""), m && (this.hostname = this.hostname.substr(1, this.hostname.length - 2));
  }
  let s = i.indexOf("#");
  s !== -1 && (this.hash = i.substr(s), i = i.slice(0, s));
  let c = i.indexOf("?");
  return c !== -1 && (this.search = i.substr(c), i = i.slice(0, c)), i && (this.pathname = i), kr[n] && this.hostname && !this.pathname && (this.pathname = ""), this;
}, xn.prototype.parseHost = function(e) {
  let t = Sd.exec(e);
  t && (t = t[0], t !== ":" && (this.port = t.substr(1)), e = e.substr(0, e.length - t.length)), e && (this.hostname = e);
};
var Fd = /* @__PURE__ */ Dn({
  decode: () => Ht,
  encode: () => ft,
  format: () => ha,
  parse: () => pa
}), Id = /* @__PURE__ */ Dn({
  Any: () => ts,
  Cc: () => ns,
  Cf: () => Od,
  P: () => Ra,
  S: () => as,
  Z: () => rs
}), ts = /[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, ns = /[\0-\x1F\x7F-\x9F]/, Od = /[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/, Ra = /[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B4E\u1B4F\u1B5A-\u1B60\u1B7D-\u1B7F\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDD6E\uDEAD\uDED0\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9\uDFD4\uDFD5\uDFD7\uDFD8]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09\uDFE1]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDD6D-\uDD6F\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD839\uDDFF|\uD83A[\uDD5E\uDD5F]/, as = /[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C1\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2429\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E5\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBD2\uFD40-\uFD4F\uFD90\uFD91\uFDC8-\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD803[\uDD8E\uDD8F\uDED1-\uDED8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDC00-\uDCEF\uDCFA-\uDCFC\uDD00-\uDEB3\uDEBA-\uDED0\uDEE0-\uDEF0\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED8\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0-\uDCBB\uDCC0\uDCC1\uDCD0-\uDCD8\uDD00-\uDE57\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE8A\uDE8E-\uDEC6\uDEC8\uDECD-\uDEDC\uDEDF-\uDEEA\uDEEF-\uDEF8\uDF00-\uDF92\uDF94-\uDFEF\uDFFA]/, rs = /[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/, Ld = [
  8364,
  0,
  8218,
  402,
  8222,
  8230,
  8224,
  8225,
  710,
  8240,
  352,
  8249,
  338,
  0,
  381,
  0,
  0,
  8216,
  8217,
  8220,
  8221,
  8226,
  8211,
  8212,
  732,
  8482,
  353,
  8250,
  339,
  0,
  382,
  376
];
function $d(e) {
  return e === 0 || e >= 55296 && e <= 57343 || e > 1114111;
}
function Bd(e) {
  return $d(e) ? 65533 : e >= 128 && e <= 159 && Ld[e - 128] || e;
}
function Pd(e) {
  return e - 1 >>> 0 < 127 || e - 160 >>> 0 < 55136 ? String.fromCharCode(e) : String.fromCodePoint(Bd(e));
}
var at = /* @__PURE__ */ (() => {
  let e = /* @__PURE__ */ new Uint8Array(127), t = 0;
  for (let n = 33; n <= 126; n++) n !== 34 && n !== 36 && n !== 92 && (e[n] = t++);
  return e;
})();
function jd(e, t, n, a, r, i) {
  let o = e.length, s = i * 90, c = 0, d = () => {
    let M = at[e.charCodeAt(c++)];
    return M < i ? M : M * 91 - s + at[e.charCodeAt(c++)];
  }, h = n - a, u = n + r, g = new Int32Array(u);
  g.fill(-1, a, i), g.fill(-1, i + h, u);
  let m = new Int32Array(u), f = new Int32Array(u);
  function k(M, E) {
    let q = 0, S = E, $ = E + M;
    for (; S < $; ) {
      let P = at[e.charCodeAt(c++)];
      if (P < 89) q += P, g[S++] = q;
      else if (P === 89) {
        let D = at[e.charCodeAt(c++)] + 2;
        for (; D--; ) g[S++] = ++q;
      } else {
        let D = at[e.charCodeAt(c++)];
        q += 89 + (D < 90 ? D * 91 + at[e.charCodeAt(c++)] : at[e.charCodeAt(c++)] * 8281 + at[e.charCodeAt(c++)] * 91 + at[e.charCodeAt(c++)]), g[S++] = q;
      }
    }
  }
  k(a, 0), k(h, i);
  let b = new Int32Array(r * 2), y = 0, w = 0;
  function x(M, E) {
    for (let q = 0; q < M; q++) {
      let S = E + q, $ = d(), P = d();
      b[w * 2] = $, b[w * 2 + 1] = P, w += 1, m[S] = y;
      let D = (g[$] < 0 ? f[$] : 1) + (g[P] < 0 ? f[P] : 1);
      f[S] = D, y += D;
    }
  }
  x(r - i + a, i + h), x(i - a, a);
  let z = new Uint16Array(y), C = 0;
  for (let M = 0; M < w; M++) for (let E = 0; E < 2; E++) {
    let q = b[M * 2 + E], S = g[q];
    if (S < 0) {
      let $ = m[q], P = $ + f[q];
      for (; $ < P; ) z[C++] = z[$++];
    } else z[C++] = S;
  }
  let v = new Uint16Array(t), R = 0;
  for (; c < o; ) {
    let M = at[e.charCodeAt(c++)];
    M >= i && (M = M * 91 - s + at[e.charCodeAt(c++)]);
    let E = g[M];
    if (E < 0) {
      let q = m[M], S = q + f[M];
      for (; q < S; ) v[R++] = z[q++];
    } else v[R++] = E;
  }
  return v;
}
var Ud = /* @__PURE__ */ jd("!}.&u%}'&}*'~!6*)%&,~!J~!J~%L~y<~!R,~~%Lu~~#GD~~#|)1#%}^%}2%+#.##%##%}&%##%'#%##&%#%#'%#&#%#&#'#%%#&#%##%#)%''%&%#%#'%#%%#%%}%%%#%#&(23#%%#&-%0%('1#(##%#'##+%'*.:1}#%#6-+(%'%%#%%%}#L'2351&('%}&/N'(0(/*-%(%%}#'+&T%7.2}#&%&#%#36/5##%&%%#&#%%#))2%%##%&&'0~!#*+&'%1~!%).'3q?&%'1~!.##%6(~!+%%%(Gw'rT~!E#<nA%#jZ~!H%(~!42##~!*31&~!G%U~#)5~#`3~!J~!Z~%]~%Y~%C~!q~!u~#kz~%#~!6'~!D~!U~!?~#T~!c%~!G#'~%7|~!G~!J~!G&~#pb~(Df}#%}*&}#%##%##%##&#-}&'#'&%#.++}%mI,#,@&(}*%}*'%&##&#%##%}&0}#.},U},%}+%}&%}#%##&}B%(}(%}+%)})%##%#&}&%##%&}<%}>%#%&}*%}(%}9%}/%})%}*%}*%}?&}&%}3%}&*#%})%#%#)}#&#-#+*%E%%'%'#%}#*V##&##I}#&&##%&%#&&Qf%%))w/0+&%#(#.%-''''++++7}>%4'',##1,#%#&%##&#'##&#*#9)%&%}#*}%,#+P(%A&%#'&##wSD',9E00#y#@}(+}&%&>~!#~!X}#*}(&&}(&}(,%}%&#+&}#&}I%#%}%)#(},'%#*}4%%#%}(''}#/##(##),%-##%%)#&}(.}&%#&}%%}*&#%},&&}&%}#%*'#%})%}D&}&%}-&}6&#&}-,%}#%})-(~+`~,=?~I9'9%~!,#%})%})%}@%}?%}(~!?~#<~#pP~#BG~#=1#%K+~#?#~%;)~#A~#mF1~#A'~'X%'~#lR~#N~'N~#r~#m#-~#i'?%#'%~#B%##%,%#~#_%#0%~#]732~,w~2+#:&#%&'0%&>%}#>##F+)#%&&#(+_}4&}-%}(&}@&}O7Fdf0@+/v4}&WU##&/0#&'('B#%}.%}'+#%}#%%&#&%#%##+#&#)#6#'#.},%}c%},%#%##%&#&%#&~#>'*-.%##%##%}#%%}%'~#)D1}#%*&~#_%%'(~#S2%'.}#~#=##*'*-%}&'%'##&&~'E%.#&~#M4}%%##&'%#~#O1##%&#'+~#<B%##%%'%+~#;#@%}#&%#&&%#(~#H1}'%'##&&~#?A}&'~#D#%32}'&&&&~#[}'(#%}'~#;C})&}%%#%~#=&%,3}%'(#%%~#^'#&&)#%'~#Y%-~#d-%'~#^%%&#&&&}#~#b~2t*&'~&(~&@~0%~e~3}%*''0})&}+~!9##-}#%-hD*)1fC#%/&/fB#40~!+#)*4~!+~!K'&:~!/*7~!.#~!H~!L':~%x&~!H#~!*~%1~!I#~!+A~#p'~!F~~#-#~,,(~.Z~!V~%;'B'mq-W~!N~%I%#&&#&}#%},%%}'%}+X#%}#&}(%}'%}<%}#%}%%'}'%}:~![)9@~%>~#UA%-%##&~!C%~!-.9:~!1~!-^2/:a~!y,D*J#-5)/4~%23,~#G~!L1~!0X3`~!2+~!!0-~&E~!W~!o,>Y&]~%cZx_&~#O*9#A#'#+I'%#)~!0B*-5A+-((F&*M#)(-7-5+'-3a5Vi~!Y~!?+[)%3),ERHm~!+:D,VG.+)?fB%%*(%)'(#&80%1'8`K8?`+'Z#&O&'H5#*9)A%%5&3))0%39+.*7#()&&*=4@**L)<'_&*+..;(#*+)./&0#3)%')-8(4ixD(&.}%,('aI:,)%,k2231T)I'#/-W7,/'Q#.'Y24+h')37</31&83##&0#),H(?'&?/1##%#&&#%''-%&&&#(&''&#.-'%#%%(,')*'&#&#'##%(%(#%('#&##%%%%('%#%#%%#%#&%##h>w+v<ayvyvcg.uuhKr}g/v|g>u9i[~>g5uI~=RvdwEg;v/g;uk!!TTSx]@RT!U!#!@VBRUU!'UTe-d0c`e&gSdicedFcrdTaqb.kYcAohdYd@a3e+d}dMdtd.aJ#bqcK`dle/e.e'dwdPdodddjbEb}ogd^ofdpduc6j?l%d{drdqc)d7bacOdQ%T#Y)X.sR[yH>6Vyv3[xwLu>vo'!*.[yBacahoj>6Rew3[xqdZa#!a&#^(X-[yG>6Vyu3[xvg3sEr|g.u/Ri9db0T#^(Xa)!-[y;>6Vylg4wKs{JwNZt3@3r=c4Z([xlg;wKt!cpq's@v7A'*a(a+!-a#[y<3Dt?3Dt'>6Vym3[xmg9rxsNJwLZt4~?r?db1T#`-!(Xa,!0[yS>6Vz%NuQs.g4wKtnJwNZtS@3r>c4Z([y%g;wKtrdga8!a(!#&T*Y-Xa#!a0<or[yc3Dtq>6Vz43[y3JwNZtf@3s!Ju}!%Dti:pm3c_%X#tjB5pkd6q!r]u?voC'*-a.a2!0a&a+[yI3DtI3Ds~3DtH>6Vyw3[xx;:s#~<5pKJwNZtE@3r~d`a)!a2T#a.(!+U.X1[yT3Dt`3Dtv>6Vz&3[y&g9rxwzcxstPu.<rAJwLZtT~?r@dZa%!a.&^*Za(/Reu[ya>6Vz23[y1g3sEr}wkg{NuQRg{ci(U#5@b`~,cg#U(2WnH5wugcRh7dX#T(Y,a'Ta!!a,[yZ<]mj>6Vz,3[y+Pv#5ReZKu+=,%!H}7ABwkaS?Rh:BcW(X#<]mrj:ubv/ARekdg%!(!a.*Ta(Y.X1!#sP>Rl*Dt6[y>>6Vyo3Wf*jOvuumvuRgRJuq*!:9<B@bX~3jVv&v@s@5Re[d/rQt{uAvo&a&a*)a2!,0Wf!3Dt0=Bs'>6Re}3[xy~<5s%JwJZt1~Gs)c;&!#2sJkNuXvzq7rxu,Re8dka4!a8(aEZ+a@Y.X1Xa)[yd=Bs(3DtP>6Vz53[y4cX#X&Re:avRe9~<5s&JwJZtQ~Gs*i^rzvdRg+Jv{%!2sbB@bX}kdga,!Za?&^*T1/!a'Dt+[y6>6Vyf3Wf%g/u;s4hGu6?Rh-JvZ,!c%#&RoX54Rivj7uyvf8RgTKvZB%*!2sGh<vu5Rgq<=C::9bb~#dZ#T&Ta6Y.X*Dt>[y93Wf)coZ(T,6VyifluvRgC@95@B@bX~/hFu34cC#T,k/unq8w8Q5RkUklwQuzunq8w8Q5Rk8d/rJu?v8w9)-&!a0a;a&aIWejg3sEr/h1s<DtDJvyZqY5aws3Jvy!&Wei~Hr1:au5@Bag>23E~5c:Z&bX};kKv?w&unuVu5Rjc;>bs)#~@:Rh.=ay<a]C;b`}Vd6s/t{uAvoaxa()!a,a7%-a#a2Dt,[yF2Wo[>6Vyt3[xuNuPRi&NuPwpi#RoWh?vf8Ri%Jv]!%Ri:KvxD!.'2WeAjZu`q9rxu,Re7woeAg-unLq(qA_/*2Wg_g3u5q^9:4E}/jTrxrzv=Wkkd~0UX#^^Xa-a1a5T&a=U1a'*aEa]!a*aPaA-adok[y54Rn>;:p3~Dp5g9rpsFNvZqjg3uJp4~<5p0Pw;5qlJwNZt*@3p1Pw:5p/Ou!5p2JvG'!6Vye=<qnJvh_[xhg3v,Rh3kOwOw-sDuev/Re^dha[a%!%!a+#Ta7)-5TaCaO!aka!a)sf[yb2>Rl!9ARiq5E}Qg=ucRkBE|oJrJ_@Wk~@Wk{JrJ_@Wk|@WkyJrJ_@Wk}@WkzJvO_[y2g-vMRmiKuYC!)&>Ri;>Ri<@3RkNc](X#@9Rk=g5vuRmhKvDB!+'=]meg3u4Rmgd)#Y'Vz3CARmfd`a+!%T'!+#Ta1Ta6TaM-sTDt9[yA9sYd'%Y#s[[xpj:ueunaXRgEjRq,v-vuqdd2'`#6Rev<32@5>:2<E}5xIo9a*X#Y(;5RePJvD_g>vyRgNj8w)v8<wggs:RgXiZt|vjx,hSq3ah!-(~@:Ro/Ou!5RhWj^v(pyw8unRhUdx-UY#^Ua.a3a70!)%UX1TaDa)'omRiRRhE[y:3Dsz=Br,>6Vyj3[xkg6ruwjcqsrPw;5r*Ku]D'Zt-@3r(~?r.i[vwv]dU1a--U#`a4(g/vsRhPOu!5RhLj:rmu9Wo!~@:wdh@g/vsRiTjXuvvNr}:RhBj^v(pyw8unRn]dz1UYa'a+^Y(!aETZalaRY.Ta?a4[yDJw1!#qLsW>6Vyrfzq-pLflpwRe|Js>%!Dt@3Dt&Jvy_[xs~HrnjMuwpsw'RecKu+D#'!t<~Grl~?rjg5u-x,gwp{ah!-(~@:Rg~Ou!5Rh'jXuvvNr}:Rh#cW#X/c;&!#2sLi[v7u7RgpJv)(!iLrxu,Re6j7v@s@5Se[e7d`aW!Za(a`T.a#!a3!&aDa-!9)Dt_=6s+3[x~~DR|h~DS6avhGun5RkZj3w)v-]mkKunB!&*]kb97R|i<ARk<c:Z(6Vy}Juh'!wziMRoS:F|vkLuauJv5vtvQRh1d='T+Y#VyO~DR|jcF#T'7R|g97R|kJv3'!ay<Rj,Jvh&!:ReXcsa6*a+#a#_aIRf9aLRf?c,Z&Rf5Rf7c.Z&Rf;Rf>cQ#%T'p-Rf8Rf=ct#%'(*!,p,Rf4p+Rf6Rf:Rf<d~'Ua%U*^UYa(!a,-!#a4YaTalaEX0a8a<Weo3Dt/3Dsx=Br93Wen~Dr;~<5p<JwNZt2@3p=Pw:5p;Ou!5r3c7&!#:p>3Ds}KvGB)_6Vyk2sM=<r7x'eovA(!hFu1ARf}cV#X&@r5j6rvwQa^Rf3c=Za'wkghJv__g;unRggA53B9=b^}%j6uduo5Jq;!(hIv%2Re`Ou4ARe_e%a#^^^Xa&!a*a2!&a6YaP!*ad!#a:aE/5Rn?[y@>6Vyp;:pE~DrY~<5pBJwNZt8@3pCh=rt3rWPw:5pAJup_[xoNuPpF9c!#'45pD5ARn)d8#X'X*3@rU72s]h>v<<sSjJpqvewOJq/(!hNw'5ReBk0s2u3w/w'5ReE5@Jq.!a+JQ!&WeU23d(#Y&RjG5]jBk!u7w&u0udARjEe#+^^^Ub#!a2/a`Z(agT1!a-a;|@TaG!aS[yV=Re~fow'RguNuPRe?bz#'>RoUWeL>:Cbb|?JwPZtVg6ruRmzJvD'!6Vz(g/vmRh~Jvy_[y(g9voRgyx*cy(#2>Ri2B9b]~9kIw9u7rluJu3Rg]dI#a%UY'@=p%CAx.gQZ&RhwwygtRm{x5g_Z'+ABqR9Woa=Bp&dV#^*Xa'!&@o{g4v]Rk;Jv{!%Rk[wkkiA5RkiwwfUB=x,fUuqC&*!>RfTg8v0RfV~ARfSd;rJsAuAv9wR'ae+/aO!a@aza/a#[yQ@Wg!2Wemg3sEr0JvB_g>uvReWg2v+Re=KupB_+[y!2AbY~-~Hr2AJwD!(h<~El>h<~El?Kun@+_:9b`}Kg-v/Ri3g;vtwyk_9]k_d=&T#*U.6qh@Ab`|K9:H|CJv[!&3Dtex'fDwC%!Rf[9WlMd[(^X,!a%Z06Vz!@WgBg=v~Rgvg,QRe@awd,#Y+jTv|Q~EfWj]uNr|~FRfXdy#Y&^Ua%!aO.!(a)Ua;=!a@aKap!a-,a!Ta]a[rSa]p?[y82sK=Bq~;:p:~<5p8Pw:5p7d'#Y'Wf(;RnRi[u4w&RgJJvG'!6Vyh=<r#ijuuv/sIKuYD'ZtG@3p9~Gr&d2#`(g<vtRgFj`u5w&rqpxRf2CJuY!+:wfnTOu!5Rg}jNs1ucv&RfwJvA!&3@q|BDcC#T,k/unq8w8Q5RkTklwQuzunq8w8Q5Rk9dga#!a'!a=#a0!:+Tb*b@aO.a4!aba8aFJv^}?!VyR~Dr<g;u%Rn.~<5p[x'e`wNZtR@3p]Pw:5pZhNvjBp.woe_g5u-r4JwF!%DtO3:ooc7&!#:p^3DtpLuGw(!+%)Dtk6Vz#2sd=<r8d'#Y([y#<x3gJt`w@!)%}MRiowzikRij=]ilxAf3,U(#B2Rf#g0v-Rm[ck{`U#]giKv3>)!&6Ri154s,KuGB_%@r68r:dJ|t`#X(9<E|u2@H|rx3gJu?w'!+'1Nu7Reg4=H~+9<wxgY95Rm]xLggZ-`(X}U2:Ri4h<uOawRmsJv__5@bb{jbV~3dka#a'a]!,#a+U=a>b6a3b%!/aKa/)!arwve^VyJ;:pR~DpTg3uJpS~<5pOPw;5qmPw:5pNOu!5pQJvG'!6Vyx=<qoJvA!{~Jup!%@qk7Rn/KvyD!}''[xz;>wkh'?Rh,x8gyt`w5D!&),(SgyccRgztJ@3pPB5p#d'(Y#<]mmifubw&RgoJvE&!82s^JvF&!8Rf,ADb]~;x=h'rNu]vK!,%'*0RnORh)4Rh*AqQg-vaRnNg;wHwkh'ba~4cE#Ta*x3gctyw@'!+%RnFRnD<4Rn@hFvK5RnCxWg[#`&a0Ua()`1Rm75Rg[c]%X#qi8Rg^NvdRj>BwzgZauwji7Rm6A4wgg]d1#&(*,.0a#Rm;Rm<Rm=Rm>Rm?Rm@RmARmBe%#^^^Xaea?aC/b+(,!a+a#!a/!>a&Ta<aKbD!2wphBRnk[yPw}hE|.=Br-3Dtm>6Vy~g6urRf.x,hPrNav!%'RnqRo%Ro#Nu;q[Pw;5r+JwNZtM@3r)d'#Y'Weh;xChL#`&RnmRnoKu}>%(!Rne~Bs-;2wjcussJv+'!aYSO}6@B<5?ba~8LrNvj!.%*ROwungw~ng~:9;Ri^>wtnig;wHRnixDh@|(UZ.x1h@|)!#:2<H|*xHn]#-UX'3Ro)z=iT}6ARns=Bwsn_wpnaRncw]aR(#UXa&Ua*a/=]iPd'#Y&Ro'WnXf{QRm2hNvj]nZd`'T~&1`{|`#9b]{}c:'!#Wl{>@=be}]?cl{{U#:5Abb}Jds#^YaF!a*b4a#a3aPa>&Tb!bH!*a_!Eau?/a&RjY<]gj>6Vz*;:pe~DrZg,QRj1JwNZtX@wihspcJvZ&!VyX9WmOJu|!|N2WmHJvh&!]ht~Bpbcn&T(!#RmQ<s7Nu;padH#X'`+WmJ@>RmKCARhnKup=!)&Wf+:RhqNuPpf9c!#'45pd5AwghpARn(Ls@w!%,)!RmP@Wfe<E|IJva!&WmNg8vsRmLd`*.`#Y'Xa!axRn*]hrA8Rhug5s@rXg8u!RmMd8#X'X*3@rV72smdI*#UY&RmICARho~GsgxVgd)Ta'U-Y&Xa!T#RnEWnA@Wffg1uDRi0hFvK5RnBxGnG&#`%owp)@wsf+bX}Ze-*1!a*^^^Ua|!#a.aq&Ya2!a>.a6!a:aO`aJDtL[y`@Wg#>6Vz12@wzoYRoZNuPRi!NuPRhzg=ucRi,@=b`{Yg=ucRi-ACJvB!&Sh[ebSh]ebi`wUuFRm4Jw2_[y0JvB!.<Ju(!&SoG}6Shd}6<Ju(!&SoH}6She}6Kur@._g5vHRieJvx!{L2G{Kx6gd'T#?Rh82Wi5cZ#X(g1w)Rm5dW-Y(Ta#!a)!#aYa=wnfE=su2>>bU{0j9udv:<svj8uQv-7RgHdE%#^'sq9sp=>Bb_{TJv`!&g/r|snj6v(us5d,#Y(56H}[978H}]Jw5!&g1rushJvB!+j;v{u5?zDhd}6}bj;v{u5?zDhe}6}ce*#`(^^^a[aea!=!a6a*aoXb1a.!aAbL!b>,b'aL!aV@Wf|2Wlg3[y/JwNZt^@3piPw:5pgJunZou3@rsJva&!Vy_g<v~Rm#JvG'!6Vz0=<r{Ju{%!:pj@WfsiXuJu3Rm:JvZ&!WfA~Bph@c4Z&Dtwax5rubx(#:awRk1@d,#Y&RfjRfid1#,Y(@Wfp2Wlrg5s@ryKu[@!,'=]ig9wlk?Rk>g5u-rqJvy'!@9RkQcH(T#=>Ri~@<wkj(Wj(KuZB*!&<7rw@9RkRcH(T#=>Ri}@<wkj)Wj)dg(Ta2Xa9X#`-!a*CARhg@@=I}d9x;c~#X%so=<sj>2@@=aybb}XjWv0Q~EfEj3vLv;<d,#Y(56H}`978H}_dgaPaFa'a/!#a3Y0a_a;a|!1(a7-[yE3[xt;:pJNvZrrg3uJrvJwNZt=@3pIh=rt3rxPw:5pGOu!5rpJvG'!6Vys=<rz@c4Z&Dt(ax5rtJvZ!&~BpH@wsfNg-vaRlNci*U#=<wei<F}a5@Jq.!a*JQ!%@qZ23d(#Y&RjH5]jCk!u7w&u0udARjFd/prq=tyvpaEa(a:.!a1aZ(@@=I}:9wpd%=<sX55w_h}@@=I{t=ay<aU@@=I}T=ay<2@@=I})?C9:9au@9Cb]}DP~=x-fAZ(2Wl1=ay<aU@@=I}>5@d##Y+jTv|vV~EfFj]uNpn~FRfGdgaK!Z2&!a8a-Tb({E!acTbM*!a(DtY[yYd'%Y#sl[y*hHvh>Re5x2c{Z}.j4uCvcawRiMd+#X+_x&d!},<5RkX;2Hzw@x,gavfB-!{CcF&T#Roe;RodwWbBg5urRgaKvHC*_6Vz+<4opieuew&Rmq@d]&Y)X,T#X0Rh}<BqP=4qS9:ReMg/ujReNJw0!/<Jui%!bd{kawwnemRelAxUa?a3#*.&UX(Ya+a/RhvRnQ<o}9Wmtd-#Y&RgSRmw9;Rmxay=Rmyg-vaRmuxEhSrNu,v-voC!%(aR.a(a7+1Ro1>Ro5CE{A9b]{@;5x#eO{:g;urRi+KrNA!%(Ro3>Ro79;Ri_Ku@>{;&!x%gX|{KunA_+g5QRj/g3u5Rj#g>uERj%wio/xRhS&!,!#^1U}wba{8>>@=be}qC@:D5ba{7Ku+A&!}x?ba}t>>@=be}se(aA^^^Uat!b0#{pa+awUazbGa#aLb9bgaWac'a5TbS=Br!d1#`%scp_Jvl!#rT>Re0JvX&!VyN=H{Fcm#U&:pY=ReaJv2&!]h0=]nUJvG'!6Vy|=<r%JrM_=]h2@Wlud'#)U'Wf'b]{i=]h/Jvh!&~BpWg=v]RnMx+ny#'Nu;pVwjnu=]nwxJnx,T#`&Reqwjnt=]nvieu9vrRjLLuYwP(#+!th@wih5pX~Gr'g5v/Rh4KunA'!-CARnP@wwiN:Rm_9x'cvw>!|l=<saKvAA!0&3@q}>w^e1bp#&Re2Re3BDx7gH#T|f5H|eKuZ>!%(:qNAH{]Jv6!+3B2B9=b^{X<5<B92:E{ZLvhwA(a;a%!igQuyRmad+#Y}m@3Rh5d8#X'X*:AqUAHzmaxwbh<aXRnVcF}RT#Nw&cj#U(BWnug/vsRntdka)(a3+.Zb7aYYan1!bVa@Xa}[y^@b[{G=H{+hFu73Rj&Pv#5ReQcK%T#sig1v{Rj'Ku+D#'!t]~Grm~?rkKuMB!01d5#`'Vy.ta3Dtu~Hroc8#'{^45s85AwZbP&!#Rn!wghxWn#KvEA!)&2RlA2RlBx:h|#(T,=]j09Wobz>x]z/@awRoTd+#Y(az]hFhCrm4d,#Y+jTv|Q~EfMj]uNr|~FRfOdCa!Xa9_X#@<plJvf!%b`{(9;Rgwc;.!#2x7cw#T|UDb]|T5Ju={(!=@E{&Jv)&!Ab`{'awJvf!~*>>@=be{#KuY>!+&4Ezyi[ugv&RjIdea+T)#UXa&T-T&a!Rh9auRmW=]kLg5vuRn+g3u4Rn-Ow6ARn,hHus5xNk?#UX(U~)/g8v0RkD~AwkkF?Ri.OuNBwkkA?Ri/d|a2`a*^UYa.!aBTZaTa'Xa;!(!2!-a#b2[yC>6Vyq3[xr2Wi?g1rusVh%s?DtF~<5rbJs;%!DtBfswKtCj[uvuSsEu3RgVx3o:u+wN'*Zt;@3rd~Grh~?rfg8w)Lq)qE&-a%!>bI|`jWv0vV~EfCjTv|vV~Ef@j]uNpn~FRfBcK#T']gWNu7x,k7q4ai(0!hHv8<RhmkMu9vrsBuev/RhlCJvB!,g<v{wchh~@:Rhji[vrv{wchi~@:RhkdS&a5UY#Ta!RgPwwiI5BwciI~@:Rh`x'iJvj'!5]iJPu8Bwch]~@:Rhach)U#h3rp]gLh@t|Ax,hTq3ah!-(~@:Ro0Ou!5RhXj^v(pyw8unRhVd|)`,^UYas!a?/a2Z'a^Ta{Tb7Ta(a#!a,Wf&9sZ3DtAadamov=Bqt3[xig8vsRm~>waiL2b`{QJv*_Ouv2qgj<v]v2BqfdR'X*X#Y-@3qr~Gqv~?p6hHv-]glPup5Lq+q?_%*b_{qF{n9b^{rOu4ARhpKvCD!+&~Bqp:5Dbb}nwoiKl&unuTuBv]v+ueunaXRf0=Jvh!0nKufu8v1w&w7q%w&uHrz:Rgnj5w,uxDJq/(!hNw'5ReCk0s2u3w/w'5ReFd>Za&!*UaA=<wkgsRnSJv^!%Refifw3vyRgOKu_B'!,<]gkiiu:w&Rh<=C@a^<B57@2F{[<B5@aW:=3away9A5aW=<B=C@a^<B57@2F{Ie-#`(^^^bCara.b8aza6!/bZ,!adTbnTbOb+aFaS!aAT9@Wf~2Wli3Dtl2@d,#Y&RfnRfmJwJZtN~GqyJva&!VyMg<v~Rm%iXuJu3Rm9Jv[_=]ih9wlkDRkCd1#`(@Wg>2Wls3cH#T(@<Rj*=>Ri|b~'#23s9h<~El.d'#Y&Dtxi^rzvdRl#d*#U%(o|B2s`hJwSaxRmDKv4B&!1:Rmdd5#`'Vx}to~Hq{x'f1v3(!BA5ba|bJv_&!Wfug1v]ReIdO+U/Y#&G}-8wze=Rh{g1v]ReHg/uQRf/by#)ibQwERl/cH#T(@<Rj+=>Ri{cNu+vlax-!(#a0qa9<Rii2;;bU{H;x<i=&X#Rk`<4wwi=C9H~8xAI(Y#<azRi@45wXI<B9;5bb~7dL(X#Xa(+!aL6Vy{g5QqOau:5au2@ay547EzbxOcU(UX-T#Ta#:Cbb|A?wjh/b_|SOw6ARgtihr}u7Rhy<d1#T)X1@@=I|~=ay<2@@=aybb}Sj3vLv;<d,#Y(56H}A978H}@dGpvs@uAu`vcw9*!aFa+ai%(b!aXa8.a?a[ozWey=sU2@G}Nch&U#Rf_WexKu+D#'!t:~Gr`~?r^j]uNr|~FRg*j^psurwJt|RmcKv)@&!)7Rkv~Br[@wxfO:Rl3co#U'6Rezj_q#vIuavjRltwzeyh@vr5JqD0!>aY?C9:9au@9Cb]}9cl#U*5;5<H||jbuus1ucv&Rfvg1v~d/pppzqFr^a--a~!aMat1(hFv;Wiz@@=Izoj5uuv-7Rix~Cw`fk2WlVcZ#X,k)u3vWs@u2]ktg;wEx'fBq(_2Wg/jTv|vV~EfoJv]!15x'hzqG!(P~EfU~CRl_j6v(us5x4i-#T(2WmZ?C2F|d>Kq<aj1!*jTqIsBv=Wl`~Cw`fi2WlWj`v0u*~>RlR=c>Z,k#u3vWs@u2]kr<c1Z+jTqIsBv=Wla~Cw`fm2WlXdmb3!a{(arZa`bkTa%TbQTa-a9+c'!aM!/[yL=Bqug.w'RifhFvyDRj.g>vgwyk^9]k^Jv3_@WfbAARkhJw2_[x|JvB_wkoIRoKwkoJRoLd'(Y#<]gm=<9<H|yd'%_X#skDtb3awwqkgNulRkgdB#^',9:p'hJwSaxRmEBwVb8@4=H|qLu+w50&!)@3qs~?pU>Awwn;;Rn=c:Z'ARn<=<qwKvC@!/&~BqqJv6!&]eVb^z^xRge'/a%+^`#Sge}6<4Rn3=]n0Pw2>Rn8Jw0!&>Rn:>Rn6cY#a7+!a&=<wkaNw~h3z_c5Z{=wjh#=]nLKv^D!&)Vyz=bW|swYb<WetcG#T(2wxa@qVx@gD#Y&b^|V5JwG&!5bb|pg/w&RgD@x=kHs=uAvn!a%%/'+RmSRh694Ro`g-vaRmRhHv-]mlxCcS#`&ba~.5cD#Ta)P~=d,#Y(56H{>978H{Dd_#{2^Y%_+qbbb{6g3sERhsbU{?dfa.,`a(Xa<!aiX#(55RiG54RiHcI#T'WiU3RiVNvdwtfcRlKNvdd,#Y&RlHRlExQgf.1*^T'X#Sgf}6Wn4=]hfPrk>Rn7Jw0!&>Rn5>Rn9Lunw?&a2!,5<oq@@wqfdRlJj5Q~=d,#Y(~ARfcOuN]fdDKw;ay(}i!547E}j?cI#T(@5bV}iCbV}hdv(^^Tb?a40,b##Tbo!a*bR!a<b|a/!aKai!aU[yK=]o^g:v>ReGJwPZtK<7Rh+h<~El,Pv#5ReR@awwxjCg,ulRjDJv6&!]j!z?aQeeg>w=Sh<eeJw;!&axEzOg,Qosc!#*:wkeJ]eJ>x'h-u(!%Ro.w~h.zPdNZ(X,Ya![x{;9ReY;wkgxRiF:x?ap#Y&RmUg<s2Rkod]+UY0TZ'!a&A9sw<=bczLNvuw{gqzNhJwSaxRmCKuLay!#&s_Rf-55b^{uJvZa!!c%#(55Ri654wmiu5RiuawLu,vp!+}^%b_}Y9;wkgxba}o>A9:=b^}zKuh=a''!3awRk3c*'!#aHRk6c+Z&Rk5Rk4Jv)&!awRjSawd9*`#0?C2@EzMj8u<uJ5RmbjQrquJu3x,k>uq@_+=ayb^|W~ARkEOuN]k@7dhzV^X/X&a-#zRzSb`zXcJzTT#2WkVKvDBzW!%FzY9;5bbzWjQrquJu3Jw3%!b`zU=ayb^zQd:#X(T-a!6Vyywxh}=b]{Jg=u1RiAdGp~qHtzv!w(wA+a+a;<!aJaYai'anasb(=azRmV:Cbb{MLq2vb!%')RjuRjrRjtRjqx3jnqCw3!%')Rk(Rk+Rk&Rk)Lq2vb!%')Rj{RjxRjzRjwLq2vb!%')RjsRjpRjfRjex3jcqCw3!%')Rk'Rk*RjkRjl9<CbbzfOu4ARhxLq2vb!%')RjyRjvRjhRjgx=joq*uKvb!%')+-Rk.Rk%Rj~Rk-Rk#Rj}x=jdq*uKvb!%')+-Rk,Rk!Rj|RjmRjjRjidAq&qKs@uAv8Aa.'*-a@a&0!aM@a5[y73Dsy3Ds|3Dt):wxgI2sHJwJZt.~Gqxwsf0ikrzt}Rl0Jvy_[xj~HqzKv_A|D!&WfP8axRoVcf,U#k(v]v+ueunaXRf1Ju}'!g8u#Ri=jQw!sCunLprq>!,')~<5qeGzq9F{W=c##%s5au:5aU3CBE|;d4#X(D!a&6Vygx(b;#(=]ed?C2F{N<capoq2r[a&!aPa9,'Pw;5s:@@=I|,55w_h|@@=IzcP~=x'fCqB_2Wl2>aU@@=I|1OuNBc1Z+jTqIsBv=Wlc~Cw`fl2WlZ~AcTa%!Z+jTqIsBv=Wlb~Cw`fh2WlYk+uNqJsBv=WlSg,u3dca3#UXaMYa)TaB-=cM|7T#<bI}l5@B932:aV2G{BOuNBJq:|M!5Ezt=<B=C@a^<B57@2F{v>cB{/T#=ay<bI{3Jv6!a.6BKq0ah&+!5E}HP~Ef{978BaU@@=Iza<7d#.Y#978BaU@@=IzH~AJq0!(@@=IzG978BaU@@=IzFe,aU*Y&^^^bvJb,b:bFad!a,c2Ta>aL.bo6!a#CbTa'T#Re{2Wlh2@G{yg6t~Ro_NvdRfticuRQRllJv3&!x&c|zs@Jw3!%RflwpfkRlpKuL;%(!Re<@G|C2GzdhIvuBwgjAg-u0RjAKQB%!(GzZ@G|5NuuRl7d='T+Y#Vy[g<v~Rm!==G|>JvA!)@wma=]m1ifuaw&RmnLs@vT'!|/+[y,g:v>ReTJw1!#qX=x!eC{bLu+wT&)ZtZauq_~Graci&U#F|89:r_Lupvq!.)&2RlG8RfaC=x!eF{_h?rpWlmd&'!#X|&]k::xJey#`'T|+<E|&2@H|%dE#(^,g;u.RiEg6vjRiC9xCkA{O|zY#g=ucRmXKs0@!&*@G|m@awRknJuh!,3d(}gY}eJvj!%Rm):Jw3!%Rm+Rm-Ls0w(&!a(a#@b[|6cZ#X'7RkxWgAOu4ARn'dH'U#Y*Vz-Wm'CARm}d]*#a%^a*T'aK!a<9bV{PC=p*Jw4!&SgxcbB5r]idw(wBRmF7xFkt#&`(Rm/Rm8E|!JuY_9:Rl5=wrgr2:bbxd@xXfB(a*#T+!.X0X1Ta/a'T&RlDRfL>RlyARl9b[z[>RfZ:RlL:RfRwlg/ARl;9;RlxKv,A/!%7s69<74=BA5ba{-8Bde#`a<XaKYa1,a'P~=wxfB2bZ}}?C972@@=I}r8@55B9;5bb}G978B2@@=aybb}3j3vLv;<Jw3&!>Rfk=ayb^}4~Ad1#`*@@=aybb{w2@>==<bbz]dx+UY#^UaF!a9!bB'Ya1.!ajXa#%olRhD[y=3Dt#Ov5BrHKuMB%!(Rf^Wep~HrJwkiQjKr|~FRg)Ku+D#'!t5~GrF~?rDdV)UY,Z/_7RkuG{<~BrBg,rlsO:235B@bX}|d?a1!#`(6Vyn5@d##Y+jTv|vV~EfIj]uNpn~FRfH7Lq2vb1!a9-978BaU@@=Iz9978BbU}#~AJq0!(@@=Iz8978BaU@@=Iz7~AJQ|}!978BbU}!JvkaK!AdUa21-U#`a+(g/vsRn~Ou!5RPj:rmu9WhOjXuvvNr}:RhAj^v(pyw8unRn[kPr}p|u7vwv]RiSBd;pppzq@qHQa?(b.!a.a`@.|xa(hFv;Wiyj5uuv-7Riw~Cw`fg2WlU978BbU|wOuNBJqG!(P~EfD~CRlQcZ#X,k)u3vWs@u2]ksg;wEx'f@q1_2Wg.j]uNpn~FRfqJv]!15x'h{qG!(@@=IzK~CRl^j6v(us5x4i,#T(2WmY?C2F{1>Kq<aj1!*jTqIsBv=Wld~Cw`fj2Wl[j`v0u*~>RlT=c>Z,k#u3vWs@u2]kq<c1Z+jTqIsBv=Wle~Cw`fn2Wl]dn1#c(a(b^a2!b/bAT(bj!aDa7bu,a_a{c0!2T0g:v>ReD2@G{42@G{5~DpM~<5rc=Bx6i>{RT#RnI@zCx]y]z:2Jv[!zr5Awyk]9]k]dD(Y+X#6Vz.g=wKtgwhaCwgmTWj2Lu,w%_+/[y-B;b^xeg3u3Rj-2@bX{*KrJ<!+'@Wg(g?QRlC@Jv`!%b[zIwsfII}8JQ_@w|kW|=Jv(%!AqcOuNBJvEzh!bYzjLs@wP#(0!oy@>RkdJwMZtc3Dtd@BcG#T'9bWxg2@2Fznd*#Y+;2x'c}w<zizixNgwa#Z'U+!/!a'!a+w~g~z6wcn{Rn}wcnzRn|5Rh%=]nJg5vuRmvNvdRlvcprJu}w*az*a#!%.a.'Bot9qT]kj@Wg'ay2Gzv@Jv`!%b[zEwsfHI}1;ck#Ux`<Cbbx_Lu+w!a&0*!wko*wwo,So,}6Juqxf!E}PigQuyRm`d3(`#8>Rn%:A5B;bZ~%KvhCa!a2!x>k7#Uxb@b{#xaRk7Jw0!)>wwhlShl}6>wwhmShm}6CJvB!.x'hhvj{!!5Bwkhhbaz}x'hivjz~!5Bwkhibaz|xEhTrNu,v-vpD!a%&/)a3a.,%Ro2t[CE{)@3re9b]{%wjo09:rgc:Z&Ro6=<riifuaw&RmoKrNA!%(Ro4>Ro89;Ri`dSaL'UYzxZb)7Rka3xRhT&!,!#^1U}vbaz{>>@=be}yC@:D5bazzKu+A&!}{?ba}y>>@=be}wxBh[t`u~vJvr!%a!a()a,a0a4RoC=]o;Ju(!%RoGRhdwjh`=]oAg>w#Ro?g5vuRo=NvdRl|Ku]C.!&;RoEJvB!%RoORoMBx'h[v+_?w~h`}~5?w~hd~!xKh]oiptu-utv.vp!#%&a30a@a'a+(a/aOp(o~p!RoDJu(!%RoHRhewjha=]oBNvdRl}g>w#Ro@g5vuRo>c[#X']o<CauRoRAd-#Y':RkpauRoQKu]C.!&;RoFJvB!%RoNRoPBx'h]v+_?w~ha}t5?w~he}ue!/UbhYacXaW^Tc&a;b:a-c/#b&aja1(!cL+!bKbt!bmcRc9aIc?8[yW3Dtt94Rg`Jv}!&SiRMzBhEebShEMNuPRe>x7gL#TzuwjirRipc<Z&>on;>z=h-MSh.Mwqczx'a7vj&!>Re4@=ResJt__NuPRi*NuPRi)j]uNr|~FRfzKrJ>_+@Wfy@Wf]2WocKrJ<!+'@Wg%g/QRl@@Jv`!&awRl<wsfFIzgLu(w*!.*&ShBMwvhIRhI9;RhNx1hK'!#Sn]Mx1hK~0!#:2<H~7cNu+w7D*'1ZtW>Rn1~?rOc:Z&Rn2=<rQ<7wjh&=BSnLMc]#X(6Vz)w[b=a!U#9wzgMc3#&(RgMRitRis<x,gKt`ax!&+SioM=BSilMc3#&(RgKRinRimKurB,!&SiQMzBhDebShDM6BJQ!(P~Efx978B2@@=I}WLrJw!!,a*&@G}O@9wkibRid@@x'fKwC!&SlDMSfLMjUv~Q~EfKKv3@a+!(hFv-]mpx/hYZ(C5RiWz<o/MwkhY?So/M@x,gbvfB*&!SgEM:SoeeehFu3:Rgbda(,^TZa)X/7Sg[eb:2RgI~BrMC@wgkc:wwkcRerx3h(uUvK!&*,SnOM4Sh*MArRg;wHRh(x=h;rJvPwI!a4',a'0@Wg&=BSh/Mg>w=Rh=g3w*wwgGRgGcW(X#;Sg}M2Gzk@Jv`!&awRl=wsfGIz`dKZ*T'Y-:RhR7RhQg5u-p`j6v(us5d,#Y+~Awkia?RicOuNBwkibba}Ld6p~tyu_vbAa'a+!a/'a3aEa8a!>Sh,ebJv{!&Sh@ebSaReb9;SgwebNuPRi(NvdRl)NuPRi'hHu^<Rm^Jvv_@Wl(g;u1Si/ebKu'B&!*Sh?eb@Wl'z@aPeb95Si.ebcpputyvjB)!,&a+0a%ShAMWeK@G}C@WfJ9;RhMwvhH9w{ia}ix,hJvRA1(!zAn[MRhHx1hJ~*!#hFv(BSn[MBJQ!(@@=I~'978B2@@=I}2db.Ua<'X}+T#a0XaG2G}E;wkg|wuh!Rh!x,hZu,@)!&So0MVy)C5RiXACJvB!&5RiY5RiZg8w)cG}*T#2@bU}=KsA>(!a.3wkhZba~(x,h^u(A!&(SoCMRhb5Bz=h[eb?w~hb~6x,h_u(A!&(SoDMRhc5Bz=h]eb?w~hc~6e)aA1T#T,^^^c-bMb&blcPaP(a/!0!bA=b5c@a(!bfbrc#2afwmhARnjwchORnp2Wlf3DtsNvdRl-2@wpa<]m0bx(#:awRk2@Jw3!%RfhwpfgRlnKQB%!(G{V@G|'NuuRl6d='T+Y#VyUg<v~Rl~==G|<Jv+'!aYShC}6@B<5?ba~8@Jw3'!g2QRljhLrpWlOd+#Y'g.w'rIg>w*wgj@g-u0Rj@Lu+wT&)ZtUauq]~GrGci&U#F|39:rELrNvj!.%*RhCwunfw~nf~:9;Ri]>wtnhg;wHRnhx3hDs@v~!/+'@Wfr@9RkSNu&Rlo=@<5GzoKs0@_+@Wl+@awRkmJuh!-3d(}pY#qWJvj!%Rm(:Jw3!%Rm,Rm*de&!1U-U#`)Re;@G|.@9Ri82@wjfvRlq=@<5GzpLvOvr!).&2RlF8Rf`C=x!eE{.Jw3_g2QRlkhLrpWlPde(!#U{s,UXa*Ta'[y'g:v>ReS;x0PZ&RnlRnn~HrKJw1}f!=x!eB|2w]aP(#Xa&a*Ta.Ua2a7=]iOd'#Y&Ro&WnWg;u.RiDg6vjRiBNvdRlzhNvj]nYJuW_2Wm3x)kFze{9d])!a.!,Y01!#&aC!a3RndC=ox~BrC@2b^{pg,rlse7x'ksuq!%Rm.E{xidw(wBRmGx9o+)X#wwo-So-}69:Rl4@xSf@a#XZ'X)X,Ta(/ARl8b[xc>RfY:RlI:RfQwlg.ARl:9;Rlwdn'#^XafaQa1X1TaHTa)@b[{zcZ#X'7RkwWg@Ou4ARn&x)kG#{,g7u/RkGdH'U#Y*Vz'Wm&CARm|bx#(A]gUbUzJj9Q~=d,#Y(56H}l978H{U7d,0#U*2>ABb_xZ978BbU{e~AJQ{g!978BbU{hxMh?ad{oUYZ.x1h?{l!#:2<H{mx3n[t{vl!,&a%3Ro(z=iS}6ARnr=Bwsn^wvn`Rnbd`*T}B0!#^X'BG{c9b]{a>>@=be}F?JvS!&BG{d7BG}(Bde#`a1X,Ya@!a'P~=wxf@2bZ}I56B2@@=aybb}08@55B9;5bb}<j3vLv;<Jw3&!>Rfg=ayb^}&OuNBKuLA!)a!P~=x#fD{f2@>==<bbzl?C972@@=Ix^d6rSu,v7w*C(0a)a6#B+a%!sQ[y?3Dt%3[xn~<5rLOu!5p@Ku+D#'!t7~GrP~?rNKvlaya7'!h+v-5qMg=t|cd,U#5AAaa5Abb{S@52B5@a[@52B5Gx[iXueu;d<#`a(!/549C;ag>23ExY5@Dah89b^~689Jv)!~2b[~1Lv'w(%*!a#bX|aPrmawRe]keu7uhv-q6rxu,q`xTo]/a5aU!bNaDXbi!b-!ao!b<bwA!#5@B932:aV2G|:d-)Y#hJrL>RhG<7@C5<H|_=Cau:5aj5@B932:bJ|ng>vIbs)#?C2F|9jPv0w.vISh-MKvUaz(.!9ABbb|[5;5<H|Eg>unwfh;9:4E|YjQsBt|vjx'hYq3!(?C2F|J:2<BaY?C2F|GOu!5x,g|p{ah!-(?C2F|c9:4E|OjXuvvNr}:Rh&i[w*t|cd+U#jJvsu)vsSn~Mkfrmu9p}u7vwv]So!McW#Xa!ax5@A5aY:5;5<H|>kJv~vYrquJu3x4ib#T)2@SmZM?C2F|Bj:rmu9@xPhI(a*a#U#`a3-5Abb|L~@:RhK9:4E|0@52B5G|#C::aY?C2F|-:2<BaY?C2F|.5Jvk!a)javYrquJu3x4ia#T)2@SmYM?C2F|HAxPhH(!a#U#`a*-5Abb|4~@:RhJ9:4E|R@52B5G|F:2<BaY?C2F|Sc^#Xa2j=Qq5CJvB!-g<v{z;hhM?C2F|Zi[vrv{z;hiM?C2F|XKsA>!a)-g<v{z;h[eb?C2F|]i[vrv{z;h]eb?C2F|^iZu.vix,hZq3ah!.(?C2F|QOu!5ShXM:2<BaY?C2F|P", 13494, 2713, 49, 25, 61), He;
(function(e) {
  e[e.VALUE_LENGTH = 49152] = "VALUE_LENGTH", e[e.FLAG13 = 8192] = "FLAG13", e[e.BRANCH_LENGTH = 8064] = "BRANCH_LENGTH", e[e.JUMP_TABLE = 127] = "JUMP_TABLE", e[e.VALUE_MASK = 8191] = "VALUE_MASK";
})(He || (He = {}));
function rn(e) {
  "@babel/helpers - typeof";
  return rn = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, rn(e);
}
function Wd(e, t) {
  if (rn(e) != "object" || !e) return e;
  var n = e[Symbol.toPrimitive];
  if (n !== void 0) {
    var a = n.call(e, t);
    if (rn(a) != "object") return a;
    throw TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function Hd(e) {
  var t = Wd(e, "string");
  return rn(t) == "symbol" ? t : t + "";
}
function G(e, t, n) {
  return (t = Hd(t)) in e ? Object.defineProperty(e, t, {
    value: n,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = n, e;
}
var Ye;
(function(e) {
  e[e.AMP = 38] = "AMP", e[e.NUM = 35] = "NUM", e[e.SEMI = 59] = "SEMI", e[e.EQUALS = 61] = "EQUALS", e[e.ZERO = 48] = "ZERO", e[e.NINE = 57] = "NINE", e[e.LOWER_A = 97] = "LOWER_A", e[e.LOWER_X = 120] = "LOWER_X";
})(Ye || (Ye = {}));
var _n = 32, is = 21, Kd = 2097151, fa = 2047, ss = 0;
function Jd(e) {
  let t = e >>> is;
  return t === fa ? ss : t;
}
function Zd(e) {
  return e - Ye.ZERO >>> 0 <= 9;
}
function Gd(e) {
  return (e | _n) - Ye.LOWER_A >>> 0 <= 5;
}
function Xd(e) {
  return (e | _n) - Ye.LOWER_A >>> 0 <= 25;
}
var qr;
(function(e) {
  e[e.EntityStart = 0] = "EntityStart", e[e.NumericStart = 1] = "NumericStart", e[e.NumericDecimal = 2] = "NumericDecimal", e[e.NumericHex = 3] = "NumericHex", e[e.NamedEntity = 4] = "NamedEntity";
})(qr || (qr = {}));
var yr;
(function(e) {
  e[e.Legacy = 0] = "Legacy", e[e.Strict = 1] = "Strict", e[e.Attribute = 2] = "Attribute";
})(yr || (yr = {}));
function Yd(e, t, n, a) {
  let r = (t & He.BRANCH_LENGTH) >> 7, i = t & He.JUMP_TABLE;
  if (i) {
    if (r === 0) return a === i ? n : -1;
    let c = a - i;
    if (c >>> 0 >= r) return -1;
    let d = e[n + c];
    return d === 0 ? -1 : n + r + d - 1 & 65535;
  }
  if (r === 0) return -1;
  let o = r + 1 >> 1, s = n + o + r;
  for (let c = 0; c < r; c++) {
    let d = e[n + (c >> 1)] >> ((c & 1) << 3) & 255;
    if (d === a) return s + e[n + o + c] & 65535;
    if (d > a) return -1;
  }
  return -1;
}
function wr(e, t, n) {
  return n === 1 ? String.fromCharCode(e[t] & He.VALUE_MASK) : n === 2 ? String.fromCharCode(e[t + 1]) : String.fromCharCode(e[t + 1], e[t + 2]);
}
function Vd(e, t, n) {
  let a = t + 1, r = 0, i = a;
  if (a < n && (e.charCodeAt(a) | _n) === Ye.LOWER_X) for (a += 1, i = a; a < n; ) {
    let s = e.charCodeAt(a);
    if (Zd(s)) r = r * 16 + (s - Ye.ZERO);
    else if (Gd(s)) r = r * 16 + ((s | _n) - Ye.LOWER_A + 10);
    else break;
    a += 1;
  }
  else for (; a < n; ) {
    let s = e.charCodeAt(a) - Ye.ZERO;
    if (s >>> 0 > 9) break;
    r = r * 10 + s, a += 1;
  }
  if (a === i) return 0;
  a < n && e.charCodeAt(a) === Ye.SEMI && (a += 1), r > 1114111 && (r = 1114112);
  let o = a - t;
  return o >= fa && (ss = o, o = fa), o << is | r;
}
function Qd(e, t, n) {
  let a = Ud, r = e.indexOf("&");
  if (r < 0) return e;
  let i = e.length, o = 0, s = "", c = a[0], d = c & He.JUMP_TABLE, h = (c & He.BRANCH_LENGTH) >> 7;
  do {
    let u = r + 1, g = e.charCodeAt(u), m, f;
    if (g === Ye.NUM) {
      let k = Vd(e, u, i);
      m = Jd(k), m > 0 && e.charCodeAt(u + m - 1) !== Ye.SEMI && (m = 0), f = m === 0 ? "" : Pd(k & Kd);
    } else if (Xd(g)) {
      m = 0, f = "";
      let k = g - d, b;
      if (k >>> 0 < h) {
        let C = a[1 + k];
        b = C === 0 ? -1 : h + C & 65535;
      } else b = -1;
      let y = 0, w = 0, x = b < 0 ? 0 : a[b], z = u + 1;
      e: for (; z < i; ) {
        for (; !(x & (He.VALUE_LENGTH | He.FLAG13)) && x & He.JUMP_TABLE; ) {
          let M = x & He.JUMP_TABLE, E = (x & He.BRANCH_LENGTH) >> 7;
          if (E === 0) {
            if (e.charCodeAt(z) !== M) break e;
            b += 1;
          } else {
            let q = e.charCodeAt(z) - M;
            if (q >>> 0 >= E) break e;
            let S = a[b + 1 + q];
            if (S === 0) break e;
            b = b + E + S & 65535;
          }
          if (x = a[b], z += 1, z >= i) break e;
        }
        if ((x & (He.VALUE_LENGTH | He.FLAG13)) === He.FLAG13) {
          let M = (x & He.BRANCH_LENGTH) >> 7;
          if (e.charCodeAt(z) !== (x & He.JUMP_TABLE)) break;
          z += 1;
          let E = M - 1, q = b + 1, S = 0;
          for (; S + 1 < E; S += 2) {
            let $ = a[q];
            if (e.charCodeAt(z) !== ($ & 255) || (z += 1, e.charCodeAt(z) !== ($ >> 8 & 255))) break e;
            z += 1, q += 1;
          }
          if (S < E) {
            if (e.charCodeAt(z) !== (a[q] & 255)) break;
            z += 1;
          }
          b += 1 + (M >> 1), x = a[b];
          continue;
        }
        let C = x >>> 14, v = e.charCodeAt(z);
        if (C !== 0) {
          if (v === Ye.SEMI) {
            m = z - u + 1, f = C === 1 ? String.fromCharCode(x & He.VALUE_MASK) : wr(a, b, C);
            break;
          }
          if (C === 1) break;
        }
        let R = Yd(a, x, b + (C || 1), v);
        if (R < 0) break;
        b = R, x = a[b], z += 1;
      }
      f === "" && m > 0 && (f = wr(a, y, w));
    } else m = 0, f = "";
    m === 0 || n ? r = u : (o < r && (s += e.slice(o, r)), s += f, r = o = u + m), e.charCodeAt(r) !== Ye.AMP && (r = e.indexOf("&", r));
  } while (r >= 0);
  return s + e.slice(o);
}
function os(e) {
  return Qd(e, !0, !1);
}
var eu = /* @__PURE__ */ Dn({
  arrayReplaceAt: () => tu,
  asciiTrim: () => Mn,
  callable: () => ls,
  escapeHtml: () => Ft,
  escapeRE: () => uu,
  fromCodePoint: () => sn,
  isMdAsciiPunct: () => cn,
  isPunctChar: () => ds,
  isPunctCharCode: () => ln,
  isSpace: () => Ie,
  isValidEntityCode: () => Aa,
  isWhiteSpace: () => on,
  lib: () => hu,
  normalizeReference: () => Tn,
  unescapeAll: () => Kt,
  unescapeMd: () => iu
});
function ls(e) {
  let t = function(...n) {
    return Reflect.construct(e, n, new.target && new.target !== t ? new.target : e);
  };
  return Object.defineProperty(t, "name", { value: e.name }), Object.setPrototypeOf(t, e), t.prototype = e.prototype, t;
}
function tu(e, t, n) {
  return [].concat(e.slice(0, t), n, e.slice(t + 1));
}
function Aa(e) {
  return !(e >= 55296 && e <= 57343 || e >= 64976 && e <= 65007 || (e & 65535) == 65535 || (e & 65535) == 65534 || e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e >= 127 && e <= 159 || e > 1114111);
}
function sn(e) {
  if (e > 65535) {
    e -= 65536;
    let t = 55296 + (e >> 10), n = 56320 + (e & 1023);
    return String.fromCharCode(t, n);
  }
  return String.fromCharCode(e);
}
var cs = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, nu = RegExp(`${cs.source}|&([a-z#][a-z0-9]{1,31});`, "gi"), au = /^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;
function ru(e, t) {
  if (t.charCodeAt(0) === 35 && au.test(t)) {
    let a = t[1].toLowerCase() === "x" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
    return Aa(a) ? sn(a) : e;
  }
  let n = os(e);
  return n === e ? e : n;
}
function iu(e) {
  return e.indexOf("\\") < 0 ? e : e.replace(cs, "$1");
}
function Kt(e) {
  return e.indexOf("\\") < 0 && e.indexOf("&") < 0 ? e : e.replace(nu, function(t, n, a) {
    return n || ru(t, a);
  });
}
var su = /[&<>"]/, ou = /[&<>"]/g, lu = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};
function cu(e) {
  return lu[e];
}
function Ft(e) {
  return su.test(e) ? e.replace(ou, cu) : e;
}
var du = /[.?*+^$[\]\\(){}|-]/g;
function uu(e) {
  return e.replace(du, "\\$&");
}
function Ie(e) {
  switch (e) {
    case 9:
    case 32:
      return !0;
  }
  return !1;
}
function on(e) {
  if (e >= 8192 && e <= 8202) return !0;
  switch (e) {
    case 9:
    case 10:
    case 11:
    case 12:
    case 13:
    case 32:
    case 160:
    case 5760:
    case 8239:
    case 8287:
    case 12288:
      return !0;
  }
  return !1;
}
function ds(e) {
  return Ra.test(e) || as.test(e);
}
function ln(e) {
  return ds(sn(e));
}
function cn(e) {
  switch (e) {
    case 33:
    case 34:
    case 35:
    case 36:
    case 37:
    case 38:
    case 39:
    case 40:
    case 41:
    case 42:
    case 43:
    case 44:
    case 45:
    case 46:
    case 47:
    case 58:
    case 59:
    case 60:
    case 61:
    case 62:
    case 63:
    case 64:
    case 91:
    case 92:
    case 93:
    case 94:
    case 95:
    case 96:
    case 123:
    case 124:
    case 125:
    case 126:
      return !0;
    default:
      return !1;
  }
}
function Tn(e) {
  return e = e.trim().replace(/\s+/g, " "), e.toLowerCase().toUpperCase();
}
function xr(e) {
  return e === 32 || e === 9 || e === 10 || e === 13;
}
function Mn(e) {
  let t = 0;
  for (; t < e.length && xr(e.charCodeAt(t)); t++) ;
  let n = e.length - 1;
  for (; n >= t && xr(e.charCodeAt(n)); n--) ;
  return e.slice(t, n + 1);
}
var hu = {
  mdurl: Fd,
  ucmicro: Id
};
function pu(e, t, n) {
  let a, r, i, o, s = e.posMax, c = e.pos;
  for (e.pos = t + 1, a = 1; e.pos < s; ) {
    if (i = e.src.charCodeAt(e.pos), i === 93 && (a--, a === 0)) {
      r = !0;
      break;
    }
    if (o = e.pos, e.md.inline.skipToken(e), i === 91) {
      if (o === e.pos - 1) a++;
      else if (n) return e.pos = c, -1;
    }
  }
  let d = -1;
  return r && (d = e.pos), e.pos = c, d;
}
function fu(e, t, n) {
  let a, r = t, i = {
    ok: !1,
    pos: 0,
    str: ""
  };
  if (e.charCodeAt(r) === 60) {
    for (r++; r < n; ) {
      if (a = e.charCodeAt(r), a === 10 || a === 60) return i;
      if (a === 62) return i.pos = r + 1, i.str = Kt(e.slice(t + 1, r)), i.ok = !0, i;
      a === 92 && r + 1 < n ? r += 2 : r++;
    }
    return i;
  }
  let o = 0;
  for (; r < n && (a = e.charCodeAt(r), !(a === 32 || a < 32 || a === 127)); ) if (a === 92 && r + 1 < n) {
    if (e.charCodeAt(r + 1) === 32) {
      r++;
      continue;
    }
    r += 2;
  } else {
    if (a === 40 && (o++, o > 32)) return i;
    if (a === 41) {
      if (o === 0) break;
      o--;
    }
    r++;
  }
  return t === r || o !== 0 || (i.str = Kt(e.slice(t, r)), i.pos = r, i.ok = !0), i;
}
function gu(e, t, n, a) {
  let r, i = t, o = {
    ok: !1,
    can_continue: !1,
    pos: 0,
    str: "",
    marker: 0
  };
  if (a) o.str = a.str, o.marker = a.marker;
  else {
    if (i >= n) return o;
    let s = e.charCodeAt(i);
    if (s !== 34 && s !== 39 && s !== 40) return o;
    t++, i++, s === 40 && (s = 41), o.marker = s;
  }
  for (; i < n; ) {
    if (r = e.charCodeAt(i), r === o.marker) return o.pos = i + 1, o.str += Kt(e.slice(t, i)), o.ok = !0, o;
    if (r === 40 && o.marker === 41) return o;
    r === 92 && i + 1 < n && i++, i++;
  }
  return o.can_continue = !0, o.str += Kt(e.slice(t, i)), o;
}
var mu = /* @__PURE__ */ Dn({
  parseLinkDestination: () => fu,
  parseLinkLabel: () => pu,
  parseLinkTitle: () => gu
}), It = class {
  constructor(e, t, n) {
    G(this, "map", null), G(this, "level", 0), G(this, "children", null), G(this, "content", ""), G(this, "markup", ""), G(this, "info", ""), G(this, "block", !1), G(this, "hidden", !1), this.type = e, this.tag = t, this.attrs = null, this.nesting = n, this.meta = null;
  }
  attrIndex(e) {
    if (!this.attrs) return -1;
    let t = this.attrs;
    for (let n = 0, a = t.length; n < a; n++) if (t[n][0] === e) return n;
    return -1;
  }
  attrPush(e) {
    this.attrs ? this.attrs.push(e) : this.attrs = [e];
  }
  attrSet(e, t) {
    let n = this.attrIndex(e), a = [e, t];
    n < 0 ? this.attrPush(a) : this.attrs[n] = a;
  }
  attrGet(e) {
    let t = this.attrIndex(e), n = null;
    return t >= 0 && (n = this.attrs[t][1]), n;
  }
  attrJoin(e, t) {
    let n = this.attrIndex(e);
    n < 0 ? this.attrPush([e, t]) : this.attrs[n][1] = `${this.attrs[n][1]} ${t}`;
  }
}, dn = class {
  constructor() {
    G(this, "__rules__", []), G(this, "__cache__", null);
  }
  __find__(e) {
    for (let t = 0; t < this.__rules__.length; t++) if (this.__rules__[t].name === e) return t;
    return -1;
  }
  __compile__() {
    let e = /* @__PURE__ */ new Set();
    this.__rules__.forEach((t) => {
      t.enabled && t.alt.forEach((n) => {
        n && e.add(n);
      });
    }), this.__cache__ = /* @__PURE__ */ Object.create(null), this.__cache__[""] = [], this.__rules__.forEach((t) => {
      t.enabled && this.__cache__[""].push(t.fn);
    }), e.forEach((t) => {
      this.__cache__[t] = [], this.__rules__.forEach((n) => {
        n.enabled && n.alt.indexOf(t) >= 0 && this.__cache__[t].push(n.fn);
      });
    });
  }
  at(e, t, n = {}) {
    let a = this.__find__(e);
    if (a === -1) throw Error(`Parser rule not found: ${e}`);
    this.__rules__[a].fn = t, this.__rules__[a].alt = n.alt || [], this.__cache__ = null;
  }
  before(e, t, n, a = {}) {
    let r = this.__find__(e);
    if (r === -1) throw Error(`Parser rule not found: ${e}`);
    this.__rules__.splice(r, 0, {
      name: t,
      enabled: !0,
      fn: n,
      alt: a.alt || []
    }), this.__cache__ = null;
  }
  after(e, t, n, a = {}) {
    let r = this.__find__(e);
    if (r === -1) throw Error(`Parser rule not found: ${e}`);
    this.__rules__.splice(r + 1, 0, {
      name: t,
      enabled: !0,
      fn: n,
      alt: a.alt || []
    }), this.__cache__ = null;
  }
  push(e, t, n = {}) {
    this.__rules__.push({
      name: e,
      enabled: !0,
      fn: t,
      alt: n.alt || []
    }), this.__cache__ = null;
  }
  enable(e, t = !1) {
    Array.isArray(e) || (e = [e]);
    let n = [];
    return e.forEach((a) => {
      let r = this.__find__(a);
      if (r < 0) {
        if (t) return;
        throw Error(`Rules manager: invalid rule name ${a}`);
      }
      this.__rules__[r].enabled = !0, n.push(a);
    }), this.__cache__ = null, n;
  }
  enableOnly(e, t = !1) {
    Array.isArray(e) || (e = [e]), this.__rules__.forEach((n) => {
      n.enabled = !1;
    }), this.enable(e, t);
  }
  disable(e, t = !1) {
    Array.isArray(e) || (e = [e]);
    let n = [];
    return e.forEach((a) => {
      let r = this.__find__(a);
      if (r < 0) {
        if (t) return;
        throw Error(`Rules manager: invalid rule name ${a}`);
      }
      this.__rules__[r].enabled = !1, n.push(a);
    }), this.__cache__ = null, n;
  }
  getRules(e) {
    return this.__cache__ || this.__compile__(), this.__cache__[e] || [];
  }
}, ct = {};
ct.code_inline = function(e, t, n, a, r) {
  let i = e[t];
  return `<code${r.renderAttrs(i)}>${Ft(i.content)}</code>`;
}, ct.code_block = function(e, t, n, a, r) {
  let i = e[t];
  return `<pre${r.renderAttrs(i)}><code>${Ft(e[t].content)}</code></pre>
`;
}, ct.fence = function(e, t, n, a, r) {
  let i = e[t], o = i.info ? Kt(i.info).trim() : "", s = "", c = "";
  if (o) {
    let h = o.split(/(\s+)/g);
    s = h[0], c = h.slice(2).join("");
  }
  let d;
  if (d = n.highlight && n.highlight(i.content, s, c) || Ft(i.content), d.indexOf("<pre") === 0) return d + `
`;
  if (o) {
    let h = i.attrIndex("class"), u = i.attrs ? i.attrs.slice() : [];
    h < 0 ? u.push(["class", `${n.langPrefix}${s}`]) : (u[h] = [u[h][0], u[h][1]], u[h][1] += ` ${n.langPrefix}${s}`);
    let g = { attrs: u };
    return `<pre><code${r.renderAttrs(g)}>${d}</code></pre>
`;
  }
  return `<pre><code${r.renderAttrs(i)}>${d}</code></pre>
`;
}, ct.image = function(e, t, n, a, r) {
  let i = e[t];
  return i.attrs[i.attrIndex("alt")][1] = r.renderInlineAsText(i.children, n, a), r.renderToken(e, t, n);
}, ct.hardbreak = function(e, t, n) {
  return n.xhtmlOut ? `<br />
` : `<br>
`;
}, ct.softbreak = function(e, t, n) {
  return n.breaks ? n.xhtmlOut ? `<br />
` : `<br>
` : `
`;
}, ct.text = function(e, t) {
  return Ft(e[t].content);
}, ct.html_block = function(e, t) {
  return e[t].content;
}, ct.html_inline = function(e, t) {
  return e[t].content;
};
var us = class {
  constructor() {
    G(this, "rules", Object.assign({}, ct));
  }
  renderAttrs(e) {
    let t, n, a;
    if (!e.attrs) return "";
    for (a = "", t = 0, n = e.attrs.length; t < n; t++) a += ` ${Ft(e.attrs[t][0])}="${Ft(String(e.attrs[t][1]))}"`;
    return a;
  }
  renderToken(e, t, n) {
    let a = e[t], r = "";
    if (a.hidden) return "";
    let i = t - 1;
    for (; i >= 0 && e[i].hidden && e[i].nesting === 0; ) i--;
    a.block && a.nesting !== -1 && i >= 0 && e[i].hidden && e[i].nesting === -1 && (r += `
`), r += (a.nesting === -1 ? "</" : "<") + a.tag, r += this.renderAttrs(a), a.nesting === 0 && n.xhtmlOut && (r += " /");
    let o = !1;
    if (a.block && (o = !0, a.nesting === 1)) {
      let s = t + 1;
      for (; s < e.length && e[s].hidden && e[s].nesting === 0; ) s++;
      if (s < e.length) {
        let c = e[s];
        (c.type === "inline" || c.hidden || c.nesting === -1 && c.tag === a.tag) && (o = !1);
      }
    }
    return r += o ? `>
` : ">", r;
  }
  renderInline(e, t, n) {
    let a = "", r = this.rules;
    for (let i = 0, o = e.length; i < o; i++) {
      let s = e[i].type;
      r[s] === void 0 ? a += this.renderToken(e, i, t) : a += r[s](e, i, t, n, this);
    }
    return a;
  }
  renderInlineAsText(e, t, n) {
    let a = "";
    for (let r = 0, i = e.length; r < i; r++) switch (e[r].type) {
      case "text":
      case "code_inline":
        a += e[r].content;
        break;
      case "image":
        a += this.renderInlineAsText(e[r].children, t, n);
        break;
      case "html_inline":
      case "html_block":
        a += e[r].content;
        break;
      case "softbreak":
      case "hardbreak":
        a += `
`;
    }
    return a;
  }
  render(e, t, n) {
    let a = "", r = this.rules;
    for (let i = 0, o = e.length; i < o; i++) {
      let s = e[i].type;
      s === "inline" ? a += this.renderInline(e[i].children, t, n) : r[s] === void 0 ? a += this.renderToken(e, i, t) : a += r[s](e, i, t, n, this);
    }
    return a;
  }
}, hs = class {
  constructor(e, t, n) {
    G(this, "tokens", []), G(this, "inlineMode", !1), G(this, "Token", It), this.src = e, this.env = n, this.md = t;
  }
}, bu = /\r\n?/g, vu = /\0/g;
function zu(e) {
  let t;
  t = e.src.replace(bu, `
`), t = t.replace(vu, "�"), e.src = t;
}
function ku(e) {
  let t;
  e.inlineMode ? (t = new e.Token("inline", "", 0), t.content = e.src, t.map = [0, 1], t.children = [], e.tokens.push(t)) : e.md.block.parse(e.src, e.md, e.env, e.tokens);
}
function qu(e) {
  let t = e.tokens, n = 0;
  for (let a = 0; a < t.length; a++) t[a].type !== "reference_definition" && (a !== n && (t[n] = t[a]), n++);
  t.length !== n && (t.length = n);
}
function yu(e) {
  let t = e.tokens;
  for (let n = 0, a = t.length; n < a; n++) {
    let r = t[n];
    r.type === "inline" && e.md.inline.parse(r.content, e.md, e.env, r.children);
  }
}
function wu(e) {
  return /^<a[>\s]/i.test(e);
}
function xu(e) {
  return /^<\/a\s*>/i.test(e);
}
function _u(e) {
  let t = e.tokens;
  if (e.md.options.linkify) for (let n = 0, a = t.length; n < a; n++) {
    if (t[n].type !== "inline" || !e.md.linkify.test(t[n].content)) continue;
    let r = t[n].children, i = [], o = 0;
    for (let s = r.length - 1; s >= 0; s--) {
      let c = r[s];
      if (c.type === "link_close") for (s--; r[s].level !== c.level && r[s].type !== "link_open"; ) s--;
      else if (c.type === "html_inline" && (wu(c.content) && o > 0 && o--, xu(c.content) && o++), !(o > 0) && c.type === "text" && e.md.linkify.test(c.content)) {
        let d = c.content, h = e.md.linkify.match(d), u = [], g = c.level, m = 0;
        h.length > 0 && h[0].index === 0 && s > 0 && r[s - 1].type === "text_special" && (h = h.slice(1));
        for (let f = 0; f < h.length; f++) {
          let k = h[f].url, b = e.md.normalizeLink(k);
          if (!e.md.validateLink(b)) continue;
          let y = h[f].text;
          y = h[f].schema ? h[f].schema === "mailto:" && !/^mailto:/i.test(y) ? e.md.normalizeLinkText(`mailto:${y}`).replace(/^mailto:/, "") : e.md.normalizeLinkText(y) : e.md.normalizeLinkText(`http://${y}`).replace(/^http:\/\//, "");
          let w = h[f].index;
          if (w > m) {
            let v = new e.Token("text", "", 0);
            v.content = d.slice(m, w), v.level = g, u.push(v);
          }
          let x = new e.Token("link_open", "a", 1);
          x.attrs = [["href", b]], x.level = g++, x.markup = "linkify", x.info = "auto", u.push(x);
          let z = new e.Token("text", "", 0);
          z.content = y, z.level = g, u.push(z);
          let C = new e.Token("link_close", "a", -1);
          C.level = --g, C.markup = "linkify", C.info = "auto", u.push(C), m = h[f].lastIndex;
        }
        if (m < d.length) {
          let f = new e.Token("text", "", 0);
          f.content = d.slice(m), f.level = g, u.push(f);
        }
        i.push({
          index: s,
          nodes: u
        });
      }
    }
    if (i.length > 0) {
      let s = r.length;
      for (let u of i) s += u.nodes.length - 1;
      let c = Array(s), d = 0, h = 0;
      i.reverse();
      for (let u = 0; u < r.length; u++) {
        let g = i[d];
        if ((g == null ? void 0 : g.index) === u) {
          for (let m of g.nodes) c[h++] = m;
          d++;
        } else c[h++] = r[u];
      }
      t[n].children = c;
    }
  }
}
var ps = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/, Cu = /\((c|tm|r)\)/i, Nu = /\((c|tm|r)\)/gi, Eu = {
  c: "©",
  r: "®",
  tm: "™"
};
function Ru(e, t) {
  return Eu[t.toLowerCase()];
}
function Au(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && (a.content = a.content.replace(Nu, Ru)), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function Su(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && ps.test(a.content) && (a.content = a.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/gm, "$1—").replace(/(^|\s)--(?=\s|$)/gm, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, "$1–")), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function Du(e) {
  let t;
  if (e.md.options.typographer) for (t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && (Cu.test(e.tokens[t].content) && Au(e.tokens[t].children), ps.test(e.tokens[t].content) && Su(e.tokens[t].children));
}
var Tu = /['"]/, _r = /['"]/g, Cr = "’", Mu = 1e3;
function Nr(e, t, n) {
  for (; e.length > n; ) {
    let a = e.pop();
    a.isSingleQuote ? t.single = a.prevSameQuoteIdx : t.double = a.prevSameQuoteIdx;
  }
}
function mn(e, t, n, a) {
  e[t] || (e[t] = []), e[t].push({
    pos: n,
    ch: a
  });
}
function Fu(e, t) {
  let n = "", a = 0;
  t.sort((r, i) => r.pos - i.pos);
  for (let r = 0; r < t.length; r++) {
    let i = t[r];
    n += e.slice(a, i.pos) + i.ch, a = i.pos + 1;
  }
  return n + e.slice(a);
}
function Iu(e, t) {
  let n, a = [], r = {
    single: -1,
    double: -1
  }, i = {};
  for (let o = 0; o < e.length; o++) {
    let s = e[o], c = e[o].level;
    for (n = a.length - 1; n >= 0 && !(a[n].level <= c); n--) ;
    if (Nr(a, r, n + 1), s.type !== "text") continue;
    let d = s.content, h = 0, u = d.length;
    e: for (; h < u; ) {
      _r.lastIndex = h;
      let g = _r.exec(d);
      if (!g) break;
      let m = !0, f = !0;
      h = g.index + 1;
      let k = g[0] === "'", b = 32;
      if (g.index - 1 >= 0) b = d.charCodeAt(g.index - 1);
      else for (n = o - 1; n >= 0 && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n--) if (e[n].content) {
        b = e[n].content.charCodeAt(e[n].content.length - 1);
        break;
      }
      let y = 32;
      if (h < u) y = d.charCodeAt(h);
      else for (n = o + 1; n < e.length && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n++) if (e[n].content) {
        y = e[n].content.charCodeAt(0);
        break;
      }
      let w = cn(b) || ln(b), x = cn(y) || ln(y), z = on(b), C = on(y);
      if (C ? m = !1 : x && (z || w || (m = !1)), z ? f = !1 : w && (C || x || (f = !1)), y === 34 && g[0] === '"' && b >= 48 && b <= 57 && (f = m = !1), m && f && (m = w, f = x), !m && !f) k && mn(i, o, g.index, Cr);
      else {
        if (f && (n = k ? r.single : r.double, n >= 0 && a[n].level === c)) {
          let v = a[n], R, M;
          k ? (R = t.md.options.quotes[2], M = t.md.options.quotes[3]) : (R = t.md.options.quotes[0], M = t.md.options.quotes[1]), mn(i, o, g.index, M), mn(i, v.tokenIdx, v.contentPos, R), Nr(a, r, n);
          continue e;
        }
        if (m) {
          if (a.length >= Mu) return;
          a.push({
            tokenIdx: o,
            contentPos: g.index,
            isSingleQuote: k,
            level: c,
            prevSameQuoteIdx: k ? r.single : r.double
          }), k ? r.single = a.length - 1 : r.double = a.length - 1;
        } else f && k && mn(i, o, g.index, Cr);
      }
    }
  }
  Object.keys(i).forEach(function(o) {
    let s = Number(o);
    e[s].content = Fu(e[s].content, i[o]);
  });
}
function Ou(e) {
  if (e.md.options.typographer) for (let t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && Tu.test(e.tokens[t].content) && Iu(e.tokens[t].children, e);
}
function Lu(e) {
  let t, n, a = e.length;
  for (t = 0; t < a; t++) e[t].type === "text_special" && (e[t].type = "text");
  for (t = n = 0; t < a; t++) e[t].type === "text" && t + 1 < a && e[t + 1].type === "text" ? e[t + 1].content = e[t].content + e[t + 1].content : (t !== n && (e[n] = e[t]), n++);
  t !== n && (e.length = n);
}
function $u(e) {
  let t, n, a = e.tokens, r = a.length;
  for (let i = 0; i < r; i++) {
    if (a[i].type !== "inline") continue;
    let o = a[i].children, s = o.length;
    for (t = 0; t < s; t++) o[t].type === "text_special" && (o[t].type = "text"), o[t].children && Lu(o[t].children);
    for (t = n = 0; t < s; t++) o[t].type === "text" && t + 1 < s && o[t + 1].type === "text" ? o[t + 1].content = o[t].content + o[t + 1].content : (t !== n && (o[n] = o[t]), n++);
    t !== n && (o.length = n);
  }
}
var Un = [
  ["normalize", zu],
  ["block", ku],
  ["strip_references", qu],
  ["inline", yu],
  ["linkify", _u],
  ["replacements", Du],
  ["smartquotes", Ou],
  ["text_join", $u]
], fs = class {
  constructor() {
    G(this, "ruler", new dn()), G(this, "State", hs);
    for (let e = 0; e < Un.length; e++) this.ruler.push(Un[e][0], Un[e][1]);
  }
  process(e) {
    let t = this.ruler.getRules("");
    for (let n = 0, a = t.length; n < a; n++) t[n](e);
  }
}, gs = class {
  constructor(e, t, n, a) {
    G(this, "bMarks", []), G(this, "eMarks", []), G(this, "tShift", []), G(this, "sCount", []), G(this, "bsCount", []), G(this, "blkIndent", 0), G(this, "line", 0), G(this, "lineMax", 0), G(this, "tight", !1), G(this, "listIndent", -1), G(this, "parentType", "root"), G(this, "level", 0), G(this, "Token", It), this.src = e, this.md = t, this.env = n, this.tokens = a;
    let r = this.src;
    for (let i = 0, o = 0, s = 0, c = 0, d = r.length, h = !1; o < d; o++) {
      let u = r.charCodeAt(o);
      if (!h) {
        if (Ie(u)) {
          s++, u === 9 ? c += 4 - c % 4 : c++;
          continue;
        }
        h = !0;
      }
      (u === 10 || o === d - 1) && (u !== 10 && o++, this.bMarks.push(i), this.eMarks.push(o), this.tShift.push(s), this.sCount.push(c), this.bsCount.push(0), h = !1, s = 0, c = 0, i = o + 1);
    }
    this.bMarks.push(r.length), this.eMarks.push(r.length), this.tShift.push(0), this.sCount.push(0), this.bsCount.push(0), this.lineMax = this.bMarks.length - 1;
  }
  push(e, t, n) {
    let a = new It(e, t, n);
    return a.block = !0, n < 0 && this.level--, a.level = this.level, n > 0 && this.level++, this.tokens.push(a), a;
  }
  isEmpty(e) {
    return this.bMarks[e] + this.tShift[e] >= this.eMarks[e];
  }
  skipEmptyLines(e) {
    for (let t = this.lineMax; e < t && !(this.bMarks[e] + this.tShift[e] < this.eMarks[e]); e++) ;
    return e;
  }
  skipSpaces(e) {
    for (let t = this.src.length; e < t && Ie(this.src.charCodeAt(e)); e++) ;
    return e;
  }
  skipSpacesBack(e, t) {
    if (e <= t) return e;
    for (; e > t; ) if (!Ie(this.src.charCodeAt(--e))) return e + 1;
    return e;
  }
  skipChars(e, t) {
    for (let n = this.src.length; e < n && this.src.charCodeAt(e) === t; e++) ;
    return e;
  }
  skipCharsBack(e, t, n) {
    if (e <= n) return e;
    for (; e > n; ) if (t !== this.src.charCodeAt(--e)) return e + 1;
    return e;
  }
  getLines(e, t, n, a) {
    if (e >= t) return "";
    let r = Array(t - e);
    for (let i = 0, o = e; o < t; o++, i++) {
      let s = 0, c = this.bMarks[o], d = c, h;
      for (h = o + 1 < t || a ? this.eMarks[o] + 1 : this.eMarks[o]; d < h && s < n; ) {
        let u = this.src.charCodeAt(d);
        if (Ie(u)) u === 9 ? s += 4 - (s + this.bsCount[o]) % 4 : s++;
        else if (d - c < this.tShift[o]) s++;
        else break;
        d++;
      }
      s > n ? r[i] = Array(s - n + 1).join(" ") + this.src.slice(d, h) : r[i] = this.src.slice(d, h);
    }
    return r.join("");
  }
}, Bu = 65536;
function Wn(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
  return e.src.slice(n, a);
}
function Er(e) {
  let t = [], n = e.length, a = 0, r = e.charCodeAt(a), i = !1, o = 0, s = "";
  for (; a < n; ) r === 124 && (i ? (s += e.substring(o, a - 1), o = a) : (t.push(s + e.substring(o, a)), s = "", o = a + 1)), i = r === 92, a++, r = e.charCodeAt(a);
  return t.push(s + e.substring(o)), t;
}
function Pu(e, t, n, a) {
  if (t + 2 > n) return !1;
  let r = t + 1;
  if (e.sCount[r] < e.blkIndent || e.sCount[r] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[r] + e.tShift[r];
  if (i >= e.eMarks[r]) return !1;
  let o = e.src.charCodeAt(i++);
  if (o !== 124 && o !== 45 && o !== 58 || i >= e.eMarks[r]) return !1;
  let s = e.src.charCodeAt(i++);
  if (s !== 124 && s !== 45 && s !== 58 && !Ie(s) || o === 45 && Ie(s)) return !1;
  for (; i < e.eMarks[r]; ) {
    let z = e.src.charCodeAt(i);
    if (z !== 124 && z !== 45 && z !== 58 && !Ie(z)) return !1;
    i++;
  }
  let c = Wn(e, t + 1), d = c.split("|"), h = [];
  for (let z = 0; z < d.length; z++) {
    let C = d[z].trim();
    if (!C) {
      if (z === 0 || z === d.length - 1) continue;
      return !1;
    }
    if (!/^:?-+:?$/.test(C)) return !1;
    C.charCodeAt(C.length - 1) === 58 ? h.push(C.charCodeAt(0) === 58 ? "center" : "right") : C.charCodeAt(0) === 58 ? h.push("left") : h.push("");
  }
  if (c = Wn(e, t).trim(), c.indexOf("|") === -1 || e.sCount[t] - e.blkIndent >= 4) return !1;
  d = Er(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop();
  let u = d.length;
  if (u === 0 || u !== h.length) return !1;
  if (a) return !0;
  let g = e.parentType;
  e.parentType = "table";
  let m = e.md.block.ruler.getRules("blockquote"), f = e.push("table_open", "table", 1), k = [t, 0];
  f.map = k;
  let b = e.push("thead_open", "thead", 1);
  b.map = [t, t + 1];
  let y = e.push("tr_open", "tr", 1);
  y.map = [t, t + 1];
  for (let z = 0; z < d.length; z++) {
    let C = e.push("th_open", "th", 1);
    h[z] && (C.attrs = [["style", `text-align:${h[z]}`]]);
    let v = e.push("inline", "", 0);
    v.content = d[z].trim(), v.children = [], e.push("th_close", "th", -1);
  }
  e.push("tr_close", "tr", -1), e.push("thead_close", "thead", -1);
  let w, x = 0;
  for (r = t + 2; r < n && !(e.sCount[r] < e.blkIndent); r++) {
    let z = !1;
    for (let v = 0, R = m.length; v < R; v++) if (m[v](e, r, n, !0)) {
      z = !0;
      break;
    }
    if (z || (c = Wn(e, r).trim(), !c) || e.sCount[r] - e.blkIndent >= 4 || (d = Er(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop(), x += u - d.length, x > Bu)) break;
    if (r === t + 2) {
      let v = e.push("tbody_open", "tbody", 1);
      v.map = w = [t + 2, 0];
    }
    let C = e.push("tr_open", "tr", 1);
    C.map = [r, r + 1];
    for (let v = 0; v < u; v++) {
      let R = e.push("td_open", "td", 1);
      h[v] && (R.attrs = [["style", `text-align:${h[v]}`]]);
      let M = e.push("inline", "", 0);
      M.content = d[v] ? d[v].trim() : "", M.children = [], e.push("td_close", "td", -1);
    }
    e.push("tr_close", "tr", -1);
  }
  return w && (e.push("tbody_close", "tbody", -1), w[1] = r), e.push("table_close", "table", -1), k[1] = r, e.parentType = g, e.line = r, !0;
}
function ju(e, t, n) {
  if (e.sCount[t] - e.blkIndent < 4) return !1;
  let a = t + 1, r = a;
  for (; a < n; ) if (e.isEmpty(a)) a++;
  else if (e.sCount[a] - e.blkIndent >= 4) a++, r = a;
  else break;
  e.line = r;
  let i = e.push("code_block", "code", 0);
  return i.content = e.getLines(t, r, 4 + e.blkIndent, !1) + `
`, i.map = [t, e.line], !0;
}
function Uu(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || r + 3 > i) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 126 && o !== 96) return !1;
  let s = r;
  r = e.skipChars(r, o);
  let c = r - s;
  if (c < 3) return !1;
  let d = e.src.slice(s, r), h = e.src.slice(r, i);
  if (o === 96 && h.indexOf(String.fromCharCode(o)) >= 0) return !1;
  if (a) return !0;
  let u = t, g = !1;
  for (; u++, !(u >= n || (r = s = e.bMarks[u] + e.tShift[u], i = e.eMarks[u], r < i && e.sCount[u] < e.blkIndent)); ) if (e.src.charCodeAt(r) === o && !(e.sCount[u] - e.blkIndent >= 4) && (r = e.skipChars(r, o), !(r - s < c) && (r = e.skipSpaces(r), !(r < i)))) {
    g = !0;
    break;
  }
  c = e.sCount[t], e.line = u + +!!g;
  let m = e.push("fence", "code", 0);
  return m.info = h, m.content = e.getLines(t + 1, u, c, !0), m.markup = d, m.map = [t, e.line], !0;
}
function Wu(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t], o = e.lineMax;
  if (e.sCount[t] - e.blkIndent >= 4 || e.src.charCodeAt(r) !== 62) return !1;
  if (a) return !0;
  let s = [], c = [], d = [], h = [], u = e.md.block.ruler.getRules("blockquote"), g = e.parentType;
  e.parentType = "blockquote";
  let m = !1, f;
  for (f = t; f < n; f++) {
    let x = e.sCount[f] < e.blkIndent;
    if (r = e.bMarks[f] + e.tShift[f], i = e.eMarks[f], r >= i) break;
    if (e.src.charCodeAt(r++) === 62 && !x) {
      let C = e.sCount[f] + 1, v, R;
      e.src.charCodeAt(r) === 32 ? (r++, C++, R = !1, v = !0) : e.src.charCodeAt(r) === 9 ? (v = !0, (e.bsCount[f] + C) % 4 == 3 ? (r++, C++, R = !1) : R = !0) : v = !1;
      let M = C;
      for (s.push(e.bMarks[f]), e.bMarks[f] = r; r < i; ) {
        let E = e.src.charCodeAt(r);
        if (Ie(E)) E === 9 ? M += 4 - (M + e.bsCount[f] + +!!R) % 4 : M++;
        else break;
        r++;
      }
      m = r >= i, c.push(e.bsCount[f]), e.bsCount[f] = e.sCount[f] + 1 + +!!v, d.push(e.sCount[f]), e.sCount[f] = M - C, h.push(e.tShift[f]), e.tShift[f] = r - e.bMarks[f];
      continue;
    }
    if (m) break;
    let z = !1;
    for (let C = 0, v = u.length; C < v; C++) if (u[C](e, f, n, !0)) {
      z = !0;
      break;
    }
    if (z) {
      e.lineMax = f, e.blkIndent !== 0 && (s.push(e.bMarks[f]), c.push(e.bsCount[f]), h.push(e.tShift[f]), d.push(e.sCount[f]), e.sCount[f] -= e.blkIndent);
      break;
    }
    s.push(e.bMarks[f]), c.push(e.bsCount[f]), h.push(e.tShift[f]), d.push(e.sCount[f]), e.sCount[f] = -1;
  }
  let k = e.blkIndent;
  e.blkIndent = 0;
  let b = e.push("blockquote_open", "blockquote", 1);
  b.markup = ">";
  let y = [t, 0];
  b.map = y, e.md.block.tokenize(e, t, f);
  let w = e.push("blockquote_close", "blockquote", -1);
  w.markup = ">", e.lineMax = o, e.parentType = g, y[1] = e.line;
  for (let x = 0; x < h.length; x++) e.bMarks[x + t] = s[x], e.tShift[x + t] = h[x], e.sCount[x + t] = d[x], e.bsCount[x + t] = c[x];
  return e.blkIndent = k, !0;
}
function Hu(e, t, n, a) {
  let r = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[t] + e.tShift[t], o = e.src.charCodeAt(i++);
  if (o !== 42 && o !== 45 && o !== 95) return !1;
  let s = 1;
  for (; i < r; ) {
    let d = e.src.charCodeAt(i++);
    if (d !== o && !Ie(d)) return !1;
    d === o && s++;
  }
  if (s < 3) return !1;
  if (a) return !0;
  e.line = t + 1;
  let c = e.push("hr", "hr", 0);
  return c.map = [t, e.line], c.markup = Array(s + 1).join(String.fromCharCode(o)), !0;
}
function Rr(e, t) {
  let n = e.eMarks[t], a = e.bMarks[t] + e.tShift[t], r = e.src.charCodeAt(a++);
  return r !== 42 && r !== 45 && r !== 43 || a < n && !Ie(e.src.charCodeAt(a)) ? -1 : a;
}
function Ar(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t], r = n;
  if (r + 1 >= a) return -1;
  let i = e.src.charCodeAt(r++);
  if (i < 48 || i > 57) return -1;
  for (; ; ) {
    if (r >= a) return -1;
    if (i = e.src.charCodeAt(r++), i >= 48 && i <= 57) {
      if (r - n >= 10) return -1;
    } else {
      if (i === 41 || i === 46) break;
      return -1;
    }
  }
  return r < a && (i = e.src.charCodeAt(r), !Ie(i)) ? -1 : r;
}
function Ku(e, t) {
  let n = e.level + 2;
  for (let a = t + 2, r = e.tokens.length - 2; a < r; a++) e.tokens[a].level === n && e.tokens[a].type === "paragraph_open" && (e.tokens[a + 2].hidden = !0, e.tokens[a].hidden = !0, a += 2);
}
function Ju(e, t, n, a) {
  let r, i, o, s, c = t, d = !0;
  if (e.sCount[c] - e.blkIndent >= 4 || e.listIndent >= 0 && e.sCount[c] - e.listIndent >= 4 && e.sCount[c] < e.blkIndent) return !1;
  let h = !1;
  a && e.parentType === "paragraph" && e.sCount[c] >= e.blkIndent && (h = !0);
  let u, g, m;
  if ((m = Ar(e, c)) >= 0) {
    if (u = !0, o = e.bMarks[c] + e.tShift[c], g = Number(e.src.slice(o, m - 1)), h && g !== 1) return !1;
  } else if ((m = Rr(e, c)) >= 0) u = !1;
  else return !1;
  if (h && e.skipSpaces(m) >= e.eMarks[c]) return !1;
  if (a) return !0;
  let f = e.src.charCodeAt(m - 1), k = e.tokens.length;
  u ? (s = e.push("ordered_list_open", "ol", 1), g !== 1 && (s.attrs = [["start", g]])) : s = e.push("bullet_list_open", "ul", 1);
  let b = [c, 0];
  s.map = b, s.markup = String.fromCharCode(f);
  let y = !1, w = e.md.block.ruler.getRules("list"), x = e.parentType;
  for (e.parentType = "list"; c < n; ) {
    i = m, r = e.eMarks[c];
    let z = e.sCount[c] + m - (e.bMarks[c] + e.tShift[c]), C = z;
    for (; i < r; ) {
      let F = e.src.charCodeAt(i);
      if (F === 9) C += 4 - (C + e.bsCount[c]) % 4;
      else if (F === 32) C++;
      else break;
      i++;
    }
    let v = i, R;
    R = v >= r ? 1 : C - z, R > 4 && (R = 1);
    let M = z + R;
    s = e.push("list_item_open", "li", 1), s.markup = String.fromCharCode(f);
    let E = [c, 0];
    s.map = E, u && (s.info = e.src.slice(o, m - 1));
    let q = e.tight, S = e.tShift[c], $ = e.sCount[c], P = e.listIndent;
    if (e.listIndent = e.blkIndent, e.blkIndent = M, e.tight = !0, e.tShift[c] = v - e.bMarks[c], e.sCount[c] = C, v >= r && e.isEmpty(c + 1) ? e.line = Math.min(e.line + 2, n) : e.md.block.tokenize(e, c, n), (!e.tight || y) && (d = !1), y = e.line - c > 1 && e.isEmpty(e.line - 1), e.blkIndent = e.listIndent, e.listIndent = P, e.tShift[c] = S, e.sCount[c] = $, e.tight = q, s = e.push("list_item_close", "li", -1), s.markup = String.fromCharCode(f), c = e.line, E[1] = c, c >= n || e.sCount[c] < e.blkIndent || e.sCount[c] - e.blkIndent >= 4) break;
    let D = !1;
    for (let F = 0, _ = w.length; F < _; F++) if (w[F](e, c, n, !0)) {
      D = !0;
      break;
    }
    if (D) break;
    if (u) {
      if (m = Ar(e, c), m < 0) break;
      o = e.bMarks[c] + e.tShift[c];
    } else if (m = Rr(e, c), m < 0) break;
    if (f !== e.src.charCodeAt(m - 1)) break;
  }
  return s = u ? e.push("ordered_list_close", "ol", -1) : e.push("bullet_list_close", "ul", -1), s.markup = String.fromCharCode(f), b[1] = c, e.line = c, e.parentType = x, d && Ku(e, k), !0;
}
var Hn = 999;
function Zu(e) {
  let t = e.length;
  for (let n = 0; n < e.length - 1; n++) {
    let a = e.charCodeAt(n);
    if (a < 55296 || a > 56319) continue;
    let r = e.charCodeAt(n + 1);
    r >= 56320 && r <= 57343 && (t--, n++);
  }
  return t;
}
function Yt(e, t) {
  return Math.min(e.eMarks[t] + 1, e.src.length);
}
function bn(e, t) {
  let n = e.lineMax;
  if (t >= n || e.isEmpty(t)) return -1;
  let a = !1;
  if (e.sCount[t] - e.blkIndent > 3 && (a = !0), e.sCount[t] < 0 && (a = !0), !a) {
    let r = e.md.block.ruler.getRules("reference"), i = e.parentType;
    e.parentType = "reference";
    let o = !1;
    for (let s = 0, c = r.length; s < c; s++) if (r[s](e, t, n, !0)) {
      o = !0;
      break;
    }
    if (e.parentType = i, o) return -1;
  }
  return e.bMarks[t] + e.tShift[t];
}
function Gu(e, t, n, a) {
  let r = e.src, i = e.bMarks[t] + e.tShift[t], o = t + 1;
  if (e.sCount[t] - e.blkIndent >= 4 || r.charCodeAt(i) !== 91) return !1;
  let s = Yt(e, t), c = "", d = -1, h = ++i;
  for (; i < s; ) {
    if (c.length + i - h > Hn * 2) return !1;
    let v = r.charCodeAt(i);
    if (v === 91) return !1;
    if (v === 93) {
      d = i;
      break;
    }
    if (v === 92 && (v = r.charCodeAt(++i)), v === 10 && i < s) {
      let R = bn(e, o);
      if (R < 0) return !1;
      c += r.slice(h, s), i = h = R, s = Yt(e, o++);
    } else i++;
  }
  if (d < 0 || r.charCodeAt(d + 1) !== 58 || (c += r.slice(h, d), c.length > Hn && Zu(c) > Hn)) return !1;
  for (i = d + 2; i < s; ) {
    let v = r.charCodeAt(i);
    if (v === 10) {
      let R = bn(e, o);
      if (R < 0) break;
      i = R, s = Yt(e, o++);
    } else if (Ie(v)) i++;
    else break;
  }
  let u = e.md.helpers.parseLinkDestination(r, i, s);
  if (!u.ok) return !1;
  let g = e.md.normalizeLink(u.str);
  if (!e.md.validateLink(g)) return !1;
  i = u.pos;
  let m = i, f = s, k = o;
  for (; i < s; ) {
    let v = r.charCodeAt(i);
    if (v === 10) {
      let R = bn(e, o);
      if (R < 0) break;
      i = R, s = Yt(e, o++);
    } else if (Ie(v)) i++;
    else break;
  }
  let b = i, y = e.md.helpers.parseLinkTitle(r, i, s);
  for (; y.can_continue; ) {
    let v = bn(e, o);
    if (v < 0) break;
    i = v, s = Yt(e, o++), y = e.md.helpers.parseLinkTitle(r, i, s, y);
  }
  let w;
  for (b !== m && y.ok ? (w = y.str, i = y.pos) : (w = "", i = m, s = f, o = k); i < s && Ie(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10 && w) for (w = "", i = m, s = f, o = k; i < s && Ie(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10) return !1;
  let x = Tn(c);
  if (!x) return !1;
  if (a) return !0;
  e.env.references === void 0 && (e.env.references = {}), e.env.references[x] === void 0 && (e.env.references[x] = {
    title: w,
    href: g
  });
  let z = e.push("reference_definition", "", 0);
  z.map = [t, o], z.hidden = !0;
  let C = /* @__PURE__ */ Object.create(null);
  return C.label = x, z.meta = C, e.line = o, !0;
}
var Xu = /* @__PURE__ */ "address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul".split("."), Yu = `<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^"'=<>\`\\x00-\\x20]+|'[^']*'|"[^"]*"))?)*\\s*\\/?>`, Vu = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>", ms = RegExp(`^(?:${Yu}|${Vu})`), St = [
  [
    /^<(script|pre|style|textarea)(?=(\s|>|$))/i,
    /<\/(script|pre|style|textarea)>/i,
    !0
  ],
  [
    /^<!--/,
    /-->/,
    !0
  ],
  [
    /^<\?/,
    /\?>/,
    !0
  ],
  [
    /^<![A-Za-z]/,
    />/,
    !0
  ],
  [
    /^<!\[CDATA\[/,
    /\]\]>/,
    !0
  ],
  [
    RegExp(`^</?(${Xu.join("|")})(?=(\\s|/?>|$))`, "i"),
    /^$/,
    !0
  ],
  [
    RegExp(`${ms.source}\\s*$`),
    /^$/,
    !1
  ]
];
function Qu(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || !e.md.options.html || e.src.charCodeAt(r) !== 60) return !1;
  let o = e.src.slice(r, i), s = 0;
  for (; s < St.length && !St[s][0].test(o); s++) ;
  if (s === St.length) return !1;
  if (a) return St[s][2];
  let c = t + 1, d = St[s][1].test("");
  if (!St[s][1].test(o)) {
    for (; c < n && !(e.sCount[c] < e.blkIndent && (d || !e.isEmpty(c))); c++) if (r = e.bMarks[c] + e.tShift[c], i = e.eMarks[c], o = e.src.slice(r, i), St[s][1].test(o)) {
      o.length !== 0 && c++;
      break;
    }
  }
  e.line = c;
  let h = e.push("html_block", "", 0);
  return h.map = [t, c], h.content = e.getLines(t, c, e.blkIndent, !0), !0;
}
function eh(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 35 || r >= i) return !1;
  let s = 1;
  for (o = e.src.charCodeAt(++r); o === 35 && r < i && s <= 6; ) s++, o = e.src.charCodeAt(++r);
  if (s > 6 || r < i && !Ie(o)) return !1;
  if (a) return !0;
  i = e.skipSpacesBack(i, r);
  let c = e.skipCharsBack(i, 35, r);
  c > r && Ie(e.src.charCodeAt(c - 1)) && (i = c), e.line = t + 1;
  let d = e.push("heading_open", `h${s}`, 1);
  d.markup = "########".slice(0, s), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = Mn(e.src.slice(r, i)), h.map = [t, e.line], h.children = [];
  let u = e.push("heading_close", `h${s}`, -1);
  return u.markup = "########".slice(0, s), !0;
}
function th(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph");
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let r = e.parentType;
  e.parentType = "paragraph";
  let i = 0, o, s = t + 1;
  for (; s < n && !e.isEmpty(s); s++) {
    if (e.sCount[s] - e.blkIndent > 3) continue;
    if (e.sCount[s] >= e.blkIndent) {
      let m = e.bMarks[s] + e.tShift[s], f = e.eMarks[s];
      if (m < f && (o = e.src.charCodeAt(m), (o === 45 || o === 61) && (m = e.skipChars(m, o), m = e.skipSpaces(m), m >= f))) {
        i = o === 61 ? 1 : 2;
        break;
      }
    }
    if (e.sCount[s] < 0) continue;
    let g = !1;
    for (let m = 0, f = a.length; m < f; m++) if (a[m](e, s, n, !0)) {
      g = !0;
      break;
    }
    if (g) break;
  }
  if (!i) return e.parentType = r, !1;
  let c = Mn(e.getLines(t, s, e.blkIndent, !1));
  e.line = s + 1;
  let d = e.push("heading_open", `h${i}`, 1);
  d.markup = String.fromCharCode(o), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = c, h.map = [t, e.line - 1], h.children = [];
  let u = e.push("heading_close", `h${i}`, -1);
  return u.markup = String.fromCharCode(o), e.parentType = r, !0;
}
function nh(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph"), r = e.parentType, i = t + 1;
  for (e.parentType = "paragraph"; i < n && !e.isEmpty(i); i++) {
    if (e.sCount[i] - e.blkIndent > 3 || e.sCount[i] < 0) continue;
    let d = !1;
    for (let h = 0, u = a.length; h < u; h++) if (a[h](e, i, n, !0)) {
      d = !0;
      break;
    }
    if (d) break;
  }
  let o = Mn(e.getLines(t, i, e.blkIndent, !1));
  e.line = i;
  let s = e.push("paragraph_open", "p", 1);
  s.map = [t, e.line];
  let c = e.push("inline", "", 0);
  return c.content = o, c.map = [t, e.line], c.children = [], e.push("paragraph_close", "p", -1), e.parentType = r, !0;
}
var vn = [
  [
    "table",
    Pu,
    ["paragraph", "reference"]
  ],
  ["code", ju],
  [
    "fence",
    Uu,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "blockquote",
    Wu,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "hr",
    Hu,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "list",
    Ju,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["reference", Gu],
  [
    "html_block",
    Qu,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  [
    "heading",
    eh,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["lheading", th],
  ["paragraph", nh]
], bs = class {
  constructor() {
    G(this, "ruler", new dn()), G(this, "State", gs);
    for (let e = 0; e < vn.length; e++) this.ruler.push(vn[e][0], vn[e][1], { alt: (vn[e][2] || []).slice() });
  }
  tokenize(e, t, n) {
    let a = this.ruler.getRules(""), r = a.length, i = e.md.options.maxNesting, o = t, s = !1;
    for (; o < n && (e.line = o = e.skipEmptyLines(o), !(o >= n || e.sCount[o] < e.blkIndent)); ) {
      if (e.level >= i) {
        e.line = n;
        break;
      }
      let c = e.line, d = !1;
      for (let h = 0; h < r; h++) if (d = a[h](e, o, n, !1), d) {
        if (c >= e.line) throw Error("block rule didn't increment state.line");
        break;
      }
      if (!d) throw Error("none of the block rules matched");
      e.tight = !s, e.isEmpty(e.line - 1) && (s = !0), o = e.line, o < n && e.isEmpty(o) && (s = !0, o++, e.line = o);
    }
  }
  parse(e, t, n, a) {
    if (!e) return;
    let r = new this.State(e, t, n, a);
    this.tokenize(r, r.line, r.lineMax);
  }
}, vs = class {
  constructor(e, t, n, a) {
    G(this, "pos", 0), G(this, "level", 0), G(this, "pending", ""), G(this, "pendingLevel", 0), G(this, "cache", {}), G(this, "backticks", {}), G(this, "backticksScanned", !1), G(this, "skipHtmlSpecial", !1), G(this, "linkLevel", 0), G(this, "delimiters", []), G(this, "_prev_delimiters", []), G(this, "Token", It), this.src = e, this.env = n, this.md = t, this.tokens = a, this.tokens_meta = Array(a.length), this.posMax = this.src.length;
  }
  pushPending() {
    let e = new It("text", "", 0);
    return e.content = this.pending, e.level = this.pendingLevel, this.tokens.push(e), this.pending = "", e;
  }
  push(e, t, n) {
    this.pending && this.pushPending();
    let a = new It(e, t, n), r;
    return n < 0 && (this.level--, this.delimiters = this._prev_delimiters.pop()), a.level = this.level, n > 0 && (this.level++, this._prev_delimiters.push(this.delimiters), this.delimiters = [], r = { delimiters: this.delimiters }), this.pendingLevel = this.level, this.tokens.push(a), this.tokens_meta.push(r), a;
  }
  scanDelims(e, t) {
    let n = this.posMax, a = this.src.charCodeAt(e), r;
    if (e === 0) r = 32;
    else if (e === 1) r = this.src.charCodeAt(0), (r & 63488) == 55296 && (r = 65533);
    else if (r = this.src.charCodeAt(e - 1), (r & 64512) == 56320) {
      let f = this.src.charCodeAt(e - 2);
      r = (f & 64512) == 55296 ? 65536 + (f - 55296 << 10) + (r - 56320) : 65533;
    } else (r & 64512) == 55296 && (r = 65533);
    let i = e;
    for (; i < n && this.src.charCodeAt(i) === a; ) i++;
    let o = i - e, s = i < n ? this.src.charCodeAt(i) : 32;
    if ((s & 64512) == 55296) {
      let f = this.src.charCodeAt(i + 1);
      s = (f & 64512) == 56320 ? 65536 + (s - 55296 << 10) + (f - 56320) : 65533;
    } else (s & 64512) == 56320 && (s = 65533);
    let c = cn(r) || ln(r), d = cn(s) || ln(s), h = on(r), u = on(s), g = !u && (!d || h || c), m = !h && (!c || u || d);
    return {
      can_open: g && (t || !m || c),
      can_close: m && (t || !g || d),
      length: o
    };
  }
};
function ah(e) {
  switch (e) {
    case 10:
    case 33:
    case 35:
    case 36:
    case 37:
    case 38:
    case 42:
    case 43:
    case 45:
    case 58:
    case 60:
    case 61:
    case 62:
    case 64:
    case 91:
    case 92:
    case 93:
    case 94:
    case 95:
    case 96:
    case 123:
    case 125:
    case 126:
      return !0;
    default:
      return !1;
  }
}
function rh(e, t) {
  let n = e.pos;
  for (; n < e.posMax && !ah(e.src.charCodeAt(n)); ) n++;
  return n !== e.pos && (t || (e.pending += e.src.slice(e.pos, n)), e.pos = n, !0);
}
function ih(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
function sh(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 45 || e === 46;
}
function oh(e, t) {
  if (!e.md.options.linkify || e.linkLevel > 0) return !1;
  let n = e.pos, a = e.posMax;
  if (n + 3 > a || e.src.charCodeAt(n) !== 58 || e.src.charCodeAt(n + 1) !== 47 || e.src.charCodeAt(n + 2) !== 47) return !1;
  let r = n - Math.min(10, e.pending.length, n), i = n;
  for (; i > r && sh(e.src.charCodeAt(i - 1)); ) i--;
  if (i === n || !ih(e.src.charCodeAt(i))) return !1;
  let o = n - i, s = e.md.linkify.matchAtStart(e.src.slice(i));
  if (!s) return !1;
  let c = s.url;
  if (c.length <= o) return !1;
  let d = c.length;
  for (; d > 0 && c.charCodeAt(d - 1) === 42; ) d--;
  d !== c.length && (c = c.slice(0, d));
  let h = e.md.normalizeLink(c);
  if (!e.md.validateLink(h)) return !1;
  if (!t) {
    e.pending = e.pending.slice(0, -o);
    let u = e.push("link_open", "a", 1);
    u.attrs = [["href", h]], u.markup = "linkify", u.info = "auto";
    let g = e.push("text", "", 0);
    g.content = e.md.normalizeLinkText(c);
    let m = e.push("link_close", "a", -1);
    m.markup = "linkify", m.info = "auto";
  }
  return e.pos += c.length - o, !0;
}
function lh(e, t) {
  let n = e.pos;
  if (e.src.charCodeAt(n) !== 10) return !1;
  let a = e.pending.length - 1, r = e.posMax;
  if (!t)
    if (a >= 0 && e.pending.charCodeAt(a) === 32)
      if (a >= 1 && e.pending.charCodeAt(a - 1) === 32) {
        let i = a - 1;
        for (; i >= 1 && e.pending.charCodeAt(i - 1) === 32; ) i--;
        e.pending = e.pending.slice(0, i), e.push("hardbreak", "br", 0);
      } else e.pending = e.pending.slice(0, -1), e.push("softbreak", "br", 0);
    else e.push("softbreak", "br", 0);
  for (n++; n < r && Ie(e.src.charCodeAt(n)); ) n++;
  return e.pos = n, !0;
}
var Sa = [];
for (let e = 0; e < 256; e++) Sa.push(0);
"\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("").forEach(function(e) {
  Sa[e.charCodeAt(0)] = 1;
});
function ch(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 92 || (n++, n >= a)) return !1;
  let r = e.src.charCodeAt(n);
  if (r === 10) {
    for (t || e.push("hardbreak", "br", 0), n++; n < a && (r = e.src.charCodeAt(n), Ie(r)); ) n++;
    return e.pos = n, !0;
  }
  if (r === 32) {
    if (!t) {
      let s = e.push("text_special", "", 0);
      s.content = "\\", s.markup = "\\", s.info = "escape";
    }
    return e.pos = n, !0;
  }
  let i = e.src[n];
  if (r >= 55296 && r <= 56319 && n + 1 < a) {
    let s = e.src.charCodeAt(n + 1);
    s >= 56320 && s <= 57343 && (i += e.src[n + 1], n++);
  }
  let o = "\\" + i;
  if (!t) {
    let s = e.push("text_special", "", 0);
    s.content = r < 256 && Sa[r] !== 0 ? i : o, s.markup = o, s.info = "escape";
  }
  return e.pos = n + 1, !0;
}
function dh(e) {
  let t = {}, n = 0;
  for (; (n = e.indexOf("`", n)) !== -1; ) {
    let a = n;
    for (; e.charCodeAt(++n) === 96; ) ;
    t[n - a] = a;
  }
  return t;
}
function uh(e, t) {
  var n;
  let a = e.pos;
  if (e.src.charCodeAt(a) !== 96) return !1;
  let r = e.posMax, i = a + 1;
  for (; i < r && e.src.charCodeAt(i) === 96; ) i++;
  let o = e.src.slice(a, i), s = o.length;
  if (e.backticksScanned || (e.backticks = dh(e.src), e.backticksScanned = !0), ((n = e.backticks[s]) == null ? -1 : n) >= i) {
    let c = i, d;
    for (; (d = e.src.indexOf("`", c)) !== -1 && d < r; ) {
      for (c = d + 1; e.src.charCodeAt(c) === 96; ) c++;
      if (c > r) break;
      if (c - d === s) {
        if (!t) {
          let h = e.push("code_inline", "code", 0);
          h.markup = o;
          let u = e.src.slice(i, d).replace(/\n/g, " ");
          u.startsWith(" ") && u.endsWith(" ") && /[^ ]/.test(u) && (u = u.slice(1, -1)), h.content = u;
        }
        return e.pos = c, !0;
      }
    }
  }
  return t || (e.pending += o), e.pos = i, !0;
}
function hh(e, t) {
  let n = e.pos, a = e.src.charCodeAt(n);
  if (t || a !== 126) return !1;
  let r = e.scanDelims(e.pos, !0), i = r.length, o = String.fromCharCode(a);
  if (i < 2) return !1;
  let s;
  i % 2 && (s = e.push("text", "", 0), s.content = o, i--);
  for (let c = 0; c < i; c += 2) s = e.push("text", "", 0), s.content = o + o, e.delimiters.push({
    marker: a,
    length: 0,
    token: e.tokens.length - 1,
    end: -1,
    open: r.can_open,
    close: r.can_close
  });
  return e.pos += r.length, !0;
}
function Sr(e, t) {
  let n, a = [], r = t.length;
  for (let i = 0; i < r; i++) {
    let o = t[i];
    if (o.marker !== 126 || o.end === -1) continue;
    let s = t[o.end];
    n = e.tokens[o.token], n.type = "s_open", n.tag = "s", n.nesting = 1, n.markup = "~~", n.content = "", n = e.tokens[s.token], n.type = "s_close", n.tag = "s", n.nesting = -1, n.markup = "~~", n.content = "", e.tokens[s.token - 1].type === "text" && e.tokens[s.token - 1].content === "~" && a.push(s.token - 1);
  }
  for (; a.length; ) {
    let i = a.pop(), o = i + 1;
    for (; o < e.tokens.length && e.tokens[o].type === "s_close"; ) o++;
    o--, i !== o && (n = e.tokens[o], e.tokens[o] = e.tokens[i], e.tokens[i] = n);
  }
}
function ph(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Sr(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && Sr(e, i);
  }
}
var zs = {
  tokenize: hh,
  postProcess: ph
};
function fh(e, t) {
  let n = e.pos, a = e.src.charCodeAt(n);
  if (t || a !== 95 && a !== 42) return !1;
  let r = e.scanDelims(e.pos, a === 42);
  for (let i = 0; i < r.length; i++) {
    let o = e.push("text", "", 0);
    o.content = String.fromCharCode(a), e.delimiters.push({
      marker: a,
      length: r.length,
      token: e.tokens.length - 1,
      end: -1,
      open: r.can_open,
      close: r.can_close
    });
  }
  return e.pos += r.length, !0;
}
function Dr(e, t) {
  let n = t.length;
  for (let a = n - 1; a >= 0; a--) {
    let r = t[a];
    if (r.marker !== 95 && r.marker !== 42 || r.end === -1) continue;
    let i = t[r.end], o = a > 0 && t[a - 1].end === r.end + 1 && t[a - 1].marker === r.marker && t[a - 1].token === r.token - 1 && t[r.end + 1].token === i.token + 1, s = String.fromCharCode(r.marker), c = e.tokens[r.token];
    c.type = o ? "strong_open" : "em_open", c.tag = o ? "strong" : "em", c.nesting = 1, c.markup = o ? s + s : s, c.content = "";
    let d = e.tokens[i.token];
    d.type = o ? "strong_close" : "em_close", d.tag = o ? "strong" : "em", d.nesting = -1, d.markup = o ? s + s : s, d.content = "", o && (e.tokens[t[a - 1].token].content = "", e.tokens[t[r.end + 1].token].content = "", a--);
  }
}
function gh(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Dr(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && Dr(e, i);
  }
}
var ks = {
  tokenize: fh,
  postProcess: gh
};
function mh(e, t) {
  let n, a, r, i, o = "", s = "", c = e.pos, d = !0;
  if (e.src.charCodeAt(e.pos) !== 91) return !1;
  let h = e.pos, u = e.posMax, g = e.pos + 1, m = e.md.helpers.parseLinkLabel(e, e.pos, !0);
  if (m < 0) return !1;
  let f = m + 1;
  if (f < u && e.src.charCodeAt(f) === 40) {
    for (d = !1, f++; f < u && (n = e.src.charCodeAt(f), Ie(n) || n === 10); f++) ;
    if (f >= u) return !1;
    if (c = f, r = e.md.helpers.parseLinkDestination(e.src, f, e.posMax), r.ok) {
      for (o = e.md.normalizeLink(r.str), e.md.validateLink(o) ? f = r.pos : o = "", c = f; f < u && (n = e.src.charCodeAt(f), Ie(n) || n === 10); f++) ;
      if (r = e.md.helpers.parseLinkTitle(e.src, f, e.posMax), f < u && c !== f && r.ok) for (s = r.str, f = r.pos; f < u && (n = e.src.charCodeAt(f), Ie(n) || n === 10); f++) ;
    }
    (f >= u || e.src.charCodeAt(f) !== 41) && (d = !0), f++;
  }
  if (d) {
    if (e.env.references === void 0) return !1;
    if (f < u && e.src.charCodeAt(f) === 91 ? (c = f + 1, f = e.md.helpers.parseLinkLabel(e, f), f >= 0 ? a = e.src.slice(c, f++) : f = m + 1) : f = m + 1, a || (a = e.src.slice(g, m)), a = Tn(a), i = e.env.references[a], !i) return e.pos = h, !1;
    o = i.href, s = i.title;
  }
  if (!t) {
    e.pos = g, e.posMax = m;
    let k = e.push("link_open", "a", 1), b = [["href", o]];
    if (k.attrs = b, s && b.push(["title", s]), a) {
      let y = /* @__PURE__ */ Object.create(null);
      y.label = a, k.meta = y;
    }
    e.linkLevel++, e.md.inline.tokenize(e), e.linkLevel--, e.push("link_close", "a", -1);
  }
  return e.pos = f, e.posMax = u, !0;
}
function bh(e, t) {
  let n, a, r, i, o, s, c, d, h = "", u = e.pos, g = e.posMax;
  if (e.src.charCodeAt(e.pos) !== 33 || e.src.charCodeAt(e.pos + 1) !== 91) return !1;
  let m = e.pos + 2, f = e.md.helpers.parseLinkLabel(e, e.pos + 1, !1);
  if (f < 0) return !1;
  if (i = f + 1, i < g && e.src.charCodeAt(i) === 40) {
    for (i++; i < g && (n = e.src.charCodeAt(i), Ie(n) || n === 10); i++) ;
    if (i >= g) return !1;
    for (d = i, s = e.md.helpers.parseLinkDestination(e.src, i, e.posMax), s.ok && (h = e.md.normalizeLink(s.str), e.md.validateLink(h) ? i = s.pos : h = ""), d = i; i < g && (n = e.src.charCodeAt(i), Ie(n) || n === 10); i++) ;
    if (s = e.md.helpers.parseLinkTitle(e.src, i, e.posMax), i < g && d !== i && s.ok) for (c = s.str, i = s.pos; i < g && (n = e.src.charCodeAt(i), Ie(n) || n === 10); i++) ;
    else c = "";
    if (i >= g || e.src.charCodeAt(i) !== 41) return e.pos = u, !1;
    i++;
  } else {
    if (e.env.references === void 0) return !1;
    if (i < g && e.src.charCodeAt(i) === 91 ? (d = i + 1, i = e.md.helpers.parseLinkLabel(e, i), i >= 0 ? r = e.src.slice(d, i++) : i = f + 1) : i = f + 1, r || (r = e.src.slice(m, f)), r = Tn(r), o = e.env.references[r], !o) return e.pos = u, !1;
    h = o.href, c = o.title;
  }
  if (!t) {
    a = e.src.slice(m, f);
    let k = [];
    e.md.inline.parse(a, e.md, e.env, k);
    let b = e.push("image", "img", 0), y = [["src", h], ["alt", ""]];
    if (b.attrs = y, b.children = k, b.content = a, c && y.push(["title", c]), r) {
      let w = /* @__PURE__ */ Object.create(null);
      w.label = r, b.meta = w;
    }
  }
  return e.pos = i, e.posMax = g, !0;
}
var vh = /^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/, zh = /^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;
function kh(e, t) {
  let n = e.pos;
  if (e.src.charCodeAt(n) !== 60) return !1;
  let a = e.pos, r = e.posMax;
  for (; ; ) {
    if (++n >= r) return !1;
    let o = e.src.charCodeAt(n);
    if (o === 60) return !1;
    if (o === 62) break;
  }
  let i = e.src.slice(a + 1, n);
  if (zh.test(i)) {
    let o = e.md.normalizeLink(i);
    if (!e.md.validateLink(o)) return !1;
    if (!t) {
      let s = e.push("link_open", "a", 1);
      s.attrs = [["href", o]], s.markup = "autolink", s.info = "auto";
      let c = e.push("text", "", 0);
      c.content = e.md.normalizeLinkText(i);
      let d = e.push("link_close", "a", -1);
      d.markup = "autolink", d.info = "auto";
    }
    return e.pos += i.length + 2, !0;
  }
  if (vh.test(i)) {
    let o = e.md.normalizeLink(`mailto:${i}`);
    if (!e.md.validateLink(o)) return !1;
    if (!t) {
      let s = e.push("link_open", "a", 1);
      s.attrs = [["href", o]], s.markup = "autolink", s.info = "auto";
      let c = e.push("text", "", 0);
      c.content = e.md.normalizeLinkText(i);
      let d = e.push("link_close", "a", -1);
      d.markup = "autolink", d.info = "auto";
    }
    return e.pos += i.length + 2, !0;
  }
  return !1;
}
function qh(e) {
  return /^<a[>\s]/i.test(e);
}
function yh(e) {
  return /^<\/a\s*>/i.test(e);
}
function qs(e) {
  let t = e | 32;
  return t >= 97 && t <= 122;
}
function wh(e, t) {
  let n = e.src, a, r;
  if (n.startsWith("<!--", t)) {
    if (n.startsWith(">", t + 4)) return t + 5;
    if (n.startsWith("->", t + 4)) return t + 6;
    a = t + 4, r = "-->";
  } else if (n.startsWith("<![CDATA[", t)) a = t + 9, r = "]]>";
  else if (n.charCodeAt(t + 1) === 63) a = t + 2, r = "?>";
  else if (qs(n.charCodeAt(t + 2))) a = t + 3, r = ">";
  else return -1;
  if (e.skipHtmlSpecial) return -1;
  let i = n.indexOf(r, a);
  return i < 0 ? (e.skipHtmlSpecial = !0, -1) : i + r.length;
}
function xh(e, t) {
  if (!e.md.options.html) return !1;
  let n = e.posMax, a = e.pos;
  if (e.src.charCodeAt(a) !== 60 || a + 2 >= n) return !1;
  let r, i = e.src.charCodeAt(a + 1);
  if (i === 33 || i === 63) r = wh(e, a);
  else if (i === 47 || qs(i)) {
    let o = e.src.slice(a).match(ms);
    r = o ? a + o[0].length : -1;
  } else return !1;
  if (r < 0) return !1;
  if (!t) {
    let o = e.push("html_inline", "", 0);
    o.content = e.src.slice(a, r), qh(o.content) && e.linkLevel++, yh(o.content) && e.linkLevel--;
  }
  return e.pos = r, !0;
}
var _h = /^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i, Ch = /^&([a-z][a-z0-9]{1,31});/i;
function Nh(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 38 || n + 1 >= a) return !1;
  if (e.src.charCodeAt(n + 1) === 35) {
    let r = e.src.slice(n).match(_h);
    if (r) {
      if (!t) {
        let i = r[1][0].toLowerCase() === "x" ? parseInt(r[1].slice(1), 16) : parseInt(r[1], 10), o = e.push("text_special", "", 0);
        o.content = Aa(i) ? sn(i) : sn(65533), o.markup = r[0], o.info = "entity";
      }
      return e.pos += r[0].length, !0;
    }
  } else {
    let r = e.src.slice(n).match(Ch);
    if (r) {
      let i = os(r[0]);
      if (i !== r[0]) {
        if (!t) {
          let o = e.push("text_special", "", 0);
          o.content = i, o.markup = r[0], o.info = "entity";
        }
        return e.pos += r[0].length, !0;
      }
    }
  }
  return !1;
}
function Tr(e) {
  let t = {}, n = e.length;
  if (!n) return;
  let a = 0, r = -2, i = [];
  for (let o = 0; o < n; o++) {
    let s = e[o];
    if (i.push(0), (e[a].marker !== s.marker || r !== s.token - 1) && (a = o), r = s.token, s.length = s.length || 0, !s.close) continue;
    t.hasOwnProperty(s.marker) || (t[s.marker] = [
      -1,
      -1,
      -1,
      -1,
      -1,
      -1
    ]);
    let c = t[s.marker][(s.open ? 3 : 0) + s.length % 3], d = a - i[a] - 1, h = d;
    for (; d > c; d -= i[d] + 1) {
      let u = e[d];
      if (u.marker === s.marker && u.open && u.end < 0) {
        let g = !1;
        if ((u.close || s.open) && (u.length + s.length) % 3 == 0 && (u.length % 3 != 0 || s.length % 3 != 0) && (g = !0), !g) {
          let m = d > 0 && !e[d - 1].open ? i[d - 1] + 1 : 0;
          i[o] = o - d + m, i[d] = m, s.open = !1, u.end = o, u.close = !1, h = -1, r = -2;
          break;
        }
      }
    }
    h !== -1 && (t[s.marker][(s.open ? 3 : 0) + (s.length || 0) % 3] = h);
  }
}
function Eh(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Tr(e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && Tr(i);
  }
}
function Rh(e) {
  let t, n, a = 0, r = e.tokens, i = e.tokens.length;
  for (t = n = 0; t < i; t++) r[t].nesting < 0 && a--, r[t].level = a, r[t].nesting > 0 && a++, r[t].type === "text" && t + 1 < i && r[t + 1].type === "text" ? r[t + 1].content = r[t].content + r[t + 1].content : (t !== n && (r[n] = r[t]), n++);
  t !== n && (r.length = n);
}
var Kn = [
  ["text", rh],
  ["linkify", oh],
  ["newline", lh],
  ["escape", ch],
  ["backticks", uh],
  ["strikethrough", zs.tokenize],
  ["emphasis", ks.tokenize],
  ["link", mh],
  ["image", bh],
  ["autolink", kh],
  ["html_inline", xh],
  ["entity", Nh]
], Jn = [
  ["balance_pairs", Eh],
  ["strikethrough", zs.postProcess],
  ["emphasis", ks.postProcess],
  ["fragments_join", Rh]
], ys = class {
  constructor() {
    G(this, "ruler", new dn()), G(this, "ruler2", new dn()), G(this, "State", vs);
    for (let e = 0; e < Kn.length; e++) this.ruler.push(Kn[e][0], Kn[e][1]);
    for (let e = 0; e < Jn.length; e++) this.ruler2.push(Jn[e][0], Jn[e][1]);
  }
  skipToken(e) {
    let t = e.pos, n = this.ruler.getRules(""), a = n.length, r = e.md.options.maxNesting, i = e.cache;
    if (i[t] !== void 0) {
      e.pos = i[t];
      return;
    }
    let o = !1;
    if (e.level < r) {
      for (let s = 0; s < a; s++) if (e.level++, o = n[s](e, !0), e.level--, o) {
        if (t >= e.pos) throw Error("inline rule didn't increment state.pos");
        break;
      }
    } else e.pos = e.posMax;
    o || e.pos++, i[t] = e.pos;
  }
  tokenize(e) {
    let t = this.ruler.getRules(""), n = t.length, a = e.posMax, r = e.md.options.maxNesting;
    for (; e.pos < a; ) {
      let i = e.pos, o = !1;
      if (e.level < r) {
        for (let s = 0; s < n; s++) if (o = t[s](e, !1), o) {
          if (i >= e.pos) throw Error("inline rule didn't increment state.pos");
          break;
        }
      }
      if (o) {
        if (e.pos >= a) break;
      } else e.pending += e.src[e.pos++];
    }
    e.pending && e.pushPending();
  }
  parse(e, t, n, a) {
    let r = new this.State(e, t, n, a);
    this.tokenize(r);
    let i = this.ruler2.getRules(""), o = i.length;
    for (let s = 0; s < o; s++) i[s](r);
  }
}, Ah = class {
  constructor(e = {}) {
    G(this, "src_Any", ts.source), G(this, "src_Cc", ns.source), G(this, "src_Z", rs.source), G(this, "src_P", Ra.source), G(this, "src_ZPCc", [
      this.src_Z,
      this.src_P,
      this.src_Cc
    ].join("|")), G(this, "src_ZCc", [this.src_Z, this.src_Cc].join("|")), G(this, "cache", {}), G(this, "opts", {
      maxLength: 1e4,
      urlAuth: !1,
      schema_names: []
    }), this.opts = {
      ...this.opts,
      ...e
    };
  }
  set(e = {}) {
    return this.opts = {
      ...this.opts,
      ...e
    }, this.cache = {}, this;
  }
  escapeRE(e) {
    return e.replace(/[.?*+^$[\]\\(){}|-]/g, "\\$&");
  }
  nestedPairRE(e, t, n = 4) {
    let a = this.escapeRE(e), r = this.escapeRE(t), i = `(?:(?!${this.src_ZCc}|${a}|${r}).)`, o = `${a}${i}{0,1000}${r}`;
    for (let s = 2; s <= n; s++) o = `${a}(?:${i}|${o}){0,1000}${r}`;
    return o;
  }
  get_text_separators() {
    var e, t;
    return (t = (e = this.cache).text_separators) == null ? e.text_separators = /[><\uff5c]/ : t;
  }
  get_pseudo_letter() {
    var e, t;
    return (t = (e = this.cache).src_pseudo_letter) == null ? e.src_pseudo_letter = RegExp(`(?:(?!${this.get_text_separators().source}|${this.src_ZPCc})${this.src_Any})`) : t;
  }
  get_ipv4_addr() {
    var e, t;
    return (t = (e = this.cache).src_ip4) == null ? e.src_ip4 = /* @__PURE__ */ RegExp("(?:(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]|[0-9])[.]){3}(?:25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9][0-9]|[0-9])") : t;
  }
  get_ipv6_addr() {
    var e, t;
    let n = "[0-9A-Fa-f]{1,4}", a = `(?:(?:${n}:${n})|${this.get_ipv4_addr().source})`;
    return (t = (e = this.cache).src_ip6_addr) == null ? e.src_ip6_addr = RegExp(`(?:(?:${n}:){6}${a}|::(?:${n}:){5}${a}|(?:${n})?::(?:${n}:){4}${a}|(?:(?:${n}:){0,1}${n})?::(?:${n}:){3}${a}|(?:(?:${n}:){0,2}${n})?::(?:${n}:){2}${a}|(?:(?:${n}:){0,3}${n})?::${n}:${a}|(?:(?:${n}:){0,4}${n})?::${a}|(?:(?:${n}:){0,5}${n})?::${n}|(?:(?:${n}:){0,6}${n})?::)`) : t;
  }
  get_ipv6_url_host() {
    var e, t;
    return (t = (e = this.cache).src_ip6_host) == null ? e.src_ip6_host = RegExp(`\\[${this.get_ipv6_addr().source}\\]`) : t;
  }
  get_ipv6_mail_host() {
    var e, t;
    return (t = (e = this.cache).src_ipv6_mail_host) == null ? e.src_ipv6_mail_host = RegExp(`\\[IPv6:${this.get_ipv6_addr().source}\\]`) : t;
  }
  get_auth() {
    var e, t;
    return (t = (e = this.cache).src_auth) == null ? e.src_auth = RegExp(`(?:(?:(?!${this.src_ZCc}|[@/\\[\\]()]).){1,50}@)?`) : t;
  }
  get_port() {
    var e, t;
    return (t = (e = this.cache).src_port) == null ? e.src_port = /* @__PURE__ */ RegExp("(?::(?:6(?:[0-4]\\d{3}|5(?:[0-4]\\d{2}|5(?:[0-2]\\d|3[0-5])))|[1-5]?\\d{1,4}))?") : t;
  }
  get_host_terminator() {
    var e, t;
    return (t = (e = this.cache).src_host_terminator) == null ? e.src_host_terminator = RegExp(`(?=$|${this.get_text_separators().source}|${this.src_ZPCc})(?!${this.opts["---"] ? "-(?!--)|" : "-|"}_|:\\d|\\.-|\\.(?!$|${this.src_ZPCc}))`) : t;
  }
  get_path_terminator() {
    var e, t;
    return (t = (e = this.cache).src_path_terminator) == null ? e.src_path_terminator = RegExp(`${this.src_ZPCc}|${this.get_text_separators().source}`) : t;
  }
  get_path() {
    var e, t;
    return (t = (e = this.cache).src_path) == null ? e.src_path = RegExp(`(?:[/?#](?:${this.nestedPairRE("[", "]")}|${this.nestedPairRE("(", ")")}|${this.nestedPairRE("{", "}")}|\\"(?:(?!${this.src_ZCc}|["]).){1,100}\\"|\\'(?:(?!${this.src_ZCc}|[']).){1,100}\\'|\\'(?=${this.get_pseudo_letter().source}|[-])|\\.{2,20}[:]?[a-zA-Z0-9%/&]|\\.(?!${this.src_ZCc}|[.]|$)|` + (this.opts["---"] ? "\\-(?!--(?:[^-]|$))(?:-{0,19})|" : "\\-{1,20}|") + `,(?!${this.src_ZCc}|$)|;(?!${this.src_ZCc}|$)|\\!{1,20}(?!${this.src_ZCc}|[!]|$)|\\?(?!${this.src_ZCc}|[?]|$)|` + this.get_path_extra().source + `[\\\\/:%@#&=_~*]|(?!${this.get_path_terminator().source}).){1,${this.opts.maxLength}}|\\/)?`) : t;
  }
  get_mail_name() {
    var e, t;
    return (t = (e = this.cache).src_mail_name) == null ? e.src_mail_name = /* @__PURE__ */ RegExp("[-!#$%&'*+/=?^_`{|}~a-zA-Z0-9](?:[-!#$%&'*+/=?^_`{|}~a-zA-Z0-9]|[.](?=[-!#$%&'*+/=?^_`{|}~a-zA-Z0-9])){0,63}") : t;
  }
  get_xn() {
    var e, t;
    return (t = (e = this.cache).src_xn) == null ? e.src_xn = /* @__PURE__ */ RegExp("xn--[a-z0-9\\-]{1,59}") : t;
  }
  get_tld() {
    if (this.cache.tld) return this.cache.tld;
    let e = [...new Set(this.opts.tlds || [])].sort().reverse().join("|");
    return this.cache.tld = RegExp(`${e || "$#none#$"}|${this.get_xn().source}`), this.cache.tld;
  }
  get_domain_root() {
    var e, t;
    return (t = (e = this.cache).src_domain_root) == null ? e.src_domain_root = RegExp("(?:" + this.get_xn().source + `|${this.get_pseudo_letter().source}{1,63})`) : t;
  }
  get_domain() {
    var e, t;
    return (t = (e = this.cache).src_domain) == null ? e.src_domain = RegExp("(?:" + this.get_xn().source + `|(?:${this.get_pseudo_letter().source})|(?:${this.get_pseudo_letter().source}(?:-|${this.get_pseudo_letter().source}){0,61}${this.get_pseudo_letter().source}))`) : t;
  }
  get_url_host_port() {
    var e, t;
    return (t = (e = this.cache).url_host_port) == null ? e.url_host_port = RegExp("(?:" + this.get_ipv6_url_host().source + `|(?:(?:(?:${this.get_domain().source})\\.){0,10}${this.get_domain().source}))` + this.get_port().source + this.get_host_terminator().source) : t;
  }
  get_fuzzy_url_host_port() {
    var e, t;
    return (t = (e = this.cache).fuzzy_url_host_port) == null ? e.fuzzy_url_host_port = RegExp("(?:" + (this.opts.fuzzyIP ? this.get_ipv4_addr().source + "|" : "") + `(?:(?:(?:${this.get_domain().source})\\.){1,10}(?:${this.get_tld().source})))` + this.get_host_terminator().source) : t;
  }
  get_mail_host() {
    var e, t;
    return (t = (e = this.cache).src_mail_host) == null ? e.src_mail_host = RegExp("(?:" + this.get_ipv6_mail_host().source + `|(?:(?:(?:${this.get_domain().source})\\.){0,4}${this.get_domain().source}))` + this.get_host_terminator().source) : t;
  }
  get_fuzzy_mail_host() {
    var e, t;
    return (t = (e = this.cache).src_fuzzy_mail_host) == null ? e.src_fuzzy_mail_host = RegExp("(?:" + this.get_ipv6_mail_host().source + `|(?:(?:(?:${this.get_domain().source})[.]){1,4}${this.get_domain_root().source}))` + this.get_host_terminator().source) : t;
  }
  get_path_extra() {
    var e, t;
    return (t = (e = this.cache).src_path_extra) == null ? e.src_path_extra = /* @__PURE__ */ RegExp("") : t;
  }
  get_fuzzy_mail_host_search() {
    var e, t;
    return (t = (e = this.cache).mail_fuzzy_host_search) == null ? e.mail_fuzzy_host_search = RegExp(`@${this.get_fuzzy_mail_host().source}`, "ig") : t;
  }
  get_fuzzy_link_search() {
    var e, t;
    return (t = (e = this.cache).link_fuzzy_search) == null ? e.link_fuzzy_search = RegExp(`(^|(?![.:/\\-_@])(?:[$+<=>^\`|｜]|${this.src_ZPCc}))(?:(?![$+<=>^\`|｜])${this.get_fuzzy_url_host_port().source}${this.get_path().source})`, "ig") : t;
  }
  get_http_validator() {
    var e, t;
    return (t = (e = this.cache).http_validator) == null ? e.http_validator = RegExp("\\/\\/" + (this.opts.urlAuth ? this.get_auth().source : "") + this.get_url_host_port().source + this.get_path().source, "iy") : t;
  }
  get_relative_proto_validator() {
    var e, t;
    return (t = (e = this.cache).relative_proto_validator) == null ? e.relative_proto_validator = RegExp((this.opts.urlAuth ? this.get_auth().source : "") + `(?:localhost|${this.get_ipv6_url_host().source}|(?:(?:${this.get_domain().source})[.]){1,10}${this.get_domain_root().source})` + this.get_port().source + this.get_host_terminator().source + this.get_path().source, "iy") : t;
  }
  get_mail_name_validator() {
    var e, t;
    return (t = (e = this.cache).mail_name_validator) == null ? e.mail_name_validator = RegExp(`(?:^|${this.get_text_separators().source}|"|\\(|${this.src_ZCc})(${this.get_mail_name().source})$`) : t;
  }
  get_mailto_validator() {
    var e, t;
    return (t = (e = this.cache).mailto_validator) == null ? e.mailto_validator = RegExp(`${this.get_mail_name().source}@${this.get_mail_host().source}`, "iy") : t;
  }
  get_schema_names() {
    var e, t;
    return (t = (e = this.cache).schema_names) == null ? e.schema_names = new RegExp((this.opts.schema_names || []).map((n) => this.escapeRE(n)).join("|")) : t;
  }
  get_schema_search() {
    var e, t;
    return (t = (e = this.cache).schema_search) == null ? e.schema_search = RegExp(`(^|(?!_)(?:[><｜]|${this.src_ZPCc}))(${this.get_schema_names().source})`, "ig") : t;
  }
  get_schema_at_start() {
    var e, t;
    return (t = (e = this.cache).schema_at_start) == null ? e.schema_at_start = RegExp(`^${this.get_schema_search().source}`, "i") : t;
  }
}, Zn = {
  validate: (e, t, n) => {
    let a = n.re.get_http_validator();
    a.lastIndex = t;
    let r = a.exec(e);
    return r ? r[0].length : 0;
  },
  normalize: (e, t) => t.normalize(e)
}, Sh = {
  "http:": Zn,
  "https:": Zn,
  "ftp:": Zn,
  "//": {
    validate: function(e, t, n) {
      let a = n.re.get_relative_proto_validator();
      a.lastIndex = t;
      let r = a.exec(e);
      return r ? t >= 3 && e[t - 3] === ":" || t >= 3 && e[t - 3] === "/" ? 0 : r[0].length : 0;
    },
    normalize: (e, t) => t.normalize(e)
  },
  "mailto:": {
    validate: function(e, t, n) {
      let a = n.re.get_mailto_validator();
      a.lastIndex = t;
      let r = a.exec(e);
      return r ? r[0].length : 0;
    },
    normalize: (e, t) => t.normalize(e)
  }
}, Dh = "a:cdefgilmnoqrstuwxz|b:abdefghijmnorstvwyz|c:acdfghiklmnoruvwxyz|d:ejkmoz|e:cegrstu|f:ijkmor|g:abdefghilmnpqrstuwy|h:kmnrtu|i:delmnoqrst|j:emop|k:eghimnprwyz|l:abcikrstuvy|m:acdeghklmnopqrstuvwxyz|n:acefgilopruz|o:m|p:aefghklmnrstwy|q:a|r:eosuw|s:abcdeghijklmnortuvxyz|t:cdfghjklmnortvwz|u:agksyz|v:aceginu|w:fs|y:et|z:amw", Th = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф";
function Mh() {
  let e = Th.split("|");
  return Dh.split("|").forEach((t) => {
    let n = t.indexOf(":"), a = t.slice(0, n);
    for (let r of t.slice(n + 1)) e.push(a + r);
  }), e;
}
var Fh = {
  fuzzyLink: !1,
  fuzzyEmail: !0,
  fuzzyIP: !1,
  "---": !1,
  tlds: Mh(),
  urlAuth: !1,
  maxLength: 1e4
}, Mr = class {
  constructor(e, t, n, a) {
    G(this, "schema", void 0), G(this, "index", void 0), G(this, "lastIndex", void 0), G(this, "raw", void 0), G(this, "text", void 0), G(this, "url", void 0);
    let r = e.slice(n, a);
    this.schema = t.toLowerCase(), this.index = n, this.lastIndex = a, this.raw = r, this.text = r, this.url = r;
  }
}, Ih = class {
  constructor(e = {}) {
    G(this, "__opts__", void 0), G(this, "__schemas__", void 0), G(this, "re", void 0);
    let { rebuilder: t, ...n } = e;
    this.__opts__ = {
      ...Fh,
      ...n
    }, this.__schemas__ = { ...Sh }, this.re = t || new Ah(), this.re.set({
      ...this.__opts__,
      schema_names: Object.keys(this.__schemas__)
    });
  }
  add(e, t = null) {
    if (!t) delete this.__schemas__[e];
    else {
      let n = {
        normalize: (a, r) => r.normalize(a),
        ...t
      };
      this.__schemas__[e] = n;
    }
    return this.re.set({
      ...this.__opts__,
      schema_names: Object.keys(this.__schemas__)
    }), this;
  }
  set(e = {}) {
    return this.__opts__ = {
      ...this.__opts__,
      ...e
    }, this.re.set({
      ...this.__opts__,
      schema_names: Object.keys(this.__schemas__)
    }), this;
  }
  test(e) {
    if (!e.length) return !1;
    let t, n;
    for (n = this.re.get_schema_search(), n.lastIndex = 0; (t = n.exec(e)) !== null; ) if (this.testSchemaAt(e, t[2], n.lastIndex)) return !0;
    if (this.__opts__.fuzzyLink && this.__schemas__["http:"] && (n = this.re.get_fuzzy_link_search(), n.lastIndex = 0, n.exec(e) !== null)) return !0;
    if (this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && e.indexOf("@") >= 0) {
      let a = this.re.get_fuzzy_mail_host_search(), r = this.re.get_mail_name_validator();
      for (a.lastIndex = 0; (t = a.exec(e)) !== null; ) {
        let i = e.slice(Math.max(0, t.index - 65), t.index);
        if (r.test(i)) return !0;
      }
    }
    return !1;
  }
  testSchemaAt(e, t, n) {
    return this.__schemas__[t.toLowerCase()] ? this.__schemas__[t.toLowerCase()].validate(e.slice(0, n + this.__opts__.maxLength), n, this) : 0;
  }
  match(e) {
    let t = [], n = this.re.get_schema_search(), a, r, i, o, s, c, d = !1, h = !1, u = !1, g = 0;
    if (!e.length) return null;
    for (n.lastIndex = 0, this.__opts__.fuzzyLink && this.__schemas__["http:"] && (a = this.re.get_fuzzy_link_search(), a.lastIndex = 0), this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && (r = this.re.get_fuzzy_mail_host_search(), r.lastIndex = 0, i = this.re.get_mail_name_validator()); ; ) {
      let m = Math.max(g - 1, 0);
      if (r && i && !u && (!s || s.index < g)) for (r.lastIndex < m && (r.lastIndex = m); ; ) {
        let w = r.exec(e);
        if (!w) {
          u = !0, s = void 0;
          break;
        }
        let x = i.exec(e.slice(Math.max(0, w.index - 65), w.index));
        if (x) {
          if (s = {
            schema: "mailto:",
            index: w.index - x[1].length,
            lastIndex: w.index + w[0].length
          }, s.index >= g) break;
          r.lastIndex < m && (r.lastIndex = m);
        }
      }
      if (a && !h && (!o || o.index < g)) for (a.lastIndex < m && (a.lastIndex = m); ; ) {
        let w = a.exec(e);
        if (!w) {
          h = !0, o = void 0;
          break;
        }
        if (o = {
          schema: "",
          index: w.index + w[1].length,
          lastIndex: w.index + w[0].length
        }, o.index >= g) break;
        a.lastIndex < m && (a.lastIndex = m);
      }
      let f = s;
      (!f || o && (o.index < f.index || o.index === f.index && o.lastIndex > f.lastIndex)) && (f = o);
      let k;
      if (!d) for (; ; ) {
        if (!c) {
          n.lastIndex < m && (n.lastIndex = m);
          let z = n.exec(e);
          if (!z) {
            d = !0;
            break;
          }
          c = {
            schema: z[2],
            index: z.index + z[1].length,
            lastIndex: z.index + z[0].length
          };
        }
        if (c.index < g) {
          c = void 0;
          continue;
        }
        if (f && c.index > f.index) break;
        let w = c;
        c = void 0;
        let x = this.testSchemaAt(e, w.schema, w.lastIndex);
        if (x) {
          k = {
            schema: w.schema,
            index: w.index,
            lastIndex: w.lastIndex + x
          };
          break;
        }
      }
      let b = k;
      if ((!b || s && (s.index < b.index || s.index === b.index && s.lastIndex > b.lastIndex)) && (b = s), (!b || o && (o.index < b.index || o.index === b.index && o.lastIndex > b.lastIndex)) && (b = o), !b) break;
      b === s ? s = void 0 : b === o && (o = void 0);
      let y = new Mr(e, b.schema, b.index, b.lastIndex);
      y.schema ? this.__schemas__[y.schema].normalize(y, this) : this.normalize(y), t.push(y), g = b.lastIndex;
    }
    return t.length ? t : null;
  }
  matchAtStart(e) {
    if (!e.length) return null;
    let t = this.re.get_schema_at_start().exec(e);
    if (!t) return null;
    let n = this.testSchemaAt(e, t[2], t[0].length);
    if (!n) return null;
    let a = new Mr(e, t[2], t.index + t[1].length, t.index + t[0].length + n);
    return this.__schemas__[a.schema].normalize(a, this), a;
  }
  tlds(e, t = !1) {
    return e = Array.isArray(e) ? e : [e], t ? this.__opts__.tlds = this.__opts__.tlds.concat(e) : this.__opts__.tlds = e, this.re.set({
      ...this.__opts__,
      schema_names: Object.keys(this.__schemas__)
    }), this;
  }
  normalize(e) {
    e.schema || (e.url = `http://${e.url}`), e.schema === "mailto:" && !/^mailto:/i.test(e.url) && (e.url = `mailto:${e.url}`);
  }
}, Wt = 2147483647, gt = 36, ws = 1, Cn = 26, Oh = 38, Lh = 700, xs = 72, _s = 128, Cs = "-", $h = /^xn--/, Bh = /[^\0-\x7F]/, Ph = /[\x2E\u3002\uFF0E\uFF61]/g, jh = {
  overflow: "Overflow: input needs wider integers to process",
  "not-basic": "Illegal input >= 0x80 (not a basic code point)",
  "invalid-input": "Invalid input"
}, Uh = 35, ut = Math.floor, Gn = String.fromCharCode;
function kt(e) {
  throw RangeError(jh[e]);
}
function Wh(e, t) {
  let n = [], a = e.length;
  for (; a--; ) n[a] = t(e[a]);
  return n;
}
function Fr(e, t) {
  let n = e.split("@"), a = "";
  n.length > 1 && (a = n[0] + "@", e = n[1]), e = e.replace(Ph, ".");
  let r = Wh(e.split("."), t).join(".");
  return a + r;
}
function Ns(e) {
  let t = [], n = 0, a = e.length;
  for (; n < a; ) {
    let r = e.charCodeAt(n++);
    if (r >= 55296 && r <= 56319 && n < a) {
      let i = e.charCodeAt(n++);
      (i & 64512) == 56320 ? t.push(((r & 1023) << 10) + (i & 1023) + 65536) : (t.push(r), n--);
    } else t.push(r);
  }
  return t;
}
var Hh = (e) => String.fromCodePoint(...e), Kh = function(e) {
  return e >= 48 && e < 58 ? 26 + (e - 48) : e >= 65 && e < 91 ? e - 65 : e >= 97 && e < 123 ? e - 97 : gt;
}, Ir = function(e, t) {
  return e + 22 + 75 * (e < 26) - ((t != 0) << 5);
}, Es = function(e, t, n) {
  let a = 0;
  for (e = n ? ut(e / Lh) : e >> 1, e += ut(e / t); e > 455; a += gt) e = ut(e / Uh);
  return ut(a + 36 * e / (e + Oh));
}, Or = function(e) {
  let t = [], n = e.length, a = 0, r = _s, i = xs, o = e.lastIndexOf(Cs);
  o < 0 && (o = 0);
  for (let s = 0; s < o; ++s) e.charCodeAt(s) >= 128 && kt("not-basic"), t.push(e.charCodeAt(s));
  for (let s = o > 0 ? o + 1 : 0; s < n; ) {
    let c = a;
    for (let h = 1, u = gt; ; u += gt) {
      s >= n && kt("invalid-input");
      let g = Kh(e.charCodeAt(s++));
      g >= gt && kt("invalid-input"), g > ut((Wt - a) / h) && kt("overflow"), a += g * h;
      let m = u <= i ? ws : u >= i + Cn ? Cn : u - i;
      if (g < m) break;
      let f = gt - m;
      h > ut(Wt / f) && kt("overflow"), h *= f;
    }
    let d = t.length + 1;
    i = Es(a - c, d, c == 0), ut(a / d) > Wt - r && kt("overflow"), r += ut(a / d), a %= d, t.splice(a++, 0, r);
  }
  return String.fromCodePoint(...t);
}, Lr = function(e) {
  let t = [];
  e = Ns(e);
  let n = e.length, a = _s, r = 0, i = xs;
  for (let c of e) c < 128 && t.push(Gn(c));
  let o = t.length, s = o;
  for (o && t.push(Cs); s < n; ) {
    let c = Wt;
    for (let h of e) h >= a && h < c && (c = h);
    let d = s + 1;
    c - a > ut((Wt - r) / d) && kt("overflow"), r += (c - a) * d, a = c;
    for (let h of e) if (h < a && ++r > Wt && kt("overflow"), h === a) {
      let u = r;
      for (let g = gt; ; g += gt) {
        let m = g <= i ? ws : g >= i + Cn ? Cn : g - i;
        if (u < m) break;
        let f = u - m, k = gt - m;
        t.push(Gn(Ir(m + f % k, 0))), u = ut(f / k);
      }
      t.push(Gn(Ir(u, 0))), i = Es(r, d, s === o), r = 0, ++s;
    }
    ++r, ++a;
  }
  return t.join("");
}, $r = {
  version: "2.3.1",
  ucs2: {
    decode: Ns,
    encode: Hh
  },
  decode: Or,
  encode: Lr,
  toASCII: function(e) {
    return Fr(e, function(t) {
      return Bh.test(t) ? "xn--" + Lr(t) : t;
    });
  },
  toUnicode: function(e) {
    return Fr(e, function(t) {
      return $h.test(t) ? Or(t.slice(4).toLowerCase()) : t;
    });
  }
}, Jh = {
  default: {
    options: {
      html: !1,
      xhtmlOut: !1,
      breaks: !1,
      langPrefix: "language-",
      linkify: !1,
      typographer: !1,
      quotes: "“”‘’",
      highlight: null,
      maxNesting: 100
    },
    components: {
      core: {},
      block: {},
      inline: {}
    }
  },
  zero: {
    options: {
      html: !1,
      xhtmlOut: !1,
      breaks: !1,
      langPrefix: "language-",
      linkify: !1,
      typographer: !1,
      quotes: "“”‘’",
      highlight: null,
      maxNesting: 20
    },
    components: {
      core: { rules: [
        "normalize",
        "block",
        "strip_references",
        "inline",
        "text_join"
      ] },
      block: { rules: ["paragraph"] },
      inline: {
        rules: ["text"],
        rules2: ["balance_pairs", "fragments_join"]
      }
    }
  },
  commonmark: {
    options: {
      html: !0,
      xhtmlOut: !0,
      breaks: !1,
      langPrefix: "language-",
      linkify: !1,
      typographer: !1,
      quotes: "“”‘’",
      highlight: null,
      maxNesting: 20
    },
    components: {
      core: { rules: [
        "normalize",
        "block",
        "strip_references",
        "inline",
        "text_join"
      ] },
      block: { rules: [
        "blockquote",
        "code",
        "fence",
        "heading",
        "hr",
        "html_block",
        "lheading",
        "list",
        "reference",
        "paragraph"
      ] },
      inline: {
        rules: [
          "autolink",
          "backticks",
          "emphasis",
          "entity",
          "escape",
          "html_inline",
          "image",
          "link",
          "newline",
          "text"
        ],
        rules2: [
          "balance_pairs",
          "emphasis",
          "fragments_join"
        ]
      }
    }
  }
}, Zh = /^(vbscript|javascript|file|data):/, Gh = /^data:image\/(gif|png|jpeg|webp);/, Br = [
  "http:",
  "https:",
  "mailto:"
], dt = class {
  validateLink(e) {
    let t = e.trim().toLowerCase();
    return !Zh.test(t) || Gh.test(t);
  }
  normalizeLink(e) {
    let t = pa(e, !0);
    if (t.hostname && (!t.protocol || Br.indexOf(t.protocol) >= 0)) try {
      t.hostname = $r.toASCII(t.hostname);
    } catch {
    }
    return t.auth && (t.auth = ft(t.auth)), t.hostname && (t.hostname = ft(t.hostname)), t.pathname && (t.pathname = ft(t.pathname)), t.search && (t.search = ft(t.search)), t.hash && (t.hash = ft(t.hash)), ha(t);
  }
  normalizeLinkText(e) {
    let t = pa(e, !0);
    if (t.hostname && (!t.protocol || Br.indexOf(t.protocol) >= 0)) try {
      t.hostname = $r.toUnicode(t.hostname);
    } catch {
    }
    return Ht(ha(t), Ht.defaultChars + "%");
  }
  constructor(...e) {
    G(this, "inline", new ys()), G(this, "block", new bs()), G(this, "core", new fs()), G(this, "renderer", new us()), G(this, "linkify", new Ih()), G(this, "utils", eu), G(this, "helpers", Object.assign({}, mu));
    let [t, n] = e;
    typeof t == "string" ? (this.configure(t), n && this.set(n)) : (this.configure("default"), this.set(t || {}));
  }
  set(e) {
    return Object.assign(this.options, e), this;
  }
  configure(e) {
    let t;
    if (typeof e == "string") {
      let r = e;
      if (t = Jh[r], !t) throw Error(`Wrong 'markdown-it' preset "${r}", check name`);
    } else t = e;
    if (!t) throw Error("Wrong `markdown-it` preset, can't be empty");
    t.options && (this.options = { ...t.options });
    let n = t.components;
    if (n) {
      var a;
      [
        "core",
        "block",
        "inline"
      ].forEach((i) => {
        var o;
        let s = (o = n[i]) == null ? void 0 : o.rules;
        s && this[i].ruler.enableOnly(s);
      });
      let r = (a = n.inline) == null ? void 0 : a.rules2;
      r && this.inline.ruler2.enableOnly(r);
    }
    return this;
  }
  enable(e, t = !1) {
    let n = [];
    Array.isArray(e) || (e = [e]), [
      "core",
      "block",
      "inline"
    ].forEach((r) => {
      n = n.concat(this[r].ruler.enable(e, !0));
    }), n = n.concat(this.inline.ruler2.enable(e, !0));
    let a = e.filter((r) => n.indexOf(r) < 0);
    if (a.length && !t) throw Error(`MarkdownIt. Failed to enable unknown rule(s): ${a}`);
    return this;
  }
  disable(e, t = !1) {
    let n = [];
    Array.isArray(e) || (e = [e]), [
      "core",
      "block",
      "inline"
    ].forEach((r) => {
      n = n.concat(this[r].ruler.disable(e, !0));
    }), n = n.concat(this.inline.ruler2.disable(e, !0));
    let a = e.filter((r) => n.indexOf(r) < 0);
    if (a.length && !t) throw Error(`MarkdownIt. Failed to disable unknown rule(s): ${a}`);
    return this;
  }
  use(e, ...t) {
    return e.apply(e, [this, ...t]), this;
  }
  parse(e, t) {
    if (typeof e != "string") throw Error("Input data should be a String");
    let n = new this.core.State(e, this, t);
    return this.core.process(n), n.tokens;
  }
  render(e, t = {}) {
    return this.renderer.render(this.parse(e, t), this.options, t);
  }
  parseInline(e, t) {
    let n = new this.core.State(e, this, t);
    return n.inlineMode = !0, this.core.process(n), n.tokens;
  }
  renderInline(e, t = {}) {
    return this.renderer.render(this.parseInline(e, t), this.options, t);
  }
};
G(dt, "Token", It), G(dt, "Ruler", dn), G(dt, "Renderer", us), G(dt, "ParserCore", fs), G(dt, "StateCore", hs), G(dt, "ParserBlock", bs), G(dt, "StateBlock", gs), G(dt, "ParserInline", ys), G(dt, "StateInline", vs);
var Xh = ls(dt);
function Yh(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function Rs(e) {
  return e instanceof Map ? e.clear = e.delete = e.set = function() {
    throw new Error("map is read-only");
  } : e instanceof Set && (e.add = e.clear = e.delete = function() {
    throw new Error("set is read-only");
  }), Object.freeze(e), Object.getOwnPropertyNames(e).forEach((t) => {
    const n = e[t], a = typeof n;
    (a === "object" || a === "function") && !Object.isFrozen(n) && Rs(n);
  }), e;
}
class Pr {
  /**
   * @param {CompiledMode} mode
   */
  constructor(t) {
    t.data === void 0 && (t.data = {}), this.data = t.data, this.isMatchIgnored = !1;
  }
  ignoreMatch() {
    this.isMatchIgnored = !0;
  }
}
function As(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
function _t(e, ...t) {
  const n = /* @__PURE__ */ Object.create(null);
  for (const a in e)
    n[a] = e[a];
  return t.forEach(function(a) {
    for (const r in a)
      n[r] = a[r];
  }), /** @type {T} */
  n;
}
const Vh = "</span>", jr = (e) => !!e.scope, Qh = (e, { prefix: t }) => {
  if (e.startsWith("language:"))
    return e.replace("language:", "language-");
  if (e.includes(".")) {
    const n = e.split(".");
    return [
      `${t}${n.shift()}`,
      ...n.map((a, r) => `${a}${"_".repeat(r + 1)}`)
    ].join(" ");
  }
  return `${t}${e}`;
};
class ep {
  /**
   * Creates a new HTMLRenderer
   *
   * @param {Tree} parseTree - the parse tree (must support `walk` API)
   * @param {{classPrefix: string}} options
   */
  constructor(t, n) {
    this.buffer = "", this.classPrefix = n.classPrefix, t.walk(this);
  }
  /**
   * Adds texts to the output stream
   *
   * @param {string} text */
  addText(t) {
    this.buffer += As(t);
  }
  /**
   * Adds a node open to the output stream (if needed)
   *
   * @param {Node} node */
  openNode(t) {
    if (!jr(t)) return;
    const n = Qh(
      t.scope,
      { prefix: this.classPrefix }
    );
    this.span(n);
  }
  /**
   * Adds a node close to the output stream (if needed)
   *
   * @param {Node} node */
  closeNode(t) {
    jr(t) && (this.buffer += Vh);
  }
  /**
   * returns the accumulated buffer
  */
  value() {
    return this.buffer;
  }
  // helpers
  /**
   * Builds a span element
   *
   * @param {string} className */
  span(t) {
    this.buffer += `<span class="${t}">`;
  }
}
const Ur = (e = {}) => {
  const t = { children: [] };
  return Object.assign(t, e), t;
};
class Da {
  constructor() {
    this.rootNode = Ur(), this.stack = [this.rootNode];
  }
  get top() {
    return this.stack[this.stack.length - 1];
  }
  get root() {
    return this.rootNode;
  }
  /** @param {Node} node */
  add(t) {
    this.top.children.push(t);
  }
  /** @param {string} scope */
  openNode(t) {
    const n = Ur({ scope: t });
    this.add(n), this.stack.push(n);
  }
  closeNode() {
    if (this.stack.length > 1)
      return this.stack.pop();
  }
  closeAllNodes() {
    for (; this.closeNode(); ) ;
  }
  toJSON() {
    return JSON.stringify(this.rootNode, null, 4);
  }
  /**
   * @typedef { import("./html_renderer").Renderer } Renderer
   * @param {Renderer} builder
   */
  walk(t) {
    return this.constructor._walk(t, this.rootNode);
  }
  /**
   * @param {Renderer} builder
   * @param {Node} node
   */
  static _walk(t, n) {
    return typeof n == "string" ? t.addText(n) : n.children && (t.openNode(n), n.children.forEach((a) => this._walk(t, a)), t.closeNode(n)), t;
  }
  /**
   * @param {Node} node
   */
  static _collapse(t) {
    typeof t != "string" && t.children && (t.children.every((n) => typeof n == "string") ? t.children = [t.children.join("")] : t.children.forEach((n) => {
      Da._collapse(n);
    }));
  }
}
class tp extends Da {
  /**
   * @param {*} options
   */
  constructor(t) {
    super(), this.options = t;
  }
  /**
   * @param {string} text
   */
  addText(t) {
    t !== "" && this.add(t);
  }
  /** @param {string} scope */
  startScope(t) {
    this.openNode(t);
  }
  endScope() {
    this.closeNode();
  }
  /**
   * @param {Emitter & {root: DataNode}} emitter
   * @param {string} name
   */
  __addSublanguage(t, n) {
    const a = t.root;
    n && (a.scope = `language:${n}`), this.add(a);
  }
  toHTML() {
    return new ep(this, this.options).value();
  }
  finalize() {
    return this.closeAllNodes(), !0;
  }
}
function un(e) {
  return e ? typeof e == "string" ? e : e.source : null;
}
function Ss(e) {
  return $t("(?=", e, ")");
}
function np(e) {
  return $t("(?:", e, ")*");
}
function ap(e) {
  return $t("(?:", e, ")?");
}
function $t(...e) {
  return e.map((n) => un(n)).join("");
}
function rp(e) {
  const t = e[e.length - 1];
  return typeof t == "object" && t.constructor === Object ? (e.splice(e.length - 1, 1), t) : {};
}
function Ta(...e) {
  return "(" + (rp(e).capture ? "" : "?:") + e.map((a) => un(a)).join("|") + ")";
}
function Ds(e) {
  return new RegExp(e.toString() + "|").exec("").length - 1;
}
function ip(e, t) {
  const n = e && e.exec(t);
  return n && n.index === 0;
}
const sp = /\[(?:[^\\\]]|\\.)*\]|\(\??|\\([1-9][0-9]*)|\\./;
function Ma(e, { joinWith: t }) {
  let n = 0;
  return e.map((a) => {
    n += 1;
    const r = n;
    let i = un(a), o = "";
    for (; i.length > 0; ) {
      const s = sp.exec(i);
      if (!s) {
        o += i;
        break;
      }
      o += i.substring(0, s.index), i = i.substring(s.index + s[0].length), s[0][0] === "\\" && s[1] ? o += "\\" + String(Number(s[1]) + r) : (o += s[0], s[0] === "(" && n++);
    }
    return o;
  }).map((a) => `(${a})`).join(t);
}
const op = /\b\B/, Ts = "[a-zA-Z]\\w*", Fa = "[a-zA-Z_]\\w*", Ms = "\\b\\d+(\\.\\d+)?", Fs = "(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)", Is = "\\b(0b[01]+)", lp = "!|!=|!==|%|%=|&|&&|&=|\\*|\\*=|\\+|\\+=|,|-|-=|/=|/|:|;|<<|<<=|<=|<|===|==|=|>>>=|>>=|>=|>>>|>>|>|\\?|\\[|\\{|\\(|\\^|\\^=|\\||\\|=|\\|\\||~", cp = (e = {}) => {
  const t = /^#![ ]*\//;
  return e.binary && (e.begin = $t(
    t,
    /.*\b/,
    e.binary,
    /\b.*/
  )), _t({
    scope: "meta",
    begin: t,
    end: /$/,
    relevance: 0,
    /** @type {ModeCallback} */
    "on:begin": (n, a) => {
      n.index !== 0 && a.ignoreMatch();
    }
  }, e);
}, hn = {
  begin: "\\\\[\\s\\S]",
  relevance: 0
}, dp = {
  scope: "string",
  begin: "'",
  end: "'",
  illegal: "\\n",
  contains: [hn]
}, up = {
  scope: "string",
  begin: '"',
  end: '"',
  illegal: "\\n",
  contains: [hn]
}, hp = {
  begin: /\b(a|an|the|are|I'm|isn't|don't|doesn't|won't|but|just|should|pretty|simply|enough|gonna|going|wtf|so|such|will|you|your|they|like|more)\b/
}, Fn = function(e, t, n = {}) {
  const a = _t(
    {
      scope: "comment",
      begin: e,
      end: t,
      contains: []
    },
    n
  );
  a.contains.push({
    scope: "doctag",
    // hack to avoid the space from being included. the space is necessary to
    // match here to prevent the plain text rule below from gobbling up doctags
    begin: "[ ]*(?=(TODO|FIXME|NOTE|BUG|OPTIMIZE|HACK|XXX):)",
    end: /(TODO|FIXME|NOTE|BUG|OPTIMIZE|HACK|XXX):/,
    excludeBegin: !0,
    relevance: 0
  });
  const r = Ta(
    // list of common 1 and 2 letter words in English
    "I",
    "a",
    "is",
    "so",
    "us",
    "to",
    "at",
    "if",
    "in",
    "it",
    "on",
    // note: this is not an exhaustive list of contractions, just popular ones
    /[A-Za-z]+['](d|ve|re|ll|t|s|n)/,
    // contractions - can't we'd they're let's, etc
    /[A-Za-z]+[-][a-z]+/,
    // `no-way`, etc.
    /[A-Za-z][a-z]{2,}/
    // allow capitalized words at beginning of sentences
  );
  return a.contains.push(
    {
      // TODO: how to include ", (, ) without breaking grammars that use these for
      // comment delimiters?
      // begin: /[ ]+([()"]?([A-Za-z'-]{3,}|is|a|I|so|us|[tT][oO]|at|if|in|it|on)[.]?[()":]?([.][ ]|[ ]|\))){3}/
      // ---
      // this tries to find sequences of 3 english words in a row (without any
      // "programming" type syntax) this gives us a strong signal that we've
      // TRULY found a comment - vs perhaps scanning with the wrong language.
      // It's possible to find something that LOOKS like the start of the
      // comment - but then if there is no readable text - good chance it is a
      // false match and not a comment.
      //
      // for a visual example please see:
      // https://github.com/highlightjs/highlight.js/issues/2827
      begin: $t(
        /[ ]+/,
        // necessary to prevent us gobbling up doctags like /* @author Bob Mcgill */
        "(",
        r,
        /[.]?[:]?([.][ ]|[ ])/,
        "){3}"
      )
      // look for 3 words in a row
    }
  ), a;
}, pp = Fn("//", "$"), fp = Fn("/\\*", "\\*/"), gp = Fn("#", "$"), mp = {
  scope: "number",
  begin: Ms,
  relevance: 0
}, bp = {
  scope: "number",
  begin: Fs,
  relevance: 0
}, vp = {
  scope: "number",
  begin: Is,
  relevance: 0
}, zp = {
  scope: "regexp",
  begin: /\/(?=[^/\n]*\/)/,
  end: /\/[gimuy]*/,
  contains: [
    hn,
    {
      begin: /\[/,
      end: /\]/,
      relevance: 0,
      contains: [hn]
    }
  ]
}, kp = {
  scope: "title",
  begin: Ts,
  relevance: 0
}, qp = {
  scope: "title",
  begin: Fa,
  relevance: 0
}, yp = {
  // excludes method names from keyword processing
  begin: "\\.\\s*" + Fa,
  relevance: 0
}, wp = function(e) {
  return Object.assign(
    e,
    {
      /** @type {ModeCallback} */
      "on:begin": (t, n) => {
        n.data._beginMatch = t[1];
      },
      /** @type {ModeCallback} */
      "on:end": (t, n) => {
        n.data._beginMatch !== t[1] && n.ignoreMatch();
      }
    }
  );
};
var zn = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  APOS_STRING_MODE: dp,
  BACKSLASH_ESCAPE: hn,
  BINARY_NUMBER_MODE: vp,
  BINARY_NUMBER_RE: Is,
  COMMENT: Fn,
  C_BLOCK_COMMENT_MODE: fp,
  C_LINE_COMMENT_MODE: pp,
  C_NUMBER_MODE: bp,
  C_NUMBER_RE: Fs,
  END_SAME_AS_BEGIN: wp,
  HASH_COMMENT_MODE: gp,
  IDENT_RE: Ts,
  MATCH_NOTHING_RE: op,
  METHOD_GUARD: yp,
  NUMBER_MODE: mp,
  NUMBER_RE: Ms,
  PHRASAL_WORDS_MODE: hp,
  QUOTE_STRING_MODE: up,
  REGEXP_MODE: zp,
  RE_STARTERS_RE: lp,
  SHEBANG: cp,
  TITLE_MODE: kp,
  UNDERSCORE_IDENT_RE: Fa,
  UNDERSCORE_TITLE_MODE: qp
});
function xp(e, t) {
  e.input[e.index - 1] === "." && t.ignoreMatch();
}
function _p(e, t) {
  e.className !== void 0 && (e.scope = e.className, delete e.className);
}
function Cp(e, t) {
  t && e.beginKeywords && (e.begin = "\\b(" + e.beginKeywords.split(" ").join("|") + ")(?!\\.)(?=\\b|\\s)", e.__beforeBegin = xp, e.keywords = e.keywords || e.beginKeywords, delete e.beginKeywords, e.relevance === void 0 && (e.relevance = 0));
}
function Np(e, t) {
  Array.isArray(e.illegal) && (e.illegal = Ta(...e.illegal));
}
function Ep(e, t) {
  if (e.match) {
    if (e.begin || e.end) throw new Error("begin & end are not supported with match");
    e.begin = e.match, delete e.match;
  }
}
function Rp(e, t) {
  e.relevance === void 0 && (e.relevance = 1);
}
const Ap = (e, t) => {
  if (!e.beforeMatch) return;
  if (e.starts) throw new Error("beforeMatch cannot be used with starts");
  const n = Object.assign({}, e);
  Object.keys(e).forEach((a) => {
    delete e[a];
  }), e.keywords = n.keywords, e.begin = $t(n.beforeMatch, Ss(n.begin)), e.starts = {
    relevance: 0,
    contains: [
      Object.assign(n, { endsParent: !0 })
    ]
  }, e.relevance = 0, delete n.beforeMatch;
}, Sp = [
  "of",
  "and",
  "for",
  "in",
  "not",
  "or",
  "if",
  "then",
  "parent",
  // common variable name
  "list",
  // common variable name
  "value"
  // common variable name
], Dp = "keyword";
function Os(e, t, n = Dp) {
  const a = /* @__PURE__ */ Object.create(null);
  return typeof e == "string" ? r(n, e.split(" ")) : Array.isArray(e) ? r(n, e) : Object.keys(e).forEach(function(i) {
    Object.assign(
      a,
      Os(e[i], t, i)
    );
  }), a;
  function r(i, o) {
    t && (o = o.map((s) => s.toLowerCase())), o.forEach(function(s) {
      const c = s.split("|");
      a[c[0]] = [i, Tp(c[0], c[1])];
    });
  }
}
function Tp(e, t) {
  return t ? Number(t) : Mp(e) ? 0 : 1;
}
function Mp(e) {
  return Sp.includes(e.toLowerCase());
}
const Wr = {}, Ot = (e) => {
  console.error(e);
}, Hr = (e, ...t) => {
  console.log(`WARN: ${e}`, ...t);
}, Pt = (e, t) => {
  Wr[`${e}/${t}`] || (console.log(`Deprecated as of ${e}. ${t}`), Wr[`${e}/${t}`] = !0);
}, Nn = new Error();
function Ls(e, t, { key: n }) {
  let a = 0;
  const r = e[n], i = {}, o = {};
  for (let s = 1; s <= t.length; s++)
    o[s + a] = r[s], i[s + a] = !0, a += Ds(t[s - 1]);
  e[n] = o, e[n]._emit = i, e[n]._multi = !0;
}
function Fp(e) {
  if (Array.isArray(e.begin)) {
    if (e.skip || e.excludeBegin || e.returnBegin)
      throw Ot("skip, excludeBegin, returnBegin not compatible with beginScope: {}"), Nn;
    if (typeof e.beginScope != "object" || e.beginScope === null)
      throw Ot("beginScope must be object"), Nn;
    Ls(e, e.begin, { key: "beginScope" }), e.begin = Ma(e.begin, { joinWith: "" });
  }
}
function Ip(e) {
  if (Array.isArray(e.end)) {
    if (e.skip || e.excludeEnd || e.returnEnd)
      throw Ot("skip, excludeEnd, returnEnd not compatible with endScope: {}"), Nn;
    if (typeof e.endScope != "object" || e.endScope === null)
      throw Ot("endScope must be object"), Nn;
    Ls(e, e.end, { key: "endScope" }), e.end = Ma(e.end, { joinWith: "" });
  }
}
function Op(e) {
  e.scope && typeof e.scope == "object" && e.scope !== null && (e.beginScope = e.scope, delete e.scope);
}
function Lp(e) {
  Op(e), typeof e.beginScope == "string" && (e.beginScope = { _wrap: e.beginScope }), typeof e.endScope == "string" && (e.endScope = { _wrap: e.endScope }), Fp(e), Ip(e);
}
function $p(e) {
  function t(o, s) {
    return new RegExp(
      un(o),
      "m" + (e.case_insensitive ? "i" : "") + (e.unicodeRegex ? "u" : "") + (s ? "g" : "")
    );
  }
  class n {
    constructor() {
      this.matchIndexes = {}, this.regexes = [], this.matchAt = 1, this.position = 0;
    }
    // @ts-ignore
    addRule(s, c) {
      c.position = this.position++, this.matchIndexes[this.matchAt] = c, this.regexes.push([c, s]), this.matchAt += Ds(s) + 1;
    }
    compile() {
      this.regexes.length === 0 && (this.exec = () => null);
      const s = this.regexes.map((c) => c[1]);
      this.matcherRe = t(Ma(s, { joinWith: "|" }), !0), this.lastIndex = 0;
    }
    /** @param {string} s */
    exec(s) {
      this.matcherRe.lastIndex = this.lastIndex;
      const c = this.matcherRe.exec(s);
      if (!c)
        return null;
      const d = c.findIndex((u, g) => g > 0 && u !== void 0), h = this.matchIndexes[d];
      return c.splice(0, d), Object.assign(c, h);
    }
  }
  class a {
    constructor() {
      this.rules = [], this.multiRegexes = [], this.count = 0, this.lastIndex = 0, this.regexIndex = 0;
    }
    // @ts-ignore
    getMatcher(s) {
      if (this.multiRegexes[s]) return this.multiRegexes[s];
      const c = new n();
      return this.rules.slice(s).forEach(([d, h]) => c.addRule(d, h)), c.compile(), this.multiRegexes[s] = c, c;
    }
    resumingScanAtSamePosition() {
      return this.regexIndex !== 0;
    }
    considerAll() {
      this.regexIndex = 0;
    }
    // @ts-ignore
    addRule(s, c) {
      this.rules.push([s, c]), c.type === "begin" && this.count++;
    }
    /** @param {string} s */
    exec(s) {
      const c = this.getMatcher(this.regexIndex);
      c.lastIndex = this.lastIndex;
      let d = c.exec(s);
      if (this.resumingScanAtSamePosition() && !(d && d.index === this.lastIndex)) {
        const h = this.getMatcher(0);
        h.lastIndex = this.lastIndex + 1, d = h.exec(s);
      }
      return d && (this.regexIndex += d.position + 1, this.regexIndex === this.count && this.considerAll()), d;
    }
  }
  function r(o) {
    const s = new a();
    return o.contains.forEach((c) => s.addRule(c.begin, { rule: c, type: "begin" })), o.terminatorEnd && s.addRule(o.terminatorEnd, { type: "end" }), o.illegal && s.addRule(o.illegal, { type: "illegal" }), s;
  }
  function i(o, s) {
    const c = (
      /** @type CompiledMode */
      o
    );
    if (o.isCompiled) return c;
    [
      _p,
      // do this early so compiler extensions generally don't have to worry about
      // the distinction between match/begin
      Ep,
      Lp,
      Ap
    ].forEach((h) => h(o, s)), e.compilerExtensions.forEach((h) => h(o, s)), o.__beforeBegin = null, [
      Cp,
      // do this later so compiler extensions that come earlier have access to the
      // raw array if they wanted to perhaps manipulate it, etc.
      Np,
      // default to 1 relevance if not specified
      Rp
    ].forEach((h) => h(o, s)), o.isCompiled = !0;
    let d = null;
    return typeof o.keywords == "object" && o.keywords.$pattern && (o.keywords = Object.assign({}, o.keywords), d = o.keywords.$pattern, delete o.keywords.$pattern), d = d || /\w+/, o.keywords && (o.keywords = Os(o.keywords, e.case_insensitive)), c.keywordPatternRe = t(d, !0), s && (o.begin || (o.begin = /\B|\b/), c.beginRe = t(c.begin), !o.end && !o.endsWithParent && (o.end = /\B|\b/), o.end && (c.endRe = t(c.end)), c.terminatorEnd = un(c.end) || "", o.endsWithParent && s.terminatorEnd && (c.terminatorEnd += (o.end ? "|" : "") + s.terminatorEnd)), o.illegal && (c.illegalRe = t(
      /** @type {RegExp | string} */
      o.illegal
    )), o.contains || (o.contains = []), o.contains = [].concat(...o.contains.map(function(h) {
      return Bp(h === "self" ? o : h);
    })), o.contains.forEach(function(h) {
      i(
        /** @type Mode */
        h,
        c
      );
    }), o.starts && i(o.starts, s), c.matcher = r(c), c;
  }
  if (e.compilerExtensions || (e.compilerExtensions = []), e.contains && e.contains.includes("self"))
    throw new Error("ERR: contains `self` is not supported at the top-level of a language.  See documentation.");
  return e.classNameAliases = _t(e.classNameAliases || {}), i(
    /** @type Mode */
    e
  );
}
function $s(e) {
  return e ? e.endsWithParent || $s(e.starts) : !1;
}
function Bp(e) {
  return e.variants && !e.cachedVariants && (e.cachedVariants = e.variants.map(function(t) {
    return _t(e, { variants: null }, t);
  })), e.cachedVariants ? e.cachedVariants : $s(e) ? _t(e, { starts: e.starts ? _t(e.starts) : null }) : Object.isFrozen(e) ? _t(e) : e;
}
var Pp = "11.11.1";
class jp extends Error {
  constructor(t, n) {
    super(t), this.name = "HTMLInjectionError", this.html = n;
  }
}
const Xn = As, Kr = _t, Jr = Symbol("nomatch"), Up = 7, Bs = function(e) {
  const t = /* @__PURE__ */ Object.create(null), n = /* @__PURE__ */ Object.create(null), a = [];
  let r = !0;
  const i = "Could not find the language '{}', did you forget to load/include a language module?", o = { disableAutodetect: !0, name: "Plain text", contains: [] };
  let s = {
    ignoreUnescapedHTML: !1,
    throwUnescapedHTML: !1,
    noHighlightRe: /^(no-?highlight)$/i,
    languageDetectRe: /\blang(?:uage)?-([\w-]+)\b/i,
    classPrefix: "hljs-",
    cssSelector: "pre code",
    languages: null,
    // beta configuration options, subject to change, welcome to discuss
    // https://github.com/highlightjs/highlight.js/issues/1086
    __emitter: tp
  };
  function c(_) {
    return s.noHighlightRe.test(_);
  }
  function d(_) {
    let I = _.className + " ";
    I += _.parentNode ? _.parentNode.className : "";
    const A = s.languageDetectRe.exec(I);
    if (A) {
      const O = M(A[1]);
      return O || (Hr(i.replace("{}", A[1])), Hr("Falling back to no-highlight mode for this block.", _)), O ? A[1] : "no-highlight";
    }
    return I.split(/\s+/).find((O) => c(O) || M(O));
  }
  function h(_, I, A) {
    let O = "", K = "";
    typeof I == "object" ? (O = _, A = I.ignoreIllegals, K = I.language) : (Pt("10.7.0", "highlight(lang, code, ...args) has been deprecated."), Pt("10.7.0", `Please use highlight(code, options) instead.
https://github.com/highlightjs/highlight.js/issues/2277`), K = _, O = I), A === void 0 && (A = !0);
    const J = {
      code: O,
      language: K
    };
    D("before:highlight", J);
    const te = J.result ? J.result : u(J.language, J.code, A);
    return te.code = J.code, D("after:highlight", te), te;
  }
  function u(_, I, A, O) {
    const K = /* @__PURE__ */ Object.create(null);
    function J(W, Y) {
      return W.keywords[Y];
    }
    function te() {
      if (!ae.keywords) {
        Ne.addText(se);
        return;
      }
      let W = 0;
      ae.keywordPatternRe.lastIndex = 0;
      let Y = ae.keywordPatternRe.exec(se), de = "";
      for (; Y; ) {
        de += se.substring(W, Y.index);
        const T = _e.case_insensitive ? Y[0].toLowerCase() : Y[0], V = J(ae, T);
        if (V) {
          const [ue, pe] = V;
          if (Ne.addText(de), de = "", K[T] = (K[T] || 0) + 1, K[T] <= Up && (ze += pe), ue.startsWith("_"))
            de += Y[0];
          else {
            const Q = _e.classNameAliases[ue] || ue;
            qe(Y[0], Q);
          }
        } else
          de += Y[0];
        W = ae.keywordPatternRe.lastIndex, Y = ae.keywordPatternRe.exec(se);
      }
      de += se.substring(W), Ne.addText(de);
    }
    function fe() {
      if (se === "") return;
      let W = null;
      if (typeof ae.subLanguage == "string") {
        if (!t[ae.subLanguage]) {
          Ne.addText(se);
          return;
        }
        W = u(ae.subLanguage, se, !0, Xe[ae.subLanguage]), Xe[ae.subLanguage] = /** @type {CompiledMode} */
        W._top;
      } else
        W = m(se, ae.subLanguage.length ? ae.subLanguage : null);
      ae.relevance > 0 && (ze += W.relevance), Ne.__addSublanguage(W._emitter, W.language);
    }
    function he() {
      ae.subLanguage != null ? fe() : te(), se = "";
    }
    function qe(W, Y) {
      W !== "" && (Ne.startScope(Y), Ne.addText(W), Ne.endScope());
    }
    function De(W, Y) {
      let de = 1;
      const T = Y.length - 1;
      for (; de <= T; ) {
        if (!W._emit[de]) {
          de++;
          continue;
        }
        const V = _e.classNameAliases[W[de]] || W[de], ue = Y[de];
        V ? qe(ue, V) : (se = ue, te(), se = ""), de++;
      }
    }
    function Be(W, Y) {
      return W.scope && typeof W.scope == "string" && Ne.openNode(_e.classNameAliases[W.scope] || W.scope), W.beginScope && (W.beginScope._wrap ? (qe(se, _e.classNameAliases[W.beginScope._wrap] || W.beginScope._wrap), se = "") : W.beginScope._multi && (De(W.beginScope, Y), se = "")), ae = Object.create(W, { parent: { value: ae } }), ae;
    }
    function Te(W, Y, de) {
      let T = ip(W.endRe, de);
      if (T) {
        if (W["on:end"]) {
          const V = new Pr(W);
          W["on:end"](Y, V), V.isMatchIgnored && (T = !1);
        }
        if (T) {
          for (; W.endsParent && W.parent; )
            W = W.parent;
          return W;
        }
      }
      if (W.endsWithParent)
        return Te(W.parent, Y, de);
    }
    function Le(W) {
      return ae.matcher.regexIndex === 0 ? (se += W[0], 1) : (Ue = !0, 0);
    }
    function j(W) {
      const Y = W[0], de = W.rule, T = new Pr(de), V = [de.__beforeBegin, de["on:begin"]];
      for (const ue of V)
        if (ue && (ue(W, T), T.isMatchIgnored))
          return Le(Y);
      return de.skip ? se += Y : (de.excludeBegin && (se += Y), he(), !de.returnBegin && !de.excludeBegin && (se = Y)), Be(de, W), de.returnBegin ? 0 : Y.length;
    }
    function B(W) {
      const Y = W[0], de = I.substring(W.index), T = Te(ae, W, de);
      if (!T)
        return Jr;
      const V = ae;
      ae.endScope && ae.endScope._wrap ? (he(), qe(Y, ae.endScope._wrap)) : ae.endScope && ae.endScope._multi ? (he(), De(ae.endScope, W)) : V.skip ? se += Y : (V.returnEnd || V.excludeEnd || (se += Y), he(), V.excludeEnd && (se = Y));
      do
        ae.scope && Ne.closeNode(), !ae.skip && !ae.subLanguage && (ze += ae.relevance), ae = ae.parent;
      while (ae !== T.parent);
      return T.starts && Be(T.starts, W), V.returnEnd ? 0 : Y.length;
    }
    function ge() {
      const W = [];
      for (let Y = ae; Y !== _e; Y = Y.parent)
        Y.scope && W.unshift(Y.scope);
      W.forEach((Y) => Ne.openNode(Y));
    }
    let be = {};
    function me(W, Y) {
      const de = Y && Y[0];
      if (se += W, de == null)
        return he(), 0;
      if (be.type === "begin" && Y.type === "end" && be.index === Y.index && de === "") {
        if (se += I.slice(Y.index, Y.index + 1), !r) {
          const T = new Error(`0 width match regex (${_})`);
          throw T.languageName = _, T.badRule = be.rule, T;
        }
        return 1;
      }
      if (be = Y, Y.type === "begin")
        return j(Y);
      if (Y.type === "illegal" && !A) {
        const T = new Error('Illegal lexeme "' + de + '" for mode "' + (ae.scope || "<unnamed>") + '"');
        throw T.mode = ae, T;
      } else if (Y.type === "end") {
        const T = B(Y);
        if (T !== Jr)
          return T;
      }
      if (Y.type === "illegal" && de === "")
        return se += `
`, 1;
      if (Ze > 1e5 && Ze > Y.index * 3)
        throw new Error("potential infinite loop, way more iterations than matches");
      return se += de, de.length;
    }
    const _e = M(_);
    if (!_e)
      throw Ot(i.replace("{}", _)), new Error('Unknown language: "' + _ + '"');
    const Ce = $p(_e);
    let Pe = "", ae = O || Ce;
    const Xe = {}, Ne = new s.__emitter(s);
    ge();
    let se = "", ze = 0, ve = 0, Ze = 0, Ue = !1;
    try {
      if (_e.__emitTokens)
        _e.__emitTokens(I, Ne);
      else {
        for (ae.matcher.considerAll(); ; ) {
          Ze++, Ue ? Ue = !1 : ae.matcher.considerAll(), ae.matcher.lastIndex = ve;
          const W = ae.matcher.exec(I);
          if (!W) break;
          const Y = I.substring(ve, W.index), de = me(Y, W);
          ve = W.index + de;
        }
        me(I.substring(ve));
      }
      return Ne.finalize(), Pe = Ne.toHTML(), {
        language: _,
        value: Pe,
        relevance: ze,
        illegal: !1,
        _emitter: Ne,
        _top: ae
      };
    } catch (W) {
      if (W.message && W.message.includes("Illegal"))
        return {
          language: _,
          value: Xn(I),
          illegal: !0,
          relevance: 0,
          _illegalBy: {
            message: W.message,
            index: ve,
            context: I.slice(ve - 100, ve + 100),
            mode: W.mode,
            resultSoFar: Pe
          },
          _emitter: Ne
        };
      if (r)
        return {
          language: _,
          value: Xn(I),
          illegal: !1,
          relevance: 0,
          errorRaised: W,
          _emitter: Ne,
          _top: ae
        };
      throw W;
    }
  }
  function g(_) {
    const I = {
      value: Xn(_),
      illegal: !1,
      relevance: 0,
      _top: o,
      _emitter: new s.__emitter(s)
    };
    return I._emitter.addText(_), I;
  }
  function m(_, I) {
    I = I || s.languages || Object.keys(t);
    const A = g(_), O = I.filter(M).filter(q).map(
      (he) => u(he, _, !1)
    );
    O.unshift(A);
    const K = O.sort((he, qe) => {
      if (he.relevance !== qe.relevance) return qe.relevance - he.relevance;
      if (he.language && qe.language) {
        if (M(he.language).supersetOf === qe.language)
          return 1;
        if (M(qe.language).supersetOf === he.language)
          return -1;
      }
      return 0;
    }), [J, te] = K, fe = J;
    return fe.secondBest = te, fe;
  }
  function f(_, I, A) {
    const O = I && n[I] || A;
    _.classList.add("hljs"), _.classList.add(`language-${O}`);
  }
  function k(_) {
    let I = null;
    const A = d(_);
    if (c(A)) return;
    if (D(
      "before:highlightElement",
      { el: _, language: A }
    ), _.dataset.highlighted) {
      console.log("Element previously highlighted. To highlight again, first unset `dataset.highlighted`.", _);
      return;
    }
    if (_.children.length > 0 && (s.ignoreUnescapedHTML || (console.warn("One of your code blocks includes unescaped HTML. This is a potentially serious security risk."), console.warn("https://github.com/highlightjs/highlight.js/wiki/security"), console.warn("The element with unescaped HTML:"), console.warn(_)), s.throwUnescapedHTML))
      throw new jp(
        "One of your code blocks includes unescaped HTML.",
        _.innerHTML
      );
    I = _;
    const O = I.textContent, K = A ? h(O, { language: A, ignoreIllegals: !0 }) : m(O);
    _.innerHTML = K.value, _.dataset.highlighted = "yes", f(_, A, K.language), _.result = {
      language: K.language,
      // TODO: remove with version 11.0
      re: K.relevance,
      relevance: K.relevance
    }, K.secondBest && (_.secondBest = {
      language: K.secondBest.language,
      relevance: K.secondBest.relevance
    }), D("after:highlightElement", { el: _, result: K, text: O });
  }
  function b(_) {
    s = Kr(s, _);
  }
  const y = () => {
    z(), Pt("10.6.0", "initHighlighting() deprecated.  Use highlightAll() now.");
  };
  function w() {
    z(), Pt("10.6.0", "initHighlightingOnLoad() deprecated.  Use highlightAll() now.");
  }
  let x = !1;
  function z() {
    function _() {
      z();
    }
    if (document.readyState === "loading") {
      x || window.addEventListener("DOMContentLoaded", _, !1), x = !0;
      return;
    }
    document.querySelectorAll(s.cssSelector).forEach(k);
  }
  function C(_, I) {
    let A = null;
    try {
      A = I(e);
    } catch (O) {
      if (Ot("Language definition for '{}' could not be registered.".replace("{}", _)), r)
        Ot(O);
      else
        throw O;
      A = o;
    }
    A.name || (A.name = _), t[_] = A, A.rawDefinition = I.bind(null, e), A.aliases && E(A.aliases, { languageName: _ });
  }
  function v(_) {
    delete t[_];
    for (const I of Object.keys(n))
      n[I] === _ && delete n[I];
  }
  function R() {
    return Object.keys(t);
  }
  function M(_) {
    return _ = (_ || "").toLowerCase(), t[_] || t[n[_]];
  }
  function E(_, { languageName: I }) {
    typeof _ == "string" && (_ = [_]), _.forEach((A) => {
      n[A.toLowerCase()] = I;
    });
  }
  function q(_) {
    const I = M(_);
    return I && !I.disableAutodetect;
  }
  function S(_) {
    _["before:highlightBlock"] && !_["before:highlightElement"] && (_["before:highlightElement"] = (I) => {
      _["before:highlightBlock"](
        Object.assign({ block: I.el }, I)
      );
    }), _["after:highlightBlock"] && !_["after:highlightElement"] && (_["after:highlightElement"] = (I) => {
      _["after:highlightBlock"](
        Object.assign({ block: I.el }, I)
      );
    });
  }
  function $(_) {
    S(_), a.push(_);
  }
  function P(_) {
    const I = a.indexOf(_);
    I !== -1 && a.splice(I, 1);
  }
  function D(_, I) {
    const A = _;
    a.forEach(function(O) {
      O[A] && O[A](I);
    });
  }
  function F(_) {
    return Pt("10.7.0", "highlightBlock will be removed entirely in v12.0"), Pt("10.7.0", "Please use highlightElement now."), k(_);
  }
  Object.assign(e, {
    highlight: h,
    highlightAuto: m,
    highlightAll: z,
    highlightElement: k,
    // TODO: Remove with v12 API
    highlightBlock: F,
    configure: b,
    initHighlighting: y,
    initHighlightingOnLoad: w,
    registerLanguage: C,
    unregisterLanguage: v,
    listLanguages: R,
    getLanguage: M,
    registerAliases: E,
    autoDetection: q,
    inherit: Kr,
    addPlugin: $,
    removePlugin: P
  }), e.debugMode = function() {
    r = !1;
  }, e.safeMode = function() {
    r = !0;
  }, e.versionString = Pp, e.regex = {
    concat: $t,
    lookahead: Ss,
    either: Ta,
    optional: ap,
    anyNumberOfTimes: np
  };
  for (const _ in zn)
    typeof zn[_] == "object" && Rs(zn[_]);
  return Object.assign(e, zn), e;
}, Jt = Bs({});
Jt.newInstance = () => Bs({});
var Wp = Jt;
Jt.HighlightJS = Jt;
Jt.default = Jt;
const Hp = /* @__PURE__ */ Yh(Wp), Zr = "[A-Za-z$_][0-9A-Za-z$_]*", Kp = [
  "as",
  // for exports
  "in",
  "of",
  "if",
  "for",
  "while",
  "finally",
  "var",
  "new",
  "function",
  "do",
  "return",
  "void",
  "else",
  "break",
  "catch",
  "instanceof",
  "with",
  "throw",
  "case",
  "default",
  "try",
  "switch",
  "continue",
  "typeof",
  "delete",
  "let",
  "yield",
  "const",
  "class",
  // JS handles these with a special rule
  // "get",
  // "set",
  "debugger",
  "async",
  "await",
  "static",
  "import",
  "from",
  "export",
  "extends",
  // It's reached stage 3, which is "recommended for implementation":
  "using"
], Jp = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], Ps = [
  // Fundamental objects
  "Object",
  "Function",
  "Boolean",
  "Symbol",
  // numbers and dates
  "Math",
  "Date",
  "Number",
  "BigInt",
  // text
  "String",
  "RegExp",
  // Indexed collections
  "Array",
  "Float32Array",
  "Float64Array",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Int32Array",
  "Uint16Array",
  "Uint32Array",
  "BigInt64Array",
  "BigUint64Array",
  // Keyed collections
  "Set",
  "Map",
  "WeakSet",
  "WeakMap",
  // Structured data
  "ArrayBuffer",
  "SharedArrayBuffer",
  "Atomics",
  "DataView",
  "JSON",
  // Control abstraction objects
  "Promise",
  "Generator",
  "GeneratorFunction",
  "AsyncFunction",
  // Reflection
  "Reflect",
  "Proxy",
  // Internationalization
  "Intl",
  // WebAssembly
  "WebAssembly"
], js = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], Us = [
  "setInterval",
  "setTimeout",
  "clearInterval",
  "clearTimeout",
  "require",
  "exports",
  "eval",
  "isFinite",
  "isNaN",
  "parseFloat",
  "parseInt",
  "decodeURI",
  "decodeURIComponent",
  "encodeURI",
  "encodeURIComponent",
  "escape",
  "unescape"
], Zp = [
  "arguments",
  "this",
  "super",
  "console",
  "window",
  "document",
  "localStorage",
  "sessionStorage",
  "module",
  "global"
  // Node.js
], Gp = [].concat(
  Us,
  Ps,
  js
);
function Xp(e) {
  const t = e.regex, n = (A, { after: O }) => {
    const K = "</" + A[0].slice(1);
    return A.input.indexOf(K, O) !== -1;
  }, a = Zr, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (A, O) => {
      const K = A[0].length + A.index, J = A.input[K];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        J === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        J === ","
      ) {
        O.ignoreMatch();
        return;
      }
      J === ">" && (n(A, { after: K }) || O.ignoreMatch());
      let te;
      const fe = A.input.substring(K);
      if (te = fe.match(/^\s*=/)) {
        O.ignoreMatch();
        return;
      }
      if ((te = fe.match(/^\s+extends\s+/)) && te.index === 0) {
        O.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: Zr,
    keyword: Kp,
    literal: Jp,
    built_in: Gp,
    "variable.language": Zp
  }, c = "[0-9](_?[0-9])*", d = `\\.(${c})`, h = "0|[1-9](_?[0-9])*|0[0-7]*[89][0-9]*", u = {
    className: "number",
    variants: [
      // DecimalLiteral
      { begin: `(\\b(${h})((${d})|\\.)?|(${d}))[eE][+-]?(${c})\\b` },
      { begin: `\\b(${h})\\b((${d})\\b|\\.)?|(${d})\\b` },
      // DecimalBigIntegerLiteral
      { begin: "\\b(0|[1-9](_?[0-9])*)n\\b" },
      // NonDecimalIntegerLiteral
      { begin: "\\b0[xX][0-9a-fA-F](_?[0-9a-fA-F])*n?\\b" },
      { begin: "\\b0[bB][0-1](_?[0-1])*n?\\b" },
      { begin: "\\b0[oO][0-7](_?[0-7])*n?\\b" },
      // LegacyOctalIntegerLiteral (does not include underscore separators)
      // https://tc39.es/ecma262/#sec-additional-syntax-numeric-literals
      { begin: "\\b0[0-7]+n?\\b" }
    ],
    relevance: 0
  }, g = {
    className: "subst",
    begin: "\\$\\{",
    end: "\\}",
    keywords: s,
    contains: []
    // defined later
  }, m = {
    begin: ".?html`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        g
      ],
      subLanguage: "xml"
    }
  }, f = {
    begin: ".?css`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        g
      ],
      subLanguage: "css"
    }
  }, k = {
    begin: ".?gql`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        g
      ],
      subLanguage: "graphql"
    }
  }, b = {
    className: "string",
    begin: "`",
    end: "`",
    contains: [
      e.BACKSLASH_ESCAPE,
      g
    ]
  }, w = {
    className: "comment",
    variants: [
      e.COMMENT(
        /\/\*\*(?!\/)/,
        "\\*/",
        {
          relevance: 0,
          contains: [
            {
              begin: "(?=@[A-Za-z]+)",
              relevance: 0,
              contains: [
                {
                  className: "doctag",
                  begin: "@[A-Za-z]+"
                },
                {
                  className: "type",
                  begin: "\\{",
                  end: "\\}",
                  excludeEnd: !0,
                  excludeBegin: !0,
                  relevance: 0
                },
                {
                  className: "variable",
                  begin: a + "(?=\\s*(-)|$)",
                  endsParent: !0,
                  relevance: 0
                },
                // eat spaces (not newlines) so we can find
                // types or variables
                {
                  begin: /(?=[^\n])\s/,
                  relevance: 0
                }
              ]
            }
          ]
        }
      ),
      e.C_BLOCK_COMMENT_MODE,
      e.C_LINE_COMMENT_MODE
    ]
  }, x = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    f,
    k,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    u
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  g.contains = x.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(x)
  });
  const z = [].concat(w, g.contains), C = z.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(z)
    }
  ]), v = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: s,
    contains: C
  }, R = {
    variants: [
      // class Car extends vehicle
      {
        match: [
          /class/,
          /\s+/,
          a,
          /\s+/,
          /extends/,
          /\s+/,
          t.concat(a, "(", t.concat(/\./, a), ")*")
        ],
        scope: {
          1: "keyword",
          3: "title.class",
          5: "keyword",
          7: "title.class.inherited"
        }
      },
      // class Car
      {
        match: [
          /class/,
          /\s+/,
          a
        ],
        scope: {
          1: "keyword",
          3: "title.class"
        }
      }
    ]
  }, M = {
    relevance: 0,
    match: t.either(
      // Hard coded exceptions
      /\bJSON/,
      // Float32Array, OutT
      /\b[A-Z][a-z]+([A-Z][a-z]*|\d)*/,
      // CSSFactory, CSSFactoryT
      /\b[A-Z]{2,}([A-Z][a-z]+|\d)+([A-Z][a-z]*)*/,
      // FPs, FPsT
      /\b[A-Z]{2,}[a-z]+([A-Z][a-z]+|\d)*([A-Z][a-z]*)*/
      // P
      // single letters are not highlighted
      // BLAH
      // this will be flagged as a UPPER_CASE_CONSTANT instead
    ),
    className: "title.class",
    keywords: {
      _: [
        // se we still get relevance credit for JS library classes
        ...Ps,
        ...js
      ]
    }
  }, E = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, q = {
    variants: [
      {
        match: [
          /function/,
          /\s+/,
          a,
          /(?=\s*\()/
        ]
      },
      // anonymous function
      {
        match: [
          /function/,
          /\s*(?=\()/
        ]
      }
    ],
    className: {
      1: "keyword",
      3: "title.function"
    },
    label: "func.def",
    contains: [v],
    illegal: /%/
  }, S = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function $(A) {
    return t.concat("(?!", A.join("|"), ")");
  }
  const P = {
    match: t.concat(
      /\b/,
      $([
        ...Us,
        "super",
        "import"
      ].map((A) => `${A}\\s*\\(`)),
      a,
      t.lookahead(/\s*\(/)
    ),
    className: "title.function",
    relevance: 0
  }, D = {
    begin: t.concat(/\./, t.lookahead(
      t.concat(a, /(?![0-9A-Za-z$_(])/)
    )),
    end: a,
    excludeBegin: !0,
    keywords: "prototype",
    className: "property",
    relevance: 0
  }, F = {
    match: [
      /get|set/,
      /\s+/,
      a,
      /(?=\()/
    ],
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      {
        // eat to avoid empty params
        begin: /\(\)/
      },
      v
    ]
  }, _ = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", I = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(_)
    ],
    keywords: "async",
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      v
    ]
  };
  return {
    name: "JavaScript",
    aliases: ["js", "jsx", "mjs", "cjs"],
    keywords: s,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: C, CLASS_REFERENCE: M },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      E,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      f,
      k,
      b,
      w,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      u,
      M,
      {
        scope: "attr",
        match: a + t.lookahead(":"),
        relevance: 0
      },
      I,
      {
        // "value" container
        begin: "(" + e.RE_STARTERS_RE + "|\\b(case|return|throw)\\b)\\s*",
        keywords: "return throw case",
        relevance: 0,
        contains: [
          w,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: _,
            returnBegin: !0,
            end: "\\s*=>",
            contains: [
              {
                className: "params",
                variants: [
                  {
                    begin: e.UNDERSCORE_IDENT_RE,
                    relevance: 0
                  },
                  {
                    className: null,
                    begin: /\(\s*\)/,
                    skip: !0
                  },
                  {
                    begin: /(\s*)\(/,
                    end: /\)/,
                    excludeBegin: !0,
                    excludeEnd: !0,
                    keywords: s,
                    contains: C
                  }
                ]
              }
            ]
          },
          {
            // could be a comma delimited list of params to a function call
            begin: /,/,
            relevance: 0
          },
          {
            match: /\s+/,
            relevance: 0
          },
          {
            // JSX
            variants: [
              { begin: r.begin, end: r.end },
              { match: i },
              {
                begin: o.begin,
                // we carefully check the opening tag to see if it truly
                // is a tag and not a false positive
                "on:begin": o.isTrulyOpeningTag,
                end: o.end
              }
            ],
            subLanguage: "xml",
            contains: [
              {
                begin: o.begin,
                end: o.end,
                skip: !0,
                contains: ["self"]
              }
            ]
          }
        ]
      },
      q,
      {
        // prevent this from getting swallowed up by function
        // since they appear "function like"
        beginKeywords: "while if switch catch for"
      },
      {
        // we have to count the parens to make sure we actually have the correct
        // bounding ( ).  There could be any number of sub-expressions inside
        // also surrounded by parens.
        begin: "\\b(?!function)" + e.UNDERSCORE_IDENT_RE + "\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)\\s*\\{",
        // end parens
        returnBegin: !0,
        label: "func.def",
        contains: [
          v,
          e.inherit(e.TITLE_MODE, { begin: a, className: "title.function" })
        ]
      },
      // catch ... so it won't trigger the property rule below
      {
        match: /\.\.\./,
        relevance: 0
      },
      D,
      // hack: prevents detection of keywords in some circumstances
      // .keyword()
      // $keyword = x
      {
        match: "\\$" + a,
        relevance: 0
      },
      {
        match: [/\bconstructor(?=\s*\()/],
        className: { 1: "title.function" },
        contains: [v]
      },
      P,
      S,
      R,
      F,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
const En = "[A-Za-z$_][0-9A-Za-z$_]*", Ws = [
  "as",
  // for exports
  "in",
  "of",
  "if",
  "for",
  "while",
  "finally",
  "var",
  "new",
  "function",
  "do",
  "return",
  "void",
  "else",
  "break",
  "catch",
  "instanceof",
  "with",
  "throw",
  "case",
  "default",
  "try",
  "switch",
  "continue",
  "typeof",
  "delete",
  "let",
  "yield",
  "const",
  "class",
  // JS handles these with a special rule
  // "get",
  // "set",
  "debugger",
  "async",
  "await",
  "static",
  "import",
  "from",
  "export",
  "extends",
  // It's reached stage 3, which is "recommended for implementation":
  "using"
], Hs = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], Ks = [
  // Fundamental objects
  "Object",
  "Function",
  "Boolean",
  "Symbol",
  // numbers and dates
  "Math",
  "Date",
  "Number",
  "BigInt",
  // text
  "String",
  "RegExp",
  // Indexed collections
  "Array",
  "Float32Array",
  "Float64Array",
  "Int8Array",
  "Uint8Array",
  "Uint8ClampedArray",
  "Int16Array",
  "Int32Array",
  "Uint16Array",
  "Uint32Array",
  "BigInt64Array",
  "BigUint64Array",
  // Keyed collections
  "Set",
  "Map",
  "WeakSet",
  "WeakMap",
  // Structured data
  "ArrayBuffer",
  "SharedArrayBuffer",
  "Atomics",
  "DataView",
  "JSON",
  // Control abstraction objects
  "Promise",
  "Generator",
  "GeneratorFunction",
  "AsyncFunction",
  // Reflection
  "Reflect",
  "Proxy",
  // Internationalization
  "Intl",
  // WebAssembly
  "WebAssembly"
], Js = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], Zs = [
  "setInterval",
  "setTimeout",
  "clearInterval",
  "clearTimeout",
  "require",
  "exports",
  "eval",
  "isFinite",
  "isNaN",
  "parseFloat",
  "parseInt",
  "decodeURI",
  "decodeURIComponent",
  "encodeURI",
  "encodeURIComponent",
  "escape",
  "unescape"
], Gs = [
  "arguments",
  "this",
  "super",
  "console",
  "window",
  "document",
  "localStorage",
  "sessionStorage",
  "module",
  "global"
  // Node.js
], Xs = [].concat(
  Zs,
  Ks,
  Js
);
function Yp(e) {
  const t = e.regex, n = (A, { after: O }) => {
    const K = "</" + A[0].slice(1);
    return A.input.indexOf(K, O) !== -1;
  }, a = En, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (A, O) => {
      const K = A[0].length + A.index, J = A.input[K];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        J === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        J === ","
      ) {
        O.ignoreMatch();
        return;
      }
      J === ">" && (n(A, { after: K }) || O.ignoreMatch());
      let te;
      const fe = A.input.substring(K);
      if (te = fe.match(/^\s*=/)) {
        O.ignoreMatch();
        return;
      }
      if ((te = fe.match(/^\s+extends\s+/)) && te.index === 0) {
        O.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: En,
    keyword: Ws,
    literal: Hs,
    built_in: Xs,
    "variable.language": Gs
  }, c = "[0-9](_?[0-9])*", d = `\\.(${c})`, h = "0|[1-9](_?[0-9])*|0[0-7]*[89][0-9]*", u = {
    className: "number",
    variants: [
      // DecimalLiteral
      { begin: `(\\b(${h})((${d})|\\.)?|(${d}))[eE][+-]?(${c})\\b` },
      { begin: `\\b(${h})\\b((${d})\\b|\\.)?|(${d})\\b` },
      // DecimalBigIntegerLiteral
      { begin: "\\b(0|[1-9](_?[0-9])*)n\\b" },
      // NonDecimalIntegerLiteral
      { begin: "\\b0[xX][0-9a-fA-F](_?[0-9a-fA-F])*n?\\b" },
      { begin: "\\b0[bB][0-1](_?[0-1])*n?\\b" },
      { begin: "\\b0[oO][0-7](_?[0-7])*n?\\b" },
      // LegacyOctalIntegerLiteral (does not include underscore separators)
      // https://tc39.es/ecma262/#sec-additional-syntax-numeric-literals
      { begin: "\\b0[0-7]+n?\\b" }
    ],
    relevance: 0
  }, g = {
    className: "subst",
    begin: "\\$\\{",
    end: "\\}",
    keywords: s,
    contains: []
    // defined later
  }, m = {
    begin: ".?html`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        g
      ],
      subLanguage: "xml"
    }
  }, f = {
    begin: ".?css`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        g
      ],
      subLanguage: "css"
    }
  }, k = {
    begin: ".?gql`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        g
      ],
      subLanguage: "graphql"
    }
  }, b = {
    className: "string",
    begin: "`",
    end: "`",
    contains: [
      e.BACKSLASH_ESCAPE,
      g
    ]
  }, w = {
    className: "comment",
    variants: [
      e.COMMENT(
        /\/\*\*(?!\/)/,
        "\\*/",
        {
          relevance: 0,
          contains: [
            {
              begin: "(?=@[A-Za-z]+)",
              relevance: 0,
              contains: [
                {
                  className: "doctag",
                  begin: "@[A-Za-z]+"
                },
                {
                  className: "type",
                  begin: "\\{",
                  end: "\\}",
                  excludeEnd: !0,
                  excludeBegin: !0,
                  relevance: 0
                },
                {
                  className: "variable",
                  begin: a + "(?=\\s*(-)|$)",
                  endsParent: !0,
                  relevance: 0
                },
                // eat spaces (not newlines) so we can find
                // types or variables
                {
                  begin: /(?=[^\n])\s/,
                  relevance: 0
                }
              ]
            }
          ]
        }
      ),
      e.C_BLOCK_COMMENT_MODE,
      e.C_LINE_COMMENT_MODE
    ]
  }, x = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    f,
    k,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    u
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  g.contains = x.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(x)
  });
  const z = [].concat(w, g.contains), C = z.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(z)
    }
  ]), v = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: s,
    contains: C
  }, R = {
    variants: [
      // class Car extends vehicle
      {
        match: [
          /class/,
          /\s+/,
          a,
          /\s+/,
          /extends/,
          /\s+/,
          t.concat(a, "(", t.concat(/\./, a), ")*")
        ],
        scope: {
          1: "keyword",
          3: "title.class",
          5: "keyword",
          7: "title.class.inherited"
        }
      },
      // class Car
      {
        match: [
          /class/,
          /\s+/,
          a
        ],
        scope: {
          1: "keyword",
          3: "title.class"
        }
      }
    ]
  }, M = {
    relevance: 0,
    match: t.either(
      // Hard coded exceptions
      /\bJSON/,
      // Float32Array, OutT
      /\b[A-Z][a-z]+([A-Z][a-z]*|\d)*/,
      // CSSFactory, CSSFactoryT
      /\b[A-Z]{2,}([A-Z][a-z]+|\d)+([A-Z][a-z]*)*/,
      // FPs, FPsT
      /\b[A-Z]{2,}[a-z]+([A-Z][a-z]+|\d)*([A-Z][a-z]*)*/
      // P
      // single letters are not highlighted
      // BLAH
      // this will be flagged as a UPPER_CASE_CONSTANT instead
    ),
    className: "title.class",
    keywords: {
      _: [
        // se we still get relevance credit for JS library classes
        ...Ks,
        ...Js
      ]
    }
  }, E = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, q = {
    variants: [
      {
        match: [
          /function/,
          /\s+/,
          a,
          /(?=\s*\()/
        ]
      },
      // anonymous function
      {
        match: [
          /function/,
          /\s*(?=\()/
        ]
      }
    ],
    className: {
      1: "keyword",
      3: "title.function"
    },
    label: "func.def",
    contains: [v],
    illegal: /%/
  }, S = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function $(A) {
    return t.concat("(?!", A.join("|"), ")");
  }
  const P = {
    match: t.concat(
      /\b/,
      $([
        ...Zs,
        "super",
        "import"
      ].map((A) => `${A}\\s*\\(`)),
      a,
      t.lookahead(/\s*\(/)
    ),
    className: "title.function",
    relevance: 0
  }, D = {
    begin: t.concat(/\./, t.lookahead(
      t.concat(a, /(?![0-9A-Za-z$_(])/)
    )),
    end: a,
    excludeBegin: !0,
    keywords: "prototype",
    className: "property",
    relevance: 0
  }, F = {
    match: [
      /get|set/,
      /\s+/,
      a,
      /(?=\()/
    ],
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      {
        // eat to avoid empty params
        begin: /\(\)/
      },
      v
    ]
  }, _ = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", I = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(_)
    ],
    keywords: "async",
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      v
    ]
  };
  return {
    name: "JavaScript",
    aliases: ["js", "jsx", "mjs", "cjs"],
    keywords: s,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: C, CLASS_REFERENCE: M },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      E,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      f,
      k,
      b,
      w,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      u,
      M,
      {
        scope: "attr",
        match: a + t.lookahead(":"),
        relevance: 0
      },
      I,
      {
        // "value" container
        begin: "(" + e.RE_STARTERS_RE + "|\\b(case|return|throw)\\b)\\s*",
        keywords: "return throw case",
        relevance: 0,
        contains: [
          w,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: _,
            returnBegin: !0,
            end: "\\s*=>",
            contains: [
              {
                className: "params",
                variants: [
                  {
                    begin: e.UNDERSCORE_IDENT_RE,
                    relevance: 0
                  },
                  {
                    className: null,
                    begin: /\(\s*\)/,
                    skip: !0
                  },
                  {
                    begin: /(\s*)\(/,
                    end: /\)/,
                    excludeBegin: !0,
                    excludeEnd: !0,
                    keywords: s,
                    contains: C
                  }
                ]
              }
            ]
          },
          {
            // could be a comma delimited list of params to a function call
            begin: /,/,
            relevance: 0
          },
          {
            match: /\s+/,
            relevance: 0
          },
          {
            // JSX
            variants: [
              { begin: r.begin, end: r.end },
              { match: i },
              {
                begin: o.begin,
                // we carefully check the opening tag to see if it truly
                // is a tag and not a false positive
                "on:begin": o.isTrulyOpeningTag,
                end: o.end
              }
            ],
            subLanguage: "xml",
            contains: [
              {
                begin: o.begin,
                end: o.end,
                skip: !0,
                contains: ["self"]
              }
            ]
          }
        ]
      },
      q,
      {
        // prevent this from getting swallowed up by function
        // since they appear "function like"
        beginKeywords: "while if switch catch for"
      },
      {
        // we have to count the parens to make sure we actually have the correct
        // bounding ( ).  There could be any number of sub-expressions inside
        // also surrounded by parens.
        begin: "\\b(?!function)" + e.UNDERSCORE_IDENT_RE + "\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)\\s*\\{",
        // end parens
        returnBegin: !0,
        label: "func.def",
        contains: [
          v,
          e.inherit(e.TITLE_MODE, { begin: a, className: "title.function" })
        ]
      },
      // catch ... so it won't trigger the property rule below
      {
        match: /\.\.\./,
        relevance: 0
      },
      D,
      // hack: prevents detection of keywords in some circumstances
      // .keyword()
      // $keyword = x
      {
        match: "\\$" + a,
        relevance: 0
      },
      {
        match: [/\bconstructor(?=\s*\()/],
        className: { 1: "title.function" },
        contains: [v]
      },
      P,
      S,
      R,
      F,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
function Vp(e) {
  const t = e.regex, n = Yp(e), a = En, r = [
    "any",
    "void",
    "number",
    "boolean",
    "string",
    "object",
    "never",
    "symbol",
    "bigint",
    "unknown"
  ], i = {
    begin: [
      /namespace/,
      /\s+/,
      e.IDENT_RE
    ],
    beginScope: {
      1: "keyword",
      3: "title.class"
    }
  }, o = {
    beginKeywords: "interface",
    end: /\{/,
    excludeEnd: !0,
    keywords: {
      keyword: "interface extends",
      built_in: r
    },
    contains: [n.exports.CLASS_REFERENCE]
  }, s = {
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use strict['"]/
  }, c = [
    "type",
    // "namespace",
    "interface",
    "public",
    "private",
    "protected",
    "implements",
    "declare",
    "abstract",
    "readonly",
    "enum",
    "override",
    "satisfies"
  ], d = {
    $pattern: En,
    keyword: Ws.concat(c),
    literal: Hs,
    built_in: Xs.concat(r),
    "variable.language": Gs
  }, h = {
    className: "meta",
    begin: "@" + a
  }, u = (k, b, y) => {
    const w = k.contains.findIndex((x) => x.label === b);
    if (w === -1)
      throw new Error("can not find mode to replace");
    k.contains.splice(w, 1, y);
  };
  Object.assign(n.keywords, d), n.exports.PARAMS_CONTAINS.push(h);
  const g = n.contains.find((k) => k.scope === "attr"), m = Object.assign(
    {},
    g,
    { match: t.concat(a, t.lookahead(/\s*\?:/)) }
  );
  n.exports.PARAMS_CONTAINS.push([
    n.exports.CLASS_REFERENCE,
    // class reference for highlighting the params types
    g,
    // highlight the params key
    m
    // Added for optional property assignment highlighting
  ]), n.contains = n.contains.concat([
    h,
    i,
    o,
    m
    // Added for optional property assignment highlighting
  ]), u(n, "shebang", e.SHEBANG()), u(n, "use_strict", s);
  const f = n.contains.find((k) => k.label === "func.def");
  return f.relevance = 0, Object.assign(n, {
    name: "TypeScript",
    aliases: [
      "ts",
      "tsx",
      "mts",
      "cts"
    ]
  }), n;
}
function Qp(e) {
  const t = {
    className: "attr",
    begin: /"(\\.|[^\\"\r\n])*"(?=\s*:)/,
    relevance: 1.01
  }, n = {
    match: /[{}[\],:]/,
    className: "punctuation",
    relevance: 0
  }, a = [
    "true",
    "false",
    "null"
  ], r = {
    scope: "literal",
    beginKeywords: a.join(" ")
  };
  return {
    name: "JSON",
    aliases: ["jsonc"],
    keywords: {
      literal: a
    },
    contains: [
      t,
      n,
      e.QUOTE_STRING_MODE,
      r,
      e.C_NUMBER_MODE,
      e.C_LINE_COMMENT_MODE,
      e.C_BLOCK_COMMENT_MODE
    ],
    illegal: "\\S"
  };
}
const ef = (e) => ({
  IMPORTANT: {
    scope: "meta",
    begin: "!important"
  },
  BLOCK_COMMENT: e.C_BLOCK_COMMENT_MODE,
  HEXCOLOR: {
    scope: "number",
    begin: /#(([0-9a-fA-F]{3,4})|(([0-9a-fA-F]{2}){3,4}))\b/
  },
  FUNCTION_DISPATCH: {
    className: "built_in",
    begin: /[\w-]+(?=\()/
  },
  ATTRIBUTE_SELECTOR_MODE: {
    scope: "selector-attr",
    begin: /\[/,
    end: /\]/,
    illegal: "$",
    contains: [
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE
    ]
  },
  CSS_NUMBER_MODE: {
    scope: "number",
    begin: e.NUMBER_RE + "(%|em|ex|ch|rem|vw|vh|vmin|vmax|cm|mm|in|pt|pc|px|deg|grad|rad|turn|s|ms|Hz|kHz|dpi|dpcm|dppx)?",
    relevance: 0
  },
  CSS_VARIABLE: {
    className: "attr",
    begin: /--[A-Za-z_][A-Za-z0-9_-]*/
  }
}), tf = [
  "a",
  "abbr",
  "address",
  "article",
  "aside",
  "audio",
  "b",
  "blockquote",
  "body",
  "button",
  "canvas",
  "caption",
  "cite",
  "code",
  "dd",
  "del",
  "details",
  "dfn",
  "div",
  "dl",
  "dt",
  "em",
  "fieldset",
  "figcaption",
  "figure",
  "footer",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hgroup",
  "html",
  "i",
  "iframe",
  "img",
  "input",
  "ins",
  "kbd",
  "label",
  "legend",
  "li",
  "main",
  "mark",
  "menu",
  "nav",
  "object",
  "ol",
  "optgroup",
  "option",
  "p",
  "picture",
  "q",
  "quote",
  "samp",
  "section",
  "select",
  "source",
  "span",
  "strong",
  "summary",
  "sup",
  "table",
  "tbody",
  "td",
  "textarea",
  "tfoot",
  "th",
  "thead",
  "time",
  "tr",
  "ul",
  "var",
  "video"
], nf = [
  "defs",
  "g",
  "marker",
  "mask",
  "pattern",
  "svg",
  "switch",
  "symbol",
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feFlood",
  "feGaussianBlur",
  "feImage",
  "feMerge",
  "feMorphology",
  "feOffset",
  "feSpecularLighting",
  "feTile",
  "feTurbulence",
  "linearGradient",
  "radialGradient",
  "stop",
  "circle",
  "ellipse",
  "image",
  "line",
  "path",
  "polygon",
  "polyline",
  "rect",
  "text",
  "use",
  "textPath",
  "tspan",
  "foreignObject",
  "clipPath"
], af = [
  ...tf,
  ...nf
], rf = [
  "any-hover",
  "any-pointer",
  "aspect-ratio",
  "color",
  "color-gamut",
  "color-index",
  "device-aspect-ratio",
  "device-height",
  "device-width",
  "display-mode",
  "forced-colors",
  "grid",
  "height",
  "hover",
  "inverted-colors",
  "monochrome",
  "orientation",
  "overflow-block",
  "overflow-inline",
  "pointer",
  "prefers-color-scheme",
  "prefers-contrast",
  "prefers-reduced-motion",
  "prefers-reduced-transparency",
  "resolution",
  "scan",
  "scripting",
  "update",
  "width",
  // TODO: find a better solution?
  "min-width",
  "max-width",
  "min-height",
  "max-height"
].sort().reverse(), sf = [
  "active",
  "any-link",
  "blank",
  "checked",
  "current",
  "default",
  "defined",
  "dir",
  // dir()
  "disabled",
  "drop",
  "empty",
  "enabled",
  "first",
  "first-child",
  "first-of-type",
  "fullscreen",
  "future",
  "focus",
  "focus-visible",
  "focus-within",
  "has",
  // has()
  "host",
  // host or host()
  "host-context",
  // host-context()
  "hover",
  "indeterminate",
  "in-range",
  "invalid",
  "is",
  // is()
  "lang",
  // lang()
  "last-child",
  "last-of-type",
  "left",
  "link",
  "local-link",
  "not",
  // not()
  "nth-child",
  // nth-child()
  "nth-col",
  // nth-col()
  "nth-last-child",
  // nth-last-child()
  "nth-last-col",
  // nth-last-col()
  "nth-last-of-type",
  //nth-last-of-type()
  "nth-of-type",
  //nth-of-type()
  "only-child",
  "only-of-type",
  "optional",
  "out-of-range",
  "past",
  "placeholder-shown",
  "read-only",
  "read-write",
  "required",
  "right",
  "root",
  "scope",
  "target",
  "target-within",
  "user-invalid",
  "valid",
  "visited",
  "where"
  // where()
].sort().reverse(), of = [
  "after",
  "backdrop",
  "before",
  "cue",
  "cue-region",
  "first-letter",
  "first-line",
  "grammar-error",
  "marker",
  "part",
  "placeholder",
  "selection",
  "slotted",
  "spelling-error"
].sort().reverse(), lf = [
  "accent-color",
  "align-content",
  "align-items",
  "align-self",
  "alignment-baseline",
  "all",
  "anchor-name",
  "animation",
  "animation-composition",
  "animation-delay",
  "animation-direction",
  "animation-duration",
  "animation-fill-mode",
  "animation-iteration-count",
  "animation-name",
  "animation-play-state",
  "animation-range",
  "animation-range-end",
  "animation-range-start",
  "animation-timeline",
  "animation-timing-function",
  "appearance",
  "aspect-ratio",
  "backdrop-filter",
  "backface-visibility",
  "background",
  "background-attachment",
  "background-blend-mode",
  "background-clip",
  "background-color",
  "background-image",
  "background-origin",
  "background-position",
  "background-position-x",
  "background-position-y",
  "background-repeat",
  "background-size",
  "baseline-shift",
  "block-size",
  "border",
  "border-block",
  "border-block-color",
  "border-block-end",
  "border-block-end-color",
  "border-block-end-style",
  "border-block-end-width",
  "border-block-start",
  "border-block-start-color",
  "border-block-start-style",
  "border-block-start-width",
  "border-block-style",
  "border-block-width",
  "border-bottom",
  "border-bottom-color",
  "border-bottom-left-radius",
  "border-bottom-right-radius",
  "border-bottom-style",
  "border-bottom-width",
  "border-collapse",
  "border-color",
  "border-end-end-radius",
  "border-end-start-radius",
  "border-image",
  "border-image-outset",
  "border-image-repeat",
  "border-image-slice",
  "border-image-source",
  "border-image-width",
  "border-inline",
  "border-inline-color",
  "border-inline-end",
  "border-inline-end-color",
  "border-inline-end-style",
  "border-inline-end-width",
  "border-inline-start",
  "border-inline-start-color",
  "border-inline-start-style",
  "border-inline-start-width",
  "border-inline-style",
  "border-inline-width",
  "border-left",
  "border-left-color",
  "border-left-style",
  "border-left-width",
  "border-radius",
  "border-right",
  "border-right-color",
  "border-right-style",
  "border-right-width",
  "border-spacing",
  "border-start-end-radius",
  "border-start-start-radius",
  "border-style",
  "border-top",
  "border-top-color",
  "border-top-left-radius",
  "border-top-right-radius",
  "border-top-style",
  "border-top-width",
  "border-width",
  "bottom",
  "box-align",
  "box-decoration-break",
  "box-direction",
  "box-flex",
  "box-flex-group",
  "box-lines",
  "box-ordinal-group",
  "box-orient",
  "box-pack",
  "box-shadow",
  "box-sizing",
  "break-after",
  "break-before",
  "break-inside",
  "caption-side",
  "caret-color",
  "clear",
  "clip",
  "clip-path",
  "clip-rule",
  "color",
  "color-interpolation",
  "color-interpolation-filters",
  "color-profile",
  "color-rendering",
  "color-scheme",
  "column-count",
  "column-fill",
  "column-gap",
  "column-rule",
  "column-rule-color",
  "column-rule-style",
  "column-rule-width",
  "column-span",
  "column-width",
  "columns",
  "contain",
  "contain-intrinsic-block-size",
  "contain-intrinsic-height",
  "contain-intrinsic-inline-size",
  "contain-intrinsic-size",
  "contain-intrinsic-width",
  "container",
  "container-name",
  "container-type",
  "content",
  "content-visibility",
  "counter-increment",
  "counter-reset",
  "counter-set",
  "cue",
  "cue-after",
  "cue-before",
  "cursor",
  "cx",
  "cy",
  "direction",
  "display",
  "dominant-baseline",
  "empty-cells",
  "enable-background",
  "field-sizing",
  "fill",
  "fill-opacity",
  "fill-rule",
  "filter",
  "flex",
  "flex-basis",
  "flex-direction",
  "flex-flow",
  "flex-grow",
  "flex-shrink",
  "flex-wrap",
  "float",
  "flood-color",
  "flood-opacity",
  "flow",
  "font",
  "font-display",
  "font-family",
  "font-feature-settings",
  "font-kerning",
  "font-language-override",
  "font-optical-sizing",
  "font-palette",
  "font-size",
  "font-size-adjust",
  "font-smooth",
  "font-smoothing",
  "font-stretch",
  "font-style",
  "font-synthesis",
  "font-synthesis-position",
  "font-synthesis-small-caps",
  "font-synthesis-style",
  "font-synthesis-weight",
  "font-variant",
  "font-variant-alternates",
  "font-variant-caps",
  "font-variant-east-asian",
  "font-variant-emoji",
  "font-variant-ligatures",
  "font-variant-numeric",
  "font-variant-position",
  "font-variation-settings",
  "font-weight",
  "forced-color-adjust",
  "gap",
  "glyph-orientation-horizontal",
  "glyph-orientation-vertical",
  "grid",
  "grid-area",
  "grid-auto-columns",
  "grid-auto-flow",
  "grid-auto-rows",
  "grid-column",
  "grid-column-end",
  "grid-column-start",
  "grid-gap",
  "grid-row",
  "grid-row-end",
  "grid-row-start",
  "grid-template",
  "grid-template-areas",
  "grid-template-columns",
  "grid-template-rows",
  "hanging-punctuation",
  "height",
  "hyphenate-character",
  "hyphenate-limit-chars",
  "hyphens",
  "icon",
  "image-orientation",
  "image-rendering",
  "image-resolution",
  "ime-mode",
  "initial-letter",
  "initial-letter-align",
  "inline-size",
  "inset",
  "inset-area",
  "inset-block",
  "inset-block-end",
  "inset-block-start",
  "inset-inline",
  "inset-inline-end",
  "inset-inline-start",
  "isolation",
  "justify-content",
  "justify-items",
  "justify-self",
  "kerning",
  "left",
  "letter-spacing",
  "lighting-color",
  "line-break",
  "line-height",
  "line-height-step",
  "list-style",
  "list-style-image",
  "list-style-position",
  "list-style-type",
  "margin",
  "margin-block",
  "margin-block-end",
  "margin-block-start",
  "margin-bottom",
  "margin-inline",
  "margin-inline-end",
  "margin-inline-start",
  "margin-left",
  "margin-right",
  "margin-top",
  "margin-trim",
  "marker",
  "marker-end",
  "marker-mid",
  "marker-start",
  "marks",
  "mask",
  "mask-border",
  "mask-border-mode",
  "mask-border-outset",
  "mask-border-repeat",
  "mask-border-slice",
  "mask-border-source",
  "mask-border-width",
  "mask-clip",
  "mask-composite",
  "mask-image",
  "mask-mode",
  "mask-origin",
  "mask-position",
  "mask-repeat",
  "mask-size",
  "mask-type",
  "masonry-auto-flow",
  "math-depth",
  "math-shift",
  "math-style",
  "max-block-size",
  "max-height",
  "max-inline-size",
  "max-width",
  "min-block-size",
  "min-height",
  "min-inline-size",
  "min-width",
  "mix-blend-mode",
  "nav-down",
  "nav-index",
  "nav-left",
  "nav-right",
  "nav-up",
  "none",
  "normal",
  "object-fit",
  "object-position",
  "offset",
  "offset-anchor",
  "offset-distance",
  "offset-path",
  "offset-position",
  "offset-rotate",
  "opacity",
  "order",
  "orphans",
  "outline",
  "outline-color",
  "outline-offset",
  "outline-style",
  "outline-width",
  "overflow",
  "overflow-anchor",
  "overflow-block",
  "overflow-clip-margin",
  "overflow-inline",
  "overflow-wrap",
  "overflow-x",
  "overflow-y",
  "overlay",
  "overscroll-behavior",
  "overscroll-behavior-block",
  "overscroll-behavior-inline",
  "overscroll-behavior-x",
  "overscroll-behavior-y",
  "padding",
  "padding-block",
  "padding-block-end",
  "padding-block-start",
  "padding-bottom",
  "padding-inline",
  "padding-inline-end",
  "padding-inline-start",
  "padding-left",
  "padding-right",
  "padding-top",
  "page",
  "page-break-after",
  "page-break-before",
  "page-break-inside",
  "paint-order",
  "pause",
  "pause-after",
  "pause-before",
  "perspective",
  "perspective-origin",
  "place-content",
  "place-items",
  "place-self",
  "pointer-events",
  "position",
  "position-anchor",
  "position-visibility",
  "print-color-adjust",
  "quotes",
  "r",
  "resize",
  "rest",
  "rest-after",
  "rest-before",
  "right",
  "rotate",
  "row-gap",
  "ruby-align",
  "ruby-position",
  "scale",
  "scroll-behavior",
  "scroll-margin",
  "scroll-margin-block",
  "scroll-margin-block-end",
  "scroll-margin-block-start",
  "scroll-margin-bottom",
  "scroll-margin-inline",
  "scroll-margin-inline-end",
  "scroll-margin-inline-start",
  "scroll-margin-left",
  "scroll-margin-right",
  "scroll-margin-top",
  "scroll-padding",
  "scroll-padding-block",
  "scroll-padding-block-end",
  "scroll-padding-block-start",
  "scroll-padding-bottom",
  "scroll-padding-inline",
  "scroll-padding-inline-end",
  "scroll-padding-inline-start",
  "scroll-padding-left",
  "scroll-padding-right",
  "scroll-padding-top",
  "scroll-snap-align",
  "scroll-snap-stop",
  "scroll-snap-type",
  "scroll-timeline",
  "scroll-timeline-axis",
  "scroll-timeline-name",
  "scrollbar-color",
  "scrollbar-gutter",
  "scrollbar-width",
  "shape-image-threshold",
  "shape-margin",
  "shape-outside",
  "shape-rendering",
  "speak",
  "speak-as",
  "src",
  // @font-face
  "stop-color",
  "stop-opacity",
  "stroke",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-opacity",
  "stroke-width",
  "tab-size",
  "table-layout",
  "text-align",
  "text-align-all",
  "text-align-last",
  "text-anchor",
  "text-combine-upright",
  "text-decoration",
  "text-decoration-color",
  "text-decoration-line",
  "text-decoration-skip",
  "text-decoration-skip-ink",
  "text-decoration-style",
  "text-decoration-thickness",
  "text-emphasis",
  "text-emphasis-color",
  "text-emphasis-position",
  "text-emphasis-style",
  "text-indent",
  "text-justify",
  "text-orientation",
  "text-overflow",
  "text-rendering",
  "text-shadow",
  "text-size-adjust",
  "text-transform",
  "text-underline-offset",
  "text-underline-position",
  "text-wrap",
  "text-wrap-mode",
  "text-wrap-style",
  "timeline-scope",
  "top",
  "touch-action",
  "transform",
  "transform-box",
  "transform-origin",
  "transform-style",
  "transition",
  "transition-behavior",
  "transition-delay",
  "transition-duration",
  "transition-property",
  "transition-timing-function",
  "translate",
  "unicode-bidi",
  "user-modify",
  "user-select",
  "vector-effect",
  "vertical-align",
  "view-timeline",
  "view-timeline-axis",
  "view-timeline-inset",
  "view-timeline-name",
  "view-transition-name",
  "visibility",
  "voice-balance",
  "voice-duration",
  "voice-family",
  "voice-pitch",
  "voice-range",
  "voice-rate",
  "voice-stress",
  "voice-volume",
  "white-space",
  "white-space-collapse",
  "widows",
  "width",
  "will-change",
  "word-break",
  "word-spacing",
  "word-wrap",
  "writing-mode",
  "x",
  "y",
  "z-index",
  "zoom"
].sort().reverse();
function cf(e) {
  const t = e.regex, n = ef(e), a = { begin: /-(webkit|moz|ms|o)-(?=[a-z])/ }, r = "and or not only", i = /@-?\w[\w]*(-\w+)*/, o = "[a-zA-Z-][a-zA-Z0-9_-]*", s = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE
  ];
  return {
    name: "CSS",
    case_insensitive: !0,
    illegal: /[=|'\$]/,
    keywords: { keyframePosition: "from to" },
    classNameAliases: {
      // for visual continuity with `tag {}` and because we
      // don't have a great class for this?
      keyframePosition: "selector-tag"
    },
    contains: [
      n.BLOCK_COMMENT,
      a,
      // to recognize keyframe 40% etc which are outside the scope of our
      // attribute value mode
      n.CSS_NUMBER_MODE,
      {
        className: "selector-id",
        begin: /#[A-Za-z0-9_-]+/,
        relevance: 0
      },
      {
        className: "selector-class",
        begin: "\\." + o,
        relevance: 0
      },
      n.ATTRIBUTE_SELECTOR_MODE,
      {
        className: "selector-pseudo",
        variants: [
          { begin: ":(" + sf.join("|") + ")" },
          { begin: ":(:)?(" + of.join("|") + ")" }
        ]
      },
      // we may actually need this (12/2020)
      // { // pseudo-selector params
      //   begin: /\(/,
      //   end: /\)/,
      //   contains: [ hljs.CSS_NUMBER_MODE ]
      // },
      n.CSS_VARIABLE,
      {
        className: "attribute",
        begin: "\\b(" + lf.join("|") + ")\\b"
      },
      // attribute values
      {
        begin: /:/,
        end: /[;}{]/,
        contains: [
          n.BLOCK_COMMENT,
          n.HEXCOLOR,
          n.IMPORTANT,
          n.CSS_NUMBER_MODE,
          ...s,
          // needed to highlight these as strings and to avoid issues with
          // illegal characters that might be inside urls that would tigger the
          // languages illegal stack
          {
            begin: /(url|data-uri)\(/,
            end: /\)/,
            relevance: 0,
            // from keywords
            keywords: { built_in: "url data-uri" },
            contains: [
              ...s,
              {
                className: "string",
                // any character other than `)` as in `url()` will be the start
                // of a string, which ends with `)` (from the parent mode)
                begin: /[^)]/,
                endsWithParent: !0,
                excludeEnd: !0
              }
            ]
          },
          n.FUNCTION_DISPATCH
        ]
      },
      {
        begin: t.lookahead(/@/),
        end: "[{;]",
        relevance: 0,
        illegal: /:/,
        // break on Less variables @var: ...
        contains: [
          {
            className: "keyword",
            begin: i
          },
          {
            begin: /\s/,
            endsWithParent: !0,
            excludeEnd: !0,
            relevance: 0,
            keywords: {
              $pattern: /[a-z-]+/,
              keyword: r,
              attribute: rf.join(" ")
            },
            contains: [
              {
                begin: /[a-z-]+(?=:)/,
                className: "attribute"
              },
              ...s,
              n.CSS_NUMBER_MODE
            ]
          }
        ]
      },
      {
        className: "selector-tag",
        begin: "\\b(" + af.join("|") + ")\\b"
      }
    ]
  };
}
function df(e) {
  const t = e.regex, n = t.concat(/[\p{L}_]/u, t.optional(/[\p{L}0-9_.-]*:/u), /[\p{L}0-9_.-]*/u), a = /[\p{L}0-9._:-]+/u, r = {
    className: "symbol",
    begin: /&[a-z]+;|&#[0-9]+;|&#x[a-f0-9]+;/
  }, i = {
    begin: /\s/,
    contains: [
      {
        className: "keyword",
        begin: /#?[a-z_][a-z1-9_-]+/,
        illegal: /\n/
      }
    ]
  }, o = e.inherit(i, {
    begin: /\(/,
    end: /\)/
  }), s = e.inherit(e.APOS_STRING_MODE, { className: "string" }), c = e.inherit(e.QUOTE_STRING_MODE, { className: "string" }), d = {
    endsWithParent: !0,
    illegal: /</,
    relevance: 0,
    contains: [
      {
        className: "attr",
        begin: a,
        relevance: 0
      },
      {
        begin: /=\s*/,
        relevance: 0,
        contains: [
          {
            className: "string",
            endsParent: !0,
            variants: [
              {
                begin: /"/,
                end: /"/,
                contains: [r]
              },
              {
                begin: /'/,
                end: /'/,
                contains: [r]
              },
              { begin: /[^\s"'=<>`]+/ }
            ]
          }
        ]
      }
    ]
  };
  return {
    name: "HTML, XML",
    aliases: [
      "html",
      "xhtml",
      "rss",
      "atom",
      "xjb",
      "xsd",
      "xsl",
      "plist",
      "wsf",
      "svg"
    ],
    case_insensitive: !0,
    unicodeRegex: !0,
    contains: [
      {
        className: "meta",
        begin: /<![a-z]/,
        end: />/,
        relevance: 10,
        contains: [
          i,
          c,
          s,
          o,
          {
            begin: /\[/,
            end: /\]/,
            contains: [
              {
                className: "meta",
                begin: /<![a-z]/,
                end: />/,
                contains: [
                  i,
                  o,
                  c,
                  s
                ]
              }
            ]
          }
        ]
      },
      e.COMMENT(
        /<!--/,
        /-->/,
        { relevance: 10 }
      ),
      {
        begin: /<!\[CDATA\[/,
        end: /\]\]>/,
        relevance: 10
      },
      r,
      // xml processing instructions
      {
        className: "meta",
        end: /\?>/,
        variants: [
          {
            begin: /<\?xml/,
            relevance: 10,
            contains: [
              c
            ]
          },
          {
            begin: /<\?[a-z][a-z0-9]+/
          }
        ]
      },
      {
        className: "tag",
        /*
        The lookahead pattern (?=...) ensures that 'begin' only matches
        '<style' as a single word, followed by a whitespace or an
        ending bracket.
        */
        begin: /<style(?=\s|>)/,
        end: />/,
        keywords: { name: "style" },
        contains: [d],
        starts: {
          end: /<\/style>/,
          returnEnd: !0,
          subLanguage: [
            "css",
            "xml"
          ]
        }
      },
      {
        className: "tag",
        // See the comment in the <style tag about the lookahead pattern
        begin: /<script(?=\s|>)/,
        end: />/,
        keywords: { name: "script" },
        contains: [d],
        starts: {
          end: /<\/script>/,
          returnEnd: !0,
          subLanguage: [
            "javascript",
            "handlebars",
            "xml"
          ]
        }
      },
      // we need this for now for jSX
      {
        className: "tag",
        begin: /<>|<\/>/
      },
      // open tag
      {
        className: "tag",
        begin: t.concat(
          /</,
          t.lookahead(t.concat(
            n,
            // <tag/>
            // <tag>
            // <tag ...
            t.either(/\/>/, />/, /\s/)
          ))
        ),
        end: /\/?>/,
        contains: [
          {
            className: "name",
            begin: n,
            relevance: 0,
            starts: d
          }
        ]
      },
      // close tag
      {
        className: "tag",
        begin: t.concat(
          /<\//,
          t.lookahead(t.concat(
            n,
            />/
          ))
        ),
        contains: [
          {
            className: "name",
            begin: n,
            relevance: 0
          },
          {
            begin: />/,
            relevance: 0,
            endsParent: !0
          }
        ]
      }
    ]
  };
}
function uf(e) {
  const t = e.regex, n = new RegExp("[\\p{XID_Start}_]\\p{XID_Continue}*", "u"), a = [
    "and",
    "as",
    "assert",
    "async",
    "await",
    "break",
    "case",
    "class",
    "continue",
    "def",
    "del",
    "elif",
    "else",
    "except",
    "finally",
    "for",
    "from",
    "global",
    "if",
    "import",
    "in",
    "is",
    "lambda",
    "match",
    "nonlocal|10",
    "not",
    "or",
    "pass",
    "raise",
    "return",
    "try",
    "while",
    "with",
    "yield"
  ], s = {
    $pattern: /[A-Za-z]\w+|__\w+__/,
    keyword: a,
    built_in: [
      "__import__",
      "abs",
      "all",
      "any",
      "ascii",
      "bin",
      "bool",
      "breakpoint",
      "bytearray",
      "bytes",
      "callable",
      "chr",
      "classmethod",
      "compile",
      "complex",
      "delattr",
      "dict",
      "dir",
      "divmod",
      "enumerate",
      "eval",
      "exec",
      "filter",
      "float",
      "format",
      "frozenset",
      "getattr",
      "globals",
      "hasattr",
      "hash",
      "help",
      "hex",
      "id",
      "input",
      "int",
      "isinstance",
      "issubclass",
      "iter",
      "len",
      "list",
      "locals",
      "map",
      "max",
      "memoryview",
      "min",
      "next",
      "object",
      "oct",
      "open",
      "ord",
      "pow",
      "print",
      "property",
      "range",
      "repr",
      "reversed",
      "round",
      "set",
      "setattr",
      "slice",
      "sorted",
      "staticmethod",
      "str",
      "sum",
      "super",
      "tuple",
      "type",
      "vars",
      "zip"
    ],
    literal: [
      "__debug__",
      "Ellipsis",
      "False",
      "None",
      "NotImplemented",
      "True"
    ],
    type: [
      "Any",
      "Callable",
      "Coroutine",
      "Dict",
      "List",
      "Literal",
      "Generic",
      "Optional",
      "Sequence",
      "Set",
      "Tuple",
      "Type",
      "Union"
    ]
  }, c = {
    className: "meta",
    begin: /^(>>>|\.\.\.) /
  }, d = {
    className: "subst",
    begin: /\{/,
    end: /\}/,
    keywords: s,
    illegal: /#/
  }, h = {
    begin: /\{\{/,
    relevance: 0
  }, u = {
    className: "string",
    contains: [e.BACKSLASH_ESCAPE],
    variants: [
      {
        begin: /([uU]|[bB]|[rR]|[bB][rR]|[rR][bB])?'''/,
        end: /'''/,
        contains: [
          e.BACKSLASH_ESCAPE,
          c
        ],
        relevance: 10
      },
      {
        begin: /([uU]|[bB]|[rR]|[bB][rR]|[rR][bB])?"""/,
        end: /"""/,
        contains: [
          e.BACKSLASH_ESCAPE,
          c
        ],
        relevance: 10
      },
      {
        begin: /([fF][rR]|[rR][fF]|[fF])'''/,
        end: /'''/,
        contains: [
          e.BACKSLASH_ESCAPE,
          c,
          h,
          d
        ]
      },
      {
        begin: /([fF][rR]|[rR][fF]|[fF])"""/,
        end: /"""/,
        contains: [
          e.BACKSLASH_ESCAPE,
          c,
          h,
          d
        ]
      },
      {
        begin: /([uU]|[rR])'/,
        end: /'/,
        relevance: 10
      },
      {
        begin: /([uU]|[rR])"/,
        end: /"/,
        relevance: 10
      },
      {
        begin: /([bB]|[bB][rR]|[rR][bB])'/,
        end: /'/
      },
      {
        begin: /([bB]|[bB][rR]|[rR][bB])"/,
        end: /"/
      },
      {
        begin: /([fF][rR]|[rR][fF]|[fF])'/,
        end: /'/,
        contains: [
          e.BACKSLASH_ESCAPE,
          h,
          d
        ]
      },
      {
        begin: /([fF][rR]|[rR][fF]|[fF])"/,
        end: /"/,
        contains: [
          e.BACKSLASH_ESCAPE,
          h,
          d
        ]
      },
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE
    ]
  }, g = "[0-9](_?[0-9])*", m = `(\\b(${g}))?\\.(${g})|\\b(${g})\\.`, f = `\\b|${a.join("|")}`, k = {
    className: "number",
    relevance: 0,
    variants: [
      // exponentfloat, pointfloat
      // https://docs.python.org/3.9/reference/lexical_analysis.html#floating-point-literals
      // optionally imaginary
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      // Note: no leading \b because floats can start with a decimal point
      // and we don't want to mishandle e.g. `fn(.5)`,
      // no trailing \b for pointfloat because it can end with a decimal point
      // and we don't want to mishandle e.g. `0..hex()`; this should be safe
      // because both MUST contain a decimal point and so cannot be confused with
      // the interior part of an identifier
      {
        begin: `(\\b(${g})|(${m}))[eE][+-]?(${g})[jJ]?(?=${f})`
      },
      {
        begin: `(${m})[jJ]?`
      },
      // decinteger, bininteger, octinteger, hexinteger
      // https://docs.python.org/3.9/reference/lexical_analysis.html#integer-literals
      // optionally "long" in Python 2
      // https://docs.python.org/2.7/reference/lexical_analysis.html#integer-and-long-integer-literals
      // decinteger is optionally imaginary
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        begin: `\\b([1-9](_?[0-9])*|0+(_?0)*)[lLjJ]?(?=${f})`
      },
      {
        begin: `\\b0[bB](_?[01])+[lL]?(?=${f})`
      },
      {
        begin: `\\b0[oO](_?[0-7])+[lL]?(?=${f})`
      },
      {
        begin: `\\b0[xX](_?[0-9a-fA-F])+[lL]?(?=${f})`
      },
      // imagnumber (digitpart-based)
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        begin: `\\b(${g})[jJ](?=${f})`
      }
    ]
  }, b = {
    className: "comment",
    begin: t.lookahead(/# type:/),
    end: /$/,
    keywords: s,
    contains: [
      {
        // prevent keywords from coloring `type`
        begin: /# type:/
      },
      // comment within a datatype comment includes no keywords
      {
        begin: /#/,
        end: /\b\B/,
        endsWithParent: !0
      }
    ]
  }, y = {
    className: "params",
    variants: [
      // Exclude params in functions without params
      {
        className: "",
        begin: /\(\s*\)/,
        skip: !0
      },
      {
        begin: /\(/,
        end: /\)/,
        excludeBegin: !0,
        excludeEnd: !0,
        keywords: s,
        contains: [
          "self",
          c,
          k,
          u,
          e.HASH_COMMENT_MODE
        ]
      }
    ]
  };
  return d.contains = [
    u,
    k,
    c
  ], {
    name: "Python",
    aliases: [
      "py",
      "gyp",
      "ipython"
    ],
    unicodeRegex: !0,
    keywords: s,
    illegal: /(<\/|\?)|=>/,
    contains: [
      c,
      k,
      {
        // very common convention
        scope: "variable.language",
        match: /\bself\b/
      },
      {
        // eat "if" prior to string so that it won't accidentally be
        // labeled as an f-string
        beginKeywords: "if",
        relevance: 0
      },
      { match: /\bor\b/, scope: "keyword" },
      u,
      b,
      e.HASH_COMMENT_MODE,
      {
        match: [
          /\bdef/,
          /\s+/,
          n
        ],
        scope: {
          1: "keyword",
          3: "title.function"
        },
        contains: [y]
      },
      {
        variants: [
          {
            match: [
              /\bclass/,
              /\s+/,
              n,
              /\s*/,
              /\(\s*/,
              n,
              /\s*\)/
            ]
          },
          {
            match: [
              /\bclass/,
              /\s+/,
              n
            ]
          }
        ],
        scope: {
          1: "keyword",
          3: "title.class",
          6: "title.class.inherited"
        }
      },
      {
        className: "meta",
        begin: /^[\t ]*@/,
        end: /(?=#)|$/,
        contains: [
          k,
          y,
          u
        ]
      }
    ]
  };
}
function hf(e) {
  const t = e.regex, n = {}, a = {
    begin: /\$\{/,
    end: /\}/,
    contains: [
      "self",
      {
        begin: /:-/,
        contains: [n]
      }
      // default values
    ]
  };
  Object.assign(n, {
    className: "variable",
    variants: [
      { begin: t.concat(
        /\$[\w\d#@][\w\d_]*/,
        // negative look-ahead tries to avoid matching patterns that are not
        // Perl at all like $ident$, @ident@, etc.
        "(?![\\w\\d])(?![$])"
      ) },
      a
    ]
  });
  const r = {
    className: "subst",
    begin: /\$\(/,
    end: /\)/,
    contains: [e.BACKSLASH_ESCAPE]
  }, i = e.inherit(
    e.COMMENT(),
    {
      match: [
        /(^|\s)/,
        /#.*$/
      ],
      scope: {
        2: "comment"
      }
    }
  ), o = {
    begin: /<<-?\s*(?=\w+)/,
    starts: { contains: [
      e.END_SAME_AS_BEGIN({
        begin: /(\w+)/,
        end: /(\w+)/,
        className: "string"
      })
    ] }
  }, s = {
    className: "string",
    begin: /"/,
    end: /"/,
    contains: [
      e.BACKSLASH_ESCAPE,
      n,
      r
    ]
  };
  r.contains.push(s);
  const c = {
    match: /\\"/
  }, d = {
    className: "string",
    begin: /'/,
    end: /'/
  }, h = {
    match: /\\'/
  }, u = {
    begin: /\$?\(\(/,
    end: /\)\)/,
    contains: [
      {
        begin: /\d+#[0-9a-f]+/,
        className: "number"
      },
      e.NUMBER_MODE,
      n
    ]
  }, g = [
    "fish",
    "bash",
    "zsh",
    "sh",
    "csh",
    "ksh",
    "tcsh",
    "dash",
    "scsh"
  ], m = e.SHEBANG({
    binary: `(${g.join("|")})`,
    relevance: 10
  }), f = {
    className: "function",
    begin: /\w[\w\d_]*\s*\(\s*\)\s*\{/,
    returnBegin: !0,
    contains: [e.inherit(e.TITLE_MODE, { begin: /\w[\w\d_]*/ })],
    relevance: 0
  }, k = [
    "if",
    "then",
    "else",
    "elif",
    "fi",
    "time",
    "for",
    "while",
    "until",
    "in",
    "do",
    "done",
    "case",
    "esac",
    "coproc",
    "function",
    "select"
  ], b = [
    "true",
    "false"
  ], y = { match: /(\/[a-z._-]+)+/ }, w = [
    "break",
    "cd",
    "continue",
    "eval",
    "exec",
    "exit",
    "export",
    "getopts",
    "hash",
    "pwd",
    "readonly",
    "return",
    "shift",
    "test",
    "times",
    "trap",
    "umask",
    "unset"
  ], x = [
    "alias",
    "bind",
    "builtin",
    "caller",
    "command",
    "declare",
    "echo",
    "enable",
    "help",
    "let",
    "local",
    "logout",
    "mapfile",
    "printf",
    "read",
    "readarray",
    "source",
    "sudo",
    "type",
    "typeset",
    "ulimit",
    "unalias"
  ], z = [
    "autoload",
    "bg",
    "bindkey",
    "bye",
    "cap",
    "chdir",
    "clone",
    "comparguments",
    "compcall",
    "compctl",
    "compdescribe",
    "compfiles",
    "compgroups",
    "compquote",
    "comptags",
    "comptry",
    "compvalues",
    "dirs",
    "disable",
    "disown",
    "echotc",
    "echoti",
    "emulate",
    "fc",
    "fg",
    "float",
    "functions",
    "getcap",
    "getln",
    "history",
    "integer",
    "jobs",
    "kill",
    "limit",
    "log",
    "noglob",
    "popd",
    "print",
    "pushd",
    "pushln",
    "rehash",
    "sched",
    "setcap",
    "setopt",
    "stat",
    "suspend",
    "ttyctl",
    "unfunction",
    "unhash",
    "unlimit",
    "unsetopt",
    "vared",
    "wait",
    "whence",
    "where",
    "which",
    "zcompile",
    "zformat",
    "zftp",
    "zle",
    "zmodload",
    "zparseopts",
    "zprof",
    "zpty",
    "zregexparse",
    "zsocket",
    "zstyle",
    "ztcp"
  ], C = [
    "chcon",
    "chgrp",
    "chown",
    "chmod",
    "cp",
    "dd",
    "df",
    "dir",
    "dircolors",
    "ln",
    "ls",
    "mkdir",
    "mkfifo",
    "mknod",
    "mktemp",
    "mv",
    "realpath",
    "rm",
    "rmdir",
    "shred",
    "sync",
    "touch",
    "truncate",
    "vdir",
    "b2sum",
    "base32",
    "base64",
    "cat",
    "cksum",
    "comm",
    "csplit",
    "cut",
    "expand",
    "fmt",
    "fold",
    "head",
    "join",
    "md5sum",
    "nl",
    "numfmt",
    "od",
    "paste",
    "ptx",
    "pr",
    "sha1sum",
    "sha224sum",
    "sha256sum",
    "sha384sum",
    "sha512sum",
    "shuf",
    "sort",
    "split",
    "sum",
    "tac",
    "tail",
    "tr",
    "tsort",
    "unexpand",
    "uniq",
    "wc",
    "arch",
    "basename",
    "chroot",
    "date",
    "dirname",
    "du",
    "echo",
    "env",
    "expr",
    "factor",
    // "false", // keyword literal already
    "groups",
    "hostid",
    "id",
    "link",
    "logname",
    "nice",
    "nohup",
    "nproc",
    "pathchk",
    "pinky",
    "printenv",
    "printf",
    "pwd",
    "readlink",
    "runcon",
    "seq",
    "sleep",
    "stat",
    "stdbuf",
    "stty",
    "tee",
    "test",
    "timeout",
    // "true", // keyword literal already
    "tty",
    "uname",
    "unlink",
    "uptime",
    "users",
    "who",
    "whoami",
    "yes"
  ];
  return {
    name: "Bash",
    aliases: [
      "sh",
      "zsh"
    ],
    keywords: {
      $pattern: /\b[a-z][a-z0-9._-]+\b/,
      keyword: k,
      literal: b,
      built_in: [
        ...w,
        ...x,
        // Shell modifiers
        "set",
        "shopt",
        ...z,
        ...C
      ]
    },
    contains: [
      m,
      // to catch known shells and boost relevancy
      e.SHEBANG(),
      // to catch unknown shells but still highlight the shebang
      f,
      u,
      i,
      o,
      y,
      s,
      c,
      d,
      h,
      n
    ]
  };
}
function pf(e) {
  const t = "true false yes no null", n = "[\\w#;/?:@&=+$,.~*'()[\\]]+", a = {
    className: "attr",
    variants: [
      // added brackets support and special char support
      { begin: /[\w*@][\w*@ :()\./-]*:(?=[ \t]|$)/ },
      {
        // double quoted keys - with brackets and special char support
        begin: /"[\w*@][\w*@ :()\./-]*":(?=[ \t]|$)/
      },
      {
        // single quoted keys - with brackets and special char support
        begin: /'[\w*@][\w*@ :()\./-]*':(?=[ \t]|$)/
      }
    ]
  }, r = {
    className: "template-variable",
    variants: [
      {
        // jinja templates Ansible
        begin: /\{\{/,
        end: /\}\}/
      },
      {
        // Ruby i18n
        begin: /%\{/,
        end: /\}/
      }
    ]
  }, i = {
    className: "string",
    relevance: 0,
    begin: /'/,
    end: /'/,
    contains: [
      {
        match: /''/,
        scope: "char.escape",
        relevance: 0
      }
    ]
  }, o = {
    className: "string",
    relevance: 0,
    variants: [
      {
        begin: /"/,
        end: /"/
      },
      { begin: /\S+/ }
    ],
    contains: [
      e.BACKSLASH_ESCAPE,
      r
    ]
  }, s = e.inherit(o, { variants: [
    {
      begin: /'/,
      end: /'/,
      contains: [
        {
          begin: /''/,
          relevance: 0
        }
      ]
    },
    {
      begin: /"/,
      end: /"/
    },
    { begin: /[^\s,{}[\]]+/ }
  ] }), g = {
    className: "number",
    begin: "\\b" + "[0-9]{4}(-[0-9][0-9]){0,2}" + "([Tt \\t][0-9][0-9]?(:[0-9][0-9]){2})?" + "(\\.[0-9]*)?" + "([ \\t])*(Z|[-+][0-9][0-9]?(:[0-9][0-9])?)?" + "\\b"
  }, m = {
    end: ",",
    endsWithParent: !0,
    excludeEnd: !0,
    keywords: t,
    relevance: 0
  }, f = {
    begin: /\{/,
    end: /\}/,
    contains: [m],
    illegal: "\\n",
    relevance: 0
  }, k = {
    begin: "\\[",
    end: "\\]",
    contains: [m],
    illegal: "\\n",
    relevance: 0
  }, b = [
    a,
    {
      className: "meta",
      begin: "^---\\s*$",
      relevance: 10
    },
    {
      // multi line string
      // Blocks start with a | or > followed by a newline
      //
      // Indentation of subsequent lines must be the same to
      // be considered part of the block
      className: "string",
      begin: "[\\|>]([1-9]?[+-])?[ ]*\\n( +)[^ ][^\\n]*\\n(\\2[^\\n]+\\n?)*"
    },
    {
      // Ruby/Rails erb
      begin: "<%[%=-]?",
      end: "[%-]?%>",
      subLanguage: "ruby",
      excludeBegin: !0,
      excludeEnd: !0,
      relevance: 0
    },
    {
      // named tags
      className: "type",
      begin: "!\\w+!" + n
    },
    // https://yaml.org/spec/1.2/spec.html#id2784064
    {
      // verbatim tags
      className: "type",
      begin: "!<" + n + ">"
    },
    {
      // primary tags
      className: "type",
      begin: "!" + n
    },
    {
      // secondary tags
      className: "type",
      begin: "!!" + n
    },
    {
      // fragment id &ref
      className: "meta",
      begin: "&" + e.UNDERSCORE_IDENT_RE + "$"
    },
    {
      // fragment reference *ref
      className: "meta",
      begin: "\\*" + e.UNDERSCORE_IDENT_RE + "$"
    },
    {
      // array listing
      className: "bullet",
      // TODO: remove |$ hack when we have proper look-ahead support
      begin: "-(?=[ ]|$)",
      relevance: 0
    },
    e.HASH_COMMENT_MODE,
    {
      beginKeywords: t,
      keywords: { literal: t }
    },
    g,
    // numbers are any valid C-style number that
    // sit isolated from other words
    {
      className: "number",
      begin: e.C_NUMBER_RE + "\\b",
      relevance: 0
    },
    f,
    k,
    i,
    o
  ], y = [...b];
  return y.pop(), y.push(s), m.contains = y, {
    name: "YAML",
    case_insensitive: !0,
    aliases: ["yml"],
    contains: b
  };
}
function ff(e) {
  const t = e.regex, n = e.COMMENT("--", "$"), a = {
    scope: "string",
    variants: [
      {
        begin: /'/,
        end: /'/,
        contains: [{ match: /''/ }]
      }
    ]
  }, r = {
    begin: /"/,
    end: /"/,
    contains: [{ match: /""/ }]
  }, i = [
    "true",
    "false",
    // Not sure it's correct to call NULL literal, and clauses like IS [NOT] NULL look strange that way.
    // "null",
    "unknown"
  ], o = [
    "double precision",
    "large object",
    "with timezone",
    "without timezone"
  ], s = [
    "bigint",
    "binary",
    "blob",
    "boolean",
    "char",
    "character",
    "clob",
    "date",
    "dec",
    "decfloat",
    "decimal",
    "float",
    "int",
    "integer",
    "interval",
    "nchar",
    "nclob",
    "national",
    "numeric",
    "real",
    "row",
    "smallint",
    "time",
    "timestamp",
    "varchar",
    "varying",
    // modifier (character varying)
    "varbinary"
  ], c = [
    "add",
    "asc",
    "collation",
    "desc",
    "final",
    "first",
    "last",
    "view"
  ], d = [
    "abs",
    "acos",
    "all",
    "allocate",
    "alter",
    "and",
    "any",
    "are",
    "array",
    "array_agg",
    "array_max_cardinality",
    "as",
    "asensitive",
    "asin",
    "asymmetric",
    "at",
    "atan",
    "atomic",
    "authorization",
    "avg",
    "begin",
    "begin_frame",
    "begin_partition",
    "between",
    "bigint",
    "binary",
    "blob",
    "boolean",
    "both",
    "by",
    "call",
    "called",
    "cardinality",
    "cascaded",
    "case",
    "cast",
    "ceil",
    "ceiling",
    "char",
    "char_length",
    "character",
    "character_length",
    "check",
    "classifier",
    "clob",
    "close",
    "coalesce",
    "collate",
    "collect",
    "column",
    "commit",
    "condition",
    "connect",
    "constraint",
    "contains",
    "convert",
    "copy",
    "corr",
    "corresponding",
    "cos",
    "cosh",
    "count",
    "covar_pop",
    "covar_samp",
    "create",
    "cross",
    "cube",
    "cume_dist",
    "current",
    "current_catalog",
    "current_date",
    "current_default_transform_group",
    "current_path",
    "current_role",
    "current_row",
    "current_schema",
    "current_time",
    "current_timestamp",
    "current_path",
    "current_role",
    "current_transform_group_for_type",
    "current_user",
    "cursor",
    "cycle",
    "date",
    "day",
    "deallocate",
    "dec",
    "decimal",
    "decfloat",
    "declare",
    "default",
    "define",
    "delete",
    "dense_rank",
    "deref",
    "describe",
    "deterministic",
    "disconnect",
    "distinct",
    "double",
    "drop",
    "dynamic",
    "each",
    "element",
    "else",
    "empty",
    "end",
    "end_frame",
    "end_partition",
    "end-exec",
    "equals",
    "escape",
    "every",
    "except",
    "exec",
    "execute",
    "exists",
    "exp",
    "external",
    "extract",
    "false",
    "fetch",
    "filter",
    "first_value",
    "float",
    "floor",
    "for",
    "foreign",
    "frame_row",
    "free",
    "from",
    "full",
    "function",
    "fusion",
    "get",
    "global",
    "grant",
    "group",
    "grouping",
    "groups",
    "having",
    "hold",
    "hour",
    "identity",
    "in",
    "indicator",
    "initial",
    "inner",
    "inout",
    "insensitive",
    "insert",
    "int",
    "integer",
    "intersect",
    "intersection",
    "interval",
    "into",
    "is",
    "join",
    "json_array",
    "json_arrayagg",
    "json_exists",
    "json_object",
    "json_objectagg",
    "json_query",
    "json_table",
    "json_table_primitive",
    "json_value",
    "lag",
    "language",
    "large",
    "last_value",
    "lateral",
    "lead",
    "leading",
    "left",
    "like",
    "like_regex",
    "listagg",
    "ln",
    "local",
    "localtime",
    "localtimestamp",
    "log",
    "log10",
    "lower",
    "match",
    "match_number",
    "match_recognize",
    "matches",
    "max",
    "member",
    "merge",
    "method",
    "min",
    "minute",
    "mod",
    "modifies",
    "module",
    "month",
    "multiset",
    "national",
    "natural",
    "nchar",
    "nclob",
    "new",
    "no",
    "none",
    "normalize",
    "not",
    "nth_value",
    "ntile",
    "null",
    "nullif",
    "numeric",
    "octet_length",
    "occurrences_regex",
    "of",
    "offset",
    "old",
    "omit",
    "on",
    "one",
    "only",
    "open",
    "or",
    "order",
    "out",
    "outer",
    "over",
    "overlaps",
    "overlay",
    "parameter",
    "partition",
    "pattern",
    "per",
    "percent",
    "percent_rank",
    "percentile_cont",
    "percentile_disc",
    "period",
    "portion",
    "position",
    "position_regex",
    "power",
    "precedes",
    "precision",
    "prepare",
    "primary",
    "procedure",
    "ptf",
    "range",
    "rank",
    "reads",
    "real",
    "recursive",
    "ref",
    "references",
    "referencing",
    "regr_avgx",
    "regr_avgy",
    "regr_count",
    "regr_intercept",
    "regr_r2",
    "regr_slope",
    "regr_sxx",
    "regr_sxy",
    "regr_syy",
    "release",
    "result",
    "return",
    "returns",
    "revoke",
    "right",
    "rollback",
    "rollup",
    "row",
    "row_number",
    "rows",
    "running",
    "savepoint",
    "scope",
    "scroll",
    "search",
    "second",
    "seek",
    "select",
    "sensitive",
    "session_user",
    "set",
    "show",
    "similar",
    "sin",
    "sinh",
    "skip",
    "smallint",
    "some",
    "specific",
    "specifictype",
    "sql",
    "sqlexception",
    "sqlstate",
    "sqlwarning",
    "sqrt",
    "start",
    "static",
    "stddev_pop",
    "stddev_samp",
    "submultiset",
    "subset",
    "substring",
    "substring_regex",
    "succeeds",
    "sum",
    "symmetric",
    "system",
    "system_time",
    "system_user",
    "table",
    "tablesample",
    "tan",
    "tanh",
    "then",
    "time",
    "timestamp",
    "timezone_hour",
    "timezone_minute",
    "to",
    "trailing",
    "translate",
    "translate_regex",
    "translation",
    "treat",
    "trigger",
    "trim",
    "trim_array",
    "true",
    "truncate",
    "uescape",
    "union",
    "unique",
    "unknown",
    "unnest",
    "update",
    "upper",
    "user",
    "using",
    "value",
    "values",
    "value_of",
    "var_pop",
    "var_samp",
    "varbinary",
    "varchar",
    "varying",
    "versioning",
    "when",
    "whenever",
    "where",
    "width_bucket",
    "window",
    "with",
    "within",
    "without",
    "year"
  ], h = [
    "abs",
    "acos",
    "array_agg",
    "asin",
    "atan",
    "avg",
    "cast",
    "ceil",
    "ceiling",
    "coalesce",
    "corr",
    "cos",
    "cosh",
    "count",
    "covar_pop",
    "covar_samp",
    "cume_dist",
    "dense_rank",
    "deref",
    "element",
    "exp",
    "extract",
    "first_value",
    "floor",
    "json_array",
    "json_arrayagg",
    "json_exists",
    "json_object",
    "json_objectagg",
    "json_query",
    "json_table",
    "json_table_primitive",
    "json_value",
    "lag",
    "last_value",
    "lead",
    "listagg",
    "ln",
    "log",
    "log10",
    "lower",
    "max",
    "min",
    "mod",
    "nth_value",
    "ntile",
    "nullif",
    "percent_rank",
    "percentile_cont",
    "percentile_disc",
    "position",
    "position_regex",
    "power",
    "rank",
    "regr_avgx",
    "regr_avgy",
    "regr_count",
    "regr_intercept",
    "regr_r2",
    "regr_slope",
    "regr_sxx",
    "regr_sxy",
    "regr_syy",
    "row_number",
    "sin",
    "sinh",
    "sqrt",
    "stddev_pop",
    "stddev_samp",
    "substring",
    "substring_regex",
    "sum",
    "tan",
    "tanh",
    "translate",
    "translate_regex",
    "treat",
    "trim",
    "trim_array",
    "unnest",
    "upper",
    "value_of",
    "var_pop",
    "var_samp",
    "width_bucket"
  ], u = [
    "current_catalog",
    "current_date",
    "current_default_transform_group",
    "current_path",
    "current_role",
    "current_schema",
    "current_transform_group_for_type",
    "current_user",
    "session_user",
    "system_time",
    "system_user",
    "current_time",
    "localtime",
    "current_timestamp",
    "localtimestamp"
  ], g = [
    "create table",
    "insert into",
    "primary key",
    "foreign key",
    "not null",
    "alter table",
    "add constraint",
    "grouping sets",
    "on overflow",
    "character set",
    "respect nulls",
    "ignore nulls",
    "nulls first",
    "nulls last",
    "depth first",
    "breadth first"
  ], m = h, f = [
    ...d,
    ...c
  ].filter((C) => !h.includes(C)), k = {
    scope: "variable",
    match: /@[a-z0-9][a-z0-9_]*/
  }, b = {
    scope: "operator",
    match: /[-+*/=%^~]|&&?|\|\|?|!=?|<(?:=>?|<|>)?|>[>=]?/,
    relevance: 0
  }, y = {
    match: t.concat(/\b/, t.either(...m), /\s*\(/),
    relevance: 0,
    keywords: { built_in: m }
  };
  function w(C) {
    return t.concat(
      /\b/,
      t.either(...C.map((v) => v.replace(/\s+/, "\\s+"))),
      /\b/
    );
  }
  const x = {
    scope: "keyword",
    match: w(g),
    relevance: 0
  };
  function z(C, {
    exceptions: v,
    when: R
  } = {}) {
    const M = R;
    return v = v || [], C.map((E) => E.match(/\|\d+$/) || v.includes(E) ? E : M(E) ? `${E}|0` : E);
  }
  return {
    name: "SQL",
    case_insensitive: !0,
    // does not include {} or HTML tags `</`
    illegal: /[{}]|<\//,
    keywords: {
      $pattern: /\b[\w\.]+/,
      keyword: z(f, { when: (C) => C.length < 3 }),
      literal: i,
      type: s,
      built_in: u
    },
    contains: [
      {
        scope: "type",
        match: w(o)
      },
      x,
      y,
      k,
      a,
      r,
      e.C_NUMBER_MODE,
      e.C_BLOCK_COMMENT_MODE,
      n,
      b
    ]
  };
}
const gf = /[\t\n\v\f\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000(]/u, mf = /^#([\p{L}\p{N}][\p{L}\p{N}\p{M}_/-]*)/u, bf = 128, vf = (e) => [...e].length;
function zf(e) {
  e.inline.ruler.push("tag", (t, n) => {
    const { pos: a, src: r } = t;
    if (r.charCodeAt(a) !== 35 || a > 0 && !gf.test(r[a - 1])) return !1;
    const i = mf.exec(r.slice(a, t.posMax));
    if (!i) return !1;
    const o = i[1].normalize("NFC");
    if (vf(o) > bf) return !1;
    if (!n) {
      const s = t.push("tag", "", 0);
      s.content = i[0], s.meta = { tag: o, inLink: t.linkLevel > 0 };
    }
    return t.pos += i[0].length, !0;
  }), e.renderer.rules.tag = (t, n) => {
    const a = t[n], r = a.meta, i = e.utils.escapeHtml(a.content), o = e.utils.escapeHtml(r.tag);
    return r.inLink ? `<span class="qz-tag" data-tag="${o}">${i}</span>` : `<button type="button" class="qz-tag" data-tag="${o}">${i}</button>`;
  };
}
function kf(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), r = (i, o, s) => {
    const c = o.toLowerCase(), d = i.get(c);
    i.set(c, d === void 0 || (d == null ? void 0 : d.path) === s.path ? s : null);
  };
  for (const i of e) {
    const o = i.path.replace(/\.md$/i, "");
    r(t, o, i), r(n, o.slice(o.lastIndexOf("/") + 1), i), r(a, i.title.trim(), i);
  }
  return (i) => {
    const o = i.trim(), s = o.includes("/") || /\.md$/i.test(o), c = o.replace(/^\//, "").replace(/\.md$/i, "").toLowerCase();
    if (!c || c.split("/").some((h) => !h || h === "." || h === "..")) return null;
    if (s) return t.get(c) ?? null;
    const d = a.get(c);
    return d === void 0 ? n.get(c) ?? null : d;
  };
}
const qf = /^\[\[([^\[\]|\r\n]{1,256})(?:\|([^\]\r\n]{0,256}))?\]\]/, yf = 517;
function wf(e) {
  e.inline.ruler.after("image", "wikilink", (t, n) => {
    if (n || t.linkLevel || !t.src.startsWith("[[", t.pos)) return !1;
    const a = qf.exec(t.src.slice(t.pos, Math.min(t.posMax, t.pos + yf)));
    if (!a) return !1;
    const r = a[1].trim();
    if (!r) return !1;
    const i = t.env.resolveWikilink, o = i == null ? void 0 : i(r), s = t.push("wikilink", "", 0);
    if (s.content = a[0], o) {
      const c = (a[2] ?? "").trim();
      s.content = c || (r.includes("/") || /\.md$/i.test(r) ? o.title : r), s.attrSet("data-note-path", o.path);
    }
    return t.pos += a[0].length, !0;
  }), e.renderer.rules.wikilink = (t, n) => {
    const a = t[n], r = e.utils.escapeHtml(a.content), i = a.attrGet("data-note-path");
    return typeof i == "string" ? `<button type="button" class="qz-wikilink" data-note-path="${e.utils.escapeHtml(i)}">${r}</button>` : r;
  };
}
const ga = Hp.newInstance();
for (const [e, t] of Object.entries({ javascript: Xp, typescript: Vp, json: Qp, css: cf, xml: df, python: uf, bash: hf, yaml: pf, sql: ff }))
  ga.registerLanguage(e, t);
const rt = new Xh({ html: !1, highlight: (e, t) => e.length <= 32768 && ga.getLanguage(t) ? ga.highlight(e, { language: t, ignoreIllegals: !0 }).value : "" });
wf(rt);
zf(rt);
rt.validateLink = (e) => /^(https?:\/\/|mailto:)/i.test(e);
rt.renderer.rules.image = (e, t) => `<span class="qz-note-image">[image: ${rt.utils.escapeHtml(e[t].content || "image")}]</span>`;
rt.renderer.rules.link_open = (e, t, n, a, r) => (e[t].attrSet("target", "_blank"), e[t].attrSet("rel", "noopener noreferrer nofollow"), r.renderToken(e, t, n));
rt.renderer.rules.note_task = (e, t, n, a, r) => r.renderToken(e, t, n) + " ";
rt.core.ruler.push("note_tasks", (e) => {
  const { tokens: t, env: n } = e, a = typeof n.lineOffset == "number" ? n.lineOffset : 0, r = e.src.split(`
`);
  for (let i = 0; i < t.length; i++) {
    const o = t[i];
    if (o.type !== "list_item_open" || !o.map) continue;
    const s = o.map[0], c = /^[ \t]*- \[([ x])\] (.*)$/.exec(r[s] || "");
    if (!c) continue;
    const d = t[i + 1], h = t[i + 2], u = h == null ? void 0 : h.children, g = u == null ? void 0 : u[0], m = `[${c[1]}]`;
    if ((d == null ? void 0 : d.type) !== "paragraph_open" || (h == null ? void 0 : h.type) !== "inline" || !u || (g == null ? void 0 : g.type) !== "text" || g.content !== m && !g.content.startsWith(`${m} `)) continue;
    const f = new e.Token("note_task", "input", 0);
    f.attrSet("type", "checkbox"), f.attrSet("class", "qz-note-task-checkbox"), f.attrSet("data-note-task-line", String(s + a)), f.attrSet("aria-label", c[2].trim() || "Task"), n.editable || f.attrSet("disabled", "");
    const k = c[1] === "x";
    k && f.attrSet("checked", ""), o.attrJoin("class", k ? "qz-note-task qz-note-task-completed" : "qz-note-task"), g.content = g.content.slice(4);
    const b = new e.Token("span_open", "span", 1);
    b.attrSet("class", "qz-note-task-text"), u.unshift(f, b), u.push(new e.Token("span_close", "span", -1));
  }
});
function xf(e, t, n = {}) {
  let a = e, r = 0;
  const i = /^---[ \t]*\n/.exec(e);
  if (i) {
    const h = /^---[ \t]*(?:\n|$)/gm;
    h.lastIndex = i[0].length, h.test(e) && (r = (e.slice(0, h.lastIndex).match(/\n/g) || []).length, a = e.slice(h.lastIndex));
  }
  const o = { resolveWikilink: t, editable: n.editable === !0, lineOffset: r }, s = rt.parse(a, o), c = a.split(`
`), d = [];
  for (let h = 0; h < s.length; ) {
    const u = h, g = s[h++];
    if (g.nesting === 1) {
      let k = 1;
      for (; h < s.length && k > 0; ) k += s[h++].nesting;
    }
    const m = g.map, f = { html: rt.renderer.render(s.slice(u, h), rt.options, o) };
    if (m) {
      let k = m[1];
      for (; k > m[0] + 1 && /^[ \t]*$/.test(c[k - 1] ?? ""); ) k--;
      f.start = m[0] + r, f.end = k + r;
    }
    d.push(f);
  }
  return d;
}
const _f = 300, Cf = {
  unreadable: "could not be read",
  not_utf8: "not UTF-8 text",
  changed: "changed on disk"
};
function Gr(e) {
  switch (e.code) {
    case "exists":
      return { ...e, message: "A note already exists at this path. Choose another." };
    case "conflict":
      return { ...e, message: "The note changed on disk. Close this, reload the note, and try again." };
    case "unlinkable_path":
      return { ...e, message: "Links can’t point to this path, so other notes can’t be updated. You can still move the note without updating links." };
    case "not_markdown":
      return { ...e, message: "The new path must end in .md." };
    case "index_not_ready":
      return { ...e, message: "Wait for the notes index to finish, then try again." };
    default:
      return e;
  }
}
function Nf({ api: e, workspaceId: t, path: n, hash: a, onMoved: r, onClose: i }) {
  const o = H(null), s = H(null), c = H(i);
  c.current = i;
  const d = Zt(), [h, u] = N(n), [g, m] = N({ state: "idle" }), [f, k] = N(!0), [b, y] = N(!1), [w, x] = N(null), z = h.trim();
  ne(() => {
    var P;
    const q = o.current;
    if (!q) return;
    const S = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    q.open || (P = q.showModal) == null || P.call(q);
    const $ = s.current;
    if ($) {
      $.focus();
      const D = n.lastIndexOf("/") + 1, F = n.toLowerCase().endsWith(".md") ? n.length - 3 : n.length;
      $.setSelectionRange(D, F);
    }
    return () => {
      q.open && q.close(), S != null && S.isConnected && S.focus();
    };
  }, [n]), ne(() => {
    if (x(null), !z || z === n) {
      m({ state: "idle" });
      return;
    }
    const q = new AbortController();
    m({ state: "loading" });
    const S = setTimeout(() => {
      Oe(Lo(e, t, n, z, { signal: q.signal })).then(
        ($) => {
          q.signal.aborted || m({ state: "ready", data: $ });
        },
        ($) => {
          q.signal.aborted || m({ state: "failed", failure: Gr(Ae($)) });
        }
      );
    }, _f);
    return () => {
      clearTimeout(S), q.abort();
    };
  }, [e, n, z, t]);
  const C = g.state === "failed" && g.failure.code === "unlinkable_path", v = g.state === "ready" ? g.data.links : 0, R = f && !C && v > 0, M = async (q = R) => {
    if (!(!z || z === n || b)) {
      y(!0), x(null);
      try {
        const S = await Oe(Bo(e, t, { path: n, newPath: z, expectedHash: a, updateLinks: q }));
        r(S, q);
      } catch (S) {
        x(Gr(Ae(S)));
      } finally {
        y(!1);
      }
    }
  }, E = g.state === "failed" && !C ? g.failure : null;
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: o,
      className: "qz-changes-dialog qz-move-dialog",
      "aria-labelledby": d,
      onCancel: (q) => {
        q.preventDefault(), b || c.current();
      },
      children: /* @__PURE__ */ p("form", { className: "qz-stack", onSubmit: (q) => {
        q.preventDefault(), M();
      }, children: [
        /* @__PURE__ */ p("div", { className: "qz-changes-heading", children: [
          /* @__PURE__ */ l("h2", { id: d, children: "Rename or move note" }),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button qz-icon-button",
              "data-variant": "quiet",
              "aria-label": "Close",
              disabled: b,
              onClick: () => c.current(),
              children: /* @__PURE__ */ l(ee, { name: "close" })
            }
          )
        ] }),
        /* @__PURE__ */ p("p", { className: "qz-muted", children: [
          "From ",
          /* @__PURE__ */ l("code", { className: "qz-mono", children: n })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "New path",
          /* @__PURE__ */ l(
            "input",
            {
              ref: s,
              className: "qz-input qz-mono",
              value: h,
              spellCheck: !1,
              disabled: b,
              onChange: (q) => u(q.target.value),
              required: !0
            }
          )
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              checked: R,
              disabled: b || C || v === 0 || g.state !== "ready",
              onChange: (q) => k(q.target.checked)
            }
          ),
          g.state === "ready" && v > 0 ? `Update ${v} ${v === 1 ? "link" : "links"} in other notes` : "Update links in other notes"
        ] }),
        g.state === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Checking links…" }),
        g.state === "ready" && v === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "No other notes link to this note." }),
        C && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: g.failure.message }),
        g.state === "ready" && g.data.notes.length > 0 && R && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-label": "Notes that will change", children: [
          /* @__PURE__ */ l("strong", { children: "Notes that will change" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: g.data.notes.map((q) => /* @__PURE__ */ l("li", { className: "qz-mono", children: q }, q)) })
        ] }),
        g.state === "ready" && g.data.skipped.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-label": "Notes that can’t be updated", children: [
          /* @__PURE__ */ l("strong", { children: "Can’t update" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: g.data.skipped.map((q) => /* @__PURE__ */ p("li", { children: [
            /* @__PURE__ */ l("span", { className: "qz-mono", children: q.path }),
            /* @__PURE__ */ p("span", { className: "qz-muted", children: [
              " (",
              Cf[q.reason] ?? q.reason,
              ")"
            ] })
          ] }, q.path)) })
        ] }),
        /* @__PURE__ */ l(xe, { failure: E ?? w }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "submit",
              className: "qz-button",
              "data-variant": "primary",
              disabled: b || !z || z === n || !!E || g.state === "loading",
              children: b ? "Moving…" : "Move"
            }
          ),
          (w == null ? void 0 : w.code) === "unlinkable_path" && /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              disabled: b,
              onClick: () => void M(!1),
              children: "Move without updating links"
            }
          ),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: b, onClick: () => c.current(), children: "Cancel" })
        ] })
      ] })
    }
  );
}
const Ut = { lastNote: null, expanded: [], limit: 500, pinned: [] }, Ef = { color: "theme", emoji: "" }, Rf = {
  appearance: Pi,
  accent: "theme",
  highContrast: !1,
  largerInterfaceText: !1,
  motion: "system",
  startOn: "chat",
  lastTab: "tasks",
  workspaceId: null,
  noteView: "rendered",
  noteWidth: "standard",
  noteTextSize: "medium",
  rawTextSize: "medium",
  noteLineHeight: "normal",
  noteFont: "theme",
  noteFolders: {},
  folderAppearance: {},
  boardDensity: "comfortable",
  boardFields: { progress: !0, path: !0, badges: !0 },
  hideEmptyLanes: !1,
  laneSort: {},
  todoScope: "all",
  todoState: "open",
  todoFilters: [],
  conversations: {}
}, Af = {
  narrow: "Narrow",
  standard: "Standard",
  wide: "Wide",
  full: "Full width"
}, Xr = ["chat", "tasks", "todos", "notes", "settings"];
function et(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function Ve(e, t, n) {
  return t.includes(e) ? e : n;
}
function Ia(e) {
  return typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : null;
}
function Ys(e) {
  const t = et(e);
  return {
    headingColor: Ct(t.headingColor),
    headingLines: ji(t.headingLines),
    lineColor: Ct(t.lineColor)
  };
}
function Yr(e, t) {
  return Object.fromEntries(Object.entries(et(e)).filter(([n]) => /^[1-9]\d*$/.test(n) && Ia(Number(n)) !== null).map(([n, a]) => [n, t(et(a))]));
}
const Vs = (e) => typeof e == "string" && e.length > 0 && (e.length <= 1024 || Array.from(e).length <= 1024), Vr = (e) => Array.isArray(e) ? [...new Set(e.filter(Vs))] : [], Qr = (e) => Ve(e, ["all", "workspace"], "all"), ei = (e) => Ve(e, ["open", "done", "all"], "open");
function Qs(e) {
  return Array.from(e.replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 8).join("");
}
function Sf(e) {
  return Object.fromEntries(Object.entries(et(e)).flatMap(([t, n]) => {
    const { key: a, path: r, context: i } = et(n);
    return !/^[0-9a-f]{32}$/.test(t) || typeof a != "string" || typeof r != "string" || typeof i != "string" || i.length > 64 ? [] : a !== "" && !(new RegExp(`^quartizo-w${t}-[0-9a-z]+-[0-9a-z]{6}$`).test(a) && r !== "") ? [] : [[t, { key: a, path: r, context: i }]];
  }));
}
function Rn(e) {
  const t = et(e), n = et(t.boardFields), a = Ct(t.accent);
  return {
    appearance: Ys(t.appearance),
    accent: a === "accent" ? "theme" : a,
    highContrast: t.highContrast === !0,
    largerInterfaceText: t.largerInterfaceText === !0,
    motion: Ve(t.motion, ["system", "reduced"], "system"),
    startOn: Ve(t.startOn, ["last", ...Xr], "chat"),
    lastTab: Ve(t.lastTab, Xr, "tasks"),
    workspaceId: Ia(t.workspaceId),
    noteView: Ve(t.noteView, ["rendered", "raw"], "rendered"),
    noteWidth: Ve(t.noteWidth, ["narrow", "standard", "wide", "full"], "standard"),
    noteTextSize: Ve(t.noteTextSize, ["small", "medium", "large"], "medium"),
    rawTextSize: Ve(t.rawTextSize, ["small", "medium", "large"], "medium"),
    noteLineHeight: Ve(t.noteLineHeight, ["compact", "normal", "relaxed"], "normal"),
    noteFont: Ve(t.noteFont, ["theme", "mono"], "theme"),
    noteFolders: Yr(t.noteFolders, (r) => ({
      lastNote: Vs(r.lastNote) ? r.lastNote : null,
      expanded: Vr(r.expanded),
      limit: typeof r.limit == "number" && Number.isSafeInteger(r.limit) ? Math.min(5e4, Math.max(Ut.limit, r.limit)) : Ut.limit,
      pinned: Vr(r.pinned)
    })),
    folderAppearance: Yr(t.folderAppearance, (r) => ({
      color: Ct(r.color),
      emoji: typeof r.emoji == "string" ? Qs(r.emoji) : ""
    })),
    boardDensity: Ve(t.boardDensity, ["comfortable", "compact"], "comfortable"),
    boardFields: { progress: n.progress !== !1, path: n.path !== !1, badges: n.badges !== !1 },
    hideEmptyLanes: t.hideEmptyLanes === !0,
    laneSort: Object.fromEntries(Object.entries(et(t.laneSort)).filter(([r]) => /^\d+:[a-z][a-z0-9_]{0,31}$/.test(r)).map(([r, i]) => [r, Ve(i, ["manual", "title"], "manual")])),
    todoScope: Qr(t.todoScope),
    todoState: ei(t.todoState),
    todoFilters: Array.isArray(t.todoFilters) ? t.todoFilters.flatMap((r) => {
      const i = et(r);
      return typeof i.name != "string" || !i.name.trim() ? [] : [{
        name: i.name.trim().slice(0, 40),
        scope: Qr(i.scope),
        state: ei(i.state),
        search: typeof i.search == "string" ? i.search.slice(0, 200) : ""
      }];
    }).slice(0, 20) : [],
    conversations: Sf(t.conversations)
  };
}
function ti(e) {
  const t = et(e), n = Rn(t);
  return Object.fromEntries(Object.entries(n).filter(([a]) => Object.hasOwn(t, a)));
}
const eo = "quartizo-preferences-v1";
function yn(e) {
  var t;
  try {
    return ((t = Fi()) == null ? void 0 : t.getItem(e)) ?? null;
  } catch {
    return null;
  }
}
function ni(e) {
  try {
    return JSON.parse(yn(e) ?? "null");
  } catch {
    return null;
  }
}
function Yn(e) {
  const { startOn: t, ...n } = et(e);
  return t === void 0 || t === "last" ? n : { ...n, startOn: t };
}
function Df() {
  const e = ni(eo);
  if (e && typeof e == "object") {
    const { chatStartMigrated: o, ...s } = et(e), { values: c, pending: d, legacy: h } = o === !0 ? s : { values: Yn(s.values), pending: Yn(s.pending), legacy: Yn(s.legacy) };
    return { values: Rn(c), pending: ti(d), legacy: ti(h) };
  }
  const t = {}, n = ni("quartizo-notes-appearance"), a = yn("quartizo-notes-view"), r = yn("quartizo-notes-full-width"), i = Ia(Number(yn("quartizo:workspace")));
  return n && (t.appearance = Ys(n)), (a === "raw" || a === "rendered") && (t.noteView = a), (r === "true" || r === "false") && (t.noteWidth = r === "true" ? "full" : "standard"), i !== null && (t.workspaceId = i), { values: { ...Rf, ...t }, pending: {}, legacy: t };
}
function ai(e) {
  try {
    const t = Fi();
    return t ? (t.setItem(eo, JSON.stringify({ ...e, chatStartMigrated: !0 })), !0) : !1;
  } catch {
    return !1;
  }
}
const Tf = new Intl.ListFormat("en", { style: "long", type: "conjunction" }), Mf = {
  edit_in_raw: "Edit this in Raw",
  ticket_identity: "Quartizo manages this ticket field"
};
function Ff(e) {
  const { value: t } = e;
  return t == null ? e.kind === "other" ? "(edit in Raw)" : "" : Array.isArray(t) ? t.map(String).join(", ") : typeof t == "boolean" ? t ? "Yes" : "No" : String(t);
}
function to(e, t) {
  switch (e) {
    case "number": {
      const n = t.trim();
      if (!n) return null;
      const a = Number(n);
      return Number.isFinite(a) ? a : null;
    }
    case "bool":
      return t === "true";
    case "date":
      return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
    case "list":
      return t.split(",").map((n) => n.trim()).filter(Boolean);
    default:
      return t;
  }
}
function If(e) {
  return e.code === "edit_in_raw" ? { ...e, message: "Edit this in Raw: Quartizo can’t change it in place." } : e.code === "protected_property" ? { ...e, message: `${e.message}.` } : e;
}
function Of({ api: e, workspaceId: t, path: n, hash: a, locked: r, writeProblem: i, columns: o, onWritten: s, onConflict: c }) {
  const [d, h] = N(null), [u, g] = N(null), [m, f] = N(null), [k, b] = N(!1), [y, w] = N(null), [x, z] = N(!1), C = Zt();
  ne(() => {
    let F = !1;
    return Oe(Oo(e, t, n)).then((_) => {
      F || (h(_), f(null));
    }, (_) => {
      F || f(Ae(_));
    }), () => {
      F = !0;
    };
  }, [e, a, n, t]);
  const v = (d == null ? void 0 : d.properties) ?? [], R = v.filter((F) => F.reason === "ticket_identity").map((F) => F.key), M = u ?? v.length > 0, E = r || !!i || k || (d == null ? void 0 : d.hash) !== a, q = async (F) => {
    if (!d || E) return !1;
    b(!0), f(null);
    try {
      return await Oe(F(d.hash)), w(null), s(), !0;
    } catch (_) {
      const I = Ae(_);
      return I.code === "conflict" ? c() : f(If(I)), !1;
    } finally {
      b(!1);
    }
  }, S = (F, _, I) => q((A) => Ba(e, t, { path: n, expectedHash: A, set: { [F]: _ }, ...I ? { kinds: { [F]: I } } : {} })), $ = (F) => q((_) => Ba(e, t, { path: n, expectedHash: _, unset: [F] })), P = (F) => q((_) => zi(e, t, { path: n, expectedHash: _, status: F })), D = v.length;
  return /* @__PURE__ */ p("section", { className: "qz-properties", "aria-label": "Properties", children: [
    /* @__PURE__ */ p(
      "button",
      {
        type: "button",
        className: "qz-properties-toggle",
        "aria-expanded": M,
        "aria-controls": C,
        onClick: () => g(!M),
        children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", "data-open": M ? "" : void 0, children: /* @__PURE__ */ l(ee, { name: "down" }) }),
          "Properties",
          D ? /* @__PURE__ */ p("span", { className: "qz-muted", children: [
            " (",
            D,
            ")"
          ] }) : null
        ]
      }
    ),
    M && /* @__PURE__ */ p("div", { id: C, className: "qz-properties-body", children: [
      r && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "Save first to edit properties: they are written straight to the file." }),
      (d == null ? void 0 : d.error) && /* @__PURE__ */ p("p", { className: "qz-notice", role: "note", children: [
        "The frontmatter can’t be read (",
        d.error.message,
        "). Edit it in Raw."
      ] }),
      D > 0 && /* @__PURE__ */ l("table", { className: "qz-properties-table", children: /* @__PURE__ */ l("tbody", { children: v.map((F) => /* @__PURE__ */ p("tr", { children: [
        /* @__PURE__ */ l("th", { scope: "row", className: "qz-mono", children: F.key }),
        /* @__PURE__ */ l("td", { children: F.reason === "ticket_status" ? /* @__PURE__ */ l(jf, { property: F, columns: o, disabled: E, onChange: P }) : y === F.key && F.editable && !E ? /* @__PURE__ */ l(
          $f,
          {
            property: F,
            onCancel: () => w(null),
            onCommit: (_, I) => S(F.key, _, I)
          }
        ) : /* @__PURE__ */ l(
          Lf,
          {
            property: F,
            readOnly: E,
            onEdit: () => w(F.key),
            onToggle: (_) => void S(F.key, _)
          }
        ) }),
        /* @__PURE__ */ l("td", { className: "qz-properties-actions", children: F.editable && !E && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": `Remove property ${F.key}`,
            title: "Remove property",
            onClick: () => void $(F.key),
            children: /* @__PURE__ */ l(ee, { name: "close" })
          }
        ) })
      ] }, F.key)) }) }),
      !E && R.length > 0 && /* @__PURE__ */ p("p", { className: "qz-muted qz-note-message", children: [
        "Quartizo manages ",
        Tf.formatToParts(R).map((F, _) => F.type === "element" ? /* @__PURE__ */ l("code", { className: "qz-mono", children: F.value }, _) : /* @__PURE__ */ l("span", { children: F.value }, _)),
        " for this ticket, so ",
        R.length === 1 ? "it is" : "they are",
        " read-only here."
      ] }),
      D === 0 && !(d != null && d.error) && d && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "No properties." }),
      x && !E ? /* @__PURE__ */ l(
        Uf,
        {
          existing: v.map((F) => F.key),
          onCancel: () => z(!1),
          onAdd: async (F, _, I) => {
            await S(F, _, I) && z(!1);
          }
        }
      ) : /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: E || !!(d != null && d.error),
          onClick: () => z(!0),
          children: [
            /* @__PURE__ */ l(ee, { name: "plus" }),
            "Add property"
          ]
        }
      ),
      /* @__PURE__ */ l(xe, { failure: m })
    ] })
  ] });
}
function Lf({ property: e, readOnly: t, onEdit: n, onToggle: a }) {
  if (e.kind === "bool" && e.editable)
    return /* @__PURE__ */ l(
      "input",
      {
        type: "checkbox",
        checked: e.value === !0,
        disabled: t,
        "aria-label": e.key,
        onChange: (i) => a(i.target.checked)
      }
    );
  if (e.kind === "list" && Array.isArray(e.value)) {
    const i = /* @__PURE__ */ l("span", { className: "qz-property-chips", children: e.value.length ? e.value.map((o, s) => /* @__PURE__ */ l("span", { className: "qz-property-chip", children: String(o) }, s)) : /* @__PURE__ */ l("span", { className: "qz-muted", children: "(empty)" }) });
    return e.editable && !t ? /* @__PURE__ */ l("button", { type: "button", className: "qz-property-value", "aria-label": `Edit ${e.key}`, onClick: n, children: i }) : i;
  }
  const r = Ff(e);
  if (!e.editable || t) {
    const i = e.reason ? Mf[e.reason] : void 0, o = i && !t && e.reason !== "ticket_identity";
    return /* @__PURE__ */ p("span", { className: "qz-property-text", title: i, children: [
      r,
      o ? /* @__PURE__ */ p("span", { className: "qz-muted qz-property-reason", children: [
        " · ",
        i
      ] }) : null
    ] });
  }
  return /* @__PURE__ */ l("button", { type: "button", className: "qz-property-value", "aria-label": `Edit ${e.key}`, onClick: n, children: r || /* @__PURE__ */ l("span", { className: "qz-muted", children: "(empty)" }) });
}
function $f({ property: e, onCommit: t, onCancel: n }) {
  return e.kind === "list" ? /* @__PURE__ */ l(
    Pf,
    {
      label: e.key,
      initial: Array.isArray(e.value) ? e.value : [],
      onCommit: (a) => t(a),
      onCancel: n
    }
  ) : /* @__PURE__ */ l(Bf, { property: e, onCommit: t, onCancel: n });
}
function Bf({ property: e, onCommit: t, onCancel: n }) {
  const a = e.kind === "number" || e.kind === "date" ? e.kind : "string", [r, i] = N(e.value === null ? "" : String(e.value)), [o, s] = N(!1), c = H(null), d = H(!1);
  ne(() => {
    var u, g, m;
    (u = c.current) == null || u.focus(), (m = (g = c.current) == null ? void 0 : g.select) == null || m.call(g);
  }, []);
  const h = async () => {
    if (d.current) return;
    if (r === (e.value === null ? "" : String(e.value))) {
      d.current = !0, n();
      return;
    }
    const u = to(a, r);
    if (u === null || Array.isArray(u)) {
      s(!0);
      return;
    }
    if (a === "number" && typeof e.value == "number" && u === e.value) {
      d.current = !0, n();
      return;
    }
    d.current = !0, await t(u, a === "number" ? void 0 : a) || (d.current = !1);
  };
  return /* @__PURE__ */ p("span", { className: "qz-property-edit", children: [
    /* @__PURE__ */ l(
      "input",
      {
        ref: c,
        className: "qz-input",
        "aria-label": e.key,
        "aria-invalid": o || void 0,
        type: a === "number" ? "number" : a === "date" ? "date" : "text",
        step: a === "number" ? "any" : void 0,
        value: r,
        onChange: (u) => {
          i(u.target.value), s(!1);
        },
        onBlur: () => void h(),
        onKeyDown: (u) => {
          u.key === "Enter" && (u.preventDefault(), h()), u.key === "Escape" && (u.preventDefault(), u.stopPropagation(), d.current = !0, n());
        }
      }
    ),
    o && /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", children: a === "number" ? "Enter a number." : "Enter a date." })
  ] });
}
function Pf({ label: e, initial: t, onCommit: n, onCancel: a }) {
  const [r, i] = N([...t]), [o, s] = N(""), c = H(null);
  ne(() => {
    var u;
    (u = c.current) == null || u.focus();
  }, []);
  const d = () => {
    const u = o.trim();
    u && (i((g) => [...g, u]), s(""));
  }, h = () => {
    const u = o.trim();
    n(u ? [...r, u] : r);
  };
  return /* @__PURE__ */ p("span", { className: "qz-property-edit qz-property-list-edit", role: "group", "aria-label": `Edit ${e}`, children: [
    /* @__PURE__ */ l("span", { className: "qz-property-chips", children: r.map((u, g) => /* @__PURE__ */ p("span", { className: "qz-property-chip", children: [
      String(u),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-property-chip-remove",
          "aria-label": `Remove ${String(u)}`,
          onClick: () => i((m) => m.filter((f, k) => k !== g)),
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      )
    ] }, g)) }),
    /* @__PURE__ */ l(
      "input",
      {
        ref: c,
        className: "qz-input",
        "aria-label": `Add to ${e}`,
        value: o,
        placeholder: "Add an item",
        onChange: (u) => s(u.target.value),
        onKeyDown: (u) => {
          u.key === "Enter" && (u.preventDefault(), o.trim() ? d() : h()), u.key === "Escape" && (u.preventDefault(), u.stopPropagation(), a()), u.key === "Backspace" && !o && r.length && i((g) => g.slice(0, -1));
        }
      }
    ),
    /* @__PURE__ */ p("span", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: h, children: "Save" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: a, children: "Cancel" })
    ] })
  ] });
}
function jf({ property: e, columns: t, disabled: n, onChange: a }) {
  const r = typeof e.value == "string" ? e.value : "", i = t.some((o) => o.id === r);
  return /* @__PURE__ */ p(
    "select",
    {
      className: "qz-input qz-property-status",
      "aria-label": "Ticket column",
      value: r,
      disabled: n,
      onChange: (o) => a(o.target.value),
      children: [
        !i && /* @__PURE__ */ l("option", { value: r, children: r || "(none)" }),
        t.map((o) => /* @__PURE__ */ l("option", { value: o.id, children: o.label }, o.id))
      ]
    }
  );
}
function Uf({ existing: e, onAdd: t, onCancel: n }) {
  const [a, r] = N(""), [i, o] = N("string"), [s, c] = N(""), [d, h] = N(""), u = H(null);
  ne(() => {
    var m;
    (m = u.current) == null || m.focus();
  }, []);
  const g = () => {
    const m = a.trim();
    if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,127}$/.test(m)) {
      h("Use letters, digits, _, . or -, starting with a letter or _.");
      return;
    }
    if (e.includes(m)) {
      h("This note already has that property.");
      return;
    }
    const f = to(i, s);
    if (f === null) {
      h(i === "number" ? "Enter a number." : "Enter a date.");
      return;
    }
    h(""), t(m, f, i === "string" || i === "date" ? i : void 0);
  };
  return /* @__PURE__ */ p(
    "form",
    {
      className: "qz-property-add",
      "aria-label": "Add property",
      onSubmit: (m) => {
        m.preventDefault(), g();
      },
      onKeyDown: (m) => {
        m.key === "Escape" && (m.preventDefault(), m.stopPropagation(), n());
      },
      children: [
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Name",
          /* @__PURE__ */ l("input", { ref: u, className: "qz-input", value: a, onChange: (m) => r(m.target.value) })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Type",
          /* @__PURE__ */ p("select", { className: "qz-input", value: i, onChange: (m) => {
            o(m.target.value), c("");
          }, children: [
            /* @__PURE__ */ l("option", { value: "string", children: "Text" }),
            /* @__PURE__ */ l("option", { value: "number", children: "Number" }),
            /* @__PURE__ */ l("option", { value: "bool", children: "Checkbox" }),
            /* @__PURE__ */ l("option", { value: "date", children: "Date" }),
            /* @__PURE__ */ l("option", { value: "list", children: "List" })
          ] })
        ] }),
        i === "bool" ? /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              checked: s === "true",
              onChange: (m) => c(m.target.checked ? "true" : "false")
            }
          ),
          "Value"
        ] }) : /* @__PURE__ */ p("label", { className: "qz-field", children: [
          i === "list" ? "Items (comma-separated)" : "Value",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input",
              type: i === "number" ? "number" : i === "date" ? "date" : "text",
              step: i === "number" ? "any" : void 0,
              value: s,
              onChange: (m) => c(m.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", children: "Add" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: n, children: "Cancel" })
        ] }),
        d && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", role: "alert", children: d })
      ]
    }
  );
}
function ri({ id: e, label: t, options: n, active: a, anchor: r, optionId: i, onPick: o, onHover: s }) {
  const c = H(null);
  return Lt(() => {
    var b, y;
    const d = c.current;
    if (!d) return;
    (y = (b = d.querySelector('[aria-selected="true"]')) == null ? void 0 : b.scrollIntoView) == null || y.call(b, { block: "nearest" });
    const h = d.getBoundingClientRect(), u = document.documentElement.clientWidth || window.innerWidth, g = document.documentElement.clientHeight || window.innerHeight, m = Math.max(8, Math.min(r.left, u - h.width - 8)), f = r.bottom + 4, k = f + h.height > g - 8 && r.top - h.height - 4 > 8 ? r.top - h.height - 4 : f;
    d.style.left = `${m}px`, d.style.top = `${k}px`;
  }, [a, r, n]), /* @__PURE__ */ l(
    "ul",
    {
      ref: c,
      id: e,
      role: "listbox",
      "aria-label": t,
      className: "qz-suggest qz-panel-surface",
      style: { left: r.left, top: r.bottom + 4 },
      children: n.map((d, h) => /* @__PURE__ */ p(
        "li",
        {
          id: i(h),
          role: "option",
          "aria-selected": h === a,
          className: "qz-suggest-option",
          onMouseDown: (u) => u.preventDefault(),
          onMouseMove: () => {
            h !== a && s(h);
          },
          onClick: () => o(h),
          children: [
            /* @__PURE__ */ l("span", { className: "qz-suggest-label", children: d.label }),
            d.detail && /* @__PURE__ */ l("span", { className: "qz-suggest-detail qz-muted", children: d.detail })
          ]
        },
        d.key
      ))
    }
  );
}
function Vn(e) {
  return id(e) ? e : void 0;
}
function Tt(e) {
  return `${e.workspaceId}:${e.path}`;
}
function Wf(e, t) {
  const [n, a] = N(() => /* @__PURE__ */ new Map()), r = H(n), i = H(/* @__PURE__ */ new Map());
  function o(h, u) {
    const g = new Map(r.current);
    g.set(h, u(g.get(h) ?? {})), r.current = g, a(g);
  }
  function s(h, u, g) {
    var m;
    g !== void 0 && (((m = r.current.get(h)) == null ? void 0 : m.draft) ?? null) !== g || o(h, (f) => {
      const k = f.draft ?? f.saved, b = u && k ? { ...u, source: k.source, conflict: k.conflict } : u ?? void 0;
      return { ...f, draft: f.saving ? b : Vn(b), didSave: !1, failure: u ? f.failure : void 0 };
    });
  }
  function c(h, u) {
    var g;
    u && ((g = r.current.get(h)) == null ? void 0 : g.saved) === u && o(h, (m) => ({ ...m, saved: void 0 }));
  }
  async function d(h) {
    var k, b;
    const u = Tt(h), g = (k = r.current.get(u)) == null ? void 0 : k.draft;
    if (!g || g.conflict || g.lineEnding === "mixed") return;
    const m = i.current.get(u);
    if (m) {
      m.next = g;
      return;
    }
    const f = { next: g };
    i.current.set(u, f), o(u, (y) => ({ ...y, saving: !0, didSave: !1, failure: void 0 }));
    try {
      let y;
      for (; y = f.next; ) {
        f.next = void 0;
        const w = Vi(y);
        if (w === null) continue;
        const x = await Oe(_o(e, h.workspaceId, h.path, w, y.source.hash)), z = ua({ ...x, content: w }), C = (b = i.current.get(u)) == null ? void 0 : b.next;
        C && (f.next = { ...C, source: z.source }), o(u, (v) => ({
          ...v,
          saved: z,
          draft: Vn(v.draft && { ...v.draft, source: z.source }),
          didSave: !0
        })), t();
      }
    } catch (y) {
      const w = Ae(y);
      o(u, (x) => w.code === "conflict" && x.draft ? { ...x, draft: { ...x.draft, conflict: !0 } } : { ...x, failure: w });
    } finally {
      i.current.delete(u), o(u, (y) => ({ ...y, saving: !1, draft: Vn(y.draft) }));
    }
  }
  return { edits: n, edit: s, loaded: c, save: d };
}
function Qt(e, t, n, a = n.length) {
  return {
    text: e.slice(0, t.start) + n + e.slice(t.end),
    caret: t.start + a
  };
}
const Dt = (e) => (t, n) => Qt(t, n, e);
function Hf(e, t) {
  const n = e.slice(0, t.start), a = n.lastIndexOf(`
`) + 1, r = n.slice(0, a), i = r === "" || !r.endsWith(`

`) ? `
` : "";
  let o = e.slice(t.end);
  o.startsWith(`
`) && (o = o.slice(1));
  const s = r + i + `---
`, c = o.startsWith(`
`);
  return { text: s + (c ? "" : `
`) + o, caret: s.length + (c ? 0 : 1) };
}
function ii(e) {
  return String(e).padStart(2, "0");
}
function Kf(e) {
  return `${e.getFullYear()}-${ii(e.getMonth() + 1)}-${ii(e.getDate())}`;
}
const si = [
  { id: "h1", label: "Heading 1", keywords: ["h1", "heading", "title"], apply: Dt("# ") },
  { id: "h2", label: "Heading 2", keywords: ["h2", "heading", "subtitle"], apply: Dt("## ") },
  { id: "h3", label: "Heading 3", keywords: ["h3", "heading"], apply: Dt("### ") },
  { id: "todo", label: "TODO", keywords: ["todo", "task", "checkbox", "checklist"], apply: Dt("- [ ] ") },
  { id: "bullet", label: "Bullet list", keywords: ["bullet", "list", "ul", "unordered"], apply: Dt("- ") },
  { id: "numbered", label: "Numbered list", keywords: ["numbered", "list", "ol", "ordered"], apply: Dt("1. ") },
  { id: "quote", label: "Quote", keywords: ["quote", "blockquote", "cite"], apply: Dt("> ") },
  { id: "code", label: "Code block", keywords: ["code", "fence", "snippet"], apply: (e, t) => Qt(e, t, "```\n\n```", 4) },
  {
    id: "table",
    label: "Table",
    keywords: ["table", "grid"],
    apply: (e, t) => Qt(e, t, `| Column | Column |
| --- | --- |
|  |  |
|  |  |`, 2)
  },
  { id: "divider", label: "Divider", keywords: ["divider", "rule", "hr", "line", "separator"], apply: Hf },
  {
    id: "link",
    label: "Link to note",
    keywords: ["link", "note", "wikilink", "wiki"],
    apply: (e, t) => ({ ...Qt(e, t, "[["), openWikilinkSuggest: !0 })
  },
  {
    id: "date",
    label: "Today's date",
    keywords: ["date", "today", "now"],
    apply: (e, t, n = /* @__PURE__ */ new Date()) => Qt(e, t, Kf(n))
  }
];
function Jf(e) {
  const t = e.trim().toLowerCase();
  if (!t) return [...si];
  const n = (a) => {
    const r = [a.label.toLowerCase(), ...a.label.toLowerCase().split(/\s+/), ...a.keywords];
    return r.some((i) => i.startsWith(t)) ? 0 : r.some((i) => i.includes(t)) ? 1 : 2;
  };
  return si.map((a, r) => ({ item: a, i: r, t: n(a) })).filter((a) => a.t < 2).sort((a, r) => a.t - r.t || a.i - r.i).map((a) => a.item);
}
function Zf(e, t) {
  if (t < 1 || t > e.length) return null;
  const n = e.lastIndexOf(`
`, t - 1) + 1, a = new RegExp("^([ \\t]*)\\/(\\p{L}*)$", "u").exec(e.slice(n, t));
  return a ? { query: a[2], range: { start: n + a[1].length, end: t } } : null;
}
const Gf = 256;
function Xf(e, t) {
  if (t < 2 || t > e.length) return null;
  const n = e.lastIndexOf("[[", t - 2);
  if (n < 0) return null;
  const a = e.slice(n + 2, t);
  return a.length > Gf || /[\][\r\n]/.test(a) ? null : { query: a, range: { start: n, end: t } };
}
function Yf(e, t) {
  if (t < 1 || t > e.length) return null;
  const n = e.lastIndexOf(`
`, t - 1) + 1, a = /(?:^|[\s(])#([\p{L}\p{N}\p{M}_/-]*)$/u.exec(e.slice(n, t));
  if (!a) return null;
  const r = a[1];
  if (r === "") {
    if (e[t] === " " || e[t] === "	") return null;
  } else if (!/^[\p{L}\p{N}]/u.test(r))
    return null;
  return { query: r, range: { start: t - r.length - 1, end: t } };
}
function no(e) {
  const t = e.replace(/\.md$/i, "");
  return t.slice(t.lastIndexOf("/") + 1);
}
function Vf(e, t, n = 20) {
  const a = t.toLowerCase(), r = [];
  return e.forEach((i, o) => {
    let s = -1;
    i.title.toLowerCase().startsWith(a) ? s = 0 : no(i.path).toLowerCase().startsWith(a) ? s = 1 : i.path.toLowerCase().includes(a) && (s = 2), s >= 0 && r.push({ note: i, tier: s, i: o });
  }), r.sort((i, o) => i.tier - o.tier || i.i - o.i), r.slice(0, n).map((i) => i.note);
}
function Qf(e, t, n = 20) {
  const a = e instanceof Map ? [...e.entries()] : Object.entries(e), r = t.toLowerCase(), i = [];
  for (const [o, s] of a) {
    const c = o.toLowerCase(), d = c.startsWith(r) ? 0 : c.includes(r) ? 1 : -1;
    d >= 0 && i.push({ tag: o, count: s, tier: d });
  }
  return i.sort((o, s) => o.tier - s.tier || s.count - o.count || (o.tag < s.tag ? -1 : o.tag > s.tag ? 1 : 0)), i.slice(0, n).map((o) => o.tag);
}
const eg = 256;
function tg(e) {
  return !!e && e.trim() === e && !/[|[\]\r\n]/.test(e) && e.length <= eg;
}
function ng(e, t) {
  const n = e.path.replace(/\.md$/i, ""), a = n.includes("/") ? [n, e.path] : [e.path];
  for (const r of [e.title, no(e.path), ...a])
    if (tg(r) && t(r) === e.path) return r;
  return a[0];
}
function ag(e, t) {
  const n = Xf(e, t);
  if (n) return { kind: "wikilink", ...n };
  const a = Zf(e, t);
  if (a) return { kind: "insert", ...a };
  const r = Yf(e, t);
  return r ? { kind: "tag", ...r } : null;
}
function rg(e, t) {
  let n = 0;
  for (; n < e.length && n < t.length && e[n] === t[n]; ) n++;
  let a = 0;
  for (; a < e.length - n && a < t.length - n && e[e.length - 1 - a] === t[t.length - 1 - a]; ) a++;
  return { start: n, end: e.length - a, insert: t.slice(n, t.length - a) };
}
function ig(e, t, n) {
  const a = e.startsWith("]]", t.end) ? t.end + 2 : t.end;
  return { start: t.start, end: a, insert: `[[${n}]]` };
}
function sg(e, t) {
  return { start: e.start, end: e.end, insert: `#${t}` };
}
const og = { wikilink: "Notes to link", tag: "Tags", insert: "Insert" };
function oi({ notes: e, tagCounts: t, resolve: n, enabled: a }) {
  const i = `${Zt()}-suggest`, o = H(null), [s, c] = N(null), [d, h] = N(0), u = H(null), g = H(!1), m = H(""), f = Fe(() => {
    m.current = "", c(null);
  }, []), k = Fe((E = o.current) => {
    if (!E || !a || g.current || E.readOnly) {
      c(null);
      return;
    }
    const q = E.selectionStart;
    if (q !== E.selectionEnd || E.ownerDocument.activeElement !== E) {
      c(null);
      return;
    }
    const S = ag(E.value, q);
    if (!S) {
      u.current = null, c(null);
      return;
    }
    const $ = u.current;
    if ($ && $.kind === S.kind && $.start === S.range.start) {
      c(null);
      return;
    }
    u.current = null;
    const P = vd(E, S.range.start), D = `${S.kind}:${S.range.start}:${S.query}`;
    D !== m.current && h(0), m.current = D, c({ ...S, anchor: P });
  }, [a]), b = Ke(() => {
    if (!s) return { options: [] };
    if (s.kind === "wikilink") {
      const q = Vf(e, s.query);
      return { notes: q, options: q.map((S) => ({ key: S.path, label: S.title || S.path, detail: S.path })) };
    }
    if (s.kind === "tag") {
      const q = Qf(t, s.query);
      return { tags: q, options: q.map((S) => ({ key: S, label: `#${S}`, detail: String(t.get(S) ?? "") })) };
    }
    const E = Jf(s.query);
    return { inserts: E, options: E.map((q) => ({ key: q.id, label: q.label })) };
  }, [e, s, t]), y = !!s && b.options.length > 0, w = y ? Math.min(d, b.options.length - 1) : -1, x = Fe((E) => {
    var $, P, D;
    const q = o.current;
    if (!q || !s) return;
    const S = q.value;
    if (c(null), s.kind === "wikilink") {
      const F = ($ = b.notes) == null ? void 0 : $[E];
      if (!F) return;
      const _ = ng(F, (A) => {
        var O;
        return ((O = n(A)) == null ? void 0 : O.path) ?? null;
      }), I = ig(S, s.range, _);
      jn(q, I.start, I.end, I.insert);
    } else if (s.kind === "tag") {
      const F = (P = b.tags) == null ? void 0 : P[E];
      if (!F) return;
      const _ = sg(s.range, F);
      jn(q, _.start, _.end, _.insert), u.current = { kind: "tag", start: s.range.start };
    } else {
      const F = (D = b.inserts) == null ? void 0 : D[E];
      if (!F) return;
      const _ = F.apply(S, s.range), I = rg(S, _.text);
      jn(q, I.start, I.end, I.insert, _.caret);
    }
    k(q);
  }, [b, n, s, k]), z = Fe((E) => {
    if (E.nativeEvent.isComposing || !y) return !1;
    const q = b.options.length;
    return E.key === "ArrowDown" || E.key === "ArrowUp" ? (E.preventDefault(), h((w + (E.key === "ArrowDown" ? 1 : q - 1)) % q), !0) : (E.key === "Enter" || E.key === "Tab") && !E.shiftKey && !E.metaKey && !E.ctrlKey && !E.altKey ? (E.preventDefault(), x(w), !0) : E.key === "Escape" ? (E.preventDefault(), E.stopPropagation(), s && (u.current = { kind: s.kind, start: s.range.start }), c(null), !0) : !1;
  }, [w, b.options.length, y, x, s]), C = Fe((E) => {
    o.current = E;
  }, []), v = Fe((E) => k(E.currentTarget), [k]), R = Fe((E) => `${i}-${E}`, [i]), M = y && s ? {
    id: i,
    label: og[s.kind],
    options: b.options,
    active: w,
    anchor: s.anchor,
    optionId: R,
    onPick: x,
    onHover: h
  } : null;
  return {
    ref: C,
    onKeyDown: z,
    popup: M,
    close: f,
    /** Spread on the textarea, after the caller's own handlers are composed with `onKeyDown`. */
    textareaProps: {
      "aria-autocomplete": "list",
      "aria-controls": y ? i : void 0,
      "aria-activedescendant": y ? R(w) : void 0,
      onSelect: v,
      onInput: (E) => {
        E.nativeEvent.isComposing || k(E.currentTarget);
      },
      onScroll: () => {
        s && k();
      },
      onCompositionStart: () => {
        g.current = !0, c(null);
      },
      onCompositionEnd: (E) => {
        g.current = !1, k(E.currentTarget);
      }
    }
  };
}
const lg = 3e3, li = typeof navigator < "u" && /Mac|iPhone|iPad/.test(navigator.platform), Qn = [], ma = 25, cg = 5e4;
function ci(e, t) {
  const n = t.split("/").slice(0, -1), a = n.map((r, i) => `${n.slice(0, i + 1).join("/")}/`);
  return [...e.filter((r) => !a.includes(r)), ...a].slice(-50);
}
function dg(e, t, n) {
  const a = _a(), [r, i] = N(null), [o, s] = N(null), [c, d] = N(null), [h, u] = N(0);
  ne(() => {
    if (!t || !a) return;
    let m = !1, f, k, b;
    const y = async () => {
      try {
        const w = await Oe(An(e));
        if (m) return;
        const x = w.workspaces.filter((v) => v.workspace.companion), z = JSON.stringify(x);
        b !== z && (i(x), b = z);
        const C = x.find((v) => v.workspace.id === n);
        if (!w.available) throw new Error(w.error ?? "The Markdown index is unavailable.");
        if (C) {
          const v = `${C.workspace.id}:${C.index.indexedAt ?? ""}`;
          if (v !== k) {
            const R = await Oe(yo(e, C.workspace.id));
            if (m) return;
            s({ workspaceId: C.workspace.id, notes: R.notes }), k = v;
          }
        } else
          s(null);
        d(null);
      } catch (w) {
        m || d(Ae(w));
      } finally {
        m || (f = setTimeout(y, lg));
      }
    };
    return y(), () => {
      m = !0, clearTimeout(f);
    };
  }, [t, e, h, a, n]);
  const g = r == null ? void 0 : r.find((m) => m.workspace.id === n);
  return {
    current: g,
    failure: c,
    workspaces: r,
    notes: g && (o == null ? void 0 : o.workspaceId) === g.workspace.id ? o.notes : null,
    refresh: () => u((m) => m + 1),
    visible: a
  };
}
function ug({ api: e, active: t, workspaceId: n, request: a, preferences: r, onPreferencesChange: i, onSettings: o, onAskChat: s, onUnsavedChange: c, noteViewReset: d = 0 }) {
  var le;
  const [h, u] = N(null), [g, m] = N(null);
  ne(() => m(null), [r.noteView, d]);
  const [f, k] = N(""), [b, y] = N(null), [w, x] = N(null), [z, C] = N(null), [v, R] = N(null), M = H(null), [E, q] = N(!1), [S, $] = N(""), [P, D] = N(null), [F, _] = N(!1), I = H(!1), { workspaces: A, current: O, notes: K, failure: J, refresh: te, visible: fe } = dg(e, t, n), { edits: he, edit: qe, loaded: De, save: Be } = Wf(e, te), Te = [...he].filter(([, L]) => L.draft || L.saving).map(([L]) => L).join(`
`);
  ne(() => c(new Set(Te ? Te.split(`
`) : [])), [c, Te]);
  const Le = H(null), j = H(null), B = H(null), ge = H(null), be = H(r.noteFolders), me = H(n), _e = H("standard"), Ce = r.noteFolders[String(n)] ?? Ut, { limit: Pe } = Ce, ae = Ke(() => new Set(Ce.pinned), [Ce.pinned]), Xe = Ke(() => new Set(Ce.expanded), [Ce.expanded]), Ne = co(f.trim().toLowerCase()), se = Ke(() => v && K ? K.filter((L) => Tt({ workspaceId: n ?? -1, path: L.path }) !== v) : K, [v, K, n]), ze = Ke(() => cd(se ?? Qn, Ne, b), [se, Ne, b]), ve = Ke(() => dd(K ?? Qn), [K]), Ze = Ke(() => ud(ve), [ve]), Ue = !!Ne || !!b, W = Ke(() => ze.filter((L) => ae.has(L.path)), [ze, ae]), Y = Ke(() => ze.filter((L) => !ae.has(L.path)), [ze, ae]), de = Ke(() => ad(Y.slice(0, Pe)), [Y, Pe]), T = (le = O == null ? void 0 : O.index.writeBlocked) == null ? void 0 : le.message;
  Lt(() => {
    be.current = r.noteFolders, me.current = n, r.noteWidth !== "full" && (_e.current = r.noteWidth);
  }, [r.noteFolders, r.noteWidth, n]);
  const V = Fe((L, X) => {
    const re = be.current[L] ?? Ut, we = X(re);
    be.current = { ...be.current, [L]: we }, i({ noteFolders: { [L]: we } });
  }, [i]), ue = Fe((L, X = !1) => {
    u(X ? Tt(L) : null), C(null), V(L.workspaceId, (re) => ({
      ...re,
      lastNote: L.path,
      expanded: ci(re.expanded, L.path)
    }));
  }, [V]);
  if (ne(() => {
    v && K && !K.some((L) => Tt({ workspaceId: n ?? -1, path: L.path }) === v) && R(null);
  }, [v, K, n]), ne(() => {
    var L, X;
    z && !z.undoing && !z.failure && ((X = ((L = M.current) == null ? void 0 : L.querySelector("button")) ?? M.current) == null || X.focus());
  }, [z == null ? void 0 : z.path, z == null ? void 0 : z.workspaceId]), ne(() => {
    k(""), y(null), q(!1), $(""), D(null), u(null);
  }, [n]), ne(() => {
    !t || !a || a.workspaceId !== n || a === ge.current || (ge.current = a, ue(a), k(""), q(!1));
  }, [t, a, ue, n]), ne(() => {
    var L;
    E && ((L = j.current) == null || L.focus());
  }, [E]), ne(() => {
    if (!t || !O) return;
    const L = (X) => {
      var we, Ge, Qe, st;
      if (X.defaultPrevented || X.isComposing || X.altKey) return;
      const re = X.target instanceof Element ? X.target : null;
      if (!(re && re !== document.body && !((Ge = (we = Le.current) == null ? void 0 : we.closest(".qz-app")) != null && Ge.contains(re)))) {
        if (X.key === "/" && !X.metaKey && !X.ctrlKey) {
          if (re != null && re.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
          X.preventDefault(), (Qe = B.current) == null || Qe.focus();
        }
        !X.shiftKey && X.key.toLowerCase() === "n" && (X.metaKey || X.ctrlKey) && !F && !T && (X.preventDefault(), q(!0), D(null), (st = j.current) == null || st.focus());
      }
    };
    return document.addEventListener("keydown", L), () => document.removeEventListener("keydown", L);
  }, [t, F, O, T]), !A) return J ? /* @__PURE__ */ l(xe, { failure: J }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
  if (!O) return /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(xe, { failure: J }),
    /* @__PURE__ */ l(ui, {}),
    /* @__PURE__ */ l(Sn, { onSettings: o, children: "Connect a folder of Markdown files to browse and edit your notes." })
  ] });
  const pe = O.workspace.id, Q = Ce.lastNote ? { workspaceId: pe, path: Ce.lastNote } : null, oe = Q ? Tt(Q) : "", Ee = (L) => ue({ workspaceId: pe, path: L }), $e = r.folderAppearance[pe], Je = $e && xt($e.color), ie = ka(O.index), Nt = (L) => V(pe, (X) => ({
    ...X,
    expanded: X.expanded.includes(L) ? X.expanded.filter((re) => re !== L) : ci(X.expanded, L)
  })), je = (L) => V(pe, (X) => ({
    ...X,
    pinned: X.pinned.includes(L) ? X.pinned.filter((re) => re !== L) : [...X.pinned, L].slice(0, ma)
  })), bt = () => V(pe, (L) => ({
    ...L,
    limit: Math.min(cg, L.limit + Ut.limit)
  })), Et = (L, X, re) => {
    const we = { workspaceId: pe, path: X.path };
    x({ key: Tt(we), message: md(X, re) }), V(pe, (Ge) => ({ ...Ge, pinned: Ge.pinned.map((Qe) => Qe === L ? X.path : Qe) })), ue(we), te();
  }, vt = async () => {
    if (!(z != null && z.hash) || z.undoing) return;
    const L = z, X = z.hash;
    C({ ...L, undoing: !0, failure: void 0 });
    try {
      await Oe(qa(e, L.workspaceId, L.path, X, null)), C(null), R(null);
      const re = { workspaceId: L.workspaceId, path: L.path };
      x({ key: Tt(re), message: "Note restored." }), me.current === L.workspaceId && ue(re), te();
    } catch (re) {
      C({ ...L, undoing: !1, failure: Ae(re) });
    }
  }, U = async () => {
    const L = S.trim(), X = L && (/\.md$/i.test(L) ? `${L.slice(0, -3)}.md` : `${L.replace(/\.+$/, "")}.md`);
    if (!(!X || I.current || T)) {
      I.current = !0, _(!0), D(null);
      try {
        const re = await Oe(xo(e, pe, X));
        me.current === pe && ($(""), q(!1), R(null), (be.current[pe] ?? Ut).lastNote === Ce.lastNote && ue({ workspaceId: pe, path: re.path }, !0)), te();
      } catch (re) {
        me.current === pe && D(Ae(re));
      } finally {
        I.current = !1, _(!1);
      }
    }
  };
  return /* @__PURE__ */ p("section", { ref: Le, className: "qz-stack qz-notes-view", "aria-label": "Notes", children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ l(ui, {}),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l($i, { workspace: O.workspace, variant: "quiet", onAsk: () => s(O.workspace, (Q == null ? void 0 : Q.path) ?? null) }),
        /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": E,
            "aria-keyshortcuts": "Meta+N Control+N",
            title: "New note (Cmd/Ctrl+N)",
            onClick: () => {
              q((L) => !L), D(null);
            },
            disabled: F || !!T,
            children: [
              /* @__PURE__ */ l(ee, { name: "plus" }),
              "New note"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ l(xe, { failure: J }),
    ie && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: ie }),
    (z == null ? void 0 : z.workspaceId) === pe && /* @__PURE__ */ p("div", { ref: M, className: "qz-notice qz-note-deleted", role: "status", tabIndex: -1, children: [
      /* @__PURE__ */ p("span", { children: [
        "Deleted ",
        /* @__PURE__ */ l("code", { className: "qz-mono", children: z.path }),
        ".",
        !z.hash && " It can’t be brought back from Quartizo."
      ] }),
      z.hash && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: z.undoing, onClick: () => void vt(), children: "Undo" }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss",
          onClick: () => C(null),
          children: /* @__PURE__ */ l(ee, { name: "close" })
        }
      ),
      /* @__PURE__ */ l(xe, { failure: z.failure ?? null })
    ] }),
    E && /* @__PURE__ */ p("form", { className: "qz-note-create qz-panel-surface", onSubmit: (L) => {
      L.preventDefault(), U();
    }, children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Note path",
        /* @__PURE__ */ l(
          "input",
          {
            ref: j,
            className: "qz-input",
            value: S,
            placeholder: "folder/note-name",
            "aria-describedby": "qz-note-path-hint",
            disabled: F,
            onChange: (L) => $(L.target.value),
            required: !0
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !S.trim() || F || !!T, children: "Create note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: F, onClick: () => q(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l("p", { id: "qz-note-path-hint", className: "qz-muted qz-note-message", children: "Folders are created as needed, and .md is added if you leave it off." }),
      /* @__PURE__ */ l(xe, { failure: P })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-notes-layout", "data-note-open": Q ? "" : void 0, children: [
      Q && /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button qz-notes-back",
          "data-variant": "quiet",
          onClick: () => V(pe, (L) => ({ ...L, lastNote: null })),
          children: [
            /* @__PURE__ */ l(ee, { name: "back" }),
            "All notes"
          ]
        }
      ),
      /* @__PURE__ */ p("aside", { className: "qz-note-browser qz-panel-surface", "aria-label": "Notes browser", children: [
        /* @__PURE__ */ p("h3", { className: "qz-note-browser-heading", children: [
          Je && /* @__PURE__ */ l("span", { className: "qz-folder-dot", "aria-hidden": "true", style: { backgroundColor: Je } }),
          /* @__PURE__ */ l("span", { className: "qz-note-browser-icon", "aria-hidden": "true", style: { color: Je }, children: ($e == null ? void 0 : $e.emoji) || /* @__PURE__ */ l(ee, { name: "folder" }) }),
          O.workspace.name
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Search notes",
          /* @__PURE__ */ l(
            "input",
            {
              ref: B,
              type: "search",
              className: "qz-input",
              value: f,
              placeholder: "Title or path (press / to focus)",
              "aria-keyshortcuts": "/",
              onChange: (L) => k(L.target.value)
            }
          )
        ] }),
        (Ze.length > 0 || b) && /* @__PURE__ */ p("div", { className: "qz-note-tag-filter", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Filter by tag",
            /* @__PURE__ */ p("select", { className: "qz-input", value: b ?? "", onChange: (L) => y(L.target.value || null), children: [
              /* @__PURE__ */ l("option", { value: "", children: "All tags" }),
              b && !ve.has(b) && /* @__PURE__ */ p("option", { value: b, children: [
                "#",
                b,
                " (0)"
              ] }),
              Ze.map((L) => /* @__PURE__ */ p("option", { value: L, children: [
                "#",
                L,
                " (",
                ve.get(L),
                ")"
              ] }, L))
            ] })
          ] }),
          b && /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button qz-icon-button",
              "data-variant": "quiet",
              "aria-label": `Clear tag filter #${b}`,
              title: "Clear tag filter",
              onClick: () => y(null),
              children: /* @__PURE__ */ l(ee, { name: "close" })
            }
          )
        ] }),
        K === null && !J && /* @__PURE__ */ l("p", { role: "status", className: "qz-muted qz-loading", children: "Loading notes…" }),
        K !== null && ze.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: Ue ? "No notes match your search." : O.index.state === "scanning" ? "Indexing notes…" : "No notes in this folder yet." }),
        W.length > 0 && /* @__PURE__ */ p("section", { className: "qz-note-pins", "aria-labelledby": "qz-pinned-notes", children: [
          /* @__PURE__ */ l("h4", { id: "qz-pinned-notes", children: "Pinned notes" }),
          /* @__PURE__ */ l("ul", { className: "qz-note-tree", children: W.map((L) => /* @__PURE__ */ l(ao, { note: L, icon: "pin", selected: Q == null ? void 0 : Q.path, onOpen: Ee }, L.path)) })
        ] }),
        Y.length > 0 && /* @__PURE__ */ l(
          ro,
          {
            branch: de,
            prefix: "",
            selected: Q == null ? void 0 : Q.path,
            searching: Ue,
            expanded: Xe,
            onOpen: Ee,
            onToggle: Nt
          },
          Ue ? "search" : "browse"
        ),
        Y.length > Pe && /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            onClick: bt,
            children: [
              "Show more notes (",
              Math.min(Pe, Y.length),
              " of ",
              Y.length,
              " shown)"
            ]
          }
        )
      ] }),
      Q ? /* @__PURE__ */ l(
        gg,
        {
          api: e,
          active: t,
          location: Q,
          edits: he.get(oe),
          onDraft: (L, X) => qe(oe, L, X),
          onLoaded: (L) => De(oe, L),
          onSave: () => {
            T || Be(Q);
          },
          writeBlocked: !!T,
          notes: K ?? Qn,
          tagCounts: ve,
          columns: O.workspace.columns,
          onOpen: Ee,
          onTag: (L) => y(L),
          onWritten: te,
          initialNotice: (w == null ? void 0 : w.key) === oe ? w.message : void 0,
          onMoved: (L, X) => Et(Q.path, L, X),
          historyOn: O.workspace.keepHistory !== !1,
          onDeleted: (L) => {
            L && (C({ workspaceId: pe, path: Q.path, hash: L.hash }), R(oe)), u(null), x(null), V(pe, (X) => ({ ...X, lastNote: null, pinned: X.pinned.filter((re) => re !== Q.path) })), te();
          },
          loadBacklinks: t && fe,
          indexRevision: O.index.indexedAt,
          view: h === oe ? "raw" : g ?? r.noteView,
          focusEditor: h === oe,
          width: r.noteWidth,
          pinned: ae.has(Q.path),
          pinLimitReached: Ce.pinned.length >= ma,
          onPin: () => je(Q.path),
          onViewChange: (L) => {
            u(null), m(L);
          },
          onWidthChange: () => i({ noteWidth: r.noteWidth === "full" ? _e.current : "full" })
        },
        oe
      ) : /* @__PURE__ */ p("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ee, { name: "note" }) }),
        /* @__PURE__ */ l("h3", { children: "Open a note" }),
        /* @__PURE__ */ l("p", { children: "Choose one from the folder tree or create a new note." })
      ] })
    ] })
  ] });
}
const di = 1 << 20;
function hg(e) {
  return e.length > di / 4 && new TextEncoder().encode(e).length > di;
}
function ui() {
  return /* @__PURE__ */ p("div", { children: [
    /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Notes" }),
    /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Browse, search and edit the Markdown notes in a folder." })
  ] });
}
function ao({ note: e, icon: t = "note", selected: n, onOpen: a }) {
  return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p(
    "button",
    {
      type: "button",
      "aria-current": e.path === n ? "true" : void 0,
      title: e.path,
      onClick: () => a(e.path),
      children: [
        /* @__PURE__ */ l(ee, { name: t }),
        e.title
      ]
    }
  ) });
}
function ro({ branch: e, prefix: t, selected: n, searching: a, expanded: r, onOpen: i, onToggle: o }) {
  return /* @__PURE__ */ p("ul", { className: "qz-note-tree", children: [
    [...e.folders].map(([s, c]) => {
      const d = `${t}${s}/`;
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p("details", { open: a || r.has(d), children: [
        /* @__PURE__ */ p("summary", { title: s, onClick: (h) => {
          a || (h.preventDefault(), o(d));
        }, children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", children: /* @__PURE__ */ l(ee, { name: "down" }) }),
          /* @__PURE__ */ l(ee, { name: "folder" }),
          /* @__PURE__ */ l("span", { className: "qz-note-tree-name", children: s })
        ] }),
        /* @__PURE__ */ l(
          ro,
          {
            branch: c,
            prefix: d,
            selected: n,
            searching: a,
            expanded: r,
            onOpen: i,
            onToggle: o
          }
        )
      ] }) }, d);
    }),
    e.notes.map((s) => /* @__PURE__ */ l(ao, { note: s, selected: n, onOpen: i }, s.path))
  ] });
}
function pg(e) {
  for (let t = e.parentElement; t; t = t.parentElement) {
    const { overflowY: n } = getComputedStyle(t);
    if ((n === "auto" || n === "scroll") && t.scrollHeight > t.clientHeight) return t;
  }
  return null;
}
function fg(e) {
  if (!e) return 0;
  const t = pg(e), n = t ? t.getBoundingClientRect().top : 0;
  if (e.getBoundingClientRect().top >= n) return 0;
  for (const a of e.querySelectorAll("[data-block-start]"))
    if (a.getBoundingClientRect().bottom > n + 1) return Number(a.dataset.blockStart) || 0;
  return 0;
}
function gg({ api: e, active: t, location: n, edits: a, onDraft: r, onLoaded: i, onSave: o, writeBlocked: s, notes: c, tagCounts: d, columns: h, onOpen: u, onTag: g, onMoved: m, onDeleted: f, historyOn: k, onWritten: b, initialNotice: y, loadBacklinks: w, indexRevision: x, view: z, focusEditor: C, width: v, pinned: R, pinLimitReached: M, onPin: E, onViewChange: q, onWidthChange: S }) {
  const { workspaceId: $, path: P } = n, { draft: D, saved: F, saving: _ } = a ?? {}, [I, A] = N(null), O = z === "rendered", [K, J] = N(y ?? ""), [te, fe] = N(null), [he, qe] = N(!1), [De, Be] = N(!1), [Te, Le] = N(!1), [j, B] = N(null), [ge, be] = N(null), [me, _e] = N(null), [Ce, Pe] = N(!1), [ae, Xe] = N(!1), [Ne, se] = N(!1), [ze, ve] = N(!1), [Ze, Ue] = N(null), [W, Y] = N(null), [de, T] = N(!1), V = H(!1), ue = H(null), pe = H(null), Q = H(null), oe = H(null), Ee = H(null), $e = H(null), Je = !!D, ie = D ?? F ?? I, Nt = ie == null ? void 0 : ie.text, je = he || De || s || (ie == null ? void 0 : ie.lineEnding) === "mixed", bt = s ? "Quartizo can’t write to this folder right now." : (ie == null ? void 0 : ie.lineEnding) === "mixed" ? "This note has mixed line endings and opens read-only." : he || De ? "Loading the note…" : null, Et = me && Nt !== void 0 ? od(me, Nt) : "", vt = (me == null ? void 0 : me.original) ?? Nt, U = !je && !me, le = Ke(() => kf(c), [c]), L = Ke(
    () => O && vt !== void 0 ? xf(vt, le, { editable: !je }) : [],
    [O, vt, le, je]
  ), X = oi({ notes: c, tagCounts: d, resolve: le, enabled: !je }), re = oi({ notes: c, tagCounts: d, resolve: le, enabled: !je }), we = `qz-note-column qz-note-column-${v}`, Ge = `Up to ${ma} notes can be pinned per folder. Unpin one first.`;
  Lt(() => {
    var ke;
    const Z = Ee.current;
    if (!Z) return;
    Ee.current = null;
    const ce = ((ke = Q.current) == null ? void 0 : ke.querySelector(Z)) ?? Q.current;
    ce == null || ce.focus({ preventScroll: !0 });
  }, [L]), Lt(() => {
    var ce, ke;
    const Z = $e.current;
    if (!(!Z || !ie)) {
      if (Z.target === "raw" && !O && oe.current)
        $e.current = null, kd(oe.current, Z.line);
      else if (Z.target === "rendered" && O && Q.current && L.length) {
        $e.current = null;
        const nt = L[hd(L, Z.line)];
        (nt == null ? void 0 : nt.start) !== void 0 && ((ke = (ce = Q.current.querySelector(`[data-block-start="${nt.start}"]`)) == null ? void 0 : ce.scrollIntoView) == null || ke.call(ce, { block: "start" }));
      }
    }
  }, [L, ie, O]), ne(() => {
    const Z = t && !V.current;
    if (V.current = t, !t || Je || _) return;
    if (F && !Z && I) {
      A(F), i(F);
      return;
    }
    let ce = !1;
    return qe(!0), fe(null), Oe(aa(e, $, P)).then((ke) => {
      ce || (A(ua(ke)), i(F), (ie == null ? void 0 : ie.source.hash) !== ke.hash && _e(null));
    }).catch((ke) => {
      ce || fe(Ae(ke));
    }).finally(() => {
      ce || qe(!1);
    }), () => {
      ce = !0, qe(!1);
    };
  }, [t, e, Je, P, _, $]), ne(() => {
    if (!w || x == null) return;
    let Z = !1;
    return Oe(wo(e, $, P)).then((ce) => {
      Z || (B(ce), be(null));
    }).catch((ce) => {
      Z || (B(null), be(Ae(ce)));
    }), () => {
      Z = !0;
    };
  }, [e, x, w, P, $]);
  const Qe = async (Z = !1, ce = "Note reloaded.") => {
    if (!(he || _ || De)) {
      if (D && !Z) {
        Le(!0);
        return;
      }
      Le(!1), Be(!0), fe(null), J("");
      try {
        A(ua(await Oe(aa(e, $, P)))), r(null, D ?? null), i(F), _e(null), T(!1), J(ce);
      } catch (ke) {
        fe(Ae(ke));
      } finally {
        Be(!1);
      }
    }
  }, st = (Z) => {
    !ie || je || Z === ie.text || (J(""), r({ ...ie, text: Z }));
  }, Gt = (Z, ce) => {
    if (je || me || !ie) return;
    const ke = sd(ie.text, Z, ce);
    ke && _e(ke);
  }, tt = (Z, ce = !0) => {
    me && (Z ? st(me.original) : je || o(), ce && (Ee.current = `[data-edit-start="${me.start}"]`), _e(null));
  }, Xt = (Z) => {
    if (Z !== z) {
      const ce = O ? fg(Q.current) : oe.current ? zd(oe.current) : 0;
      $e.current = ce > 0 ? { line: ce, target: Z } : null;
    }
    me ? tt(!1, !1) : je || o(), Z === "rendered" && Y(null), q(Z);
  }, We = () => {
    if (!ie) return;
    const Z = oe.current, ce = Z && !O ? Z.value.slice(Z.selectionStart, Z.selectionEnd) : "";
    O && Xt("raw"), Y((ke) => ({ token: ((ke == null ? void 0 : ke.token) ?? 0) + 1, initial: ke ? ke.initial : ce.includes(`
`) ? "" : ce }));
  }, Me = (Z) => {
    b(), Z ? (Pe(!1), Y(null), f()) : Qe(!0, "Version restored.");
  }, ot = async () => {
    if (!ie || ze) return;
    const Z = ie.source.hash;
    ve(!0), Ue(null);
    try {
      const ce = await Oe($o(e, $, P, Z));
      se(!1), Pe(!1), Y(null), b(), f({ hash: ce.restorable ? Z : null });
    } catch (ce) {
      const ke = Ae(ce);
      ke.code === "conflict" ? (se(!1), T(!0)) : Ue(ke);
    } finally {
      ve(!1);
    }
  }, Bt = D ? "Save or discard your changes first" : bt;
  return /* @__PURE__ */ p("section", { className: "qz-note-editor qz-panel-surface", "aria-label": "Note editor", onKeyDown: (Z) => {
    if (!(Z.defaultPrevented || Z.nativeEvent.isComposing || Z.altKey || Z.shiftKey) && (Z.metaKey || Z.ctrlKey) && Z.key.toLowerCase() === "f") {
      if (Z.target instanceof Element && Z.target.closest("dialog,[role=dialog],[role=alertdialog],.qz-note-history")) return;
      Z.preventDefault(), We();
    }
  }, children: [
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-note-toolbar", children: [
      /* @__PURE__ */ p("div", { className: "qz-note-toolbar-file", children: [
        /* @__PURE__ */ l("code", { className: "qz-mono qz-path", title: P, children: P }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-note-pin-button",
            "data-variant": "quiet",
            "aria-label": "Pin note",
            "aria-pressed": R,
            "aria-disabled": !R && M ? !0 : void 0,
            "aria-describedby": !R && M ? "qz-pin-limit" : void 0,
            title: R ? "Unpin note" : M ? Ge : "Pin note",
            onClick: () => {
              (R || !M) && E();
            },
            children: /* @__PURE__ */ l(ee, { name: "pin" })
          }
        ),
        !R && M && /* @__PURE__ */ l("span", { id: "qz-pin-limit", className: "qz-muted qz-note-message", role: "status", children: Ge }),
        /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message qz-note-save-status", role: "status", children: _ ? "Saving note…" : D ? "Unsaved changes" : K || (a != null && a.didSave ? "Note saved." : "") })
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", role: "group", "aria-label": "Reading options", children: [
        /* @__PURE__ */ l(
          uo,
          {
            segments: [{ key: "rendered", label: "Rendered" }, { key: "raw", label: "Raw" }],
            value: z,
            onChange: (Z) => Xt(Z),
            ariaLabel: "Note view",
            collapse: !1
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-pressed": v === "full",
            title: v === "full" ? "Full width is on. Click to return to reading width" : "Use the full width of the page",
            onClick: S,
            children: "Full width"
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", role: "group", "aria-label": "Note actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": "Find in note",
            "aria-keyshortcuts": "Meta+F Control+F",
            title: `Find in note (${li ? "⌘" : "Ctrl"}+F)`,
            disabled: !ie,
            onClick: We,
            children: /* @__PURE__ */ l(ee, { name: "search" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            ref: pe,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": Ce,
            disabled: !ie,
            onClick: () => Pe((Z) => !Z),
            children: "History"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-disabled": Bt ? !0 : void 0,
            title: Bt ?? "Rename or move this note",
            disabled: !ie,
            onClick: () => {
              Bt || Xe(!0);
            },
            children: "Rename or move…"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-disabled": Bt ? !0 : void 0,
            title: Bt ?? "Delete this note",
            disabled: !ie,
            onClick: () => {
              Bt || (Ue(null), se(!0));
            },
            children: "Delete…"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            ref: ue,
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": "Reload from disk",
            title: "Reload from disk",
            disabled: he || _ || De,
            onMouseDown: (Z) => Z.preventDefault(),
            onClick: () => void Qe(),
            children: /* @__PURE__ */ l(ee, { name: "refresh" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: !D || D.conflict || je,
            onClick: () => {
              me ? tt(!1) : o();
            },
            children: "Save note"
          }
        )
      ] })
    ] }),
    Te && D && /* @__PURE__ */ p(it, { label: "Replace unsaved draft", onCancel: () => Le(!1), children: [
      /* @__PURE__ */ l("p", { children: "Replace your unsaved draft with the version on disk?" }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void Qe(!0), children: "Replace draft" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => Le(!1), children: "Keep draft" })
      ] })
    ] }),
    Ne && ie && /* @__PURE__ */ p(it, { label: "Delete note", onCancel: () => se(!1), children: [
      /* @__PURE__ */ p("p", { children: [
        "Delete ",
        /* @__PURE__ */ l("code", { className: "qz-mono", children: P }),
        "? ",
        k ? hg(ie.text) ? "This note is too large for note history (over 1 MiB), so this can’t be undone." : "You can undo it right after." : "Note history is off for this folder, so this can’t be undone."
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", disabled: ze, onClick: () => void ot(), children: "Delete note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: ze, onClick: () => se(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l(xe, { failure: Ze })
    ] }),
    ae && ie && /* @__PURE__ */ l(
      Nf,
      {
        api: e,
        workspaceId: $,
        path: P,
        hash: ie.source.hash,
        onClose: () => Xe(!1),
        onMoved: (Z, ce) => {
          Xe(!1), m(Z, ce);
        }
      }
    ),
    /* @__PURE__ */ l(xe, { failure: te ?? (a == null ? void 0 : a.failure) ?? null }),
    he && !ie && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading note…" }),
    (D == null ? void 0 : D.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Your draft is still here. Copy or review your changes before reloading from disk." }),
    de && !(D != null && D.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Reload from disk, then try again." }),
    (ie == null ? void 0 : ie.lineEnding) === "mixed" && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: "This note has mixed line endings and opens read-only to preserve them." }),
    /* @__PURE__ */ p("div", { className: "qz-note-split", "data-side": Ce && ie ? "" : void 0, children: [
      /* @__PURE__ */ p("div", { className: "qz-note-main", children: [
        ie && O && /* @__PURE__ */ l("div", { className: we, children: /* @__PURE__ */ l(
          Of,
          {
            api: e,
            workspaceId: $,
            path: P,
            hash: ie.source.hash,
            locked: Je || !!me,
            writeProblem: bt,
            columns: h,
            onConflict: () => T(!0),
            onWritten: () => {
              b(), Qe(!0, "Properties saved.");
            }
          }
        ) }),
        ie && (O ? /* @__PURE__ */ p(
          "div",
          {
            ref: Q,
            className: `qz-notes-rendered qz-note-headings ${we}`,
            "aria-label": "Markdown preview",
            tabIndex: -1,
            onClick: (Z) => {
              if (!(Z.target instanceof Element)) return;
              const ce = Z.target.closest("button.qz-tag[data-tag]");
              if (ce != null && ce.dataset.tag) {
                g(ce.dataset.tag);
                return;
              }
              const ke = Z.target.closest("button.qz-wikilink[data-note-path]"), nt = ke == null ? void 0 : ke.dataset.notePath;
              nt && c.some((Re) => Re.path === nt) && u(nt);
              const Rt = Z.target.closest("input.qz-note-task-checkbox[data-note-task-line]");
              if (Rt && !je) {
                let Re = Number(Rt.dataset.noteTaskLine);
                me && Re >= me.end && (Re += Et.split(`
`).length - (me.end - me.start));
                const lt = rd(ie.text, Re, Rt.checked);
                lt !== ie.text && (Ee.current = `input[data-note-task-line="${Re}"]`, _e(null), st(lt), o());
              }
            },
            children: [
              !L.length && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No content yet." }),
              L.map(({ html: Z, start: ce, end: ke }, nt) => {
                if (me && ce === me.start)
                  return /* @__PURE__ */ p("div", { className: "qz-note-block-editor", "data-block-start": ce, onBlur: (Re) => {
                    const lt = Re.relatedTarget;
                    lt === ue.current || Ga(lt) || lt instanceof Node && Re.currentTarget.contains(lt) || (re.close(), tt(!1, !1));
                  }, children: [
                    /* @__PURE__ */ l(
                      "textarea",
                      {
                        ref: re.ref,
                        "aria-label": "Block Markdown",
                        className: "qz-input qz-note-block-text",
                        autoFocus: !0,
                        spellCheck: !1,
                        rows: Math.max(2, (ke ?? ce + 1) - ce),
                        readOnly: je,
                        value: Et,
                        ...re.textareaProps,
                        onChange: (Re) => st(ld(me, Re.target.value)),
                        onKeyDown: (Re) => {
                          re.onKeyDown(Re) || Re.nativeEvent.isComposing || (Re.key === "Escape" || Re.key === "Enter" && (Re.metaKey || Re.ctrlKey)) && (Re.preventDefault(), Re.stopPropagation(), tt(Re.key === "Escape"));
                        }
                      }
                    ),
                    re.popup && /* @__PURE__ */ l(ri, { ...re.popup }),
                    /* @__PURE__ */ p("div", { className: "qz-actions", children: [
                      /* @__PURE__ */ p("span", { className: "qz-muted qz-note-message qz-block-hint", children: [
                        "Esc to cancel · ",
                        li ? "⌘" : "Ctrl",
                        "+Enter for Done"
                      ] }),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          onMouseDown: (Re) => Re.preventDefault(),
                          onClick: () => tt(!1),
                          children: "Done"
                        }
                      ),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          "data-variant": "quiet",
                          onMouseDown: (Re) => Re.preventDefault(),
                          onClick: () => tt(!0),
                          children: "Cancel"
                        }
                      )
                    ] })
                  ] }, nt);
                const Rt = U && ce !== void 0 && ke !== void 0;
                return /* @__PURE__ */ p("div", { className: "qz-note-block", "data-block-start": ce, children: [
                  /* @__PURE__ */ l(
                    "div",
                    {
                      className: Rt ? "qz-note-block-content" : void 0,
                      onClick: Rt ? (Re) => {
                        var lt;
                        Re.target instanceof Element && !Re.target.closest("a, button, input, summary") && !((lt = window.getSelection()) != null && lt.toString()) && Gt(ce, ke);
                      } : void 0,
                      dangerouslySetInnerHTML: { __html: Z }
                    }
                  ),
                  Rt && /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button qz-note-edit-block",
                      "data-edit-start": ce,
                      "aria-label": `Edit block at line ${ce + 1}`,
                      title: "Edit block",
                      onClick: () => Gt(ce, ke),
                      children: /* @__PURE__ */ l(ee, { name: "edit" })
                    }
                  )
                ] }, nt);
              })
            ]
          }
        ) : /* @__PURE__ */ p(ye, { children: [
          W && /* @__PURE__ */ l("div", { className: we, children: /* @__PURE__ */ l(
            wd,
            {
              text: ie.text,
              textarea: oe,
              canReplace: !je,
              initialQuery: W.initial,
              focusToken: W.token,
              onReplace: st,
              onClose: () => Y(null)
            }
          ) }),
          /* @__PURE__ */ p("label", { className: `qz-field qz-note-source ${we}`, children: [
            "Note Markdown",
            /* @__PURE__ */ l(
              "textarea",
              {
                ref: (Z) => {
                  oe.current = Z, X.ref(Z);
                },
                autoFocus: C,
                className: "qz-input qz-note-text",
                spellCheck: !1,
                value: ie.text,
                readOnly: je,
                ...X.textareaProps,
                onChange: (Z) => st(Z.target.value),
                onKeyDown: (Z) => {
                  X.onKeyDown(Z);
                },
                onBlur: (Z) => {
                  X.close(), !je && Z.relatedTarget !== ue.current && !Ga(Z.relatedTarget) && !(Z.relatedTarget instanceof Element && Z.relatedTarget.closest(".qz-find-bar")) && o();
                }
              }
            )
          ] }),
          X.popup && /* @__PURE__ */ l(ri, { ...X.popup })
        ] })),
        ie && (ge || !!(j != null && j.notes.length)) && /* @__PURE__ */ p("section", { className: "qz-note-backlinks", "aria-label": "Backlinks", children: [
          /* @__PURE__ */ l("h3", { children: "Backlinks" }),
          /* @__PURE__ */ l(xe, { failure: ge }),
          j && /* @__PURE__ */ l("ul", { children: j.notes.map((Z) => /* @__PURE__ */ l("li", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-wikilink", title: Z.path, onClick: () => u(Z.path), children: Z.title }) }, Z.path)) }),
          (j == null ? void 0 : j.truncated) && /* @__PURE__ */ p("p", { className: "qz-muted", children: [
            "Only the first ",
            j.notes.length,
            " backlinks are shown."
          ] })
        ] })
      ] }),
      Ce && ie && /* @__PURE__ */ l(
        Nd,
        {
          api: e,
          workspaceId: $,
          path: P,
          currentContent: Xi(ie),
          currentHash: ie.source.hash,
          hasDraft: Je,
          writeProblem: bt,
          onRestored: Me,
          onConflict: () => T(!0),
          onClose: () => {
            var Z;
            Pe(!1), (Z = pe.current) == null || Z.focus();
          }
        }
      )
    ] })
  ] });
}
function mg(e, t) {
  const n = t[0].id, a = t.map((r) => `- ${r.id} (${JSON.stringify(r.label)})`).join(`
`);
  return `Work with Quartizo notes by editing Markdown files in the connected folder ${JSON.stringify(e)}.

- Keep note operations within this exact folder. If you delegate, pass the absolute path to the worker and have it verify that its changes land in that folder.
- Find and read the current note before updating it. Use a new, unused .md path inside the folder for new notes. Use UTF-8 with LF line endings for new files. Preserve existing line endings, unrelated text, and YAML properties when editing. Re-read before saving if the file may have changed, and stop if the edit conflicts with another writer.
- A regular note can start with a # Title heading and needs no ticket metadata. Create a ticket only when asked for a board card. Put its YAML frontmatter at the very start of the file. Generate a fresh UUID for each new ticket and preserve existing ticket IDs.

Use these ticket status IDs, listed in board order.
${a}

Use this template for a new ticket. Replace the example UUID and calculate the order before saving.

\`\`\`markdown
---
id: "8423e295-12ce-4b61-a281-d719c1fa86f6"
type: ticket
status: "${n}"
order: "7fffffffffffffffffffffffffffffff"
---

# Ticket title

- [ ] An actionable TODO
\`\`\`

- Use the first status unless the user specifies a column. Append a new or moved card by inspecting the destination column's current ticket notes. With exact integer arithmetic, take the floor of (largest order + 0xffffffffffffffffffffffffffffffff) / 2, using 0 as the largest order for an empty column. Write the result as a quoted, zero-padded, 32-character lowercase hex string. If the midpoint equals the largest order or the column has invalid metadata, stop and report that it needs repair or rebalancing in Quartizo. Preserve status and order on ordinary note edits.
- Add TODOs to the relevant note as \`- [ ] text\` lines outside tables and code fences. Use lowercase \`- [x] text\` for completed items. To complete or reopen an existing TODO, change only that item's checkbox marker. Keep checklist completion independent of ticket status. If an existing note uses CRLF, explain that its TODOs need LF and ask before converting the note.
- Verify the resulting Markdown and report the note paths you changed. Quartizo picks up edits from the connected folder.`;
}
function bg(e) {
  const t = !e.companion;
  return {
    checked: e.keepHistory !== !1,
    disabled: t,
    reason: t ? "Note history only applies to folders included in Tasks, Notes, and TODOs." : null
  };
}
const vg = [
  ["Indigo", "#6757c7"],
  ["Blue", "#19589f"],
  ["Teal", "#147864"],
  ["Rose", "#ad3563"]
];
function zg(e, t) {
  const n = document.createElement("canvas");
  n.width = n.height = 1;
  const a = n.getContext("2d", { willReadFrequently: !0 });
  if (!a) return null;
  a.fillStyle = t, a.fillRect(0, 0, 1, 1);
  const [r, i, o] = a.getImageData(0, 0, 1, 1).data;
  a.fillStyle = e, a.fillRect(0, 0, 1, 1);
  const [s, c, d] = a.getImageData(0, 0, 1, 1).data, h = ca(r, i, o), u = ca(s, c, d);
  return (Math.max(h, u) + 0.05) / (Math.min(h, u) + 0.05);
}
function pn({ label: e, value: t, onChange: n, disabled: a, allowAccent: r = !0, checkContrast: i = !1 }) {
  const o = Zt(), s = t !== "theme" && t !== "accent", [c, d] = N(s ? t : ""), [h, u] = N(null), g = H(null);
  ne(() => d(s ? t : ""), [t, s]), ne(() => {
    const k = g.current;
    if (!k || t === "theme" || a) return;
    const b = () => {
      const x = getComputedStyle(k);
      u(zg(x.color, x.backgroundColor));
    };
    b();
    const y = new MutationObserver(b);
    for (let x = k.parentElement; x; x = x.parentElement)
      y.observe(x, { attributes: !0, attributeFilter: ["class", "style", "data-theme", "data-color-scheme"] });
    const w = matchMedia("(prefers-color-scheme: dark)");
    return w.addEventListener("change", b), () => {
      y.disconnect(), w.removeEventListener("change", b);
    };
  }, [a, t]);
  const m = s && !/^#?[0-9a-f]{6}$/i.test(c), f = i && t !== "theme" && !a && h !== null && h < 4.5;
  return /* @__PURE__ */ p("div", { className: "qz-settings-color-field", children: [
    /* @__PURE__ */ p("div", { className: "qz-settings-color-mode", children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        e,
        /* @__PURE__ */ p(
          "select",
          {
            className: "qz-input",
            value: s ? "custom" : t,
            disabled: a,
            "aria-describedby": f ? `${o}-contrast` : void 0,
            onChange: (k) => n(k.currentTarget.value === "custom" ? Bn : Ct(k.currentTarget.value)),
            children: [
              /* @__PURE__ */ l("option", { value: "theme", children: "Theme default" }),
              r && /* @__PURE__ */ l("option", { value: "accent", children: "Theme accent" }),
              /* @__PURE__ */ l("option", { value: "custom", children: "Custom color" })
            ]
          }
        )
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          className: "qz-button",
          "data-variant": "quiet",
          type: "button",
          disabled: a || t === "theme",
          "aria-label": `Reset ${e.toLowerCase()}`,
          onClick: () => n("theme"),
          children: "Reset"
        }
      )
    ] }),
    s && /* @__PURE__ */ p(ye, { children: [
      /* @__PURE__ */ p("div", { className: "qz-settings-color-mode", children: [
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Hex color",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input qz-mono",
              "aria-label": `${e} hex`,
              value: c,
              disabled: a,
              placeholder: Bn,
              maxLength: 7,
              spellCheck: !1,
              "aria-invalid": m || void 0,
              "aria-describedby": m ? `${o}-format` : void 0,
              onChange: (k) => {
                const b = k.currentTarget.value;
                d(b);
                const y = b.match(/^#?([0-9a-f]{6})$/i);
                y && n(Ct(`#${y[1].toLowerCase()}`));
              }
            }
          )
        ] }),
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            type: "color",
            "aria-label": `Custom ${e.toLowerCase()}`,
            value: t,
            disabled: a,
            onChange: (k) => n(Ct(k.currentTarget.value))
          }
        )
      ] }),
      m && /* @__PURE__ */ p("p", { id: `${o}-format`, className: "qz-muted", children: [
        "Use six hexadecimal digits, for example ",
        Bn,
        "."
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-color-swatches", role: "group", "aria-label": `${e} swatches`, children: vg.map(([k, b]) => /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          title: k,
          "aria-label": k,
          "aria-pressed": t === b,
          disabled: a,
          style: { backgroundColor: b },
          onClick: () => n(b)
        },
        b
      )) })
    ] }),
    i && /* @__PURE__ */ l("span", { hidden: !0, ref: g, style: { color: xt(t), backgroundColor: "var(--qz-canvas)" } }),
    f && /* @__PURE__ */ p("p", { id: `${o}-contrast`, className: "qz-notice", role: "status", children: [
      "Low contrast on the current background (",
      h.toFixed(2),
      ":1). Aim for at least 4.5:1."
    ] })
  ] });
}
function kg({ api: e, workspaces: t }) {
  const [n, a] = N(null), [r, i] = N(null), [o, s] = N(null), [c, d] = N(null), [h, u] = N(null), [g, m] = N(null), f = Fe(async () => {
    try {
      a(await yi(e)), i(null);
    } catch (z) {
      i(Ae(z));
    }
  }, [e]);
  ne(() => {
    f();
  }, [f]);
  const k = (n == null ? void 0 : n.limits) ?? Po, b = [
    { workspaceId: null, label: "Personal" },
    ...t.map((z) => ({ workspaceId: z.id, label: z.name }))
  ], y = async (z, C) => {
    m(z), u(null);
    try {
      return await C(), await f(), !0;
    } catch (v) {
      return u(Ae(v)), !1;
    } finally {
      m(null);
    }
  }, w = (z) => y(yt(z), async () => {
    const C = await ra(e, z.workspaceId, z.slug);
    s({ kind: "edit", skill: C, fields: {
      name: C.name,
      description: C.description,
      triggers: C.triggers,
      body: C.body,
      enabled: C.enabled
    } });
  }), x = (z, C) => y(yt(z), async () => {
    const v = await ra(e, z.workspaceId, z.slug);
    await Pa(e, v, { name: v.name, description: v.description, triggers: v.triggers, body: v.body, enabled: C });
  });
  return /* @__PURE__ */ p("div", { className: "qz-stack qz-skills", children: [
    /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-settings-panel", "aria-labelledby": "qz-skills-title", children: [
      /* @__PURE__ */ p("div", { className: "qz-settings-heading", children: [
        /* @__PURE__ */ l("h3", { id: "qz-skills-title", children: "Skills" }),
        !o && /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            onClick: () => {
              u(null), s({ kind: "new", workspaceId: null });
            },
            children: [
              /* @__PURE__ */ l(ee, { name: "plus" }),
              "New skill"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ p("p", { className: "qz-muted", children: [
        "Skills are instructions the Notes agent follows in Chat, for things you ask often. Pick one with the",
        " ",
        /* @__PURE__ */ l("strong", { children: "Skill" }),
        " button next to the message box, or let the agent use one when it clearly fits. Personal skills work in every folder. A folder’s own skills are saved inside it, in ",
        /* @__PURE__ */ l("code", { children: ".quartizo/skills" }),
        ", and replace a personal skill with the same short name there."
      ] }),
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "The agent follows a skill like a message from you, so only add skills you wrote or trust." }),
      /* @__PURE__ */ l(xe, { failure: r }),
      o && /* @__PURE__ */ l(
        qg,
        {
          editing: o,
          places: b,
          limits: k,
          existing: (n == null ? void 0 : n.skills) ?? [],
          onCancel: () => s(null),
          onSave: async (z, C, v) => {
            await y("editor", () => o.kind === "edit" ? Pa(e, o.skill, v) : jo(e, z, C, v)) && s(null);
          },
          busy: g === "editor",
          failure: g === null ? h : null
        },
        o.kind === "edit" ? yt(o.skill) : "new"
      ),
      !o && /* @__PURE__ */ l(xe, { failure: h })
    ] }),
    !n && !r && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading skills…" }),
    n && b.map((z) => {
      const C = n.skills.filter((R) => R.workspaceId === z.workspaceId), v = z.workspaceId === null ? void 0 : n.problems.find((R) => R.workspaceId === z.workspaceId);
      return !C.length && !v && z.workspaceId !== null ? null : /* @__PURE__ */ p(
        "section",
        {
          className: "qz-panel-surface qz-settings-panel qz-skills-place",
          "aria-label": z.workspaceId === null ? "Personal skills" : `Skills in ${z.label}`,
          children: [
            /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: z.workspaceId === null ? "Personal skills" : `In ${z.label}` }) }),
            v && /* @__PURE__ */ p("p", { className: "qz-notice qz-error", role: "alert", children: [
              "Quartizo couldn’t read this folder’s skills: ",
              v.error
            ] }),
            !C.length && !v && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No personal skills yet. Use New skill to write one." }),
            !!C.length && /* @__PURE__ */ l("ul", { className: "qz-skills-list", children: C.map((R) => {
              const M = yt(R), E = z.workspaceId === null ? t.filter((q) => n.skills.some((S) => S.workspaceId === q.id && S.slug === R.slug)).map((q) => q.name) : [];
              return /* @__PURE__ */ p("li", { className: "qz-skills-item", "data-skill": M, children: [
                /* @__PURE__ */ p("div", { className: "qz-skills-text", children: [
                  /* @__PURE__ */ l("strong", { children: R.name }),
                  " ",
                  /* @__PURE__ */ l("span", { className: "qz-mono qz-muted", children: R.slug }),
                  /* @__PURE__ */ l("p", { className: "qz-muted", children: R.description || "No description" }),
                  !!R.triggers.length && /* @__PURE__ */ p("p", { className: "qz-muted qz-skills-triggers", children: [
                    "Trigger words: ",
                    R.triggers.join(", ")
                  ] }),
                  R.problem && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: R.problem }),
                  !!E.length && /* @__PURE__ */ p("p", { className: "qz-muted", children: [
                    "Replaced in ",
                    E.join(", "),
                    " by that folder’s skill."
                  ] })
                ] }),
                /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
                  /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
                    /* @__PURE__ */ l(
                      "input",
                      {
                        className: "qz-settings-toggle",
                        type: "checkbox",
                        role: "switch",
                        checked: R.enabled,
                        disabled: g !== null || !!R.problem || !!o,
                        "aria-label": `${R.name} is on`,
                        onChange: (q) => void x(R, q.currentTarget.checked)
                      }
                    ),
                    "On"
                  ] }),
                  /* @__PURE__ */ p(
                    "button",
                    {
                      type: "button",
                      className: "qz-button",
                      disabled: g !== null || !!o,
                      "aria-label": `Edit ${R.name}`,
                      onClick: () => void w(R),
                      children: [
                        /* @__PURE__ */ l(ee, { name: "edit" }),
                        "Edit"
                      ]
                    }
                  ),
                  /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button",
                      "data-variant": "quiet",
                      disabled: g !== null || !!o,
                      "aria-label": `Delete ${R.name}`,
                      onClick: () => d(R),
                      children: "Delete"
                    }
                  )
                ] }),
                c && yt(c) === M && /* @__PURE__ */ p(it, { label: `Delete ${R.name}`, onCancel: () => d(null), children: [
                  /* @__PURE__ */ p("p", { children: [
                    "Delete the skill ",
                    /* @__PURE__ */ l("strong", { children: R.name }),
                    "? Its file is removed",
                    z.workspaceId === null ? "" : ` from ${z.label}`,
                    ", and it can’t be restored from Quartizo."
                  ] }),
                  /* @__PURE__ */ p("div", { className: "qz-actions", children: [
                    /* @__PURE__ */ l(
                      "button",
                      {
                        type: "button",
                        className: "qz-button qz-destructive",
                        disabled: g !== null,
                        onClick: () => void y(M, () => Uo(e, R)).then((q) => q && d(null)),
                        children: "Delete skill"
                      }
                    ),
                    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => d(null), children: "Cancel" })
                  ] })
                ] })
              ] }, M);
            }) })
          ]
        },
        z.workspaceId ?? "personal"
      );
    })
  ] });
}
function qg({ editing: e, places: t, limits: n, existing: a, busy: r, failure: i, onCancel: o, onSave: s }) {
  var _;
  const c = Zt(), d = e.kind === "edit" ? e.fields : { name: "", description: "", triggers: [], body: "", enabled: !0 }, [h, u] = N(e.kind === "edit" ? e.skill.workspaceId : e.workspaceId), [g, m] = N(d.name), [f, k] = N(e.kind === "edit" ? e.skill.slug : ""), [b, y] = N(!1), [w, x] = N(d.description), [z, C] = N(d.triggers.join(", ")), [v, R] = N(d.body), [M, E] = N(d.enabled), q = e.kind === "new", S = q && !b ? Wo(g) : f, $ = q && a.some((I) => I.workspaceId === h && I.slug === S), P = Ko(z), D = g.trim() ? q && !Ho.test(S) ? "The short name uses a–z, 0–9 and dashes, and starts and ends with a letter or digit." : $ ? "There is already a skill with this short name here." : w.trim() ? v.trim() ? v.length > n.body ? `Instructions are limited to ${n.body.toLocaleString()} characters.` : P.length > n.triggers ? `Use at most ${n.triggers} trigger words.` : P.some((I) => I.length > n.trigger) ? `Each trigger word is limited to ${n.trigger} characters.` : "" : "Write the instructions." : "Describe when the agent should use it." : "Give the skill a name.", F = ((_ = t.find((I) => I.workspaceId === h)) == null ? void 0 : _.label) ?? "Personal";
  return /* @__PURE__ */ p(
    "form",
    {
      className: "qz-stack qz-skills-editor",
      "aria-label": q ? "New skill" : `Edit ${e.skill.name}`,
      onSubmit: (I) => {
        I.preventDefault(), !(D || r) && s(h, S, { name: g.trim(), description: w.trim(), triggers: P, body: v, enabled: M });
      },
      children: [
        /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
          q ? /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Where",
            /* @__PURE__ */ l("select", { className: "qz-input", value: h ?? "", onChange: (I) => u(I.currentTarget.value ? Number(I.currentTarget.value) : null), children: t.map((I) => /* @__PURE__ */ l("option", { value: I.workspaceId ?? "", children: I.workspaceId === null ? "Personal: every folder" : `Only in ${I.label}` }, I.workspaceId ?? "")) })
          ] }) : /* @__PURE__ */ l("p", { className: "qz-muted", children: h === null ? "Personal skill, used in every folder." : `Saved in ${F}.` }),
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Name",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                value: g,
                maxLength: n.name,
                required: !0,
                onChange: (I) => m(I.currentTarget.value),
                placeholder: "Weekly review"
              }
            )
          ] }),
          /* @__PURE__ */ p("div", { className: "qz-skills-field", children: [
            /* @__PURE__ */ p("label", { className: "qz-field", children: [
              "Short name",
              /* @__PURE__ */ l(
                "input",
                {
                  className: "qz-input qz-mono",
                  value: S,
                  maxLength: 64,
                  readOnly: !q,
                  "aria-describedby": `${c}-slug`,
                  onChange: (I) => {
                    y(!0), k(I.currentTarget.value);
                  }
                }
              )
            ] }),
            /* @__PURE__ */ l("small", { id: `${c}-slug`, className: "qz-muted", children: q ? "The file name, and how the agent refers to it. It can’t be changed later." : "The file name. It can’t be changed." })
          ] })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-skills-field", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Description",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                value: w,
                maxLength: n.description,
                required: !0,
                "aria-describedby": `${c}-description`,
                onChange: (I) => x(I.currentTarget.value),
                placeholder: "Sum up what changed in my notes and tickets this week"
              }
            )
          ] }),
          /* @__PURE__ */ l("small", { id: `${c}-description`, className: "qz-muted", children: "What it does and when to use it. The agent reads this to decide whether the skill fits." })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-skills-field", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Trigger words",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                value: z,
                onChange: (I) => C(I.currentTarget.value),
                "aria-describedby": `${c}-triggers`,
                placeholder: "weekly review, week recap"
              }
            )
          ] }),
          /* @__PURE__ */ l("small", { id: `${c}-triggers`, className: "qz-muted", children: "Optional, separated by commas: words in a message that mean this skill fits." })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-skills-field", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Instructions",
            /* @__PURE__ */ l(
              "textarea",
              {
                className: "qz-input qz-mono qz-skills-body",
                rows: 12,
                value: v,
                required: !0,
                "aria-describedby": `${c}-count`,
                onChange: (I) => R(I.currentTarget.value),
                placeholder: `1. Find the notes changed in the last 7 days.
2. List finished tickets and what is still in progress.
3. Write the summary to daily/<today>.md under "## Week".`
              }
            )
          ] }),
          /* @__PURE__ */ p("small", { id: `${c}-count`, className: "qz-muted", "data-over": v.length > n.body || void 0, children: [
            v.length.toLocaleString(),
            " / ",
            n.body.toLocaleString(),
            " characters. Markdown, written as you would ask the agent."
          ] })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
          /* @__PURE__ */ l("input", { className: "qz-settings-toggle", type: "checkbox", role: "switch", checked: M, onChange: (I) => E(I.currentTarget.checked) }),
          "On"
        ] }),
        D && (g || v || w) && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: D }),
        /* @__PURE__ */ l(xe, { failure: i }),
        /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !!D || r, children: r ? "Saving…" : q ? "Add skill" : "Save skill" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: r, onClick: o, children: "Cancel" })
        ] })
      ]
    }
  );
}
function In() {
  const [e, t] = N(!1), [n, a] = N(null);
  return { busy: e, failure: n, run: async (i) => {
    t(!0), a(null);
    try {
      return await i(), !0;
    } catch (o) {
      return a(Ae(o)), !1;
    } finally {
      t(!1);
    }
  } };
}
const hi = {
  defaults: "Defaults",
  appearance: "Appearance",
  notes: "Notes",
  board: "Board",
  folders: "Folders",
  skills: "Skills",
  agents: "Bots & agents"
}, yg = {
  loading: "Loading preferences…",
  saving: "Saving…",
  saved: "Saved",
  local: "Saved in this browser. Waiting to sync.",
  unavailable: "Preferences couldn’t be saved."
}, wg = { chat: "Chat", tasks: "Tasks", todos: "TODOs", notes: "Notes", settings: "Settings" };
function xg({
  api: e,
  preferences: t,
  onPreferencesChange: n,
  status: a,
  section: r,
  onSectionChange: i,
  workspaceId: o,
  onWorkspaceChange: s,
  onWorkspacesChanged: c
}) {
  var P;
  const [d, h] = N(null), [u, g] = N(null), [m, f] = N(null), [k, b] = N(/* @__PURE__ */ new Set()), [y, w] = N(0), [x, z] = N(!1), [C, v] = N(null);
  ne(() => {
    var D, F;
    C === null || !(d != null && d.some((_) => _.id === C)) || ((F = (D = document.querySelector(`.qz-settings-folder[data-workspace-id="${C}"]`)) == null ? void 0 : D.scrollIntoView) == null || F.call(D, { block: "nearest", behavior: "smooth" }), v(null));
  }, [C, d]), ne(() => {
    if (a === "saving" && z(!0), a !== "saved") return;
    const D = setTimeout(() => z(!1), 4e3);
    return () => clearTimeout(D);
  }, [a]);
  const R = r ?? (d === null ? u ? "folders" : null : d.length ? "defaults" : "folders"), M = (d == null ? void 0 : d.filter((D) => D.companion)) ?? [], q = M.find((D) => D.id === o) ?? M[0], S = H(/* @__PURE__ */ new Set());
  q && R === "board" && S.current.add(q.id);
  const $ = () => {
    w((D) => D + 1), c();
  };
  return ne(() => {
    let D = !1;
    return Promise.all([vi(e), An(e)]).then(([F, _]) => {
      D || (h(F), f(_.writeBlocked ?? null), b(/* @__PURE__ */ new Set([
        ...F.filter((I) => I.missing).map((I) => I.id),
        ..._.workspaces.filter(({ index: I }) => {
          var A;
          return typeof I.error == "object" && ((A = I.error) == null ? void 0 : A.code) === "root_missing";
        }).map(({ workspace: I }) => I.id)
      ])), g(null));
    }).catch((F) => !D && g(Ae(F))), () => {
      D = !0;
    };
  }, [e, y]), /* @__PURE__ */ p("div", { className: "qz-settings", children: [
    /* @__PURE__ */ p("header", { className: "qz-settings-header", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Settings" }),
      /* @__PURE__ */ l("span", { className: "qz-muted qz-settings-saved", role: "status", children: a === "saved" && !x ? "" : yg[a] })
    ] }),
    /* @__PURE__ */ l("nav", { "aria-label": "Settings sections", className: "qz-settings-nav", children: Object.keys(hi).map((D) => /* @__PURE__ */ l(
      "button",
      {
        type: "button",
        className: "qz-button",
        "aria-current": R === D ? "true" : void 0,
        onClick: () => i(D),
        children: hi[D]
      },
      D
    )) }),
    /* @__PURE__ */ l(xe, { failure: u }),
    /* @__PURE__ */ l(xe, { failure: m }),
    !R && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading settings…" }),
    R === "defaults" && /* @__PURE__ */ p(Mt, { title: "Defaults", children: [
      /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(
          qt,
          {
            label: "Start on",
            value: t.startOn,
            options: { last: "Last used tab", ...wg },
            onChange: (D) => n({ startOn: D })
          }
        ),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Default workspace",
          /* @__PURE__ */ p("select", { className: "qz-input", value: t.workspaceId && M.some((D) => D.id === t.workspaceId) ? String(t.workspaceId) : "", onChange: (D) => s(Number(D.currentTarget.value) || null), children: [
            /* @__PURE__ */ l("option", { value: "", children: "First connected folder" }),
            M.map((D) => {
              var F;
              return /* @__PURE__ */ l("option", { value: D.id, children: [(F = t.folderAppearance[D.id]) == null ? void 0 : F.emoji, D.name].filter(Boolean).join(" ") }, D.id);
            })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Changing the workspace here or in the header remembers that folder for your next visit." })
    ] }),
    R === "appearance" && /* @__PURE__ */ l(Mt, { title: "Appearance", children: /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        pn,
        {
          label: "Accent color",
          value: t.accent,
          allowAccent: !1,
          checkContrast: !0,
          onChange: (D) => n({ accent: D })
        }
      ),
      /* @__PURE__ */ p("div", { className: "qz-stack", children: [
        /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-settings-toggle",
              type: "checkbox",
              role: "switch",
              checked: t.highContrast,
              onChange: (D) => n({ highContrast: D.currentTarget.checked })
            }
          ),
          "High contrast"
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-settings-toggle",
              type: "checkbox",
              role: "switch",
              checked: t.largerInterfaceText,
              onChange: (D) => n({ largerInterfaceText: D.currentTarget.checked })
            }
          ),
          "Larger interface text"
        ] }),
        /* @__PURE__ */ l(
          qt,
          {
            label: "Motion",
            value: t.motion,
            options: { system: "Follow system", reduced: "Reduce motion" },
            onChange: (D) => n({ motion: D })
          }
        )
      ] })
    ] }) }),
    R === "notes" && /* @__PURE__ */ l(Cg, { preferences: t, onPreferencesChange: n }),
    /* @__PURE__ */ p("div", { className: "qz-stack", hidden: R !== "board", children: [
      /* @__PURE__ */ l(Mt, { title: "Board view", children: /* @__PURE__ */ l(Zi, { preferences: t, onPreferencesChange: n, workspace: q }) }),
      /* @__PURE__ */ p(Mt, { title: "Board columns", children: [
        /* @__PURE__ */ l("p", { className: "qz-muted", children: q ? /* @__PURE__ */ p(ye, { children: [
          "Columns for ",
          /* @__PURE__ */ l("strong", { children: q.name }),
          ". Choose another folder with the Workspace picker. Use Save columns to apply your changes."
        ] }) : "Connect a folder to customize its board columns." }),
        !M.length && /* @__PURE__ */ l("button", { className: "qz-button", type: "button", onClick: () => i("folders"), children: "Manage folders" }),
        M.filter((D) => D === q || S.current.has(D.id)).map((D) => /* @__PURE__ */ l(
          "section",
          {
            "aria-label": D.name,
            className: "qz-settings-board-folder",
            hidden: D !== q,
            children: /* @__PURE__ */ l(
              Eg,
              {
                api: e,
                workspace: D,
                onSaved: (F) => {
                  h((_) => (_ == null ? void 0 : _.map((I) => I.id === F.id ? { ...I, ...F } : I)) ?? null), c();
                }
              }
            )
          },
          D.id
        ))
      ] })
    ] }),
    R === "skills" && /* @__PURE__ */ l(kg, { api: e, workspaces: M }),
    R === "agents" && /* @__PURE__ */ l(Mt, { title: "Bots & agents", children: /* @__PURE__ */ l(Rg, { defaultFolder: ((P = M.find((D) => D.id === t.workspaceId) ?? M[0]) == null ? void 0 : P.name) ?? null }) }),
    R === "folders" && /* @__PURE__ */ p("div", { className: "qz-settings-grid", "data-empty": (d == null ? void 0 : d.length) === 0 || void 0, children: [
      (d == null ? void 0 : d.length) !== 0 && /* @__PURE__ */ p("section", { className: "qz-settings-folders", "aria-labelledby": "qz-settings-folders", children: [
        /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { id: "qz-settings-folders", children: "Connected folders" }) }),
        !d && !u && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading folders…" }),
        d == null ? void 0 : d.map((D) => /* @__PURE__ */ l(
          Ng,
          {
            api: e,
            workspace: D,
            writeBlocked: m,
            missing: k.has(D.id),
            onChanged: $,
            preferences: t,
            onPreferencesChange: n
          },
          D.id
        ))
      ] }),
      /* @__PURE__ */ l(_g, { api: e, onAdded: (D) => {
        i("folders"), M.length || s(D.id), v(D.id), $();
      } }),
      (d == null ? void 0 : d.length) === 0 && /* @__PURE__ */ l(Mt, { title: "Get started", children: /* @__PURE__ */ p("ol", { className: "qz-onboarding", children: [
        /* @__PURE__ */ l("li", { children: "Add a folder that contains or will hold Markdown files." }),
        /* @__PURE__ */ l("li", { children: "Open Notes and create your first note." }),
        /* @__PURE__ */ l("li", { children: "Open Tasks and create a ticket or turn an existing note into one." })
      ] }) })
    ] })
  ] });
}
function Mt({ title: e, children: t }) {
  return /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-settings-panel", "aria-label": e, children: [
    /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: e }) }),
    t
  ] });
}
function qt({ label: e, value: t, options: n, onChange: a }) {
  return /* @__PURE__ */ p("label", { className: "qz-field", children: [
    e,
    /* @__PURE__ */ l("select", { className: "qz-input", value: t, onChange: (r) => a(r.currentTarget.value), children: Object.entries(n).map(([r, i]) => /* @__PURE__ */ l("option", { value: r, children: i }, r)) })
  ] });
}
function _g({ api: e, onAdded: t }) {
  var w;
  const [n, a] = N(""), [r, i] = N(""), [o, s] = N(null), { busy: c, failure: d, run: h } = In(), u = n.trim(), g = u.startsWith("/"), m = (o == null ? void 0 : o.path) === u ? o : null, f = u && !g ? "Enter an absolute folder path starting with /." : (w = m == null ? void 0 : m.failure) == null ? void 0 : w.message;
  ne(() => {
    if (!g) return;
    const x = new AbortController(), z = setTimeout(() => {
      e.post(`${ht}/workspaces/validate`, { path: u }, { signal: x.signal }).then(() => {
        x.signal.aborted || s({ path: u, failure: null });
      }).catch((C) => {
        if (x.signal.aborted) return;
        const v = Ae(C);
        v.code && v.status && v.status < 500 && v.code !== "not_found" && s({ path: u, failure: v });
      });
    }, 300);
    return () => {
      clearTimeout(z), x.abort();
    };
  }, [e, g, u]);
  const [k, b] = N(""), y = () => h(async () => {
    const x = await ho(e, u, r.trim() || void 0);
    a(""), i(""), s(null), b(`Added ${x.name}.`), t(x);
  });
  return /* @__PURE__ */ p(
    "form",
    {
      className: "qz-panel-surface qz-settings-add",
      "aria-labelledby": "qz-settings-add",
      "aria-busy": c,
      onSubmit: (x) => {
        x.preventDefault(), g && !f && !c && y();
      },
      children: [
        /* @__PURE__ */ p("div", { children: [
          /* @__PURE__ */ l("h3", { id: "qz-settings-add", children: "Add a folder" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "Enter the path to a local folder. To use the same files in Kiro Notes, attach it there too." })
        ] }),
        /* @__PURE__ */ p("div", { children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Folder path",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                placeholder: "/home/you/notes",
                value: n,
                disabled: c,
                "aria-invalid": !!f,
                "aria-describedby": "qz-folder-path-check",
                onChange: (x) => {
                  a(x.target.value), s(null), b("");
                }
              }
            )
          ] }),
          /* @__PURE__ */ l("p", { className: "qz-muted", id: "qz-folder-path-check", role: "status", children: f || (m ? "Folder is ready to connect." : k) })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          /* @__PURE__ */ p("span", { children: [
            "Name ",
            /* @__PURE__ */ l("span", { className: "qz-muted", children: "(optional)" })
          ] }),
          /* @__PURE__ */ l("input", { className: "qz-input", placeholder: "e.g. Project notes", value: r, disabled: c, onChange: (x) => i(x.target.value) })
        ] }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "submit", disabled: c || !g || !!f, children: "Add folder" }),
        /* @__PURE__ */ l(xe, { failure: d })
      ]
    }
  );
}
const pi = { small: "Small", medium: "Medium", large: "Large" };
function Cg({ preferences: e, onPreferencesChange: t }) {
  const { appearance: n } = e, a = (i) => t({ appearance: { ...n, ...i } }), r = n.headingColor === "theme" && n.headingLines === "theme" && n.lineColor === "theme";
  return /* @__PURE__ */ p(ye, { children: [
    /* @__PURE__ */ l(Mt, { title: "Reading and editing", children: /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        qt,
        {
          label: "Note view",
          value: e.noteView,
          options: { rendered: "Rendered", raw: "Raw" },
          onChange: (i) => t({ noteView: i })
        }
      ),
      /* @__PURE__ */ l(
        qt,
        {
          label: "Reading width",
          value: e.noteWidth,
          options: Af,
          onChange: (i) => t({ noteWidth: i })
        }
      ),
      /* @__PURE__ */ l(
        qt,
        {
          label: "Reading text size",
          value: e.noteTextSize,
          options: pi,
          onChange: (i) => t({ noteTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        qt,
        {
          label: "Raw editor text size",
          value: e.rawTextSize,
          options: pi,
          onChange: (i) => t({ rawTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        qt,
        {
          label: "Line spacing",
          value: e.noteLineHeight,
          options: { compact: "Compact", normal: "Normal", relaxed: "Relaxed" },
          onChange: (i) => t({ noteLineHeight: i })
        }
      ),
      /* @__PURE__ */ l(
        qt,
        {
          label: "Reading font",
          value: e.noteFont,
          options: { theme: "Theme default", mono: "Monospace" },
          onChange: (i) => t({ noteFont: i })
        }
      )
    ] }) }),
    /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-settings-panel", "aria-labelledby": "qz-note-appearance", children: [
      /* @__PURE__ */ p("div", { className: "qz-settings-heading", children: [
        /* @__PURE__ */ l("h3", { id: "qz-note-appearance", children: "Notes appearance" }),
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            type: "button",
            "data-variant": "quiet",
            disabled: r,
            onClick: () => t({ appearance: Pi }),
            children: "Reset defaults"
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(pn, { label: "Heading text color", value: n.headingColor, checkContrast: !0, onChange: (i) => a({ headingColor: i }) }),
        /* @__PURE__ */ p("div", { className: "qz-settings-color-mode", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Heading lines",
            /* @__PURE__ */ p("select", { className: "qz-input", value: n.headingLines, onChange: (i) => a({ headingLines: ji(i.currentTarget.value) }), children: [
              /* @__PURE__ */ l("option", { value: "theme", children: "Theme default" }),
              /* @__PURE__ */ l("option", { value: "all", children: "Under every heading" }),
              /* @__PURE__ */ l("option", { value: "none", children: "None" })
            ] })
          ] }),
          /* @__PURE__ */ l(
            "button",
            {
              className: "qz-button",
              type: "button",
              "data-variant": "quiet",
              "aria-label": "Reset heading lines",
              disabled: n.headingLines === "theme",
              onClick: () => a({ headingLines: "theme" }),
              children: "Reset"
            }
          )
        ] }),
        /* @__PURE__ */ l(
          pn,
          {
            label: "Heading line color",
            value: n.lineColor,
            disabled: n.headingLines === "none",
            checkContrast: !0,
            onChange: (i) => a({ lineColor: i })
          }
        )
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-fields", children: ["Light", "Dark"].map((i) => /* @__PURE__ */ p(
        "div",
        {
          "data-preview-theme": i.toLowerCase(),
          className: "qz-note-headings qz-settings-panel-preview",
          role: "group",
          "aria-label": `${i} background preview`,
          children: [
            /* @__PURE__ */ p("span", { children: [
              i,
              " background"
            ] }),
            /* @__PURE__ */ l("h2", { children: "Project notes" }),
            /* @__PURE__ */ l("h3", { children: "Next steps" }),
            /* @__PURE__ */ l("p", { children: "Draft the plan and share it with the team." })
          ]
        },
        i
      )) })
    ] })
  ] });
}
function Ng(e) {
  const { api: t, workspace: n, preferences: a, onPreferencesChange: r } = e, i = a.folderAppearance[n.id] ?? Ef, o = (y) => {
    r({ folderAppearance: { [n.id]: { ...i, ...y } } });
  }, { busy: s, failure: c, run: d } = In(), [h, u] = N(null), [g, m] = N(!1), [f, k] = N(!1), b = bg(n);
  return ne(() => {
    if (!h) return;
    const y = setTimeout(() => u(null), 3e3);
    return () => clearTimeout(y);
  }, [h]), /* @__PURE__ */ p("section", { "aria-label": n.name, className: "qz-panel-surface qz-settings-folder", "data-workspace-id": n.id, children: [
    /* @__PURE__ */ p("div", { className: "qz-settings-folder-identity", children: [
      /* @__PURE__ */ l("span", { className: "qz-settings-folder-icon", "aria-hidden": "true", style: { color: xt(i.color) }, children: i.emoji || /* @__PURE__ */ l(ee, { name: "folder" }) }),
      /* @__PURE__ */ p("div", { children: [
        /* @__PURE__ */ l("h4", { children: n.name }),
        /* @__PURE__ */ l("code", { className: "qz-mono qz-muted", children: n.path })
      ] })
    ] }),
    e.missing && /* @__PURE__ */ p("div", { role: "note", className: "qz-notice qz-error qz-settings-missing", children: [
      /* @__PURE__ */ l("strong", { children: "This folder is missing." }),
      " ",
      n.path,
      " no longer exists on disk. Restore or reconnect it, or remove it here.",
      n.companion && " Turn off “Use in Chat, Tasks, Notes, and TODOs” to hide it from the other views."
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-settings-folder-controls", children: [
      /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-settings-toggle",
            type: "checkbox",
            role: "switch",
            checked: !!n.companion,
            disabled: s,
            onChange: () => void d(() => go(t, n.id, !n.companion)).then((y) => y && e.onChanged())
          }
        ),
        "Use in Chat, Tasks, Notes, and TODOs"
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-settings-toggle",
            type: "checkbox",
            role: "switch",
            checked: b.checked,
            disabled: s || b.disabled,
            onChange: () => {
              b.checked ? k(!0) : d(() => $a(t, n.id, !0)).then((y) => y && e.onChanged());
            }
          }
        ),
        "Keep note history"
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-actions", children: !g && /* @__PURE__ */ l("button", { className: "qz-button qz-destructive", "data-variant": "quiet", type: "button", onClick: () => m(!0), disabled: s, children: "Remove…" }) })
    ] }),
    /* @__PURE__ */ p("p", { className: "qz-muted qz-settings-help", children: [
      "Quartizo keeps recent versions of each note (up to 30 days) in its app data folder, so you can see changes and undo them. This is a second copy of your notes’ contents.",
      b.reason && ` ${b.reason}`
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Folder emoji",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            placeholder: "Optional",
            value: i.emoji,
            maxLength: 16,
            onChange: (y) => o({ emoji: Qs(y.currentTarget.value) })
          }
        )
      ] }),
      /* @__PURE__ */ l(pn, { label: "Folder color", value: i.color, onChange: (y) => o({ color: y }) })
    ] }),
    /* @__PURE__ */ l(Ag, { workspace: n }),
    /* @__PURE__ */ p("details", { className: "qz-settings-disclosure", children: [
      /* @__PURE__ */ l("summary", { children: "Advanced" }),
      /* @__PURE__ */ p("div", { className: "qz-stack", children: [
        n.companion && /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "Rescan all notes if Tasks, Notes, or TODOs is missing recent changes." }),
          /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l(
            "button",
            {
              className: "qz-button",
              "data-variant": "quiet",
              type: "button",
              disabled: s,
              onClick: () => void d(() => za(t, { workspaceId: n.id, manual: !0, rebuild: !0 })).then((y) => y && u("Folder rescan requested.")),
              children: "Rescan folder"
            }
          ) })
        ] }),
        !!n.oldTasks && /* @__PURE__ */ l(Sg, { api: t, workspace: n, writeBlocked: e.writeBlocked, onChanged: e.onChanged })
      ] })
    ] }),
    g && /* @__PURE__ */ p(it, { label: "Remove folder", className: "qz-notice qz-settings-notice", onCancel: () => m(!1), children: [
      /* @__PURE__ */ p("p", { children: [
        "Stop showing “",
        n.name,
        "” in Quartizo? Your folder and files stay on disk.",
        !!n.oldTasks && ` Removing this folder also deletes its ${n.oldTasks} saved task(s) from the old Quartizo board.`
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            "data-destructive": !0,
            type: "button",
            onClick: () => void d(() => fo(t, n.id, !!n.oldTasks)).then((y) => y && e.onChanged()),
            disabled: s,
            children: n.oldTasks ? `Remove and delete ${n.oldTasks} task(s)` : "Remove"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => m(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    f && /* @__PURE__ */ p(it, { label: "Turn off note history", className: "qz-notice qz-settings-notice", onCancel: () => k(!1), children: [
      /* @__PURE__ */ p("p", { children: [
        "Turn off note history for ",
        n.name,
        "? Saved versions of its notes will be deleted."
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            "data-destructive": !0,
            type: "button",
            disabled: s,
            onClick: () => void d(() => $a(t, n.id, !1)).then((y) => {
              y && (k(!1), e.onChanged());
            }),
            children: "Turn off and delete"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => k(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    h && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: h }),
    /* @__PURE__ */ l(xe, { failure: c })
  ] });
}
function Eg({ api: e, workspace: t, onSaved: n }) {
  const [a, r] = N(null), [i, o] = N(""), [s, c] = N(null), [d, h] = N(""), { busy: u, failure: g, run: m } = In(), f = (a == null ? void 0 : a.columns) ?? t.columns, k = s ?? i.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32), b = f.length < 20 && !!i.trim() && /^[a-z][a-z0-9_]{0,31}$/.test(k) && k !== "repair" && !f.some((v) => v.id === k), y = t.columns.some((v) => !f.some((R) => R.id === v.id)), w = (v) => {
    r({ columns: v, version: (a == null ? void 0 : a.version) ?? t.columnsVersion }), h("");
  }, x = (v, R) => {
    const M = [...f], [E] = M.splice(v, 1);
    M.splice(v + R, 0, E), w(M);
  }, z = () => m(async () => {
    if (!a) return;
    const v = await po(e, t.id, f, a.version);
    n(v), r(null), h("Board columns saved.");
  }), C = JSON.stringify(f) !== JSON.stringify(t.columns);
  return /* @__PURE__ */ l(ye, { children: /* @__PURE__ */ l(ye, { children: /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l("p", { className: "qz-muted", children: "The first column is the default for new tickets." }),
    /* @__PURE__ */ l("ul", { className: "qz-column-list", children: f.map((v, R) => /* @__PURE__ */ p("li", { className: "qz-column-row", children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        /* @__PURE__ */ l("span", { className: "qz-mono", children: v.id }),
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            "aria-label": `Name for ${v.id}`,
            value: v.label,
            maxLength: 40,
            disabled: u,
            onChange: (M) => w(f.map((E) => E.id === v.id ? { ...E, label: M.target.value } : E))
          }
        )
      ] }),
      /* @__PURE__ */ l(
        pn,
        {
          label: `Color for ${v.id}`,
          value: Ct(v.color),
          allowAccent: !1,
          disabled: u,
          onChange: (M) => w(f.map((E) => E.id !== v.id ? E : M === "theme" ? { id: E.id, label: E.label } : { ...E, color: M }))
        }
      ),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${v.id} up`, disabled: u || R === 0, onClick: () => x(R, -1), children: /* @__PURE__ */ l(ee, { name: "up" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${v.id} down`, disabled: u || R === f.length - 1, onClick: () => x(R, 1), children: /* @__PURE__ */ l(ee, { name: "down" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Remove column ${v.id}`, disabled: u || f.length === 1, onClick: () => w(f.filter((M) => M.id !== v.id)), children: "Remove" })
      ] })
    ] }, v.id)) }),
    f.length < 20 && /* @__PURE__ */ p("form", { className: "qz-column-row", onSubmit: (v) => {
      v.preventDefault(), !(u || !b) && (w([...f, { id: k, label: i.trim() }]), o(""), c(null));
    }, children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "New column name",
        /* @__PURE__ */ l("input", { className: "qz-input", value: i, maxLength: 40, disabled: u, onChange: (v) => o(v.target.value) })
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-stack", children: [
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "New status value",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input qz-mono",
              value: k,
              maxLength: 32,
              disabled: u,
              "aria-describedby": `qz-column-id-${t.id}`,
              onChange: (v) => c(v.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ l("p", { className: "qz-muted", id: `qz-column-id-${t.id}`, children: "The status value is saved as “status:” in your Markdown notes. Quartizo suggests it from the name. Use lowercase letters, digits and underscores, starting with a letter." })
      ] }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: u || !b, children: "Add column" })
    ] }),
    y && /* @__PURE__ */ l("p", { className: "qz-notice", children: "Tickets in removed columns move to Needs a column. Move those tickets to an active column or restore the old status ID." }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: u || !C || f.some((v) => !v.label.trim()), onClick: () => void z(), children: "Save columns" }),
      C && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: u, onClick: () => {
        r(null), h("");
      }, children: "Discard changes" }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: d })
    ] }),
    /* @__PURE__ */ l(xe, { failure: g })
  ] }) }) });
}
const fi = `kirocrew agent create --name notes --display-name "Notes"
kirocrew agent update notes --kiro-agent quartizo-notes`;
function Rg({ defaultFolder: e }) {
  const [t, n] = N(""), a = H(null), r = async () => {
    var i, o;
    try {
      await navigator.clipboard.writeText(fi), n("Commands copied.");
    } catch {
      (i = a.current) == null || i.focus(), (o = a.current) == null || o.select(), n("Copy the selected commands.");
    }
  };
  return /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ p("p", { children: [
      "Quartizo installs the ",
      /* @__PURE__ */ l("strong", { children: "quartizo-notes" }),
      " agent. Use it from the ",
      /* @__PURE__ */ l("strong", { children: "Chat" }),
      " tab,",
      " ",
      /* @__PURE__ */ l("strong", { children: "Ask in Chat" }),
      " on Tasks and Notes, the KiroCrew Command Bar, or the chat agent picker."
    ] }),
    /* @__PURE__ */ p("p", { className: "qz-muted", children: [
      e ? /* @__PURE__ */ p(ye, { children: [
        "When you don’t name a folder, it works in your default workspace, now ",
        /* @__PURE__ */ l("strong", { children: e }),
        ". Change it under Defaults."
      ] }) : "Connect a folder under Folders so the agent has somewhere to work.",
      " ",
      "Add an ",
      /* @__PURE__ */ l("code", { children: "AGENTS.md" }),
      " at a folder’s root to tell it how that vault works."
    ] }),
    /* @__PURE__ */ l("h4", { children: "Keep it as a Bot" }),
    /* @__PURE__ */ p("p", { className: "qz-muted", children: [
      "A Bot built on this agent has its own chat, memory and name, and stays current when Quartizo updates. In KiroCrew, open ",
      /* @__PURE__ */ l("strong", { children: "Customize → Bots" }),
      " and choose ",
      /* @__PURE__ */ l("strong", { children: "New Bot" }),
      ". Once it’s created, click its card and set ",
      /* @__PURE__ */ l("strong", { children: "Built from" }),
      " (under General, last option) to ",
      /* @__PURE__ */ l("strong", { children: "quartizo-notes" }),
      ". It saves right away. Or run:"
    ] }),
    /* @__PURE__ */ l("textarea", { ref: a, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Bot commands", value: fi, rows: 2, readOnly: !0 }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", onClick: () => void r(), children: [
        /* @__PURE__ */ l(ee, { name: "copy" }),
        "Copy commands"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: t })
    ] })
  ] });
}
function Ag({ workspace: e }) {
  const t = mg(e.path, e.columns), n = H(null), a = H(null), [r, i] = N(""), o = async () => {
    var s, c;
    try {
      await navigator.clipboard.writeText(t), i("Agent prompt copied.");
    } catch {
      a.current && (a.current.open = !0), (s = n.current) == null || s.focus(), (c = n.current) == null || c.select(), i("Copy the selected text to use the prompt.");
    }
  };
  return e.companion ? /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", onClick: () => void o(), children: [
        /* @__PURE__ */ l(ee, { name: "copy" }),
        "Copy agent prompt"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: r })
    ] }),
    /* @__PURE__ */ p("details", { ref: a, className: "qz-settings-disclosure", children: [
      /* @__PURE__ */ l("summary", { children: "Agent instructions" }),
      /* @__PURE__ */ p("div", { className: "qz-stack", children: [
        /* @__PURE__ */ l("p", { className: "qz-muted", children: "Paste the prompt into another tool or chat, then add your request. Or pick a Bot in the KiroCrew chat composer. The agent needs access to this folder." }),
        /* @__PURE__ */ l("textarea", { ref: n, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Agent prompt", value: t, rows: 8, readOnly: !0 })
      ] })
    ] })
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted", children: "Turn on “Use in Chat, Tasks, Notes, and TODOs” to ask a Bot about this folder’s notes and tickets." });
}
function Sg({ api: e, workspace: t, writeBlocked: n, onChanged: a }) {
  const [r, i] = N(null), [o, s] = N(null), [c, d] = N(!1), [h, u] = N(!1), { busy: g, failure: m, run: f } = In(), k = async () => {
    const y = await To(e, t.id), w = URL.createObjectURL(new Blob([JSON.stringify(y, null, 2)], { type: "application/json" })), x = document.createElement("a");
    x.href = w, x.download = `quartizo-old-tasks-${t.id}.json`, x.click(), setTimeout(() => URL.revokeObjectURL(w), 1e3), d(!0);
  }, b = async () => {
    if (!r) return;
    const y = await Do(e, t.id, r.planHash, h);
    s(y), i(null), a();
  };
  return /* @__PURE__ */ p("section", { className: "qz-settings-migration", "aria-label": `Old tasks in ${t.name}`, children: [
    /* @__PURE__ */ l("strong", { children: "Old task migration" }),
    /* @__PURE__ */ p("p", { className: "qz-muted", children: [
      "Convert ",
      t.oldTasks,
      " saved ",
      t.oldTasks === 1 ? "task" : "tasks",
      " from the old board into Markdown ticket notes."
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: g, onClick: () => void f(k), children: "Export old tasks" }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "button", disabled: g || !t.companion, onClick: () => void f(async () => {
        i(await So(e, t.id)), s(null), u(!1);
      }), children: "Preview migration" })
    ] }),
    c && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: "Export downloaded." }),
    r && /* @__PURE__ */ p(it, { label: "Confirm old task migration", className: "qz-notice qz-settings-notice", onCancel: () => i(null), children: [
      /* @__PURE__ */ p("strong", { children: [
        "Create ",
        r.tasks.filter((y) => !y.migrated).length,
        " ticket note(s)"
      ] }),
      /* @__PURE__ */ l("p", { children: "Quartizo backs up the database tasks before writing each ticket to a new file." }),
      r.warnings.map((y, w) => /* @__PURE__ */ l("p", { children: y }, w)),
      /* @__PURE__ */ l("ul", { className: "qz-settings-migration-files", children: r.tasks.map((y) => /* @__PURE__ */ p("li", { children: [
        y.title,
        " → ",
        /* @__PURE__ */ l("code", { children: y.path }),
        " (",
        y.status,
        ")",
        y.migrated && " · already migrated",
        y.noteRef && /* @__PURE__ */ p("span", { children: [
          " · linked note: ",
          y.noteRef
        ] }),
        y.slotId && /* @__PURE__ */ p("span", { children: [
          " · session: ",
          y.slotId
        ] })
      ] }, y.uid)) }),
      r.tasks.some((y) => y.changed) && !r.complete && /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: h, onChange: (y) => u(y.target.checked), disabled: g }),
        "I reviewed the changed converted notes; keep their latest contents when resuming"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: g || !!n || r.complete || !r.tasks.length, onClick: () => void f(b), children: r.backup ? "Resume and verify migration" : "Back up and migrate" }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: g, onClick: () => i(null), children: "Cancel" })
      ] })
    ] }),
    o && /* @__PURE__ */ p("div", { className: "qz-settings-notice qz-settings-result", role: "status", children: [
      /* @__PURE__ */ p("p", { children: [
        o.migrated.length,
        " ticket note(s) migrated. ",
        o.complete ? "Migration verified." : `${o.remaining} task(s) remain; preview again to continue.`
      ] }),
      /* @__PURE__ */ p("code", { className: "qz-mono qz-muted", children: [
        "Backup: ",
        o.backup.directory
      ] })
    ] }),
    /* @__PURE__ */ l(xe, { failure: m })
  ] });
}
const ea = `${ht}/preferences`, ta = 5e3, Dg = 3e4;
function kn(e, t) {
  return {
    ...e,
    ...t,
    ...t.noteFolders && { noteFolders: { ...e.noteFolders, ...t.noteFolders } },
    ...t.folderAppearance && { folderAppearance: { ...e.folderAppearance, ...t.folderAppearance } },
    ...t.laneSort && { laneSort: { ...e.laneSort, ...t.laneSort } },
    ...t.conversations && { conversations: { ...e.conversations, ...t.conversations } }
  };
}
function qn(e, t) {
  const n = Object.entries(t).filter(([a, r]) => (e == null ? void 0 : e[a]) !== r);
  return n.length ? Object.fromEntries(n) : void 0;
}
function gi(e, t) {
  const { noteFolders: n, folderAppearance: a, laneSort: r, conversations: i, ...o } = t, s = Object.fromEntries(Object.entries(o).filter(([g, m]) => e[g] !== m)), c = n && qn(e.noteFolders, n), d = a && qn(e.folderAppearance, a), h = r && qn(e.laneSort, r), u = i && qn(e.conversations, i);
  return c && (s.noteFolders = c), d && (s.folderAppearance = d), h && (s.laneSort = h), u && (s.conversations = u), s;
}
const Tg = /* @__PURE__ */ new Set(["lastTab", "conversations"]);
function Mg(e) {
  const [t, n] = N(Df), a = H(t), r = H(), i = H(), [o, s] = N("loading"), [c, d] = N(!1), h = Fe((g) => (a.current = g, n(g), ai(g)), []), u = Fe((g) => {
    const m = a.current, f = gi(m.values, g);
    Object.keys(f).length && (h({ ...m, values: kn(m.values, f), pending: kn(m.pending, f) }), clearTimeout(i.current), i.current = setTimeout(() => {
      var k;
      return (k = r.current) == null ? void 0 : k.call(r);
    }, 120));
  }, [h]);
  return ne(() => {
    let g = !1, m = !1, f = !1, k;
    const b = () => ({ signal: AbortSignal.timeout(ta) }), y = async () => {
      if (!(g || m)) {
        clearTimeout(k), m = !0;
        try {
          if (!f) {
            const { legacy: w } = a.current, x = await Oe(Object.keys(w).length ? e.patch(ea, { changes: w, onlyIfMissing: !0 }, b()) : e.get(ea, b()), ta);
            if (g) return;
            const { pending: z } = a.current;
            h({ values: kn(Rn(x.preferences), z), pending: z, legacy: {} }), f = !0;
          }
          for (; Object.keys(a.current.pending).length; ) {
            const w = a.current.pending;
            Object.keys(w).some((C) => !Tg.has(C)) && s("saving");
            const x = await Oe(e.patch(ea, { changes: w }, b()), ta);
            if (g) return;
            const z = gi(w, a.current.pending);
            h({ values: kn(Rn(x.preferences), z), pending: z, legacy: {} });
          }
          s("saved");
        } catch {
          if (g) return;
          s(ai(a.current) ? "local" : "unavailable"), k = setTimeout(() => void y(), Dg);
        } finally {
          m = !1, g || d(!0);
        }
      }
    };
    return r.current = () => void y(), y(), () => {
      g = !0, clearTimeout(k), clearTimeout(i.current), r.current = void 0;
    };
  }, [e, h]), { preferences: t.values, status: o, ready: c, update: u };
}
const Fg = '.qz-app{--qz-canvas: var(--bg, Canvas);--qz-surface: var(--card, Canvas);--qz-elevated: var(--bg-elevated, Canvas);--qz-border: var(--border, color-mix(in srgb, CanvasText 18%, Canvas));--qz-text: var(--text-strong, CanvasText);--qz-muted: color-mix(in srgb, var(--muted, CanvasText) 78%, var(--qz-text));--qz-scale: 1;--qz-action-size: 32px;--qz-accent: var(--qz-accent-override, var(--accent, LinkText));--qz-accent-soft: var(--accent-subtle, color-mix(in srgb, var(--qz-accent) 13%, transparent));--qz-link: color-mix(in srgb, var(--qz-accent) 70%, var(--qz-text));--qz-ok: var(--ok, #4e9a6b);--qz-warning: var(--warn, #ad7628);--qz-danger: var(--danger, #c7465d);--qz-info: var(--info, var(--qz-accent));container:qz-app / inline-size;width:100%;max-width:1560px;min-width:0;margin-inline:auto;padding:24px clamp(16px,3%,40px) 36px;color:var(--qz-text)}.qz-app,.qz-app *{box-sizing:border-box}.qz-app [hidden]{display:none!important}.qz-app[data-contrast=high]{--qz-border: var(--qz-text);--qz-muted: var(--qz-text)}.qz-app[data-accent=custom]{--qz-accent-soft: color-mix(in srgb, var(--qz-accent) 13%, transparent)}.qz-app[data-motion=reduced] :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}@media (prefers-reduced-motion: reduce){.qz-app :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}.qz-app :where(h1,h2,h3,p,ul){margin:0}.qz-app :where(button,input,textarea,select){font:inherit}.qz-app :is(button,summary,input,textarea,select,.qz-board):focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-app :is(button,input,textarea,select):disabled{opacity:.55;cursor:default}.qz-app input[type=checkbox]{accent-color:var(--qz-accent)}.qz-icon{width:1rem;height:1rem;flex:none}.qz-header,.qz-brand,.qz-tabs,.qz-view-heading,.qz-toolbar,.qz-actions,.qz-inline-field{display:flex;align-items:center;min-width:0}.qz-header,.qz-view-heading,.qz-toolbar{justify-content:space-between;flex-wrap:wrap;gap:12px 20px}.qz-header{padding:0 0 12px;border-bottom:1px solid var(--qz-border)}.qz-brand{gap:9px}.qz-mark{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid color-mix(in srgb,var(--qz-accent) 34%,var(--qz-border));border-radius:13px;background:linear-gradient(145deg,var(--qz-accent-soft),var(--qz-surface));color:var(--qz-accent)}.qz-mark .qz-icon{width:21px;height:21px}.qz-brand h1{font-size:calc(21px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.035em;line-height:1.1}.qz-workspace-slot{display:grid;flex:0 1 auto;align-items:center;max-width:100%}.qz-workspace-slot>*{grid-area:1 / 1}.qz-workspace{max-width:100%}.qz-workspace-note{justify-self:end;font-size:calc(13px * var(--qz-scale, 1))}.qz-workspace[data-hidden]{visibility:hidden}.qz-workspace .qz-input{width:min(260px,65vw)}.qz-folder-dot{width:12px;height:12px;flex:none;border:1px solid var(--qz-border);border-radius:50%}.qz-return{justify-self:start;margin-block-end:6px}.qz-preference-notice{margin-block-end:12px}.qz-tabs{max-width:100%;gap:3px;padding:4px;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-tabs button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:6px 12px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;cursor:pointer}.qz-tabs button:hover{color:var(--qz-text);background:var(--qz-elevated)}.qz-tabs button[aria-selected=true]{border-color:color-mix(in srgb,var(--qz-accent) 25%,var(--qz-border));background:var(--qz-accent-soft);color:var(--qz-text)}.qz-tabs button[aria-selected=true] .qz-icon{color:var(--qz-accent)}.qz-content{padding-top:24px}.qz-stack{display:grid;gap:14px;min-width:0}.qz-section-title{font-size:calc(27px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.032em;line-height:1.17}.qz-section-description{margin-top:5px;color:var(--qz-muted)}.qz-muted{color:var(--qz-muted);font-weight:400}.qz-mono{font:400 calc(12px * var(--qz-scale, 1))/1.5 var(--mono, ui-monospace, monospace)}.qz-path{display:block;min-width:0;overflow:hidden;color:var(--qz-muted);text-overflow:ellipsis;white-space:nowrap}.qz-note-headings :is(h1,h2,h3,h4,h5,h6){color:var(--qz-note-heading-color, var(--qz-preview-text, var(--qz-text)));line-height:1.25;font-weight:600}.qz-note-headings h1{font-size:1.802em;font-weight:700}.qz-note-headings h2{font-size:1.602em}.qz-note-headings h3{font-size:1.422em}.qz-note-headings h4{font-size:1.278em}.qz-note-headings h5{font-size:1.121em}.qz-note-headings h6{font-size:1em}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h1,h2),.qz-app[data-note-heading-lines=all] .qz-note-headings :is(h1,h2,h3,h4,h5,h6){padding-block-end:.25em;border-block-end:1px solid var(--qz-note-line-color, var(--mdnb-heading-rule-soft, var(--qz-border)))}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h3,h4,h5,h6){padding-inline-start:8px;margin-inline-start:-10px;border-inline-start:2px solid var(--qz-note-line-color, var(--mdnb-heading-rail, var(--qz-border)))}.qz-actions{gap:6px;flex-wrap:wrap}.qz-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;max-width:100%;min-height:36px;padding:5px 11px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-surface);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;text-align:center;cursor:pointer}.qz-button:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-button[data-variant=primary]{border-color:var(--qz-accent);background:var(--qz-accent);color:var(--accent-fg, var(--qz-canvas))}.qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--accent-hover, var(--qz-accent));background:var(--accent-hover, var(--qz-accent))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]{color:var(--qz-accent-foreground, var(--qz-canvas))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--qz-accent);background:color-mix(in srgb,var(--qz-accent) 90%,var(--qz-canvas))}.qz-button[data-variant=quiet]{border-color:transparent;background:transparent;color:var(--qz-muted)}.qz-button[data-variant=quiet]:not(:disabled):hover{color:var(--qz-text)}.qz-icon-button{min-width:36px;padding-inline:8px}.qz-input{min-width:0;max-width:100%;min-height:36px;padding:6px 9px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1))}.qz-input::placeholder{color:var(--qz-muted);opacity:1}.qz-field{display:grid;gap:5px;min-width:0;font-size:calc(13px * var(--qz-scale, 1));font-weight:600}.qz-field .qz-input{width:100%;font-weight:400}.qz-inline-field{gap:8px;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1))}.qz-inline-field .qz-input{max-width:min(36ch,52%);font-weight:600}.qz-check-label{display:flex;align-items:center;gap:8px}.qz-panel-surface{min-width:0;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-notice{padding:11px 13px;border:1px solid color-mix(in srgb,var(--qz-warning) 42%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-warning) 7%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-notice[data-variant=neutral]{border-color:var(--qz-border);background:var(--qz-surface)}.qz-notice.qz-error{border-color:color-mix(in srgb,var(--qz-danger) 53%,var(--qz-border));background:color-mix(in srgb,var(--qz-danger) 9%,var(--qz-surface))}.qz-empty{display:grid;place-items:center;gap:8px;padding:28px 16px;border:1px dashed var(--qz-border);border-radius:12px;color:var(--qz-muted);text-align:center}.qz-empty :is(h2,h3){color:var(--qz-text);font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-empty .qz-button{margin-top:4px}.qz-empty-icon,.qz-note-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.qz-board-meta{gap:2px 12px;padding-block:2px}.qz-board-meta>.qz-actions{margin-inline-start:auto}.qz-result-count{color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-weight:600}.qz-index{display:inline-flex;align-items:baseline;gap:7px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-index:empty{display:none}.qz-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(172px,1fr);gap:10px;min-width:0;padding:2px 2px 10px;overflow-x:auto;overscroll-behavior-inline:contain}.qz-lane{--qz-status: var(--qz-muted);min-width:0;min-height:308px;padding:9px;border:1px solid color-mix(in srgb,var(--qz-status) 20%,var(--qz-border));border-radius:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--qz-status) 7%,var(--qz-surface)),var(--qz-surface) 105px)}.qz-app [data-lane-status=ready]{--qz-status: var(--qz-info)}.qz-app [data-lane-status=in_progress]{--qz-status: var(--qz-accent)}.qz-app [data-lane-status=review]{--qz-status: var(--qz-warning)}.qz-app [data-lane-status=done]{--qz-status: var(--qz-ok)}.qz-app [data-lane-status=repair]{--qz-status: var(--qz-danger)}.qz-lane-heading{display:flex;align-items:center;gap:7px;padding:3px 2px 10px;font-size:calc(13px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-dot{width:8px;height:8px;flex:none;border-radius:50%;background:var(--qz-status, var(--qz-ok))}.qz-dot[data-attention=true]{background:var(--qz-warning)}.qz-count{margin-inline-start:auto;padding:1px 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-lane-empty{padding:11px;border:1px dashed var(--qz-border);border-radius:8px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));text-align:center}.qz-cards,.qz-todo-list{list-style:none;padding:0}.qz-cards{display:grid;gap:8px}.qz-cards li{min-width:0}.qz-cards li[draggable=true]{cursor:grab}.qz-cards li[draggable=true]:active{cursor:grabbing}.qz-ticket{border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-elevated);box-shadow:var(--shadow-sm, none)}.qz-ticket:hover,.qz-ticket:focus-within{border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-content{display:grid;gap:5px;padding:10px 10px 8px}.qz-note-link{display:flex;align-items:start;justify-content:space-between;gap:6px;min-height:28px;padding:4px 0;border:0;background:transparent;color:var(--qz-text);font-size:calc(14px * var(--qz-scale, 1));font-weight:650;line-height:1.4;text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-link .qz-icon{width:13px;height:13px;margin-top:3px;color:var(--qz-muted)}.qz-note-link:hover{text-decoration:underline}.qz-ticket-progress{display:flex;align-items:center;gap:8px;margin-top:3px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-ticket-progress progress{width:min(54px,40%);height:5px;accent-color:var(--qz-ok);border:0;border-radius:6px;overflow:hidden}.qz-ticket-progress progress::-webkit-progress-bar{background:var(--qz-border)}.qz-ticket-progress progress::-webkit-progress-value{border-radius:6px;background:var(--qz-ok)}.qz-badge{padding:2px 5px;border-radius:5px;background:color-mix(in srgb,var(--qz-warning) 17%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-ticket-footer{position:relative;padding:5px;border-top:1px solid var(--qz-border)}.qz-ticket-status{padding-inline-end:calc(var(--qz-action-size) + 7px)}.qz-ticket-status .qz-input{width:100%;min-height:var(--qz-action-size);padding:3px 6px;border-color:var(--qz-border);background:var(--qz-surface);color:var(--qz-text)}.qz-ticket-status .qz-input:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-actions summary{position:absolute;inset-block-start:5px;inset-inline-end:5px;min-height:var(--qz-action-size);min-width:var(--qz-action-size);list-style:none}.qz-ticket-actions summary::-webkit-details-marker{display:none}.qz-ticket-action-list{display:grid;gap:1px;margin-top:5px;padding-top:5px;border-top:1px solid var(--qz-border)}.qz-ticket-action-list .qz-button{justify-content:start;min-height:32px;text-align:start}.qz-ticket-action-list .qz-destructive:not(:disabled),.qz-notice .qz-destructive:not(:disabled),.qz-settings-actions .qz-destructive:not(:disabled){color:var(--qz-danger)}.qz-app [role=alertdialog]:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-lane[data-drop-target]{border-color:var(--qz-accent);box-shadow:0 0 0 2px var(--qz-accent-soft),inset 0 0 0 1px var(--qz-accent)}.qz-cards li[data-drop-before]{box-shadow:0 -3px 0 -1px var(--qz-accent)}.qz-cards li[data-drop-before]{position:relative}.qz-cards li[data-drop-before]:before{content:"";position:absolute;inset-inline:0;inset-block-start:-6px;height:3px;border-radius:2px;background:var(--qz-accent)}.qz-ticket-form{display:grid;gap:12px;max-width:630px;padding:16px}.qz-ticket-form h3{font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-note-preview{max-height:180px;margin:0;padding:10px;overflow:auto;background:var(--qz-canvas);white-space:pre-wrap;overflow-wrap:anywhere}.qz-todos{width:100%;max-width:1100px}.qz-todo-filters{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.qz-todo-filters .qz-field{flex:1 1 135px}.qz-todo-filters .qz-field:first-child{flex:3 1 245px}.qz-search{position:relative;display:block}.qz-search .qz-icon{position:absolute;inset-block-start:10px;inset-inline-start:9px;color:var(--qz-muted);pointer-events:none}.qz-search .qz-input{padding-inline-start:32px}.qz-todo-header{display:flex;align-items:center;gap:10px;min-width:0;padding:12px 14px}.qz-todo-identity{flex:1;min-width:0}.qz-todo-identity h3{display:flex;align-items:center;flex-wrap:wrap;gap:5px 9px;font-size:calc(15px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-todo-meta{display:flex;align-items:baseline;gap:6px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-meta>span:first-child{min-width:0;overflow-wrap:anywhere}.qz-status-pill{--qz-status: var(--qz-muted);display:inline-flex;align-items:center;gap:5px;padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--qz-status) 13%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));font-weight:500}.qz-status-pill .qz-dot{width:6px;height:6px}.qz-todo-row{display:flex;align-items:center;border-top:1px solid var(--qz-border)}.qz-todo-row:hover,.qz-todo-row:focus-within{background:var(--qz-elevated)}.qz-todo-row:last-child{border-radius:0 0 12px 12px}.qz-todo-check{display:flex;align-items:baseline;gap:10px;flex:1;min-width:0;padding:10px 14px;overflow-wrap:anywhere;cursor:pointer}.qz-todo-check input{flex:none;align-self:start;width:16px;height:16px;margin:2px 0 0}.qz-todo-check:has(input:disabled){cursor:default}.qz-todo-row[data-checked=true] .qz-todo-check span{color:var(--qz-muted);text-decoration:line-through}.qz-todo-row>.qz-button{margin-inline-end:6px}@container qz-app (max-width: 650px){.qz-board{grid-auto-columns:clamp(170px,65cqi,244px)}}@container qz-app (max-width: 520px){.qz-header{gap:14px;padding-bottom:14px}.qz-tabs{width:100%;order:1}.qz-tabs button{flex:1;gap:5px;padding-inline:5px}.qz-content{padding-top:18px}.qz-section-title{font-size:calc(24px * var(--qz-scale, 1))}.qz-inline-field{width:100%}.qz-inline-field .qz-input{flex:1;max-width:none}.qz-board-meta>.qz-actions{margin-inline-start:0}.qz-todo-filters .qz-field:first-child{flex-basis:100%}.qz-todo-header{padding-inline:10px}.qz-todo-header .qz-note-icon{display:none}}@media (pointer: coarse){.qz-app{--qz-action-size: 44px}.qz-app :is(.qz-button,.qz-tabs button,.qz-input,.qz-ticket-status .qz-input,.qz-ticket-actions summary,.qz-note-tree :is(summary,button),.qz-todo-check,.qz-settings-check,.qz-note-link){min-height:44px}.qz-app :is(.qz-icon-button,.qz-color-swatches button){min-width:44px}.qz-color-swatches button{min-height:44px}.qz-todo-check input{width:22px;height:22px}.qz-note-link{align-items:center}}@media (hover: none){.qz-note-block .qz-note-edit-block{opacity:1}}@container qz-app (max-width: 440px){.qz-tabs .qz-icon{display:none}}@container qz-app (max-width: 360px){.qz-tabs button{padding-inline:2px}.qz-workspace .qz-input{max-width:min(140px,40vw)}}.qz-app[data-interface-text=large]{--qz-scale: 1.2}.qz-loading{padding:8px 2px}.qz-board-hint{font-size:calc(12px * var(--qz-scale, 1))}.qz-menu{position:relative}.qz-menu-list{position:absolute;inset-block-start:calc(100% + 4px);inset-inline-end:0;z-index:5;display:grid;gap:2px;min-width:200px;padding:4px;background:var(--qz-elevated);box-shadow:var(--shadow-md, 0 6px 20px rgb(0 0 0 / .18))}.qz-menu-list .qz-button{justify-content:start;width:100%;text-align:start}.qz-board-wrap{position:relative;min-width:0}.qz-board-wrap:before,.qz-board-wrap:after{content:"";position:absolute;inset-block:0;z-index:1;width:28px;opacity:0;pointer-events:none;transition:opacity .15s}.qz-board-wrap:before{inset-inline-start:0;background:linear-gradient(to right,var(--qz-canvas),transparent)}.qz-board-wrap:after{inset-inline-end:0;background:linear-gradient(to left,var(--qz-canvas),transparent)}.qz-board-wrap[data-more-start]:before,.qz-board-wrap[data-more-end]:after{opacity:.9}', Ig = ".qz-chat{width:100%;max-width:1100px}.qz-chat-heading{position:relative}.qz-notice.qz-chat-confirm{position:absolute;z-index:20;inset-block-start:calc(100% + 6px);inset-inline-end:0;width:min(440px,100%);background:var(--qz-elevated, var(--qz-surface));box-shadow:0 8px 24px #00000038}.qz-chat-workspace{min-width:0;overflow-wrap:anywhere}.qz-chat-embed{height:max(380px,calc(100dvh - 264px));overflow:hidden}.qz-chat-embed [data-role=user] .message-bubble.user-bubble{max-width:min(78%,680px);border:1px solid color-mix(in srgb,var(--qz-accent) 38%,var(--qz-border));border-end-end-radius:4px;background:color-mix(in srgb,var(--qz-accent) 16%,var(--qz-surface));color:var(--qz-text)}.qz-chat-embed [data-role=assistant] .message-bubble:not(.user-bubble){padding-inline-start:12px;border-inline-start:3px solid color-mix(in srgb,var(--qz-muted) 45%,transparent)}@media (forced-colors: active){.qz-chat-embed [data-role=user] .message-bubble.user-bubble{border-color:Highlight}.qz-chat-embed [data-role=assistant] .message-bubble:not(.user-bubble){border-inline-start-color:CanvasText}.qz-picker-trigger[aria-expanded=true]{outline:1px solid Highlight;outline-offset:-1px}.qz-picker-list{border:1px solid CanvasText}.qz-picker-option:disabled{color:GrayText;opacity:1}.qz-picker-option[aria-checked=true]{color:Highlight}}.qz-picker{position:relative;display:inline-flex;flex:none}.qz-picker-trigger{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--qz-muted);font:inherit;font-size:12px;white-space:nowrap;cursor:pointer}.qz-picker-trigger:hover,.qz-picker-trigger[aria-expanded=true]{background:var(--qz-accent-soft);color:var(--qz-text)}.qz-picker-trigger:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px}.qz-picker-trigger .qz-icon{flex:none;width:13px;height:13px}.qz-picker-label{overflow:hidden;max-width:16ch;text-overflow:ellipsis}.qz-picker-list{position:fixed;z-index:30;display:grid;gap:2px;width:min(280px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow-y:auto;padding:4px;background:var(--qz-elevated, var(--qz-surface));box-shadow:0 8px 24px #00000038}.qz-picker-choices{display:grid;gap:2px}.qz-picker-option{display:flex;align-items:flex-start;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:6px;background:transparent;color:var(--qz-text);font:inherit;font-size:13px;text-align:start;cursor:pointer}.qz-picker-option:hover:not(:disabled),.qz-picker-option:focus-visible{background:var(--qz-accent-soft)}.qz-picker-option:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px}.qz-picker-option:disabled{cursor:default;opacity:.55}.qz-picker-option[aria-checked=true]{color:var(--qz-link)}.qz-picker-option .qz-icon{flex:none;width:13px;height:13px;margin-block-start:3px}.qz-picker-text{display:grid;flex:1;min-width:0}.qz-picker-text strong{font-weight:600;overflow-wrap:anywhere}.qz-picker-text small{color:var(--qz-muted);font-size:11px;line-height:1.35}.qz-picker-error,.qz-picker-note{margin:0;padding:4px 8px;font-size:11px}.qz-picker-error{color:var(--qz-danger)}.qz-picker-note{color:var(--qz-muted)}.qz-approval [data-mode=reads]{color:var(--qz-accent)}.qz-approval [data-mode=trust]{color:var(--qz-ok)}.qz-approval [data-mode=yolo]{color:var(--qz-danger)}.qz-chat-start{display:grid;gap:12px;min-width:0}.qz-chat-suggestions{justify-content:center}.qz-chat-above{display:grid;gap:8px;min-width:0;max-height:40dvh;overflow-y:auto}.qz-chat-above:empty{display:none}.qz-chat-embed .qz-chat-above{padding:8px 12px}.qz-chat-embed .qz-chat-above:empty{padding:0}.qz-chat-message{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-chat-failed{max-height:120px;margin:0;padding-inline-start:10px;border-inline-start:3px solid var(--qz-border);overflow-y:auto;white-space:pre-wrap}.qz-chat-chip{display:flex;align-items:center;justify-self:start;gap:7px;max-width:100%;padding-inline-start:10px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-accent-soft)}.qz-chat-chip .qz-icon-button{flex:none}.qz-chat-note,.qz-chat-skill{gap:6px}.qz-chat-composer{display:grid;gap:8px;padding:10px}.qz-chat-composer textarea{width:100%;min-height:76px;resize:vertical}.qz-chat-composer .qz-actions{justify-content:flex-end}.qz-link-button{padding:0;border:0;background:none;color:var(--qz-link, var(--qz-accent));font:inherit;text-decoration:underline;cursor:pointer}.qz-link-button:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-changes-dialog{margin:auto;width:min(960px,calc(100vw - 32px));max-height:calc(100dvh - 48px);padding:16px;border:1px solid var(--qz-border);border-radius:10px;background:var(--qz-elevated, var(--qz-surface));color:var(--qz-text);overflow-y:auto}.qz-changes-dialog::backdrop{background:#00000059}.qz-changes-dialog h2,.qz-changes-dialog h3{margin:0}.qz-changes-heading,.qz-changes-group{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-change-list{display:grid;gap:6px;margin:0;padding:0;list-style:none}.qz-change{display:grid;gap:6px;min-width:0;padding:8px;border:1px solid var(--qz-border);border-radius:8px}.qz-change-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}.qz-change-path{min-width:0;overflow-wrap:anywhere}.qz-change-counts{color:var(--qz-muted)}.qz-change-lint{color:var(--qz-warning)}.qz-change-actions{display:flex;gap:6px;margin-inline-start:auto}.qz-change-summary,.qz-change-outcome{margin:0}.qz-change-outcome[data-status=restored]{color:var(--qz-ok)}.qz-change-outcome[data-status=conflict],.qz-change-outcome[data-status=failed]{color:var(--qz-danger)}.qz-change-findings{margin:0;padding-inline-start:20px}.qz-change-findings [data-severity=error]{color:var(--qz-danger)}.qz-diff{overflow:auto;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-surface)}.qz-diff-row{display:flex;box-sizing:border-box;min-width:max-content;line-height:18px;white-space:pre}.qz-diff-row[data-kind=add]{background:color-mix(in srgb,var(--qz-ok) 16%,transparent)}.qz-diff-row[data-kind=del]{background:color-mix(in srgb,var(--qz-danger) 16%,transparent)}.qz-diff-row[data-kind=hunk]{color:var(--qz-muted);background:var(--qz-accent-soft)}.qz-diff-num{flex:none;width:4.5ch;padding-inline-end:1ch;color:var(--qz-muted);text-align:end;-webkit-user-select:none;user-select:none}.qz-diff-sign{flex:none;width:2ch;-webkit-user-select:none;user-select:none}.qz-diff-text{padding-inline-end:8px}.qz-diff-notes{margin:0;padding-inline-start:20px}.qz-diff-both{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px}", Og = '.qz-board-view-panel{padding:14px}.qz-board-view-settings{display:flex;flex-wrap:wrap;align-items:start;gap:16px 24px;font-size:calc(13px * var(--qz-scale, 1))}.qz-board-view-settings>.qz-check-label{align-self:center}.qz-board-setting-group{display:grid;gap:8px;min-inline-size:0;margin:0;padding:0;border:0}.qz-board-setting-group legend{margin-bottom:6px;padding:0;font-weight:600}.qz-board-order-group{flex-basis:100%}.qz-board-order-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:8px 12px}.qz-board[data-density=compact]{gap:6px}.qz-board[data-density=compact] .qz-lane{padding:6px}.qz-board[data-density=compact] .qz-lane-heading{padding-block-end:6px}.qz-board[data-density=compact] .qz-cards{gap:4px}.qz-board[data-density=compact] .qz-ticket-content{gap:2px;padding:6px}.qz-board[data-density=compact] .qz-ticket-footer{padding-block:2px}.qz-board[data-density=compact] .qz-ticket-actions summary{inset-block-start:2px}.qz-lane-help{margin:0 2px 8px;font-size:calc(12px * var(--qz-scale, 1))}.qz-folder-label{display:inline-flex;align-items:center;gap:4px;overflow-wrap:anywhere}.qz-folder-label-dot{flex:none;width:.55em;height:.55em;border-radius:50%;background:var(--qz-folder-label-color)}.qz-ticket-badges{flex-wrap:wrap}.qz-ticket-badges .qz-folder-label{padding:2px 5px;border:1px solid var(--qz-border);border-radius:5px;font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-saved-filters{flex-basis:100%}.qz-todo-saved-filters summary{display:inline-flex;width:fit-content;list-style:none}.qz-todo-saved-filters summary::-webkit-details-marker{display:none}.qz-todo-saved-filters summary:after{content:"▾";color:var(--qz-muted)}.qz-todo-saved-filters[open] summary:after{content:"▴"}.qz-todo-saved-controls{display:grid;gap:8px;padding-block-start:10px}.qz-todo-saved-row{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-todo-filters .qz-todo-saved-row .qz-field{flex:0 1 240px}.qz-todo-saved-row>p{flex-basis:100%;font-size:calc(13px * var(--qz-scale, 1))}.qz-header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}.qz-header>.qz-workspace{justify-self:end}@container qz-app (max-width: 860px){.qz-header{display:flex}}.qz-success{display:flex;align-items:center;gap:7px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--qz-ok) 45%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-ok) 9%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1))}.qz-success .qz-icon{color:var(--qz-ok)}.qz-notice-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}.qz-form-hint,.qz-field-hint{font-size:calc(12px * var(--qz-scale, 1));font-weight:400}.qz-todo-heading{color:var(--qz-muted);font-size:.9em}@media (pointer: coarse){.qz-board-hint{display:none}}@media (max-width: 640px){.qz-tasks-view .qz-section-description,.qz-narrow-hide{display:none}.qz-board-meta{margin-block:-4px}}', Lg = ".qz-notes-layout{display:grid;grid-template-columns:minmax(190px,1fr) minmax(0,3fr);gap:14px;align-items:start}.qz-note-browser,.qz-note-editor,.qz-note-create{display:grid;gap:12px;padding:14px}.qz-note-browser{max-height:72vh;overflow:auto}.qz-note-browser-heading{display:flex;align-items:center;gap:8px;min-width:0;font-size:calc(15px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-note-browser-icon{display:inline-flex;flex:none;color:var(--qz-accent)}.qz-note-pins{display:grid;gap:5px}.qz-note-pins h4{margin:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-note-create{grid-template-columns:minmax(0,1fr) auto;align-items:end}.qz-note-create .qz-error,.qz-note-create>p{grid-column:1 / -1;margin:0}.qz-note-tree{display:grid;gap:3px;padding:0;list-style:none}.qz-note-tree .qz-note-tree{margin-inline-start:10px}.qz-note-tree :is(summary,button){width:100%;min-height:32px;padding:5px 7px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-tree :is(summary,button){display:flex;align-items:center;gap:7px}.qz-note-tree summary{list-style:none}.qz-note-tree summary::-webkit-details-marker{display:none}.qz-note-tree-arrow{display:flex;flex:none;transform:rotate(-90deg)}.qz-note-tree details[open]>summary>.qz-note-tree-arrow{transform:none}.qz-note-tree-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-tree :is(summary,button):hover{background:var(--qz-elevated)}.qz-note-tree button[aria-current=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-note-toolbar{gap:8px}.qz-note-toolbar-file{display:flex;flex:1 1 18ch;align-items:center;gap:6px;min-width:0}.qz-note-toolbar-file .qz-path{min-width:0}.qz-note-toolbar .qz-note-pin-button{flex:none;padding-inline:8px}.qz-note-pin-button[aria-pressed=true]{color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-note-column{width:100%;max-width:800px;margin-inline:auto;padding-inline:20px}.qz-note-column-narrow{max-width:620px}.qz-note-column-wide{max-width:1000px}.qz-note-column-full{max-width:none}.qz-note-text,.qz-note-block-text{resize:vertical;font:400 var(--qz-note-raw-size, 16px)/var(--qz-note-line-height, 1.55) var(--mono, ui-monospace, monospace)}.qz-app:has(.qz-notes-tab:not([hidden]) .qz-note-source),.qz-content:has(>.qz-notes-tab:not([hidden]) .qz-note-source),.qz-notes-tab:has(.qz-note-source),.qz-notes-view:has(.qz-note-source),.qz-note-editor:has(.qz-note-source),.qz-note-source{display:flex;flex:1;flex-direction:column}.qz-notes-layout:has(.qz-note-source){flex:1}.qz-note-split:has(.qz-note-source){flex:1}.qz-note-main:has(.qz-note-source){display:flex;flex-direction:column;gap:12px}.qz-note-editor:has(.qz-note-source){align-self:stretch}.qz-note-text{flex:1 0 auto;min-height:360px}.qz-app .qz-note-source textarea.qz-note-text{min-height:360px}.qz-note-message{font-size:calc(12px * var(--qz-scale, 1))}.qz-note-message:empty{display:none}.qz-note-save-status{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-pin-button[aria-disabled=true]{opacity:.55;cursor:default}.qz-notes-rendered{min-width:0;min-height:360px;padding-block:14px 32px;font:400 var(--qz-note-text-size, 16px)/var(--qz-note-line-height, 1.55) var(--qz-note-font, var(--font-body, sans-serif));overflow-wrap:anywhere}.qz-notes-rendered :is(p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6){margin:0 0 .9em}.qz-notes-rendered :is(ul,ol){padding-inline-start:1.5em}.qz-notes-rendered :is(code,pre){font-family:var(--mono, ui-monospace, monospace);font-size:.9em}.qz-notes-rendered pre code{font-size:inherit}.qz-notes-rendered pre{overflow-x:auto;padding:10px;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-elevated)}.qz-notes-rendered blockquote{padding:6px 12px;border-inline-start:3px solid var(--qz-border)}.qz-notes-rendered blockquote>:last-child{margin-block-end:0}.qz-notes-rendered :not(pre)>code{padding:.1em .3em;border-radius:4px;background:var(--qz-elevated)}.qz-notes-rendered :is(.hljs-keyword,.hljs-selector-tag,.hljs-meta){color:color-mix(in srgb,var(--qz-accent) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-string,.hljs-regexp){color:color-mix(in srgb,var(--qz-ok) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-number,.hljs-literal,.hljs-variable){color:color-mix(in srgb,var(--qz-warning) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-title,.hljs-attr,.hljs-built_in,.hljs-attribute){color:color-mix(in srgb,var(--qz-info) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-comment,.hljs-quote){color:var(--qz-muted);font-style:italic}.qz-notes-rendered table{display:block;border-collapse:collapse;overflow-x:auto}.qz-notes-rendered :is(th,td){padding:5px 8px;border:1px solid var(--qz-border)}.qz-notes-rendered a{color:var(--qz-link)}.qz-note-task{list-style:none}.qz-note-task-checkbox{accent-color:var(--qz-accent);margin-inline:0 .25em}.qz-note-task-completed>.qz-note-task-text,.qz-note-task-completed>p>.qz-note-task-text{color:var(--qz-muted);text-decoration:line-through}.qz-note-block{position:relative;display:flow-root}.qz-note-block-content{cursor:text}.qz-note-block .qz-note-edit-block{position:absolute;inset-block-start:0;inset-inline-end:-20px;min-height:24px;width:24px;padding:2px;color:var(--qz-muted);opacity:0}.qz-note-block:hover .qz-note-edit-block,.qz-note-edit-block:focus-visible{opacity:1}.qz-note-block-editor{display:grid;gap:6px;margin-block-end:.9em}.qz-note-block-editor .qz-actions{justify-content:end}.qz-block-hint{margin-inline-end:auto}.qz-wikilink{max-width:100%;padding:0;border:0;background:transparent;color:var(--qz-link);font:inherit;text-align:start;text-decoration:underline;overflow-wrap:anywhere;cursor:pointer}.qz-note-backlinks{border-top:1px solid var(--qz-border);padding-top:12px}.qz-note-backlinks h3{margin:0 0 6px;font-size:calc(14px * var(--qz-scale, 1))}.qz-note-backlinks ul{display:grid;gap:4px;margin:0;padding-inline-start:1.25em}.qz-note-image{color:var(--qz-muted)}.qz-note-deleted{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.qz-note-deleted>span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.qz-note-deleted .qz-error{flex-basis:100%}.qz-notes-back{display:none;justify-self:start}.qz-note-split{display:grid;gap:12px;min-width:0}.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr) minmax(240px,340px)}.qz-note-main{display:grid;gap:12px;align-content:start;min-width:0}.qz-tag{display:inline;padding:0 .35em;border:0;border-radius:999px;background:var(--qz-accent-soft);color:color-mix(in srgb,var(--qz-accent) 55%,var(--qz-text));font:inherit;font-size:.92em;white-space:nowrap}button.qz-tag{cursor:pointer}button.qz-tag:hover{background:color-mix(in srgb,var(--qz-accent) 22%,transparent)}button.qz-tag:focus-visible{outline:2px solid var(--qz-accent);outline-offset:1px}a .qz-tag{background:transparent;color:inherit;padding:0}.qz-note-tag-filter{display:flex;align-items:end;gap:6px}.qz-note-tag-filter .qz-field{flex:1}.qz-suggest{position:fixed;z-index:50;min-width:220px;max-width:min(420px,calc(100vw - 16px));max-height:260px;margin:0;padding:4px;overflow-y:auto;list-style:none;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated, var(--qz-surface));box-shadow:0 6px 20px #0000002e}.qz-suggest-option{display:flex;align-items:baseline;gap:8px;min-width:0;padding:4px 8px;border-radius:5px;cursor:pointer}.qz-suggest-option[aria-selected=true]{background:var(--qz-accent-soft)}.qz-suggest-label{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-suggest-detail{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:calc(12px * var(--qz-scale, 1))}.qz-find-bar{display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:8px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated)}.qz-find-field{flex:1 1 160px}.qz-find-count{align-self:center;min-width:7ch;font-size:calc(12px * var(--qz-scale, 1))}.qz-find-options{align-items:center}.qz-find-mark{position:fixed;z-index:5;border-radius:3px;background:color-mix(in srgb,var(--qz-warning, #e5a50a) 35%,transparent);outline:2px solid var(--qz-warning, #e5a50a);pointer-events:none}.qz-find-note{flex-basis:100%;margin:0;font-size:calc(12px * var(--qz-scale, 1))}.qz-note-history{display:grid;gap:10px;align-content:start;align-self:start;min-width:0;padding:10px}.qz-note-history-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-note-history-heading h3{margin:0;font-size:calc(14px * var(--qz-scale, 1))}.qz-version-list{display:grid;gap:4px;max-height:40vh;margin:0;padding:0;overflow-y:auto;list-style:none}.qz-version{display:grid;gap:2px;width:100%;padding:6px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);font:inherit;text-align:start;cursor:pointer}.qz-version:hover{background:var(--qz-elevated)}.qz-version[aria-pressed=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-version-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.qz-version-source{font-weight:600}.qz-version-badge{padding:0 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(11px * var(--qz-scale, 1))}.qz-version-time,.qz-version-summary{font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-version-caption{margin:0;font-size:calc(12px * var(--qz-scale, 1))}.qz-version-detail{min-width:0}.qz-properties{display:grid;gap:6px;padding-block:8px 0;border-bottom:1px solid var(--qz-border)}.qz-properties-toggle{display:inline-flex;align-items:center;gap:6px;justify-self:start;padding:2px 4px;border:0;background:transparent;color:var(--qz-text);font:inherit;font-weight:600;cursor:pointer}.qz-properties-toggle .qz-note-tree-arrow{transform:rotate(-90deg)}.qz-properties-toggle .qz-note-tree-arrow[data-open]{transform:none}.qz-properties-body{display:grid;gap:8px;padding-block-end:10px}.qz-properties-table{width:100%;border-collapse:collapse}.qz-properties-table th,.qz-properties-table td{padding:3px 6px;vertical-align:middle;text-align:start}.qz-properties-table th{width:28%;color:var(--qz-muted);font-weight:400;overflow-wrap:anywhere}.qz-properties-actions{width:32px}.qz-property-value{width:100%;min-height:28px;padding:2px 6px;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--qz-text);font:inherit;text-align:start;overflow-wrap:anywhere;cursor:text}.qz-property-value:hover{border-color:var(--qz-border)}.qz-property-text{padding-inline:6px;overflow-wrap:anywhere}.qz-property-edit{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.qz-property-edit>.qz-input{flex:1 1 140px}.qz-property-chips{display:inline-flex;flex-wrap:wrap;gap:4px}.qz-property-chip{display:inline-flex;align-items:center;gap:2px;padding:0 8px;border-radius:999px;background:var(--qz-elevated);border:1px solid var(--qz-border)}.qz-property-chip-remove{display:inline-flex;padding:0;border:0;background:transparent;color:var(--qz-muted);cursor:pointer}.qz-property-chip-remove .qz-icon{width:12px;height:12px}.qz-property-status{max-width:260px}.qz-property-add{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-property-add .qz-field{flex:1 1 120px}.qz-property-add [role=alert]{flex-basis:100%;margin:0}.qz-move-dialog{width:min(640px,calc(100vw - 32px))}.qz-move-dialog p{margin:0}.qz-move-preview{max-height:30vh;margin:0;padding-inline-start:20px;overflow-y:auto;overflow-wrap:anywhere}@container qz-app (max-width: 900px){.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr)}}@container qz-app (max-width: 680px){.qz-notes-layout,.qz-note-create{grid-template-columns:minmax(0,1fr)}.qz-notes-layout:has(.qz-note-source){grid-template-rows:auto 1fr}.qz-note-browser{max-height:none}.qz-notes-layout[data-note-open]>.qz-note-browser{display:none}.qz-notes-layout[data-note-open]>.qz-notes-back{display:inline-flex}}", $g = '.qz-settings{display:grid;align-content:start;gap:20px;width:100%;max-width:1100px;min-width:0;container:qz-settings / inline-size}.qz-settings .qz-settings-grid,.qz-settings-fields{display:grid;align-items:start;gap:20px}.qz-settings-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))}.qz-settings-grid[data-empty]{align-items:start}.qz-settings-header{position:sticky;inset-block-start:0;z-index:2;padding-block:8px;background:var(--qz-canvas)}.qz-settings-header,.qz-settings-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.qz-settings-header{justify-content:space-between}.qz-settings-saved{font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-nav .qz-button[aria-current=true]{border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-onboarding{display:grid;gap:8px;padding-inline-start:20px;margin-block:0;list-style:decimal}.qz-settings-panel{display:grid;gap:12px;padding:16px}.qz-settings-panel .qz-settings-heading{justify-content:space-between}.qz-settings-panel .qz-settings-heading .qz-button{min-height:32px}.qz-settings-color-field{display:grid;gap:8px;min-width:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-color-mode{display:flex;align-items:end;gap:6px;min-width:0}.qz-settings-color-mode .qz-field{flex:1}.qz-settings-color-field input[type=color]{flex:none;width:40px;padding:4px;cursor:pointer}.qz-color-swatches{display:flex;flex-wrap:wrap;gap:7px}.qz-color-swatches button{width:32px;height:32px;padding:0;border:1px solid var(--qz-border);border-radius:8px;cursor:pointer}.qz-color-swatches button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px #000}.qz-settings-panel-preview{display:grid;gap:8px;min-width:0;padding:16px 20px;border:1px solid var(--qz-border);border-radius:8px;color:var(--qz-preview-text);background:var(--qz-preview-background);font-family:var(--qz-note-font, var(--font-body, sans-serif));font-size:var(--qz-note-text-size);line-height:var(--qz-note-line-height)}.qz-settings-panel-preview[data-preview-theme=light]{--qz-preview-background: #fff;--qz-preview-text: #20232a}.qz-settings-panel-preview[data-preview-theme=dark]{--qz-preview-background: #17191e;--qz-preview-text: #ececf0}.qz-settings-panel-preview>span{font-size:calc(13px * var(--qz-scale, 1))}@container qz-settings (min-width: 760px){.qz-settings .qz-settings-grid{grid-template-columns:minmax(0,1fr) minmax(260px,330px)}.qz-settings .qz-settings-grid[data-empty]{grid-template-columns:repeat(2,minmax(0,1fr))}}.qz-settings .qz-settings-folders,.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder,.qz-settings .qz-settings-migration,.qz-settings .qz-settings-notice{display:grid;min-width:0;gap:12px}.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder{padding:16px}.qz-settings .qz-settings-add p{margin-block-start:4px}.qz-settings .qz-settings-add .qz-input{width:100%}.qz-settings .qz-settings-add>.qz-button{justify-self:start}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-folder-controls,.qz-settings .qz-settings-actions,.qz-settings .qz-settings-check{display:flex;align-items:center}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-check{gap:10px}.qz-settings .qz-settings-heading h3,.qz-settings .qz-settings-add h3,.qz-settings .qz-settings-folder h4{margin:0;color:var(--qz-text);font-size:calc(15px * var(--qz-scale, 1));font-weight:650}.qz-settings .qz-settings-count{padding:1px 7px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-settings .qz-settings-folder-icon{display:grid;flex:none;width:36px;height:36px;place-items:center;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-settings .qz-settings-folder-identity>div{display:grid;min-width:0;gap:3px;overflow-wrap:anywhere}.qz-settings .qz-settings-folder-controls{justify-content:space-between;flex-wrap:wrap;gap:8px 12px;padding-block-start:10px;border-top:1px solid var(--qz-border)}.qz-settings .qz-settings-actions{flex-wrap:wrap;gap:4px}.qz-settings .qz-settings-check{min-height:32px;font-size:calc(13px * var(--qz-scale, 1));cursor:pointer}.qz-settings .qz-settings-check input{flex:none;accent-color:var(--qz-accent)}.qz-settings .qz-settings-toggle{display:inline-grid;align-items:center;justify-items:start;-webkit-appearance:none;-moz-appearance:none;appearance:none;width:34px;height:20px;padding:2px;margin:0;border:1px solid var(--qz-muted);border-radius:999px;background:var(--qz-elevated);cursor:inherit}.qz-settings .qz-settings-toggle:before{width:12px;height:12px;border-radius:50%;background:var(--qz-muted);content:""}.qz-settings .qz-settings-toggle:checked{justify-items:end;border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-settings .qz-settings-toggle:checked:before{background:var(--qz-accent)}.qz-settings .qz-settings-toggle:disabled{opacity:.6;cursor:default}@media (forced-colors: active){.qz-settings .qz-settings-toggle{display:inline-block;-webkit-appearance:auto;-moz-appearance:auto;appearance:auto;width:16px;height:16px}}.qz-settings .qz-settings-migration,.qz-settings .qz-settings-result{padding:12px;border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-canvas);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings .qz-settings-migration{gap:6px}.qz-settings .qz-settings-notice{gap:8px;overflow-wrap:anywhere}.qz-settings .qz-settings-migration-files{max-height:200px;margin:0;padding-inline-start:20px;overflow-y:auto;list-style:disc}.qz-settings .qz-button[data-destructive]{color:var(--qz-danger)}.qz-settings-disclosure{border-top:1px solid var(--qz-border);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-disclosure>summary{padding-block:8px;font-weight:650;cursor:pointer}.qz-column-list{display:grid;gap:8px;padding:0;list-style:none}.qz-column-row{display:flex;flex-wrap:wrap;align-items:end;gap:6px 10px}.qz-column-row .qz-field{flex:1 1 140px}.qz-column-row .qz-field>span{overflow-wrap:anywhere}.qz-column-row .qz-input,.qz-agent-prompt{width:100%}.qz-column-row .qz-settings-actions{align-items:end}.qz-column-row>.qz-stack{flex:1 1 160px;gap:4px}.qz-settings-board-folder h4{margin-block:0 6px}.qz-settings-panel h4{margin-block:8px 0}.qz-skills-list{display:grid;gap:10px;margin:0;padding:0;list-style:none}.qz-skills-item{display:flex;flex-wrap:wrap;align-items:start;justify-content:space-between;gap:8px 16px;padding-block:10px;border-top:1px solid var(--qz-border)}.qz-skills-item:first-child{border-top:0;padding-top:0}.qz-skills-item>[role=alertdialog]{flex-basis:100%}.qz-skills-text{flex:1 1 280px;min-width:0;overflow-wrap:anywhere}.qz-skills-text p{margin-block:4px 0}.qz-skills-editor .qz-field,.qz-skills-field{display:grid;gap:4px}.qz-skills-editor .qz-input{width:100%}.qz-skills-body{min-height:12em;resize:vertical}.qz-skills-editor [data-over]{color:var(--qz-danger)}', zt = [
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "tasks", label: "Tasks", icon: "board" },
  { id: "todos", label: "TODOs", icon: "checklist" },
  { id: "notes", label: "Notes", icon: "note" },
  { id: "settings", label: "Settings", icon: "settings" }
], mi = { small: "14px", medium: "16px", large: "19px" }, Bg = { compact: 1.45, normal: 1.65, relaxed: 1.9 }, Pg = { chat: "Back to Chat", tasks: "Back to board", todos: "Back to TODOs" };
function Jg() {
  const e = lo(), { preferences: t, status: n, ready: a, update: r } = Mg(e), [i, o] = N(null), [s, c] = N(null), [d, h] = N(null), [u, g] = N(null), [m, f] = N(null), [k, b] = N(0), [y, w] = N({}), [x, z] = N(/* @__PURE__ */ new Set()), C = H(!1), v = H(null);
  ne(() => {
    let B = !1, ge = !1, be;
    const me = async () => {
      if (!(B || ge)) {
        ge = !0, clearTimeout(be);
        try {
          const _e = await Oe(vi(e));
          B || f(_e);
        } catch {
          B || (be = setTimeout(() => void me(), 3e3));
        } finally {
          ge = !1;
        }
      }
    };
    return me(), window.addEventListener("focus", me), () => {
      B = !0, clearTimeout(be), window.removeEventListener("focus", me);
    };
  }, [e, k]);
  const R = i ?? (t.startOn === "last" ? t.lastTab : t.startOn);
  R === "chat" && (C.current = !0);
  const M = (m == null ? void 0 : m.filter((B) => B.companion)) ?? [], E = M.find((B) => B.id === t.workspaceId) ?? M[0], q = R === "notes" && d ? M.find((B) => B.id === d.workspaceId) ?? E : E, S = q ? t.folderAppearance[q.id] : void 0, $ = (q == null ? void 0 : q.id) ?? null, P = t.appearance, D = {
    "--qz-accent-override": xt(t.accent),
    "--qz-accent-foreground": Ic(t.accent),
    "--qz-note-heading-color": xt(P.headingColor),
    "--qz-note-line-color": xt(P.lineColor),
    "--qz-note-text-size": mi[t.noteTextSize],
    "--qz-note-raw-size": mi[t.rawTextSize],
    "--qz-note-line-height": Bg[t.noteLineHeight],
    "--qz-note-font": t.noteFont === "mono" ? "var(--mono, ui-monospace, monospace)" : void 0
  }, F = R === "settings" ? s === "board" : !(R === "todos" && t.todoScope === "all"), _ = (B) => {
    o(B), B !== "notes" && (h(null), g(null)), r({ lastTab: B });
  }, I = (B) => {
    var ge, be;
    return (be = (ge = v.current) == null ? void 0 : ge.querySelector(`#qz-tab-${B}`)) == null ? void 0 : be.focus();
  }, A = (B) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(B.key)) return;
    B.preventDefault();
    const ge = zt.findIndex((me) => me.id === R), be = B.key === "Home" ? zt[0] : B.key === "End" ? zt[zt.length - 1] : zt[(ge + (B.key === "ArrowRight" ? 1 : zt.length - 1)) % zt.length];
    _(be.id), I(be.id);
  }, O = (B) => {
    c(B), _("settings"), I("settings");
  }, K = (B) => {
    (R === "chat" || R === "tasks" || R === "todos") && g({ tab: R, workspaceId: t.workspaceId }), h(B), _("notes"), I("notes");
  }, J = () => {
    u && (r({ workspaceId: u.workspaceId }), _(u.tab), I(u.tab));
  }, te = (B) => {
    h(null), r({ workspaceId: B });
  }, [fe, he] = N(0), [qe, De] = N(0), Be = (B) => {
    "noteView" in B && De((ge) => ge + 1), r(B);
  }, Te = (B, ge = null) => {
    te(B.id), ge !== null && w((be) => ({ ...be, [B.uid]: ge })), _("chat"), I("chat"), he((be) => be + 1);
  }, Le = (B, ge) => w((be) => {
    if (be[B] !== ge) return be;
    const { [B]: me, ..._e } = be;
    return _e;
  }), j = () => O("folders");
  return /* @__PURE__ */ p(
    "div",
    {
      className: "qz-app",
      "data-note-heading-lines": P.headingLines,
      style: D,
      "data-contrast": t.highContrast ? "high" : void 0,
      "data-motion": t.motion,
      "data-interface-text": t.largerInterfaceText ? "large" : void 0,
      "data-accent": t.accent !== "theme" ? "custom" : void 0,
      children: [
        /* @__PURE__ */ l("style", { children: Fg }),
        /* @__PURE__ */ l("style", { children: Ig }),
        /* @__PURE__ */ l("style", { children: Og }),
        /* @__PURE__ */ l("style", { children: Lg }),
        /* @__PURE__ */ l("style", { children: $g }),
        /* @__PURE__ */ p("header", { className: "qz-header", children: [
          /* @__PURE__ */ p("div", { className: "qz-brand", children: [
            /* @__PURE__ */ l("span", { className: "qz-mark", children: /* @__PURE__ */ l(ee, { name: "gem" }) }),
            /* @__PURE__ */ l("h1", { children: "Quartizo" })
          ] }),
          /* @__PURE__ */ l("div", { className: "qz-tabs", ref: v, role: "tablist", "aria-label": "Quartizo", onKeyDown: A, children: zt.map((B) => /* @__PURE__ */ p(
            "button",
            {
              id: `qz-tab-${B.id}`,
              type: "button",
              role: "tab",
              "aria-selected": R === B.id,
              "aria-controls": "qz-panel",
              tabIndex: R === B.id ? 0 : -1,
              onClick: () => _(B.id),
              children: [
                /* @__PURE__ */ l(ee, { name: B.icon }),
                B.label
              ]
            },
            B.id
          )) }),
          /* @__PURE__ */ p("div", { className: "qz-workspace-slot", children: [
            !F && R === "todos" && /* @__PURE__ */ l("span", { className: "qz-muted qz-workspace-note", children: "Showing all folders" }),
            /* @__PURE__ */ p("label", { className: "qz-workspace qz-inline-field", "data-hidden": F ? void 0 : "", children: [
              (S == null ? void 0 : S.color) && S.color !== "theme" && /* @__PURE__ */ l(
                "span",
                {
                  "aria-hidden": "true",
                  className: "qz-folder-dot",
                  style: { backgroundColor: xt(S.color) }
                }
              ),
              /* @__PURE__ */ l("span", { children: "Workspace" }),
              /* @__PURE__ */ p(
                "select",
                {
                  className: "qz-input",
                  value: $ ?? "",
                  disabled: !M.length || !a,
                  title: q == null ? void 0 : q.name,
                  onChange: (B) => te(Number(B.currentTarget.value)),
                  children: [
                    !q && /* @__PURE__ */ l("option", { value: "", children: m === null ? "Loading folders…" : "No folders connected" }),
                    M.map((B) => {
                      var be;
                      const ge = (be = t.folderAppearance[B.id]) == null ? void 0 : be.emoji;
                      return /* @__PURE__ */ l("option", { value: B.id, children: ge ? `${ge} ${B.name}` : B.name }, B.id);
                    })
                  ]
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-content", id: "qz-panel", role: "tabpanel", "aria-labelledby": `qz-tab-${R}`, children: [
          n === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-notice qz-preference-notice", role: "status", children: "Quartizo can’t save preferences. Changes are kept until you close or reload this page." }),
          /* @__PURE__ */ p(ye, { children: [
            C.current && /* @__PURE__ */ l("div", { hidden: R !== "chat", children: /* @__PURE__ */ l(
              Tc,
              {
                api: e,
                active: R === "chat",
                ready: a,
                workspaces: m && M,
                workspaceId: (E == null ? void 0 : E.id) ?? null,
                conversations: t.conversations,
                onPreferencesChange: r,
                notes: y,
                onNoteDone: Le,
                unsavedNotes: x,
                onOpenNote: K,
                onSettings: j,
                focusRequest: fe,
                onManageSkills: () => O("skills")
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: R !== "tasks", children: /* @__PURE__ */ l(
              Pc,
              {
                api: e,
                active: R === "tasks",
                workspaceId: (E == null ? void 0 : E.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: j,
                onBoardSettings: () => O("board"),
                onOpenNote: K,
                onAskChat: Te
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: R !== "todos", children: /* @__PURE__ */ l(
              Yc,
              {
                api: e,
                active: R === "todos",
                workspaceId: (E == null ? void 0 : E.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: j,
                onOpenNote: K
              }
            ) }),
            /* @__PURE__ */ p("div", { className: "qz-notes-tab", hidden: R !== "notes", children: [
              u && /* @__PURE__ */ p("button", { className: "qz-button qz-return", type: "button", "data-variant": "quiet", onClick: J, children: [
                /* @__PURE__ */ l(ee, { name: "back" }),
                Pg[u.tab]
              ] }),
              /* @__PURE__ */ l(
                ug,
                {
                  api: e,
                  active: R === "notes",
                  workspaceId: $,
                  request: d,
                  preferences: t,
                  onPreferencesChange: r,
                  onSettings: j,
                  onAskChat: Te,
                  onUnsavedChange: z,
                  noteViewReset: qe
                }
              )
            ] }),
            R === "settings" && /* @__PURE__ */ l(
              xg,
              {
                api: e,
                preferences: t,
                onPreferencesChange: Be,
                status: n,
                section: s,
                onSectionChange: c,
                workspaceId: $,
                onWorkspaceChange: te,
                onWorkspacesChanged: () => b((B) => B + 1)
              }
            )
          ] })
        ] })
      ]
    }
  );
}
export {
  Jg as default
};
