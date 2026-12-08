var Ps = Object.defineProperty;
var Us = (e, t, n) => t in e ? Ps(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var sn = (e, t, n) => Us(e, typeof t != "symbol" ? t + "" : t, n);
import { jsx as l, jsxs as p, Fragment as Fe } from "react/jsx-runtime";
import { useNavigate as ia, ChatEmbed as js, useAppApi as Ws } from "@kirocrew/app-sdk";
import { useLayoutEffect as St, useRef as Z, useEffect as ee, useState as A, useId as rn, useCallback as $e, useMemo as je, useDeferredValue as Hs } from "react";
import { SegmentedControl as Js } from "@kirocrew/app-sdk/ui";
const sa = "quartizo-notes", Ks = "quartizo", Kn = "/api/chat/slots", Zs = "/api/chat?ws=1", Gs = 86400, Xs = 1800, ti = /^[0-9a-z]{1,64}$/, ni = /^quartizo-w([0-9a-z]{1,64})-[0-9a-z]+-[0-9a-z]{6}$/;
function Ys(e) {
  if (typeof e != "string" || !ti.test(e)) throw new Error(`invalid workspace uid: ${JSON.stringify(e)}`);
  return e;
}
function Vs(e, t = Date.now(), n = Math.random) {
  const a = Math.floor(n() * 2176782336).toString(36).padStart(6, "0");
  return `quartizo-w${Ys(e)}-${t.toString(36)}-${a}`;
}
function ai(e, t) {
  var n;
  return typeof e != "string" || typeof t != "string" || !ti.test(t) ? !1 : ((n = ni.exec(e)) == null ? void 0 : n[1]) === t;
}
function Qs(e) {
  return typeof e == "string" && ni.test(e);
}
const _a = {
  permission: "Quartizo does not have permission to use chat. Check its access in KiroCrew settings, then try again.",
  agent_unavailable: "The Notes agent is not available. Reinstall or re-enable it in KiroCrew, then start a new Conversation.",
  not_found: "This Conversation no longer exists. Start a new Conversation to continue.",
  unauthorized: "You are signed out of KiroCrew. Reload the page and sign in again.",
  context_rejected: "Quartizo could not share your folder with the agent, so nothing was sent. Try again in a moment.",
  timeout: "KiroCrew took too long to respond. Check your connection and try again.",
  unknown: "Something went wrong."
};
function eo(e) {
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
function Zn(e, t = {}) {
  const n = e, a = typeof (n == null ? void 0 : n.message) == "string" ? n.message : String(e), r = (s, c) => ({
    kind: s,
    ...c === void 0 ? {} : { status: c },
    message: s === "unknown" ? `${_a.unknown} ${a}` : _a[s]
  });
  if ((n == null ? void 0 : n.name) === "AppApiPermissionError") return r("permission");
  if ((n == null ? void 0 : n.name) === "AbortError" || (n == null ? void 0 : n.name) === "TimeoutError") return r("timeout");
  const i = typeof (n == null ? void 0 : n.status) == "number" ? n.status : void 0, o = eo(n == null ? void 0 : n.body);
  return o === "agent_choice_unavailable" || i === 409 && o === void 0 ? r("agent_unavailable", i) : o === "context_secret_shaped" || o === "context_not_queued" || o === "capacity_reached" ? r("context_rejected", i) : o === "slot_not_found" || i === 404 && t.missingIsNotFound !== !1 ? r("not_found", i) : r(i === 401 || o === "unauthorized" ? "unauthorized" : i === 403 ? "permission" : i === 408 || i === 504 ? "timeout" : "unknown", i);
}
function Wt(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function to(e) {
  const t = e.columns.map((n) => `${Wt(n.id)} (${Wt(n.label)})`).join(", ");
  return `Folder: ${Wt(e.path)}
Workspace name: ${Wt(e.name)}
Board columns, in order: ${t}

When you mention a note in a reply, write its path as an absolute path inside that folder, because only absolute paths there are clickable.`;
}
function no(e) {
  return `The person is referring to this note: ${Wt(e)}`;
}
function ao(e) {
  return `Quartizo turn: ${e}`;
}
const ro = /^[0-9a-f]{32}$/;
function io(e) {
  let t = 2166136261, n = 16777619;
  for (let a = 0; a < e.length; a++) {
    const r = e.charCodeAt(a);
    t = Math.imul(t ^ r, 16777619) >>> 0, n = Math.imul(n + r + 2654435769, 2246822507) >>> 0, n ^= n >>> 13;
  }
  return `${e.length.toString(36)}-${t.toString(36)}${(n >>> 0).toString(36)}`;
}
function fn(e, t) {
  return !e || !ai(e.key, t.uid) ? !0 : e.path !== t.path;
}
async function so(e, t) {
  const n = Vs(t), a = await e.post(Kn, {
    name: n,
    agent: sa,
    agent_kind: "template",
    app_agent_owner: "quartizo"
  }), r = a == null ? void 0 : a.key;
  if (!ai(r, t))
    throw new Error(`KiroCrew returned an unexpected Conversation key: ${JSON.stringify(r)}`);
  return r;
}
function oo(e) {
  const t = e;
  return !!(t && (t.running || t.stopping || t.pending_approval));
}
async function lo(e, t) {
  const { key: n, workspace: a, lastContext: r, note: i, message: o, meta: s, openTurn: c } = t;
  if (!Qs(n)) throw new Error(`refusing to use a key not named by Quartizo: ${JSON.stringify(n)}`);
  const d = encodeURIComponent(n);
  await e.get(`${Kn}/${d}?limit=1`);
  const h = (f, z) => e.post(`${Kn}/${d}/context`, { content: f, source: Ks, ...z ? { maxAge: z } : {} }), u = to(a), g = io(u);
  g !== r && await h(u), i && await h(no(i), Gs);
  let m = null;
  if (c) {
    try {
      const f = await c();
      typeof f == "string" && ro.test(f) && (m = f);
    } catch {
    }
    m && await h(ao(m), Xs).catch(() => {
    });
  }
  return await e.post(Zs, { message: o, slot: n, agent: sa, ...s ? { meta: s } : {} }), { context: g, turnId: m };
}
function Ca(e) {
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
function ri(e, t) {
  const n = Ca(e);
  if (n === null || !/[^/]\.md$/i.test(n) || /\/$/.test(e)) return null;
  let a = null;
  for (const r of t) {
    if (!r.companion) continue;
    const i = Ca(r.path);
    if (i === null) continue;
    const o = i === "/" ? "/" : i + "/";
    !n.startsWith(o) || n.length === o.length || (!a || i.length > a.root.length) && (a = { id: r.id, root: i });
  }
  return a ? { workspaceId: a.id, path: n.slice(a.root === "/" ? 1 : a.root.length + 1) } : null;
}
const ut = "/apps/quartizo/api", ii = 15e3, si = { id: "repair", label: "Needs a column" };
function Se(e) {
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
function Me(e, t = ii) {
  let n;
  const a = new Promise((r, i) => {
    n = setTimeout(() => i(new Error(`request timed out after ${Math.round(t / 1e3)} s`)), t);
  });
  return Promise.race([e, a]).finally(() => clearTimeout(n));
}
function kt(e) {
  const t = Object.entries(e).filter((n) => n[1] !== void 0 && n[1] !== "").map(([n, a]) => `${encodeURIComponent(n)}=${encodeURIComponent(a)}`);
  return t.length ? `?${t.join("&")}` : "";
}
async function oi(e) {
  return (await e.get(`${ut}/workspaces`)).workspaces;
}
async function co(e, t, n) {
  return (await e.post(`${ut}/workspaces`, n ? { path: t, name: n, companion: !0 } : { path: t, companion: !0 })).workspace;
}
async function uo(e, t, n, a) {
  return (await e.put(_e(t, "columns"), { columns: n, columnsVersion: a })).workspace;
}
async function ho(e, t, n = !1) {
  await e.del(`${ut}/workspaces/${t}${n ? "?deleteOldTasks=1" : ""}`);
}
const oa = `${ut}/companion`;
function qn(e) {
  return e.get(oa);
}
function po(e, t, n) {
  return e.put(`${ut}/workspaces/${t}/companion`, { enabled: n });
}
function la(e, t = {}) {
  const n = {};
  return t.workspaceId !== void 0 && (n.workspaceId = t.workspaceId), t.rebuild && (n.rebuild = !0), t.manual && (n.manual = !0), e.post(`${oa}/refresh`, n);
}
function fo(e, t) {
  return e.get(`${ut}/workspaces/${t}/board`);
}
function go(e, t, n) {
  return e.get(`${oa}/todos${kt({ workspace: n === void 0 ? void 0 : String(n), state: t })}`);
}
function mo(e, t) {
  const n = [], a = new Map(e.map((r) => [r.id, []]));
  a.set(si.id, n);
  for (const r of t) (a.get(r.lane) ?? n).push(r);
  return Object.fromEntries(a);
}
function ca(e) {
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
function bo(e, t = Date.now()) {
  if (!e) return "";
  if (e.state === "scanning") {
    if (!e.progress) return "Scan queued…";
    const { notes: a, rebuild: r } = e.progress;
    return `Scanning… ${a} ${a === 1 ? "note" : "notes"} read${r ? " (rebuild)" : ""}`;
  }
  if (!e.indexedAt) return "";
  const n = e.files ?? 0;
  return `${n} ${n === 1 ? "note" : "notes"} indexed ${vo(e.indexedAt, t)}`;
}
function vo(e, t) {
  const n = Math.max(0, Math.round((t - e) / 1e3));
  if (n < 5) return "just now";
  if (n < 60) return `${n} s ago`;
  const a = Math.round(n / 60);
  return a < 60 ? `${a} min ago` : new Date(e).toLocaleString();
}
function zo(e, t) {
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
function En(e) {
  return e.trim() || "(empty)";
}
function _e(e, t) {
  return `${ut}/workspaces/${e}/${t}`;
}
function Gn(e, t, n) {
  return e.get(_e(t, "source") + kt({ path: n }));
}
function ko(e, t) {
  return e.get(_e(t, "notes"));
}
function qo(e, t, n) {
  return e.get(_e(t, "backlinks") + kt({ path: n }));
}
function yo(e, t, n) {
  return e.post(_e(t, "notes"), { path: n });
}
function wo(e, t, n, a, r) {
  return e.put(_e(t, "source"), { path: n, content: a, expectedHash: r });
}
function xo(e, t, n) {
  return e.post(_e(t, "tickets"), n);
}
function _o(e, t, n, a) {
  return e.post(_e(t, "tickets/promote"), { path: n.path, expectedHash: n.hash, ...a === void 0 ? {} : { status: a } });
}
function li(e, t, n) {
  return e.post(_e(t, "tickets/move"), n);
}
function Co(e, t, n, a) {
  return e.post(_e(t.workspaceId, "todos/toggle"), {
    path: t.path,
    expectedHash: t.hash,
    markerStart: n.markerStart,
    line: n.line,
    column: n.column,
    checked: a
  });
}
function No(e, t, n, a = !1) {
  return e.post(_e(t, "tickets/rebalance"), { status: n, confirm: !0, reconcile: a });
}
function lt(e, t) {
  var n, a;
  return e != null && e.writeBlocked ? e.writeBlocked.message : e != null && e.migrationPending ? "Finish the old task migration in Settings before editing this workspace." : !e || e.state !== "ready" || e.complete !== !0 || e.retained || e.outdated || e.error ? "Wait for a complete, current index before editing. Refresh if needed." : t != null && t.status && ((n = e.maintenance) != null && n.includes(t.status)) ? "This column has unfinished order maintenance. Resume maintenance before moving cards." : t && (!t.hash || t.retained || (a = t.diagnostics) != null && a.some((r) => r.code !== "unconfigured_status")) ? "Repair or refresh this note before editing it." : null;
}
function Eo(e, t, n, a) {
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
function Ro(e, t) {
  return e.get(_e(t, "migration"));
}
function Ao(e, t, n, a = !1) {
  return e.post(_e(t, "migration"), { planHash: n, confirm: !0, ...a ? { acceptCurrent: !0 } : {} });
}
function So(e, t) {
  return e.get(_e(t, "legacy-tasks"));
}
function Do(e, t, n) {
  return e.post(_e(t, "tickets/demote"), { path: n.path, expectedHash: n.hash });
}
function To(e, t, n, a) {
  return e.post(_e(t, "turns"), { conversationKey: n }, a);
}
function ci(e, t, n, a, r) {
  return e.post(_e(t, `turns/${encodeURIComponent(n)}/end`), { paths: a, omitted: r });
}
function Na(e, t, n) {
  return e.get(_e(t, `turns/${encodeURIComponent(n)}/changes`));
}
function Ea(e, t, n, a = {}) {
  return e.get(_e(t, "history") + kt({
    path: n,
    limit: a.limit === void 0 ? void 0 : String(a.limit),
    before: a.before === void 0 ? void 0 : String(a.before)
  }));
}
function di(e, t, n, a) {
  return e.get(_e(t, "history/content") + kt({ hash: a, path: n }));
}
function da(e, t, n, a, r) {
  return e.post(_e(t, "history/restore"), { path: n, hash: a, expectedHash: r });
}
function Ra(e, t, n) {
  return e.put(_e(t, "keep-history"), { enabled: n });
}
function Mo(e, t, n) {
  return e.get(_e(t, "lint") + kt({ path: n }));
}
function Fo(e, t, n) {
  return e.get(_e(t, "properties") + kt({ path: n }));
}
function Aa(e, t, n) {
  return e.post(_e(t, "properties"), { set: {}, unset: [], ...n });
}
function Io(e, t, n, a, r) {
  return e.get(_e(t, "notes/move-preview") + kt({ path: n, newPath: a }), r);
}
function Oo(e, t, n, a) {
  return e.post(_e(t, "notes/delete"), { path: n, expectedHash: a });
}
function Lo(e, t, n) {
  return e.post(_e(t, "notes/move"), n);
}
const Bo = 1e3, $o = 4096;
function Ot(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : null;
}
function Po(e, t) {
  var i;
  if (e.role !== "user") return !1;
  const n = Ot(e.meta);
  if (t.sendId && (n == null ? void 0 : n.sendId) === t.sendId) return !0;
  const a = (i = t.message) == null ? void 0 : i.trim();
  if (!a || typeof e.content != "string") return !1;
  const r = e.content.trim();
  return r === a || r.endsWith(`
${a}`);
}
function Uo(e) {
  if (typeof e != "string" || !e.startsWith("/") || e.length > $o) return !1;
  for (let t = 0; t < e.length; t++) {
    const n = e.charCodeAt(t);
    if (n < 32 || n === 127 || n === 133 || n === 8232 || n === 8233) return !1;
  }
  return e.split("/").includes("..") ? !1 : !e.includes("[REDACTED") && !e.endsWith("...");
}
function jo(e, t, n) {
  var d;
  const a = /* @__PURE__ */ new Map();
  let r = -1;
  for (let h = e.length - 1; h >= 0; h--) {
    const u = Ot(e[h]);
    if (u && Po(u, n)) {
      r = h;
      break;
    }
  }
  if (r < 0) return { found: !1, paths: a, omitted: !1 };
  const i = t.map((h) => ({ id: h.workspaceId, path: h.root, companion: !0 })), o = /* @__PURE__ */ new Set();
  let s = !1, c = 0;
  for (const h of e.slice(r + 1)) {
    const u = Ot(h);
    if ((u == null ? void 0 : u.role) !== "assistant") continue;
    const g = Ot(u.meta);
    if (!g) continue;
    const m = g.file_changes_omitted_files;
    if (typeof m == "number" && m > 0 && (s = !0), !!Array.isArray(g.file_changes))
      for (const f of g.file_changes) {
        const z = (d = Ot(f)) == null ? void 0 : d.path;
        if (!Uo(z)) continue;
        const b = ri(z, i);
        if (!b) continue;
        const k = `${String(b.workspaceId)}\0${b.path}`;
        if (o.has(k)) continue;
        if (c >= Bo) {
          s = !0;
          continue;
        }
        o.add(k), c++;
        const w = a.get(b.workspaceId);
        w ? w.push(b.path) : a.set(b.workspaceId, [b.path]);
      }
  }
  return { found: !0, paths: a, omitted: s };
}
function Sa(e) {
  return e.source === "agent" ? "agent" : e.source === "during-agent" ? "during-agent" : "other";
}
function Wo(e) {
  return e.prevHash === null && e.hash === null ? null : { path: e.path, hash: e.prevHash, expectedHash: e.hash };
}
function Ho(e) {
  return e.prevHash === null && e.hash !== null;
}
function Jo(e) {
  const t = e == null ? void 0 : e.status;
  return typeof t == "number" ? t : void 0;
}
function Ko(e) {
  const t = e == null ? void 0 : e.body;
  if (!(typeof t != "string" || !t))
    try {
      const n = Ot(JSON.parse(t));
      return typeof (n == null ? void 0 : n.code) == "string" ? n.code : void 0;
    } catch {
      return;
    }
}
function Zo(e) {
  return Jo(e) === 409 && (Ko(e) ?? "conflict") === "conflict";
}
async function Go(e, t) {
  const n = [];
  for (const a of e) {
    const r = Wo(a);
    if (!r) {
      n.push({ path: a.path, status: "skipped", message: "Nothing to undo" });
      continue;
    }
    try {
      await t(r), n.push({ path: a.path, status: "restored" });
    } catch (i) {
      Zo(i) ? n.push({ path: a.path, status: "conflict", message: "The note changed since this list was made" }) : n.push({ path: a.path, status: "failed", message: i instanceof Error ? i.message : String(i) });
    }
  }
  return n;
}
function Xo(e) {
  const t = (o) => e.filter((s) => s.status === o).length, n = [], a = t("restored"), r = t("conflict"), i = t("failed");
  return a && n.push(`${a} restored`), r && n.push(`${r} changed since (not undone)`), i && n.push(`${i} failed`), n.join(", ") || "Nothing to undo";
}
const ui = 3e4;
class Kt extends Error {
  constructor(n, a, r = null) {
    super(a instanceof Error ? a.message : String(a));
    sn(this, "step");
    sn(this, "reason");
    /** A turn opened for this attempt, which the caller may close. */
    sn(this, "turnId");
    this.step = n, this.reason = a, this.turnId = r;
  }
}
function Yo() {
  return new Kt("check", Object.assign(new Error("Conversation replaced"), { status: 404 }));
}
const hi = "Quartizo doesn’t have permission to use chat yet. Open Quartizo on KiroCrew’s Apps page and choose “Approve new permissions”, then try again.", Vo = "KiroCrew didn’t confirm this message, so it may already have arrived. Check the Conversation before you retry.";
function Qo(e) {
  const t = e instanceof Kt ? e.step : void 0, n = Zn(e instanceof Kt ? e.reason : e, { missingIsNotFound: t !== "create" }), a = t === "send" && n.kind !== "permission" && (n.status === void 0 || n.status === 408 || n.status >= 500);
  return {
    ...n,
    uncertain: a,
    message: n.kind === "permission" ? hi : a ? Vo : n.message
  };
}
function el(e, t) {
  const n = () => ({ signal: AbortSignal.timeout(ui) });
  return {
    ...e,
    get: (a) => (t("check"), e.get(a, n())),
    post: (a, r) => (t(a.endsWith("/slots") ? "create" : a.endsWith("/context") ? "context" : "send"), e.post(a, r, n()))
  };
}
async function tl(e, t) {
  const { workspace: n, message: a, meta: r, note: i, onConversation: o, openTurn: s } = t, { uid: c, path: d } = n;
  let h = "create";
  const u = el(e, (m) => {
    h = m;
  });
  let g = null;
  try {
    let m = t.stored;
    (!m || fn(m, n)) && (m = { key: await so(u, c), path: d, context: "" }, o(m));
    const { key: f } = m, { context: z, turnId: b } = await lo(u, {
      key: f,
      workspace: n,
      lastContext: m.context || void 0,
      note: i,
      message: a,
      meta: r,
      ...s ? { openTurn: async () => g = await s(f) } : {}
    }), k = { ...m, context: z };
    return o(k), { ...k, turnId: b };
  } catch (m) {
    throw new Kt(h, m, g);
  }
}
async function Da(e, t) {
  const n = await e.get(
    `/api/chat/slots/${encodeURIComponent(t)}?limit=1`,
    { signal: AbortSignal.timeout(1e4) }
  ), a = Array.isArray(n == null ? void 0 : n.messages) && n.messages.length > 0 || (n == null ? void 0 : n.has_more) === !0;
  return { key: t, running: oo(n), hasMessages: a, error: null };
}
function nl(e, t, n) {
  if (!e || fn(e, t)) return "start";
  const a = (n == null ? void 0 : n.key) === e.key ? n : null;
  return a != null && a.hasMessages ? "embed" : e.context ? a ? "embed" : "checking" : "start";
}
const al = 2e4;
function rl(e, t, n) {
  return t.key !== e.key || t.running !== !1 ? !1 : e.sawRunning || n - e.sentAt >= al;
}
const il = [50, 200, 500];
async function sl(e, t, n, a) {
  let r = { found: !1, paths: /* @__PURE__ */ new Map(), omitted: !1 };
  for (const i of il) {
    const o = await e.get(
      `/api/chat/slots/${encodeURIComponent(t)}?limit=${i}`,
      { signal: AbortSignal.timeout(ui) }
    );
    if (r = jo(Array.isArray(o == null ? void 0 : o.messages) ? o.messages : [], n, a), r.found || (o == null ? void 0 : o.has_more) !== !0) break;
  }
  return r;
}
const ol = 1e4, ll = 3e3;
function cl(e, t) {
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
async function pi(e, t, n) {
  let a = [], r = !0;
  try {
    const i = await sl(e, t.key, n, t.marker);
    i.found && (a = i.paths.get(t.workspaceId) ?? [], r = i.omitted);
  } catch {
  }
  try {
    await ci(e, t.workspaceId, t.turnId, a, r);
  } catch {
  }
}
async function dl(e, t, n, a = {}) {
  const { signal: r, tailMs: i = ol, refetchMs: o = ll, now: s = Date.now, sleep: c = cl } = a, d = a.stoppedAt ?? s();
  await pi(e, t, n), r == null || r.throwIfAborted(), await c(d + i - s(), r), r == null || r.throwIfAborted();
  const h = await Na(e, t.workspaceId, t.turnId);
  return h.changes.length || o <= 0 ? h : (await c(o, r), r == null || r.throwIfAborted(), Na(e, t.workspaceId, t.turnId));
}
function ul(e, t) {
  return `${e.replace(/\/+$/, "")}/${t}`;
}
const fi = [
  "What on the board needs my attention next?",
  "Find my open TODOs and group them by theme.",
  "Create a ticket for something I need to do: "
];
function hl(e, t) {
  return !e.trim() || fi.some((n) => n === e) ? t : `${e.trimEnd()}

${t}`;
}
const gi = [
  { mode: "normal", label: "Normal", description: "The agent checks with you before doing anything" },
  {
    mode: "trust_reads",
    label: "Reads",
    description: "In this Conversation, the agent runs read-only shell commands on its own, but asks for everything else"
  },
  { mode: "trust", label: "Trust", description: "In this Conversation, the agent works without asking you first" },
  { mode: "yolo", label: "YOLO", description: "In every Conversation and every other KiroCrew chat, the agent works without asking you first" }
], pl = "/settings/security/approval", ua = 1e4;
function fl(e) {
  return (e == null ? void 0 : e.trust) === !0 || typeof (e == null ? void 0 : e.trust_scope) == "string" && e.trust_scope !== "" ? "trust" : (e == null ? void 0 : e.trust_reads) === !0 ? "trust_reads" : "normal";
}
function mi(e) {
  return e.yolo === !0 ? "yolo" : e.slot;
}
async function gl(e) {
  try {
    const t = await e.get(
      "/api/status",
      { signal: AbortSignal.timeout(ua) }
    ), n = Array.isArray(t == null ? void 0 : t.disabled_approval_modes) ? t.disabled_approval_modes.filter((a) => typeof a == "string") : [];
    return { yolo: typeof (t == null ? void 0 : t.yolo) == "boolean" ? t.yolo : null, blocked: n };
  } catch {
    return { yolo: null, blocked: [] };
  }
}
async function ml(e, t) {
  const [n, a] = await Promise.all([
    e.get("/api/chat/slots", { signal: AbortSignal.timeout(ua) }),
    gl(e)
  ]), r = Array.isArray(n) ? n.find((i) => typeof i == "object" && i !== null && i.key === t) : void 0;
  if (!r) throw new Error("KiroCrew did not list this Conversation.");
  return { slot: fl(r), ...a };
}
async function bl(e, t, n) {
  await e.post("/api/chat/mode", { mode: n, slot: t }, { signal: AbortSignal.timeout(ua) });
}
function vl(e) {
  var n;
  const t = typeof e == "object" && e !== null ? e.body : void 0;
  if (typeof t != "string") return "";
  try {
    const a = (n = JSON.parse(t)) == null ? void 0 : n.code;
    return typeof a == "string" ? a : "";
  } catch {
    return "";
  }
}
function zl(e) {
  const t = vl(e);
  return t === "session_approval_not_granted" ? "Open Quartizo on KiroCrew’s Apps page and approve its new permissions to change modes here." : t === "mode_disabled_by_policy" ? "KiroCrew’s security policy doesn’t allow that mode." : (typeof e == "object" && e !== null ? e.status : void 0) === 404 ? "KiroCrew doesn’t let Quartizo change this Conversation." : "Couldn’t change the approval mode. Try again.";
}
function kl(e, t) {
  const n = e ? mi(e) : null, a = (e == null ? void 0 : e.yolo) === !0, r = (e == null ? void 0 : e.blocked) ?? [], i = gi.filter((s) => !r.includes(s.mode) || s.mode === n).map((s) => {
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
const Ta = 6, wt = 8;
function ql(e) {
  return e.containerType !== "normal" || /layout|paint|strict|content/.test(e.contain) || e.transform !== "none" || e.filter !== "none" || e.perspective !== "none" || (e.backdropFilter ?? "none") !== "none" || /transform|filter|perspective/.test(e.willChange);
}
function yl(e) {
  const t = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  let n = !1;
  for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
    const r = getComputedStyle(a);
    if (n || (n = ql(r)), !n || r.overflowX === "visible" && r.overflowY === "visible") continue;
    const i = a.getBoundingClientRect();
    t.left = Math.max(t.left, i.left), t.top = Math.max(t.top, i.top), t.right = Math.min(t.right, i.right), t.bottom = Math.min(t.bottom, i.bottom);
  }
  return t;
}
function Ma(e, t) {
  const n = yl(t);
  t.style.maxWidth = `${Math.max(0, n.right - n.left - 2 * wt)}px`, t.style.maxHeight = `${Math.max(0, n.bottom - n.top - 2 * wt)}px`, t.style.left = "0px", t.style.top = "0px";
  const a = e.getBoundingClientRect(), r = t.getBoundingClientRect(), i = Math.max(n.left + wt, Math.min(a.left, n.right - r.width - wt)), o = a.top - Ta - r.height, s = o >= n.top + wt ? o : Math.min(a.bottom + Ta, n.bottom - r.height - wt);
  t.style.left = `${i - r.left}px`, t.style.top = `${Math.max(n.top + wt, s) - r.top}px`;
}
function wl(e, t, n) {
  St(() => {
    const a = t.current, r = n.current;
    if (!e || !a || !r) return;
    let i = "";
    const o = () => {
      const h = a.getBoundingClientRect(), u = `${h.left},${h.top},${h.width},${h.height},${window.innerWidth},${window.innerHeight}`;
      u !== i && (i = u, Ma(a, r));
    };
    Ma(a, r);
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
const xl = {
  gem: /* @__PURE__ */ l("path", { d: "M8 4h8l4.5 5L12 21 3.5 9 8 4Zm-4.5 5h17M8 4l1 5 3 12 3-12 1-5" }),
  chat: /* @__PURE__ */ l("path", { d: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" }),
  close: /* @__PURE__ */ l("path", { d: "M6 6l12 12M18 6 6 18" }),
  board: /* @__PURE__ */ p(Fe, { children: [
    /* @__PURE__ */ l("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M9 4v16m6-16v16M6 8h.1M12 8h.1m6 0h.1" })
  ] }),
  checklist: /* @__PURE__ */ l("path", { d: "m3 6 2 2 3-4m3 3h10M3 13l2 2 3-4m3 3h10M3 20h5m3 0h10" }),
  settings: /* @__PURE__ */ p(Fe, { children: [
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
  more: /* @__PURE__ */ p(Fe, { children: [
    /* @__PURE__ */ l("circle", { cx: "5", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "12", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "19", cy: "12", r: "1" })
  ] }),
  copy: /* @__PURE__ */ p(Fe, { children: [
    /* @__PURE__ */ l("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M16 4H6a2 2 0 0 0-2 2v10" })
  ] }),
  search: /* @__PURE__ */ p(Fe, { children: [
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
  rocket: /* @__PURE__ */ l("path", { d: "M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2m-1-4 4 4m-4-4c1-4 4-9 11-10-1 7-6 10-10 11m-3-5H4l2-3h4m4 4v3l-3 2v-4" })
};
function yn({ children: e, onSettings: t }) {
  return /* @__PURE__ */ p("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Connect a notes folder" }),
    /* @__PURE__ */ l("p", { children: e }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: t, children: "Connect a folder" })
  ] });
}
function ne({ name: e }) {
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
      children: xl[e]
    }
  );
}
function Ee({ failure: e }) {
  const t = Z(null);
  return ee(() => {
    var n, a;
    e && ((a = (n = t.current) == null ? void 0 : n.scrollIntoView) == null || a.call(n, { block: "nearest" }));
  }, [e]), e ? /* @__PURE__ */ l("div", { ref: t, role: "alert", className: "qz-notice qz-error", "data-code": e.code, children: e.message }) : null;
}
function _l({ label: e, icon: t = "more", children: n }) {
  const [a, r] = A(!1), i = Z(null);
  return ee(() => {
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
        children: /* @__PURE__ */ l(ne, { name: t })
      }
    ),
    a && /* @__PURE__ */ l("div", { className: "qz-menu-list qz-panel-surface", role: "group", "aria-label": e, children: n(() => r(!1)) })
  ] });
}
function Fa(e) {
  return e instanceof Element && !!e.closest('[role="alertdialog"]');
}
function ot({ label: e, onCancel: t, className: n = "qz-notice qz-stack", children: a }) {
  const r = Z(null), i = Z(t);
  return i.current = t, ee(() => {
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
function bi() {
  try {
    return window.localStorage;
  } catch {
    return;
  }
}
function ha() {
  const [e, t] = A(() => typeof document > "u" || document.visibilityState !== "hidden");
  return ee(() => {
    const n = () => t(document.visibilityState !== "hidden");
    return document.addEventListener("visibilitychange", n), () => document.removeEventListener("visibilitychange", n);
  }, []), e;
}
const Ia = { normal: "shield", trust_reads: "book", trust: "handshake", yolo: "rocket" }, Oa = { normal: "normal", trust_reads: "reads", trust: "trust", yolo: "yolo" }, Cl = 5e3;
function Nl({ api: e, slot: t, active: n, running: a, unsavedNotes: r, onPicked: i }) {
  const o = ia(), s = rn(), [c, d] = A(null), [h, u] = A(!1), [g, m] = A(!1), [f, z] = A(""), b = Z(null), k = Z(null), w = Z(null), _ = Z(!1);
  _.current = h;
  const y = Z(0), R = Z(0), v = $e(async () => {
    const x = ++y.current, q = R.current, I = () => x === y.current && q === R.current;
    try {
      const E = await ml(e, t);
      I() && d(E);
    } catch {
      I() && d(null);
    }
  }, [e, t]);
  ee(() => {
    n && v();
  }, [n, a, v]), ee(() => {
    if (!n || a !== !0) return;
    const x = window.setInterval(() => {
      v();
    }, Cl);
    return () => window.clearInterval(x);
  }, [n, a, v]), ee(() => {
    h && v();
  }, [h, v]), ee(() => {
    n || u(!1);
  }, [n]), ee(() => () => {
    _.current = !1;
  }, []), wl(h, k, w), ee(() => {
    if (!h) return;
    const x = (q) => {
      var I;
      q.target instanceof Node && ((I = b.current) != null && I.contains(q.target)) || u(!1);
    };
    return document.addEventListener("mousedown", x), () => document.removeEventListener("mousedown", x);
  }, [h]), ee(() => {
    if (!h) return;
    const x = (q) => {
      var M, W;
      const I = q.target, E = I instanceof Node && !!((M = b.current) != null && M.contains(I));
      q.key !== "Escape" || !(E || I === document.body) || (E && q.stopPropagation(), u(!1), z(""), (W = k.current) == null || W.focus());
    };
    return document.addEventListener("keydown", x, !0), () => document.removeEventListener("keydown", x, !0);
  }, [h]);
  const F = () => {
    var x;
    return [...((x = w.current) == null ? void 0 : x.querySelectorAll('[role="menuitemradio"]:not(:disabled)')) ?? []];
  };
  ee(() => {
    var q;
    if (!h) return;
    const x = F();
    (q = x.find((I) => I.getAttribute("aria-checked") === "true") ?? x[0]) == null || q.focus();
  }, [h]);
  const D = () => {
    u(!1), z("");
  }, N = c ? mi(c) : null, { rows: C, tabStop: O } = kl(c, r), j = async (x) => {
    if (x === N) {
      D(), i == null || i();
      return;
    }
    if (x === "yolo") {
      if (r) return;
      D(), o(pl);
      return;
    }
    R.current += 1, m(!0), z("");
    try {
      await bl(e, t, x), d((q) => ({ yolo: (q == null ? void 0 : q.yolo) ?? null, blocked: (q == null ? void 0 : q.blocked) ?? [], slot: x })), _.current && (D(), i == null || i());
    } catch (q) {
      z(zl(q));
    } finally {
      R.current += 1, m(!1);
    }
  }, $ = (x) => {
    const q = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[x.key], I = F();
    if (!I.length) return;
    const E = I.indexOf(document.activeElement);
    let M;
    q ? M = I[(E + q + I.length) % I.length] : x.key === "Home" ? M = I[0] : x.key === "End" && (M = I[I.length - 1]), M && (x.preventDefault(), M.focus());
  }, T = gi.find((x) => x.mode === N);
  return /* @__PURE__ */ p(
    "div",
    {
      ref: b,
      className: "qz-approval",
      onBlur: (x) => {
        var q;
        h && x.relatedTarget instanceof Node && !((q = b.current) != null && q.contains(x.relatedTarget)) && D();
      },
      children: [
        /* @__PURE__ */ p(
          "button",
          {
            ref: k,
            type: "button",
            className: "qz-approval-trigger",
            "aria-haspopup": "menu",
            "aria-expanded": h,
            "aria-controls": h ? s : void 0,
            "aria-label": `Approval mode: ${(T == null ? void 0 : T.label) ?? "unknown"}`,
            title: "Approval mode",
            onClick: () => {
              z(""), u((x) => !x);
            },
            children: [
              /* @__PURE__ */ l("span", { "data-mode": Oa[N ?? "normal"], children: /* @__PURE__ */ l(ne, { name: Ia[N ?? "normal"] }) }),
              (T == null ? void 0 : T.label) ?? "Approval mode"
            ]
          }
        ),
        h && /* @__PURE__ */ p("div", { ref: w, id: s, className: "qz-approval-list qz-panel-surface", children: [
          /* @__PURE__ */ l("div", { role: "menu", "aria-label": "Approval mode", "aria-busy": g, className: "qz-approval-choices", onKeyDown: $, children: C.map((x, q) => {
            const I = `${s}-${x.mode}`;
            return /* @__PURE__ */ p(
              "button",
              {
                type: "button",
                role: "menuitemradio",
                className: "qz-approval-option",
                "aria-checked": x.checked,
                "aria-label": x.label,
                "aria-describedby": I,
                disabled: x.held,
                tabIndex: q === O ? 0 : -1,
                onClick: () => {
                  g || j(x.mode);
                },
                children: [
                  /* @__PURE__ */ l("span", { "data-mode": Oa[x.mode], children: /* @__PURE__ */ l(ne, { name: Ia[x.mode] }) }),
                  /* @__PURE__ */ p("span", { className: "qz-approval-text", children: [
                    /* @__PURE__ */ l("strong", { children: x.label }),
                    /* @__PURE__ */ l("small", { id: I, children: x.description })
                  ] }),
                  x.checked && /* @__PURE__ */ l(ne, { name: "check" })
                ]
              },
              x.mode
            );
          }) }),
          (c == null ? void 0 : c.yolo) === !0 && /* @__PURE__ */ l("p", { className: "qz-approval-note", children: "YOLO is on for every Conversation. Turn it off in KiroCrew to choose a mode for this one." }),
          c && c.yolo === null && /* @__PURE__ */ l("p", { className: "qz-approval-note", children: "Quartizo can’t tell whether YOLO is on in KiroCrew. If it is, it overrides the choice here." }),
          !c && /* @__PURE__ */ l("p", { className: "qz-approval-note", children: "Quartizo couldn’t read this Conversation’s mode." }),
          f && /* @__PURE__ */ l("p", { className: "qz-approval-error", role: "alert", children: f })
        ] })
      ]
    }
  );
}
const El = 2e3, Rn = 3;
function La(e) {
  let t = 0, n = 0, a = 0;
  for (let i = 0; i < e.length; i++) {
    const o = e.charCodeAt(i);
    o === 13 ? e.charCodeAt(i + 1) === 10 ? (t++, i++) : a++ : o === 10 && n++;
  }
  const r = (t ? 1 : 0) + (n ? 1 : 0) + (a ? 1 : 0);
  return r === 0 ? "none" : r > 1 ? "mixed" : t ? "CRLF" : n ? "LF" : "CR";
}
function Rl(e) {
  return e.charCodeAt(0) === 65279 ? e.slice(1) : e;
}
function Xn(e) {
  const t = Rl(e).replace(/\r\n?/g, `
`);
  if (t === "") return [];
  const n = t.split(`
`);
  return n[n.length - 1] === "" && n.pop(), n;
}
function Al(e, t, n) {
  const a = e.length, r = t.length;
  if (a === 0) return t.map(() => "add");
  if (r === 0) return e.map(() => "del");
  const i = Math.min(a + r, n), o = i + 1, s = new Int32Array(2 * i + 3), c = [];
  let d = -1;
  for (let m = 0; m <= i && d < 0; m++) {
    c.push(s.slice(o - m, o + m + 1));
    for (let f = -m; f <= m; f += 2) {
      let z = f === -m || f !== m && s[o + f - 1] < s[o + f + 1] ? s[o + f + 1] : s[o + f - 1] + 1, b = z - f;
      for (; z < a && b < r && e[z] === t[b]; )
        z++, b++;
      if (s[o + f] = z, z >= a && b >= r) {
        d = m;
        break;
      }
    }
  }
  if (d < 0) return null;
  const h = [];
  let u = a, g = r;
  for (let m = d; m > 0; m--) {
    const f = c[m], z = u - g, b = z === -m || z !== m && f[z - 1 + m] < f[z + 1 + m] ? z + 1 : z - 1, k = f[b + m], w = k - b;
    for (; u > k && g > w; )
      h.push("same"), u--, g--;
    h.push(u === k ? "add" : "del"), u = k, g = w;
  }
  for (; u > 0 && g > 0; )
    h.push("same"), u--, g--;
  return h.reverse();
}
function Sl(e, t) {
  const n = [], a = e.charCodeAt(0) === 65279, r = t.charCodeAt(0) === 65279;
  a !== r && n.push(r ? "Byte order mark added" : "Byte order mark removed");
  const i = La(e), o = La(t);
  i !== o && i !== "none" && o !== "none" && n.push(`Line endings changed from ${i} to ${o}`);
  const s = (c) => /[\r\n]$/.test(c);
  return e !== "" && t !== "" && s(e) !== s(t) && n.push(s(t) ? "Final newline added" : "Final newline removed"), n;
}
function Dl(e, t, n = El) {
  const a = Sl(e, t), r = Xn(e), i = Xn(t);
  let o = 0;
  for (; o < r.length && o < i.length && r[o] === i[o]; ) o++;
  let s = 0;
  for (; s < r.length - o && s < i.length - o && r[r.length - 1 - s] === i[i.length - 1 - s]; ) s++;
  const c = Al(r.slice(o, r.length - s), i.slice(o, i.length - s), n);
  if (!c) return { tooDifferent: !0, notes: a };
  const d = [...Array(o).fill("same"), ...c, ...Array(s).fill("same")], h = [];
  let u = 0, g = 0, m = 0, f = 0;
  for (const k of d)
    k === "same" ? (h.push({ kind: "same", text: r[u], oldLine: u + 1, newLine: g + 1 }), u++, g++) : k === "del" ? (h.push({ kind: "del", text: r[u], oldLine: u + 1 }), u++, f++) : (h.push({ kind: "add", text: i[g], newLine: g + 1 }), g++, m++);
  const z = [];
  let b = 0;
  for (; b < h.length; ) {
    for (; b < h.length && h[b].kind === "same"; ) b++;
    if (b >= h.length) break;
    const k = Math.max(0, b - Rn);
    let w = b, _ = b;
    for (; w < h.length && w - _ <= Rn * 2; )
      h[w].kind !== "same" && (_ = w), w++;
    const y = Math.min(h.length, _ + Rn + 1), R = h.slice(k, y), v = R[0];
    z.push({
      oldStart: v.oldLine ?? Ba(R, "oldLine"),
      newStart: v.newLine ?? Ba(R, "newLine"),
      lines: R
    }), b = y;
  }
  return { tooDifferent: !1, hunks: z, added: m, removed: f, notes: a };
}
function Ba(e, t) {
  for (const n of e) if (n[t] !== void 0) return n[t];
  return 0;
}
const Jt = 18, $a = 20, Tl = 300, Ml = 360;
function Fl(e) {
  if (e.tooDifferent) return [];
  const t = [];
  for (const n of e.hunks) {
    const a = n.lines.filter((i) => i.kind !== "add").length, r = n.lines.filter((i) => i.kind !== "del").length;
    t.push({ kind: "hunk", text: `@@ -${n.oldStart},${a} +${n.newStart},${r} @@` });
    for (const i of n.lines) t.push({ kind: i.kind, text: i.text, oldLine: i.oldLine, newLine: i.newLine });
  }
  return t;
}
function Il(e, t, n, a = Jt) {
  const r = Math.min(n, Math.max(0, Math.floor(e / a) - $a)), i = Math.min(n, Math.ceil((e + t) / a) + $a);
  return [r, Math.max(r, i)];
}
const Ol = { same: " ", add: "+", del: "−", hunk: "", plain: "" }, Pa = { same: "", add: "Added: ", del: "Removed: ", hunk: "", plain: "" };
function Ll({ row: e }) {
  return /* @__PURE__ */ p("div", { className: "qz-diff-row", "data-kind": e.kind, style: { height: Jt }, children: [
    e.kind !== "hunk" && e.kind !== "plain" && /* @__PURE__ */ p(Fe, { children: [
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.oldLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-sign", "aria-hidden": "true", children: Ol[e.kind] })
    ] }),
    e.kind === "plain" && /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
    /* @__PURE__ */ p("span", { className: "qz-diff-text", children: [
      Pa[e.kind] && /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: Pa[e.kind] }),
      e.text || " "
    ] })
  ] });
}
function An({ rows: e, label: t, height: n = Ml }) {
  const [a, r] = A(0), i = e.length > Tl, o = Math.min(n, e.length * Jt + 2), [s, c] = i ? Il(a, n, e.length) : [0, e.length];
  return /* @__PURE__ */ l(
    "div",
    {
      className: "qz-diff qz-mono",
      role: "region",
      "aria-label": t,
      tabIndex: 0,
      style: { maxHeight: n, height: i ? n : o },
      onScroll: i ? (h) => r(h.currentTarget.scrollTop) : void 0,
      children: /* @__PURE__ */ l("div", { className: "qz-diff-body", style: i ? { height: e.length * Jt, position: "relative" } : void 0, children: /* @__PURE__ */ l("div", { style: i ? { position: "absolute", top: s * Jt, left: 0, minWidth: "100%" } : void 0, children: e.slice(s, c).map((h, u) => /* @__PURE__ */ l(Ll, { row: h }, s + u)) }) })
    }
  );
}
function Ua(e) {
  return Xn(e).map((t, n) => ({ kind: "plain", text: t, newLine: n + 1 }));
}
function vi({ oldText: e, newText: t, diff: n, label: a = "Changes", height: r }) {
  const i = je(() => n ?? Dl(e, t), [n, e, t]), o = je(() => Fl(i), [i]);
  return /* @__PURE__ */ p("div", { className: "qz-diff-view qz-stack", children: [
    i.notes.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-diff-notes qz-muted", children: i.notes.map((s) => /* @__PURE__ */ l("li", { children: s }, s)) }),
    i.tooDifferent ? /* @__PURE__ */ p(Fe, { children: [
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Too different to compare, showing both versions." }),
      /* @__PURE__ */ p("div", { className: "qz-diff-both", children: [
        /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "Before" }),
          /* @__PURE__ */ l(An, { rows: Ua(e), label: `${a}: before`, height: r })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "After" }),
          /* @__PURE__ */ l(An, { rows: Ua(t), label: `${a}: after`, height: r })
        ] })
      ] })
    ] }) : o.length === 0 ? /* @__PURE__ */ l("p", { className: "qz-muted", children: "No line changes." }) : /* @__PURE__ */ l(An, { rows: o, label: `${a}: ${i.added} added, ${i.removed} removed`, height: r })
  ] });
}
const Bl = !0, ja = 2 * 1024 * 1024, $l = 50;
function Pl(e) {
  const t = Se(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content (too large, pruned, or history was off)." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function Wa(e) {
  return e.added === null || e.removed === null ? "" : `+${e.added} −${e.removed}`;
}
function Ul(e) {
  return e.prevHash === null && e.hash === null ? "created and deleted" : e.prevHash === null ? "created" : e.hash === null ? "deleted" : "";
}
function jl() {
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
const Wl = {
  restored: "Undone",
  conflict: "Not undone: the note changed since",
  failed: "Undo failed",
  skipped: "Nothing to undo"
};
function Hl({ api: e, workspaceId: t, change: n, showDiff: a, lint: r, outcome: i, busy: o, onOpen: s, onUndo: c }) {
  const [d, h] = A(!1), [u, g] = A(null), m = Z(!1), [f, z] = A(!1), b = `qz-change-${n.firstVersionId}`;
  ee(() => {
    if (!d || m.current) return;
    if (m.current = !0, n.prevHash && !n.beforeAvailable || n.hash && !n.afterAvailable) {
      g({ state: "unavailable", message: "Quartizo did not keep the content of one side (too large, pruned, or history was off), so there is no diff." });
      return;
    }
    let R = !1, v = !1;
    g({ state: "loading" });
    const F = (D) => D ? di(e, t, n.path, D).then((N) => N.content) : Promise.resolve("");
    return Promise.all([F(n.prevHash), F(n.hash)]).then(([D, N]) => {
      R || (v = !0, D.length > ja || N.length > ja ? g({ state: "unavailable", message: "This note is too large to compare here." }) : g({ state: "ready", oldText: D, newText: N }));
    }, (D) => {
      R || (v = !0, g({ state: "unavailable", message: Pl(D) }));
    }), () => {
      R = !0, v || (m.current = !1);
    };
  }, [e, n, d, t]);
  const k = Ul(n), w = r ?? [], _ = (i == null ? void 0 : i.status) === "restored", y = !_ && !(n.prevHash === null && n.hash === null);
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
          onClick: () => h((R) => !R),
          children: /* @__PURE__ */ l(ne, { name: d ? "up" : "down" })
        }
      ) : null,
      /* @__PURE__ */ l("span", { className: "qz-mono qz-change-path", title: n.path, children: n.path }),
      k && /* @__PURE__ */ l("span", { className: "qz-muted", children: k }),
      Wa(n) && /* @__PURE__ */ l("span", { className: "qz-mono qz-change-counts", "aria-label": `${n.added} lines added, ${n.removed} removed`, children: Wa(n) }),
      w.length > 0 && /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button qz-change-lint",
          "data-variant": "quiet",
          "aria-expanded": f,
          "aria-label": `${w.length} ${w.length === 1 ? "problem" : "problems"} found in ${n.path}`,
          title: "Problems found in this note",
          onClick: () => z((R) => !R),
          children: /* @__PURE__ */ l(jl, {})
        }
      ),
      /* @__PURE__ */ p("span", { className: "qz-change-actions", children: [
        n.hash !== null && !_ && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: s, children: "Open in Notes" }),
        y && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: o, onClick: c, children: "Undo this note" })
      ] })
    ] }),
    n.summaries.length > 0 && /* @__PURE__ */ l("p", { className: "qz-muted qz-change-summary", children: n.summaries.join(" · ") }),
    i && /* @__PURE__ */ p("p", { className: "qz-change-outcome", "data-status": i.status, role: "status", children: [
      Wl[i.status],
      i.status === "failed" && i.message ? `: ${i.message}` : ""
    ] }),
    f && w.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-change-findings", children: w.map((R, v) => /* @__PURE__ */ p("li", { "data-severity": R.severity, children: [
      /* @__PURE__ */ p("span", { className: "qz-mono", children: [
        R.line,
        ":",
        R.col
      ] }),
      " ",
      R.message,
      " ",
      /* @__PURE__ */ p("span", { className: "qz-muted", children: [
        "(",
        R.code,
        ")"
      ] })
    ] }, v)) }),
    a && d && /* @__PURE__ */ l("div", { id: b, className: "qz-change-diff", children: !u || u.state === "loading" ? /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading diff…" }) : u.state === "unavailable" ? /* @__PURE__ */ l("p", { className: "qz-muted", children: u.message }) : /* @__PURE__ */ l(vi, { oldText: u.oldText, newText: u.newText, label: n.path }) })
  ] });
}
function Jl({
  api: e,
  workspaceId: t,
  workspaceName: n,
  data: a,
  showDiff: r = Bl,
  onOpenNote: i,
  onClose: o
}) {
  const s = Z(null), c = Z(o);
  c.current = o;
  const [d, h] = A({}), [u, g] = A(!1), [m, f] = A(""), [z, b] = A(null), [k, w] = A({});
  ee(() => {
    var j;
    const C = s.current;
    if (!C) return;
    const O = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return C.open || (j = C.showModal) == null || j.call(C), () => {
      C.open && C.close(), O != null && O.isConnected && O.focus();
    };
  }, []), ee(() => {
    let C = !1;
    const O = a.changes.filter((j) => j.hash !== null).slice(0, $l);
    return (async () => {
      for (const j of O)
        try {
          const $ = await Mo(e, t, j.path);
          if (C) return;
          $.findings.length && w((T) => ({ ...T, [j.path]: $.findings }));
        } catch ($) {
          const T = Se($);
          if (C || T.status === 404 && !T.code) return;
        }
    })(), () => {
      C = !0;
    };
  }, [e, a, t]);
  const _ = a.changes.filter((C) => Sa(C) === "agent"), y = a.changes.filter((C) => Sa(C) !== "agent"), R = _.filter((C) => {
    var O;
    return ((O = d[C.path]) == null ? void 0 : O.status) !== "restored";
  }), v = (C) => da(e, t, C.path, C.hash, C.expectedHash), F = async (C) => {
    g(!0), f("");
    try {
      const O = await Go(C, v);
      h((j) => ({ ...j, ...Object.fromEntries(O.map(($) => [$.path, $])) })), f(Xo(O));
    } finally {
      g(!1);
    }
  }, D = (C, O) => {
    const j = C.filter(Ho).map(($) => $.path);
    j.length ? b({ label: O, files: j, run: () => void F(C) }) : F(C);
  }, N = (C) => /* @__PURE__ */ l(
    Hl,
    {
      api: e,
      workspaceId: t,
      change: C,
      showDiff: r,
      lint: k[C.path],
      outcome: d[C.path],
      busy: u,
      onOpen: () => i(C.path),
      onUndo: () => D([C], `Undo ${C.path}`)
    },
    C.path
  );
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: s,
      className: "qz-changes-dialog",
      "aria-labelledby": "qz-changes-title",
      onCancel: (C) => {
        C.preventDefault(), z || c.current();
      },
      children: /* @__PURE__ */ p("div", { className: "qz-stack", children: [
        /* @__PURE__ */ p("div", { className: "qz-changes-heading", children: [
          /* @__PURE__ */ p("h2", { id: "qz-changes-title", children: [
            "Changed notes in ",
            n
          ] }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": "Close", onClick: () => c.current(), children: /* @__PURE__ */ l(ne, { name: "close" }) })
        ] }),
        a.turn.omitted && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "KiroCrew listed only some of the files, so some changes below “Changed while the Notes agent was working” may be the Notes agent’s." }),
        _.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-labelledby": "qz-changes-agent", children: [
          /* @__PURE__ */ p("div", { className: "qz-changes-group", children: [
            /* @__PURE__ */ l("h3", { id: "qz-changes-agent", children: "Notes agent" }),
            /* @__PURE__ */ l(
              "button",
              {
                type: "button",
                className: "qz-button",
                disabled: u || R.length === 0,
                onClick: () => D(R, "Undo all of the Notes agent’s changes"),
                children: "Undo all"
              }
            )
          ] }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: _.map(N) })
        ] }),
        y.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-labelledby": "qz-changes-during", children: [
          /* @__PURE__ */ l("h3", { id: "qz-changes-during", children: "Changed while the Notes agent was working" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "These may be the Notes agent’s shell commands, or edits made elsewhere (Kiro Notes, an editor, sync). Undo all leaves them alone." }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: y.map(N) })
        ] }),
        a.changes.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No notes changed." }),
        /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", "aria-live": "polite", children: u ? "Undoing…" : m }),
        z && /* @__PURE__ */ p(ot, { label: z.label, onCancel: () => b(null), children: [
          /* @__PURE__ */ l("p", { children: z.files.length === 1 ? "This note was created during the turn. Undoing deletes it:" : "These notes were created during the turn. Undoing deletes them:" }),
          /* @__PURE__ */ l("ul", { children: z.files.map((C) => /* @__PURE__ */ l("li", { className: "qz-mono", children: C }, C)) }),
          /* @__PURE__ */ p("div", { className: "qz-actions", children: [
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: () => {
              const C = z;
              b(null), C.run();
            }, children: z.files.length === 1 ? "Delete and undo" : "Delete them and undo" }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => b(null), children: "Cancel" })
          ] })
        ] })
      ] })
    }
  );
}
const Kl = 5e3, Ha = "That Conversation was deleted in KiroCrew. Your next message starts a new one.";
function Zl({ workspaces: e, workspaceId: t, active: n, ready: a, onSettings: r, focusRequest: i, ...o }) {
  const s = Z(/* @__PURE__ */ new Set()), c = e == null ? void 0 : e.find((d) => d.id === t);
  return n && a && c && s.current.add(c.uid), !e || !a ? /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: e ? "Loading preferences…" : "Loading folders…" }) : c ? /* @__PURE__ */ l(Fe, { children: e.filter((d) => s.current.has(d.uid)).map((d) => /* @__PURE__ */ l("div", { hidden: d !== c, children: /* @__PURE__ */ l(
    Gl,
    {
      ...o,
      workspace: d,
      workspaces: e,
      active: n && d === c,
      focusRequest: d === c ? i : void 0
    }
  ) }, d.uid)) }) : /* @__PURE__ */ l(yn, { onSettings: r, children: "The Notes agent works in one Workspace at a time. Connect a folder of Markdown files to start." });
}
function Gl({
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
  focusRequest: h = 0
}) {
  var V, le;
  const { uid: u } = n, g = ha(), m = r[u], f = o[u], [z, b] = A(""), [k, w] = A(!1), [_, y] = A(null), [R, v] = A(null), [F, D] = A(""), [N, C] = A(0), [O, j] = A(!1), [$, T] = A(!1), [x, q] = A(null), [I, E] = A(!1), [M, W] = A(!1), H = Z(null), te = Z(0), ue = Z(null), fe = Z(null), we = Z(null), Re = Z(!1), Ae = Z(0), Pe = Z(Promise.resolve()), Te = Z(null), U = Z({ workspace: n, stored: m, note: f });
  St(() => {
    U.current = { workspace: n, stored: m, note: f };
  });
  const B = Z([]);
  B.current = a.filter((P) => P.companion).map((P) => ({ workspaceId: P.id, root: P.path }));
  const ge = $e((P) => {
    P && (H.current === P && (H.current = null), pi(e, P, B.current));
  }, [e]);
  ee(() => () => {
    var P;
    return (P = ue.current) == null ? void 0 : P.abort();
  }, []);
  const ve = Z(() => {
  });
  ve.current = (P) => {
    var qe;
    const re = H.current;
    if (!re || P.key !== re.key) return;
    if (P.running === !0) {
      re.sawRunning = !0;
      return;
    }
    const me = Date.now();
    if (!rl(re, P, me)) return;
    H.current = null, W(!1);
    const Y = te.current;
    (qe = ue.current) == null || qe.abort();
    const Ne = new AbortController();
    ue.current = Ne, dl(e, re, B.current, { stoppedAt: me, signal: Ne.signal }).then((et) => {
      ue.current === Ne && (ue.current = null), !(Ne.signal.aborted || te.current !== Y || !et.changes.length) && q({ workspaceId: re.workspaceId, data: et });
    }, () => {
    });
  };
  const se = nl(m, n, R), he = m && !fn(m, n) ? m.key : null, ze = (R == null ? void 0 : R.key) === he ? R : null, Le = $e((P) => {
    U.current = { ...U.current, stored: P }, i({ conversations: { [u]: P } });
  }, [i, u]), ie = $e((P) => {
    var re, me;
    ((re = U.current.stored) == null ? void 0 : re.key) === P && (((me = H.current) == null ? void 0 : me.key) === P && (ge(H.current), W(!1)), v(null), j(!1), Le({ key: "", path: U.current.workspace.path, context: "" }));
  }, [ge, Le]);
  ee(() => {
    if (!t && !M || !g || !he) return;
    let P = !1, re;
    const me = async () => {
      if (!Ae.current)
        try {
          const Y = await Da(e, he);
          if (P) return;
          Ae.current || (v(Y), ve.current(Y));
        } catch (Y) {
          if (P) return;
          const Ne = Zn(Y);
          if (!Ae.current) {
            if (Ne.kind === "not_found") {
              ie(he), D(Ha);
              return;
            }
            v((qe) => ({ key: he, running: null, hasMessages: (qe == null ? void 0 : qe.key) === he && qe.hasMessages, error: Ne }));
          }
        }
      P || (re = setTimeout(() => void me(), Kl));
    };
    return me(), () => {
      P = !0, clearTimeout(re);
    };
  }, [t, e, ie, he, N, M, g]), ee(() => {
    var P;
    Re.current && (Re.current = !1, t && ((P = se === "embed" ? we.current : fe.current) == null || P.focus()));
  }, [t, se, he]);
  const He = Z(h);
  ee(() => {
    if (!t || h === He.current || se !== "start" && se !== "embed") return;
    let P = 0, re = 0;
    const me = () => {
      var Ne, qe;
      const Y = se === "start" ? fe.current : (Ne = we.current) == null ? void 0 : Ne.querySelector("textarea");
      if (Y) {
        He.current = h, Y.focus();
        return;
      }
      ++re < 30 ? P = requestAnimationFrame(me) : (He.current = h, (qe = we.current) == null || qe.focus());
    };
    return me(), () => cancelAnimationFrame(P);
  }, [t, h, se]);
  const Ce = async (P, re, me) => {
    var Tt;
    const { workspace: Y, stored: Ne, note: qe } = U.current;
    y((Ie) => Ie && P.includes(Ie.message) ? null : Ie), D(""), te.current += 1, (Tt = ue.current) == null || Tt.abort(), ue.current = null, q(null), E(!1), ge(H.current);
    const et = !!Y.companion && Y.keepHistory !== !1, qt = (Ie, L) => {
      H.current = { turnId: Ie, workspaceId: Y.id, key: L, marker: { sendId: re == null ? void 0 : re.sendId, message: P }, sentAt: Date.now(), sawRunning: !1 }, W(!0);
    };
    let tt = (Ne == null ? void 0 : Ne.key) ?? "";
    try {
      if (me && ((Ne == null ? void 0 : Ne.key) !== me || fn(Ne, Y))) throw Yo();
      const Ie = await tl(e, {
        workspace: Y,
        stored: Ne,
        message: P,
        meta: re,
        note: qe === void 0 ? void 0 : ul(Y.path, qe),
        openTurn: et ? (L) => To(e, Y.id, L, { signal: AbortSignal.timeout(ii) }).then((ae) => ae.turnId) : void 0,
        onConversation: (L) => {
          var ae;
          L.context && ((ae = U.current.stored) == null ? void 0 : ae.key) !== L.key || (tt = L.key, Le(L));
        }
      });
      Ie.turnId && qt(Ie.turnId, Ie.key), v({ key: Ie.key, running: !0, hasMessages: !0, error: null }), y((L) => L && P.includes(L.message) ? null : L), b((L) => L.trim() === P ? "" : L), qe !== void 0 && s(u, qe);
    } catch (Ie) {
      const L = Qo(Ie), ae = Ie instanceof Kt ? Ie.turnId : null;
      throw ae && (L.uncertain && tt ? qt(ae, tt) : ci(e, Y.id, ae, [], !1).catch(() => {
      })), L.kind === "not_found" ? (ie(me ?? tt), Te.current = { message: P, meta: re }, b(P), D(Ha)) : y({ message: P, meta: re, failure: L }), Ie;
    }
  }, be = (P, re, me = null) => {
    Ae.current += 1, w(!0);
    const Y = Pe.current.then(() => Ce(P, re, me)).finally(() => {
      Ae.current -= 1, Ae.current || w(!1), C((Ne) => Ne + 1);
    });
    return Pe.current = Y.catch(() => {
    }), Y;
  }, Be = () => {
    var me;
    const P = z.trim();
    if (!P || Ae.current) return;
    const re = ((me = Te.current) == null ? void 0 : me.message) === P ? Te.current.meta : void 0;
    be(P, re).then(() => {
      Te.current = null, b(""), Re.current = !0;
    }, () => {
    });
  }, Oe = () => {
    !_ || Ae.current || (se === "embed" ? be(_.message, _.meta, he).catch(() => {
    }) : Be());
  }, Ze = (P) => {
    P.key !== "Enter" || P.shiftKey || P.nativeEvent.isComposing || P.keyCode === 229 || (P.preventDefault(), Be());
  }, We = async () => {
    var P;
    if (!(!he || $ || Ae.current)) {
      T(!0);
      try {
        const re = await Da(e, he);
        if (re.running) {
          v(re), j(!1), D("The agent is still working. Wait for it to finish, then start a new chat.");
          return;
        }
      } catch (re) {
        const me = Zn(re);
        if (me.kind !== "not_found" && (ze == null ? void 0 : ze.running) !== null) {
          v({ key: he, running: null, hasMessages: (ze == null ? void 0 : ze.hasMessages) ?? !1, error: me });
          return;
        }
      } finally {
        T(!1);
      }
      Ae.current || ((P = U.current.stored) == null ? void 0 : P.key) !== he || (Re.current = !0, y(null), D(""), b(""), Te.current = null, ie(he));
    }
  }, J = (P) => {
    const re = ri(P, a.map((me) => ({ id: me.id, path: me.path, companion: !!me.companion })));
    if (!re) {
      D("Quartizo can only open Markdown notes inside a connected Workspace.");
      return;
    }
    D(""), d(re);
  }, X = ((V = ze == null ? void 0 : ze.error) == null ? void 0 : V.kind) === "permission", de = !!ze && ze.running === null, S = k || (ze == null ? void 0 : ze.running) === !0, Q = f !== void 0 && c.has(`${n.id}:${f}`), oe = `The Notes agent is given this folder’s path, ${n.path}, and its board columns.`, pe = /* @__PURE__ */ p("div", { className: "qz-chat-above", children: [
    x && /* @__PURE__ */ p("div", { className: "qz-notice qz-chat-message qz-chat-changes", role: "status", children: [
      /* @__PURE__ */ p("span", { children: [
        "Changed ",
        x.data.changes.length,
        " ",
        x.data.changes.length === 1 ? "note" : "notes",
        x.data.turn.omitted && /* @__PURE__ */ l("span", { className: "qz-muted", children: " (KiroCrew listed only some of the files)" }),
        " · ",
        /* @__PURE__ */ l("button", { type: "button", className: "qz-link-button", onClick: () => E(!0), children: "Review" })
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss changed notes",
          onClick: () => {
            E(!1), q(null);
          },
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    F && /* @__PURE__ */ p("div", { className: "qz-notice qz-chat-message", role: "status", children: [
      /* @__PURE__ */ l("span", { children: F }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss message",
          onClick: () => D(""),
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    _ && /* @__PURE__ */ p("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": _.failure.kind, children: [
      /* @__PURE__ */ l("p", { children: _.failure.message }),
      se === "embed" && /* @__PURE__ */ l("blockquote", { className: "qz-chat-failed", "aria-label": "Unconfirmed message", children: _.message }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: k || se !== "embed" && !z.trim(), onClick: Oe, children: "Retry" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: k, onClick: () => y(null), children: "Dismiss" })
      ] })
    ] }),
    f !== void 0 && /* @__PURE__ */ p("div", { className: "qz-stack qz-chat-note", children: [
      /* @__PURE__ */ p("div", { className: "qz-chat-chip", children: [
        /* @__PURE__ */ l(ne, { name: "note" }),
        /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: f, children: f }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            disabled: k,
            "aria-label": `Remove ${f} from the next message`,
            title: "Remove note",
            onClick: () => s(u, f),
            children: /* @__PURE__ */ l(ne, { name: "close" })
          }
        )
      ] }),
      Q && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "This note has unsaved changes. The agent sees only what is saved on disk." })
    ] })
  ] });
  return /* @__PURE__ */ p("section", { className: "qz-chat qz-stack", "aria-label": `Chat in ${n.name}`, children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading qz-chat-heading", children: [
      /* @__PURE__ */ p("div", { children: [
        /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Chat" }),
        /* @__PURE__ */ p("p", { className: "qz-section-description qz-chat-workspace", title: oe, children: [
          "Working in ",
          /* @__PURE__ */ l("strong", { children: n.name }),
          /* @__PURE__ */ p("span", { className: "qz-visually-hidden", children: [
            ". ",
            oe
          ] })
        ] })
      ] }),
      he && /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: S || $ || O,
          title: S ? "Wait for the agent to finish before starting a new chat" : "Start a new Conversation in this Workspace",
          onClick: () => j(!0),
          children: [
            /* @__PURE__ */ l(ne, { name: "plus" }),
            "New chat"
          ]
        }
      ),
      O && he && /* @__PURE__ */ p(ot, { label: "Start a new Conversation", className: "qz-notice qz-stack qz-chat-confirm", onCancel: () => j(!1), children: [
        /* @__PURE__ */ p("p", { children: [
          "Start a new Conversation in ",
          n.name,
          "? The current one stays in KiroCrew’s chat list."
        ] }),
        de && /* @__PURE__ */ l("p", { role: "status", children: "Quartizo can’t check whether the agent is still working. If it is, it keeps working in the old Conversation." }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "primary",
              disabled: S || $,
              onClick: () => void We(),
              children: "Start new chat"
            }
          ),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: $, onClick: () => j(!1), children: "Cancel" })
        ] })
      ] })
    ] }),
    I && x && /* @__PURE__ */ l(
      Jl,
      {
        api: e,
        workspaceId: x.workspaceId,
        workspaceName: ((le = a.find((P) => P.id === x.workspaceId)) == null ? void 0 : le.name) ?? n.name,
        data: x.data,
        onOpenNote: (P) => {
          E(!1), d({ workspaceId: x.workspaceId, path: P });
        },
        onClose: () => E(!1)
      }
    ),
    X ? /* @__PURE__ */ p("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": "permission", children: [
      /* @__PURE__ */ l("p", { children: hi }),
      /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => C((P) => P + 1), children: "Check again" }) })
    ] }) : de && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "Quartizo can’t check whether the agent is still working. You can start a new chat, but a running reply would continue in the old Conversation." }),
    se === "checking" && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading Conversation…" }),
    se === "embed" && he && !X && /* @__PURE__ */ l(
      "div",
      {
        ref: we,
        className: "qz-chat-embed qz-panel-surface",
        role: "region",
        "aria-label": `Conversation in ${n.name}`,
        tabIndex: -1,
        children: /* @__PURE__ */ l(
          js,
          {
            slotKey: he,
            agent: sa,
            frameless: !0,
            startAtBottom: !0,
            onFileOpen: J,
            aboveComposer: pe,
            placeholder: `Message the Notes agent in ${n.name}`,
            composerControls: /* @__PURE__ */ l(
              Nl,
              {
                api: e,
                slot: he,
                active: t && g,
                running: (ze == null ? void 0 : ze.running) ?? null,
                unsavedNotes: c.size > 0,
                onPicked: () => {
                  var P, re;
                  return (re = (P = we.current) == null ? void 0 : P.querySelector("textarea")) == null ? void 0 : re.focus();
                }
              }
            ),
            onSend: (P, re) => be(P, re, he)
          },
          he
        )
      }
    ),
    se === "start" && /* @__PURE__ */ p("div", { className: "qz-chat-start", children: [
      /* @__PURE__ */ p("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "chat" }) }),
        /* @__PURE__ */ l("h2", { children: "Chat with the Notes agent" }),
        /* @__PURE__ */ l("p", { children: "Ask about the notes, tickets and TODOs in this Workspace." }),
        /* @__PURE__ */ l("div", { className: "qz-actions qz-chat-suggestions", role: "group", "aria-label": "Suggestions", children: fi.map((P) => /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: k, onClick: () => {
          var re;
          b((me) => hl(me, P)), (re = fe.current) == null || re.focus();
        }, children: P.replace(/: $/, "…") }, P)) })
      ] }),
      pe,
      /* @__PURE__ */ p("form", { className: "qz-chat-composer qz-panel-surface", onSubmit: (P) => {
        P.preventDefault(), Be();
      }, children: [
        /* @__PURE__ */ l(
          "textarea",
          {
            ref: fe,
            className: "qz-input",
            rows: 3,
            value: z,
            readOnly: k,
            "aria-label": `Message the Notes agent in ${n.name}`,
            "aria-describedby": `qz-chat-keys-${n.id}`,
            placeholder: "Ask about your notes, tickets or TODOs…",
            onChange: (P) => b(P.target.value),
            onKeyDown: Ze
          }
        ),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("span", { id: `qz-chat-keys-${n.id}`, className: "qz-muted qz-note-message qz-chat-keys", children: "Enter sends · Shift+Enter adds a line" }),
          /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", role: "status", children: k ? "Sending…" : "" }),
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: k || !z.trim(), children: "Send" })
        ] })
      ] })
    ] })
  ] });
}
function zi({ workspace: e, variant: t, onAsk: n }) {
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
        /* @__PURE__ */ l(ne, { name: "chat" }),
        "Ask in Chat"
      ]
    }
  );
}
const ki = "/md-notebook";
function Xl(e) {
  return (e.split("/").pop() ?? e).replace(/\.md$/i, "");
}
const Sn = "#6757c7", qi = {
  headingColor: "theme",
  headingLines: "theme",
  lineColor: "theme"
};
function zt(e) {
  return e === "accent" ? "accent" : typeof e == "string" && /^#[\da-f]{6}$/i.test(e) ? e : "theme";
}
function yi(e) {
  return e === "all" || e === "none" ? e : "theme";
}
function bt(e) {
  if (e !== "theme")
    return e === "accent" ? "var(--qz-accent)" : e;
}
function Dn(e) {
  const t = e / 255;
  return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4;
}
function Yn(e, t, n) {
  return 0.2126 * Dn(e) + 0.7152 * Dn(t) + 0.0722 * Dn(n);
}
function Yl(e) {
  if (!e.startsWith("#")) return;
  const t = parseInt(e.slice(1, 3), 16), n = parseInt(e.slice(3, 5), 16), a = parseInt(e.slice(5, 7), 16);
  return Yn(t, n, a) >= Math.sqrt(1.05 * 0.05) - 0.05 ? "#000" : "#fff";
}
const Vl = 1500, Ql = 3e3;
function wi(e, t, n) {
  const [a, r] = A(null), [i, o] = A(null);
  return ee(() => {
    if (!t) return;
    let s = !1;
    return qn(e).then((c) => {
      s || (r(c.workspaces.filter((d) => d.workspace.companion)), o(c.available ? null : { message: c.error ?? "The Markdown index is unavailable." }));
    }).catch((c) => !s && o(Se(c))), () => {
      s = !0;
    };
  }, [e, t, n]), { companions: a, failure: i };
}
function xi(e, t, n, a, r, i, o) {
  const s = ha(), [c, d] = A(null), h = (c == null ? void 0 : c.key) === n ? c.data : null, [u, g] = A(null), [m, f] = A(0), [z, b] = A(!1), k = Z(r), w = Z(i), _ = Z(o);
  k.current = r, w.current = i, _.current = o, ee(() => {
    d(null), g(null);
  }, [n]), ee(() => {
    if (!t || !s) return;
    let v = !1, F, D, N;
    const C = async () => {
      let O = !1;
      try {
        const j = await Me(qn(e));
        if (v) return;
        if (!j.available) throw new Error(j.error ?? "The Markdown index is unavailable.");
        const $ = j.workspaces.filter(({ workspace: E }) => E.companion), T = $.filter(({ workspace: E }) => a === void 0 || E.id === a), x = Object.fromEntries(T.map(({ workspace: E, index: M }) => [E.id, M]));
        O = T.some(({ index: E }) => E.state === "scanning");
        const q = JSON.stringify($.map(({ workspace: E, index: M }) => [E.id, E.columnsVersion, M.indexedAt])), I = JSON.stringify(x);
        if (D !== q) {
          const E = await Me(k.current());
          if (v) return;
          d({ key: n, data: E }), D = q, N = void 0;
        } else if (N !== I) {
          const E = _.current;
          d((M) => (M == null ? void 0 : M.key) === n ? { key: n, data: E(M.data, x) } : M), N = I;
        }
        g(null), b(!1);
      } catch (j) {
        v || (g(Se(j)), b(!1));
      }
      v || (F = setTimeout(C, O ? Vl : Ql));
    };
    return C(), () => {
      v = !0, clearTimeout(F);
    };
  }, [t, e, s, n, m, a]);
  const y = $e(async () => {
    b(!0);
    try {
      await Me(w.current()), g(null), f((v) => v + 1);
    } catch (v) {
      g(Se(v));
    } finally {
      b(!1);
    }
  }, []), R = $e(() => {
    b(!0), f((v) => v + 1);
  }, []);
  return { data: h, failure: u, busy: z, refresh: y, reload: R };
}
function _i({ statuses: e }) {
  const t = Date.now(), n = e.map((a) => bo(a, t)).filter(Boolean);
  return /* @__PURE__ */ l("span", { className: "qz-index", role: "status", children: n.length > 0 && /* @__PURE__ */ p(Fe, { children: [
    /* @__PURE__ */ l("span", { className: "qz-dot", "data-attention": e.some((a) => a.state === "scanning" || !!ca(a)) }),
    n.join(" · ")
  ] }) });
}
function Ci({ statuses: e, names: t, onSettings: n }) {
  const a = new Set(e.map((i, o) => {
    const s = ca(i);
    return s && (t != null && t[o]) ? `${t[o]}: ${s}` : s;
  }).filter(Boolean)), r = e.some((i) => i.state === "stale" || i.state === "error");
  return /* @__PURE__ */ l(Fe, { children: [...a].map((i) => /* @__PURE__ */ p("div", { role: "note", className: "qz-notice qz-notice-action", children: [
    /* @__PURE__ */ l("span", { children: i }),
    r && n && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: n, children: "Check folders in Settings" })
  ] }, i)) });
}
function ec() {
  const [e, t] = A("");
  return ee(() => {
    if (!e) return;
    const n = setTimeout(() => t(""), 4e3);
    return () => clearTimeout(n);
  }, [e]), [e, t];
}
function Ni({ path: e, compact: t = !1 }) {
  const n = Xl(e), [a, r] = A("idle");
  ee(() => {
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
  return /* @__PURE__ */ p(Fe, { children: [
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
          /* @__PURE__ */ l(ne, { name: a === "copied" ? "check" : "copy" }),
          (!t || a !== "idle") && (a === "copied" ? "Copied" : a === "failed" ? "Copy failed" : "Copy name")
        ]
      }
    ),
    /* @__PURE__ */ l("span", { className: "qz-visually-hidden", role: "status", children: a === "copied" ? "Note name copied." : a === "failed" ? "Could not copy note name." : "" })
  ] });
}
function tc(e, t) {
  return e === "unconfigured_status" ? t ? `no column for “${t}”` : "needs a column" : e.replace(/_/g, " ");
}
function nc(e) {
  var i;
  const t = e.active ?? !0, { companions: n, failure: a } = wi(e.api, t, e.workspaceId), r = (i = n == null ? void 0 : n.find((o) => o.workspace.id === e.workspaceId)) == null ? void 0 : i.workspace;
  return a && !n ? /* @__PURE__ */ l(Ee, { failure: a }) : n ? /* @__PURE__ */ p("div", { className: "qz-stack qz-tasks-view", children: [
    /* @__PURE__ */ l(Ee, { failure: a }),
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: /* @__PURE__ */ p("div", { children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Tasks" }),
      /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Plan and track tickets stored in your notes." })
    ] }) }),
    n.length === 0 && /* @__PURE__ */ l(yn, { onSettings: e.onSettings, children: "Tickets are Markdown notes. Connect a folder of Markdown files to plan and track them here." }),
    n.length > 0 && !r && !a && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the selected folder…" }),
    n.map(({ workspace: o }) => /* @__PURE__ */ l("div", { hidden: o.id !== (r == null ? void 0 : r.id), children: /* @__PURE__ */ l(
      sc,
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
const ac = [
  ["progress", "Checklist progress"],
  ["path", "Note path"],
  ["badges", "Ticket badges"]
];
function Ei({ preferences: e, onPreferencesChange: t, workspace: n }) {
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
      ac.map(([a, r]) => /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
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
function pa(e) {
  const [t, n] = A(!1), [a, r] = A(null), i = Z(!0), o = Z(!1);
  ee(() => (i.current = !0, () => {
    i.current = !1;
  }), []);
  const s = async (d) => {
    if (o.current) return !1;
    o.current = !0, n(!0), r(null);
    try {
      return await Me(d()), i.current && e(), !0;
    } catch (h) {
      if (i.current) {
        const u = Se(h);
        u.status === 409 && (u.message += " Refresh to review the current file, then retry your change."), (u.message.includes("timed out") || !u.status) && (u.message += " The result may be unknown; refresh and check the file before retrying."), r(u);
      }
      return !1;
    } finally {
      o.current = !1, i.current && n(!1);
    }
  }, c = $e(() => r(null), []);
  return { pending: t, failure: a, run: s, clear: c };
}
const rc = new Intl.Collator(void 0, { numeric: !0, sensitivity: "base" });
function ic(e) {
  return e ? { "--qz-status": e } : void 0;
}
function Ri({ name: e, appearance: t }) {
  const n = t && bt(t.color);
  return /* @__PURE__ */ p("span", { className: "qz-folder-label", style: n ? { "--qz-folder-label-color": n } : void 0, children: [
    n && /* @__PURE__ */ l("span", { className: "qz-folder-label-dot", "aria-hidden": "true" }),
    (t == null ? void 0 : t.emoji) && /* @__PURE__ */ l("span", { "aria-hidden": "true", children: t.emoji }),
    e
  ] });
}
function sc(e) {
  var Oe, Ze, We, J, X, de;
  const { api: t, workspace: n, active: a, preferences: r } = e, i = n.id, o = ia(), { data: s, failure: c, busy: d, refresh: h, reload: u } = xi(
    t,
    a,
    String(i),
    i,
    () => fo(t, i),
    () => la(t, { workspaceId: i, manual: !0 }),
    (S, Q) => ({ ...S, index: Q[String(i)] ?? S.index })
  ), g = pa(u), [m, f] = ec(), z = (s == null ? void 0 : s.workspace.columns) ?? n.columns, { laneSort: b, hideEmptyLanes: k } = r, w = je(() => {
    const S = mo(z, (s == null ? void 0 : s.tickets) ?? []);
    for (const Q of z)
      b[`${i}:${Q.id}`] === "title" && S[Q.id].sort((oe, pe) => rc.compare(oe.title, pe.title));
    return S;
  }, [z, s, b, i]), [_, y] = A(!1), R = Z(null), [v, F] = A(!1);
  ee(() => {
    F(!1);
  }, [k]);
  const D = z.filter((S) => w[S.id].length === 0).length, N = [
    ...z.filter((S) => !k || v || w[S.id].length > 0),
    ...w.repair.length > 0 ? [si] : []
  ], C = Z(null), O = Z(null), [j, $] = A({ start: !1, end: !1 }), T = !!s && N.length > 0;
  ee(() => {
    const S = C.current;
    if (!S) return;
    const Q = () => {
      const pe = Math.abs(S.scrollLeft) > 1, V = S.scrollWidth - S.clientWidth - Math.abs(S.scrollLeft) > 1;
      $((le) => le.start === pe && le.end === V ? le : { start: pe, end: V });
    };
    Q(), S.addEventListener("scroll", Q, { passive: !0 });
    const oe = typeof ResizeObserver > "u" ? null : new ResizeObserver(Q);
    return oe == null || oe.observe(S), () => {
      S.removeEventListener("scroll", Q), oe == null || oe.disconnect();
    };
  }, [T, N.length]);
  const [x, q] = A(null), [I, E] = A(null), [M, W] = A(null), H = Z(null);
  ee(() => {
    var S;
    M && ((S = H.current) == null || S.focus());
  }, [M]);
  const [te, ue] = A(!1), fe = !a || !!c || d || g.pending || te || !!lt(s == null ? void 0 : s.index), [we, Re] = A(""), Ae = ((Oe = z.find((S) => S.id === we)) == null ? void 0 : Oe.id) ?? ((Ze = s == null ? void 0 : s.index.maintenance) == null ? void 0 : Ze[0]) ?? z[0].id, [Pe, Te] = A(!1), [U, B] = A(!1), [ge, ve] = A(!1), se = s ? [s.index] : [], he = $e((S) => {
    Re(S), ve(!0);
  }, []), [ze, Le] = A(null);
  ee(() => {
    var Q;
    if (!ze || fe || !s) return;
    const S = Array.from(((Q = C.current) == null ? void 0 : Q.querySelectorAll("[data-note-path]")) ?? []).find((oe) => oe.dataset.notePath === ze);
    S == null || S.focus(), Le(null);
  }, [ze, fe, s]);
  const ie = (S, Q, oe) => {
    var V;
    if (fe || lt(s == null ? void 0 : s.index, S) || !s || (V = s.index.maintenance) != null && V.includes(Q)) return;
    const pe = b[`${i}:${Q}`] === "title";
    pe && S.lane === Q || g.run(() => li(t, i, Eo(s.tickets, S, Q, pe ? void 0 : oe))).then((le) => {
      var re;
      if (!le) return;
      Le(S.path);
      const P = ((re = z.find((me) => me.id === Q)) == null ? void 0 : re.label) ?? Q;
      f(S.lane === Q ? `Reordered “${S.title}”.` : `Moved “${S.title}” to ${P}.`);
    });
  }, He = (S) => () => {
    g.clear(), f(S), W(null), u();
  }, Ce = (S, Q) => {
    var V;
    const oe = O.current;
    if (fe || !oe || Q === "repair" || oe.lane === Q && b[`${i}:${Q}`] === "title") return;
    S.preventDefault(), S.stopPropagation();
    const pe = ((V = S.target.closest("li[data-ticket-path]")) == null ? void 0 : V.getAttribute("data-ticket-path")) ?? void 0;
    q((le) => (le == null ? void 0 : le.lane) === Q && le.before === pe ? le : { lane: Q, before: pe });
  }, be = (S, Q, oe) => {
    S.preventDefault(), S.stopPropagation();
    const pe = O.current;
    if (O.current = null, q(null), !pe || (oe == null ? void 0 : oe.path) === pe.path) return;
    const V = oe && b[`${i}:${Q}`] !== "title" ? w[Q].filter((le) => le.path !== pe.path).findIndex((le) => le.path === oe.path) : void 0;
    V !== void 0 && V < 0 || ie(pe, Q, V);
  }, Be = (S) => {
    var re, me;
    const Q = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"], oe = S.target;
    if (!oe.hasAttribute("data-lane")) return;
    const pe = Number(oe.dataset.lane), V = Number(oe.dataset.index);
    if (!Q.includes(S.key) || Number.isNaN(pe) || Number.isNaN(V)) return;
    let le = pe, P = V;
    if (S.key === "ArrowUp" && (P = Math.max(0, V - 1)), S.key === "ArrowDown" && (P = V + 1), S.key === "Home" && (P = 0), S.key === "End" && (P = Number.MAX_SAFE_INTEGER), S.key === "ArrowLeft" || S.key === "ArrowRight") {
      const Y = S.key === "ArrowLeft" ? -1 : 1;
      do
        le += Y;
      while (le >= 0 && le < N.length && w[N[le].id].length === 0);
      if (le < 0 || le >= N.length) return;
    }
    P = Math.min(P, w[N[le].id].length - 1), S.preventDefault(), (me = (re = C.current) == null ? void 0 : re.querySelector(`[data-lane="${le}"][data-index="${P}"]`)) == null || me.focus();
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
            "aria-expanded": M === "create",
            onClick: () => {
              y(!1), W(M === "create" ? null : "create");
            },
            disabled: g.pending || te,
            children: [
              /* @__PURE__ */ l(ne, { name: "plus" }),
              "New ticket"
            ]
          }
        ),
        /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "aria-expanded": M === "promote",
            onClick: () => {
              y(!1), W(M === "promote" ? null : "promote");
            },
            disabled: g.pending || te,
            children: [
              /* @__PURE__ */ l(ne, { name: "note" }),
              "Use existing note"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ p(
          "button",
          {
            ref: R,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": _,
            "aria-controls": `qz-board-view-${i}`,
            onClick: () => {
              W(null), y((S) => !S);
            },
            onKeyDown: (S) => {
              S.key === "Escape" && _ && (S.stopPropagation(), y(!1));
            },
            children: [
              /* @__PURE__ */ l(ne, { name: "settings" }),
              "View"
            ]
          }
        ),
        /* @__PURE__ */ l(_l, { label: "More actions", children: (S) => /* @__PURE__ */ p(Fe, { children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            S(), e.onSettings();
          }, children: "Customize columns" }),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              disabled: fe,
              onClick: () => {
                S(), ve(!0);
              },
              children: "Rebalance…"
            }
          ),
          /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            S(), o(ki);
          }, children: [
            /* @__PURE__ */ l(ne, { name: "external" }),
            "Open Kiro Notes"
          ] }),
          /* @__PURE__ */ l(zi, { workspace: (s == null ? void 0 : s.workspace) ?? n, variant: "quiet", onAsk: () => {
            S(), e.onAskChat((s == null ? void 0 : s.workspace) ?? n);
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
        hidden: !_,
        onKeyDown: (S) => {
          var Q;
          S.key === "Escape" && (S.stopPropagation(), y(!1), (Q = R.current) == null || Q.focus());
        },
        children: /* @__PURE__ */ l(Ei, { preferences: r, onPreferencesChange: e.onPreferencesChange, workspace: (s == null ? void 0 : s.workspace) ?? n })
      }
    ),
    ["create", "promote"].map((S) => /* @__PURE__ */ l("div", { hidden: M !== S, children: /* @__PURE__ */ l(lc, { mode: S, api: t, workspace: n, columns: z, firstField: M === S ? H : void 0, disabled: !a || !!c || d || g.pending || !!lt(s == null ? void 0 : s.index), maintenance: (s == null ? void 0 : s.index.maintenance) ?? [], onBusy: ue, onChanged: He(S === "create" ? "Ticket created. It is in the first column." : "Note added to the board."), onClose: () => W(null), onMaintenanceNeeded: he }) }, S)),
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-board-meta", children: [
      s && /* @__PURE__ */ p("span", { className: "qz-result-count", children: [
        s.tickets.length,
        " ",
        s.tickets.length === 1 ? "ticket" : "tickets"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        s && k && D > 0 && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": v,
            onClick: () => F((S) => !S),
            children: v ? "Hide empty columns" : `Show empty columns (${D})`
          }
        ),
        /* @__PURE__ */ l(_i, { statuses: se }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": "Refresh", title: "Refresh", onClick: () => void h(), disabled: d || g.pending, children: [
          /* @__PURE__ */ l(ne, { name: "refresh" }),
          /* @__PURE__ */ l("span", { className: "qz-narrow-hide", children: "Refresh" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(Ci, { statuses: se, names: [n.name], onSettings: e.onSettings }),
    /* @__PURE__ */ l(Ee, { failure: c }),
    /* @__PURE__ */ l(Ee, { failure: g.failure }),
    m && !g.failure && /* @__PURE__ */ p("p", { className: "qz-success", role: "status", children: [
      /* @__PURE__ */ l(ne, { name: "check" }),
      m
    ] }),
    lt(s == null ? void 0 : s.index) && s && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: lt(s.index) }),
    ge || ((We = g.failure) == null ? void 0 : We.code) === "rank_exhausted" || ((J = g.failure) == null ? void 0 : J.code) === "maintenance_pending" || (X = s == null ? void 0 : s.index.maintenance) != null && X.length ? /* @__PURE__ */ p("div", { className: "qz-notice qz-stack", children: [
      /* @__PURE__ */ l("p", { children: "Rebalance a column to restore space between card positions. Progress is saved if interrupted." }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("select", { className: "qz-input", "aria-label": "Column to rebalance", value: Ae, onChange: (S) => Re(S.target.value), children: z.map((S) => /* @__PURE__ */ l("option", { value: S.id, children: S.label }, S.id)) }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => Te(!0), disabled: !a || g.pending || !!(s != null && s.index.writeBlocked), children: "Review column…" })
      ] }),
      Pe && /* @__PURE__ */ p(ot, { label: "Rebalance column", className: "qz-stack", onCancel: () => Te(!1), children: [
        /* @__PURE__ */ l("p", { children: "Update ordering in each note of this column? Other editors may see progress before all files finish." }),
        !!((de = s == null ? void 0 : s.index.maintenance) != null && de.includes(Ae)) && /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l("input", { type: "checkbox", checked: U, onChange: (S) => B(S.target.checked), disabled: g.pending }),
          "Keep the latest note contents and resume ordering after an external edit"
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !a || g.pending || !!(s != null && s.index.writeBlocked), onClick: () => void g.run(() => No(t, i, Ae, U)).then((S) => {
            S && (Te(!1), B(!1));
          }), children: "Rebalance column" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: g.pending, onClick: () => Te(!1), children: "Cancel" })
        ] })
      ] })
    ] }) : null,
    I && /* @__PURE__ */ p(ot, { label: "Remove ticket", className: "qz-notice qz-stack", onCancel: () => E(null), children: [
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
              const S = I;
              E(null), g.run(() => Do(t, i, S)).then((Q) => {
                Q && f(`Removed “${S.title}” from the board. The note is untouched.`);
              });
            },
            children: "Remove ticket"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => E(null), children: "Cancel" })
      ] })
    ] }),
    !s && !c && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the board…" }),
    s && s.tickets.length === 0 && s.index.state !== "scanning" && /* @__PURE__ */ p("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "board" }) }),
      /* @__PURE__ */ p("h3", { children: [
        "No tickets in “",
        n.name,
        "” yet"
      ] }),
      /* @__PURE__ */ l("p", { children: "Create a ticket, or turn an existing note into one." }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "primary", disabled: g.pending || te, onClick: () => W("create"), children: [
          /* @__PURE__ */ l(ne, { name: "plus" }),
          "New ticket"
        ] }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", disabled: g.pending || te, onClick: () => W("promote"), children: [
          /* @__PURE__ */ l(ne, { name: "note" }),
          "Use existing note"
        ] })
      ] })
    ] }),
    s && N.length > 0 && /* @__PURE__ */ p("p", { className: "qz-muted qz-board-hint", children: [
      "Tip: focus a card title, then use the arrow keys to move between cards.",
      (j.start || j.end) && " Scroll sideways for more columns."
    ] }),
    s && N.length > 0 && /* @__PURE__ */ l("div", { className: "qz-board-wrap", "data-more-start": j.start || void 0, "data-more-end": j.end || void 0, children: /* @__PURE__ */ l("div", { ref: C, className: "qz-board", "data-density": r.boardDensity, tabIndex: 0, onKeyDown: Be, "aria-label": `Board of ${n.name}`, role: "group", children: N.map(({ id: S, label: Q, color: oe }, pe) => /* @__PURE__ */ p(
      "section",
      {
        "aria-label": Q,
        className: "qz-lane",
        "data-lane-status": S,
        style: ic(oe),
        "data-drop-target": (x == null ? void 0 : x.lane) === S || void 0,
        onDragOver: (V) => Ce(V, S),
        onDragLeave: (V) => {
          V.relatedTarget instanceof Node && V.currentTarget.contains(V.relatedTarget) || q((le) => (le == null ? void 0 : le.lane) === S ? null : le);
        },
        onDrop: (V) => {
          S !== "repair" && be(V, S);
        },
        children: [
          /* @__PURE__ */ p("h3", { className: "qz-lane-heading", children: [
            /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
            Q,
            /* @__PURE__ */ l("span", { className: "qz-count", children: w[S].length })
          ] }),
          S === "repair" && /* @__PURE__ */ l("p", { className: "qz-lane-help qz-muted", children: "Choose a column for tickets with an old status. Open a note to fix other ticket details." }),
          w[S].length === 0 && /* @__PURE__ */ l("p", { className: "qz-lane-empty", children: "No tickets" }),
          /* @__PURE__ */ l("ul", { className: "qz-cards", children: w[S].map((V, le) => /* @__PURE__ */ l(
            "li",
            {
              "data-ticket-path": V.path,
              "data-drop-before": (x == null ? void 0 : x.lane) === S && x.before === V.path || void 0,
              draggable: !fe && !lt(s.index, V),
              onDragStart: (P) => {
                O.current = V, P.dataTransfer.setData("text/plain", V.path), P.dataTransfer.effectAllowed = "move";
              },
              onDragEnd: () => {
                O.current = null, q(null);
              },
              onDrop: (P) => {
                S !== "repair" && be(P, S, V);
              },
              children: /* @__PURE__ */ l(
                cc,
                {
                  ticket: V,
                  lane: pe,
                  index: le,
                  columns: z,
                  onOpen: () => e.onOpenNote({ workspaceId: i, path: V.path }),
                  disabled: fe || !!lt(s.index, V),
                  maintenance: s.index.maintenance ?? [],
                  canReorder: b[`${i}:${S}`] !== "title",
                  fields: r.boardFields,
                  folder: n.name,
                  folderAppearance: r.folderAppearance[String(i)],
                  onMove: (P, re) => ie(V, P, re),
                  onDemote: () => E(V),
                  count: w[S].length
                }
              )
            },
            V.path
          )) })
        ]
      },
      S
    )) }) })
  ] });
}
function oc(e) {
  const t = e.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return t ? `tickets/${t}.md` : "";
}
function lc(e) {
  const [t, n] = A(""), [a, r] = A(!1), [i, o] = A(""), [s, c] = A(""), [d, h] = A(""), u = (e.columns.find((x) => x.id === d) ?? e.columns[0]).id, [g, m] = A(null), [f, z] = A(null), [b, k] = A(!1), w = Z(0), _ = Z(!0);
  ee(() => (_.current = !0, () => {
    _.current = !1, w.current++;
  }), []);
  const y = pa(e.onChanged);
  ee(() => (e.onBusy(y.pending), () => e.onBusy(!1)), [y.pending, e.onBusy]);
  const R = e.disabled || y.pending || b, v = e.maintenance.includes(u);
  ee(() => {
    var x, q;
    (((x = y.failure) == null ? void 0 : x.code) === "rank_exhausted" || ((q = y.failure) == null ? void 0 : q.code) === "maintenance_pending") && e.onMaintenanceNeeded(u);
  }, [y.failure, e.onMaintenanceNeeded, u]);
  const F = () => {
    w.current++, k(!1), n(""), r(!1), o(""), c(""), m(null), z(null), e.onClose();
  }, D = t.trim().endsWith(".md") ? t.trim() : `${t.trim()}.md`, N = async () => {
    const x = ++w.current;
    k(!0), z(null), m(null);
    try {
      const q = await Me(Gn(e.api, e.workspace.id, D));
      _.current && x === w.current && m(q);
    } catch (q) {
      _.current && x === w.current && z(Se(q));
    } finally {
      _.current && x === w.current && k(!1);
    }
  }, C = async () => {
    await y.run(() => e.mode === "create" ? xo(e.api, e.workspace.id, { path: D, title: i.trim(), body: s, status: u }) : _o(e.api, e.workspace.id, g, u)) && _.current && (n(""), r(!1), o(""), c(""), m(null), e.onClose());
  }, O = e.mode === "create", j = O ? "New ticket" : "Use existing note", $ = !R && !v && !!t.trim() && (O ? !!i.trim() : !!g), T = O ? i.trim() ? t.trim() ? "" : "Enter a note path" : "Enter a title" : t.trim() ? g ? "" : "Preview the note first" : "Enter the note’s path";
  return /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-ticket-form", "aria-label": j, children: [
    /* @__PURE__ */ l("h3", { children: j }),
    /* @__PURE__ */ p("form", { className: "qz-stack", onSubmit: (x) => {
      x.preventDefault(), $ && C();
    }, children: [
      O && /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Title",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: e.firstField,
            placeholder: "Fix login",
            value: i,
            disabled: y.pending,
            onChange: (x) => {
              o(x.target.value), a || n(oc(x.target.value));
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
            ref: O ? void 0 : e.firstField,
            placeholder: "tickets/fix-login.md",
            value: t,
            disabled: y.pending,
            onChange: (x) => {
              w.current++, k(!1), n(x.target.value), r(!!x.target.value), m(null);
            }
          }
        ),
        O && !a && !!t && /* @__PURE__ */ l("span", { className: "qz-muted qz-field-hint", children: "Suggested from the title. Edit it to choose another location." })
      ] }),
      O ? /* @__PURE__ */ p("label", { className: "qz-field", children: [
        /* @__PURE__ */ p("span", { children: [
          "Description ",
          /* @__PURE__ */ l("span", { className: "qz-muted", children: "· Optional Markdown" })
        ] }),
        /* @__PURE__ */ l("textarea", { className: "qz-input", placeholder: "What needs to happen?", value: s, disabled: y.pending, onChange: (x) => c(x.target.value), rows: 4 })
      ] }) : /* @__PURE__ */ p(Fe, { children: [
        /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: R || !t.trim(), onClick: () => void N(), children: "Preview note" }) }),
        g && /* @__PURE__ */ p(Fe, { children: [
          /* @__PURE__ */ l("pre", { className: "qz-mono qz-note-preview", children: g.content }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note’s content and existing properties are preserved." })
        ] })
      ] }),
      (O || g) && /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Initial status",
        /* @__PURE__ */ l("select", { className: "qz-input", value: u, disabled: y.pending, onChange: (x) => h(x.target.value), children: e.columns.map((x) => /* @__PURE__ */ l("option", { value: x.id, children: x.label }, x.id)) })
      ] }),
      v && /* @__PURE__ */ l("span", { className: "qz-notice", children: "Resume ordering maintenance for this column before adding a ticket." }),
      /* @__PURE__ */ l(Ee, { failure: f }),
      /* @__PURE__ */ l(Ee, { failure: y.failure }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !$, children: O ? "Create ticket" : "Add to board" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: y.pending, onClick: F, children: "Cancel" }),
        !$ && T && /* @__PURE__ */ p("span", { className: "qz-muted qz-form-hint", children: [
          T,
          " to continue."
        ] })
      ] })
    ] })
  ] });
}
function cc(e) {
  const { ticket: t, fields: n, folderAppearance: a } = e, r = t.lane === "repair" ? "" : t.lane, i = a && (a.emoji || a.color !== "theme"), o = Z(null);
  return ee(() => {
    const s = (c) => {
      const d = o.current;
      d != null && d.open && !(c.target instanceof Node && d.contains(c.target)) && (d.open = !1);
    };
    return document.addEventListener("mousedown", s), () => document.removeEventListener("mousedown", s);
  }, []), /* @__PURE__ */ p("article", { className: "qz-ticket", children: [
    /* @__PURE__ */ p("div", { className: "qz-ticket-content", children: [
      /* @__PURE__ */ p("button", { type: "button", className: "qz-note-link", "data-lane": e.lane, "data-index": e.index, "data-note-path": t.path, "aria-label": `Open note: ${t.title}`, onClick: e.onOpen, children: [
        t.title,
        /* @__PURE__ */ l(ne, { name: "external" })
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
        i && /* @__PURE__ */ l(Ri, { name: e.folder, appearance: a }),
        t.diagnostics.map((s) => /* @__PURE__ */ l("span", { className: "qz-badge", title: s.message, children: tc(s.code, t.status) }, s.code))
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
        /* @__PURE__ */ l("summary", { className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": `Actions for ${t.title}`, title: "Ticket actions", children: /* @__PURE__ */ l(ne, { name: "more" }) }),
        /* @__PURE__ */ p("div", { className: "qz-ticket-action-list", children: [
          /* @__PURE__ */ l(Ni, { path: t.path }),
          e.canReorder && /* @__PURE__ */ p(Fe, { children: [
            /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} up`, disabled: e.disabled || e.index === 0 || !r, onClick: () => e.onMove(r, e.index - 1), children: [
              /* @__PURE__ */ l(ne, { name: "up" }),
              "Move up"
            ] }),
            /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} down`, disabled: e.disabled || e.index >= e.count - 1 || !r, onClick: () => e.onMove(r, e.index + 1), children: [
              /* @__PURE__ */ l(ne, { name: "down" }),
              "Move down"
            ] })
          ] }),
          /* @__PURE__ */ p("button", { type: "button", className: "qz-button qz-destructive", "data-variant": "quiet", "aria-label": `Remove ${t.title} from board`, disabled: e.disabled, onClick: e.onDemote, children: [
            /* @__PURE__ */ l(ne, { name: "minus" }),
            "Remove ticket…"
          ] })
        ] })
      ] })
    ] })
  ] });
}
const Ja = 20, dc = 40, uc = 200;
function hc(e) {
  var Te;
  const { api: t, preferences: n, onPreferencesChange: a, workspaceId: r, active: i = !0 } = e, o = ia(), { companions: s, failure: c } = wi(t, i, r), { todoScope: d, todoState: h, todoFilters: u } = n, [g, m] = A(""), f = Z(null), [z, b] = A(""), [k, w] = A(""), _ = u.find((U) => U.name.toLocaleLowerCase() === k.trim().toLocaleLowerCase()), y = !!k.trim() && (u.length < Ja || !!_), R = u.find((U) => U.name === z), v = (R == null ? void 0 : R.scope) === d && (R == null ? void 0 : R.state) === h && (R == null ? void 0 : R.search) === g ? R.name : "", F = (U) => {
    const B = u.find((ge) => ge.name === U);
    b(U), B && (a({ todoScope: B.scope, todoState: B.state }), m(B.search));
  }, D = (U) => {
    if (U.preventDefault(), !y) return;
    const B = { name: (_ == null ? void 0 : _.name) ?? k.trim(), scope: d, state: h, search: g };
    a({ todoFilters: _ ? u.map((ge) => ge === _ ? B : ge) : [...u, B] }), b(B.name), w("");
  }, N = () => {
    a({ todoFilters: u.filter((U) => U.name !== v) }), b("");
  }, C = (Te = s == null ? void 0 : s.find((U) => U.workspace.id === r)) == null ? void 0 : Te.workspace.name, O = d === "workspace" ? r ?? void 0 : void 0, j = i && !!(s != null && s.length) && (d === "all" || O !== void 0), { data: $, failure: T, busy: x, refresh: q, reload: I } = xi(
    t,
    j,
    `${d}:${O ?? ""}:${h}`,
    O,
    () => go(t, h, O),
    () => la(t, { workspaceId: O, manual: !0 }),
    (U, B) => ({ ...U, index: B })
  ), E = je(() => zo(($ == null ? void 0 : $.groups) ?? [], g), [$, g]), M = E.reduce((U, B) => U + B.items.length, 0), W = $ ? Object.entries($.index) : [], H = W.map(([, U]) => U), te = W.map(([U]) => {
    var B;
    return (B = s == null ? void 0 : s.find((ge) => String(ge.workspace.id) === U)) == null ? void 0 : B.workspace.name;
  }), ue = pa(I), [fe, we] = A(null), Re = (U, B) => `${U.workspaceId}:${U.path}:${B.ordinal}`, Ae = (U, B, ge) => {
    !i || ue.pending || T || x || lt($ == null ? void 0 : $.index[String(U.workspaceId)], U) || B.markerStart === void 0 || (we(Re(U, B)), ue.run(() => Co(t, U, B, ge)).finally(() => we(null)));
  };
  if (c) return /* @__PURE__ */ l(Ee, { failure: c });
  if (!s) return /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
  const Pe = /* @__PURE__ */ p("div", { children: [
    /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "TODOs" }),
    /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Find and complete Markdown TODOs across your connected folders." })
  ] });
  return s.length === 0 ? /* @__PURE__ */ p("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: Pe }),
    /* @__PURE__ */ l(yn, { onSettings: e.onSettings, children: "Connect a folder of Markdown files to find and complete its TODOs." })
  ] }) : /* @__PURE__ */ p("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      Pe,
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => o(ki), children: [
        /* @__PURE__ */ l(ne, { name: "external" }),
        "Open Kiro Notes"
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-todo-filters qz-panel-surface", children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Search",
        /* @__PURE__ */ p("span", { className: "qz-search", children: [
          /* @__PURE__ */ l(ne, { name: "search" }),
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input",
              ref: f,
              type: "search",
              placeholder: "Search TODOs or notes…",
              value: g,
              maxLength: uc,
              onChange: (U) => m(U.target.value)
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Folder scope",
        /* @__PURE__ */ p("select", { className: "qz-input", value: d, onChange: (U) => a({ todoScope: U.target.value === "workspace" ? "workspace" : "all" }), children: [
          /* @__PURE__ */ l("option", { value: "all", children: "All folders" }),
          /* @__PURE__ */ l("option", { value: "workspace", children: C ? `Current folder (${C})` : "Current folder" })
        ] })
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Show",
        /* @__PURE__ */ p("select", { className: "qz-input", value: h, onChange: (U) => a({ todoState: U.target.value }), children: [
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
              /* @__PURE__ */ p("select", { className: "qz-input", value: v, onChange: (U) => F(U.target.value), children: [
                /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose a filter" }),
                u.map((U) => /* @__PURE__ */ l("option", { value: U.name, children: U.name }, U.name))
              ] })
            ] }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: !v, onClick: N, children: "Remove saved filter" })
          ] }),
          /* @__PURE__ */ p("form", { className: "qz-todo-saved-row", onSubmit: D, children: [
            /* @__PURE__ */ p("label", { className: "qz-field", children: [
              "Filter name",
              /* @__PURE__ */ l("input", { className: "qz-input", value: k, maxLength: dc, onChange: (U) => w(U.target.value) })
            ] }),
            /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: !y, children: _ ? "Update saved filter" : "Save current filter" }),
            u.length >= Ja && !_ && /* @__PURE__ */ l("p", { className: "qz-muted", children: "Remove a saved filter to add another." })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-board-meta", children: [
      $ && /* @__PURE__ */ p("span", { className: "qz-result-count", role: "status", children: [
        M,
        " ",
        M === 1 ? "item" : "items",
        " in ",
        E.length,
        " ",
        E.length === 1 ? "note" : "notes"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(_i, { statuses: H }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => void q(), disabled: x || ue.pending, children: [
          /* @__PURE__ */ l(ne, { name: "refresh" }),
          "Refresh"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(Ci, { statuses: H, names: te, onSettings: e.onSettings }),
    /* @__PURE__ */ l(Ee, { failure: T }),
    /* @__PURE__ */ l(Ee, { failure: ue.failure }),
    ($ == null ? void 0 : $.truncated) && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: "Only the first items are listed. Narrow the list by folder or completion status." }),
    !$ && !T && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading TODOs…" }),
    $ && E.length === 0 && /* @__PURE__ */ p("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: g.trim() ? "search" : "checklist" }) }),
      /* @__PURE__ */ l("h3", { children: g.trim() ? "No matching TODOs" : "No TODOs to show" }),
      /* @__PURE__ */ l("p", { children: g.trim() ? "Try a different search or clear the filter." : "Choose a different folder or completion status to see more." }),
      g.trim() && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => {
        var U;
        m(""), (U = f.current) == null || U.focus();
      }, children: "Clear search" })
    ] }),
    /* @__PURE__ */ l("div", { className: "qz-stack", children: E.map((U) => /* @__PURE__ */ p("section", { "aria-label": U.title, className: "qz-todo-note qz-panel-surface", children: [
      /* @__PURE__ */ p("header", { className: "qz-todo-header", children: [
        /* @__PURE__ */ l("span", { className: "qz-note-icon", children: /* @__PURE__ */ l(ne, { name: "note" }) }),
        /* @__PURE__ */ p("div", { className: "qz-todo-identity", children: [
          /* @__PURE__ */ p("h3", { children: [
            U.title,
            U.ticket && U.status && /* @__PURE__ */ p("span", { className: "qz-status-pill", "data-lane-status": U.status, children: [
              /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
              U.statusLabel ?? U.status
            ] })
          ] }),
          /* @__PURE__ */ p("p", { className: "qz-todo-meta", children: [
            /* @__PURE__ */ l(Ri, { name: U.workspace, appearance: n.folderAppearance[String(U.workspaceId)] }),
            /* @__PURE__ */ l("span", { "aria-hidden": "true", children: "/" }),
            /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: U.path, children: U.path })
          ] })
        ] }),
        /* @__PURE__ */ l(Ni, { path: U.path, compact: !0 })
      ] }),
      /* @__PURE__ */ l("ul", { className: "qz-todo-list", children: U.items.map((B) => /* @__PURE__ */ p("li", { className: "qz-todo-row", "data-checked": B.checked, style: { paddingInlineStart: `${Math.min(B.depth, 4) * 0.8}rem` }, children: [
        /* @__PURE__ */ p("label", { className: "qz-todo-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              "aria-label": `Complete ${En(B.text)}`,
              checked: B.checked,
              disabled: fe === Re(U, B) || !!T || !!lt($ == null ? void 0 : $.index[String(U.workspaceId)], U) || B.markerStart === void 0,
              "aria-busy": fe === Re(U, B) || void 0,
              onChange: (ge) => Ae(U, B, ge.target.checked)
            }
          ),
          /* @__PURE__ */ p("span", { children: [
            En(B.text),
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
            title: `Open note · ${U.path}:${B.line}:${B.column}${B.heading ? ` · ${B.heading}` : ""}`,
            "aria-label": `Open note: ${En(B.text)}`,
            onClick: () => e.onOpenNote({ workspaceId: U.workspaceId, path: U.path }),
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            children: /* @__PURE__ */ l(ne, { name: "external" })
          }
        )
      ] }, B.ordinal)) })
    ] }, `${U.workspaceId}:${U.path}`)) })
  ] });
}
function Ka(e) {
  let t = "";
  for (let n = 0; n < e.length; n++) {
    const a = e[n], r = a.toLowerCase();
    t += r.length === 1 ? r : a;
  }
  return t;
}
const Za = /^[\p{L}\p{N}_]$/u;
function pc(e, t) {
  if (t <= 0) return "";
  const n = e.charCodeAt(t - 1);
  if (n >= 56320 && n <= 57343 && t >= 2) {
    const a = e.charCodeAt(t - 2);
    if (a >= 55296 && a <= 56319) return e.slice(t - 2, t);
  }
  return e[t - 1];
}
function fc(e, t) {
  if (t >= e.length) return "";
  const n = e.codePointAt(t);
  return String.fromCodePoint(n);
}
function gc(e, t, n) {
  const a = pc(e, t), r = fc(e, n);
  return !(a && Za.test(a)) && !(r && Za.test(r));
}
function Vn(e, t, n) {
  if (t === "") return [];
  const a = n.matchCase ? e : Ka(e), r = n.matchCase ? t : Ka(t), i = [];
  let o = 0;
  for (; o <= a.length - r.length; ) {
    const s = a.indexOf(r, o);
    if (s < 0) break;
    const c = s + r.length;
    if (n.wholeWord && !gc(e, s, c)) {
      o = s + 1;
      continue;
    }
    i.push({ start: s, end: c }), o = c;
  }
  return i;
}
function mc(e, t, n) {
  return e.slice(0, t.start) + n + e.slice(t.end);
}
function bc(e, t, n, a) {
  const r = Vn(e, t, a);
  if (r.length === 0) return { text: e, count: 0 };
  let i = "", o = 0;
  for (const s of r)
    i += e.slice(o, s.start) + n, o = s.end;
  return { text: i + e.slice(o), count: r.length };
}
function vc(e) {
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
function Qn(e) {
  const t = e.content.startsWith("\uFEFF") ? "\uFEFF" : "", n = e.content.slice(t.length), a = n.replace(/\r\n/g, ""), r = a.length !== n.length, i = a.includes("\r") || r && a.includes(`
`) ? "mixed" : r ? `\r
` : `
`;
  return { source: e, text: n.replace(/\r\n?/g, `
`), bom: t, lineEnding: i };
}
function Ai(e) {
  return e.lineEnding === "mixed" ? e.source.content : e.bom + (e.lineEnding === `\r
` ? e.text.replace(/\n/g, `\r
`) : e.text);
}
function Si(e, t, n) {
  const a = e.split(`
`);
  if (!Number.isInteger(t) || !Number.isInteger(n) || t < 0 || n <= t || n > a.length) return null;
  let r = 0;
  for (let o = 0; o < t; o++) r += a[o].length + 1;
  let i = r + a[t].length;
  for (let o = t + 1; o < n; o++) i += 1 + a[o].length;
  return { from: r, to: i };
}
function zc(e, t, n) {
  const a = Si(e, t, t + 1);
  if (!a) return e;
  const r = /^([ \t]*- \[)( |x)(\] )/.exec(e.slice(a.from, a.to));
  if (!r) return e;
  const i = a.from + r[1].length;
  return e.slice(0, i) + (n ? "x" : " ") + e.slice(i + 1);
}
function Di(e) {
  const t = Ai(e);
  return t === e.source.content ? null : t;
}
function kc(e) {
  return !!e && (!!e.conflict || Di(e) !== null);
}
function qc(e, t, n) {
  const a = Si(e, t, n);
  return a ? { start: t, end: n, ...a, original: e } : null;
}
function yc(e, t) {
  return t.slice(e.from, t.length - (e.original.length - e.to));
}
function wc(e, t) {
  return e.original.slice(0, e.from) + t + e.original.slice(e.to);
}
function xc(e, t, n) {
  return !t && !n ? e : e.filter((a) => (!n || (a.tags ?? []).includes(n)) && (!t || a.title.toLowerCase().includes(t) || a.path.toLowerCase().includes(t)));
}
function _c(e) {
  const t = /* @__PURE__ */ new Map();
  for (const n of e) for (const a of n.tags ?? []) t.set(a, (t.get(a) ?? 0) + 1);
  return t;
}
function Cc(e) {
  return [...e].sort((t, n) => n[1] - t[1] || (t[0] < n[0] ? -1 : t[0] > n[0] ? 1 : 0)).map(([t]) => t);
}
function Ti(e, t) {
  let n = 0;
  for (let a = 0; a < t; a++) {
    const r = e.indexOf(`
`, n);
    if (r < 0) return n;
    n = r + 1;
  }
  return n;
}
function Nc(e, t) {
  let n = -1, a = -1;
  e.forEach((i, o) => {
    i.start === void 0 || i.end === void 0 || (a = o, n < 0 && i.start > t && (n = o));
  });
  const r = e.findIndex((i) => i.start !== void 0 && i.end !== void 0 && i.start <= t && t < i.end);
  return r >= 0 ? r : n >= 0 ? n : a;
}
const Ec = {
  quartizo: "You, in Quartizo",
  restore: "Restored",
  agent: "Notes agent",
  "during-agent": "Changed while the Notes agent was working",
  disk: "Changed on disk",
  baseline: "Earliest kept version"
};
function Rc(e) {
  return Ec[e] ?? e;
}
const Ac = 1024 * 1024;
function Sc(e, t) {
  if (!t) return "Moved.";
  const a = [`Updated links in ${((r) => `${r} ${r === 1 ? "note" : "notes"}`)(e.updated.length)}`];
  if (e.skipped.length) {
    const r = e.skipped.every((i) => i.reason === "changed");
    a.push(`${e.skipped.length} skipped (${r ? "changed on disk" : "changed on disk or unreadable"})`);
  }
  return e.failed.length && a.push(`${e.failed.length} failed`), `Moved. ${a.join(", ")}.`;
}
const Dc = [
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
function Zt(e, t) {
  const n = e.ownerDocument, a = n.createElement("div"), r = getComputedStyle(e), i = a.style, o = r;
  for (const h of Dc) i[h] = o[h];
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
function Tc(e, t) {
  const n = e.getBoundingClientRect(), a = Zt(e, t), r = n.top + a.top - e.scrollTop;
  return { top: r, left: n.left + a.left - e.scrollLeft, bottom: r + a.height };
}
function Mi(e, t, n = "third") {
  const { top: a, height: r } = Zt(e, t), i = e.scrollTop, o = i + e.clientHeight;
  if (n === "top") {
    e.scrollTop = Math.max(0, a - parseFloat(getComputedStyle(e).paddingTop || "0"));
    return;
  }
  a >= i && a + r <= o || (e.scrollTop = Math.max(0, a - e.clientHeight / 3));
}
function Mc(e) {
  if (e.scrollTop <= 0) return 0;
  const t = e.value;
  let n = 0, a = t.split(`
`).length - 1;
  const r = parseFloat(getComputedStyle(e).paddingTop || "0");
  for (; n < a; ) {
    const i = n + a >> 1;
    Zt(e, Ti(t, i)).top - r < e.scrollTop ? n = i + 1 : a = i;
  }
  return n;
}
function Fc(e, t) {
  const n = Ti(e.value, t);
  e.setSelectionRange(n, n), Mi(e, n, "top");
}
function Tn(e, t, n, a, r) {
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
function Ic(e, t) {
  if (!e.length) return -1;
  const n = e.findIndex((a) => a.start >= t);
  return n < 0 ? 0 : n;
}
function Oc(e) {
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
function Lc({ text: e, textarea: t, canReplace: n, initialQuery: a = "", focusToken: r, onReplace: i, onClose: o }) {
  const [s, c] = A(a), [d, h] = A(""), [u, g] = A(!1), [m, f] = A(!1), [z, b] = A(-1), [k, w] = A(""), [_, y] = A(null), R = Z(null), v = Z(null), F = Z(!1), D = je(() => ({ matchCase: u, wholeWord: m }), [u, m]), N = je(() => Vn(e, s, D), [D, s, e]), C = N.length ? Math.min(Math.max(z, 0), N.length - 1) : -1;
  ee(() => {
    var E, M;
    (E = v.current) == null || E.focus(), (M = v.current) == null || M.select();
  }, [r]), ee(() => {
    var E, M;
    F.current = !0, b(Ic(Vn(((E = t.current) == null ? void 0 : E.value) ?? "", s, D), ((M = t.current) == null ? void 0 : M.selectionStart) ?? 0)), w("");
  }, [D, s, t]);
  const O = $e(() => {
    const E = t.current, M = R.current;
    if (!E || !M || M.end > E.value.length) {
      y(null);
      return;
    }
    const W = E.getBoundingClientRect(), H = Zt(E, M.start), te = Zt(E, M.end), ue = W.top + H.top - E.scrollTop, fe = te.top === H.top ? te.left : E.clientWidth, we = W.left + H.left - E.scrollLeft, Re = Oc(E);
    if (ue < Re.top || ue + H.height > Re.bottom) {
      y(null);
      return;
    }
    y({ top: ue, left: we, width: Math.max(2, fe - H.left), height: H.height });
  }, [t]), j = (E) => {
    const M = N[E], W = t.current;
    !M || !W || (W.setSelectionRange(M.start, M.end), Mi(W, M.start), R.current = { start: M.start, end: M.end }, O());
  };
  ee(() => {
    const E = t.current;
    if (!E) return;
    const M = () => O();
    E.addEventListener("scroll", M), window.addEventListener("resize", M), window.addEventListener("scroll", M, !0);
    const W = typeof ResizeObserver > "u" ? null : new ResizeObserver(M);
    W == null || W.observe(E);
    const H = E.closest(".qz-note-editor");
    return H && (W == null || W.observe(H)), () => {
      W == null || W.disconnect(), E.removeEventListener("scroll", M), window.removeEventListener("resize", M), window.removeEventListener("scroll", M, !0);
    };
  }, [O, t]), St(() => {
    const E = R.current;
    E && !N.some((M) => M.start === E.start && M.end === E.end) ? (R.current = null, y(null)) : E && O();
  }, [N, O]), ee(() => {
    !F.current || C < 0 || (F.current = !1, j(C));
  }, [C, N]);
  const $ = (E) => {
    if (!N.length) return;
    const M = (C + E + N.length) % N.length;
    if (M === C) {
      j(C);
      return;
    }
    F.current = !0, b(M);
  }, T = () => {
    const E = N[C];
    if (!n || !E) return;
    const M = mc(e, E, d);
    if (M === e) {
      $(1);
      return;
    }
    F.current = !0, i(M), w("Replaced 1.");
  }, x = () => {
    if (!n || !N.length) return;
    const E = bc(e, s, d, D);
    i(E.text), w(`Replaced ${E.count}.`);
  }, q = () => {
    var E;
    o(), (E = t.current) == null || E.focus();
  }, I = s ? N.length ? `${C + 1} of ${N.length}` : "No matches" : "";
  return /* @__PURE__ */ p("div", { className: "qz-find-bar", role: "search", "aria-label": "Find in note", onKeyDown: (E) => {
    E.key === "Escape" && (E.preventDefault(), E.stopPropagation(), q());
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
          onChange: (E) => c(E.target.value),
          onKeyDown: (E) => {
            E.key === "Enter" && (E.preventDefault(), $(E.shiftKey ? -1 : 1));
          }
        }
      )
    ] }),
    /* @__PURE__ */ l("span", { className: "qz-muted qz-find-count", role: "status", "aria-live": "polite", children: k || I }),
    /* @__PURE__ */ p("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Previous match",
          title: "Previous match (Shift+Enter)",
          disabled: !N.length,
          onClick: () => $(-1),
          children: /* @__PURE__ */ l(ne, { name: "up" })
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
          disabled: !N.length,
          onClick: () => $(1),
          children: /* @__PURE__ */ l(ne, { name: "down" })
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
          onChange: (E) => h(E.target.value),
          onKeyDown: (E) => {
            E.key === "Enter" && (E.preventDefault(), T());
          }
        }
      )
    ] }),
    n && /* @__PURE__ */ p("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: C < 0, onClick: T, children: "Replace" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !N.length, onClick: x, children: "Replace all" })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-actions qz-find-options", children: [
      /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: u, onChange: (E) => g(E.target.checked) }),
        "Match case"
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: m, onChange: (E) => f(E.target.checked) }),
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
          onClick: q,
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    !n && /* @__PURE__ */ l("p", { className: "qz-muted qz-find-note", children: "This note is read-only, so Replace is off." }),
    _ && /* @__PURE__ */ l("span", { className: "qz-find-mark", "aria-hidden": "true", style: _ })
  ] });
}
const Ga = 50, Bc = 2 * 1024 * 1024;
function $c(e, t) {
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
function Xa(e) {
  return e.hash === null || e.hasContent !== !1 ? null : e.size !== null && e.size > Ac ? "Too large to keep" : "Content not kept";
}
function Pc(e) {
  const t = Se(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function Uc({ api: e, workspaceId: t, path: n, currentContent: a, currentHash: r, hasDraft: i, writeProblem: o, onRestored: s, onConflict: c, onClose: d }) {
  const [h, u] = A(null), [g, m] = A(!1), [f, z] = A(!0), [b, k] = A(null), [w, _] = A(!1), [y, R] = A(null), [v, F] = A(null), [D, N] = A(!1), [C, O] = A(null), [j, $] = A(!1), T = Z(null);
  ee(() => {
    var H;
    (H = T.current) == null || H.focus();
  }, []), ee(() => {
    let H = !1;
    return k(null), Me(Ea(e, t, n, { limit: Ga })).then((te) => {
      H || (u(te.versions), m(te.hasMore), z(te.enabled));
    }, (te) => {
      H || k(Se(te));
    }), () => {
      H = !0;
    };
  }, [e, r, n, t]);
  const x = $c(h ?? [], !g), q = x.find((H) => H.key === y) ?? null;
  ee(() => {
    if (!q) {
      F(null);
      return;
    }
    if (q.hash === null) {
      F({ state: "deleted" });
      return;
    }
    const H = Xa(q);
    if (H) {
      F({ state: "unavailable", message: `${H}.` });
      return;
    }
    let te = !1;
    return F({ state: "loading" }), Me(di(e, t, n, q.hash)).then((ue) => {
      te || F(ue.content.length > Bc ? { state: "unavailable", message: "This version is too large to compare here." } : { state: "ready", content: ue.content });
    }, (ue) => {
      te || F({ state: "unavailable", message: Pc(ue) });
    }), () => {
      te = !0;
    };
  }, [e, q == null ? void 0 : q.key, q == null ? void 0 : q.hash, n, t]);
  const I = async () => {
    const H = h == null ? void 0 : h[h.length - 1];
    if (!(!H || w)) {
      _(!0);
      try {
        const te = await Me(Ea(e, t, n, { limit: Ga, before: H.id }));
        u((ue) => [...ue ?? [], ...te.versions]), m(te.hasMore);
      } catch (te) {
        k(Se(te));
      } finally {
        _(!1);
      }
    }
  }, E = async () => {
    if (!(!q || D)) {
      $(!1), N(!0), O(null);
      try {
        await Me(da(e, t, n, q.hash, r)), s(q.hash === null);
      } catch (H) {
        const te = Se(H);
        te.code === "conflict" ? c() : O(te);
      } finally {
        N(!1);
      }
    }
  }, M = !!q && q.hash === r, W = i ? "Save or discard your changes first." : o || (M ? "This is the current version." : (v == null ? void 0 : v.state) === "unavailable" ? "This version’s content was not kept, so it can’t be restored." : (v == null ? void 0 : v.state) === "loading" ? "Loading this version…" : null);
  return /* @__PURE__ */ p("aside", { className: "qz-note-history qz-panel-surface", "aria-labelledby": "qz-note-history-title", children: [
    /* @__PURE__ */ p("div", { className: "qz-note-history-heading", children: [
      /* @__PURE__ */ l("h3", { id: "qz-note-history-title", ref: T, tabIndex: -1, children: "History" }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Close history",
          title: "Close history",
          onClick: d,
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    /* @__PURE__ */ l(Ee, { failure: b }),
    !f && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "Note history is off for this folder. Turn on Keep note history in Settings to keep versions." }),
    h === null && !b && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading versions…" }),
    h !== null && x.length === 0 && f && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No versions kept yet. Quartizo keeps one each time this note changes." }),
    x.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-version-list", "aria-label": "Versions", children: x.map((H) => {
      const te = H.seenAt === null ? "Before the changes below" : new Date(H.seenAt).toLocaleString(), ue = Xa(H), fe = Rc(H.source);
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-version",
          "aria-pressed": H.key === y,
          "aria-label": `${fe}, ${te}${H.hash === r ? ", current version" : ""}`,
          onClick: () => {
            R(H.key === y ? null : H.key), O(null), $(!1);
          },
          children: [
            /* @__PURE__ */ p("span", { className: "qz-version-head", children: [
              /* @__PURE__ */ l("span", { className: "qz-version-source", children: fe }),
              H.hash === r && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Current" }),
              H.created && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Created" }),
              H.deleted && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Deleted" })
            ] }),
            /* @__PURE__ */ l("span", { className: "qz-muted qz-version-time", children: te }),
            H.summary && /* @__PURE__ */ l("span", { className: "qz-version-summary", children: H.summary }),
            ue && /* @__PURE__ */ l("span", { className: "qz-muted qz-version-summary", children: ue })
          ]
        }
      ) }, H.key);
    }) }),
    g && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: w, onClick: () => void I(), children: w ? "Loading…" : "Show older versions" }),
    q && /* @__PURE__ */ p("section", { className: "qz-stack qz-version-detail", "aria-label": "Selected version", children: [
      (v == null ? void 0 : v.state) === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading version…" }),
      (v == null ? void 0 : v.state) === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-muted", children: v.message }),
      (v == null ? void 0 : v.state) === "deleted" && /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note was deleted in this version. Restoring it deletes the note." }),
      (v == null ? void 0 : v.state) === "ready" && /* @__PURE__ */ p(Fe, { children: [
        /* @__PURE__ */ l("p", { className: "qz-muted qz-version-caption", children: "What restoring changes: − lines are in the current note, + lines in this version." }),
        /* @__PURE__ */ l(vi, { oldText: a, newText: v.content, label: `Restoring ${n}`, height: 320 })
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "primary",
          disabled: !!W || D,
          "aria-describedby": W ? "qz-restore-blocked" : void 0,
          onClick: () => {
            q.hash === null ? $(!0) : E();
          },
          children: D ? "Restoring…" : "Restore this version"
        }
      ) }),
      W && /* @__PURE__ */ l("p", { id: "qz-restore-blocked", className: "qz-muted qz-note-message", children: W }),
      j && /* @__PURE__ */ p(ot, { label: "Delete note", onCancel: () => $(!1), children: [
        /* @__PURE__ */ p("p", { children: [
          "Restoring this version deletes ",
          /* @__PURE__ */ l("code", { className: "qz-mono", children: n }),
          ". Delete it?"
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void E(), children: "Delete note" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => $(!1), children: "Keep note" })
        ] })
      ] }),
      /* @__PURE__ */ l(Ee, { failure: C })
    ] })
  ] });
}
/*! markdown-it 15.0.3 https://github.com/markdown-it/markdown-it @license MIT */
var Ya = Object.defineProperty, wn = (e, t) => {
  let n = {};
  for (var a in e) Ya(n, a, {
    get: e[a],
    enumerable: !0
  });
  return Ya(n, Symbol.toStringTag, { value: "Module" }), n;
}, Va = {};
function jc(e) {
  let t = Va[e];
  if (t) return t;
  t = Va[e] = [];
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
function $t(e, t) {
  typeof t != "string" && (t = $t.defaultChars);
  let n = jc(t);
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
$t.defaultChars = ";/?:@&=+$,#", $t.componentChars = "";
var Qa = {};
function Wc(e) {
  let t = Qa[e];
  if (t) return t;
  t = Qa[e] = [];
  for (let n = 0; n < 128; n++) {
    let a = String.fromCharCode(n);
    /^[0-9a-z]$/i.test(a) ? t.push(a) : t.push("%" + ("0" + n.toString(16).toUpperCase()).slice(-2));
  }
  for (let n = 0; n < e.length; n++) t[e.charCodeAt(n)] = e[n];
  return t;
}
function ct(e, t, n) {
  typeof t != "string" && (n = t, t = ct.defaultChars), n === void 0 && (n = !0);
  let a = Wc(t), r = "";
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
ct.defaultChars = ";/?:@&=+$,-_.!~*'()#", ct.componentChars = "-_.!~*'()";
function ea(e) {
  let t = "";
  return t += e.protocol || "", t += e.slashes ? "//" : "", t += e.auth ? e.auth + "@" : "", e.hostname && e.hostname.indexOf(":") !== -1 ? t += "[" + e.hostname + "]" : t += e.hostname || "", t += e.port ? ":" + e.port : "", t += e.pathname || "", t += e.search || "", t += e.hash || "", t;
}
function gn() {
  this.protocol = null, this.slashes = null, this.auth = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.pathname = null;
}
var Hc = /^([a-z0-9.+-]+:)/i, Jc = /:[0-9]*$/, Kc = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/, er = [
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
], tr = [
  "/",
  "?",
  "#"
], Zc = 255, nr = /^[+a-z0-9A-Z_-]{0,63}$/, Gc = /^([+a-z0-9A-Z_-]{0,63})(.*)$/, ar = {
  javascript: !0,
  "javascript:": !0
}, rr = {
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
function ta(e, t) {
  if (e && e instanceof gn) return e;
  let n = new gn();
  return n.parse(e, t), n;
}
gn.prototype.parse = function(e, t) {
  let n, a, r, i = e;
  if (i = i.trim(), !t && e.split("#").length === 1) {
    let d = Kc.exec(i);
    if (d) return this.pathname = d[1], d[2] && (this.search = d[2]), this;
  }
  let o = Hc.exec(i);
  if (o && (o = o[0], n = o.toLowerCase(), this.protocol = o, i = i.substr(o.length)), (t || o || i.match(/^\/\/[^@\/]+@[^@\/]+/)) && (r = i.substr(0, 2) === "//", r && !(o && ar[o]) && (i = i.substr(2), this.slashes = !0)), !ar[o] && (r || o && !rr[o])) {
    let d = -1;
    for (let f = 0; f < tr.length; f++) a = i.indexOf(tr[f]), a !== -1 && (d === -1 || a < d) && (d = a);
    let h, u;
    u = d === -1 ? i.lastIndexOf("@") : i.lastIndexOf("@", d), u !== -1 && (h = i.slice(0, u), i = i.slice(u + 1), this.auth = h), d = -1;
    for (let f = 0; f < er.length; f++) a = i.indexOf(er[f]), a !== -1 && (d === -1 || a < d) && (d = a);
    d === -1 && (d = i.length), i[d - 1] === ":" && d--;
    let g = i.slice(0, d);
    i = i.slice(d), this.parseHost(g), this.hostname = this.hostname || "";
    let m = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
    if (!m) {
      let f = this.hostname.split(/\./);
      for (let z = 0, b = f.length; z < b; z++) {
        let k = f[z];
        if (k && !k.match(nr)) {
          let w = "";
          for (let _ = 0, y = k.length; _ < y; _++) k.charCodeAt(_) > 127 ? w += "x" : w += k[_];
          if (!w.match(nr)) {
            let _ = f.slice(0, z), y = f.slice(z + 1), R = k.match(Gc);
            R && (_.push(R[1]), y.unshift(R[2])), y.length && (i = y.join(".") + i), this.hostname = _.join(".");
            break;
          }
        }
      }
    }
    this.hostname.length > Zc && (this.hostname = ""), m && (this.hostname = this.hostname.substr(1, this.hostname.length - 2));
  }
  let s = i.indexOf("#");
  s !== -1 && (this.hash = i.substr(s), i = i.slice(0, s));
  let c = i.indexOf("?");
  return c !== -1 && (this.search = i.substr(c), i = i.slice(0, c)), i && (this.pathname = i), rr[n] && this.hostname && !this.pathname && (this.pathname = ""), this;
}, gn.prototype.parseHost = function(e) {
  let t = Jc.exec(e);
  t && (t = t[0], t !== ":" && (this.port = t.substr(1)), e = e.substr(0, e.length - t.length)), e && (this.hostname = e);
};
var Xc = /* @__PURE__ */ wn({
  decode: () => $t,
  encode: () => ct,
  format: () => ea,
  parse: () => ta
}), Yc = /* @__PURE__ */ wn({
  Any: () => Fi,
  Cc: () => Ii,
  Cf: () => Vc,
  P: () => fa,
  S: () => Oi,
  Z: () => Li
}), Fi = /[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, Ii = /[\0-\x1F\x7F-\x9F]/, Vc = /[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/, fa = /[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B4E\u1B4F\u1B5A-\u1B60\u1B7D-\u1B7F\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDD6E\uDEAD\uDED0\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9\uDFD4\uDFD5\uDFD7\uDFD8]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09\uDFE1]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDD6D-\uDD6F\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD839\uDDFF|\uD83A[\uDD5E\uDD5F]/, Oi = /[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C1\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2429\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E5\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBD2\uFD40-\uFD4F\uFD90\uFD91\uFDC8-\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD803[\uDD8E\uDD8F\uDED1-\uDED8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDC00-\uDCEF\uDCFA-\uDCFC\uDD00-\uDEB3\uDEBA-\uDED0\uDEE0-\uDEF0\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED8\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0-\uDCBB\uDCC0\uDCC1\uDCD0-\uDCD8\uDD00-\uDE57\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE8A\uDE8E-\uDEC6\uDEC8\uDECD-\uDEDC\uDEDF-\uDEEA\uDEEF-\uDEF8\uDF00-\uDF92\uDF94-\uDFEF\uDFFA]/, Li = /[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/, Qc = [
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
function ed(e) {
  return e === 0 || e >= 55296 && e <= 57343 || e > 1114111;
}
function td(e) {
  return ed(e) ? 65533 : e >= 128 && e <= 159 && Qc[e - 128] || e;
}
function nd(e) {
  return e - 1 >>> 0 < 127 || e - 160 >>> 0 < 55136 ? String.fromCharCode(e) : String.fromCodePoint(td(e));
}
var Ve = /* @__PURE__ */ (() => {
  let e = /* @__PURE__ */ new Uint8Array(127), t = 0;
  for (let n = 33; n <= 126; n++) n !== 34 && n !== 36 && n !== 92 && (e[n] = t++);
  return e;
})();
function ad(e, t, n, a, r, i) {
  let o = e.length, s = i * 90, c = 0, d = () => {
    let D = Ve[e.charCodeAt(c++)];
    return D < i ? D : D * 91 - s + Ve[e.charCodeAt(c++)];
  }, h = n - a, u = n + r, g = new Int32Array(u);
  g.fill(-1, a, i), g.fill(-1, i + h, u);
  let m = new Int32Array(u), f = new Int32Array(u);
  function z(D, N) {
    let C = 0, O = N, j = N + D;
    for (; O < j; ) {
      let $ = Ve[e.charCodeAt(c++)];
      if ($ < 89) C += $, g[O++] = C;
      else if ($ === 89) {
        let T = Ve[e.charCodeAt(c++)] + 2;
        for (; T--; ) g[O++] = ++C;
      } else {
        let T = Ve[e.charCodeAt(c++)];
        C += 89 + (T < 90 ? T * 91 + Ve[e.charCodeAt(c++)] : Ve[e.charCodeAt(c++)] * 8281 + Ve[e.charCodeAt(c++)] * 91 + Ve[e.charCodeAt(c++)]), g[O++] = C;
      }
    }
  }
  z(a, 0), z(h, i);
  let b = new Int32Array(r * 2), k = 0, w = 0;
  function _(D, N) {
    for (let C = 0; C < D; C++) {
      let O = N + C, j = d(), $ = d();
      b[w * 2] = j, b[w * 2 + 1] = $, w += 1, m[O] = k;
      let T = (g[j] < 0 ? f[j] : 1) + (g[$] < 0 ? f[$] : 1);
      f[O] = T, k += T;
    }
  }
  _(r - i + a, i + h), _(i - a, a);
  let y = new Uint16Array(k), R = 0;
  for (let D = 0; D < w; D++) for (let N = 0; N < 2; N++) {
    let C = b[D * 2 + N], O = g[C];
    if (O < 0) {
      let j = m[C], $ = j + f[C];
      for (; j < $; ) y[R++] = y[j++];
    } else y[R++] = O;
  }
  let v = new Uint16Array(t), F = 0;
  for (; c < o; ) {
    let D = Ve[e.charCodeAt(c++)];
    D >= i && (D = D * 91 - s + Ve[e.charCodeAt(c++)]);
    let N = g[D];
    if (N < 0) {
      let C = m[D], O = C + f[D];
      for (; C < O; ) v[F++] = y[C++];
    } else v[F++] = N;
  }
  return v;
}
var rd = /* @__PURE__ */ ad("!}.&u%}'&}*'~!6*)%&,~!J~!J~%L~y<~!R,~~%Lu~~#GD~~#|)1#%}^%}2%+#.##%##%}&%##%'#%##&%#%#'%#&#%#&#'#%%#&#%##%#)%''%&%#%#'%#%%#%%}%%%#%#&(23#%%#&-%0%('1#(##%#'##+%'*.:1}#%#6-+(%'%%#%%%}#L'2351&('%}&/N'(0(/*-%(%%}#'+&T%7.2}#&%&#%#36/5##%&%%#&#%%#))2%%##%&&'0~!#*+&'%1~!%).'3q?&%'1~!.##%6(~!+%%%(Gw'rT~!E#<nA%#jZ~!H%(~!42##~!*31&~!G%U~#)5~#`3~!J~!Z~%]~%Y~%C~!q~!u~#kz~%#~!6'~!D~!U~!?~#T~!c%~!G#'~%7|~!G~!J~!G&~#pb~(Df}#%}*&}#%##%##%##&#-}&'#'&%#.++}%mI,#,@&(}*%}*'%&##&#%##%}&0}#.},U},%}+%}&%}#%##&}B%(}(%}+%)})%##%#&}&%##%&}<%}>%#%&}*%}(%}9%}/%})%}*%}*%}?&}&%}3%}&*#%})%#%#)}#&#-#+*%E%%'%'#%}#*V##&##I}#&&##%&%#&&Qf%%))w/0+&%#(#.%-''''++++7}>%4'',##1,#%#&%##&#'##&#*#9)%&%}#*}%,#+P(%A&%#'&##wSD',9E00#y#@}(+}&%&>~!#~!X}#*}(&&}(&}(,%}%&#+&}#&}I%#%}%)#(},'%#*}4%%#%}(''}#/##(##),%-##%%)#&}(.}&%#&}%%}*&#%},&&}&%}#%*'#%})%}D&}&%}-&}6&#&}-,%}#%})-(~+`~,=?~I9'9%~!,#%})%})%}@%}?%}(~!?~#<~#pP~#BG~#=1#%K+~#?#~%;)~#A~#mF1~#A'~'X%'~#lR~#N~'N~#r~#m#-~#i'?%#'%~#B%##%,%#~#_%#0%~#]732~,w~2+#:&#%&'0%&>%}#>##F+)#%&&#(+_}4&}-%}(&}@&}O7Fdf0@+/v4}&WU##&/0#&'('B#%}.%}'+#%}#%%&#&%#%##+#&#)#6#'#.},%}c%},%#%##%&#&%#&~#>'*-.%##%##%}#%%}%'~#)D1}#%*&~#_%%'(~#S2%'.}#~#=##*'*-%}&'%'##&&~'E%.#&~#M4}%%##&'%#~#O1##%&#'+~#<B%##%%'%+~#;#@%}#&%#&&%#(~#H1}'%'##&&~#?A}&'~#D#%32}'&&&&~#[}'(#%}'~#;C})&}%%#%~#=&%,3}%'(#%%~#^'#&&)#%'~#Y%-~#d-%'~#^%%&#&&&}#~#b~2t*&'~&(~&@~0%~e~3}%*''0})&}+~!9##-}#%-hD*)1fC#%/&/fB#40~!+#)*4~!+~!K'&:~!/*7~!.#~!H~!L':~%x&~!H#~!*~%1~!I#~!+A~#p'~!F~~#-#~,,(~.Z~!V~%;'B'mq-W~!N~%I%#&&#&}#%},%%}'%}+X#%}#&}(%}'%}<%}#%}%%'}'%}:~![)9@~%>~#UA%-%##&~!C%~!-.9:~!1~!-^2/:a~!y,D*J#-5)/4~%23,~#G~!L1~!0X3`~!2+~!!0-~&E~!W~!o,>Y&]~%cZx_&~#O*9#A#'#+I'%#)~!0B*-5A+-((F&*M#)(-7-5+'-3a5Vi~!Y~!?+[)%3),ERHm~!+:D,VG.+)?fB%%*(%)'(#&80%1'8`K8?`+'Z#&O&'H5#*9)A%%5&3))0%39+.*7#()&&*=4@**L)<'_&*+..;(#*+)./&0#3)%')-8(4ixD(&.}%,('aI:,)%,k2231T)I'#/-W7,/'Q#.'Y24+h')37</31&83##&0#),H(?'&?/1##%#&&#%''-%&&&#(&''&#.-'%#%%(,')*'&#&#'##%(%(#%('#&##%%%%('%#%#%%#%#&%##h>w+v<ayvyvcg.uuhKr}g/v|g>u9i[~>g5uI~=RvdwEg;v/g;uk!!TTSx]@RT!U!#!@VBRUU!'UTe-d0c`e&gSdicedFcrdTaqb.kYcAohdYd@a3e+d}dMdtd.aJ#bqcK`dle/e.e'dwdPdodddjbEb}ogd^ofdpduc6j?l%d{drdqc)d7bacOdQ%T#Y)X.sR[yH>6Vyv3[xwLu>vo'!*.[yBacahoj>6Rew3[xqdZa#!a&#^(X-[yG>6Vyu3[xvg3sEr|g.u/Ri9db0T#^(Xa)!-[y;>6Vylg4wKs{JwNZt3@3r=c4Z([xlg;wKt!cpq's@v7A'*a(a+!-a#[y<3Dt?3Dt'>6Vym3[xmg9rxsNJwLZt4~?r?db1T#`-!(Xa,!0[yS>6Vz%NuQs.g4wKtnJwNZtS@3r>c4Z([y%g;wKtrdga8!a(!#&T*Y-Xa#!a0<or[yc3Dtq>6Vz43[y3JwNZtf@3s!Ju}!%Dti:pm3c_%X#tjB5pkd6q!r]u?voC'*-a.a2!0a&a+[yI3DtI3Ds~3DtH>6Vyw3[xx;:s#~<5pKJwNZtE@3r~d`a)!a2T#a.(!+U.X1[yT3Dt`3Dtv>6Vz&3[y&g9rxwzcxstPu.<rAJwLZtT~?r@dZa%!a.&^*Za(/Reu[ya>6Vz23[y1g3sEr}wkg{NuQRg{ci(U#5@b`~,cg#U(2WnH5wugcRh7dX#T(Y,a'Ta!!a,[yZ<]mj>6Vz,3[y+Pv#5ReZKu+=,%!H}7ABwkaS?Rh:BcW(X#<]mrj:ubv/ARekdg%!(!a.*Ta(Y.X1!#sP>Rl*Dt6[y>>6Vyo3Wf*jOvuumvuRgRJuq*!:9<B@bX~3jVv&v@s@5Re[d/rQt{uAvo&a&a*)a2!,0Wf!3Dt0=Bs'>6Re}3[xy~<5s%JwJZt1~Gs)c;&!#2sJkNuXvzq7rxu,Re8dka4!a8(aEZ+a@Y.X1Xa)[yd=Bs(3DtP>6Vz53[y4cX#X&Re:avRe9~<5s&JwJZtQ~Gs*i^rzvdRg+Jv{%!2sbB@bX}kdga,!Za?&^*T1/!a'Dt+[y6>6Vyf3Wf%g/u;s4hGu6?Rh-JvZ,!c%#&RoX54Rivj7uyvf8RgTKvZB%*!2sGh<vu5Rgq<=C::9bb~#dZ#T&Ta6Y.X*Dt>[y93Wf)coZ(T,6VyifluvRgC@95@B@bX~/hFu34cC#T,k/unq8w8Q5RkUklwQuzunq8w8Q5Rk8d/rJu?v8w9)-&!a0a;a&aIWejg3sEr/h1s<DtDJvyZqY5aws3Jvy!&Wei~Hr1:au5@Bag>23E~5c:Z&bX};kKv?w&unuVu5Rjc;>bs)#~@:Rh.=ay<a]C;b`}Vd6s/t{uAvoaxa()!a,a7%-a#a2Dt,[yF2Wo[>6Vyt3[xuNuPRi&NuPwpi#RoWh?vf8Ri%Jv]!%Ri:KvxD!.'2WeAjZu`q9rxu,Re7woeAg-unLq(qA_/*2Wg_g3u5q^9:4E}/jTrxrzv=Wkkd~0UX#^^Xa-a1a5T&a=U1a'*aEa]!a*aPaA-adok[y54Rn>;:p3~Dp5g9rpsFNvZqjg3uJp4~<5p0Pw;5qlJwNZt*@3p1Pw:5p/Ou!5p2JvG'!6Vye=<qnJvh_[xhg3v,Rh3kOwOw-sDuev/Re^dha[a%!%!a+#Ta7)-5TaCaO!aka!a)sf[yb2>Rl!9ARiq5E}Qg=ucRkBE|oJrJ_@Wk~@Wk{JrJ_@Wk|@WkyJrJ_@Wk}@WkzJvO_[y2g-vMRmiKuYC!)&>Ri;>Ri<@3RkNc](X#@9Rk=g5vuRmhKvDB!+'=]meg3u4Rmgd)#Y'Vz3CARmfd`a+!%T'!+#Ta1Ta6TaM-sTDt9[yA9sYd'%Y#s[[xpj:ueunaXRgEjRq,v-vuqdd2'`#6Rev<32@5>:2<E}5xIo9a*X#Y(;5RePJvD_g>vyRgNj8w)v8<wggs:RgXiZt|vjx,hSq3ah!-(~@:Ro/Ou!5RhWj^v(pyw8unRhUdx-UY#^Ua.a3a70!)%UX1TaDa)'omRiRRhE[y:3Dsz=Br,>6Vyj3[xkg6ruwjcqsrPw;5r*Ku]D'Zt-@3r(~?r.i[vwv]dU1a--U#`a4(g/vsRhPOu!5RhLj:rmu9Wo!~@:wdh@g/vsRiTjXuvvNr}:RhBj^v(pyw8unRn]dz1UYa'a+^Y(!aETZalaRY.Ta?a4[yDJw1!#qLsW>6Vyrfzq-pLflpwRe|Js>%!Dt@3Dt&Jvy_[xs~HrnjMuwpsw'RecKu+D#'!t<~Grl~?rjg5u-x,gwp{ah!-(~@:Rg~Ou!5Rh'jXuvvNr}:Rh#cW#X/c;&!#2sLi[v7u7RgpJv)(!iLrxu,Re6j7v@s@5Se[e7d`aW!Za(a`T.a#!a3!&aDa-!9)Dt_=6s+3[x~~DR|h~DS6avhGun5RkZj3w)v-]mkKunB!&*]kb97R|i<ARk<c:Z(6Vy}Juh'!wziMRoS:F|vkLuauJv5vtvQRh1d='T+Y#VyO~DR|jcF#T'7R|g97R|kJv3'!ay<Rj,Jvh&!:ReXcsa6*a+#a#_aIRf9aLRf?c,Z&Rf5Rf7c.Z&Rf;Rf>cQ#%T'p-Rf8Rf=ct#%'(*!,p,Rf4p+Rf6Rf:Rf<d~'Ua%U*^UYa(!a,-!#a4YaTalaEX0a8a<Weo3Dt/3Dsx=Br93Wen~Dr;~<5p<JwNZt2@3p=Pw:5p;Ou!5r3c7&!#:p>3Ds}KvGB)_6Vyk2sM=<r7x'eovA(!hFu1ARf}cV#X&@r5j6rvwQa^Rf3c=Za'wkghJv__g;unRggA53B9=b^}%j6uduo5Jq;!(hIv%2Re`Ou4ARe_e%a#^^^Xa&!a*a2!&a6YaP!*ad!#a:aE/5Rn?[y@>6Vyp;:pE~DrY~<5pBJwNZt8@3pCh=rt3rWPw:5pAJup_[xoNuPpF9c!#'45pD5ARn)d8#X'X*3@rU72s]h>v<<sSjJpqvewOJq/(!hNw'5ReBk0s2u3w/w'5ReE5@Jq.!a+JQ!&WeU23d(#Y&RjG5]jBk!u7w&u0udARjEe#+^^^Ub#!a2/a`Z(agT1!a-a;|@TaG!aS[yV=Re~fow'RguNuPRe?bz#'>RoUWeL>:Cbb|?JwPZtVg6ruRmzJvD'!6Vz(g/vmRh~Jvy_[y(g9voRgyx*cy(#2>Ri2B9b]~9kIw9u7rluJu3Rg]dI#a%UY'@=p%CAx.gQZ&RhwwygtRm{x5g_Z'+ABqR9Woa=Bp&dV#^*Xa'!&@o{g4v]Rk;Jv{!%Rk[wkkiA5RkiwwfUB=x,fUuqC&*!>RfTg8v0RfV~ARfSd;rJsAuAv9wR'ae+/aO!a@aza/a#[yQ@Wg!2Wemg3sEr0JvB_g>uvReWg2v+Re=KupB_+[y!2AbY~-~Hr2AJwD!(h<~El>h<~El?Kun@+_:9b`}Kg-v/Ri3g;vtwyk_9]k_d=&T#*U.6qh@Ab`|K9:H|CJv[!&3Dtex'fDwC%!Rf[9WlMd[(^X,!a%Z06Vz!@WgBg=v~Rgvg,QRe@awd,#Y+jTv|Q~EfWj]uNr|~FRfXdy#Y&^Ua%!aO.!(a)Ua;=!a@aKap!a-,a!Ta]a[rSa]p?[y82sK=Bq~;:p:~<5p8Pw:5p7d'#Y'Wf(;RnRi[u4w&RgJJvG'!6Vyh=<r#ijuuv/sIKuYD'ZtG@3p9~Gr&d2#`(g<vtRgFj`u5w&rqpxRf2CJuY!+:wfnTOu!5Rg}jNs1ucv&RfwJvA!&3@q|BDcC#T,k/unq8w8Q5RkTklwQuzunq8w8Q5Rk9dga#!a'!a=#a0!:+Tb*b@aO.a4!aba8aFJv^}?!VyR~Dr<g;u%Rn.~<5p[x'e`wNZtR@3p]Pw:5pZhNvjBp.woe_g5u-r4JwF!%DtO3:ooc7&!#:p^3DtpLuGw(!+%)Dtk6Vz#2sd=<r8d'#Y([y#<x3gJt`w@!)%}MRiowzikRij=]ilxAf3,U(#B2Rf#g0v-Rm[ck{`U#]giKv3>)!&6Ri154s,KuGB_%@r68r:dJ|t`#X(9<E|u2@H|rx3gJu?w'!+'1Nu7Reg4=H~+9<wxgY95Rm]xLggZ-`(X}U2:Ri4h<uOawRmsJv__5@bb{jbV~3dka#a'a]!,#a+U=a>b6a3b%!/aKa/)!arwve^VyJ;:pR~DpTg3uJpS~<5pOPw;5qmPw:5pNOu!5pQJvG'!6Vyx=<qoJvA!{~Jup!%@qk7Rn/KvyD!}''[xz;>wkh'?Rh,x8gyt`w5D!&),(SgyccRgztJ@3pPB5p#d'(Y#<]mmifubw&RgoJvE&!82s^JvF&!8Rf,ADb]~;x=h'rNu]vK!,%'*0RnORh)4Rh*AqQg-vaRnNg;wHwkh'ba~4cE#Ta*x3gctyw@'!+%RnFRnD<4Rn@hFvK5RnCxWg[#`&a0Ua()`1Rm75Rg[c]%X#qi8Rg^NvdRj>BwzgZauwji7Rm6A4wgg]d1#&(*,.0a#Rm;Rm<Rm=Rm>Rm?Rm@RmARmBe%#^^^Xaea?aC/b+(,!a+a#!a/!>a&Ta<aKbD!2wphBRnk[yPw}hE|.=Br-3Dtm>6Vy~g6urRf.x,hPrNav!%'RnqRo%Ro#Nu;q[Pw;5r+JwNZtM@3r)d'#Y'Weh;xChL#`&RnmRnoKu}>%(!Rne~Bs-;2wjcussJv+'!aYSO}6@B<5?ba~8LrNvj!.%*ROwungw~ng~:9;Ri^>wtnig;wHRnixDh@|(UZ.x1h@|)!#:2<H|*xHn]#-UX'3Ro)z=iT}6ARns=Bwsn_wpnaRncw]aR(#UXa&Ua*a/=]iPd'#Y&Ro'WnXf{QRm2hNvj]nZd`'T~&1`{|`#9b]{}c:'!#Wl{>@=be}]?cl{{U#:5Abb}Jds#^YaF!a*b4a#a3aPa>&Tb!bH!*a_!Eau?/a&RjY<]gj>6Vz*;:pe~DrZg,QRj1JwNZtX@wihspcJvZ&!VyX9WmOJu|!|N2WmHJvh&!]ht~Bpbcn&T(!#RmQ<s7Nu;padH#X'`+WmJ@>RmKCARhnKup=!)&Wf+:RhqNuPpf9c!#'45pd5AwghpARn(Ls@w!%,)!RmP@Wfe<E|IJva!&WmNg8vsRmLd`*.`#Y'Xa!axRn*]hrA8Rhug5s@rXg8u!RmMd8#X'X*3@rV72smdI*#UY&RmICARho~GsgxVgd)Ta'U-Y&Xa!T#RnEWnA@Wffg1uDRi0hFvK5RnBxGnG&#`%owp)@wsf+bX}Ze-*1!a*^^^Ua|!#a.aq&Ya2!a>.a6!a:aO`aJDtL[y`@Wg#>6Vz12@wzoYRoZNuPRi!NuPRhzg=ucRi,@=b`{Yg=ucRi-ACJvB!&Sh[ebSh]ebi`wUuFRm4Jw2_[y0JvB!.<Ju(!&SoG}6Shd}6<Ju(!&SoH}6She}6Kur@._g5vHRieJvx!{L2G{Kx6gd'T#?Rh82Wi5cZ#X(g1w)Rm5dW-Y(Ta#!a)!#aYa=wnfE=su2>>bU{0j9udv:<svj8uQv-7RgHdE%#^'sq9sp=>Bb_{TJv`!&g/r|snj6v(us5d,#Y(56H}[978H}]Jw5!&g1rushJvB!+j;v{u5?zDhd}6}bj;v{u5?zDhe}6}ce*#`(^^^a[aea!=!a6a*aoXb1a.!aAbL!b>,b'aL!aV@Wf|2Wlg3[y/JwNZt^@3piPw:5pgJunZou3@rsJva&!Vy_g<v~Rm#JvG'!6Vz0=<r{Ju{%!:pj@WfsiXuJu3Rm:JvZ&!WfA~Bph@c4Z&Dtwax5rubx(#:awRk1@d,#Y&RfjRfid1#,Y(@Wfp2Wlrg5s@ryKu[@!,'=]ig9wlk?Rk>g5u-rqJvy'!@9RkQcH(T#=>Ri~@<wkj(Wj(KuZB*!&<7rw@9RkRcH(T#=>Ri}@<wkj)Wj)dg(Ta2Xa9X#`-!a*CARhg@@=I}d9x;c~#X%so=<sj>2@@=aybb}XjWv0Q~EfEj3vLv;<d,#Y(56H}`978H}_dgaPaFa'a/!#a3Y0a_a;a|!1(a7-[yE3[xt;:pJNvZrrg3uJrvJwNZt=@3pIh=rt3rxPw:5pGOu!5rpJvG'!6Vys=<rz@c4Z&Dt(ax5rtJvZ!&~BpH@wsfNg-vaRlNci*U#=<wei<F}a5@Jq.!a*JQ!%@qZ23d(#Y&RjH5]jCk!u7w&u0udARjFd/prq=tyvpaEa(a:.!a1aZ(@@=I}:9wpd%=<sX55w_h}@@=I{t=ay<aU@@=I}T=ay<2@@=I})?C9:9au@9Cb]}DP~=x-fAZ(2Wl1=ay<aU@@=I}>5@d##Y+jTv|vV~EfFj]uNpn~FRfGdgaK!Z2&!a8a-Tb({E!acTbM*!a(DtY[yYd'%Y#sl[y*hHvh>Re5x2c{Z}.j4uCvcawRiMd+#X+_x&d!},<5RkX;2Hzw@x,gavfB-!{CcF&T#Roe;RodwWbBg5urRgaKvHC*_6Vz+<4opieuew&Rmq@d]&Y)X,T#X0Rh}<BqP=4qS9:ReMg/ujReNJw0!/<Jui%!bd{kawwnemRelAxUa?a3#*.&UX(Ya+a/RhvRnQ<o}9Wmtd-#Y&RgSRmw9;Rmxay=Rmyg-vaRmuxEhSrNu,v-voC!%(aR.a(a7+1Ro1>Ro5CE{A9b]{@;5x#eO{:g;urRi+KrNA!%(Ro3>Ro79;Ri_Ku@>{;&!x%gX|{KunA_+g5QRj/g3u5Rj#g>uERj%wio/xRhS&!,!#^1U}wba{8>>@=be}qC@:D5ba{7Ku+A&!}x?ba}t>>@=be}se(aA^^^Uat!b0#{pa+awUazbGa#aLb9bgaWac'a5TbS=Br!d1#`%scp_Jvl!#rT>Re0JvX&!VyN=H{Fcm#U&:pY=ReaJv2&!]h0=]nUJvG'!6Vy|=<r%JrM_=]h2@Wlud'#)U'Wf'b]{i=]h/Jvh!&~BpWg=v]RnMx+ny#'Nu;pVwjnu=]nwxJnx,T#`&Reqwjnt=]nvieu9vrRjLLuYwP(#+!th@wih5pX~Gr'g5v/Rh4KunA'!-CARnP@wwiN:Rm_9x'cvw>!|l=<saKvAA!0&3@q}>w^e1bp#&Re2Re3BDx7gH#T|f5H|eKuZ>!%(:qNAH{]Jv6!+3B2B9=b^{X<5<B92:E{ZLvhwA(a;a%!igQuyRmad+#Y}m@3Rh5d8#X'X*:AqUAHzmaxwbh<aXRnVcF}RT#Nw&cj#U(BWnug/vsRntdka)(a3+.Zb7aYYan1!bVa@Xa}[y^@b[{G=H{+hFu73Rj&Pv#5ReQcK%T#sig1v{Rj'Ku+D#'!t]~Grm~?rkKuMB!01d5#`'Vy.ta3Dtu~Hroc8#'{^45s85AwZbP&!#Rn!wghxWn#KvEA!)&2RlA2RlBx:h|#(T,=]j09Wobz>x]z/@awRoTd+#Y(az]hFhCrm4d,#Y+jTv|Q~EfMj]uNr|~FRfOdCa!Xa9_X#@<plJvf!%b`{(9;Rgwc;.!#2x7cw#T|UDb]|T5Ju={(!=@E{&Jv)&!Ab`{'awJvf!~*>>@=be{#KuY>!+&4Ezyi[ugv&RjIdea+T)#UXa&T-T&a!Rh9auRmW=]kLg5vuRn+g3u4Rn-Ow6ARn,hHus5xNk?#UX(U~)/g8v0RkD~AwkkF?Ri.OuNBwkkA?Ri/d|a2`a*^UYa.!aBTZaTa'Xa;!(!2!-a#b2[yC>6Vyq3[xr2Wi?g1rusVh%s?DtF~<5rbJs;%!DtBfswKtCj[uvuSsEu3RgVx3o:u+wN'*Zt;@3rd~Grh~?rfg8w)Lq)qE&-a%!>bI|`jWv0vV~EfCjTv|vV~Ef@j]uNpn~FRfBcK#T']gWNu7x,k7q4ai(0!hHv8<RhmkMu9vrsBuev/RhlCJvB!,g<v{wchh~@:Rhji[vrv{wchi~@:RhkdS&a5UY#Ta!RgPwwiI5BwciI~@:Rh`x'iJvj'!5]iJPu8Bwch]~@:Rhach)U#h3rp]gLh@t|Ax,hTq3ah!-(~@:Ro0Ou!5RhXj^v(pyw8unRhVd|)`,^UYas!a?/a2Z'a^Ta{Tb7Ta(a#!a,Wf&9sZ3DtAadamov=Bqt3[xig8vsRm~>waiL2b`{QJv*_Ouv2qgj<v]v2BqfdR'X*X#Y-@3qr~Gqv~?p6hHv-]glPup5Lq+q?_%*b_{qF{n9b^{rOu4ARhpKvCD!+&~Bqp:5Dbb}nwoiKl&unuTuBv]v+ueunaXRf0=Jvh!0nKufu8v1w&w7q%w&uHrz:Rgnj5w,uxDJq/(!hNw'5ReCk0s2u3w/w'5ReFd>Za&!*UaA=<wkgsRnSJv^!%Refifw3vyRgOKu_B'!,<]gkiiu:w&Rh<=C@a^<B57@2F{[<B5@aW:=3away9A5aW=<B=C@a^<B57@2F{Ie-#`(^^^bCara.b8aza6!/bZ,!adTbnTbOb+aFaS!aAT9@Wf~2Wli3Dtl2@d,#Y&RfnRfmJwJZtN~GqyJva&!VyMg<v~Rm%iXuJu3Rm9Jv[_=]ih9wlkDRkCd1#`(@Wg>2Wls3cH#T(@<Rj*=>Ri|b~'#23s9h<~El.d'#Y&Dtxi^rzvdRl#d*#U%(o|B2s`hJwSaxRmDKv4B&!1:Rmdd5#`'Vx}to~Hq{x'f1v3(!BA5ba|bJv_&!Wfug1v]ReIdO+U/Y#&G}-8wze=Rh{g1v]ReHg/uQRf/by#)ibQwERl/cH#T(@<Rj+=>Ri{cNu+vlax-!(#a0qa9<Rii2;;bU{H;x<i=&X#Rk`<4wwi=C9H~8xAI(Y#<azRi@45wXI<B9;5bb~7dL(X#Xa(+!aL6Vy{g5QqOau:5au2@ay547EzbxOcU(UX-T#Ta#:Cbb|A?wjh/b_|SOw6ARgtihr}u7Rhy<d1#T)X1@@=I|~=ay<2@@=aybb}Sj3vLv;<d,#Y(56H}A978H}@dGpvs@uAu`vcw9*!aFa+ai%(b!aXa8.a?a[ozWey=sU2@G}Nch&U#Rf_WexKu+D#'!t:~Gr`~?r^j]uNr|~FRg*j^psurwJt|RmcKv)@&!)7Rkv~Br[@wxfO:Rl3co#U'6Rezj_q#vIuavjRltwzeyh@vr5JqD0!>aY?C9:9au@9Cb]}9cl#U*5;5<H||jbuus1ucv&Rfvg1v~d/pppzqFr^a--a~!aMat1(hFv;Wiz@@=Izoj5uuv-7Rix~Cw`fk2WlVcZ#X,k)u3vWs@u2]ktg;wEx'fBq(_2Wg/jTv|vV~EfoJv]!15x'hzqG!(P~EfU~CRl_j6v(us5x4i-#T(2WmZ?C2F|d>Kq<aj1!*jTqIsBv=Wl`~Cw`fi2WlWj`v0u*~>RlR=c>Z,k#u3vWs@u2]kr<c1Z+jTqIsBv=Wla~Cw`fm2WlXdmb3!a{(arZa`bkTa%TbQTa-a9+c'!aM!/[yL=Bqug.w'RifhFvyDRj.g>vgwyk^9]k^Jv3_@WfbAARkhJw2_[x|JvB_wkoIRoKwkoJRoLd'(Y#<]gm=<9<H|yd'%_X#skDtb3awwqkgNulRkgdB#^',9:p'hJwSaxRmEBwVb8@4=H|qLu+w50&!)@3qs~?pU>Awwn;;Rn=c:Z'ARn<=<qwKvC@!/&~BqqJv6!&]eVb^z^xRge'/a%+^`#Sge}6<4Rn3=]n0Pw2>Rn8Jw0!&>Rn:>Rn6cY#a7+!a&=<wkaNw~h3z_c5Z{=wjh#=]nLKv^D!&)Vyz=bW|swYb<WetcG#T(2wxa@qVx@gD#Y&b^|V5JwG&!5bb|pg/w&RgD@x=kHs=uAvn!a%%/'+RmSRh694Ro`g-vaRmRhHv-]mlxCcS#`&ba~.5cD#Ta)P~=d,#Y(56H{>978H{Dd_#{2^Y%_+qbbb{6g3sERhsbU{?dfa.,`a(Xa<!aiX#(55RiG54RiHcI#T'WiU3RiVNvdwtfcRlKNvdd,#Y&RlHRlExQgf.1*^T'X#Sgf}6Wn4=]hfPrk>Rn7Jw0!&>Rn5>Rn9Lunw?&a2!,5<oq@@wqfdRlJj5Q~=d,#Y(~ARfcOuN]fdDKw;ay(}i!547E}j?cI#T(@5bV}iCbV}hdv(^^Tb?a40,b##Tbo!a*bR!a<b|a/!aKai!aU[yK=]o^g:v>ReGJwPZtK<7Rh+h<~El,Pv#5ReR@awwxjCg,ulRjDJv6&!]j!z?aQeeg>w=Sh<eeJw;!&axEzOg,Qosc!#*:wkeJ]eJ>x'h-u(!%Ro.w~h.zPdNZ(X,Ya![x{;9ReY;wkgxRiF:x?ap#Y&RmUg<s2Rkod]+UY0TZ'!a&A9sw<=bczLNvuw{gqzNhJwSaxRmCKuLay!#&s_Rf-55b^{uJvZa!!c%#(55Ri654wmiu5RiuawLu,vp!+}^%b_}Y9;wkgxba}o>A9:=b^}zKuh=a''!3awRk3c*'!#aHRk6c+Z&Rk5Rk4Jv)&!awRjSawd9*`#0?C2@EzMj8u<uJ5RmbjQrquJu3x,k>uq@_+=ayb^|W~ARkEOuN]k@7dhzV^X/X&a-#zRzSb`zXcJzTT#2WkVKvDBzW!%FzY9;5bbzWjQrquJu3Jw3%!b`zU=ayb^zQd:#X(T-a!6Vyywxh}=b]{Jg=u1RiAdGp~qHtzv!w(wA+a+a;<!aJaYai'anasb(=azRmV:Cbb{MLq2vb!%')RjuRjrRjtRjqx3jnqCw3!%')Rk(Rk+Rk&Rk)Lq2vb!%')Rj{RjxRjzRjwLq2vb!%')RjsRjpRjfRjex3jcqCw3!%')Rk'Rk*RjkRjl9<CbbzfOu4ARhxLq2vb!%')RjyRjvRjhRjgx=joq*uKvb!%')+-Rk.Rk%Rj~Rk-Rk#Rj}x=jdq*uKvb!%')+-Rk,Rk!Rj|RjmRjjRjidAq&qKs@uAv8Aa.'*-a@a&0!aM@a5[y73Dsy3Ds|3Dt):wxgI2sHJwJZt.~Gqxwsf0ikrzt}Rl0Jvy_[xj~HqzKv_A|D!&WfP8axRoVcf,U#k(v]v+ueunaXRf1Ju}'!g8u#Ri=jQw!sCunLprq>!,')~<5qeGzq9F{W=c##%s5au:5aU3CBE|;d4#X(D!a&6Vygx(b;#(=]ed?C2F{N<capoq2r[a&!aPa9,'Pw;5s:@@=I|,55w_h|@@=IzcP~=x'fCqB_2Wl2>aU@@=I|1OuNBc1Z+jTqIsBv=Wlc~Cw`fl2WlZ~AcTa%!Z+jTqIsBv=Wlb~Cw`fh2WlYk+uNqJsBv=WlSg,u3dca3#UXaMYa)TaB-=cM|7T#<bI}l5@B932:aV2G{BOuNBJq:|M!5Ezt=<B=C@a^<B57@2F{v>cB{/T#=ay<bI{3Jv6!a.6BKq0ah&+!5E}HP~Ef{978BaU@@=Iza<7d#.Y#978BaU@@=IzH~AJq0!(@@=IzG978BaU@@=IzFe,aU*Y&^^^bvJb,b:bFad!a,c2Ta>aL.bo6!a#CbTa'T#Re{2Wlh2@G{yg6t~Ro_NvdRfticuRQRllJv3&!x&c|zs@Jw3!%RflwpfkRlpKuL;%(!Re<@G|C2GzdhIvuBwgjAg-u0RjAKQB%!(GzZ@G|5NuuRl7d='T+Y#Vy[g<v~Rm!==G|>JvA!)@wma=]m1ifuaw&RmnLs@vT'!|/+[y,g:v>ReTJw1!#qX=x!eC{bLu+wT&)ZtZauq_~Graci&U#F|89:r_Lupvq!.)&2RlG8RfaC=x!eF{_h?rpWlmd&'!#X|&]k::xJey#`'T|+<E|&2@H|%dE#(^,g;u.RiEg6vjRiC9xCkA{O|zY#g=ucRmXKs0@!&*@G|m@awRknJuh!,3d(}gY}eJvj!%Rm):Jw3!%Rm+Rm-Ls0w(&!a(a#@b[|6cZ#X'7RkxWgAOu4ARn'dH'U#Y*Vz-Wm'CARm}d]*#a%^a*T'aK!a<9bV{PC=p*Jw4!&SgxcbB5r]idw(wBRmF7xFkt#&`(Rm/Rm8E|!JuY_9:Rl5=wrgr2:bbxd@xXfB(a*#T+!.X0X1Ta/a'T&RlDRfL>RlyARl9b[z[>RfZ:RlL:RfRwlg/ARl;9;RlxKv,A/!%7s69<74=BA5ba{-8Bde#`a<XaKYa1,a'P~=wxfB2bZ}}?C972@@=I}r8@55B9;5bb}G978B2@@=aybb}3j3vLv;<Jw3&!>Rfk=ayb^}4~Ad1#`*@@=aybb{w2@>==<bbz]dx+UY#^UaF!a9!bB'Ya1.!ajXa#%olRhD[y=3Dt#Ov5BrHKuMB%!(Rf^Wep~HrJwkiQjKr|~FRg)Ku+D#'!t5~GrF~?rDdV)UY,Z/_7RkuG{<~BrBg,rlsO:235B@bX}|d?a1!#`(6Vyn5@d##Y+jTv|vV~EfIj]uNpn~FRfH7Lq2vb1!a9-978BaU@@=Iz9978BbU}#~AJq0!(@@=Iz8978BaU@@=Iz7~AJQ|}!978BbU}!JvkaK!AdUa21-U#`a+(g/vsRn~Ou!5RPj:rmu9WhOjXuvvNr}:RhAj^v(pyw8unRn[kPr}p|u7vwv]RiSBd;pppzq@qHQa?(b.!a.a`@.|xa(hFv;Wiyj5uuv-7Riw~Cw`fg2WlU978BbU|wOuNBJqG!(P~EfD~CRlQcZ#X,k)u3vWs@u2]ksg;wEx'f@q1_2Wg.j]uNpn~FRfqJv]!15x'h{qG!(@@=IzK~CRl^j6v(us5x4i,#T(2WmY?C2F{1>Kq<aj1!*jTqIsBv=Wld~Cw`fj2Wl[j`v0u*~>RlT=c>Z,k#u3vWs@u2]kq<c1Z+jTqIsBv=Wle~Cw`fn2Wl]dn1#c(a(b^a2!b/bAT(bj!aDa7bu,a_a{c0!2T0g:v>ReD2@G{42@G{5~DpM~<5rc=Bx6i>{RT#RnI@zCx]y]z:2Jv[!zr5Awyk]9]k]dD(Y+X#6Vz.g=wKtgwhaCwgmTWj2Lu,w%_+/[y-B;b^xeg3u3Rj-2@bX{*KrJ<!+'@Wg(g?QRlC@Jv`!%b[zIwsfII}8JQ_@w|kW|=Jv(%!AqcOuNBJvEzh!bYzjLs@wP#(0!oy@>RkdJwMZtc3Dtd@BcG#T'9bWxg2@2Fznd*#Y+;2x'c}w<zizixNgwa#Z'U+!/!a'!a+w~g~z6wcn{Rn}wcnzRn|5Rh%=]nJg5vuRmvNvdRlvcprJu}w*az*a#!%.a.'Bot9qT]kj@Wg'ay2Gzv@Jv`!%b[zEwsfHI}1;ck#Ux`<Cbbx_Lu+w!a&0*!wko*wwo,So,}6Juqxf!E}PigQuyRm`d3(`#8>Rn%:A5B;bZ~%KvhCa!a2!x>k7#Uxb@b{#xaRk7Jw0!)>wwhlShl}6>wwhmShm}6CJvB!.x'hhvj{!!5Bwkhhbaz}x'hivjz~!5Bwkhibaz|xEhTrNu,v-vpD!a%&/)a3a.,%Ro2t[CE{)@3re9b]{%wjo09:rgc:Z&Ro6=<riifuaw&RmoKrNA!%(Ro4>Ro89;Ri`dSaL'UYzxZb)7Rka3xRhT&!,!#^1U}vbaz{>>@=be}yC@:D5bazzKu+A&!}{?ba}y>>@=be}wxBh[t`u~vJvr!%a!a()a,a0a4RoC=]o;Ju(!%RoGRhdwjh`=]oAg>w#Ro?g5vuRo=NvdRl|Ku]C.!&;RoEJvB!%RoORoMBx'h[v+_?w~h`}~5?w~hd~!xKh]oiptu-utv.vp!#%&a30a@a'a+(a/aOp(o~p!RoDJu(!%RoHRhewjha=]oBNvdRl}g>w#Ro@g5vuRo>c[#X']o<CauRoRAd-#Y':RkpauRoQKu]C.!&;RoFJvB!%RoNRoPBx'h]v+_?w~ha}t5?w~he}ue!/UbhYacXaW^Tc&a;b:a-c/#b&aja1(!cL+!bKbt!bmcRc9aIc?8[yW3Dtt94Rg`Jv}!&SiRMzBhEebShEMNuPRe>x7gL#TzuwjirRipc<Z&>on;>z=h-MSh.Mwqczx'a7vj&!>Re4@=ResJt__NuPRi*NuPRi)j]uNr|~FRfzKrJ>_+@Wfy@Wf]2WocKrJ<!+'@Wg%g/QRl@@Jv`!&awRl<wsfFIzgLu(w*!.*&ShBMwvhIRhI9;RhNx1hK'!#Sn]Mx1hK~0!#:2<H~7cNu+w7D*'1ZtW>Rn1~?rOc:Z&Rn2=<rQ<7wjh&=BSnLMc]#X(6Vz)w[b=a!U#9wzgMc3#&(RgMRitRis<x,gKt`ax!&+SioM=BSilMc3#&(RgKRinRimKurB,!&SiQMzBhDebShDM6BJQ!(P~Efx978B2@@=I}WLrJw!!,a*&@G}O@9wkibRid@@x'fKwC!&SlDMSfLMjUv~Q~EfKKv3@a+!(hFv-]mpx/hYZ(C5RiWz<o/MwkhY?So/M@x,gbvfB*&!SgEM:SoeeehFu3:Rgbda(,^TZa)X/7Sg[eb:2RgI~BrMC@wgkc:wwkcRerx3h(uUvK!&*,SnOM4Sh*MArRg;wHRh(x=h;rJvPwI!a4',a'0@Wg&=BSh/Mg>w=Rh=g3w*wwgGRgGcW(X#;Sg}M2Gzk@Jv`!&awRl=wsfGIz`dKZ*T'Y-:RhR7RhQg5u-p`j6v(us5d,#Y+~Awkia?RicOuNBwkibba}Ld6p~tyu_vbAa'a+!a/'a3aEa8a!>Sh,ebJv{!&Sh@ebSaReb9;SgwebNuPRi(NvdRl)NuPRi'hHu^<Rm^Jvv_@Wl(g;u1Si/ebKu'B&!*Sh?eb@Wl'z@aPeb95Si.ebcpputyvjB)!,&a+0a%ShAMWeK@G}C@WfJ9;RhMwvhH9w{ia}ix,hJvRA1(!zAn[MRhHx1hJ~*!#hFv(BSn[MBJQ!(@@=I~'978B2@@=I}2db.Ua<'X}+T#a0XaG2G}E;wkg|wuh!Rh!x,hZu,@)!&So0MVy)C5RiXACJvB!&5RiY5RiZg8w)cG}*T#2@bU}=KsA>(!a.3wkhZba~(x,h^u(A!&(SoCMRhb5Bz=h[eb?w~hb~6x,h_u(A!&(SoDMRhc5Bz=h]eb?w~hc~6e)aA1T#T,^^^c-bMb&blcPaP(a/!0!bA=b5c@a(!bfbrc#2afwmhARnjwchORnp2Wlf3DtsNvdRl-2@wpa<]m0bx(#:awRk2@Jw3!%RfhwpfgRlnKQB%!(G{V@G|'NuuRl6d='T+Y#VyUg<v~Rl~==G|<Jv+'!aYShC}6@B<5?ba~8@Jw3'!g2QRljhLrpWlOd+#Y'g.w'rIg>w*wgj@g-u0Rj@Lu+wT&)ZtUauq]~GrGci&U#F|39:rELrNvj!.%*RhCwunfw~nf~:9;Ri]>wtnhg;wHRnhx3hDs@v~!/+'@Wfr@9RkSNu&Rlo=@<5GzoKs0@_+@Wl+@awRkmJuh!-3d(}pY#qWJvj!%Rm(:Jw3!%Rm,Rm*de&!1U-U#`)Re;@G|.@9Ri82@wjfvRlq=@<5GzpLvOvr!).&2RlF8Rf`C=x!eE{.Jw3_g2QRlkhLrpWlPde(!#U{s,UXa*Ta'[y'g:v>ReS;x0PZ&RnlRnn~HrKJw1}f!=x!eB|2w]aP(#Xa&a*Ta.Ua2a7=]iOd'#Y&Ro&WnWg;u.RiDg6vjRiBNvdRlzhNvj]nYJuW_2Wm3x)kFze{9d])!a.!,Y01!#&aC!a3RndC=ox~BrC@2b^{pg,rlse7x'ksuq!%Rm.E{xidw(wBRmGx9o+)X#wwo-So-}69:Rl4@xSf@a#XZ'X)X,Ta(/ARl8b[xc>RfY:RlI:RfQwlg.ARl:9;Rlwdn'#^XafaQa1X1TaHTa)@b[{zcZ#X'7RkwWg@Ou4ARn&x)kG#{,g7u/RkGdH'U#Y*Vz'Wm&CARm|bx#(A]gUbUzJj9Q~=d,#Y(56H}l978H{U7d,0#U*2>ABb_xZ978BbU{e~AJQ{g!978BbU{hxMh?ad{oUYZ.x1h?{l!#:2<H{mx3n[t{vl!,&a%3Ro(z=iS}6ARnr=Bwsn^wvn`Rnbd`*T}B0!#^X'BG{c9b]{a>>@=be}F?JvS!&BG{d7BG}(Bde#`a1X,Ya@!a'P~=wxf@2bZ}I56B2@@=aybb}08@55B9;5bb}<j3vLv;<Jw3&!>Rfg=ayb^}&OuNBKuLA!)a!P~=x#fD{f2@>==<bbzl?C972@@=Ix^d6rSu,v7w*C(0a)a6#B+a%!sQ[y?3Dt%3[xn~<5rLOu!5p@Ku+D#'!t7~GrP~?rNKvlaya7'!h+v-5qMg=t|cd,U#5AAaa5Abb{S@52B5@a[@52B5Gx[iXueu;d<#`a(!/549C;ag>23ExY5@Dah89b^~689Jv)!~2b[~1Lv'w(%*!a#bX|aPrmawRe]keu7uhv-q6rxu,q`xTo]/a5aU!bNaDXbi!b-!ao!b<bwA!#5@B932:aV2G|:d-)Y#hJrL>RhG<7@C5<H|_=Cau:5aj5@B932:bJ|ng>vIbs)#?C2F|9jPv0w.vISh-MKvUaz(.!9ABbb|[5;5<H|Eg>unwfh;9:4E|YjQsBt|vjx'hYq3!(?C2F|J:2<BaY?C2F|GOu!5x,g|p{ah!-(?C2F|c9:4E|OjXuvvNr}:Rh&i[w*t|cd+U#jJvsu)vsSn~Mkfrmu9p}u7vwv]So!McW#Xa!ax5@A5aY:5;5<H|>kJv~vYrquJu3x4ib#T)2@SmZM?C2F|Bj:rmu9@xPhI(a*a#U#`a3-5Abb|L~@:RhK9:4E|0@52B5G|#C::aY?C2F|-:2<BaY?C2F|.5Jvk!a)javYrquJu3x4ia#T)2@SmYM?C2F|HAxPhH(!a#U#`a*-5Abb|4~@:RhJ9:4E|R@52B5G|F:2<BaY?C2F|Sc^#Xa2j=Qq5CJvB!-g<v{z;hhM?C2F|Zi[vrv{z;hiM?C2F|XKsA>!a)-g<v{z;h[eb?C2F|]i[vrv{z;h]eb?C2F|^iZu.vix,hZq3ah!.(?C2F|QOu!5ShXM:2<BaY?C2F|P", 13494, 2713, 49, 25, 61), Ue;
(function(e) {
  e[e.VALUE_LENGTH = 49152] = "VALUE_LENGTH", e[e.FLAG13 = 8192] = "FLAG13", e[e.BRANCH_LENGTH = 8064] = "BRANCH_LENGTH", e[e.JUMP_TABLE = 127] = "JUMP_TABLE", e[e.VALUE_MASK = 8191] = "VALUE_MASK";
})(Ue || (Ue = {}));
function Gt(e) {
  "@babel/helpers - typeof";
  return Gt = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, Gt(e);
}
function id(e, t) {
  if (Gt(e) != "object" || !e) return e;
  var n = e[Symbol.toPrimitive];
  if (n !== void 0) {
    var a = n.call(e, t);
    if (Gt(a) != "object") return a;
    throw TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function sd(e) {
  var t = id(e, "string");
  return Gt(t) == "symbol" ? t : t + "";
}
function G(e, t, n) {
  return (t = sd(t)) in e ? Object.defineProperty(e, t, {
    value: n,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = n, e;
}
var Ke;
(function(e) {
  e[e.AMP = 38] = "AMP", e[e.NUM = 35] = "NUM", e[e.SEMI = 59] = "SEMI", e[e.EQUALS = 61] = "EQUALS", e[e.ZERO = 48] = "ZERO", e[e.NINE = 57] = "NINE", e[e.LOWER_A = 97] = "LOWER_A", e[e.LOWER_X = 120] = "LOWER_X";
})(Ke || (Ke = {}));
var mn = 32, Bi = 21, od = 2097151, na = 2047, $i = 0;
function ld(e) {
  let t = e >>> Bi;
  return t === na ? $i : t;
}
function cd(e) {
  return e - Ke.ZERO >>> 0 <= 9;
}
function dd(e) {
  return (e | mn) - Ke.LOWER_A >>> 0 <= 5;
}
function ud(e) {
  return (e | mn) - Ke.LOWER_A >>> 0 <= 25;
}
var ir;
(function(e) {
  e[e.EntityStart = 0] = "EntityStart", e[e.NumericStart = 1] = "NumericStart", e[e.NumericDecimal = 2] = "NumericDecimal", e[e.NumericHex = 3] = "NumericHex", e[e.NamedEntity = 4] = "NamedEntity";
})(ir || (ir = {}));
var sr;
(function(e) {
  e[e.Legacy = 0] = "Legacy", e[e.Strict = 1] = "Strict", e[e.Attribute = 2] = "Attribute";
})(sr || (sr = {}));
function hd(e, t, n, a) {
  let r = (t & Ue.BRANCH_LENGTH) >> 7, i = t & Ue.JUMP_TABLE;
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
function or(e, t, n) {
  return n === 1 ? String.fromCharCode(e[t] & Ue.VALUE_MASK) : n === 2 ? String.fromCharCode(e[t + 1]) : String.fromCharCode(e[t + 1], e[t + 2]);
}
function pd(e, t, n) {
  let a = t + 1, r = 0, i = a;
  if (a < n && (e.charCodeAt(a) | mn) === Ke.LOWER_X) for (a += 1, i = a; a < n; ) {
    let s = e.charCodeAt(a);
    if (cd(s)) r = r * 16 + (s - Ke.ZERO);
    else if (dd(s)) r = r * 16 + ((s | mn) - Ke.LOWER_A + 10);
    else break;
    a += 1;
  }
  else for (; a < n; ) {
    let s = e.charCodeAt(a) - Ke.ZERO;
    if (s >>> 0 > 9) break;
    r = r * 10 + s, a += 1;
  }
  if (a === i) return 0;
  a < n && e.charCodeAt(a) === Ke.SEMI && (a += 1), r > 1114111 && (r = 1114112);
  let o = a - t;
  return o >= na && ($i = o, o = na), o << Bi | r;
}
function fd(e, t, n) {
  let a = rd, r = e.indexOf("&");
  if (r < 0) return e;
  let i = e.length, o = 0, s = "", c = a[0], d = c & Ue.JUMP_TABLE, h = (c & Ue.BRANCH_LENGTH) >> 7;
  do {
    let u = r + 1, g = e.charCodeAt(u), m, f;
    if (g === Ke.NUM) {
      let z = pd(e, u, i);
      m = ld(z), m > 0 && e.charCodeAt(u + m - 1) !== Ke.SEMI && (m = 0), f = m === 0 ? "" : nd(z & od);
    } else if (ud(g)) {
      m = 0, f = "";
      let z = g - d, b;
      if (z >>> 0 < h) {
        let R = a[1 + z];
        b = R === 0 ? -1 : h + R & 65535;
      } else b = -1;
      let k = 0, w = 0, _ = b < 0 ? 0 : a[b], y = u + 1;
      e: for (; y < i; ) {
        for (; !(_ & (Ue.VALUE_LENGTH | Ue.FLAG13)) && _ & Ue.JUMP_TABLE; ) {
          let D = _ & Ue.JUMP_TABLE, N = (_ & Ue.BRANCH_LENGTH) >> 7;
          if (N === 0) {
            if (e.charCodeAt(y) !== D) break e;
            b += 1;
          } else {
            let C = e.charCodeAt(y) - D;
            if (C >>> 0 >= N) break e;
            let O = a[b + 1 + C];
            if (O === 0) break e;
            b = b + N + O & 65535;
          }
          if (_ = a[b], y += 1, y >= i) break e;
        }
        if ((_ & (Ue.VALUE_LENGTH | Ue.FLAG13)) === Ue.FLAG13) {
          let D = (_ & Ue.BRANCH_LENGTH) >> 7;
          if (e.charCodeAt(y) !== (_ & Ue.JUMP_TABLE)) break;
          y += 1;
          let N = D - 1, C = b + 1, O = 0;
          for (; O + 1 < N; O += 2) {
            let j = a[C];
            if (e.charCodeAt(y) !== (j & 255) || (y += 1, e.charCodeAt(y) !== (j >> 8 & 255))) break e;
            y += 1, C += 1;
          }
          if (O < N) {
            if (e.charCodeAt(y) !== (a[C] & 255)) break;
            y += 1;
          }
          b += 1 + (D >> 1), _ = a[b];
          continue;
        }
        let R = _ >>> 14, v = e.charCodeAt(y);
        if (R !== 0) {
          if (v === Ke.SEMI) {
            m = y - u + 1, f = R === 1 ? String.fromCharCode(_ & Ue.VALUE_MASK) : or(a, b, R);
            break;
          }
          if (R === 1) break;
        }
        let F = hd(a, _, b + (R || 1), v);
        if (F < 0) break;
        b = F, _ = a[b], y += 1;
      }
      f === "" && m > 0 && (f = or(a, k, w));
    } else m = 0, f = "";
    m === 0 || n ? r = u : (o < r && (s += e.slice(o, r)), s += f, r = o = u + m), e.charCodeAt(r) !== Ke.AMP && (r = e.indexOf("&", r));
  } while (r >= 0);
  return s + e.slice(o);
}
function Pi(e) {
  return fd(e, !0, !1);
}
var gd = /* @__PURE__ */ wn({
  arrayReplaceAt: () => md,
  asciiTrim: () => _n,
  callable: () => Ui,
  escapeHtml: () => Et,
  escapeRE: () => Cd,
  fromCodePoint: () => Xt,
  isMdAsciiPunct: () => Qt,
  isPunctChar: () => Wi,
  isPunctCharCode: () => Vt,
  isSpace: () => De,
  isValidEntityCode: () => ga,
  isWhiteSpace: () => Yt,
  lib: () => Nd,
  normalizeReference: () => xn,
  unescapeAll: () => Pt,
  unescapeMd: () => kd
});
function Ui(e) {
  let t = function(...n) {
    return Reflect.construct(e, n, new.target && new.target !== t ? new.target : e);
  };
  return Object.defineProperty(t, "name", { value: e.name }), Object.setPrototypeOf(t, e), t.prototype = e.prototype, t;
}
function md(e, t, n) {
  return [].concat(e.slice(0, t), n, e.slice(t + 1));
}
function ga(e) {
  return !(e >= 55296 && e <= 57343 || e >= 64976 && e <= 65007 || (e & 65535) == 65535 || (e & 65535) == 65534 || e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e >= 127 && e <= 159 || e > 1114111);
}
function Xt(e) {
  if (e > 65535) {
    e -= 65536;
    let t = 55296 + (e >> 10), n = 56320 + (e & 1023);
    return String.fromCharCode(t, n);
  }
  return String.fromCharCode(e);
}
var ji = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, bd = RegExp(`${ji.source}|&([a-z#][a-z0-9]{1,31});`, "gi"), vd = /^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;
function zd(e, t) {
  if (t.charCodeAt(0) === 35 && vd.test(t)) {
    let a = t[1].toLowerCase() === "x" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
    return ga(a) ? Xt(a) : e;
  }
  let n = Pi(e);
  return n === e ? e : n;
}
function kd(e) {
  return e.indexOf("\\") < 0 ? e : e.replace(ji, "$1");
}
function Pt(e) {
  return e.indexOf("\\") < 0 && e.indexOf("&") < 0 ? e : e.replace(bd, function(t, n, a) {
    return n || zd(t, a);
  });
}
var qd = /[&<>"]/, yd = /[&<>"]/g, wd = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};
function xd(e) {
  return wd[e];
}
function Et(e) {
  return qd.test(e) ? e.replace(yd, xd) : e;
}
var _d = /[.?*+^$[\]\\(){}|-]/g;
function Cd(e) {
  return e.replace(_d, "\\$&");
}
function De(e) {
  switch (e) {
    case 9:
    case 32:
      return !0;
  }
  return !1;
}
function Yt(e) {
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
function Wi(e) {
  return fa.test(e) || Oi.test(e);
}
function Vt(e) {
  return Wi(Xt(e));
}
function Qt(e) {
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
function xn(e) {
  return e = e.trim().replace(/\s+/g, " "), e.toLowerCase().toUpperCase();
}
function lr(e) {
  return e === 32 || e === 9 || e === 10 || e === 13;
}
function _n(e) {
  let t = 0;
  for (; t < e.length && lr(e.charCodeAt(t)); t++) ;
  let n = e.length - 1;
  for (; n >= t && lr(e.charCodeAt(n)); n--) ;
  return e.slice(t, n + 1);
}
var Nd = {
  mdurl: Xc,
  ucmicro: Yc
};
function Ed(e, t, n) {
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
function Rd(e, t, n) {
  let a, r = t, i = {
    ok: !1,
    pos: 0,
    str: ""
  };
  if (e.charCodeAt(r) === 60) {
    for (r++; r < n; ) {
      if (a = e.charCodeAt(r), a === 10 || a === 60) return i;
      if (a === 62) return i.pos = r + 1, i.str = Pt(e.slice(t + 1, r)), i.ok = !0, i;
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
  return t === r || o !== 0 || (i.str = Pt(e.slice(t, r)), i.pos = r, i.ok = !0), i;
}
function Ad(e, t, n, a) {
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
    if (r = e.charCodeAt(i), r === o.marker) return o.pos = i + 1, o.str += Pt(e.slice(t, i)), o.ok = !0, o;
    if (r === 40 && o.marker === 41) return o;
    r === 92 && i + 1 < n && i++, i++;
  }
  return o.can_continue = !0, o.str += Pt(e.slice(t, i)), o;
}
var Sd = /* @__PURE__ */ wn({
  parseLinkDestination: () => Rd,
  parseLinkLabel: () => Ed,
  parseLinkTitle: () => Ad
}), Rt = class {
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
}, en = class {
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
}, rt = {};
rt.code_inline = function(e, t, n, a, r) {
  let i = e[t];
  return `<code${r.renderAttrs(i)}>${Et(i.content)}</code>`;
}, rt.code_block = function(e, t, n, a, r) {
  let i = e[t];
  return `<pre${r.renderAttrs(i)}><code>${Et(e[t].content)}</code></pre>
`;
}, rt.fence = function(e, t, n, a, r) {
  let i = e[t], o = i.info ? Pt(i.info).trim() : "", s = "", c = "";
  if (o) {
    let h = o.split(/(\s+)/g);
    s = h[0], c = h.slice(2).join("");
  }
  let d;
  if (d = n.highlight && n.highlight(i.content, s, c) || Et(i.content), d.indexOf("<pre") === 0) return d + `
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
}, rt.image = function(e, t, n, a, r) {
  let i = e[t];
  return i.attrs[i.attrIndex("alt")][1] = r.renderInlineAsText(i.children, n, a), r.renderToken(e, t, n);
}, rt.hardbreak = function(e, t, n) {
  return n.xhtmlOut ? `<br />
` : `<br>
`;
}, rt.softbreak = function(e, t, n) {
  return n.breaks ? n.xhtmlOut ? `<br />
` : `<br>
` : `
`;
}, rt.text = function(e, t) {
  return Et(e[t].content);
}, rt.html_block = function(e, t) {
  return e[t].content;
}, rt.html_inline = function(e, t) {
  return e[t].content;
};
var Hi = class {
  constructor() {
    G(this, "rules", Object.assign({}, rt));
  }
  renderAttrs(e) {
    let t, n, a;
    if (!e.attrs) return "";
    for (a = "", t = 0, n = e.attrs.length; t < n; t++) a += ` ${Et(e.attrs[t][0])}="${Et(String(e.attrs[t][1]))}"`;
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
}, Ji = class {
  constructor(e, t, n) {
    G(this, "tokens", []), G(this, "inlineMode", !1), G(this, "Token", Rt), this.src = e, this.env = n, this.md = t;
  }
}, Dd = /\r\n?/g, Td = /\0/g;
function Md(e) {
  let t;
  t = e.src.replace(Dd, `
`), t = t.replace(Td, "�"), e.src = t;
}
function Fd(e) {
  let t;
  e.inlineMode ? (t = new e.Token("inline", "", 0), t.content = e.src, t.map = [0, 1], t.children = [], e.tokens.push(t)) : e.md.block.parse(e.src, e.md, e.env, e.tokens);
}
function Id(e) {
  let t = e.tokens, n = 0;
  for (let a = 0; a < t.length; a++) t[a].type !== "reference_definition" && (a !== n && (t[n] = t[a]), n++);
  t.length !== n && (t.length = n);
}
function Od(e) {
  let t = e.tokens;
  for (let n = 0, a = t.length; n < a; n++) {
    let r = t[n];
    r.type === "inline" && e.md.inline.parse(r.content, e.md, e.env, r.children);
  }
}
function Ld(e) {
  return /^<a[>\s]/i.test(e);
}
function Bd(e) {
  return /^<\/a\s*>/i.test(e);
}
function $d(e) {
  let t = e.tokens;
  if (e.md.options.linkify) for (let n = 0, a = t.length; n < a; n++) {
    if (t[n].type !== "inline" || !e.md.linkify.test(t[n].content)) continue;
    let r = t[n].children, i = [], o = 0;
    for (let s = r.length - 1; s >= 0; s--) {
      let c = r[s];
      if (c.type === "link_close") for (s--; r[s].level !== c.level && r[s].type !== "link_open"; ) s--;
      else if (c.type === "html_inline" && (Ld(c.content) && o > 0 && o--, Bd(c.content) && o++), !(o > 0) && c.type === "text" && e.md.linkify.test(c.content)) {
        let d = c.content, h = e.md.linkify.match(d), u = [], g = c.level, m = 0;
        h.length > 0 && h[0].index === 0 && s > 0 && r[s - 1].type === "text_special" && (h = h.slice(1));
        for (let f = 0; f < h.length; f++) {
          let z = h[f].url, b = e.md.normalizeLink(z);
          if (!e.md.validateLink(b)) continue;
          let k = h[f].text;
          k = h[f].schema ? h[f].schema === "mailto:" && !/^mailto:/i.test(k) ? e.md.normalizeLinkText(`mailto:${k}`).replace(/^mailto:/, "") : e.md.normalizeLinkText(k) : e.md.normalizeLinkText(`http://${k}`).replace(/^http:\/\//, "");
          let w = h[f].index;
          if (w > m) {
            let v = new e.Token("text", "", 0);
            v.content = d.slice(m, w), v.level = g, u.push(v);
          }
          let _ = new e.Token("link_open", "a", 1);
          _.attrs = [["href", b]], _.level = g++, _.markup = "linkify", _.info = "auto", u.push(_);
          let y = new e.Token("text", "", 0);
          y.content = k, y.level = g, u.push(y);
          let R = new e.Token("link_close", "a", -1);
          R.level = --g, R.markup = "linkify", R.info = "auto", u.push(R), m = h[f].lastIndex;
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
var Ki = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/, Pd = /\((c|tm|r)\)/i, Ud = /\((c|tm|r)\)/gi, jd = {
  c: "©",
  r: "®",
  tm: "™"
};
function Wd(e, t) {
  return jd[t.toLowerCase()];
}
function Hd(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && (a.content = a.content.replace(Ud, Wd)), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function Jd(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && Ki.test(a.content) && (a.content = a.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/gm, "$1—").replace(/(^|\s)--(?=\s|$)/gm, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, "$1–")), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function Kd(e) {
  let t;
  if (e.md.options.typographer) for (t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && (Pd.test(e.tokens[t].content) && Hd(e.tokens[t].children), Ki.test(e.tokens[t].content) && Jd(e.tokens[t].children));
}
var Zd = /['"]/, cr = /['"]/g, dr = "’", Gd = 1e3;
function ur(e, t, n) {
  for (; e.length > n; ) {
    let a = e.pop();
    a.isSingleQuote ? t.single = a.prevSameQuoteIdx : t.double = a.prevSameQuoteIdx;
  }
}
function on(e, t, n, a) {
  e[t] || (e[t] = []), e[t].push({
    pos: n,
    ch: a
  });
}
function Xd(e, t) {
  let n = "", a = 0;
  t.sort((r, i) => r.pos - i.pos);
  for (let r = 0; r < t.length; r++) {
    let i = t[r];
    n += e.slice(a, i.pos) + i.ch, a = i.pos + 1;
  }
  return n + e.slice(a);
}
function Yd(e, t) {
  let n, a = [], r = {
    single: -1,
    double: -1
  }, i = {};
  for (let o = 0; o < e.length; o++) {
    let s = e[o], c = e[o].level;
    for (n = a.length - 1; n >= 0 && !(a[n].level <= c); n--) ;
    if (ur(a, r, n + 1), s.type !== "text") continue;
    let d = s.content, h = 0, u = d.length;
    e: for (; h < u; ) {
      cr.lastIndex = h;
      let g = cr.exec(d);
      if (!g) break;
      let m = !0, f = !0;
      h = g.index + 1;
      let z = g[0] === "'", b = 32;
      if (g.index - 1 >= 0) b = d.charCodeAt(g.index - 1);
      else for (n = o - 1; n >= 0 && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n--) if (e[n].content) {
        b = e[n].content.charCodeAt(e[n].content.length - 1);
        break;
      }
      let k = 32;
      if (h < u) k = d.charCodeAt(h);
      else for (n = o + 1; n < e.length && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n++) if (e[n].content) {
        k = e[n].content.charCodeAt(0);
        break;
      }
      let w = Qt(b) || Vt(b), _ = Qt(k) || Vt(k), y = Yt(b), R = Yt(k);
      if (R ? m = !1 : _ && (y || w || (m = !1)), y ? f = !1 : w && (R || _ || (f = !1)), k === 34 && g[0] === '"' && b >= 48 && b <= 57 && (f = m = !1), m && f && (m = w, f = _), !m && !f) z && on(i, o, g.index, dr);
      else {
        if (f && (n = z ? r.single : r.double, n >= 0 && a[n].level === c)) {
          let v = a[n], F, D;
          z ? (F = t.md.options.quotes[2], D = t.md.options.quotes[3]) : (F = t.md.options.quotes[0], D = t.md.options.quotes[1]), on(i, o, g.index, D), on(i, v.tokenIdx, v.contentPos, F), ur(a, r, n);
          continue e;
        }
        if (m) {
          if (a.length >= Gd) return;
          a.push({
            tokenIdx: o,
            contentPos: g.index,
            isSingleQuote: z,
            level: c,
            prevSameQuoteIdx: z ? r.single : r.double
          }), z ? r.single = a.length - 1 : r.double = a.length - 1;
        } else f && z && on(i, o, g.index, dr);
      }
    }
  }
  Object.keys(i).forEach(function(o) {
    let s = Number(o);
    e[s].content = Xd(e[s].content, i[o]);
  });
}
function Vd(e) {
  if (e.md.options.typographer) for (let t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && Zd.test(e.tokens[t].content) && Yd(e.tokens[t].children, e);
}
function Qd(e) {
  let t, n, a = e.length;
  for (t = 0; t < a; t++) e[t].type === "text_special" && (e[t].type = "text");
  for (t = n = 0; t < a; t++) e[t].type === "text" && t + 1 < a && e[t + 1].type === "text" ? e[t + 1].content = e[t].content + e[t + 1].content : (t !== n && (e[n] = e[t]), n++);
  t !== n && (e.length = n);
}
function eu(e) {
  let t, n, a = e.tokens, r = a.length;
  for (let i = 0; i < r; i++) {
    if (a[i].type !== "inline") continue;
    let o = a[i].children, s = o.length;
    for (t = 0; t < s; t++) o[t].type === "text_special" && (o[t].type = "text"), o[t].children && Qd(o[t].children);
    for (t = n = 0; t < s; t++) o[t].type === "text" && t + 1 < s && o[t + 1].type === "text" ? o[t + 1].content = o[t].content + o[t + 1].content : (t !== n && (o[n] = o[t]), n++);
    t !== n && (o.length = n);
  }
}
var Mn = [
  ["normalize", Md],
  ["block", Fd],
  ["strip_references", Id],
  ["inline", Od],
  ["linkify", $d],
  ["replacements", Kd],
  ["smartquotes", Vd],
  ["text_join", eu]
], Zi = class {
  constructor() {
    G(this, "ruler", new en()), G(this, "State", Ji);
    for (let e = 0; e < Mn.length; e++) this.ruler.push(Mn[e][0], Mn[e][1]);
  }
  process(e) {
    let t = this.ruler.getRules("");
    for (let n = 0, a = t.length; n < a; n++) t[n](e);
  }
}, Gi = class {
  constructor(e, t, n, a) {
    G(this, "bMarks", []), G(this, "eMarks", []), G(this, "tShift", []), G(this, "sCount", []), G(this, "bsCount", []), G(this, "blkIndent", 0), G(this, "line", 0), G(this, "lineMax", 0), G(this, "tight", !1), G(this, "listIndent", -1), G(this, "parentType", "root"), G(this, "level", 0), G(this, "Token", Rt), this.src = e, this.md = t, this.env = n, this.tokens = a;
    let r = this.src;
    for (let i = 0, o = 0, s = 0, c = 0, d = r.length, h = !1; o < d; o++) {
      let u = r.charCodeAt(o);
      if (!h) {
        if (De(u)) {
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
    let a = new Rt(e, t, n);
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
    for (let t = this.src.length; e < t && De(this.src.charCodeAt(e)); e++) ;
    return e;
  }
  skipSpacesBack(e, t) {
    if (e <= t) return e;
    for (; e > t; ) if (!De(this.src.charCodeAt(--e))) return e + 1;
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
        if (De(u)) u === 9 ? s += 4 - (s + this.bsCount[o]) % 4 : s++;
        else if (d - c < this.tShift[o]) s++;
        else break;
        d++;
      }
      s > n ? r[i] = Array(s - n + 1).join(" ") + this.src.slice(d, h) : r[i] = this.src.slice(d, h);
    }
    return r.join("");
  }
}, tu = 65536;
function Fn(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
  return e.src.slice(n, a);
}
function hr(e) {
  let t = [], n = e.length, a = 0, r = e.charCodeAt(a), i = !1, o = 0, s = "";
  for (; a < n; ) r === 124 && (i ? (s += e.substring(o, a - 1), o = a) : (t.push(s + e.substring(o, a)), s = "", o = a + 1)), i = r === 92, a++, r = e.charCodeAt(a);
  return t.push(s + e.substring(o)), t;
}
function nu(e, t, n, a) {
  if (t + 2 > n) return !1;
  let r = t + 1;
  if (e.sCount[r] < e.blkIndent || e.sCount[r] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[r] + e.tShift[r];
  if (i >= e.eMarks[r]) return !1;
  let o = e.src.charCodeAt(i++);
  if (o !== 124 && o !== 45 && o !== 58 || i >= e.eMarks[r]) return !1;
  let s = e.src.charCodeAt(i++);
  if (s !== 124 && s !== 45 && s !== 58 && !De(s) || o === 45 && De(s)) return !1;
  for (; i < e.eMarks[r]; ) {
    let y = e.src.charCodeAt(i);
    if (y !== 124 && y !== 45 && y !== 58 && !De(y)) return !1;
    i++;
  }
  let c = Fn(e, t + 1), d = c.split("|"), h = [];
  for (let y = 0; y < d.length; y++) {
    let R = d[y].trim();
    if (!R) {
      if (y === 0 || y === d.length - 1) continue;
      return !1;
    }
    if (!/^:?-+:?$/.test(R)) return !1;
    R.charCodeAt(R.length - 1) === 58 ? h.push(R.charCodeAt(0) === 58 ? "center" : "right") : R.charCodeAt(0) === 58 ? h.push("left") : h.push("");
  }
  if (c = Fn(e, t).trim(), c.indexOf("|") === -1 || e.sCount[t] - e.blkIndent >= 4) return !1;
  d = hr(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop();
  let u = d.length;
  if (u === 0 || u !== h.length) return !1;
  if (a) return !0;
  let g = e.parentType;
  e.parentType = "table";
  let m = e.md.block.ruler.getRules("blockquote"), f = e.push("table_open", "table", 1), z = [t, 0];
  f.map = z;
  let b = e.push("thead_open", "thead", 1);
  b.map = [t, t + 1];
  let k = e.push("tr_open", "tr", 1);
  k.map = [t, t + 1];
  for (let y = 0; y < d.length; y++) {
    let R = e.push("th_open", "th", 1);
    h[y] && (R.attrs = [["style", `text-align:${h[y]}`]]);
    let v = e.push("inline", "", 0);
    v.content = d[y].trim(), v.children = [], e.push("th_close", "th", -1);
  }
  e.push("tr_close", "tr", -1), e.push("thead_close", "thead", -1);
  let w, _ = 0;
  for (r = t + 2; r < n && !(e.sCount[r] < e.blkIndent); r++) {
    let y = !1;
    for (let v = 0, F = m.length; v < F; v++) if (m[v](e, r, n, !0)) {
      y = !0;
      break;
    }
    if (y || (c = Fn(e, r).trim(), !c) || e.sCount[r] - e.blkIndent >= 4 || (d = hr(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop(), _ += u - d.length, _ > tu)) break;
    if (r === t + 2) {
      let v = e.push("tbody_open", "tbody", 1);
      v.map = w = [t + 2, 0];
    }
    let R = e.push("tr_open", "tr", 1);
    R.map = [r, r + 1];
    for (let v = 0; v < u; v++) {
      let F = e.push("td_open", "td", 1);
      h[v] && (F.attrs = [["style", `text-align:${h[v]}`]]);
      let D = e.push("inline", "", 0);
      D.content = d[v] ? d[v].trim() : "", D.children = [], e.push("td_close", "td", -1);
    }
    e.push("tr_close", "tr", -1);
  }
  return w && (e.push("tbody_close", "tbody", -1), w[1] = r), e.push("table_close", "table", -1), z[1] = r, e.parentType = g, e.line = r, !0;
}
function au(e, t, n) {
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
function ru(e, t, n, a) {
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
function iu(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t], o = e.lineMax;
  if (e.sCount[t] - e.blkIndent >= 4 || e.src.charCodeAt(r) !== 62) return !1;
  if (a) return !0;
  let s = [], c = [], d = [], h = [], u = e.md.block.ruler.getRules("blockquote"), g = e.parentType;
  e.parentType = "blockquote";
  let m = !1, f;
  for (f = t; f < n; f++) {
    let _ = e.sCount[f] < e.blkIndent;
    if (r = e.bMarks[f] + e.tShift[f], i = e.eMarks[f], r >= i) break;
    if (e.src.charCodeAt(r++) === 62 && !_) {
      let R = e.sCount[f] + 1, v, F;
      e.src.charCodeAt(r) === 32 ? (r++, R++, F = !1, v = !0) : e.src.charCodeAt(r) === 9 ? (v = !0, (e.bsCount[f] + R) % 4 == 3 ? (r++, R++, F = !1) : F = !0) : v = !1;
      let D = R;
      for (s.push(e.bMarks[f]), e.bMarks[f] = r; r < i; ) {
        let N = e.src.charCodeAt(r);
        if (De(N)) N === 9 ? D += 4 - (D + e.bsCount[f] + +!!F) % 4 : D++;
        else break;
        r++;
      }
      m = r >= i, c.push(e.bsCount[f]), e.bsCount[f] = e.sCount[f] + 1 + +!!v, d.push(e.sCount[f]), e.sCount[f] = D - R, h.push(e.tShift[f]), e.tShift[f] = r - e.bMarks[f];
      continue;
    }
    if (m) break;
    let y = !1;
    for (let R = 0, v = u.length; R < v; R++) if (u[R](e, f, n, !0)) {
      y = !0;
      break;
    }
    if (y) {
      e.lineMax = f, e.blkIndent !== 0 && (s.push(e.bMarks[f]), c.push(e.bsCount[f]), h.push(e.tShift[f]), d.push(e.sCount[f]), e.sCount[f] -= e.blkIndent);
      break;
    }
    s.push(e.bMarks[f]), c.push(e.bsCount[f]), h.push(e.tShift[f]), d.push(e.sCount[f]), e.sCount[f] = -1;
  }
  let z = e.blkIndent;
  e.blkIndent = 0;
  let b = e.push("blockquote_open", "blockquote", 1);
  b.markup = ">";
  let k = [t, 0];
  b.map = k, e.md.block.tokenize(e, t, f);
  let w = e.push("blockquote_close", "blockquote", -1);
  w.markup = ">", e.lineMax = o, e.parentType = g, k[1] = e.line;
  for (let _ = 0; _ < h.length; _++) e.bMarks[_ + t] = s[_], e.tShift[_ + t] = h[_], e.sCount[_ + t] = d[_], e.bsCount[_ + t] = c[_];
  return e.blkIndent = z, !0;
}
function su(e, t, n, a) {
  let r = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[t] + e.tShift[t], o = e.src.charCodeAt(i++);
  if (o !== 42 && o !== 45 && o !== 95) return !1;
  let s = 1;
  for (; i < r; ) {
    let d = e.src.charCodeAt(i++);
    if (d !== o && !De(d)) return !1;
    d === o && s++;
  }
  if (s < 3) return !1;
  if (a) return !0;
  e.line = t + 1;
  let c = e.push("hr", "hr", 0);
  return c.map = [t, e.line], c.markup = Array(s + 1).join(String.fromCharCode(o)), !0;
}
function pr(e, t) {
  let n = e.eMarks[t], a = e.bMarks[t] + e.tShift[t], r = e.src.charCodeAt(a++);
  return r !== 42 && r !== 45 && r !== 43 || a < n && !De(e.src.charCodeAt(a)) ? -1 : a;
}
function fr(e, t) {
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
  return r < a && (i = e.src.charCodeAt(r), !De(i)) ? -1 : r;
}
function ou(e, t) {
  let n = e.level + 2;
  for (let a = t + 2, r = e.tokens.length - 2; a < r; a++) e.tokens[a].level === n && e.tokens[a].type === "paragraph_open" && (e.tokens[a + 2].hidden = !0, e.tokens[a].hidden = !0, a += 2);
}
function lu(e, t, n, a) {
  let r, i, o, s, c = t, d = !0;
  if (e.sCount[c] - e.blkIndent >= 4 || e.listIndent >= 0 && e.sCount[c] - e.listIndent >= 4 && e.sCount[c] < e.blkIndent) return !1;
  let h = !1;
  a && e.parentType === "paragraph" && e.sCount[c] >= e.blkIndent && (h = !0);
  let u, g, m;
  if ((m = fr(e, c)) >= 0) {
    if (u = !0, o = e.bMarks[c] + e.tShift[c], g = Number(e.src.slice(o, m - 1)), h && g !== 1) return !1;
  } else if ((m = pr(e, c)) >= 0) u = !1;
  else return !1;
  if (h && e.skipSpaces(m) >= e.eMarks[c]) return !1;
  if (a) return !0;
  let f = e.src.charCodeAt(m - 1), z = e.tokens.length;
  u ? (s = e.push("ordered_list_open", "ol", 1), g !== 1 && (s.attrs = [["start", g]])) : s = e.push("bullet_list_open", "ul", 1);
  let b = [c, 0];
  s.map = b, s.markup = String.fromCharCode(f);
  let k = !1, w = e.md.block.ruler.getRules("list"), _ = e.parentType;
  for (e.parentType = "list"; c < n; ) {
    i = m, r = e.eMarks[c];
    let y = e.sCount[c] + m - (e.bMarks[c] + e.tShift[c]), R = y;
    for (; i < r; ) {
      let x = e.src.charCodeAt(i);
      if (x === 9) R += 4 - (R + e.bsCount[c]) % 4;
      else if (x === 32) R++;
      else break;
      i++;
    }
    let v = i, F;
    F = v >= r ? 1 : R - y, F > 4 && (F = 1);
    let D = y + F;
    s = e.push("list_item_open", "li", 1), s.markup = String.fromCharCode(f);
    let N = [c, 0];
    s.map = N, u && (s.info = e.src.slice(o, m - 1));
    let C = e.tight, O = e.tShift[c], j = e.sCount[c], $ = e.listIndent;
    if (e.listIndent = e.blkIndent, e.blkIndent = D, e.tight = !0, e.tShift[c] = v - e.bMarks[c], e.sCount[c] = R, v >= r && e.isEmpty(c + 1) ? e.line = Math.min(e.line + 2, n) : e.md.block.tokenize(e, c, n), (!e.tight || k) && (d = !1), k = e.line - c > 1 && e.isEmpty(e.line - 1), e.blkIndent = e.listIndent, e.listIndent = $, e.tShift[c] = O, e.sCount[c] = j, e.tight = C, s = e.push("list_item_close", "li", -1), s.markup = String.fromCharCode(f), c = e.line, N[1] = c, c >= n || e.sCount[c] < e.blkIndent || e.sCount[c] - e.blkIndent >= 4) break;
    let T = !1;
    for (let x = 0, q = w.length; x < q; x++) if (w[x](e, c, n, !0)) {
      T = !0;
      break;
    }
    if (T) break;
    if (u) {
      if (m = fr(e, c), m < 0) break;
      o = e.bMarks[c] + e.tShift[c];
    } else if (m = pr(e, c), m < 0) break;
    if (f !== e.src.charCodeAt(m - 1)) break;
  }
  return s = u ? e.push("ordered_list_close", "ol", -1) : e.push("bullet_list_close", "ul", -1), s.markup = String.fromCharCode(f), b[1] = c, e.line = c, e.parentType = _, d && ou(e, z), !0;
}
var In = 999;
function cu(e) {
  let t = e.length;
  for (let n = 0; n < e.length - 1; n++) {
    let a = e.charCodeAt(n);
    if (a < 55296 || a > 56319) continue;
    let r = e.charCodeAt(n + 1);
    r >= 56320 && r <= 57343 && (t--, n++);
  }
  return t;
}
function jt(e, t) {
  return Math.min(e.eMarks[t] + 1, e.src.length);
}
function ln(e, t) {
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
function du(e, t, n, a) {
  let r = e.src, i = e.bMarks[t] + e.tShift[t], o = t + 1;
  if (e.sCount[t] - e.blkIndent >= 4 || r.charCodeAt(i) !== 91) return !1;
  let s = jt(e, t), c = "", d = -1, h = ++i;
  for (; i < s; ) {
    if (c.length + i - h > In * 2) return !1;
    let v = r.charCodeAt(i);
    if (v === 91) return !1;
    if (v === 93) {
      d = i;
      break;
    }
    if (v === 92 && (v = r.charCodeAt(++i)), v === 10 && i < s) {
      let F = ln(e, o);
      if (F < 0) return !1;
      c += r.slice(h, s), i = h = F, s = jt(e, o++);
    } else i++;
  }
  if (d < 0 || r.charCodeAt(d + 1) !== 58 || (c += r.slice(h, d), c.length > In && cu(c) > In)) return !1;
  for (i = d + 2; i < s; ) {
    let v = r.charCodeAt(i);
    if (v === 10) {
      let F = ln(e, o);
      if (F < 0) break;
      i = F, s = jt(e, o++);
    } else if (De(v)) i++;
    else break;
  }
  let u = e.md.helpers.parseLinkDestination(r, i, s);
  if (!u.ok) return !1;
  let g = e.md.normalizeLink(u.str);
  if (!e.md.validateLink(g)) return !1;
  i = u.pos;
  let m = i, f = s, z = o;
  for (; i < s; ) {
    let v = r.charCodeAt(i);
    if (v === 10) {
      let F = ln(e, o);
      if (F < 0) break;
      i = F, s = jt(e, o++);
    } else if (De(v)) i++;
    else break;
  }
  let b = i, k = e.md.helpers.parseLinkTitle(r, i, s);
  for (; k.can_continue; ) {
    let v = ln(e, o);
    if (v < 0) break;
    i = v, s = jt(e, o++), k = e.md.helpers.parseLinkTitle(r, i, s, k);
  }
  let w;
  for (b !== m && k.ok ? (w = k.str, i = k.pos) : (w = "", i = m, s = f, o = z); i < s && De(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10 && w) for (w = "", i = m, s = f, o = z; i < s && De(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10) return !1;
  let _ = xn(c);
  if (!_) return !1;
  if (a) return !0;
  e.env.references === void 0 && (e.env.references = {}), e.env.references[_] === void 0 && (e.env.references[_] = {
    title: w,
    href: g
  });
  let y = e.push("reference_definition", "", 0);
  y.map = [t, o], y.hidden = !0;
  let R = /* @__PURE__ */ Object.create(null);
  return R.label = _, y.meta = R, e.line = o, !0;
}
var uu = /* @__PURE__ */ "address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul".split("."), hu = `<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^"'=<>\`\\x00-\\x20]+|'[^']*'|"[^"]*"))?)*\\s*\\/?>`, pu = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>", Xi = RegExp(`^(?:${hu}|${pu})`), xt = [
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
    RegExp(`^</?(${uu.join("|")})(?=(\\s|/?>|$))`, "i"),
    /^$/,
    !0
  ],
  [
    RegExp(`${Xi.source}\\s*$`),
    /^$/,
    !1
  ]
];
function fu(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || !e.md.options.html || e.src.charCodeAt(r) !== 60) return !1;
  let o = e.src.slice(r, i), s = 0;
  for (; s < xt.length && !xt[s][0].test(o); s++) ;
  if (s === xt.length) return !1;
  if (a) return xt[s][2];
  let c = t + 1, d = xt[s][1].test("");
  if (!xt[s][1].test(o)) {
    for (; c < n && !(e.sCount[c] < e.blkIndent && (d || !e.isEmpty(c))); c++) if (r = e.bMarks[c] + e.tShift[c], i = e.eMarks[c], o = e.src.slice(r, i), xt[s][1].test(o)) {
      o.length !== 0 && c++;
      break;
    }
  }
  e.line = c;
  let h = e.push("html_block", "", 0);
  return h.map = [t, c], h.content = e.getLines(t, c, e.blkIndent, !0), !0;
}
function gu(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 35 || r >= i) return !1;
  let s = 1;
  for (o = e.src.charCodeAt(++r); o === 35 && r < i && s <= 6; ) s++, o = e.src.charCodeAt(++r);
  if (s > 6 || r < i && !De(o)) return !1;
  if (a) return !0;
  i = e.skipSpacesBack(i, r);
  let c = e.skipCharsBack(i, 35, r);
  c > r && De(e.src.charCodeAt(c - 1)) && (i = c), e.line = t + 1;
  let d = e.push("heading_open", `h${s}`, 1);
  d.markup = "########".slice(0, s), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = _n(e.src.slice(r, i)), h.map = [t, e.line], h.children = [];
  let u = e.push("heading_close", `h${s}`, -1);
  return u.markup = "########".slice(0, s), !0;
}
function mu(e, t, n) {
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
  let c = _n(e.getLines(t, s, e.blkIndent, !1));
  e.line = s + 1;
  let d = e.push("heading_open", `h${i}`, 1);
  d.markup = String.fromCharCode(o), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = c, h.map = [t, e.line - 1], h.children = [];
  let u = e.push("heading_close", `h${i}`, -1);
  return u.markup = String.fromCharCode(o), e.parentType = r, !0;
}
function bu(e, t, n) {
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
  let o = _n(e.getLines(t, i, e.blkIndent, !1));
  e.line = i;
  let s = e.push("paragraph_open", "p", 1);
  s.map = [t, e.line];
  let c = e.push("inline", "", 0);
  return c.content = o, c.map = [t, e.line], c.children = [], e.push("paragraph_close", "p", -1), e.parentType = r, !0;
}
var cn = [
  [
    "table",
    nu,
    ["paragraph", "reference"]
  ],
  ["code", au],
  [
    "fence",
    ru,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "blockquote",
    iu,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "hr",
    su,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "list",
    lu,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["reference", du],
  [
    "html_block",
    fu,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  [
    "heading",
    gu,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["lheading", mu],
  ["paragraph", bu]
], Yi = class {
  constructor() {
    G(this, "ruler", new en()), G(this, "State", Gi);
    for (let e = 0; e < cn.length; e++) this.ruler.push(cn[e][0], cn[e][1], { alt: (cn[e][2] || []).slice() });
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
}, Vi = class {
  constructor(e, t, n, a) {
    G(this, "pos", 0), G(this, "level", 0), G(this, "pending", ""), G(this, "pendingLevel", 0), G(this, "cache", {}), G(this, "backticks", {}), G(this, "backticksScanned", !1), G(this, "skipHtmlSpecial", !1), G(this, "linkLevel", 0), G(this, "delimiters", []), G(this, "_prev_delimiters", []), G(this, "Token", Rt), this.src = e, this.env = n, this.md = t, this.tokens = a, this.tokens_meta = Array(a.length), this.posMax = this.src.length;
  }
  pushPending() {
    let e = new Rt("text", "", 0);
    return e.content = this.pending, e.level = this.pendingLevel, this.tokens.push(e), this.pending = "", e;
  }
  push(e, t, n) {
    this.pending && this.pushPending();
    let a = new Rt(e, t, n), r;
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
    let c = Qt(r) || Vt(r), d = Qt(s) || Vt(s), h = Yt(r), u = Yt(s), g = !u && (!d || h || c), m = !h && (!c || u || d);
    return {
      can_open: g && (t || !m || c),
      can_close: m && (t || !g || d),
      length: o
    };
  }
};
function vu(e) {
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
function zu(e, t) {
  let n = e.pos;
  for (; n < e.posMax && !vu(e.src.charCodeAt(n)); ) n++;
  return n !== e.pos && (t || (e.pending += e.src.slice(e.pos, n)), e.pos = n, !0);
}
function ku(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
function qu(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 45 || e === 46;
}
function yu(e, t) {
  if (!e.md.options.linkify || e.linkLevel > 0) return !1;
  let n = e.pos, a = e.posMax;
  if (n + 3 > a || e.src.charCodeAt(n) !== 58 || e.src.charCodeAt(n + 1) !== 47 || e.src.charCodeAt(n + 2) !== 47) return !1;
  let r = n - Math.min(10, e.pending.length, n), i = n;
  for (; i > r && qu(e.src.charCodeAt(i - 1)); ) i--;
  if (i === n || !ku(e.src.charCodeAt(i))) return !1;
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
function wu(e, t) {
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
  for (n++; n < r && De(e.src.charCodeAt(n)); ) n++;
  return e.pos = n, !0;
}
var ma = [];
for (let e = 0; e < 256; e++) ma.push(0);
"\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("").forEach(function(e) {
  ma[e.charCodeAt(0)] = 1;
});
function xu(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 92 || (n++, n >= a)) return !1;
  let r = e.src.charCodeAt(n);
  if (r === 10) {
    for (t || e.push("hardbreak", "br", 0), n++; n < a && (r = e.src.charCodeAt(n), De(r)); ) n++;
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
    s.content = r < 256 && ma[r] !== 0 ? i : o, s.markup = o, s.info = "escape";
  }
  return e.pos = n + 1, !0;
}
function _u(e) {
  let t = {}, n = 0;
  for (; (n = e.indexOf("`", n)) !== -1; ) {
    let a = n;
    for (; e.charCodeAt(++n) === 96; ) ;
    t[n - a] = a;
  }
  return t;
}
function Cu(e, t) {
  var n;
  let a = e.pos;
  if (e.src.charCodeAt(a) !== 96) return !1;
  let r = e.posMax, i = a + 1;
  for (; i < r && e.src.charCodeAt(i) === 96; ) i++;
  let o = e.src.slice(a, i), s = o.length;
  if (e.backticksScanned || (e.backticks = _u(e.src), e.backticksScanned = !0), ((n = e.backticks[s]) == null ? -1 : n) >= i) {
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
function Nu(e, t) {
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
function gr(e, t) {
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
function Eu(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  gr(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && gr(e, i);
  }
}
var Qi = {
  tokenize: Nu,
  postProcess: Eu
};
function Ru(e, t) {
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
function mr(e, t) {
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
function Au(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  mr(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && mr(e, i);
  }
}
var es = {
  tokenize: Ru,
  postProcess: Au
};
function Su(e, t) {
  let n, a, r, i, o = "", s = "", c = e.pos, d = !0;
  if (e.src.charCodeAt(e.pos) !== 91) return !1;
  let h = e.pos, u = e.posMax, g = e.pos + 1, m = e.md.helpers.parseLinkLabel(e, e.pos, !0);
  if (m < 0) return !1;
  let f = m + 1;
  if (f < u && e.src.charCodeAt(f) === 40) {
    for (d = !1, f++; f < u && (n = e.src.charCodeAt(f), De(n) || n === 10); f++) ;
    if (f >= u) return !1;
    if (c = f, r = e.md.helpers.parseLinkDestination(e.src, f, e.posMax), r.ok) {
      for (o = e.md.normalizeLink(r.str), e.md.validateLink(o) ? f = r.pos : o = "", c = f; f < u && (n = e.src.charCodeAt(f), De(n) || n === 10); f++) ;
      if (r = e.md.helpers.parseLinkTitle(e.src, f, e.posMax), f < u && c !== f && r.ok) for (s = r.str, f = r.pos; f < u && (n = e.src.charCodeAt(f), De(n) || n === 10); f++) ;
    }
    (f >= u || e.src.charCodeAt(f) !== 41) && (d = !0), f++;
  }
  if (d) {
    if (e.env.references === void 0) return !1;
    if (f < u && e.src.charCodeAt(f) === 91 ? (c = f + 1, f = e.md.helpers.parseLinkLabel(e, f), f >= 0 ? a = e.src.slice(c, f++) : f = m + 1) : f = m + 1, a || (a = e.src.slice(g, m)), a = xn(a), i = e.env.references[a], !i) return e.pos = h, !1;
    o = i.href, s = i.title;
  }
  if (!t) {
    e.pos = g, e.posMax = m;
    let z = e.push("link_open", "a", 1), b = [["href", o]];
    if (z.attrs = b, s && b.push(["title", s]), a) {
      let k = /* @__PURE__ */ Object.create(null);
      k.label = a, z.meta = k;
    }
    e.linkLevel++, e.md.inline.tokenize(e), e.linkLevel--, e.push("link_close", "a", -1);
  }
  return e.pos = f, e.posMax = u, !0;
}
function Du(e, t) {
  let n, a, r, i, o, s, c, d, h = "", u = e.pos, g = e.posMax;
  if (e.src.charCodeAt(e.pos) !== 33 || e.src.charCodeAt(e.pos + 1) !== 91) return !1;
  let m = e.pos + 2, f = e.md.helpers.parseLinkLabel(e, e.pos + 1, !1);
  if (f < 0) return !1;
  if (i = f + 1, i < g && e.src.charCodeAt(i) === 40) {
    for (i++; i < g && (n = e.src.charCodeAt(i), De(n) || n === 10); i++) ;
    if (i >= g) return !1;
    for (d = i, s = e.md.helpers.parseLinkDestination(e.src, i, e.posMax), s.ok && (h = e.md.normalizeLink(s.str), e.md.validateLink(h) ? i = s.pos : h = ""), d = i; i < g && (n = e.src.charCodeAt(i), De(n) || n === 10); i++) ;
    if (s = e.md.helpers.parseLinkTitle(e.src, i, e.posMax), i < g && d !== i && s.ok) for (c = s.str, i = s.pos; i < g && (n = e.src.charCodeAt(i), De(n) || n === 10); i++) ;
    else c = "";
    if (i >= g || e.src.charCodeAt(i) !== 41) return e.pos = u, !1;
    i++;
  } else {
    if (e.env.references === void 0) return !1;
    if (i < g && e.src.charCodeAt(i) === 91 ? (d = i + 1, i = e.md.helpers.parseLinkLabel(e, i), i >= 0 ? r = e.src.slice(d, i++) : i = f + 1) : i = f + 1, r || (r = e.src.slice(m, f)), r = xn(r), o = e.env.references[r], !o) return e.pos = u, !1;
    h = o.href, c = o.title;
  }
  if (!t) {
    a = e.src.slice(m, f);
    let z = [];
    e.md.inline.parse(a, e.md, e.env, z);
    let b = e.push("image", "img", 0), k = [["src", h], ["alt", ""]];
    if (b.attrs = k, b.children = z, b.content = a, c && k.push(["title", c]), r) {
      let w = /* @__PURE__ */ Object.create(null);
      w.label = r, b.meta = w;
    }
  }
  return e.pos = i, e.posMax = g, !0;
}
var Tu = /^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/, Mu = /^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;
function Fu(e, t) {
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
  if (Mu.test(i)) {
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
  if (Tu.test(i)) {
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
function Iu(e) {
  return /^<a[>\s]/i.test(e);
}
function Ou(e) {
  return /^<\/a\s*>/i.test(e);
}
function ts(e) {
  let t = e | 32;
  return t >= 97 && t <= 122;
}
function Lu(e, t) {
  let n = e.src, a, r;
  if (n.startsWith("<!--", t)) {
    if (n.startsWith(">", t + 4)) return t + 5;
    if (n.startsWith("->", t + 4)) return t + 6;
    a = t + 4, r = "-->";
  } else if (n.startsWith("<![CDATA[", t)) a = t + 9, r = "]]>";
  else if (n.charCodeAt(t + 1) === 63) a = t + 2, r = "?>";
  else if (ts(n.charCodeAt(t + 2))) a = t + 3, r = ">";
  else return -1;
  if (e.skipHtmlSpecial) return -1;
  let i = n.indexOf(r, a);
  return i < 0 ? (e.skipHtmlSpecial = !0, -1) : i + r.length;
}
function Bu(e, t) {
  if (!e.md.options.html) return !1;
  let n = e.posMax, a = e.pos;
  if (e.src.charCodeAt(a) !== 60 || a + 2 >= n) return !1;
  let r, i = e.src.charCodeAt(a + 1);
  if (i === 33 || i === 63) r = Lu(e, a);
  else if (i === 47 || ts(i)) {
    let o = e.src.slice(a).match(Xi);
    r = o ? a + o[0].length : -1;
  } else return !1;
  if (r < 0) return !1;
  if (!t) {
    let o = e.push("html_inline", "", 0);
    o.content = e.src.slice(a, r), Iu(o.content) && e.linkLevel++, Ou(o.content) && e.linkLevel--;
  }
  return e.pos = r, !0;
}
var $u = /^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i, Pu = /^&([a-z][a-z0-9]{1,31});/i;
function Uu(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 38 || n + 1 >= a) return !1;
  if (e.src.charCodeAt(n + 1) === 35) {
    let r = e.src.slice(n).match($u);
    if (r) {
      if (!t) {
        let i = r[1][0].toLowerCase() === "x" ? parseInt(r[1].slice(1), 16) : parseInt(r[1], 10), o = e.push("text_special", "", 0);
        o.content = ga(i) ? Xt(i) : Xt(65533), o.markup = r[0], o.info = "entity";
      }
      return e.pos += r[0].length, !0;
    }
  } else {
    let r = e.src.slice(n).match(Pu);
    if (r) {
      let i = Pi(r[0]);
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
function br(e) {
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
function ju(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  br(e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && br(i);
  }
}
function Wu(e) {
  let t, n, a = 0, r = e.tokens, i = e.tokens.length;
  for (t = n = 0; t < i; t++) r[t].nesting < 0 && a--, r[t].level = a, r[t].nesting > 0 && a++, r[t].type === "text" && t + 1 < i && r[t + 1].type === "text" ? r[t + 1].content = r[t].content + r[t + 1].content : (t !== n && (r[n] = r[t]), n++);
  t !== n && (r.length = n);
}
var On = [
  ["text", zu],
  ["linkify", yu],
  ["newline", wu],
  ["escape", xu],
  ["backticks", Cu],
  ["strikethrough", Qi.tokenize],
  ["emphasis", es.tokenize],
  ["link", Su],
  ["image", Du],
  ["autolink", Fu],
  ["html_inline", Bu],
  ["entity", Uu]
], Ln = [
  ["balance_pairs", ju],
  ["strikethrough", Qi.postProcess],
  ["emphasis", es.postProcess],
  ["fragments_join", Wu]
], ns = class {
  constructor() {
    G(this, "ruler", new en()), G(this, "ruler2", new en()), G(this, "State", Vi);
    for (let e = 0; e < On.length; e++) this.ruler.push(On[e][0], On[e][1]);
    for (let e = 0; e < Ln.length; e++) this.ruler2.push(Ln[e][0], Ln[e][1]);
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
}, Hu = class {
  constructor(e = {}) {
    G(this, "src_Any", Fi.source), G(this, "src_Cc", Ii.source), G(this, "src_Z", Li.source), G(this, "src_P", fa.source), G(this, "src_ZPCc", [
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
}, Bn = {
  validate: (e, t, n) => {
    let a = n.re.get_http_validator();
    a.lastIndex = t;
    let r = a.exec(e);
    return r ? r[0].length : 0;
  },
  normalize: (e, t) => t.normalize(e)
}, Ju = {
  "http:": Bn,
  "https:": Bn,
  "ftp:": Bn,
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
}, Ku = "a:cdefgilmnoqrstuwxz|b:abdefghijmnorstvwyz|c:acdfghiklmnoruvwxyz|d:ejkmoz|e:cegrstu|f:ijkmor|g:abdefghilmnpqrstuwy|h:kmnrtu|i:delmnoqrst|j:emop|k:eghimnprwyz|l:abcikrstuvy|m:acdeghklmnopqrstuvwxyz|n:acefgilopruz|o:m|p:aefghklmnrstwy|q:a|r:eosuw|s:abcdeghijklmnortuvxyz|t:cdfghjklmnortvwz|u:agksyz|v:aceginu|w:fs|y:et|z:amw", Zu = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф";
function Gu() {
  let e = Zu.split("|");
  return Ku.split("|").forEach((t) => {
    let n = t.indexOf(":"), a = t.slice(0, n);
    for (let r of t.slice(n + 1)) e.push(a + r);
  }), e;
}
var Xu = {
  fuzzyLink: !1,
  fuzzyEmail: !0,
  fuzzyIP: !1,
  "---": !1,
  tlds: Gu(),
  urlAuth: !1,
  maxLength: 1e4
}, vr = class {
  constructor(e, t, n, a) {
    G(this, "schema", void 0), G(this, "index", void 0), G(this, "lastIndex", void 0), G(this, "raw", void 0), G(this, "text", void 0), G(this, "url", void 0);
    let r = e.slice(n, a);
    this.schema = t.toLowerCase(), this.index = n, this.lastIndex = a, this.raw = r, this.text = r, this.url = r;
  }
}, Yu = class {
  constructor(e = {}) {
    G(this, "__opts__", void 0), G(this, "__schemas__", void 0), G(this, "re", void 0);
    let { rebuilder: t, ...n } = e;
    this.__opts__ = {
      ...Xu,
      ...n
    }, this.__schemas__ = { ...Ju }, this.re = t || new Hu(), this.re.set({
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
        let _ = i.exec(e.slice(Math.max(0, w.index - 65), w.index));
        if (_) {
          if (s = {
            schema: "mailto:",
            index: w.index - _[1].length,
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
      let z;
      if (!d) for (; ; ) {
        if (!c) {
          n.lastIndex < m && (n.lastIndex = m);
          let y = n.exec(e);
          if (!y) {
            d = !0;
            break;
          }
          c = {
            schema: y[2],
            index: y.index + y[1].length,
            lastIndex: y.index + y[0].length
          };
        }
        if (c.index < g) {
          c = void 0;
          continue;
        }
        if (f && c.index > f.index) break;
        let w = c;
        c = void 0;
        let _ = this.testSchemaAt(e, w.schema, w.lastIndex);
        if (_) {
          z = {
            schema: w.schema,
            index: w.index,
            lastIndex: w.lastIndex + _
          };
          break;
        }
      }
      let b = z;
      if ((!b || s && (s.index < b.index || s.index === b.index && s.lastIndex > b.lastIndex)) && (b = s), (!b || o && (o.index < b.index || o.index === b.index && o.lastIndex > b.lastIndex)) && (b = o), !b) break;
      b === s ? s = void 0 : b === o && (o = void 0);
      let k = new vr(e, b.schema, b.index, b.lastIndex);
      k.schema ? this.__schemas__[k.schema].normalize(k, this) : this.normalize(k), t.push(k), g = b.lastIndex;
    }
    return t.length ? t : null;
  }
  matchAtStart(e) {
    if (!e.length) return null;
    let t = this.re.get_schema_at_start().exec(e);
    if (!t) return null;
    let n = this.testSchemaAt(e, t[2], t[0].length);
    if (!n) return null;
    let a = new vr(e, t[2], t.index + t[1].length, t.index + t[0].length + n);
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
}, Bt = 2147483647, dt = 36, as = 1, bn = 26, Vu = 38, Qu = 700, rs = 72, is = 128, ss = "-", eh = /^xn--/, th = /[^\0-\x7F]/, nh = /[\x2E\u3002\uFF0E\uFF61]/g, ah = {
  overflow: "Overflow: input needs wider integers to process",
  "not-basic": "Illegal input >= 0x80 (not a basic code point)",
  "invalid-input": "Invalid input"
}, rh = 35, st = Math.floor, $n = String.fromCharCode;
function gt(e) {
  throw RangeError(ah[e]);
}
function ih(e, t) {
  let n = [], a = e.length;
  for (; a--; ) n[a] = t(e[a]);
  return n;
}
function zr(e, t) {
  let n = e.split("@"), a = "";
  n.length > 1 && (a = n[0] + "@", e = n[1]), e = e.replace(nh, ".");
  let r = ih(e.split("."), t).join(".");
  return a + r;
}
function os(e) {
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
var sh = (e) => String.fromCodePoint(...e), oh = function(e) {
  return e >= 48 && e < 58 ? 26 + (e - 48) : e >= 65 && e < 91 ? e - 65 : e >= 97 && e < 123 ? e - 97 : dt;
}, kr = function(e, t) {
  return e + 22 + 75 * (e < 26) - ((t != 0) << 5);
}, ls = function(e, t, n) {
  let a = 0;
  for (e = n ? st(e / Qu) : e >> 1, e += st(e / t); e > 455; a += dt) e = st(e / rh);
  return st(a + 36 * e / (e + Vu));
}, qr = function(e) {
  let t = [], n = e.length, a = 0, r = is, i = rs, o = e.lastIndexOf(ss);
  o < 0 && (o = 0);
  for (let s = 0; s < o; ++s) e.charCodeAt(s) >= 128 && gt("not-basic"), t.push(e.charCodeAt(s));
  for (let s = o > 0 ? o + 1 : 0; s < n; ) {
    let c = a;
    for (let h = 1, u = dt; ; u += dt) {
      s >= n && gt("invalid-input");
      let g = oh(e.charCodeAt(s++));
      g >= dt && gt("invalid-input"), g > st((Bt - a) / h) && gt("overflow"), a += g * h;
      let m = u <= i ? as : u >= i + bn ? bn : u - i;
      if (g < m) break;
      let f = dt - m;
      h > st(Bt / f) && gt("overflow"), h *= f;
    }
    let d = t.length + 1;
    i = ls(a - c, d, c == 0), st(a / d) > Bt - r && gt("overflow"), r += st(a / d), a %= d, t.splice(a++, 0, r);
  }
  return String.fromCodePoint(...t);
}, yr = function(e) {
  let t = [];
  e = os(e);
  let n = e.length, a = is, r = 0, i = rs;
  for (let c of e) c < 128 && t.push($n(c));
  let o = t.length, s = o;
  for (o && t.push(ss); s < n; ) {
    let c = Bt;
    for (let h of e) h >= a && h < c && (c = h);
    let d = s + 1;
    c - a > st((Bt - r) / d) && gt("overflow"), r += (c - a) * d, a = c;
    for (let h of e) if (h < a && ++r > Bt && gt("overflow"), h === a) {
      let u = r;
      for (let g = dt; ; g += dt) {
        let m = g <= i ? as : g >= i + bn ? bn : g - i;
        if (u < m) break;
        let f = u - m, z = dt - m;
        t.push($n(kr(m + f % z, 0))), u = st(f / z);
      }
      t.push($n(kr(u, 0))), i = ls(r, d, s === o), r = 0, ++s;
    }
    ++r, ++a;
  }
  return t.join("");
}, wr = {
  version: "2.3.1",
  ucs2: {
    decode: os,
    encode: sh
  },
  decode: qr,
  encode: yr,
  toASCII: function(e) {
    return zr(e, function(t) {
      return th.test(t) ? "xn--" + yr(t) : t;
    });
  },
  toUnicode: function(e) {
    return zr(e, function(t) {
      return eh.test(t) ? qr(t.slice(4).toLowerCase()) : t;
    });
  }
}, lh = {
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
}, ch = /^(vbscript|javascript|file|data):/, dh = /^data:image\/(gif|png|jpeg|webp);/, xr = [
  "http:",
  "https:",
  "mailto:"
], it = class {
  validateLink(e) {
    let t = e.trim().toLowerCase();
    return !ch.test(t) || dh.test(t);
  }
  normalizeLink(e) {
    let t = ta(e, !0);
    if (t.hostname && (!t.protocol || xr.indexOf(t.protocol) >= 0)) try {
      t.hostname = wr.toASCII(t.hostname);
    } catch {
    }
    return t.auth && (t.auth = ct(t.auth)), t.hostname && (t.hostname = ct(t.hostname)), t.pathname && (t.pathname = ct(t.pathname)), t.search && (t.search = ct(t.search)), t.hash && (t.hash = ct(t.hash)), ea(t);
  }
  normalizeLinkText(e) {
    let t = ta(e, !0);
    if (t.hostname && (!t.protocol || xr.indexOf(t.protocol) >= 0)) try {
      t.hostname = wr.toUnicode(t.hostname);
    } catch {
    }
    return $t(ea(t), $t.defaultChars + "%");
  }
  constructor(...e) {
    G(this, "inline", new ns()), G(this, "block", new Yi()), G(this, "core", new Zi()), G(this, "renderer", new Hi()), G(this, "linkify", new Yu()), G(this, "utils", gd), G(this, "helpers", Object.assign({}, Sd));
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
      if (t = lh[r], !t) throw Error(`Wrong 'markdown-it' preset "${r}", check name`);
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
G(it, "Token", Rt), G(it, "Ruler", en), G(it, "Renderer", Hi), G(it, "ParserCore", Zi), G(it, "StateCore", Ji), G(it, "ParserBlock", Yi), G(it, "StateBlock", Gi), G(it, "ParserInline", ns), G(it, "StateInline", Vi);
var uh = Ui(it);
function hh(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function cs(e) {
  return e instanceof Map ? e.clear = e.delete = e.set = function() {
    throw new Error("map is read-only");
  } : e instanceof Set && (e.add = e.clear = e.delete = function() {
    throw new Error("set is read-only");
  }), Object.freeze(e), Object.getOwnPropertyNames(e).forEach((t) => {
    const n = e[t], a = typeof n;
    (a === "object" || a === "function") && !Object.isFrozen(n) && cs(n);
  }), e;
}
class _r {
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
function ds(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
function vt(e, ...t) {
  const n = /* @__PURE__ */ Object.create(null);
  for (const a in e)
    n[a] = e[a];
  return t.forEach(function(a) {
    for (const r in a)
      n[r] = a[r];
  }), /** @type {T} */
  n;
}
const ph = "</span>", Cr = (e) => !!e.scope, fh = (e, { prefix: t }) => {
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
class gh {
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
    this.buffer += ds(t);
  }
  /**
   * Adds a node open to the output stream (if needed)
   *
   * @param {Node} node */
  openNode(t) {
    if (!Cr(t)) return;
    const n = fh(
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
    Cr(t) && (this.buffer += ph);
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
const Nr = (e = {}) => {
  const t = { children: [] };
  return Object.assign(t, e), t;
};
class ba {
  constructor() {
    this.rootNode = Nr(), this.stack = [this.rootNode];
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
    const n = Nr({ scope: t });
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
      ba._collapse(n);
    }));
  }
}
class mh extends ba {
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
    return new gh(this, this.options).value();
  }
  finalize() {
    return this.closeAllNodes(), !0;
  }
}
function tn(e) {
  return e ? typeof e == "string" ? e : e.source : null;
}
function us(e) {
  return Dt("(?=", e, ")");
}
function bh(e) {
  return Dt("(?:", e, ")*");
}
function vh(e) {
  return Dt("(?:", e, ")?");
}
function Dt(...e) {
  return e.map((n) => tn(n)).join("");
}
function zh(e) {
  const t = e[e.length - 1];
  return typeof t == "object" && t.constructor === Object ? (e.splice(e.length - 1, 1), t) : {};
}
function va(...e) {
  return "(" + (zh(e).capture ? "" : "?:") + e.map((a) => tn(a)).join("|") + ")";
}
function hs(e) {
  return new RegExp(e.toString() + "|").exec("").length - 1;
}
function kh(e, t) {
  const n = e && e.exec(t);
  return n && n.index === 0;
}
const qh = /\[(?:[^\\\]]|\\.)*\]|\(\??|\\([1-9][0-9]*)|\\./;
function za(e, { joinWith: t }) {
  let n = 0;
  return e.map((a) => {
    n += 1;
    const r = n;
    let i = tn(a), o = "";
    for (; i.length > 0; ) {
      const s = qh.exec(i);
      if (!s) {
        o += i;
        break;
      }
      o += i.substring(0, s.index), i = i.substring(s.index + s[0].length), s[0][0] === "\\" && s[1] ? o += "\\" + String(Number(s[1]) + r) : (o += s[0], s[0] === "(" && n++);
    }
    return o;
  }).map((a) => `(${a})`).join(t);
}
const yh = /\b\B/, ps = "[a-zA-Z]\\w*", ka = "[a-zA-Z_]\\w*", fs = "\\b\\d+(\\.\\d+)?", gs = "(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)", ms = "\\b(0b[01]+)", wh = "!|!=|!==|%|%=|&|&&|&=|\\*|\\*=|\\+|\\+=|,|-|-=|/=|/|:|;|<<|<<=|<=|<|===|==|=|>>>=|>>=|>=|>>>|>>|>|\\?|\\[|\\{|\\(|\\^|\\^=|\\||\\|=|\\|\\||~", xh = (e = {}) => {
  const t = /^#![ ]*\//;
  return e.binary && (e.begin = Dt(
    t,
    /.*\b/,
    e.binary,
    /\b.*/
  )), vt({
    scope: "meta",
    begin: t,
    end: /$/,
    relevance: 0,
    /** @type {ModeCallback} */
    "on:begin": (n, a) => {
      n.index !== 0 && a.ignoreMatch();
    }
  }, e);
}, nn = {
  begin: "\\\\[\\s\\S]",
  relevance: 0
}, _h = {
  scope: "string",
  begin: "'",
  end: "'",
  illegal: "\\n",
  contains: [nn]
}, Ch = {
  scope: "string",
  begin: '"',
  end: '"',
  illegal: "\\n",
  contains: [nn]
}, Nh = {
  begin: /\b(a|an|the|are|I'm|isn't|don't|doesn't|won't|but|just|should|pretty|simply|enough|gonna|going|wtf|so|such|will|you|your|they|like|more)\b/
}, Cn = function(e, t, n = {}) {
  const a = vt(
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
  const r = va(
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
      begin: Dt(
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
}, Eh = Cn("//", "$"), Rh = Cn("/\\*", "\\*/"), Ah = Cn("#", "$"), Sh = {
  scope: "number",
  begin: fs,
  relevance: 0
}, Dh = {
  scope: "number",
  begin: gs,
  relevance: 0
}, Th = {
  scope: "number",
  begin: ms,
  relevance: 0
}, Mh = {
  scope: "regexp",
  begin: /\/(?=[^/\n]*\/)/,
  end: /\/[gimuy]*/,
  contains: [
    nn,
    {
      begin: /\[/,
      end: /\]/,
      relevance: 0,
      contains: [nn]
    }
  ]
}, Fh = {
  scope: "title",
  begin: ps,
  relevance: 0
}, Ih = {
  scope: "title",
  begin: ka,
  relevance: 0
}, Oh = {
  // excludes method names from keyword processing
  begin: "\\.\\s*" + ka,
  relevance: 0
}, Lh = function(e) {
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
var dn = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  APOS_STRING_MODE: _h,
  BACKSLASH_ESCAPE: nn,
  BINARY_NUMBER_MODE: Th,
  BINARY_NUMBER_RE: ms,
  COMMENT: Cn,
  C_BLOCK_COMMENT_MODE: Rh,
  C_LINE_COMMENT_MODE: Eh,
  C_NUMBER_MODE: Dh,
  C_NUMBER_RE: gs,
  END_SAME_AS_BEGIN: Lh,
  HASH_COMMENT_MODE: Ah,
  IDENT_RE: ps,
  MATCH_NOTHING_RE: yh,
  METHOD_GUARD: Oh,
  NUMBER_MODE: Sh,
  NUMBER_RE: fs,
  PHRASAL_WORDS_MODE: Nh,
  QUOTE_STRING_MODE: Ch,
  REGEXP_MODE: Mh,
  RE_STARTERS_RE: wh,
  SHEBANG: xh,
  TITLE_MODE: Fh,
  UNDERSCORE_IDENT_RE: ka,
  UNDERSCORE_TITLE_MODE: Ih
});
function Bh(e, t) {
  e.input[e.index - 1] === "." && t.ignoreMatch();
}
function $h(e, t) {
  e.className !== void 0 && (e.scope = e.className, delete e.className);
}
function Ph(e, t) {
  t && e.beginKeywords && (e.begin = "\\b(" + e.beginKeywords.split(" ").join("|") + ")(?!\\.)(?=\\b|\\s)", e.__beforeBegin = Bh, e.keywords = e.keywords || e.beginKeywords, delete e.beginKeywords, e.relevance === void 0 && (e.relevance = 0));
}
function Uh(e, t) {
  Array.isArray(e.illegal) && (e.illegal = va(...e.illegal));
}
function jh(e, t) {
  if (e.match) {
    if (e.begin || e.end) throw new Error("begin & end are not supported with match");
    e.begin = e.match, delete e.match;
  }
}
function Wh(e, t) {
  e.relevance === void 0 && (e.relevance = 1);
}
const Hh = (e, t) => {
  if (!e.beforeMatch) return;
  if (e.starts) throw new Error("beforeMatch cannot be used with starts");
  const n = Object.assign({}, e);
  Object.keys(e).forEach((a) => {
    delete e[a];
  }), e.keywords = n.keywords, e.begin = Dt(n.beforeMatch, us(n.begin)), e.starts = {
    relevance: 0,
    contains: [
      Object.assign(n, { endsParent: !0 })
    ]
  }, e.relevance = 0, delete n.beforeMatch;
}, Jh = [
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
], Kh = "keyword";
function bs(e, t, n = Kh) {
  const a = /* @__PURE__ */ Object.create(null);
  return typeof e == "string" ? r(n, e.split(" ")) : Array.isArray(e) ? r(n, e) : Object.keys(e).forEach(function(i) {
    Object.assign(
      a,
      bs(e[i], t, i)
    );
  }), a;
  function r(i, o) {
    t && (o = o.map((s) => s.toLowerCase())), o.forEach(function(s) {
      const c = s.split("|");
      a[c[0]] = [i, Zh(c[0], c[1])];
    });
  }
}
function Zh(e, t) {
  return t ? Number(t) : Gh(e) ? 0 : 1;
}
function Gh(e) {
  return Jh.includes(e.toLowerCase());
}
const Er = {}, At = (e) => {
  console.error(e);
}, Rr = (e, ...t) => {
  console.log(`WARN: ${e}`, ...t);
}, It = (e, t) => {
  Er[`${e}/${t}`] || (console.log(`Deprecated as of ${e}. ${t}`), Er[`${e}/${t}`] = !0);
}, vn = new Error();
function vs(e, t, { key: n }) {
  let a = 0;
  const r = e[n], i = {}, o = {};
  for (let s = 1; s <= t.length; s++)
    o[s + a] = r[s], i[s + a] = !0, a += hs(t[s - 1]);
  e[n] = o, e[n]._emit = i, e[n]._multi = !0;
}
function Xh(e) {
  if (Array.isArray(e.begin)) {
    if (e.skip || e.excludeBegin || e.returnBegin)
      throw At("skip, excludeBegin, returnBegin not compatible with beginScope: {}"), vn;
    if (typeof e.beginScope != "object" || e.beginScope === null)
      throw At("beginScope must be object"), vn;
    vs(e, e.begin, { key: "beginScope" }), e.begin = za(e.begin, { joinWith: "" });
  }
}
function Yh(e) {
  if (Array.isArray(e.end)) {
    if (e.skip || e.excludeEnd || e.returnEnd)
      throw At("skip, excludeEnd, returnEnd not compatible with endScope: {}"), vn;
    if (typeof e.endScope != "object" || e.endScope === null)
      throw At("endScope must be object"), vn;
    vs(e, e.end, { key: "endScope" }), e.end = za(e.end, { joinWith: "" });
  }
}
function Vh(e) {
  e.scope && typeof e.scope == "object" && e.scope !== null && (e.beginScope = e.scope, delete e.scope);
}
function Qh(e) {
  Vh(e), typeof e.beginScope == "string" && (e.beginScope = { _wrap: e.beginScope }), typeof e.endScope == "string" && (e.endScope = { _wrap: e.endScope }), Xh(e), Yh(e);
}
function ep(e) {
  function t(o, s) {
    return new RegExp(
      tn(o),
      "m" + (e.case_insensitive ? "i" : "") + (e.unicodeRegex ? "u" : "") + (s ? "g" : "")
    );
  }
  class n {
    constructor() {
      this.matchIndexes = {}, this.regexes = [], this.matchAt = 1, this.position = 0;
    }
    // @ts-ignore
    addRule(s, c) {
      c.position = this.position++, this.matchIndexes[this.matchAt] = c, this.regexes.push([c, s]), this.matchAt += hs(s) + 1;
    }
    compile() {
      this.regexes.length === 0 && (this.exec = () => null);
      const s = this.regexes.map((c) => c[1]);
      this.matcherRe = t(za(s, { joinWith: "|" }), !0), this.lastIndex = 0;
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
      $h,
      // do this early so compiler extensions generally don't have to worry about
      // the distinction between match/begin
      jh,
      Qh,
      Hh
    ].forEach((h) => h(o, s)), e.compilerExtensions.forEach((h) => h(o, s)), o.__beforeBegin = null, [
      Ph,
      // do this later so compiler extensions that come earlier have access to the
      // raw array if they wanted to perhaps manipulate it, etc.
      Uh,
      // default to 1 relevance if not specified
      Wh
    ].forEach((h) => h(o, s)), o.isCompiled = !0;
    let d = null;
    return typeof o.keywords == "object" && o.keywords.$pattern && (o.keywords = Object.assign({}, o.keywords), d = o.keywords.$pattern, delete o.keywords.$pattern), d = d || /\w+/, o.keywords && (o.keywords = bs(o.keywords, e.case_insensitive)), c.keywordPatternRe = t(d, !0), s && (o.begin || (o.begin = /\B|\b/), c.beginRe = t(c.begin), !o.end && !o.endsWithParent && (o.end = /\B|\b/), o.end && (c.endRe = t(c.end)), c.terminatorEnd = tn(c.end) || "", o.endsWithParent && s.terminatorEnd && (c.terminatorEnd += (o.end ? "|" : "") + s.terminatorEnd)), o.illegal && (c.illegalRe = t(
      /** @type {RegExp | string} */
      o.illegal
    )), o.contains || (o.contains = []), o.contains = [].concat(...o.contains.map(function(h) {
      return tp(h === "self" ? o : h);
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
  return e.classNameAliases = vt(e.classNameAliases || {}), i(
    /** @type Mode */
    e
  );
}
function zs(e) {
  return e ? e.endsWithParent || zs(e.starts) : !1;
}
function tp(e) {
  return e.variants && !e.cachedVariants && (e.cachedVariants = e.variants.map(function(t) {
    return vt(e, { variants: null }, t);
  })), e.cachedVariants ? e.cachedVariants : zs(e) ? vt(e, { starts: e.starts ? vt(e.starts) : null }) : Object.isFrozen(e) ? vt(e) : e;
}
var np = "11.11.1";
class ap extends Error {
  constructor(t, n) {
    super(t), this.name = "HTMLInjectionError", this.html = n;
  }
}
const Pn = ds, Ar = vt, Sr = Symbol("nomatch"), rp = 7, ks = function(e) {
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
    __emitter: mh
  };
  function c(q) {
    return s.noHighlightRe.test(q);
  }
  function d(q) {
    let I = q.className + " ";
    I += q.parentNode ? q.parentNode.className : "";
    const E = s.languageDetectRe.exec(I);
    if (E) {
      const M = D(E[1]);
      return M || (Rr(i.replace("{}", E[1])), Rr("Falling back to no-highlight mode for this block.", q)), M ? E[1] : "no-highlight";
    }
    return I.split(/\s+/).find((M) => c(M) || D(M));
  }
  function h(q, I, E) {
    let M = "", W = "";
    typeof I == "object" ? (M = q, E = I.ignoreIllegals, W = I.language) : (It("10.7.0", "highlight(lang, code, ...args) has been deprecated."), It("10.7.0", `Please use highlight(code, options) instead.
https://github.com/highlightjs/highlight.js/issues/2277`), W = q, M = I), E === void 0 && (E = !0);
    const H = {
      code: M,
      language: W
    };
    T("before:highlight", H);
    const te = H.result ? H.result : u(H.language, H.code, E);
    return te.code = H.code, T("after:highlight", te), te;
  }
  function u(q, I, E, M) {
    const W = /* @__PURE__ */ Object.create(null);
    function H(J, X) {
      return J.keywords[X];
    }
    function te() {
      if (!ie.keywords) {
        Ce.addText(be);
        return;
      }
      let J = 0;
      ie.keywordPatternRe.lastIndex = 0;
      let X = ie.keywordPatternRe.exec(be), de = "";
      for (; X; ) {
        de += be.substring(J, X.index);
        const S = he.case_insensitive ? X[0].toLowerCase() : X[0], Q = H(ie, S);
        if (Q) {
          const [oe, pe] = Q;
          if (Ce.addText(de), de = "", W[S] = (W[S] || 0) + 1, W[S] <= rp && (Be += pe), oe.startsWith("_"))
            de += X[0];
          else {
            const V = he.classNameAliases[oe] || oe;
            we(X[0], V);
          }
        } else
          de += X[0];
        J = ie.keywordPatternRe.lastIndex, X = ie.keywordPatternRe.exec(be);
      }
      de += be.substring(J), Ce.addText(de);
    }
    function ue() {
      if (be === "") return;
      let J = null;
      if (typeof ie.subLanguage == "string") {
        if (!t[ie.subLanguage]) {
          Ce.addText(be);
          return;
        }
        J = u(ie.subLanguage, be, !0, He[ie.subLanguage]), He[ie.subLanguage] = /** @type {CompiledMode} */
        J._top;
      } else
        J = m(be, ie.subLanguage.length ? ie.subLanguage : null);
      ie.relevance > 0 && (Be += J.relevance), Ce.__addSublanguage(J._emitter, J.language);
    }
    function fe() {
      ie.subLanguage != null ? ue() : te(), be = "";
    }
    function we(J, X) {
      J !== "" && (Ce.startScope(X), Ce.addText(J), Ce.endScope());
    }
    function Re(J, X) {
      let de = 1;
      const S = X.length - 1;
      for (; de <= S; ) {
        if (!J._emit[de]) {
          de++;
          continue;
        }
        const Q = he.classNameAliases[J[de]] || J[de], oe = X[de];
        Q ? we(oe, Q) : (be = oe, te(), be = ""), de++;
      }
    }
    function Ae(J, X) {
      return J.scope && typeof J.scope == "string" && Ce.openNode(he.classNameAliases[J.scope] || J.scope), J.beginScope && (J.beginScope._wrap ? (we(be, he.classNameAliases[J.beginScope._wrap] || J.beginScope._wrap), be = "") : J.beginScope._multi && (Re(J.beginScope, X), be = "")), ie = Object.create(J, { parent: { value: ie } }), ie;
    }
    function Pe(J, X, de) {
      let S = kh(J.endRe, de);
      if (S) {
        if (J["on:end"]) {
          const Q = new _r(J);
          J["on:end"](X, Q), Q.isMatchIgnored && (S = !1);
        }
        if (S) {
          for (; J.endsParent && J.parent; )
            J = J.parent;
          return J;
        }
      }
      if (J.endsWithParent)
        return Pe(J.parent, X, de);
    }
    function Te(J) {
      return ie.matcher.regexIndex === 0 ? (be += J[0], 1) : (We = !0, 0);
    }
    function U(J) {
      const X = J[0], de = J.rule, S = new _r(de), Q = [de.__beforeBegin, de["on:begin"]];
      for (const oe of Q)
        if (oe && (oe(J, S), S.isMatchIgnored))
          return Te(X);
      return de.skip ? be += X : (de.excludeBegin && (be += X), fe(), !de.returnBegin && !de.excludeBegin && (be = X)), Ae(de, J), de.returnBegin ? 0 : X.length;
    }
    function B(J) {
      const X = J[0], de = I.substring(J.index), S = Pe(ie, J, de);
      if (!S)
        return Sr;
      const Q = ie;
      ie.endScope && ie.endScope._wrap ? (fe(), we(X, ie.endScope._wrap)) : ie.endScope && ie.endScope._multi ? (fe(), Re(ie.endScope, J)) : Q.skip ? be += X : (Q.returnEnd || Q.excludeEnd || (be += X), fe(), Q.excludeEnd && (be = X));
      do
        ie.scope && Ce.closeNode(), !ie.skip && !ie.subLanguage && (Be += ie.relevance), ie = ie.parent;
      while (ie !== S.parent);
      return S.starts && Ae(S.starts, J), Q.returnEnd ? 0 : X.length;
    }
    function ge() {
      const J = [];
      for (let X = ie; X !== he; X = X.parent)
        X.scope && J.unshift(X.scope);
      J.forEach((X) => Ce.openNode(X));
    }
    let ve = {};
    function se(J, X) {
      const de = X && X[0];
      if (be += J, de == null)
        return fe(), 0;
      if (ve.type === "begin" && X.type === "end" && ve.index === X.index && de === "") {
        if (be += I.slice(X.index, X.index + 1), !r) {
          const S = new Error(`0 width match regex (${q})`);
          throw S.languageName = q, S.badRule = ve.rule, S;
        }
        return 1;
      }
      if (ve = X, X.type === "begin")
        return U(X);
      if (X.type === "illegal" && !E) {
        const S = new Error('Illegal lexeme "' + de + '" for mode "' + (ie.scope || "<unnamed>") + '"');
        throw S.mode = ie, S;
      } else if (X.type === "end") {
        const S = B(X);
        if (S !== Sr)
          return S;
      }
      if (X.type === "illegal" && de === "")
        return be += `
`, 1;
      if (Ze > 1e5 && Ze > X.index * 3)
        throw new Error("potential infinite loop, way more iterations than matches");
      return be += de, de.length;
    }
    const he = D(q);
    if (!he)
      throw At(i.replace("{}", q)), new Error('Unknown language: "' + q + '"');
    const ze = ep(he);
    let Le = "", ie = M || ze;
    const He = {}, Ce = new s.__emitter(s);
    ge();
    let be = "", Be = 0, Oe = 0, Ze = 0, We = !1;
    try {
      if (he.__emitTokens)
        he.__emitTokens(I, Ce);
      else {
        for (ie.matcher.considerAll(); ; ) {
          Ze++, We ? We = !1 : ie.matcher.considerAll(), ie.matcher.lastIndex = Oe;
          const J = ie.matcher.exec(I);
          if (!J) break;
          const X = I.substring(Oe, J.index), de = se(X, J);
          Oe = J.index + de;
        }
        se(I.substring(Oe));
      }
      return Ce.finalize(), Le = Ce.toHTML(), {
        language: q,
        value: Le,
        relevance: Be,
        illegal: !1,
        _emitter: Ce,
        _top: ie
      };
    } catch (J) {
      if (J.message && J.message.includes("Illegal"))
        return {
          language: q,
          value: Pn(I),
          illegal: !0,
          relevance: 0,
          _illegalBy: {
            message: J.message,
            index: Oe,
            context: I.slice(Oe - 100, Oe + 100),
            mode: J.mode,
            resultSoFar: Le
          },
          _emitter: Ce
        };
      if (r)
        return {
          language: q,
          value: Pn(I),
          illegal: !1,
          relevance: 0,
          errorRaised: J,
          _emitter: Ce,
          _top: ie
        };
      throw J;
    }
  }
  function g(q) {
    const I = {
      value: Pn(q),
      illegal: !1,
      relevance: 0,
      _top: o,
      _emitter: new s.__emitter(s)
    };
    return I._emitter.addText(q), I;
  }
  function m(q, I) {
    I = I || s.languages || Object.keys(t);
    const E = g(q), M = I.filter(D).filter(C).map(
      (fe) => u(fe, q, !1)
    );
    M.unshift(E);
    const W = M.sort((fe, we) => {
      if (fe.relevance !== we.relevance) return we.relevance - fe.relevance;
      if (fe.language && we.language) {
        if (D(fe.language).supersetOf === we.language)
          return 1;
        if (D(we.language).supersetOf === fe.language)
          return -1;
      }
      return 0;
    }), [H, te] = W, ue = H;
    return ue.secondBest = te, ue;
  }
  function f(q, I, E) {
    const M = I && n[I] || E;
    q.classList.add("hljs"), q.classList.add(`language-${M}`);
  }
  function z(q) {
    let I = null;
    const E = d(q);
    if (c(E)) return;
    if (T(
      "before:highlightElement",
      { el: q, language: E }
    ), q.dataset.highlighted) {
      console.log("Element previously highlighted. To highlight again, first unset `dataset.highlighted`.", q);
      return;
    }
    if (q.children.length > 0 && (s.ignoreUnescapedHTML || (console.warn("One of your code blocks includes unescaped HTML. This is a potentially serious security risk."), console.warn("https://github.com/highlightjs/highlight.js/wiki/security"), console.warn("The element with unescaped HTML:"), console.warn(q)), s.throwUnescapedHTML))
      throw new ap(
        "One of your code blocks includes unescaped HTML.",
        q.innerHTML
      );
    I = q;
    const M = I.textContent, W = E ? h(M, { language: E, ignoreIllegals: !0 }) : m(M);
    q.innerHTML = W.value, q.dataset.highlighted = "yes", f(q, E, W.language), q.result = {
      language: W.language,
      // TODO: remove with version 11.0
      re: W.relevance,
      relevance: W.relevance
    }, W.secondBest && (q.secondBest = {
      language: W.secondBest.language,
      relevance: W.secondBest.relevance
    }), T("after:highlightElement", { el: q, result: W, text: M });
  }
  function b(q) {
    s = Ar(s, q);
  }
  const k = () => {
    y(), It("10.6.0", "initHighlighting() deprecated.  Use highlightAll() now.");
  };
  function w() {
    y(), It("10.6.0", "initHighlightingOnLoad() deprecated.  Use highlightAll() now.");
  }
  let _ = !1;
  function y() {
    function q() {
      y();
    }
    if (document.readyState === "loading") {
      _ || window.addEventListener("DOMContentLoaded", q, !1), _ = !0;
      return;
    }
    document.querySelectorAll(s.cssSelector).forEach(z);
  }
  function R(q, I) {
    let E = null;
    try {
      E = I(e);
    } catch (M) {
      if (At("Language definition for '{}' could not be registered.".replace("{}", q)), r)
        At(M);
      else
        throw M;
      E = o;
    }
    E.name || (E.name = q), t[q] = E, E.rawDefinition = I.bind(null, e), E.aliases && N(E.aliases, { languageName: q });
  }
  function v(q) {
    delete t[q];
    for (const I of Object.keys(n))
      n[I] === q && delete n[I];
  }
  function F() {
    return Object.keys(t);
  }
  function D(q) {
    return q = (q || "").toLowerCase(), t[q] || t[n[q]];
  }
  function N(q, { languageName: I }) {
    typeof q == "string" && (q = [q]), q.forEach((E) => {
      n[E.toLowerCase()] = I;
    });
  }
  function C(q) {
    const I = D(q);
    return I && !I.disableAutodetect;
  }
  function O(q) {
    q["before:highlightBlock"] && !q["before:highlightElement"] && (q["before:highlightElement"] = (I) => {
      q["before:highlightBlock"](
        Object.assign({ block: I.el }, I)
      );
    }), q["after:highlightBlock"] && !q["after:highlightElement"] && (q["after:highlightElement"] = (I) => {
      q["after:highlightBlock"](
        Object.assign({ block: I.el }, I)
      );
    });
  }
  function j(q) {
    O(q), a.push(q);
  }
  function $(q) {
    const I = a.indexOf(q);
    I !== -1 && a.splice(I, 1);
  }
  function T(q, I) {
    const E = q;
    a.forEach(function(M) {
      M[E] && M[E](I);
    });
  }
  function x(q) {
    return It("10.7.0", "highlightBlock will be removed entirely in v12.0"), It("10.7.0", "Please use highlightElement now."), z(q);
  }
  Object.assign(e, {
    highlight: h,
    highlightAuto: m,
    highlightAll: y,
    highlightElement: z,
    // TODO: Remove with v12 API
    highlightBlock: x,
    configure: b,
    initHighlighting: k,
    initHighlightingOnLoad: w,
    registerLanguage: R,
    unregisterLanguage: v,
    listLanguages: F,
    getLanguage: D,
    registerAliases: N,
    autoDetection: C,
    inherit: Ar,
    addPlugin: j,
    removePlugin: $
  }), e.debugMode = function() {
    r = !1;
  }, e.safeMode = function() {
    r = !0;
  }, e.versionString = np, e.regex = {
    concat: Dt,
    lookahead: us,
    either: va,
    optional: vh,
    anyNumberOfTimes: bh
  };
  for (const q in dn)
    typeof dn[q] == "object" && cs(dn[q]);
  return Object.assign(e, dn), e;
}, Ut = ks({});
Ut.newInstance = () => ks({});
var ip = Ut;
Ut.HighlightJS = Ut;
Ut.default = Ut;
const sp = /* @__PURE__ */ hh(ip), Dr = "[A-Za-z$_][0-9A-Za-z$_]*", op = [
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
], lp = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], qs = [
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
], ys = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], ws = [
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
], cp = [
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
], dp = [].concat(
  ws,
  qs,
  ys
);
function up(e) {
  const t = e.regex, n = (E, { after: M }) => {
    const W = "</" + E[0].slice(1);
    return E.input.indexOf(W, M) !== -1;
  }, a = Dr, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (E, M) => {
      const W = E[0].length + E.index, H = E.input[W];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        H === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        H === ","
      ) {
        M.ignoreMatch();
        return;
      }
      H === ">" && (n(E, { after: W }) || M.ignoreMatch());
      let te;
      const ue = E.input.substring(W);
      if (te = ue.match(/^\s*=/)) {
        M.ignoreMatch();
        return;
      }
      if ((te = ue.match(/^\s+extends\s+/)) && te.index === 0) {
        M.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: Dr,
    keyword: op,
    literal: lp,
    built_in: dp,
    "variable.language": cp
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
  }, z = {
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
  }, _ = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    f,
    z,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    u
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  g.contains = _.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(_)
  });
  const y = [].concat(w, g.contains), R = y.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(y)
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
    contains: R
  }, F = {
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
  }, D = {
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
        ...qs,
        ...ys
      ]
    }
  }, N = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, C = {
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
  }, O = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function j(E) {
    return t.concat("(?!", E.join("|"), ")");
  }
  const $ = {
    match: t.concat(
      /\b/,
      j([
        ...ws,
        "super",
        "import"
      ].map((E) => `${E}\\s*\\(`)),
      a,
      t.lookahead(/\s*\(/)
    ),
    className: "title.function",
    relevance: 0
  }, T = {
    begin: t.concat(/\./, t.lookahead(
      t.concat(a, /(?![0-9A-Za-z$_(])/)
    )),
    end: a,
    excludeBegin: !0,
    keywords: "prototype",
    className: "property",
    relevance: 0
  }, x = {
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
  }, q = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", I = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(q)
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
    exports: { PARAMS_CONTAINS: R, CLASS_REFERENCE: D },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      N,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      f,
      z,
      b,
      w,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      u,
      D,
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
            begin: q,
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
                    contains: R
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
      C,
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
      T,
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
      $,
      O,
      F,
      x,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
const zn = "[A-Za-z$_][0-9A-Za-z$_]*", xs = [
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
], _s = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], Cs = [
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
], Ns = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], Es = [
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
], Rs = [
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
], As = [].concat(
  Es,
  Cs,
  Ns
);
function hp(e) {
  const t = e.regex, n = (E, { after: M }) => {
    const W = "</" + E[0].slice(1);
    return E.input.indexOf(W, M) !== -1;
  }, a = zn, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (E, M) => {
      const W = E[0].length + E.index, H = E.input[W];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        H === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        H === ","
      ) {
        M.ignoreMatch();
        return;
      }
      H === ">" && (n(E, { after: W }) || M.ignoreMatch());
      let te;
      const ue = E.input.substring(W);
      if (te = ue.match(/^\s*=/)) {
        M.ignoreMatch();
        return;
      }
      if ((te = ue.match(/^\s+extends\s+/)) && te.index === 0) {
        M.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: zn,
    keyword: xs,
    literal: _s,
    built_in: As,
    "variable.language": Rs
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
  }, z = {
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
  }, _ = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    f,
    z,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    u
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  g.contains = _.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(_)
  });
  const y = [].concat(w, g.contains), R = y.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(y)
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
    contains: R
  }, F = {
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
  }, D = {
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
        ...Cs,
        ...Ns
      ]
    }
  }, N = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, C = {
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
  }, O = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function j(E) {
    return t.concat("(?!", E.join("|"), ")");
  }
  const $ = {
    match: t.concat(
      /\b/,
      j([
        ...Es,
        "super",
        "import"
      ].map((E) => `${E}\\s*\\(`)),
      a,
      t.lookahead(/\s*\(/)
    ),
    className: "title.function",
    relevance: 0
  }, T = {
    begin: t.concat(/\./, t.lookahead(
      t.concat(a, /(?![0-9A-Za-z$_(])/)
    )),
    end: a,
    excludeBegin: !0,
    keywords: "prototype",
    className: "property",
    relevance: 0
  }, x = {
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
  }, q = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", I = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(q)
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
    exports: { PARAMS_CONTAINS: R, CLASS_REFERENCE: D },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      N,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      f,
      z,
      b,
      w,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      u,
      D,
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
            begin: q,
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
                    contains: R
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
      C,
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
      T,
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
      $,
      O,
      F,
      x,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
function pp(e) {
  const t = e.regex, n = hp(e), a = zn, r = [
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
    $pattern: zn,
    keyword: xs.concat(c),
    literal: _s,
    built_in: As.concat(r),
    "variable.language": Rs
  }, h = {
    className: "meta",
    begin: "@" + a
  }, u = (z, b, k) => {
    const w = z.contains.findIndex((_) => _.label === b);
    if (w === -1)
      throw new Error("can not find mode to replace");
    z.contains.splice(w, 1, k);
  };
  Object.assign(n.keywords, d), n.exports.PARAMS_CONTAINS.push(h);
  const g = n.contains.find((z) => z.scope === "attr"), m = Object.assign(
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
  const f = n.contains.find((z) => z.label === "func.def");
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
function fp(e) {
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
const gp = (e) => ({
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
}), mp = [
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
], bp = [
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
], vp = [
  ...mp,
  ...bp
], zp = [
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
].sort().reverse(), kp = [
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
].sort().reverse(), qp = [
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
].sort().reverse(), yp = [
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
function wp(e) {
  const t = e.regex, n = gp(e), a = { begin: /-(webkit|moz|ms|o)-(?=[a-z])/ }, r = "and or not only", i = /@-?\w[\w]*(-\w+)*/, o = "[a-zA-Z-][a-zA-Z0-9_-]*", s = [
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
          { begin: ":(" + kp.join("|") + ")" },
          { begin: ":(:)?(" + qp.join("|") + ")" }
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
        begin: "\\b(" + yp.join("|") + ")\\b"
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
              attribute: zp.join(" ")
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
        begin: "\\b(" + vp.join("|") + ")\\b"
      }
    ]
  };
}
function xp(e) {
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
function _p(e) {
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
  }, g = "[0-9](_?[0-9])*", m = `(\\b(${g}))?\\.(${g})|\\b(${g})\\.`, f = `\\b|${a.join("|")}`, z = {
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
  }, k = {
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
          z,
          u,
          e.HASH_COMMENT_MODE
        ]
      }
    ]
  };
  return d.contains = [
    u,
    z,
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
      z,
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
        contains: [k]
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
          z,
          k,
          u
        ]
      }
    ]
  };
}
function Cp(e) {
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
  }, z = [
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
  ], k = { match: /(\/[a-z._-]+)+/ }, w = [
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
  ], _ = [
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
  ], y = [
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
  ], R = [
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
      keyword: z,
      literal: b,
      built_in: [
        ...w,
        ..._,
        // Shell modifiers
        "set",
        "shopt",
        ...y,
        ...R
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
      k,
      s,
      c,
      d,
      h,
      n
    ]
  };
}
function Np(e) {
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
  }, z = {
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
    z,
    i,
    o
  ], k = [...b];
  return k.pop(), k.push(s), m.contains = k, {
    name: "YAML",
    case_insensitive: !0,
    aliases: ["yml"],
    contains: b
  };
}
function Ep(e) {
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
  ].filter((R) => !h.includes(R)), z = {
    scope: "variable",
    match: /@[a-z0-9][a-z0-9_]*/
  }, b = {
    scope: "operator",
    match: /[-+*/=%^~]|&&?|\|\|?|!=?|<(?:=>?|<|>)?|>[>=]?/,
    relevance: 0
  }, k = {
    match: t.concat(/\b/, t.either(...m), /\s*\(/),
    relevance: 0,
    keywords: { built_in: m }
  };
  function w(R) {
    return t.concat(
      /\b/,
      t.either(...R.map((v) => v.replace(/\s+/, "\\s+"))),
      /\b/
    );
  }
  const _ = {
    scope: "keyword",
    match: w(g),
    relevance: 0
  };
  function y(R, {
    exceptions: v,
    when: F
  } = {}) {
    const D = F;
    return v = v || [], R.map((N) => N.match(/\|\d+$/) || v.includes(N) ? N : D(N) ? `${N}|0` : N);
  }
  return {
    name: "SQL",
    case_insensitive: !0,
    // does not include {} or HTML tags `</`
    illegal: /[{}]|<\//,
    keywords: {
      $pattern: /\b[\w\.]+/,
      keyword: y(f, { when: (R) => R.length < 3 }),
      literal: i,
      type: s,
      built_in: u
    },
    contains: [
      {
        scope: "type",
        match: w(o)
      },
      _,
      k,
      z,
      a,
      r,
      e.C_NUMBER_MODE,
      e.C_BLOCK_COMMENT_MODE,
      n,
      b
    ]
  };
}
const Rp = /[\t\n\v\f\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000(]/u, Ap = /^#([\p{L}\p{N}][\p{L}\p{N}\p{M}_/-]*)/u, Sp = 128, Dp = (e) => [...e].length;
function Tp(e) {
  e.inline.ruler.push("tag", (t, n) => {
    const { pos: a, src: r } = t;
    if (r.charCodeAt(a) !== 35 || a > 0 && !Rp.test(r[a - 1])) return !1;
    const i = Ap.exec(r.slice(a, t.posMax));
    if (!i) return !1;
    const o = i[1].normalize("NFC");
    if (Dp(o) > Sp) return !1;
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
function Mp(e) {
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
const Fp = /^\[\[([^\[\]|\r\n]{1,256})(?:\|([^\]\r\n]{0,256}))?\]\]/, Ip = 517;
function Op(e) {
  e.inline.ruler.after("image", "wikilink", (t, n) => {
    if (n || t.linkLevel || !t.src.startsWith("[[", t.pos)) return !1;
    const a = Fp.exec(t.src.slice(t.pos, Math.min(t.posMax, t.pos + Ip)));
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
const aa = sp.newInstance();
for (const [e, t] of Object.entries({ javascript: up, typescript: pp, json: fp, css: wp, xml: xp, python: _p, bash: Cp, yaml: Np, sql: Ep }))
  aa.registerLanguage(e, t);
const Qe = new uh({ html: !1, highlight: (e, t) => e.length <= 32768 && aa.getLanguage(t) ? aa.highlight(e, { language: t, ignoreIllegals: !0 }).value : "" });
Op(Qe);
Tp(Qe);
Qe.validateLink = (e) => /^(https?:\/\/|mailto:)/i.test(e);
Qe.renderer.rules.image = (e, t) => `<span class="qz-note-image">[image: ${Qe.utils.escapeHtml(e[t].content || "image")}]</span>`;
Qe.renderer.rules.link_open = (e, t, n, a, r) => (e[t].attrSet("target", "_blank"), e[t].attrSet("rel", "noopener noreferrer nofollow"), r.renderToken(e, t, n));
Qe.renderer.rules.note_task = (e, t, n, a, r) => r.renderToken(e, t, n) + " ";
Qe.core.ruler.push("note_tasks", (e) => {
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
    const z = c[1] === "x";
    z && f.attrSet("checked", ""), o.attrJoin("class", z ? "qz-note-task qz-note-task-completed" : "qz-note-task"), g.content = g.content.slice(4);
    const b = new e.Token("span_open", "span", 1);
    b.attrSet("class", "qz-note-task-text"), u.unshift(f, b), u.push(new e.Token("span_close", "span", -1));
  }
});
function Lp(e, t, n = {}) {
  let a = e, r = 0;
  const i = /^---[ \t]*\n/.exec(e);
  if (i) {
    const h = /^---[ \t]*(?:\n|$)/gm;
    h.lastIndex = i[0].length, h.test(e) && (r = (e.slice(0, h.lastIndex).match(/\n/g) || []).length, a = e.slice(h.lastIndex));
  }
  const o = { resolveWikilink: t, editable: n.editable === !0, lineOffset: r }, s = Qe.parse(a, o), c = a.split(`
`), d = [];
  for (let h = 0; h < s.length; ) {
    const u = h, g = s[h++];
    if (g.nesting === 1) {
      let z = 1;
      for (; h < s.length && z > 0; ) z += s[h++].nesting;
    }
    const m = g.map, f = { html: Qe.renderer.render(s.slice(u, h), Qe.options, o) };
    if (m) {
      let z = m[1];
      for (; z > m[0] + 1 && /^[ \t]*$/.test(c[z - 1] ?? ""); ) z--;
      f.start = m[0] + r, f.end = z + r;
    }
    d.push(f);
  }
  return d;
}
const Bp = 300, $p = {
  unreadable: "could not be read",
  not_utf8: "not UTF-8 text",
  changed: "changed on disk"
};
function Tr(e) {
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
function Pp({ api: e, workspaceId: t, path: n, hash: a, onMoved: r, onClose: i }) {
  const o = Z(null), s = Z(null), c = Z(i);
  c.current = i;
  const d = rn(), [h, u] = A(n), [g, m] = A({ state: "idle" }), [f, z] = A(!0), [b, k] = A(!1), [w, _] = A(null), y = h.trim();
  ee(() => {
    var $;
    const C = o.current;
    if (!C) return;
    const O = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    C.open || ($ = C.showModal) == null || $.call(C);
    const j = s.current;
    if (j) {
      j.focus();
      const T = n.lastIndexOf("/") + 1, x = n.toLowerCase().endsWith(".md") ? n.length - 3 : n.length;
      j.setSelectionRange(T, x);
    }
    return () => {
      C.open && C.close(), O != null && O.isConnected && O.focus();
    };
  }, [n]), ee(() => {
    if (_(null), !y || y === n) {
      m({ state: "idle" });
      return;
    }
    const C = new AbortController();
    m({ state: "loading" });
    const O = setTimeout(() => {
      Me(Io(e, t, n, y, { signal: C.signal })).then(
        (j) => {
          C.signal.aborted || m({ state: "ready", data: j });
        },
        (j) => {
          C.signal.aborted || m({ state: "failed", failure: Tr(Se(j)) });
        }
      );
    }, Bp);
    return () => {
      clearTimeout(O), C.abort();
    };
  }, [e, n, y, t]);
  const R = g.state === "failed" && g.failure.code === "unlinkable_path", v = g.state === "ready" ? g.data.links : 0, F = f && !R && v > 0, D = async (C = F) => {
    if (!(!y || y === n || b)) {
      k(!0), _(null);
      try {
        const O = await Me(Lo(e, t, { path: n, newPath: y, expectedHash: a, updateLinks: C }));
        r(O, C);
      } catch (O) {
        _(Tr(Se(O)));
      } finally {
        k(!1);
      }
    }
  }, N = g.state === "failed" && !R ? g.failure : null;
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: o,
      className: "qz-changes-dialog qz-move-dialog",
      "aria-labelledby": d,
      onCancel: (C) => {
        C.preventDefault(), b || c.current();
      },
      children: /* @__PURE__ */ p("form", { className: "qz-stack", onSubmit: (C) => {
        C.preventDefault(), D();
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
              children: /* @__PURE__ */ l(ne, { name: "close" })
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
              onChange: (C) => u(C.target.value),
              required: !0
            }
          )
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              checked: F,
              disabled: b || R || v === 0 || g.state !== "ready",
              onChange: (C) => z(C.target.checked)
            }
          ),
          g.state === "ready" && v > 0 ? `Update ${v} ${v === 1 ? "link" : "links"} in other notes` : "Update links in other notes"
        ] }),
        g.state === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Checking links…" }),
        g.state === "ready" && v === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "No other notes link to this note." }),
        R && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: g.failure.message }),
        g.state === "ready" && g.data.notes.length > 0 && F && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-label": "Notes that will change", children: [
          /* @__PURE__ */ l("strong", { children: "Notes that will change" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: g.data.notes.map((C) => /* @__PURE__ */ l("li", { className: "qz-mono", children: C }, C)) })
        ] }),
        g.state === "ready" && g.data.skipped.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-label": "Notes that can’t be updated", children: [
          /* @__PURE__ */ l("strong", { children: "Can’t update" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: g.data.skipped.map((C) => /* @__PURE__ */ p("li", { children: [
            /* @__PURE__ */ l("span", { className: "qz-mono", children: C.path }),
            /* @__PURE__ */ p("span", { className: "qz-muted", children: [
              " (",
              $p[C.reason] ?? C.reason,
              ")"
            ] })
          ] }, C.path)) })
        ] }),
        /* @__PURE__ */ l(Ee, { failure: N ?? w }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "submit",
              className: "qz-button",
              "data-variant": "primary",
              disabled: b || !y || y === n || !!N || g.state === "loading",
              children: b ? "Moving…" : "Move"
            }
          ),
          (w == null ? void 0 : w.code) === "unlinkable_path" && /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              disabled: b,
              onClick: () => void D(!1),
              children: "Move without updating links"
            }
          ),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: b, onClick: () => c.current(), children: "Cancel" })
        ] })
      ] })
    }
  );
}
const Lt = { lastNote: null, expanded: [], limit: 500, pinned: [] }, Up = { color: "theme", emoji: "" }, jp = {
  appearance: qi,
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
}, Wp = {
  narrow: "Narrow",
  standard: "Standard",
  wide: "Wide",
  full: "Full width"
}, Mr = ["chat", "tasks", "todos", "notes", "settings"];
function Xe(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function Ge(e, t, n) {
  return t.includes(e) ? e : n;
}
function qa(e) {
  return typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : null;
}
function Ss(e) {
  const t = Xe(e);
  return {
    headingColor: zt(t.headingColor),
    headingLines: yi(t.headingLines),
    lineColor: zt(t.lineColor)
  };
}
function Fr(e, t) {
  return Object.fromEntries(Object.entries(Xe(e)).filter(([n]) => /^[1-9]\d*$/.test(n) && qa(Number(n)) !== null).map(([n, a]) => [n, t(Xe(a))]));
}
const Ds = (e) => typeof e == "string" && e.length > 0 && (e.length <= 1024 || Array.from(e).length <= 1024), Ir = (e) => Array.isArray(e) ? [...new Set(e.filter(Ds))] : [], Or = (e) => Ge(e, ["all", "workspace"], "all"), Lr = (e) => Ge(e, ["open", "done", "all"], "open");
function Ts(e) {
  return Array.from(e.replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 8).join("");
}
function Hp(e) {
  return Object.fromEntries(Object.entries(Xe(e)).flatMap(([t, n]) => {
    const { key: a, path: r, context: i } = Xe(n);
    return !/^[0-9a-f]{32}$/.test(t) || typeof a != "string" || typeof r != "string" || typeof i != "string" || i.length > 64 ? [] : a !== "" && !(new RegExp(`^quartizo-w${t}-[0-9a-z]+-[0-9a-z]{6}$`).test(a) && r !== "") ? [] : [[t, { key: a, path: r, context: i }]];
  }));
}
function kn(e) {
  const t = Xe(e), n = Xe(t.boardFields), a = zt(t.accent);
  return {
    appearance: Ss(t.appearance),
    accent: a === "accent" ? "theme" : a,
    highContrast: t.highContrast === !0,
    largerInterfaceText: t.largerInterfaceText === !0,
    motion: Ge(t.motion, ["system", "reduced"], "system"),
    startOn: Ge(t.startOn, ["last", ...Mr], "chat"),
    lastTab: Ge(t.lastTab, Mr, "tasks"),
    workspaceId: qa(t.workspaceId),
    noteView: Ge(t.noteView, ["rendered", "raw"], "rendered"),
    noteWidth: Ge(t.noteWidth, ["narrow", "standard", "wide", "full"], "standard"),
    noteTextSize: Ge(t.noteTextSize, ["small", "medium", "large"], "medium"),
    rawTextSize: Ge(t.rawTextSize, ["small", "medium", "large"], "medium"),
    noteLineHeight: Ge(t.noteLineHeight, ["compact", "normal", "relaxed"], "normal"),
    noteFont: Ge(t.noteFont, ["theme", "mono"], "theme"),
    noteFolders: Fr(t.noteFolders, (r) => ({
      lastNote: Ds(r.lastNote) ? r.lastNote : null,
      expanded: Ir(r.expanded),
      limit: typeof r.limit == "number" && Number.isSafeInteger(r.limit) ? Math.min(5e4, Math.max(Lt.limit, r.limit)) : Lt.limit,
      pinned: Ir(r.pinned)
    })),
    folderAppearance: Fr(t.folderAppearance, (r) => ({
      color: zt(r.color),
      emoji: typeof r.emoji == "string" ? Ts(r.emoji) : ""
    })),
    boardDensity: Ge(t.boardDensity, ["comfortable", "compact"], "comfortable"),
    boardFields: { progress: n.progress !== !1, path: n.path !== !1, badges: n.badges !== !1 },
    hideEmptyLanes: t.hideEmptyLanes === !0,
    laneSort: Object.fromEntries(Object.entries(Xe(t.laneSort)).filter(([r]) => /^\d+:[a-z][a-z0-9_]{0,31}$/.test(r)).map(([r, i]) => [r, Ge(i, ["manual", "title"], "manual")])),
    todoScope: Or(t.todoScope),
    todoState: Lr(t.todoState),
    todoFilters: Array.isArray(t.todoFilters) ? t.todoFilters.flatMap((r) => {
      const i = Xe(r);
      return typeof i.name != "string" || !i.name.trim() ? [] : [{
        name: i.name.trim().slice(0, 40),
        scope: Or(i.scope),
        state: Lr(i.state),
        search: typeof i.search == "string" ? i.search.slice(0, 200) : ""
      }];
    }).slice(0, 20) : [],
    conversations: Hp(t.conversations)
  };
}
function Br(e) {
  const t = Xe(e), n = kn(t);
  return Object.fromEntries(Object.entries(n).filter(([a]) => Object.hasOwn(t, a)));
}
const Ms = "quartizo-preferences-v1";
function pn(e) {
  var t;
  try {
    return ((t = bi()) == null ? void 0 : t.getItem(e)) ?? null;
  } catch {
    return null;
  }
}
function $r(e) {
  try {
    return JSON.parse(pn(e) ?? "null");
  } catch {
    return null;
  }
}
function Un(e) {
  const { startOn: t, ...n } = Xe(e);
  return t === void 0 || t === "last" ? n : { ...n, startOn: t };
}
function Jp() {
  const e = $r(Ms);
  if (e && typeof e == "object") {
    const { chatStartMigrated: o, ...s } = Xe(e), { values: c, pending: d, legacy: h } = o === !0 ? s : { values: Un(s.values), pending: Un(s.pending), legacy: Un(s.legacy) };
    return { values: kn(c), pending: Br(d), legacy: Br(h) };
  }
  const t = {}, n = $r("quartizo-notes-appearance"), a = pn("quartizo-notes-view"), r = pn("quartizo-notes-full-width"), i = qa(Number(pn("quartizo:workspace")));
  return n && (t.appearance = Ss(n)), (a === "raw" || a === "rendered") && (t.noteView = a), (r === "true" || r === "false") && (t.noteWidth = r === "true" ? "full" : "standard"), i !== null && (t.workspaceId = i), { values: { ...jp, ...t }, pending: {}, legacy: t };
}
function Pr(e) {
  try {
    const t = bi();
    return t ? (t.setItem(Ms, JSON.stringify({ ...e, chatStartMigrated: !0 })), !0) : !1;
  } catch {
    return !1;
  }
}
const Kp = new Intl.ListFormat("en", { style: "long", type: "conjunction" }), Zp = {
  edit_in_raw: "Edit this in Raw",
  ticket_identity: "Quartizo manages this ticket field"
};
function Gp(e) {
  const { value: t } = e;
  return t == null ? e.kind === "other" ? "(edit in Raw)" : "" : Array.isArray(t) ? t.map(String).join(", ") : typeof t == "boolean" ? t ? "Yes" : "No" : String(t);
}
function Fs(e, t) {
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
function Xp(e) {
  return e.code === "edit_in_raw" ? { ...e, message: "Edit this in Raw: Quartizo can’t change it in place." } : e.code === "protected_property" ? { ...e, message: `${e.message}.` } : e;
}
function Yp({ api: e, workspaceId: t, path: n, hash: a, locked: r, writeProblem: i, columns: o, onWritten: s, onConflict: c }) {
  const [d, h] = A(null), [u, g] = A(null), [m, f] = A(null), [z, b] = A(!1), [k, w] = A(null), [_, y] = A(!1), R = rn();
  ee(() => {
    let x = !1;
    return Me(Fo(e, t, n)).then((q) => {
      x || (h(q), f(null));
    }, (q) => {
      x || f(Se(q));
    }), () => {
      x = !0;
    };
  }, [e, a, n, t]);
  const v = (d == null ? void 0 : d.properties) ?? [], F = v.filter((x) => x.reason === "ticket_identity").map((x) => x.key), D = u ?? v.length > 0, N = r || !!i || z || (d == null ? void 0 : d.hash) !== a, C = async (x) => {
    if (!d || N) return !1;
    b(!0), f(null);
    try {
      return await Me(x(d.hash)), w(null), s(), !0;
    } catch (q) {
      const I = Se(q);
      return I.code === "conflict" ? c() : f(Xp(I)), !1;
    } finally {
      b(!1);
    }
  }, O = (x, q, I) => C((E) => Aa(e, t, { path: n, expectedHash: E, set: { [x]: q }, ...I ? { kinds: { [x]: I } } : {} })), j = (x) => C((q) => Aa(e, t, { path: n, expectedHash: q, unset: [x] })), $ = (x) => C((q) => li(e, t, { path: n, expectedHash: q, status: x })), T = v.length;
  return /* @__PURE__ */ p("section", { className: "qz-properties", "aria-label": "Properties", children: [
    /* @__PURE__ */ p(
      "button",
      {
        type: "button",
        className: "qz-properties-toggle",
        "aria-expanded": D,
        "aria-controls": R,
        onClick: () => g(!D),
        children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", "data-open": D ? "" : void 0, children: /* @__PURE__ */ l(ne, { name: "down" }) }),
          "Properties",
          T ? /* @__PURE__ */ p("span", { className: "qz-muted", children: [
            " (",
            T,
            ")"
          ] }) : null
        ]
      }
    ),
    D && /* @__PURE__ */ p("div", { id: R, className: "qz-properties-body", children: [
      r && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "Save first to edit properties: they are written straight to the file." }),
      (d == null ? void 0 : d.error) && /* @__PURE__ */ p("p", { className: "qz-notice", role: "note", children: [
        "The frontmatter can’t be read (",
        d.error.message,
        "). Edit it in Raw."
      ] }),
      T > 0 && /* @__PURE__ */ l("table", { className: "qz-properties-table", children: /* @__PURE__ */ l("tbody", { children: v.map((x) => /* @__PURE__ */ p("tr", { children: [
        /* @__PURE__ */ l("th", { scope: "row", className: "qz-mono", children: x.key }),
        /* @__PURE__ */ l("td", { children: x.reason === "ticket_status" ? /* @__PURE__ */ l(nf, { property: x, columns: o, disabled: N, onChange: $ }) : k === x.key && x.editable && !N ? /* @__PURE__ */ l(
          Qp,
          {
            property: x,
            onCancel: () => w(null),
            onCommit: (q, I) => O(x.key, q, I)
          }
        ) : /* @__PURE__ */ l(
          Vp,
          {
            property: x,
            readOnly: N,
            onEdit: () => w(x.key),
            onToggle: (q) => void O(x.key, q)
          }
        ) }),
        /* @__PURE__ */ l("td", { className: "qz-properties-actions", children: x.editable && !N && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": `Remove property ${x.key}`,
            title: "Remove property",
            onClick: () => void j(x.key),
            children: /* @__PURE__ */ l(ne, { name: "close" })
          }
        ) })
      ] }, x.key)) }) }),
      !N && F.length > 0 && /* @__PURE__ */ p("p", { className: "qz-muted qz-note-message", children: [
        "Quartizo manages ",
        Kp.formatToParts(F).map((x, q) => x.type === "element" ? /* @__PURE__ */ l("code", { className: "qz-mono", children: x.value }, q) : /* @__PURE__ */ l("span", { children: x.value }, q)),
        " for this ticket, so ",
        F.length === 1 ? "it is" : "they are",
        " read-only here."
      ] }),
      T === 0 && !(d != null && d.error) && d && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "No properties." }),
      _ && !N ? /* @__PURE__ */ l(
        af,
        {
          existing: v.map((x) => x.key),
          onCancel: () => y(!1),
          onAdd: async (x, q, I) => {
            await O(x, q, I) && y(!1);
          }
        }
      ) : /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: N || !!(d != null && d.error),
          onClick: () => y(!0),
          children: [
            /* @__PURE__ */ l(ne, { name: "plus" }),
            "Add property"
          ]
        }
      ),
      /* @__PURE__ */ l(Ee, { failure: m })
    ] })
  ] });
}
function Vp({ property: e, readOnly: t, onEdit: n, onToggle: a }) {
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
  const r = Gp(e);
  if (!e.editable || t) {
    const i = e.reason ? Zp[e.reason] : void 0, o = i && !t && e.reason !== "ticket_identity";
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
function Qp({ property: e, onCommit: t, onCancel: n }) {
  return e.kind === "list" ? /* @__PURE__ */ l(
    tf,
    {
      label: e.key,
      initial: Array.isArray(e.value) ? e.value : [],
      onCommit: (a) => t(a),
      onCancel: n
    }
  ) : /* @__PURE__ */ l(ef, { property: e, onCommit: t, onCancel: n });
}
function ef({ property: e, onCommit: t, onCancel: n }) {
  const a = e.kind === "number" || e.kind === "date" ? e.kind : "string", [r, i] = A(e.value === null ? "" : String(e.value)), [o, s] = A(!1), c = Z(null), d = Z(!1);
  ee(() => {
    var u, g, m;
    (u = c.current) == null || u.focus(), (m = (g = c.current) == null ? void 0 : g.select) == null || m.call(g);
  }, []);
  const h = async () => {
    if (d.current) return;
    if (r === (e.value === null ? "" : String(e.value))) {
      d.current = !0, n();
      return;
    }
    const u = Fs(a, r);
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
function tf({ label: e, initial: t, onCommit: n, onCancel: a }) {
  const [r, i] = A([...t]), [o, s] = A(""), c = Z(null);
  ee(() => {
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
          onClick: () => i((m) => m.filter((f, z) => z !== g)),
          children: /* @__PURE__ */ l(ne, { name: "close" })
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
function nf({ property: e, columns: t, disabled: n, onChange: a }) {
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
function af({ existing: e, onAdd: t, onCancel: n }) {
  const [a, r] = A(""), [i, o] = A("string"), [s, c] = A(""), [d, h] = A(""), u = Z(null);
  ee(() => {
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
    const f = Fs(i, s);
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
function Ur({ id: e, label: t, options: n, active: a, anchor: r, optionId: i, onPick: o, onHover: s }) {
  const c = Z(null);
  return St(() => {
    var b, k;
    const d = c.current;
    if (!d) return;
    (k = (b = d.querySelector('[aria-selected="true"]')) == null ? void 0 : b.scrollIntoView) == null || k.call(b, { block: "nearest" });
    const h = d.getBoundingClientRect(), u = document.documentElement.clientWidth || window.innerWidth, g = document.documentElement.clientHeight || window.innerHeight, m = Math.max(8, Math.min(r.left, u - h.width - 8)), f = r.bottom + 4, z = f + h.height > g - 8 && r.top - h.height - 4 > 8 ? r.top - h.height - 4 : f;
    d.style.left = `${m}px`, d.style.top = `${z}px`;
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
function jn(e) {
  return kc(e) ? e : void 0;
}
function Ct(e) {
  return `${e.workspaceId}:${e.path}`;
}
function rf(e, t) {
  const [n, a] = A(() => /* @__PURE__ */ new Map()), r = Z(n), i = Z(/* @__PURE__ */ new Map());
  function o(h, u) {
    const g = new Map(r.current);
    g.set(h, u(g.get(h) ?? {})), r.current = g, a(g);
  }
  function s(h, u, g) {
    var m;
    g !== void 0 && (((m = r.current.get(h)) == null ? void 0 : m.draft) ?? null) !== g || o(h, (f) => {
      const z = f.draft ?? f.saved, b = u && z ? { ...u, source: z.source, conflict: z.conflict } : u ?? void 0;
      return { ...f, draft: f.saving ? b : jn(b), didSave: !1, failure: u ? f.failure : void 0 };
    });
  }
  function c(h, u) {
    var g;
    u && ((g = r.current.get(h)) == null ? void 0 : g.saved) === u && o(h, (m) => ({ ...m, saved: void 0 }));
  }
  async function d(h) {
    var z, b;
    const u = Ct(h), g = (z = r.current.get(u)) == null ? void 0 : z.draft;
    if (!g || g.conflict || g.lineEnding === "mixed") return;
    const m = i.current.get(u);
    if (m) {
      m.next = g;
      return;
    }
    const f = { next: g };
    i.current.set(u, f), o(u, (k) => ({ ...k, saving: !0, didSave: !1, failure: void 0 }));
    try {
      let k;
      for (; k = f.next; ) {
        f.next = void 0;
        const w = Di(k);
        if (w === null) continue;
        const _ = await Me(wo(e, h.workspaceId, h.path, w, k.source.hash)), y = Qn({ ..._, content: w }), R = (b = i.current.get(u)) == null ? void 0 : b.next;
        R && (f.next = { ...R, source: y.source }), o(u, (v) => ({
          ...v,
          saved: y,
          draft: jn(v.draft && { ...v.draft, source: y.source }),
          didSave: !0
        })), t();
      }
    } catch (k) {
      const w = Se(k);
      o(u, (_) => w.code === "conflict" && _.draft ? { ..._, draft: { ..._.draft, conflict: !0 } } : { ..._, failure: w });
    } finally {
      i.current.delete(u), o(u, (k) => ({ ...k, saving: !1, draft: jn(k.draft) }));
    }
  }
  return { edits: n, edit: s, loaded: c, save: d };
}
function Ht(e, t, n, a = n.length) {
  return {
    text: e.slice(0, t.start) + n + e.slice(t.end),
    caret: t.start + a
  };
}
const _t = (e) => (t, n) => Ht(t, n, e);
function sf(e, t) {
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
function jr(e) {
  return String(e).padStart(2, "0");
}
function of(e) {
  return `${e.getFullYear()}-${jr(e.getMonth() + 1)}-${jr(e.getDate())}`;
}
const Wr = [
  { id: "h1", label: "Heading 1", keywords: ["h1", "heading", "title"], apply: _t("# ") },
  { id: "h2", label: "Heading 2", keywords: ["h2", "heading", "subtitle"], apply: _t("## ") },
  { id: "h3", label: "Heading 3", keywords: ["h3", "heading"], apply: _t("### ") },
  { id: "todo", label: "TODO", keywords: ["todo", "task", "checkbox", "checklist"], apply: _t("- [ ] ") },
  { id: "bullet", label: "Bullet list", keywords: ["bullet", "list", "ul", "unordered"], apply: _t("- ") },
  { id: "numbered", label: "Numbered list", keywords: ["numbered", "list", "ol", "ordered"], apply: _t("1. ") },
  { id: "quote", label: "Quote", keywords: ["quote", "blockquote", "cite"], apply: _t("> ") },
  { id: "code", label: "Code block", keywords: ["code", "fence", "snippet"], apply: (e, t) => Ht(e, t, "```\n\n```", 4) },
  {
    id: "table",
    label: "Table",
    keywords: ["table", "grid"],
    apply: (e, t) => Ht(e, t, `| Column | Column |
| --- | --- |
|  |  |
|  |  |`, 2)
  },
  { id: "divider", label: "Divider", keywords: ["divider", "rule", "hr", "line", "separator"], apply: sf },
  {
    id: "link",
    label: "Link to note",
    keywords: ["link", "note", "wikilink", "wiki"],
    apply: (e, t) => ({ ...Ht(e, t, "[["), openWikilinkSuggest: !0 })
  },
  {
    id: "date",
    label: "Today's date",
    keywords: ["date", "today", "now"],
    apply: (e, t, n = /* @__PURE__ */ new Date()) => Ht(e, t, of(n))
  }
];
function lf(e) {
  const t = e.trim().toLowerCase();
  if (!t) return [...Wr];
  const n = (a) => {
    const r = [a.label.toLowerCase(), ...a.label.toLowerCase().split(/\s+/), ...a.keywords];
    return r.some((i) => i.startsWith(t)) ? 0 : r.some((i) => i.includes(t)) ? 1 : 2;
  };
  return Wr.map((a, r) => ({ item: a, i: r, t: n(a) })).filter((a) => a.t < 2).sort((a, r) => a.t - r.t || a.i - r.i).map((a) => a.item);
}
function cf(e, t) {
  if (t < 1 || t > e.length) return null;
  const n = e.lastIndexOf(`
`, t - 1) + 1, a = new RegExp("^([ \\t]*)\\/(\\p{L}*)$", "u").exec(e.slice(n, t));
  return a ? { query: a[2], range: { start: n + a[1].length, end: t } } : null;
}
const df = 256;
function uf(e, t) {
  if (t < 2 || t > e.length) return null;
  const n = e.lastIndexOf("[[", t - 2);
  if (n < 0) return null;
  const a = e.slice(n + 2, t);
  return a.length > df || /[\][\r\n]/.test(a) ? null : { query: a, range: { start: n, end: t } };
}
function hf(e, t) {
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
function Is(e) {
  const t = e.replace(/\.md$/i, "");
  return t.slice(t.lastIndexOf("/") + 1);
}
function pf(e, t, n = 20) {
  const a = t.toLowerCase(), r = [];
  return e.forEach((i, o) => {
    let s = -1;
    i.title.toLowerCase().startsWith(a) ? s = 0 : Is(i.path).toLowerCase().startsWith(a) ? s = 1 : i.path.toLowerCase().includes(a) && (s = 2), s >= 0 && r.push({ note: i, tier: s, i: o });
  }), r.sort((i, o) => i.tier - o.tier || i.i - o.i), r.slice(0, n).map((i) => i.note);
}
function ff(e, t, n = 20) {
  const a = e instanceof Map ? [...e.entries()] : Object.entries(e), r = t.toLowerCase(), i = [];
  for (const [o, s] of a) {
    const c = o.toLowerCase(), d = c.startsWith(r) ? 0 : c.includes(r) ? 1 : -1;
    d >= 0 && i.push({ tag: o, count: s, tier: d });
  }
  return i.sort((o, s) => o.tier - s.tier || s.count - o.count || (o.tag < s.tag ? -1 : o.tag > s.tag ? 1 : 0)), i.slice(0, n).map((o) => o.tag);
}
const gf = 256;
function mf(e) {
  return !!e && e.trim() === e && !/[|[\]\r\n]/.test(e) && e.length <= gf;
}
function bf(e, t) {
  const n = e.path.replace(/\.md$/i, ""), a = n.includes("/") ? [n, e.path] : [e.path];
  for (const r of [e.title, Is(e.path), ...a])
    if (mf(r) && t(r) === e.path) return r;
  return a[0];
}
function vf(e, t) {
  const n = uf(e, t);
  if (n) return { kind: "wikilink", ...n };
  const a = cf(e, t);
  if (a) return { kind: "insert", ...a };
  const r = hf(e, t);
  return r ? { kind: "tag", ...r } : null;
}
function zf(e, t) {
  let n = 0;
  for (; n < e.length && n < t.length && e[n] === t[n]; ) n++;
  let a = 0;
  for (; a < e.length - n && a < t.length - n && e[e.length - 1 - a] === t[t.length - 1 - a]; ) a++;
  return { start: n, end: e.length - a, insert: t.slice(n, t.length - a) };
}
function kf(e, t, n) {
  const a = e.startsWith("]]", t.end) ? t.end + 2 : t.end;
  return { start: t.start, end: a, insert: `[[${n}]]` };
}
function qf(e, t) {
  return { start: e.start, end: e.end, insert: `#${t}` };
}
const yf = { wikilink: "Notes to link", tag: "Tags", insert: "Insert" };
function Hr({ notes: e, tagCounts: t, resolve: n, enabled: a }) {
  const i = `${rn()}-suggest`, o = Z(null), [s, c] = A(null), [d, h] = A(0), u = Z(null), g = Z(!1), m = Z(""), f = $e(() => {
    m.current = "", c(null);
  }, []), z = $e((N = o.current) => {
    if (!N || !a || g.current || N.readOnly) {
      c(null);
      return;
    }
    const C = N.selectionStart;
    if (C !== N.selectionEnd || N.ownerDocument.activeElement !== N) {
      c(null);
      return;
    }
    const O = vf(N.value, C);
    if (!O) {
      u.current = null, c(null);
      return;
    }
    const j = u.current;
    if (j && j.kind === O.kind && j.start === O.range.start) {
      c(null);
      return;
    }
    u.current = null;
    const $ = Tc(N, O.range.start), T = `${O.kind}:${O.range.start}:${O.query}`;
    T !== m.current && h(0), m.current = T, c({ ...O, anchor: $ });
  }, [a]), b = je(() => {
    if (!s) return { options: [] };
    if (s.kind === "wikilink") {
      const C = pf(e, s.query);
      return { notes: C, options: C.map((O) => ({ key: O.path, label: O.title || O.path, detail: O.path })) };
    }
    if (s.kind === "tag") {
      const C = ff(t, s.query);
      return { tags: C, options: C.map((O) => ({ key: O, label: `#${O}`, detail: String(t.get(O) ?? "") })) };
    }
    const N = lf(s.query);
    return { inserts: N, options: N.map((C) => ({ key: C.id, label: C.label })) };
  }, [e, s, t]), k = !!s && b.options.length > 0, w = k ? Math.min(d, b.options.length - 1) : -1, _ = $e((N) => {
    var j, $, T;
    const C = o.current;
    if (!C || !s) return;
    const O = C.value;
    if (c(null), s.kind === "wikilink") {
      const x = (j = b.notes) == null ? void 0 : j[N];
      if (!x) return;
      const q = bf(x, (E) => {
        var M;
        return ((M = n(E)) == null ? void 0 : M.path) ?? null;
      }), I = kf(O, s.range, q);
      Tn(C, I.start, I.end, I.insert);
    } else if (s.kind === "tag") {
      const x = ($ = b.tags) == null ? void 0 : $[N];
      if (!x) return;
      const q = qf(s.range, x);
      Tn(C, q.start, q.end, q.insert), u.current = { kind: "tag", start: s.range.start };
    } else {
      const x = (T = b.inserts) == null ? void 0 : T[N];
      if (!x) return;
      const q = x.apply(O, s.range), I = zf(O, q.text);
      Tn(C, I.start, I.end, I.insert, q.caret);
    }
    z(C);
  }, [b, n, s, z]), y = $e((N) => {
    if (N.nativeEvent.isComposing || !k) return !1;
    const C = b.options.length;
    return N.key === "ArrowDown" || N.key === "ArrowUp" ? (N.preventDefault(), h((w + (N.key === "ArrowDown" ? 1 : C - 1)) % C), !0) : (N.key === "Enter" || N.key === "Tab") && !N.shiftKey && !N.metaKey && !N.ctrlKey && !N.altKey ? (N.preventDefault(), _(w), !0) : N.key === "Escape" ? (N.preventDefault(), N.stopPropagation(), s && (u.current = { kind: s.kind, start: s.range.start }), c(null), !0) : !1;
  }, [w, b.options.length, k, _, s]), R = $e((N) => {
    o.current = N;
  }, []), v = $e((N) => z(N.currentTarget), [z]), F = $e((N) => `${i}-${N}`, [i]), D = k && s ? {
    id: i,
    label: yf[s.kind],
    options: b.options,
    active: w,
    anchor: s.anchor,
    optionId: F,
    onPick: _,
    onHover: h
  } : null;
  return {
    ref: R,
    onKeyDown: y,
    popup: D,
    close: f,
    /** Spread on the textarea, after the caller's own handlers are composed with `onKeyDown`. */
    textareaProps: {
      "aria-autocomplete": "list",
      "aria-controls": k ? i : void 0,
      "aria-activedescendant": k ? F(w) : void 0,
      onSelect: v,
      onInput: (N) => {
        N.nativeEvent.isComposing || z(N.currentTarget);
      },
      onScroll: () => {
        s && z();
      },
      onCompositionStart: () => {
        g.current = !0, c(null);
      },
      onCompositionEnd: (N) => {
        g.current = !1, z(N.currentTarget);
      }
    }
  };
}
const wf = 3e3, Jr = typeof navigator < "u" && /Mac|iPhone|iPad/.test(navigator.platform), Wn = [], ra = 25, xf = 5e4;
function Kr(e, t) {
  const n = t.split("/").slice(0, -1), a = n.map((r, i) => `${n.slice(0, i + 1).join("/")}/`);
  return [...e.filter((r) => !a.includes(r)), ...a].slice(-50);
}
function _f(e, t, n) {
  const a = ha(), [r, i] = A(null), [o, s] = A(null), [c, d] = A(null), [h, u] = A(0);
  ee(() => {
    if (!t || !a) return;
    let m = !1, f, z, b;
    const k = async () => {
      try {
        const w = await Me(qn(e));
        if (m) return;
        const _ = w.workspaces.filter((v) => v.workspace.companion), y = JSON.stringify(_);
        b !== y && (i(_), b = y);
        const R = _.find((v) => v.workspace.id === n);
        if (!w.available) throw new Error(w.error ?? "The Markdown index is unavailable.");
        if (R) {
          const v = `${R.workspace.id}:${R.index.indexedAt ?? ""}`;
          if (v !== z) {
            const F = await Me(ko(e, R.workspace.id));
            if (m) return;
            s({ workspaceId: R.workspace.id, notes: F.notes }), z = v;
          }
        } else
          s(null);
        d(null);
      } catch (w) {
        m || d(Se(w));
      } finally {
        m || (f = setTimeout(k, wf));
      }
    };
    return k(), () => {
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
function Cf({ api: e, active: t, workspaceId: n, request: a, preferences: r, onPreferencesChange: i, onSettings: o, onAskChat: s, onUnsavedChange: c, noteViewReset: d = 0 }) {
  var Ie;
  const [h, u] = A(null), [g, m] = A(null);
  ee(() => m(null), [r.noteView, d]);
  const [f, z] = A(""), [b, k] = A(null), [w, _] = A(null), [y, R] = A(null), [v, F] = A(null), D = Z(null), [N, C] = A(!1), [O, j] = A(""), [$, T] = A(null), [x, q] = A(!1), I = Z(!1), { workspaces: E, current: M, notes: W, failure: H, refresh: te, visible: ue } = _f(e, t, n), { edits: fe, edit: we, loaded: Re, save: Ae } = rf(e, te), Pe = [...fe].filter(([, L]) => L.draft || L.saving).map(([L]) => L).join(`
`);
  ee(() => c(new Set(Pe ? Pe.split(`
`) : [])), [c, Pe]);
  const Te = Z(null), U = Z(null), B = Z(null), ge = Z(null), ve = Z(r.noteFolders), se = Z(n), he = Z("standard"), ze = r.noteFolders[String(n)] ?? Lt, { limit: Le } = ze, ie = je(() => new Set(ze.pinned), [ze.pinned]), He = je(() => new Set(ze.expanded), [ze.expanded]), Ce = Hs(f.trim().toLowerCase()), be = je(() => v && W ? W.filter((L) => Ct({ workspaceId: n ?? -1, path: L.path }) !== v) : W, [v, W, n]), Be = je(() => xc(be ?? Wn, Ce, b), [be, Ce, b]), Oe = je(() => _c(W ?? Wn), [W]), Ze = je(() => Cc(Oe), [Oe]), We = !!Ce || !!b, J = je(() => Be.filter((L) => ie.has(L.path)), [Be, ie]), X = je(() => Be.filter((L) => !ie.has(L.path)), [Be, ie]), de = je(() => vc(X.slice(0, Le)), [X, Le]), S = (Ie = M == null ? void 0 : M.index.writeBlocked) == null ? void 0 : Ie.message;
  St(() => {
    ve.current = r.noteFolders, se.current = n, r.noteWidth !== "full" && (he.current = r.noteWidth);
  }, [r.noteFolders, r.noteWidth, n]);
  const Q = $e((L, ae) => {
    const ke = ve.current[L] ?? Lt, Je = ae(ke);
    ve.current = { ...ve.current, [L]: Je }, i({ noteFolders: { [L]: Je } });
  }, [i]), oe = $e((L, ae = !1) => {
    u(ae ? Ct(L) : null), R(null), Q(L.workspaceId, (ke) => ({
      ...ke,
      lastNote: L.path,
      expanded: Kr(ke.expanded, L.path)
    }));
  }, [Q]);
  if (ee(() => {
    v && W && !W.some((L) => Ct({ workspaceId: n ?? -1, path: L.path }) === v) && F(null);
  }, [v, W, n]), ee(() => {
    var L, ae;
    y && !y.undoing && !y.failure && ((ae = ((L = D.current) == null ? void 0 : L.querySelector("button")) ?? D.current) == null || ae.focus());
  }, [y == null ? void 0 : y.path, y == null ? void 0 : y.workspaceId]), ee(() => {
    z(""), k(null), C(!1), j(""), T(null), u(null);
  }, [n]), ee(() => {
    !t || !a || a.workspaceId !== n || a === ge.current || (ge.current = a, oe(a), z(""), C(!1));
  }, [t, a, oe, n]), ee(() => {
    var L;
    N && ((L = U.current) == null || L.focus());
  }, [N]), ee(() => {
    if (!t || !M) return;
    const L = (ae) => {
      var Je, ht, nt, pt;
      if (ae.defaultPrevented || ae.isComposing || ae.altKey) return;
      const ke = ae.target instanceof Element ? ae.target : null;
      if (!(ke && ke !== document.body && !((ht = (Je = Te.current) == null ? void 0 : Je.closest(".qz-app")) != null && ht.contains(ke)))) {
        if (ae.key === "/" && !ae.metaKey && !ae.ctrlKey) {
          if (ke != null && ke.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
          ae.preventDefault(), (nt = B.current) == null || nt.focus();
        }
        !ae.shiftKey && ae.key.toLowerCase() === "n" && (ae.metaKey || ae.ctrlKey) && !x && !S && (ae.preventDefault(), C(!0), T(null), (pt = U.current) == null || pt.focus());
      }
    };
    return document.addEventListener("keydown", L), () => document.removeEventListener("keydown", L);
  }, [t, x, M, S]), !E) return H ? /* @__PURE__ */ l(Ee, { failure: H }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
  if (!M) return /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(Ee, { failure: H }),
    /* @__PURE__ */ l(Gr, {}),
    /* @__PURE__ */ l(yn, { onSettings: o, children: "Connect a folder of Markdown files to browse and edit your notes." })
  ] });
  const pe = M.workspace.id, V = ze.lastNote ? { workspaceId: pe, path: ze.lastNote } : null, le = V ? Ct(V) : "", P = (L) => oe({ workspaceId: pe, path: L }), re = r.folderAppearance[pe], me = re && bt(re.color), Y = ca(M.index), Ne = (L) => Q(pe, (ae) => ({
    ...ae,
    expanded: ae.expanded.includes(L) ? ae.expanded.filter((ke) => ke !== L) : Kr(ae.expanded, L)
  })), qe = (L) => Q(pe, (ae) => ({
    ...ae,
    pinned: ae.pinned.includes(L) ? ae.pinned.filter((ke) => ke !== L) : [...ae.pinned, L].slice(0, ra)
  })), et = () => Q(pe, (L) => ({
    ...L,
    limit: Math.min(xf, L.limit + Lt.limit)
  })), qt = (L, ae, ke) => {
    const Je = { workspaceId: pe, path: ae.path };
    _({ key: Ct(Je), message: Sc(ae, ke) }), Q(pe, (ht) => ({ ...ht, pinned: ht.pinned.map((nt) => nt === L ? ae.path : nt) })), oe(Je), te();
  }, tt = async () => {
    if (!(y != null && y.hash) || y.undoing) return;
    const L = y, ae = y.hash;
    R({ ...L, undoing: !0, failure: void 0 });
    try {
      await Me(da(e, L.workspaceId, L.path, ae, null)), R(null), F(null);
      const ke = { workspaceId: L.workspaceId, path: L.path };
      _({ key: Ct(ke), message: "Note restored." }), se.current === L.workspaceId && oe(ke), te();
    } catch (ke) {
      R({ ...L, undoing: !1, failure: Se(ke) });
    }
  }, Tt = async () => {
    const L = O.trim(), ae = L && (/\.md$/i.test(L) ? `${L.slice(0, -3)}.md` : `${L.replace(/\.+$/, "")}.md`);
    if (!(!ae || I.current || S)) {
      I.current = !0, q(!0), T(null);
      try {
        const ke = await Me(yo(e, pe, ae));
        se.current === pe && (j(""), C(!1), F(null), (ve.current[pe] ?? Lt).lastNote === ze.lastNote && oe({ workspaceId: pe, path: ke.path }, !0)), te();
      } catch (ke) {
        se.current === pe && T(Se(ke));
      } finally {
        I.current = !1, q(!1);
      }
    }
  };
  return /* @__PURE__ */ p("section", { ref: Te, className: "qz-stack qz-notes-view", "aria-label": "Notes", children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ l(Gr, {}),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(zi, { workspace: M.workspace, variant: "quiet", onAsk: () => s(M.workspace, (V == null ? void 0 : V.path) ?? null) }),
        /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": N,
            "aria-keyshortcuts": "Meta+N Control+N",
            title: "New note (Cmd/Ctrl+N)",
            onClick: () => {
              C((L) => !L), T(null);
            },
            disabled: x || !!S,
            children: [
              /* @__PURE__ */ l(ne, { name: "plus" }),
              "New note"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ l(Ee, { failure: H }),
    Y && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: Y }),
    (y == null ? void 0 : y.workspaceId) === pe && /* @__PURE__ */ p("div", { ref: D, className: "qz-notice qz-note-deleted", role: "status", tabIndex: -1, children: [
      /* @__PURE__ */ p("span", { children: [
        "Deleted ",
        /* @__PURE__ */ l("code", { className: "qz-mono", children: y.path }),
        ".",
        !y.hash && " It can’t be brought back from Quartizo."
      ] }),
      y.hash && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: y.undoing, onClick: () => void tt(), children: "Undo" }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss",
          onClick: () => R(null),
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      ),
      /* @__PURE__ */ l(Ee, { failure: y.failure ?? null })
    ] }),
    N && /* @__PURE__ */ p("form", { className: "qz-note-create qz-panel-surface", onSubmit: (L) => {
      L.preventDefault(), Tt();
    }, children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Note path",
        /* @__PURE__ */ l(
          "input",
          {
            ref: U,
            className: "qz-input",
            value: O,
            placeholder: "folder/note-name",
            "aria-describedby": "qz-note-path-hint",
            disabled: x,
            onChange: (L) => j(L.target.value),
            required: !0
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !O.trim() || x || !!S, children: "Create note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: x, onClick: () => C(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l("p", { id: "qz-note-path-hint", className: "qz-muted qz-note-message", children: "Folders are created as needed, and .md is added if you leave it off." }),
      /* @__PURE__ */ l(Ee, { failure: $ })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-notes-layout", "data-note-open": V ? "" : void 0, children: [
      V && /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button qz-notes-back",
          "data-variant": "quiet",
          onClick: () => Q(pe, (L) => ({ ...L, lastNote: null })),
          children: [
            /* @__PURE__ */ l(ne, { name: "back" }),
            "All notes"
          ]
        }
      ),
      /* @__PURE__ */ p("aside", { className: "qz-note-browser qz-panel-surface", "aria-label": "Notes browser", children: [
        /* @__PURE__ */ p("h3", { className: "qz-note-browser-heading", children: [
          me && /* @__PURE__ */ l("span", { className: "qz-folder-dot", "aria-hidden": "true", style: { backgroundColor: me } }),
          /* @__PURE__ */ l("span", { className: "qz-note-browser-icon", "aria-hidden": "true", style: { color: me }, children: (re == null ? void 0 : re.emoji) || /* @__PURE__ */ l(ne, { name: "folder" }) }),
          M.workspace.name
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
              onChange: (L) => z(L.target.value)
            }
          )
        ] }),
        (Ze.length > 0 || b) && /* @__PURE__ */ p("div", { className: "qz-note-tag-filter", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Filter by tag",
            /* @__PURE__ */ p("select", { className: "qz-input", value: b ?? "", onChange: (L) => k(L.target.value || null), children: [
              /* @__PURE__ */ l("option", { value: "", children: "All tags" }),
              b && !Oe.has(b) && /* @__PURE__ */ p("option", { value: b, children: [
                "#",
                b,
                " (0)"
              ] }),
              Ze.map((L) => /* @__PURE__ */ p("option", { value: L, children: [
                "#",
                L,
                " (",
                Oe.get(L),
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
              onClick: () => k(null),
              children: /* @__PURE__ */ l(ne, { name: "close" })
            }
          )
        ] }),
        W === null && !H && /* @__PURE__ */ l("p", { role: "status", className: "qz-muted qz-loading", children: "Loading notes…" }),
        W !== null && Be.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: We ? "No notes match your search." : M.index.state === "scanning" ? "Indexing notes…" : "No notes in this folder yet." }),
        J.length > 0 && /* @__PURE__ */ p("section", { className: "qz-note-pins", "aria-labelledby": "qz-pinned-notes", children: [
          /* @__PURE__ */ l("h4", { id: "qz-pinned-notes", children: "Pinned notes" }),
          /* @__PURE__ */ l("ul", { className: "qz-note-tree", children: J.map((L) => /* @__PURE__ */ l(Os, { note: L, icon: "pin", selected: V == null ? void 0 : V.path, onOpen: P }, L.path)) })
        ] }),
        X.length > 0 && /* @__PURE__ */ l(
          Ls,
          {
            branch: de,
            prefix: "",
            selected: V == null ? void 0 : V.path,
            searching: We,
            expanded: He,
            onOpen: P,
            onToggle: Ne
          },
          We ? "search" : "browse"
        ),
        X.length > Le && /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            onClick: et,
            children: [
              "Show more notes (",
              Math.min(Le, X.length),
              " of ",
              X.length,
              " shown)"
            ]
          }
        )
      ] }),
      V ? /* @__PURE__ */ l(
        Af,
        {
          api: e,
          active: t,
          location: V,
          edits: fe.get(le),
          onDraft: (L, ae) => we(le, L, ae),
          onLoaded: (L) => Re(le, L),
          onSave: () => {
            S || Ae(V);
          },
          writeBlocked: !!S,
          notes: W ?? Wn,
          tagCounts: Oe,
          columns: M.workspace.columns,
          onOpen: P,
          onTag: (L) => k(L),
          onWritten: te,
          initialNotice: (w == null ? void 0 : w.key) === le ? w.message : void 0,
          onMoved: (L, ae) => qt(V.path, L, ae),
          historyOn: M.workspace.keepHistory !== !1,
          onDeleted: (L) => {
            L && (R({ workspaceId: pe, path: V.path, hash: L.hash }), F(le)), u(null), _(null), Q(pe, (ae) => ({ ...ae, lastNote: null, pinned: ae.pinned.filter((ke) => ke !== V.path) })), te();
          },
          loadBacklinks: t && ue,
          indexRevision: M.index.indexedAt,
          view: h === le ? "raw" : g ?? r.noteView,
          focusEditor: h === le,
          width: r.noteWidth,
          pinned: ie.has(V.path),
          pinLimitReached: ze.pinned.length >= ra,
          onPin: () => qe(V.path),
          onViewChange: (L) => {
            u(null), m(L);
          },
          onWidthChange: () => i({ noteWidth: r.noteWidth === "full" ? he.current : "full" })
        },
        le
      ) : /* @__PURE__ */ p("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "note" }) }),
        /* @__PURE__ */ l("h3", { children: "Open a note" }),
        /* @__PURE__ */ l("p", { children: "Choose one from the folder tree or create a new note." })
      ] })
    ] })
  ] });
}
const Zr = 1 << 20;
function Nf(e) {
  return e.length > Zr / 4 && new TextEncoder().encode(e).length > Zr;
}
function Gr() {
  return /* @__PURE__ */ p("div", { children: [
    /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Notes" }),
    /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Browse, search and edit the Markdown notes in a folder." })
  ] });
}
function Os({ note: e, icon: t = "note", selected: n, onOpen: a }) {
  return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p(
    "button",
    {
      type: "button",
      "aria-current": e.path === n ? "true" : void 0,
      title: e.path,
      onClick: () => a(e.path),
      children: [
        /* @__PURE__ */ l(ne, { name: t }),
        e.title
      ]
    }
  ) });
}
function Ls({ branch: e, prefix: t, selected: n, searching: a, expanded: r, onOpen: i, onToggle: o }) {
  return /* @__PURE__ */ p("ul", { className: "qz-note-tree", children: [
    [...e.folders].map(([s, c]) => {
      const d = `${t}${s}/`;
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p("details", { open: a || r.has(d), children: [
        /* @__PURE__ */ p("summary", { title: s, onClick: (h) => {
          a || (h.preventDefault(), o(d));
        }, children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", children: /* @__PURE__ */ l(ne, { name: "down" }) }),
          /* @__PURE__ */ l(ne, { name: "folder" }),
          /* @__PURE__ */ l("span", { className: "qz-note-tree-name", children: s })
        ] }),
        /* @__PURE__ */ l(
          Ls,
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
    e.notes.map((s) => /* @__PURE__ */ l(Os, { note: s, selected: n, onOpen: i }, s.path))
  ] });
}
function Ef(e) {
  for (let t = e.parentElement; t; t = t.parentElement) {
    const { overflowY: n } = getComputedStyle(t);
    if ((n === "auto" || n === "scroll") && t.scrollHeight > t.clientHeight) return t;
  }
  return null;
}
function Rf(e) {
  if (!e) return 0;
  const t = Ef(e), n = t ? t.getBoundingClientRect().top : 0;
  if (e.getBoundingClientRect().top >= n) return 0;
  for (const a of e.querySelectorAll("[data-block-start]"))
    if (a.getBoundingClientRect().bottom > n + 1) return Number(a.dataset.blockStart) || 0;
  return 0;
}
function Af({ api: e, active: t, location: n, edits: a, onDraft: r, onLoaded: i, onSave: o, writeBlocked: s, notes: c, tagCounts: d, columns: h, onOpen: u, onTag: g, onMoved: m, onDeleted: f, historyOn: z, onWritten: b, initialNotice: k, loadBacklinks: w, indexRevision: _, view: y, focusEditor: R, width: v, pinned: F, pinLimitReached: D, onPin: N, onViewChange: C, onWidthChange: O }) {
  const { workspaceId: j, path: $ } = n, { draft: T, saved: x, saving: q } = a ?? {}, [I, E] = A(null), M = y === "rendered", [W, H] = A(k ?? ""), [te, ue] = A(null), [fe, we] = A(!1), [Re, Ae] = A(!1), [Pe, Te] = A(!1), [U, B] = A(null), [ge, ve] = A(null), [se, he] = A(null), [ze, Le] = A(!1), [ie, He] = A(!1), [Ce, be] = A(!1), [Be, Oe] = A(!1), [Ze, We] = A(null), [J, X] = A(null), [de, S] = A(!1), Q = Z(!1), oe = Z(null), pe = Z(null), V = Z(null), le = Z(null), P = Z(null), re = Z(null), me = !!T, Y = T ?? x ?? I, Ne = Y == null ? void 0 : Y.text, qe = fe || Re || s || (Y == null ? void 0 : Y.lineEnding) === "mixed", et = s ? "Quartizo can’t write to this folder right now." : (Y == null ? void 0 : Y.lineEnding) === "mixed" ? "This note has mixed line endings and opens read-only." : fe || Re ? "Loading the note…" : null, qt = se && Ne !== void 0 ? yc(se, Ne) : "", tt = (se == null ? void 0 : se.original) ?? Ne, Tt = !qe && !se, Ie = je(() => Mp(c), [c]), L = je(
    () => M && tt !== void 0 ? Lp(tt, Ie, { editable: !qe }) : [],
    [M, tt, Ie, qe]
  ), ae = Hr({ notes: c, tagCounts: d, resolve: Ie, enabled: !qe }), ke = Hr({ notes: c, tagCounts: d, resolve: Ie, enabled: !qe }), Je = `qz-note-column qz-note-column-${v}`, ht = `Up to ${ra} notes can be pinned per folder. Unpin one first.`;
  St(() => {
    var ye;
    const K = P.current;
    if (!K) return;
    P.current = null;
    const ce = ((ye = V.current) == null ? void 0 : ye.querySelector(K)) ?? V.current;
    ce == null || ce.focus({ preventScroll: !0 });
  }, [L]), St(() => {
    var ce, ye;
    const K = re.current;
    if (!(!K || !Y)) {
      if (K.target === "raw" && !M && le.current)
        re.current = null, Fc(le.current, K.line);
      else if (K.target === "rendered" && M && V.current && L.length) {
        re.current = null;
        const Ye = L[Nc(L, K.line)];
        (Ye == null ? void 0 : Ye.start) !== void 0 && ((ye = (ce = V.current.querySelector(`[data-block-start="${Ye.start}"]`)) == null ? void 0 : ce.scrollIntoView) == null || ye.call(ce, { block: "start" }));
      }
    }
  }, [L, Y, M]), ee(() => {
    const K = t && !Q.current;
    if (Q.current = t, !t || me || q) return;
    if (x && !K && I) {
      E(x), i(x);
      return;
    }
    let ce = !1;
    return we(!0), ue(null), Me(Gn(e, j, $)).then((ye) => {
      ce || (E(Qn(ye)), i(x), (Y == null ? void 0 : Y.source.hash) !== ye.hash && he(null));
    }).catch((ye) => {
      ce || ue(Se(ye));
    }).finally(() => {
      ce || we(!1);
    }), () => {
      ce = !0, we(!1);
    };
  }, [t, e, me, $, q, j]), ee(() => {
    if (!w || _ == null) return;
    let K = !1;
    return Me(qo(e, j, $)).then((ce) => {
      K || (B(ce), ve(null));
    }).catch((ce) => {
      K || (B(null), ve(Se(ce)));
    }), () => {
      K = !0;
    };
  }, [e, _, w, $, j]);
  const nt = async (K = !1, ce = "Note reloaded.") => {
    if (!(fe || q || Re)) {
      if (T && !K) {
        Te(!0);
        return;
      }
      Te(!1), Ae(!0), ue(null), H("");
      try {
        E(Qn(await Me(Gn(e, j, $)))), r(null, T ?? null), i(x), he(null), S(!1), H(ce);
      } catch (ye) {
        ue(Se(ye));
      } finally {
        Ae(!1);
      }
    }
  }, pt = (K) => {
    !Y || qe || K === Y.text || (H(""), r({ ...Y, text: K }));
  }, ya = (K, ce) => {
    if (qe || se || !Y) return;
    const ye = qc(Y.text, K, ce);
    ye && he(ye);
  }, Mt = (K, ce = !0) => {
    se && (K ? pt(se.original) : qe || o(), ce && (P.current = `[data-edit-start="${se.start}"]`), he(null));
  }, wa = (K) => {
    if (K !== y) {
      const ce = M ? Rf(V.current) : le.current ? Mc(le.current) : 0;
      re.current = ce > 0 ? { line: ce, target: K } : null;
    }
    se ? Mt(!1, !1) : qe || o(), K === "rendered" && X(null), C(K);
  }, xa = () => {
    if (!Y) return;
    const K = le.current, ce = K && !M ? K.value.slice(K.selectionStart, K.selectionEnd) : "";
    M && wa("raw"), X((ye) => ({ token: ((ye == null ? void 0 : ye.token) ?? 0) + 1, initial: ye ? ye.initial : ce.includes(`
`) ? "" : ce }));
  }, Bs = (K) => {
    b(), K ? (Le(!1), X(null), f()) : nt(!0, "Version restored.");
  }, $s = async () => {
    if (!Y || Be) return;
    const K = Y.source.hash;
    Oe(!0), We(null);
    try {
      const ce = await Me(Oo(e, j, $, K));
      be(!1), Le(!1), X(null), b(), f({ hash: ce.restorable ? K : null });
    } catch (ce) {
      const ye = Se(ce);
      ye.code === "conflict" ? (be(!1), S(!0)) : We(ye);
    } finally {
      Oe(!1);
    }
  }, Ft = T ? "Save or discard your changes first" : et;
  return /* @__PURE__ */ p("section", { className: "qz-note-editor qz-panel-surface", "aria-label": "Note editor", onKeyDown: (K) => {
    if (!(K.defaultPrevented || K.nativeEvent.isComposing || K.altKey || K.shiftKey) && (K.metaKey || K.ctrlKey) && K.key.toLowerCase() === "f") {
      if (K.target instanceof Element && K.target.closest("dialog,[role=dialog],[role=alertdialog],.qz-note-history")) return;
      K.preventDefault(), xa();
    }
  }, children: [
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-note-toolbar", children: [
      /* @__PURE__ */ p("div", { className: "qz-note-toolbar-file", children: [
        /* @__PURE__ */ l("code", { className: "qz-mono qz-path", title: $, children: $ }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-note-pin-button",
            "data-variant": "quiet",
            "aria-label": "Pin note",
            "aria-pressed": F,
            "aria-disabled": !F && D ? !0 : void 0,
            "aria-describedby": !F && D ? "qz-pin-limit" : void 0,
            title: F ? "Unpin note" : D ? ht : "Pin note",
            onClick: () => {
              (F || !D) && N();
            },
            children: /* @__PURE__ */ l(ne, { name: "pin" })
          }
        ),
        !F && D && /* @__PURE__ */ l("span", { id: "qz-pin-limit", className: "qz-muted qz-note-message", role: "status", children: ht }),
        /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message qz-note-save-status", role: "status", children: q ? "Saving note…" : T ? "Unsaved changes" : W || (a != null && a.didSave ? "Note saved." : "") })
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", role: "group", "aria-label": "Reading options", children: [
        /* @__PURE__ */ l(
          Js,
          {
            segments: [{ key: "rendered", label: "Rendered" }, { key: "raw", label: "Raw" }],
            value: y,
            onChange: (K) => wa(K),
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
            onClick: O,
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
            title: `Find in note (${Jr ? "⌘" : "Ctrl"}+F)`,
            disabled: !Y,
            onClick: xa,
            children: /* @__PURE__ */ l(ne, { name: "search" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            ref: pe,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": ze,
            disabled: !Y,
            onClick: () => Le((K) => !K),
            children: "History"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-disabled": Ft ? !0 : void 0,
            title: Ft ?? "Rename or move this note",
            disabled: !Y,
            onClick: () => {
              Ft || He(!0);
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
            "aria-disabled": Ft ? !0 : void 0,
            title: Ft ?? "Delete this note",
            disabled: !Y,
            onClick: () => {
              Ft || (We(null), be(!0));
            },
            children: "Delete…"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            ref: oe,
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": "Reload from disk",
            title: "Reload from disk",
            disabled: fe || q || Re,
            onMouseDown: (K) => K.preventDefault(),
            onClick: () => void nt(),
            children: /* @__PURE__ */ l(ne, { name: "refresh" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: !T || T.conflict || qe,
            onClick: () => {
              se ? Mt(!1) : o();
            },
            children: "Save note"
          }
        )
      ] })
    ] }),
    Pe && T && /* @__PURE__ */ p(ot, { label: "Replace unsaved draft", onCancel: () => Te(!1), children: [
      /* @__PURE__ */ l("p", { children: "Replace your unsaved draft with the version on disk?" }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void nt(!0), children: "Replace draft" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => Te(!1), children: "Keep draft" })
      ] })
    ] }),
    Ce && Y && /* @__PURE__ */ p(ot, { label: "Delete note", onCancel: () => be(!1), children: [
      /* @__PURE__ */ p("p", { children: [
        "Delete ",
        /* @__PURE__ */ l("code", { className: "qz-mono", children: $ }),
        "? ",
        z ? Nf(Y.text) ? "This note is too large for note history (over 1 MiB), so this can’t be undone." : "You can undo it right after." : "Note history is off for this folder, so this can’t be undone."
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", disabled: Be, onClick: () => void $s(), children: "Delete note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: Be, onClick: () => be(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l(Ee, { failure: Ze })
    ] }),
    ie && Y && /* @__PURE__ */ l(
      Pp,
      {
        api: e,
        workspaceId: j,
        path: $,
        hash: Y.source.hash,
        onClose: () => He(!1),
        onMoved: (K, ce) => {
          He(!1), m(K, ce);
        }
      }
    ),
    /* @__PURE__ */ l(Ee, { failure: te ?? (a == null ? void 0 : a.failure) ?? null }),
    fe && !Y && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading note…" }),
    (T == null ? void 0 : T.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Your draft is still here. Copy or review your changes before reloading from disk." }),
    de && !(T != null && T.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Reload from disk, then try again." }),
    (Y == null ? void 0 : Y.lineEnding) === "mixed" && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: "This note has mixed line endings and opens read-only to preserve them." }),
    /* @__PURE__ */ p("div", { className: "qz-note-split", "data-side": ze && Y ? "" : void 0, children: [
      /* @__PURE__ */ p("div", { className: "qz-note-main", children: [
        Y && M && /* @__PURE__ */ l("div", { className: Je, children: /* @__PURE__ */ l(
          Yp,
          {
            api: e,
            workspaceId: j,
            path: $,
            hash: Y.source.hash,
            locked: me || !!se,
            writeProblem: et,
            columns: h,
            onConflict: () => S(!0),
            onWritten: () => {
              b(), nt(!0, "Properties saved.");
            }
          }
        ) }),
        Y && (M ? /* @__PURE__ */ p(
          "div",
          {
            ref: V,
            className: `qz-notes-rendered qz-note-headings ${Je}`,
            "aria-label": "Markdown preview",
            tabIndex: -1,
            onClick: (K) => {
              if (!(K.target instanceof Element)) return;
              const ce = K.target.closest("button.qz-tag[data-tag]");
              if (ce != null && ce.dataset.tag) {
                g(ce.dataset.tag);
                return;
              }
              const ye = K.target.closest("button.qz-wikilink[data-note-path]"), Ye = ye == null ? void 0 : ye.dataset.notePath;
              Ye && c.some((xe) => xe.path === Ye) && u(Ye);
              const yt = K.target.closest("input.qz-note-task-checkbox[data-note-task-line]");
              if (yt && !qe) {
                let xe = Number(yt.dataset.noteTaskLine);
                se && xe >= se.end && (xe += qt.split(`
`).length - (se.end - se.start));
                const at = zc(Y.text, xe, yt.checked);
                at !== Y.text && (P.current = `input[data-note-task-line="${xe}"]`, he(null), pt(at), o());
              }
            },
            children: [
              !L.length && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No content yet." }),
              L.map(({ html: K, start: ce, end: ye }, Ye) => {
                if (se && ce === se.start)
                  return /* @__PURE__ */ p("div", { className: "qz-note-block-editor", "data-block-start": ce, onBlur: (xe) => {
                    const at = xe.relatedTarget;
                    at === oe.current || Fa(at) || at instanceof Node && xe.currentTarget.contains(at) || (ke.close(), Mt(!1, !1));
                  }, children: [
                    /* @__PURE__ */ l(
                      "textarea",
                      {
                        ref: ke.ref,
                        "aria-label": "Block Markdown",
                        className: "qz-input qz-note-block-text",
                        autoFocus: !0,
                        spellCheck: !1,
                        rows: Math.max(2, (ye ?? ce + 1) - ce),
                        readOnly: qe,
                        value: qt,
                        ...ke.textareaProps,
                        onChange: (xe) => pt(wc(se, xe.target.value)),
                        onKeyDown: (xe) => {
                          ke.onKeyDown(xe) || xe.nativeEvent.isComposing || (xe.key === "Escape" || xe.key === "Enter" && (xe.metaKey || xe.ctrlKey)) && (xe.preventDefault(), xe.stopPropagation(), Mt(xe.key === "Escape"));
                        }
                      }
                    ),
                    ke.popup && /* @__PURE__ */ l(Ur, { ...ke.popup }),
                    /* @__PURE__ */ p("div", { className: "qz-actions", children: [
                      /* @__PURE__ */ p("span", { className: "qz-muted qz-note-message qz-block-hint", children: [
                        "Esc to cancel · ",
                        Jr ? "⌘" : "Ctrl",
                        "+Enter for Done"
                      ] }),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          onMouseDown: (xe) => xe.preventDefault(),
                          onClick: () => Mt(!1),
                          children: "Done"
                        }
                      ),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          "data-variant": "quiet",
                          onMouseDown: (xe) => xe.preventDefault(),
                          onClick: () => Mt(!0),
                          children: "Cancel"
                        }
                      )
                    ] })
                  ] }, Ye);
                const yt = Tt && ce !== void 0 && ye !== void 0;
                return /* @__PURE__ */ p("div", { className: "qz-note-block", "data-block-start": ce, children: [
                  /* @__PURE__ */ l(
                    "div",
                    {
                      className: yt ? "qz-note-block-content" : void 0,
                      onClick: yt ? (xe) => {
                        var at;
                        xe.target instanceof Element && !xe.target.closest("a, button, input, summary") && !((at = window.getSelection()) != null && at.toString()) && ya(ce, ye);
                      } : void 0,
                      dangerouslySetInnerHTML: { __html: K }
                    }
                  ),
                  yt && /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button qz-note-edit-block",
                      "data-edit-start": ce,
                      "aria-label": `Edit block at line ${ce + 1}`,
                      title: "Edit block",
                      onClick: () => ya(ce, ye),
                      children: /* @__PURE__ */ l(ne, { name: "edit" })
                    }
                  )
                ] }, Ye);
              })
            ]
          }
        ) : /* @__PURE__ */ p(Fe, { children: [
          J && /* @__PURE__ */ l("div", { className: Je, children: /* @__PURE__ */ l(
            Lc,
            {
              text: Y.text,
              textarea: le,
              canReplace: !qe,
              initialQuery: J.initial,
              focusToken: J.token,
              onReplace: pt,
              onClose: () => X(null)
            }
          ) }),
          /* @__PURE__ */ p("label", { className: `qz-field qz-note-source ${Je}`, children: [
            "Note Markdown",
            /* @__PURE__ */ l(
              "textarea",
              {
                ref: (K) => {
                  le.current = K, ae.ref(K);
                },
                autoFocus: R,
                className: "qz-input qz-note-text",
                spellCheck: !1,
                value: Y.text,
                readOnly: qe,
                ...ae.textareaProps,
                onChange: (K) => pt(K.target.value),
                onKeyDown: (K) => {
                  ae.onKeyDown(K);
                },
                onBlur: (K) => {
                  ae.close(), !qe && K.relatedTarget !== oe.current && !Fa(K.relatedTarget) && !(K.relatedTarget instanceof Element && K.relatedTarget.closest(".qz-find-bar")) && o();
                }
              }
            )
          ] }),
          ae.popup && /* @__PURE__ */ l(Ur, { ...ae.popup })
        ] })),
        Y && (ge || !!(U != null && U.notes.length)) && /* @__PURE__ */ p("section", { className: "qz-note-backlinks", "aria-label": "Backlinks", children: [
          /* @__PURE__ */ l("h3", { children: "Backlinks" }),
          /* @__PURE__ */ l(Ee, { failure: ge }),
          U && /* @__PURE__ */ l("ul", { children: U.notes.map((K) => /* @__PURE__ */ l("li", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-wikilink", title: K.path, onClick: () => u(K.path), children: K.title }) }, K.path)) }),
          (U == null ? void 0 : U.truncated) && /* @__PURE__ */ p("p", { className: "qz-muted", children: [
            "Only the first ",
            U.notes.length,
            " backlinks are shown."
          ] })
        ] })
      ] }),
      ze && Y && /* @__PURE__ */ l(
        Uc,
        {
          api: e,
          workspaceId: j,
          path: $,
          currentContent: Ai(Y),
          currentHash: Y.source.hash,
          hasDraft: me,
          writeProblem: et,
          onRestored: Bs,
          onConflict: () => S(!0),
          onClose: () => {
            var K;
            Le(!1), (K = pe.current) == null || K.focus();
          }
        }
      )
    ] })
  ] });
}
function Sf(e, t) {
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
function Df(e) {
  const t = !e.companion;
  return {
    checked: e.keepHistory !== !1,
    disabled: t,
    reason: t ? "Note history only applies to folders included in Tasks, Notes, and TODOs." : null
  };
}
const Tf = [
  ["Indigo", "#6757c7"],
  ["Blue", "#19589f"],
  ["Teal", "#147864"],
  ["Rose", "#ad3563"]
];
function Mf(e, t) {
  const n = document.createElement("canvas");
  n.width = n.height = 1;
  const a = n.getContext("2d", { willReadFrequently: !0 });
  if (!a) return null;
  a.fillStyle = t, a.fillRect(0, 0, 1, 1);
  const [r, i, o] = a.getImageData(0, 0, 1, 1).data;
  a.fillStyle = e, a.fillRect(0, 0, 1, 1);
  const [s, c, d] = a.getImageData(0, 0, 1, 1).data, h = Yn(r, i, o), u = Yn(s, c, d);
  return (Math.max(h, u) + 0.05) / (Math.min(h, u) + 0.05);
}
function an({ label: e, value: t, onChange: n, disabled: a, allowAccent: r = !0, checkContrast: i = !1 }) {
  const o = rn(), s = t !== "theme" && t !== "accent", [c, d] = A(s ? t : ""), [h, u] = A(null), g = Z(null);
  ee(() => d(s ? t : ""), [t, s]), ee(() => {
    const z = g.current;
    if (!z || t === "theme" || a) return;
    const b = () => {
      const _ = getComputedStyle(z);
      u(Mf(_.color, _.backgroundColor));
    };
    b();
    const k = new MutationObserver(b);
    for (let _ = z.parentElement; _; _ = _.parentElement)
      k.observe(_, { attributes: !0, attributeFilter: ["class", "style", "data-theme", "data-color-scheme"] });
    const w = matchMedia("(prefers-color-scheme: dark)");
    return w.addEventListener("change", b), () => {
      k.disconnect(), w.removeEventListener("change", b);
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
            onChange: (z) => n(z.currentTarget.value === "custom" ? Sn : zt(z.currentTarget.value)),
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
    s && /* @__PURE__ */ p(Fe, { children: [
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
              placeholder: Sn,
              maxLength: 7,
              spellCheck: !1,
              "aria-invalid": m || void 0,
              "aria-describedby": m ? `${o}-format` : void 0,
              onChange: (z) => {
                const b = z.currentTarget.value;
                d(b);
                const k = b.match(/^#?([0-9a-f]{6})$/i);
                k && n(zt(`#${k[1].toLowerCase()}`));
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
            onChange: (z) => n(zt(z.currentTarget.value))
          }
        )
      ] }),
      m && /* @__PURE__ */ p("p", { id: `${o}-format`, className: "qz-muted", children: [
        "Use six hexadecimal digits, for example ",
        Sn,
        "."
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-color-swatches", role: "group", "aria-label": `${e} swatches`, children: Tf.map(([z, b]) => /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          title: z,
          "aria-label": z,
          "aria-pressed": t === b,
          disabled: a,
          style: { backgroundColor: b },
          onClick: () => n(b)
        },
        b
      )) })
    ] }),
    i && /* @__PURE__ */ l("span", { hidden: !0, ref: g, style: { color: bt(t), backgroundColor: "var(--qz-canvas)" } }),
    f && /* @__PURE__ */ p("p", { id: `${o}-contrast`, className: "qz-notice", role: "status", children: [
      "Low contrast on the current background (",
      h.toFixed(2),
      ":1). Aim for at least 4.5:1."
    ] })
  ] });
}
function Nn() {
  const [e, t] = A(!1), [n, a] = A(null);
  return { busy: e, failure: n, run: async (i) => {
    t(!0), a(null);
    try {
      return await i(), !0;
    } catch (o) {
      return a(Se(o)), !1;
    } finally {
      t(!1);
    }
  } };
}
const Xr = {
  defaults: "Defaults",
  appearance: "Appearance",
  notes: "Notes",
  board: "Board",
  folders: "Folders",
  agents: "Bots & agents"
}, Ff = {
  loading: "Loading preferences…",
  saving: "Saving…",
  saved: "Saved",
  local: "Saved in this browser. Waiting to sync.",
  unavailable: "Preferences couldn’t be saved."
}, If = { chat: "Chat", tasks: "Tasks", todos: "TODOs", notes: "Notes", settings: "Settings" };
function Of({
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
  var $;
  const [d, h] = A(null), [u, g] = A(null), [m, f] = A(null), [z, b] = A(/* @__PURE__ */ new Set()), [k, w] = A(0), [_, y] = A(!1), [R, v] = A(null);
  ee(() => {
    var T, x;
    R === null || !(d != null && d.some((q) => q.id === R)) || ((x = (T = document.querySelector(`.qz-settings-folder[data-workspace-id="${R}"]`)) == null ? void 0 : T.scrollIntoView) == null || x.call(T, { block: "nearest", behavior: "smooth" }), v(null));
  }, [R, d]), ee(() => {
    if (a === "saving" && y(!0), a !== "saved") return;
    const T = setTimeout(() => y(!1), 4e3);
    return () => clearTimeout(T);
  }, [a]);
  const F = r ?? (d === null ? u ? "folders" : null : d.length ? "defaults" : "folders"), D = (d == null ? void 0 : d.filter((T) => T.companion)) ?? [], C = D.find((T) => T.id === o) ?? D[0], O = Z(/* @__PURE__ */ new Set());
  C && F === "board" && O.current.add(C.id);
  const j = () => {
    w((T) => T + 1), c();
  };
  return ee(() => {
    let T = !1;
    return Promise.all([oi(e), qn(e)]).then(([x, q]) => {
      T || (h(x), f(q.writeBlocked ?? null), b(/* @__PURE__ */ new Set([
        ...x.filter((I) => I.missing).map((I) => I.id),
        ...q.workspaces.filter(({ index: I }) => {
          var E;
          return typeof I.error == "object" && ((E = I.error) == null ? void 0 : E.code) === "root_missing";
        }).map(({ workspace: I }) => I.id)
      ])), g(null));
    }).catch((x) => !T && g(Se(x))), () => {
      T = !0;
    };
  }, [e, k]), /* @__PURE__ */ p("div", { className: "qz-settings", children: [
    /* @__PURE__ */ p("header", { className: "qz-settings-header", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Settings" }),
      /* @__PURE__ */ l("span", { className: "qz-muted qz-settings-saved", role: "status", children: a === "saved" && !_ ? "" : Ff[a] })
    ] }),
    /* @__PURE__ */ l("nav", { "aria-label": "Settings sections", className: "qz-settings-nav", children: Object.keys(Xr).map((T) => /* @__PURE__ */ l(
      "button",
      {
        type: "button",
        className: "qz-button",
        "aria-current": F === T ? "true" : void 0,
        onClick: () => i(T),
        children: Xr[T]
      },
      T
    )) }),
    /* @__PURE__ */ l(Ee, { failure: u }),
    /* @__PURE__ */ l(Ee, { failure: m }),
    !F && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading settings…" }),
    F === "defaults" && /* @__PURE__ */ p(Nt, { title: "Defaults", children: [
      /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(
          mt,
          {
            label: "Start on",
            value: t.startOn,
            options: { last: "Last used tab", ...If },
            onChange: (T) => n({ startOn: T })
          }
        ),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Default workspace",
          /* @__PURE__ */ p("select", { className: "qz-input", value: t.workspaceId && D.some((T) => T.id === t.workspaceId) ? String(t.workspaceId) : "", onChange: (T) => s(Number(T.currentTarget.value) || null), children: [
            /* @__PURE__ */ l("option", { value: "", children: "First connected folder" }),
            D.map((T) => {
              var x;
              return /* @__PURE__ */ l("option", { value: T.id, children: [(x = t.folderAppearance[T.id]) == null ? void 0 : x.emoji, T.name].filter(Boolean).join(" ") }, T.id);
            })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Changing the workspace here or in the header remembers that folder for your next visit." })
    ] }),
    F === "appearance" && /* @__PURE__ */ l(Nt, { title: "Appearance", children: /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        an,
        {
          label: "Accent color",
          value: t.accent,
          allowAccent: !1,
          checkContrast: !0,
          onChange: (T) => n({ accent: T })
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
              onChange: (T) => n({ highContrast: T.currentTarget.checked })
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
              onChange: (T) => n({ largerInterfaceText: T.currentTarget.checked })
            }
          ),
          "Larger interface text"
        ] }),
        /* @__PURE__ */ l(
          mt,
          {
            label: "Motion",
            value: t.motion,
            options: { system: "Follow system", reduced: "Reduce motion" },
            onChange: (T) => n({ motion: T })
          }
        )
      ] })
    ] }) }),
    F === "notes" && /* @__PURE__ */ l(Bf, { preferences: t, onPreferencesChange: n }),
    /* @__PURE__ */ p("div", { className: "qz-stack", hidden: F !== "board", children: [
      /* @__PURE__ */ l(Nt, { title: "Board view", children: /* @__PURE__ */ l(Ei, { preferences: t, onPreferencesChange: n, workspace: C }) }),
      /* @__PURE__ */ p(Nt, { title: "Board columns", children: [
        /* @__PURE__ */ l("p", { className: "qz-muted", children: C ? /* @__PURE__ */ p(Fe, { children: [
          "Columns for ",
          /* @__PURE__ */ l("strong", { children: C.name }),
          ". Choose another folder with the Workspace picker. Use Save columns to apply your changes."
        ] }) : "Connect a folder to customize its board columns." }),
        !D.length && /* @__PURE__ */ l("button", { className: "qz-button", type: "button", onClick: () => i("folders"), children: "Manage folders" }),
        D.filter((T) => T === C || O.current.has(T.id)).map((T) => /* @__PURE__ */ l(
          "section",
          {
            "aria-label": T.name,
            className: "qz-settings-board-folder",
            hidden: T !== C,
            children: /* @__PURE__ */ l(
              Pf,
              {
                api: e,
                workspace: T,
                onSaved: (x) => {
                  h((q) => (q == null ? void 0 : q.map((I) => I.id === x.id ? { ...I, ...x } : I)) ?? null), c();
                }
              }
            )
          },
          T.id
        ))
      ] })
    ] }),
    F === "agents" && /* @__PURE__ */ l(Nt, { title: "Bots & agents", children: /* @__PURE__ */ l(Uf, { defaultFolder: (($ = D.find((T) => T.id === t.workspaceId) ?? D[0]) == null ? void 0 : $.name) ?? null }) }),
    F === "folders" && /* @__PURE__ */ p("div", { className: "qz-settings-grid", "data-empty": (d == null ? void 0 : d.length) === 0 || void 0, children: [
      (d == null ? void 0 : d.length) !== 0 && /* @__PURE__ */ p("section", { className: "qz-settings-folders", "aria-labelledby": "qz-settings-folders", children: [
        /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { id: "qz-settings-folders", children: "Connected folders" }) }),
        !d && !u && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading folders…" }),
        d == null ? void 0 : d.map((T) => /* @__PURE__ */ l(
          $f,
          {
            api: e,
            workspace: T,
            writeBlocked: m,
            missing: z.has(T.id),
            onChanged: j,
            preferences: t,
            onPreferencesChange: n
          },
          T.id
        ))
      ] }),
      /* @__PURE__ */ l(Lf, { api: e, onAdded: (T) => {
        i("folders"), D.length || s(T.id), v(T.id), j();
      } }),
      (d == null ? void 0 : d.length) === 0 && /* @__PURE__ */ l(Nt, { title: "Get started", children: /* @__PURE__ */ p("ol", { className: "qz-onboarding", children: [
        /* @__PURE__ */ l("li", { children: "Add a folder that contains or will hold Markdown files." }),
        /* @__PURE__ */ l("li", { children: "Open Notes and create your first note." }),
        /* @__PURE__ */ l("li", { children: "Open Tasks and create a ticket or turn an existing note into one." })
      ] }) })
    ] })
  ] });
}
function Nt({ title: e, children: t }) {
  return /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-settings-panel", "aria-label": e, children: [
    /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: e }) }),
    t
  ] });
}
function mt({ label: e, value: t, options: n, onChange: a }) {
  return /* @__PURE__ */ p("label", { className: "qz-field", children: [
    e,
    /* @__PURE__ */ l("select", { className: "qz-input", value: t, onChange: (r) => a(r.currentTarget.value), children: Object.entries(n).map(([r, i]) => /* @__PURE__ */ l("option", { value: r, children: i }, r)) })
  ] });
}
function Lf({ api: e, onAdded: t }) {
  var w;
  const [n, a] = A(""), [r, i] = A(""), [o, s] = A(null), { busy: c, failure: d, run: h } = Nn(), u = n.trim(), g = u.startsWith("/"), m = (o == null ? void 0 : o.path) === u ? o : null, f = u && !g ? "Enter an absolute folder path starting with /." : (w = m == null ? void 0 : m.failure) == null ? void 0 : w.message;
  ee(() => {
    if (!g) return;
    const _ = new AbortController(), y = setTimeout(() => {
      e.post(`${ut}/workspaces/validate`, { path: u }, { signal: _.signal }).then(() => {
        _.signal.aborted || s({ path: u, failure: null });
      }).catch((R) => {
        if (_.signal.aborted) return;
        const v = Se(R);
        v.code && v.status && v.status < 500 && v.code !== "not_found" && s({ path: u, failure: v });
      });
    }, 300);
    return () => {
      clearTimeout(y), _.abort();
    };
  }, [e, g, u]);
  const [z, b] = A(""), k = () => h(async () => {
    const _ = await co(e, u, r.trim() || void 0);
    a(""), i(""), s(null), b(`Added ${_.name}.`), t(_);
  });
  return /* @__PURE__ */ p(
    "form",
    {
      className: "qz-panel-surface qz-settings-add",
      "aria-labelledby": "qz-settings-add",
      "aria-busy": c,
      onSubmit: (_) => {
        _.preventDefault(), g && !f && !c && k();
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
                onChange: (_) => {
                  a(_.target.value), s(null), b("");
                }
              }
            )
          ] }),
          /* @__PURE__ */ l("p", { className: "qz-muted", id: "qz-folder-path-check", role: "status", children: f || (m ? "Folder is ready to connect." : z) })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          /* @__PURE__ */ p("span", { children: [
            "Name ",
            /* @__PURE__ */ l("span", { className: "qz-muted", children: "(optional)" })
          ] }),
          /* @__PURE__ */ l("input", { className: "qz-input", placeholder: "e.g. Project notes", value: r, disabled: c, onChange: (_) => i(_.target.value) })
        ] }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "submit", disabled: c || !g || !!f, children: "Add folder" }),
        /* @__PURE__ */ l(Ee, { failure: d })
      ]
    }
  );
}
const Yr = { small: "Small", medium: "Medium", large: "Large" };
function Bf({ preferences: e, onPreferencesChange: t }) {
  const { appearance: n } = e, a = (i) => t({ appearance: { ...n, ...i } }), r = n.headingColor === "theme" && n.headingLines === "theme" && n.lineColor === "theme";
  return /* @__PURE__ */ p(Fe, { children: [
    /* @__PURE__ */ l(Nt, { title: "Reading and editing", children: /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        mt,
        {
          label: "Note view",
          value: e.noteView,
          options: { rendered: "Rendered", raw: "Raw" },
          onChange: (i) => t({ noteView: i })
        }
      ),
      /* @__PURE__ */ l(
        mt,
        {
          label: "Reading width",
          value: e.noteWidth,
          options: Wp,
          onChange: (i) => t({ noteWidth: i })
        }
      ),
      /* @__PURE__ */ l(
        mt,
        {
          label: "Reading text size",
          value: e.noteTextSize,
          options: Yr,
          onChange: (i) => t({ noteTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        mt,
        {
          label: "Raw editor text size",
          value: e.rawTextSize,
          options: Yr,
          onChange: (i) => t({ rawTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        mt,
        {
          label: "Line spacing",
          value: e.noteLineHeight,
          options: { compact: "Compact", normal: "Normal", relaxed: "Relaxed" },
          onChange: (i) => t({ noteLineHeight: i })
        }
      ),
      /* @__PURE__ */ l(
        mt,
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
            onClick: () => t({ appearance: qi }),
            children: "Reset defaults"
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(an, { label: "Heading text color", value: n.headingColor, checkContrast: !0, onChange: (i) => a({ headingColor: i }) }),
        /* @__PURE__ */ p("div", { className: "qz-settings-color-mode", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Heading lines",
            /* @__PURE__ */ p("select", { className: "qz-input", value: n.headingLines, onChange: (i) => a({ headingLines: yi(i.currentTarget.value) }), children: [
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
          an,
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
function $f(e) {
  const { api: t, workspace: n, preferences: a, onPreferencesChange: r } = e, i = a.folderAppearance[n.id] ?? Up, o = (k) => {
    r({ folderAppearance: { [n.id]: { ...i, ...k } } });
  }, { busy: s, failure: c, run: d } = Nn(), [h, u] = A(null), [g, m] = A(!1), [f, z] = A(!1), b = Df(n);
  return ee(() => {
    if (!h) return;
    const k = setTimeout(() => u(null), 3e3);
    return () => clearTimeout(k);
  }, [h]), /* @__PURE__ */ p("section", { "aria-label": n.name, className: "qz-panel-surface qz-settings-folder", "data-workspace-id": n.id, children: [
    /* @__PURE__ */ p("div", { className: "qz-settings-folder-identity", children: [
      /* @__PURE__ */ l("span", { className: "qz-settings-folder-icon", "aria-hidden": "true", style: { color: bt(i.color) }, children: i.emoji || /* @__PURE__ */ l(ne, { name: "folder" }) }),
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
            onChange: () => void d(() => po(t, n.id, !n.companion)).then((k) => k && e.onChanged())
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
              b.checked ? z(!0) : d(() => Ra(t, n.id, !0)).then((k) => k && e.onChanged());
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
            onChange: (k) => o({ emoji: Ts(k.currentTarget.value) })
          }
        )
      ] }),
      /* @__PURE__ */ l(an, { label: "Folder color", value: i.color, onChange: (k) => o({ color: k }) })
    ] }),
    /* @__PURE__ */ l(jf, { workspace: n }),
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
              onClick: () => void d(() => la(t, { workspaceId: n.id, manual: !0, rebuild: !0 })).then((k) => k && u("Folder rescan requested.")),
              children: "Rescan folder"
            }
          ) })
        ] }),
        !!n.oldTasks && /* @__PURE__ */ l(Wf, { api: t, workspace: n, writeBlocked: e.writeBlocked, onChanged: e.onChanged })
      ] })
    ] }),
    g && /* @__PURE__ */ p(ot, { label: "Remove folder", className: "qz-notice qz-settings-notice", onCancel: () => m(!1), children: [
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
            onClick: () => void d(() => ho(t, n.id, !!n.oldTasks)).then((k) => k && e.onChanged()),
            disabled: s,
            children: n.oldTasks ? `Remove and delete ${n.oldTasks} task(s)` : "Remove"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => m(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    f && /* @__PURE__ */ p(ot, { label: "Turn off note history", className: "qz-notice qz-settings-notice", onCancel: () => z(!1), children: [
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
            onClick: () => void d(() => Ra(t, n.id, !1)).then((k) => {
              k && (z(!1), e.onChanged());
            }),
            children: "Turn off and delete"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => z(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    h && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: h }),
    /* @__PURE__ */ l(Ee, { failure: c })
  ] });
}
function Pf({ api: e, workspace: t, onSaved: n }) {
  const [a, r] = A(null), [i, o] = A(""), [s, c] = A(null), [d, h] = A(""), { busy: u, failure: g, run: m } = Nn(), f = (a == null ? void 0 : a.columns) ?? t.columns, z = s ?? i.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32), b = f.length < 20 && !!i.trim() && /^[a-z][a-z0-9_]{0,31}$/.test(z) && z !== "repair" && !f.some((v) => v.id === z), k = t.columns.some((v) => !f.some((F) => F.id === v.id)), w = (v) => {
    r({ columns: v, version: (a == null ? void 0 : a.version) ?? t.columnsVersion }), h("");
  }, _ = (v, F) => {
    const D = [...f], [N] = D.splice(v, 1);
    D.splice(v + F, 0, N), w(D);
  }, y = () => m(async () => {
    if (!a) return;
    const v = await uo(e, t.id, f, a.version);
    n(v), r(null), h("Board columns saved.");
  }), R = JSON.stringify(f) !== JSON.stringify(t.columns);
  return /* @__PURE__ */ l(Fe, { children: /* @__PURE__ */ l(Fe, { children: /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l("p", { className: "qz-muted", children: "The first column is the default for new tickets." }),
    /* @__PURE__ */ l("ul", { className: "qz-column-list", children: f.map((v, F) => /* @__PURE__ */ p("li", { className: "qz-column-row", children: [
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
            onChange: (D) => w(f.map((N) => N.id === v.id ? { ...N, label: D.target.value } : N))
          }
        )
      ] }),
      /* @__PURE__ */ l(
        an,
        {
          label: `Color for ${v.id}`,
          value: zt(v.color),
          allowAccent: !1,
          disabled: u,
          onChange: (D) => w(f.map((N) => N.id !== v.id ? N : D === "theme" ? { id: N.id, label: N.label } : { ...N, color: D }))
        }
      ),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${v.id} up`, disabled: u || F === 0, onClick: () => _(F, -1), children: /* @__PURE__ */ l(ne, { name: "up" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${v.id} down`, disabled: u || F === f.length - 1, onClick: () => _(F, 1), children: /* @__PURE__ */ l(ne, { name: "down" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Remove column ${v.id}`, disabled: u || f.length === 1, onClick: () => w(f.filter((D) => D.id !== v.id)), children: "Remove" })
      ] })
    ] }, v.id)) }),
    f.length < 20 && /* @__PURE__ */ p("form", { className: "qz-column-row", onSubmit: (v) => {
      v.preventDefault(), !(u || !b) && (w([...f, { id: z, label: i.trim() }]), o(""), c(null));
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
              value: z,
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
    k && /* @__PURE__ */ l("p", { className: "qz-notice", children: "Tickets in removed columns move to Needs a column. Move those tickets to an active column or restore the old status ID." }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: u || !R || f.some((v) => !v.label.trim()), onClick: () => void y(), children: "Save columns" }),
      R && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: u, onClick: () => {
        r(null), h("");
      }, children: "Discard changes" }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: d })
    ] }),
    /* @__PURE__ */ l(Ee, { failure: g })
  ] }) }) });
}
const Vr = `kirocrew agent create --name notes --display-name "Notes"
kirocrew agent update notes --kiro-agent quartizo-notes`;
function Uf({ defaultFolder: e }) {
  const [t, n] = A(""), a = Z(null), r = async () => {
    var i, o;
    try {
      await navigator.clipboard.writeText(Vr), n("Commands copied.");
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
      e ? /* @__PURE__ */ p(Fe, { children: [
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
    /* @__PURE__ */ l("textarea", { ref: a, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Bot commands", value: Vr, rows: 2, readOnly: !0 }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", onClick: () => void r(), children: [
        /* @__PURE__ */ l(ne, { name: "copy" }),
        "Copy commands"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: t })
    ] })
  ] });
}
function jf({ workspace: e }) {
  const t = Sf(e.path, e.columns), n = Z(null), a = Z(null), [r, i] = A(""), o = async () => {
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
        /* @__PURE__ */ l(ne, { name: "copy" }),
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
function Wf({ api: e, workspace: t, writeBlocked: n, onChanged: a }) {
  const [r, i] = A(null), [o, s] = A(null), [c, d] = A(!1), [h, u] = A(!1), { busy: g, failure: m, run: f } = Nn(), z = async () => {
    const k = await So(e, t.id), w = URL.createObjectURL(new Blob([JSON.stringify(k, null, 2)], { type: "application/json" })), _ = document.createElement("a");
    _.href = w, _.download = `quartizo-old-tasks-${t.id}.json`, _.click(), setTimeout(() => URL.revokeObjectURL(w), 1e3), d(!0);
  }, b = async () => {
    if (!r) return;
    const k = await Ao(e, t.id, r.planHash, h);
    s(k), i(null), a();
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
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: g, onClick: () => void f(z), children: "Export old tasks" }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "button", disabled: g || !t.companion, onClick: () => void f(async () => {
        i(await Ro(e, t.id)), s(null), u(!1);
      }), children: "Preview migration" })
    ] }),
    c && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: "Export downloaded." }),
    r && /* @__PURE__ */ p(ot, { label: "Confirm old task migration", className: "qz-notice qz-settings-notice", onCancel: () => i(null), children: [
      /* @__PURE__ */ p("strong", { children: [
        "Create ",
        r.tasks.filter((k) => !k.migrated).length,
        " ticket note(s)"
      ] }),
      /* @__PURE__ */ l("p", { children: "Quartizo backs up the database tasks before writing each ticket to a new file." }),
      r.warnings.map((k, w) => /* @__PURE__ */ l("p", { children: k }, w)),
      /* @__PURE__ */ l("ul", { className: "qz-settings-migration-files", children: r.tasks.map((k) => /* @__PURE__ */ p("li", { children: [
        k.title,
        " → ",
        /* @__PURE__ */ l("code", { children: k.path }),
        " (",
        k.status,
        ")",
        k.migrated && " · already migrated",
        k.noteRef && /* @__PURE__ */ p("span", { children: [
          " · linked note: ",
          k.noteRef
        ] }),
        k.slotId && /* @__PURE__ */ p("span", { children: [
          " · session: ",
          k.slotId
        ] })
      ] }, k.uid)) }),
      r.tasks.some((k) => k.changed) && !r.complete && /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: h, onChange: (k) => u(k.target.checked), disabled: g }),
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
    /* @__PURE__ */ l(Ee, { failure: m })
  ] });
}
const Hn = `${ut}/preferences`, Jn = 5e3, Hf = 3e4;
function un(e, t) {
  return {
    ...e,
    ...t,
    ...t.noteFolders && { noteFolders: { ...e.noteFolders, ...t.noteFolders } },
    ...t.folderAppearance && { folderAppearance: { ...e.folderAppearance, ...t.folderAppearance } },
    ...t.laneSort && { laneSort: { ...e.laneSort, ...t.laneSort } },
    ...t.conversations && { conversations: { ...e.conversations, ...t.conversations } }
  };
}
function hn(e, t) {
  const n = Object.entries(t).filter(([a, r]) => (e == null ? void 0 : e[a]) !== r);
  return n.length ? Object.fromEntries(n) : void 0;
}
function Qr(e, t) {
  const { noteFolders: n, folderAppearance: a, laneSort: r, conversations: i, ...o } = t, s = Object.fromEntries(Object.entries(o).filter(([g, m]) => e[g] !== m)), c = n && hn(e.noteFolders, n), d = a && hn(e.folderAppearance, a), h = r && hn(e.laneSort, r), u = i && hn(e.conversations, i);
  return c && (s.noteFolders = c), d && (s.folderAppearance = d), h && (s.laneSort = h), u && (s.conversations = u), s;
}
const Jf = /* @__PURE__ */ new Set(["lastTab", "conversations"]);
function Kf(e) {
  const [t, n] = A(Jp), a = Z(t), r = Z(), i = Z(), [o, s] = A("loading"), [c, d] = A(!1), h = $e((g) => (a.current = g, n(g), Pr(g)), []), u = $e((g) => {
    const m = a.current, f = Qr(m.values, g);
    Object.keys(f).length && (h({ ...m, values: un(m.values, f), pending: un(m.pending, f) }), clearTimeout(i.current), i.current = setTimeout(() => {
      var z;
      return (z = r.current) == null ? void 0 : z.call(r);
    }, 120));
  }, [h]);
  return ee(() => {
    let g = !1, m = !1, f = !1, z;
    const b = () => ({ signal: AbortSignal.timeout(Jn) }), k = async () => {
      if (!(g || m)) {
        clearTimeout(z), m = !0;
        try {
          if (!f) {
            const { legacy: w } = a.current, _ = await Me(Object.keys(w).length ? e.patch(Hn, { changes: w, onlyIfMissing: !0 }, b()) : e.get(Hn, b()), Jn);
            if (g) return;
            const { pending: y } = a.current;
            h({ values: un(kn(_.preferences), y), pending: y, legacy: {} }), f = !0;
          }
          for (; Object.keys(a.current.pending).length; ) {
            const w = a.current.pending;
            Object.keys(w).some((R) => !Jf.has(R)) && s("saving");
            const _ = await Me(e.patch(Hn, { changes: w }, b()), Jn);
            if (g) return;
            const y = Qr(w, a.current.pending);
            h({ values: un(kn(_.preferences), y), pending: y, legacy: {} });
          }
          s("saved");
        } catch {
          if (g) return;
          s(Pr(a.current) ? "local" : "unavailable"), z = setTimeout(() => void k(), Hf);
        } finally {
          m = !1, g || d(!0);
        }
      }
    };
    return r.current = () => void k(), k(), () => {
      g = !0, clearTimeout(z), clearTimeout(i.current), r.current = void 0;
    };
  }, [e, h]), { preferences: t.values, status: o, ready: c, update: u };
}
const Zf = '.qz-app{--qz-canvas: var(--bg, Canvas);--qz-surface: var(--card, Canvas);--qz-elevated: var(--bg-elevated, Canvas);--qz-border: var(--border, color-mix(in srgb, CanvasText 18%, Canvas));--qz-text: var(--text-strong, CanvasText);--qz-muted: color-mix(in srgb, var(--muted, CanvasText) 78%, var(--qz-text));--qz-scale: 1;--qz-action-size: 32px;--qz-accent: var(--qz-accent-override, var(--accent, LinkText));--qz-accent-soft: var(--accent-subtle, color-mix(in srgb, var(--qz-accent) 13%, transparent));--qz-link: color-mix(in srgb, var(--qz-accent) 70%, var(--qz-text));--qz-ok: var(--ok, #4e9a6b);--qz-warning: var(--warn, #ad7628);--qz-danger: var(--danger, #c7465d);--qz-info: var(--info, var(--qz-accent));container:qz-app / inline-size;width:100%;max-width:1560px;min-width:0;margin-inline:auto;padding:24px clamp(16px,3%,40px) 36px;color:var(--qz-text)}.qz-app,.qz-app *{box-sizing:border-box}.qz-app [hidden]{display:none!important}.qz-app[data-contrast=high]{--qz-border: var(--qz-text);--qz-muted: var(--qz-text)}.qz-app[data-accent=custom]{--qz-accent-soft: color-mix(in srgb, var(--qz-accent) 13%, transparent)}.qz-app[data-motion=reduced] :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}@media (prefers-reduced-motion: reduce){.qz-app :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}.qz-app :where(h1,h2,h3,p,ul){margin:0}.qz-app :where(button,input,textarea,select){font:inherit}.qz-app :is(button,summary,input,textarea,select,.qz-board):focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-app :is(button,input,textarea,select):disabled{opacity:.55;cursor:default}.qz-app input[type=checkbox]{accent-color:var(--qz-accent)}.qz-icon{width:1rem;height:1rem;flex:none}.qz-header,.qz-brand,.qz-tabs,.qz-view-heading,.qz-toolbar,.qz-actions,.qz-inline-field{display:flex;align-items:center;min-width:0}.qz-header,.qz-view-heading,.qz-toolbar{justify-content:space-between;flex-wrap:wrap;gap:12px 20px}.qz-header{padding:0 0 12px;border-bottom:1px solid var(--qz-border)}.qz-brand{gap:9px}.qz-mark{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid color-mix(in srgb,var(--qz-accent) 34%,var(--qz-border));border-radius:13px;background:linear-gradient(145deg,var(--qz-accent-soft),var(--qz-surface));color:var(--qz-accent)}.qz-mark .qz-icon{width:21px;height:21px}.qz-brand h1{font-size:calc(21px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.035em;line-height:1.1}.qz-workspace-slot{display:grid;flex:0 1 auto;align-items:center;max-width:100%}.qz-workspace-slot>*{grid-area:1 / 1}.qz-workspace{max-width:100%}.qz-workspace-note{justify-self:end;font-size:calc(13px * var(--qz-scale, 1))}.qz-workspace[data-hidden]{visibility:hidden}.qz-workspace .qz-input{width:min(260px,65vw)}.qz-folder-dot{width:12px;height:12px;flex:none;border:1px solid var(--qz-border);border-radius:50%}.qz-return{justify-self:start;margin-block-end:6px}.qz-preference-notice{margin-block-end:12px}.qz-tabs{max-width:100%;gap:3px;padding:4px;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-tabs button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:6px 12px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;cursor:pointer}.qz-tabs button:hover{color:var(--qz-text);background:var(--qz-elevated)}.qz-tabs button[aria-selected=true]{border-color:color-mix(in srgb,var(--qz-accent) 25%,var(--qz-border));background:var(--qz-accent-soft);color:var(--qz-text)}.qz-tabs button[aria-selected=true] .qz-icon{color:var(--qz-accent)}.qz-content{padding-top:24px}.qz-stack{display:grid;gap:14px;min-width:0}.qz-section-title{font-size:calc(27px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.032em;line-height:1.17}.qz-section-description{margin-top:5px;color:var(--qz-muted)}.qz-muted{color:var(--qz-muted);font-weight:400}.qz-mono{font:400 calc(12px * var(--qz-scale, 1))/1.5 var(--mono, ui-monospace, monospace)}.qz-path{display:block;min-width:0;overflow:hidden;color:var(--qz-muted);text-overflow:ellipsis;white-space:nowrap}.qz-note-headings :is(h1,h2,h3,h4,h5,h6){color:var(--qz-note-heading-color, var(--qz-preview-text, var(--qz-text)));line-height:1.25;font-weight:600}.qz-note-headings h1{font-size:1.802em;font-weight:700}.qz-note-headings h2{font-size:1.602em}.qz-note-headings h3{font-size:1.422em}.qz-note-headings h4{font-size:1.278em}.qz-note-headings h5{font-size:1.121em}.qz-note-headings h6{font-size:1em}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h1,h2),.qz-app[data-note-heading-lines=all] .qz-note-headings :is(h1,h2,h3,h4,h5,h6){padding-block-end:.25em;border-block-end:1px solid var(--qz-note-line-color, var(--mdnb-heading-rule-soft, var(--qz-border)))}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h3,h4,h5,h6){padding-inline-start:8px;margin-inline-start:-10px;border-inline-start:2px solid var(--qz-note-line-color, var(--mdnb-heading-rail, var(--qz-border)))}.qz-actions{gap:6px;flex-wrap:wrap}.qz-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;max-width:100%;min-height:36px;padding:5px 11px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-surface);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;text-align:center;cursor:pointer}.qz-button:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-button[data-variant=primary]{border-color:var(--qz-accent);background:var(--qz-accent);color:var(--accent-fg, var(--qz-canvas))}.qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--accent-hover, var(--qz-accent));background:var(--accent-hover, var(--qz-accent))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]{color:var(--qz-accent-foreground, var(--qz-canvas))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--qz-accent);background:color-mix(in srgb,var(--qz-accent) 90%,var(--qz-canvas))}.qz-button[data-variant=quiet]{border-color:transparent;background:transparent;color:var(--qz-muted)}.qz-button[data-variant=quiet]:not(:disabled):hover{color:var(--qz-text)}.qz-icon-button{min-width:36px;padding-inline:8px}.qz-input{min-width:0;max-width:100%;min-height:36px;padding:6px 9px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1))}.qz-input::placeholder{color:var(--qz-muted);opacity:1}.qz-field{display:grid;gap:5px;min-width:0;font-size:calc(13px * var(--qz-scale, 1));font-weight:600}.qz-field .qz-input{width:100%;font-weight:400}.qz-inline-field{gap:8px;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1))}.qz-inline-field .qz-input{max-width:min(36ch,52%);font-weight:600}.qz-check-label{display:flex;align-items:center;gap:8px}.qz-panel-surface{min-width:0;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-notice{padding:11px 13px;border:1px solid color-mix(in srgb,var(--qz-warning) 42%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-warning) 7%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-notice[data-variant=neutral]{border-color:var(--qz-border);background:var(--qz-surface)}.qz-notice.qz-error{border-color:color-mix(in srgb,var(--qz-danger) 53%,var(--qz-border));background:color-mix(in srgb,var(--qz-danger) 9%,var(--qz-surface))}.qz-empty{display:grid;place-items:center;gap:8px;padding:28px 16px;border:1px dashed var(--qz-border);border-radius:12px;color:var(--qz-muted);text-align:center}.qz-empty :is(h2,h3){color:var(--qz-text);font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-empty .qz-button{margin-top:4px}.qz-empty-icon,.qz-note-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.qz-board-meta{gap:2px 12px;padding-block:2px}.qz-board-meta>.qz-actions{margin-inline-start:auto}.qz-result-count{color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-weight:600}.qz-index{display:inline-flex;align-items:baseline;gap:7px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-index:empty{display:none}.qz-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(172px,1fr);gap:10px;min-width:0;padding:2px 2px 10px;overflow-x:auto;overscroll-behavior-inline:contain}.qz-lane{--qz-status: var(--qz-muted);min-width:0;min-height:308px;padding:9px;border:1px solid color-mix(in srgb,var(--qz-status) 20%,var(--qz-border));border-radius:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--qz-status) 7%,var(--qz-surface)),var(--qz-surface) 105px)}.qz-app [data-lane-status=ready]{--qz-status: var(--qz-info)}.qz-app [data-lane-status=in_progress]{--qz-status: var(--qz-accent)}.qz-app [data-lane-status=review]{--qz-status: var(--qz-warning)}.qz-app [data-lane-status=done]{--qz-status: var(--qz-ok)}.qz-app [data-lane-status=repair]{--qz-status: var(--qz-danger)}.qz-lane-heading{display:flex;align-items:center;gap:7px;padding:3px 2px 10px;font-size:calc(13px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-dot{width:8px;height:8px;flex:none;border-radius:50%;background:var(--qz-status, var(--qz-ok))}.qz-dot[data-attention=true]{background:var(--qz-warning)}.qz-count{margin-inline-start:auto;padding:1px 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-lane-empty{padding:11px;border:1px dashed var(--qz-border);border-radius:8px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));text-align:center}.qz-cards,.qz-todo-list{list-style:none;padding:0}.qz-cards{display:grid;gap:8px}.qz-cards li{min-width:0}.qz-cards li[draggable=true]{cursor:grab}.qz-cards li[draggable=true]:active{cursor:grabbing}.qz-ticket{border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-elevated);box-shadow:var(--shadow-sm, none)}.qz-ticket:hover,.qz-ticket:focus-within{border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-content{display:grid;gap:5px;padding:10px 10px 8px}.qz-note-link{display:flex;align-items:start;justify-content:space-between;gap:6px;min-height:28px;padding:4px 0;border:0;background:transparent;color:var(--qz-text);font-size:calc(14px * var(--qz-scale, 1));font-weight:650;line-height:1.4;text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-link .qz-icon{width:13px;height:13px;margin-top:3px;color:var(--qz-muted)}.qz-note-link:hover{text-decoration:underline}.qz-ticket-progress{display:flex;align-items:center;gap:8px;margin-top:3px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-ticket-progress progress{width:min(54px,40%);height:5px;accent-color:var(--qz-ok);border:0;border-radius:6px;overflow:hidden}.qz-ticket-progress progress::-webkit-progress-bar{background:var(--qz-border)}.qz-ticket-progress progress::-webkit-progress-value{border-radius:6px;background:var(--qz-ok)}.qz-badge{padding:2px 5px;border-radius:5px;background:color-mix(in srgb,var(--qz-warning) 17%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-ticket-footer{position:relative;padding:5px;border-top:1px solid var(--qz-border)}.qz-ticket-status{padding-inline-end:calc(var(--qz-action-size) + 7px)}.qz-ticket-status .qz-input{width:100%;min-height:var(--qz-action-size);padding:3px 6px;border-color:var(--qz-border);background:var(--qz-surface);color:var(--qz-text)}.qz-ticket-status .qz-input:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-actions summary{position:absolute;inset-block-start:5px;inset-inline-end:5px;min-height:var(--qz-action-size);min-width:var(--qz-action-size);list-style:none}.qz-ticket-actions summary::-webkit-details-marker{display:none}.qz-ticket-action-list{display:grid;gap:1px;margin-top:5px;padding-top:5px;border-top:1px solid var(--qz-border)}.qz-ticket-action-list .qz-button{justify-content:start;min-height:32px;text-align:start}.qz-ticket-action-list .qz-destructive:not(:disabled),.qz-notice .qz-destructive:not(:disabled),.qz-settings-actions .qz-destructive:not(:disabled){color:var(--qz-danger)}.qz-app [role=alertdialog]:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-lane[data-drop-target]{border-color:var(--qz-accent);box-shadow:0 0 0 2px var(--qz-accent-soft),inset 0 0 0 1px var(--qz-accent)}.qz-cards li[data-drop-before]{box-shadow:0 -3px 0 -1px var(--qz-accent)}.qz-cards li[data-drop-before]{position:relative}.qz-cards li[data-drop-before]:before{content:"";position:absolute;inset-inline:0;inset-block-start:-6px;height:3px;border-radius:2px;background:var(--qz-accent)}.qz-ticket-form{display:grid;gap:12px;max-width:630px;padding:16px}.qz-ticket-form h3{font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-note-preview{max-height:180px;margin:0;padding:10px;overflow:auto;background:var(--qz-canvas);white-space:pre-wrap;overflow-wrap:anywhere}.qz-todos{width:100%;max-width:1100px}.qz-todo-filters{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.qz-todo-filters .qz-field{flex:1 1 135px}.qz-todo-filters .qz-field:first-child{flex:3 1 245px}.qz-search{position:relative;display:block}.qz-search .qz-icon{position:absolute;inset-block-start:10px;inset-inline-start:9px;color:var(--qz-muted);pointer-events:none}.qz-search .qz-input{padding-inline-start:32px}.qz-todo-header{display:flex;align-items:center;gap:10px;min-width:0;padding:12px 14px}.qz-todo-identity{flex:1;min-width:0}.qz-todo-identity h3{display:flex;align-items:center;flex-wrap:wrap;gap:5px 9px;font-size:calc(15px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-todo-meta{display:flex;align-items:baseline;gap:6px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-meta>span:first-child{min-width:0;overflow-wrap:anywhere}.qz-status-pill{--qz-status: var(--qz-muted);display:inline-flex;align-items:center;gap:5px;padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--qz-status) 13%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));font-weight:500}.qz-status-pill .qz-dot{width:6px;height:6px}.qz-todo-row{display:flex;align-items:center;border-top:1px solid var(--qz-border)}.qz-todo-row:hover,.qz-todo-row:focus-within{background:var(--qz-elevated)}.qz-todo-row:last-child{border-radius:0 0 12px 12px}.qz-todo-check{display:flex;align-items:baseline;gap:10px;flex:1;min-width:0;padding:10px 14px;overflow-wrap:anywhere;cursor:pointer}.qz-todo-check input{flex:none;align-self:start;width:16px;height:16px;margin:2px 0 0}.qz-todo-check:has(input:disabled){cursor:default}.qz-todo-row[data-checked=true] .qz-todo-check span{color:var(--qz-muted);text-decoration:line-through}.qz-todo-row>.qz-button{margin-inline-end:6px}@container qz-app (max-width: 650px){.qz-board{grid-auto-columns:clamp(170px,65cqi,244px)}}@container qz-app (max-width: 520px){.qz-header{gap:14px;padding-bottom:14px}.qz-tabs{width:100%;order:1}.qz-tabs button{flex:1;gap:5px;padding-inline:5px}.qz-content{padding-top:18px}.qz-section-title{font-size:calc(24px * var(--qz-scale, 1))}.qz-inline-field{width:100%}.qz-inline-field .qz-input{flex:1;max-width:none}.qz-board-meta>.qz-actions{margin-inline-start:0}.qz-todo-filters .qz-field:first-child{flex-basis:100%}.qz-todo-header{padding-inline:10px}.qz-todo-header .qz-note-icon{display:none}}@media (pointer: coarse){.qz-app{--qz-action-size: 44px}.qz-app :is(.qz-button,.qz-tabs button,.qz-input,.qz-ticket-status .qz-input,.qz-ticket-actions summary,.qz-note-tree :is(summary,button),.qz-todo-check,.qz-settings-check,.qz-note-link){min-height:44px}.qz-app :is(.qz-icon-button,.qz-color-swatches button){min-width:44px}.qz-color-swatches button{min-height:44px}.qz-todo-check input{width:22px;height:22px}.qz-note-link{align-items:center}}@media (hover: none){.qz-note-block .qz-note-edit-block{opacity:1}}@container qz-app (max-width: 440px){.qz-tabs .qz-icon{display:none}}@container qz-app (max-width: 360px){.qz-tabs button{padding-inline:2px}.qz-workspace .qz-input{max-width:min(140px,40vw)}}.qz-app[data-interface-text=large]{--qz-scale: 1.2}.qz-loading{padding:8px 2px}.qz-board-hint{font-size:calc(12px * var(--qz-scale, 1))}.qz-menu{position:relative}.qz-menu-list{position:absolute;inset-block-start:calc(100% + 4px);inset-inline-end:0;z-index:5;display:grid;gap:2px;min-width:200px;padding:4px;background:var(--qz-elevated);box-shadow:var(--shadow-md, 0 6px 20px rgb(0 0 0 / .18))}.qz-menu-list .qz-button{justify-content:start;width:100%;text-align:start}.qz-board-wrap{position:relative;min-width:0}.qz-board-wrap:before,.qz-board-wrap:after{content:"";position:absolute;inset-block:0;z-index:1;width:28px;opacity:0;pointer-events:none;transition:opacity .15s}.qz-board-wrap:before{inset-inline-start:0;background:linear-gradient(to right,var(--qz-canvas),transparent)}.qz-board-wrap:after{inset-inline-end:0;background:linear-gradient(to left,var(--qz-canvas),transparent)}.qz-board-wrap[data-more-start]:before,.qz-board-wrap[data-more-end]:after{opacity:.9}', Gf = ".qz-chat{width:100%;max-width:1100px}.qz-chat-heading{position:relative}.qz-notice.qz-chat-confirm{position:absolute;z-index:20;inset-block-start:calc(100% + 6px);inset-inline-end:0;width:min(440px,100%);background:var(--qz-elevated, var(--qz-surface));box-shadow:0 8px 24px #00000038}.qz-chat-workspace{min-width:0;overflow-wrap:anywhere}.qz-chat-embed{height:max(380px,calc(100dvh - 264px));overflow:hidden}.qz-chat-embed [data-role=user] .message-bubble.user-bubble{max-width:min(78%,680px);border:1px solid color-mix(in srgb,var(--qz-accent) 38%,var(--qz-border));border-end-end-radius:4px;background:color-mix(in srgb,var(--qz-accent) 16%,var(--qz-surface));color:var(--qz-text)}.qz-chat-embed [data-role=assistant] .message-bubble:not(.user-bubble){padding-inline-start:12px;border-inline-start:3px solid color-mix(in srgb,var(--qz-muted) 45%,transparent)}@media (forced-colors: active){.qz-chat-embed [data-role=user] .message-bubble.user-bubble{border-color:Highlight}.qz-chat-embed [data-role=assistant] .message-bubble:not(.user-bubble){border-inline-start-color:CanvasText}.qz-approval-trigger[aria-expanded=true]{outline:1px solid Highlight;outline-offset:-1px}.qz-approval-list{border:1px solid CanvasText}.qz-approval-option:disabled{color:GrayText;opacity:1}.qz-approval-option[aria-checked=true]{color:Highlight}}.qz-approval{position:relative;display:inline-flex;flex:none}.qz-approval-trigger{display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px;border:0;border-radius:8px;background:transparent;color:var(--qz-muted);font:inherit;font-size:12px;white-space:nowrap;cursor:pointer}.qz-approval-trigger:hover,.qz-approval-trigger[aria-expanded=true]{background:var(--qz-accent-soft);color:var(--qz-text)}.qz-approval-trigger:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px}.qz-approval-trigger .qz-icon{width:13px;height:13px}.qz-approval-list{position:fixed;z-index:30;display:grid;gap:2px;width:min(280px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow-y:auto;padding:4px;background:var(--qz-elevated, var(--qz-surface));box-shadow:0 8px 24px #00000038}.qz-approval-choices{display:grid;gap:2px}.qz-approval-option{display:flex;align-items:flex-start;gap:8px;width:100%;padding:6px 8px;border:0;border-radius:6px;background:transparent;color:var(--qz-text);font:inherit;font-size:13px;text-align:start;cursor:pointer}.qz-approval-option:hover:not(:disabled),.qz-approval-option:focus-visible{background:var(--qz-accent-soft)}.qz-approval-option:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px}.qz-approval-option:disabled{cursor:default;opacity:.55}.qz-approval-option[aria-checked=true]{color:var(--qz-link)}.qz-approval-option .qz-icon{flex:none;width:13px;height:13px;margin-block-start:3px}.qz-approval-text{display:grid;flex:1;min-width:0}.qz-approval-text strong{font-weight:600}.qz-approval-text small{color:var(--qz-muted);font-size:11px;line-height:1.35}.qz-approval-error,.qz-approval-note{margin:0;padding:4px 8px;font-size:11px}.qz-approval-error{color:var(--qz-danger)}.qz-approval-note{color:var(--qz-muted)}.qz-approval [data-mode=reads]{color:var(--qz-accent)}.qz-approval [data-mode=trust]{color:var(--qz-ok)}.qz-approval [data-mode=yolo]{color:var(--qz-danger)}.qz-chat-start{display:grid;gap:12px;min-width:0}.qz-chat-suggestions{justify-content:center}.qz-chat-above{display:grid;gap:8px;min-width:0;max-height:40dvh;overflow-y:auto}.qz-chat-above:empty{display:none}.qz-chat-embed .qz-chat-above{padding:8px 12px}.qz-chat-embed .qz-chat-above:empty{padding:0}.qz-chat-message{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-chat-failed{max-height:120px;margin:0;padding-inline-start:10px;border-inline-start:3px solid var(--qz-border);overflow-y:auto;white-space:pre-wrap}.qz-chat-chip{display:flex;align-items:center;justify-self:start;gap:7px;max-width:100%;padding-inline-start:10px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-accent-soft)}.qz-chat-chip .qz-icon-button{flex:none}.qz-chat-note{gap:6px}.qz-chat-composer{display:grid;gap:8px;padding:10px}.qz-chat-composer textarea{width:100%;min-height:76px;resize:vertical}.qz-chat-composer .qz-actions{justify-content:flex-end}.qz-link-button{padding:0;border:0;background:none;color:var(--qz-link, var(--qz-accent));font:inherit;text-decoration:underline;cursor:pointer}.qz-link-button:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-changes-dialog{margin:auto;width:min(960px,calc(100vw - 32px));max-height:calc(100dvh - 48px);padding:16px;border:1px solid var(--qz-border);border-radius:10px;background:var(--qz-elevated, var(--qz-surface));color:var(--qz-text);overflow-y:auto}.qz-changes-dialog::backdrop{background:#00000059}.qz-changes-dialog h2,.qz-changes-dialog h3{margin:0}.qz-changes-heading,.qz-changes-group{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-change-list{display:grid;gap:6px;margin:0;padding:0;list-style:none}.qz-change{display:grid;gap:6px;min-width:0;padding:8px;border:1px solid var(--qz-border);border-radius:8px}.qz-change-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}.qz-change-path{min-width:0;overflow-wrap:anywhere}.qz-change-counts{color:var(--qz-muted)}.qz-change-lint{color:var(--qz-warning)}.qz-change-actions{display:flex;gap:6px;margin-inline-start:auto}.qz-change-summary,.qz-change-outcome{margin:0}.qz-change-outcome[data-status=restored]{color:var(--qz-ok)}.qz-change-outcome[data-status=conflict],.qz-change-outcome[data-status=failed]{color:var(--qz-danger)}.qz-change-findings{margin:0;padding-inline-start:20px}.qz-change-findings [data-severity=error]{color:var(--qz-danger)}.qz-diff{overflow:auto;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-surface)}.qz-diff-row{display:flex;box-sizing:border-box;min-width:max-content;line-height:18px;white-space:pre}.qz-diff-row[data-kind=add]{background:color-mix(in srgb,var(--qz-ok) 16%,transparent)}.qz-diff-row[data-kind=del]{background:color-mix(in srgb,var(--qz-danger) 16%,transparent)}.qz-diff-row[data-kind=hunk]{color:var(--qz-muted);background:var(--qz-accent-soft)}.qz-diff-num{flex:none;width:4.5ch;padding-inline-end:1ch;color:var(--qz-muted);text-align:end;-webkit-user-select:none;user-select:none}.qz-diff-sign{flex:none;width:2ch;-webkit-user-select:none;user-select:none}.qz-diff-text{padding-inline-end:8px}.qz-diff-notes{margin:0;padding-inline-start:20px}.qz-diff-both{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px}", Xf = '.qz-board-view-panel{padding:14px}.qz-board-view-settings{display:flex;flex-wrap:wrap;align-items:start;gap:16px 24px;font-size:calc(13px * var(--qz-scale, 1))}.qz-board-view-settings>.qz-check-label{align-self:center}.qz-board-setting-group{display:grid;gap:8px;min-inline-size:0;margin:0;padding:0;border:0}.qz-board-setting-group legend{margin-bottom:6px;padding:0;font-weight:600}.qz-board-order-group{flex-basis:100%}.qz-board-order-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:8px 12px}.qz-board[data-density=compact]{gap:6px}.qz-board[data-density=compact] .qz-lane{padding:6px}.qz-board[data-density=compact] .qz-lane-heading{padding-block-end:6px}.qz-board[data-density=compact] .qz-cards{gap:4px}.qz-board[data-density=compact] .qz-ticket-content{gap:2px;padding:6px}.qz-board[data-density=compact] .qz-ticket-footer{padding-block:2px}.qz-board[data-density=compact] .qz-ticket-actions summary{inset-block-start:2px}.qz-lane-help{margin:0 2px 8px;font-size:calc(12px * var(--qz-scale, 1))}.qz-folder-label{display:inline-flex;align-items:center;gap:4px;overflow-wrap:anywhere}.qz-folder-label-dot{flex:none;width:.55em;height:.55em;border-radius:50%;background:var(--qz-folder-label-color)}.qz-ticket-badges{flex-wrap:wrap}.qz-ticket-badges .qz-folder-label{padding:2px 5px;border:1px solid var(--qz-border);border-radius:5px;font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-saved-filters{flex-basis:100%}.qz-todo-saved-filters summary{display:inline-flex;width:fit-content;list-style:none}.qz-todo-saved-filters summary::-webkit-details-marker{display:none}.qz-todo-saved-filters summary:after{content:"▾";color:var(--qz-muted)}.qz-todo-saved-filters[open] summary:after{content:"▴"}.qz-todo-saved-controls{display:grid;gap:8px;padding-block-start:10px}.qz-todo-saved-row{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-todo-filters .qz-todo-saved-row .qz-field{flex:0 1 240px}.qz-todo-saved-row>p{flex-basis:100%;font-size:calc(13px * var(--qz-scale, 1))}.qz-header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}.qz-header>.qz-workspace{justify-self:end}@container qz-app (max-width: 860px){.qz-header{display:flex}}.qz-success{display:flex;align-items:center;gap:7px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--qz-ok) 45%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-ok) 9%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1))}.qz-success .qz-icon{color:var(--qz-ok)}.qz-notice-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}.qz-form-hint,.qz-field-hint{font-size:calc(12px * var(--qz-scale, 1));font-weight:400}.qz-todo-heading{color:var(--qz-muted);font-size:.9em}@media (pointer: coarse){.qz-board-hint{display:none}}@media (max-width: 640px){.qz-tasks-view .qz-section-description,.qz-narrow-hide{display:none}.qz-board-meta{margin-block:-4px}}', Yf = ".qz-notes-layout{display:grid;grid-template-columns:minmax(190px,1fr) minmax(0,3fr);gap:14px;align-items:start}.qz-note-browser,.qz-note-editor,.qz-note-create{display:grid;gap:12px;padding:14px}.qz-note-browser{max-height:72vh;overflow:auto}.qz-note-browser-heading{display:flex;align-items:center;gap:8px;min-width:0;font-size:calc(15px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-note-browser-icon{display:inline-flex;flex:none;color:var(--qz-accent)}.qz-note-pins{display:grid;gap:5px}.qz-note-pins h4{margin:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-note-create{grid-template-columns:minmax(0,1fr) auto;align-items:end}.qz-note-create .qz-error,.qz-note-create>p{grid-column:1 / -1;margin:0}.qz-note-tree{display:grid;gap:3px;padding:0;list-style:none}.qz-note-tree .qz-note-tree{margin-inline-start:10px}.qz-note-tree :is(summary,button){width:100%;min-height:32px;padding:5px 7px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-tree :is(summary,button){display:flex;align-items:center;gap:7px}.qz-note-tree summary{list-style:none}.qz-note-tree summary::-webkit-details-marker{display:none}.qz-note-tree-arrow{display:flex;flex:none;transform:rotate(-90deg)}.qz-note-tree details[open]>summary>.qz-note-tree-arrow{transform:none}.qz-note-tree-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-tree :is(summary,button):hover{background:var(--qz-elevated)}.qz-note-tree button[aria-current=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-note-toolbar{gap:8px}.qz-note-toolbar-file{display:flex;flex:1 1 18ch;align-items:center;gap:6px;min-width:0}.qz-note-toolbar-file .qz-path{min-width:0}.qz-note-toolbar .qz-note-pin-button{flex:none;padding-inline:8px}.qz-note-pin-button[aria-pressed=true]{color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-note-column{width:100%;max-width:800px;margin-inline:auto;padding-inline:20px}.qz-note-column-narrow{max-width:620px}.qz-note-column-wide{max-width:1000px}.qz-note-column-full{max-width:none}.qz-note-text,.qz-note-block-text{resize:vertical;font:400 var(--qz-note-raw-size, 16px)/var(--qz-note-line-height, 1.55) var(--mono, ui-monospace, monospace)}.qz-app:has(.qz-notes-tab:not([hidden]) .qz-note-source),.qz-content:has(>.qz-notes-tab:not([hidden]) .qz-note-source),.qz-notes-tab:has(.qz-note-source),.qz-notes-view:has(.qz-note-source),.qz-note-editor:has(.qz-note-source),.qz-note-source{display:flex;flex:1;flex-direction:column}.qz-notes-layout:has(.qz-note-source){flex:1}.qz-note-split:has(.qz-note-source){flex:1}.qz-note-main:has(.qz-note-source){display:flex;flex-direction:column;gap:12px}.qz-note-editor:has(.qz-note-source){align-self:stretch}.qz-note-text{flex:1 0 auto;min-height:360px}.qz-app .qz-note-source textarea.qz-note-text{min-height:360px}.qz-note-message{font-size:calc(12px * var(--qz-scale, 1))}.qz-note-message:empty{display:none}.qz-note-save-status{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-pin-button[aria-disabled=true]{opacity:.55;cursor:default}.qz-notes-rendered{min-width:0;min-height:360px;padding-block:14px 32px;font:400 var(--qz-note-text-size, 16px)/var(--qz-note-line-height, 1.55) var(--qz-note-font, var(--font-body, sans-serif));overflow-wrap:anywhere}.qz-notes-rendered :is(p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6){margin:0 0 .9em}.qz-notes-rendered :is(ul,ol){padding-inline-start:1.5em}.qz-notes-rendered :is(code,pre){font-family:var(--mono, ui-monospace, monospace);font-size:.9em}.qz-notes-rendered pre code{font-size:inherit}.qz-notes-rendered pre{overflow-x:auto;padding:10px;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-elevated)}.qz-notes-rendered blockquote{padding:6px 12px;border-inline-start:3px solid var(--qz-border)}.qz-notes-rendered blockquote>:last-child{margin-block-end:0}.qz-notes-rendered :not(pre)>code{padding:.1em .3em;border-radius:4px;background:var(--qz-elevated)}.qz-notes-rendered :is(.hljs-keyword,.hljs-selector-tag,.hljs-meta){color:color-mix(in srgb,var(--qz-accent) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-string,.hljs-regexp){color:color-mix(in srgb,var(--qz-ok) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-number,.hljs-literal,.hljs-variable){color:color-mix(in srgb,var(--qz-warning) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-title,.hljs-attr,.hljs-built_in,.hljs-attribute){color:color-mix(in srgb,var(--qz-info) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-comment,.hljs-quote){color:var(--qz-muted);font-style:italic}.qz-notes-rendered table{display:block;border-collapse:collapse;overflow-x:auto}.qz-notes-rendered :is(th,td){padding:5px 8px;border:1px solid var(--qz-border)}.qz-notes-rendered a{color:var(--qz-link)}.qz-note-task{list-style:none}.qz-note-task-checkbox{accent-color:var(--qz-accent);margin-inline:0 .25em}.qz-note-task-completed>.qz-note-task-text,.qz-note-task-completed>p>.qz-note-task-text{color:var(--qz-muted);text-decoration:line-through}.qz-note-block{position:relative;display:flow-root}.qz-note-block-content{cursor:text}.qz-note-block .qz-note-edit-block{position:absolute;inset-block-start:0;inset-inline-end:-20px;min-height:24px;width:24px;padding:2px;color:var(--qz-muted);opacity:0}.qz-note-block:hover .qz-note-edit-block,.qz-note-edit-block:focus-visible{opacity:1}.qz-note-block-editor{display:grid;gap:6px;margin-block-end:.9em}.qz-note-block-editor .qz-actions{justify-content:end}.qz-block-hint{margin-inline-end:auto}.qz-wikilink{max-width:100%;padding:0;border:0;background:transparent;color:var(--qz-link);font:inherit;text-align:start;text-decoration:underline;overflow-wrap:anywhere;cursor:pointer}.qz-note-backlinks{border-top:1px solid var(--qz-border);padding-top:12px}.qz-note-backlinks h3{margin:0 0 6px;font-size:calc(14px * var(--qz-scale, 1))}.qz-note-backlinks ul{display:grid;gap:4px;margin:0;padding-inline-start:1.25em}.qz-note-image{color:var(--qz-muted)}.qz-note-deleted{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.qz-note-deleted>span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.qz-note-deleted .qz-error{flex-basis:100%}.qz-notes-back{display:none;justify-self:start}.qz-note-split{display:grid;gap:12px;min-width:0}.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr) minmax(240px,340px)}.qz-note-main{display:grid;gap:12px;align-content:start;min-width:0}.qz-tag{display:inline;padding:0 .35em;border:0;border-radius:999px;background:var(--qz-accent-soft);color:color-mix(in srgb,var(--qz-accent) 55%,var(--qz-text));font:inherit;font-size:.92em;white-space:nowrap}button.qz-tag{cursor:pointer}button.qz-tag:hover{background:color-mix(in srgb,var(--qz-accent) 22%,transparent)}button.qz-tag:focus-visible{outline:2px solid var(--qz-accent);outline-offset:1px}a .qz-tag{background:transparent;color:inherit;padding:0}.qz-note-tag-filter{display:flex;align-items:end;gap:6px}.qz-note-tag-filter .qz-field{flex:1}.qz-suggest{position:fixed;z-index:50;min-width:220px;max-width:min(420px,calc(100vw - 16px));max-height:260px;margin:0;padding:4px;overflow-y:auto;list-style:none;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated, var(--qz-surface));box-shadow:0 6px 20px #0000002e}.qz-suggest-option{display:flex;align-items:baseline;gap:8px;min-width:0;padding:4px 8px;border-radius:5px;cursor:pointer}.qz-suggest-option[aria-selected=true]{background:var(--qz-accent-soft)}.qz-suggest-label{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-suggest-detail{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:calc(12px * var(--qz-scale, 1))}.qz-find-bar{display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:8px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated)}.qz-find-field{flex:1 1 160px}.qz-find-count{align-self:center;min-width:7ch;font-size:calc(12px * var(--qz-scale, 1))}.qz-find-options{align-items:center}.qz-find-mark{position:fixed;z-index:5;border-radius:3px;background:color-mix(in srgb,var(--qz-warning, #e5a50a) 35%,transparent);outline:2px solid var(--qz-warning, #e5a50a);pointer-events:none}.qz-find-note{flex-basis:100%;margin:0;font-size:calc(12px * var(--qz-scale, 1))}.qz-note-history{display:grid;gap:10px;align-content:start;align-self:start;min-width:0;padding:10px}.qz-note-history-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-note-history-heading h3{margin:0;font-size:calc(14px * var(--qz-scale, 1))}.qz-version-list{display:grid;gap:4px;max-height:40vh;margin:0;padding:0;overflow-y:auto;list-style:none}.qz-version{display:grid;gap:2px;width:100%;padding:6px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);font:inherit;text-align:start;cursor:pointer}.qz-version:hover{background:var(--qz-elevated)}.qz-version[aria-pressed=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-version-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.qz-version-source{font-weight:600}.qz-version-badge{padding:0 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(11px * var(--qz-scale, 1))}.qz-version-time,.qz-version-summary{font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-version-caption{margin:0;font-size:calc(12px * var(--qz-scale, 1))}.qz-version-detail{min-width:0}.qz-properties{display:grid;gap:6px;padding-block:8px 0;border-bottom:1px solid var(--qz-border)}.qz-properties-toggle{display:inline-flex;align-items:center;gap:6px;justify-self:start;padding:2px 4px;border:0;background:transparent;color:var(--qz-text);font:inherit;font-weight:600;cursor:pointer}.qz-properties-toggle .qz-note-tree-arrow{transform:rotate(-90deg)}.qz-properties-toggle .qz-note-tree-arrow[data-open]{transform:none}.qz-properties-body{display:grid;gap:8px;padding-block-end:10px}.qz-properties-table{width:100%;border-collapse:collapse}.qz-properties-table th,.qz-properties-table td{padding:3px 6px;vertical-align:middle;text-align:start}.qz-properties-table th{width:28%;color:var(--qz-muted);font-weight:400;overflow-wrap:anywhere}.qz-properties-actions{width:32px}.qz-property-value{width:100%;min-height:28px;padding:2px 6px;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--qz-text);font:inherit;text-align:start;overflow-wrap:anywhere;cursor:text}.qz-property-value:hover{border-color:var(--qz-border)}.qz-property-text{padding-inline:6px;overflow-wrap:anywhere}.qz-property-edit{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.qz-property-edit>.qz-input{flex:1 1 140px}.qz-property-chips{display:inline-flex;flex-wrap:wrap;gap:4px}.qz-property-chip{display:inline-flex;align-items:center;gap:2px;padding:0 8px;border-radius:999px;background:var(--qz-elevated);border:1px solid var(--qz-border)}.qz-property-chip-remove{display:inline-flex;padding:0;border:0;background:transparent;color:var(--qz-muted);cursor:pointer}.qz-property-chip-remove .qz-icon{width:12px;height:12px}.qz-property-status{max-width:260px}.qz-property-add{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-property-add .qz-field{flex:1 1 120px}.qz-property-add [role=alert]{flex-basis:100%;margin:0}.qz-move-dialog{width:min(640px,calc(100vw - 32px))}.qz-move-dialog p{margin:0}.qz-move-preview{max-height:30vh;margin:0;padding-inline-start:20px;overflow-y:auto;overflow-wrap:anywhere}@container qz-app (max-width: 900px){.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr)}}@container qz-app (max-width: 680px){.qz-notes-layout,.qz-note-create{grid-template-columns:minmax(0,1fr)}.qz-notes-layout:has(.qz-note-source){grid-template-rows:auto 1fr}.qz-note-browser{max-height:none}.qz-notes-layout[data-note-open]>.qz-note-browser{display:none}.qz-notes-layout[data-note-open]>.qz-notes-back{display:inline-flex}}", Vf = '.qz-settings{display:grid;align-content:start;gap:20px;width:100%;max-width:1100px;min-width:0;container:qz-settings / inline-size}.qz-settings .qz-settings-grid,.qz-settings-fields{display:grid;align-items:start;gap:20px}.qz-settings-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))}.qz-settings-grid[data-empty]{align-items:start}.qz-settings-header{position:sticky;inset-block-start:0;z-index:2;padding-block:8px;background:var(--qz-canvas)}.qz-settings-header,.qz-settings-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.qz-settings-header{justify-content:space-between}.qz-settings-saved{font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-nav .qz-button[aria-current=true]{border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-onboarding{display:grid;gap:8px;padding-inline-start:20px;margin-block:0;list-style:decimal}.qz-settings-panel{display:grid;gap:12px;padding:16px}.qz-settings-panel .qz-settings-heading{justify-content:space-between}.qz-settings-panel .qz-settings-heading .qz-button{min-height:32px}.qz-settings-color-field{display:grid;gap:8px;min-width:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-color-mode{display:flex;align-items:end;gap:6px;min-width:0}.qz-settings-color-mode .qz-field{flex:1}.qz-settings-color-field input[type=color]{flex:none;width:40px;padding:4px;cursor:pointer}.qz-color-swatches{display:flex;flex-wrap:wrap;gap:7px}.qz-color-swatches button{width:32px;height:32px;padding:0;border:1px solid var(--qz-border);border-radius:8px;cursor:pointer}.qz-color-swatches button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px #000}.qz-settings-panel-preview{display:grid;gap:8px;min-width:0;padding:16px 20px;border:1px solid var(--qz-border);border-radius:8px;color:var(--qz-preview-text);background:var(--qz-preview-background);font-family:var(--qz-note-font, var(--font-body, sans-serif));font-size:var(--qz-note-text-size);line-height:var(--qz-note-line-height)}.qz-settings-panel-preview[data-preview-theme=light]{--qz-preview-background: #fff;--qz-preview-text: #20232a}.qz-settings-panel-preview[data-preview-theme=dark]{--qz-preview-background: #17191e;--qz-preview-text: #ececf0}.qz-settings-panel-preview>span{font-size:calc(13px * var(--qz-scale, 1))}@container qz-settings (min-width: 760px){.qz-settings .qz-settings-grid{grid-template-columns:minmax(0,1fr) minmax(260px,330px)}.qz-settings .qz-settings-grid[data-empty]{grid-template-columns:repeat(2,minmax(0,1fr))}}.qz-settings .qz-settings-folders,.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder,.qz-settings .qz-settings-migration,.qz-settings .qz-settings-notice{display:grid;min-width:0;gap:12px}.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder{padding:16px}.qz-settings .qz-settings-add p{margin-block-start:4px}.qz-settings .qz-settings-add .qz-input{width:100%}.qz-settings .qz-settings-add>.qz-button{justify-self:start}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-folder-controls,.qz-settings .qz-settings-actions,.qz-settings .qz-settings-check{display:flex;align-items:center}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-check{gap:10px}.qz-settings .qz-settings-heading h3,.qz-settings .qz-settings-add h3,.qz-settings .qz-settings-folder h4{margin:0;color:var(--qz-text);font-size:calc(15px * var(--qz-scale, 1));font-weight:650}.qz-settings .qz-settings-count{padding:1px 7px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-settings .qz-settings-folder-icon{display:grid;flex:none;width:36px;height:36px;place-items:center;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-settings .qz-settings-folder-identity>div{display:grid;min-width:0;gap:3px;overflow-wrap:anywhere}.qz-settings .qz-settings-folder-controls{justify-content:space-between;flex-wrap:wrap;gap:8px 12px;padding-block-start:10px;border-top:1px solid var(--qz-border)}.qz-settings .qz-settings-actions{flex-wrap:wrap;gap:4px}.qz-settings .qz-settings-check{min-height:32px;font-size:calc(13px * var(--qz-scale, 1));cursor:pointer}.qz-settings .qz-settings-check input{flex:none;accent-color:var(--qz-accent)}.qz-settings .qz-settings-toggle{display:inline-grid;align-items:center;justify-items:start;-webkit-appearance:none;-moz-appearance:none;appearance:none;width:34px;height:20px;padding:2px;margin:0;border:1px solid var(--qz-muted);border-radius:999px;background:var(--qz-elevated);cursor:inherit}.qz-settings .qz-settings-toggle:before{width:12px;height:12px;border-radius:50%;background:var(--qz-muted);content:""}.qz-settings .qz-settings-toggle:checked{justify-items:end;border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-settings .qz-settings-toggle:checked:before{background:var(--qz-accent)}.qz-settings .qz-settings-toggle:disabled{opacity:.6;cursor:default}@media (forced-colors: active){.qz-settings .qz-settings-toggle{display:inline-block;-webkit-appearance:auto;-moz-appearance:auto;appearance:auto;width:16px;height:16px}}.qz-settings .qz-settings-migration,.qz-settings .qz-settings-result{padding:12px;border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-canvas);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings .qz-settings-migration{gap:6px}.qz-settings .qz-settings-notice{gap:8px;overflow-wrap:anywhere}.qz-settings .qz-settings-migration-files{max-height:200px;margin:0;padding-inline-start:20px;overflow-y:auto;list-style:disc}.qz-settings .qz-button[data-destructive]{color:var(--qz-danger)}.qz-settings-disclosure{border-top:1px solid var(--qz-border);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-disclosure>summary{padding-block:8px;font-weight:650;cursor:pointer}.qz-column-list{display:grid;gap:8px;padding:0;list-style:none}.qz-column-row{display:flex;flex-wrap:wrap;align-items:end;gap:6px 10px}.qz-column-row .qz-field{flex:1 1 140px}.qz-column-row .qz-field>span{overflow-wrap:anywhere}.qz-column-row .qz-input,.qz-agent-prompt{width:100%}.qz-column-row .qz-settings-actions{align-items:end}.qz-column-row>.qz-stack{flex:1 1 160px;gap:4px}.qz-settings-board-folder h4{margin-block:0 6px}.qz-settings-panel h4{margin-block:8px 0}', ft = [
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "tasks", label: "Tasks", icon: "board" },
  { id: "todos", label: "TODOs", icon: "checklist" },
  { id: "notes", label: "Notes", icon: "note" },
  { id: "settings", label: "Settings", icon: "settings" }
], ei = { small: "14px", medium: "16px", large: "19px" }, Qf = { compact: 1.45, normal: 1.65, relaxed: 1.9 }, eg = { chat: "Back to Chat", tasks: "Back to board", todos: "Back to TODOs" };
function sg() {
  const e = Ws(), { preferences: t, status: n, ready: a, update: r } = Kf(e), [i, o] = A(null), [s, c] = A(null), [d, h] = A(null), [u, g] = A(null), [m, f] = A(null), [z, b] = A(0), [k, w] = A({}), [_, y] = A(/* @__PURE__ */ new Set()), R = Z(!1), v = Z(null);
  ee(() => {
    let B = !1, ge = !1, ve;
    const se = async () => {
      if (!(B || ge)) {
        ge = !0, clearTimeout(ve);
        try {
          const he = await Me(oi(e));
          B || f(he);
        } catch {
          B || (ve = setTimeout(() => void se(), 3e3));
        } finally {
          ge = !1;
        }
      }
    };
    return se(), window.addEventListener("focus", se), () => {
      B = !0, clearTimeout(ve), window.removeEventListener("focus", se);
    };
  }, [e, z]);
  const F = i ?? (t.startOn === "last" ? t.lastTab : t.startOn);
  F === "chat" && (R.current = !0);
  const D = (m == null ? void 0 : m.filter((B) => B.companion)) ?? [], N = D.find((B) => B.id === t.workspaceId) ?? D[0], C = F === "notes" && d ? D.find((B) => B.id === d.workspaceId) ?? N : N, O = C ? t.folderAppearance[C.id] : void 0, j = (C == null ? void 0 : C.id) ?? null, $ = t.appearance, T = {
    "--qz-accent-override": bt(t.accent),
    "--qz-accent-foreground": Yl(t.accent),
    "--qz-note-heading-color": bt($.headingColor),
    "--qz-note-line-color": bt($.lineColor),
    "--qz-note-text-size": ei[t.noteTextSize],
    "--qz-note-raw-size": ei[t.rawTextSize],
    "--qz-note-line-height": Qf[t.noteLineHeight],
    "--qz-note-font": t.noteFont === "mono" ? "var(--mono, ui-monospace, monospace)" : void 0
  }, x = F === "settings" ? s === "board" : !(F === "todos" && t.todoScope === "all"), q = (B) => {
    o(B), B !== "notes" && (h(null), g(null)), r({ lastTab: B });
  }, I = (B) => {
    var ge, ve;
    return (ve = (ge = v.current) == null ? void 0 : ge.querySelector(`#qz-tab-${B}`)) == null ? void 0 : ve.focus();
  }, E = (B) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(B.key)) return;
    B.preventDefault();
    const ge = ft.findIndex((se) => se.id === F), ve = B.key === "Home" ? ft[0] : B.key === "End" ? ft[ft.length - 1] : ft[(ge + (B.key === "ArrowRight" ? 1 : ft.length - 1)) % ft.length];
    q(ve.id), I(ve.id);
  }, M = (B) => {
    c(B), q("settings"), I("settings");
  }, W = (B) => {
    (F === "chat" || F === "tasks" || F === "todos") && g({ tab: F, workspaceId: t.workspaceId }), h(B), q("notes"), I("notes");
  }, H = () => {
    u && (r({ workspaceId: u.workspaceId }), q(u.tab), I(u.tab));
  }, te = (B) => {
    h(null), r({ workspaceId: B });
  }, [ue, fe] = A(0), [we, Re] = A(0), Ae = (B) => {
    "noteView" in B && Re((ge) => ge + 1), r(B);
  }, Pe = (B, ge = null) => {
    te(B.id), ge !== null && w((ve) => ({ ...ve, [B.uid]: ge })), q("chat"), I("chat"), fe((ve) => ve + 1);
  }, Te = (B, ge) => w((ve) => {
    if (ve[B] !== ge) return ve;
    const { [B]: se, ...he } = ve;
    return he;
  }), U = () => M("folders");
  return /* @__PURE__ */ p(
    "div",
    {
      className: "qz-app",
      "data-note-heading-lines": $.headingLines,
      style: T,
      "data-contrast": t.highContrast ? "high" : void 0,
      "data-motion": t.motion,
      "data-interface-text": t.largerInterfaceText ? "large" : void 0,
      "data-accent": t.accent !== "theme" ? "custom" : void 0,
      children: [
        /* @__PURE__ */ l("style", { children: Zf }),
        /* @__PURE__ */ l("style", { children: Gf }),
        /* @__PURE__ */ l("style", { children: Xf }),
        /* @__PURE__ */ l("style", { children: Yf }),
        /* @__PURE__ */ l("style", { children: Vf }),
        /* @__PURE__ */ p("header", { className: "qz-header", children: [
          /* @__PURE__ */ p("div", { className: "qz-brand", children: [
            /* @__PURE__ */ l("span", { className: "qz-mark", children: /* @__PURE__ */ l(ne, { name: "gem" }) }),
            /* @__PURE__ */ l("h1", { children: "Quartizo" })
          ] }),
          /* @__PURE__ */ l("div", { className: "qz-tabs", ref: v, role: "tablist", "aria-label": "Quartizo", onKeyDown: E, children: ft.map((B) => /* @__PURE__ */ p(
            "button",
            {
              id: `qz-tab-${B.id}`,
              type: "button",
              role: "tab",
              "aria-selected": F === B.id,
              "aria-controls": "qz-panel",
              tabIndex: F === B.id ? 0 : -1,
              onClick: () => q(B.id),
              children: [
                /* @__PURE__ */ l(ne, { name: B.icon }),
                B.label
              ]
            },
            B.id
          )) }),
          /* @__PURE__ */ p("div", { className: "qz-workspace-slot", children: [
            !x && F === "todos" && /* @__PURE__ */ l("span", { className: "qz-muted qz-workspace-note", children: "Showing all folders" }),
            /* @__PURE__ */ p("label", { className: "qz-workspace qz-inline-field", "data-hidden": x ? void 0 : "", children: [
              (O == null ? void 0 : O.color) && O.color !== "theme" && /* @__PURE__ */ l(
                "span",
                {
                  "aria-hidden": "true",
                  className: "qz-folder-dot",
                  style: { backgroundColor: bt(O.color) }
                }
              ),
              /* @__PURE__ */ l("span", { children: "Workspace" }),
              /* @__PURE__ */ p(
                "select",
                {
                  className: "qz-input",
                  value: j ?? "",
                  disabled: !D.length || !a,
                  title: C == null ? void 0 : C.name,
                  onChange: (B) => te(Number(B.currentTarget.value)),
                  children: [
                    !C && /* @__PURE__ */ l("option", { value: "", children: m === null ? "Loading folders…" : "No folders connected" }),
                    D.map((B) => {
                      var ve;
                      const ge = (ve = t.folderAppearance[B.id]) == null ? void 0 : ve.emoji;
                      return /* @__PURE__ */ l("option", { value: B.id, children: ge ? `${ge} ${B.name}` : B.name }, B.id);
                    })
                  ]
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-content", id: "qz-panel", role: "tabpanel", "aria-labelledby": `qz-tab-${F}`, children: [
          n === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-notice qz-preference-notice", role: "status", children: "Quartizo can’t save preferences. Changes are kept until you close or reload this page." }),
          /* @__PURE__ */ p(Fe, { children: [
            R.current && /* @__PURE__ */ l("div", { hidden: F !== "chat", children: /* @__PURE__ */ l(
              Zl,
              {
                api: e,
                active: F === "chat",
                ready: a,
                workspaces: m && D,
                workspaceId: (N == null ? void 0 : N.id) ?? null,
                conversations: t.conversations,
                onPreferencesChange: r,
                notes: k,
                onNoteDone: Te,
                unsavedNotes: _,
                onOpenNote: W,
                onSettings: U,
                focusRequest: ue
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: F !== "tasks", children: /* @__PURE__ */ l(
              nc,
              {
                api: e,
                active: F === "tasks",
                workspaceId: (N == null ? void 0 : N.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: U,
                onBoardSettings: () => M("board"),
                onOpenNote: W,
                onAskChat: Pe
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: F !== "todos", children: /* @__PURE__ */ l(
              hc,
              {
                api: e,
                active: F === "todos",
                workspaceId: (N == null ? void 0 : N.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: U,
                onOpenNote: W
              }
            ) }),
            /* @__PURE__ */ p("div", { className: "qz-notes-tab", hidden: F !== "notes", children: [
              u && /* @__PURE__ */ p("button", { className: "qz-button qz-return", type: "button", "data-variant": "quiet", onClick: H, children: [
                /* @__PURE__ */ l(ne, { name: "back" }),
                eg[u.tab]
              ] }),
              /* @__PURE__ */ l(
                Cf,
                {
                  api: e,
                  active: F === "notes",
                  workspaceId: j,
                  request: d,
                  preferences: t,
                  onPreferencesChange: r,
                  onSettings: U,
                  onAskChat: Pe,
                  onUnsavedChange: y,
                  noteViewReset: we
                }
              )
            ] }),
            F === "settings" && /* @__PURE__ */ l(
              Of,
              {
                api: e,
                preferences: t,
                onPreferencesChange: Ae,
                status: n,
                section: s,
                onSectionChange: c,
                workspaceId: j,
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
  sg as default
};
