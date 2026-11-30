var ws = Object.defineProperty;
var xs = (e, t, n) => t in e ? ws(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Kt = (e, t, n) => xs(e, typeof t != "symbol" ? t + "" : t, n);
import { jsxs as p, jsx as l, Fragment as Se } from "react/jsx-runtime";
import { ChatEmbed as _s, useNavigate as Or, useAppApi as Cs } from "@kirocrew/app-sdk";
import { useMemo as Pe, useState as A, useRef as X, useEffect as se, useLayoutEffect as It, useCallback as Le, useId as dn, useDeferredValue as Ns } from "react";
import { SegmentedControl as Es } from "@kirocrew/app-sdk/ui";
const Gn = "quartizo-notes", Rs = "quartizo", On = "/api/chat/slots", As = "/api/chat?ws=1", Ss = 86400, Ds = 1800, Lr = /^[0-9a-z]{1,64}$/, Br = /^quartizo-w([0-9a-z]{1,64})-[0-9a-z]+-[0-9a-z]{6}$/;
function Ts(e) {
  if (typeof e != "string" || !Lr.test(e)) throw new Error(`invalid workspace uid: ${JSON.stringify(e)}`);
  return e;
}
function Fs(e, t = Date.now(), n = Math.random) {
  const a = Math.floor(n() * 2176782336).toString(36).padStart(6, "0");
  return `quartizo-w${Ts(e)}-${t.toString(36)}-${a}`;
}
function $r(e, t) {
  var n;
  return typeof e != "string" || typeof t != "string" || !Lr.test(t) ? !1 : ((n = Br.exec(e)) == null ? void 0 : n[1]) === t;
}
function Ms(e) {
  return typeof e == "string" && Br.test(e);
}
const pa = {
  permission: "Quartizo does not have permission to use chat. Check its access in KiroCrew settings, then try again.",
  agent_unavailable: "The Notes agent is not available. Reinstall or re-enable it in KiroCrew, then start a new Conversation.",
  not_found: "This Conversation no longer exists. Start a new Conversation to continue.",
  unauthorized: "You are signed out of KiroCrew. Reload the page and sign in again.",
  context_rejected: "Quartizo could not share your folder with the agent, so nothing was sent. Try again in a moment.",
  timeout: "KiroCrew took too long to respond. Check your connection and try again.",
  unknown: "Something went wrong."
};
function Is(e) {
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
function Ln(e, t = {}) {
  const n = e, a = typeof (n == null ? void 0 : n.message) == "string" ? n.message : String(e), r = (s, c) => ({
    kind: s,
    ...c === void 0 ? {} : { status: c },
    message: s === "unknown" ? `${pa.unknown} ${a}` : pa[s]
  });
  if ((n == null ? void 0 : n.name) === "AppApiPermissionError") return r("permission");
  if ((n == null ? void 0 : n.name) === "AbortError" || (n == null ? void 0 : n.name) === "TimeoutError") return r("timeout");
  const i = typeof (n == null ? void 0 : n.status) == "number" ? n.status : void 0, o = Is(n == null ? void 0 : n.body);
  return o === "agent_choice_unavailable" || i === 409 && o === void 0 ? r("agent_unavailable", i) : o === "context_secret_shaped" || o === "context_not_queued" || o === "capacity_reached" ? r("context_rejected", i) : o === "slot_not_found" || i === 404 && t.missingIsNotFound !== !1 ? r("not_found", i) : r(i === 401 || o === "unauthorized" ? "unauthorized" : i === 403 ? "permission" : i === 408 || i === 504 ? "timeout" : "unknown", i);
}
function Tt(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function Os(e) {
  const t = e.columns.map((n) => `${Tt(n.id)} (${Tt(n.label)})`).join(", ");
  return `Folder: ${Tt(e.path)}
Workspace name: ${Tt(e.name)}
Board columns, in order: ${t}

When you mention a note in a reply, write its path as an absolute path inside that folder, because only absolute paths there are clickable.`;
}
function Ls(e) {
  return `The person is referring to this note: ${Tt(e)}`;
}
function Bs(e) {
  return `Quartizo turn: ${e}`;
}
const $s = /^[0-9a-f]{32}$/;
function Ps(e) {
  let t = 2166136261, n = 16777619;
  for (let a = 0; a < e.length; a++) {
    const r = e.charCodeAt(a);
    t = Math.imul(t ^ r, 16777619) >>> 0, n = Math.imul(n + r + 2654435769, 2246822507) >>> 0, n ^= n >>> 13;
  }
  return `${e.length.toString(36)}-${t.toString(36)}${(n >>> 0).toString(36)}`;
}
function nn(e, t) {
  return !e || !$r(e.key, t.uid) ? !0 : e.path !== t.path;
}
async function Us(e, t) {
  const n = Fs(t), a = await e.post(On, {
    name: n,
    agent: Gn,
    agent_kind: "template",
    app_agent_owner: "quartizo"
  }), r = a == null ? void 0 : a.key;
  if (!$r(r, t))
    throw new Error(`KiroCrew returned an unexpected Conversation key: ${JSON.stringify(r)}`);
  return r;
}
function js(e) {
  const t = e;
  return !!(t && (t.running || t.stopping || t.pending_approval));
}
async function Ws(e, t) {
  const { key: n, workspace: a, lastContext: r, note: i, message: o, meta: s, openTurn: c } = t;
  if (!Ms(n)) throw new Error(`refusing to use a key not named by Quartizo: ${JSON.stringify(n)}`);
  const d = encodeURIComponent(n);
  await e.get(`${On}/${d}?limit=1`);
  const h = (m, k) => e.post(`${On}/${d}/context`, { content: m, source: Rs, ...k ? { maxAge: k } : {} }), u = Os(a), f = Ps(u);
  f !== r && await h(u), i && await h(Ls(i), Ss);
  let g = null;
  if (c) {
    try {
      const m = await c();
      typeof m == "string" && $s.test(m) && (g = m);
    } catch {
    }
    g && await h(Bs(g), Ds).catch(() => {
    });
  }
  return await e.post(As, { message: o, slot: n, agent: Gn, ...s ? { meta: s } : {} }), { context: f, turnId: g };
}
function fa(e) {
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
function Pr(e, t) {
  const n = fa(e);
  if (n === null || !/[^/]\.md$/i.test(n) || /\/$/.test(e)) return null;
  let a = null;
  for (const r of t) {
    if (!r.companion) continue;
    const i = fa(r.path);
    if (i === null) continue;
    const o = i === "/" ? "/" : i + "/";
    !n.startsWith(o) || n.length === o.length || (!a || i.length > a.root.length) && (a = { id: r.id, root: i });
  }
  return a ? { workspaceId: a.id, path: n.slice(a.root === "/" ? 1 : a.root.length + 1) } : null;
}
const lt = "/apps/quartizo/api", Ur = 15e3, jr = { id: "repair", label: "Needs a column" };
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
function De(e, t = Ur) {
  let n;
  const a = new Promise((r, i) => {
    n = setTimeout(() => i(new Error(`request timed out after ${Math.round(t / 1e3)} s`)), t);
  });
  return Promise.race([e, a]).finally(() => clearTimeout(n));
}
function gt(e) {
  const t = Object.entries(e).filter((n) => n[1] !== void 0 && n[1] !== "").map(([n, a]) => `${encodeURIComponent(n)}=${encodeURIComponent(a)}`);
  return t.length ? `?${t.join("&")}` : "";
}
async function Wr(e) {
  return (await e.get(`${lt}/workspaces`)).workspaces;
}
async function Hs(e, t, n) {
  return (await e.post(`${lt}/workspaces`, n ? { path: t, name: n, companion: !0 } : { path: t, companion: !0 })).workspace;
}
async function Js(e, t, n, a) {
  return (await e.put(_e(t, "columns"), { columns: n, columnsVersion: a })).workspace;
}
async function Ks(e, t, n = !1) {
  await e.del(`${lt}/workspaces/${t}${n ? "?deleteOldTasks=1" : ""}`);
}
const Xn = `${lt}/companion`;
function un(e) {
  return e.get(Xn);
}
function Zs(e, t, n) {
  return e.put(`${lt}/workspaces/${t}/companion`, { enabled: n });
}
function Yn(e, t = {}) {
  const n = {};
  return t.workspaceId !== void 0 && (n.workspaceId = t.workspaceId), t.rebuild && (n.rebuild = !0), t.manual && (n.manual = !0), e.post(`${Xn}/refresh`, n);
}
function Gs(e, t) {
  return e.get(`${lt}/workspaces/${t}/board`);
}
function Xs(e, t, n) {
  return e.get(`${Xn}/todos${gt({ workspace: n === void 0 ? void 0 : String(n), state: t })}`);
}
function Ys(e, t) {
  const n = [], a = new Map(e.map((r) => [r.id, []]));
  a.set(jr.id, n);
  for (const r of t) (a.get(r.lane) ?? n).push(r);
  return Object.fromEntries(a);
}
function Vn(e) {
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
function Vs(e, t = Date.now()) {
  if (!e) return "";
  if (e.state === "scanning") {
    if (!e.progress) return "Scan queued…";
    const { notes: a, rebuild: r } = e.progress;
    return `Scanning… ${a} ${a === 1 ? "note" : "notes"} read${r ? " (rebuild)" : ""}`;
  }
  if (!e.indexedAt) return "";
  const n = e.files ?? 0;
  return `${n} ${n === 1 ? "note" : "notes"} indexed ${Qs(e.indexedAt, t)}`;
}
function Qs(e, t) {
  const n = Math.max(0, Math.round((t - e) / 1e3));
  if (n < 5) return "just now";
  if (n < 60) return `${n} s ago`;
  const a = Math.round(n / 60);
  return a < 60 ? `${a} min ago` : new Date(e).toLocaleString();
}
function eo(e, t) {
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
function vn(e) {
  return e.trim() || "(empty)";
}
function _e(e, t) {
  return `${lt}/workspaces/${e}/${t}`;
}
function Bn(e, t, n) {
  return e.get(_e(t, "source") + gt({ path: n }));
}
function to(e, t) {
  return e.get(_e(t, "notes"));
}
function no(e, t, n) {
  return e.get(_e(t, "backlinks") + gt({ path: n }));
}
function ao(e, t, n) {
  return e.post(_e(t, "notes"), { path: n });
}
function ro(e, t, n, a, r) {
  return e.put(_e(t, "source"), { path: n, content: a, expectedHash: r });
}
function io(e, t, n) {
  return e.post(_e(t, "tickets"), n);
}
function so(e, t, n, a) {
  return e.post(_e(t, "tickets/promote"), { path: n.path, expectedHash: n.hash, ...a === void 0 ? {} : { status: a } });
}
function Hr(e, t, n) {
  return e.post(_e(t, "tickets/move"), n);
}
function oo(e, t, n, a) {
  return e.post(_e(t.workspaceId, "todos/toggle"), {
    path: t.path,
    expectedHash: t.hash,
    markerStart: n.markerStart,
    line: n.line,
    column: n.column,
    checked: a
  });
}
function lo(e, t, n, a = !1) {
  return e.post(_e(t, "tickets/rebalance"), { status: n, confirm: !0, reconcile: a });
}
function rt(e, t) {
  var n, a;
  return e != null && e.writeBlocked ? e.writeBlocked.message : e != null && e.migrationPending ? "Finish the old task migration in Settings before editing this workspace." : !e || e.state !== "ready" || e.complete !== !0 || e.retained || e.outdated || e.error ? "Wait for a complete, current index before editing. Refresh if needed." : t != null && t.status && ((n = e.maintenance) != null && n.includes(t.status)) ? "This column has unfinished order maintenance. Resume maintenance before moving cards." : t && (!t.hash || t.retained || (a = t.diagnostics) != null && a.some((r) => r.code !== "unconfigured_status")) ? "Repair or refresh this note before editing it." : null;
}
function co(e, t, n, a) {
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
function uo(e, t) {
  return e.get(_e(t, "migration"));
}
function ho(e, t, n, a = !1) {
  return e.post(_e(t, "migration"), { planHash: n, confirm: !0, ...a ? { acceptCurrent: !0 } : {} });
}
function po(e, t) {
  return e.get(_e(t, "legacy-tasks"));
}
function fo(e, t, n) {
  return e.post(_e(t, "tickets/demote"), { path: n.path, expectedHash: n.hash });
}
function go(e, t, n, a) {
  return e.post(_e(t, "turns"), { conversationKey: n }, a);
}
function Jr(e, t, n, a, r) {
  return e.post(_e(t, `turns/${encodeURIComponent(n)}/end`), { paths: a, omitted: r });
}
function ga(e, t, n) {
  return e.get(_e(t, `turns/${encodeURIComponent(n)}/changes`));
}
function ma(e, t, n, a = {}) {
  return e.get(_e(t, "history") + gt({
    path: n,
    limit: a.limit === void 0 ? void 0 : String(a.limit),
    before: a.before === void 0 ? void 0 : String(a.before)
  }));
}
function Kr(e, t, n, a) {
  return e.get(_e(t, "history/content") + gt({ hash: a, path: n }));
}
function Zr(e, t, n, a, r) {
  return e.post(_e(t, "history/restore"), { path: n, hash: a, expectedHash: r });
}
function ba(e, t, n) {
  return e.put(_e(t, "keep-history"), { enabled: n });
}
function mo(e, t, n) {
  return e.get(_e(t, "lint") + gt({ path: n }));
}
function bo(e, t, n) {
  return e.get(_e(t, "properties") + gt({ path: n }));
}
function va(e, t, n) {
  return e.post(_e(t, "properties"), { set: {}, unset: [], ...n });
}
function vo(e, t, n, a, r) {
  return e.get(_e(t, "notes/move-preview") + gt({ path: n, newPath: a }), r);
}
function zo(e, t, n) {
  return e.post(_e(t, "notes/move"), n);
}
const ko = 1e3, qo = 4096;
function Ct(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : null;
}
function yo(e, t) {
  var i;
  if (e.role !== "user") return !1;
  const n = Ct(e.meta);
  if (t.sendId && (n == null ? void 0 : n.sendId) === t.sendId) return !0;
  const a = (i = t.message) == null ? void 0 : i.trim();
  if (!a || typeof e.content != "string") return !1;
  const r = e.content.trim();
  return r === a || r.endsWith(`
${a}`);
}
function wo(e) {
  if (typeof e != "string" || !e.startsWith("/") || e.length > qo) return !1;
  for (let t = 0; t < e.length; t++) {
    const n = e.charCodeAt(t);
    if (n < 32 || n === 127 || n === 133 || n === 8232 || n === 8233) return !1;
  }
  return e.split("/").includes("..") ? !1 : !e.includes("[REDACTED") && !e.endsWith("...");
}
function xo(e, t, n) {
  var d;
  const a = /* @__PURE__ */ new Map();
  let r = -1;
  for (let h = e.length - 1; h >= 0; h--) {
    const u = Ct(e[h]);
    if (u && yo(u, n)) {
      r = h;
      break;
    }
  }
  if (r < 0) return { found: !1, paths: a, omitted: !1 };
  const i = t.map((h) => ({ id: h.workspaceId, path: h.root, companion: !0 })), o = /* @__PURE__ */ new Set();
  let s = !1, c = 0;
  for (const h of e.slice(r + 1)) {
    const u = Ct(h);
    if ((u == null ? void 0 : u.role) !== "assistant") continue;
    const f = Ct(u.meta);
    if (!f) continue;
    const g = f.file_changes_omitted_files;
    if (typeof g == "number" && g > 0 && (s = !0), !!Array.isArray(f.file_changes))
      for (const m of f.file_changes) {
        const k = (d = Ct(m)) == null ? void 0 : d.path;
        if (!wo(k)) continue;
        const b = Pr(k, i);
        if (!b) continue;
        const v = `${String(b.workspaceId)}\0${b.path}`;
        if (o.has(v)) continue;
        if (c >= ko) {
          s = !0;
          continue;
        }
        o.add(v), c++;
        const q = a.get(b.workspaceId);
        q ? q.push(b.path) : a.set(b.workspaceId, [b.path]);
      }
  }
  return { found: !0, paths: a, omitted: s };
}
function za(e) {
  return e.source === "agent" ? "agent" : e.source === "during-agent" ? "during-agent" : "other";
}
function _o(e) {
  return e.prevHash === null && e.hash === null ? null : { path: e.path, hash: e.prevHash, expectedHash: e.hash };
}
function Co(e) {
  return e.prevHash === null && e.hash !== null;
}
function No(e) {
  const t = e == null ? void 0 : e.status;
  return typeof t == "number" ? t : void 0;
}
function Eo(e) {
  const t = e == null ? void 0 : e.body;
  if (!(typeof t != "string" || !t))
    try {
      const n = Ct(JSON.parse(t));
      return typeof (n == null ? void 0 : n.code) == "string" ? n.code : void 0;
    } catch {
      return;
    }
}
function Ro(e) {
  return No(e) === 409 && (Eo(e) ?? "conflict") === "conflict";
}
async function Ao(e, t) {
  const n = [];
  for (const a of e) {
    const r = _o(a);
    if (!r) {
      n.push({ path: a.path, status: "skipped", message: "Nothing to undo" });
      continue;
    }
    try {
      await t(r), n.push({ path: a.path, status: "restored" });
    } catch (i) {
      Ro(i) ? n.push({ path: a.path, status: "conflict", message: "The note changed since this list was made" }) : n.push({ path: a.path, status: "failed", message: i instanceof Error ? i.message : String(i) });
    }
  }
  return n;
}
function So(e) {
  const t = (o) => e.filter((s) => s.status === o).length, n = [], a = t("restored"), r = t("conflict"), i = t("failed");
  return a && n.push(`${a} restored`), r && n.push(`${r} changed since (not undone)`), i && n.push(`${i} failed`), n.join(", ") || "Nothing to undo";
}
const Gr = 3e4;
class Ot extends Error {
  constructor(n, a, r = null) {
    super(a instanceof Error ? a.message : String(a));
    Kt(this, "step");
    Kt(this, "reason");
    /** A turn opened for this attempt, which the caller may close. */
    Kt(this, "turnId");
    this.step = n, this.reason = a, this.turnId = r;
  }
}
function Do() {
  return new Ot("check", Object.assign(new Error("Conversation replaced"), { status: 404 }));
}
const Xr = "Quartizo doesn’t have permission to use chat yet. Open Quartizo on KiroCrew’s Apps page and choose “Approve new permissions”, then try again.", To = "KiroCrew didn’t confirm this message, so it may already have arrived. Check the Conversation before you retry.";
function Fo(e) {
  const t = e instanceof Ot ? e.step : void 0, n = Ln(e instanceof Ot ? e.reason : e, { missingIsNotFound: t !== "create" }), a = t === "send" && n.kind !== "permission" && (n.status === void 0 || n.status === 408 || n.status >= 500);
  return {
    ...n,
    uncertain: a,
    message: n.kind === "permission" ? Xr : a ? To : n.message
  };
}
function Mo(e, t) {
  const n = () => ({ signal: AbortSignal.timeout(Gr) });
  return {
    ...e,
    get: (a) => (t("check"), e.get(a, n())),
    post: (a, r) => (t(a.endsWith("/slots") ? "create" : a.endsWith("/context") ? "context" : "send"), e.post(a, r, n()))
  };
}
async function Io(e, t) {
  const { workspace: n, message: a, meta: r, note: i, onConversation: o, openTurn: s } = t, { uid: c, path: d } = n;
  let h = "create";
  const u = Mo(e, (g) => {
    h = g;
  });
  let f = null;
  try {
    let g = t.stored;
    (!g || nn(g, n)) && (g = { key: await Us(u, c), path: d, context: "" }, o(g));
    const { key: m } = g, { context: k, turnId: b } = await Ws(u, {
      key: m,
      workspace: n,
      lastContext: g.context || void 0,
      note: i,
      message: a,
      meta: r,
      ...s ? { openTurn: async () => f = await s(m) } : {}
    }), v = { ...g, context: k };
    return o(v), { ...v, turnId: b };
  } catch (g) {
    throw new Ot(h, g, f);
  }
}
async function ka(e, t) {
  const n = await e.get(
    `/api/chat/slots/${encodeURIComponent(t)}?limit=1`,
    { signal: AbortSignal.timeout(1e4) }
  ), a = Array.isArray(n == null ? void 0 : n.messages) && n.messages.length > 0 || (n == null ? void 0 : n.has_more) === !0;
  return { key: t, running: js(n), hasMessages: a, error: null };
}
function Oo(e, t, n) {
  if (!e || nn(e, t)) return "start";
  const a = (n == null ? void 0 : n.key) === e.key ? n : null;
  return a != null && a.hasMessages ? "embed" : e.context ? a ? "embed" : "checking" : "start";
}
const Lo = 2e4;
function Bo(e, t, n) {
  return t.key !== e.key || t.running !== !1 ? !1 : e.sawRunning || n - e.sentAt >= Lo;
}
const $o = [50, 200, 500];
async function Po(e, t, n, a) {
  let r = { found: !1, paths: /* @__PURE__ */ new Map(), omitted: !1 };
  for (const i of $o) {
    const o = await e.get(
      `/api/chat/slots/${encodeURIComponent(t)}?limit=${i}`,
      { signal: AbortSignal.timeout(Gr) }
    );
    if (r = xo(Array.isArray(o == null ? void 0 : o.messages) ? o.messages : [], n, a), r.found || (o == null ? void 0 : o.has_more) !== !0) break;
  }
  return r;
}
const Uo = 1e4, jo = 3e3;
function Wo(e, t) {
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
async function Yr(e, t, n) {
  let a = [], r = !0;
  try {
    const i = await Po(e, t.key, n, t.marker);
    i.found && (a = i.paths.get(t.workspaceId) ?? [], r = i.omitted);
  } catch {
  }
  try {
    await Jr(e, t.workspaceId, t.turnId, a, r);
  } catch {
  }
}
async function Ho(e, t, n, a = {}) {
  const { signal: r, tailMs: i = Uo, refetchMs: o = jo, now: s = Date.now, sleep: c = Wo } = a, d = a.stoppedAt ?? s();
  await Yr(e, t, n), r == null || r.throwIfAborted(), await c(d + i - s(), r), r == null || r.throwIfAborted();
  const h = await ga(e, t.workspaceId, t.turnId);
  return h.changes.length || o <= 0 ? h : (await c(o, r), r == null || r.throwIfAborted(), ga(e, t.workspaceId, t.turnId));
}
function Jo(e, t) {
  return `${e.replace(/\/+$/, "")}/${t}`;
}
const Vr = [
  "What on the board needs my attention next?",
  "Find my open TODOs and group them by theme.",
  "Create a ticket for something I need to do: "
];
function Ko(e, t) {
  return !e.trim() || Vr.some((n) => n === e) ? t : `${e.trimEnd()}

${t}`;
}
const Zo = 2e3, zn = 3;
function qa(e) {
  let t = 0, n = 0, a = 0;
  for (let i = 0; i < e.length; i++) {
    const o = e.charCodeAt(i);
    o === 13 ? e.charCodeAt(i + 1) === 10 ? (t++, i++) : a++ : o === 10 && n++;
  }
  const r = (t ? 1 : 0) + (n ? 1 : 0) + (a ? 1 : 0);
  return r === 0 ? "none" : r > 1 ? "mixed" : t ? "CRLF" : n ? "LF" : "CR";
}
function Go(e) {
  return e.charCodeAt(0) === 65279 ? e.slice(1) : e;
}
function $n(e) {
  const t = Go(e).replace(/\r\n?/g, `
`);
  if (t === "") return [];
  const n = t.split(`
`);
  return n[n.length - 1] === "" && n.pop(), n;
}
function Xo(e, t, n) {
  const a = e.length, r = t.length;
  if (a === 0) return t.map(() => "add");
  if (r === 0) return e.map(() => "del");
  const i = Math.min(a + r, n), o = i + 1, s = new Int32Array(2 * i + 3), c = [];
  let d = -1;
  for (let g = 0; g <= i && d < 0; g++) {
    c.push(s.slice(o - g, o + g + 1));
    for (let m = -g; m <= g; m += 2) {
      let k = m === -g || m !== g && s[o + m - 1] < s[o + m + 1] ? s[o + m + 1] : s[o + m - 1] + 1, b = k - m;
      for (; k < a && b < r && e[k] === t[b]; )
        k++, b++;
      if (s[o + m] = k, k >= a && b >= r) {
        d = g;
        break;
      }
    }
  }
  if (d < 0) return null;
  const h = [];
  let u = a, f = r;
  for (let g = d; g > 0; g--) {
    const m = c[g], k = u - f, b = k === -g || k !== g && m[k - 1 + g] < m[k + 1 + g] ? k + 1 : k - 1, v = m[b + g], q = v - b;
    for (; u > v && f > q; )
      h.push("same"), u--, f--;
    h.push(u === v ? "add" : "del"), u = v, f = q;
  }
  for (; u > 0 && f > 0; )
    h.push("same"), u--, f--;
  return h.reverse();
}
function Yo(e, t) {
  const n = [], a = e.charCodeAt(0) === 65279, r = t.charCodeAt(0) === 65279;
  a !== r && n.push(r ? "Byte order mark added" : "Byte order mark removed");
  const i = qa(e), o = qa(t);
  i !== o && i !== "none" && o !== "none" && n.push(`Line endings changed from ${i} to ${o}`);
  const s = (c) => /[\r\n]$/.test(c);
  return e !== "" && t !== "" && s(e) !== s(t) && n.push(s(t) ? "Final newline added" : "Final newline removed"), n;
}
function Vo(e, t, n = Zo) {
  const a = Yo(e, t), r = $n(e), i = $n(t);
  let o = 0;
  for (; o < r.length && o < i.length && r[o] === i[o]; ) o++;
  let s = 0;
  for (; s < r.length - o && s < i.length - o && r[r.length - 1 - s] === i[i.length - 1 - s]; ) s++;
  const c = Xo(r.slice(o, r.length - s), i.slice(o, i.length - s), n);
  if (!c) return { tooDifferent: !0, notes: a };
  const d = [...Array(o).fill("same"), ...c, ...Array(s).fill("same")], h = [];
  let u = 0, f = 0, g = 0, m = 0;
  for (const v of d)
    v === "same" ? (h.push({ kind: "same", text: r[u], oldLine: u + 1, newLine: f + 1 }), u++, f++) : v === "del" ? (h.push({ kind: "del", text: r[u], oldLine: u + 1 }), u++, m++) : (h.push({ kind: "add", text: i[f], newLine: f + 1 }), f++, g++);
  const k = [];
  let b = 0;
  for (; b < h.length; ) {
    for (; b < h.length && h[b].kind === "same"; ) b++;
    if (b >= h.length) break;
    const v = Math.max(0, b - zn);
    let q = b, y = b;
    for (; q < h.length && q - y <= zn * 2; )
      h[q].kind !== "same" && (y = q), q++;
    const w = Math.min(h.length, y + zn + 1), E = h.slice(v, w), z = E[0];
    k.push({
      oldStart: z.oldLine ?? ya(E, "oldLine"),
      newStart: z.newLine ?? ya(E, "newLine"),
      lines: E
    }), b = w;
  }
  return { tooDifferent: !1, hunks: k, added: g, removed: m, notes: a };
}
function ya(e, t) {
  for (const n of e) if (n[t] !== void 0) return n[t];
  return 0;
}
const Mt = 18, wa = 20, Qo = 300, el = 360;
function tl(e) {
  if (e.tooDifferent) return [];
  const t = [];
  for (const n of e.hunks) {
    const a = n.lines.filter((i) => i.kind !== "add").length, r = n.lines.filter((i) => i.kind !== "del").length;
    t.push({ kind: "hunk", text: `@@ -${n.oldStart},${a} +${n.newStart},${r} @@` });
    for (const i of n.lines) t.push({ kind: i.kind, text: i.text, oldLine: i.oldLine, newLine: i.newLine });
  }
  return t;
}
function nl(e, t, n, a = Mt) {
  const r = Math.min(n, Math.max(0, Math.floor(e / a) - wa)), i = Math.min(n, Math.ceil((e + t) / a) + wa);
  return [r, Math.max(r, i)];
}
const al = { same: " ", add: "+", del: "−", hunk: "", plain: "" }, xa = { same: "", add: "Added: ", del: "Removed: ", hunk: "", plain: "" };
function rl({ row: e }) {
  return /* @__PURE__ */ p("div", { className: "qz-diff-row", "data-kind": e.kind, style: { height: Mt }, children: [
    e.kind !== "hunk" && e.kind !== "plain" && /* @__PURE__ */ p(Se, { children: [
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.oldLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-sign", "aria-hidden": "true", children: al[e.kind] })
    ] }),
    e.kind === "plain" && /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
    /* @__PURE__ */ p("span", { className: "qz-diff-text", children: [
      xa[e.kind] && /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: xa[e.kind] }),
      e.text || " "
    ] })
  ] });
}
function kn({ rows: e, label: t, height: n = el }) {
  const [a, r] = A(0), i = e.length > Qo, o = Math.min(n, e.length * Mt + 2), [s, c] = i ? nl(a, n, e.length) : [0, e.length];
  return /* @__PURE__ */ l(
    "div",
    {
      className: "qz-diff qz-mono",
      role: "region",
      "aria-label": t,
      tabIndex: 0,
      style: { maxHeight: n, height: i ? n : o },
      onScroll: i ? (h) => r(h.currentTarget.scrollTop) : void 0,
      children: /* @__PURE__ */ l("div", { className: "qz-diff-body", style: i ? { height: e.length * Mt, position: "relative" } : void 0, children: /* @__PURE__ */ l("div", { style: i ? { position: "absolute", top: s * Mt, left: 0, minWidth: "100%" } : void 0, children: e.slice(s, c).map((h, u) => /* @__PURE__ */ l(rl, { row: h }, s + u)) }) })
    }
  );
}
function _a(e) {
  return $n(e).map((t, n) => ({ kind: "plain", text: t, newLine: n + 1 }));
}
function Qr({ oldText: e, newText: t, diff: n, label: a = "Changes", height: r }) {
  const i = Pe(() => n ?? Vo(e, t), [n, e, t]), o = Pe(() => tl(i), [i]);
  return /* @__PURE__ */ p("div", { className: "qz-diff-view qz-stack", children: [
    i.notes.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-diff-notes qz-muted", children: i.notes.map((s) => /* @__PURE__ */ l("li", { children: s }, s)) }),
    i.tooDifferent ? /* @__PURE__ */ p(Se, { children: [
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Too different to compare, showing both versions." }),
      /* @__PURE__ */ p("div", { className: "qz-diff-both", children: [
        /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "Before" }),
          /* @__PURE__ */ l(kn, { rows: _a(e), label: `${a}: before`, height: r })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "After" }),
          /* @__PURE__ */ l(kn, { rows: _a(t), label: `${a}: after`, height: r })
        ] })
      ] })
    ] }) : o.length === 0 ? /* @__PURE__ */ l("p", { className: "qz-muted", children: "No line changes." }) : /* @__PURE__ */ l(kn, { rows: o, label: `${a}: ${i.added} added, ${i.removed} removed`, height: r })
  ] });
}
const il = {
  gem: /* @__PURE__ */ l("path", { d: "M8 4h8l4.5 5L12 21 3.5 9 8 4Zm-4.5 5h17M8 4l1 5 3 12 3-12 1-5" }),
  chat: /* @__PURE__ */ l("path", { d: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" }),
  close: /* @__PURE__ */ l("path", { d: "M6 6l12 12M18 6 6 18" }),
  board: /* @__PURE__ */ p(Se, { children: [
    /* @__PURE__ */ l("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M9 4v16m6-16v16M6 8h.1M12 8h.1m6 0h.1" })
  ] }),
  checklist: /* @__PURE__ */ l("path", { d: "m3 6 2 2 3-4m3 3h10M3 13l2 2 3-4m3 3h10M3 20h5m3 0h10" }),
  settings: /* @__PURE__ */ p(Se, { children: [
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
  more: /* @__PURE__ */ p(Se, { children: [
    /* @__PURE__ */ l("circle", { cx: "5", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "12", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "19", cy: "12", r: "1" })
  ] }),
  copy: /* @__PURE__ */ p(Se, { children: [
    /* @__PURE__ */ l("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M16 4H6a2 2 0 0 0-2 2v10" })
  ] }),
  search: /* @__PURE__ */ p(Se, { children: [
    /* @__PURE__ */ l("circle", { cx: "10.5", cy: "10.5", r: "5.5" }),
    /* @__PURE__ */ l("path", { d: "m15 15 5 5" })
  ] }),
  up: /* @__PURE__ */ l("path", { d: "m6 14 6-6 6 6" }),
  down: /* @__PURE__ */ l("path", { d: "m6 10 6 6 6-6" }),
  check: /* @__PURE__ */ l("path", { d: "m5 12 4 4L19 6" }),
  edit: /* @__PURE__ */ l("path", { d: "m14 6 4 4M4 20l4.7-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z" }),
  minus: /* @__PURE__ */ l("path", { d: "M5 12h14" }),
  back: /* @__PURE__ */ l("path", { d: "M19 12H5m6-6-6 6 6 6" }),
  pin: /* @__PURE__ */ l("path", { d: "m16 3 5 5-3 1-3 4v3l-2 2-3-3-5 5m5-5-4-4 2-2h3l4-3 1-3Z" })
};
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
      children: il[e]
    }
  );
}
function Ne({ failure: e }) {
  const t = X(null);
  return se(() => {
    var n, a;
    e && ((a = (n = t.current) == null ? void 0 : n.scrollIntoView) == null || a.call(n, { block: "nearest" }));
  }, [e]), e ? /* @__PURE__ */ l("div", { ref: t, role: "alert", className: "qz-notice qz-error", "data-code": e.code, children: e.message }) : null;
}
function sl({ label: e, icon: t = "more", children: n }) {
  const [a, r] = A(!1), i = X(null);
  return se(() => {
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
function Ca(e) {
  return e instanceof Element && !!e.closest('[role="alertdialog"]');
}
function ot({ label: e, onCancel: t, className: n = "qz-notice qz-stack", children: a }) {
  const r = X(null), i = X(t);
  return i.current = t, se(() => {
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
function ei() {
  try {
    return window.localStorage;
  } catch {
    return;
  }
}
function Qn() {
  const [e, t] = A(() => typeof document > "u" || document.visibilityState !== "hidden");
  return se(() => {
    const n = () => t(document.visibilityState !== "hidden");
    return document.addEventListener("visibilitychange", n), () => document.removeEventListener("visibilitychange", n);
  }, []), e;
}
const ol = !0, Na = 2 * 1024 * 1024, ll = 50;
function cl(e) {
  const t = Ae(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content (too large, pruned, or history was off)." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function Ea(e) {
  return e.added === null || e.removed === null ? "" : `+${e.added} −${e.removed}`;
}
function dl(e) {
  return e.prevHash === null && e.hash === null ? "created and deleted" : e.prevHash === null ? "created" : e.hash === null ? "deleted" : "";
}
function ul() {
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
const hl = {
  restored: "Undone",
  conflict: "Not undone: the note changed since",
  failed: "Undo failed",
  skipped: "Nothing to undo"
};
function pl({ api: e, workspaceId: t, change: n, showDiff: a, lint: r, outcome: i, busy: o, onOpen: s, onUndo: c }) {
  const [d, h] = A(!1), [u, f] = A(null), g = X(!1), [m, k] = A(!1), b = `qz-change-${n.firstVersionId}`;
  se(() => {
    if (!d || g.current) return;
    if (g.current = !0, n.prevHash && !n.beforeAvailable || n.hash && !n.afterAvailable) {
      f({ state: "unavailable", message: "Quartizo did not keep the content of one side (too large, pruned, or history was off), so there is no diff." });
      return;
    }
    let E = !1, z = !1;
    f({ state: "loading" });
    const D = (_) => _ ? Kr(e, t, n.path, _).then((N) => N.content) : Promise.resolve("");
    return Promise.all([D(n.prevHash), D(n.hash)]).then(([_, N]) => {
      E || (z = !0, _.length > Na || N.length > Na ? f({ state: "unavailable", message: "This note is too large to compare here." }) : f({ state: "ready", oldText: _, newText: N }));
    }, (_) => {
      E || (z = !0, f({ state: "unavailable", message: cl(_) }));
    }), () => {
      E = !0, z || (g.current = !1);
    };
  }, [e, n, d, t]);
  const v = dl(n), q = r ?? [], y = (i == null ? void 0 : i.status) === "restored", w = !y && !(n.prevHash === null && n.hash === null);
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
          onClick: () => h((E) => !E),
          children: /* @__PURE__ */ l(ne, { name: d ? "up" : "down" })
        }
      ) : null,
      /* @__PURE__ */ l("span", { className: "qz-mono qz-change-path", title: n.path, children: n.path }),
      v && /* @__PURE__ */ l("span", { className: "qz-muted", children: v }),
      Ea(n) && /* @__PURE__ */ l("span", { className: "qz-mono qz-change-counts", "aria-label": `${n.added} lines added, ${n.removed} removed`, children: Ea(n) }),
      q.length > 0 && /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button qz-change-lint",
          "data-variant": "quiet",
          "aria-expanded": m,
          "aria-label": `${q.length} ${q.length === 1 ? "problem" : "problems"} found in ${n.path}`,
          title: "Problems found in this note",
          onClick: () => k((E) => !E),
          children: /* @__PURE__ */ l(ul, {})
        }
      ),
      /* @__PURE__ */ p("span", { className: "qz-change-actions", children: [
        n.hash !== null && !y && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: s, children: "Open in Notes" }),
        w && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: o, onClick: c, children: "Undo this note" })
      ] })
    ] }),
    n.summaries.length > 0 && /* @__PURE__ */ l("p", { className: "qz-muted qz-change-summary", children: n.summaries.join(" · ") }),
    i && /* @__PURE__ */ p("p", { className: "qz-change-outcome", "data-status": i.status, role: "status", children: [
      hl[i.status],
      i.status === "failed" && i.message ? `: ${i.message}` : ""
    ] }),
    m && q.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-change-findings", children: q.map((E, z) => /* @__PURE__ */ p("li", { "data-severity": E.severity, children: [
      /* @__PURE__ */ p("span", { className: "qz-mono", children: [
        E.line,
        ":",
        E.col
      ] }),
      " ",
      E.message,
      " ",
      /* @__PURE__ */ p("span", { className: "qz-muted", children: [
        "(",
        E.code,
        ")"
      ] })
    ] }, z)) }),
    a && d && /* @__PURE__ */ l("div", { id: b, className: "qz-change-diff", children: !u || u.state === "loading" ? /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading diff…" }) : u.state === "unavailable" ? /* @__PURE__ */ l("p", { className: "qz-muted", children: u.message }) : /* @__PURE__ */ l(Qr, { oldText: u.oldText, newText: u.newText, label: n.path }) })
  ] });
}
function fl({
  api: e,
  workspaceId: t,
  workspaceName: n,
  data: a,
  showDiff: r = ol,
  onOpenNote: i,
  onClose: o
}) {
  const s = X(null), c = X(o);
  c.current = o;
  const [d, h] = A({}), [u, f] = A(!1), [g, m] = A(""), [k, b] = A(null), [v, q] = A({});
  se(() => {
    var $;
    const x = s.current;
    if (!x) return;
    const R = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return x.open || ($ = x.showModal) == null || $.call(x), () => {
      x.open && x.close(), R != null && R.isConnected && R.focus();
    };
  }, []), se(() => {
    let x = !1;
    const R = a.changes.filter(($) => $.hash !== null).slice(0, ll);
    return (async () => {
      for (const $ of R)
        try {
          const L = await mo(e, t, $.path);
          if (x) return;
          L.findings.length && q((T) => ({ ...T, [$.path]: L.findings }));
        } catch (L) {
          const T = Ae(L);
          if (x || T.status === 404 && !T.code) return;
        }
    })(), () => {
      x = !0;
    };
  }, [e, a, t]);
  const y = a.changes.filter((x) => za(x) === "agent"), w = a.changes.filter((x) => za(x) !== "agent"), E = y.filter((x) => {
    var R;
    return ((R = d[x.path]) == null ? void 0 : R.status) !== "restored";
  }), z = (x) => Zr(e, t, x.path, x.hash, x.expectedHash), D = async (x) => {
    f(!0), m("");
    try {
      const R = await Ao(x, z);
      h(($) => ({ ...$, ...Object.fromEntries(R.map((L) => [L.path, L])) })), m(So(R));
    } finally {
      f(!1);
    }
  }, _ = (x, R) => {
    const $ = x.filter(Co).map((L) => L.path);
    $.length ? b({ label: R, files: $, run: () => void D(x) }) : D(x);
  }, N = (x) => /* @__PURE__ */ l(
    pl,
    {
      api: e,
      workspaceId: t,
      change: x,
      showDiff: r,
      lint: v[x.path],
      outcome: d[x.path],
      busy: u,
      onOpen: () => i(x.path),
      onUndo: () => _([x], `Undo ${x.path}`)
    },
    x.path
  );
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: s,
      className: "qz-changes-dialog",
      "aria-labelledby": "qz-changes-title",
      onCancel: (x) => {
        x.preventDefault(), k || c.current();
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
        y.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-labelledby": "qz-changes-agent", children: [
          /* @__PURE__ */ p("div", { className: "qz-changes-group", children: [
            /* @__PURE__ */ l("h3", { id: "qz-changes-agent", children: "Notes agent" }),
            /* @__PURE__ */ l(
              "button",
              {
                type: "button",
                className: "qz-button",
                disabled: u || E.length === 0,
                onClick: () => _(E, "Undo all of the Notes agent’s changes"),
                children: "Undo all"
              }
            )
          ] }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: y.map(N) })
        ] }),
        w.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-labelledby": "qz-changes-during", children: [
          /* @__PURE__ */ l("h3", { id: "qz-changes-during", children: "Changed while the Notes agent was working" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "These may be the Notes agent’s shell commands, or edits made elsewhere (Kiro Notes, an editor, sync). Undo all leaves them alone." }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: w.map(N) })
        ] }),
        a.changes.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No notes changed." }),
        /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", "aria-live": "polite", children: u ? "Undoing…" : g }),
        k && /* @__PURE__ */ p(ot, { label: k.label, onCancel: () => b(null), children: [
          /* @__PURE__ */ l("p", { children: k.files.length === 1 ? "This note was created during the turn. Undoing deletes it:" : "These notes were created during the turn. Undoing deletes them:" }),
          /* @__PURE__ */ l("ul", { children: k.files.map((x) => /* @__PURE__ */ l("li", { className: "qz-mono", children: x }, x)) }),
          /* @__PURE__ */ p("div", { className: "qz-actions", children: [
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: () => {
              const x = k;
              b(null), x.run();
            }, children: k.files.length === 1 ? "Delete and undo" : "Delete them and undo" }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => b(null), children: "Cancel" })
          ] })
        ] })
      ] })
    }
  );
}
const gl = 5e3, Ra = "That Conversation was deleted in KiroCrew. Your next message starts a new one.";
function ml({ workspaces: e, workspaceId: t, active: n, ready: a, onSettings: r, ...i }) {
  const o = X(/* @__PURE__ */ new Set()), s = e == null ? void 0 : e.find((c) => c.id === t);
  return n && a && s && o.current.add(s.uid), !e || !a ? /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: e ? "Loading preferences…" : "Loading folders…" }) : s ? /* @__PURE__ */ l(Se, { children: e.filter((c) => o.current.has(c.uid)).map((c) => /* @__PURE__ */ l("div", { hidden: c !== s, children: /* @__PURE__ */ l(bl, { ...i, workspace: c, workspaces: e, active: n && c === s }) }, c.uid)) }) : /* @__PURE__ */ p("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Connect a notes folder" }),
    /* @__PURE__ */ l("p", { children: "The Notes agent works in one Workspace at a time. Connect a folder of Markdown files to start." }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: r, children: "Connect a folder" })
  ] });
}
function bl({
  api: e,
  active: t,
  workspace: n,
  workspaces: a,
  conversations: r,
  onPreferencesChange: i,
  notes: o,
  onNoteDone: s,
  unsavedNotes: c,
  onOpenNote: d
}) {
  var j, ye;
  const { uid: h } = n, u = Qn(), f = r[h], g = o[h], [m, k] = A(""), [b, v] = A(!1), [q, y] = A(null), [w, E] = A(null), [z, D] = A(""), [_, N] = A(0), [x, R] = A(!1), [$, L] = A(!1), [T, M] = A(null), [C, P] = A(!1), [I, K] = A(!1), V = X(null), Y = X(0), te = X(null), de = X(null), pe = X(null), me = X(!1), H = X(0), ze = X(Promise.resolve()), le = X(null), O = X({ workspace: n, stored: f, note: g });
  It(() => {
    O.current = { workspace: n, stored: f, note: g };
  });
  const ae = X([]);
  ae.current = a.filter((F) => F.companion).map((F) => ({ workspaceId: F.id, root: F.path }));
  const Ee = Le((F) => {
    F && (V.current === F && (V.current = null), Yr(e, F, ae.current));
  }, [e]);
  se(() => () => {
    var F;
    return (F = te.current) == null ? void 0 : F.abort();
  }, []);
  const Ke = X(() => {
  });
  Ke.current = (F) => {
    var ge;
    const G = V.current;
    if (!G || F.key !== G.key) return;
    if (F.running === !0) {
      G.sawRunning = !0;
      return;
    }
    const oe = Date.now();
    if (!Bo(G, F, oe)) return;
    V.current = null, K(!1);
    const B = Y.current;
    (ge = te.current) == null || ge.abort();
    const Q = new AbortController();
    te.current = Q, Ho(e, G, ae.current, { stoppedAt: oe, signal: Q.signal }).then((Te) => {
      te.current === Q && (te.current = null), !(Q.signal.aborted || Y.current !== B || !Te.changes.length) && M({ workspaceId: G.workspaceId, data: Te });
    }, () => {
    });
  };
  const ue = Oo(f, n, w), fe = f && !nn(f, n) ? f.key : null, ve = (w == null ? void 0 : w.key) === fe ? w : null, Be = Le((F) => {
    O.current = { ...O.current, stored: F }, i({ conversations: { [h]: F } });
  }, [i, h]), Ue = Le((F) => {
    var G, oe;
    ((G = O.current.stored) == null ? void 0 : G.key) === F && (((oe = V.current) == null ? void 0 : oe.key) === F && (Ee(V.current), K(!1)), E(null), R(!1), Be({ key: "", path: O.current.workspace.path, context: "" }));
  }, [Ee, Be]);
  se(() => {
    if (!t && !I || !u || !fe) return;
    let F = !1, G;
    const oe = async () => {
      if (!H.current)
        try {
          const B = await ka(e, fe);
          if (F) return;
          H.current || (E(B), Ke.current(B));
        } catch (B) {
          if (F) return;
          const Q = Ln(B);
          if (!H.current) {
            if (Q.kind === "not_found") {
              Ue(fe), D(Ra);
              return;
            }
            E((ge) => ({ key: fe, running: null, hasMessages: (ge == null ? void 0 : ge.key) === fe && ge.hasMessages, error: Q }));
          }
        }
      F || (G = setTimeout(() => void oe(), gl));
    };
    return oe(), () => {
      F = !0, clearTimeout(G);
    };
  }, [t, e, Ue, fe, _, I, u]), se(() => {
    var F;
    me.current && (me.current = !1, t && ((F = ue === "embed" ? pe.current : de.current) == null || F.focus()));
  }, [t, ue, fe]);
  const re = async (F, G, oe) => {
    var Qe;
    const { workspace: B, stored: Q, note: ge } = O.current;
    y((Ie) => Ie && F.includes(Ie.message) ? null : Ie), D(""), Y.current += 1, (Qe = te.current) == null || Qe.abort(), te.current = null, M(null), P(!1), Ee(V.current);
    const Te = !!B.companion && B.keepHistory !== !1, je = (Ie, Re) => {
      V.current = { turnId: Ie, workspaceId: B.id, key: Re, marker: { sendId: G == null ? void 0 : G.sendId, message: F }, sentAt: Date.now(), sawRunning: !1 }, K(!0);
    };
    let $e = (Q == null ? void 0 : Q.key) ?? "";
    try {
      if (oe && ((Q == null ? void 0 : Q.key) !== oe || nn(Q, B))) throw Do();
      const Ie = await Io(e, {
        workspace: B,
        stored: Q,
        message: F,
        meta: G,
        note: ge === void 0 ? void 0 : Jo(B.path, ge),
        openTurn: Te ? (Re) => go(e, B.id, Re, { signal: AbortSignal.timeout(Ur) }).then((He) => He.turnId) : void 0,
        onConversation: (Re) => {
          var He;
          Re.context && ((He = O.current.stored) == null ? void 0 : He.key) !== Re.key || ($e = Re.key, Be(Re));
        }
      });
      Ie.turnId && je(Ie.turnId, Ie.key), E({ key: Ie.key, running: !0, hasMessages: !0, error: null }), y((Re) => Re && F.includes(Re.message) ? null : Re), k((Re) => Re.trim() === F ? "" : Re), ge !== void 0 && s(h, ge);
    } catch (Ie) {
      const Re = Fo(Ie), He = Ie instanceof Ot ? Ie.turnId : null;
      throw He && (Re.uncertain && $e ? je(He, $e) : Jr(e, B.id, He, [], !1).catch(() => {
      })), Re.kind === "not_found" ? (Ue(oe ?? $e), le.current = { message: F, meta: G }, k(F), D(Ra)) : y({ message: F, meta: G, failure: Re }), Ie;
    }
  }, We = (F, G, oe = null) => {
    H.current += 1, v(!0);
    const B = ze.current.then(() => re(F, G, oe)).finally(() => {
      H.current -= 1, H.current || v(!1), N((Q) => Q + 1);
    });
    return ze.current = B.catch(() => {
    }), B;
  }, be = () => {
    var oe;
    const F = m.trim();
    if (!F || H.current) return;
    const G = ((oe = le.current) == null ? void 0 : oe.message) === F ? le.current.meta : void 0;
    We(F, G).then(() => {
      le.current = null, k(""), me.current = !0;
    }, () => {
    });
  }, he = () => {
    !q || H.current || (ue === "embed" ? We(q.message, q.meta, fe).catch(() => {
    }) : be());
  }, Me = (F) => {
    F.key !== "Enter" || F.shiftKey || F.nativeEvent.isComposing || F.keyCode === 229 || (F.preventDefault(), be());
  }, qe = async () => {
    var F;
    if (!(!fe || $ || H.current)) {
      L(!0);
      try {
        const G = await ka(e, fe);
        if (G.running) {
          E(G), R(!1), D("The agent is still working. Wait for it to finish, then start a new chat.");
          return;
        }
      } catch (G) {
        const oe = Ln(G);
        if (oe.kind !== "not_found" && (ve == null ? void 0 : ve.running) !== null) {
          E({ key: fe, running: null, hasMessages: (ve == null ? void 0 : ve.hasMessages) ?? !1, error: oe });
          return;
        }
      } finally {
        L(!1);
      }
      H.current || ((F = O.current.stored) == null ? void 0 : F.key) !== fe || (me.current = !0, y(null), D(""), k(""), le.current = null, Ue(fe));
    }
  }, ke = (F) => {
    const G = Pr(F, a.map((oe) => ({ id: oe.id, path: oe.path, companion: !!oe.companion })));
    if (!G) {
      D("Quartizo can only open Markdown notes inside a connected Workspace.");
      return;
    }
    D(""), d(G);
  }, Fe = ((j = ve == null ? void 0 : ve.error) == null ? void 0 : j.kind) === "permission", U = !!ve && ve.running === null, Z = b || (ve == null ? void 0 : ve.running) === !0, ie = g !== void 0 && c.has(`${n.id}:${g}`), S = `The Notes agent is given this folder’s path, ${n.path}, and its board columns.`, ee = /* @__PURE__ */ p("div", { className: "qz-chat-above", children: [
    T && /* @__PURE__ */ p("div", { className: "qz-notice qz-chat-message qz-chat-changes", role: "status", children: [
      /* @__PURE__ */ p("span", { children: [
        "Changed ",
        T.data.changes.length,
        " ",
        T.data.changes.length === 1 ? "note" : "notes",
        T.data.turn.omitted && /* @__PURE__ */ l("span", { className: "qz-muted", children: " (KiroCrew listed only some of the files)" }),
        " · ",
        /* @__PURE__ */ l("button", { type: "button", className: "qz-link-button", onClick: () => P(!0), children: "Review" })
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss changed notes",
          onClick: () => {
            P(!1), M(null);
          },
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    z && /* @__PURE__ */ p("div", { className: "qz-notice qz-chat-message", role: "status", children: [
      /* @__PURE__ */ l("span", { children: z }),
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
    q && /* @__PURE__ */ p("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": q.failure.kind, children: [
      /* @__PURE__ */ l("p", { children: q.failure.message }),
      ue === "embed" && /* @__PURE__ */ l("blockquote", { className: "qz-chat-failed", "aria-label": "Unconfirmed message", children: q.message }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: b || ue !== "embed" && !m.trim(), onClick: he, children: "Retry" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: b, onClick: () => y(null), children: "Dismiss" })
      ] })
    ] }),
    g !== void 0 && /* @__PURE__ */ p("div", { className: "qz-stack qz-chat-note", children: [
      /* @__PURE__ */ p("div", { className: "qz-chat-chip", children: [
        /* @__PURE__ */ l(ne, { name: "note" }),
        /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: g, children: g }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            disabled: b,
            "aria-label": `Remove ${g} from the next message`,
            title: "Remove note",
            onClick: () => s(h, g),
            children: /* @__PURE__ */ l(ne, { name: "close" })
          }
        )
      ] }),
      ie && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "This note has unsaved changes. The agent sees only what is saved on disk." })
    ] })
  ] });
  return /* @__PURE__ */ p("section", { className: "qz-chat qz-stack", "aria-label": `Chat in ${n.name}`, children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ p("p", { className: "qz-chat-workspace", title: S, children: [
        "Working in ",
        /* @__PURE__ */ l("strong", { children: n.name }),
        /* @__PURE__ */ p("span", { className: "qz-visually-hidden", children: [
          ". ",
          S
        ] })
      ] }),
      fe && /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: Z || $ || x,
          title: Z ? "Wait for the agent to finish before starting a new chat" : "Start a new Conversation in this Workspace",
          onClick: () => R(!0),
          children: [
            /* @__PURE__ */ l(ne, { name: "plus" }),
            "New chat"
          ]
        }
      )
    ] }),
    x && fe && /* @__PURE__ */ p(ot, { label: "Start a new Conversation", onCancel: () => R(!1), children: [
      /* @__PURE__ */ p("p", { children: [
        "Start a new Conversation in ",
        n.name,
        "? The current one stays in KiroCrew’s chat list."
      ] }),
      U && /* @__PURE__ */ l("p", { role: "status", children: "Quartizo can’t check whether the agent is still working. If it is, it keeps working in the old Conversation." }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: Z || $,
            onClick: () => void qe(),
            children: "Start new chat"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: $, onClick: () => R(!1), children: "Cancel" })
      ] })
    ] }),
    C && T && /* @__PURE__ */ l(
      fl,
      {
        api: e,
        workspaceId: T.workspaceId,
        workspaceName: ((ye = a.find((F) => F.id === T.workspaceId)) == null ? void 0 : ye.name) ?? n.name,
        data: T.data,
        onOpenNote: (F) => {
          P(!1), d({ workspaceId: T.workspaceId, path: F });
        },
        onClose: () => P(!1)
      }
    ),
    Fe ? /* @__PURE__ */ p("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": "permission", children: [
      /* @__PURE__ */ l("p", { children: Xr }),
      /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => N((F) => F + 1), children: "Check again" }) })
    ] }) : U && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "Quartizo can’t check whether the agent is still working. You can start a new chat, but a running reply would continue in the old Conversation." }),
    ue === "checking" && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading Conversation…" }),
    ue === "embed" && fe && !Fe && /* @__PURE__ */ l(
      "div",
      {
        ref: pe,
        className: "qz-chat-embed qz-panel-surface",
        role: "region",
        "aria-label": `Conversation in ${n.name}`,
        tabIndex: -1,
        children: /* @__PURE__ */ l(
          _s,
          {
            slotKey: fe,
            agent: Gn,
            frameless: !0,
            startAtBottom: !0,
            onFileOpen: ke,
            aboveComposer: ee,
            placeholder: `Message the Notes agent in ${n.name}`,
            onSend: (F, G) => We(F, G, fe)
          },
          fe
        )
      }
    ),
    ue === "start" && /* @__PURE__ */ p("div", { className: "qz-chat-start", children: [
      /* @__PURE__ */ p("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "chat" }) }),
        /* @__PURE__ */ l("h2", { children: "Chat with the Notes agent" }),
        /* @__PURE__ */ l("p", { children: "Ask about the notes, tickets and TODOs in this Workspace." }),
        /* @__PURE__ */ l("div", { className: "qz-actions qz-chat-suggestions", role: "group", "aria-label": "Suggestions", children: Vr.map((F) => /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: b, onClick: () => {
          var G;
          k((oe) => Ko(oe, F)), (G = de.current) == null || G.focus();
        }, children: F.replace(/: $/, "…") }, F)) })
      ] }),
      ee,
      /* @__PURE__ */ p("form", { className: "qz-chat-composer qz-panel-surface", onSubmit: (F) => {
        F.preventDefault(), be();
      }, children: [
        /* @__PURE__ */ l(
          "textarea",
          {
            ref: de,
            className: "qz-input",
            rows: 3,
            value: m,
            readOnly: b,
            "aria-label": `Message the Notes agent in ${n.name}`,
            placeholder: "Ask the Notes agent… (Shift+Enter for a new line)",
            onChange: (F) => k(F.target.value),
            onKeyDown: Me
          }
        ),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", role: "status", children: b ? "Sending…" : "" }),
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: b || !m.trim(), children: "Send" })
        ] })
      ] })
    ] })
  ] });
}
function ti({ workspace: e, variant: t, onAsk: n }) {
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
const ni = "/md-notebook";
function vl(e) {
  return (e.split("/").pop() ?? e).replace(/\.md$/i, "");
}
const qn = "#6757c7", ai = {
  headingColor: "theme",
  headingLines: "theme",
  lineColor: "theme"
};
function ft(e) {
  return e === "accent" ? "accent" : typeof e == "string" && /^#[\da-f]{6}$/i.test(e) ? e : "theme";
}
function ri(e) {
  return e === "all" || e === "none" ? e : "theme";
}
function ht(e) {
  if (e !== "theme")
    return e === "accent" ? "var(--qz-accent)" : e;
}
function yn(e) {
  const t = e / 255;
  return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4;
}
function Pn(e, t, n) {
  return 0.2126 * yn(e) + 0.7152 * yn(t) + 0.0722 * yn(n);
}
function zl(e) {
  if (!e.startsWith("#")) return;
  const t = parseInt(e.slice(1, 3), 16), n = parseInt(e.slice(3, 5), 16), a = parseInt(e.slice(5, 7), 16);
  return Pn(t, n, a) >= Math.sqrt(1.05 * 0.05) - 0.05 ? "#000" : "#fff";
}
const kl = 1500, ql = 3e3;
function ii(e, t, n) {
  const [a, r] = A(null), [i, o] = A(null);
  return se(() => {
    if (!t) return;
    let s = !1;
    return un(e).then((c) => {
      s || (r(c.workspaces.filter((d) => d.workspace.companion)), o(c.available ? null : { message: c.error ?? "The Markdown index is unavailable." }));
    }).catch((c) => !s && o(Ae(c))), () => {
      s = !0;
    };
  }, [e, t, n]), { companions: a, failure: i };
}
function si(e, t, n, a, r, i, o) {
  const s = Qn(), [c, d] = A(null), h = (c == null ? void 0 : c.key) === n ? c.data : null, [u, f] = A(null), [g, m] = A(0), [k, b] = A(!1), v = X(r), q = X(i), y = X(o);
  v.current = r, q.current = i, y.current = o, se(() => {
    d(null), f(null);
  }, [n]), se(() => {
    if (!t || !s) return;
    let z = !1, D, _, N;
    const x = async () => {
      let R = !1;
      try {
        const $ = await De(un(e));
        if (z) return;
        if (!$.available) throw new Error($.error ?? "The Markdown index is unavailable.");
        const L = $.workspaces.filter(({ workspace: I }) => I.companion), T = L.filter(({ workspace: I }) => a === void 0 || I.id === a), M = Object.fromEntries(T.map(({ workspace: I, index: K }) => [I.id, K]));
        R = T.some(({ index: I }) => I.state === "scanning");
        const C = JSON.stringify(L.map(({ workspace: I, index: K }) => [I.id, I.columnsVersion, K.indexedAt])), P = JSON.stringify(M);
        if (_ !== C) {
          const I = await De(v.current());
          if (z) return;
          d({ key: n, data: I }), _ = C, N = void 0;
        } else if (N !== P) {
          const I = y.current;
          d((K) => (K == null ? void 0 : K.key) === n ? { key: n, data: I(K.data, M) } : K), N = P;
        }
        f(null), b(!1);
      } catch ($) {
        z || (f(Ae($)), b(!1));
      }
      z || (D = setTimeout(x, R ? kl : ql));
    };
    return x(), () => {
      z = !0, clearTimeout(D);
    };
  }, [t, e, s, n, g, a]);
  const w = Le(async () => {
    b(!0);
    try {
      await De(q.current()), f(null), m((z) => z + 1);
    } catch (z) {
      f(Ae(z));
    } finally {
      b(!1);
    }
  }, []), E = Le(() => {
    b(!0), m((z) => z + 1);
  }, []);
  return { data: h, failure: u, busy: k, refresh: w, reload: E };
}
function oi({ statuses: e }) {
  const t = Date.now(), n = e.map((a) => Vs(a, t)).filter(Boolean);
  return /* @__PURE__ */ l("span", { className: "qz-index", role: "status", children: n.length > 0 && /* @__PURE__ */ p(Se, { children: [
    /* @__PURE__ */ l("span", { className: "qz-dot", "data-attention": e.some((a) => a.state === "scanning" || !!Vn(a)) }),
    n.join(" · ")
  ] }) });
}
function li({ statuses: e, names: t, onSettings: n }) {
  const a = new Set(e.map((i, o) => {
    const s = Vn(i);
    return s && (t != null && t[o]) ? `${t[o]}: ${s}` : s;
  }).filter(Boolean)), r = e.some((i) => i.state === "stale" || i.state === "error");
  return /* @__PURE__ */ l(Se, { children: [...a].map((i) => /* @__PURE__ */ p("div", { role: "note", className: "qz-notice qz-notice-action", children: [
    /* @__PURE__ */ l("span", { children: i }),
    r && n && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: n, children: "Check folders in Settings" })
  ] }, i)) });
}
function yl() {
  const [e, t] = A("");
  return se(() => {
    if (!e) return;
    const n = setTimeout(() => t(""), 4e3);
    return () => clearTimeout(n);
  }, [e]), [e, t];
}
function ci({ path: e, compact: t = !1 }) {
  const n = vl(e), [a, r] = A("idle");
  se(() => {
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
  return /* @__PURE__ */ p(Se, { children: [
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
function di({ onSettings: e }) {
  return /* @__PURE__ */ p("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Get started with Quartizo" }),
    /* @__PURE__ */ p("ol", { className: "qz-start-checklist", children: [
      /* @__PURE__ */ l("li", { children: "Add a folder of Markdown files in Settings." }),
      /* @__PURE__ */ l("li", { children: "Create a note in Notes." }),
      /* @__PURE__ */ l("li", { children: "Create a ticket or turn your note into one in Tasks." })
    ] }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: e, children: "Open Settings" })
  ] });
}
function wl(e) {
  var i;
  const t = e.active ?? !0, { companions: n, failure: a } = ii(e.api, t, e.workspaceId), r = (i = n == null ? void 0 : n.find((o) => o.workspace.id === e.workspaceId)) == null ? void 0 : i.workspace;
  return a && !n ? /* @__PURE__ */ l(Ne, { failure: a }) : n ? /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(Ne, { failure: a }),
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: /* @__PURE__ */ p("div", { children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Tasks" }),
      /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Plan and track tickets stored in your notes." })
    ] }) }),
    n.length === 0 && /* @__PURE__ */ l(di, { onSettings: e.onSettings }),
    n.length > 0 && !r && !a && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the selected folder…" }),
    n.map(({ workspace: o }) => /* @__PURE__ */ l("div", { hidden: o.id !== (r == null ? void 0 : r.id), children: /* @__PURE__ */ l(
      Nl,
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
const xl = [
  ["progress", "Checklist progress"],
  ["path", "Note path"],
  ["badges", "Ticket badges"]
];
function ui({ preferences: e, onPreferencesChange: t, workspace: n }) {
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
      xl.map(([a, r]) => /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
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
function ea(e) {
  const [t, n] = A(!1), [a, r] = A(null), i = X(!0), o = X(!1);
  se(() => (i.current = !0, () => {
    i.current = !1;
  }), []);
  const s = async (d) => {
    if (o.current) return !1;
    o.current = !0, n(!0), r(null);
    try {
      return await De(d()), i.current && e(), !0;
    } catch (h) {
      if (i.current) {
        const u = Ae(h);
        u.status === 409 && (u.message += " Refresh to review the current file, then retry your change."), (u.message.includes("timed out") || !u.status) && (u.message += " The result may be unknown; refresh and check the file before retrying."), r(u);
      }
      return !1;
    } finally {
      o.current = !1, i.current && n(!1);
    }
  }, c = Le(() => r(null), []);
  return { pending: t, failure: a, run: s, clear: c };
}
const _l = new Intl.Collator(void 0, { numeric: !0, sensitivity: "base" });
function Cl(e) {
  return e ? { "--qz-status": e } : void 0;
}
function hi({ name: e, appearance: t }) {
  const n = t && ht(t.color);
  return /* @__PURE__ */ p("span", { className: "qz-folder-label", style: n ? { "--qz-folder-label-color": n } : void 0, children: [
    n && /* @__PURE__ */ l("span", { className: "qz-folder-label-dot", "aria-hidden": "true" }),
    (t == null ? void 0 : t.emoji) && /* @__PURE__ */ l("span", { "aria-hidden": "true", children: t.emoji }),
    e
  ] });
}
function Nl(e) {
  var qe, ke, Fe, U, Z, ie;
  const { api: t, workspace: n, active: a, preferences: r } = e, i = n.id, o = Or(), { data: s, failure: c, busy: d, refresh: h, reload: u } = si(
    t,
    a,
    String(i),
    i,
    () => Gs(t, i),
    () => Yn(t, { workspaceId: i, manual: !0 }),
    (S, ee) => ({ ...S, index: ee[String(i)] ?? S.index })
  ), f = ea(u), [g, m] = yl(), k = (s == null ? void 0 : s.workspace.columns) ?? n.columns, { laneSort: b, hideEmptyLanes: v } = r, q = Pe(() => {
    const S = Ys(k, (s == null ? void 0 : s.tickets) ?? []);
    for (const ee of k)
      b[`${i}:${ee.id}`] === "title" && S[ee.id].sort((j, ye) => _l.compare(j.title, ye.title));
    return S;
  }, [k, s, b, i]), [y, w] = A(!1), E = X(null), [z, D] = A(!1);
  se(() => {
    D(!1);
  }, [v]);
  const _ = k.filter((S) => q[S.id].length === 0).length, N = [
    ...k.filter((S) => !v || z || q[S.id].length > 0),
    ...q.repair.length > 0 ? [jr] : []
  ], x = X(null), R = X(null), [$, L] = A({ start: !1, end: !1 }), T = !!s && N.length > 0;
  se(() => {
    const S = x.current;
    if (!S) return;
    const ee = () => {
      const ye = Math.abs(S.scrollLeft) > 1, F = S.scrollWidth - S.clientWidth - Math.abs(S.scrollLeft) > 1;
      L((G) => G.start === ye && G.end === F ? G : { start: ye, end: F });
    };
    ee(), S.addEventListener("scroll", ee, { passive: !0 });
    const j = typeof ResizeObserver > "u" ? null : new ResizeObserver(ee);
    return j == null || j.observe(S), () => {
      S.removeEventListener("scroll", ee), j == null || j.disconnect();
    };
  }, [T, N.length]);
  const [M, C] = A(null), [P, I] = A(null), [K, V] = A(null), Y = X(null);
  se(() => {
    var S;
    K && ((S = Y.current) == null || S.focus());
  }, [K]);
  const [te, de] = A(!1), pe = !a || !!c || d || f.pending || te || !!rt(s == null ? void 0 : s.index), [me, H] = A(""), ze = ((qe = k.find((S) => S.id === me)) == null ? void 0 : qe.id) ?? ((ke = s == null ? void 0 : s.index.maintenance) == null ? void 0 : ke[0]) ?? k[0].id, [le, O] = A(!1), [ae, Ee] = A(!1), [Ke, ue] = A(!1), fe = s ? [s.index] : [], ve = Le((S) => {
    H(S), ue(!0);
  }, []), [Be, Ue] = A(null);
  se(() => {
    var ee;
    if (!Be || pe || !s) return;
    const S = Array.from(((ee = x.current) == null ? void 0 : ee.querySelectorAll("[data-note-path]")) ?? []).find((j) => j.dataset.notePath === Be);
    S == null || S.focus(), Ue(null);
  }, [Be, pe, s]);
  const re = (S, ee, j) => {
    var F;
    if (pe || rt(s == null ? void 0 : s.index, S) || !s || (F = s.index.maintenance) != null && F.includes(ee)) return;
    const ye = b[`${i}:${ee}`] === "title";
    ye && S.lane === ee || f.run(() => Hr(t, i, co(s.tickets, S, ee, ye ? void 0 : j))).then((G) => {
      var B;
      if (!G) return;
      Ue(S.path);
      const oe = ((B = k.find((Q) => Q.id === ee)) == null ? void 0 : B.label) ?? ee;
      m(S.lane === ee ? `Reordered “${S.title}”.` : `Moved “${S.title}” to ${oe}.`);
    });
  }, We = (S) => () => {
    f.clear(), m(S), V(null), u();
  }, be = (S, ee) => {
    var F;
    const j = R.current;
    if (pe || !j || ee === "repair" || j.lane === ee && b[`${i}:${ee}`] === "title") return;
    S.preventDefault(), S.stopPropagation();
    const ye = ((F = S.target.closest("li[data-ticket-path]")) == null ? void 0 : F.getAttribute("data-ticket-path")) ?? void 0;
    C((G) => (G == null ? void 0 : G.lane) === ee && G.before === ye ? G : { lane: ee, before: ye });
  }, he = (S, ee, j) => {
    S.preventDefault(), S.stopPropagation();
    const ye = R.current;
    if (R.current = null, C(null), !ye || (j == null ? void 0 : j.path) === ye.path) return;
    const F = j && b[`${i}:${ee}`] !== "title" ? q[ee].filter((G) => G.path !== ye.path).findIndex((G) => G.path === j.path) : void 0;
    F !== void 0 && F < 0 || re(ye, ee, F);
  }, Me = (S) => {
    var B, Q;
    const ee = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"], j = S.target;
    if (!j.hasAttribute("data-lane")) return;
    const ye = Number(j.dataset.lane), F = Number(j.dataset.index);
    if (!ee.includes(S.key) || Number.isNaN(ye) || Number.isNaN(F)) return;
    let G = ye, oe = F;
    if (S.key === "ArrowUp" && (oe = Math.max(0, F - 1)), S.key === "ArrowDown" && (oe = F + 1), S.key === "Home" && (oe = 0), S.key === "End" && (oe = Number.MAX_SAFE_INTEGER), S.key === "ArrowLeft" || S.key === "ArrowRight") {
      const ge = S.key === "ArrowLeft" ? -1 : 1;
      do
        G += ge;
      while (G >= 0 && G < N.length && q[N[G].id].length === 0);
      if (G < 0 || G >= N.length) return;
    }
    oe = Math.min(oe, q[N[G].id].length - 1), S.preventDefault(), (Q = (B = x.current) == null ? void 0 : B.querySelector(`[data-lane="${G}"][data-index="${oe}"]`)) == null || Q.focus();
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
            "aria-expanded": K === "create",
            onClick: () => {
              w(!1), V(K === "create" ? null : "create");
            },
            disabled: f.pending || te,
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
            "aria-expanded": K === "promote",
            onClick: () => {
              w(!1), V(K === "promote" ? null : "promote");
            },
            disabled: f.pending || te,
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
            ref: E,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": y,
            "aria-controls": `qz-board-view-${i}`,
            onClick: () => {
              V(null), w((S) => !S);
            },
            onKeyDown: (S) => {
              S.key === "Escape" && y && (S.stopPropagation(), w(!1));
            },
            children: [
              /* @__PURE__ */ l(ne, { name: "settings" }),
              "View"
            ]
          }
        ),
        /* @__PURE__ */ l(sl, { label: "More actions", children: (S) => /* @__PURE__ */ p(Se, { children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            S(), e.onSettings();
          }, children: "Customize columns" }),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              disabled: pe,
              onClick: () => {
                S(), ue(!0);
              },
              children: "Rebalance…"
            }
          ),
          /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            S(), o(ni);
          }, children: [
            /* @__PURE__ */ l(ne, { name: "external" }),
            "Open Kiro Notes"
          ] }),
          /* @__PURE__ */ l(ti, { workspace: (s == null ? void 0 : s.workspace) ?? n, variant: "quiet", onAsk: () => {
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
        hidden: !y,
        onKeyDown: (S) => {
          var ee;
          S.key === "Escape" && (S.stopPropagation(), w(!1), (ee = E.current) == null || ee.focus());
        },
        children: /* @__PURE__ */ l(ui, { preferences: r, onPreferencesChange: e.onPreferencesChange, workspace: (s == null ? void 0 : s.workspace) ?? n })
      }
    ),
    ["create", "promote"].map((S) => /* @__PURE__ */ l("div", { hidden: K !== S, children: /* @__PURE__ */ l(Rl, { mode: S, api: t, workspace: n, columns: k, firstField: K === S ? Y : void 0, disabled: !a || !!c || d || f.pending || !!rt(s == null ? void 0 : s.index), maintenance: (s == null ? void 0 : s.index.maintenance) ?? [], onBusy: de, onChanged: We(S === "create" ? "Ticket created. It is in the first column." : "Note added to the board."), onClose: () => V(null), onMaintenanceNeeded: ve }) }, S)),
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-board-meta", children: [
      s && /* @__PURE__ */ p("span", { className: "qz-result-count", children: [
        s.tickets.length,
        " ",
        s.tickets.length === 1 ? "ticket" : "tickets"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        s && v && _ > 0 && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": z,
            onClick: () => D((S) => !S),
            children: z ? "Hide empty columns" : `Show empty columns (${_})`
          }
        ),
        /* @__PURE__ */ l(oi, { statuses: fe }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => void h(), disabled: d || f.pending, children: [
          /* @__PURE__ */ l(ne, { name: "refresh" }),
          "Refresh"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(li, { statuses: fe, names: [n.name], onSettings: e.onSettings }),
    /* @__PURE__ */ l(Ne, { failure: c }),
    /* @__PURE__ */ l(Ne, { failure: f.failure }),
    g && !f.failure && /* @__PURE__ */ p("p", { className: "qz-success", role: "status", children: [
      /* @__PURE__ */ l(ne, { name: "check" }),
      g
    ] }),
    rt(s == null ? void 0 : s.index) && s && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: rt(s.index) }),
    Ke || ((Fe = f.failure) == null ? void 0 : Fe.code) === "rank_exhausted" || ((U = f.failure) == null ? void 0 : U.code) === "maintenance_pending" || (Z = s == null ? void 0 : s.index.maintenance) != null && Z.length ? /* @__PURE__ */ p("div", { className: "qz-notice qz-stack", children: [
      /* @__PURE__ */ l("p", { children: "Rebalance a column to restore space between card positions. Progress is saved if interrupted." }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("select", { className: "qz-input", "aria-label": "Column to rebalance", value: ze, onChange: (S) => H(S.target.value), children: k.map((S) => /* @__PURE__ */ l("option", { value: S.id, children: S.label }, S.id)) }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => O(!0), disabled: !a || f.pending || !!(s != null && s.index.writeBlocked), children: "Review column…" })
      ] }),
      le && /* @__PURE__ */ p(ot, { label: "Rebalance column", className: "qz-stack", onCancel: () => O(!1), children: [
        /* @__PURE__ */ l("p", { children: "Update ordering in each note of this column? Other editors may see progress before all files finish." }),
        !!((ie = s == null ? void 0 : s.index.maintenance) != null && ie.includes(ze)) && /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l("input", { type: "checkbox", checked: ae, onChange: (S) => Ee(S.target.checked), disabled: f.pending }),
          "Keep the latest note contents and resume ordering after an external edit"
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !a || f.pending || !!(s != null && s.index.writeBlocked), onClick: () => void f.run(() => lo(t, i, ze, ae)).then((S) => {
            S && (O(!1), Ee(!1));
          }), children: "Rebalance column" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: f.pending, onClick: () => O(!1), children: "Cancel" })
        ] })
      ] })
    ] }) : null,
    P && /* @__PURE__ */ p(ot, { label: "Remove ticket", className: "qz-notice qz-stack", onCancel: () => I(null), children: [
      /* @__PURE__ */ p("p", { children: [
        "Remove “",
        P.title,
        "” from the board? Its note and TODOs will remain."
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-destructive",
            disabled: f.pending,
            onClick: () => {
              const S = P;
              I(null), f.run(() => fo(t, i, S)).then((ee) => {
                ee && m(`Removed “${S.title}” from the board. The note is untouched.`);
              });
            },
            children: "Remove ticket"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => I(null), children: "Cancel" })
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
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "primary", disabled: f.pending || te, onClick: () => V("create"), children: [
          /* @__PURE__ */ l(ne, { name: "plus" }),
          "New ticket"
        ] }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", disabled: f.pending || te, onClick: () => V("promote"), children: [
          /* @__PURE__ */ l(ne, { name: "note" }),
          "Use existing note"
        ] })
      ] })
    ] }),
    s && N.length > 0 && /* @__PURE__ */ l("p", { className: "qz-muted qz-board-hint", children: "Tip: focus a card title, then use the arrow keys to move between cards. Scroll sideways for more columns." }),
    s && N.length > 0 && /* @__PURE__ */ l("div", { className: "qz-board-wrap", "data-more-start": $.start || void 0, "data-more-end": $.end || void 0, children: /* @__PURE__ */ l("div", { ref: x, className: "qz-board", "data-density": r.boardDensity, tabIndex: 0, onKeyDown: Me, "aria-label": `Board of ${n.name}`, role: "group", children: N.map(({ id: S, label: ee, color: j }, ye) => /* @__PURE__ */ p(
      "section",
      {
        "aria-label": ee,
        className: "qz-lane",
        "data-lane-status": S,
        style: Cl(j),
        "data-drop-target": (M == null ? void 0 : M.lane) === S || void 0,
        onDragOver: (F) => be(F, S),
        onDragLeave: (F) => {
          F.relatedTarget instanceof Node && F.currentTarget.contains(F.relatedTarget) || C((G) => (G == null ? void 0 : G.lane) === S ? null : G);
        },
        onDrop: (F) => {
          S !== "repair" && he(F, S);
        },
        children: [
          /* @__PURE__ */ p("h3", { className: "qz-lane-heading", children: [
            /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
            ee,
            /* @__PURE__ */ l("span", { className: "qz-count", children: q[S].length })
          ] }),
          S === "repair" && /* @__PURE__ */ l("p", { className: "qz-lane-help qz-muted", children: "Choose a column for tickets with an old status. Open a note to fix other ticket details." }),
          q[S].length === 0 && /* @__PURE__ */ l("p", { className: "qz-lane-empty", children: "No tickets" }),
          /* @__PURE__ */ l("ul", { className: "qz-cards", children: q[S].map((F, G) => /* @__PURE__ */ l(
            "li",
            {
              "data-ticket-path": F.path,
              "data-drop-before": (M == null ? void 0 : M.lane) === S && M.before === F.path || void 0,
              draggable: !pe && !rt(s.index, F),
              onDragStart: (oe) => {
                R.current = F, oe.dataTransfer.setData("text/plain", F.path), oe.dataTransfer.effectAllowed = "move";
              },
              onDragEnd: () => {
                R.current = null, C(null);
              },
              onDrop: (oe) => {
                S !== "repair" && he(oe, S, F);
              },
              children: /* @__PURE__ */ l(
                Al,
                {
                  ticket: F,
                  lane: ye,
                  index: G,
                  columns: k,
                  onOpen: () => e.onOpenNote({ workspaceId: i, path: F.path }),
                  disabled: pe || !!rt(s.index, F),
                  maintenance: s.index.maintenance ?? [],
                  canReorder: b[`${i}:${S}`] !== "title",
                  fields: r.boardFields,
                  folder: n.name,
                  folderAppearance: r.folderAppearance[String(i)],
                  onMove: (oe, B) => re(F, oe, B),
                  onDemote: () => I(F),
                  count: q[S].length
                }
              )
            },
            F.path
          )) })
        ]
      },
      S
    )) }) })
  ] });
}
function El(e) {
  const t = e.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return t ? `tickets/${t}.md` : "";
}
function Rl(e) {
  const [t, n] = A(""), [a, r] = A(!1), [i, o] = A(""), [s, c] = A(""), [d, h] = A(""), u = (e.columns.find((M) => M.id === d) ?? e.columns[0]).id, [f, g] = A(null), [m, k] = A(null), [b, v] = A(!1), q = X(0), y = X(!0);
  se(() => (y.current = !0, () => {
    y.current = !1, q.current++;
  }), []);
  const w = ea(e.onChanged);
  se(() => (e.onBusy(w.pending), () => e.onBusy(!1)), [w.pending, e.onBusy]);
  const E = e.disabled || w.pending || b, z = e.maintenance.includes(u);
  se(() => {
    var M, C;
    (((M = w.failure) == null ? void 0 : M.code) === "rank_exhausted" || ((C = w.failure) == null ? void 0 : C.code) === "maintenance_pending") && e.onMaintenanceNeeded(u);
  }, [w.failure, e.onMaintenanceNeeded, u]);
  const D = () => {
    q.current++, v(!1), n(""), r(!1), o(""), c(""), g(null), k(null), e.onClose();
  }, _ = t.trim().endsWith(".md") ? t.trim() : `${t.trim()}.md`, N = async () => {
    const M = ++q.current;
    v(!0), k(null), g(null);
    try {
      const C = await De(Bn(e.api, e.workspace.id, _));
      y.current && M === q.current && g(C);
    } catch (C) {
      y.current && M === q.current && k(Ae(C));
    } finally {
      y.current && M === q.current && v(!1);
    }
  }, x = async () => {
    await w.run(() => e.mode === "create" ? io(e.api, e.workspace.id, { path: _, title: i.trim(), body: s, status: u }) : so(e.api, e.workspace.id, f, u)) && y.current && (n(""), r(!1), o(""), c(""), g(null), e.onClose());
  }, R = e.mode === "create", $ = R ? "New ticket" : "Use existing note", L = !E && !z && !!t.trim() && (R ? !!i.trim() : !!f), T = R ? i.trim() ? t.trim() ? "" : "Enter a note path" : "Enter a title" : t.trim() ? f ? "" : "Preview the note first" : "Enter the note’s path";
  return /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-ticket-form", "aria-label": $, children: [
    /* @__PURE__ */ l("h3", { children: $ }),
    /* @__PURE__ */ p("form", { className: "qz-stack", onSubmit: (M) => {
      M.preventDefault(), L && x();
    }, children: [
      R && /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Title",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: e.firstField,
            placeholder: "Fix login",
            value: i,
            disabled: w.pending,
            onChange: (M) => {
              o(M.target.value), a || n(El(M.target.value));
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
            ref: R ? void 0 : e.firstField,
            placeholder: "tickets/fix-login.md",
            value: t,
            disabled: w.pending,
            onChange: (M) => {
              q.current++, v(!1), n(M.target.value), r(!!M.target.value), g(null);
            }
          }
        ),
        R && !a && !!t && /* @__PURE__ */ l("span", { className: "qz-muted qz-field-hint", children: "Suggested from the title. Edit it to choose another location." })
      ] }),
      R ? /* @__PURE__ */ p("label", { className: "qz-field", children: [
        /* @__PURE__ */ p("span", { children: [
          "Description ",
          /* @__PURE__ */ l("span", { className: "qz-muted", children: "· Optional Markdown" })
        ] }),
        /* @__PURE__ */ l("textarea", { className: "qz-input", placeholder: "What needs to happen?", value: s, disabled: w.pending, onChange: (M) => c(M.target.value), rows: 4 })
      ] }) : /* @__PURE__ */ p(Se, { children: [
        /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: E || !t.trim(), onClick: () => void N(), children: "Preview note" }) }),
        f && /* @__PURE__ */ p(Se, { children: [
          /* @__PURE__ */ l("pre", { className: "qz-mono qz-note-preview", children: f.content }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note’s content and existing properties are preserved." })
        ] })
      ] }),
      (R || f) && /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Initial status",
        /* @__PURE__ */ l("select", { className: "qz-input", value: u, disabled: w.pending, onChange: (M) => h(M.target.value), children: e.columns.map((M) => /* @__PURE__ */ l("option", { value: M.id, children: M.label }, M.id)) })
      ] }),
      z && /* @__PURE__ */ l("span", { className: "qz-notice", children: "Resume ordering maintenance for this column before adding a ticket." }),
      /* @__PURE__ */ l(Ne, { failure: m }),
      /* @__PURE__ */ l(Ne, { failure: w.failure }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !L, children: R ? "Create ticket" : "Add to board" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: w.pending, onClick: D, children: "Cancel" }),
        !L && T && /* @__PURE__ */ p("span", { className: "qz-muted qz-form-hint", children: [
          T,
          " to continue."
        ] })
      ] })
    ] })
  ] });
}
function Al(e) {
  const { ticket: t, fields: n, folderAppearance: a } = e, r = t.lane === "repair" ? "" : t.lane, i = a && (a.emoji || a.color !== "theme"), o = X(null);
  return se(() => {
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
        i && /* @__PURE__ */ l(hi, { name: e.folder, appearance: a }),
        t.diagnostics.map((s) => /* @__PURE__ */ l("span", { className: "qz-badge", title: s.message, children: s.code.replace(/_/g, " ") }, s.code))
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-ticket-footer", children: [
      /* @__PURE__ */ l("div", { className: "qz-ticket-status", children: /* @__PURE__ */ p(
        "select",
        {
          className: "qz-input",
          "aria-label": `Move ${t.title} to column`,
          title: "Move to column",
          value: r,
          disabled: e.disabled,
          onChange: (s) => e.onMove(s.target.value),
          children: [
            !r && /* @__PURE__ */ l("option", { value: "", disabled: !0, children: t.status ? `No column for ${t.status}` : "Needs repair" }),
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
          /* @__PURE__ */ l(ci, { path: t.path }),
          e.canReorder && /* @__PURE__ */ p(Se, { children: [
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
const Aa = 20, Sl = 40, Dl = 200;
function Tl(e) {
  var le;
  const { api: t, preferences: n, onPreferencesChange: a, workspaceId: r, active: i = !0 } = e, o = Or(), { companions: s, failure: c } = ii(t, i, r), { todoScope: d, todoState: h, todoFilters: u } = n, [f, g] = A(""), m = X(null), [k, b] = A(""), [v, q] = A(""), y = u.find((O) => O.name.toLocaleLowerCase() === v.trim().toLocaleLowerCase()), w = !!v.trim() && (u.length < Aa || !!y), E = u.find((O) => O.name === k), z = (E == null ? void 0 : E.scope) === d && (E == null ? void 0 : E.state) === h && (E == null ? void 0 : E.search) === f ? E.name : "", D = (O) => {
    const ae = u.find((Ee) => Ee.name === O);
    b(O), ae && (a({ todoScope: ae.scope, todoState: ae.state }), g(ae.search));
  }, _ = (O) => {
    if (O.preventDefault(), !w) return;
    const ae = { name: (y == null ? void 0 : y.name) ?? v.trim(), scope: d, state: h, search: f };
    a({ todoFilters: y ? u.map((Ee) => Ee === y ? ae : Ee) : [...u, ae] }), b(ae.name), q("");
  }, N = () => {
    a({ todoFilters: u.filter((O) => O.name !== z) }), b("");
  }, x = (le = s == null ? void 0 : s.find((O) => O.workspace.id === r)) == null ? void 0 : le.workspace.name, R = d === "workspace" ? r ?? void 0 : void 0, $ = i && !!(s != null && s.length) && (d === "all" || R !== void 0), { data: L, failure: T, busy: M, refresh: C, reload: P } = si(
    t,
    $,
    `${d}:${R ?? ""}:${h}`,
    R,
    () => Xs(t, h, R),
    () => Yn(t, { workspaceId: R, manual: !0 }),
    (O, ae) => ({ ...O, index: ae })
  ), I = Pe(() => eo((L == null ? void 0 : L.groups) ?? [], f), [L, f]), K = I.reduce((O, ae) => O + ae.items.length, 0), V = L ? Object.entries(L.index) : [], Y = V.map(([, O]) => O), te = V.map(([O]) => {
    var ae;
    return (ae = s == null ? void 0 : s.find((Ee) => String(Ee.workspace.id) === O)) == null ? void 0 : ae.workspace.name;
  }), de = ea(P), [pe, me] = A(null), H = (O, ae) => `${O.workspaceId}:${O.path}:${ae.ordinal}`, ze = (O, ae, Ee) => {
    !i || de.pending || T || M || rt(L == null ? void 0 : L.index[String(O.workspaceId)], O) || ae.markerStart === void 0 || (me(H(O, ae)), de.run(() => oo(t, O, ae, Ee)).finally(() => me(null)));
  };
  return c ? /* @__PURE__ */ l(Ne, { failure: c }) : s ? s.length === 0 ? /* @__PURE__ */ l(di, { onSettings: e.onSettings }) : /* @__PURE__ */ p("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ p("div", { children: [
        /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "TODOs" }),
        /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Find and complete Markdown TODOs across your shared folders." })
      ] }),
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => o(ni), children: [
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
              ref: m,
              type: "search",
              placeholder: "Search tasks or notes…",
              value: f,
              maxLength: Dl,
              onChange: (O) => g(O.target.value)
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Folder scope",
        /* @__PURE__ */ p("select", { className: "qz-input", value: d, onChange: (O) => a({ todoScope: O.target.value === "workspace" ? "workspace" : "all" }), children: [
          /* @__PURE__ */ l("option", { value: "all", children: "All folders" }),
          /* @__PURE__ */ l("option", { value: "workspace", children: x ? `Current folder (${x})` : "Current folder" })
        ] })
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Show",
        /* @__PURE__ */ p("select", { className: "qz-input", value: h, onChange: (O) => a({ todoState: O.target.value }), children: [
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
              /* @__PURE__ */ p("select", { className: "qz-input", value: z, onChange: (O) => D(O.target.value), children: [
                /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose a filter" }),
                u.map((O) => /* @__PURE__ */ l("option", { value: O.name, children: O.name }, O.name))
              ] })
            ] }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: !z, onClick: N, children: "Remove saved filter" })
          ] }),
          /* @__PURE__ */ p("form", { className: "qz-todo-saved-row", onSubmit: _, children: [
            /* @__PURE__ */ p("label", { className: "qz-field", children: [
              "Filter name",
              /* @__PURE__ */ l("input", { className: "qz-input", value: v, maxLength: Sl, onChange: (O) => q(O.target.value) })
            ] }),
            /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: !w, children: y ? "Update saved filter" : "Save current filter" }),
            u.length >= Aa && !y && /* @__PURE__ */ l("p", { className: "qz-muted", children: "Remove a saved filter to add another." })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-toolbar qz-board-meta", children: [
      L && /* @__PURE__ */ p("span", { className: "qz-result-count", role: "status", children: [
        K,
        " ",
        K === 1 ? "item" : "items",
        " in ",
        I.length,
        " ",
        I.length === 1 ? "note" : "notes"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(oi, { statuses: Y }),
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => void C(), disabled: M || de.pending, children: [
          /* @__PURE__ */ l(ne, { name: "refresh" }),
          "Refresh"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(li, { statuses: Y, names: te, onSettings: e.onSettings }),
    /* @__PURE__ */ l(Ne, { failure: T }),
    /* @__PURE__ */ l(Ne, { failure: de.failure }),
    (L == null ? void 0 : L.truncated) && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: "Only the first items are listed. Narrow the list by folder or completion status." }),
    !L && !T && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading TODOs…" }),
    L && I.length === 0 && /* @__PURE__ */ p("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: f.trim() ? "search" : "checklist" }) }),
      /* @__PURE__ */ l("h3", { children: f.trim() ? "No matching TODOs" : "No TODOs to show" }),
      /* @__PURE__ */ l("p", { children: f.trim() ? "Try a different search or clear the filter." : "Choose a different folder or completion status to see more." }),
      f.trim() && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => {
        var O;
        g(""), (O = m.current) == null || O.focus();
      }, children: "Clear search" })
    ] }),
    /* @__PURE__ */ l("div", { className: "qz-stack", children: I.map((O) => /* @__PURE__ */ p("section", { "aria-label": O.title, className: "qz-todo-note qz-panel-surface", children: [
      /* @__PURE__ */ p("header", { className: "qz-todo-header", children: [
        /* @__PURE__ */ l("span", { className: "qz-note-icon", children: /* @__PURE__ */ l(ne, { name: "note" }) }),
        /* @__PURE__ */ p("div", { className: "qz-todo-identity", children: [
          /* @__PURE__ */ p("h3", { children: [
            O.title,
            O.ticket && O.status && /* @__PURE__ */ p("span", { className: "qz-status-pill", "data-lane-status": O.status, children: [
              /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
              O.statusLabel ?? O.status
            ] })
          ] }),
          /* @__PURE__ */ p("p", { className: "qz-todo-meta", children: [
            /* @__PURE__ */ l(hi, { name: O.workspace, appearance: n.folderAppearance[String(O.workspaceId)] }),
            /* @__PURE__ */ l("span", { "aria-hidden": "true", children: "/" }),
            /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: O.path, children: O.path })
          ] })
        ] }),
        /* @__PURE__ */ l(ci, { path: O.path, compact: !0 })
      ] }),
      /* @__PURE__ */ l("ul", { className: "qz-todo-list", children: O.items.map((ae) => /* @__PURE__ */ p("li", { className: "qz-todo-row", "data-checked": ae.checked, style: { paddingInlineStart: `${Math.min(ae.depth, 4) * 0.8}rem` }, children: [
        /* @__PURE__ */ p("label", { className: "qz-todo-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              "aria-label": `Complete ${vn(ae.text)}`,
              checked: ae.checked,
              disabled: pe === H(O, ae) || !!T || !!rt(L == null ? void 0 : L.index[String(O.workspaceId)], O) || ae.markerStart === void 0,
              "aria-busy": pe === H(O, ae) || void 0,
              onChange: (Ee) => ze(O, ae, Ee.target.checked)
            }
          ),
          /* @__PURE__ */ p("span", { children: [
            vn(ae.text),
            ae.heading && /* @__PURE__ */ p("span", { className: "qz-todo-heading", children: [
              " · ",
              ae.heading
            ] })
          ] })
        ] }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            title: `Open note · ${O.path}:${ae.line}:${ae.column}${ae.heading ? ` · ${ae.heading}` : ""}`,
            "aria-label": `Open note: ${vn(ae.text)}`,
            onClick: () => e.onOpenNote({ workspaceId: O.workspaceId, path: O.path }),
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            children: /* @__PURE__ */ l(ne, { name: "external" })
          }
        )
      ] }, ae.ordinal)) })
    ] }, `${O.workspaceId}:${O.path}`)) })
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
}
function Sa(e) {
  let t = "";
  for (let n = 0; n < e.length; n++) {
    const a = e[n], r = a.toLowerCase();
    t += r.length === 1 ? r : a;
  }
  return t;
}
const Da = /^[\p{L}\p{N}_]$/u;
function Fl(e, t) {
  if (t <= 0) return "";
  const n = e.charCodeAt(t - 1);
  if (n >= 56320 && n <= 57343 && t >= 2) {
    const a = e.charCodeAt(t - 2);
    if (a >= 55296 && a <= 56319) return e.slice(t - 2, t);
  }
  return e[t - 1];
}
function Ml(e, t) {
  if (t >= e.length) return "";
  const n = e.codePointAt(t);
  return String.fromCodePoint(n);
}
function Il(e, t, n) {
  const a = Fl(e, t), r = Ml(e, n);
  return !(a && Da.test(a)) && !(r && Da.test(r));
}
function Un(e, t, n) {
  if (t === "") return [];
  const a = n.matchCase ? e : Sa(e), r = n.matchCase ? t : Sa(t), i = [];
  let o = 0;
  for (; o <= a.length - r.length; ) {
    const s = a.indexOf(r, o);
    if (s < 0) break;
    const c = s + r.length;
    if (n.wholeWord && !Il(e, s, c)) {
      o = s + 1;
      continue;
    }
    i.push({ start: s, end: c }), o = c;
  }
  return i;
}
function Ol(e, t, n) {
  return e.slice(0, t.start) + n + e.slice(t.end);
}
function Ll(e, t, n, a) {
  const r = Un(e, t, a);
  if (r.length === 0) return { text: e, count: 0 };
  let i = "", o = 0;
  for (const s of r)
    i += e.slice(o, s.start) + n, o = s.end;
  return { text: i + e.slice(o), count: r.length };
}
function Bl(e) {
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
function jn(e) {
  const t = e.content.startsWith("\uFEFF") ? "\uFEFF" : "", n = e.content.slice(t.length), a = n.replace(/\r\n/g, ""), r = a.length !== n.length, i = a.includes("\r") || r && a.includes(`
`) ? "mixed" : r ? `\r
` : `
`;
  return { source: e, text: n.replace(/\r\n?/g, `
`), bom: t, lineEnding: i };
}
function pi(e) {
  return e.lineEnding === "mixed" ? e.source.content : e.bom + (e.lineEnding === `\r
` ? e.text.replace(/\n/g, `\r
`) : e.text);
}
function fi(e, t, n) {
  const a = e.split(`
`);
  if (!Number.isInteger(t) || !Number.isInteger(n) || t < 0 || n <= t || n > a.length) return null;
  let r = 0;
  for (let o = 0; o < t; o++) r += a[o].length + 1;
  let i = r + a[t].length;
  for (let o = t + 1; o < n; o++) i += 1 + a[o].length;
  return { from: r, to: i };
}
function $l(e, t, n) {
  const a = fi(e, t, t + 1);
  if (!a) return e;
  const r = /^([ \t]*- \[)( |x)(\] )/.exec(e.slice(a.from, a.to));
  if (!r) return e;
  const i = a.from + r[1].length;
  return e.slice(0, i) + (n ? "x" : " ") + e.slice(i + 1);
}
function gi(e) {
  const t = pi(e);
  return t === e.source.content ? null : t;
}
function Pl(e) {
  return !!e && (!!e.conflict || gi(e) !== null);
}
function Ul(e, t, n) {
  const a = fi(e, t, n);
  return a ? { start: t, end: n, ...a, original: e } : null;
}
function jl(e, t) {
  return t.slice(e.from, t.length - (e.original.length - e.to));
}
function Wl(e, t) {
  return e.original.slice(0, e.from) + t + e.original.slice(e.to);
}
function Hl(e, t, n) {
  return !t && !n ? e : e.filter((a) => (!n || (a.tags ?? []).includes(n)) && (!t || a.title.toLowerCase().includes(t) || a.path.toLowerCase().includes(t)));
}
function Jl(e) {
  const t = /* @__PURE__ */ new Map();
  for (const n of e) for (const a of n.tags ?? []) t.set(a, (t.get(a) ?? 0) + 1);
  return t;
}
function Kl(e) {
  return [...e].sort((t, n) => n[1] - t[1] || (t[0] < n[0] ? -1 : t[0] > n[0] ? 1 : 0)).map(([t]) => t);
}
function mi(e, t) {
  let n = 0;
  for (let a = 0; a < t; a++) {
    const r = e.indexOf(`
`, n);
    if (r < 0) return n;
    n = r + 1;
  }
  return n;
}
function Zl(e, t) {
  let n = -1, a = -1;
  e.forEach((i, o) => {
    i.start === void 0 || i.end === void 0 || (a = o, n < 0 && i.start > t && (n = o));
  });
  const r = e.findIndex((i) => i.start !== void 0 && i.end !== void 0 && i.start <= t && t < i.end);
  return r >= 0 ? r : n >= 0 ? n : a;
}
const Gl = {
  quartizo: "Quartizo",
  restore: "Restored",
  agent: "Notes agent",
  "during-agent": "Changed while the Notes agent was working",
  disk: "Changed on disk",
  baseline: "Earliest kept version"
};
function Xl(e) {
  return Gl[e] ?? e;
}
const Yl = 1024 * 1024;
function Vl(e, t) {
  if (!t) return "Moved.";
  const a = [`Updated links in ${((r) => `${r} ${r === 1 ? "note" : "notes"}`)(e.updated.length)}`];
  if (e.skipped.length) {
    const r = e.skipped.every((i) => i.reason === "changed");
    a.push(`${e.skipped.length} skipped (${r ? "changed on disk" : "changed on disk or unreadable"})`);
  }
  return e.failed.length && a.push(`${e.failed.length} failed`), `Moved. ${a.join(", ")}.`;
}
const Ql = [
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
function ta(e, t) {
  const n = e.ownerDocument, a = n.createElement("div"), r = getComputedStyle(e), i = a.style, o = r;
  for (const h of Ql) i[h] = o[h];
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
function ec(e, t) {
  const n = e.getBoundingClientRect(), a = ta(e, t), r = n.top + a.top - e.scrollTop;
  return { top: r, left: n.left + a.left - e.scrollLeft, bottom: r + a.height };
}
function bi(e, t, n = "third") {
  const { top: a, height: r } = ta(e, t), i = e.scrollTop, o = i + e.clientHeight;
  if (n === "top") {
    e.scrollTop = Math.max(0, a - parseFloat(getComputedStyle(e).paddingTop || "0"));
    return;
  }
  a >= i && a + r <= o || (e.scrollTop = Math.max(0, a - e.clientHeight / 3));
}
function tc(e) {
  if (e.scrollTop <= 0) return 0;
  const t = e.value;
  let n = 0, a = t.split(`
`).length - 1;
  const r = parseFloat(getComputedStyle(e).paddingTop || "0");
  for (; n < a; ) {
    const i = n + a >> 1;
    ta(e, mi(t, i)).top - r < e.scrollTop ? n = i + 1 : a = i;
  }
  return n;
}
function nc(e, t) {
  const n = mi(e.value, t);
  e.setSelectionRange(n, n), bi(e, n, "top");
}
function wn(e, t, n, a, r) {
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
function ac(e, t) {
  if (!e.length) return -1;
  const n = e.findIndex((a) => a.start >= t);
  return n < 0 ? 0 : n;
}
function rc({ text: e, textarea: t, canReplace: n, initialQuery: a = "", focusToken: r, onReplace: i, onClose: o }) {
  const [s, c] = A(a), [d, h] = A(""), [u, f] = A(!1), [g, m] = A(!1), [k, b] = A(-1), [v, q] = A(""), y = X(null), w = X(!1), E = Pe(() => ({ matchCase: u, wholeWord: g }), [u, g]), z = Pe(() => Un(e, s, E), [E, s, e]), D = z.length ? Math.min(Math.max(k, 0), z.length - 1) : -1;
  se(() => {
    var T, M;
    (T = y.current) == null || T.focus(), (M = y.current) == null || M.select();
  }, [r]), se(() => {
    var T, M;
    w.current = !0, b(ac(Un(((T = t.current) == null ? void 0 : T.value) ?? "", s, E), ((M = t.current) == null ? void 0 : M.selectionStart) ?? 0)), q("");
  }, [E, s, t]);
  const _ = (T) => {
    const M = z[T], C = t.current;
    !M || !C || (C.setSelectionRange(M.start, M.end), bi(C, M.start));
  };
  se(() => {
    !w.current || D < 0 || (w.current = !1, _(D));
  }, [D, z]);
  const N = (T) => {
    if (!z.length) return;
    const M = (D + T + z.length) % z.length;
    if (M === D) {
      _(D);
      return;
    }
    w.current = !0, b(M);
  }, x = () => {
    const T = z[D];
    if (!n || !T) return;
    const M = Ol(e, T, d);
    if (M === e) {
      N(1);
      return;
    }
    w.current = !0, i(M), q("Replaced 1.");
  }, R = () => {
    if (!n || !z.length) return;
    const T = Ll(e, s, d, E);
    i(T.text), q(`Replaced ${T.count}.`);
  }, $ = () => {
    var T;
    o(), (T = t.current) == null || T.focus();
  }, L = s ? z.length ? `${D + 1} of ${z.length}` : "No matches" : "";
  return /* @__PURE__ */ p("div", { className: "qz-find-bar", role: "search", "aria-label": "Find in note", onKeyDown: (T) => {
    T.key === "Escape" && (T.preventDefault(), T.stopPropagation(), $());
  }, children: [
    /* @__PURE__ */ p("label", { className: "qz-field qz-find-field", children: [
      "Find",
      /* @__PURE__ */ l(
        "input",
        {
          ref: y,
          type: "text",
          className: "qz-input",
          value: s,
          spellCheck: !1,
          onChange: (T) => c(T.target.value),
          onKeyDown: (T) => {
            T.key === "Enter" && (T.preventDefault(), N(T.shiftKey ? -1 : 1));
          }
        }
      )
    ] }),
    /* @__PURE__ */ l("span", { className: "qz-muted qz-find-count", role: "status", "aria-live": "polite", children: v || L }),
    /* @__PURE__ */ p("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Previous match",
          title: "Previous match (Shift+Enter)",
          disabled: !z.length,
          onClick: () => N(-1),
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
          disabled: !z.length,
          onClick: () => N(1),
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
          onChange: (T) => h(T.target.value),
          onKeyDown: (T) => {
            T.key === "Enter" && (T.preventDefault(), x());
          }
        }
      )
    ] }),
    n && /* @__PURE__ */ p("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: D < 0, onClick: x, children: "Replace" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !z.length, onClick: R, children: "Replace all" })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-actions qz-find-options", children: [
      /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: u, onChange: (T) => f(T.target.checked) }),
        "Match case"
      ] }),
      /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: g, onChange: (T) => m(T.target.checked) }),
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
          onClick: $,
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    !n && /* @__PURE__ */ l("p", { className: "qz-muted qz-find-note", children: "This note is read-only, so Replace is off." })
  ] });
}
const Ta = 50, ic = 2 * 1024 * 1024;
function sc(e, t) {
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
function Fa(e) {
  return e.hash === null || e.hasContent !== !1 ? null : e.size !== null && e.size > Yl ? "Too large to keep" : "Content not kept";
}
function oc(e) {
  const t = Ae(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function lc({ api: e, workspaceId: t, path: n, currentContent: a, currentHash: r, hasDraft: i, writeProblem: o, onRestored: s, onConflict: c, onClose: d }) {
  const [h, u] = A(null), [f, g] = A(!1), [m, k] = A(!0), [b, v] = A(null), [q, y] = A(!1), [w, E] = A(null), [z, D] = A(null), [_, N] = A(!1), [x, R] = A(null), [$, L] = A(!1), T = X(null);
  se(() => {
    var Y;
    (Y = T.current) == null || Y.focus();
  }, []), se(() => {
    let Y = !1;
    return v(null), De(ma(e, t, n, { limit: Ta })).then((te) => {
      Y || (u(te.versions), g(te.hasMore), k(te.enabled));
    }, (te) => {
      Y || v(Ae(te));
    }), () => {
      Y = !0;
    };
  }, [e, r, n, t]);
  const M = sc(h ?? [], !f), C = M.find((Y) => Y.key === w) ?? null;
  se(() => {
    if (!C) {
      D(null);
      return;
    }
    if (C.hash === null) {
      D({ state: "deleted" });
      return;
    }
    const Y = Fa(C);
    if (Y) {
      D({ state: "unavailable", message: `${Y}.` });
      return;
    }
    let te = !1;
    return D({ state: "loading" }), De(Kr(e, t, n, C.hash)).then((de) => {
      te || D(de.content.length > ic ? { state: "unavailable", message: "This version is too large to compare here." } : { state: "ready", content: de.content });
    }, (de) => {
      te || D({ state: "unavailable", message: oc(de) });
    }), () => {
      te = !0;
    };
  }, [e, C == null ? void 0 : C.key, C == null ? void 0 : C.hash, n, t]);
  const P = async () => {
    const Y = h == null ? void 0 : h[h.length - 1];
    if (!(!Y || q)) {
      y(!0);
      try {
        const te = await De(ma(e, t, n, { limit: Ta, before: Y.id }));
        u((de) => [...de ?? [], ...te.versions]), g(te.hasMore);
      } catch (te) {
        v(Ae(te));
      } finally {
        y(!1);
      }
    }
  }, I = async () => {
    if (!(!C || _)) {
      L(!1), N(!0), R(null);
      try {
        await De(Zr(e, t, n, C.hash, r)), s(C.hash === null);
      } catch (Y) {
        const te = Ae(Y);
        te.code === "conflict" ? c() : R(te);
      } finally {
        N(!1);
      }
    }
  }, K = !!C && C.hash === r, V = i ? "Save or discard your changes first." : o || (K ? "This is the current version." : (z == null ? void 0 : z.state) === "unavailable" ? "This version’s content was not kept, so it can’t be restored." : (z == null ? void 0 : z.state) === "loading" ? "Loading this version…" : null);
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
    /* @__PURE__ */ l(Ne, { failure: b }),
    !m && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "Note history is off for this folder. Turn on Keep note history in Settings to keep versions." }),
    h === null && !b && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading versions…" }),
    h !== null && M.length === 0 && m && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No versions kept yet. Quartizo keeps one each time this note changes." }),
    M.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-version-list", "aria-label": "Versions", children: M.map((Y) => {
      const te = Y.seenAt === null ? "Before the changes below" : new Date(Y.seenAt).toLocaleString(), de = Fa(Y), pe = Xl(Y.source);
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-version",
          "aria-pressed": Y.key === w,
          "aria-label": `${pe}, ${te}${Y.hash === r ? ", current version" : ""}`,
          onClick: () => {
            E(Y.key === w ? null : Y.key), R(null), L(!1);
          },
          children: [
            /* @__PURE__ */ p("span", { className: "qz-version-head", children: [
              /* @__PURE__ */ l("span", { className: "qz-version-source", children: pe }),
              Y.hash === r && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Current" }),
              Y.created && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Created" }),
              Y.deleted && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Deleted" })
            ] }),
            /* @__PURE__ */ l("span", { className: "qz-muted qz-version-time", children: te }),
            Y.summary && /* @__PURE__ */ l("span", { className: "qz-version-summary", children: Y.summary }),
            de && /* @__PURE__ */ l("span", { className: "qz-muted qz-version-summary", children: de })
          ]
        }
      ) }, Y.key);
    }) }),
    f && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: q, onClick: () => void P(), children: q ? "Loading…" : "Show older versions" }),
    C && /* @__PURE__ */ p("section", { className: "qz-stack qz-version-detail", "aria-label": "Selected version", children: [
      (z == null ? void 0 : z.state) === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading version…" }),
      (z == null ? void 0 : z.state) === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-muted", children: z.message }),
      (z == null ? void 0 : z.state) === "deleted" && /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note was deleted in this version. Restoring it deletes the note." }),
      (z == null ? void 0 : z.state) === "ready" && /* @__PURE__ */ p(Se, { children: [
        /* @__PURE__ */ l("p", { className: "qz-muted qz-version-caption", children: "What restoring changes: − lines are in the current note, + lines in this version." }),
        /* @__PURE__ */ l(Qr, { oldText: a, newText: z.content, label: `Restoring ${n}`, height: 320 })
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "primary",
          disabled: !!V || _,
          "aria-describedby": V ? "qz-restore-blocked" : void 0,
          onClick: () => {
            C.hash === null ? L(!0) : I();
          },
          children: _ ? "Restoring…" : "Restore this version"
        }
      ) }),
      V && /* @__PURE__ */ l("p", { id: "qz-restore-blocked", className: "qz-muted qz-note-message", children: V }),
      $ && /* @__PURE__ */ p(ot, { label: "Delete note", onCancel: () => L(!1), children: [
        /* @__PURE__ */ p("p", { children: [
          "Restoring this version deletes ",
          /* @__PURE__ */ l("code", { className: "qz-mono", children: n }),
          ". Delete it?"
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void I(), children: "Delete note" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => L(!1), children: "Keep note" })
        ] })
      ] }),
      /* @__PURE__ */ l(Ne, { failure: x })
    ] })
  ] });
}
/*! markdown-it 15.0.3 https://github.com/markdown-it/markdown-it @license MIT */
var Ma = Object.defineProperty, hn = (e, t) => {
  let n = {};
  for (var a in e) Ma(n, a, {
    get: e[a],
    enumerable: !0
  });
  return Ma(n, Symbol.toStringTag, { value: "Module" }), n;
}, Ia = {};
function cc(e) {
  let t = Ia[e];
  if (t) return t;
  t = Ia[e] = [];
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
function Rt(e, t) {
  typeof t != "string" && (t = Rt.defaultChars);
  let n = cc(t);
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
Rt.defaultChars = ";/?:@&=+$,#", Rt.componentChars = "";
var Oa = {};
function dc(e) {
  let t = Oa[e];
  if (t) return t;
  t = Oa[e] = [];
  for (let n = 0; n < 128; n++) {
    let a = String.fromCharCode(n);
    /^[0-9a-z]$/i.test(a) ? t.push(a) : t.push("%" + ("0" + n.toString(16).toUpperCase()).slice(-2));
  }
  for (let n = 0; n < e.length; n++) t[e.charCodeAt(n)] = e[n];
  return t;
}
function it(e, t, n) {
  typeof t != "string" && (n = t, t = it.defaultChars), n === void 0 && (n = !0);
  let a = dc(t), r = "";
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
it.defaultChars = ";/?:@&=+$,-_.!~*'()#", it.componentChars = "-_.!~*'()";
function Wn(e) {
  let t = "";
  return t += e.protocol || "", t += e.slashes ? "//" : "", t += e.auth ? e.auth + "@" : "", e.hostname && e.hostname.indexOf(":") !== -1 ? t += "[" + e.hostname + "]" : t += e.hostname || "", t += e.port ? ":" + e.port : "", t += e.pathname || "", t += e.search || "", t += e.hash || "", t;
}
function an() {
  this.protocol = null, this.slashes = null, this.auth = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.pathname = null;
}
var uc = /^([a-z0-9.+-]+:)/i, hc = /:[0-9]*$/, pc = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/, La = [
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
], Ba = [
  "/",
  "?",
  "#"
], fc = 255, $a = /^[+a-z0-9A-Z_-]{0,63}$/, gc = /^([+a-z0-9A-Z_-]{0,63})(.*)$/, Pa = {
  javascript: !0,
  "javascript:": !0
}, Ua = {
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
function Hn(e, t) {
  if (e && e instanceof an) return e;
  let n = new an();
  return n.parse(e, t), n;
}
an.prototype.parse = function(e, t) {
  let n, a, r, i = e;
  if (i = i.trim(), !t && e.split("#").length === 1) {
    let d = pc.exec(i);
    if (d) return this.pathname = d[1], d[2] && (this.search = d[2]), this;
  }
  let o = uc.exec(i);
  if (o && (o = o[0], n = o.toLowerCase(), this.protocol = o, i = i.substr(o.length)), (t || o || i.match(/^\/\/[^@\/]+@[^@\/]+/)) && (r = i.substr(0, 2) === "//", r && !(o && Pa[o]) && (i = i.substr(2), this.slashes = !0)), !Pa[o] && (r || o && !Ua[o])) {
    let d = -1;
    for (let m = 0; m < Ba.length; m++) a = i.indexOf(Ba[m]), a !== -1 && (d === -1 || a < d) && (d = a);
    let h, u;
    u = d === -1 ? i.lastIndexOf("@") : i.lastIndexOf("@", d), u !== -1 && (h = i.slice(0, u), i = i.slice(u + 1), this.auth = h), d = -1;
    for (let m = 0; m < La.length; m++) a = i.indexOf(La[m]), a !== -1 && (d === -1 || a < d) && (d = a);
    d === -1 && (d = i.length), i[d - 1] === ":" && d--;
    let f = i.slice(0, d);
    i = i.slice(d), this.parseHost(f), this.hostname = this.hostname || "";
    let g = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
    if (!g) {
      let m = this.hostname.split(/\./);
      for (let k = 0, b = m.length; k < b; k++) {
        let v = m[k];
        if (v && !v.match($a)) {
          let q = "";
          for (let y = 0, w = v.length; y < w; y++) v.charCodeAt(y) > 127 ? q += "x" : q += v[y];
          if (!q.match($a)) {
            let y = m.slice(0, k), w = m.slice(k + 1), E = v.match(gc);
            E && (y.push(E[1]), w.unshift(E[2])), w.length && (i = w.join(".") + i), this.hostname = y.join(".");
            break;
          }
        }
      }
    }
    this.hostname.length > fc && (this.hostname = ""), g && (this.hostname = this.hostname.substr(1, this.hostname.length - 2));
  }
  let s = i.indexOf("#");
  s !== -1 && (this.hash = i.substr(s), i = i.slice(0, s));
  let c = i.indexOf("?");
  return c !== -1 && (this.search = i.substr(c), i = i.slice(0, c)), i && (this.pathname = i), Ua[n] && this.hostname && !this.pathname && (this.pathname = ""), this;
}, an.prototype.parseHost = function(e) {
  let t = hc.exec(e);
  t && (t = t[0], t !== ":" && (this.port = t.substr(1)), e = e.substr(0, e.length - t.length)), e && (this.hostname = e);
};
var mc = /* @__PURE__ */ hn({
  decode: () => Rt,
  encode: () => it,
  format: () => Wn,
  parse: () => Hn
}), bc = /* @__PURE__ */ hn({
  Any: () => vi,
  Cc: () => zi,
  Cf: () => vc,
  P: () => na,
  S: () => ki,
  Z: () => qi
}), vi = /[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, zi = /[\0-\x1F\x7F-\x9F]/, vc = /[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/, na = /[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B4E\u1B4F\u1B5A-\u1B60\u1B7D-\u1B7F\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDD6E\uDEAD\uDED0\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9\uDFD4\uDFD5\uDFD7\uDFD8]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09\uDFE1]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDD6D-\uDD6F\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD839\uDDFF|\uD83A[\uDD5E\uDD5F]/, ki = /[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C1\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2429\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E5\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBD2\uFD40-\uFD4F\uFD90\uFD91\uFDC8-\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD803[\uDD8E\uDD8F\uDED1-\uDED8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDC00-\uDCEF\uDCFA-\uDCFC\uDD00-\uDEB3\uDEBA-\uDED0\uDEE0-\uDEF0\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED8\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0-\uDCBB\uDCC0\uDCC1\uDCD0-\uDCD8\uDD00-\uDE57\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE8A\uDE8E-\uDEC6\uDEC8\uDECD-\uDEDC\uDEDF-\uDEEA\uDEEF-\uDEF8\uDF00-\uDF92\uDF94-\uDFEF\uDFFA]/, qi = /[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/, zc = [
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
function kc(e) {
  return e === 0 || e >= 55296 && e <= 57343 || e > 1114111;
}
function qc(e) {
  return kc(e) ? 65533 : e >= 128 && e <= 159 && zc[e - 128] || e;
}
function yc(e) {
  return e - 1 >>> 0 < 127 || e - 160 >>> 0 < 55136 ? String.fromCharCode(e) : String.fromCodePoint(qc(e));
}
var Ye = /* @__PURE__ */ (() => {
  let e = /* @__PURE__ */ new Uint8Array(127), t = 0;
  for (let n = 33; n <= 126; n++) n !== 34 && n !== 36 && n !== 92 && (e[n] = t++);
  return e;
})();
function wc(e, t, n, a, r, i) {
  let o = e.length, s = i * 90, c = 0, d = () => {
    let _ = Ye[e.charCodeAt(c++)];
    return _ < i ? _ : _ * 91 - s + Ye[e.charCodeAt(c++)];
  }, h = n - a, u = n + r, f = new Int32Array(u);
  f.fill(-1, a, i), f.fill(-1, i + h, u);
  let g = new Int32Array(u), m = new Int32Array(u);
  function k(_, N) {
    let x = 0, R = N, $ = N + _;
    for (; R < $; ) {
      let L = Ye[e.charCodeAt(c++)];
      if (L < 89) x += L, f[R++] = x;
      else if (L === 89) {
        let T = Ye[e.charCodeAt(c++)] + 2;
        for (; T--; ) f[R++] = ++x;
      } else {
        let T = Ye[e.charCodeAt(c++)];
        x += 89 + (T < 90 ? T * 91 + Ye[e.charCodeAt(c++)] : Ye[e.charCodeAt(c++)] * 8281 + Ye[e.charCodeAt(c++)] * 91 + Ye[e.charCodeAt(c++)]), f[R++] = x;
      }
    }
  }
  k(a, 0), k(h, i);
  let b = new Int32Array(r * 2), v = 0, q = 0;
  function y(_, N) {
    for (let x = 0; x < _; x++) {
      let R = N + x, $ = d(), L = d();
      b[q * 2] = $, b[q * 2 + 1] = L, q += 1, g[R] = v;
      let T = (f[$] < 0 ? m[$] : 1) + (f[L] < 0 ? m[L] : 1);
      m[R] = T, v += T;
    }
  }
  y(r - i + a, i + h), y(i - a, a);
  let w = new Uint16Array(v), E = 0;
  for (let _ = 0; _ < q; _++) for (let N = 0; N < 2; N++) {
    let x = b[_ * 2 + N], R = f[x];
    if (R < 0) {
      let $ = g[x], L = $ + m[x];
      for (; $ < L; ) w[E++] = w[$++];
    } else w[E++] = R;
  }
  let z = new Uint16Array(t), D = 0;
  for (; c < o; ) {
    let _ = Ye[e.charCodeAt(c++)];
    _ >= i && (_ = _ * 91 - s + Ye[e.charCodeAt(c++)]);
    let N = f[_];
    if (N < 0) {
      let x = g[_], R = x + m[_];
      for (; x < R; ) z[D++] = w[x++];
    } else z[D++] = N;
  }
  return z;
}
var xc = /* @__PURE__ */ wc("!}.&u%}'&}*'~!6*)%&,~!J~!J~%L~y<~!R,~~%Lu~~#GD~~#|)1#%}^%}2%+#.##%##%}&%##%'#%##&%#%#'%#&#%#&#'#%%#&#%##%#)%''%&%#%#'%#%%#%%}%%%#%#&(23#%%#&-%0%('1#(##%#'##+%'*.:1}#%#6-+(%'%%#%%%}#L'2351&('%}&/N'(0(/*-%(%%}#'+&T%7.2}#&%&#%#36/5##%&%%#&#%%#))2%%##%&&'0~!#*+&'%1~!%).'3q?&%'1~!.##%6(~!+%%%(Gw'rT~!E#<nA%#jZ~!H%(~!42##~!*31&~!G%U~#)5~#`3~!J~!Z~%]~%Y~%C~!q~!u~#kz~%#~!6'~!D~!U~!?~#T~!c%~!G#'~%7|~!G~!J~!G&~#pb~(Df}#%}*&}#%##%##%##&#-}&'#'&%#.++}%mI,#,@&(}*%}*'%&##&#%##%}&0}#.},U},%}+%}&%}#%##&}B%(}(%}+%)})%##%#&}&%##%&}<%}>%#%&}*%}(%}9%}/%})%}*%}*%}?&}&%}3%}&*#%})%#%#)}#&#-#+*%E%%'%'#%}#*V##&##I}#&&##%&%#&&Qf%%))w/0+&%#(#.%-''''++++7}>%4'',##1,#%#&%##&#'##&#*#9)%&%}#*}%,#+P(%A&%#'&##wSD',9E00#y#@}(+}&%&>~!#~!X}#*}(&&}(&}(,%}%&#+&}#&}I%#%}%)#(},'%#*}4%%#%}(''}#/##(##),%-##%%)#&}(.}&%#&}%%}*&#%},&&}&%}#%*'#%})%}D&}&%}-&}6&#&}-,%}#%})-(~+`~,=?~I9'9%~!,#%})%})%}@%}?%}(~!?~#<~#pP~#BG~#=1#%K+~#?#~%;)~#A~#mF1~#A'~'X%'~#lR~#N~'N~#r~#m#-~#i'?%#'%~#B%##%,%#~#_%#0%~#]732~,w~2+#:&#%&'0%&>%}#>##F+)#%&&#(+_}4&}-%}(&}@&}O7Fdf0@+/v4}&WU##&/0#&'('B#%}.%}'+#%}#%%&#&%#%##+#&#)#6#'#.},%}c%},%#%##%&#&%#&~#>'*-.%##%##%}#%%}%'~#)D1}#%*&~#_%%'(~#S2%'.}#~#=##*'*-%}&'%'##&&~'E%.#&~#M4}%%##&'%#~#O1##%&#'+~#<B%##%%'%+~#;#@%}#&%#&&%#(~#H1}'%'##&&~#?A}&'~#D#%32}'&&&&~#[}'(#%}'~#;C})&}%%#%~#=&%,3}%'(#%%~#^'#&&)#%'~#Y%-~#d-%'~#^%%&#&&&}#~#b~2t*&'~&(~&@~0%~e~3}%*''0})&}+~!9##-}#%-hD*)1fC#%/&/fB#40~!+#)*4~!+~!K'&:~!/*7~!.#~!H~!L':~%x&~!H#~!*~%1~!I#~!+A~#p'~!F~~#-#~,,(~.Z~!V~%;'B'mq-W~!N~%I%#&&#&}#%},%%}'%}+X#%}#&}(%}'%}<%}#%}%%'}'%}:~![)9@~%>~#UA%-%##&~!C%~!-.9:~!1~!-^2/:a~!y,D*J#-5)/4~%23,~#G~!L1~!0X3`~!2+~!!0-~&E~!W~!o,>Y&]~%cZx_&~#O*9#A#'#+I'%#)~!0B*-5A+-((F&*M#)(-7-5+'-3a5Vi~!Y~!?+[)%3),ERHm~!+:D,VG.+)?fB%%*(%)'(#&80%1'8`K8?`+'Z#&O&'H5#*9)A%%5&3))0%39+.*7#()&&*=4@**L)<'_&*+..;(#*+)./&0#3)%')-8(4ixD(&.}%,('aI:,)%,k2231T)I'#/-W7,/'Q#.'Y24+h')37</31&83##&0#),H(?'&?/1##%#&&#%''-%&&&#(&''&#.-'%#%%(,')*'&#&#'##%(%(#%('#&##%%%%('%#%#%%#%#&%##h>w+v<ayvyvcg.uuhKr}g/v|g>u9i[~>g5uI~=RvdwEg;v/g;uk!!TTSx]@RT!U!#!@VBRUU!'UTe-d0c`e&gSdicedFcrdTaqb.kYcAohdYd@a3e+d}dMdtd.aJ#bqcK`dle/e.e'dwdPdodddjbEb}ogd^ofdpduc6j?l%d{drdqc)d7bacOdQ%T#Y)X.sR[yH>6Vyv3[xwLu>vo'!*.[yBacahoj>6Rew3[xqdZa#!a&#^(X-[yG>6Vyu3[xvg3sEr|g.u/Ri9db0T#^(Xa)!-[y;>6Vylg4wKs{JwNZt3@3r=c4Z([xlg;wKt!cpq's@v7A'*a(a+!-a#[y<3Dt?3Dt'>6Vym3[xmg9rxsNJwLZt4~?r?db1T#`-!(Xa,!0[yS>6Vz%NuQs.g4wKtnJwNZtS@3r>c4Z([y%g;wKtrdga8!a(!#&T*Y-Xa#!a0<or[yc3Dtq>6Vz43[y3JwNZtf@3s!Ju}!%Dti:pm3c_%X#tjB5pkd6q!r]u?voC'*-a.a2!0a&a+[yI3DtI3Ds~3DtH>6Vyw3[xx;:s#~<5pKJwNZtE@3r~d`a)!a2T#a.(!+U.X1[yT3Dt`3Dtv>6Vz&3[y&g9rxwzcxstPu.<rAJwLZtT~?r@dZa%!a.&^*Za(/Reu[ya>6Vz23[y1g3sEr}wkg{NuQRg{ci(U#5@b`~,cg#U(2WnH5wugcRh7dX#T(Y,a'Ta!!a,[yZ<]mj>6Vz,3[y+Pv#5ReZKu+=,%!H}7ABwkaS?Rh:BcW(X#<]mrj:ubv/ARekdg%!(!a.*Ta(Y.X1!#sP>Rl*Dt6[y>>6Vyo3Wf*jOvuumvuRgRJuq*!:9<B@bX~3jVv&v@s@5Re[d/rQt{uAvo&a&a*)a2!,0Wf!3Dt0=Bs'>6Re}3[xy~<5s%JwJZt1~Gs)c;&!#2sJkNuXvzq7rxu,Re8dka4!a8(aEZ+a@Y.X1Xa)[yd=Bs(3DtP>6Vz53[y4cX#X&Re:avRe9~<5s&JwJZtQ~Gs*i^rzvdRg+Jv{%!2sbB@bX}kdga,!Za?&^*T1/!a'Dt+[y6>6Vyf3Wf%g/u;s4hGu6?Rh-JvZ,!c%#&RoX54Rivj7uyvf8RgTKvZB%*!2sGh<vu5Rgq<=C::9bb~#dZ#T&Ta6Y.X*Dt>[y93Wf)coZ(T,6VyifluvRgC@95@B@bX~/hFu34cC#T,k/unq8w8Q5RkUklwQuzunq8w8Q5Rk8d/rJu?v8w9)-&!a0a;a&aIWejg3sEr/h1s<DtDJvyZqY5aws3Jvy!&Wei~Hr1:au5@Bag>23E~5c:Z&bX};kKv?w&unuVu5Rjc;>bs)#~@:Rh.=ay<a]C;b`}Vd6s/t{uAvoaxa()!a,a7%-a#a2Dt,[yF2Wo[>6Vyt3[xuNuPRi&NuPwpi#RoWh?vf8Ri%Jv]!%Ri:KvxD!.'2WeAjZu`q9rxu,Re7woeAg-unLq(qA_/*2Wg_g3u5q^9:4E}/jTrxrzv=Wkkd~0UX#^^Xa-a1a5T&a=U1a'*aEa]!a*aPaA-adok[y54Rn>;:p3~Dp5g9rpsFNvZqjg3uJp4~<5p0Pw;5qlJwNZt*@3p1Pw:5p/Ou!5p2JvG'!6Vye=<qnJvh_[xhg3v,Rh3kOwOw-sDuev/Re^dha[a%!%!a+#Ta7)-5TaCaO!aka!a)sf[yb2>Rl!9ARiq5E}Qg=ucRkBE|oJrJ_@Wk~@Wk{JrJ_@Wk|@WkyJrJ_@Wk}@WkzJvO_[y2g-vMRmiKuYC!)&>Ri;>Ri<@3RkNc](X#@9Rk=g5vuRmhKvDB!+'=]meg3u4Rmgd)#Y'Vz3CARmfd`a+!%T'!+#Ta1Ta6TaM-sTDt9[yA9sYd'%Y#s[[xpj:ueunaXRgEjRq,v-vuqdd2'`#6Rev<32@5>:2<E}5xIo9a*X#Y(;5RePJvD_g>vyRgNj8w)v8<wggs:RgXiZt|vjx,hSq3ah!-(~@:Ro/Ou!5RhWj^v(pyw8unRhUdx-UY#^Ua.a3a70!)%UX1TaDa)'omRiRRhE[y:3Dsz=Br,>6Vyj3[xkg6ruwjcqsrPw;5r*Ku]D'Zt-@3r(~?r.i[vwv]dU1a--U#`a4(g/vsRhPOu!5RhLj:rmu9Wo!~@:wdh@g/vsRiTjXuvvNr}:RhBj^v(pyw8unRn]dz1UYa'a+^Y(!aETZalaRY.Ta?a4[yDJw1!#qLsW>6Vyrfzq-pLflpwRe|Js>%!Dt@3Dt&Jvy_[xs~HrnjMuwpsw'RecKu+D#'!t<~Grl~?rjg5u-x,gwp{ah!-(~@:Rg~Ou!5Rh'jXuvvNr}:Rh#cW#X/c;&!#2sLi[v7u7RgpJv)(!iLrxu,Re6j7v@s@5Se[e7d`aW!Za(a`T.a#!a3!&aDa-!9)Dt_=6s+3[x~~DR|h~DS6avhGun5RkZj3w)v-]mkKunB!&*]kb97R|i<ARk<c:Z(6Vy}Juh'!wziMRoS:F|vkLuauJv5vtvQRh1d='T+Y#VyO~DR|jcF#T'7R|g97R|kJv3'!ay<Rj,Jvh&!:ReXcsa6*a+#a#_aIRf9aLRf?c,Z&Rf5Rf7c.Z&Rf;Rf>cQ#%T'p-Rf8Rf=ct#%'(*!,p,Rf4p+Rf6Rf:Rf<d~'Ua%U*^UYa(!a,-!#a4YaTalaEX0a8a<Weo3Dt/3Dsx=Br93Wen~Dr;~<5p<JwNZt2@3p=Pw:5p;Ou!5r3c7&!#:p>3Ds}KvGB)_6Vyk2sM=<r7x'eovA(!hFu1ARf}cV#X&@r5j6rvwQa^Rf3c=Za'wkghJv__g;unRggA53B9=b^}%j6uduo5Jq;!(hIv%2Re`Ou4ARe_e%a#^^^Xa&!a*a2!&a6YaP!*ad!#a:aE/5Rn?[y@>6Vyp;:pE~DrY~<5pBJwNZt8@3pCh=rt3rWPw:5pAJup_[xoNuPpF9c!#'45pD5ARn)d8#X'X*3@rU72s]h>v<<sSjJpqvewOJq/(!hNw'5ReBk0s2u3w/w'5ReE5@Jq.!a+JQ!&WeU23d(#Y&RjG5]jBk!u7w&u0udARjEe#+^^^Ub#!a2/a`Z(agT1!a-a;|@TaG!aS[yV=Re~fow'RguNuPRe?bz#'>RoUWeL>:Cbb|?JwPZtVg6ruRmzJvD'!6Vz(g/vmRh~Jvy_[y(g9voRgyx*cy(#2>Ri2B9b]~9kIw9u7rluJu3Rg]dI#a%UY'@=p%CAx.gQZ&RhwwygtRm{x5g_Z'+ABqR9Woa=Bp&dV#^*Xa'!&@o{g4v]Rk;Jv{!%Rk[wkkiA5RkiwwfUB=x,fUuqC&*!>RfTg8v0RfV~ARfSd;rJsAuAv9wR'ae+/aO!a@aza/a#[yQ@Wg!2Wemg3sEr0JvB_g>uvReWg2v+Re=KupB_+[y!2AbY~-~Hr2AJwD!(h<~El>h<~El?Kun@+_:9b`}Kg-v/Ri3g;vtwyk_9]k_d=&T#*U.6qh@Ab`|K9:H|CJv[!&3Dtex'fDwC%!Rf[9WlMd[(^X,!a%Z06Vz!@WgBg=v~Rgvg,QRe@awd,#Y+jTv|Q~EfWj]uNr|~FRfXdy#Y&^Ua%!aO.!(a)Ua;=!a@aKap!a-,a!Ta]a[rSa]p?[y82sK=Bq~;:p:~<5p8Pw:5p7d'#Y'Wf(;RnRi[u4w&RgJJvG'!6Vyh=<r#ijuuv/sIKuYD'ZtG@3p9~Gr&d2#`(g<vtRgFj`u5w&rqpxRf2CJuY!+:wfnTOu!5Rg}jNs1ucv&RfwJvA!&3@q|BDcC#T,k/unq8w8Q5RkTklwQuzunq8w8Q5Rk9dga#!a'!a=#a0!:+Tb*b@aO.a4!aba8aFJv^}?!VyR~Dr<g;u%Rn.~<5p[x'e`wNZtR@3p]Pw:5pZhNvjBp.woe_g5u-r4JwF!%DtO3:ooc7&!#:p^3DtpLuGw(!+%)Dtk6Vz#2sd=<r8d'#Y([y#<x3gJt`w@!)%}MRiowzikRij=]ilxAf3,U(#B2Rf#g0v-Rm[ck{`U#]giKv3>)!&6Ri154s,KuGB_%@r68r:dJ|t`#X(9<E|u2@H|rx3gJu?w'!+'1Nu7Reg4=H~+9<wxgY95Rm]xLggZ-`(X}U2:Ri4h<uOawRmsJv__5@bb{jbV~3dka#a'a]!,#a+U=a>b6a3b%!/aKa/)!arwve^VyJ;:pR~DpTg3uJpS~<5pOPw;5qmPw:5pNOu!5pQJvG'!6Vyx=<qoJvA!{~Jup!%@qk7Rn/KvyD!}''[xz;>wkh'?Rh,x8gyt`w5D!&),(SgyccRgztJ@3pPB5p#d'(Y#<]mmifubw&RgoJvE&!82s^JvF&!8Rf,ADb]~;x=h'rNu]vK!,%'*0RnORh)4Rh*AqQg-vaRnNg;wHwkh'ba~4cE#Ta*x3gctyw@'!+%RnFRnD<4Rn@hFvK5RnCxWg[#`&a0Ua()`1Rm75Rg[c]%X#qi8Rg^NvdRj>BwzgZauwji7Rm6A4wgg]d1#&(*,.0a#Rm;Rm<Rm=Rm>Rm?Rm@RmARmBe%#^^^Xaea?aC/b+(,!a+a#!a/!>a&Ta<aKbD!2wphBRnk[yPw}hE|.=Br-3Dtm>6Vy~g6urRf.x,hPrNav!%'RnqRo%Ro#Nu;q[Pw;5r+JwNZtM@3r)d'#Y'Weh;xChL#`&RnmRnoKu}>%(!Rne~Bs-;2wjcussJv+'!aYSO}6@B<5?ba~8LrNvj!.%*ROwungw~ng~:9;Ri^>wtnig;wHRnixDh@|(UZ.x1h@|)!#:2<H|*xHn]#-UX'3Ro)z=iT}6ARns=Bwsn_wpnaRncw]aR(#UXa&Ua*a/=]iPd'#Y&Ro'WnXf{QRm2hNvj]nZd`'T~&1`{|`#9b]{}c:'!#Wl{>@=be}]?cl{{U#:5Abb}Jds#^YaF!a*b4a#a3aPa>&Tb!bH!*a_!Eau?/a&RjY<]gj>6Vz*;:pe~DrZg,QRj1JwNZtX@wihspcJvZ&!VyX9WmOJu|!|N2WmHJvh&!]ht~Bpbcn&T(!#RmQ<s7Nu;padH#X'`+WmJ@>RmKCARhnKup=!)&Wf+:RhqNuPpf9c!#'45pd5AwghpARn(Ls@w!%,)!RmP@Wfe<E|IJva!&WmNg8vsRmLd`*.`#Y'Xa!axRn*]hrA8Rhug5s@rXg8u!RmMd8#X'X*3@rV72smdI*#UY&RmICARho~GsgxVgd)Ta'U-Y&Xa!T#RnEWnA@Wffg1uDRi0hFvK5RnBxGnG&#`%owp)@wsf+bX}Ze-*1!a*^^^Ua|!#a.aq&Ya2!a>.a6!a:aO`aJDtL[y`@Wg#>6Vz12@wzoYRoZNuPRi!NuPRhzg=ucRi,@=b`{Yg=ucRi-ACJvB!&Sh[ebSh]ebi`wUuFRm4Jw2_[y0JvB!.<Ju(!&SoG}6Shd}6<Ju(!&SoH}6She}6Kur@._g5vHRieJvx!{L2G{Kx6gd'T#?Rh82Wi5cZ#X(g1w)Rm5dW-Y(Ta#!a)!#aYa=wnfE=su2>>bU{0j9udv:<svj8uQv-7RgHdE%#^'sq9sp=>Bb_{TJv`!&g/r|snj6v(us5d,#Y(56H}[978H}]Jw5!&g1rushJvB!+j;v{u5?zDhd}6}bj;v{u5?zDhe}6}ce*#`(^^^a[aea!=!a6a*aoXb1a.!aAbL!b>,b'aL!aV@Wf|2Wlg3[y/JwNZt^@3piPw:5pgJunZou3@rsJva&!Vy_g<v~Rm#JvG'!6Vz0=<r{Ju{%!:pj@WfsiXuJu3Rm:JvZ&!WfA~Bph@c4Z&Dtwax5rubx(#:awRk1@d,#Y&RfjRfid1#,Y(@Wfp2Wlrg5s@ryKu[@!,'=]ig9wlk?Rk>g5u-rqJvy'!@9RkQcH(T#=>Ri~@<wkj(Wj(KuZB*!&<7rw@9RkRcH(T#=>Ri}@<wkj)Wj)dg(Ta2Xa9X#`-!a*CARhg@@=I}d9x;c~#X%so=<sj>2@@=aybb}XjWv0Q~EfEj3vLv;<d,#Y(56H}`978H}_dgaPaFa'a/!#a3Y0a_a;a|!1(a7-[yE3[xt;:pJNvZrrg3uJrvJwNZt=@3pIh=rt3rxPw:5pGOu!5rpJvG'!6Vys=<rz@c4Z&Dt(ax5rtJvZ!&~BpH@wsfNg-vaRlNci*U#=<wei<F}a5@Jq.!a*JQ!%@qZ23d(#Y&RjH5]jCk!u7w&u0udARjFd/prq=tyvpaEa(a:.!a1aZ(@@=I}:9wpd%=<sX55w_h}@@=I{t=ay<aU@@=I}T=ay<2@@=I})?C9:9au@9Cb]}DP~=x-fAZ(2Wl1=ay<aU@@=I}>5@d##Y+jTv|vV~EfFj]uNpn~FRfGdgaK!Z2&!a8a-Tb({E!acTbM*!a(DtY[yYd'%Y#sl[y*hHvh>Re5x2c{Z}.j4uCvcawRiMd+#X+_x&d!},<5RkX;2Hzw@x,gavfB-!{CcF&T#Roe;RodwWbBg5urRgaKvHC*_6Vz+<4opieuew&Rmq@d]&Y)X,T#X0Rh}<BqP=4qS9:ReMg/ujReNJw0!/<Jui%!bd{kawwnemRelAxUa?a3#*.&UX(Ya+a/RhvRnQ<o}9Wmtd-#Y&RgSRmw9;Rmxay=Rmyg-vaRmuxEhSrNu,v-voC!%(aR.a(a7+1Ro1>Ro5CE{A9b]{@;5x#eO{:g;urRi+KrNA!%(Ro3>Ro79;Ri_Ku@>{;&!x%gX|{KunA_+g5QRj/g3u5Rj#g>uERj%wio/xRhS&!,!#^1U}wba{8>>@=be}qC@:D5ba{7Ku+A&!}x?ba}t>>@=be}se(aA^^^Uat!b0#{pa+awUazbGa#aLb9bgaWac'a5TbS=Br!d1#`%scp_Jvl!#rT>Re0JvX&!VyN=H{Fcm#U&:pY=ReaJv2&!]h0=]nUJvG'!6Vy|=<r%JrM_=]h2@Wlud'#)U'Wf'b]{i=]h/Jvh!&~BpWg=v]RnMx+ny#'Nu;pVwjnu=]nwxJnx,T#`&Reqwjnt=]nvieu9vrRjLLuYwP(#+!th@wih5pX~Gr'g5v/Rh4KunA'!-CARnP@wwiN:Rm_9x'cvw>!|l=<saKvAA!0&3@q}>w^e1bp#&Re2Re3BDx7gH#T|f5H|eKuZ>!%(:qNAH{]Jv6!+3B2B9=b^{X<5<B92:E{ZLvhwA(a;a%!igQuyRmad+#Y}m@3Rh5d8#X'X*:AqUAHzmaxwbh<aXRnVcF}RT#Nw&cj#U(BWnug/vsRntdka)(a3+.Zb7aYYan1!bVa@Xa}[y^@b[{G=H{+hFu73Rj&Pv#5ReQcK%T#sig1v{Rj'Ku+D#'!t]~Grm~?rkKuMB!01d5#`'Vy.ta3Dtu~Hroc8#'{^45s85AwZbP&!#Rn!wghxWn#KvEA!)&2RlA2RlBx:h|#(T,=]j09Wobz>x]z/@awRoTd+#Y(az]hFhCrm4d,#Y+jTv|Q~EfMj]uNr|~FRfOdCa!Xa9_X#@<plJvf!%b`{(9;Rgwc;.!#2x7cw#T|UDb]|T5Ju={(!=@E{&Jv)&!Ab`{'awJvf!~*>>@=be{#KuY>!+&4Ezyi[ugv&RjIdea+T)#UXa&T-T&a!Rh9auRmW=]kLg5vuRn+g3u4Rn-Ow6ARn,hHus5xNk?#UX(U~)/g8v0RkD~AwkkF?Ri.OuNBwkkA?Ri/d|a2`a*^UYa.!aBTZaTa'Xa;!(!2!-a#b2[yC>6Vyq3[xr2Wi?g1rusVh%s?DtF~<5rbJs;%!DtBfswKtCj[uvuSsEu3RgVx3o:u+wN'*Zt;@3rd~Grh~?rfg8w)Lq)qE&-a%!>bI|`jWv0vV~EfCjTv|vV~Ef@j]uNpn~FRfBcK#T']gWNu7x,k7q4ai(0!hHv8<RhmkMu9vrsBuev/RhlCJvB!,g<v{wchh~@:Rhji[vrv{wchi~@:RhkdS&a5UY#Ta!RgPwwiI5BwciI~@:Rh`x'iJvj'!5]iJPu8Bwch]~@:Rhach)U#h3rp]gLh@t|Ax,hTq3ah!-(~@:Ro0Ou!5RhXj^v(pyw8unRhVd|)`,^UYas!a?/a2Z'a^Ta{Tb7Ta(a#!a,Wf&9sZ3DtAadamov=Bqt3[xig8vsRm~>waiL2b`{QJv*_Ouv2qgj<v]v2BqfdR'X*X#Y-@3qr~Gqv~?p6hHv-]glPup5Lq+q?_%*b_{qF{n9b^{rOu4ARhpKvCD!+&~Bqp:5Dbb}nwoiKl&unuTuBv]v+ueunaXRf0=Jvh!0nKufu8v1w&w7q%w&uHrz:Rgnj5w,uxDJq/(!hNw'5ReCk0s2u3w/w'5ReFd>Za&!*UaA=<wkgsRnSJv^!%Refifw3vyRgOKu_B'!,<]gkiiu:w&Rh<=C@a^<B57@2F{[<B5@aW:=3away9A5aW=<B=C@a^<B57@2F{Ie-#`(^^^bCara.b8aza6!/bZ,!adTbnTbOb+aFaS!aAT9@Wf~2Wli3Dtl2@d,#Y&RfnRfmJwJZtN~GqyJva&!VyMg<v~Rm%iXuJu3Rm9Jv[_=]ih9wlkDRkCd1#`(@Wg>2Wls3cH#T(@<Rj*=>Ri|b~'#23s9h<~El.d'#Y&Dtxi^rzvdRl#d*#U%(o|B2s`hJwSaxRmDKv4B&!1:Rmdd5#`'Vx}to~Hq{x'f1v3(!BA5ba|bJv_&!Wfug1v]ReIdO+U/Y#&G}-8wze=Rh{g1v]ReHg/uQRf/by#)ibQwERl/cH#T(@<Rj+=>Ri{cNu+vlax-!(#a0qa9<Rii2;;bU{H;x<i=&X#Rk`<4wwi=C9H~8xAI(Y#<azRi@45wXI<B9;5bb~7dL(X#Xa(+!aL6Vy{g5QqOau:5au2@ay547EzbxOcU(UX-T#Ta#:Cbb|A?wjh/b_|SOw6ARgtihr}u7Rhy<d1#T)X1@@=I|~=ay<2@@=aybb}Sj3vLv;<d,#Y(56H}A978H}@dGpvs@uAu`vcw9*!aFa+ai%(b!aXa8.a?a[ozWey=sU2@G}Nch&U#Rf_WexKu+D#'!t:~Gr`~?r^j]uNr|~FRg*j^psurwJt|RmcKv)@&!)7Rkv~Br[@wxfO:Rl3co#U'6Rezj_q#vIuavjRltwzeyh@vr5JqD0!>aY?C9:9au@9Cb]}9cl#U*5;5<H||jbuus1ucv&Rfvg1v~d/pppzqFr^a--a~!aMat1(hFv;Wiz@@=Izoj5uuv-7Rix~Cw`fk2WlVcZ#X,k)u3vWs@u2]ktg;wEx'fBq(_2Wg/jTv|vV~EfoJv]!15x'hzqG!(P~EfU~CRl_j6v(us5x4i-#T(2WmZ?C2F|d>Kq<aj1!*jTqIsBv=Wl`~Cw`fi2WlWj`v0u*~>RlR=c>Z,k#u3vWs@u2]kr<c1Z+jTqIsBv=Wla~Cw`fm2WlXdmb3!a{(arZa`bkTa%TbQTa-a9+c'!aM!/[yL=Bqug.w'RifhFvyDRj.g>vgwyk^9]k^Jv3_@WfbAARkhJw2_[x|JvB_wkoIRoKwkoJRoLd'(Y#<]gm=<9<H|yd'%_X#skDtb3awwqkgNulRkgdB#^',9:p'hJwSaxRmEBwVb8@4=H|qLu+w50&!)@3qs~?pU>Awwn;;Rn=c:Z'ARn<=<qwKvC@!/&~BqqJv6!&]eVb^z^xRge'/a%+^`#Sge}6<4Rn3=]n0Pw2>Rn8Jw0!&>Rn:>Rn6cY#a7+!a&=<wkaNw~h3z_c5Z{=wjh#=]nLKv^D!&)Vyz=bW|swYb<WetcG#T(2wxa@qVx@gD#Y&b^|V5JwG&!5bb|pg/w&RgD@x=kHs=uAvn!a%%/'+RmSRh694Ro`g-vaRmRhHv-]mlxCcS#`&ba~.5cD#Ta)P~=d,#Y(56H{>978H{Dd_#{2^Y%_+qbbb{6g3sERhsbU{?dfa.,`a(Xa<!aiX#(55RiG54RiHcI#T'WiU3RiVNvdwtfcRlKNvdd,#Y&RlHRlExQgf.1*^T'X#Sgf}6Wn4=]hfPrk>Rn7Jw0!&>Rn5>Rn9Lunw?&a2!,5<oq@@wqfdRlJj5Q~=d,#Y(~ARfcOuN]fdDKw;ay(}i!547E}j?cI#T(@5bV}iCbV}hdv(^^Tb?a40,b##Tbo!a*bR!a<b|a/!aKai!aU[yK=]o^g:v>ReGJwPZtK<7Rh+h<~El,Pv#5ReR@awwxjCg,ulRjDJv6&!]j!z?aQeeg>w=Sh<eeJw;!&axEzOg,Qosc!#*:wkeJ]eJ>x'h-u(!%Ro.w~h.zPdNZ(X,Ya![x{;9ReY;wkgxRiF:x?ap#Y&RmUg<s2Rkod]+UY0TZ'!a&A9sw<=bczLNvuw{gqzNhJwSaxRmCKuLay!#&s_Rf-55b^{uJvZa!!c%#(55Ri654wmiu5RiuawLu,vp!+}^%b_}Y9;wkgxba}o>A9:=b^}zKuh=a''!3awRk3c*'!#aHRk6c+Z&Rk5Rk4Jv)&!awRjSawd9*`#0?C2@EzMj8u<uJ5RmbjQrquJu3x,k>uq@_+=ayb^|W~ARkEOuN]k@7dhzV^X/X&a-#zRzSb`zXcJzTT#2WkVKvDBzW!%FzY9;5bbzWjQrquJu3Jw3%!b`zU=ayb^zQd:#X(T-a!6Vyywxh}=b]{Jg=u1RiAdGp~qHtzv!w(wA+a+a;<!aJaYai'anasb(=azRmV:Cbb{MLq2vb!%')RjuRjrRjtRjqx3jnqCw3!%')Rk(Rk+Rk&Rk)Lq2vb!%')Rj{RjxRjzRjwLq2vb!%')RjsRjpRjfRjex3jcqCw3!%')Rk'Rk*RjkRjl9<CbbzfOu4ARhxLq2vb!%')RjyRjvRjhRjgx=joq*uKvb!%')+-Rk.Rk%Rj~Rk-Rk#Rj}x=jdq*uKvb!%')+-Rk,Rk!Rj|RjmRjjRjidAq&qKs@uAv8Aa.'*-a@a&0!aM@a5[y73Dsy3Ds|3Dt):wxgI2sHJwJZt.~Gqxwsf0ikrzt}Rl0Jvy_[xj~HqzKv_A|D!&WfP8axRoVcf,U#k(v]v+ueunaXRf1Ju}'!g8u#Ri=jQw!sCunLprq>!,')~<5qeGzq9F{W=c##%s5au:5aU3CBE|;d4#X(D!a&6Vygx(b;#(=]ed?C2F{N<capoq2r[a&!aPa9,'Pw;5s:@@=I|,55w_h|@@=IzcP~=x'fCqB_2Wl2>aU@@=I|1OuNBc1Z+jTqIsBv=Wlc~Cw`fl2WlZ~AcTa%!Z+jTqIsBv=Wlb~Cw`fh2WlYk+uNqJsBv=WlSg,u3dca3#UXaMYa)TaB-=cM|7T#<bI}l5@B932:aV2G{BOuNBJq:|M!5Ezt=<B=C@a^<B57@2F{v>cB{/T#=ay<bI{3Jv6!a.6BKq0ah&+!5E}HP~Ef{978BaU@@=Iza<7d#.Y#978BaU@@=IzH~AJq0!(@@=IzG978BaU@@=IzFe,aU*Y&^^^bvJb,b:bFad!a,c2Ta>aL.bo6!a#CbTa'T#Re{2Wlh2@G{yg6t~Ro_NvdRfticuRQRllJv3&!x&c|zs@Jw3!%RflwpfkRlpKuL;%(!Re<@G|C2GzdhIvuBwgjAg-u0RjAKQB%!(GzZ@G|5NuuRl7d='T+Y#Vy[g<v~Rm!==G|>JvA!)@wma=]m1ifuaw&RmnLs@vT'!|/+[y,g:v>ReTJw1!#qX=x!eC{bLu+wT&)ZtZauq_~Graci&U#F|89:r_Lupvq!.)&2RlG8RfaC=x!eF{_h?rpWlmd&'!#X|&]k::xJey#`'T|+<E|&2@H|%dE#(^,g;u.RiEg6vjRiC9xCkA{O|zY#g=ucRmXKs0@!&*@G|m@awRknJuh!,3d(}gY}eJvj!%Rm):Jw3!%Rm+Rm-Ls0w(&!a(a#@b[|6cZ#X'7RkxWgAOu4ARn'dH'U#Y*Vz-Wm'CARm}d]*#a%^a*T'aK!a<9bV{PC=p*Jw4!&SgxcbB5r]idw(wBRmF7xFkt#&`(Rm/Rm8E|!JuY_9:Rl5=wrgr2:bbxd@xXfB(a*#T+!.X0X1Ta/a'T&RlDRfL>RlyARl9b[z[>RfZ:RlL:RfRwlg/ARl;9;RlxKv,A/!%7s69<74=BA5ba{-8Bde#`a<XaKYa1,a'P~=wxfB2bZ}}?C972@@=I}r8@55B9;5bb}G978B2@@=aybb}3j3vLv;<Jw3&!>Rfk=ayb^}4~Ad1#`*@@=aybb{w2@>==<bbz]dx+UY#^UaF!a9!bB'Ya1.!ajXa#%olRhD[y=3Dt#Ov5BrHKuMB%!(Rf^Wep~HrJwkiQjKr|~FRg)Ku+D#'!t5~GrF~?rDdV)UY,Z/_7RkuG{<~BrBg,rlsO:235B@bX}|d?a1!#`(6Vyn5@d##Y+jTv|vV~EfIj]uNpn~FRfH7Lq2vb1!a9-978BaU@@=Iz9978BbU}#~AJq0!(@@=Iz8978BaU@@=Iz7~AJQ|}!978BbU}!JvkaK!AdUa21-U#`a+(g/vsRn~Ou!5RPj:rmu9WhOjXuvvNr}:RhAj^v(pyw8unRn[kPr}p|u7vwv]RiSBd;pppzq@qHQa?(b.!a.a`@.|xa(hFv;Wiyj5uuv-7Riw~Cw`fg2WlU978BbU|wOuNBJqG!(P~EfD~CRlQcZ#X,k)u3vWs@u2]ksg;wEx'f@q1_2Wg.j]uNpn~FRfqJv]!15x'h{qG!(@@=IzK~CRl^j6v(us5x4i,#T(2WmY?C2F{1>Kq<aj1!*jTqIsBv=Wld~Cw`fj2Wl[j`v0u*~>RlT=c>Z,k#u3vWs@u2]kq<c1Z+jTqIsBv=Wle~Cw`fn2Wl]dn1#c(a(b^a2!b/bAT(bj!aDa7bu,a_a{c0!2T0g:v>ReD2@G{42@G{5~DpM~<5rc=Bx6i>{RT#RnI@zCx]y]z:2Jv[!zr5Awyk]9]k]dD(Y+X#6Vz.g=wKtgwhaCwgmTWj2Lu,w%_+/[y-B;b^xeg3u3Rj-2@bX{*KrJ<!+'@Wg(g?QRlC@Jv`!%b[zIwsfII}8JQ_@w|kW|=Jv(%!AqcOuNBJvEzh!bYzjLs@wP#(0!oy@>RkdJwMZtc3Dtd@BcG#T'9bWxg2@2Fznd*#Y+;2x'c}w<zizixNgwa#Z'U+!/!a'!a+w~g~z6wcn{Rn}wcnzRn|5Rh%=]nJg5vuRmvNvdRlvcprJu}w*az*a#!%.a.'Bot9qT]kj@Wg'ay2Gzv@Jv`!%b[zEwsfHI}1;ck#Ux`<Cbbx_Lu+w!a&0*!wko*wwo,So,}6Juqxf!E}PigQuyRm`d3(`#8>Rn%:A5B;bZ~%KvhCa!a2!x>k7#Uxb@b{#xaRk7Jw0!)>wwhlShl}6>wwhmShm}6CJvB!.x'hhvj{!!5Bwkhhbaz}x'hivjz~!5Bwkhibaz|xEhTrNu,v-vpD!a%&/)a3a.,%Ro2t[CE{)@3re9b]{%wjo09:rgc:Z&Ro6=<riifuaw&RmoKrNA!%(Ro4>Ro89;Ri`dSaL'UYzxZb)7Rka3xRhT&!,!#^1U}vbaz{>>@=be}yC@:D5bazzKu+A&!}{?ba}y>>@=be}wxBh[t`u~vJvr!%a!a()a,a0a4RoC=]o;Ju(!%RoGRhdwjh`=]oAg>w#Ro?g5vuRo=NvdRl|Ku]C.!&;RoEJvB!%RoORoMBx'h[v+_?w~h`}~5?w~hd~!xKh]oiptu-utv.vp!#%&a30a@a'a+(a/aOp(o~p!RoDJu(!%RoHRhewjha=]oBNvdRl}g>w#Ro@g5vuRo>c[#X']o<CauRoRAd-#Y':RkpauRoQKu]C.!&;RoFJvB!%RoNRoPBx'h]v+_?w~ha}t5?w~he}ue!/UbhYacXaW^Tc&a;b:a-c/#b&aja1(!cL+!bKbt!bmcRc9aIc?8[yW3Dtt94Rg`Jv}!&SiRMzBhEebShEMNuPRe>x7gL#TzuwjirRipc<Z&>on;>z=h-MSh.Mwqczx'a7vj&!>Re4@=ResJt__NuPRi*NuPRi)j]uNr|~FRfzKrJ>_+@Wfy@Wf]2WocKrJ<!+'@Wg%g/QRl@@Jv`!&awRl<wsfFIzgLu(w*!.*&ShBMwvhIRhI9;RhNx1hK'!#Sn]Mx1hK~0!#:2<H~7cNu+w7D*'1ZtW>Rn1~?rOc:Z&Rn2=<rQ<7wjh&=BSnLMc]#X(6Vz)w[b=a!U#9wzgMc3#&(RgMRitRis<x,gKt`ax!&+SioM=BSilMc3#&(RgKRinRimKurB,!&SiQMzBhDebShDM6BJQ!(P~Efx978B2@@=I}WLrJw!!,a*&@G}O@9wkibRid@@x'fKwC!&SlDMSfLMjUv~Q~EfKKv3@a+!(hFv-]mpx/hYZ(C5RiWz<o/MwkhY?So/M@x,gbvfB*&!SgEM:SoeeehFu3:Rgbda(,^TZa)X/7Sg[eb:2RgI~BrMC@wgkc:wwkcRerx3h(uUvK!&*,SnOM4Sh*MArRg;wHRh(x=h;rJvPwI!a4',a'0@Wg&=BSh/Mg>w=Rh=g3w*wwgGRgGcW(X#;Sg}M2Gzk@Jv`!&awRl=wsfGIz`dKZ*T'Y-:RhR7RhQg5u-p`j6v(us5d,#Y+~Awkia?RicOuNBwkibba}Ld6p~tyu_vbAa'a+!a/'a3aEa8a!>Sh,ebJv{!&Sh@ebSaReb9;SgwebNuPRi(NvdRl)NuPRi'hHu^<Rm^Jvv_@Wl(g;u1Si/ebKu'B&!*Sh?eb@Wl'z@aPeb95Si.ebcpputyvjB)!,&a+0a%ShAMWeK@G}C@WfJ9;RhMwvhH9w{ia}ix,hJvRA1(!zAn[MRhHx1hJ~*!#hFv(BSn[MBJQ!(@@=I~'978B2@@=I}2db.Ua<'X}+T#a0XaG2G}E;wkg|wuh!Rh!x,hZu,@)!&So0MVy)C5RiXACJvB!&5RiY5RiZg8w)cG}*T#2@bU}=KsA>(!a.3wkhZba~(x,h^u(A!&(SoCMRhb5Bz=h[eb?w~hb~6x,h_u(A!&(SoDMRhc5Bz=h]eb?w~hc~6e)aA1T#T,^^^c-bMb&blcPaP(a/!0!bA=b5c@a(!bfbrc#2afwmhARnjwchORnp2Wlf3DtsNvdRl-2@wpa<]m0bx(#:awRk2@Jw3!%RfhwpfgRlnKQB%!(G{V@G|'NuuRl6d='T+Y#VyUg<v~Rl~==G|<Jv+'!aYShC}6@B<5?ba~8@Jw3'!g2QRljhLrpWlOd+#Y'g.w'rIg>w*wgj@g-u0Rj@Lu+wT&)ZtUauq]~GrGci&U#F|39:rELrNvj!.%*RhCwunfw~nf~:9;Ri]>wtnhg;wHRnhx3hDs@v~!/+'@Wfr@9RkSNu&Rlo=@<5GzoKs0@_+@Wl+@awRkmJuh!-3d(}pY#qWJvj!%Rm(:Jw3!%Rm,Rm*de&!1U-U#`)Re;@G|.@9Ri82@wjfvRlq=@<5GzpLvOvr!).&2RlF8Rf`C=x!eE{.Jw3_g2QRlkhLrpWlPde(!#U{s,UXa*Ta'[y'g:v>ReS;x0PZ&RnlRnn~HrKJw1}f!=x!eB|2w]aP(#Xa&a*Ta.Ua2a7=]iOd'#Y&Ro&WnWg;u.RiDg6vjRiBNvdRlzhNvj]nYJuW_2Wm3x)kFze{9d])!a.!,Y01!#&aC!a3RndC=ox~BrC@2b^{pg,rlse7x'ksuq!%Rm.E{xidw(wBRmGx9o+)X#wwo-So-}69:Rl4@xSf@a#XZ'X)X,Ta(/ARl8b[xc>RfY:RlI:RfQwlg.ARl:9;Rlwdn'#^XafaQa1X1TaHTa)@b[{zcZ#X'7RkwWg@Ou4ARn&x)kG#{,g7u/RkGdH'U#Y*Vz'Wm&CARm|bx#(A]gUbUzJj9Q~=d,#Y(56H}l978H{U7d,0#U*2>ABb_xZ978BbU{e~AJQ{g!978BbU{hxMh?ad{oUYZ.x1h?{l!#:2<H{mx3n[t{vl!,&a%3Ro(z=iS}6ARnr=Bwsn^wvn`Rnbd`*T}B0!#^X'BG{c9b]{a>>@=be}F?JvS!&BG{d7BG}(Bde#`a1X,Ya@!a'P~=wxf@2bZ}I56B2@@=aybb}08@55B9;5bb}<j3vLv;<Jw3&!>Rfg=ayb^}&OuNBKuLA!)a!P~=x#fD{f2@>==<bbzl?C972@@=Ix^d6rSu,v7w*C(0a)a6#B+a%!sQ[y?3Dt%3[xn~<5rLOu!5p@Ku+D#'!t7~GrP~?rNKvlaya7'!h+v-5qMg=t|cd,U#5AAaa5Abb{S@52B5@a[@52B5Gx[iXueu;d<#`a(!/549C;ag>23ExY5@Dah89b^~689Jv)!~2b[~1Lv'w(%*!a#bX|aPrmawRe]keu7uhv-q6rxu,q`xTo]/a5aU!bNaDXbi!b-!ao!b<bwA!#5@B932:aV2G|:d-)Y#hJrL>RhG<7@C5<H|_=Cau:5aj5@B932:bJ|ng>vIbs)#?C2F|9jPv0w.vISh-MKvUaz(.!9ABbb|[5;5<H|Eg>unwfh;9:4E|YjQsBt|vjx'hYq3!(?C2F|J:2<BaY?C2F|GOu!5x,g|p{ah!-(?C2F|c9:4E|OjXuvvNr}:Rh&i[w*t|cd+U#jJvsu)vsSn~Mkfrmu9p}u7vwv]So!McW#Xa!ax5@A5aY:5;5<H|>kJv~vYrquJu3x4ib#T)2@SmZM?C2F|Bj:rmu9@xPhI(a*a#U#`a3-5Abb|L~@:RhK9:4E|0@52B5G|#C::aY?C2F|-:2<BaY?C2F|.5Jvk!a)javYrquJu3x4ia#T)2@SmYM?C2F|HAxPhH(!a#U#`a*-5Abb|4~@:RhJ9:4E|R@52B5G|F:2<BaY?C2F|Sc^#Xa2j=Qq5CJvB!-g<v{z;hhM?C2F|Zi[vrv{z;hiM?C2F|XKsA>!a)-g<v{z;h[eb?C2F|]i[vrv{z;h]eb?C2F|^iZu.vix,hZq3ah!.(?C2F|QOu!5ShXM:2<BaY?C2F|P", 13494, 2713, 49, 25, 61), Oe;
(function(e) {
  e[e.VALUE_LENGTH = 49152] = "VALUE_LENGTH", e[e.FLAG13 = 8192] = "FLAG13", e[e.BRANCH_LENGTH = 8064] = "BRANCH_LENGTH", e[e.JUMP_TABLE = 127] = "JUMP_TABLE", e[e.VALUE_MASK = 8191] = "VALUE_MASK";
})(Oe || (Oe = {}));
function Lt(e) {
  "@babel/helpers - typeof";
  return Lt = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, Lt(e);
}
function _c(e, t) {
  if (Lt(e) != "object" || !e) return e;
  var n = e[Symbol.toPrimitive];
  if (n !== void 0) {
    var a = n.call(e, t);
    if (Lt(a) != "object") return a;
    throw TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function Cc(e) {
  var t = _c(e, "string");
  return Lt(t) == "symbol" ? t : t + "";
}
function J(e, t, n) {
  return (t = Cc(t)) in e ? Object.defineProperty(e, t, {
    value: n,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = n, e;
}
var Je;
(function(e) {
  e[e.AMP = 38] = "AMP", e[e.NUM = 35] = "NUM", e[e.SEMI = 59] = "SEMI", e[e.EQUALS = 61] = "EQUALS", e[e.ZERO = 48] = "ZERO", e[e.NINE = 57] = "NINE", e[e.LOWER_A = 97] = "LOWER_A", e[e.LOWER_X = 120] = "LOWER_X";
})(Je || (Je = {}));
var rn = 32, yi = 21, Nc = 2097151, Jn = 2047, wi = 0;
function Ec(e) {
  let t = e >>> yi;
  return t === Jn ? wi : t;
}
function Rc(e) {
  return e - Je.ZERO >>> 0 <= 9;
}
function Ac(e) {
  return (e | rn) - Je.LOWER_A >>> 0 <= 5;
}
function Sc(e) {
  return (e | rn) - Je.LOWER_A >>> 0 <= 25;
}
var ja;
(function(e) {
  e[e.EntityStart = 0] = "EntityStart", e[e.NumericStart = 1] = "NumericStart", e[e.NumericDecimal = 2] = "NumericDecimal", e[e.NumericHex = 3] = "NumericHex", e[e.NamedEntity = 4] = "NamedEntity";
})(ja || (ja = {}));
var Wa;
(function(e) {
  e[e.Legacy = 0] = "Legacy", e[e.Strict = 1] = "Strict", e[e.Attribute = 2] = "Attribute";
})(Wa || (Wa = {}));
function Dc(e, t, n, a) {
  let r = (t & Oe.BRANCH_LENGTH) >> 7, i = t & Oe.JUMP_TABLE;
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
function Ha(e, t, n) {
  return n === 1 ? String.fromCharCode(e[t] & Oe.VALUE_MASK) : n === 2 ? String.fromCharCode(e[t + 1]) : String.fromCharCode(e[t + 1], e[t + 2]);
}
function Tc(e, t, n) {
  let a = t + 1, r = 0, i = a;
  if (a < n && (e.charCodeAt(a) | rn) === Je.LOWER_X) for (a += 1, i = a; a < n; ) {
    let s = e.charCodeAt(a);
    if (Rc(s)) r = r * 16 + (s - Je.ZERO);
    else if (Ac(s)) r = r * 16 + ((s | rn) - Je.LOWER_A + 10);
    else break;
    a += 1;
  }
  else for (; a < n; ) {
    let s = e.charCodeAt(a) - Je.ZERO;
    if (s >>> 0 > 9) break;
    r = r * 10 + s, a += 1;
  }
  if (a === i) return 0;
  a < n && e.charCodeAt(a) === Je.SEMI && (a += 1), r > 1114111 && (r = 1114112);
  let o = a - t;
  return o >= Jn && (wi = o, o = Jn), o << yi | r;
}
function Fc(e, t, n) {
  let a = xc, r = e.indexOf("&");
  if (r < 0) return e;
  let i = e.length, o = 0, s = "", c = a[0], d = c & Oe.JUMP_TABLE, h = (c & Oe.BRANCH_LENGTH) >> 7;
  do {
    let u = r + 1, f = e.charCodeAt(u), g, m;
    if (f === Je.NUM) {
      let k = Tc(e, u, i);
      g = Ec(k), g > 0 && e.charCodeAt(u + g - 1) !== Je.SEMI && (g = 0), m = g === 0 ? "" : yc(k & Nc);
    } else if (Sc(f)) {
      g = 0, m = "";
      let k = f - d, b;
      if (k >>> 0 < h) {
        let E = a[1 + k];
        b = E === 0 ? -1 : h + E & 65535;
      } else b = -1;
      let v = 0, q = 0, y = b < 0 ? 0 : a[b], w = u + 1;
      e: for (; w < i; ) {
        for (; !(y & (Oe.VALUE_LENGTH | Oe.FLAG13)) && y & Oe.JUMP_TABLE; ) {
          let _ = y & Oe.JUMP_TABLE, N = (y & Oe.BRANCH_LENGTH) >> 7;
          if (N === 0) {
            if (e.charCodeAt(w) !== _) break e;
            b += 1;
          } else {
            let x = e.charCodeAt(w) - _;
            if (x >>> 0 >= N) break e;
            let R = a[b + 1 + x];
            if (R === 0) break e;
            b = b + N + R & 65535;
          }
          if (y = a[b], w += 1, w >= i) break e;
        }
        if ((y & (Oe.VALUE_LENGTH | Oe.FLAG13)) === Oe.FLAG13) {
          let _ = (y & Oe.BRANCH_LENGTH) >> 7;
          if (e.charCodeAt(w) !== (y & Oe.JUMP_TABLE)) break;
          w += 1;
          let N = _ - 1, x = b + 1, R = 0;
          for (; R + 1 < N; R += 2) {
            let $ = a[x];
            if (e.charCodeAt(w) !== ($ & 255) || (w += 1, e.charCodeAt(w) !== ($ >> 8 & 255))) break e;
            w += 1, x += 1;
          }
          if (R < N) {
            if (e.charCodeAt(w) !== (a[x] & 255)) break;
            w += 1;
          }
          b += 1 + (_ >> 1), y = a[b];
          continue;
        }
        let E = y >>> 14, z = e.charCodeAt(w);
        if (E !== 0) {
          if (z === Je.SEMI) {
            g = w - u + 1, m = E === 1 ? String.fromCharCode(y & Oe.VALUE_MASK) : Ha(a, b, E);
            break;
          }
          if (E === 1) break;
        }
        let D = Dc(a, y, b + (E || 1), z);
        if (D < 0) break;
        b = D, y = a[b], w += 1;
      }
      m === "" && g > 0 && (m = Ha(a, v, q));
    } else g = 0, m = "";
    g === 0 || n ? r = u : (o < r && (s += e.slice(o, r)), s += m, r = o = u + g), e.charCodeAt(r) !== Je.AMP && (r = e.indexOf("&", r));
  } while (r >= 0);
  return s + e.slice(o);
}
function xi(e) {
  return Fc(e, !0, !1);
}
var Mc = /* @__PURE__ */ hn({
  arrayReplaceAt: () => Ic,
  asciiTrim: () => fn,
  callable: () => _i,
  escapeHtml: () => kt,
  escapeRE: () => Jc,
  fromCodePoint: () => Bt,
  isMdAsciiPunct: () => Ut,
  isPunctChar: () => Ni,
  isPunctCharCode: () => Pt,
  isSpace: () => Ce,
  isValidEntityCode: () => aa,
  isWhiteSpace: () => $t,
  lib: () => Kc,
  normalizeReference: () => pn,
  unescapeAll: () => At,
  unescapeMd: () => $c
});
function _i(e) {
  let t = function(...n) {
    return Reflect.construct(e, n, new.target && new.target !== t ? new.target : e);
  };
  return Object.defineProperty(t, "name", { value: e.name }), Object.setPrototypeOf(t, e), t.prototype = e.prototype, t;
}
function Ic(e, t, n) {
  return [].concat(e.slice(0, t), n, e.slice(t + 1));
}
function aa(e) {
  return !(e >= 55296 && e <= 57343 || e >= 64976 && e <= 65007 || (e & 65535) == 65535 || (e & 65535) == 65534 || e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e >= 127 && e <= 159 || e > 1114111);
}
function Bt(e) {
  if (e > 65535) {
    e -= 65536;
    let t = 55296 + (e >> 10), n = 56320 + (e & 1023);
    return String.fromCharCode(t, n);
  }
  return String.fromCharCode(e);
}
var Ci = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, Oc = RegExp(`${Ci.source}|&([a-z#][a-z0-9]{1,31});`, "gi"), Lc = /^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;
function Bc(e, t) {
  if (t.charCodeAt(0) === 35 && Lc.test(t)) {
    let a = t[1].toLowerCase() === "x" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
    return aa(a) ? Bt(a) : e;
  }
  let n = xi(e);
  return n === e ? e : n;
}
function $c(e) {
  return e.indexOf("\\") < 0 ? e : e.replace(Ci, "$1");
}
function At(e) {
  return e.indexOf("\\") < 0 && e.indexOf("&") < 0 ? e : e.replace(Oc, function(t, n, a) {
    return n || Bc(t, a);
  });
}
var Pc = /[&<>"]/, Uc = /[&<>"]/g, jc = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};
function Wc(e) {
  return jc[e];
}
function kt(e) {
  return Pc.test(e) ? e.replace(Uc, Wc) : e;
}
var Hc = /[.?*+^$[\]\\(){}|-]/g;
function Jc(e) {
  return e.replace(Hc, "\\$&");
}
function Ce(e) {
  switch (e) {
    case 9:
    case 32:
      return !0;
  }
  return !1;
}
function $t(e) {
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
function Ni(e) {
  return na.test(e) || ki.test(e);
}
function Pt(e) {
  return Ni(Bt(e));
}
function Ut(e) {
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
function pn(e) {
  return e = e.trim().replace(/\s+/g, " "), e.toLowerCase().toUpperCase();
}
function Ja(e) {
  return e === 32 || e === 9 || e === 10 || e === 13;
}
function fn(e) {
  let t = 0;
  for (; t < e.length && Ja(e.charCodeAt(t)); t++) ;
  let n = e.length - 1;
  for (; n >= t && Ja(e.charCodeAt(n)); n--) ;
  return e.slice(t, n + 1);
}
var Kc = {
  mdurl: mc,
  ucmicro: bc
};
function Zc(e, t, n) {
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
function Gc(e, t, n) {
  let a, r = t, i = {
    ok: !1,
    pos: 0,
    str: ""
  };
  if (e.charCodeAt(r) === 60) {
    for (r++; r < n; ) {
      if (a = e.charCodeAt(r), a === 10 || a === 60) return i;
      if (a === 62) return i.pos = r + 1, i.str = At(e.slice(t + 1, r)), i.ok = !0, i;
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
  return t === r || o !== 0 || (i.str = At(e.slice(t, r)), i.pos = r, i.ok = !0), i;
}
function Xc(e, t, n, a) {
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
    if (r = e.charCodeAt(i), r === o.marker) return o.pos = i + 1, o.str += At(e.slice(t, i)), o.ok = !0, o;
    if (r === 40 && o.marker === 41) return o;
    r === 92 && i + 1 < n && i++, i++;
  }
  return o.can_continue = !0, o.str += At(e.slice(t, i)), o;
}
var Yc = /* @__PURE__ */ hn({
  parseLinkDestination: () => Gc,
  parseLinkLabel: () => Zc,
  parseLinkTitle: () => Xc
}), qt = class {
  constructor(e, t, n) {
    J(this, "map", null), J(this, "level", 0), J(this, "children", null), J(this, "content", ""), J(this, "markup", ""), J(this, "info", ""), J(this, "block", !1), J(this, "hidden", !1), this.type = e, this.tag = t, this.attrs = null, this.nesting = n, this.meta = null;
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
}, jt = class {
  constructor() {
    J(this, "__rules__", []), J(this, "__cache__", null);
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
}, tt = {};
tt.code_inline = function(e, t, n, a, r) {
  let i = e[t];
  return `<code${r.renderAttrs(i)}>${kt(i.content)}</code>`;
}, tt.code_block = function(e, t, n, a, r) {
  let i = e[t];
  return `<pre${r.renderAttrs(i)}><code>${kt(e[t].content)}</code></pre>
`;
}, tt.fence = function(e, t, n, a, r) {
  let i = e[t], o = i.info ? At(i.info).trim() : "", s = "", c = "";
  if (o) {
    let h = o.split(/(\s+)/g);
    s = h[0], c = h.slice(2).join("");
  }
  let d;
  if (d = n.highlight && n.highlight(i.content, s, c) || kt(i.content), d.indexOf("<pre") === 0) return d + `
`;
  if (o) {
    let h = i.attrIndex("class"), u = i.attrs ? i.attrs.slice() : [];
    h < 0 ? u.push(["class", `${n.langPrefix}${s}`]) : (u[h] = [u[h][0], u[h][1]], u[h][1] += ` ${n.langPrefix}${s}`);
    let f = { attrs: u };
    return `<pre><code${r.renderAttrs(f)}>${d}</code></pre>
`;
  }
  return `<pre><code${r.renderAttrs(i)}>${d}</code></pre>
`;
}, tt.image = function(e, t, n, a, r) {
  let i = e[t];
  return i.attrs[i.attrIndex("alt")][1] = r.renderInlineAsText(i.children, n, a), r.renderToken(e, t, n);
}, tt.hardbreak = function(e, t, n) {
  return n.xhtmlOut ? `<br />
` : `<br>
`;
}, tt.softbreak = function(e, t, n) {
  return n.breaks ? n.xhtmlOut ? `<br />
` : `<br>
` : `
`;
}, tt.text = function(e, t) {
  return kt(e[t].content);
}, tt.html_block = function(e, t) {
  return e[t].content;
}, tt.html_inline = function(e, t) {
  return e[t].content;
};
var Ei = class {
  constructor() {
    J(this, "rules", Object.assign({}, tt));
  }
  renderAttrs(e) {
    let t, n, a;
    if (!e.attrs) return "";
    for (a = "", t = 0, n = e.attrs.length; t < n; t++) a += ` ${kt(e.attrs[t][0])}="${kt(String(e.attrs[t][1]))}"`;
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
}, Ri = class {
  constructor(e, t, n) {
    J(this, "tokens", []), J(this, "inlineMode", !1), J(this, "Token", qt), this.src = e, this.env = n, this.md = t;
  }
}, Vc = /\r\n?/g, Qc = /\0/g;
function ed(e) {
  let t;
  t = e.src.replace(Vc, `
`), t = t.replace(Qc, "�"), e.src = t;
}
function td(e) {
  let t;
  e.inlineMode ? (t = new e.Token("inline", "", 0), t.content = e.src, t.map = [0, 1], t.children = [], e.tokens.push(t)) : e.md.block.parse(e.src, e.md, e.env, e.tokens);
}
function nd(e) {
  let t = e.tokens, n = 0;
  for (let a = 0; a < t.length; a++) t[a].type !== "reference_definition" && (a !== n && (t[n] = t[a]), n++);
  t.length !== n && (t.length = n);
}
function ad(e) {
  let t = e.tokens;
  for (let n = 0, a = t.length; n < a; n++) {
    let r = t[n];
    r.type === "inline" && e.md.inline.parse(r.content, e.md, e.env, r.children);
  }
}
function rd(e) {
  return /^<a[>\s]/i.test(e);
}
function id(e) {
  return /^<\/a\s*>/i.test(e);
}
function sd(e) {
  let t = e.tokens;
  if (e.md.options.linkify) for (let n = 0, a = t.length; n < a; n++) {
    if (t[n].type !== "inline" || !e.md.linkify.test(t[n].content)) continue;
    let r = t[n].children, i = [], o = 0;
    for (let s = r.length - 1; s >= 0; s--) {
      let c = r[s];
      if (c.type === "link_close") for (s--; r[s].level !== c.level && r[s].type !== "link_open"; ) s--;
      else if (c.type === "html_inline" && (rd(c.content) && o > 0 && o--, id(c.content) && o++), !(o > 0) && c.type === "text" && e.md.linkify.test(c.content)) {
        let d = c.content, h = e.md.linkify.match(d), u = [], f = c.level, g = 0;
        h.length > 0 && h[0].index === 0 && s > 0 && r[s - 1].type === "text_special" && (h = h.slice(1));
        for (let m = 0; m < h.length; m++) {
          let k = h[m].url, b = e.md.normalizeLink(k);
          if (!e.md.validateLink(b)) continue;
          let v = h[m].text;
          v = h[m].schema ? h[m].schema === "mailto:" && !/^mailto:/i.test(v) ? e.md.normalizeLinkText(`mailto:${v}`).replace(/^mailto:/, "") : e.md.normalizeLinkText(v) : e.md.normalizeLinkText(`http://${v}`).replace(/^http:\/\//, "");
          let q = h[m].index;
          if (q > g) {
            let z = new e.Token("text", "", 0);
            z.content = d.slice(g, q), z.level = f, u.push(z);
          }
          let y = new e.Token("link_open", "a", 1);
          y.attrs = [["href", b]], y.level = f++, y.markup = "linkify", y.info = "auto", u.push(y);
          let w = new e.Token("text", "", 0);
          w.content = v, w.level = f, u.push(w);
          let E = new e.Token("link_close", "a", -1);
          E.level = --f, E.markup = "linkify", E.info = "auto", u.push(E), g = h[m].lastIndex;
        }
        if (g < d.length) {
          let m = new e.Token("text", "", 0);
          m.content = d.slice(g), m.level = f, u.push(m);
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
        let f = i[d];
        if ((f == null ? void 0 : f.index) === u) {
          for (let g of f.nodes) c[h++] = g;
          d++;
        } else c[h++] = r[u];
      }
      t[n].children = c;
    }
  }
}
var Ai = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/, od = /\((c|tm|r)\)/i, ld = /\((c|tm|r)\)/gi, cd = {
  c: "©",
  r: "®",
  tm: "™"
};
function dd(e, t) {
  return cd[t.toLowerCase()];
}
function ud(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && (a.content = a.content.replace(ld, dd)), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function hd(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && Ai.test(a.content) && (a.content = a.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/gm, "$1—").replace(/(^|\s)--(?=\s|$)/gm, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, "$1–")), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function pd(e) {
  let t;
  if (e.md.options.typographer) for (t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && (od.test(e.tokens[t].content) && ud(e.tokens[t].children), Ai.test(e.tokens[t].content) && hd(e.tokens[t].children));
}
var fd = /['"]/, Ka = /['"]/g, Za = "’", gd = 1e3;
function Ga(e, t, n) {
  for (; e.length > n; ) {
    let a = e.pop();
    a.isSingleQuote ? t.single = a.prevSameQuoteIdx : t.double = a.prevSameQuoteIdx;
  }
}
function Zt(e, t, n, a) {
  e[t] || (e[t] = []), e[t].push({
    pos: n,
    ch: a
  });
}
function md(e, t) {
  let n = "", a = 0;
  t.sort((r, i) => r.pos - i.pos);
  for (let r = 0; r < t.length; r++) {
    let i = t[r];
    n += e.slice(a, i.pos) + i.ch, a = i.pos + 1;
  }
  return n + e.slice(a);
}
function bd(e, t) {
  let n, a = [], r = {
    single: -1,
    double: -1
  }, i = {};
  for (let o = 0; o < e.length; o++) {
    let s = e[o], c = e[o].level;
    for (n = a.length - 1; n >= 0 && !(a[n].level <= c); n--) ;
    if (Ga(a, r, n + 1), s.type !== "text") continue;
    let d = s.content, h = 0, u = d.length;
    e: for (; h < u; ) {
      Ka.lastIndex = h;
      let f = Ka.exec(d);
      if (!f) break;
      let g = !0, m = !0;
      h = f.index + 1;
      let k = f[0] === "'", b = 32;
      if (f.index - 1 >= 0) b = d.charCodeAt(f.index - 1);
      else for (n = o - 1; n >= 0 && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n--) if (e[n].content) {
        b = e[n].content.charCodeAt(e[n].content.length - 1);
        break;
      }
      let v = 32;
      if (h < u) v = d.charCodeAt(h);
      else for (n = o + 1; n < e.length && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n++) if (e[n].content) {
        v = e[n].content.charCodeAt(0);
        break;
      }
      let q = Ut(b) || Pt(b), y = Ut(v) || Pt(v), w = $t(b), E = $t(v);
      if (E ? g = !1 : y && (w || q || (g = !1)), w ? m = !1 : q && (E || y || (m = !1)), v === 34 && f[0] === '"' && b >= 48 && b <= 57 && (m = g = !1), g && m && (g = q, m = y), !g && !m) k && Zt(i, o, f.index, Za);
      else {
        if (m && (n = k ? r.single : r.double, n >= 0 && a[n].level === c)) {
          let z = a[n], D, _;
          k ? (D = t.md.options.quotes[2], _ = t.md.options.quotes[3]) : (D = t.md.options.quotes[0], _ = t.md.options.quotes[1]), Zt(i, o, f.index, _), Zt(i, z.tokenIdx, z.contentPos, D), Ga(a, r, n);
          continue e;
        }
        if (g) {
          if (a.length >= gd) return;
          a.push({
            tokenIdx: o,
            contentPos: f.index,
            isSingleQuote: k,
            level: c,
            prevSameQuoteIdx: k ? r.single : r.double
          }), k ? r.single = a.length - 1 : r.double = a.length - 1;
        } else m && k && Zt(i, o, f.index, Za);
      }
    }
  }
  Object.keys(i).forEach(function(o) {
    let s = Number(o);
    e[s].content = md(e[s].content, i[o]);
  });
}
function vd(e) {
  if (e.md.options.typographer) for (let t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && fd.test(e.tokens[t].content) && bd(e.tokens[t].children, e);
}
function zd(e) {
  let t, n, a = e.length;
  for (t = 0; t < a; t++) e[t].type === "text_special" && (e[t].type = "text");
  for (t = n = 0; t < a; t++) e[t].type === "text" && t + 1 < a && e[t + 1].type === "text" ? e[t + 1].content = e[t].content + e[t + 1].content : (t !== n && (e[n] = e[t]), n++);
  t !== n && (e.length = n);
}
function kd(e) {
  let t, n, a = e.tokens, r = a.length;
  for (let i = 0; i < r; i++) {
    if (a[i].type !== "inline") continue;
    let o = a[i].children, s = o.length;
    for (t = 0; t < s; t++) o[t].type === "text_special" && (o[t].type = "text"), o[t].children && zd(o[t].children);
    for (t = n = 0; t < s; t++) o[t].type === "text" && t + 1 < s && o[t + 1].type === "text" ? o[t + 1].content = o[t].content + o[t + 1].content : (t !== n && (o[n] = o[t]), n++);
    t !== n && (o.length = n);
  }
}
var xn = [
  ["normalize", ed],
  ["block", td],
  ["strip_references", nd],
  ["inline", ad],
  ["linkify", sd],
  ["replacements", pd],
  ["smartquotes", vd],
  ["text_join", kd]
], Si = class {
  constructor() {
    J(this, "ruler", new jt()), J(this, "State", Ri);
    for (let e = 0; e < xn.length; e++) this.ruler.push(xn[e][0], xn[e][1]);
  }
  process(e) {
    let t = this.ruler.getRules("");
    for (let n = 0, a = t.length; n < a; n++) t[n](e);
  }
}, Di = class {
  constructor(e, t, n, a) {
    J(this, "bMarks", []), J(this, "eMarks", []), J(this, "tShift", []), J(this, "sCount", []), J(this, "bsCount", []), J(this, "blkIndent", 0), J(this, "line", 0), J(this, "lineMax", 0), J(this, "tight", !1), J(this, "listIndent", -1), J(this, "parentType", "root"), J(this, "level", 0), J(this, "Token", qt), this.src = e, this.md = t, this.env = n, this.tokens = a;
    let r = this.src;
    for (let i = 0, o = 0, s = 0, c = 0, d = r.length, h = !1; o < d; o++) {
      let u = r.charCodeAt(o);
      if (!h) {
        if (Ce(u)) {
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
    let a = new qt(e, t, n);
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
    for (let t = this.src.length; e < t && Ce(this.src.charCodeAt(e)); e++) ;
    return e;
  }
  skipSpacesBack(e, t) {
    if (e <= t) return e;
    for (; e > t; ) if (!Ce(this.src.charCodeAt(--e))) return e + 1;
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
        if (Ce(u)) u === 9 ? s += 4 - (s + this.bsCount[o]) % 4 : s++;
        else if (d - c < this.tShift[o]) s++;
        else break;
        d++;
      }
      s > n ? r[i] = Array(s - n + 1).join(" ") + this.src.slice(d, h) : r[i] = this.src.slice(d, h);
    }
    return r.join("");
  }
}, qd = 65536;
function _n(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
  return e.src.slice(n, a);
}
function Xa(e) {
  let t = [], n = e.length, a = 0, r = e.charCodeAt(a), i = !1, o = 0, s = "";
  for (; a < n; ) r === 124 && (i ? (s += e.substring(o, a - 1), o = a) : (t.push(s + e.substring(o, a)), s = "", o = a + 1)), i = r === 92, a++, r = e.charCodeAt(a);
  return t.push(s + e.substring(o)), t;
}
function yd(e, t, n, a) {
  if (t + 2 > n) return !1;
  let r = t + 1;
  if (e.sCount[r] < e.blkIndent || e.sCount[r] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[r] + e.tShift[r];
  if (i >= e.eMarks[r]) return !1;
  let o = e.src.charCodeAt(i++);
  if (o !== 124 && o !== 45 && o !== 58 || i >= e.eMarks[r]) return !1;
  let s = e.src.charCodeAt(i++);
  if (s !== 124 && s !== 45 && s !== 58 && !Ce(s) || o === 45 && Ce(s)) return !1;
  for (; i < e.eMarks[r]; ) {
    let w = e.src.charCodeAt(i);
    if (w !== 124 && w !== 45 && w !== 58 && !Ce(w)) return !1;
    i++;
  }
  let c = _n(e, t + 1), d = c.split("|"), h = [];
  for (let w = 0; w < d.length; w++) {
    let E = d[w].trim();
    if (!E) {
      if (w === 0 || w === d.length - 1) continue;
      return !1;
    }
    if (!/^:?-+:?$/.test(E)) return !1;
    E.charCodeAt(E.length - 1) === 58 ? h.push(E.charCodeAt(0) === 58 ? "center" : "right") : E.charCodeAt(0) === 58 ? h.push("left") : h.push("");
  }
  if (c = _n(e, t).trim(), c.indexOf("|") === -1 || e.sCount[t] - e.blkIndent >= 4) return !1;
  d = Xa(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop();
  let u = d.length;
  if (u === 0 || u !== h.length) return !1;
  if (a) return !0;
  let f = e.parentType;
  e.parentType = "table";
  let g = e.md.block.ruler.getRules("blockquote"), m = e.push("table_open", "table", 1), k = [t, 0];
  m.map = k;
  let b = e.push("thead_open", "thead", 1);
  b.map = [t, t + 1];
  let v = e.push("tr_open", "tr", 1);
  v.map = [t, t + 1];
  for (let w = 0; w < d.length; w++) {
    let E = e.push("th_open", "th", 1);
    h[w] && (E.attrs = [["style", `text-align:${h[w]}`]]);
    let z = e.push("inline", "", 0);
    z.content = d[w].trim(), z.children = [], e.push("th_close", "th", -1);
  }
  e.push("tr_close", "tr", -1), e.push("thead_close", "thead", -1);
  let q, y = 0;
  for (r = t + 2; r < n && !(e.sCount[r] < e.blkIndent); r++) {
    let w = !1;
    for (let z = 0, D = g.length; z < D; z++) if (g[z](e, r, n, !0)) {
      w = !0;
      break;
    }
    if (w || (c = _n(e, r).trim(), !c) || e.sCount[r] - e.blkIndent >= 4 || (d = Xa(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop(), y += u - d.length, y > qd)) break;
    if (r === t + 2) {
      let z = e.push("tbody_open", "tbody", 1);
      z.map = q = [t + 2, 0];
    }
    let E = e.push("tr_open", "tr", 1);
    E.map = [r, r + 1];
    for (let z = 0; z < u; z++) {
      let D = e.push("td_open", "td", 1);
      h[z] && (D.attrs = [["style", `text-align:${h[z]}`]]);
      let _ = e.push("inline", "", 0);
      _.content = d[z] ? d[z].trim() : "", _.children = [], e.push("td_close", "td", -1);
    }
    e.push("tr_close", "tr", -1);
  }
  return q && (e.push("tbody_close", "tbody", -1), q[1] = r), e.push("table_close", "table", -1), k[1] = r, e.parentType = f, e.line = r, !0;
}
function wd(e, t, n) {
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
function xd(e, t, n, a) {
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
  let u = t, f = !1;
  for (; u++, !(u >= n || (r = s = e.bMarks[u] + e.tShift[u], i = e.eMarks[u], r < i && e.sCount[u] < e.blkIndent)); ) if (e.src.charCodeAt(r) === o && !(e.sCount[u] - e.blkIndent >= 4) && (r = e.skipChars(r, o), !(r - s < c) && (r = e.skipSpaces(r), !(r < i)))) {
    f = !0;
    break;
  }
  c = e.sCount[t], e.line = u + +!!f;
  let g = e.push("fence", "code", 0);
  return g.info = h, g.content = e.getLines(t + 1, u, c, !0), g.markup = d, g.map = [t, e.line], !0;
}
function _d(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t], o = e.lineMax;
  if (e.sCount[t] - e.blkIndent >= 4 || e.src.charCodeAt(r) !== 62) return !1;
  if (a) return !0;
  let s = [], c = [], d = [], h = [], u = e.md.block.ruler.getRules("blockquote"), f = e.parentType;
  e.parentType = "blockquote";
  let g = !1, m;
  for (m = t; m < n; m++) {
    let y = e.sCount[m] < e.blkIndent;
    if (r = e.bMarks[m] + e.tShift[m], i = e.eMarks[m], r >= i) break;
    if (e.src.charCodeAt(r++) === 62 && !y) {
      let E = e.sCount[m] + 1, z, D;
      e.src.charCodeAt(r) === 32 ? (r++, E++, D = !1, z = !0) : e.src.charCodeAt(r) === 9 ? (z = !0, (e.bsCount[m] + E) % 4 == 3 ? (r++, E++, D = !1) : D = !0) : z = !1;
      let _ = E;
      for (s.push(e.bMarks[m]), e.bMarks[m] = r; r < i; ) {
        let N = e.src.charCodeAt(r);
        if (Ce(N)) N === 9 ? _ += 4 - (_ + e.bsCount[m] + +!!D) % 4 : _++;
        else break;
        r++;
      }
      g = r >= i, c.push(e.bsCount[m]), e.bsCount[m] = e.sCount[m] + 1 + +!!z, d.push(e.sCount[m]), e.sCount[m] = _ - E, h.push(e.tShift[m]), e.tShift[m] = r - e.bMarks[m];
      continue;
    }
    if (g) break;
    let w = !1;
    for (let E = 0, z = u.length; E < z; E++) if (u[E](e, m, n, !0)) {
      w = !0;
      break;
    }
    if (w) {
      e.lineMax = m, e.blkIndent !== 0 && (s.push(e.bMarks[m]), c.push(e.bsCount[m]), h.push(e.tShift[m]), d.push(e.sCount[m]), e.sCount[m] -= e.blkIndent);
      break;
    }
    s.push(e.bMarks[m]), c.push(e.bsCount[m]), h.push(e.tShift[m]), d.push(e.sCount[m]), e.sCount[m] = -1;
  }
  let k = e.blkIndent;
  e.blkIndent = 0;
  let b = e.push("blockquote_open", "blockquote", 1);
  b.markup = ">";
  let v = [t, 0];
  b.map = v, e.md.block.tokenize(e, t, m);
  let q = e.push("blockquote_close", "blockquote", -1);
  q.markup = ">", e.lineMax = o, e.parentType = f, v[1] = e.line;
  for (let y = 0; y < h.length; y++) e.bMarks[y + t] = s[y], e.tShift[y + t] = h[y], e.sCount[y + t] = d[y], e.bsCount[y + t] = c[y];
  return e.blkIndent = k, !0;
}
function Cd(e, t, n, a) {
  let r = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[t] + e.tShift[t], o = e.src.charCodeAt(i++);
  if (o !== 42 && o !== 45 && o !== 95) return !1;
  let s = 1;
  for (; i < r; ) {
    let d = e.src.charCodeAt(i++);
    if (d !== o && !Ce(d)) return !1;
    d === o && s++;
  }
  if (s < 3) return !1;
  if (a) return !0;
  e.line = t + 1;
  let c = e.push("hr", "hr", 0);
  return c.map = [t, e.line], c.markup = Array(s + 1).join(String.fromCharCode(o)), !0;
}
function Ya(e, t) {
  let n = e.eMarks[t], a = e.bMarks[t] + e.tShift[t], r = e.src.charCodeAt(a++);
  return r !== 42 && r !== 45 && r !== 43 || a < n && !Ce(e.src.charCodeAt(a)) ? -1 : a;
}
function Va(e, t) {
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
  return r < a && (i = e.src.charCodeAt(r), !Ce(i)) ? -1 : r;
}
function Nd(e, t) {
  let n = e.level + 2;
  for (let a = t + 2, r = e.tokens.length - 2; a < r; a++) e.tokens[a].level === n && e.tokens[a].type === "paragraph_open" && (e.tokens[a + 2].hidden = !0, e.tokens[a].hidden = !0, a += 2);
}
function Ed(e, t, n, a) {
  let r, i, o, s, c = t, d = !0;
  if (e.sCount[c] - e.blkIndent >= 4 || e.listIndent >= 0 && e.sCount[c] - e.listIndent >= 4 && e.sCount[c] < e.blkIndent) return !1;
  let h = !1;
  a && e.parentType === "paragraph" && e.sCount[c] >= e.blkIndent && (h = !0);
  let u, f, g;
  if ((g = Va(e, c)) >= 0) {
    if (u = !0, o = e.bMarks[c] + e.tShift[c], f = Number(e.src.slice(o, g - 1)), h && f !== 1) return !1;
  } else if ((g = Ya(e, c)) >= 0) u = !1;
  else return !1;
  if (h && e.skipSpaces(g) >= e.eMarks[c]) return !1;
  if (a) return !0;
  let m = e.src.charCodeAt(g - 1), k = e.tokens.length;
  u ? (s = e.push("ordered_list_open", "ol", 1), f !== 1 && (s.attrs = [["start", f]])) : s = e.push("bullet_list_open", "ul", 1);
  let b = [c, 0];
  s.map = b, s.markup = String.fromCharCode(m);
  let v = !1, q = e.md.block.ruler.getRules("list"), y = e.parentType;
  for (e.parentType = "list"; c < n; ) {
    i = g, r = e.eMarks[c];
    let w = e.sCount[c] + g - (e.bMarks[c] + e.tShift[c]), E = w;
    for (; i < r; ) {
      let M = e.src.charCodeAt(i);
      if (M === 9) E += 4 - (E + e.bsCount[c]) % 4;
      else if (M === 32) E++;
      else break;
      i++;
    }
    let z = i, D;
    D = z >= r ? 1 : E - w, D > 4 && (D = 1);
    let _ = w + D;
    s = e.push("list_item_open", "li", 1), s.markup = String.fromCharCode(m);
    let N = [c, 0];
    s.map = N, u && (s.info = e.src.slice(o, g - 1));
    let x = e.tight, R = e.tShift[c], $ = e.sCount[c], L = e.listIndent;
    if (e.listIndent = e.blkIndent, e.blkIndent = _, e.tight = !0, e.tShift[c] = z - e.bMarks[c], e.sCount[c] = E, z >= r && e.isEmpty(c + 1) ? e.line = Math.min(e.line + 2, n) : e.md.block.tokenize(e, c, n), (!e.tight || v) && (d = !1), v = e.line - c > 1 && e.isEmpty(e.line - 1), e.blkIndent = e.listIndent, e.listIndent = L, e.tShift[c] = R, e.sCount[c] = $, e.tight = x, s = e.push("list_item_close", "li", -1), s.markup = String.fromCharCode(m), c = e.line, N[1] = c, c >= n || e.sCount[c] < e.blkIndent || e.sCount[c] - e.blkIndent >= 4) break;
    let T = !1;
    for (let M = 0, C = q.length; M < C; M++) if (q[M](e, c, n, !0)) {
      T = !0;
      break;
    }
    if (T) break;
    if (u) {
      if (g = Va(e, c), g < 0) break;
      o = e.bMarks[c] + e.tShift[c];
    } else if (g = Ya(e, c), g < 0) break;
    if (m !== e.src.charCodeAt(g - 1)) break;
  }
  return s = u ? e.push("ordered_list_close", "ol", -1) : e.push("bullet_list_close", "ul", -1), s.markup = String.fromCharCode(m), b[1] = c, e.line = c, e.parentType = y, d && Nd(e, k), !0;
}
var Cn = 999;
function Rd(e) {
  let t = e.length;
  for (let n = 0; n < e.length - 1; n++) {
    let a = e.charCodeAt(n);
    if (a < 55296 || a > 56319) continue;
    let r = e.charCodeAt(n + 1);
    r >= 56320 && r <= 57343 && (t--, n++);
  }
  return t;
}
function Dt(e, t) {
  return Math.min(e.eMarks[t] + 1, e.src.length);
}
function Gt(e, t) {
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
function Ad(e, t, n, a) {
  let r = e.src, i = e.bMarks[t] + e.tShift[t], o = t + 1;
  if (e.sCount[t] - e.blkIndent >= 4 || r.charCodeAt(i) !== 91) return !1;
  let s = Dt(e, t), c = "", d = -1, h = ++i;
  for (; i < s; ) {
    if (c.length + i - h > Cn * 2) return !1;
    let z = r.charCodeAt(i);
    if (z === 91) return !1;
    if (z === 93) {
      d = i;
      break;
    }
    if (z === 92 && (z = r.charCodeAt(++i)), z === 10 && i < s) {
      let D = Gt(e, o);
      if (D < 0) return !1;
      c += r.slice(h, s), i = h = D, s = Dt(e, o++);
    } else i++;
  }
  if (d < 0 || r.charCodeAt(d + 1) !== 58 || (c += r.slice(h, d), c.length > Cn && Rd(c) > Cn)) return !1;
  for (i = d + 2; i < s; ) {
    let z = r.charCodeAt(i);
    if (z === 10) {
      let D = Gt(e, o);
      if (D < 0) break;
      i = D, s = Dt(e, o++);
    } else if (Ce(z)) i++;
    else break;
  }
  let u = e.md.helpers.parseLinkDestination(r, i, s);
  if (!u.ok) return !1;
  let f = e.md.normalizeLink(u.str);
  if (!e.md.validateLink(f)) return !1;
  i = u.pos;
  let g = i, m = s, k = o;
  for (; i < s; ) {
    let z = r.charCodeAt(i);
    if (z === 10) {
      let D = Gt(e, o);
      if (D < 0) break;
      i = D, s = Dt(e, o++);
    } else if (Ce(z)) i++;
    else break;
  }
  let b = i, v = e.md.helpers.parseLinkTitle(r, i, s);
  for (; v.can_continue; ) {
    let z = Gt(e, o);
    if (z < 0) break;
    i = z, s = Dt(e, o++), v = e.md.helpers.parseLinkTitle(r, i, s, v);
  }
  let q;
  for (b !== g && v.ok ? (q = v.str, i = v.pos) : (q = "", i = g, s = m, o = k); i < s && Ce(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10 && q) for (q = "", i = g, s = m, o = k; i < s && Ce(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10) return !1;
  let y = pn(c);
  if (!y) return !1;
  if (a) return !0;
  e.env.references === void 0 && (e.env.references = {}), e.env.references[y] === void 0 && (e.env.references[y] = {
    title: q,
    href: f
  });
  let w = e.push("reference_definition", "", 0);
  w.map = [t, o], w.hidden = !0;
  let E = /* @__PURE__ */ Object.create(null);
  return E.label = y, w.meta = E, e.line = o, !0;
}
var Sd = /* @__PURE__ */ "address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul".split("."), Dd = `<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^"'=<>\`\\x00-\\x20]+|'[^']*'|"[^"]*"))?)*\\s*\\/?>`, Td = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>", Ti = RegExp(`^(?:${Dd}|${Td})`), bt = [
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
    RegExp(`^</?(${Sd.join("|")})(?=(\\s|/?>|$))`, "i"),
    /^$/,
    !0
  ],
  [
    RegExp(`${Ti.source}\\s*$`),
    /^$/,
    !1
  ]
];
function Fd(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || !e.md.options.html || e.src.charCodeAt(r) !== 60) return !1;
  let o = e.src.slice(r, i), s = 0;
  for (; s < bt.length && !bt[s][0].test(o); s++) ;
  if (s === bt.length) return !1;
  if (a) return bt[s][2];
  let c = t + 1, d = bt[s][1].test("");
  if (!bt[s][1].test(o)) {
    for (; c < n && !(e.sCount[c] < e.blkIndent && (d || !e.isEmpty(c))); c++) if (r = e.bMarks[c] + e.tShift[c], i = e.eMarks[c], o = e.src.slice(r, i), bt[s][1].test(o)) {
      o.length !== 0 && c++;
      break;
    }
  }
  e.line = c;
  let h = e.push("html_block", "", 0);
  return h.map = [t, c], h.content = e.getLines(t, c, e.blkIndent, !0), !0;
}
function Md(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 35 || r >= i) return !1;
  let s = 1;
  for (o = e.src.charCodeAt(++r); o === 35 && r < i && s <= 6; ) s++, o = e.src.charCodeAt(++r);
  if (s > 6 || r < i && !Ce(o)) return !1;
  if (a) return !0;
  i = e.skipSpacesBack(i, r);
  let c = e.skipCharsBack(i, 35, r);
  c > r && Ce(e.src.charCodeAt(c - 1)) && (i = c), e.line = t + 1;
  let d = e.push("heading_open", `h${s}`, 1);
  d.markup = "########".slice(0, s), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = fn(e.src.slice(r, i)), h.map = [t, e.line], h.children = [];
  let u = e.push("heading_close", `h${s}`, -1);
  return u.markup = "########".slice(0, s), !0;
}
function Id(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph");
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let r = e.parentType;
  e.parentType = "paragraph";
  let i = 0, o, s = t + 1;
  for (; s < n && !e.isEmpty(s); s++) {
    if (e.sCount[s] - e.blkIndent > 3) continue;
    if (e.sCount[s] >= e.blkIndent) {
      let g = e.bMarks[s] + e.tShift[s], m = e.eMarks[s];
      if (g < m && (o = e.src.charCodeAt(g), (o === 45 || o === 61) && (g = e.skipChars(g, o), g = e.skipSpaces(g), g >= m))) {
        i = o === 61 ? 1 : 2;
        break;
      }
    }
    if (e.sCount[s] < 0) continue;
    let f = !1;
    for (let g = 0, m = a.length; g < m; g++) if (a[g](e, s, n, !0)) {
      f = !0;
      break;
    }
    if (f) break;
  }
  if (!i) return e.parentType = r, !1;
  let c = fn(e.getLines(t, s, e.blkIndent, !1));
  e.line = s + 1;
  let d = e.push("heading_open", `h${i}`, 1);
  d.markup = String.fromCharCode(o), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = c, h.map = [t, e.line - 1], h.children = [];
  let u = e.push("heading_close", `h${i}`, -1);
  return u.markup = String.fromCharCode(o), e.parentType = r, !0;
}
function Od(e, t, n) {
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
  let o = fn(e.getLines(t, i, e.blkIndent, !1));
  e.line = i;
  let s = e.push("paragraph_open", "p", 1);
  s.map = [t, e.line];
  let c = e.push("inline", "", 0);
  return c.content = o, c.map = [t, e.line], c.children = [], e.push("paragraph_close", "p", -1), e.parentType = r, !0;
}
var Xt = [
  [
    "table",
    yd,
    ["paragraph", "reference"]
  ],
  ["code", wd],
  [
    "fence",
    xd,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "blockquote",
    _d,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "hr",
    Cd,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "list",
    Ed,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["reference", Ad],
  [
    "html_block",
    Fd,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  [
    "heading",
    Md,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["lheading", Id],
  ["paragraph", Od]
], Fi = class {
  constructor() {
    J(this, "ruler", new jt()), J(this, "State", Di);
    for (let e = 0; e < Xt.length; e++) this.ruler.push(Xt[e][0], Xt[e][1], { alt: (Xt[e][2] || []).slice() });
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
}, Mi = class {
  constructor(e, t, n, a) {
    J(this, "pos", 0), J(this, "level", 0), J(this, "pending", ""), J(this, "pendingLevel", 0), J(this, "cache", {}), J(this, "backticks", {}), J(this, "backticksScanned", !1), J(this, "skipHtmlSpecial", !1), J(this, "linkLevel", 0), J(this, "delimiters", []), J(this, "_prev_delimiters", []), J(this, "Token", qt), this.src = e, this.env = n, this.md = t, this.tokens = a, this.tokens_meta = Array(a.length), this.posMax = this.src.length;
  }
  pushPending() {
    let e = new qt("text", "", 0);
    return e.content = this.pending, e.level = this.pendingLevel, this.tokens.push(e), this.pending = "", e;
  }
  push(e, t, n) {
    this.pending && this.pushPending();
    let a = new qt(e, t, n), r;
    return n < 0 && (this.level--, this.delimiters = this._prev_delimiters.pop()), a.level = this.level, n > 0 && (this.level++, this._prev_delimiters.push(this.delimiters), this.delimiters = [], r = { delimiters: this.delimiters }), this.pendingLevel = this.level, this.tokens.push(a), this.tokens_meta.push(r), a;
  }
  scanDelims(e, t) {
    let n = this.posMax, a = this.src.charCodeAt(e), r;
    if (e === 0) r = 32;
    else if (e === 1) r = this.src.charCodeAt(0), (r & 63488) == 55296 && (r = 65533);
    else if (r = this.src.charCodeAt(e - 1), (r & 64512) == 56320) {
      let m = this.src.charCodeAt(e - 2);
      r = (m & 64512) == 55296 ? 65536 + (m - 55296 << 10) + (r - 56320) : 65533;
    } else (r & 64512) == 55296 && (r = 65533);
    let i = e;
    for (; i < n && this.src.charCodeAt(i) === a; ) i++;
    let o = i - e, s = i < n ? this.src.charCodeAt(i) : 32;
    if ((s & 64512) == 55296) {
      let m = this.src.charCodeAt(i + 1);
      s = (m & 64512) == 56320 ? 65536 + (s - 55296 << 10) + (m - 56320) : 65533;
    } else (s & 64512) == 56320 && (s = 65533);
    let c = Ut(r) || Pt(r), d = Ut(s) || Pt(s), h = $t(r), u = $t(s), f = !u && (!d || h || c), g = !h && (!c || u || d);
    return {
      can_open: f && (t || !g || c),
      can_close: g && (t || !f || d),
      length: o
    };
  }
};
function Ld(e) {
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
function Bd(e, t) {
  let n = e.pos;
  for (; n < e.posMax && !Ld(e.src.charCodeAt(n)); ) n++;
  return n !== e.pos && (t || (e.pending += e.src.slice(e.pos, n)), e.pos = n, !0);
}
function $d(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
function Pd(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 45 || e === 46;
}
function Ud(e, t) {
  if (!e.md.options.linkify || e.linkLevel > 0) return !1;
  let n = e.pos, a = e.posMax;
  if (n + 3 > a || e.src.charCodeAt(n) !== 58 || e.src.charCodeAt(n + 1) !== 47 || e.src.charCodeAt(n + 2) !== 47) return !1;
  let r = n - Math.min(10, e.pending.length, n), i = n;
  for (; i > r && Pd(e.src.charCodeAt(i - 1)); ) i--;
  if (i === n || !$d(e.src.charCodeAt(i))) return !1;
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
    let f = e.push("text", "", 0);
    f.content = e.md.normalizeLinkText(c);
    let g = e.push("link_close", "a", -1);
    g.markup = "linkify", g.info = "auto";
  }
  return e.pos += c.length - o, !0;
}
function jd(e, t) {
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
  for (n++; n < r && Ce(e.src.charCodeAt(n)); ) n++;
  return e.pos = n, !0;
}
var ra = [];
for (let e = 0; e < 256; e++) ra.push(0);
"\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("").forEach(function(e) {
  ra[e.charCodeAt(0)] = 1;
});
function Wd(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 92 || (n++, n >= a)) return !1;
  let r = e.src.charCodeAt(n);
  if (r === 10) {
    for (t || e.push("hardbreak", "br", 0), n++; n < a && (r = e.src.charCodeAt(n), Ce(r)); ) n++;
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
    s.content = r < 256 && ra[r] !== 0 ? i : o, s.markup = o, s.info = "escape";
  }
  return e.pos = n + 1, !0;
}
function Hd(e) {
  let t = {}, n = 0;
  for (; (n = e.indexOf("`", n)) !== -1; ) {
    let a = n;
    for (; e.charCodeAt(++n) === 96; ) ;
    t[n - a] = a;
  }
  return t;
}
function Jd(e, t) {
  var n;
  let a = e.pos;
  if (e.src.charCodeAt(a) !== 96) return !1;
  let r = e.posMax, i = a + 1;
  for (; i < r && e.src.charCodeAt(i) === 96; ) i++;
  let o = e.src.slice(a, i), s = o.length;
  if (e.backticksScanned || (e.backticks = Hd(e.src), e.backticksScanned = !0), ((n = e.backticks[s]) == null ? -1 : n) >= i) {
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
function Kd(e, t) {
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
function Qa(e, t) {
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
function Zd(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Qa(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && Qa(e, i);
  }
}
var Ii = {
  tokenize: Kd,
  postProcess: Zd
};
function Gd(e, t) {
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
function er(e, t) {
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
function Xd(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  er(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && er(e, i);
  }
}
var Oi = {
  tokenize: Gd,
  postProcess: Xd
};
function Yd(e, t) {
  let n, a, r, i, o = "", s = "", c = e.pos, d = !0;
  if (e.src.charCodeAt(e.pos) !== 91) return !1;
  let h = e.pos, u = e.posMax, f = e.pos + 1, g = e.md.helpers.parseLinkLabel(e, e.pos, !0);
  if (g < 0) return !1;
  let m = g + 1;
  if (m < u && e.src.charCodeAt(m) === 40) {
    for (d = !1, m++; m < u && (n = e.src.charCodeAt(m), Ce(n) || n === 10); m++) ;
    if (m >= u) return !1;
    if (c = m, r = e.md.helpers.parseLinkDestination(e.src, m, e.posMax), r.ok) {
      for (o = e.md.normalizeLink(r.str), e.md.validateLink(o) ? m = r.pos : o = "", c = m; m < u && (n = e.src.charCodeAt(m), Ce(n) || n === 10); m++) ;
      if (r = e.md.helpers.parseLinkTitle(e.src, m, e.posMax), m < u && c !== m && r.ok) for (s = r.str, m = r.pos; m < u && (n = e.src.charCodeAt(m), Ce(n) || n === 10); m++) ;
    }
    (m >= u || e.src.charCodeAt(m) !== 41) && (d = !0), m++;
  }
  if (d) {
    if (e.env.references === void 0) return !1;
    if (m < u && e.src.charCodeAt(m) === 91 ? (c = m + 1, m = e.md.helpers.parseLinkLabel(e, m), m >= 0 ? a = e.src.slice(c, m++) : m = g + 1) : m = g + 1, a || (a = e.src.slice(f, g)), a = pn(a), i = e.env.references[a], !i) return e.pos = h, !1;
    o = i.href, s = i.title;
  }
  if (!t) {
    e.pos = f, e.posMax = g;
    let k = e.push("link_open", "a", 1), b = [["href", o]];
    if (k.attrs = b, s && b.push(["title", s]), a) {
      let v = /* @__PURE__ */ Object.create(null);
      v.label = a, k.meta = v;
    }
    e.linkLevel++, e.md.inline.tokenize(e), e.linkLevel--, e.push("link_close", "a", -1);
  }
  return e.pos = m, e.posMax = u, !0;
}
function Vd(e, t) {
  let n, a, r, i, o, s, c, d, h = "", u = e.pos, f = e.posMax;
  if (e.src.charCodeAt(e.pos) !== 33 || e.src.charCodeAt(e.pos + 1) !== 91) return !1;
  let g = e.pos + 2, m = e.md.helpers.parseLinkLabel(e, e.pos + 1, !1);
  if (m < 0) return !1;
  if (i = m + 1, i < f && e.src.charCodeAt(i) === 40) {
    for (i++; i < f && (n = e.src.charCodeAt(i), Ce(n) || n === 10); i++) ;
    if (i >= f) return !1;
    for (d = i, s = e.md.helpers.parseLinkDestination(e.src, i, e.posMax), s.ok && (h = e.md.normalizeLink(s.str), e.md.validateLink(h) ? i = s.pos : h = ""), d = i; i < f && (n = e.src.charCodeAt(i), Ce(n) || n === 10); i++) ;
    if (s = e.md.helpers.parseLinkTitle(e.src, i, e.posMax), i < f && d !== i && s.ok) for (c = s.str, i = s.pos; i < f && (n = e.src.charCodeAt(i), Ce(n) || n === 10); i++) ;
    else c = "";
    if (i >= f || e.src.charCodeAt(i) !== 41) return e.pos = u, !1;
    i++;
  } else {
    if (e.env.references === void 0) return !1;
    if (i < f && e.src.charCodeAt(i) === 91 ? (d = i + 1, i = e.md.helpers.parseLinkLabel(e, i), i >= 0 ? r = e.src.slice(d, i++) : i = m + 1) : i = m + 1, r || (r = e.src.slice(g, m)), r = pn(r), o = e.env.references[r], !o) return e.pos = u, !1;
    h = o.href, c = o.title;
  }
  if (!t) {
    a = e.src.slice(g, m);
    let k = [];
    e.md.inline.parse(a, e.md, e.env, k);
    let b = e.push("image", "img", 0), v = [["src", h], ["alt", ""]];
    if (b.attrs = v, b.children = k, b.content = a, c && v.push(["title", c]), r) {
      let q = /* @__PURE__ */ Object.create(null);
      q.label = r, b.meta = q;
    }
  }
  return e.pos = i, e.posMax = f, !0;
}
var Qd = /^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/, eu = /^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;
function tu(e, t) {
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
  if (eu.test(i)) {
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
  if (Qd.test(i)) {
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
function nu(e) {
  return /^<a[>\s]/i.test(e);
}
function au(e) {
  return /^<\/a\s*>/i.test(e);
}
function Li(e) {
  let t = e | 32;
  return t >= 97 && t <= 122;
}
function ru(e, t) {
  let n = e.src, a, r;
  if (n.startsWith("<!--", t)) {
    if (n.startsWith(">", t + 4)) return t + 5;
    if (n.startsWith("->", t + 4)) return t + 6;
    a = t + 4, r = "-->";
  } else if (n.startsWith("<![CDATA[", t)) a = t + 9, r = "]]>";
  else if (n.charCodeAt(t + 1) === 63) a = t + 2, r = "?>";
  else if (Li(n.charCodeAt(t + 2))) a = t + 3, r = ">";
  else return -1;
  if (e.skipHtmlSpecial) return -1;
  let i = n.indexOf(r, a);
  return i < 0 ? (e.skipHtmlSpecial = !0, -1) : i + r.length;
}
function iu(e, t) {
  if (!e.md.options.html) return !1;
  let n = e.posMax, a = e.pos;
  if (e.src.charCodeAt(a) !== 60 || a + 2 >= n) return !1;
  let r, i = e.src.charCodeAt(a + 1);
  if (i === 33 || i === 63) r = ru(e, a);
  else if (i === 47 || Li(i)) {
    let o = e.src.slice(a).match(Ti);
    r = o ? a + o[0].length : -1;
  } else return !1;
  if (r < 0) return !1;
  if (!t) {
    let o = e.push("html_inline", "", 0);
    o.content = e.src.slice(a, r), nu(o.content) && e.linkLevel++, au(o.content) && e.linkLevel--;
  }
  return e.pos = r, !0;
}
var su = /^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i, ou = /^&([a-z][a-z0-9]{1,31});/i;
function lu(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 38 || n + 1 >= a) return !1;
  if (e.src.charCodeAt(n + 1) === 35) {
    let r = e.src.slice(n).match(su);
    if (r) {
      if (!t) {
        let i = r[1][0].toLowerCase() === "x" ? parseInt(r[1].slice(1), 16) : parseInt(r[1], 10), o = e.push("text_special", "", 0);
        o.content = aa(i) ? Bt(i) : Bt(65533), o.markup = r[0], o.info = "entity";
      }
      return e.pos += r[0].length, !0;
    }
  } else {
    let r = e.src.slice(n).match(ou);
    if (r) {
      let i = xi(r[0]);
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
function tr(e) {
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
        let f = !1;
        if ((u.close || s.open) && (u.length + s.length) % 3 == 0 && (u.length % 3 != 0 || s.length % 3 != 0) && (f = !0), !f) {
          let g = d > 0 && !e[d - 1].open ? i[d - 1] + 1 : 0;
          i[o] = o - d + g, i[d] = g, s.open = !1, u.end = o, u.close = !1, h = -1, r = -2;
          break;
        }
      }
    }
    h !== -1 && (t[s.marker][(s.open ? 3 : 0) + (s.length || 0) % 3] = h);
  }
}
function cu(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  tr(e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && tr(i);
  }
}
function du(e) {
  let t, n, a = 0, r = e.tokens, i = e.tokens.length;
  for (t = n = 0; t < i; t++) r[t].nesting < 0 && a--, r[t].level = a, r[t].nesting > 0 && a++, r[t].type === "text" && t + 1 < i && r[t + 1].type === "text" ? r[t + 1].content = r[t].content + r[t + 1].content : (t !== n && (r[n] = r[t]), n++);
  t !== n && (r.length = n);
}
var Nn = [
  ["text", Bd],
  ["linkify", Ud],
  ["newline", jd],
  ["escape", Wd],
  ["backticks", Jd],
  ["strikethrough", Ii.tokenize],
  ["emphasis", Oi.tokenize],
  ["link", Yd],
  ["image", Vd],
  ["autolink", tu],
  ["html_inline", iu],
  ["entity", lu]
], En = [
  ["balance_pairs", cu],
  ["strikethrough", Ii.postProcess],
  ["emphasis", Oi.postProcess],
  ["fragments_join", du]
], Bi = class {
  constructor() {
    J(this, "ruler", new jt()), J(this, "ruler2", new jt()), J(this, "State", Mi);
    for (let e = 0; e < Nn.length; e++) this.ruler.push(Nn[e][0], Nn[e][1]);
    for (let e = 0; e < En.length; e++) this.ruler2.push(En[e][0], En[e][1]);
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
}, uu = class {
  constructor(e = {}) {
    J(this, "src_Any", vi.source), J(this, "src_Cc", zi.source), J(this, "src_Z", qi.source), J(this, "src_P", na.source), J(this, "src_ZPCc", [
      this.src_Z,
      this.src_P,
      this.src_Cc
    ].join("|")), J(this, "src_ZCc", [this.src_Z, this.src_Cc].join("|")), J(this, "cache", {}), J(this, "opts", {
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
}, Rn = {
  validate: (e, t, n) => {
    let a = n.re.get_http_validator();
    a.lastIndex = t;
    let r = a.exec(e);
    return r ? r[0].length : 0;
  },
  normalize: (e, t) => t.normalize(e)
}, hu = {
  "http:": Rn,
  "https:": Rn,
  "ftp:": Rn,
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
}, pu = "a:cdefgilmnoqrstuwxz|b:abdefghijmnorstvwyz|c:acdfghiklmnoruvwxyz|d:ejkmoz|e:cegrstu|f:ijkmor|g:abdefghilmnpqrstuwy|h:kmnrtu|i:delmnoqrst|j:emop|k:eghimnprwyz|l:abcikrstuvy|m:acdeghklmnopqrstuvwxyz|n:acefgilopruz|o:m|p:aefghklmnrstwy|q:a|r:eosuw|s:abcdeghijklmnortuvxyz|t:cdfghjklmnortvwz|u:agksyz|v:aceginu|w:fs|y:et|z:amw", fu = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф";
function gu() {
  let e = fu.split("|");
  return pu.split("|").forEach((t) => {
    let n = t.indexOf(":"), a = t.slice(0, n);
    for (let r of t.slice(n + 1)) e.push(a + r);
  }), e;
}
var mu = {
  fuzzyLink: !1,
  fuzzyEmail: !0,
  fuzzyIP: !1,
  "---": !1,
  tlds: gu(),
  urlAuth: !1,
  maxLength: 1e4
}, nr = class {
  constructor(e, t, n, a) {
    J(this, "schema", void 0), J(this, "index", void 0), J(this, "lastIndex", void 0), J(this, "raw", void 0), J(this, "text", void 0), J(this, "url", void 0);
    let r = e.slice(n, a);
    this.schema = t.toLowerCase(), this.index = n, this.lastIndex = a, this.raw = r, this.text = r, this.url = r;
  }
}, bu = class {
  constructor(e = {}) {
    J(this, "__opts__", void 0), J(this, "__schemas__", void 0), J(this, "re", void 0);
    let { rebuilder: t, ...n } = e;
    this.__opts__ = {
      ...mu,
      ...n
    }, this.__schemas__ = { ...hu }, this.re = t || new uu(), this.re.set({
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
    let t = [], n = this.re.get_schema_search(), a, r, i, o, s, c, d = !1, h = !1, u = !1, f = 0;
    if (!e.length) return null;
    for (n.lastIndex = 0, this.__opts__.fuzzyLink && this.__schemas__["http:"] && (a = this.re.get_fuzzy_link_search(), a.lastIndex = 0), this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && (r = this.re.get_fuzzy_mail_host_search(), r.lastIndex = 0, i = this.re.get_mail_name_validator()); ; ) {
      let g = Math.max(f - 1, 0);
      if (r && i && !u && (!s || s.index < f)) for (r.lastIndex < g && (r.lastIndex = g); ; ) {
        let q = r.exec(e);
        if (!q) {
          u = !0, s = void 0;
          break;
        }
        let y = i.exec(e.slice(Math.max(0, q.index - 65), q.index));
        if (y) {
          if (s = {
            schema: "mailto:",
            index: q.index - y[1].length,
            lastIndex: q.index + q[0].length
          }, s.index >= f) break;
          r.lastIndex < g && (r.lastIndex = g);
        }
      }
      if (a && !h && (!o || o.index < f)) for (a.lastIndex < g && (a.lastIndex = g); ; ) {
        let q = a.exec(e);
        if (!q) {
          h = !0, o = void 0;
          break;
        }
        if (o = {
          schema: "",
          index: q.index + q[1].length,
          lastIndex: q.index + q[0].length
        }, o.index >= f) break;
        a.lastIndex < g && (a.lastIndex = g);
      }
      let m = s;
      (!m || o && (o.index < m.index || o.index === m.index && o.lastIndex > m.lastIndex)) && (m = o);
      let k;
      if (!d) for (; ; ) {
        if (!c) {
          n.lastIndex < g && (n.lastIndex = g);
          let w = n.exec(e);
          if (!w) {
            d = !0;
            break;
          }
          c = {
            schema: w[2],
            index: w.index + w[1].length,
            lastIndex: w.index + w[0].length
          };
        }
        if (c.index < f) {
          c = void 0;
          continue;
        }
        if (m && c.index > m.index) break;
        let q = c;
        c = void 0;
        let y = this.testSchemaAt(e, q.schema, q.lastIndex);
        if (y) {
          k = {
            schema: q.schema,
            index: q.index,
            lastIndex: q.lastIndex + y
          };
          break;
        }
      }
      let b = k;
      if ((!b || s && (s.index < b.index || s.index === b.index && s.lastIndex > b.lastIndex)) && (b = s), (!b || o && (o.index < b.index || o.index === b.index && o.lastIndex > b.lastIndex)) && (b = o), !b) break;
      b === s ? s = void 0 : b === o && (o = void 0);
      let v = new nr(e, b.schema, b.index, b.lastIndex);
      v.schema ? this.__schemas__[v.schema].normalize(v, this) : this.normalize(v), t.push(v), f = b.lastIndex;
    }
    return t.length ? t : null;
  }
  matchAtStart(e) {
    if (!e.length) return null;
    let t = this.re.get_schema_at_start().exec(e);
    if (!t) return null;
    let n = this.testSchemaAt(e, t[2], t[0].length);
    if (!n) return null;
    let a = new nr(e, t[2], t.index + t[1].length, t.index + t[0].length + n);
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
}, Et = 2147483647, st = 36, $i = 1, sn = 26, vu = 38, zu = 700, Pi = 72, Ui = 128, ji = "-", ku = /^xn--/, qu = /[^\0-\x7F]/, yu = /[\x2E\u3002\uFF0E\uFF61]/g, wu = {
  overflow: "Overflow: input needs wider integers to process",
  "not-basic": "Illegal input >= 0x80 (not a basic code point)",
  "invalid-input": "Invalid input"
}, xu = 35, at = Math.floor, An = String.fromCharCode;
function dt(e) {
  throw RangeError(wu[e]);
}
function _u(e, t) {
  let n = [], a = e.length;
  for (; a--; ) n[a] = t(e[a]);
  return n;
}
function ar(e, t) {
  let n = e.split("@"), a = "";
  n.length > 1 && (a = n[0] + "@", e = n[1]), e = e.replace(yu, ".");
  let r = _u(e.split("."), t).join(".");
  return a + r;
}
function Wi(e) {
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
var Cu = (e) => String.fromCodePoint(...e), Nu = function(e) {
  return e >= 48 && e < 58 ? 26 + (e - 48) : e >= 65 && e < 91 ? e - 65 : e >= 97 && e < 123 ? e - 97 : st;
}, rr = function(e, t) {
  return e + 22 + 75 * (e < 26) - ((t != 0) << 5);
}, Hi = function(e, t, n) {
  let a = 0;
  for (e = n ? at(e / zu) : e >> 1, e += at(e / t); e > 455; a += st) e = at(e / xu);
  return at(a + 36 * e / (e + vu));
}, ir = function(e) {
  let t = [], n = e.length, a = 0, r = Ui, i = Pi, o = e.lastIndexOf(ji);
  o < 0 && (o = 0);
  for (let s = 0; s < o; ++s) e.charCodeAt(s) >= 128 && dt("not-basic"), t.push(e.charCodeAt(s));
  for (let s = o > 0 ? o + 1 : 0; s < n; ) {
    let c = a;
    for (let h = 1, u = st; ; u += st) {
      s >= n && dt("invalid-input");
      let f = Nu(e.charCodeAt(s++));
      f >= st && dt("invalid-input"), f > at((Et - a) / h) && dt("overflow"), a += f * h;
      let g = u <= i ? $i : u >= i + sn ? sn : u - i;
      if (f < g) break;
      let m = st - g;
      h > at(Et / m) && dt("overflow"), h *= m;
    }
    let d = t.length + 1;
    i = Hi(a - c, d, c == 0), at(a / d) > Et - r && dt("overflow"), r += at(a / d), a %= d, t.splice(a++, 0, r);
  }
  return String.fromCodePoint(...t);
}, sr = function(e) {
  let t = [];
  e = Wi(e);
  let n = e.length, a = Ui, r = 0, i = Pi;
  for (let c of e) c < 128 && t.push(An(c));
  let o = t.length, s = o;
  for (o && t.push(ji); s < n; ) {
    let c = Et;
    for (let h of e) h >= a && h < c && (c = h);
    let d = s + 1;
    c - a > at((Et - r) / d) && dt("overflow"), r += (c - a) * d, a = c;
    for (let h of e) if (h < a && ++r > Et && dt("overflow"), h === a) {
      let u = r;
      for (let f = st; ; f += st) {
        let g = f <= i ? $i : f >= i + sn ? sn : f - i;
        if (u < g) break;
        let m = u - g, k = st - g;
        t.push(An(rr(g + m % k, 0))), u = at(m / k);
      }
      t.push(An(rr(u, 0))), i = Hi(r, d, s === o), r = 0, ++s;
    }
    ++r, ++a;
  }
  return t.join("");
}, or = {
  version: "2.3.1",
  ucs2: {
    decode: Wi,
    encode: Cu
  },
  decode: ir,
  encode: sr,
  toASCII: function(e) {
    return ar(e, function(t) {
      return qu.test(t) ? "xn--" + sr(t) : t;
    });
  },
  toUnicode: function(e) {
    return ar(e, function(t) {
      return ku.test(t) ? ir(t.slice(4).toLowerCase()) : t;
    });
  }
}, Eu = {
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
}, Ru = /^(vbscript|javascript|file|data):/, Au = /^data:image\/(gif|png|jpeg|webp);/, lr = [
  "http:",
  "https:",
  "mailto:"
], nt = class {
  validateLink(e) {
    let t = e.trim().toLowerCase();
    return !Ru.test(t) || Au.test(t);
  }
  normalizeLink(e) {
    let t = Hn(e, !0);
    if (t.hostname && (!t.protocol || lr.indexOf(t.protocol) >= 0)) try {
      t.hostname = or.toASCII(t.hostname);
    } catch {
    }
    return t.auth && (t.auth = it(t.auth)), t.hostname && (t.hostname = it(t.hostname)), t.pathname && (t.pathname = it(t.pathname)), t.search && (t.search = it(t.search)), t.hash && (t.hash = it(t.hash)), Wn(t);
  }
  normalizeLinkText(e) {
    let t = Hn(e, !0);
    if (t.hostname && (!t.protocol || lr.indexOf(t.protocol) >= 0)) try {
      t.hostname = or.toUnicode(t.hostname);
    } catch {
    }
    return Rt(Wn(t), Rt.defaultChars + "%");
  }
  constructor(...e) {
    J(this, "inline", new Bi()), J(this, "block", new Fi()), J(this, "core", new Si()), J(this, "renderer", new Ei()), J(this, "linkify", new bu()), J(this, "utils", Mc), J(this, "helpers", Object.assign({}, Yc));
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
      if (t = Eu[r], !t) throw Error(`Wrong 'markdown-it' preset "${r}", check name`);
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
J(nt, "Token", qt), J(nt, "Ruler", jt), J(nt, "Renderer", Ei), J(nt, "ParserCore", Si), J(nt, "StateCore", Ri), J(nt, "ParserBlock", Fi), J(nt, "StateBlock", Di), J(nt, "ParserInline", Bi), J(nt, "StateInline", Mi);
var Su = _i(nt);
function Du(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function Ji(e) {
  return e instanceof Map ? e.clear = e.delete = e.set = function() {
    throw new Error("map is read-only");
  } : e instanceof Set && (e.add = e.clear = e.delete = function() {
    throw new Error("set is read-only");
  }), Object.freeze(e), Object.getOwnPropertyNames(e).forEach((t) => {
    const n = e[t], a = typeof n;
    (a === "object" || a === "function") && !Object.isFrozen(n) && Ji(n);
  }), e;
}
class cr {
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
function Ki(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
function pt(e, ...t) {
  const n = /* @__PURE__ */ Object.create(null);
  for (const a in e)
    n[a] = e[a];
  return t.forEach(function(a) {
    for (const r in a)
      n[r] = a[r];
  }), /** @type {T} */
  n;
}
const Tu = "</span>", dr = (e) => !!e.scope, Fu = (e, { prefix: t }) => {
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
class Mu {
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
    this.buffer += Ki(t);
  }
  /**
   * Adds a node open to the output stream (if needed)
   *
   * @param {Node} node */
  openNode(t) {
    if (!dr(t)) return;
    const n = Fu(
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
    dr(t) && (this.buffer += Tu);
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
const ur = (e = {}) => {
  const t = { children: [] };
  return Object.assign(t, e), t;
};
class ia {
  constructor() {
    this.rootNode = ur(), this.stack = [this.rootNode];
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
    const n = ur({ scope: t });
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
      ia._collapse(n);
    }));
  }
}
class Iu extends ia {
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
    return new Mu(this, this.options).value();
  }
  finalize() {
    return this.closeAllNodes(), !0;
  }
}
function Wt(e) {
  return e ? typeof e == "string" ? e : e.source : null;
}
function Zi(e) {
  return wt("(?=", e, ")");
}
function Ou(e) {
  return wt("(?:", e, ")*");
}
function Lu(e) {
  return wt("(?:", e, ")?");
}
function wt(...e) {
  return e.map((n) => Wt(n)).join("");
}
function Bu(e) {
  const t = e[e.length - 1];
  return typeof t == "object" && t.constructor === Object ? (e.splice(e.length - 1, 1), t) : {};
}
function sa(...e) {
  return "(" + (Bu(e).capture ? "" : "?:") + e.map((a) => Wt(a)).join("|") + ")";
}
function Gi(e) {
  return new RegExp(e.toString() + "|").exec("").length - 1;
}
function $u(e, t) {
  const n = e && e.exec(t);
  return n && n.index === 0;
}
const Pu = /\[(?:[^\\\]]|\\.)*\]|\(\??|\\([1-9][0-9]*)|\\./;
function oa(e, { joinWith: t }) {
  let n = 0;
  return e.map((a) => {
    n += 1;
    const r = n;
    let i = Wt(a), o = "";
    for (; i.length > 0; ) {
      const s = Pu.exec(i);
      if (!s) {
        o += i;
        break;
      }
      o += i.substring(0, s.index), i = i.substring(s.index + s[0].length), s[0][0] === "\\" && s[1] ? o += "\\" + String(Number(s[1]) + r) : (o += s[0], s[0] === "(" && n++);
    }
    return o;
  }).map((a) => `(${a})`).join(t);
}
const Uu = /\b\B/, Xi = "[a-zA-Z]\\w*", la = "[a-zA-Z_]\\w*", Yi = "\\b\\d+(\\.\\d+)?", Vi = "(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)", Qi = "\\b(0b[01]+)", ju = "!|!=|!==|%|%=|&|&&|&=|\\*|\\*=|\\+|\\+=|,|-|-=|/=|/|:|;|<<|<<=|<=|<|===|==|=|>>>=|>>=|>=|>>>|>>|>|\\?|\\[|\\{|\\(|\\^|\\^=|\\||\\|=|\\|\\||~", Wu = (e = {}) => {
  const t = /^#![ ]*\//;
  return e.binary && (e.begin = wt(
    t,
    /.*\b/,
    e.binary,
    /\b.*/
  )), pt({
    scope: "meta",
    begin: t,
    end: /$/,
    relevance: 0,
    /** @type {ModeCallback} */
    "on:begin": (n, a) => {
      n.index !== 0 && a.ignoreMatch();
    }
  }, e);
}, Ht = {
  begin: "\\\\[\\s\\S]",
  relevance: 0
}, Hu = {
  scope: "string",
  begin: "'",
  end: "'",
  illegal: "\\n",
  contains: [Ht]
}, Ju = {
  scope: "string",
  begin: '"',
  end: '"',
  illegal: "\\n",
  contains: [Ht]
}, Ku = {
  begin: /\b(a|an|the|are|I'm|isn't|don't|doesn't|won't|but|just|should|pretty|simply|enough|gonna|going|wtf|so|such|will|you|your|they|like|more)\b/
}, gn = function(e, t, n = {}) {
  const a = pt(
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
  const r = sa(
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
      begin: wt(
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
}, Zu = gn("//", "$"), Gu = gn("/\\*", "\\*/"), Xu = gn("#", "$"), Yu = {
  scope: "number",
  begin: Yi,
  relevance: 0
}, Vu = {
  scope: "number",
  begin: Vi,
  relevance: 0
}, Qu = {
  scope: "number",
  begin: Qi,
  relevance: 0
}, eh = {
  scope: "regexp",
  begin: /\/(?=[^/\n]*\/)/,
  end: /\/[gimuy]*/,
  contains: [
    Ht,
    {
      begin: /\[/,
      end: /\]/,
      relevance: 0,
      contains: [Ht]
    }
  ]
}, th = {
  scope: "title",
  begin: Xi,
  relevance: 0
}, nh = {
  scope: "title",
  begin: la,
  relevance: 0
}, ah = {
  // excludes method names from keyword processing
  begin: "\\.\\s*" + la,
  relevance: 0
}, rh = function(e) {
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
var Yt = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  APOS_STRING_MODE: Hu,
  BACKSLASH_ESCAPE: Ht,
  BINARY_NUMBER_MODE: Qu,
  BINARY_NUMBER_RE: Qi,
  COMMENT: gn,
  C_BLOCK_COMMENT_MODE: Gu,
  C_LINE_COMMENT_MODE: Zu,
  C_NUMBER_MODE: Vu,
  C_NUMBER_RE: Vi,
  END_SAME_AS_BEGIN: rh,
  HASH_COMMENT_MODE: Xu,
  IDENT_RE: Xi,
  MATCH_NOTHING_RE: Uu,
  METHOD_GUARD: ah,
  NUMBER_MODE: Yu,
  NUMBER_RE: Yi,
  PHRASAL_WORDS_MODE: Ku,
  QUOTE_STRING_MODE: Ju,
  REGEXP_MODE: eh,
  RE_STARTERS_RE: ju,
  SHEBANG: Wu,
  TITLE_MODE: th,
  UNDERSCORE_IDENT_RE: la,
  UNDERSCORE_TITLE_MODE: nh
});
function ih(e, t) {
  e.input[e.index - 1] === "." && t.ignoreMatch();
}
function sh(e, t) {
  e.className !== void 0 && (e.scope = e.className, delete e.className);
}
function oh(e, t) {
  t && e.beginKeywords && (e.begin = "\\b(" + e.beginKeywords.split(" ").join("|") + ")(?!\\.)(?=\\b|\\s)", e.__beforeBegin = ih, e.keywords = e.keywords || e.beginKeywords, delete e.beginKeywords, e.relevance === void 0 && (e.relevance = 0));
}
function lh(e, t) {
  Array.isArray(e.illegal) && (e.illegal = sa(...e.illegal));
}
function ch(e, t) {
  if (e.match) {
    if (e.begin || e.end) throw new Error("begin & end are not supported with match");
    e.begin = e.match, delete e.match;
  }
}
function dh(e, t) {
  e.relevance === void 0 && (e.relevance = 1);
}
const uh = (e, t) => {
  if (!e.beforeMatch) return;
  if (e.starts) throw new Error("beforeMatch cannot be used with starts");
  const n = Object.assign({}, e);
  Object.keys(e).forEach((a) => {
    delete e[a];
  }), e.keywords = n.keywords, e.begin = wt(n.beforeMatch, Zi(n.begin)), e.starts = {
    relevance: 0,
    contains: [
      Object.assign(n, { endsParent: !0 })
    ]
  }, e.relevance = 0, delete n.beforeMatch;
}, hh = [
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
], ph = "keyword";
function es(e, t, n = ph) {
  const a = /* @__PURE__ */ Object.create(null);
  return typeof e == "string" ? r(n, e.split(" ")) : Array.isArray(e) ? r(n, e) : Object.keys(e).forEach(function(i) {
    Object.assign(
      a,
      es(e[i], t, i)
    );
  }), a;
  function r(i, o) {
    t && (o = o.map((s) => s.toLowerCase())), o.forEach(function(s) {
      const c = s.split("|");
      a[c[0]] = [i, fh(c[0], c[1])];
    });
  }
}
function fh(e, t) {
  return t ? Number(t) : gh(e) ? 0 : 1;
}
function gh(e) {
  return hh.includes(e.toLowerCase());
}
const hr = {}, yt = (e) => {
  console.error(e);
}, pr = (e, ...t) => {
  console.log(`WARN: ${e}`, ...t);
}, _t = (e, t) => {
  hr[`${e}/${t}`] || (console.log(`Deprecated as of ${e}. ${t}`), hr[`${e}/${t}`] = !0);
}, on = new Error();
function ts(e, t, { key: n }) {
  let a = 0;
  const r = e[n], i = {}, o = {};
  for (let s = 1; s <= t.length; s++)
    o[s + a] = r[s], i[s + a] = !0, a += Gi(t[s - 1]);
  e[n] = o, e[n]._emit = i, e[n]._multi = !0;
}
function mh(e) {
  if (Array.isArray(e.begin)) {
    if (e.skip || e.excludeBegin || e.returnBegin)
      throw yt("skip, excludeBegin, returnBegin not compatible with beginScope: {}"), on;
    if (typeof e.beginScope != "object" || e.beginScope === null)
      throw yt("beginScope must be object"), on;
    ts(e, e.begin, { key: "beginScope" }), e.begin = oa(e.begin, { joinWith: "" });
  }
}
function bh(e) {
  if (Array.isArray(e.end)) {
    if (e.skip || e.excludeEnd || e.returnEnd)
      throw yt("skip, excludeEnd, returnEnd not compatible with endScope: {}"), on;
    if (typeof e.endScope != "object" || e.endScope === null)
      throw yt("endScope must be object"), on;
    ts(e, e.end, { key: "endScope" }), e.end = oa(e.end, { joinWith: "" });
  }
}
function vh(e) {
  e.scope && typeof e.scope == "object" && e.scope !== null && (e.beginScope = e.scope, delete e.scope);
}
function zh(e) {
  vh(e), typeof e.beginScope == "string" && (e.beginScope = { _wrap: e.beginScope }), typeof e.endScope == "string" && (e.endScope = { _wrap: e.endScope }), mh(e), bh(e);
}
function kh(e) {
  function t(o, s) {
    return new RegExp(
      Wt(o),
      "m" + (e.case_insensitive ? "i" : "") + (e.unicodeRegex ? "u" : "") + (s ? "g" : "")
    );
  }
  class n {
    constructor() {
      this.matchIndexes = {}, this.regexes = [], this.matchAt = 1, this.position = 0;
    }
    // @ts-ignore
    addRule(s, c) {
      c.position = this.position++, this.matchIndexes[this.matchAt] = c, this.regexes.push([c, s]), this.matchAt += Gi(s) + 1;
    }
    compile() {
      this.regexes.length === 0 && (this.exec = () => null);
      const s = this.regexes.map((c) => c[1]);
      this.matcherRe = t(oa(s, { joinWith: "|" }), !0), this.lastIndex = 0;
    }
    /** @param {string} s */
    exec(s) {
      this.matcherRe.lastIndex = this.lastIndex;
      const c = this.matcherRe.exec(s);
      if (!c)
        return null;
      const d = c.findIndex((u, f) => f > 0 && u !== void 0), h = this.matchIndexes[d];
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
      sh,
      // do this early so compiler extensions generally don't have to worry about
      // the distinction between match/begin
      ch,
      zh,
      uh
    ].forEach((h) => h(o, s)), e.compilerExtensions.forEach((h) => h(o, s)), o.__beforeBegin = null, [
      oh,
      // do this later so compiler extensions that come earlier have access to the
      // raw array if they wanted to perhaps manipulate it, etc.
      lh,
      // default to 1 relevance if not specified
      dh
    ].forEach((h) => h(o, s)), o.isCompiled = !0;
    let d = null;
    return typeof o.keywords == "object" && o.keywords.$pattern && (o.keywords = Object.assign({}, o.keywords), d = o.keywords.$pattern, delete o.keywords.$pattern), d = d || /\w+/, o.keywords && (o.keywords = es(o.keywords, e.case_insensitive)), c.keywordPatternRe = t(d, !0), s && (o.begin || (o.begin = /\B|\b/), c.beginRe = t(c.begin), !o.end && !o.endsWithParent && (o.end = /\B|\b/), o.end && (c.endRe = t(c.end)), c.terminatorEnd = Wt(c.end) || "", o.endsWithParent && s.terminatorEnd && (c.terminatorEnd += (o.end ? "|" : "") + s.terminatorEnd)), o.illegal && (c.illegalRe = t(
      /** @type {RegExp | string} */
      o.illegal
    )), o.contains || (o.contains = []), o.contains = [].concat(...o.contains.map(function(h) {
      return qh(h === "self" ? o : h);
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
  return e.classNameAliases = pt(e.classNameAliases || {}), i(
    /** @type Mode */
    e
  );
}
function ns(e) {
  return e ? e.endsWithParent || ns(e.starts) : !1;
}
function qh(e) {
  return e.variants && !e.cachedVariants && (e.cachedVariants = e.variants.map(function(t) {
    return pt(e, { variants: null }, t);
  })), e.cachedVariants ? e.cachedVariants : ns(e) ? pt(e, { starts: e.starts ? pt(e.starts) : null }) : Object.isFrozen(e) ? pt(e) : e;
}
var yh = "11.11.1";
class wh extends Error {
  constructor(t, n) {
    super(t), this.name = "HTMLInjectionError", this.html = n;
  }
}
const Sn = Ki, fr = pt, gr = Symbol("nomatch"), xh = 7, as = function(e) {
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
    __emitter: Iu
  };
  function c(C) {
    return s.noHighlightRe.test(C);
  }
  function d(C) {
    let P = C.className + " ";
    P += C.parentNode ? C.parentNode.className : "";
    const I = s.languageDetectRe.exec(P);
    if (I) {
      const K = _(I[1]);
      return K || (pr(i.replace("{}", I[1])), pr("Falling back to no-highlight mode for this block.", C)), K ? I[1] : "no-highlight";
    }
    return P.split(/\s+/).find((K) => c(K) || _(K));
  }
  function h(C, P, I) {
    let K = "", V = "";
    typeof P == "object" ? (K = C, I = P.ignoreIllegals, V = P.language) : (_t("10.7.0", "highlight(lang, code, ...args) has been deprecated."), _t("10.7.0", `Please use highlight(code, options) instead.
https://github.com/highlightjs/highlight.js/issues/2277`), V = C, K = P), I === void 0 && (I = !0);
    const Y = {
      code: K,
      language: V
    };
    T("before:highlight", Y);
    const te = Y.result ? Y.result : u(Y.language, Y.code, I);
    return te.code = Y.code, T("after:highlight", te), te;
  }
  function u(C, P, I, K) {
    const V = /* @__PURE__ */ Object.create(null);
    function Y(U, Z) {
      return U.keywords[Z];
    }
    function te() {
      if (!re.keywords) {
        be.addText(he);
        return;
      }
      let U = 0;
      re.keywordPatternRe.lastIndex = 0;
      let Z = re.keywordPatternRe.exec(he), ie = "";
      for (; Z; ) {
        ie += he.substring(U, Z.index);
        const S = ve.case_insensitive ? Z[0].toLowerCase() : Z[0], ee = Y(re, S);
        if (ee) {
          const [j, ye] = ee;
          if (be.addText(ie), ie = "", V[S] = (V[S] || 0) + 1, V[S] <= xh && (Me += ye), j.startsWith("_"))
            ie += Z[0];
          else {
            const F = ve.classNameAliases[j] || j;
            me(Z[0], F);
          }
        } else
          ie += Z[0];
        U = re.keywordPatternRe.lastIndex, Z = re.keywordPatternRe.exec(he);
      }
      ie += he.substring(U), be.addText(ie);
    }
    function de() {
      if (he === "") return;
      let U = null;
      if (typeof re.subLanguage == "string") {
        if (!t[re.subLanguage]) {
          be.addText(he);
          return;
        }
        U = u(re.subLanguage, he, !0, We[re.subLanguage]), We[re.subLanguage] = /** @type {CompiledMode} */
        U._top;
      } else
        U = g(he, re.subLanguage.length ? re.subLanguage : null);
      re.relevance > 0 && (Me += U.relevance), be.__addSublanguage(U._emitter, U.language);
    }
    function pe() {
      re.subLanguage != null ? de() : te(), he = "";
    }
    function me(U, Z) {
      U !== "" && (be.startScope(Z), be.addText(U), be.endScope());
    }
    function H(U, Z) {
      let ie = 1;
      const S = Z.length - 1;
      for (; ie <= S; ) {
        if (!U._emit[ie]) {
          ie++;
          continue;
        }
        const ee = ve.classNameAliases[U[ie]] || U[ie], j = Z[ie];
        ee ? me(j, ee) : (he = j, te(), he = ""), ie++;
      }
    }
    function ze(U, Z) {
      return U.scope && typeof U.scope == "string" && be.openNode(ve.classNameAliases[U.scope] || U.scope), U.beginScope && (U.beginScope._wrap ? (me(he, ve.classNameAliases[U.beginScope._wrap] || U.beginScope._wrap), he = "") : U.beginScope._multi && (H(U.beginScope, Z), he = "")), re = Object.create(U, { parent: { value: re } }), re;
    }
    function le(U, Z, ie) {
      let S = $u(U.endRe, ie);
      if (S) {
        if (U["on:end"]) {
          const ee = new cr(U);
          U["on:end"](Z, ee), ee.isMatchIgnored && (S = !1);
        }
        if (S) {
          for (; U.endsParent && U.parent; )
            U = U.parent;
          return U;
        }
      }
      if (U.endsWithParent)
        return le(U.parent, Z, ie);
    }
    function O(U) {
      return re.matcher.regexIndex === 0 ? (he += U[0], 1) : (Fe = !0, 0);
    }
    function ae(U) {
      const Z = U[0], ie = U.rule, S = new cr(ie), ee = [ie.__beforeBegin, ie["on:begin"]];
      for (const j of ee)
        if (j && (j(U, S), S.isMatchIgnored))
          return O(Z);
      return ie.skip ? he += Z : (ie.excludeBegin && (he += Z), pe(), !ie.returnBegin && !ie.excludeBegin && (he = Z)), ze(ie, U), ie.returnBegin ? 0 : Z.length;
    }
    function Ee(U) {
      const Z = U[0], ie = P.substring(U.index), S = le(re, U, ie);
      if (!S)
        return gr;
      const ee = re;
      re.endScope && re.endScope._wrap ? (pe(), me(Z, re.endScope._wrap)) : re.endScope && re.endScope._multi ? (pe(), H(re.endScope, U)) : ee.skip ? he += Z : (ee.returnEnd || ee.excludeEnd || (he += Z), pe(), ee.excludeEnd && (he = Z));
      do
        re.scope && be.closeNode(), !re.skip && !re.subLanguage && (Me += re.relevance), re = re.parent;
      while (re !== S.parent);
      return S.starts && ze(S.starts, U), ee.returnEnd ? 0 : Z.length;
    }
    function Ke() {
      const U = [];
      for (let Z = re; Z !== ve; Z = Z.parent)
        Z.scope && U.unshift(Z.scope);
      U.forEach((Z) => be.openNode(Z));
    }
    let ue = {};
    function fe(U, Z) {
      const ie = Z && Z[0];
      if (he += U, ie == null)
        return pe(), 0;
      if (ue.type === "begin" && Z.type === "end" && ue.index === Z.index && ie === "") {
        if (he += P.slice(Z.index, Z.index + 1), !r) {
          const S = new Error(`0 width match regex (${C})`);
          throw S.languageName = C, S.badRule = ue.rule, S;
        }
        return 1;
      }
      if (ue = Z, Z.type === "begin")
        return ae(Z);
      if (Z.type === "illegal" && !I) {
        const S = new Error('Illegal lexeme "' + ie + '" for mode "' + (re.scope || "<unnamed>") + '"');
        throw S.mode = re, S;
      } else if (Z.type === "end") {
        const S = Ee(Z);
        if (S !== gr)
          return S;
      }
      if (Z.type === "illegal" && ie === "")
        return he += `
`, 1;
      if (ke > 1e5 && ke > Z.index * 3)
        throw new Error("potential infinite loop, way more iterations than matches");
      return he += ie, ie.length;
    }
    const ve = _(C);
    if (!ve)
      throw yt(i.replace("{}", C)), new Error('Unknown language: "' + C + '"');
    const Be = kh(ve);
    let Ue = "", re = K || Be;
    const We = {}, be = new s.__emitter(s);
    Ke();
    let he = "", Me = 0, qe = 0, ke = 0, Fe = !1;
    try {
      if (ve.__emitTokens)
        ve.__emitTokens(P, be);
      else {
        for (re.matcher.considerAll(); ; ) {
          ke++, Fe ? Fe = !1 : re.matcher.considerAll(), re.matcher.lastIndex = qe;
          const U = re.matcher.exec(P);
          if (!U) break;
          const Z = P.substring(qe, U.index), ie = fe(Z, U);
          qe = U.index + ie;
        }
        fe(P.substring(qe));
      }
      return be.finalize(), Ue = be.toHTML(), {
        language: C,
        value: Ue,
        relevance: Me,
        illegal: !1,
        _emitter: be,
        _top: re
      };
    } catch (U) {
      if (U.message && U.message.includes("Illegal"))
        return {
          language: C,
          value: Sn(P),
          illegal: !0,
          relevance: 0,
          _illegalBy: {
            message: U.message,
            index: qe,
            context: P.slice(qe - 100, qe + 100),
            mode: U.mode,
            resultSoFar: Ue
          },
          _emitter: be
        };
      if (r)
        return {
          language: C,
          value: Sn(P),
          illegal: !1,
          relevance: 0,
          errorRaised: U,
          _emitter: be,
          _top: re
        };
      throw U;
    }
  }
  function f(C) {
    const P = {
      value: Sn(C),
      illegal: !1,
      relevance: 0,
      _top: o,
      _emitter: new s.__emitter(s)
    };
    return P._emitter.addText(C), P;
  }
  function g(C, P) {
    P = P || s.languages || Object.keys(t);
    const I = f(C), K = P.filter(_).filter(x).map(
      (pe) => u(pe, C, !1)
    );
    K.unshift(I);
    const V = K.sort((pe, me) => {
      if (pe.relevance !== me.relevance) return me.relevance - pe.relevance;
      if (pe.language && me.language) {
        if (_(pe.language).supersetOf === me.language)
          return 1;
        if (_(me.language).supersetOf === pe.language)
          return -1;
      }
      return 0;
    }), [Y, te] = V, de = Y;
    return de.secondBest = te, de;
  }
  function m(C, P, I) {
    const K = P && n[P] || I;
    C.classList.add("hljs"), C.classList.add(`language-${K}`);
  }
  function k(C) {
    let P = null;
    const I = d(C);
    if (c(I)) return;
    if (T(
      "before:highlightElement",
      { el: C, language: I }
    ), C.dataset.highlighted) {
      console.log("Element previously highlighted. To highlight again, first unset `dataset.highlighted`.", C);
      return;
    }
    if (C.children.length > 0 && (s.ignoreUnescapedHTML || (console.warn("One of your code blocks includes unescaped HTML. This is a potentially serious security risk."), console.warn("https://github.com/highlightjs/highlight.js/wiki/security"), console.warn("The element with unescaped HTML:"), console.warn(C)), s.throwUnescapedHTML))
      throw new wh(
        "One of your code blocks includes unescaped HTML.",
        C.innerHTML
      );
    P = C;
    const K = P.textContent, V = I ? h(K, { language: I, ignoreIllegals: !0 }) : g(K);
    C.innerHTML = V.value, C.dataset.highlighted = "yes", m(C, I, V.language), C.result = {
      language: V.language,
      // TODO: remove with version 11.0
      re: V.relevance,
      relevance: V.relevance
    }, V.secondBest && (C.secondBest = {
      language: V.secondBest.language,
      relevance: V.secondBest.relevance
    }), T("after:highlightElement", { el: C, result: V, text: K });
  }
  function b(C) {
    s = fr(s, C);
  }
  const v = () => {
    w(), _t("10.6.0", "initHighlighting() deprecated.  Use highlightAll() now.");
  };
  function q() {
    w(), _t("10.6.0", "initHighlightingOnLoad() deprecated.  Use highlightAll() now.");
  }
  let y = !1;
  function w() {
    function C() {
      w();
    }
    if (document.readyState === "loading") {
      y || window.addEventListener("DOMContentLoaded", C, !1), y = !0;
      return;
    }
    document.querySelectorAll(s.cssSelector).forEach(k);
  }
  function E(C, P) {
    let I = null;
    try {
      I = P(e);
    } catch (K) {
      if (yt("Language definition for '{}' could not be registered.".replace("{}", C)), r)
        yt(K);
      else
        throw K;
      I = o;
    }
    I.name || (I.name = C), t[C] = I, I.rawDefinition = P.bind(null, e), I.aliases && N(I.aliases, { languageName: C });
  }
  function z(C) {
    delete t[C];
    for (const P of Object.keys(n))
      n[P] === C && delete n[P];
  }
  function D() {
    return Object.keys(t);
  }
  function _(C) {
    return C = (C || "").toLowerCase(), t[C] || t[n[C]];
  }
  function N(C, { languageName: P }) {
    typeof C == "string" && (C = [C]), C.forEach((I) => {
      n[I.toLowerCase()] = P;
    });
  }
  function x(C) {
    const P = _(C);
    return P && !P.disableAutodetect;
  }
  function R(C) {
    C["before:highlightBlock"] && !C["before:highlightElement"] && (C["before:highlightElement"] = (P) => {
      C["before:highlightBlock"](
        Object.assign({ block: P.el }, P)
      );
    }), C["after:highlightBlock"] && !C["after:highlightElement"] && (C["after:highlightElement"] = (P) => {
      C["after:highlightBlock"](
        Object.assign({ block: P.el }, P)
      );
    });
  }
  function $(C) {
    R(C), a.push(C);
  }
  function L(C) {
    const P = a.indexOf(C);
    P !== -1 && a.splice(P, 1);
  }
  function T(C, P) {
    const I = C;
    a.forEach(function(K) {
      K[I] && K[I](P);
    });
  }
  function M(C) {
    return _t("10.7.0", "highlightBlock will be removed entirely in v12.0"), _t("10.7.0", "Please use highlightElement now."), k(C);
  }
  Object.assign(e, {
    highlight: h,
    highlightAuto: g,
    highlightAll: w,
    highlightElement: k,
    // TODO: Remove with v12 API
    highlightBlock: M,
    configure: b,
    initHighlighting: v,
    initHighlightingOnLoad: q,
    registerLanguage: E,
    unregisterLanguage: z,
    listLanguages: D,
    getLanguage: _,
    registerAliases: N,
    autoDetection: x,
    inherit: fr,
    addPlugin: $,
    removePlugin: L
  }), e.debugMode = function() {
    r = !1;
  }, e.safeMode = function() {
    r = !0;
  }, e.versionString = yh, e.regex = {
    concat: wt,
    lookahead: Zi,
    either: sa,
    optional: Lu,
    anyNumberOfTimes: Ou
  };
  for (const C in Yt)
    typeof Yt[C] == "object" && Ji(Yt[C]);
  return Object.assign(e, Yt), e;
}, St = as({});
St.newInstance = () => as({});
var _h = St;
St.HighlightJS = St;
St.default = St;
const Ch = /* @__PURE__ */ Du(_h), mr = "[A-Za-z$_][0-9A-Za-z$_]*", Nh = [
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
], Eh = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], rs = [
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
], is = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], ss = [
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
], Rh = [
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
], Ah = [].concat(
  ss,
  rs,
  is
);
function Sh(e) {
  const t = e.regex, n = (I, { after: K }) => {
    const V = "</" + I[0].slice(1);
    return I.input.indexOf(V, K) !== -1;
  }, a = mr, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (I, K) => {
      const V = I[0].length + I.index, Y = I.input[V];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        Y === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        Y === ","
      ) {
        K.ignoreMatch();
        return;
      }
      Y === ">" && (n(I, { after: V }) || K.ignoreMatch());
      let te;
      const de = I.input.substring(V);
      if (te = de.match(/^\s*=/)) {
        K.ignoreMatch();
        return;
      }
      if ((te = de.match(/^\s+extends\s+/)) && te.index === 0) {
        K.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: mr,
    keyword: Nh,
    literal: Eh,
    built_in: Ah,
    "variable.language": Rh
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
  }, f = {
    className: "subst",
    begin: "\\$\\{",
    end: "\\}",
    keywords: s,
    contains: []
    // defined later
  }, g = {
    begin: ".?html`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        f
      ],
      subLanguage: "xml"
    }
  }, m = {
    begin: ".?css`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        f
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
        f
      ],
      subLanguage: "graphql"
    }
  }, b = {
    className: "string",
    begin: "`",
    end: "`",
    contains: [
      e.BACKSLASH_ESCAPE,
      f
    ]
  }, q = {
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
  }, y = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    g,
    m,
    k,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    u
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  f.contains = y.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(y)
  });
  const w = [].concat(q, f.contains), E = w.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(w)
    }
  ]), z = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: s,
    contains: E
  }, D = {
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
  }, _ = {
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
        ...rs,
        ...is
      ]
    }
  }, N = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, x = {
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
    contains: [z],
    illegal: /%/
  }, R = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function $(I) {
    return t.concat("(?!", I.join("|"), ")");
  }
  const L = {
    match: t.concat(
      /\b/,
      $([
        ...ss,
        "super",
        "import"
      ].map((I) => `${I}\\s*\\(`)),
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
  }, M = {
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
      z
    ]
  }, C = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", P = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(C)
    ],
    keywords: "async",
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      z
    ]
  };
  return {
    name: "JavaScript",
    aliases: ["js", "jsx", "mjs", "cjs"],
    keywords: s,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: E, CLASS_REFERENCE: _ },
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
      g,
      m,
      k,
      b,
      q,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      u,
      _,
      {
        scope: "attr",
        match: a + t.lookahead(":"),
        relevance: 0
      },
      P,
      {
        // "value" container
        begin: "(" + e.RE_STARTERS_RE + "|\\b(case|return|throw)\\b)\\s*",
        keywords: "return throw case",
        relevance: 0,
        contains: [
          q,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: C,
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
                    contains: E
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
      x,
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
          z,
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
        contains: [z]
      },
      L,
      R,
      D,
      M,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
const ln = "[A-Za-z$_][0-9A-Za-z$_]*", os = [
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
], ls = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], cs = [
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
], ds = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], us = [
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
], hs = [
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
], ps = [].concat(
  us,
  cs,
  ds
);
function Dh(e) {
  const t = e.regex, n = (I, { after: K }) => {
    const V = "</" + I[0].slice(1);
    return I.input.indexOf(V, K) !== -1;
  }, a = ln, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (I, K) => {
      const V = I[0].length + I.index, Y = I.input[V];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        Y === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        Y === ","
      ) {
        K.ignoreMatch();
        return;
      }
      Y === ">" && (n(I, { after: V }) || K.ignoreMatch());
      let te;
      const de = I.input.substring(V);
      if (te = de.match(/^\s*=/)) {
        K.ignoreMatch();
        return;
      }
      if ((te = de.match(/^\s+extends\s+/)) && te.index === 0) {
        K.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: ln,
    keyword: os,
    literal: ls,
    built_in: ps,
    "variable.language": hs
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
  }, f = {
    className: "subst",
    begin: "\\$\\{",
    end: "\\}",
    keywords: s,
    contains: []
    // defined later
  }, g = {
    begin: ".?html`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        f
      ],
      subLanguage: "xml"
    }
  }, m = {
    begin: ".?css`",
    end: "",
    starts: {
      end: "`",
      returnEnd: !1,
      contains: [
        e.BACKSLASH_ESCAPE,
        f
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
        f
      ],
      subLanguage: "graphql"
    }
  }, b = {
    className: "string",
    begin: "`",
    end: "`",
    contains: [
      e.BACKSLASH_ESCAPE,
      f
    ]
  }, q = {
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
  }, y = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    g,
    m,
    k,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    u
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  f.contains = y.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(y)
  });
  const w = [].concat(q, f.contains), E = w.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(w)
    }
  ]), z = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: s,
    contains: E
  }, D = {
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
  }, _ = {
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
        ...cs,
        ...ds
      ]
    }
  }, N = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, x = {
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
    contains: [z],
    illegal: /%/
  }, R = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function $(I) {
    return t.concat("(?!", I.join("|"), ")");
  }
  const L = {
    match: t.concat(
      /\b/,
      $([
        ...us,
        "super",
        "import"
      ].map((I) => `${I}\\s*\\(`)),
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
  }, M = {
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
      z
    ]
  }, C = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", P = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(C)
    ],
    keywords: "async",
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      z
    ]
  };
  return {
    name: "JavaScript",
    aliases: ["js", "jsx", "mjs", "cjs"],
    keywords: s,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: E, CLASS_REFERENCE: _ },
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
      g,
      m,
      k,
      b,
      q,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      u,
      _,
      {
        scope: "attr",
        match: a + t.lookahead(":"),
        relevance: 0
      },
      P,
      {
        // "value" container
        begin: "(" + e.RE_STARTERS_RE + "|\\b(case|return|throw)\\b)\\s*",
        keywords: "return throw case",
        relevance: 0,
        contains: [
          q,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: C,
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
                    contains: E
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
      x,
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
          z,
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
        contains: [z]
      },
      L,
      R,
      D,
      M,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
function Th(e) {
  const t = e.regex, n = Dh(e), a = ln, r = [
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
    $pattern: ln,
    keyword: os.concat(c),
    literal: ls,
    built_in: ps.concat(r),
    "variable.language": hs
  }, h = {
    className: "meta",
    begin: "@" + a
  }, u = (k, b, v) => {
    const q = k.contains.findIndex((y) => y.label === b);
    if (q === -1)
      throw new Error("can not find mode to replace");
    k.contains.splice(q, 1, v);
  };
  Object.assign(n.keywords, d), n.exports.PARAMS_CONTAINS.push(h);
  const f = n.contains.find((k) => k.scope === "attr"), g = Object.assign(
    {},
    f,
    { match: t.concat(a, t.lookahead(/\s*\?:/)) }
  );
  n.exports.PARAMS_CONTAINS.push([
    n.exports.CLASS_REFERENCE,
    // class reference for highlighting the params types
    f,
    // highlight the params key
    g
    // Added for optional property assignment highlighting
  ]), n.contains = n.contains.concat([
    h,
    i,
    o,
    g
    // Added for optional property assignment highlighting
  ]), u(n, "shebang", e.SHEBANG()), u(n, "use_strict", s);
  const m = n.contains.find((k) => k.label === "func.def");
  return m.relevance = 0, Object.assign(n, {
    name: "TypeScript",
    aliases: [
      "ts",
      "tsx",
      "mts",
      "cts"
    ]
  }), n;
}
function Fh(e) {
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
const Mh = (e) => ({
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
}), Ih = [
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
], Oh = [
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
], Lh = [
  ...Ih,
  ...Oh
], Bh = [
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
].sort().reverse(), $h = [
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
].sort().reverse(), Ph = [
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
].sort().reverse(), Uh = [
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
function jh(e) {
  const t = e.regex, n = Mh(e), a = { begin: /-(webkit|moz|ms|o)-(?=[a-z])/ }, r = "and or not only", i = /@-?\w[\w]*(-\w+)*/, o = "[a-zA-Z-][a-zA-Z0-9_-]*", s = [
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
          { begin: ":(" + $h.join("|") + ")" },
          { begin: ":(:)?(" + Ph.join("|") + ")" }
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
        begin: "\\b(" + Uh.join("|") + ")\\b"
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
              attribute: Bh.join(" ")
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
        begin: "\\b(" + Lh.join("|") + ")\\b"
      }
    ]
  };
}
function Wh(e) {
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
function Hh(e) {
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
  }, f = "[0-9](_?[0-9])*", g = `(\\b(${f}))?\\.(${f})|\\b(${f})\\.`, m = `\\b|${a.join("|")}`, k = {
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
        begin: `(\\b(${f})|(${g}))[eE][+-]?(${f})[jJ]?(?=${m})`
      },
      {
        begin: `(${g})[jJ]?`
      },
      // decinteger, bininteger, octinteger, hexinteger
      // https://docs.python.org/3.9/reference/lexical_analysis.html#integer-literals
      // optionally "long" in Python 2
      // https://docs.python.org/2.7/reference/lexical_analysis.html#integer-and-long-integer-literals
      // decinteger is optionally imaginary
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        begin: `\\b([1-9](_?[0-9])*|0+(_?0)*)[lLjJ]?(?=${m})`
      },
      {
        begin: `\\b0[bB](_?[01])+[lL]?(?=${m})`
      },
      {
        begin: `\\b0[oO](_?[0-7])+[lL]?(?=${m})`
      },
      {
        begin: `\\b0[xX](_?[0-9a-fA-F])+[lL]?(?=${m})`
      },
      // imagnumber (digitpart-based)
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        begin: `\\b(${f})[jJ](?=${m})`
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
  }, v = {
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
        contains: [v]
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
          v,
          u
        ]
      }
    ]
  };
}
function Jh(e) {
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
  }, f = [
    "fish",
    "bash",
    "zsh",
    "sh",
    "csh",
    "ksh",
    "tcsh",
    "dash",
    "scsh"
  ], g = e.SHEBANG({
    binary: `(${f.join("|")})`,
    relevance: 10
  }), m = {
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
  ], v = { match: /(\/[a-z._-]+)+/ }, q = [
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
  ], y = [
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
  ], w = [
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
  ], E = [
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
        ...q,
        ...y,
        // Shell modifiers
        "set",
        "shopt",
        ...w,
        ...E
      ]
    },
    contains: [
      g,
      // to catch known shells and boost relevancy
      e.SHEBANG(),
      // to catch unknown shells but still highlight the shebang
      m,
      u,
      i,
      o,
      v,
      s,
      c,
      d,
      h,
      n
    ]
  };
}
function Kh(e) {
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
  ] }), f = {
    className: "number",
    begin: "\\b" + "[0-9]{4}(-[0-9][0-9]){0,2}" + "([Tt \\t][0-9][0-9]?(:[0-9][0-9]){2})?" + "(\\.[0-9]*)?" + "([ \\t])*(Z|[-+][0-9][0-9]?(:[0-9][0-9])?)?" + "\\b"
  }, g = {
    end: ",",
    endsWithParent: !0,
    excludeEnd: !0,
    keywords: t,
    relevance: 0
  }, m = {
    begin: /\{/,
    end: /\}/,
    contains: [g],
    illegal: "\\n",
    relevance: 0
  }, k = {
    begin: "\\[",
    end: "\\]",
    contains: [g],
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
    f,
    // numbers are any valid C-style number that
    // sit isolated from other words
    {
      className: "number",
      begin: e.C_NUMBER_RE + "\\b",
      relevance: 0
    },
    m,
    k,
    i,
    o
  ], v = [...b];
  return v.pop(), v.push(s), g.contains = v, {
    name: "YAML",
    case_insensitive: !0,
    aliases: ["yml"],
    contains: b
  };
}
function Zh(e) {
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
  ], f = [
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
  ], g = h, m = [
    ...d,
    ...c
  ].filter((E) => !h.includes(E)), k = {
    scope: "variable",
    match: /@[a-z0-9][a-z0-9_]*/
  }, b = {
    scope: "operator",
    match: /[-+*/=%^~]|&&?|\|\|?|!=?|<(?:=>?|<|>)?|>[>=]?/,
    relevance: 0
  }, v = {
    match: t.concat(/\b/, t.either(...g), /\s*\(/),
    relevance: 0,
    keywords: { built_in: g }
  };
  function q(E) {
    return t.concat(
      /\b/,
      t.either(...E.map((z) => z.replace(/\s+/, "\\s+"))),
      /\b/
    );
  }
  const y = {
    scope: "keyword",
    match: q(f),
    relevance: 0
  };
  function w(E, {
    exceptions: z,
    when: D
  } = {}) {
    const _ = D;
    return z = z || [], E.map((N) => N.match(/\|\d+$/) || z.includes(N) ? N : _(N) ? `${N}|0` : N);
  }
  return {
    name: "SQL",
    case_insensitive: !0,
    // does not include {} or HTML tags `</`
    illegal: /[{}]|<\//,
    keywords: {
      $pattern: /\b[\w\.]+/,
      keyword: w(m, { when: (E) => E.length < 3 }),
      literal: i,
      type: s,
      built_in: u
    },
    contains: [
      {
        scope: "type",
        match: q(o)
      },
      y,
      v,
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
const Gh = /[\t\n\v\f\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000(]/u, Xh = /^#([\p{L}\p{N}][\p{L}\p{N}\p{M}_/-]*)/u, Yh = 128, Vh = (e) => [...e].length;
function Qh(e) {
  e.inline.ruler.push("tag", (t, n) => {
    const { pos: a, src: r } = t;
    if (r.charCodeAt(a) !== 35 || a > 0 && !Gh.test(r[a - 1])) return !1;
    const i = Xh.exec(r.slice(a, t.posMax));
    if (!i) return !1;
    const o = i[1].normalize("NFC");
    if (Vh(o) > Yh) return !1;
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
function ep(e) {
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
const tp = /^\[\[([^\[\]|\r\n]{1,256})(?:\|([^\]\r\n]{0,256}))?\]\]/, np = 517;
function ap(e) {
  e.inline.ruler.after("image", "wikilink", (t, n) => {
    if (n || t.linkLevel || !t.src.startsWith("[[", t.pos)) return !1;
    const a = tp.exec(t.src.slice(t.pos, Math.min(t.posMax, t.pos + np)));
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
const Kn = Ch.newInstance();
for (const [e, t] of Object.entries({ javascript: Sh, typescript: Th, json: Fh, css: jh, xml: Wh, python: Hh, bash: Jh, yaml: Kh, sql: Zh }))
  Kn.registerLanguage(e, t);
const Ve = new Su({ html: !1, highlight: (e, t) => e.length <= 32768 && Kn.getLanguage(t) ? Kn.highlight(e, { language: t, ignoreIllegals: !0 }).value : "" });
ap(Ve);
Qh(Ve);
Ve.validateLink = (e) => /^(https?:\/\/|mailto:)/i.test(e);
Ve.renderer.rules.image = (e, t) => `<span class="qz-note-image">[image: ${Ve.utils.escapeHtml(e[t].content || "image")}]</span>`;
Ve.renderer.rules.link_open = (e, t, n, a, r) => (e[t].attrSet("target", "_blank"), e[t].attrSet("rel", "noopener noreferrer nofollow"), r.renderToken(e, t, n));
Ve.renderer.rules.note_task = (e, t, n, a, r) => r.renderToken(e, t, n) + " ";
Ve.core.ruler.push("note_tasks", (e) => {
  const { tokens: t, env: n } = e, a = typeof n.lineOffset == "number" ? n.lineOffset : 0, r = e.src.split(`
`);
  for (let i = 0; i < t.length; i++) {
    const o = t[i];
    if (o.type !== "list_item_open" || !o.map) continue;
    const s = o.map[0], c = /^[ \t]*- \[([ x])\] (.*)$/.exec(r[s] || "");
    if (!c) continue;
    const d = t[i + 1], h = t[i + 2], u = h == null ? void 0 : h.children, f = u == null ? void 0 : u[0], g = `[${c[1]}]`;
    if ((d == null ? void 0 : d.type) !== "paragraph_open" || (h == null ? void 0 : h.type) !== "inline" || !u || (f == null ? void 0 : f.type) !== "text" || f.content !== g && !f.content.startsWith(`${g} `)) continue;
    const m = new e.Token("note_task", "input", 0);
    m.attrSet("type", "checkbox"), m.attrSet("class", "qz-note-task-checkbox"), m.attrSet("data-note-task-line", String(s + a)), m.attrSet("aria-label", c[2].trim() || "Task"), n.editable || m.attrSet("disabled", "");
    const k = c[1] === "x";
    k && m.attrSet("checked", ""), o.attrJoin("class", k ? "qz-note-task qz-note-task-completed" : "qz-note-task"), f.content = f.content.slice(4);
    const b = new e.Token("span_open", "span", 1);
    b.attrSet("class", "qz-note-task-text"), u.unshift(m, b), u.push(new e.Token("span_close", "span", -1));
  }
});
function rp(e, t, n = {}) {
  let a = e, r = 0;
  const i = /^---[ \t]*\n/.exec(e);
  if (i) {
    const h = /^---[ \t]*(?:\n|$)/gm;
    h.lastIndex = i[0].length, h.test(e) && (r = (e.slice(0, h.lastIndex).match(/\n/g) || []).length, a = e.slice(h.lastIndex));
  }
  const o = { resolveWikilink: t, editable: n.editable === !0, lineOffset: r }, s = Ve.parse(a, o), c = a.split(`
`), d = [];
  for (let h = 0; h < s.length; ) {
    const u = h, f = s[h++];
    if (f.nesting === 1) {
      let k = 1;
      for (; h < s.length && k > 0; ) k += s[h++].nesting;
    }
    const g = f.map, m = { html: Ve.renderer.render(s.slice(u, h), Ve.options, o) };
    if (g) {
      let k = g[1];
      for (; k > g[0] + 1 && /^[ \t]*$/.test(c[k - 1] ?? ""); ) k--;
      m.start = g[0] + r, m.end = k + r;
    }
    d.push(m);
  }
  return d;
}
const ip = 300, sp = {
  unreadable: "could not be read",
  not_utf8: "not UTF-8 text",
  changed: "changed on disk"
};
function br(e) {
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
function op({ api: e, workspaceId: t, path: n, hash: a, onMoved: r, onClose: i }) {
  const o = X(null), s = X(null), c = X(i);
  c.current = i;
  const d = dn(), [h, u] = A(n), [f, g] = A({ state: "idle" }), [m, k] = A(!0), [b, v] = A(!1), [q, y] = A(null), w = h.trim();
  se(() => {
    var L;
    const x = o.current;
    if (!x) return;
    const R = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    x.open || (L = x.showModal) == null || L.call(x);
    const $ = s.current;
    if ($) {
      $.focus();
      const T = n.lastIndexOf("/") + 1, M = n.toLowerCase().endsWith(".md") ? n.length - 3 : n.length;
      $.setSelectionRange(T, M);
    }
    return () => {
      x.open && x.close(), R != null && R.isConnected && R.focus();
    };
  }, [n]), se(() => {
    if (y(null), !w || w === n) {
      g({ state: "idle" });
      return;
    }
    const x = new AbortController();
    g({ state: "loading" });
    const R = setTimeout(() => {
      De(vo(e, t, n, w, { signal: x.signal })).then(
        ($) => {
          x.signal.aborted || g({ state: "ready", data: $ });
        },
        ($) => {
          x.signal.aborted || g({ state: "failed", failure: br(Ae($)) });
        }
      );
    }, ip);
    return () => {
      clearTimeout(R), x.abort();
    };
  }, [e, n, w, t]);
  const E = f.state === "failed" && f.failure.code === "unlinkable_path", z = f.state === "ready" ? f.data.links : 0, D = m && !E && z > 0, _ = async (x = D) => {
    if (!(!w || w === n || b)) {
      v(!0), y(null);
      try {
        const R = await De(zo(e, t, { path: n, newPath: w, expectedHash: a, updateLinks: x }));
        r(R, x);
      } catch (R) {
        y(br(Ae(R)));
      } finally {
        v(!1);
      }
    }
  }, N = f.state === "failed" && !E ? f.failure : null;
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: o,
      className: "qz-changes-dialog qz-move-dialog",
      "aria-labelledby": d,
      onCancel: (x) => {
        x.preventDefault(), b || c.current();
      },
      children: /* @__PURE__ */ p("form", { className: "qz-stack", onSubmit: (x) => {
        x.preventDefault(), _();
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
              onChange: (x) => u(x.target.value),
              required: !0
            }
          )
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              checked: D,
              disabled: b || E || z === 0 || f.state !== "ready",
              onChange: (x) => k(x.target.checked)
            }
          ),
          f.state === "ready" && z > 0 ? `Update ${z} ${z === 1 ? "link" : "links"} in other notes` : "Update links in other notes"
        ] }),
        f.state === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Checking links…" }),
        f.state === "ready" && z === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "No other notes link to this note." }),
        E && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: f.failure.message }),
        f.state === "ready" && f.data.notes.length > 0 && D && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-label": "Notes that will change", children: [
          /* @__PURE__ */ l("strong", { children: "Notes that will change" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: f.data.notes.map((x) => /* @__PURE__ */ l("li", { className: "qz-mono", children: x }, x)) })
        ] }),
        f.state === "ready" && f.data.skipped.length > 0 && /* @__PURE__ */ p("section", { className: "qz-stack", "aria-label": "Notes that can’t be updated", children: [
          /* @__PURE__ */ l("strong", { children: "Can’t update" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: f.data.skipped.map((x) => /* @__PURE__ */ p("li", { children: [
            /* @__PURE__ */ l("span", { className: "qz-mono", children: x.path }),
            /* @__PURE__ */ p("span", { className: "qz-muted", children: [
              " (",
              sp[x.reason] ?? x.reason,
              ")"
            ] })
          ] }, x.path)) })
        ] }),
        /* @__PURE__ */ l(Ne, { failure: N ?? q }),
        /* @__PURE__ */ p("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "submit",
              className: "qz-button",
              "data-variant": "primary",
              disabled: b || !w || w === n || !!N || f.state === "loading",
              children: b ? "Moving…" : "Move"
            }
          ),
          (q == null ? void 0 : q.code) === "unlinkable_path" && /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              disabled: b,
              onClick: () => void _(!1),
              children: "Move without updating links"
            }
          ),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: b, onClick: () => c.current(), children: "Cancel" })
        ] })
      ] })
    }
  );
}
const Nt = { lastNote: null, expanded: [], limit: 500, pinned: [] }, lp = { color: "theme", emoji: "" }, cp = {
  appearance: ai,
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
}, dp = {
  narrow: "Narrow",
  standard: "Standard",
  wide: "Wide",
  full: "Full width"
}, vr = ["chat", "tasks", "todos", "notes", "settings"];
function Ge(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function Ze(e, t, n) {
  return t.includes(e) ? e : n;
}
function ca(e) {
  return typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : null;
}
function fs(e) {
  const t = Ge(e);
  return {
    headingColor: ft(t.headingColor),
    headingLines: ri(t.headingLines),
    lineColor: ft(t.lineColor)
  };
}
function zr(e, t) {
  return Object.fromEntries(Object.entries(Ge(e)).filter(([n]) => /^[1-9]\d*$/.test(n) && ca(Number(n)) !== null).map(([n, a]) => [n, t(Ge(a))]));
}
const gs = (e) => typeof e == "string" && e.length > 0 && (e.length <= 1024 || Array.from(e).length <= 1024), kr = (e) => Array.isArray(e) ? [...new Set(e.filter(gs))] : [], qr = (e) => Ze(e, ["all", "workspace"], "all"), yr = (e) => Ze(e, ["open", "done", "all"], "open");
function ms(e) {
  return Array.from(e.replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 8).join("");
}
function up(e) {
  return Object.fromEntries(Object.entries(Ge(e)).flatMap(([t, n]) => {
    const { key: a, path: r, context: i } = Ge(n);
    return !/^[0-9a-f]{32}$/.test(t) || typeof a != "string" || typeof r != "string" || typeof i != "string" || i.length > 64 ? [] : a !== "" && !(new RegExp(`^quartizo-w${t}-[0-9a-z]+-[0-9a-z]{6}$`).test(a) && r !== "") ? [] : [[t, { key: a, path: r, context: i }]];
  }));
}
function cn(e) {
  const t = Ge(e), n = Ge(t.boardFields), a = ft(t.accent);
  return {
    appearance: fs(t.appearance),
    accent: a === "accent" ? "theme" : a,
    highContrast: t.highContrast === !0,
    largerInterfaceText: t.largerInterfaceText === !0,
    motion: Ze(t.motion, ["system", "reduced"], "system"),
    startOn: Ze(t.startOn, ["last", ...vr], "chat"),
    lastTab: Ze(t.lastTab, vr, "tasks"),
    workspaceId: ca(t.workspaceId),
    noteView: Ze(t.noteView, ["rendered", "raw"], "rendered"),
    noteWidth: Ze(t.noteWidth, ["narrow", "standard", "wide", "full"], "standard"),
    noteTextSize: Ze(t.noteTextSize, ["small", "medium", "large"], "medium"),
    rawTextSize: Ze(t.rawTextSize, ["small", "medium", "large"], "medium"),
    noteLineHeight: Ze(t.noteLineHeight, ["compact", "normal", "relaxed"], "normal"),
    noteFont: Ze(t.noteFont, ["theme", "mono"], "theme"),
    noteFolders: zr(t.noteFolders, (r) => ({
      lastNote: gs(r.lastNote) ? r.lastNote : null,
      expanded: kr(r.expanded),
      limit: typeof r.limit == "number" && Number.isSafeInteger(r.limit) ? Math.min(5e4, Math.max(Nt.limit, r.limit)) : Nt.limit,
      pinned: kr(r.pinned)
    })),
    folderAppearance: zr(t.folderAppearance, (r) => ({
      color: ft(r.color),
      emoji: typeof r.emoji == "string" ? ms(r.emoji) : ""
    })),
    boardDensity: Ze(t.boardDensity, ["comfortable", "compact"], "comfortable"),
    boardFields: { progress: n.progress !== !1, path: n.path !== !1, badges: n.badges !== !1 },
    hideEmptyLanes: t.hideEmptyLanes === !0,
    laneSort: Object.fromEntries(Object.entries(Ge(t.laneSort)).filter(([r]) => /^\d+:[a-z][a-z0-9_]{0,31}$/.test(r)).map(([r, i]) => [r, Ze(i, ["manual", "title"], "manual")])),
    todoScope: qr(t.todoScope),
    todoState: yr(t.todoState),
    todoFilters: Array.isArray(t.todoFilters) ? t.todoFilters.flatMap((r) => {
      const i = Ge(r);
      return typeof i.name != "string" || !i.name.trim() ? [] : [{
        name: i.name.trim().slice(0, 40),
        scope: qr(i.scope),
        state: yr(i.state),
        search: typeof i.search == "string" ? i.search.slice(0, 200) : ""
      }];
    }).slice(0, 20) : [],
    conversations: up(t.conversations)
  };
}
function wr(e) {
  const t = Ge(e), n = cn(t);
  return Object.fromEntries(Object.entries(n).filter(([a]) => Object.hasOwn(t, a)));
}
const bs = "quartizo-preferences-v1";
function en(e) {
  var t;
  try {
    return ((t = ei()) == null ? void 0 : t.getItem(e)) ?? null;
  } catch {
    return null;
  }
}
function xr(e) {
  try {
    return JSON.parse(en(e) ?? "null");
  } catch {
    return null;
  }
}
function Dn(e) {
  const { startOn: t, ...n } = Ge(e);
  return t === void 0 || t === "last" ? n : { ...n, startOn: t };
}
function hp() {
  const e = xr(bs);
  if (e && typeof e == "object") {
    const { chatStartMigrated: o, ...s } = Ge(e), { values: c, pending: d, legacy: h } = o === !0 ? s : { values: Dn(s.values), pending: Dn(s.pending), legacy: Dn(s.legacy) };
    return { values: cn(c), pending: wr(d), legacy: wr(h) };
  }
  const t = {}, n = xr("quartizo-notes-appearance"), a = en("quartizo-notes-view"), r = en("quartizo-notes-full-width"), i = ca(Number(en("quartizo:workspace")));
  return n && (t.appearance = fs(n)), (a === "raw" || a === "rendered") && (t.noteView = a), (r === "true" || r === "false") && (t.noteWidth = r === "true" ? "full" : "standard"), i !== null && (t.workspaceId = i), { values: { ...cp, ...t }, pending: {}, legacy: t };
}
function _r(e) {
  try {
    const t = ei();
    return t ? (t.setItem(bs, JSON.stringify({ ...e, chatStartMigrated: !0 })), !0) : !1;
  } catch {
    return !1;
  }
}
const pp = {
  edit_in_raw: "Edit this in Raw",
  ticket_identity: "Quartizo manages this ticket field"
};
function fp(e) {
  const { value: t } = e;
  return t == null ? e.kind === "other" ? "(edit in Raw)" : "" : Array.isArray(t) ? t.map(String).join(", ") : typeof t == "boolean" ? t ? "Yes" : "No" : String(t);
}
function vs(e, t) {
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
function gp(e) {
  return e.code === "edit_in_raw" ? { ...e, message: "Edit this in Raw: Quartizo can’t change it in place." } : e.code === "protected_property" ? { ...e, message: `${e.message}.` } : e;
}
function mp({ api: e, workspaceId: t, path: n, hash: a, locked: r, writeProblem: i, columns: o, onWritten: s, onConflict: c }) {
  const [d, h] = A(null), [u, f] = A(null), [g, m] = A(null), [k, b] = A(!1), [v, q] = A(null), [y, w] = A(!1), E = dn();
  se(() => {
    let T = !1;
    return De(bo(e, t, n)).then((M) => {
      T || (h(M), m(null));
    }, (M) => {
      T || m(Ae(M));
    }), () => {
      T = !0;
    };
  }, [e, a, n, t]);
  const z = (d == null ? void 0 : d.properties) ?? [], D = u ?? z.length > 0, _ = r || !!i || k || (d == null ? void 0 : d.hash) !== a, N = async (T) => {
    if (!d || _) return !1;
    b(!0), m(null);
    try {
      return await De(T(d.hash)), q(null), s(), !0;
    } catch (M) {
      const C = Ae(M);
      return C.code === "conflict" ? c() : m(gp(C)), !1;
    } finally {
      b(!1);
    }
  }, x = (T, M, C) => N((P) => va(e, t, { path: n, expectedHash: P, set: { [T]: M }, ...C ? { kinds: { [T]: C } } : {} })), R = (T) => N((M) => va(e, t, { path: n, expectedHash: M, unset: [T] })), $ = (T) => N((M) => Hr(e, t, { path: n, expectedHash: M, status: T })), L = z.length;
  return /* @__PURE__ */ p("section", { className: "qz-properties", "aria-label": "Properties", children: [
    /* @__PURE__ */ p(
      "button",
      {
        type: "button",
        className: "qz-properties-toggle",
        "aria-expanded": D,
        "aria-controls": E,
        onClick: () => f(!D),
        children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", "data-open": D ? "" : void 0, children: /* @__PURE__ */ l(ne, { name: "down" }) }),
          "Properties",
          L ? /* @__PURE__ */ p("span", { className: "qz-muted", children: [
            " (",
            L,
            ")"
          ] }) : null
        ]
      }
    ),
    D && /* @__PURE__ */ p("div", { id: E, className: "qz-properties-body", children: [
      r && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "Save first to edit properties: they are written straight to the file." }),
      (d == null ? void 0 : d.error) && /* @__PURE__ */ p("p", { className: "qz-notice", role: "note", children: [
        "The frontmatter can’t be read (",
        d.error.message,
        "). Edit it in Raw."
      ] }),
      L > 0 && /* @__PURE__ */ l("table", { className: "qz-properties-table", children: /* @__PURE__ */ l("tbody", { children: z.map((T) => /* @__PURE__ */ p("tr", { children: [
        /* @__PURE__ */ l("th", { scope: "row", className: "qz-mono", children: T.key }),
        /* @__PURE__ */ l("td", { children: T.reason === "ticket_status" ? /* @__PURE__ */ l(qp, { property: T, columns: o, disabled: _, onChange: $ }) : v === T.key && T.editable && !_ ? /* @__PURE__ */ l(
          vp,
          {
            property: T,
            onCancel: () => q(null),
            onCommit: (M, C) => x(T.key, M, C)
          }
        ) : /* @__PURE__ */ l(
          bp,
          {
            property: T,
            readOnly: _,
            onEdit: () => q(T.key),
            onToggle: (M) => void x(T.key, M)
          }
        ) }),
        /* @__PURE__ */ l("td", { className: "qz-properties-actions", children: T.editable && !_ && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": `Remove property ${T.key}`,
            title: "Remove property",
            onClick: () => void R(T.key),
            children: /* @__PURE__ */ l(ne, { name: "close" })
          }
        ) })
      ] }, T.key)) }) }),
      L === 0 && !(d != null && d.error) && d && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "No properties." }),
      y && !_ ? /* @__PURE__ */ l(
        yp,
        {
          existing: z.map((T) => T.key),
          onCancel: () => w(!1),
          onAdd: async (T, M, C) => {
            await x(T, M, C) && w(!1);
          }
        }
      ) : /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: _ || !!(d != null && d.error),
          onClick: () => w(!0),
          children: [
            /* @__PURE__ */ l(ne, { name: "plus" }),
            "Add property"
          ]
        }
      ),
      /* @__PURE__ */ l(Ne, { failure: g })
    ] })
  ] });
}
function bp({ property: e, readOnly: t, onEdit: n, onToggle: a }) {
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
  const r = fp(e);
  if (!e.editable || t) {
    const i = e.reason ? pp[e.reason] : void 0;
    return /* @__PURE__ */ p("span", { className: "qz-property-text", title: i, children: [
      r,
      i && !t ? /* @__PURE__ */ p("span", { className: "qz-muted qz-property-reason", children: [
        " · ",
        i
      ] }) : null
    ] });
  }
  return /* @__PURE__ */ l("button", { type: "button", className: "qz-property-value", "aria-label": `Edit ${e.key}`, onClick: n, children: r || /* @__PURE__ */ l("span", { className: "qz-muted", children: "(empty)" }) });
}
function vp({ property: e, onCommit: t, onCancel: n }) {
  return e.kind === "list" ? /* @__PURE__ */ l(
    kp,
    {
      label: e.key,
      initial: Array.isArray(e.value) ? e.value : [],
      onCommit: (a) => t(a),
      onCancel: n
    }
  ) : /* @__PURE__ */ l(zp, { property: e, onCommit: t, onCancel: n });
}
function zp({ property: e, onCommit: t, onCancel: n }) {
  const a = e.kind === "number" || e.kind === "date" ? e.kind : "string", [r, i] = A(e.value === null ? "" : String(e.value)), [o, s] = A(!1), c = X(null), d = X(!1);
  se(() => {
    var u, f, g;
    (u = c.current) == null || u.focus(), (g = (f = c.current) == null ? void 0 : f.select) == null || g.call(f);
  }, []);
  const h = async () => {
    if (d.current) return;
    if (r === (e.value === null ? "" : String(e.value))) {
      d.current = !0, n();
      return;
    }
    const u = vs(a, r);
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
function kp({ label: e, initial: t, onCommit: n, onCancel: a }) {
  const [r, i] = A([...t]), [o, s] = A(""), c = X(null);
  se(() => {
    var u;
    (u = c.current) == null || u.focus();
  }, []);
  const d = () => {
    const u = o.trim();
    u && (i((f) => [...f, u]), s(""));
  }, h = () => {
    const u = o.trim();
    n(u ? [...r, u] : r);
  };
  return /* @__PURE__ */ p("span", { className: "qz-property-edit qz-property-list-edit", role: "group", "aria-label": `Edit ${e}`, children: [
    /* @__PURE__ */ l("span", { className: "qz-property-chips", children: r.map((u, f) => /* @__PURE__ */ p("span", { className: "qz-property-chip", children: [
      String(u),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-property-chip-remove",
          "aria-label": `Remove ${String(u)}`,
          onClick: () => i((g) => g.filter((m, k) => k !== f)),
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }, f)) }),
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
          u.key === "Enter" && (u.preventDefault(), o.trim() ? d() : h()), u.key === "Escape" && (u.preventDefault(), u.stopPropagation(), a()), u.key === "Backspace" && !o && r.length && i((f) => f.slice(0, -1));
        }
      }
    ),
    /* @__PURE__ */ p("span", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: h, children: "Save" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: a, children: "Cancel" })
    ] })
  ] });
}
function qp({ property: e, columns: t, disabled: n, onChange: a }) {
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
function yp({ existing: e, onAdd: t, onCancel: n }) {
  const [a, r] = A(""), [i, o] = A("string"), [s, c] = A(""), [d, h] = A(""), u = X(null);
  se(() => {
    var g;
    (g = u.current) == null || g.focus();
  }, []);
  const f = () => {
    const g = a.trim();
    if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,127}$/.test(g)) {
      h("Use letters, digits, _, . or -, starting with a letter or _.");
      return;
    }
    if (e.includes(g)) {
      h("This note already has that property.");
      return;
    }
    const m = vs(i, s);
    if (m === null) {
      h(i === "number" ? "Enter a number." : "Enter a date.");
      return;
    }
    h(""), t(g, m, i === "string" || i === "date" ? i : void 0);
  };
  return /* @__PURE__ */ p(
    "form",
    {
      className: "qz-property-add",
      "aria-label": "Add property",
      onSubmit: (g) => {
        g.preventDefault(), f();
      },
      onKeyDown: (g) => {
        g.key === "Escape" && (g.preventDefault(), g.stopPropagation(), n());
      },
      children: [
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Name",
          /* @__PURE__ */ l("input", { ref: u, className: "qz-input", value: a, onChange: (g) => r(g.target.value) })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Type",
          /* @__PURE__ */ p("select", { className: "qz-input", value: i, onChange: (g) => {
            o(g.target.value), c("");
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
              onChange: (g) => c(g.target.checked ? "true" : "false")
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
              onChange: (g) => c(g.target.value)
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
function Cr({ id: e, label: t, options: n, active: a, anchor: r, optionId: i, onPick: o, onHover: s }) {
  const c = X(null);
  return It(() => {
    var b, v;
    const d = c.current;
    if (!d) return;
    (v = (b = d.querySelector('[aria-selected="true"]')) == null ? void 0 : b.scrollIntoView) == null || v.call(b, { block: "nearest" });
    const h = d.getBoundingClientRect(), u = document.documentElement.clientWidth || window.innerWidth, f = document.documentElement.clientHeight || window.innerHeight, g = Math.max(8, Math.min(r.left, u - h.width - 8)), m = r.bottom + 4, k = m + h.height > f - 8 && r.top - h.height - 4 > 8 ? r.top - h.height - 4 : m;
    d.style.left = `${g}px`, d.style.top = `${k}px`;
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
function Tn(e) {
  return Pl(e) ? e : void 0;
}
function tn(e) {
  return `${e.workspaceId}:${e.path}`;
}
function wp(e, t) {
  const [n, a] = A(() => /* @__PURE__ */ new Map()), r = X(n), i = X(/* @__PURE__ */ new Map());
  function o(h, u) {
    const f = new Map(r.current);
    f.set(h, u(f.get(h) ?? {})), r.current = f, a(f);
  }
  function s(h, u, f) {
    var g;
    f !== void 0 && (((g = r.current.get(h)) == null ? void 0 : g.draft) ?? null) !== f || o(h, (m) => {
      const k = m.draft ?? m.saved, b = u && k ? { ...u, source: k.source, conflict: k.conflict } : u ?? void 0;
      return { ...m, draft: m.saving ? b : Tn(b), didSave: !1, failure: u ? m.failure : void 0 };
    });
  }
  function c(h, u) {
    var f;
    u && ((f = r.current.get(h)) == null ? void 0 : f.saved) === u && o(h, (g) => ({ ...g, saved: void 0 }));
  }
  async function d(h) {
    var k, b;
    const u = tn(h), f = (k = r.current.get(u)) == null ? void 0 : k.draft;
    if (!f || f.conflict || f.lineEnding === "mixed") return;
    const g = i.current.get(u);
    if (g) {
      g.next = f;
      return;
    }
    const m = { next: f };
    i.current.set(u, m), o(u, (v) => ({ ...v, saving: !0, didSave: !1, failure: void 0 }));
    try {
      let v;
      for (; v = m.next; ) {
        m.next = void 0;
        const q = gi(v);
        if (q === null) continue;
        const y = await De(ro(e, h.workspaceId, h.path, q, v.source.hash)), w = jn({ ...y, content: q }), E = (b = i.current.get(u)) == null ? void 0 : b.next;
        E && (m.next = { ...E, source: w.source }), o(u, (z) => ({
          ...z,
          saved: w,
          draft: Tn(z.draft && { ...z.draft, source: w.source }),
          didSave: !0
        })), t();
      }
    } catch (v) {
      const q = Ae(v);
      o(u, (y) => q.code === "conflict" && y.draft ? { ...y, draft: { ...y.draft, conflict: !0 } } : { ...y, failure: q });
    } finally {
      i.current.delete(u), o(u, (v) => ({ ...v, saving: !1, draft: Tn(v.draft) }));
    }
  }
  return { edits: n, edit: s, loaded: c, save: d };
}
function Ft(e, t, n, a = n.length) {
  return {
    text: e.slice(0, t.start) + n + e.slice(t.end),
    caret: t.start + a
  };
}
const vt = (e) => (t, n) => Ft(t, n, e);
function xp(e, t) {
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
function Nr(e) {
  return String(e).padStart(2, "0");
}
function _p(e) {
  return `${e.getFullYear()}-${Nr(e.getMonth() + 1)}-${Nr(e.getDate())}`;
}
const Er = [
  { id: "h1", label: "Heading 1", keywords: ["h1", "heading", "title"], apply: vt("# ") },
  { id: "h2", label: "Heading 2", keywords: ["h2", "heading", "subtitle"], apply: vt("## ") },
  { id: "h3", label: "Heading 3", keywords: ["h3", "heading"], apply: vt("### ") },
  { id: "todo", label: "TODO", keywords: ["todo", "task", "checkbox", "checklist"], apply: vt("- [ ] ") },
  { id: "bullet", label: "Bullet list", keywords: ["bullet", "list", "ul", "unordered"], apply: vt("- ") },
  { id: "numbered", label: "Numbered list", keywords: ["numbered", "list", "ol", "ordered"], apply: vt("1. ") },
  { id: "quote", label: "Quote", keywords: ["quote", "blockquote", "cite"], apply: vt("> ") },
  { id: "code", label: "Code block", keywords: ["code", "fence", "snippet"], apply: (e, t) => Ft(e, t, "```\n\n```", 4) },
  {
    id: "table",
    label: "Table",
    keywords: ["table", "grid"],
    apply: (e, t) => Ft(e, t, `| Column | Column |
| --- | --- |
|  |  |
|  |  |`, 2)
  },
  { id: "divider", label: "Divider", keywords: ["divider", "rule", "hr", "line", "separator"], apply: xp },
  {
    id: "link",
    label: "Link to note",
    keywords: ["link", "note", "wikilink", "wiki"],
    apply: (e, t) => ({ ...Ft(e, t, "[["), openWikilinkSuggest: !0 })
  },
  {
    id: "date",
    label: "Today's date",
    keywords: ["date", "today", "now"],
    apply: (e, t, n = /* @__PURE__ */ new Date()) => Ft(e, t, _p(n))
  }
];
function Cp(e) {
  const t = e.trim().toLowerCase();
  if (!t) return [...Er];
  const n = (a) => {
    const r = [a.label.toLowerCase(), ...a.label.toLowerCase().split(/\s+/), ...a.keywords];
    return r.some((i) => i.startsWith(t)) ? 0 : r.some((i) => i.includes(t)) ? 1 : 2;
  };
  return Er.map((a, r) => ({ item: a, i: r, t: n(a) })).filter((a) => a.t < 2).sort((a, r) => a.t - r.t || a.i - r.i).map((a) => a.item);
}
function Np(e, t) {
  if (t < 1 || t > e.length) return null;
  const n = e.lastIndexOf(`
`, t - 1) + 1, a = new RegExp("^([ \\t]*)\\/(\\p{L}*)$", "u").exec(e.slice(n, t));
  return a ? { query: a[2], range: { start: n + a[1].length, end: t } } : null;
}
const Ep = 256;
function Rp(e, t) {
  if (t < 2 || t > e.length) return null;
  const n = e.lastIndexOf("[[", t - 2);
  if (n < 0) return null;
  const a = e.slice(n + 2, t);
  return a.length > Ep || /[\][\r\n]/.test(a) ? null : { query: a, range: { start: n, end: t } };
}
function Ap(e, t) {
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
function zs(e) {
  const t = e.replace(/\.md$/i, "");
  return t.slice(t.lastIndexOf("/") + 1);
}
function Sp(e, t, n = 20) {
  const a = t.toLowerCase(), r = [];
  return e.forEach((i, o) => {
    let s = -1;
    i.title.toLowerCase().startsWith(a) ? s = 0 : zs(i.path).toLowerCase().startsWith(a) ? s = 1 : i.path.toLowerCase().includes(a) && (s = 2), s >= 0 && r.push({ note: i, tier: s, i: o });
  }), r.sort((i, o) => i.tier - o.tier || i.i - o.i), r.slice(0, n).map((i) => i.note);
}
function Dp(e, t, n = 20) {
  const a = e instanceof Map ? [...e.entries()] : Object.entries(e), r = t.toLowerCase(), i = [];
  for (const [o, s] of a) {
    const c = o.toLowerCase(), d = c.startsWith(r) ? 0 : c.includes(r) ? 1 : -1;
    d >= 0 && i.push({ tag: o, count: s, tier: d });
  }
  return i.sort((o, s) => o.tier - s.tier || s.count - o.count || (o.tag < s.tag ? -1 : o.tag > s.tag ? 1 : 0)), i.slice(0, n).map((o) => o.tag);
}
const Tp = 256;
function Fp(e) {
  return !!e && e.trim() === e && !/[|[\]\r\n]/.test(e) && e.length <= Tp;
}
function Mp(e, t) {
  const n = e.path.replace(/\.md$/i, ""), a = n.includes("/") ? [n, e.path] : [e.path];
  for (const r of [e.title, zs(e.path), ...a])
    if (Fp(r) && t(r) === e.path) return r;
  return a[0];
}
function Ip(e, t) {
  const n = Rp(e, t);
  if (n) return { kind: "wikilink", ...n };
  const a = Np(e, t);
  if (a) return { kind: "insert", ...a };
  const r = Ap(e, t);
  return r ? { kind: "tag", ...r } : null;
}
function Op(e, t) {
  let n = 0;
  for (; n < e.length && n < t.length && e[n] === t[n]; ) n++;
  let a = 0;
  for (; a < e.length - n && a < t.length - n && e[e.length - 1 - a] === t[t.length - 1 - a]; ) a++;
  return { start: n, end: e.length - a, insert: t.slice(n, t.length - a) };
}
function Lp(e, t, n) {
  const a = e.startsWith("]]", t.end) ? t.end + 2 : t.end;
  return { start: t.start, end: a, insert: `[[${n}]]` };
}
function Bp(e, t) {
  return { start: e.start, end: e.end, insert: `#${t}` };
}
const $p = { wikilink: "Notes to link", tag: "Tags", insert: "Insert" };
function Rr({ notes: e, tagCounts: t, resolve: n, enabled: a }) {
  const i = `${dn()}-suggest`, o = X(null), [s, c] = A(null), [d, h] = A(0), u = X(null), f = X(!1), g = X(""), m = Le(() => {
    g.current = "", c(null);
  }, []), k = Le((N = o.current) => {
    if (!N || !a || f.current || N.readOnly) {
      c(null);
      return;
    }
    const x = N.selectionStart;
    if (x !== N.selectionEnd || N.ownerDocument.activeElement !== N) {
      c(null);
      return;
    }
    const R = Ip(N.value, x);
    if (!R) {
      u.current = null, c(null);
      return;
    }
    const $ = u.current;
    if ($ && $.kind === R.kind && $.start === R.range.start) {
      c(null);
      return;
    }
    u.current = null;
    const L = ec(N, R.range.start), T = `${R.kind}:${R.range.start}:${R.query}`;
    T !== g.current && h(0), g.current = T, c({ ...R, anchor: L });
  }, [a]), b = Pe(() => {
    if (!s) return { options: [] };
    if (s.kind === "wikilink") {
      const x = Sp(e, s.query);
      return { notes: x, options: x.map((R) => ({ key: R.path, label: R.title || R.path, detail: R.path })) };
    }
    if (s.kind === "tag") {
      const x = Dp(t, s.query);
      return { tags: x, options: x.map((R) => ({ key: R, label: `#${R}`, detail: String(t.get(R) ?? "") })) };
    }
    const N = Cp(s.query);
    return { inserts: N, options: N.map((x) => ({ key: x.id, label: x.label })) };
  }, [e, s, t]), v = !!s && b.options.length > 0, q = v ? Math.min(d, b.options.length - 1) : -1, y = Le((N) => {
    var $, L, T;
    const x = o.current;
    if (!x || !s) return;
    const R = x.value;
    if (c(null), s.kind === "wikilink") {
      const M = ($ = b.notes) == null ? void 0 : $[N];
      if (!M) return;
      const C = Mp(M, (I) => {
        var K;
        return ((K = n(I)) == null ? void 0 : K.path) ?? null;
      }), P = Lp(R, s.range, C);
      wn(x, P.start, P.end, P.insert);
    } else if (s.kind === "tag") {
      const M = (L = b.tags) == null ? void 0 : L[N];
      if (!M) return;
      const C = Bp(s.range, M);
      wn(x, C.start, C.end, C.insert), u.current = { kind: "tag", start: s.range.start };
    } else {
      const M = (T = b.inserts) == null ? void 0 : T[N];
      if (!M) return;
      const C = M.apply(R, s.range), P = Op(R, C.text);
      wn(x, P.start, P.end, P.insert, C.caret);
    }
    k(x);
  }, [b, n, s, k]), w = Le((N) => {
    if (N.nativeEvent.isComposing || !v) return !1;
    const x = b.options.length;
    return N.key === "ArrowDown" || N.key === "ArrowUp" ? (N.preventDefault(), h((q + (N.key === "ArrowDown" ? 1 : x - 1)) % x), !0) : (N.key === "Enter" || N.key === "Tab") && !N.shiftKey && !N.metaKey && !N.ctrlKey && !N.altKey ? (N.preventDefault(), y(q), !0) : N.key === "Escape" ? (N.preventDefault(), N.stopPropagation(), s && (u.current = { kind: s.kind, start: s.range.start }), c(null), !0) : !1;
  }, [q, b.options.length, v, y, s]), E = Le((N) => {
    o.current = N;
  }, []), z = Le((N) => k(N.currentTarget), [k]), D = Le((N) => `${i}-${N}`, [i]), _ = v && s ? {
    id: i,
    label: $p[s.kind],
    options: b.options,
    active: q,
    anchor: s.anchor,
    optionId: D,
    onPick: y,
    onHover: h
  } : null;
  return {
    ref: E,
    onKeyDown: w,
    popup: _,
    close: m,
    /** Spread on the textarea, after the caller's own handlers are composed with `onKeyDown`. */
    textareaProps: {
      "aria-autocomplete": "list",
      "aria-controls": v ? i : void 0,
      "aria-activedescendant": v ? D(q) : void 0,
      onSelect: z,
      onInput: (N) => {
        N.nativeEvent.isComposing || k(N.currentTarget);
      },
      onScroll: () => {
        s && k();
      },
      onCompositionStart: () => {
        f.current = !0, c(null);
      },
      onCompositionEnd: (N) => {
        f.current = !1, k(N.currentTarget);
      }
    }
  };
}
const Pp = 3e3, Ar = typeof navigator < "u" && /Mac|iPhone|iPad/.test(navigator.platform), Fn = [], Zn = 25, Up = 5e4;
function Sr(e, t) {
  const n = t.split("/").slice(0, -1), a = n.map((r, i) => `${n.slice(0, i + 1).join("/")}/`);
  return [...e.filter((r) => !a.includes(r)), ...a].slice(-50);
}
function jp(e, t, n) {
  const a = Qn(), [r, i] = A(null), [o, s] = A(null), [c, d] = A(null), [h, u] = A(0);
  se(() => {
    if (!t || !a) return;
    let g = !1, m, k, b;
    const v = async () => {
      try {
        const q = await De(un(e));
        if (g) return;
        const y = q.workspaces.filter((z) => z.workspace.companion), w = JSON.stringify(y);
        b !== w && (i(y), b = w);
        const E = y.find((z) => z.workspace.id === n);
        if (!q.available) throw new Error(q.error ?? "The Markdown index is unavailable.");
        if (E) {
          const z = `${E.workspace.id}:${E.index.indexedAt ?? ""}`;
          if (z !== k) {
            const D = await De(to(e, E.workspace.id));
            if (g) return;
            s({ workspaceId: E.workspace.id, notes: D.notes }), k = z;
          }
        } else
          s(null);
        d(null);
      } catch (q) {
        g || d(Ae(q));
      } finally {
        g || (m = setTimeout(v, Pp));
      }
    };
    return v(), () => {
      g = !0, clearTimeout(m);
    };
  }, [t, e, h, a, n]);
  const f = r == null ? void 0 : r.find((g) => g.workspace.id === n);
  return {
    current: f,
    failure: c,
    workspaces: r,
    notes: f && (o == null ? void 0 : o.workspaceId) === f.workspace.id ? o.notes : null,
    refresh: () => u((g) => g + 1),
    visible: a
  };
}
function Wp({ api: e, active: t, workspaceId: n, request: a, preferences: r, onPreferencesChange: i, onSettings: o, onAskChat: s, onUnsavedChange: c }) {
  var oe;
  const [d, h] = A(null), [u, f] = A(""), [g, m] = A(null), [k, b] = A(null), [v, q] = A(!1), [y, w] = A(""), [E, z] = A(null), [D, _] = A(!1), N = X(!1), { workspaces: x, current: R, notes: $, failure: L, refresh: T, visible: M } = jp(e, t, n), { edits: C, edit: P, loaded: I, save: K } = wp(e, T), V = [...C].filter(([, B]) => B.draft || B.saving).map(([B]) => B).join(`
`);
  se(() => c(new Set(V ? V.split(`
`) : [])), [c, V]);
  const Y = X(null), te = X(null), de = X(null), pe = X(null), me = X(r.noteFolders), H = X(n), ze = X("standard"), le = r.noteFolders[String(n)] ?? Nt, { limit: O } = le, ae = Pe(() => new Set(le.pinned), [le.pinned]), Ee = Pe(() => new Set(le.expanded), [le.expanded]), Ke = Ns(u.trim().toLowerCase()), ue = Pe(() => Hl($ ?? Fn, Ke, g), [$, Ke, g]), fe = Pe(() => Jl($ ?? Fn), [$]), ve = Pe(() => Kl(fe), [fe]), Be = !!Ke || !!g, Ue = Pe(() => ue.filter((B) => ae.has(B.path)), [ue, ae]), re = Pe(() => ue.filter((B) => !ae.has(B.path)), [ue, ae]), We = Pe(() => Bl(re.slice(0, O)), [re, O]), be = (oe = R == null ? void 0 : R.index.writeBlocked) == null ? void 0 : oe.message;
  It(() => {
    me.current = r.noteFolders, H.current = n, r.noteWidth !== "full" && (ze.current = r.noteWidth);
  }, [r.noteFolders, r.noteWidth, n]);
  const he = Le((B, Q) => {
    const ge = me.current[B] ?? Nt, Te = Q(ge);
    me.current = { ...me.current, [B]: Te }, i({ noteFolders: { [B]: Te } });
  }, [i]), Me = Le((B, Q = !1) => {
    h(Q ? tn(B) : null), he(B.workspaceId, (ge) => ({
      ...ge,
      lastNote: B.path,
      expanded: Sr(ge.expanded, B.path)
    }));
  }, [he]);
  if (se(() => {
    f(""), m(null), q(!1), w(""), z(null), h(null);
  }, [n]), se(() => {
    !t || !a || a.workspaceId !== n || a === pe.current || (pe.current = a, Me(a), f(""), q(!1));
  }, [t, a, Me, n]), se(() => {
    var B;
    v && ((B = te.current) == null || B.focus());
  }, [v]), se(() => {
    if (!t || !R) return;
    const B = (Q) => {
      var Te, je, $e, Qe;
      if (Q.defaultPrevented || Q.isComposing || Q.altKey) return;
      const ge = Q.target instanceof Element ? Q.target : null;
      if (!(ge && ge !== document.body && !((je = (Te = Y.current) == null ? void 0 : Te.closest(".qz-app")) != null && je.contains(ge)))) {
        if (Q.key === "/" && !Q.metaKey && !Q.ctrlKey) {
          if (ge != null && ge.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
          Q.preventDefault(), ($e = de.current) == null || $e.focus();
        }
        !Q.shiftKey && Q.key.toLowerCase() === "n" && (Q.metaKey || Q.ctrlKey) && !D && !be && (Q.preventDefault(), q(!0), z(null), (Qe = te.current) == null || Qe.focus());
      }
    };
    return document.addEventListener("keydown", B), () => document.removeEventListener("keydown", B);
  }, [t, D, R, be]), !x) return L ? /* @__PURE__ */ l(Ne, { failure: L }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
  if (!R) return /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(Ne, { failure: L }),
    /* @__PURE__ */ p("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
      /* @__PURE__ */ l("h2", { children: "Connect a notes folder" }),
      /* @__PURE__ */ l("p", { children: "Add a folder of Markdown files in Settings to browse and edit your notes." }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: o, children: "Open Settings" })
    ] })
  ] });
  const qe = R.workspace.id, ke = le.lastNote ? { workspaceId: qe, path: le.lastNote } : null, Fe = ke ? tn(ke) : "", U = (B) => Me({ workspaceId: qe, path: B }), Z = r.folderAppearance[qe], ie = Z && ht(Z.color), S = Vn(R.index), ee = (B) => he(qe, (Q) => ({
    ...Q,
    expanded: Q.expanded.includes(B) ? Q.expanded.filter((ge) => ge !== B) : Sr(Q.expanded, B)
  })), j = (B) => he(qe, (Q) => ({
    ...Q,
    pinned: Q.pinned.includes(B) ? Q.pinned.filter((ge) => ge !== B) : [...Q.pinned, B].slice(0, Zn)
  })), ye = () => he(qe, (B) => ({
    ...B,
    limit: Math.min(Up, B.limit + Nt.limit)
  })), F = (B, Q, ge) => {
    const Te = { workspaceId: qe, path: Q.path };
    b({ key: tn(Te), message: Vl(Q, ge) }), he(qe, (je) => ({ ...je, pinned: je.pinned.map(($e) => $e === B ? Q.path : $e) })), Me(Te), T();
  }, G = async () => {
    const B = y.trim();
    if (!(!B || N.current || be)) {
      N.current = !0, _(!0), z(null);
      try {
        const Q = await De(ao(e, qe, B));
        H.current === qe && (w(""), q(!1), (me.current[qe] ?? Nt).lastNote === le.lastNote && Me({ workspaceId: qe, path: Q.path }, !0)), T();
      } catch (Q) {
        H.current === qe && z(Ae(Q));
      } finally {
        N.current = !1, _(!1);
      }
    }
  };
  return /* @__PURE__ */ p("section", { ref: Y, className: "qz-stack qz-notes-view", "aria-label": "Notes", children: [
    /* @__PURE__ */ p("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Notes" }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(ti, { workspace: R.workspace, variant: "quiet", onAsk: () => s(R.workspace, (ke == null ? void 0 : ke.path) ?? null) }),
        /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": v,
            "aria-keyshortcuts": "Meta+N Control+N",
            title: "New note (Cmd/Ctrl+N)",
            onClick: () => {
              q((B) => !B), z(null);
            },
            disabled: D || !!be,
            children: [
              /* @__PURE__ */ l(ne, { name: "plus" }),
              "New note"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ l(Ne, { failure: L }),
    S && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: S }),
    v && /* @__PURE__ */ p("form", { className: "qz-note-create qz-panel-surface", onSubmit: (B) => {
      B.preventDefault(), G();
    }, children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "Note path",
        /* @__PURE__ */ l(
          "input",
          {
            ref: te,
            className: "qz-input",
            value: y,
            placeholder: "projects/launch.md",
            disabled: D,
            onChange: (B) => w(B.target.value),
            required: !0
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !y.trim() || D || !!be, children: "Create note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: D, onClick: () => q(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l(Ne, { failure: E })
    ] }),
    /* @__PURE__ */ p("div", { className: "qz-notes-layout", "data-note-open": ke ? "" : void 0, children: [
      ke && /* @__PURE__ */ p(
        "button",
        {
          type: "button",
          className: "qz-button qz-notes-back",
          "data-variant": "quiet",
          onClick: () => he(qe, (B) => ({ ...B, lastNote: null })),
          children: [
            /* @__PURE__ */ l(ne, { name: "back" }),
            "All notes"
          ]
        }
      ),
      /* @__PURE__ */ p("aside", { className: "qz-note-browser qz-panel-surface", "aria-label": "Notes browser", children: [
        /* @__PURE__ */ p("h3", { className: "qz-note-browser-heading", children: [
          ie && /* @__PURE__ */ l("span", { className: "qz-folder-dot", "aria-hidden": "true", style: { backgroundColor: ie } }),
          /* @__PURE__ */ l("span", { className: "qz-note-browser-icon", "aria-hidden": "true", style: { color: ie }, children: (Z == null ? void 0 : Z.emoji) || /* @__PURE__ */ l(ne, { name: "folder" }) }),
          R.workspace.name
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Search notes",
          /* @__PURE__ */ l(
            "input",
            {
              ref: de,
              type: "search",
              className: "qz-input",
              value: u,
              placeholder: "Title or path (press / to focus)",
              "aria-keyshortcuts": "/",
              onChange: (B) => f(B.target.value)
            }
          )
        ] }),
        (ve.length > 0 || g) && /* @__PURE__ */ p("div", { className: "qz-note-tag-filter", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Filter by tag",
            /* @__PURE__ */ p("select", { className: "qz-input", value: g ?? "", onChange: (B) => m(B.target.value || null), children: [
              /* @__PURE__ */ l("option", { value: "", children: "All tags" }),
              g && !fe.has(g) && /* @__PURE__ */ p("option", { value: g, children: [
                "#",
                g,
                " (0)"
              ] }),
              ve.map((B) => /* @__PURE__ */ p("option", { value: B, children: [
                "#",
                B,
                " (",
                fe.get(B),
                ")"
              ] }, B))
            ] })
          ] }),
          g && /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button qz-icon-button",
              "data-variant": "quiet",
              "aria-label": `Clear tag filter #${g}`,
              title: "Clear tag filter",
              onClick: () => m(null),
              children: /* @__PURE__ */ l(ne, { name: "close" })
            }
          )
        ] }),
        $ === null && !L && /* @__PURE__ */ l("p", { role: "status", className: "qz-muted qz-loading", children: "Loading notes…" }),
        $ !== null && ue.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: Be ? "No notes match your search." : R.index.state === "scanning" ? "Indexing notes…" : "No notes in this folder yet." }),
        Ue.length > 0 && /* @__PURE__ */ p("section", { className: "qz-note-pins", "aria-labelledby": "qz-pinned-notes", children: [
          /* @__PURE__ */ l("h4", { id: "qz-pinned-notes", children: "Pinned notes" }),
          /* @__PURE__ */ l("ul", { className: "qz-note-tree", children: Ue.map((B) => /* @__PURE__ */ l(ks, { note: B, icon: "pin", selected: ke == null ? void 0 : ke.path, onOpen: U }, B.path)) })
        ] }),
        re.length > 0 && /* @__PURE__ */ l(
          qs,
          {
            branch: We,
            prefix: "",
            selected: ke == null ? void 0 : ke.path,
            searching: Be,
            expanded: Ee,
            onOpen: U,
            onToggle: ee
          },
          Be ? "search" : "browse"
        ),
        re.length > O && /* @__PURE__ */ p(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            onClick: ye,
            children: [
              "Show more notes (",
              Math.min(O, re.length),
              " of ",
              re.length,
              " shown)"
            ]
          }
        )
      ] }),
      ke ? /* @__PURE__ */ l(
        Kp,
        {
          api: e,
          active: t,
          location: ke,
          edits: C.get(Fe),
          onDraft: (B, Q) => P(Fe, B, Q),
          onLoaded: (B) => I(Fe, B),
          onSave: () => {
            be || K(ke);
          },
          writeBlocked: !!be,
          notes: $ ?? Fn,
          tagCounts: fe,
          columns: R.workspace.columns,
          onOpen: U,
          onTag: (B) => m(B),
          onWritten: T,
          initialNotice: (k == null ? void 0 : k.key) === Fe ? k.message : void 0,
          onMoved: (B, Q) => F(ke.path, B, Q),
          onDeleted: () => {
            h(null), b(null), he(qe, (B) => ({ ...B, lastNote: null, pinned: B.pinned.filter((Q) => Q !== ke.path) })), T();
          },
          loadBacklinks: t && M,
          indexRevision: R.index.indexedAt,
          view: d === Fe ? "raw" : r.noteView,
          focusEditor: d === Fe,
          width: r.noteWidth,
          pinned: ae.has(ke.path),
          pinLimitReached: le.pinned.length >= Zn,
          onPin: () => j(ke.path),
          onViewChange: (B) => {
            h(null), i({ noteView: B });
          },
          onWidthChange: () => i({ noteWidth: r.noteWidth === "full" ? ze.current : "full" })
        },
        Fe
      ) : /* @__PURE__ */ p("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "note" }) }),
        /* @__PURE__ */ l("h3", { children: "Open a note" }),
        /* @__PURE__ */ l("p", { children: "Choose one from the folder tree or create a new note." })
      ] })
    ] })
  ] });
}
function ks({ note: e, icon: t = "note", selected: n, onOpen: a }) {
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
function qs({ branch: e, prefix: t, selected: n, searching: a, expanded: r, onOpen: i, onToggle: o }) {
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
          qs,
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
    e.notes.map((s) => /* @__PURE__ */ l(ks, { note: s, selected: n, onOpen: i }, s.path))
  ] });
}
function Hp(e) {
  for (let t = e.parentElement; t; t = t.parentElement) {
    const { overflowY: n } = getComputedStyle(t);
    if ((n === "auto" || n === "scroll") && t.scrollHeight > t.clientHeight) return t;
  }
  return null;
}
function Jp(e) {
  if (!e) return 0;
  const t = Hp(e), n = t ? t.getBoundingClientRect().top : 0;
  if (e.getBoundingClientRect().top >= n) return 0;
  for (const a of e.querySelectorAll("[data-block-start]"))
    if (a.getBoundingClientRect().bottom > n + 1) return Number(a.dataset.blockStart) || 0;
  return 0;
}
function Kp({ api: e, active: t, location: n, edits: a, onDraft: r, onLoaded: i, onSave: o, writeBlocked: s, notes: c, tagCounts: d, columns: h, onOpen: u, onTag: f, onMoved: g, onDeleted: m, onWritten: k, initialNotice: b, loadBacklinks: v, indexRevision: q, view: y, focusEditor: w, width: E, pinned: z, pinLimitReached: D, onPin: _, onViewChange: N, onWidthChange: x }) {
  const { workspaceId: R, path: $ } = n, { draft: L, saved: T, saving: M } = a ?? {}, [C, P] = A(null), I = y === "rendered", [K, V] = A(b ?? ""), [Y, te] = A(null), [de, pe] = A(!1), [me, H] = A(!1), [ze, le] = A(!1), [O, ae] = A(null), [Ee, Ke] = A(null), [ue, fe] = A(null), [ve, Be] = A(!1), [Ue, re] = A(!1), [We, be] = A(null), [he, Me] = A(!1), qe = X(!1), ke = X(null), Fe = X(null), U = X(null), Z = X(null), ie = X(null), S = X(null), ee = !!L, j = L ?? T ?? C, ye = j == null ? void 0 : j.text, F = de || me || s || (j == null ? void 0 : j.lineEnding) === "mixed", G = s ? "Quartizo can’t write to this folder right now." : (j == null ? void 0 : j.lineEnding) === "mixed" ? "This note has mixed line endings and opens read-only." : de || me ? "Loading the note…" : null, oe = ue && ye !== void 0 ? jl(ue, ye) : "", B = (ue == null ? void 0 : ue.original) ?? ye, Q = !F && !ue, ge = Pe(() => ep(c), [c]), Te = Pe(
    () => I && B !== void 0 ? rp(B, ge, { editable: !F }) : [],
    [I, B, ge, F]
  ), je = Rr({ notes: c, tagCounts: d, resolve: ge, enabled: !F }), $e = Rr({ notes: c, tagCounts: d, resolve: ge, enabled: !F }), Qe = `qz-note-column qz-note-column-${E}`, Ie = `Up to ${Zn} notes can be pinned per folder. Unpin one first.`;
  It(() => {
    var we;
    const W = ie.current;
    if (!W) return;
    ie.current = null;
    const ce = ((we = U.current) == null ? void 0 : we.querySelector(W)) ?? U.current;
    ce == null || ce.focus({ preventScroll: !0 });
  }, [Te]), It(() => {
    var ce, we;
    const W = S.current;
    if (!(!W || !j)) {
      if (W.target === "raw" && !I && Z.current)
        S.current = null, nc(Z.current, W.line);
      else if (W.target === "rendered" && I && U.current && Te.length) {
        S.current = null;
        const Xe = Te[Zl(Te, W.line)];
        (Xe == null ? void 0 : Xe.start) !== void 0 && ((we = (ce = U.current.querySelector(`[data-block-start="${Xe.start}"]`)) == null ? void 0 : ce.scrollIntoView) == null || we.call(ce, { block: "start" }));
      }
    }
  }, [Te, j, I]), se(() => {
    const W = t && !qe.current;
    if (qe.current = t, !t || ee || M) return;
    if (T && !W && C) {
      P(T), i(T);
      return;
    }
    let ce = !1;
    return pe(!0), te(null), De(Bn(e, R, $)).then((we) => {
      ce || (P(jn(we)), i(T), (j == null ? void 0 : j.source.hash) !== we.hash && fe(null));
    }).catch((we) => {
      ce || te(Ae(we));
    }).finally(() => {
      ce || pe(!1);
    }), () => {
      ce = !0, pe(!1);
    };
  }, [t, e, ee, $, M, R]), se(() => {
    if (!v || q == null) return;
    let W = !1;
    return De(no(e, R, $)).then((ce) => {
      W || (ae(ce), Ke(null));
    }).catch((ce) => {
      W || (ae(null), Ke(Ae(ce)));
    }), () => {
      W = !0;
    };
  }, [e, q, v, $, R]);
  const Re = async (W = !1, ce = "Note reloaded.") => {
    if (!(de || M || me)) {
      if (L && !W) {
        le(!0);
        return;
      }
      le(!1), H(!0), te(null), V("");
      try {
        P(jn(await De(Bn(e, R, $)))), r(null, L ?? null), i(T), fe(null), Me(!1), V(ce);
      } catch (we) {
        te(Ae(we));
      } finally {
        H(!1);
      }
    }
  }, He = (W) => {
    !j || F || W === j.text || (V(""), r({ ...j, text: W }));
  }, da = (W, ce) => {
    if (F || ue || !j) return;
    const we = Ul(j.text, W, ce);
    we && fe(we);
  }, xt = (W, ce = !0) => {
    ue && (W ? He(ue.original) : F || o(), ce && (ie.current = `[data-edit-start="${ue.start}"]`), fe(null));
  }, ua = (W) => {
    if (W !== y) {
      const ce = I ? Jp(U.current) : Z.current ? tc(Z.current) : 0;
      S.current = ce > 0 ? { line: ce, target: W } : null;
    }
    ue ? xt(!1, !1) : F || o(), W === "rendered" && be(null), N(W);
  }, ha = () => {
    if (!j) return;
    const W = Z.current, ce = W && !I ? W.value.slice(W.selectionStart, W.selectionEnd) : "";
    I && ua("raw"), be((we) => ({ token: ((we == null ? void 0 : we.token) ?? 0) + 1, initial: we ? we.initial : ce.includes(`
`) ? "" : ce }));
  }, ys = (W) => {
    k(), W ? (Be(!1), be(null), m()) : Re(!0, "Version restored.");
  }, bn = L ? "Save or discard your changes first" : G;
  return /* @__PURE__ */ p("section", { className: "qz-note-editor qz-panel-surface", "aria-label": "Note editor", onKeyDown: (W) => {
    if (!(W.defaultPrevented || W.nativeEvent.isComposing || W.altKey || W.shiftKey) && (W.metaKey || W.ctrlKey) && W.key.toLowerCase() === "f") {
      if (W.target instanceof Element && W.target.closest("dialog,[role=dialog],[role=alertdialog],.qz-note-history")) return;
      W.preventDefault(), ha();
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
            "aria-pressed": z,
            "aria-disabled": !z && D ? !0 : void 0,
            "aria-describedby": !z && D ? "qz-pin-limit" : void 0,
            title: z ? "Unpin note" : D ? Ie : "Pin note",
            onClick: () => {
              (z || !D) && _();
            },
            children: /* @__PURE__ */ l(ne, { name: "pin" })
          }
        ),
        !z && D && /* @__PURE__ */ l("span", { id: "qz-pin-limit", className: "qz-muted qz-note-message", role: "status", children: Ie })
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", role: "group", "aria-label": "Reading options", children: [
        /* @__PURE__ */ l(
          Es,
          {
            segments: [{ key: "rendered", label: "Rendered" }, { key: "raw", label: "Raw" }],
            value: y,
            onChange: (W) => ua(W),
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
            "aria-pressed": E === "full",
            title: E === "full" ? "Full width is on. Click to return to reading width" : "Use the full width of the page",
            onClick: x,
            children: "Full width"
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-actions", role: "group", "aria-label": "Note actions", children: [
        /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message qz-note-save-status", role: "status", children: M ? "Saving note…" : L ? "Unsaved changes" : K || (a != null && a.didSave ? "Note saved." : "") }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": "Find in note",
            "aria-keyshortcuts": "Meta+F Control+F",
            title: `Find in note (${Ar ? "⌘" : "Ctrl"}+F)`,
            disabled: !j,
            onClick: ha,
            children: /* @__PURE__ */ l(ne, { name: "search" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            ref: Fe,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": ve,
            disabled: !j,
            onClick: () => Be((W) => !W),
            children: "History"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-disabled": bn ? !0 : void 0,
            title: bn ?? "Rename or move this note",
            disabled: !j,
            onClick: () => {
              bn || re(!0);
            },
            children: "Rename or move…"
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            ref: ke,
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": "Reload from disk",
            title: "Reload from disk",
            disabled: de || M || me,
            onMouseDown: (W) => W.preventDefault(),
            onClick: () => void Re(),
            children: /* @__PURE__ */ l(ne, { name: "refresh" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: !L || L.conflict || F,
            onClick: () => {
              ue ? xt(!1) : o();
            },
            children: "Save note"
          }
        )
      ] })
    ] }),
    ze && L && /* @__PURE__ */ p(ot, { label: "Replace unsaved draft", onCancel: () => le(!1), children: [
      /* @__PURE__ */ l("p", { children: "Replace your unsaved draft with the version on disk?" }),
      /* @__PURE__ */ p("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void Re(!0), children: "Replace draft" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => le(!1), children: "Keep draft" })
      ] })
    ] }),
    Ue && j && /* @__PURE__ */ l(
      op,
      {
        api: e,
        workspaceId: R,
        path: $,
        hash: j.source.hash,
        onClose: () => re(!1),
        onMoved: (W, ce) => {
          re(!1), g(W, ce);
        }
      }
    ),
    /* @__PURE__ */ l(Ne, { failure: Y ?? (a == null ? void 0 : a.failure) ?? null }),
    de && !j && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading note…" }),
    (L == null ? void 0 : L.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Your draft is still here. Copy or review your changes before reloading from disk." }),
    he && !(L != null && L.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Reload from disk, then try again." }),
    (j == null ? void 0 : j.lineEnding) === "mixed" && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: "This note has mixed line endings and opens read-only to preserve them." }),
    /* @__PURE__ */ p("div", { className: "qz-note-split", "data-side": ve && j ? "" : void 0, children: [
      /* @__PURE__ */ p("div", { className: "qz-note-main", children: [
        j && I && /* @__PURE__ */ l("div", { className: Qe, children: /* @__PURE__ */ l(
          mp,
          {
            api: e,
            workspaceId: R,
            path: $,
            hash: j.source.hash,
            locked: ee || !!ue,
            writeProblem: G,
            columns: h,
            onConflict: () => Me(!0),
            onWritten: () => {
              k(), Re(!0, "Properties saved.");
            }
          }
        ) }),
        j && (I ? /* @__PURE__ */ p(
          "div",
          {
            ref: U,
            className: `qz-notes-rendered qz-note-headings ${Qe}`,
            "aria-label": "Markdown preview",
            tabIndex: -1,
            onClick: (W) => {
              if (!(W.target instanceof Element)) return;
              const ce = W.target.closest("button.qz-tag[data-tag]");
              if (ce != null && ce.dataset.tag) {
                f(ce.dataset.tag);
                return;
              }
              const we = W.target.closest("button.qz-wikilink[data-note-path]"), Xe = we == null ? void 0 : we.dataset.notePath;
              Xe && c.some((xe) => xe.path === Xe) && u(Xe);
              const mt = W.target.closest("input.qz-note-task-checkbox[data-note-task-line]");
              if (mt && !F) {
                let xe = Number(mt.dataset.noteTaskLine);
                ue && xe >= ue.end && (xe += oe.split(`
`).length - (ue.end - ue.start));
                const et = $l(j.text, xe, mt.checked);
                et !== j.text && (ie.current = `input[data-note-task-line="${xe}"]`, fe(null), He(et), o());
              }
            },
            children: [
              !Te.length && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No content yet." }),
              Te.map(({ html: W, start: ce, end: we }, Xe) => {
                if (ue && ce === ue.start)
                  return /* @__PURE__ */ p("div", { className: "qz-note-block-editor", "data-block-start": ce, onBlur: (xe) => {
                    const et = xe.relatedTarget;
                    et === ke.current || Ca(et) || et instanceof Node && xe.currentTarget.contains(et) || ($e.close(), xt(!1, !1));
                  }, children: [
                    /* @__PURE__ */ l(
                      "textarea",
                      {
                        ref: $e.ref,
                        "aria-label": "Block Markdown",
                        className: "qz-input qz-note-block-text",
                        autoFocus: !0,
                        spellCheck: !1,
                        rows: Math.max(2, (we ?? ce + 1) - ce),
                        readOnly: F,
                        value: oe,
                        ...$e.textareaProps,
                        onChange: (xe) => He(Wl(ue, xe.target.value)),
                        onKeyDown: (xe) => {
                          $e.onKeyDown(xe) || xe.nativeEvent.isComposing || (xe.key === "Escape" || xe.key === "Enter" && (xe.metaKey || xe.ctrlKey)) && (xe.preventDefault(), xe.stopPropagation(), xt(xe.key === "Escape"));
                        }
                      }
                    ),
                    $e.popup && /* @__PURE__ */ l(Cr, { ...$e.popup }),
                    /* @__PURE__ */ p("div", { className: "qz-actions", children: [
                      /* @__PURE__ */ p("span", { className: "qz-muted qz-note-message qz-block-hint", children: [
                        "Esc cancels · ",
                        Ar ? "⌘" : "Ctrl",
                        "+Enter saves"
                      ] }),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          onMouseDown: (xe) => xe.preventDefault(),
                          onClick: () => xt(!1),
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
                          onClick: () => xt(!0),
                          children: "Cancel"
                        }
                      )
                    ] })
                  ] }, Xe);
                const mt = Q && ce !== void 0 && we !== void 0;
                return /* @__PURE__ */ p("div", { className: "qz-note-block", "data-block-start": ce, children: [
                  /* @__PURE__ */ l(
                    "div",
                    {
                      className: mt ? "qz-note-block-content" : void 0,
                      onClick: mt ? (xe) => {
                        var et;
                        xe.target instanceof Element && !xe.target.closest("a, button, input, summary") && !((et = window.getSelection()) != null && et.toString()) && da(ce, we);
                      } : void 0,
                      dangerouslySetInnerHTML: { __html: W }
                    }
                  ),
                  mt && /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button qz-note-edit-block",
                      "data-edit-start": ce,
                      "aria-label": `Edit block at line ${ce + 1}`,
                      title: "Edit block",
                      onClick: () => da(ce, we),
                      children: /* @__PURE__ */ l(ne, { name: "edit" })
                    }
                  )
                ] }, Xe);
              })
            ]
          }
        ) : /* @__PURE__ */ p(Se, { children: [
          We && /* @__PURE__ */ l("div", { className: Qe, children: /* @__PURE__ */ l(
            rc,
            {
              text: j.text,
              textarea: Z,
              canReplace: !F,
              initialQuery: We.initial,
              focusToken: We.token,
              onReplace: He,
              onClose: () => be(null)
            }
          ) }),
          /* @__PURE__ */ p("label", { className: `qz-field qz-note-source ${Qe}`, children: [
            "Note Markdown",
            /* @__PURE__ */ l(
              "textarea",
              {
                ref: (W) => {
                  Z.current = W, je.ref(W);
                },
                autoFocus: w,
                className: "qz-input qz-note-text",
                spellCheck: !1,
                value: j.text,
                readOnly: F,
                ...je.textareaProps,
                onChange: (W) => He(W.target.value),
                onKeyDown: (W) => {
                  je.onKeyDown(W);
                },
                onBlur: (W) => {
                  je.close(), !F && W.relatedTarget !== ke.current && !Ca(W.relatedTarget) && !(W.relatedTarget instanceof Element && W.relatedTarget.closest(".qz-find-bar")) && o();
                }
              }
            )
          ] }),
          je.popup && /* @__PURE__ */ l(Cr, { ...je.popup })
        ] })),
        j && (Ee || !!(O != null && O.notes.length)) && /* @__PURE__ */ p("section", { className: "qz-note-backlinks", "aria-label": "Backlinks", children: [
          /* @__PURE__ */ l("h3", { children: "Backlinks" }),
          /* @__PURE__ */ l(Ne, { failure: Ee }),
          O && /* @__PURE__ */ l("ul", { children: O.notes.map((W) => /* @__PURE__ */ l("li", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-wikilink", title: W.path, onClick: () => u(W.path), children: W.title }) }, W.path)) }),
          (O == null ? void 0 : O.truncated) && /* @__PURE__ */ p("p", { className: "qz-muted", children: [
            "Only the first ",
            O.notes.length,
            " backlinks are shown."
          ] })
        ] })
      ] }),
      ve && j && /* @__PURE__ */ l(
        lc,
        {
          api: e,
          workspaceId: R,
          path: $,
          currentContent: pi(j),
          currentHash: j.source.hash,
          hasDraft: ee,
          writeProblem: G,
          onRestored: ys,
          onConflict: () => Me(!0),
          onClose: () => {
            var W;
            Be(!1), (W = Fe.current) == null || W.focus();
          }
        }
      )
    ] })
  ] });
}
function Zp(e, t) {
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
function Gp(e) {
  const t = !e.companion;
  return {
    checked: e.keepHistory !== !1,
    disabled: t,
    reason: t ? "Note history only applies to folders included in Tasks, Notes, and TODOs." : null
  };
}
const Xp = [
  ["Indigo", "#6757c7"],
  ["Blue", "#19589f"],
  ["Teal", "#147864"],
  ["Rose", "#ad3563"]
];
function Yp(e, t) {
  const n = document.createElement("canvas");
  n.width = n.height = 1;
  const a = n.getContext("2d", { willReadFrequently: !0 });
  if (!a) return null;
  a.fillStyle = t, a.fillRect(0, 0, 1, 1);
  const [r, i, o] = a.getImageData(0, 0, 1, 1).data;
  a.fillStyle = e, a.fillRect(0, 0, 1, 1);
  const [s, c, d] = a.getImageData(0, 0, 1, 1).data, h = Pn(r, i, o), u = Pn(s, c, d);
  return (Math.max(h, u) + 0.05) / (Math.min(h, u) + 0.05);
}
function Jt({ label: e, value: t, onChange: n, disabled: a, allowAccent: r = !0, checkContrast: i = !1 }) {
  const o = dn(), s = t !== "theme" && t !== "accent", [c, d] = A(s ? t : ""), [h, u] = A(null), f = X(null);
  se(() => d(s ? t : ""), [t, s]), se(() => {
    const k = f.current;
    if (!k || t === "theme" || a) return;
    const b = () => {
      const y = getComputedStyle(k);
      u(Yp(y.color, y.backgroundColor));
    };
    b();
    const v = new MutationObserver(b);
    for (let y = k.parentElement; y; y = y.parentElement)
      v.observe(y, { attributes: !0, attributeFilter: ["class", "style", "data-theme", "data-color-scheme"] });
    const q = matchMedia("(prefers-color-scheme: dark)");
    return q.addEventListener("change", b), () => {
      v.disconnect(), q.removeEventListener("change", b);
    };
  }, [a, t]);
  const g = s && !/^#?[0-9a-f]{6}$/i.test(c), m = i && t !== "theme" && !a && h !== null && h < 4.5;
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
            "aria-describedby": m ? `${o}-contrast` : void 0,
            onChange: (k) => n(k.currentTarget.value === "custom" ? qn : ft(k.currentTarget.value)),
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
    s && /* @__PURE__ */ p(Se, { children: [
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
              placeholder: qn,
              maxLength: 7,
              spellCheck: !1,
              "aria-invalid": g || void 0,
              "aria-describedby": g ? `${o}-format` : void 0,
              onChange: (k) => {
                const b = k.currentTarget.value;
                d(b);
                const v = b.match(/^#?([0-9a-f]{6})$/i);
                v && n(ft(`#${v[1].toLowerCase()}`));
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
            onChange: (k) => n(ft(k.currentTarget.value))
          }
        )
      ] }),
      g && /* @__PURE__ */ p("p", { id: `${o}-format`, className: "qz-muted", children: [
        "Use six hexadecimal digits, for example ",
        qn,
        "."
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-color-swatches", role: "group", "aria-label": `${e} swatches`, children: Xp.map(([k, b]) => /* @__PURE__ */ l(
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
    i && /* @__PURE__ */ l("span", { hidden: !0, ref: f, style: { color: ht(t), backgroundColor: "var(--qz-canvas)" } }),
    m && /* @__PURE__ */ p("p", { id: `${o}-contrast`, className: "qz-notice", role: "status", children: [
      "Low contrast on the current background (",
      h.toFixed(2),
      ":1). Aim for at least 4.5:1."
    ] })
  ] });
}
function mn() {
  const [e, t] = A(!1), [n, a] = A(null);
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
const Dr = {
  defaults: "Defaults",
  appearance: "Appearance",
  notes: "Notes",
  board: "Board",
  folders: "Folders",
  agents: "Bots & agents"
}, Vp = {
  loading: "Loading preferences…",
  saving: "Saving…",
  saved: "Saved",
  local: "Saved in this browser. Waiting to sync.",
  unavailable: "Preferences couldn’t be saved."
}, Qp = { chat: "Chat", tasks: "Tasks", todos: "TODOs", notes: "Notes", settings: "Settings" };
function ef({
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
  var D;
  const [d, h] = A(null), [u, f] = A(null), [g, m] = A(null), [k, b] = A(/* @__PURE__ */ new Set()), [v, q] = A(0), y = r ?? (d === null ? u ? "folders" : null : d.length ? "defaults" : "folders"), w = (d == null ? void 0 : d.filter((_) => _.companion)) ?? [], E = w.find((_) => _.id === o), z = () => {
    q((_) => _ + 1), c();
  };
  return se(() => {
    let _ = !1;
    return Promise.all([Wr(e), un(e)]).then(([N, x]) => {
      _ || (h(N), m(x.writeBlocked ?? null), b(/* @__PURE__ */ new Set([
        ...N.filter((R) => R.missing).map((R) => R.id),
        ...x.workspaces.filter(({ index: R }) => {
          var $;
          return typeof R.error == "object" && (($ = R.error) == null ? void 0 : $.code) === "root_missing";
        }).map(({ workspace: R }) => R.id)
      ])), f(null));
    }).catch((N) => !_ && f(Ae(N))), () => {
      _ = !0;
    };
  }, [e, v]), /* @__PURE__ */ p("div", { className: "qz-settings", children: [
    /* @__PURE__ */ p("header", { className: "qz-settings-header", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Settings" }),
      /* @__PURE__ */ l("span", { className: "qz-muted qz-settings-saved", role: "status", children: Vp[a] })
    ] }),
    /* @__PURE__ */ l("nav", { "aria-label": "Settings sections", className: "qz-settings-nav", children: Object.keys(Dr).map((_) => /* @__PURE__ */ l(
      "button",
      {
        type: "button",
        className: "qz-button",
        "aria-current": y === _ ? "true" : void 0,
        onClick: () => i(_),
        children: Dr[_]
      },
      _
    )) }),
    /* @__PURE__ */ l(Ne, { failure: u }),
    /* @__PURE__ */ l(Ne, { failure: g }),
    !y && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading settings…" }),
    y === "defaults" && /* @__PURE__ */ p(zt, { title: "Defaults", children: [
      /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(
          ut,
          {
            label: "Start on",
            value: t.startOn,
            options: { last: "Last used tab", ...Qp },
            onChange: (_) => n({ startOn: _ })
          }
        ),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          "Default workspace",
          /* @__PURE__ */ p("select", { className: "qz-input", value: t.workspaceId && w.some((_) => _.id === t.workspaceId) ? String(t.workspaceId) : "", onChange: (_) => s(Number(_.currentTarget.value) || null), children: [
            /* @__PURE__ */ l("option", { value: "", children: "First connected folder" }),
            w.map((_) => {
              var N;
              return /* @__PURE__ */ l("option", { value: _.id, children: [(N = t.folderAppearance[_.id]) == null ? void 0 : N.emoji, _.name].filter(Boolean).join(" ") }, _.id);
            })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Changing the workspace here or in the header remembers that folder for your next visit." })
    ] }),
    y === "appearance" && /* @__PURE__ */ l(zt, { title: "Appearance", children: /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        Jt,
        {
          label: "Accent color",
          value: t.accent,
          allowAccent: !1,
          checkContrast: !0,
          onChange: (_) => n({ accent: _ })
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
              onChange: (_) => n({ highContrast: _.currentTarget.checked })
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
              onChange: (_) => n({ largerInterfaceText: _.currentTarget.checked })
            }
          ),
          "Larger interface text"
        ] }),
        /* @__PURE__ */ l(
          ut,
          {
            label: "Motion",
            value: t.motion,
            options: { system: "Follow system", reduced: "Reduce motion" },
            onChange: (_) => n({ motion: _ })
          }
        )
      ] })
    ] }) }),
    y === "notes" && /* @__PURE__ */ l(nf, { preferences: t, onPreferencesChange: n }),
    /* @__PURE__ */ p("div", { className: "qz-stack", hidden: y !== "board", children: [
      /* @__PURE__ */ l(zt, { title: "Board view", children: /* @__PURE__ */ l(ui, { preferences: t, onPreferencesChange: n, workspace: E }) }),
      /* @__PURE__ */ p(zt, { title: "Board columns", children: [
        /* @__PURE__ */ l("p", { className: "qz-muted", children: "Customize columns for each enabled folder. Use Save columns to apply your changes." }),
        !w.length && /* @__PURE__ */ l("button", { className: "qz-button", type: "button", onClick: () => i("folders"), children: "Manage folders" }),
        w.map((_) => /* @__PURE__ */ p("section", { "aria-label": _.name, className: "qz-settings-board-folder", children: [
          /* @__PURE__ */ l("h4", { children: _.name }),
          /* @__PURE__ */ l(
            rf,
            {
              api: e,
              workspace: _,
              onSaved: (N) => {
                h((x) => (x == null ? void 0 : x.map((R) => R.id === N.id ? { ...R, ...N } : R)) ?? null), c();
              }
            }
          )
        ] }, _.id))
      ] })
    ] }),
    y === "agents" && /* @__PURE__ */ l(zt, { title: "Bots & agents", children: /* @__PURE__ */ l(sf, { defaultFolder: ((D = w.find((_) => _.id === t.workspaceId) ?? w[0]) == null ? void 0 : D.name) ?? null }) }),
    y === "folders" && /* @__PURE__ */ p("div", { className: "qz-settings-grid", "data-empty": (d == null ? void 0 : d.length) === 0 || void 0, children: [
      (d == null ? void 0 : d.length) !== 0 && /* @__PURE__ */ p("section", { className: "qz-settings-folders", "aria-labelledby": "qz-settings-folders", children: [
        /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { id: "qz-settings-folders", children: "Connected folders" }) }),
        !d && !u && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading folders…" }),
        d == null ? void 0 : d.map((_) => /* @__PURE__ */ l(
          af,
          {
            api: e,
            workspace: _,
            writeBlocked: g,
            missing: k.has(_.id),
            onChanged: z,
            preferences: t,
            onPreferencesChange: n
          },
          _.id
        ))
      ] }),
      /* @__PURE__ */ l(tf, { api: e, onAdded: (_) => {
        s(_.id), z();
      } }),
      (d == null ? void 0 : d.length) === 0 && /* @__PURE__ */ l(zt, { title: "Get started", children: /* @__PURE__ */ p("ol", { className: "qz-onboarding", children: [
        /* @__PURE__ */ l("li", { children: "Add a folder that contains or will hold Markdown files." }),
        /* @__PURE__ */ l("li", { children: "Open Notes and create your first note." }),
        /* @__PURE__ */ l("li", { children: "Open Tasks and create a ticket or turn an existing note into one." })
      ] }) })
    ] })
  ] });
}
function zt({ title: e, children: t }) {
  return /* @__PURE__ */ p("section", { className: "qz-panel-surface qz-settings-panel", "aria-label": e, children: [
    /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: e }) }),
    t
  ] });
}
function ut({ label: e, value: t, options: n, onChange: a }) {
  return /* @__PURE__ */ p("label", { className: "qz-field", children: [
    e,
    /* @__PURE__ */ l("select", { className: "qz-input", value: t, onChange: (r) => a(r.currentTarget.value), children: Object.entries(n).map(([r, i]) => /* @__PURE__ */ l("option", { value: r, children: i }, r)) })
  ] });
}
function tf({ api: e, onAdded: t }) {
  var b;
  const [n, a] = A(""), [r, i] = A(""), [o, s] = A(null), { busy: c, failure: d, run: h } = mn(), u = n.trim(), f = u.startsWith("/"), g = (o == null ? void 0 : o.path) === u ? o : null, m = u && !f ? "Enter an absolute folder path starting with /." : (b = g == null ? void 0 : g.failure) == null ? void 0 : b.message;
  se(() => {
    if (!f) return;
    const v = new AbortController(), q = setTimeout(() => {
      e.post(`${lt}/workspaces/validate`, { path: u }, { signal: v.signal }).then(() => {
        v.signal.aborted || s({ path: u, failure: null });
      }).catch((y) => {
        if (v.signal.aborted) return;
        const w = Ae(y);
        w.code && w.status && w.status < 500 && w.code !== "not_found" && s({ path: u, failure: w });
      });
    }, 300);
    return () => {
      clearTimeout(q), v.abort();
    };
  }, [e, f, u]);
  const k = () => h(async () => {
    const v = await Hs(e, u, r.trim() || void 0);
    a(""), i(""), s(null), t(v);
  });
  return /* @__PURE__ */ p(
    "form",
    {
      className: "qz-panel-surface qz-settings-add",
      "aria-labelledby": "qz-settings-add",
      "aria-busy": c,
      onSubmit: (v) => {
        v.preventDefault(), f && !m && !c && k();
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
                "aria-invalid": !!m,
                "aria-describedby": "qz-folder-path-check",
                onChange: (v) => {
                  a(v.target.value), s(null);
                }
              }
            )
          ] }),
          /* @__PURE__ */ l("p", { className: "qz-muted", id: "qz-folder-path-check", role: "status", children: m || (g ? "Folder is ready to connect." : "") })
        ] }),
        /* @__PURE__ */ p("label", { className: "qz-field", children: [
          /* @__PURE__ */ p("span", { children: [
            "Name ",
            /* @__PURE__ */ l("span", { className: "qz-muted", children: "(optional)" })
          ] }),
          /* @__PURE__ */ l("input", { className: "qz-input", placeholder: "e.g. Project notes", value: r, disabled: c, onChange: (v) => i(v.target.value) })
        ] }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "submit", disabled: c || !f || !!m, children: "Add folder" }),
        /* @__PURE__ */ l(Ne, { failure: d })
      ]
    }
  );
}
const Tr = { small: "Small", medium: "Medium", large: "Large" };
function nf({ preferences: e, onPreferencesChange: t }) {
  const { appearance: n } = e, a = (i) => t({ appearance: { ...n, ...i } }), r = n.headingColor === "theme" && n.headingLines === "theme" && n.lineColor === "theme";
  return /* @__PURE__ */ p(Se, { children: [
    /* @__PURE__ */ l(zt, { title: "Reading and editing", children: /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        ut,
        {
          label: "Note view",
          value: e.noteView,
          options: { rendered: "Rendered", raw: "Raw" },
          onChange: (i) => t({ noteView: i })
        }
      ),
      /* @__PURE__ */ l(
        ut,
        {
          label: "Reading width",
          value: e.noteWidth,
          options: dp,
          onChange: (i) => t({ noteWidth: i })
        }
      ),
      /* @__PURE__ */ l(
        ut,
        {
          label: "Reading text size",
          value: e.noteTextSize,
          options: Tr,
          onChange: (i) => t({ noteTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        ut,
        {
          label: "Raw editor text size",
          value: e.rawTextSize,
          options: Tr,
          onChange: (i) => t({ rawTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        ut,
        {
          label: "Line spacing",
          value: e.noteLineHeight,
          options: { compact: "Compact", normal: "Normal", relaxed: "Relaxed" },
          onChange: (i) => t({ noteLineHeight: i })
        }
      ),
      /* @__PURE__ */ l(
        ut,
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
            onClick: () => t({ appearance: ai }),
            children: "Reset defaults"
          }
        )
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(Jt, { label: "Heading text color", value: n.headingColor, checkContrast: !0, onChange: (i) => a({ headingColor: i }) }),
        /* @__PURE__ */ p("div", { className: "qz-settings-color-mode", children: [
          /* @__PURE__ */ p("label", { className: "qz-field", children: [
            "Heading lines",
            /* @__PURE__ */ p("select", { className: "qz-input", value: n.headingLines, onChange: (i) => a({ headingLines: ri(i.currentTarget.value) }), children: [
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
          Jt,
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
function af(e) {
  const { api: t, workspace: n, preferences: a, onPreferencesChange: r } = e, i = a.folderAppearance[n.id] ?? lp, o = (v) => {
    r({ folderAppearance: { [n.id]: { ...i, ...v } } });
  }, { busy: s, failure: c, run: d } = mn(), [h, u] = A(null), [f, g] = A(!1), [m, k] = A(!1), b = Gp(n);
  return se(() => {
    if (!h) return;
    const v = setTimeout(() => u(null), 3e3);
    return () => clearTimeout(v);
  }, [h]), /* @__PURE__ */ p("section", { "aria-label": n.name, className: "qz-panel-surface qz-settings-folder", children: [
    /* @__PURE__ */ p("div", { className: "qz-settings-folder-identity", children: [
      /* @__PURE__ */ l("span", { className: "qz-settings-folder-icon", "aria-hidden": "true", style: { color: ht(i.color) }, children: i.emoji || /* @__PURE__ */ l(ne, { name: "folder" }) }),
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
      n.companion && " Turn off “Include in Tasks, Notes, and TODOs” to hide it from the other views."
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
            onChange: () => void d(() => Zs(t, n.id, !n.companion)).then((v) => v && e.onChanged())
          }
        ),
        "Include in Tasks, Notes, and TODOs"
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
              b.checked ? k(!0) : d(() => ba(t, n.id, !0)).then((v) => v && e.onChanged());
            }
          }
        ),
        "Keep note history"
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-actions", children: !f && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => g(!0), disabled: s, children: "Remove…" }) })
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
            onChange: (v) => o({ emoji: ms(v.currentTarget.value) })
          }
        )
      ] }),
      /* @__PURE__ */ l(Jt, { label: "Folder color", value: i.color, onChange: (v) => o({ color: v }) })
    ] }),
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
              onClick: () => void d(() => Yn(t, { workspaceId: n.id, manual: !0, rebuild: !0 })).then((v) => v && u("Folder rescan requested.")),
              children: "Rescan folder"
            }
          ) })
        ] }),
        /* @__PURE__ */ l(of, { workspace: n }),
        !!n.oldTasks && /* @__PURE__ */ l(lf, { api: t, workspace: n, writeBlocked: e.writeBlocked, onChanged: e.onChanged })
      ] })
    ] }),
    f && /* @__PURE__ */ p(ot, { label: "Remove folder", className: "qz-notice qz-settings-notice", onCancel: () => g(!1), children: [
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
            onClick: () => void d(() => Ks(t, n.id, !!n.oldTasks)).then((v) => v && e.onChanged()),
            disabled: s,
            children: n.oldTasks ? `Remove and delete ${n.oldTasks} task(s)` : "Remove"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => g(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    m && /* @__PURE__ */ p(ot, { label: "Turn off note history", className: "qz-notice qz-settings-notice", onCancel: () => k(!1), children: [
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
            onClick: () => void d(() => ba(t, n.id, !1)).then((v) => {
              v && (k(!1), e.onChanged());
            }),
            children: "Turn off and delete"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => k(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    h && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: h }),
    /* @__PURE__ */ l(Ne, { failure: c })
  ] });
}
function rf({ api: e, workspace: t, onSaved: n }) {
  const [a, r] = A(null), [i, o] = A(""), [s, c] = A(null), [d, h] = A(""), { busy: u, failure: f, run: g } = mn(), m = (a == null ? void 0 : a.columns) ?? t.columns, k = s ?? i.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32), b = m.length < 20 && !!i.trim() && /^[a-z][a-z0-9_]{0,31}$/.test(k) && k !== "repair" && !m.some((z) => z.id === k), v = t.columns.some((z) => !m.some((D) => D.id === z.id)), q = (z) => {
    r({ columns: z, version: (a == null ? void 0 : a.version) ?? t.columnsVersion }), h("");
  }, y = (z, D) => {
    const _ = [...m], [N] = _.splice(z, 1);
    _.splice(z + D, 0, N), q(_);
  }, w = () => g(async () => {
    if (!a) return;
    const z = await Js(e, t.id, m, a.version);
    n(z), r(null), h("Board columns saved.");
  }), E = JSON.stringify(m) !== JSON.stringify(t.columns);
  return /* @__PURE__ */ l(Se, { children: /* @__PURE__ */ l(Se, { children: /* @__PURE__ */ p("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l("p", { className: "qz-muted", children: "The first column is the default for new tickets." }),
    /* @__PURE__ */ l("ul", { className: "qz-column-list", children: m.map((z, D) => /* @__PURE__ */ p("li", { className: "qz-column-row", children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        /* @__PURE__ */ l("span", { className: "qz-mono", children: z.id }),
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            "aria-label": `Name for ${z.id}`,
            value: z.label,
            maxLength: 40,
            disabled: u,
            onChange: (_) => q(m.map((N) => N.id === z.id ? { ...N, label: _.target.value } : N))
          }
        )
      ] }),
      /* @__PURE__ */ l(
        Jt,
        {
          label: `Color for ${z.id}`,
          value: ft(z.color),
          allowAccent: !1,
          disabled: u,
          onChange: (_) => q(m.map((N) => N.id !== z.id ? N : _ === "theme" ? { id: N.id, label: N.label } : { ...N, color: _ }))
        }
      ),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${z.id} up`, disabled: u || D === 0, onClick: () => y(D, -1), children: /* @__PURE__ */ l(ne, { name: "up" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${z.id} down`, disabled: u || D === m.length - 1, onClick: () => y(D, 1), children: /* @__PURE__ */ l(ne, { name: "down" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Remove column ${z.id}`, disabled: u || m.length === 1, onClick: () => q(m.filter((_) => _.id !== z.id)), children: "Remove" })
      ] })
    ] }, z.id)) }),
    m.length < 20 && /* @__PURE__ */ p("form", { className: "qz-column-row", onSubmit: (z) => {
      z.preventDefault(), !(u || !b) && (q([...m, { id: k, label: i.trim() }]), o(""), c(null));
    }, children: [
      /* @__PURE__ */ p("label", { className: "qz-field", children: [
        "New column name",
        /* @__PURE__ */ l("input", { className: "qz-input", value: i, maxLength: 40, disabled: u, onChange: (z) => o(z.target.value) })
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
              onChange: (z) => c(z.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ l("p", { className: "qz-muted", id: `qz-column-id-${t.id}`, children: "The status value is saved as “status:” in your Markdown notes. Quartizo suggests it from the name. Use lowercase letters, digits and underscores, starting with a letter." })
      ] }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: u || !b, children: "Add column" })
    ] }),
    v && /* @__PURE__ */ l("p", { className: "qz-notice", children: "Tickets in removed columns move to Needs repair. Move those tickets to an active column or restore the old status ID." }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: u || !E || m.some((z) => !z.label.trim()), onClick: () => void w(), children: "Save columns" }),
      E && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: u, onClick: () => {
        r(null), h("");
      }, children: "Discard changes" }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: d })
    ] }),
    /* @__PURE__ */ l(Ne, { failure: f })
  ] }) }) });
}
const Fr = `kirocrew agent create --name notes --display-name "Notes"
kirocrew agent update notes --kiro-agent quartizo-notes`;
function sf({ defaultFolder: e }) {
  const [t, n] = A(""), a = X(null), r = async () => {
    var i, o;
    try {
      await navigator.clipboard.writeText(Fr), n("Commands copied.");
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
      e ? /* @__PURE__ */ p(Se, { children: [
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
    /* @__PURE__ */ l("textarea", { ref: a, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Bot commands", value: Fr, rows: 2, readOnly: !0 }),
    /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ p("button", { type: "button", className: "qz-button", onClick: () => void r(), children: [
        /* @__PURE__ */ l(ne, { name: "copy" }),
        "Copy commands"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: t })
    ] })
  ] });
}
function of({ workspace: e }) {
  const t = Zp(e.path, e.columns), n = X(null), [a, r] = A(""), i = async () => {
    var o, s;
    try {
      await navigator.clipboard.writeText(t), r("Agent prompt copied.");
    } catch {
      (o = n.current) == null || o.focus(), (s = n.current) == null || s.select(), r("Copy the selected text to use the prompt.");
    }
  };
  return /* @__PURE__ */ l("div", { className: "qz-stack", children: e.companion ? /* @__PURE__ */ p("details", { className: "qz-settings-disclosure", children: [
    /* @__PURE__ */ l("summary", { children: "Agent instructions" }),
    /* @__PURE__ */ p("div", { className: "qz-stack", children: [
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Pick a Bot or agent in the KiroCrew chat composer, then add your request and send it. The agent needs access to this folder." }),
      /* @__PURE__ */ l("textarea", { ref: n, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Agent prompt", value: t, rows: 8, readOnly: !0 }),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ p("button", { type: "button", className: "qz-button", onClick: () => void i(), children: [
          /* @__PURE__ */ l(ne, { name: "copy" }),
          "Copy agent prompt"
        ] }),
        /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: a })
      ] })
    ] })
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted", children: "Enable this folder to ask a Bot about its notes and tickets." }) });
}
function lf({ api: e, workspace: t, writeBlocked: n, onChanged: a }) {
  const [r, i] = A(null), [o, s] = A(null), [c, d] = A(!1), [h, u] = A(!1), { busy: f, failure: g, run: m } = mn(), k = async () => {
    const v = await po(e, t.id), q = URL.createObjectURL(new Blob([JSON.stringify(v, null, 2)], { type: "application/json" })), y = document.createElement("a");
    y.href = q, y.download = `quartizo-old-tasks-${t.id}.json`, y.click(), setTimeout(() => URL.revokeObjectURL(q), 1e3), d(!0);
  }, b = async () => {
    if (!r) return;
    const v = await ho(e, t.id, r.planHash, h);
    s(v), i(null), a();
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
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: f, onClick: () => void m(k), children: "Export old tasks" }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "button", disabled: f || !t.companion, onClick: () => void m(async () => {
        i(await uo(e, t.id)), s(null), u(!1);
      }), children: "Preview migration" })
    ] }),
    c && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: "Export downloaded." }),
    r && /* @__PURE__ */ p(ot, { label: "Confirm old task migration", className: "qz-notice qz-settings-notice", onCancel: () => i(null), children: [
      /* @__PURE__ */ p("strong", { children: [
        "Create ",
        r.tasks.filter((v) => !v.migrated).length,
        " ticket note(s)"
      ] }),
      /* @__PURE__ */ l("p", { children: "Quartizo backs up the database tasks before writing each ticket to a new file." }),
      r.warnings.map((v, q) => /* @__PURE__ */ l("p", { children: v }, q)),
      /* @__PURE__ */ l("ul", { className: "qz-settings-migration-files", children: r.tasks.map((v) => /* @__PURE__ */ p("li", { children: [
        v.title,
        " → ",
        /* @__PURE__ */ l("code", { children: v.path }),
        " (",
        v.status,
        ")",
        v.migrated && " · already migrated",
        v.noteRef && /* @__PURE__ */ p("span", { children: [
          " · linked note: ",
          v.noteRef
        ] }),
        v.slotId && /* @__PURE__ */ p("span", { children: [
          " · session: ",
          v.slotId
        ] })
      ] }, v.uid)) }),
      r.tasks.some((v) => v.changed) && !r.complete && /* @__PURE__ */ p("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: h, onChange: (v) => u(v.target.checked), disabled: f }),
        "I reviewed the changed converted notes; keep their latest contents when resuming"
      ] }),
      /* @__PURE__ */ p("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: f || !!n || r.complete || !r.tasks.length, onClick: () => void m(b), children: r.backup ? "Resume and verify migration" : "Back up and migrate" }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: f, onClick: () => i(null), children: "Cancel" })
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
    /* @__PURE__ */ l(Ne, { failure: g })
  ] });
}
const Mn = `${lt}/preferences`, In = 5e3, cf = 3e4;
function Vt(e, t) {
  return {
    ...e,
    ...t,
    ...t.noteFolders && { noteFolders: { ...e.noteFolders, ...t.noteFolders } },
    ...t.folderAppearance && { folderAppearance: { ...e.folderAppearance, ...t.folderAppearance } },
    ...t.laneSort && { laneSort: { ...e.laneSort, ...t.laneSort } },
    ...t.conversations && { conversations: { ...e.conversations, ...t.conversations } }
  };
}
function Qt(e, t) {
  const n = Object.entries(t).filter(([a, r]) => (e == null ? void 0 : e[a]) !== r);
  return n.length ? Object.fromEntries(n) : void 0;
}
function Mr(e, t) {
  const { noteFolders: n, folderAppearance: a, laneSort: r, conversations: i, ...o } = t, s = Object.fromEntries(Object.entries(o).filter(([f, g]) => e[f] !== g)), c = n && Qt(e.noteFolders, n), d = a && Qt(e.folderAppearance, a), h = r && Qt(e.laneSort, r), u = i && Qt(e.conversations, i);
  return c && (s.noteFolders = c), d && (s.folderAppearance = d), h && (s.laneSort = h), u && (s.conversations = u), s;
}
const df = /* @__PURE__ */ new Set(["lastTab", "conversations"]);
function uf(e) {
  const [t, n] = A(hp), a = X(t), r = X(), [i, o] = A("loading"), [s, c] = A(!1), d = Le((u) => (a.current = u, n(u), _r(u)), []), h = Le((u) => {
    var m;
    const f = a.current, g = Mr(f.values, u);
    Object.keys(g).length && (d({ ...f, values: Vt(f.values, g), pending: Vt(f.pending, g) }), (m = r.current) == null || m.call(r));
  }, [d]);
  return se(() => {
    let u = !1, f = !1, g = !1, m;
    const k = () => ({ signal: AbortSignal.timeout(In) }), b = async () => {
      if (!(u || f)) {
        clearTimeout(m), f = !0;
        try {
          if (!g) {
            const { legacy: v } = a.current, q = await De(Object.keys(v).length ? e.patch(Mn, { changes: v, onlyIfMissing: !0 }, k()) : e.get(Mn, k()), In);
            if (u) return;
            const { pending: y } = a.current;
            d({ values: Vt(cn(q.preferences), y), pending: y, legacy: {} }), g = !0;
          }
          for (; Object.keys(a.current.pending).length; ) {
            const v = a.current.pending;
            Object.keys(v).some((w) => !df.has(w)) && o("saving");
            const q = await De(e.patch(Mn, { changes: v }, k()), In);
            if (u) return;
            const y = Mr(v, a.current.pending);
            d({ values: Vt(cn(q.preferences), y), pending: y, legacy: {} });
          }
          o("saved");
        } catch {
          if (u) return;
          o(_r(a.current) ? "local" : "unavailable"), m = setTimeout(() => void b(), cf);
        } finally {
          f = !1, u || c(!0);
        }
      }
    };
    return r.current = () => void b(), b(), () => {
      u = !0, clearTimeout(m), r.current = void 0;
    };
  }, [e, d]), { preferences: t.values, status: i, ready: s, update: h };
}
const hf = '.qz-app{--qz-canvas: var(--bg, Canvas);--qz-surface: var(--card, Canvas);--qz-elevated: var(--bg-elevated, Canvas);--qz-border: var(--border, color-mix(in srgb, CanvasText 18%, Canvas));--qz-text: var(--text-strong, CanvasText);--qz-muted: color-mix(in srgb, var(--muted, CanvasText) 78%, var(--qz-text));--qz-scale: 1;--qz-action-size: 32px;--qz-accent: var(--qz-accent-override, var(--accent, LinkText));--qz-accent-soft: var(--accent-subtle, color-mix(in srgb, var(--qz-accent) 13%, transparent));--qz-link: color-mix(in srgb, var(--qz-accent) 70%, var(--qz-text));--qz-ok: var(--ok, #4e9a6b);--qz-warning: var(--warn, #ad7628);--qz-danger: var(--danger, #c7465d);--qz-info: var(--info, var(--qz-accent));container:qz-app / inline-size;width:100%;max-width:1560px;min-width:0;margin-inline:auto;padding:24px clamp(16px,3%,40px) 36px;color:var(--qz-text)}.qz-app,.qz-app *{box-sizing:border-box}.qz-app [hidden]{display:none!important}.qz-app[data-contrast=high]{--qz-border: var(--qz-text);--qz-muted: var(--qz-text)}.qz-app[data-accent=custom]{--qz-accent-soft: color-mix(in srgb, var(--qz-accent) 13%, transparent)}.qz-app[data-motion=reduced] :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}@media (prefers-reduced-motion: reduce){.qz-app :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}.qz-app :where(h1,h2,h3,p,ul){margin:0}.qz-app :where(button,input,textarea,select){font:inherit}.qz-app :is(button,summary,input,textarea,select,.qz-board):focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-app :is(button,input,textarea,select):disabled{opacity:.55;cursor:default}.qz-app input[type=checkbox]{accent-color:var(--qz-accent)}.qz-icon{width:1rem;height:1rem;flex:none}.qz-header,.qz-brand,.qz-tabs,.qz-view-heading,.qz-toolbar,.qz-actions,.qz-inline-field{display:flex;align-items:center;min-width:0}.qz-header,.qz-view-heading,.qz-toolbar{justify-content:space-between;flex-wrap:wrap;gap:12px 20px}.qz-header{padding:0 0 12px;border-bottom:1px solid var(--qz-border)}.qz-brand{gap:9px}.qz-mark{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid color-mix(in srgb,var(--qz-accent) 34%,var(--qz-border));border-radius:13px;background:linear-gradient(145deg,var(--qz-accent-soft),var(--qz-surface));color:var(--qz-accent)}.qz-mark .qz-icon{width:21px;height:21px}.qz-brand h1{font-size:calc(21px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.035em;line-height:1.1}.qz-workspace{flex:0 1 auto;max-width:100%}.qz-workspace .qz-input{max-width:min(240px,65vw)}.qz-folder-dot{width:12px;height:12px;flex:none;border:1px solid var(--qz-border);border-radius:50%}.qz-return{justify-self:start;margin-block-end:6px}.qz-preference-notice{margin-block-end:12px}.qz-tabs{max-width:100%;gap:3px;padding:4px;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-tabs button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:6px 12px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;cursor:pointer}.qz-tabs button:hover{color:var(--qz-text);background:var(--qz-elevated)}.qz-tabs button[aria-selected=true]{border-color:color-mix(in srgb,var(--qz-accent) 25%,var(--qz-border));background:var(--qz-accent-soft);color:var(--qz-text)}.qz-tabs button[aria-selected=true] .qz-icon{color:var(--qz-accent)}.qz-content{padding-top:24px}.qz-stack{display:grid;gap:14px;min-width:0}.qz-section-title{font-size:calc(27px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.032em;line-height:1.17}.qz-section-description{margin-top:5px;color:var(--qz-muted)}.qz-muted{color:var(--qz-muted);font-weight:400}.qz-mono{font:400 calc(12px * var(--qz-scale, 1))/1.5 var(--mono, ui-monospace, monospace)}.qz-path{display:block;min-width:0;overflow:hidden;color:var(--qz-muted);text-overflow:ellipsis;white-space:nowrap}.qz-note-headings :is(h1,h2,h3,h4,h5,h6){color:var(--qz-note-heading-color, var(--qz-preview-text, var(--qz-text)));line-height:1.25;font-weight:600}.qz-note-headings h1{font-size:1.802em;font-weight:700}.qz-note-headings h2{font-size:1.602em}.qz-note-headings h3{font-size:1.422em}.qz-note-headings h4{font-size:1.278em}.qz-note-headings h5{font-size:1.121em}.qz-note-headings h6{font-size:1em}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h1,h2),.qz-app[data-note-heading-lines=all] .qz-note-headings :is(h1,h2,h3,h4,h5,h6){padding-block-end:.25em;border-block-end:1px solid var(--qz-note-line-color, var(--mdnb-heading-rule-soft, var(--qz-border)))}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h3,h4,h5,h6){padding-inline-start:8px;margin-inline-start:-10px;border-inline-start:2px solid var(--qz-note-line-color, var(--mdnb-heading-rail, var(--qz-border)))}.qz-actions{gap:6px;flex-wrap:wrap}.qz-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;max-width:100%;min-height:36px;padding:5px 11px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-surface);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;text-align:center;cursor:pointer}.qz-button:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-button[data-variant=primary]{border-color:var(--qz-accent);background:var(--qz-accent);color:var(--accent-fg, var(--qz-canvas))}.qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--accent-hover, var(--qz-accent));background:var(--accent-hover, var(--qz-accent))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]{color:var(--qz-accent-foreground, var(--qz-canvas))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--qz-accent);background:color-mix(in srgb,var(--qz-accent) 90%,var(--qz-canvas))}.qz-button[data-variant=quiet]{border-color:transparent;background:transparent;color:var(--qz-muted)}.qz-button[data-variant=quiet]:not(:disabled):hover{color:var(--qz-text)}.qz-icon-button{min-width:36px;padding-inline:8px}.qz-input{min-width:0;max-width:100%;min-height:36px;padding:6px 9px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1))}.qz-input::placeholder{color:var(--qz-muted);opacity:1}.qz-field{display:grid;gap:5px;min-width:0;font-size:calc(13px * var(--qz-scale, 1));font-weight:600}.qz-field .qz-input{width:100%;font-weight:400}.qz-inline-field{gap:8px;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1))}.qz-inline-field .qz-input{max-width:min(36ch,52%);font-weight:600}.qz-check-label{display:flex;align-items:center;gap:8px}.qz-panel-surface{min-width:0;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-notice{padding:11px 13px;border:1px solid color-mix(in srgb,var(--qz-warning) 42%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-warning) 7%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-notice[data-variant=neutral]{border-color:var(--qz-border);background:var(--qz-surface)}.qz-notice.qz-error{border-color:color-mix(in srgb,var(--qz-danger) 53%,var(--qz-border));background:color-mix(in srgb,var(--qz-danger) 9%,var(--qz-surface))}.qz-empty{display:grid;place-items:center;gap:8px;padding:28px 16px;border:1px dashed var(--qz-border);border-radius:12px;color:var(--qz-muted);text-align:center}.qz-empty :is(h2,h3){color:var(--qz-text);font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-empty .qz-button{margin-top:4px}.qz-empty-icon,.qz-note-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.qz-board-meta{gap:2px 12px;padding-block:2px}.qz-board-meta>.qz-actions{margin-inline-start:auto}.qz-result-count{color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-weight:600}.qz-index{display:inline-flex;align-items:baseline;gap:7px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-index:empty{display:none}.qz-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(172px,1fr);gap:10px;min-width:0;padding:2px 2px 10px;overflow-x:auto;overscroll-behavior-inline:contain}.qz-lane{--qz-status: var(--qz-muted);min-width:0;min-height:308px;padding:9px;border:1px solid color-mix(in srgb,var(--qz-status) 20%,var(--qz-border));border-radius:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--qz-status) 7%,var(--qz-surface)),var(--qz-surface) 105px)}.qz-app [data-lane-status=ready]{--qz-status: var(--qz-info)}.qz-app [data-lane-status=in_progress]{--qz-status: var(--qz-accent)}.qz-app [data-lane-status=review]{--qz-status: var(--qz-warning)}.qz-app [data-lane-status=done]{--qz-status: var(--qz-ok)}.qz-app [data-lane-status=repair]{--qz-status: var(--qz-danger)}.qz-lane-heading{display:flex;align-items:center;gap:7px;padding:3px 2px 10px;font-size:calc(13px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-dot{width:8px;height:8px;flex:none;border-radius:50%;background:var(--qz-status, var(--qz-ok))}.qz-dot[data-attention=true]{background:var(--qz-warning)}.qz-count{margin-inline-start:auto;padding:1px 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-lane-empty{padding:11px;border:1px dashed var(--qz-border);border-radius:8px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));text-align:center}.qz-cards,.qz-todo-list{list-style:none;padding:0}.qz-cards{display:grid;gap:8px}.qz-cards li{min-width:0}.qz-cards li[draggable=true]{cursor:grab}.qz-cards li[draggable=true]:active{cursor:grabbing}.qz-ticket{border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-elevated);box-shadow:var(--shadow-sm, none)}.qz-ticket:hover,.qz-ticket:focus-within{border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-content{display:grid;gap:5px;padding:10px 10px 8px}.qz-note-link{display:flex;align-items:start;justify-content:space-between;gap:6px;padding:0;border:0;background:transparent;color:var(--qz-text);font-size:calc(14px * var(--qz-scale, 1));font-weight:650;line-height:1.4;text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-link .qz-icon{width:13px;height:13px;margin-top:3px;color:var(--qz-muted)}.qz-note-link:hover{text-decoration:underline}.qz-ticket-progress{display:flex;align-items:center;gap:8px;margin-top:3px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-ticket-progress progress{width:min(54px,40%);height:5px;accent-color:var(--qz-ok);border:0;border-radius:6px;overflow:hidden}.qz-ticket-progress progress::-webkit-progress-bar{background:var(--qz-border)}.qz-ticket-progress progress::-webkit-progress-value{border-radius:6px;background:var(--qz-ok)}.qz-badge{padding:2px 5px;border-radius:5px;background:color-mix(in srgb,var(--qz-warning) 17%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-ticket-footer{position:relative;padding:5px;border-top:1px solid var(--qz-border)}.qz-ticket-status{padding-inline-end:calc(var(--qz-action-size) + 7px)}.qz-ticket-status .qz-input{width:100%;min-height:var(--qz-action-size);padding:3px 6px;border-color:var(--qz-border);background:var(--qz-surface);color:var(--qz-text)}.qz-ticket-status .qz-input:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-actions summary{position:absolute;inset-block-start:5px;inset-inline-end:5px;min-height:var(--qz-action-size);min-width:var(--qz-action-size);list-style:none}.qz-ticket-actions summary::-webkit-details-marker{display:none}.qz-ticket-action-list{display:grid;gap:1px;margin-top:5px;padding-top:5px;border-top:1px solid var(--qz-border)}.qz-ticket-action-list .qz-button{justify-content:start;min-height:32px;text-align:start}.qz-ticket-action-list .qz-destructive:not(:disabled),.qz-notice .qz-destructive:not(:disabled){color:var(--qz-danger)}.qz-app [role=alertdialog]:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-lane[data-drop-target]{border-color:var(--qz-accent);box-shadow:0 0 0 2px var(--qz-accent-soft),inset 0 0 0 1px var(--qz-accent)}.qz-cards li[data-drop-before]{box-shadow:0 -3px 0 -1px var(--qz-accent)}.qz-cards li[data-drop-before]{position:relative}.qz-cards li[data-drop-before]:before{content:"";position:absolute;inset-inline:0;inset-block-start:-6px;height:3px;border-radius:2px;background:var(--qz-accent)}.qz-ticket-form{display:grid;gap:12px;max-width:630px;padding:16px}.qz-ticket-form h3{font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-note-preview{max-height:180px;margin:0;padding:10px;overflow:auto;background:var(--qz-canvas);white-space:pre-wrap;overflow-wrap:anywhere}.qz-todos{width:100%;max-width:1100px;margin-inline:auto}.qz-todo-filters{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.qz-todo-filters .qz-field{flex:1 1 135px}.qz-todo-filters .qz-field:first-child{flex:3 1 245px}.qz-search{position:relative;display:block}.qz-search .qz-icon{position:absolute;inset-block-start:10px;inset-inline-start:9px;color:var(--qz-muted);pointer-events:none}.qz-search .qz-input{padding-inline-start:32px}.qz-todo-header{display:flex;align-items:center;gap:10px;min-width:0;padding:12px 14px}.qz-todo-identity{flex:1;min-width:0}.qz-todo-identity h3{display:flex;align-items:center;flex-wrap:wrap;gap:5px 9px;font-size:calc(15px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-todo-meta{display:flex;align-items:baseline;gap:6px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-meta>span:first-child{min-width:0;overflow-wrap:anywhere}.qz-status-pill{--qz-status: var(--qz-muted);display:inline-flex;align-items:center;gap:5px;padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--qz-status) 13%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));font-weight:500}.qz-status-pill .qz-dot{width:6px;height:6px}.qz-todo-row{display:flex;align-items:center;border-top:1px solid var(--qz-border)}.qz-todo-row:hover,.qz-todo-row:focus-within{background:var(--qz-elevated)}.qz-todo-row:last-child{border-radius:0 0 12px 12px}.qz-todo-check{display:flex;align-items:baseline;gap:10px;flex:1;min-width:0;padding:10px 14px;overflow-wrap:anywhere;cursor:pointer}.qz-todo-check input{flex:none;align-self:start;width:16px;height:16px;margin:2px 0 0}.qz-todo-check:has(input:disabled){cursor:default}.qz-todo-row[data-checked=true] .qz-todo-check span{color:var(--qz-muted);text-decoration:line-through}.qz-todo-row>.qz-button{margin-inline-end:6px}@container qz-app (max-width: 650px){.qz-board{grid-auto-columns:clamp(170px,65cqi,244px)}}@container qz-app (max-width: 520px){.qz-header{gap:14px;padding-bottom:14px}.qz-tabs{width:100%;order:1}.qz-tabs button{flex:1;gap:5px;padding-inline:5px}.qz-content{padding-top:18px}.qz-section-title{font-size:calc(24px * var(--qz-scale, 1))}.qz-inline-field{width:100%}.qz-inline-field .qz-input{flex:1;max-width:none}.qz-board-meta>.qz-actions{margin-inline-start:0}.qz-todo-filters .qz-field:first-child{flex-basis:100%}.qz-todo-header{padding-inline:10px}.qz-todo-header .qz-note-icon{display:none}}@media (pointer: coarse){.qz-app{--qz-action-size: 44px}.qz-app :is(.qz-button,.qz-tabs button,.qz-input,.qz-ticket-status .qz-input,.qz-ticket-actions summary,.qz-note-tree :is(summary,button),.qz-todo-check,.qz-settings-check,.qz-note-link){min-height:44px}.qz-app :is(.qz-icon-button,.qz-color-swatches button){min-width:44px}.qz-color-swatches button{min-height:44px}.qz-todo-check input{width:22px;height:22px}.qz-note-link{align-items:center}}@media (hover: none){.qz-note-block .qz-note-edit-block{opacity:1}}@container qz-app (max-width: 440px){.qz-tabs .qz-icon{display:none}}@container qz-app (max-width: 360px){.qz-tabs button{padding-inline:2px}.qz-workspace .qz-input{max-width:min(140px,40vw)}}.qz-app[data-interface-text=large]{--qz-scale: 1.2}.qz-loading{padding:8px 2px}.qz-board-hint{font-size:calc(12px * var(--qz-scale, 1))}.qz-menu{position:relative}.qz-menu-list{position:absolute;inset-block-start:calc(100% + 4px);inset-inline-end:0;z-index:5;display:grid;gap:2px;min-width:200px;padding:4px;background:var(--qz-elevated);box-shadow:var(--shadow-md, 0 6px 20px rgb(0 0 0 / .18))}.qz-menu-list .qz-button{justify-content:start;width:100%;text-align:start}.qz-board-wrap{position:relative;min-width:0}.qz-board-wrap:before,.qz-board-wrap:after{content:"";position:absolute;inset-block:0;z-index:1;width:28px;opacity:0;pointer-events:none;transition:opacity .15s}.qz-board-wrap:before{inset-inline-start:0;background:linear-gradient(to right,var(--qz-canvas),transparent)}.qz-board-wrap:after{inset-inline-end:0;background:linear-gradient(to left,var(--qz-canvas),transparent)}.qz-board-wrap[data-more-start]:before,.qz-board-wrap[data-more-end]:after{opacity:.9}', pf = ".qz-chat{width:100%;max-width:1100px;margin-inline:auto}.qz-chat-workspace{min-width:0;overflow-wrap:anywhere}.qz-chat-embed{height:max(380px,calc(100dvh - 220px));overflow:hidden}.qz-chat-start{display:grid;gap:12px;min-width:0}.qz-chat-suggestions{justify-content:center}.qz-chat-above{display:grid;gap:8px;min-width:0;max-height:40dvh;overflow-y:auto}.qz-chat-above:empty{display:none}.qz-chat-embed .qz-chat-above{padding:8px 12px}.qz-chat-embed .qz-chat-above:empty{padding:0}.qz-chat-message{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-chat-failed{max-height:120px;margin:0;padding-inline-start:10px;border-inline-start:3px solid var(--qz-border);overflow-y:auto;white-space:pre-wrap}.qz-chat-chip{display:flex;align-items:center;justify-self:start;gap:7px;max-width:100%;padding-inline-start:10px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-accent-soft)}.qz-chat-chip .qz-icon-button{flex:none}.qz-chat-note{gap:6px}.qz-chat-composer{display:grid;gap:8px;padding:10px}.qz-chat-composer textarea{width:100%;min-height:76px;resize:vertical}.qz-chat-composer .qz-actions{justify-content:flex-end}.qz-link-button{padding:0;border:0;background:none;color:var(--qz-link, var(--qz-accent));font:inherit;text-decoration:underline;cursor:pointer}.qz-link-button:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-changes-dialog{width:min(960px,calc(100vw - 32px));max-height:calc(100dvh - 48px);padding:16px;border:1px solid var(--qz-border);border-radius:10px;background:var(--qz-elevated, var(--qz-surface));color:var(--qz-text);overflow-y:auto}.qz-changes-dialog::backdrop{background:#00000059}.qz-changes-dialog h2,.qz-changes-dialog h3{margin:0}.qz-changes-heading,.qz-changes-group{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-change-list{display:grid;gap:6px;margin:0;padding:0;list-style:none}.qz-change{display:grid;gap:6px;min-width:0;padding:8px;border:1px solid var(--qz-border);border-radius:8px}.qz-change-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}.qz-change-path{min-width:0;overflow-wrap:anywhere}.qz-change-counts{color:var(--qz-muted)}.qz-change-lint{color:var(--qz-warning)}.qz-change-actions{display:flex;gap:6px;margin-inline-start:auto}.qz-change-summary,.qz-change-outcome{margin:0}.qz-change-outcome[data-status=restored]{color:var(--qz-ok)}.qz-change-outcome[data-status=conflict],.qz-change-outcome[data-status=failed]{color:var(--qz-danger)}.qz-change-findings{margin:0;padding-inline-start:20px}.qz-change-findings [data-severity=error]{color:var(--qz-danger)}.qz-diff{overflow:auto;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-surface)}.qz-diff-row{display:flex;box-sizing:border-box;min-width:max-content;line-height:18px;white-space:pre}.qz-diff-row[data-kind=add]{background:color-mix(in srgb,var(--qz-ok) 16%,transparent)}.qz-diff-row[data-kind=del]{background:color-mix(in srgb,var(--qz-danger) 16%,transparent)}.qz-diff-row[data-kind=hunk]{color:var(--qz-muted);background:var(--qz-accent-soft)}.qz-diff-num{flex:none;width:4.5ch;padding-inline-end:1ch;color:var(--qz-muted);text-align:end;-webkit-user-select:none;user-select:none}.qz-diff-sign{flex:none;width:2ch;-webkit-user-select:none;user-select:none}.qz-diff-text{padding-inline-end:8px}.qz-diff-notes{margin:0;padding-inline-start:20px}.qz-diff-both{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px}", ff = '.qz-start-checklist{margin:0;padding-inline-start:1.5em;text-align:start}.qz-board-view-panel{padding:14px}.qz-board-view-settings{display:flex;flex-wrap:wrap;align-items:start;gap:16px 24px;font-size:calc(13px * var(--qz-scale, 1))}.qz-board-view-settings>.qz-check-label{align-self:center}.qz-board-setting-group{display:grid;gap:8px;min-inline-size:0;margin:0;padding:0;border:0}.qz-board-setting-group legend{margin-bottom:6px;padding:0;font-weight:600}.qz-board-order-group{flex-basis:100%}.qz-board-order-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:8px 12px}.qz-board[data-density=compact]{gap:6px}.qz-board[data-density=compact] .qz-lane{padding:6px}.qz-board[data-density=compact] .qz-lane-heading{padding-block-end:6px}.qz-board[data-density=compact] .qz-cards{gap:4px}.qz-board[data-density=compact] .qz-ticket-content{gap:2px;padding:6px}.qz-board[data-density=compact] .qz-ticket-footer{padding-block:2px}.qz-board[data-density=compact] .qz-ticket-actions summary{inset-block-start:2px}.qz-lane-help{margin:0 2px 8px;font-size:calc(12px * var(--qz-scale, 1))}.qz-folder-label{display:inline-flex;align-items:center;gap:4px;overflow-wrap:anywhere}.qz-folder-label-dot{flex:none;width:.55em;height:.55em;border-radius:50%;background:var(--qz-folder-label-color)}.qz-ticket-badges{flex-wrap:wrap}.qz-ticket-badges .qz-folder-label{padding:2px 5px;border:1px solid var(--qz-border);border-radius:5px;font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-saved-filters{flex-basis:100%}.qz-todo-saved-filters summary{display:inline-flex;width:fit-content;list-style:none}.qz-todo-saved-filters summary::-webkit-details-marker{display:none}.qz-todo-saved-filters summary:after{content:"▾";color:var(--qz-muted)}.qz-todo-saved-filters[open] summary:after{content:"▴"}.qz-todo-saved-controls{display:grid;gap:8px;padding-block-start:10px}.qz-todo-saved-row{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-todo-filters .qz-todo-saved-row .qz-field{flex:0 1 240px}.qz-todo-saved-row>p{flex-basis:100%;font-size:calc(13px * var(--qz-scale, 1))}.qz-header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}.qz-header>.qz-workspace{justify-self:end}@container qz-app (max-width: 860px){.qz-header{display:flex}}.qz-success{display:flex;align-items:center;gap:7px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--qz-ok) 45%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-ok) 9%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1))}.qz-success .qz-icon{color:var(--qz-ok)}.qz-notice-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}.qz-form-hint,.qz-field-hint{font-size:calc(12px * var(--qz-scale, 1));font-weight:400}.qz-todo-heading{color:var(--qz-muted);font-size:.9em}@media (pointer: coarse){.qz-board-hint{display:none}}', gf = ".qz-notes-layout{display:grid;grid-template-columns:minmax(190px,1fr) minmax(0,3fr);gap:14px;align-items:start}.qz-note-browser,.qz-note-editor,.qz-note-create{display:grid;gap:12px;padding:14px}.qz-note-browser{max-height:72vh;overflow:auto}.qz-note-browser-heading{display:flex;align-items:center;gap:8px;min-width:0;font-size:calc(15px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-note-browser-icon{display:inline-flex;flex:none;color:var(--qz-accent)}.qz-note-pins{display:grid;gap:5px}.qz-note-pins h4{margin:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-note-create{grid-template-columns:minmax(0,1fr) auto;align-items:end}.qz-note-create .qz-error{grid-column:1 / -1}.qz-note-tree{display:grid;gap:3px;padding:0;list-style:none}.qz-note-tree .qz-note-tree{margin-inline-start:10px}.qz-note-tree :is(summary,button){width:100%;min-height:32px;padding:5px 7px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-tree :is(summary,button){display:flex;align-items:center;gap:7px}.qz-note-tree summary{list-style:none}.qz-note-tree summary::-webkit-details-marker{display:none}.qz-note-tree-arrow{display:flex;flex:none;transform:rotate(-90deg)}.qz-note-tree details[open]>summary>.qz-note-tree-arrow{transform:none}.qz-note-tree-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-tree :is(summary,button):hover{background:var(--qz-elevated)}.qz-note-tree button[aria-current=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-note-toolbar{gap:8px}.qz-note-toolbar-file{display:flex;flex:1 1 18ch;align-items:center;gap:6px;min-width:0}.qz-note-toolbar-file .qz-path{min-width:0}.qz-note-toolbar .qz-note-pin-button{flex:none;padding-inline:8px}.qz-note-pin-button[aria-pressed=true]{color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-note-column{width:100%;max-width:800px;margin-inline:auto;padding-inline:20px}.qz-note-column-narrow{max-width:620px}.qz-note-column-wide{max-width:1000px}.qz-note-column-full{max-width:none}.qz-note-text,.qz-note-block-text{resize:vertical;font:400 var(--qz-note-raw-size, 16px)/var(--qz-note-line-height, 1.55) var(--mono, ui-monospace, monospace)}.qz-app:has(.qz-notes-tab:not([hidden]) .qz-note-source),.qz-content:has(>.qz-notes-tab:not([hidden]) .qz-note-source),.qz-notes-tab:has(.qz-note-source),.qz-notes-view:has(.qz-note-source),.qz-note-editor:has(.qz-note-source),.qz-note-source{display:flex;flex:1;flex-direction:column}.qz-notes-layout:has(.qz-note-source){flex:1}.qz-note-split:has(.qz-note-source){flex:1}.qz-note-main:has(.qz-note-source){display:flex;flex-direction:column;gap:12px}.qz-note-editor:has(.qz-note-source){align-self:stretch}.qz-note-text{flex:1 0 auto;min-height:360px}.qz-note-message{font-size:calc(12px * var(--qz-scale, 1))}.qz-note-message:empty{display:none}.qz-note-save-status{white-space:nowrap;min-inline-size:16ch;text-align:end}.qz-note-save-status:empty{display:inline-block}@media (max-width: 640px){.qz-note-save-status{min-inline-size:0}.qz-note-save-status:empty{display:none}}.qz-note-pin-button[aria-disabled=true]{opacity:.55;cursor:default}.qz-notes-rendered{min-width:0;min-height:360px;padding-block:14px 32px;font:400 var(--qz-note-text-size, 16px)/var(--qz-note-line-height, 1.55) var(--qz-note-font, var(--font-body, sans-serif));overflow-wrap:anywhere}.qz-notes-rendered :is(p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6){margin:0 0 .9em}.qz-notes-rendered :is(ul,ol){padding-inline-start:1.5em}.qz-notes-rendered :is(code,pre){font-family:var(--mono, ui-monospace, monospace);font-size:.9em}.qz-notes-rendered pre code{font-size:inherit}.qz-notes-rendered pre{overflow-x:auto;padding:10px;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-elevated)}.qz-notes-rendered blockquote{padding:6px 12px;border-inline-start:3px solid var(--qz-border)}.qz-notes-rendered blockquote>:last-child{margin-block-end:0}.qz-notes-rendered :not(pre)>code{padding:.1em .3em;border-radius:4px;background:var(--qz-elevated)}.qz-notes-rendered :is(.hljs-keyword,.hljs-selector-tag,.hljs-meta){color:color-mix(in srgb,var(--qz-accent) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-string,.hljs-regexp){color:color-mix(in srgb,var(--qz-ok) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-number,.hljs-literal,.hljs-variable){color:color-mix(in srgb,var(--qz-warning) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-title,.hljs-attr,.hljs-built_in,.hljs-attribute){color:color-mix(in srgb,var(--qz-info) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-comment,.hljs-quote){color:var(--qz-muted);font-style:italic}.qz-notes-rendered table{display:block;border-collapse:collapse;overflow-x:auto}.qz-notes-rendered :is(th,td){padding:5px 8px;border:1px solid var(--qz-border)}.qz-notes-rendered a{color:var(--qz-link)}.qz-note-task{list-style:none}.qz-note-task-checkbox{accent-color:var(--qz-accent);margin-inline:0 .25em}.qz-note-task-completed>.qz-note-task-text,.qz-note-task-completed>p>.qz-note-task-text{color:var(--qz-muted);text-decoration:line-through}.qz-note-block{position:relative;display:flow-root}.qz-note-block-content{cursor:text}.qz-note-block .qz-note-edit-block{position:absolute;inset-block-start:0;inset-inline-end:-20px;min-height:24px;width:24px;padding:2px;color:var(--qz-muted);opacity:0}.qz-note-block:hover .qz-note-edit-block,.qz-note-edit-block:focus-visible{opacity:1}.qz-note-block-editor{display:grid;gap:6px;margin-block-end:.9em}.qz-note-block-editor .qz-actions{justify-content:end}.qz-block-hint{margin-inline-end:auto}.qz-wikilink{max-width:100%;padding:0;border:0;background:transparent;color:var(--qz-link);font:inherit;text-align:start;text-decoration:underline;overflow-wrap:anywhere;cursor:pointer}.qz-note-backlinks{border-top:1px solid var(--qz-border);padding-top:12px}.qz-note-backlinks h3{margin:0 0 6px;font-size:calc(14px * var(--qz-scale, 1))}.qz-note-backlinks ul{display:grid;gap:4px;margin:0;padding-inline-start:1.25em}.qz-note-image{color:var(--qz-muted)}.qz-notes-back{display:none;justify-self:start}.qz-note-split{display:grid;gap:12px;min-width:0}.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr) minmax(240px,340px)}.qz-note-main{display:grid;gap:12px;align-content:start;min-width:0}.qz-tag{display:inline;padding:0 .35em;border:0;border-radius:999px;background:var(--qz-accent-soft);color:color-mix(in srgb,var(--qz-accent) 70%,var(--qz-text));font:inherit;font-size:.92em;white-space:nowrap}button.qz-tag{cursor:pointer}button.qz-tag:hover{background:color-mix(in srgb,var(--qz-accent) 22%,transparent)}button.qz-tag:focus-visible{outline:2px solid var(--qz-accent);outline-offset:1px}a .qz-tag{background:transparent;color:inherit;padding:0}.qz-note-tag-filter{display:flex;align-items:end;gap:6px}.qz-note-tag-filter .qz-field{flex:1}.qz-suggest{position:fixed;z-index:50;min-width:220px;max-width:min(420px,calc(100vw - 16px));max-height:260px;margin:0;padding:4px;overflow-y:auto;list-style:none;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated, var(--qz-surface));box-shadow:0 6px 20px #0000002e}.qz-suggest-option{display:flex;align-items:baseline;gap:8px;min-width:0;padding:4px 8px;border-radius:5px;cursor:pointer}.qz-suggest-option[aria-selected=true]{background:var(--qz-accent-soft)}.qz-suggest-label{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-suggest-detail{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:calc(12px * var(--qz-scale, 1))}.qz-find-bar{display:flex;flex-wrap:wrap;align-items:end;gap:8px;padding:8px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated)}.qz-find-field{flex:1 1 160px}.qz-find-count{align-self:center;min-width:7ch;font-size:calc(12px * var(--qz-scale, 1))}.qz-find-options{align-items:center}.qz-find-note{flex-basis:100%;margin:0;font-size:calc(12px * var(--qz-scale, 1))}.qz-note-history{display:grid;gap:10px;align-content:start;align-self:start;min-width:0;padding:10px}.qz-note-history-heading{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-note-history-heading h3{margin:0;font-size:calc(14px * var(--qz-scale, 1))}.qz-version-list{display:grid;gap:4px;max-height:40vh;margin:0;padding:0;overflow-y:auto;list-style:none}.qz-version{display:grid;gap:2px;width:100%;padding:6px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);font:inherit;text-align:start;cursor:pointer}.qz-version:hover{background:var(--qz-elevated)}.qz-version[aria-pressed=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-version-head{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.qz-version-source{font-weight:600}.qz-version-badge{padding:0 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(11px * var(--qz-scale, 1))}.qz-version-time,.qz-version-summary{font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-version-caption{margin:0;font-size:calc(12px * var(--qz-scale, 1))}.qz-version-detail{min-width:0}.qz-properties{display:grid;gap:6px;padding-block:8px 0;border-bottom:1px solid var(--qz-border)}.qz-properties-toggle{display:inline-flex;align-items:center;gap:6px;justify-self:start;padding:2px 4px;border:0;background:transparent;color:var(--qz-text);font:inherit;font-weight:600;cursor:pointer}.qz-properties-toggle .qz-note-tree-arrow{transform:rotate(-90deg)}.qz-properties-toggle .qz-note-tree-arrow[data-open]{transform:none}.qz-properties-body{display:grid;gap:8px;padding-block-end:10px}.qz-properties-table{width:100%;border-collapse:collapse}.qz-properties-table th,.qz-properties-table td{padding:3px 6px;vertical-align:middle;text-align:start}.qz-properties-table th{width:28%;color:var(--qz-muted);font-weight:400;overflow-wrap:anywhere}.qz-properties-actions{width:32px}.qz-property-value{width:100%;min-height:28px;padding:2px 6px;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--qz-text);font:inherit;text-align:start;overflow-wrap:anywhere;cursor:text}.qz-property-value:hover{border-color:var(--qz-border)}.qz-property-text{padding-inline:6px;overflow-wrap:anywhere}.qz-property-edit{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.qz-property-edit>.qz-input{flex:1 1 140px}.qz-property-chips{display:inline-flex;flex-wrap:wrap;gap:4px}.qz-property-chip{display:inline-flex;align-items:center;gap:2px;padding:0 8px;border-radius:999px;background:var(--qz-elevated);border:1px solid var(--qz-border)}.qz-property-chip-remove{display:inline-flex;padding:0;border:0;background:transparent;color:var(--qz-muted);cursor:pointer}.qz-property-chip-remove .qz-icon{width:12px;height:12px}.qz-property-status{max-width:260px}.qz-property-add{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-property-add .qz-field{flex:1 1 120px}.qz-property-add [role=alert]{flex-basis:100%;margin:0}.qz-move-dialog{width:min(640px,calc(100vw - 32px))}.qz-move-dialog p{margin:0}.qz-move-preview{max-height:30vh;margin:0;padding-inline-start:20px;overflow-y:auto;overflow-wrap:anywhere}@container qz-app (max-width: 900px){.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr)}}@container qz-app (max-width: 680px){.qz-notes-layout,.qz-note-create{grid-template-columns:minmax(0,1fr)}.qz-notes-layout:has(.qz-note-source){grid-template-rows:auto 1fr}.qz-note-browser{max-height:none}.qz-notes-layout[data-note-open]>.qz-note-browser{display:none}.qz-notes-layout[data-note-open]>.qz-notes-back{display:inline-flex}}", mf = '.qz-settings{display:grid;align-content:start;gap:20px;width:100%;max-width:1100px;min-width:0;margin-inline:auto;container:qz-settings / inline-size}.qz-settings .qz-settings-grid,.qz-settings-fields{display:grid;align-items:start;gap:20px}.qz-settings-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))}.qz-settings-grid[data-empty]{align-items:start}.qz-settings-header{position:sticky;inset-block-start:0;z-index:2;padding-block:8px;background:var(--qz-canvas)}.qz-settings-header,.qz-settings-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.qz-settings-header{justify-content:space-between}.qz-settings-saved{font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-nav .qz-button[aria-current=true]{border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-onboarding{display:grid;gap:8px;padding-inline-start:20px;margin-block:0}.qz-settings-panel{display:grid;gap:12px;padding:16px}.qz-settings-panel .qz-settings-heading{justify-content:space-between}.qz-settings-panel .qz-settings-heading .qz-button{min-height:32px}.qz-settings-color-field{display:grid;gap:8px;min-width:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-color-mode{display:flex;align-items:end;gap:6px;min-width:0}.qz-settings-color-mode .qz-field{flex:1}.qz-settings-color-field input[type=color]{flex:none;width:40px;padding:4px;cursor:pointer}.qz-color-swatches{display:flex;flex-wrap:wrap;gap:7px}.qz-color-swatches button{width:32px;height:32px;padding:0;border:1px solid var(--qz-border);border-radius:8px;cursor:pointer}.qz-color-swatches button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px #000}.qz-settings-panel-preview{display:grid;gap:8px;min-width:0;padding:16px 20px;border:1px solid var(--qz-border);border-radius:8px;color:var(--qz-preview-text);background:var(--qz-preview-background);font-family:var(--qz-note-font, var(--font-body, sans-serif));font-size:var(--qz-note-text-size);line-height:var(--qz-note-line-height)}.qz-settings-panel-preview[data-preview-theme=light]{--qz-preview-background: #fff;--qz-preview-text: #20232a}.qz-settings-panel-preview[data-preview-theme=dark]{--qz-preview-background: #17191e;--qz-preview-text: #ececf0}.qz-settings-panel-preview>span{font-size:calc(13px * var(--qz-scale, 1))}@container qz-settings (min-width: 760px){.qz-settings .qz-settings-grid{grid-template-columns:minmax(0,1fr) minmax(260px,330px)}.qz-settings .qz-settings-grid[data-empty]{grid-template-columns:repeat(2,minmax(0,1fr))}}.qz-settings .qz-settings-folders,.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder,.qz-settings .qz-settings-migration,.qz-settings .qz-settings-notice{display:grid;min-width:0;gap:12px}.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder{padding:16px}.qz-settings .qz-settings-add p{margin-block-start:4px}.qz-settings .qz-settings-add .qz-input{width:100%}.qz-settings .qz-settings-add>.qz-button{justify-self:start}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-folder-controls,.qz-settings .qz-settings-actions,.qz-settings .qz-settings-check{display:flex;align-items:center}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-check{gap:10px}.qz-settings .qz-settings-heading h3,.qz-settings .qz-settings-add h3,.qz-settings .qz-settings-folder h4{margin:0;color:var(--qz-text);font-size:calc(15px * var(--qz-scale, 1));font-weight:650}.qz-settings .qz-settings-count{padding:1px 7px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-settings .qz-settings-folder-icon{display:grid;flex:none;width:36px;height:36px;place-items:center;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-settings .qz-settings-folder-identity>div{display:grid;min-width:0;gap:3px;overflow-wrap:anywhere}.qz-settings .qz-settings-folder-controls{justify-content:space-between;flex-wrap:wrap;gap:8px 12px;padding-block-start:10px;border-top:1px solid var(--qz-border)}.qz-settings .qz-settings-actions{flex-wrap:wrap;gap:4px}.qz-settings .qz-settings-check{min-height:32px;font-size:calc(13px * var(--qz-scale, 1));cursor:pointer}.qz-settings .qz-settings-check input{flex:none;accent-color:var(--qz-accent)}.qz-settings .qz-settings-toggle{display:inline-grid;align-items:center;justify-items:start;-webkit-appearance:none;-moz-appearance:none;appearance:none;width:34px;height:20px;padding:2px;margin:0;border:1px solid var(--qz-muted);border-radius:999px;background:var(--qz-elevated);cursor:inherit}.qz-settings .qz-settings-toggle:before{width:12px;height:12px;border-radius:50%;background:var(--qz-muted);content:""}.qz-settings .qz-settings-toggle:checked{justify-items:end;border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-settings .qz-settings-toggle:checked:before{background:var(--qz-accent)}.qz-settings .qz-settings-toggle:disabled{opacity:.6;cursor:default}@media (forced-colors: active){.qz-settings .qz-settings-toggle{display:inline-block;-webkit-appearance:auto;-moz-appearance:auto;appearance:auto;width:16px;height:16px}}.qz-settings .qz-settings-migration,.qz-settings .qz-settings-result{padding:12px;border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-canvas);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings .qz-settings-migration{gap:6px}.qz-settings .qz-settings-notice{gap:8px;overflow-wrap:anywhere}.qz-settings .qz-settings-migration-files{max-height:200px;margin:0;padding-inline-start:20px;overflow-y:auto;list-style:disc}.qz-settings .qz-button[data-destructive]{color:var(--qz-danger)}.qz-settings-disclosure{border-top:1px solid var(--qz-border);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-disclosure>summary{padding-block:8px;font-weight:650;cursor:pointer}.qz-column-list{display:grid;gap:8px;padding:0;list-style:none}.qz-column-row{display:flex;flex-wrap:wrap;align-items:end;gap:6px 10px}.qz-column-row .qz-field{flex:1 1 140px}.qz-column-row .qz-field>span{overflow-wrap:anywhere}.qz-column-row .qz-input,.qz-agent-prompt{width:100%}.qz-column-row .qz-settings-actions{align-items:end}.qz-column-row>.qz-stack{flex:1 1 160px;gap:4px}.qz-settings-board-folder h4{margin-block:0 6px}.qz-settings-panel h4{margin-block:8px 0}', ct = [
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "tasks", label: "Tasks", icon: "board" },
  { id: "todos", label: "TODOs", icon: "checklist" },
  { id: "notes", label: "Notes", icon: "note" },
  { id: "settings", label: "Settings", icon: "settings" }
], Ir = { small: "14px", medium: "16px", large: "19px" }, bf = { compact: 1.45, normal: 1.65, relaxed: 1.9 }, vf = { chat: "Back to Chat", tasks: "Back to board", todos: "Back to TODOs" };
function xf() {
  const e = Cs(), { preferences: t, status: n, ready: a, update: r } = uf(e), [i, o] = A(null), [s, c] = A(null), [d, h] = A(null), [u, f] = A(null), [g, m] = A(null), [k, b] = A(0), [v, q] = A({}), [y, w] = A(/* @__PURE__ */ new Set()), E = X(!1), z = X(null);
  se(() => {
    let H = !1, ze = !1, le;
    const O = async () => {
      if (!(H || ze)) {
        ze = !0, clearTimeout(le);
        try {
          const ae = await De(Wr(e));
          H || m(ae);
        } catch {
          H || (le = setTimeout(() => void O(), 3e3));
        } finally {
          ze = !1;
        }
      }
    };
    return O(), window.addEventListener("focus", O), () => {
      H = !0, clearTimeout(le), window.removeEventListener("focus", O);
    };
  }, [e, k]);
  const D = i ?? (t.startOn === "last" ? t.lastTab : t.startOn);
  D === "chat" && (E.current = !0);
  const _ = (g == null ? void 0 : g.filter((H) => H.companion)) ?? [], N = _.find((H) => H.id === t.workspaceId) ?? _[0], x = D === "notes" && d ? _.find((H) => H.id === d.workspaceId) ?? N : N, R = x ? t.folderAppearance[x.id] : void 0, $ = (x == null ? void 0 : x.id) ?? null, L = t.appearance, T = {
    "--qz-accent-override": ht(t.accent),
    "--qz-accent-foreground": zl(t.accent),
    "--qz-note-heading-color": ht(L.headingColor),
    "--qz-note-line-color": ht(L.lineColor),
    "--qz-note-text-size": Ir[t.noteTextSize],
    "--qz-note-raw-size": Ir[t.rawTextSize],
    "--qz-note-line-height": bf[t.noteLineHeight],
    "--qz-note-font": t.noteFont === "mono" ? "var(--mono, ui-monospace, monospace)" : void 0
  }, M = D === "settings" ? s === "board" : !(D === "todos" && t.todoScope === "all"), C = (H) => {
    o(H), H !== "notes" && (h(null), f(null)), r({ lastTab: H });
  }, P = (H) => {
    var ze, le;
    return (le = (ze = z.current) == null ? void 0 : ze.querySelector(`#qz-tab-${H}`)) == null ? void 0 : le.focus();
  }, I = (H) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(H.key)) return;
    H.preventDefault();
    const ze = ct.findIndex((O) => O.id === D), le = H.key === "Home" ? ct[0] : H.key === "End" ? ct[ct.length - 1] : ct[(ze + (H.key === "ArrowRight" ? 1 : ct.length - 1)) % ct.length];
    C(le.id), P(le.id);
  }, K = (H) => {
    c(H), C("settings"), P("settings");
  }, V = (H) => {
    (D === "chat" || D === "tasks" || D === "todos") && f({ tab: D, workspaceId: t.workspaceId }), h(H), C("notes"), P("notes");
  }, Y = () => {
    u && (r({ workspaceId: u.workspaceId }), C(u.tab), P(u.tab));
  }, te = (H) => {
    h(null), r({ workspaceId: H });
  }, de = (H, ze = null) => {
    te(H.id), ze !== null && q((le) => ({ ...le, [H.uid]: ze })), C("chat"), P("chat");
  }, pe = (H, ze) => q((le) => {
    if (le[H] !== ze) return le;
    const { [H]: O, ...ae } = le;
    return ae;
  }), me = () => K("folders");
  return /* @__PURE__ */ p(
    "div",
    {
      className: "qz-app",
      "data-note-heading-lines": L.headingLines,
      style: T,
      "data-contrast": t.highContrast ? "high" : void 0,
      "data-motion": t.motion,
      "data-interface-text": t.largerInterfaceText ? "large" : void 0,
      "data-accent": t.accent !== "theme" ? "custom" : void 0,
      children: [
        /* @__PURE__ */ l("style", { children: hf }),
        /* @__PURE__ */ l("style", { children: pf }),
        /* @__PURE__ */ l("style", { children: ff }),
        /* @__PURE__ */ l("style", { children: gf }),
        /* @__PURE__ */ l("style", { children: mf }),
        /* @__PURE__ */ p("header", { className: "qz-header", children: [
          /* @__PURE__ */ p("div", { className: "qz-brand", children: [
            /* @__PURE__ */ l("span", { className: "qz-mark", children: /* @__PURE__ */ l(ne, { name: "gem" }) }),
            /* @__PURE__ */ l("h1", { children: "Quartizo" })
          ] }),
          /* @__PURE__ */ l("div", { className: "qz-tabs", ref: z, role: "tablist", "aria-label": "Quartizo", onKeyDown: I, children: ct.map((H) => /* @__PURE__ */ p(
            "button",
            {
              id: `qz-tab-${H.id}`,
              type: "button",
              role: "tab",
              "aria-selected": D === H.id,
              "aria-controls": "qz-panel",
              tabIndex: D === H.id ? 0 : -1,
              onClick: () => C(H.id),
              children: [
                /* @__PURE__ */ l(ne, { name: H.icon }),
                H.label
              ]
            },
            H.id
          )) }),
          M && /* @__PURE__ */ p("label", { className: "qz-workspace qz-inline-field", children: [
            (R == null ? void 0 : R.color) && R.color !== "theme" && /* @__PURE__ */ l(
              "span",
              {
                "aria-hidden": "true",
                className: "qz-folder-dot",
                style: { backgroundColor: ht(R.color) }
              }
            ),
            /* @__PURE__ */ l("span", { children: "Workspace" }),
            /* @__PURE__ */ p(
              "select",
              {
                className: "qz-input",
                value: $ ?? "",
                disabled: !_.length || !a,
                onChange: (H) => te(Number(H.currentTarget.value)),
                children: [
                  !x && /* @__PURE__ */ l("option", { value: "", children: g === null ? "Loading folders…" : "No folders connected" }),
                  _.map((H) => {
                    var le;
                    const ze = (le = t.folderAppearance[H.id]) == null ? void 0 : le.emoji;
                    return /* @__PURE__ */ l("option", { value: H.id, children: ze ? `${ze} ${H.name}` : H.name }, H.id);
                  })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ p("div", { className: "qz-content", id: "qz-panel", role: "tabpanel", "aria-labelledby": `qz-tab-${D}`, children: [
          n === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-notice qz-preference-notice", role: "status", children: "Quartizo can’t save preferences. Changes are kept until you close or reload this page." }),
          /* @__PURE__ */ p(Se, { children: [
            E.current && /* @__PURE__ */ l("div", { hidden: D !== "chat", children: /* @__PURE__ */ l(
              ml,
              {
                api: e,
                active: D === "chat",
                ready: a,
                workspaces: g && _,
                workspaceId: (N == null ? void 0 : N.id) ?? null,
                conversations: t.conversations,
                onPreferencesChange: r,
                notes: v,
                onNoteDone: pe,
                unsavedNotes: y,
                onOpenNote: V,
                onSettings: me
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: D !== "tasks", children: /* @__PURE__ */ l(
              wl,
              {
                api: e,
                active: D === "tasks",
                workspaceId: (N == null ? void 0 : N.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: me,
                onBoardSettings: () => K("board"),
                onOpenNote: V,
                onAskChat: de
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: D !== "todos", children: /* @__PURE__ */ l(
              Tl,
              {
                api: e,
                active: D === "todos",
                workspaceId: (N == null ? void 0 : N.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: me,
                onOpenNote: V
              }
            ) }),
            /* @__PURE__ */ p("div", { className: "qz-notes-tab", hidden: D !== "notes", children: [
              u && /* @__PURE__ */ p("button", { className: "qz-button qz-return", type: "button", "data-variant": "quiet", onClick: Y, children: [
                /* @__PURE__ */ l(ne, { name: "back" }),
                vf[u.tab]
              ] }),
              /* @__PURE__ */ l(
                Wp,
                {
                  api: e,
                  active: D === "notes",
                  workspaceId: $,
                  request: d,
                  preferences: t,
                  onPreferencesChange: r,
                  onSettings: me,
                  onAskChat: de,
                  onUnsavedChange: w
                }
              )
            ] }),
            D === "settings" && /* @__PURE__ */ l(
              ef,
              {
                api: e,
                preferences: t,
                onPreferencesChange: r,
                status: n,
                section: s,
                onSectionChange: c,
                workspaceId: $,
                onWorkspaceChange: te,
                onWorkspacesChanged: () => b((H) => H + 1)
              }
            )
          ] })
        ] })
      ]
    }
  );
}
export {
  xf as default
};
