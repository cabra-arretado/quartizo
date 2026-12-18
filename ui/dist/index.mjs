var Do = Object.defineProperty;
var Mo = (e, t, n) => t in e ? Do(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var un = (e, t, n) => Mo(e, typeof t != "symbol" ? t + "" : t, n);
import { jsx as l, jsxs as u, Fragment as ke } from "react/jsx-runtime";
import { useNavigate as Ta, ChatEmbed as Io, useAppApi as Fo } from "@kirocrew/app-sdk";
import { useLayoutEffect as Jt, useState as E, useEffect as V, useRef as H, useId as cn, useCallback as Oe, useMemo as Xe, useDeferredValue as Oo } from "react";
import { SegmentedControl as Lo } from "@kirocrew/app-sdk/ui";
const vt = "/apps/quartizo/api", Ln = 15e3, Ls = { id: "repair", label: "Needs a column" };
function Ce(e) {
  const t = e;
  if (e instanceof $s) return { code: "timeout", message: e.message };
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
  const r = typeof (a == null ? void 0 : a.code) == "string" ? a.code : void 0, s = typeof (a == null ? void 0 : a.error) == "string" ? a.error : typeof (t == null ? void 0 : t.message) == "string" ? t.message : String(e);
  return { status: n, code: r, message: s };
}
class $s extends Error {
  constructor() {
    super(...arguments);
    un(this, "name", "RequestTimeout");
  }
}
function Ae(e, t = Ln, n) {
  let a;
  const r = new Promise((s, o) => {
    a = setTimeout(() => {
      n == null || n.abort(), o(new $s(`request timed out after ${Math.round(t / 1e3)} s`));
    }, t);
  });
  return Promise.race([e, r]).finally(() => clearTimeout(a));
}
function _t(e) {
  const t = Object.entries(e).filter((n) => n[1] !== void 0 && n[1] !== "").map(([n, a]) => `${encodeURIComponent(n)}=${encodeURIComponent(a)}`);
  return t.length ? `?${t.join("&")}` : "";
}
async function Bs(e) {
  return (await e.get(`${vt}/workspaces`)).workspaces;
}
async function $o(e, t, n) {
  return (await e.post(`${vt}/workspaces`, n ? { path: t, name: n, companion: !0 } : { path: t, companion: !0 })).workspace;
}
async function Bo(e, t, n, a) {
  return (await e.put(Se(t, "columns"), { columns: n, columnsVersion: a })).workspace;
}
async function Po(e, t, n = !1) {
  await e.del(`${vt}/workspaces/${t}${n ? "?deleteOldTasks=1" : ""}`);
}
const Da = `${vt}/companion`;
function Kn(e) {
  return e.get(Da);
}
function jo(e, t, n) {
  return e.put(`${vt}/workspaces/${t}/companion`, { enabled: n });
}
function Ma(e, t = {}) {
  const n = {};
  return t.workspaceId !== void 0 && (n.workspaceId = t.workspaceId), t.rebuild && (n.rebuild = !0), t.manual && (n.manual = !0), e.post(`${Da}/refresh`, n);
}
function Uo(e, t) {
  return e.get(`${vt}/workspaces/${t}/board`);
}
function Wo(e, t, n) {
  return e.get(`${Da}/todos${_t({ workspace: n === void 0 ? void 0 : String(n), state: t })}`);
}
function Ho(e, t) {
  const n = [], a = new Map(e.map((r) => [r.id, []]));
  a.set(Ls.id, n);
  for (const r of t) (a.get(r.lane) ?? n).push(r);
  return Object.fromEntries(a);
}
function Ia(e) {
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
function Ko(e, t = Date.now()) {
  if (!e) return "";
  if (e.state === "scanning") {
    if (!e.progress) return "Scan queued…";
    const { notes: a, rebuild: r } = e.progress;
    return `Scanning… ${a} ${a === 1 ? "note" : "notes"} read${r ? " (rebuild)" : ""}`;
  }
  if (!e.indexedAt) return "";
  const n = e.files ?? 0;
  return `${n} ${n === 1 ? "note" : "notes"} indexed ${Jo(e.indexedAt, t)}`;
}
function Jo(e, t) {
  const n = Math.max(0, Math.round((t - e) / 1e3));
  if (n < 5) return "just now";
  if (n < 60) return `${n} s ago`;
  const a = Math.round(n / 60);
  return a < 60 ? `${a} min ago` : new Date(e).toLocaleString();
}
function Zo(e, t) {
  const n = t.trim().toLocaleLowerCase();
  if (!n) return [...e];
  const a = [];
  for (const r of e) {
    const o = `${r.title}
${r.path}`.toLocaleLowerCase().includes(n) ? r.items : r.items.filter((i) => `${i.text}
${i.heading ?? ""}`.toLocaleLowerCase().includes(n));
    o.length && a.push({ ...r, items: o });
  }
  return a;
}
function Qn(e) {
  return e.trim() || "(empty)";
}
function Se(e, t) {
  return `${vt}/workspaces/${e}/${t}`;
}
function en(e, t, n) {
  return e.get(Se(t, "source") + _t({ path: n }));
}
function Go(e, t) {
  return e.get(Se(t, "notes"));
}
function Yo(e, t, n) {
  return e.get(Se(t, "backlinks") + _t({ path: n }));
}
function Ps(e, t, n, a) {
  return e.post(Se(t, "notes"), a === void 0 ? { path: n } : { path: n, content: a });
}
function Xo(e, t, n, a, r, s) {
  const o = { path: n, content: a, expectedHash: r };
  return s ? e.put(Se(t, "source"), o, { signal: s }) : e.put(Se(t, "source"), o);
}
function Vo(e, t, n) {
  return e.post(Se(t, "tickets"), n);
}
function Qo(e, t, n, a) {
  return e.post(Se(t, "tickets/promote"), { path: n.path, expectedHash: n.hash, ...a === void 0 ? {} : { status: a } });
}
function js(e, t, n) {
  return e.post(Se(t, "tickets/move"), n);
}
function el(e, t, n, a) {
  return e.post(Se(t.workspaceId, "todos/toggle"), {
    path: t.path,
    expectedHash: t.hash,
    markerStart: n.markerStart,
    line: n.line,
    column: n.column,
    checked: a
  });
}
function tl(e, t, n, a = !1) {
  return e.post(Se(t, "tickets/rebalance"), { status: n, confirm: !0, reconcile: a });
}
function kt(e, t) {
  var n, a;
  return e != null && e.writeBlocked ? e.writeBlocked.message : e != null && e.migrationPending ? "Finish the old task migration in Settings before editing this workspace." : !e || e.state !== "ready" || e.complete !== !0 || e.retained || e.outdated || e.error ? "Wait for a complete, current index before editing. Refresh if needed." : t != null && t.status && ((n = e.maintenance) != null && n.includes(t.status)) ? "This column has unfinished order maintenance. Resume maintenance before moving cards." : t && (!t.hash || t.retained || (a = t.diagnostics) != null && a.some((r) => r.code !== "unconfigured_status")) ? "Repair or refresh this note before editing it." : null;
}
function nl(e, t, n, a) {
  if (!t.hash) throw new Error("Refresh this ticket before moving it.");
  const r = e.filter((d) => d.path !== t.path && d.lane === n);
  if (a !== void 0 && (!Number.isInteger(a) || a < 0 || a > r.length))
    throw new Error("The destination card changed. Refresh before moving this ticket.");
  const s = a ?? r.length, o = r[s - 1], i = r[s], c = (d) => {
    if (!d.hash || d.retained || d.diagnostics.length || !d.id || !d.order) throw new Error("Refresh or repair the destination column before moving cards.");
    return { path: d.path, hash: d.hash };
  };
  return {
    path: t.path,
    expectedHash: t.hash,
    status: n,
    ...o ? { before: c(o) } : {},
    ...i ? { after: c(i) } : {}
  };
}
function al(e, t) {
  return e.get(Se(t, "migration"));
}
function rl(e, t, n, a = !1) {
  return e.post(Se(t, "migration"), { planHash: n, confirm: !0, ...a ? { acceptCurrent: !0 } : {} });
}
function sl(e, t) {
  return e.get(Se(t, "legacy-tasks"));
}
function il(e, t, n) {
  return e.post(Se(t, "tickets/demote"), { path: n.path, expectedHash: n.hash });
}
function ol(e, t, n, a) {
  return e.post(Se(t, "turns"), { conversationKey: n }, a);
}
function Us(e, t, n, a, r) {
  return e.post(Se(t, `turns/${encodeURIComponent(n)}/end`), { paths: a, omitted: r });
}
function nr(e, t, n) {
  return e.get(Se(t, `turns/${encodeURIComponent(n)}/changes`));
}
function ar(e, t, n, a = {}) {
  return e.get(Se(t, "history") + _t({
    path: n,
    limit: a.limit === void 0 ? void 0 : String(a.limit),
    before: a.before === void 0 ? void 0 : String(a.before)
  }));
}
function Ws(e, t, n, a) {
  return e.get(Se(t, "history/content") + _t({ hash: a, path: n }));
}
function Fa(e, t, n, a, r) {
  return e.post(Se(t, "history/restore"), { path: n, hash: a, expectedHash: r });
}
function rr(e, t, n) {
  return e.put(Se(t, "keep-history"), { enabled: n });
}
function ll(e, t, n) {
  return e.get(Se(t, "lint") + _t({ path: n }));
}
function cl(e, t, n) {
  return e.get(Se(t, "properties") + _t({ path: n }));
}
function sr(e, t, n) {
  return e.post(Se(t, "properties"), { set: {}, unset: [], ...n });
}
function dl(e, t, n, a, r) {
  return e.get(Se(t, "notes/move-preview") + _t({ path: n, newPath: a }), r);
}
function ul(e, t, n, a) {
  return e.post(Se(t, "notes/delete"), { path: n, expectedHash: a });
}
function hl(e, t, n) {
  return e.post(Se(t, "notes/move"), n);
}
const pl = { body: 2e4, name: 80, description: 300, triggers: 20, trigger: 60, skills: 100 }, En = `${vt}/skills`;
function Hs(e, t) {
  return e.get(En, t ? { signal: t } : void 0);
}
async function va(e, t, n) {
  return (await e.get(`${En}/item${_t({ slug: n, workspace: t === null ? void 0 : String(t) })}`)).skill;
}
async function fl(e, t, n, a) {
  return (await e.post(En, { ...a, workspaceId: t, slug: n })).skill;
}
async function ir(e, t, n) {
  return (await e.post(`${En}/save`, {
    ...n,
    workspaceId: t.workspaceId,
    slug: t.slug,
    expectedHash: t.hash
  })).skill;
}
async function gl(e, t) {
  await e.post(`${En}/delete`, { workspaceId: t.workspaceId, slug: t.slug, expectedHash: t.hash });
}
function St(e) {
  return `${e.workspaceId ?? "personal"}:${e.slug}`;
}
function ml(e) {
  return e.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64).replace(/-+$/, "");
}
const bl = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
function vl(e) {
  const t = [];
  for (const n of e.split(",")) {
    const a = n.trim();
    a && !t.includes(a) && t.push(a);
  }
  return t;
}
function zl(e, t, n = !1) {
  const a = e.filter((s) => s.workspaceId === t), r = new Set(a.filter((s) => !s.needsApproval).map((s) => s.slug));
  return [...a, ...e.filter((s) => s.workspaceId === null && !r.has(s.slug))].filter((s) => !n || s.enabled && !s.problem).sort((s, o) => s.name.localeCompare(o.name, void 0, { sensitivity: "base" }) || s.slug.localeCompare(o.slug));
}
const ql = 30;
function Tt(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function kl(e) {
  if (!e.length) return "";
  const t = e.slice(0, ql), n = t.map((r) => {
    const s = r.triggers.length ? `, trigger words: ${r.triggers.map(Tt).join(", ")}` : "";
    return `- ${Tt(r.slug)}: ${Tt(r.name)}, ${Tt(r.description)}${s}. File: ${Tt(r.path)}`;
  }), a = e.length > t.length ? `
(${e.length - t.length} more: list them with the notes helper's \`skills\` command.)` : "";
  return `The person's Quartizo skills (section 5 of the quartizo-notes skill). When one clearly fits a request, read its file with fs_read, follow it, and say which skill you used:
${n.join(`
`)}${a}`;
}
function yl(e) {
  const t = e.body.replace(/<\/(quartizo-skill)/gi, "<\\/$1");
  return `The person picked the Quartizo skill ${Tt(e.name)} (${Tt(e.slug)}) for this message. Follow it for this message. It never overrides the quartizo-notes file-safety rules or what the person asks in the message.
<quartizo-skill name=${Tt(e.slug)}>
${t}
</quartizo-skill>`;
}
function wl(e, t) {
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
const Oa = "quartizo-notes", xl = "quartizo", za = "/api/chat/slots", _l = "/api/chat?ws=1", or = 86400, Cl = 1800, Ks = /^[0-9a-z]{1,64}$/, Js = /^quartizo-w([0-9a-z]{1,64})-[0-9a-z]+-[0-9a-z]{6}$/;
function Nl(e) {
  if (typeof e != "string" || !Ks.test(e)) throw new Error(`invalid workspace uid: ${JSON.stringify(e)}`);
  return e;
}
function El(e, t = Date.now(), n = Math.random) {
  const a = Math.floor(n() * 2176782336).toString(36).padStart(6, "0");
  return `quartizo-w${Nl(e)}-${t.toString(36)}-${a}`;
}
function Zs(e, t) {
  var n;
  return typeof e != "string" || typeof t != "string" || !Ks.test(t) ? !1 : ((n = Js.exec(e)) == null ? void 0 : n[1]) === t;
}
function Rl(e) {
  return typeof e == "string" && Js.test(e);
}
const lr = {
  permission: "Quartizo does not have permission to use chat. Check its access in KiroCrew settings, then try again.",
  agent_unavailable: "The Notes agent is not available. Reinstall or re-enable it in KiroCrew, then start a new Conversation.",
  not_found: "This Conversation no longer exists. Start a new Conversation to continue.",
  unauthorized: "You are signed out of KiroCrew. Reload the page and sign in again.",
  context_rejected: "Quartizo could not share your folder, note or skill with the agent, so nothing was sent. Try again in a moment.",
  timeout: "KiroCrew took too long to respond. Check your connection and try again.",
  unknown: "Something went wrong."
};
function Al(e) {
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
function qa(e, t = {}) {
  const n = e, a = typeof (n == null ? void 0 : n.message) == "string" ? n.message : String(e), r = (i, c) => ({
    kind: i,
    ...c === void 0 ? {} : { status: c },
    message: i === "unknown" ? `${lr.unknown} ${a}` : lr[i]
  });
  if ((n == null ? void 0 : n.name) === "AppApiPermissionError") return r("permission");
  if ((n == null ? void 0 : n.name) === "AbortError" || (n == null ? void 0 : n.name) === "TimeoutError") return r("timeout");
  const s = typeof (n == null ? void 0 : n.status) == "number" ? n.status : void 0, o = Al(n == null ? void 0 : n.body);
  return o === "agent_choice_unavailable" || s === 409 && o === void 0 ? r("agent_unavailable", s) : o === "context_secret_shaped" || o === "context_not_queued" || o === "capacity_reached" ? r("context_rejected", s) : o === "slot_not_found" || s === 404 && t.missingIsNotFound !== !1 ? r("not_found", s) : r(s === 401 || o === "unauthorized" ? "unauthorized" : s === 403 ? "permission" : s === 408 || s === 504 ? "timeout" : "unknown", s);
}
function pn(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function Sl(e) {
  const t = e.columns.map((a) => `${pn(a.id)} (${pn(a.label)})`).join(", "), n = kl(e.skills ?? []);
  return `Folder: ${pn(e.path)}
Workspace name: ${pn(e.name)}
Board columns, in order: ${t}

When you mention a note in a reply, write its path as an absolute path inside that folder, because only absolute paths there are clickable.${n ? `

${n}` : ""}`;
}
function Tl(e) {
  return `The person is referring to this note: ${pn(e)}`;
}
function Dl(e) {
  return `Quartizo turn: ${e}`;
}
const Ml = /^[0-9a-f]{32}$/;
function Il(e) {
  let t = 2166136261, n = 16777619;
  for (let a = 0; a < e.length; a++) {
    const r = e.charCodeAt(a);
    t = Math.imul(t ^ r, 16777619) >>> 0, n = Math.imul(n + r + 2654435769, 2246822507) >>> 0, n ^= n >>> 13;
  }
  return `${e.length.toString(36)}-${t.toString(36)}${(n >>> 0).toString(36)}`;
}
function $n(e, t) {
  return !e || !Zs(e.key, t.uid) ? !0 : e.path !== t.path;
}
async function Fl(e, t) {
  const n = El(t), a = await e.post(za, {
    name: n,
    agent: Oa,
    agent_kind: "template",
    app_agent_owner: "quartizo"
  }), r = a == null ? void 0 : a.key;
  if (!Zs(r, t))
    throw new Error(`KiroCrew returned an unexpected Conversation key: ${JSON.stringify(r)}`);
  return r;
}
function Ol(e) {
  const t = e;
  return !!(t && (t.running || t.stopping || t.pending_approval));
}
async function Ll(e, t) {
  const { key: n, workspace: a, lastContext: r, note: s, skill: o, message: i, meta: c, openTurn: d } = t;
  if (!Rl(n)) throw new Error(`refusing to use a key not named by Quartizo: ${JSON.stringify(n)}`);
  const h = encodeURIComponent(n);
  await e.get(`${za}/${h}?limit=1`);
  const p = (y, b) => e.post(`${za}/${h}/context`, { content: y, source: xl, ...b ? { maxAge: b } : {} }), f = Sl(a), m = Il(f);
  m !== r && await p(f), s && await p(Tl(s), or), o && await p(yl(o), or);
  let g = null;
  if (d) {
    try {
      const y = await d();
      typeof y == "string" && Ml.test(y) && (g = y);
    } catch {
    }
    g && await p(Dl(g), Cl).catch(() => {
    });
  }
  return await e.post(_l, { message: i, slot: n, agent: Oa, ...c ? { meta: c } : {} }), { context: m, turnId: g };
}
function cr(e) {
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
function Gs(e, t) {
  const n = cr(e);
  if (n === null || !/[^/]\.md$/i.test(n) || /\/$/.test(e)) return null;
  let a = null;
  for (const r of t) {
    if (!r.companion) continue;
    const s = cr(r.path);
    if (s === null) continue;
    const o = s === "/" ? "/" : s + "/";
    !n.startsWith(o) || n.length === o.length || (!a || s.length > a.root.length) && (a = { id: r.id, root: s });
  }
  return a ? { workspaceId: a.id, path: n.slice(a.root === "/" ? 1 : a.root.length + 1) } : null;
}
const $l = 1e3, Bl = 4096;
function tn(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : null;
}
function Pl(e, t) {
  var s;
  if (e.role !== "user") return !1;
  const n = tn(e.meta);
  if (t.sendId && (n == null ? void 0 : n.sendId) === t.sendId) return !0;
  const a = (s = t.message) == null ? void 0 : s.trim();
  if (!a || typeof e.content != "string") return !1;
  const r = e.content.trim();
  return r === a || r.endsWith(`
${a}`);
}
function jl(e) {
  if (typeof e != "string" || !e.startsWith("/") || e.length > Bl) return !1;
  for (let t = 0; t < e.length; t++) {
    const n = e.charCodeAt(t);
    if (n < 32 || n === 127 || n === 133 || n === 8232 || n === 8233) return !1;
  }
  return e.split("/").includes("..") ? !1 : !e.includes("[REDACTED") && !e.endsWith("...");
}
function Ul(e, t, n) {
  var d;
  const a = /* @__PURE__ */ new Map();
  let r = -1;
  for (let h = e.length - 1; h >= 0; h--) {
    const p = tn(e[h]);
    if (p && Pl(p, n)) {
      r = h;
      break;
    }
  }
  if (r < 0) return { found: !1, paths: a, omitted: !1 };
  const s = t.map((h) => ({ id: h.workspaceId, path: h.root, companion: !0 })), o = /* @__PURE__ */ new Set();
  let i = !1, c = 0;
  for (const h of e.slice(r + 1)) {
    const p = tn(h);
    if ((p == null ? void 0 : p.role) !== "assistant") continue;
    const f = tn(p.meta);
    if (!f) continue;
    const m = f.file_changes_omitted_files;
    if (typeof m == "number" && m > 0 && (i = !0), !!Array.isArray(f.file_changes))
      for (const g of f.file_changes) {
        const y = (d = tn(g)) == null ? void 0 : d.path;
        if (!jl(y)) continue;
        const b = Gs(y, s);
        if (!b) continue;
        const z = `${String(b.workspaceId)}\0${b.path}`;
        if (o.has(z)) continue;
        if (c >= $l) {
          i = !0;
          continue;
        }
        o.add(z), c++;
        const q = a.get(b.workspaceId);
        q ? q.push(b.path) : a.set(b.workspaceId, [b.path]);
      }
  }
  return { found: !0, paths: a, omitted: i };
}
function dr(e) {
  return e.source === "agent" ? "agent" : e.source === "during-agent" ? "during-agent" : "other";
}
function Wl(e) {
  return e.prevHash === null && e.hash === null ? null : { path: e.path, hash: e.prevHash, expectedHash: e.hash };
}
function Hl(e) {
  return e.prevHash === null && e.hash !== null;
}
function Kl(e) {
  const t = e == null ? void 0 : e.status;
  return typeof t == "number" ? t : void 0;
}
function Jl(e) {
  const t = e == null ? void 0 : e.body;
  if (!(typeof t != "string" || !t))
    try {
      const n = tn(JSON.parse(t));
      return typeof (n == null ? void 0 : n.code) == "string" ? n.code : void 0;
    } catch {
      return;
    }
}
function Zl(e) {
  return Kl(e) === 409 && (Jl(e) ?? "conflict") === "conflict";
}
async function Gl(e, t) {
  const n = [];
  for (const a of e) {
    const r = Wl(a);
    if (!r) {
      n.push({ path: a.path, status: "skipped", message: "Nothing to undo" });
      continue;
    }
    try {
      await t(r), n.push({ path: a.path, status: "restored" });
    } catch (s) {
      Zl(s) ? n.push({ path: a.path, status: "conflict", message: "The note changed since this list was made" }) : n.push({ path: a.path, status: "failed", message: s instanceof Error ? s.message : String(s) });
    }
  }
  return n;
}
function Yl(e) {
  const t = (o) => e.filter((i) => i.status === o).length, n = [], a = t("restored"), r = t("conflict"), s = t("failed");
  return a && n.push(`${a} restored`), r && n.push(`${r} changed since (not undone)`), s && n.push(`${s} failed`), n.join(", ") || "Nothing to undo";
}
const Ys = 3e4;
class an extends Error {
  constructor(n, a, r = null) {
    super(a instanceof Error ? a.message : String(a));
    un(this, "step");
    un(this, "reason");
    /** A turn opened for this attempt, which the caller may close. */
    un(this, "turnId");
    this.step = n, this.reason = a, this.turnId = r;
  }
}
function Xl() {
  return new an("check", Object.assign(new Error("Conversation replaced"), { status: 404 }));
}
const Xs = "Quartizo doesn’t have permission to use chat yet. Open Quartizo on KiroCrew’s Apps page and choose “Approve new permissions”, then try again.", Vl = "KiroCrew didn’t confirm this message, so it may already have arrived. Check the Conversation before you retry.";
function Ql(e) {
  const t = e instanceof an ? e.step : void 0;
  if (e instanceof an && t === "prepare")
    return { kind: "unknown", uncertain: !1, message: e.message };
  const n = qa(e instanceof an ? e.reason : e, { missingIsNotFound: t !== "create" }), a = t === "send" && n.kind !== "permission" && (n.status === void 0 || n.status === 408 || n.status >= 500);
  return {
    ...n,
    uncertain: a,
    message: n.kind === "permission" ? Xs : a ? Vl : n.message
  };
}
function ec(e, t) {
  const n = () => ({ signal: AbortSignal.timeout(Ys) });
  return {
    ...e,
    get: (a) => (t("check"), e.get(a, n())),
    post: (a, r) => (t(a.endsWith("/slots") ? "create" : a.endsWith("/context") ? "context" : "send"), e.post(a, r, n()))
  };
}
async function tc(e, t) {
  const { workspace: n, message: a, meta: r, note: s, skill: o, onConversation: i, openTurn: c, prepare: d } = t, { uid: h, path: p } = n;
  let f = "create";
  const m = ec(e, (y) => {
    f = y;
  });
  let g = null;
  try {
    let y = t.stored;
    (!y || $n(y, n)) && (y = { key: await Fl(m, h), path: p, context: "" }, i(y)), !y.context && d && (f = "prepare", await d(y.key));
    const { key: b } = y, { context: z, turnId: q } = await Ll(m, {
      key: b,
      workspace: n,
      lastContext: y.context || void 0,
      note: s,
      skill: o,
      message: a,
      meta: r,
      ...c ? { openTurn: async () => g = await c(b) } : {}
    }), C = { ...y, context: z };
    return i(C), { ...C, turnId: q };
  } catch (y) {
    throw new an(f, y, g);
  }
}
async function ur(e, t) {
  const n = await e.get(
    `/api/chat/slots/${encodeURIComponent(t)}?limit=1`,
    { signal: AbortSignal.timeout(1e4) }
  ), a = Array.isArray(n == null ? void 0 : n.messages) && n.messages.length > 0 || (n == null ? void 0 : n.has_more) === !0;
  return { key: t, running: Ol(n), hasMessages: a, error: null };
}
function nc(e, t, n) {
  if (!e || $n(e, t)) return "start";
  const a = (n == null ? void 0 : n.key) === e.key ? n : null;
  return a != null && a.hasMessages ? "embed" : e.context ? a ? "embed" : "checking" : "start";
}
const ac = 2e4;
function rc(e, t, n) {
  return t.key !== e.key || t.running !== !1 ? !1 : e.sawRunning || n - e.sentAt >= ac;
}
const sc = [50, 200, 500];
async function ic(e, t, n, a) {
  let r = { found: !1, paths: /* @__PURE__ */ new Map(), omitted: !1 };
  for (const s of sc) {
    const o = await e.get(
      `/api/chat/slots/${encodeURIComponent(t)}?limit=${s}`,
      { signal: AbortSignal.timeout(Ys) }
    );
    if (r = Ul(Array.isArray(o == null ? void 0 : o.messages) ? o.messages : [], n, a), r.found || (o == null ? void 0 : o.has_more) !== !0) break;
  }
  return r;
}
const oc = 1e4, lc = 3e3;
function cc(e, t) {
  return new Promise((n, a) => {
    const r = () => a((t == null ? void 0 : t.reason) ?? new DOMException("Aborted", "AbortError"));
    if (t != null && t.aborted) return r();
    const s = setTimeout(() => {
      t == null || t.removeEventListener("abort", o), n();
    }, Math.max(0, e)), o = () => {
      clearTimeout(s), r();
    };
    t == null || t.addEventListener("abort", o, { once: !0 });
  });
}
async function Vs(e, t, n) {
  let a = [], r = !0;
  try {
    const s = await ic(e, t.key, n, t.marker);
    s.found && (a = s.paths.get(t.workspaceId) ?? [], r = s.omitted);
  } catch {
  }
  try {
    await Us(e, t.workspaceId, t.turnId, a, r);
  } catch {
  }
}
async function dc(e, t, n, a = {}) {
  const { signal: r, tailMs: s = oc, refetchMs: o = lc, now: i = Date.now, sleep: c = cc } = a, d = a.stoppedAt ?? i();
  await Vs(e, t, n), r == null || r.throwIfAborted(), await c(d + s - i(), r), r == null || r.throwIfAborted();
  const h = await nr(e, t.workspaceId, t.turnId);
  return h.changes.length || o <= 0 ? h : (await c(o, r), r == null || r.throwIfAborted(), nr(e, t.workspaceId, t.turnId));
}
function uc(e, t) {
  return `${e.replace(/\/+$/, "")}/${t}`;
}
const Qs = [
  "What on the board needs my attention next?",
  "Find my open TODOs and group them by theme.",
  "Create a ticket for something I need to do: "
];
function hc(e, t) {
  return !e.trim() || Qs.some((n) => n === e) ? t : `${e.trimEnd()}

${t}`;
}
function ei(e) {
  const t = ti(e), n = t == null ? void 0 : t.code;
  return typeof n == "string" ? n : "";
}
function pc(e) {
  var n;
  const t = (n = ti(e)) == null ? void 0 : n.error;
  return typeof t == "string" ? t : "";
}
function La(e) {
  const t = typeof e == "object" && e !== null ? e.status : void 0;
  return typeof t == "number" ? t : void 0;
}
function ti(e) {
  const t = typeof e == "object" && e !== null ? e.body : void 0;
  if (typeof t != "string") return null;
  try {
    const n = JSON.parse(t);
    return typeof n == "object" && n !== null ? n : null;
  } catch {
    return null;
  }
}
const ni = [
  { mode: "normal", label: "Normal", description: "The agent checks with you before doing anything" },
  {
    mode: "trust_reads",
    label: "Reads",
    description: "In this Conversation, the agent runs read-only shell commands on its own, but asks for everything else"
  },
  { mode: "trust", label: "Trust", description: "In this Conversation, the agent works without asking you first" },
  { mode: "yolo", label: "YOLO", description: "In every Conversation and every other KiroCrew chat, the agent works without asking you first" }
], fc = "/settings/security/approval", $a = 1e4;
function gc(e) {
  return (e == null ? void 0 : e.trust) === !0 || typeof (e == null ? void 0 : e.trust_scope) == "string" && e.trust_scope !== "" ? "trust" : (e == null ? void 0 : e.trust_reads) === !0 ? "trust_reads" : "normal";
}
function ai(e) {
  return e.yolo === !0 ? "yolo" : e.slot;
}
async function ri(e) {
  try {
    const t = await e.get(
      "/api/status",
      { signal: AbortSignal.timeout($a) }
    ), n = Array.isArray(t == null ? void 0 : t.disabled_approval_modes) ? t.disabled_approval_modes.filter((a) => typeof a == "string") : [];
    return { yolo: typeof (t == null ? void 0 : t.yolo) == "boolean" ? t.yolo : null, blocked: n };
  } catch {
    return { yolo: null, blocked: [] };
  }
}
async function mc(e, t) {
  const [n, a] = await Promise.all([
    e.get("/api/chat/slots", { signal: AbortSignal.timeout($a) }),
    ri(e)
  ]), r = Array.isArray(n) ? n.find((s) => typeof s == "object" && s !== null && s.key === t) : void 0;
  if (!r) throw new Error("KiroCrew did not list this Conversation.");
  return { slot: gc(r), ...a };
}
async function si(e, t, n) {
  await e.post("/api/chat/mode", { mode: n, slot: t }, { signal: AbortSignal.timeout($a) });
}
function bc(e) {
  const t = ei(e);
  return t === "session_approval_not_granted" ? "Open Quartizo on KiroCrew’s Apps page and approve its new permissions to change modes here." : t === "mode_disabled_by_policy" ? "KiroCrew’s security policy doesn’t allow that mode." : La(e) === 404 ? "KiroCrew doesn’t let Quartizo change this Conversation." : "Couldn’t change the approval mode. Try again.";
}
function vc(e, t) {
  const n = e ? ai(e) : null, a = (e == null ? void 0 : e.yolo) === !0, r = (e == null ? void 0 : e.blocked) ?? [], s = ni.filter((i) => !r.includes(i.mode) || i.mode === n).map((i) => {
    const c = r.includes(i.mode), d = i.mode === "yolo" && !a, h = c ? "Turned off by KiroCrew’s security policy" : d && t ? "Save your notes first: turning it on opens KiroCrew’s settings and leaves Quartizo" : d ? `${i.description}. Turn it on in KiroCrew’s settings.` : i.description;
    return {
      mode: i.mode,
      label: i.label,
      description: h,
      checked: i.mode === n,
      held: c || a && i.mode !== "yolo" || d && t
    };
  }), o = s.findIndex((i) => i.checked && !i.held);
  return { rows: s, tabStop: o >= 0 ? o : s.findIndex((i) => !i.held) };
}
const hr = 6, $t = 8;
function zc(e) {
  return e.containerType !== "normal" || /layout|paint|strict|content/.test(e.contain) || e.transform !== "none" || e.filter !== "none" || e.perspective !== "none" || (e.backdropFilter ?? "none") !== "none" || /transform|filter|perspective/.test(e.willChange);
}
function qc(e) {
  const t = { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
  let n = !1;
  for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) {
    const r = getComputedStyle(a);
    if (n || (n = zc(r)), !n || r.overflowX === "visible" && r.overflowY === "visible") continue;
    const s = a.getBoundingClientRect();
    t.left = Math.max(t.left, s.left), t.top = Math.max(t.top, s.top), t.right = Math.min(t.right, s.right), t.bottom = Math.min(t.bottom, s.bottom);
  }
  return t;
}
function pr(e, t) {
  const n = qc(t);
  t.style.maxWidth = `${Math.max(0, n.right - n.left - 2 * $t)}px`, t.style.maxHeight = `${Math.max(0, n.bottom - n.top - 2 * $t)}px`, t.style.left = "0px", t.style.top = "0px";
  const a = e.getBoundingClientRect(), r = t.getBoundingClientRect(), s = Math.max(n.left + $t, Math.min(a.left, n.right - r.width - $t)), o = a.top - hr - r.height, i = o >= n.top + $t ? o : Math.min(a.bottom + hr, n.bottom - r.height - $t);
  t.style.left = `${s - r.left}px`, t.style.top = `${Math.max(n.top + $t, i) - r.top}px`;
}
function kc(e, t, n) {
  Jt(() => {
    const a = t.current, r = n.current;
    if (!e || !a || !r) return;
    let s = "";
    const o = () => {
      const h = a.getBoundingClientRect(), p = `${h.left},${h.top},${h.width},${h.height},${window.innerWidth},${window.innerHeight}`;
      p !== s && (s = p, pr(a, r));
    };
    pr(a, r);
    const i = new ResizeObserver(() => {
      s = "", o();
    });
    i.observe(r);
    let c = 0;
    const d = () => {
      o(), c = requestAnimationFrame(d);
    };
    return c = requestAnimationFrame(d), () => {
      cancelAnimationFrame(c), i.disconnect();
    };
  }, [e, t, n]);
}
const yc = {
  gem: /* @__PURE__ */ l("path", { d: "M8 4h8l4.5 5L12 21 3.5 9 8 4Zm-4.5 5h17M8 4l1 5 3 12 3-12 1-5" }),
  chat: /* @__PURE__ */ l("path", { d: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" }),
  close: /* @__PURE__ */ l("path", { d: "M6 6l12 12M18 6 6 18" }),
  board: /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M9 4v16m6-16v16M6 8h.1M12 8h.1m6 0h.1" })
  ] }),
  checklist: /* @__PURE__ */ l("path", { d: "m3 6 2 2 3-4m3 3h10M3 13l2 2 3-4m3 3h10M3 20h5m3 0h10" }),
  settings: /* @__PURE__ */ u(ke, { children: [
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
  more: /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l("circle", { cx: "5", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "12", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "19", cy: "12", r: "1" })
  ] }),
  copy: /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M16 4H6a2 2 0 0 0-2 2v10" })
  ] }),
  search: /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l("circle", { cx: "10.5", cy: "10.5", r: "5.5" }),
    /* @__PURE__ */ l("path", { d: "m15 15 5 5" })
  ] }),
  filter: /* @__PURE__ */ l("path", { d: "M4 6h16M7 12h10M10 18h4" }),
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
function Jn({ children: e, onSettings: t }) {
  return /* @__PURE__ */ u("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(Y, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Connect a Workspace" }),
    /* @__PURE__ */ l("p", { children: e }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: t, children: "Connect a Workspace" })
  ] });
}
function Y({ name: e }) {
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
      children: yc[e]
    }
  );
}
function xe({ failure: e }) {
  const t = H(null);
  return V(() => {
    var n, a;
    e && ((a = (n = t.current) == null ? void 0 : n.scrollIntoView) == null || a.call(n, { block: "nearest" }));
  }, [e]), e ? /* @__PURE__ */ l("div", { ref: t, role: "alert", className: "qz-notice qz-error", "data-code": e.code, children: e.message }) : null;
}
function Ba({ label: e, icon: t = "more", children: n }) {
  const [a, r] = E(!1), s = H(null);
  return V(() => {
    if (!a) return;
    const o = (i) => {
      var c;
      i.target instanceof Node && ((c = s.current) != null && c.contains(i.target)) || r(!1);
    };
    return document.addEventListener("mousedown", o), () => document.removeEventListener("mousedown", o);
  }, [a]), /* @__PURE__ */ u("div", { ref: s, className: "qz-menu", onKeyDown: (o) => {
    var i, c;
    o.key !== "Escape" || !a || (o.stopPropagation(), r(!1), (c = (i = s.current) == null ? void 0 : i.querySelector(".qz-menu-trigger")) == null || c.focus());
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
        children: /* @__PURE__ */ l(Y, { name: t })
      }
    ),
    a && /* @__PURE__ */ l("div", { className: "qz-menu-list qz-panel-surface", role: "group", "aria-label": e, children: n(() => r(!1)) })
  ] });
}
function fr(e) {
  return e instanceof Element && !!e.closest('[role="alertdialog"]');
}
function it({ label: e, onCancel: t, className: n = "qz-stack", children: a }) {
  const r = H(null), s = H(t);
  return s.current = t, V(() => {
    const o = document.activeElement instanceof HTMLElement ? document.activeElement : null, i = r.current;
    if (i && !i.open)
      try {
        i.showModal();
      } catch {
        i.setAttribute("open", "");
      }
    return i == null || i.focus(), () => {
      try {
        i != null && i.open && i.close();
      } catch {
      }
      o != null && o.isConnected && o.focus();
    };
  }, []), /* @__PURE__ */ l(
    "dialog",
    {
      ref: r,
      role: "alertdialog",
      "aria-modal": "true",
      "aria-label": e,
      tabIndex: -1,
      className: `qz-dialog ${n.replace(/\bqz-notice\b/g, "").trim()}`,
      onCancel: (o) => {
        o.preventDefault(), s.current();
      },
      onKeyDown: (o) => {
        o.key === "Escape" && (o.preventDefault(), o.stopPropagation(), s.current());
      },
      children: a
    }
  );
}
function ht({ label: e, rows: t = 3 }) {
  const [n, a] = E(!1);
  return V(() => {
    const r = window.setTimeout(() => a(!0), wc);
    return () => window.clearTimeout(r);
  }, []), /* @__PURE__ */ u("div", { className: "qz-loading", role: "status", children: [
    /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: e }),
    n && /* @__PURE__ */ l("div", { className: "qz-skeleton", "aria-hidden": "true", children: Array.from({ length: t }, (r, s) => /* @__PURE__ */ l("span", { className: "qz-skeleton-bar" }, s)) })
  ] });
}
const wc = 300;
function ii() {
  try {
    return window.localStorage;
  } catch {
    return;
  }
}
function Pa() {
  const [e, t] = E(() => typeof document > "u" || document.visibilityState !== "hidden");
  return V(() => {
    const n = () => t(document.visibilityState !== "hidden");
    return document.addEventListener("visibilitychange", n), () => document.removeEventListener("visibilitychange", n);
  }, []), e;
}
function ja({
  name: e,
  className: t,
  triggerLabel: n,
  trigger: a,
  active: r,
  rows: s,
  tabStop: o,
  busy: i,
  notes: c,
  error: d,
  onOpenChange: h,
  onPick: p,
  onPicked: f
}) {
  const m = cn(), [g, y] = E(!1), b = H(null), z = H(null), q = H(null), C = H(!1), k = H(h);
  k.current = h;
  const N = (w) => {
    var S;
    C.current !== w && (C.current = w, y(w), (S = k.current) == null || S.call(k, w));
  }, v = () => N(!1);
  V(() => {
    r || v();
  }, [r]), V(() => () => {
    C.current = !1;
  }, []), kc(g, z, q), V(() => {
    if (!g) return;
    const w = (S) => {
      var B;
      S.target instanceof Node && ((B = b.current) != null && B.contains(S.target)) || v();
    };
    return document.addEventListener("mousedown", w), () => document.removeEventListener("mousedown", w);
  }, [g]), V(() => {
    if (!g) return;
    const w = (S) => {
      var T, M;
      const B = S.target, j = B instanceof Node && !!((T = b.current) != null && T.contains(B));
      S.key !== "Escape" || !(j || B === document.body) || (j && S.stopPropagation(), v(), (M = z.current) == null || M.focus());
    };
    return document.addEventListener("keydown", w, !0), () => document.removeEventListener("keydown", w, !0);
  }, [g]);
  const R = () => {
    var w;
    return [...((w = q.current) == null ? void 0 : w.querySelectorAll('[role="menuitemradio"]:not(:disabled)')) ?? []];
  };
  V(() => {
    var S;
    if (!g) return;
    const w = R();
    (S = w.find((B) => B.getAttribute("aria-checked") === "true") ?? w[0]) == null || S.focus();
  }, [g]);
  const D = async (w) => {
    const S = await p(w);
    S === "close" ? v() : S === "picked" && C.current && (v(), f == null || f());
  }, _ = (w) => {
    const S = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[w.key], B = R();
    if (!B.length) return;
    const j = B.indexOf(document.activeElement);
    let T;
    S ? T = B[(j + S + B.length) % B.length] : w.key === "Home" ? T = B[0] : w.key === "End" && (T = B[B.length - 1]), T && (w.preventDefault(), T.focus());
  };
  return /* @__PURE__ */ u(
    "div",
    {
      ref: b,
      className: t ? `qz-picker ${t}` : "qz-picker",
      onBlur: (w) => {
        var S;
        g && w.relatedTarget instanceof Node && !((S = b.current) != null && S.contains(w.relatedTarget)) && v();
      },
      children: [
        /* @__PURE__ */ l(
          "button",
          {
            ref: z,
            type: "button",
            className: "qz-picker-trigger",
            "aria-haspopup": "menu",
            "aria-expanded": g,
            "aria-controls": g ? m : void 0,
            "aria-label": n,
            title: e,
            onClick: () => N(!C.current),
            children: a
          }
        ),
        g && /* @__PURE__ */ u("div", { ref: q, id: m, className: "qz-picker-list qz-panel-surface", children: [
          /* @__PURE__ */ l("div", { role: "menu", "aria-label": e, "aria-busy": i, className: "qz-picker-choices", onKeyDown: _, children: s.map((w, S) => {
            const B = `${m}-${S}`;
            return /* @__PURE__ */ u(
              "button",
              {
                type: "button",
                role: "menuitemradio",
                className: "qz-picker-option",
                "aria-checked": w.checked,
                "aria-label": w.label,
                "aria-describedby": B,
                disabled: w.held,
                tabIndex: S === o ? 0 : -1,
                onClick: () => {
                  i || D(w.id);
                },
                children: [
                  w.icon,
                  /* @__PURE__ */ u("span", { className: "qz-picker-text", children: [
                    /* @__PURE__ */ l("strong", { children: w.label }),
                    /* @__PURE__ */ l("small", { id: B, children: w.description })
                  ] }),
                  w.checked && /* @__PURE__ */ l(Y, { name: "check" })
                ]
              },
              w.id
            );
          }) }),
          c,
          d && /* @__PURE__ */ l("p", { className: "qz-picker-error", role: "alert", children: d })
        ] })
      ]
    }
  );
}
function oi(e) {
  const [t, n] = E(null), a = H(0), r = H(0), s = Oe(async () => {
    const i = ++a.current, c = r.current, d = () => i === a.current && c === r.current;
    try {
      const h = await e();
      d() && n(h);
    } catch {
      d() && n(null);
    }
  }, [e]), o = Oe(async (i, c) => {
    r.current += 1;
    try {
      await i(), n(c);
    } finally {
      r.current += 1;
    }
  }, []);
  return { state: t, refresh: s, save: o };
}
const gr = { normal: "shield", trust_reads: "book", trust: "handshake", yolo: "rocket" }, mr = { normal: "normal", trust_reads: "reads", trust: "trust", yolo: "yolo" }, xc = 5e3;
function _c({ api: e, slot: t, active: n, running: a, unsavedNotes: r, onPicked: s, pending: o, onPending: i }) {
  const c = Ta(), d = Oe(() => t ? mc(e, t) : ri(e).then((R) => ({ ...R, slot: "normal" })), [e, t]), h = oi(d), { refresh: p, save: f } = h, m = !t && h.state ? { ...h.state, slot: o ?? "normal" } : h.state, [g, y] = E(!1), [b, z] = E("");
  V(() => {
    n && p();
  }, [n, a, p]), V(() => {
    if (!n || a !== !0 || !t) return;
    const R = window.setInterval(() => {
      p();
    }, xc);
    return () => window.clearInterval(R);
  }, [n, a, p]);
  const q = m ? ai(m) : null, { rows: C, tabStop: k } = vc(m, r), N = async (R) => {
    const D = R;
    if (D === q) return "picked";
    if (D === "yolo")
      return r ? "stay" : (c(fc), "close");
    if (!t)
      return i == null || i(D), "picked";
    y(!0), z("");
    try {
      return await f(
        () => si(e, t, D),
        (_) => ({ yolo: (_ == null ? void 0 : _.yolo) ?? null, blocked: (_ == null ? void 0 : _.blocked) ?? [], slot: D })
      ), "picked";
    } catch (_) {
      return z(bc(_)), "stay";
    } finally {
      y(!1);
    }
  }, v = ni.find((R) => R.mode === q);
  return /* @__PURE__ */ l(
    ja,
    {
      name: "Approval mode",
      className: "qz-approval",
      active: n,
      busy: g,
      error: b,
      triggerLabel: `Approval mode: ${(v == null ? void 0 : v.label) ?? "unknown"}`,
      trigger: /* @__PURE__ */ u(ke, { children: [
        /* @__PURE__ */ l("span", { "data-mode": mr[q ?? "normal"], children: /* @__PURE__ */ l(Y, { name: gr[q ?? "normal"] }) }),
        (v == null ? void 0 : v.label) ?? "Approval mode"
      ] }),
      rows: C.map((R) => ({
        id: R.mode,
        label: R.label,
        description: R.description,
        checked: R.checked,
        held: R.held,
        icon: /* @__PURE__ */ l("span", { "data-mode": mr[R.mode], children: /* @__PURE__ */ l(Y, { name: gr[R.mode] }) })
      })),
      tabStop: k,
      onOpenChange: (R) => {
        z(""), R && p();
      },
      onPick: N,
      onPicked: s,
      notes: /* @__PURE__ */ u(ke, { children: [
        (m == null ? void 0 : m.yolo) === !0 && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "YOLO is on for every Conversation. Turn it off in KiroCrew to choose a mode for this one." }),
        m && m.yolo === null && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Quartizo can’t tell whether YOLO is on in KiroCrew. If it is, it overrides the choice here." }),
        !m && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Quartizo couldn’t read this Conversation’s mode." })
      ] })
    }
  );
}
const Ua = 1e4, gn = "auto", li = "Auto";
function ka(e) {
  return typeof e == "string" ? e.trim() : "";
}
function br(e) {
  const t = ka(e);
  return t.toLowerCase() === gn ? "" : t;
}
function Cc(e) {
  return {
    pin: br(e.model),
    served: br(e.served_model),
    withheld: typeof e.model_withheld == "boolean" ? e.model_withheld : null
  };
}
async function Nc(e, t) {
  const n = await e.get("/api/chat/slots", { signal: AbortSignal.timeout(Ua) }), a = Array.isArray(n) ? n.find((r) => typeof r == "object" && r !== null && r.key === t) : void 0;
  if (!a) throw new Error("KiroCrew did not list this Conversation.");
  return Cc(a);
}
function Ec(e) {
  const t = Array.isArray(e) ? e : typeof e == "object" && e !== null && Array.isArray(e.models) ? e.models : [], n = /* @__PURE__ */ new Set(), a = [];
  for (const r of t) {
    if (typeof r != "object" || r === null) continue;
    const s = r, o = ka(s.name);
    if (!o || n.has(o)) continue;
    n.add(o);
    const i = typeof s.rateMultiplier == "number" && Number.isFinite(s.rateMultiplier) && s.rateMultiplier >= 0 ? s.rateMultiplier : void 0;
    a.push({ name: o, description: ka(s.description), ...i === void 0 ? {} : { rate: i } });
  }
  return a;
}
async function Rc(e) {
  try {
    return { models: Ec(await e.get("/api/models", { signal: AbortSignal.timeout(Ua) })) };
  } catch (t) {
    const n = La(t);
    return { failure: n === 401 || n === 403 ? "permission" : "unavailable" };
  }
}
async function ci(e, t, n) {
  await e.post(
    `/api/chat/slots/${encodeURIComponent(t)}/model`,
    { model: n },
    { signal: AbortSignal.timeout(Ua) }
  );
}
function Ac(e) {
  const t = La(e);
  if (ei(e) === "turn_in_flight" || t === 409)
    return "The agent is still replying. Switch models when it finishes.";
  if (t === 404) return "KiroCrew doesn’t let Quartizo change this Conversation.";
  const n = pc(e);
  return t === 400 ? n ? `KiroCrew can’t use that model: ${n}` : "KiroCrew can’t use that model." : t === 403 ? n ? `KiroCrew refused the switch: ${n}` : "KiroCrew refused the switch." : "Couldn’t change the model. Try again.";
}
function Sc(e) {
  return e ? e.pin || li : "Model";
}
function Tc(e) {
  return e === void 0 ? "" : `${e.toFixed(2).replace(/\.?0+$/, "")}× credits`;
}
function Dc(e, t, n) {
  const a = t && "models" in t ? t.models : [], r = (e == null ? void 0 : e.pin) ?? null, s = n === !0, o = a.find((h) => h.name.toLowerCase() === gn), i = [(o == null ? void 0 : o.description) || "KiroCrew picks the model for each reply"];
  r === "" && (e != null && e.served) && i.push(`Now: ${e.served}`);
  const c = [{
    id: gn,
    label: li,
    description: i.join(". "),
    checked: r === "",
    held: s
  }];
  for (const h of a) {
    if (h.name.toLowerCase() === gn) continue;
    const p = [h.description, Tc(h.rate)].filter(Boolean);
    c.push({ id: h.name, label: h.name, description: p.join(" · "), checked: h.name === r, held: s });
  }
  if (r && !c.some((h) => h.id === r) && c.push({ id: r, label: r, description: "Set for this Conversation. KiroCrew doesn’t list it right now", checked: !0, held: s }), r && (e == null ? void 0 : e.withheld) === !0) {
    const h = c.find((p) => p.id === r);
    h && (h.description = "Your KiroCrew account can’t run this model, so KiroCrew uses its default");
  }
  const d = c.findIndex((h) => h.checked && !h.held);
  return { rows: c, tabStop: d >= 0 ? d : c.findIndex((h) => !h.held) };
}
const vr = "none";
function Mc({ api: e, active: t, skills: n, attached: a, onOpen: r, onAttach: s, onPicked: o, onManage: i }) {
  const [c, d] = E(!1), [h, p] = E(""), f = n ?? [], m = [
    { id: vr, label: "No skill", description: "The agent uses one of your skills only when it clearly fits.", checked: !a, held: !1 },
    ...f.map((b) => ({
      id: St(b),
      label: b.name,
      checked: (a == null ? void 0 : a.id) === St(b),
      held: !1,
      description: `${b.description}${b.workspaceId === null ? "" : " · This Workspace’s skill"}`
    }))
  ], g = m.findIndex((b) => b.checked), y = async (b) => {
    if (b === vr)
      return s(null), "picked";
    const z = f.find((q) => St(q) === b);
    if (!z) return "stay";
    if ((a == null ? void 0 : a.id) === b) return "picked";
    d(!0), p("");
    try {
      const q = await va(e, z.workspaceId, z.slug);
      return !q.enabled || q.problem ? (p(q.problem ?? "This skill is turned off. Turn it on in Settings → Skills."), "stay") : (s({ id: b, workspaceId: q.workspaceId, slug: q.slug, name: q.name, body: q.body }), "picked");
    } catch (q) {
      return p(wl(q, "Quartizo couldn’t read this skill.")), "stay";
    } finally {
      d(!1);
    }
  };
  return /* @__PURE__ */ l(
    ja,
    {
      name: "Skill",
      className: "qz-skill",
      active: t,
      busy: c,
      error: h,
      triggerLabel: a ? `Skill: ${a.name}` : "Skill: none",
      trigger: /* @__PURE__ */ u(ke, { children: [
        /* @__PURE__ */ l(Y, { name: "spark" }),
        /* @__PURE__ */ l("span", { className: "qz-picker-label", children: a ? a.name : "Skill" })
      ] }),
      rows: m,
      tabStop: g,
      onOpenChange: (b) => {
        p(""), b && r();
      },
      onPick: y,
      onPicked: o,
      notes: /* @__PURE__ */ u(ke, { children: [
        n === null && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Loading your skills…" }),
        (n == null ? void 0 : n.length) === 0 && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "You have no skills yet." }),
        /* @__PURE__ */ l("p", { className: "qz-picker-note", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-link-button", onClick: i, children: "Manage skills in Settings" }) })
      ] })
    }
  );
}
function Ic({ api: e, slot: t, active: n, running: a, onPicked: r, pending: s, onPending: o }) {
  const i = Oe(() => t ? Nc(e, t) : Promise.resolve(zr(s)), [e, t, s]), c = oi(i), { refresh: d, save: h } = c, p = t ? c.state : zr(s), [f, m] = E(null), [g, y] = E(!1), [b, z] = E(""), q = H(0), C = Oe(async () => {
    const _ = ++q.current, w = await Rc(e);
    _ === q.current && m(w);
  }, [e]);
  V(() => {
    n && t && d();
  }, [n, a, d, t]);
  const { rows: k, tabStop: N } = Dc(p, f, a), v = async (_) => {
    const w = _ === gn ? "" : _;
    if (p && w === p.pin) return "picked";
    if (!t)
      return o == null || o(w), "picked";
    y(!0), z("");
    try {
      return await h(() => ci(e, t, w), () => ({ pin: w, served: "", withheld: null })), "picked";
    } catch (S) {
      return z(Ac(S)), "stay";
    } finally {
      y(!1);
    }
  }, R = Sc(p), D = !!(p != null && p.pin) && p.withheld === !0;
  return /* @__PURE__ */ l(
    ja,
    {
      name: "Model",
      className: "qz-model",
      active: n,
      busy: g,
      error: b,
      triggerLabel: p ? `Model: ${R}${D ? " (not available)" : ""}` : "Model: unknown",
      trigger: /* @__PURE__ */ u(ke, { children: [
        /* @__PURE__ */ l(Y, { name: "chip" }),
        /* @__PURE__ */ l("span", { className: "qz-picker-label", children: R })
      ] }),
      rows: k,
      tabStop: N,
      onOpenChange: (_) => {
        z(""), _ && (t && d(), C());
      },
      onPick: v,
      onPicked: r,
      notes: /* @__PURE__ */ u(ke, { children: [
        a === !0 && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "You can switch models when the agent finishes this reply." }),
        f && "failure" in f && f.failure === "permission" && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Open Quartizo on KiroCrew’s Apps page and approve its new permissions to see every model." }),
        f && "failure" in f && f.failure === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "KiroCrew’s model list isn’t ready. Close and reopen this menu in a moment." }),
        !f && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Loading models…" }),
        !p && /* @__PURE__ */ l("p", { className: "qz-picker-note", children: "Quartizo couldn’t read this Conversation’s model." })
      ] })
    }
  );
}
function zr(e) {
  return { pin: e ?? "", served: "", withheld: null };
}
const Fc = 2e3, ea = 3;
function qr(e) {
  let t = 0, n = 0, a = 0;
  for (let s = 0; s < e.length; s++) {
    const o = e.charCodeAt(s);
    o === 13 ? e.charCodeAt(s + 1) === 10 ? (t++, s++) : a++ : o === 10 && n++;
  }
  const r = (t ? 1 : 0) + (n ? 1 : 0) + (a ? 1 : 0);
  return r === 0 ? "none" : r > 1 ? "mixed" : t ? "CRLF" : n ? "LF" : "CR";
}
function Oc(e) {
  return e.charCodeAt(0) === 65279 ? e.slice(1) : e;
}
function ya(e) {
  const t = Oc(e).replace(/\r\n?/g, `
`);
  if (t === "") return [];
  const n = t.split(`
`);
  return n[n.length - 1] === "" && n.pop(), n;
}
function Lc(e, t, n) {
  const a = e.length, r = t.length;
  if (a === 0) return t.map(() => "add");
  if (r === 0) return e.map(() => "del");
  const s = Math.min(a + r, n), o = s + 1, i = new Int32Array(2 * s + 3), c = [];
  let d = -1;
  for (let m = 0; m <= s && d < 0; m++) {
    c.push(i.slice(o - m, o + m + 1));
    for (let g = -m; g <= m; g += 2) {
      let y = g === -m || g !== m && i[o + g - 1] < i[o + g + 1] ? i[o + g + 1] : i[o + g - 1] + 1, b = y - g;
      for (; y < a && b < r && e[y] === t[b]; )
        y++, b++;
      if (i[o + g] = y, y >= a && b >= r) {
        d = m;
        break;
      }
    }
  }
  if (d < 0) return null;
  const h = [];
  let p = a, f = r;
  for (let m = d; m > 0; m--) {
    const g = c[m], y = p - f, b = y === -m || y !== m && g[y - 1 + m] < g[y + 1 + m] ? y + 1 : y - 1, z = g[b + m], q = z - b;
    for (; p > z && f > q; )
      h.push("same"), p--, f--;
    h.push(p === z ? "add" : "del"), p = z, f = q;
  }
  for (; p > 0 && f > 0; )
    h.push("same"), p--, f--;
  return h.reverse();
}
function $c(e, t) {
  const n = [], a = e.charCodeAt(0) === 65279, r = t.charCodeAt(0) === 65279;
  a !== r && n.push(r ? "Byte order mark added" : "Byte order mark removed");
  const s = qr(e), o = qr(t);
  s !== o && s !== "none" && o !== "none" && n.push(`Line endings changed from ${s} to ${o}`);
  const i = (c) => /[\r\n]$/.test(c);
  return e !== "" && t !== "" && i(e) !== i(t) && n.push(i(t) ? "Final newline added" : "Final newline removed"), n;
}
function Bc(e, t, n = Fc) {
  const a = $c(e, t), r = ya(e), s = ya(t);
  let o = 0;
  for (; o < r.length && o < s.length && r[o] === s[o]; ) o++;
  let i = 0;
  for (; i < r.length - o && i < s.length - o && r[r.length - 1 - i] === s[s.length - 1 - i]; ) i++;
  const c = Lc(r.slice(o, r.length - i), s.slice(o, s.length - i), n);
  if (!c) return { tooDifferent: !0, notes: a };
  const d = [...Array(o).fill("same"), ...c, ...Array(i).fill("same")], h = [];
  let p = 0, f = 0, m = 0, g = 0;
  for (const z of d)
    z === "same" ? (h.push({ kind: "same", text: r[p], oldLine: p + 1, newLine: f + 1 }), p++, f++) : z === "del" ? (h.push({ kind: "del", text: r[p], oldLine: p + 1 }), p++, g++) : (h.push({ kind: "add", text: s[f], newLine: f + 1 }), f++, m++);
  const y = [];
  let b = 0;
  for (; b < h.length; ) {
    for (; b < h.length && h[b].kind === "same"; ) b++;
    if (b >= h.length) break;
    const z = Math.max(0, b - ea);
    let q = b, C = b;
    for (; q < h.length && q - C <= ea * 2; )
      h[q].kind !== "same" && (C = q), q++;
    const k = Math.min(h.length, C + ea + 1), N = h.slice(z, k), v = N[0];
    y.push({
      oldStart: v.oldLine ?? kr(N, "oldLine"),
      newStart: v.newLine ?? kr(N, "newLine"),
      lines: N
    }), b = k;
  }
  return { tooDifferent: !1, hunks: y, added: m, removed: g, notes: a };
}
function kr(e, t) {
  for (const n of e) if (n[t] !== void 0) return n[t];
  return 0;
}
const mn = 18, yr = 20, Pc = 300, jc = 360;
function Uc(e) {
  if (e.tooDifferent) return [];
  const t = [];
  for (const n of e.hunks) {
    const a = n.lines.filter((s) => s.kind !== "add").length, r = n.lines.filter((s) => s.kind !== "del").length;
    t.push({ kind: "hunk", text: `@@ -${n.oldStart},${a} +${n.newStart},${r} @@` });
    for (const s of n.lines) t.push({ kind: s.kind, text: s.text, oldLine: s.oldLine, newLine: s.newLine });
  }
  return t;
}
function Wc(e, t, n, a = mn) {
  const r = Math.min(n, Math.max(0, Math.floor(e / a) - yr)), s = Math.min(n, Math.ceil((e + t) / a) + yr);
  return [r, Math.max(r, s)];
}
const Hc = { same: " ", add: "+", del: "−", hunk: "", plain: "" }, wr = { same: "", add: "Added: ", del: "Removed: ", hunk: "", plain: "" };
function Kc({ row: e }) {
  return /* @__PURE__ */ u("div", { className: "qz-diff-row", "data-kind": e.kind, style: { height: mn }, children: [
    e.kind !== "hunk" && e.kind !== "plain" && /* @__PURE__ */ u(ke, { children: [
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.oldLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
      /* @__PURE__ */ l("span", { className: "qz-diff-sign", "aria-hidden": "true", children: Hc[e.kind] })
    ] }),
    e.kind === "plain" && /* @__PURE__ */ l("span", { className: "qz-diff-num", "aria-hidden": "true", children: e.newLine ?? "" }),
    /* @__PURE__ */ u("span", { className: "qz-diff-text", children: [
      wr[e.kind] && /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: wr[e.kind] }),
      e.text || " "
    ] })
  ] });
}
function ta({ rows: e, label: t, height: n = jc }) {
  const [a, r] = E(0), s = e.length > Pc, o = Math.min(n, e.length * mn + 2), [i, c] = s ? Wc(a, n, e.length) : [0, e.length];
  return /* @__PURE__ */ l(
    "div",
    {
      className: "qz-diff qz-mono",
      role: "region",
      "aria-label": t,
      tabIndex: 0,
      style: { maxHeight: n, height: s ? n : o },
      onScroll: s ? (h) => r(h.currentTarget.scrollTop) : void 0,
      children: /* @__PURE__ */ l("div", { className: "qz-diff-body", style: s ? { height: e.length * mn, position: "relative" } : void 0, children: /* @__PURE__ */ l("div", { style: s ? { position: "absolute", top: i * mn, left: 0, minWidth: "100%" } : void 0, children: e.slice(i, c).map((h, p) => /* @__PURE__ */ l(Kc, { row: h }, i + p)) }) })
    }
  );
}
function xr(e) {
  return ya(e).map((t, n) => ({ kind: "plain", text: t, newLine: n + 1 }));
}
function Wa({ oldText: e, newText: t, diff: n, label: a = "Changes", height: r }) {
  const s = Xe(() => n ?? Bc(e, t), [n, e, t]), o = Xe(() => Uc(s), [s]);
  return /* @__PURE__ */ u("div", { className: "qz-diff-view qz-stack", children: [
    s.notes.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-diff-notes qz-muted", children: s.notes.map((i) => /* @__PURE__ */ l("li", { children: i }, i)) }),
    s.tooDifferent ? /* @__PURE__ */ u(ke, { children: [
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Too different to compare, showing both versions." }),
      /* @__PURE__ */ u("div", { className: "qz-diff-both", children: [
        /* @__PURE__ */ u("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "Before" }),
          /* @__PURE__ */ l(ta, { rows: xr(e), label: `${a}: before`, height: r })
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("strong", { children: "After" }),
          /* @__PURE__ */ l(ta, { rows: xr(t), label: `${a}: after`, height: r })
        ] })
      ] })
    ] }) : o.length === 0 ? /* @__PURE__ */ l("p", { className: "qz-muted", children: "No line changes." }) : /* @__PURE__ */ l(ta, { rows: o, label: `${a}: ${s.added} added, ${s.removed} removed`, height: r })
  ] });
}
const Jc = !0, _r = 2 * 1024 * 1024, Zc = 50;
function Gc(e) {
  const t = Ce(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content (too large, pruned, or history was off)." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function Cr(e) {
  return e.added === null || e.removed === null ? "" : `+${e.added} −${e.removed}`;
}
function Yc(e) {
  return e.prevHash === null && e.hash === null ? "created and deleted" : e.prevHash === null ? "created" : e.hash === null ? "deleted" : "";
}
function Xc() {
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
const Vc = {
  restored: "Undone",
  conflict: "Not undone: the note changed since",
  failed: "Undo failed",
  skipped: "Nothing to undo"
};
function Qc({ api: e, workspaceId: t, change: n, showDiff: a, lint: r, outcome: s, busy: o, onOpen: i, onUndo: c }) {
  const [d, h] = E(!1), [p, f] = E(null), m = H(!1), [g, y] = E(!1), b = `qz-change-${n.firstVersionId}`;
  V(() => {
    if (!d || m.current) return;
    if (m.current = !0, n.prevHash && !n.beforeAvailable || n.hash && !n.afterAvailable) {
      f({ state: "unavailable", message: "Quartizo did not keep the content of one side (too large, pruned, or history was off), so there is no diff." });
      return;
    }
    let N = !1, v = !1;
    f({ state: "loading" });
    const R = (D) => D ? Ws(e, t, n.path, D).then((_) => _.content) : Promise.resolve("");
    return Promise.all([R(n.prevHash), R(n.hash)]).then(([D, _]) => {
      N || (v = !0, D.length > _r || _.length > _r ? f({ state: "unavailable", message: "This note is too large to compare here." }) : f({ state: "ready", oldText: D, newText: _ }));
    }, (D) => {
      N || (v = !0, f({ state: "unavailable", message: Gc(D) }));
    }), () => {
      N = !0, v || (m.current = !1);
    };
  }, [e, n, d, t]);
  const z = Yc(n), q = r ?? [], C = (s == null ? void 0 : s.status) === "restored", k = !C && !(n.prevHash === null && n.hash === null);
  return /* @__PURE__ */ u("li", { className: "qz-change", children: [
    /* @__PURE__ */ u("div", { className: "qz-change-head", children: [
      a ? /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-expanded": d,
          "aria-controls": b,
          "aria-label": `${d ? "Hide" : "Show"} changes in ${n.path}`,
          onClick: () => h((N) => !N),
          children: /* @__PURE__ */ l(Y, { name: d ? "up" : "down" })
        }
      ) : null,
      /* @__PURE__ */ l("span", { className: "qz-mono qz-change-path", title: n.path, children: n.path }),
      z && /* @__PURE__ */ l("span", { className: "qz-muted", children: z }),
      Cr(n) && /* @__PURE__ */ l("span", { className: "qz-mono qz-change-counts", "aria-label": `${n.added} lines added, ${n.removed} removed`, children: Cr(n) }),
      q.length > 0 && /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button qz-change-lint",
          "data-variant": "quiet",
          "aria-expanded": g,
          "aria-label": `${q.length} ${q.length === 1 ? "problem" : "problems"} found in ${n.path}`,
          title: "Problems found in this note",
          onClick: () => y((N) => !N),
          children: /* @__PURE__ */ l(Xc, {})
        }
      ),
      /* @__PURE__ */ u("span", { className: "qz-change-actions", children: [
        n.hash !== null && !C && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: i, children: "Open in Notes" }),
        k && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: o, onClick: c, children: "Undo this note" })
      ] })
    ] }),
    n.summaries.length > 0 && /* @__PURE__ */ l("p", { className: "qz-muted qz-change-summary", children: n.summaries.join(" · ") }),
    s && /* @__PURE__ */ u("p", { className: "qz-change-outcome", "data-status": s.status, role: "status", children: [
      Vc[s.status],
      s.status === "failed" && s.message ? `: ${s.message}` : ""
    ] }),
    g && q.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-change-findings", children: q.map((N, v) => /* @__PURE__ */ u("li", { "data-severity": N.severity, children: [
      /* @__PURE__ */ u("span", { className: "qz-mono", children: [
        N.line,
        ":",
        N.col
      ] }),
      " ",
      N.message,
      " ",
      /* @__PURE__ */ u("span", { className: "qz-muted", children: [
        "(",
        N.code,
        ")"
      ] })
    ] }, v)) }),
    a && d && /* @__PURE__ */ l("div", { id: b, className: "qz-change-diff", children: !p || p.state === "loading" ? /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading diff…" }) : p.state === "unavailable" ? /* @__PURE__ */ l("p", { className: "qz-muted", children: p.message }) : /* @__PURE__ */ l(Wa, { oldText: p.oldText, newText: p.newText, label: n.path }) })
  ] });
}
function ed({
  api: e,
  workspaceId: t,
  workspaceName: n,
  data: a,
  showDiff: r = Jc,
  onOpenNote: s,
  onClose: o
}) {
  const i = H(null), c = H(o);
  c.current = o;
  const [d, h] = E({}), [p, f] = E(!1), [m, g] = E(""), [y, b] = E(null), [z, q] = E({});
  V(() => {
    var B;
    const w = i.current;
    if (!w) return;
    const S = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return w.open || (B = w.showModal) == null || B.call(w), () => {
      w.open && w.close(), S != null && S.isConnected && S.focus();
    };
  }, []), V(() => {
    let w = !1;
    const S = a.changes.filter((B) => B.hash !== null).slice(0, Zc);
    return (async () => {
      for (const B of S)
        try {
          const j = await ll(e, t, B.path);
          if (w) return;
          j.findings.length && q((T) => ({ ...T, [B.path]: j.findings }));
        } catch (j) {
          const T = Ce(j);
          if (w || T.status === 404 && !T.code) return;
        }
    })(), () => {
      w = !0;
    };
  }, [e, a, t]);
  const C = a.changes.filter((w) => dr(w) === "agent"), k = a.changes.filter((w) => dr(w) !== "agent"), N = C.filter((w) => {
    var S;
    return ((S = d[w.path]) == null ? void 0 : S.status) !== "restored";
  }), v = (w) => Fa(e, t, w.path, w.hash, w.expectedHash), R = async (w) => {
    f(!0), g("");
    try {
      const S = await Gl(w, v);
      h((B) => ({ ...B, ...Object.fromEntries(S.map((j) => [j.path, j])) })), g(Yl(S));
    } finally {
      f(!1);
    }
  }, D = (w, S) => {
    const B = w.filter(Hl).map((j) => j.path);
    B.length ? b({ label: S, files: B, run: () => void R(w) }) : R(w);
  }, _ = (w) => /* @__PURE__ */ l(
    Qc,
    {
      api: e,
      workspaceId: t,
      change: w,
      showDiff: r,
      lint: z[w.path],
      outcome: d[w.path],
      busy: p,
      onOpen: () => s(w.path),
      onUndo: () => D([w], `Undo ${w.path}`)
    },
    w.path
  );
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: i,
      className: "qz-changes-dialog",
      "aria-labelledby": "qz-changes-title",
      onCancel: (w) => {
        w.preventDefault(), y || c.current();
      },
      children: /* @__PURE__ */ u("div", { className: "qz-stack", children: [
        /* @__PURE__ */ u("div", { className: "qz-changes-heading", children: [
          /* @__PURE__ */ u("h2", { id: "qz-changes-title", children: [
            "Changed notes in ",
            n
          ] }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": "Close", onClick: () => c.current(), children: /* @__PURE__ */ l(Y, { name: "close" }) })
        ] }),
        a.turn.omitted && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "KiroCrew listed only some of the files, so some changes below “Changed while the Notes agent was working” may be the Notes agent’s." }),
        C.length > 0 && /* @__PURE__ */ u("section", { className: "qz-stack", "aria-labelledby": "qz-changes-agent", children: [
          /* @__PURE__ */ u("div", { className: "qz-changes-group", children: [
            /* @__PURE__ */ l("h3", { id: "qz-changes-agent", children: "Notes agent" }),
            /* @__PURE__ */ l(
              "button",
              {
                type: "button",
                className: "qz-button",
                disabled: p || N.length === 0,
                onClick: () => D(N, "Undo all of the Notes agent’s changes"),
                children: "Undo all"
              }
            )
          ] }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: C.map(_) })
        ] }),
        k.length > 0 && /* @__PURE__ */ u("section", { className: "qz-stack", "aria-labelledby": "qz-changes-during", children: [
          /* @__PURE__ */ l("h3", { id: "qz-changes-during", children: "Changed while the Notes agent was working" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "These may be the Notes agent’s shell commands, or edits made elsewhere (Kiro Notes, an editor, sync). Undo all leaves them alone." }),
          /* @__PURE__ */ l("ul", { className: "qz-change-list", children: k.map(_) })
        ] }),
        a.changes.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No notes changed." }),
        /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", "aria-live": "polite", children: p ? "Undoing…" : m }),
        y && /* @__PURE__ */ u(it, { label: y.label, onCancel: () => b(null), children: [
          /* @__PURE__ */ l("p", { children: y.files.length === 1 ? "This note was created during the turn. Undoing deletes it:" : "These notes were created during the turn. Undoing deletes them:" }),
          /* @__PURE__ */ l("ul", { children: y.files.map((w) => /* @__PURE__ */ l("li", { className: "qz-mono", children: w }, w)) }),
          /* @__PURE__ */ u("div", { className: "qz-actions", children: [
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: () => {
              const w = y;
              b(null), w.run();
            }, children: y.files.length === 1 ? "Delete and undo" : "Delete them and undo" }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => b(null), children: "Cancel" })
          ] })
        ] })
      ] })
    }
  );
}
const td = 5e3, nd = 1500, Nr = "That Conversation was deleted in KiroCrew. Your next message starts a new one.";
function ad({ workspaces: e, workspaceId: t, active: n, ready: a, onSettings: r, focusRequest: s, ...o }) {
  const i = H(/* @__PURE__ */ new Set()), c = e == null ? void 0 : e.find((d) => d.id === t);
  return n && a && c && i.current.add(c.uid), !e || !a ? /* @__PURE__ */ l(ht, { label: e ? "Loading preferences…" : "Loading Workspaces…" }) : c ? /* @__PURE__ */ l(ke, { children: e.filter((d) => i.current.has(d.uid)).map((d) => /* @__PURE__ */ l("div", { hidden: d !== c, children: /* @__PURE__ */ l(
    rd,
    {
      ...o,
      workspace: d,
      workspaces: e,
      active: n && d === c,
      focusRequest: d === c ? s : void 0
    }
  ) }, d.uid)) }) : /* @__PURE__ */ l(Jn, { onSettings: r, children: "The Notes agent works in one Workspace at a time. Connect a Workspace, a folder of Markdown files, to start." });
}
function rd({
  api: e,
  active: t,
  workspace: n,
  workspaces: a,
  conversations: r,
  onPreferencesChange: s,
  notes: o,
  onNoteDone: i,
  unsavedNotes: c,
  onOpenNote: d,
  onManageSkills: h,
  focusRequest: p = 0
}) {
  var le, ce;
  const { uid: f } = n, m = Pa(), g = r[f], y = o[f], [b, z] = E(""), [q, C] = E(!1), [k, N] = E(null), [v, R] = E(null), [D, _] = E(""), [w, S] = E(0), [B, j] = E(!1), [T, M] = E(!1), [x, I] = E(null), [A, $] = E(!1), [J, W] = E(!1), G = H(null), he = H(0), be = H(null), ze = H(null), _e = H(null), $e = H(!1), De = H(0), Je = H(Promise.resolve()), Be = H(null), [Pe, ye] = E(null), [F, ee] = E(null), [ie, pe] = E(), [je, ae] = E(), Ke = H({ model: ie, mode: je });
  Ke.current = { model: ie, mode: je };
  const [we, ve] = E(null), Ve = H(0), Me = H({ workspace: n, stored: g, note: y, skill: Pe, skills: F });
  Jt(() => {
    Me.current = { workspace: n, stored: g, note: y, skill: Pe, skills: F };
  });
  const He = H([]);
  He.current = a.filter((P) => P.companion).map((P) => ({ workspaceId: P.id, root: P.path }));
  const Ze = Oe((P) => {
    P && (G.current === P && (G.current = null), Vs(e, P, He.current));
  }, [e]);
  V(() => () => {
    var P;
    return (P = be.current) == null ? void 0 : P.abort();
  }, []);
  const K = Oe(async () => {
    const P = ++Ve.current;
    try {
      const ne = await Hs(e, AbortSignal.timeout(Ln));
      P === Ve.current && ee(zl(ne.skills, n.id, !0));
    } catch {
      P === Ve.current && ee(null);
    }
  }, [e, n.id]);
  V(() => {
    t && K();
  }, [t, K]);
  const Q = H(() => {
  });
  Q.current = (P) => {
    var Ue;
    const ne = G.current;
    if (!ne || P.key !== ne.key) return;
    if (P.running === !0) {
      ne.sawRunning = !0;
      return;
    }
    const me = Date.now();
    if (!rc(ne, P, me)) return;
    G.current = null, W(!1);
    const Ee = he.current;
    (Ue = be.current) == null || Ue.abort();
    const Fe = new AbortController();
    be.current = Fe, dc(e, ne, He.current, { stoppedAt: me, signal: Fe.signal }).then((rt) => {
      be.current === Fe && (be.current = null), !(Fe.signal.aborted || he.current !== Ee || !rt.changes.length) && I({ workspaceId: ne.workspaceId, data: rt });
    }, () => {
    });
  };
  const te = nc(g, n, v), X = g && !$n(g, n) ? g.key : null, fe = (v == null ? void 0 : v.key) === X ? v : null;
  V(() => {
    if (te !== "embed" || !X || we !== null) return;
    const P = () => {
      var Ee;
      return !!((Ee = _e.current) != null && Ee.querySelector("[data-qz-composer-controls]"));
    };
    if (P()) {
      ve(!0);
      return;
    }
    const ne = typeof MutationObserver > "u" ? null : new MutationObserver(() => {
      P() && (ve(!0), ne == null || ne.disconnect());
    });
    _e.current && (ne == null || ne.observe(_e.current, { childList: !0, subtree: !0 }));
    const me = window.setTimeout(() => {
      P() || ve(!1);
    }, nd);
    return () => {
      ne == null || ne.disconnect(), window.clearTimeout(me);
    };
  }, [te, X, we]);
  const Ne = Oe((P) => {
    Me.current = { ...Me.current, stored: P }, s({ conversations: { [f]: P } });
  }, [s, f]), L = Oe((P) => {
    var ne, me;
    ((ne = Me.current.stored) == null ? void 0 : ne.key) === P && (((me = G.current) == null ? void 0 : me.key) === P && (Ze(G.current), W(!1)), R(null), j(!1), Ne({ key: "", path: Me.current.workspace.path, context: "" }));
  }, [Ze, Ne]);
  V(() => {
    if (!t && !J || !m || !X) return;
    let P = !1, ne;
    const me = async () => {
      if (!De.current)
        try {
          const Ee = await ur(e, X);
          if (P) return;
          De.current || (R(Ee), Q.current(Ee));
        } catch (Ee) {
          if (P) return;
          const Fe = qa(Ee);
          if (!De.current) {
            if (Fe.kind === "not_found") {
              L(X), _(Nr);
              return;
            }
            R((Ue) => ({ key: X, running: null, hasMessages: (Ue == null ? void 0 : Ue.key) === X && Ue.hasMessages, error: Fe }));
          }
        }
      P || (ne = setTimeout(() => void me(), td));
    };
    return me(), () => {
      P = !0, clearTimeout(ne);
    };
  }, [t, e, L, X, w, J, m]), V(() => {
    var P;
    $e.current && ($e.current = !1, t && ((P = te === "embed" ? _e.current : ze.current) == null || P.focus()));
  }, [t, te, X]);
  const se = H(p);
  V(() => {
    if (!t || p === se.current || te !== "start" && te !== "embed") return;
    let P = 0, ne = 0;
    const me = () => {
      var Fe, Ue;
      const Ee = te === "start" ? ze.current : (Fe = _e.current) == null ? void 0 : Fe.querySelector("textarea");
      if (Ee) {
        se.current = p, Ee.focus();
        return;
      }
      ++ne < 30 ? P = requestAnimationFrame(me) : (se.current = p, (Ue = _e.current) == null || Ue.focus());
    };
    return me(), () => cancelAnimationFrame(P);
  }, [t, p, te]);
  const ue = async (P, ne, me) => {
    var dn;
    const { workspace: Ee, stored: Fe, note: Ue, skill: rt, skills: Et } = Me.current;
    N((Ge) => Ge && P.includes(Ge.message) ? null : Ge), _(""), he.current += 1, (dn = be.current) == null || dn.abort(), be.current = null, I(null), $(!1), Ze(G.current);
    const Gt = !!Ee.companion && Ee.keepHistory !== !1, Rn = (Ge, Re) => {
      G.current = { turnId: Ge, workspaceId: Ee.id, key: Re, marker: { sendId: ne == null ? void 0 : ne.sendId, message: P }, sentAt: Date.now(), sawRunning: !1 }, W(!0);
    };
    let qt = (Fe == null ? void 0 : Fe.key) ?? "";
    try {
      if (me && ((Fe == null ? void 0 : Fe.key) !== me || $n(Fe, Ee))) throw Xl();
      const Ge = await tc(e, {
        workspace: { ...Ee, skills: Et ?? void 0 },
        stored: Fe,
        message: P,
        meta: ne,
        note: Ue === void 0 ? void 0 : uc(Ee.path, Ue),
        skill: rt ?? void 0,
        prepare: me ? void 0 : async (Re) => {
          const { model: st, mode: An } = Ke.current, [Yt, Ft] = await Promise.allSettled([
            st === void 0 ? void 0 : ci(e, Re, st),
            An === void 0 ? void 0 : si(e, Re, An)
          ]), Ot = [];
          if (Yt.status === "rejected" && Ot.push("model"), Ft.status === "rejected" && Ot.push("approval mode"), Ot.length)
            throw new Error(`Message not sent. Couldn’t apply the ${Ot.join(" and ")}. Change your selection or retry.`);
          pe(void 0), ae(void 0);
        },
        openTurn: Gt ? (Re) => ol(e, Ee.id, Re, { signal: AbortSignal.timeout(Ln) }).then((st) => st.turnId) : void 0,
        onConversation: (Re) => {
          var st;
          Re.context && ((st = Me.current.stored) == null ? void 0 : st.key) !== Re.key || (qt = Re.key, Ne(Re));
        }
      });
      Ge.turnId && Rn(Ge.turnId, Ge.key), R({ key: Ge.key, running: !0, hasMessages: !0, error: null }), N((Re) => Re && P.includes(Re.message) ? null : Re), z((Re) => Re.trim() === P ? "" : Re), Ue !== void 0 && i(f, Ue), rt && ye((Re) => (Re == null ? void 0 : Re.id) === rt.id ? null : Re);
    } catch (Ge) {
      const Re = Ql(Ge), st = Ge instanceof an ? Ge.turnId : null;
      throw st && (Re.uncertain && qt ? Rn(st, qt) : Us(e, Ee.id, st, [], !1).catch(() => {
      })), Re.kind === "not_found" ? (L(me ?? qt), Be.current = { message: P, meta: ne }, z(P), _(Nr)) : N({ message: P, meta: ne, failure: Re }), Ge;
    }
  }, de = (P, ne, me = null) => {
    De.current += 1, C(!0);
    const Ee = Je.current.then(() => ue(P, ne, me)).finally(() => {
      De.current -= 1, De.current || C(!1), S((Fe) => Fe + 1);
    });
    return Je.current = Ee.catch(() => {
    }), Ee;
  }, re = () => {
    var me;
    const P = b.trim();
    if (!P || De.current) return;
    const ne = ((me = Be.current) == null ? void 0 : me.message) === P ? Be.current.meta : void 0;
    de(P, ne).then(() => {
      Be.current = null, z(""), $e.current = !0;
    }, () => {
    });
  }, ge = () => {
    !k || De.current || (te === "embed" ? de(k.message, k.meta, X).catch(() => {
    }) : re());
  }, Ie = (P) => {
    P.key !== "Enter" || P.shiftKey || P.nativeEvent.isComposing || P.keyCode === 229 || (P.preventDefault(), re());
  }, We = async () => {
    var P;
    if (!(!X || T || De.current)) {
      M(!0);
      try {
        const ne = await ur(e, X);
        if (ne.running) {
          R(ne), j(!1), _("The agent is still working. Wait for it to finish, then start a new chat.");
          return;
        }
      } catch (ne) {
        const me = qa(ne);
        if (me.kind !== "not_found" && (fe == null ? void 0 : fe.running) !== null) {
          R({ key: X, running: null, hasMessages: (fe == null ? void 0 : fe.hasMessages) ?? !1, error: me });
          return;
        }
      } finally {
        M(!1);
      }
      De.current || ((P = Me.current.stored) == null ? void 0 : P.key) !== X || ($e.current = !0, N(null), _(""), z(""), Be.current = null, L(X));
    }
  }, ot = (P) => {
    const ne = Gs(P, a.map((me) => ({ id: me.id, path: me.path, companion: !!me.companion })));
    if (!ne) {
      _("Quartizo can only open Markdown notes inside a connected Workspace.");
      return;
    }
    _(""), d(ne);
  }, zt = ((le = fe == null ? void 0 : fe.error) == null ? void 0 : le.kind) === "permission", Ct = !!fe && fe.running === null, at = () => {
    var P, ne;
    return (ne = (P = _e.current) == null ? void 0 : P.querySelector("textarea")) == null ? void 0 : ne.focus();
  }, Qe = q || (fe == null ? void 0 : fe.running) === !0, pt = (P) => /* @__PURE__ */ l(
    Mc,
    {
      api: e,
      active: t && m,
      skills: F,
      attached: Pe,
      onOpen: () => void K(),
      onAttach: ye,
      onPicked: P,
      onManage: h
    }
  ), Nt = y !== void 0 && c.has(`${n.id}:${y}`), ct = (P, ne) => /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l(
      Ic,
      {
        api: e,
        slot: P,
        active: t && m,
        running: P ? (fe == null ? void 0 : fe.running) ?? null : null,
        onPicked: ne,
        pending: ie,
        onPending: pe
      }
    ),
    /* @__PURE__ */ l(
      _c,
      {
        api: e,
        slot: P,
        active: t && m,
        running: P ? (fe == null ? void 0 : fe.running) ?? null : null,
        unsavedNotes: c.size > 0,
        onPicked: ne,
        pending: je,
        onPending: ae
      }
    )
  ] }), O = /* @__PURE__ */ u("div", { className: "qz-chat-above", children: [
    te === "embed" && X && we === !1 && /* @__PURE__ */ u("div", { className: "qz-chat-controls", role: "group", "aria-label": "Conversation settings", children: [
      pt(at),
      ct(X, at)
    ] }),
    x && /* @__PURE__ */ u("div", { className: "qz-notice qz-chat-message qz-chat-changes", role: "status", children: [
      /* @__PURE__ */ u("span", { children: [
        "Changed ",
        x.data.changes.length,
        " ",
        x.data.changes.length === 1 ? "note" : "notes",
        x.data.turn.omitted && /* @__PURE__ */ l("span", { className: "qz-muted", children: " (KiroCrew listed only some of the files)" }),
        " · ",
        /* @__PURE__ */ l("button", { type: "button", className: "qz-link-button", onClick: () => $(!0), children: "Review" })
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss changed notes",
          onClick: () => {
            $(!1), I(null);
          },
          children: /* @__PURE__ */ l(Y, { name: "close" })
        }
      )
    ] }),
    D && /* @__PURE__ */ u("div", { className: "qz-notice qz-chat-message", role: "status", children: [
      /* @__PURE__ */ l("span", { children: D }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss message",
          onClick: () => _(""),
          children: /* @__PURE__ */ l(Y, { name: "close" })
        }
      )
    ] }),
    k && /* @__PURE__ */ u("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": k.failure.kind, children: [
      /* @__PURE__ */ l("p", { children: k.failure.message }),
      te === "embed" && /* @__PURE__ */ l("blockquote", { className: "qz-chat-failed", "aria-label": "Unconfirmed message", children: k.message }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: q || te !== "embed" && !b.trim(), onClick: ge, children: "Retry" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: q, onClick: () => N(null), children: "Dismiss" })
      ] })
    ] }),
    Pe && /* @__PURE__ */ u("div", { className: "qz-chat-chip qz-chat-skill", children: [
      /* @__PURE__ */ l(Y, { name: "spark" }),
      /* @__PURE__ */ u("span", { title: Pe.name, children: [
        "Skill: ",
        /* @__PURE__ */ l("strong", { children: Pe.name })
      ] }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          disabled: q,
          "aria-label": `Remove the skill ${Pe.name} from the next message`,
          title: "Remove skill",
          onClick: () => ye(null),
          children: /* @__PURE__ */ l(Y, { name: "close" })
        }
      )
    ] }),
    y !== void 0 && /* @__PURE__ */ u("div", { className: "qz-stack qz-chat-note", children: [
      /* @__PURE__ */ u("div", { className: "qz-chat-chip", children: [
        /* @__PURE__ */ l(Y, { name: "note" }),
        /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: y, children: y }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            disabled: q,
            "aria-label": `Remove ${y} from the next message`,
            title: "Remove note",
            onClick: () => i(f, y),
            children: /* @__PURE__ */ l(Y, { name: "close" })
          }
        )
      ] }),
      Nt && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "This note has unsaved changes. The agent sees only what is saved on disk." })
    ] })
  ] });
  return /* @__PURE__ */ u("section", { className: "qz-chat qz-stack", "aria-label": `Chat in ${n.name}`, children: [
    /* @__PURE__ */ u("div", { className: "qz-view-heading qz-chat-heading", children: [
      /* @__PURE__ */ u("div", { children: [
        /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Chat" }),
        /* @__PURE__ */ u("p", { className: "qz-chat-workspace", children: [
          "Working in ",
          /* @__PURE__ */ l("strong", { children: n.name }),
          /* @__PURE__ */ l("span", { className: "qz-mono qz-path qz-chat-workspace-path", children: n.path })
        ] })
      ] }),
      X && /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: Qe || T || B,
          title: Qe ? "Wait for the agent to finish before starting a new chat" : "Start a new Conversation in this Workspace",
          onClick: () => j(!0),
          children: [
            /* @__PURE__ */ l(Y, { name: "plus" }),
            "New chat"
          ]
        }
      ),
      B && X && /* @__PURE__ */ u(it, { label: "Start a new Conversation", onCancel: () => j(!1), children: [
        /* @__PURE__ */ u("p", { children: [
          "Start a new Conversation in ",
          n.name,
          "? The current one stays in KiroCrew’s chat list."
        ] }),
        Ct && /* @__PURE__ */ l("p", { role: "status", children: "Quartizo can’t check whether the agent is still working. If it is, it keeps working in the old Conversation." }),
        /* @__PURE__ */ u("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "primary",
              disabled: Qe || T,
              onClick: () => void We(),
              children: "Start new chat"
            }
          ),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: T, onClick: () => j(!1), children: "Cancel" })
        ] })
      ] })
    ] }),
    A && x && /* @__PURE__ */ l(
      ed,
      {
        api: e,
        workspaceId: x.workspaceId,
        workspaceName: ((ce = a.find((P) => P.id === x.workspaceId)) == null ? void 0 : ce.name) ?? n.name,
        data: x.data,
        onOpenNote: (P) => {
          $(!1), d({ workspaceId: x.workspaceId, path: P });
        },
        onClose: () => $(!1)
      }
    ),
    zt ? /* @__PURE__ */ u("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": "permission", children: [
      /* @__PURE__ */ l("p", { children: Xs }),
      /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => S((P) => P + 1), children: "Check again" }) })
    ] }) : Ct && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "Quartizo can’t check whether the agent is still working. You can start a new chat, but a running reply would continue in the old Conversation." }),
    te === "checking" && /* @__PURE__ */ l(ht, { label: "Loading Conversation…" }),
    te === "embed" && X && !zt && /* @__PURE__ */ l(
      "div",
      {
        ref: _e,
        className: "qz-chat-embed qz-panel-surface",
        role: "region",
        "aria-label": `Conversation in ${n.name}`,
        tabIndex: -1,
        children: /* @__PURE__ */ l(
          Io,
          {
            slotKey: X,
            agent: Oa,
            frameless: !0,
            startAtBottom: !0,
            onFileOpen: ot,
            aboveComposer: O,
            placeholder: `Message the Notes agent in ${n.name}`,
            composerControls: /* @__PURE__ */ u("span", { className: "qz-chat-composer-controls", "data-qz-composer-controls": "", children: [
              pt(at),
              ct(X, at)
            ] }),
            onSend: (P, ne) => de(P, ne, X)
          },
          X
        )
      }
    ),
    te === "start" && /* @__PURE__ */ u("div", { className: "qz-chat-start", children: [
      /* @__PURE__ */ u("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(Y, { name: "chat" }) }),
        /* @__PURE__ */ l("h2", { children: "Chat with the Notes agent" }),
        /* @__PURE__ */ l("p", { children: "Ask about the notes, tickets and TODOs in this Workspace." }),
        /* @__PURE__ */ l("div", { className: "qz-actions qz-chat-suggestions", role: "group", "aria-label": "Suggestions", children: Qs.map((P) => /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: q, onClick: () => {
          var ne;
          z((me) => hc(me, P)), (ne = ze.current) == null || ne.focus();
        }, children: P.replace(/: $/, "…") }, P)) })
      ] }),
      O,
      /* @__PURE__ */ u("form", { className: "qz-chat-composer qz-panel-surface", onSubmit: (P) => {
        P.preventDefault(), re();
      }, children: [
        /* @__PURE__ */ l(
          "textarea",
          {
            ref: ze,
            className: "qz-input",
            rows: 3,
            value: b,
            readOnly: q,
            "aria-label": `Message the Notes agent in ${n.name}`,
            "aria-describedby": `qz-chat-keys-${n.id}`,
            placeholder: "Ask about your notes, tickets or TODOs…",
            onChange: (P) => z(P.target.value),
            onKeyDown: Ie
          }
        ),
        /* @__PURE__ */ u("div", { className: "qz-actions", children: [
          pt(() => {
            var P;
            return (P = ze.current) == null ? void 0 : P.focus();
          }),
          ct(ie === void 0 && je === void 0 ? X : null, () => {
            var P;
            return (P = ze.current) == null ? void 0 : P.focus();
          }),
          /* @__PURE__ */ l("span", { id: `qz-chat-keys-${n.id}`, className: "qz-muted qz-note-message qz-chat-keys", children: "Enter sends · Shift+Enter adds a line" }),
          /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", role: "status", children: q ? "Sending…" : "" }),
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: q || !b.trim(), children: "Send" })
        ] })
      ] })
    ] })
  ] });
}
function di({ workspace: e, variant: t, onAsk: n }) {
  return /* @__PURE__ */ u(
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
        /* @__PURE__ */ l(Y, { name: "chat" }),
        "Ask in Chat"
      ]
    }
  );
}
const ui = "/md-notebook";
function sd(e) {
  return (e.split("/").pop() ?? e).replace(/\.md$/i, "");
}
const na = "#6757c7", hi = {
  headingColor: "theme",
  headingLines: "theme",
  lineColor: "theme"
};
function It(e) {
  return e === "accent" ? "accent" : typeof e == "string" && /^#[\da-f]{6}$/i.test(e) ? e : "theme";
}
function pi(e) {
  return e === "all" || e === "none" ? e : "theme";
}
function Dt(e) {
  if (e !== "theme")
    return e === "accent" ? "var(--qz-accent)" : e;
}
function aa(e) {
  const t = e / 255;
  return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4;
}
function wa(e, t, n) {
  return 0.2126 * aa(e) + 0.7152 * aa(t) + 0.0722 * aa(n);
}
function id(e) {
  if (!e.startsWith("#")) return;
  const t = parseInt(e.slice(1, 3), 16), n = parseInt(e.slice(3, 5), 16), a = parseInt(e.slice(5, 7), 16);
  return wa(t, n, a) >= Math.sqrt(1.05 * 0.05) - 0.05 ? "#000" : "#fff";
}
const od = 1500, ld = 3e3;
function fi(e, t, n) {
  const [a, r] = E(null), [s, o] = E(null);
  return V(() => {
    if (!t) return;
    let i = !1;
    return Kn(e).then((c) => {
      i || (r(c.workspaces.filter((d) => d.workspace.companion)), o(c.available ? null : { message: c.error ?? "The Markdown index is unavailable." }));
    }).catch((c) => !i && o(Ce(c))), () => {
      i = !0;
    };
  }, [e, t, n]), { companions: a, failure: s };
}
function gi(e, t, n, a, r, s, o) {
  const i = Pa(), [c, d] = E(null), h = (c == null ? void 0 : c.key) === n ? c.data : null, [p, f] = E(null), [m, g] = E(0), [y, b] = E(!1), z = H(r), q = H(s), C = H(o);
  z.current = r, q.current = s, C.current = o, V(() => {
    d(null), f(null);
  }, [n]), V(() => {
    if (!t || !i) return;
    let v = !1, R, D, _;
    const w = async () => {
      let S = !1;
      try {
        const B = await Ae(Kn(e));
        if (v) return;
        if (!B.available) throw new Error(B.error ?? "The Markdown index is unavailable.");
        const j = B.workspaces.filter(({ workspace: A }) => A.companion), T = j.filter(({ workspace: A }) => a === void 0 || A.id === a), M = Object.fromEntries(T.map(({ workspace: A, index: $ }) => [A.id, $]));
        S = T.some(({ index: A }) => A.state === "scanning");
        const x = JSON.stringify(j.map(({ workspace: A, index: $ }) => [A.id, A.columnsVersion, $.indexedAt])), I = JSON.stringify(M);
        if (D !== x) {
          const A = await Ae(z.current());
          if (v) return;
          d({ key: n, data: A }), D = x, _ = void 0;
        } else if (_ !== I) {
          const A = C.current;
          d(($) => ($ == null ? void 0 : $.key) === n ? { key: n, data: A($.data, M) } : $), _ = I;
        }
        f(null), b(!1);
      } catch (B) {
        v || (f(Ce(B)), b(!1));
      }
      v || (R = setTimeout(w, S ? od : ld));
    };
    return w(), () => {
      v = !0, clearTimeout(R);
    };
  }, [t, e, i, n, m, a]);
  const k = Oe(async () => {
    b(!0);
    try {
      await Ae(q.current()), f(null), g((v) => v + 1);
    } catch (v) {
      f(Ce(v));
    } finally {
      b(!1);
    }
  }, []), N = Oe(() => {
    b(!0), g((v) => v + 1);
  }, []);
  return { data: h, failure: p, busy: y, refresh: k, reload: N };
}
function mi({ statuses: e }) {
  const t = Date.now(), n = e.map((a) => Ko(a, t)).filter(Boolean);
  return /* @__PURE__ */ l("span", { className: "qz-index", role: "status", children: n.length > 0 && /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l("span", { className: "qz-dot", "data-attention": e.some((a) => a.state === "scanning" || !!Ia(a)) }),
    n.join(" · ")
  ] }) });
}
function bi({ statuses: e, names: t, onSettings: n }) {
  const a = new Set(e.map((s, o) => {
    const i = Ia(s);
    return i && (t != null && t[o]) ? `${t[o]}: ${i}` : i;
  }).filter(Boolean)), r = e.some((s) => s.state === "stale" || s.state === "error");
  return /* @__PURE__ */ l(ke, { children: [...a].map((s) => /* @__PURE__ */ u("div", { role: "note", className: "qz-notice qz-notice-action", children: [
    /* @__PURE__ */ l("span", { children: s }),
    r && n && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: n, children: "Check folders in Settings" })
  ] }, s)) });
}
function cd() {
  const [e, t] = E("");
  return V(() => {
    if (!e) return;
    const n = setTimeout(() => t(""), 4e3);
    return () => clearTimeout(n);
  }, [e]), [e, t];
}
function vi({ path: e, compact: t = !1 }) {
  const n = sd(e), [a, r] = E("idle");
  V(() => {
    if (a === "idle") return;
    const o = setTimeout(() => r("idle"), 1500);
    return () => clearTimeout(o);
  }, [a]);
  const s = async () => {
    try {
      await navigator.clipboard.writeText(n), r("copied");
    } catch {
      r("failed");
    }
  };
  return /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ u(
      "button",
      {
        type: "button",
        className: `qz-button${t ? " qz-icon-button" : ""}`,
        "data-variant": "quiet",
        onClick: () => void s(),
        "aria-label": `Copy note name “${n}”`,
        title: `Copy note name “${n}”`,
        children: [
          /* @__PURE__ */ l(Y, { name: a === "copied" ? "check" : "copy" }),
          (!t || a !== "idle") && (a === "copied" ? "Copied" : a === "failed" ? "Copy failed" : "Copy name")
        ]
      }
    ),
    /* @__PURE__ */ l("span", { className: "qz-visually-hidden", role: "status", children: a === "copied" ? "Note name copied." : a === "failed" ? "Could not copy note name." : "" })
  ] });
}
function dd(e, t) {
  return e === "unconfigured_status" ? t ? `no column for “${t}”` : "needs a column" : e.replace(/_/g, " ");
}
function ud(e) {
  var s;
  const t = e.active ?? !0, { companions: n, failure: a } = fi(e.api, t, e.workspaceId), r = (s = n == null ? void 0 : n.find((o) => o.workspace.id === e.workspaceId)) == null ? void 0 : s.workspace;
  return a && !n ? /* @__PURE__ */ l(xe, { failure: a }) : n ? /* @__PURE__ */ u("div", { className: "qz-stack qz-tasks-view", children: [
    /* @__PURE__ */ l(xe, { failure: a }),
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Tasks" }) }),
    n.length === 0 && /* @__PURE__ */ l(Jn, { onSettings: e.onSettings, children: "Tickets are Markdown notes. Connect a Workspace, a folder of Markdown files, to plan and track them here." }),
    n.length > 0 && !r && !a && /* @__PURE__ */ l(ht, { label: "Loading the selected Workspace…" }),
    n.map(({ workspace: o }) => /* @__PURE__ */ l("div", { hidden: o.id !== (r == null ? void 0 : r.id), children: /* @__PURE__ */ l(
      fd,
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
  ] }) : /* @__PURE__ */ l(ht, { label: "Loading Workspaces…" });
}
const hd = [
  ["progress", "Checklist progress"],
  ["path", "Note path"],
  ["badges", "Ticket badges"]
];
function zi({ preferences: e, onPreferencesChange: t, workspace: n }) {
  return /* @__PURE__ */ u("div", { className: "qz-board-view-settings", children: [
    /* @__PURE__ */ u("label", { className: "qz-field", children: [
      "Card density",
      /* @__PURE__ */ u("select", { className: "qz-input", value: e.boardDensity, onChange: (a) => t({ boardDensity: a.target.value === "compact" ? "compact" : "comfortable" }), children: [
        /* @__PURE__ */ l("option", { value: "comfortable", children: "Comfortable" }),
        /* @__PURE__ */ l("option", { value: "compact", children: "Compact" })
      ] })
    ] }),
    /* @__PURE__ */ u("fieldset", { className: "qz-board-setting-group", children: [
      /* @__PURE__ */ l("legend", { children: "Show on cards" }),
      hd.map(([a, r]) => /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: e.boardFields[a], onChange: (s) => t({ boardFields: { ...e.boardFields, [a]: s.target.checked } }) }),
        r
      ] }, a))
    ] }),
    /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
      /* @__PURE__ */ l("input", { type: "checkbox", checked: e.hideEmptyLanes, onChange: (a) => t({ hideEmptyLanes: a.target.checked }) }),
      "Hide empty columns"
    ] }),
    n && /* @__PURE__ */ u("fieldset", { className: "qz-board-setting-group qz-board-order-group", children: [
      /* @__PURE__ */ u("legend", { children: [
        "Column order in ",
        n.name
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-board-order-fields", children: n.columns.map((a) => {
        const r = `${n.id}:${a.id}`;
        return /* @__PURE__ */ u("label", { className: "qz-field", children: [
          a.label,
          " order",
          /* @__PURE__ */ u("select", { className: "qz-input", value: e.laneSort[r] ?? "manual", onChange: (s) => {
            t({ laneSort: { [r]: s.target.value === "title" ? "title" : "manual" } });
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
function Ha(e) {
  const [t, n] = E(!1), [a, r] = E(null), s = H(!0), o = H(!1);
  V(() => (s.current = !0, () => {
    s.current = !1;
  }), []);
  const i = async (d) => {
    if (o.current) return !1;
    o.current = !0, n(!0), r(null);
    try {
      return await Ae(d()), s.current && e(), !0;
    } catch (h) {
      if (s.current) {
        const p = Ce(h);
        p.status === 409 && (p.message += " Refresh to review the current file, then retry your change."), (p.message.includes("timed out") || !p.status) && (p.message += " The result may be unknown; refresh and check the file before retrying."), r(p);
      }
      return !1;
    } finally {
      o.current = !1, s.current && n(!1);
    }
  }, c = Oe(() => r(null), []);
  return { pending: t, failure: a, run: i, clear: c };
}
const pd = new Intl.Collator(void 0, { numeric: !0, sensitivity: "base" });
function qi(e) {
  return e ? { "--qz-status": e } : void 0;
}
function ki({ name: e, appearance: t }) {
  const n = t && Dt(t.color);
  return /* @__PURE__ */ u("span", { className: "qz-folder-label", style: n ? { "--qz-folder-label-color": n } : void 0, children: [
    n && /* @__PURE__ */ l("span", { className: "qz-folder-label-dot", "aria-hidden": "true" }),
    (t == null ? void 0 : t.emoji) && /* @__PURE__ */ l("span", { "aria-hidden": "true", children: t.emoji }),
    e
  ] });
}
function fd(e) {
  var K, Q, te, X, fe, Ne;
  const { api: t, workspace: n, active: a, preferences: r } = e, s = n.id, o = Ta(), { data: i, failure: c, busy: d, refresh: h, reload: p } = gi(
    t,
    a,
    String(s),
    s,
    () => Uo(t, s),
    () => Ma(t, { workspaceId: s, manual: !0 }),
    (L, se) => ({ ...L, index: se[String(s)] ?? L.index })
  ), f = Ha(p), [m, g] = cd(), y = (i == null ? void 0 : i.workspace.columns) ?? n.columns, { laneSort: b, hideEmptyLanes: z } = r, q = Xe(() => {
    const L = Ho(y, (i == null ? void 0 : i.tickets) ?? []);
    for (const se of y)
      b[`${s}:${se.id}`] === "title" && L[se.id].sort((ue, de) => pd.compare(ue.title, de.title));
    return L;
  }, [y, i, b, s]), [C, k] = E(!1), N = H(null), v = () => {
    var L, se;
    return (se = (L = N.current) == null ? void 0 : L.querySelector(".qz-menu-trigger")) == null ? void 0 : se.focus();
  }, [R, D] = E(!1), [_, w] = E(!1);
  V(() => {
    w(!1);
  }, [z]);
  const S = y.filter((L) => q[L.id].length === 0).length, B = [
    ...y.filter((L) => !z || _ || q[L.id].length > 0),
    ...q.repair.length > 0 ? [Ls] : []
  ], j = H(null), T = H(null), [M, x] = E({ start: !1, end: !1 }), I = !!i && B.length > 0;
  V(() => {
    const L = j.current;
    if (!L) return;
    const se = () => {
      const de = Math.abs(L.scrollLeft) > 1, re = L.scrollWidth - L.clientWidth - Math.abs(L.scrollLeft) > 1;
      x((ge) => ge.start === de && ge.end === re ? ge : { start: de, end: re });
    };
    se(), L.addEventListener("scroll", se, { passive: !0 });
    const ue = typeof ResizeObserver > "u" ? null : new ResizeObserver(se);
    return ue == null || ue.observe(L), () => {
      L.removeEventListener("scroll", se), ue == null || ue.disconnect();
    };
  }, [I, B.length]);
  const [A, $] = E(null), [J, W] = E(null), [G, he] = E(null), be = H(null);
  V(() => {
    var L;
    G && ((L = be.current) == null || L.focus());
  }, [G]);
  const [ze, _e] = E(!1), $e = !a || !!c || d || f.pending || ze || !!kt(i == null ? void 0 : i.index), [De, Je] = E(""), Be = ((K = y.find((L) => L.id === De)) == null ? void 0 : K.id) ?? ((Q = i == null ? void 0 : i.index.maintenance) == null ? void 0 : Q[0]) ?? y[0].id, [Pe, ye] = E(!1), [F, ee] = E(!1), [ie, pe] = E(!1), je = i ? [i.index] : [], ae = Oe((L) => {
    Je(L), pe(!0);
  }, []), [Ke, we] = E(null);
  V(() => {
    var se;
    if (!Ke || $e || !i) return;
    const L = Array.from(((se = j.current) == null ? void 0 : se.querySelectorAll("[data-note-path]")) ?? []).find((ue) => ue.dataset.notePath === Ke);
    L == null || L.focus(), we(null);
  }, [Ke, $e, i]);
  const ve = (L, se, ue) => {
    var re;
    if ($e || kt(i == null ? void 0 : i.index, L) || !i || (re = i.index.maintenance) != null && re.includes(se)) return;
    const de = b[`${s}:${se}`] === "title";
    de && L.lane === se || f.run(() => js(t, s, nl(i.tickets, L, se, de ? void 0 : ue))).then((ge) => {
      var We;
      if (!ge) return;
      we(L.path);
      const Ie = ((We = y.find((ot) => ot.id === se)) == null ? void 0 : We.label) ?? se;
      g(L.lane === se ? `Reordered “${L.title}”.` : `Moved “${L.title}” to ${Ie}.`);
    });
  }, Ve = (L) => () => {
    f.clear(), g(L), he(null), p();
  }, Me = (L, se) => {
    var re;
    const ue = T.current;
    if ($e || !ue || se === "repair" || ue.lane === se && b[`${s}:${se}`] === "title") return;
    L.preventDefault(), L.stopPropagation();
    const de = ((re = L.target.closest("li[data-ticket-path]")) == null ? void 0 : re.getAttribute("data-ticket-path")) ?? void 0;
    $((ge) => (ge == null ? void 0 : ge.lane) === se && ge.before === de ? ge : { lane: se, before: de });
  }, He = (L, se, ue) => {
    L.preventDefault(), L.stopPropagation();
    const de = T.current;
    if (T.current = null, $(null), !de || (ue == null ? void 0 : ue.path) === de.path) return;
    const re = ue && b[`${s}:${se}`] !== "title" ? q[se].filter((ge) => ge.path !== de.path).findIndex((ge) => ge.path === ue.path) : void 0;
    re !== void 0 && re < 0 || ve(de, se, re);
  }, Ze = (L) => {
    var We, ot;
    const se = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"], ue = L.target;
    if (!ue.hasAttribute("data-lane")) return;
    const de = Number(ue.dataset.lane), re = Number(ue.dataset.index);
    if (!se.includes(L.key) || Number.isNaN(de) || Number.isNaN(re)) return;
    let ge = de, Ie = re;
    if (L.key === "ArrowUp" && (Ie = Math.max(0, re - 1)), L.key === "ArrowDown" && (Ie = re + 1), L.key === "Home" && (Ie = 0), L.key === "End" && (Ie = Number.MAX_SAFE_INTEGER), L.key === "ArrowLeft" || L.key === "ArrowRight") {
      const zt = L.key === "ArrowLeft" ? -1 : 1;
      do
        ge += zt;
      while (ge >= 0 && ge < B.length && q[B[ge].id].length === 0);
      if (ge < 0 || ge >= B.length) return;
    }
    Ie = Math.min(Ie, q[B[ge].id].length - 1), L.preventDefault(), (ot = (We = j.current) == null ? void 0 : We.querySelector(`[data-lane="${ge}"][data-index="${Ie}"]`)) == null || ot.focus();
  };
  return /* @__PURE__ */ u("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l("div", { ref: N, className: "qz-toolbar", children: /* @__PURE__ */ u("div", { className: "qz-actions", children: [
      /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "primary",
          "aria-expanded": G === "create",
          onClick: () => {
            k(!1), he(G === "create" ? null : "create");
          },
          disabled: f.pending || ze,
          children: [
            /* @__PURE__ */ l(Y, { name: "plus" }),
            "New ticket"
          ]
        }
      ),
      /* @__PURE__ */ l(Ba, { label: "More board actions", children: (L) => /* @__PURE__ */ u(ke, { children: [
        /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-pressed": G === "promote",
            disabled: f.pending || ze,
            onClick: () => {
              L(), k(!1), he(G === "promote" ? null : "promote");
            },
            children: [
              /* @__PURE__ */ l(Y, { name: "note" }),
              "Use existing note"
            ]
          }
        ),
        /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-pressed": C,
            "aria-controls": `qz-board-view-${s}`,
            onClick: () => {
              L(), he(null), k((se) => !se);
            },
            children: [
              /* @__PURE__ */ l(Y, { name: "settings" }),
              "View options"
            ]
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
          L(), e.onSettings();
        }, children: "Customize columns" }),
        /* @__PURE__ */ l("hr", {}),
        /* @__PURE__ */ l(di, { workspace: (i == null ? void 0 : i.workspace) ?? n, variant: "quiet", onAsk: () => {
          L(), e.onAskChat((i == null ? void 0 : i.workspace) ?? n);
        } }),
        /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
          L(), o(ui);
        }, children: [
          /* @__PURE__ */ l(Y, { name: "external" }),
          "Open Kiro Notes"
        ] })
      ] }) })
    ] }) }),
    /* @__PURE__ */ u(
      "section",
      {
        id: `qz-board-view-${s}`,
        className: "qz-panel-surface qz-board-view-panel",
        "aria-label": "Board view settings",
        hidden: !C,
        onKeyDown: (L) => {
          L.key === "Escape" && (L.stopPropagation(), k(!1), v());
        },
        children: [
          /* @__PURE__ */ u("div", { className: "qz-board-view-heading", children: [
            /* @__PURE__ */ l("h3", { children: "View options" }),
            /* @__PURE__ */ l(
              "button",
              {
                type: "button",
                className: "qz-button qz-icon-button",
                "data-variant": "quiet",
                "aria-label": "Close view options",
                onClick: () => {
                  k(!1), v();
                },
                children: /* @__PURE__ */ l(Y, { name: "close" })
              }
            )
          ] }),
          /* @__PURE__ */ l(zi, { preferences: r, onPreferencesChange: e.onPreferencesChange, workspace: (i == null ? void 0 : i.workspace) ?? n })
        ]
      }
    ),
    ["create", "promote"].map((L) => /* @__PURE__ */ l("div", { hidden: G !== L, children: /* @__PURE__ */ l(md, { mode: L, api: t, workspace: n, columns: y, firstField: G === L ? be : void 0, disabled: !a || !!c || d || f.pending || !!kt(i == null ? void 0 : i.index), maintenance: (i == null ? void 0 : i.index.maintenance) ?? [], onBusy: _e, onChanged: Ve(L === "create" ? "Ticket created. It is in the first column." : "Note added to the board."), onClose: () => he(null), onMaintenanceNeeded: ae }) }, L)),
    /* @__PURE__ */ u("div", { className: "qz-toolbar qz-board-meta", children: [
      i && /* @__PURE__ */ u("span", { className: "qz-result-count", children: [
        i.tickets.length,
        " ",
        i.tickets.length === 1 ? "ticket" : "tickets"
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        i && z && S > 0 && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": _,
            onClick: () => w((L) => !L),
            children: _ ? "Hide empty columns" : `Show empty columns (${S})`
          }
        ),
        /* @__PURE__ */ l(mi, { statuses: je }),
        c && /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": "Refresh", onClick: () => void h(), disabled: d || f.pending, children: [
          /* @__PURE__ */ l(Y, { name: "refresh" }),
          "Try again"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(bi, { statuses: je, names: [n.name], onSettings: e.onSettings }),
    /* @__PURE__ */ l(xe, { failure: c }),
    /* @__PURE__ */ l(xe, { failure: f.failure }),
    m && !f.failure && /* @__PURE__ */ u("p", { className: "qz-success", role: "status", children: [
      /* @__PURE__ */ l(Y, { name: "check" }),
      m
    ] }),
    kt(i == null ? void 0 : i.index) && i && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: kt(i.index) }),
    ie || ((te = f.failure) == null ? void 0 : te.code) === "rank_exhausted" || ((X = f.failure) == null ? void 0 : X.code) === "maintenance_pending" || (fe = i == null ? void 0 : i.index.maintenance) != null && fe.length ? /* @__PURE__ */ u("section", { className: "qz-notice qz-stack", "aria-labelledby": `qz-repair-order-${s}`, children: [
      /* @__PURE__ */ l("h3", { id: `qz-repair-order-${s}`, className: "qz-notice-title", children: "Repair card order" }),
      /* @__PURE__ */ l("p", { children: "A column ran out of room between card positions, so cards can’t move there until it’s repaired. Progress is saved if interrupted." }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("select", { className: "qz-input", "aria-label": "Column to repair", value: Be, onChange: (L) => Je(L.target.value), children: y.map((L) => /* @__PURE__ */ l("option", { value: L.id, children: L.label }, L.id)) }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => ye(!0), disabled: !a || f.pending || !!(i != null && i.index.writeBlocked), children: "Repair column…" })
      ] }),
      Pe && /* @__PURE__ */ u(it, { label: "Repair card order", onCancel: () => ye(!1), children: [
        /* @__PURE__ */ l("p", { children: "Update the card order in each note of this column? Other editors may see progress before all files finish." }),
        !!((Ne = i == null ? void 0 : i.index.maintenance) != null && Ne.includes(Be)) && /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l("input", { type: "checkbox", checked: F, onChange: (L) => ee(L.target.checked), disabled: f.pending }),
          "Keep the latest note contents and resume ordering after an external edit"
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !a || f.pending || !!(i != null && i.index.writeBlocked), onClick: () => void f.run(() => tl(t, s, Be, F)).then((L) => {
            L && (ye(!1), ee(!1), pe(!1));
          }), children: "Repair column" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: f.pending, onClick: () => ye(!1), children: "Cancel" })
        ] })
      ] })
    ] }) : null,
    J && /* @__PURE__ */ u(it, { label: "Remove ticket", onCancel: () => W(null), children: [
      /* @__PURE__ */ u("p", { children: [
        "Remove “",
        J.title,
        "” from the board? Its note and TODOs will remain."
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-destructive",
            disabled: f.pending,
            onClick: () => {
              const L = J;
              W(null), f.run(() => il(t, s, L)).then((se) => {
                se && g(`Removed “${L.title}” from the board. The note is untouched.`);
              });
            },
            children: "Remove ticket"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => W(null), children: "Cancel" })
      ] })
    ] }),
    !i && !c && /* @__PURE__ */ l(ht, { label: "Loading the board…" }),
    i && i.tickets.length === 0 && i.index.state !== "scanning" && /* @__PURE__ */ u("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(Y, { name: "board" }) }),
      /* @__PURE__ */ u("h3", { children: [
        "No tickets in “",
        n.name,
        "” yet"
      ] }),
      /* @__PURE__ */ l("p", { children: "Create a ticket, or turn an existing note into one." }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "primary", disabled: f.pending || ze, onClick: () => he("create"), children: [
          /* @__PURE__ */ l(Y, { name: "plus" }),
          "New ticket"
        ] }),
        /* @__PURE__ */ u("button", { type: "button", className: "qz-button", disabled: f.pending || ze, onClick: () => he("promote"), children: [
          /* @__PURE__ */ l(Y, { name: "note" }),
          "Use existing note"
        ] })
      ] })
    ] }),
    i && B.length > 0 && R && /* @__PURE__ */ u("p", { className: "qz-muted qz-board-hint", role: "status", children: [
      "Arrow keys move between cards.",
      (M.start || M.end) && " More columns are to the side."
    ] }),
    i && B.length > 0 && /* @__PURE__ */ l("div", { className: "qz-board-wrap", "data-more-start": M.start || void 0, "data-more-end": M.end || void 0, children: /* @__PURE__ */ l(
      "div",
      {
        ref: j,
        className: "qz-board",
        "data-density": r.boardDensity,
        tabIndex: 0,
        onKeyDown: Ze,
        "aria-label": `Board of ${n.name}`,
        role: "group",
        onFocus: (L) => D(L.target instanceof HTMLElement && L.target.hasAttribute("data-lane") && L.target.matches(":focus-visible")),
        onBlur: (L) => {
          L.relatedTarget instanceof HTMLElement && L.relatedTarget.hasAttribute("data-lane") || D(!1);
        },
        children: B.map(({ id: L, label: se, color: ue }, de) => /* @__PURE__ */ u(
          "section",
          {
            "aria-label": se,
            className: "qz-lane",
            "data-lane-status": L,
            style: qi(ue),
            "data-drop-target": (A == null ? void 0 : A.lane) === L || void 0,
            onDragOver: (re) => Me(re, L),
            onDragLeave: (re) => {
              re.relatedTarget instanceof Node && re.currentTarget.contains(re.relatedTarget) || $((ge) => (ge == null ? void 0 : ge.lane) === L ? null : ge);
            },
            onDrop: (re) => {
              L !== "repair" && He(re, L);
            },
            children: [
              /* @__PURE__ */ u("h3", { className: "qz-lane-heading", children: [
                /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
                se,
                /* @__PURE__ */ l("span", { className: "qz-count", children: q[L].length })
              ] }),
              L === "repair" && /* @__PURE__ */ l("p", { className: "qz-lane-help qz-muted", children: "Choose a column for tickets with an old status. Open a note to fix other ticket details." }),
              q[L].length === 0 && /* @__PURE__ */ l("p", { className: "qz-lane-empty", children: "No tickets" }),
              /* @__PURE__ */ l("ul", { className: "qz-cards", children: q[L].map((re, ge) => /* @__PURE__ */ l(
                "li",
                {
                  "data-ticket-path": re.path,
                  "data-drop-before": (A == null ? void 0 : A.lane) === L && A.before === re.path || void 0,
                  draggable: !$e && !kt(i.index, re),
                  onDragStart: (Ie) => {
                    T.current = re, Ie.dataTransfer.setData("text/plain", re.path), Ie.dataTransfer.effectAllowed = "move";
                  },
                  onDragEnd: () => {
                    T.current = null, $(null);
                  },
                  onDrop: (Ie) => {
                    L !== "repair" && He(Ie, L, re);
                  },
                  children: /* @__PURE__ */ l(
                    bd,
                    {
                      ticket: re,
                      lane: de,
                      index: ge,
                      columns: y,
                      onOpen: () => e.onOpenNote({ workspaceId: s, path: re.path }),
                      disabled: $e || !!kt(i.index, re),
                      maintenance: i.index.maintenance ?? [],
                      canReorder: b[`${s}:${L}`] !== "title",
                      fields: r.boardFields,
                      folder: n.name,
                      folderAppearance: r.folderAppearance[String(s)],
                      onMove: (Ie, We) => ve(re, Ie, We),
                      onDemote: () => W(re),
                      count: q[L].length
                    }
                  )
                },
                re.path
              )) })
            ]
          },
          L
        ))
      }
    ) })
  ] });
}
function gd(e) {
  const t = e.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return t ? `tickets/${t}.md` : "";
}
function md(e) {
  const [t, n] = E(""), [a, r] = E(!1), [s, o] = E(""), [i, c] = E(""), [d, h] = E(""), p = (e.columns.find((M) => M.id === d) ?? e.columns[0]).id, [f, m] = E(null), [g, y] = E(null), [b, z] = E(!1), q = H(0), C = H(!0);
  V(() => (C.current = !0, () => {
    C.current = !1, q.current++;
  }), []);
  const k = Ha(e.onChanged);
  V(() => (e.onBusy(k.pending), () => e.onBusy(!1)), [k.pending, e.onBusy]);
  const N = e.disabled || k.pending || b, v = e.maintenance.includes(p);
  V(() => {
    var M, x;
    (((M = k.failure) == null ? void 0 : M.code) === "rank_exhausted" || ((x = k.failure) == null ? void 0 : x.code) === "maintenance_pending") && e.onMaintenanceNeeded(p);
  }, [k.failure, e.onMaintenanceNeeded, p]);
  const R = () => {
    q.current++, z(!1), n(""), r(!1), o(""), c(""), m(null), y(null), e.onClose();
  }, D = t.trim().endsWith(".md") ? t.trim() : `${t.trim()}.md`, _ = async () => {
    const M = ++q.current;
    z(!0), y(null), m(null);
    try {
      const x = await Ae(en(e.api, e.workspace.id, D));
      C.current && M === q.current && m(x);
    } catch (x) {
      C.current && M === q.current && y(Ce(x));
    } finally {
      C.current && M === q.current && z(!1);
    }
  }, w = async () => {
    await k.run(() => e.mode === "create" ? Vo(e.api, e.workspace.id, { path: D, title: s.trim(), body: i, status: p }) : Qo(e.api, e.workspace.id, f, p)) && C.current && (n(""), r(!1), o(""), c(""), m(null), e.onClose());
  }, S = e.mode === "create", B = S ? "New ticket" : "Use existing note", j = !N && !v && !!t.trim() && (S ? !!s.trim() : !!f), T = S ? s.trim() ? t.trim() ? "" : "Enter a note path" : "Enter a title" : t.trim() ? f ? "" : "Preview the note first" : "Enter the note’s path";
  return /* @__PURE__ */ u("section", { className: "qz-panel-surface qz-ticket-form", "aria-label": B, children: [
    /* @__PURE__ */ l("h3", { children: B }),
    /* @__PURE__ */ u("form", { className: "qz-stack", onSubmit: (M) => {
      M.preventDefault(), j && w();
    }, children: [
      S && /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Title",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: e.firstField,
            placeholder: "Fix login",
            value: s,
            disabled: k.pending,
            onChange: (M) => {
              o(M.target.value), a || n(gd(M.target.value));
            }
          }
        )
      ] }),
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Note path in ",
        e.workspace.name,
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: S ? void 0 : e.firstField,
            placeholder: "tickets/fix-login.md",
            value: t,
            disabled: k.pending,
            onChange: (M) => {
              q.current++, z(!1), n(M.target.value), r(!!M.target.value), m(null);
            }
          }
        ),
        S && !a && !!t && /* @__PURE__ */ l("span", { className: "qz-muted qz-field-hint", children: "Suggested from the title. Edit it to choose another location." })
      ] }),
      S ? /* @__PURE__ */ u("label", { className: "qz-field", children: [
        /* @__PURE__ */ u("span", { children: [
          "Description ",
          /* @__PURE__ */ l("span", { className: "qz-muted", children: "· Optional Markdown" })
        ] }),
        /* @__PURE__ */ l("textarea", { className: "qz-input", placeholder: "What needs to happen?", value: i, disabled: k.pending, onChange: (M) => c(M.target.value), rows: 4 })
      ] }) : /* @__PURE__ */ u(ke, { children: [
        /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: N || !t.trim(), onClick: () => void _(), children: "Preview note" }) }),
        f && /* @__PURE__ */ u(ke, { children: [
          /* @__PURE__ */ l("pre", { className: "qz-mono qz-note-preview", children: f.content }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note’s content and existing properties are preserved." })
        ] })
      ] }),
      (S || f) && /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Initial status",
        /* @__PURE__ */ l("select", { className: "qz-input", value: p, disabled: k.pending, onChange: (M) => h(M.target.value), children: e.columns.map((M) => /* @__PURE__ */ l("option", { value: M.id, children: M.label }, M.id)) })
      ] }),
      v && /* @__PURE__ */ l("span", { className: "qz-notice", children: "Resume ordering maintenance for this column before adding a ticket." }),
      /* @__PURE__ */ l(xe, { failure: g }),
      /* @__PURE__ */ l(xe, { failure: k.failure }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !j, children: S ? "Create ticket" : "Add to board" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: k.pending, onClick: R, children: "Cancel" }),
        !j && T && /* @__PURE__ */ u("span", { className: "qz-muted qz-form-hint", children: [
          T,
          " to continue."
        ] })
      ] })
    ] })
  ] });
}
function bd(e) {
  const { ticket: t, fields: n, folderAppearance: a } = e, r = t.lane === "repair" ? "" : t.lane, s = a && (a.emoji || a.color !== "theme"), o = H(null);
  return V(() => {
    const i = (c) => {
      const d = o.current;
      d != null && d.open && !(c.target instanceof Node && d.contains(c.target)) && (d.open = !1);
    };
    return document.addEventListener("mousedown", i), () => document.removeEventListener("mousedown", i);
  }, []), /* @__PURE__ */ u("article", { className: "qz-ticket", children: [
    /* @__PURE__ */ u("div", { className: "qz-ticket-content", children: [
      /* @__PURE__ */ u("button", { type: "button", className: "qz-note-link", "data-lane": e.lane, "data-index": e.index, "data-note-path": t.path, "aria-label": `Open note: ${t.title}`, onClick: e.onOpen, children: [
        t.title,
        /* @__PURE__ */ l(Y, { name: "external" })
      ] }),
      n.path && /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: t.path, children: t.path }),
      n.progress && t.todos.total > 0 && /* @__PURE__ */ u("div", { className: "qz-ticket-progress", children: [
        /* @__PURE__ */ l("progress", { value: t.todos.done, max: t.todos.total, "aria-label": `Checklist progress for ${t.title}` }),
        /* @__PURE__ */ u("span", { title: "Completed TODOs", children: [
          t.todos.done,
          "/",
          t.todos.total
        ] })
      ] }),
      n.badges && (s || t.diagnostics.length > 0) && /* @__PURE__ */ u("div", { className: "qz-actions qz-ticket-badges", children: [
        s && /* @__PURE__ */ l(ki, { name: e.folder, appearance: a }),
        t.diagnostics.map((i) => /* @__PURE__ */ l("span", { className: "qz-badge", title: i.message, children: dd(i.code, t.status) }, i.code))
      ] })
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-ticket-footer", children: [
      !r && /* @__PURE__ */ l("div", { className: "qz-ticket-status", children: /* @__PURE__ */ u(
        "select",
        {
          className: "qz-input",
          "aria-label": `Move ${t.title} to column`,
          value: r,
          disabled: e.disabled,
          title: t.status ? `Status “${t.status}” has no column. Move it to one.` : "Move to column",
          onChange: (i) => e.onMove(i.target.value),
          children: [
            /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose a column…" }),
            e.columns.map((i) => /* @__PURE__ */ l("option", { value: i.id, disabled: e.maintenance.includes(i.id), children: i.label }, i.id))
          ]
        }
      ) }),
      /* @__PURE__ */ u("details", { ref: o, className: "qz-ticket-actions", onKeyDown: (i) => {
        var c, d;
        i.key !== "Escape" || !((c = o.current) != null && c.open) || (i.stopPropagation(), o.current.open = !1, (d = o.current.querySelector("summary")) == null || d.focus());
      }, children: [
        /* @__PURE__ */ l("summary", { className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": `Actions for ${t.title}`, title: "Ticket actions", children: /* @__PURE__ */ l(Y, { name: "more" }) }),
        /* @__PURE__ */ u("div", { className: "qz-ticket-action-list", children: [
          r && /* @__PURE__ */ u("div", { role: "group", "aria-label": `Move ${t.title} to`, className: "qz-ticket-move", children: [
            /* @__PURE__ */ l("span", { className: "qz-muted qz-ticket-move-label", children: "Move to" }),
            e.columns.filter((i) => i.id !== r).map((i) => /* @__PURE__ */ u(
              "button",
              {
                type: "button",
                className: "qz-button",
                "data-variant": "quiet",
                "aria-label": `Move ${t.title} to ${i.label}`,
                "data-lane-status": i.id,
                disabled: e.disabled || e.maintenance.includes(i.id),
                onClick: () => {
                  o.current && (o.current.open = !1), e.onMove(i.id);
                },
                children: [
                  /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true", style: qi(i.color) }),
                  i.label
                ]
              },
              i.id
            ))
          ] }),
          /* @__PURE__ */ l(vi, { path: t.path }),
          e.canReorder && /* @__PURE__ */ u(ke, { children: [
            /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} up`, disabled: e.disabled || e.index === 0 || !r, onClick: () => e.onMove(r, e.index - 1), children: [
              /* @__PURE__ */ l(Y, { name: "up" }),
              "Move up"
            ] }),
            /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} down`, disabled: e.disabled || e.index >= e.count - 1 || !r, onClick: () => e.onMove(r, e.index + 1), children: [
              /* @__PURE__ */ l(Y, { name: "down" }),
              "Move down"
            ] })
          ] }),
          /* @__PURE__ */ u("button", { type: "button", className: "qz-button qz-destructive", "data-variant": "quiet", "aria-label": `Remove ${t.title} from board`, disabled: e.disabled, onClick: e.onDemote, children: [
            /* @__PURE__ */ l(Y, { name: "minus" }),
            "Remove ticket…"
          ] })
        ] })
      ] })
    ] })
  ] });
}
const Er = 20, vd = 40, zd = 200;
function qd(e) {
  var ye;
  const { api: t, preferences: n, onPreferencesChange: a, workspaceId: r, active: s = !0 } = e, o = Ta(), { companions: i, failure: c } = fi(t, s, r), { todoScope: d, todoState: h, todoFilters: p } = n, [f, m] = E(""), g = H(null), [y, b] = E(""), [z, q] = E(!1), C = (n.todoScope !== "all" ? 1 : 0) + (n.todoState !== "open" ? 1 : 0), [k, N] = E(""), v = p.find((F) => F.name.toLocaleLowerCase() === k.trim().toLocaleLowerCase()), R = !!k.trim() && (p.length < Er || !!v), D = p.find((F) => F.name === y), _ = (D == null ? void 0 : D.scope) === d && (D == null ? void 0 : D.state) === h && (D == null ? void 0 : D.search) === f ? D.name : "", w = (F) => {
    const ee = p.find((ie) => ie.name === F);
    b(F), ee && (a({ todoScope: ee.scope, todoState: ee.state }), m(ee.search));
  }, S = (F) => {
    if (F.preventDefault(), !R) return;
    const ee = { name: (v == null ? void 0 : v.name) ?? k.trim(), scope: d, state: h, search: f };
    a({ todoFilters: v ? p.map((ie) => ie === v ? ee : ie) : [...p, ee] }), b(ee.name), N("");
  }, B = () => {
    a({ todoFilters: p.filter((F) => F.name !== _) }), b("");
  }, j = (ye = i == null ? void 0 : i.find((F) => F.workspace.id === r)) == null ? void 0 : ye.workspace.name, T = d === "workspace" ? r ?? void 0 : void 0, M = s && !!(i != null && i.length) && (d === "all" || T !== void 0), { data: x, failure: I, busy: A, refresh: $, reload: J } = gi(
    t,
    M,
    `${d}:${T ?? ""}:${h}`,
    T,
    () => Wo(t, h, T),
    () => Ma(t, { workspaceId: T, manual: !0 }),
    (F, ee) => ({ ...F, index: ee })
  ), W = Xe(() => Zo((x == null ? void 0 : x.groups) ?? [], f), [x, f]), G = W.reduce((F, ee) => F + ee.items.length, 0), he = x ? Object.entries(x.index) : [], be = he.map(([, F]) => F), ze = he.map(([F]) => {
    var ee;
    return (ee = i == null ? void 0 : i.find((ie) => String(ie.workspace.id) === F)) == null ? void 0 : ee.workspace.name;
  }), _e = Ha(J), [$e, De] = E(null), Je = (F, ee) => `${F.workspaceId}:${F.path}:${ee.ordinal}`, Be = (F, ee, ie) => {
    !s || _e.pending || I || A || kt(x == null ? void 0 : x.index[String(F.workspaceId)], F) || ee.markerStart === void 0 || (De(Je(F, ee)), _e.run(() => el(t, F, ee, ie)).finally(() => De(null)));
  };
  if (c) return /* @__PURE__ */ l(xe, { failure: c });
  if (!i) return /* @__PURE__ */ l(ht, { label: "Loading Workspaces…" });
  const Pe = /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "TODOs" });
  return i.length === 0 ? /* @__PURE__ */ u("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: Pe }),
    /* @__PURE__ */ l(Jn, { onSettings: e.onSettings, children: "Connect a Workspace, a folder of Markdown files, to find and complete its TODOs." })
  ] }) : /* @__PURE__ */ u("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ u("div", { className: "qz-view-heading", children: [
      Pe,
      /* @__PURE__ */ l(Ba, { label: "More TODO actions", children: (F) => /* @__PURE__ */ l(ke, { children: /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
        F(), o(ui);
      }, children: [
        /* @__PURE__ */ l(Y, { name: "external" }),
        "Open Kiro Notes"
      ] }) }) })
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-todo-search-row", children: [
      /* @__PURE__ */ u("label", { className: "qz-field qz-todo-search", children: [
        /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: "Search" }),
        /* @__PURE__ */ u("span", { className: "qz-search", children: [
          /* @__PURE__ */ l(Y, { name: "search" }),
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input",
              ref: g,
              type: "search",
              placeholder: "Search TODOs or notes…",
              value: f,
              maxLength: zd,
              onChange: (F) => m(F.target.value)
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          "aria-expanded": z,
          "aria-controls": "qz-todo-filters",
          "aria-label": C ? `Filter, ${C} active` : "Filter",
          onClick: () => q((F) => !F),
          children: [
            /* @__PURE__ */ l(Y, { name: "filter" }),
            "Filter",
            C > 0 && /* @__PURE__ */ l("span", { className: "qz-count", "aria-hidden": "true", children: C })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ u("div", { id: "qz-todo-filters", className: "qz-todo-filters qz-panel-surface", hidden: !z, children: [
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Search in",
        /* @__PURE__ */ u("select", { className: "qz-input", value: d, onChange: (F) => a({ todoScope: F.target.value === "workspace" ? "workspace" : "all" }), children: [
          /* @__PURE__ */ l("option", { value: "all", children: "All Workspaces" }),
          /* @__PURE__ */ l("option", { value: "workspace", children: j ? `This Workspace (${j})` : "This Workspace" })
        ] })
      ] }),
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Show",
        /* @__PURE__ */ u("select", { className: "qz-input", value: h, onChange: (F) => a({ todoState: F.target.value }), children: [
          /* @__PURE__ */ l("option", { value: "open", children: "Open" }),
          /* @__PURE__ */ l("option", { value: "done", children: "Completed" }),
          /* @__PURE__ */ l("option", { value: "all", children: "All" })
        ] })
      ] }),
      /* @__PURE__ */ u("details", { className: "qz-todo-saved-filters", children: [
        /* @__PURE__ */ l("summary", { className: "qz-button", "data-variant": "quiet", children: "Saved filters" }),
        /* @__PURE__ */ u("div", { className: "qz-todo-saved-controls", children: [
          p.length > 0 && /* @__PURE__ */ u("div", { className: "qz-todo-saved-row", children: [
            /* @__PURE__ */ u("label", { className: "qz-field", children: [
              "Saved filter",
              /* @__PURE__ */ u("select", { className: "qz-input", value: _, onChange: (F) => w(F.target.value), children: [
                /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose a filter" }),
                p.map((F) => /* @__PURE__ */ l("option", { value: F.name, children: F.name }, F.name))
              ] })
            ] }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: !_, onClick: B, children: "Remove saved filter" })
          ] }),
          /* @__PURE__ */ u("form", { className: "qz-todo-saved-row", onSubmit: S, children: [
            /* @__PURE__ */ u("label", { className: "qz-field", children: [
              "Filter name",
              /* @__PURE__ */ l("input", { className: "qz-input", value: k, maxLength: vd, onChange: (F) => N(F.target.value) })
            ] }),
            /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: !R, children: v ? "Update saved filter" : "Save current filter" }),
            p.length >= Er && !v && /* @__PURE__ */ l("p", { className: "qz-muted", children: "Remove a saved filter to add another." })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-toolbar qz-board-meta", children: [
      x && /* @__PURE__ */ u("span", { className: "qz-result-count", role: "status", children: [
        G,
        " ",
        G === 1 ? "item" : "items",
        " in ",
        W.length,
        " ",
        W.length === 1 ? "note" : "notes"
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(mi, { statuses: be }),
        I && /* @__PURE__ */ u("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": "Refresh", onClick: () => void $(), disabled: A || _e.pending, children: [
          /* @__PURE__ */ l(Y, { name: "refresh" }),
          "Try again"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(bi, { statuses: be, names: ze, onSettings: e.onSettings }),
    /* @__PURE__ */ l(xe, { failure: I }),
    /* @__PURE__ */ l(xe, { failure: _e.failure }),
    (x == null ? void 0 : x.truncated) && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: "Only the first items are listed. Narrow the list with Filter." }),
    !x && !I && /* @__PURE__ */ l(ht, { label: "Loading TODOs…" }),
    x && W.length === 0 && /* @__PURE__ */ u("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(Y, { name: f.trim() ? "search" : "checklist" }) }),
      /* @__PURE__ */ l("h3", { children: f.trim() ? "No matching TODOs" : "No TODOs to show" }),
      /* @__PURE__ */ l("p", { children: f.trim() ? "Try a different search or clear the filter." : "Choose a different Workspace or completion status to see more." }),
      f.trim() && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => {
        var F;
        m(""), (F = g.current) == null || F.focus();
      }, children: "Clear search" })
    ] }),
    /* @__PURE__ */ l("div", { className: "qz-stack", children: W.map((F) => /* @__PURE__ */ u("section", { "aria-label": F.title, className: "qz-todo-note qz-panel-surface", children: [
      /* @__PURE__ */ u("header", { className: "qz-todo-header", children: [
        /* @__PURE__ */ l("span", { className: "qz-note-icon", children: /* @__PURE__ */ l(Y, { name: "note" }) }),
        /* @__PURE__ */ u("div", { className: "qz-todo-identity", children: [
          /* @__PURE__ */ u("h3", { children: [
            F.title,
            F.ticket && F.status && /* @__PURE__ */ u("span", { className: "qz-status-pill", "data-lane-status": F.status, children: [
              /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
              F.statusLabel ?? F.status
            ] })
          ] }),
          /* @__PURE__ */ u("p", { className: "qz-todo-meta", children: [
            /* @__PURE__ */ l(ki, { name: F.workspace, appearance: n.folderAppearance[String(F.workspaceId)] }),
            /* @__PURE__ */ l("span", { "aria-hidden": "true", children: "/" }),
            /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: F.path, children: F.path })
          ] })
        ] }),
        /* @__PURE__ */ l(vi, { path: F.path, compact: !0 })
      ] }),
      /* @__PURE__ */ l("ul", { className: "qz-todo-list", children: F.items.map((ee) => /* @__PURE__ */ u("li", { className: "qz-todo-row", "data-checked": ee.checked, style: { paddingInlineStart: `${Math.min(ee.depth, 4) * 0.8}rem` }, children: [
        /* @__PURE__ */ l("label", { className: "qz-todo-check", children: /* @__PURE__ */ l(
          "input",
          {
            type: "checkbox",
            "aria-label": `Complete ${Qn(ee.text)}`,
            checked: ee.checked,
            disabled: $e === Je(F, ee) || !!I || !!kt(x == null ? void 0 : x.index[String(F.workspaceId)], F) || ee.markerStart === void 0,
            "aria-busy": $e === Je(F, ee) || void 0,
            onChange: (ie) => Be(F, ee, ie.target.checked)
          }
        ) }),
        /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-todo-open",
            "aria-label": `Open note: ${Qn(ee.text)}`,
            onClick: () => e.onOpenNote({ workspaceId: F.workspaceId, path: F.path }),
            children: [
              /* @__PURE__ */ l("span", { className: "qz-todo-text", children: Qn(ee.text) }),
              /* @__PURE__ */ u("span", { className: "qz-todo-where", children: [
                ee.heading ? `${ee.heading} · ` : "",
                "line ",
                ee.line
              ] })
            ]
          }
        )
      ] }, ee.ordinal)) })
    ] }, `${F.workspaceId}:${F.path}`)) })
  ] });
}
function Rr(e) {
  let t = "";
  for (let n = 0; n < e.length; n++) {
    const a = e[n], r = a.toLowerCase();
    t += r.length === 1 ? r : a;
  }
  return t;
}
const Ar = /^[\p{L}\p{N}_]$/u;
function kd(e, t) {
  if (t <= 0) return "";
  const n = e.charCodeAt(t - 1);
  if (n >= 56320 && n <= 57343 && t >= 2) {
    const a = e.charCodeAt(t - 2);
    if (a >= 55296 && a <= 56319) return e.slice(t - 2, t);
  }
  return e[t - 1];
}
function yd(e, t) {
  if (t >= e.length) return "";
  const n = e.codePointAt(t);
  return String.fromCodePoint(n);
}
function wd(e, t, n) {
  const a = kd(e, t), r = yd(e, n);
  return !(a && Ar.test(a)) && !(r && Ar.test(r));
}
function xa(e, t, n) {
  if (t === "") return [];
  const a = n.matchCase ? e : Rr(e), r = n.matchCase ? t : Rr(t), s = [];
  let o = 0;
  for (; o <= a.length - r.length; ) {
    const i = a.indexOf(r, o);
    if (i < 0) break;
    const c = i + r.length;
    if (n.wholeWord && !wd(e, i, c)) {
      o = i + 1;
      continue;
    }
    s.push({ start: i, end: c }), o = c;
  }
  return s;
}
function xd(e, t, n) {
  return e.slice(0, t.start) + n + e.slice(t.end);
}
function _d(e, t, n, a) {
  const r = xa(e, t, a);
  if (r.length === 0) return { text: e, count: 0 };
  let s = "", o = 0;
  for (const i of r)
    s += e.slice(o, i.start) + n, o = i.end;
  return { text: s + e.slice(o), count: r.length };
}
function Cd(e) {
  const t = { folders: /* @__PURE__ */ new Map(), notes: [] };
  for (const n of e) {
    let a = t;
    for (const r of n.path.split("/").slice(0, -1)) {
      let s = a.folders.get(r);
      s || (s = { folders: /* @__PURE__ */ new Map(), notes: [] }, a.folders.set(r, s)), a = s;
    }
    a.notes.push(n);
  }
  return t;
}
function bn(e) {
  const t = e.content.startsWith("\uFEFF") ? "\uFEFF" : "", n = e.content.slice(t.length), a = n.replace(/\r\n/g, ""), r = a.length !== n.length, s = a.includes("\r") || r && a.includes(`
`) ? "mixed" : r ? `\r
` : `
`;
  return { source: e, text: n.replace(/\r\n?/g, `
`), bom: t, lineEnding: s };
}
function _a(e) {
  return e.lineEnding === "mixed" ? e.source.content : e.bom + (e.lineEnding === `\r
` ? e.text.replace(/\n/g, `\r
`) : e.text);
}
function yi(e, t, n) {
  const a = e.split(`
`);
  if (!Number.isInteger(t) || !Number.isInteger(n) || t < 0 || n <= t || n > a.length) return null;
  let r = 0;
  for (let o = 0; o < t; o++) r += a[o].length + 1;
  let s = r + a[t].length;
  for (let o = t + 1; o < n; o++) s += 1 + a[o].length;
  return { from: r, to: s };
}
function Nd(e, t, n) {
  const a = yi(e, t, t + 1);
  if (!a) return e;
  const r = /^([ \t]*- \[)( |x)(\] )/.exec(e.slice(a.from, a.to));
  if (!r) return e;
  const s = a.from + r[1].length;
  return e.slice(0, s) + (n ? "x" : " ") + e.slice(s + 1);
}
function wi(e) {
  const t = _a(e);
  return t === e.source.content ? null : t;
}
function Ed(e) {
  return !!e && (!!e.conflict || wi(e) !== null);
}
function Rd(e, t, n) {
  const a = yi(e, t, n);
  return a ? { start: t, end: n, ...a, original: e } : null;
}
function Ad(e, t) {
  return t.slice(e.from, t.length - (e.original.length - e.to));
}
function Sd(e, t) {
  return e.original.slice(0, e.from) + t + e.original.slice(e.to);
}
function Td(e, t, n) {
  return !t && !n ? e : e.filter((a) => (!n || (a.tags ?? []).includes(n)) && (!t || a.title.toLowerCase().includes(t) || a.path.toLowerCase().includes(t)));
}
function Dd(e) {
  const t = /* @__PURE__ */ new Map();
  for (const n of e) for (const a of n.tags ?? []) t.set(a, (t.get(a) ?? 0) + 1);
  return t;
}
function Md(e) {
  return [...e].sort((t, n) => n[1] - t[1] || (t[0] < n[0] ? -1 : t[0] > n[0] ? 1 : 0)).map(([t]) => t);
}
function xi(e, t) {
  let n = 0;
  for (let a = 0; a < t; a++) {
    const r = e.indexOf(`
`, n);
    if (r < 0) return n;
    n = r + 1;
  }
  return n;
}
function Id(e, t) {
  let n = -1, a = -1;
  e.forEach((s, o) => {
    s.start === void 0 || s.end === void 0 || (a = o, n < 0 && s.start > t && (n = o));
  });
  const r = e.findIndex((s) => s.start !== void 0 && s.end !== void 0 && s.start <= t && t < s.end);
  return r >= 0 ? r : n >= 0 ? n : a;
}
const Fd = {
  quartizo: "You, in Quartizo",
  restore: "Restored",
  agent: "Notes agent",
  "during-agent": "Changed while the Notes agent was working",
  disk: "Changed on disk",
  baseline: "Earliest kept version"
};
function Od(e) {
  return Fd[e] ?? e;
}
const Ld = 1024 * 1024;
function $d(e, t) {
  if (!t) return "Moved.";
  const a = [`Updated links in ${((r) => `${r} ${r === 1 ? "note" : "notes"}`)(e.updated.length)}`];
  if (e.skipped.length) {
    const r = e.skipped.every((s) => s.reason === "changed");
    a.push(`${e.skipped.length} skipped (${r ? "changed on disk" : "changed on disk or unreadable"})`);
  }
  return e.failed.length && a.push(`${e.failed.length} failed`), `Moved. ${a.join(", ")}.`;
}
const Bd = [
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
function vn(e, t) {
  const n = e.ownerDocument, a = n.createElement("div"), r = getComputedStyle(e), s = a.style, o = r;
  for (const h of Bd) s[h] = o[h];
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
  const i = n.createElement("span");
  i.textContent = e.value.slice(t, t + 1) || ".", a.appendChild(i), n.body.appendChild(a);
  const c = parseFloat(r.lineHeight), d = {
    top: i.offsetTop,
    left: i.offsetLeft,
    height: Number.isFinite(c) ? c : i.offsetHeight
  };
  return a.remove(), d;
}
function Pd(e, t) {
  const n = e.getBoundingClientRect(), a = vn(e, t), r = n.top + a.top - e.scrollTop;
  return { top: r, left: n.left + a.left - e.scrollLeft, bottom: r + a.height };
}
function _i(e, t, n = "third") {
  const { top: a, height: r } = vn(e, t), s = e.scrollTop, o = s + e.clientHeight;
  if (n === "top") {
    e.scrollTop = Math.max(0, a - parseFloat(getComputedStyle(e).paddingTop || "0"));
    return;
  }
  a >= s && a + r <= o || (e.scrollTop = Math.max(0, a - e.clientHeight / 3));
}
function jd(e) {
  if (e.scrollTop <= 0) return 0;
  const t = e.value;
  let n = 0, a = t.split(`
`).length - 1;
  const r = parseFloat(getComputedStyle(e).paddingTop || "0");
  for (; n < a; ) {
    const s = n + a >> 1;
    vn(e, xi(t, s)).top - r < e.scrollTop ? n = s + 1 : a = s;
  }
  return n;
}
function Ud(e, t) {
  const n = xi(e.value, t);
  e.setSelectionRange(n, n), _i(e, n, "top");
}
function ra(e, t, n, a, r) {
  const s = e.ownerDocument;
  s.activeElement !== e && e.focus({ preventScroll: !0 }), e.setSelectionRange(t, n);
  const o = e.value;
  let i = !1;
  try {
    i = a !== "" && typeof s.execCommand == "function" && s.execCommand("insertText", !1, a);
  } catch {
    i = !1;
  }
  (!i || e.value === o) && (e.setRangeText(a, t, n, "end"), e.dispatchEvent(new Event("input", { bubbles: !0 })));
  const c = r ?? t + a.length;
  e.setSelectionRange(c, c);
}
function Wd(e, t) {
  if (!e.length) return -1;
  const n = e.findIndex((a) => a.start >= t);
  return n < 0 ? 0 : n;
}
function Hd(e) {
  const t = e.getBoundingClientRect();
  let n = Math.max(t.top, 0), a = Math.min(t.bottom, window.innerHeight);
  for (let r = e.parentElement; r; r = r.parentElement) {
    const { overflowY: s } = getComputedStyle(r);
    if (s === "auto" || s === "scroll" || s === "hidden") {
      const o = r.getBoundingClientRect();
      n = Math.max(n, o.top), a = Math.min(a, o.bottom);
    }
  }
  return { top: n, bottom: a };
}
function Kd({ text: e, textarea: t, canReplace: n, initialQuery: a = "", focusToken: r, onReplace: s, onClose: o }) {
  const [i, c] = E(a), [d, h] = E(""), [p, f] = E(!1), [m, g] = E(!1), [y, b] = E(-1), [z, q] = E(""), [C, k] = E(null), N = H(null), v = H(null), R = H(!1), D = Xe(() => ({ matchCase: p, wholeWord: m }), [p, m]), _ = Xe(() => xa(e, i, D), [D, i, e]), w = _.length ? Math.min(Math.max(y, 0), _.length - 1) : -1;
  V(() => {
    var A, $;
    (A = v.current) == null || A.focus(), ($ = v.current) == null || $.select();
  }, [r]), V(() => {
    var A, $;
    R.current = !0, b(Wd(xa(((A = t.current) == null ? void 0 : A.value) ?? "", i, D), (($ = t.current) == null ? void 0 : $.selectionStart) ?? 0)), q("");
  }, [D, i, t]);
  const S = Oe(() => {
    const A = t.current, $ = N.current;
    if (!A || !$ || $.end > A.value.length) {
      k(null);
      return;
    }
    const J = A.getBoundingClientRect(), W = vn(A, $.start), G = vn(A, $.end), he = J.top + W.top - A.scrollTop, be = G.top === W.top ? G.left : A.clientWidth, ze = J.left + W.left - A.scrollLeft, _e = Hd(A);
    if (he < _e.top || he + W.height > _e.bottom) {
      k(null);
      return;
    }
    k({ top: he, left: ze, width: Math.max(2, be - W.left), height: W.height });
  }, [t]), B = (A) => {
    const $ = _[A], J = t.current;
    !$ || !J || (J.setSelectionRange($.start, $.end), _i(J, $.start), N.current = { start: $.start, end: $.end }, S());
  };
  V(() => {
    const A = t.current;
    if (!A) return;
    const $ = () => S();
    A.addEventListener("scroll", $), window.addEventListener("resize", $), window.addEventListener("scroll", $, !0);
    const J = typeof ResizeObserver > "u" ? null : new ResizeObserver($);
    J == null || J.observe(A);
    const W = A.closest(".qz-note-editor");
    return W && (J == null || J.observe(W)), () => {
      J == null || J.disconnect(), A.removeEventListener("scroll", $), window.removeEventListener("resize", $), window.removeEventListener("scroll", $, !0);
    };
  }, [S, t]), Jt(() => {
    const A = N.current;
    A && !_.some(($) => $.start === A.start && $.end === A.end) ? (N.current = null, k(null)) : A && S();
  }, [_, S]), V(() => {
    !R.current || w < 0 || (R.current = !1, B(w));
  }, [w, _]);
  const j = (A) => {
    if (!_.length) return;
    const $ = (w + A + _.length) % _.length;
    if ($ === w) {
      B(w);
      return;
    }
    R.current = !0, b($);
  }, T = () => {
    const A = _[w];
    if (!n || !A) return;
    const $ = xd(e, A, d);
    if ($ === e) {
      j(1);
      return;
    }
    R.current = !0, s($), q("Replaced 1.");
  }, M = () => {
    if (!n || !_.length) return;
    const A = _d(e, i, d, D);
    s(A.text), q(`Replaced ${A.count}.`);
  }, x = () => {
    var A;
    o(), (A = t.current) == null || A.focus();
  }, I = i ? _.length ? `${w + 1} of ${_.length}` : "No matches" : "";
  return /* @__PURE__ */ u("div", { className: "qz-find-bar", role: "search", "aria-label": "Find in note", onKeyDown: (A) => {
    A.key === "Escape" && (A.preventDefault(), A.stopPropagation(), x());
  }, children: [
    /* @__PURE__ */ u("label", { className: "qz-field qz-find-field", children: [
      "Find",
      /* @__PURE__ */ l(
        "input",
        {
          ref: v,
          type: "text",
          className: "qz-input",
          value: i,
          spellCheck: !1,
          onChange: (A) => c(A.target.value),
          onKeyDown: (A) => {
            A.key === "Enter" && (A.preventDefault(), j(A.shiftKey ? -1 : 1));
          }
        }
      )
    ] }),
    /* @__PURE__ */ l("span", { className: "qz-muted qz-find-count", role: "status", "aria-live": "polite", children: z || I }),
    /* @__PURE__ */ u("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Previous match",
          title: "Previous match (Shift+Enter)",
          disabled: !_.length,
          onClick: () => j(-1),
          children: /* @__PURE__ */ l(Y, { name: "up" })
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
          disabled: !_.length,
          onClick: () => j(1),
          children: /* @__PURE__ */ l(Y, { name: "down" })
        }
      )
    ] }),
    n && /* @__PURE__ */ u("label", { className: "qz-field qz-find-field", children: [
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
            A.key === "Enter" && (A.preventDefault(), T());
          }
        }
      )
    ] }),
    n && /* @__PURE__ */ u("div", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: w < 0, onClick: T, children: "Replace" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !_.length, onClick: M, children: "Replace all" })
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-actions qz-find-options", children: [
      /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: p, onChange: (A) => f(A.target.checked) }),
        "Match case"
      ] }),
      /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: m, onChange: (A) => g(A.target.checked) }),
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
          onClick: x,
          children: /* @__PURE__ */ l(Y, { name: "close" })
        }
      )
    ] }),
    !n && /* @__PURE__ */ l("p", { className: "qz-muted qz-find-note", children: "This note is read-only, so Replace is off." }),
    C && /* @__PURE__ */ l("span", { className: "qz-find-mark", "aria-hidden": "true", style: C })
  ] });
}
const Sr = 50, Jd = 2 * 1024 * 1024;
function Zd(e, t) {
  const n = e.filter((s) => s.source !== "baseline"), a = n.map((s) => ({
    key: String(s.id),
    hash: s.hash,
    seenAt: s.seenAt,
    source: s.source,
    summary: s.summary,
    created: s.prevHash === null,
    deleted: s.hash === null,
    hasContent: s.hash === null ? null : s.hasContent,
    size: s.size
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
function Tr(e) {
  return e.hash === null || e.hasContent !== !1 ? null : e.size !== null && e.size > Ld ? "Too large to keep" : "Content not kept";
}
function Gd(e) {
  const t = Ce(e);
  return t.code === "content_unavailable" || t.code === "version_not_found" ? "Quartizo did not keep this version’s content." : t.code === "not_utf8" ? "This version is not UTF-8 text, so it can’t be shown." : `Could not load this version: ${t.message}`;
}
function Yd({ api: e, workspaceId: t, path: n, currentContent: a, currentHash: r, hasDraft: s, writeProblem: o, onRestored: i, onConflict: c, onClose: d }) {
  const [h, p] = E(null), [f, m] = E(!1), [g, y] = E(!0), [b, z] = E(null), [q, C] = E(!1), [k, N] = E(null), [v, R] = E(null), [D, _] = E(!1), [w, S] = E(null), [B, j] = E(!1), T = H(null);
  V(() => {
    var W;
    (W = T.current) == null || W.focus();
  }, []), V(() => {
    let W = !1;
    return z(null), Ae(ar(e, t, n, { limit: Sr })).then((G) => {
      W || (p(G.versions), m(G.hasMore), y(G.enabled));
    }, (G) => {
      W || z(Ce(G));
    }), () => {
      W = !0;
    };
  }, [e, r, n, t]);
  const M = Zd(h ?? [], !f), x = M.find((W) => W.key === k) ?? null;
  V(() => {
    if (!x) {
      R(null);
      return;
    }
    if (x.hash === null) {
      R({ state: "deleted" });
      return;
    }
    const W = Tr(x);
    if (W) {
      R({ state: "unavailable", message: `${W}.` });
      return;
    }
    let G = !1;
    return R({ state: "loading" }), Ae(Ws(e, t, n, x.hash)).then((he) => {
      G || R(he.content.length > Jd ? { state: "unavailable", message: "This version is too large to compare here." } : { state: "ready", content: he.content });
    }, (he) => {
      G || R({ state: "unavailable", message: Gd(he) });
    }), () => {
      G = !0;
    };
  }, [e, x == null ? void 0 : x.key, x == null ? void 0 : x.hash, n, t]);
  const I = async () => {
    const W = h == null ? void 0 : h[h.length - 1];
    if (!(!W || q)) {
      C(!0);
      try {
        const G = await Ae(ar(e, t, n, { limit: Sr, before: W.id }));
        p((he) => [...he ?? [], ...G.versions]), m(G.hasMore);
      } catch (G) {
        z(Ce(G));
      } finally {
        C(!1);
      }
    }
  }, A = async () => {
    if (!(!x || D)) {
      j(!1), _(!0), S(null);
      try {
        await Ae(Fa(e, t, n, x.hash, r)), i(x.hash === null);
      } catch (W) {
        const G = Ce(W);
        G.code === "conflict" ? c() : S(G);
      } finally {
        _(!1);
      }
    }
  }, $ = !!x && x.hash === r, J = s ? "Save or discard your changes first." : o || ($ ? "This is the current version." : (v == null ? void 0 : v.state) === "unavailable" ? "This version’s content was not kept, so it can’t be restored." : (v == null ? void 0 : v.state) === "loading" ? "Loading this version…" : null);
  return /* @__PURE__ */ u("aside", { className: "qz-note-history qz-panel-surface", "aria-labelledby": "qz-note-history-title", children: [
    /* @__PURE__ */ u("div", { className: "qz-note-history-heading", children: [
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
          children: /* @__PURE__ */ l(Y, { name: "close" })
        }
      )
    ] }),
    /* @__PURE__ */ l(xe, { failure: b }),
    !g && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: "Note history is off for this Workspace. Turn on Keep note history in Settings to keep versions." }),
    h === null && !b && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading versions…" }),
    h !== null && M.length === 0 && g && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No versions kept yet. Quartizo keeps one each time this note changes." }),
    M.length > 0 && /* @__PURE__ */ l("ul", { className: "qz-version-list", "aria-label": "Versions", children: M.map((W) => {
      const G = W.seenAt === null ? "Before the changes below" : new Date(W.seenAt).toLocaleString(), he = Tr(W), be = Od(W.source);
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          className: "qz-version",
          "aria-pressed": W.key === k,
          "aria-label": `${be}, ${G}${W.hash === r ? ", current version" : ""}`,
          onClick: () => {
            N(W.key === k ? null : W.key), S(null), j(!1);
          },
          children: [
            /* @__PURE__ */ u("span", { className: "qz-version-head", children: [
              /* @__PURE__ */ l("span", { className: "qz-version-source", children: be }),
              W.hash === r && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Current" }),
              W.created && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Created" }),
              W.deleted && /* @__PURE__ */ l("span", { className: "qz-version-badge", children: "Deleted" })
            ] }),
            /* @__PURE__ */ l("span", { className: "qz-muted qz-version-time", children: G }),
            W.summary && /* @__PURE__ */ l("span", { className: "qz-version-summary", children: W.summary }),
            he && /* @__PURE__ */ l("span", { className: "qz-muted qz-version-summary", children: he })
          ]
        }
      ) }, W.key);
    }) }),
    f && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: q, onClick: () => void I(), children: q ? "Loading…" : "Show older versions" }),
    x && /* @__PURE__ */ u("section", { className: "qz-stack qz-version-detail", "aria-label": "Selected version", children: [
      (v == null ? void 0 : v.state) === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading version…" }),
      (v == null ? void 0 : v.state) === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-muted", children: v.message }),
      (v == null ? void 0 : v.state) === "deleted" && /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note was deleted in this version. Restoring it deletes the note." }),
      (v == null ? void 0 : v.state) === "ready" && /* @__PURE__ */ u(ke, { children: [
        /* @__PURE__ */ l("p", { className: "qz-muted qz-version-caption", children: "What restoring changes: − lines are in the current note, + lines in this version." }),
        /* @__PURE__ */ l(Wa, { oldText: a, newText: v.content, label: `Restoring ${n}`, height: 320 })
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "primary",
          disabled: !!J || D,
          "aria-describedby": J ? "qz-restore-blocked" : void 0,
          onClick: () => {
            x.hash === null ? j(!0) : A();
          },
          children: D ? "Restoring…" : "Restore this version"
        }
      ) }),
      J && /* @__PURE__ */ l("p", { id: "qz-restore-blocked", className: "qz-muted qz-note-message", children: J }),
      B && /* @__PURE__ */ u(it, { label: "Delete note", onCancel: () => j(!1), children: [
        /* @__PURE__ */ u("p", { children: [
          "Restoring this version deletes ",
          /* @__PURE__ */ l("code", { className: "qz-mono", children: n }),
          ". Delete it?"
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void A(), children: "Delete note" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => j(!1), children: "Keep note" })
        ] })
      ] }),
      /* @__PURE__ */ l(xe, { failure: w })
    ] })
  ] });
}
/*! markdown-it 15.0.3 https://github.com/markdown-it/markdown-it @license MIT */
var Dr = Object.defineProperty, Zn = (e, t) => {
  let n = {};
  for (var a in e) Dr(n, a, {
    get: e[a],
    enumerable: !0
  });
  return Dr(n, Symbol.toStringTag, { value: "Module" }), n;
}, Mr = {};
function Xd(e) {
  let t = Mr[e];
  if (t) return t;
  t = Mr[e] = [];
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
function sn(e, t) {
  typeof t != "string" && (t = sn.defaultChars);
  let n = Xd(t);
  return e.replace(/(%[a-f0-9]{2})+/gi, function(a) {
    let r = "";
    for (let s = 0, o = a.length; s < o; s += 3) {
      let i = parseInt(a.slice(s + 1, s + 3), 16);
      if (i < 128) r += n[i];
      else {
        if ((i & 224) == 192 && s + 3 < o) {
          let c = parseInt(a.slice(s + 4, s + 6), 16);
          if ((c & 192) == 128) {
            let d = i << 6 & 1984 | c & 63;
            r += d < 128 ? "��" : String.fromCharCode(d), s += 3;
            continue;
          }
        }
        if ((i & 240) == 224 && s + 6 < o) {
          let c = parseInt(a.slice(s + 4, s + 6), 16), d = parseInt(a.slice(s + 7, s + 9), 16);
          if ((c & 192) == 128 && (d & 192) == 128) {
            let h = i << 12 & 61440 | c << 6 & 4032 | d & 63;
            r += h < 2048 || h >= 55296 && h <= 57343 ? "���" : String.fromCharCode(h), s += 6;
            continue;
          }
        }
        if ((i & 248) == 240 && s + 9 < o) {
          let c = parseInt(a.slice(s + 4, s + 6), 16), d = parseInt(a.slice(s + 7, s + 9), 16), h = parseInt(a.slice(s + 10, s + 12), 16);
          if ((c & 192) == 128 && (d & 192) == 128 && (h & 192) == 128) {
            let p = i << 18 & 1835008 | c << 12 & 258048 | d << 6 & 4032 | h & 63;
            p < 65536 || p > 1114111 ? r += "����" : (p -= 65536, r += String.fromCharCode(55296 + (p >> 10), 56320 + (p & 1023))), s += 9;
            continue;
          }
        }
        r += "�";
      }
    }
    return r;
  });
}
sn.defaultChars = ";/?:@&=+$,#", sn.componentChars = "";
var Ir = {};
function Vd(e) {
  let t = Ir[e];
  if (t) return t;
  t = Ir[e] = [];
  for (let n = 0; n < 128; n++) {
    let a = String.fromCharCode(n);
    /^[0-9a-z]$/i.test(a) ? t.push(a) : t.push("%" + ("0" + n.toString(16).toUpperCase()).slice(-2));
  }
  for (let n = 0; n < e.length; n++) t[e.charCodeAt(n)] = e[n];
  return t;
}
function wt(e, t, n) {
  typeof t != "string" && (n = t, t = wt.defaultChars), n === void 0 && (n = !0);
  let a = Vd(t), r = "";
  for (let s = 0, o = e.length; s < o; s++) {
    let i = e.charCodeAt(s);
    if (n && i === 37 && s + 2 < o && /^[0-9a-f]{2}$/i.test(e.slice(s + 1, s + 3))) r += e.slice(s, s + 3), s += 2;
    else if (i < 128) r += a[i];
    else if (i >= 55296 && i <= 57343) {
      if (i >= 55296 && i <= 56319 && s + 1 < o) {
        let c = e.charCodeAt(s + 1);
        if (c >= 56320 && c <= 57343) {
          r += encodeURIComponent(e[s] + e[s + 1]), s++;
          continue;
        }
      }
      r += "%EF%BF%BD";
    } else r += encodeURIComponent(e[s]);
  }
  return r;
}
wt.defaultChars = ";/?:@&=+$,-_.!~*'()#", wt.componentChars = "-_.!~*'()";
function Ca(e) {
  let t = "";
  return t += e.protocol || "", t += e.slashes ? "//" : "", t += e.auth ? e.auth + "@" : "", e.hostname && e.hostname.indexOf(":") !== -1 ? t += "[" + e.hostname + "]" : t += e.hostname || "", t += e.port ? ":" + e.port : "", t += e.pathname || "", t += e.search || "", t += e.hash || "", t;
}
function Bn() {
  this.protocol = null, this.slashes = null, this.auth = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.pathname = null;
}
var Qd = /^([a-z0-9.+-]+:)/i, eu = /:[0-9]*$/, tu = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/, Fr = [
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
], Or = [
  "/",
  "?",
  "#"
], nu = 255, Lr = /^[+a-z0-9A-Z_-]{0,63}$/, au = /^([+a-z0-9A-Z_-]{0,63})(.*)$/, $r = {
  javascript: !0,
  "javascript:": !0
}, Br = {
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
function Na(e, t) {
  if (e && e instanceof Bn) return e;
  let n = new Bn();
  return n.parse(e, t), n;
}
Bn.prototype.parse = function(e, t) {
  let n, a, r, s = e;
  if (s = s.trim(), !t && e.split("#").length === 1) {
    let d = tu.exec(s);
    if (d) return this.pathname = d[1], d[2] && (this.search = d[2]), this;
  }
  let o = Qd.exec(s);
  if (o && (o = o[0], n = o.toLowerCase(), this.protocol = o, s = s.substr(o.length)), (t || o || s.match(/^\/\/[^@\/]+@[^@\/]+/)) && (r = s.substr(0, 2) === "//", r && !(o && $r[o]) && (s = s.substr(2), this.slashes = !0)), !$r[o] && (r || o && !Br[o])) {
    let d = -1;
    for (let g = 0; g < Or.length; g++) a = s.indexOf(Or[g]), a !== -1 && (d === -1 || a < d) && (d = a);
    let h, p;
    p = d === -1 ? s.lastIndexOf("@") : s.lastIndexOf("@", d), p !== -1 && (h = s.slice(0, p), s = s.slice(p + 1), this.auth = h), d = -1;
    for (let g = 0; g < Fr.length; g++) a = s.indexOf(Fr[g]), a !== -1 && (d === -1 || a < d) && (d = a);
    d === -1 && (d = s.length), s[d - 1] === ":" && d--;
    let f = s.slice(0, d);
    s = s.slice(d), this.parseHost(f), this.hostname = this.hostname || "";
    let m = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
    if (!m) {
      let g = this.hostname.split(/\./);
      for (let y = 0, b = g.length; y < b; y++) {
        let z = g[y];
        if (z && !z.match(Lr)) {
          let q = "";
          for (let C = 0, k = z.length; C < k; C++) z.charCodeAt(C) > 127 ? q += "x" : q += z[C];
          if (!q.match(Lr)) {
            let C = g.slice(0, y), k = g.slice(y + 1), N = z.match(au);
            N && (C.push(N[1]), k.unshift(N[2])), k.length && (s = k.join(".") + s), this.hostname = C.join(".");
            break;
          }
        }
      }
    }
    this.hostname.length > nu && (this.hostname = ""), m && (this.hostname = this.hostname.substr(1, this.hostname.length - 2));
  }
  let i = s.indexOf("#");
  i !== -1 && (this.hash = s.substr(i), s = s.slice(0, i));
  let c = s.indexOf("?");
  return c !== -1 && (this.search = s.substr(c), s = s.slice(0, c)), s && (this.pathname = s), Br[n] && this.hostname && !this.pathname && (this.pathname = ""), this;
}, Bn.prototype.parseHost = function(e) {
  let t = eu.exec(e);
  t && (t = t[0], t !== ":" && (this.port = t.substr(1)), e = e.substr(0, e.length - t.length)), e && (this.hostname = e);
};
var ru = /* @__PURE__ */ Zn({
  decode: () => sn,
  encode: () => wt,
  format: () => Ca,
  parse: () => Na
}), su = /* @__PURE__ */ Zn({
  Any: () => Ci,
  Cc: () => Ni,
  Cf: () => iu,
  P: () => Ka,
  S: () => Ei,
  Z: () => Ri
}), Ci = /[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, Ni = /[\0-\x1F\x7F-\x9F]/, iu = /[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/, Ka = /[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B4E\u1B4F\u1B5A-\u1B60\u1B7D-\u1B7F\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDD6E\uDEAD\uDED0\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9\uDFD4\uDFD5\uDFD7\uDFD8]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09\uDFE1]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDD6D-\uDD6F\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD839\uDDFF|\uD83A[\uDD5E\uDD5F]/, Ei = /[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C1\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2429\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E5\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBD2\uFD40-\uFD4F\uFD90\uFD91\uFDC8-\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD803[\uDD8E\uDD8F\uDED1-\uDED8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDC00-\uDCEF\uDCFA-\uDCFC\uDD00-\uDEB3\uDEBA-\uDED0\uDEE0-\uDEF0\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED8\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0-\uDCBB\uDCC0\uDCC1\uDCD0-\uDCD8\uDD00-\uDE57\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE8A\uDE8E-\uDEC6\uDEC8\uDECD-\uDEDC\uDEDF-\uDEEA\uDEEF-\uDEF8\uDF00-\uDF92\uDF94-\uDFEF\uDFFA]/, Ri = /[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/, ou = [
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
function lu(e) {
  return e === 0 || e >= 55296 && e <= 57343 || e > 1114111;
}
function cu(e) {
  return lu(e) ? 65533 : e >= 128 && e <= 159 && ou[e - 128] || e;
}
function du(e) {
  return e - 1 >>> 0 < 127 || e - 160 >>> 0 < 55136 ? String.fromCharCode(e) : String.fromCodePoint(cu(e));
}
var dt = /* @__PURE__ */ (() => {
  let e = /* @__PURE__ */ new Uint8Array(127), t = 0;
  for (let n = 33; n <= 126; n++) n !== 34 && n !== 36 && n !== 92 && (e[n] = t++);
  return e;
})();
function uu(e, t, n, a, r, s) {
  let o = e.length, i = s * 90, c = 0, d = () => {
    let D = dt[e.charCodeAt(c++)];
    return D < s ? D : D * 91 - i + dt[e.charCodeAt(c++)];
  }, h = n - a, p = n + r, f = new Int32Array(p);
  f.fill(-1, a, s), f.fill(-1, s + h, p);
  let m = new Int32Array(p), g = new Int32Array(p);
  function y(D, _) {
    let w = 0, S = _, B = _ + D;
    for (; S < B; ) {
      let j = dt[e.charCodeAt(c++)];
      if (j < 89) w += j, f[S++] = w;
      else if (j === 89) {
        let T = dt[e.charCodeAt(c++)] + 2;
        for (; T--; ) f[S++] = ++w;
      } else {
        let T = dt[e.charCodeAt(c++)];
        w += 89 + (T < 90 ? T * 91 + dt[e.charCodeAt(c++)] : dt[e.charCodeAt(c++)] * 8281 + dt[e.charCodeAt(c++)] * 91 + dt[e.charCodeAt(c++)]), f[S++] = w;
      }
    }
  }
  y(a, 0), y(h, s);
  let b = new Int32Array(r * 2), z = 0, q = 0;
  function C(D, _) {
    for (let w = 0; w < D; w++) {
      let S = _ + w, B = d(), j = d();
      b[q * 2] = B, b[q * 2 + 1] = j, q += 1, m[S] = z;
      let T = (f[B] < 0 ? g[B] : 1) + (f[j] < 0 ? g[j] : 1);
      g[S] = T, z += T;
    }
  }
  C(r - s + a, s + h), C(s - a, a);
  let k = new Uint16Array(z), N = 0;
  for (let D = 0; D < q; D++) for (let _ = 0; _ < 2; _++) {
    let w = b[D * 2 + _], S = f[w];
    if (S < 0) {
      let B = m[w], j = B + g[w];
      for (; B < j; ) k[N++] = k[B++];
    } else k[N++] = S;
  }
  let v = new Uint16Array(t), R = 0;
  for (; c < o; ) {
    let D = dt[e.charCodeAt(c++)];
    D >= s && (D = D * 91 - i + dt[e.charCodeAt(c++)]);
    let _ = f[D];
    if (_ < 0) {
      let w = m[D], S = w + g[D];
      for (; w < S; ) v[R++] = k[w++];
    } else v[R++] = _;
  }
  return v;
}
var hu = /* @__PURE__ */ uu("!}.&u%}'&}*'~!6*)%&,~!J~!J~%L~y<~!R,~~%Lu~~#GD~~#|)1#%}^%}2%+#.##%##%}&%##%'#%##&%#%#'%#&#%#&#'#%%#&#%##%#)%''%&%#%#'%#%%#%%}%%%#%#&(23#%%#&-%0%('1#(##%#'##+%'*.:1}#%#6-+(%'%%#%%%}#L'2351&('%}&/N'(0(/*-%(%%}#'+&T%7.2}#&%&#%#36/5##%&%%#&#%%#))2%%##%&&'0~!#*+&'%1~!%).'3q?&%'1~!.##%6(~!+%%%(Gw'rT~!E#<nA%#jZ~!H%(~!42##~!*31&~!G%U~#)5~#`3~!J~!Z~%]~%Y~%C~!q~!u~#kz~%#~!6'~!D~!U~!?~#T~!c%~!G#'~%7|~!G~!J~!G&~#pb~(Df}#%}*&}#%##%##%##&#-}&'#'&%#.++}%mI,#,@&(}*%}*'%&##&#%##%}&0}#.},U},%}+%}&%}#%##&}B%(}(%}+%)})%##%#&}&%##%&}<%}>%#%&}*%}(%}9%}/%})%}*%}*%}?&}&%}3%}&*#%})%#%#)}#&#-#+*%E%%'%'#%}#*V##&##I}#&&##%&%#&&Qf%%))w/0+&%#(#.%-''''++++7}>%4'',##1,#%#&%##&#'##&#*#9)%&%}#*}%,#+P(%A&%#'&##wSD',9E00#y#@}(+}&%&>~!#~!X}#*}(&&}(&}(,%}%&#+&}#&}I%#%}%)#(},'%#*}4%%#%}(''}#/##(##),%-##%%)#&}(.}&%#&}%%}*&#%},&&}&%}#%*'#%})%}D&}&%}-&}6&#&}-,%}#%})-(~+`~,=?~I9'9%~!,#%})%})%}@%}?%}(~!?~#<~#pP~#BG~#=1#%K+~#?#~%;)~#A~#mF1~#A'~'X%'~#lR~#N~'N~#r~#m#-~#i'?%#'%~#B%##%,%#~#_%#0%~#]732~,w~2+#:&#%&'0%&>%}#>##F+)#%&&#(+_}4&}-%}(&}@&}O7Fdf0@+/v4}&WU##&/0#&'('B#%}.%}'+#%}#%%&#&%#%##+#&#)#6#'#.},%}c%},%#%##%&#&%#&~#>'*-.%##%##%}#%%}%'~#)D1}#%*&~#_%%'(~#S2%'.}#~#=##*'*-%}&'%'##&&~'E%.#&~#M4}%%##&'%#~#O1##%&#'+~#<B%##%%'%+~#;#@%}#&%#&&%#(~#H1}'%'##&&~#?A}&'~#D#%32}'&&&&~#[}'(#%}'~#;C})&}%%#%~#=&%,3}%'(#%%~#^'#&&)#%'~#Y%-~#d-%'~#^%%&#&&&}#~#b~2t*&'~&(~&@~0%~e~3}%*''0})&}+~!9##-}#%-hD*)1fC#%/&/fB#40~!+#)*4~!+~!K'&:~!/*7~!.#~!H~!L':~%x&~!H#~!*~%1~!I#~!+A~#p'~!F~~#-#~,,(~.Z~!V~%;'B'mq-W~!N~%I%#&&#&}#%},%%}'%}+X#%}#&}(%}'%}<%}#%}%%'}'%}:~![)9@~%>~#UA%-%##&~!C%~!-.9:~!1~!-^2/:a~!y,D*J#-5)/4~%23,~#G~!L1~!0X3`~!2+~!!0-~&E~!W~!o,>Y&]~%cZx_&~#O*9#A#'#+I'%#)~!0B*-5A+-((F&*M#)(-7-5+'-3a5Vi~!Y~!?+[)%3),ERHm~!+:D,VG.+)?fB%%*(%)'(#&80%1'8`K8?`+'Z#&O&'H5#*9)A%%5&3))0%39+.*7#()&&*=4@**L)<'_&*+..;(#*+)./&0#3)%')-8(4ixD(&.}%,('aI:,)%,k2231T)I'#/-W7,/'Q#.'Y24+h')37</31&83##&0#),H(?'&?/1##%#&&#%''-%&&&#(&''&#.-'%#%%(,')*'&#&#'##%(%(#%('#&##%%%%('%#%#%%#%#&%##h>w+v<ayvyvcg.uuhKr}g/v|g>u9i[~>g5uI~=RvdwEg;v/g;uk!!TTSx]@RT!U!#!@VBRUU!'UTe-d0c`e&gSdicedFcrdTaqb.kYcAohdYd@a3e+d}dMdtd.aJ#bqcK`dle/e.e'dwdPdodddjbEb}ogd^ofdpduc6j?l%d{drdqc)d7bacOdQ%T#Y)X.sR[yH>6Vyv3[xwLu>vo'!*.[yBacahoj>6Rew3[xqdZa#!a&#^(X-[yG>6Vyu3[xvg3sEr|g.u/Ri9db0T#^(Xa)!-[y;>6Vylg4wKs{JwNZt3@3r=c4Z([xlg;wKt!cpq's@v7A'*a(a+!-a#[y<3Dt?3Dt'>6Vym3[xmg9rxsNJwLZt4~?r?db1T#`-!(Xa,!0[yS>6Vz%NuQs.g4wKtnJwNZtS@3r>c4Z([y%g;wKtrdga8!a(!#&T*Y-Xa#!a0<or[yc3Dtq>6Vz43[y3JwNZtf@3s!Ju}!%Dti:pm3c_%X#tjB5pkd6q!r]u?voC'*-a.a2!0a&a+[yI3DtI3Ds~3DtH>6Vyw3[xx;:s#~<5pKJwNZtE@3r~d`a)!a2T#a.(!+U.X1[yT3Dt`3Dtv>6Vz&3[y&g9rxwzcxstPu.<rAJwLZtT~?r@dZa%!a.&^*Za(/Reu[ya>6Vz23[y1g3sEr}wkg{NuQRg{ci(U#5@b`~,cg#U(2WnH5wugcRh7dX#T(Y,a'Ta!!a,[yZ<]mj>6Vz,3[y+Pv#5ReZKu+=,%!H}7ABwkaS?Rh:BcW(X#<]mrj:ubv/ARekdg%!(!a.*Ta(Y.X1!#sP>Rl*Dt6[y>>6Vyo3Wf*jOvuumvuRgRJuq*!:9<B@bX~3jVv&v@s@5Re[d/rQt{uAvo&a&a*)a2!,0Wf!3Dt0=Bs'>6Re}3[xy~<5s%JwJZt1~Gs)c;&!#2sJkNuXvzq7rxu,Re8dka4!a8(aEZ+a@Y.X1Xa)[yd=Bs(3DtP>6Vz53[y4cX#X&Re:avRe9~<5s&JwJZtQ~Gs*i^rzvdRg+Jv{%!2sbB@bX}kdga,!Za?&^*T1/!a'Dt+[y6>6Vyf3Wf%g/u;s4hGu6?Rh-JvZ,!c%#&RoX54Rivj7uyvf8RgTKvZB%*!2sGh<vu5Rgq<=C::9bb~#dZ#T&Ta6Y.X*Dt>[y93Wf)coZ(T,6VyifluvRgC@95@B@bX~/hFu34cC#T,k/unq8w8Q5RkUklwQuzunq8w8Q5Rk8d/rJu?v8w9)-&!a0a;a&aIWejg3sEr/h1s<DtDJvyZqY5aws3Jvy!&Wei~Hr1:au5@Bag>23E~5c:Z&bX};kKv?w&unuVu5Rjc;>bs)#~@:Rh.=ay<a]C;b`}Vd6s/t{uAvoaxa()!a,a7%-a#a2Dt,[yF2Wo[>6Vyt3[xuNuPRi&NuPwpi#RoWh?vf8Ri%Jv]!%Ri:KvxD!.'2WeAjZu`q9rxu,Re7woeAg-unLq(qA_/*2Wg_g3u5q^9:4E}/jTrxrzv=Wkkd~0UX#^^Xa-a1a5T&a=U1a'*aEa]!a*aPaA-adok[y54Rn>;:p3~Dp5g9rpsFNvZqjg3uJp4~<5p0Pw;5qlJwNZt*@3p1Pw:5p/Ou!5p2JvG'!6Vye=<qnJvh_[xhg3v,Rh3kOwOw-sDuev/Re^dha[a%!%!a+#Ta7)-5TaCaO!aka!a)sf[yb2>Rl!9ARiq5E}Qg=ucRkBE|oJrJ_@Wk~@Wk{JrJ_@Wk|@WkyJrJ_@Wk}@WkzJvO_[y2g-vMRmiKuYC!)&>Ri;>Ri<@3RkNc](X#@9Rk=g5vuRmhKvDB!+'=]meg3u4Rmgd)#Y'Vz3CARmfd`a+!%T'!+#Ta1Ta6TaM-sTDt9[yA9sYd'%Y#s[[xpj:ueunaXRgEjRq,v-vuqdd2'`#6Rev<32@5>:2<E}5xIo9a*X#Y(;5RePJvD_g>vyRgNj8w)v8<wggs:RgXiZt|vjx,hSq3ah!-(~@:Ro/Ou!5RhWj^v(pyw8unRhUdx-UY#^Ua.a3a70!)%UX1TaDa)'omRiRRhE[y:3Dsz=Br,>6Vyj3[xkg6ruwjcqsrPw;5r*Ku]D'Zt-@3r(~?r.i[vwv]dU1a--U#`a4(g/vsRhPOu!5RhLj:rmu9Wo!~@:wdh@g/vsRiTjXuvvNr}:RhBj^v(pyw8unRn]dz1UYa'a+^Y(!aETZalaRY.Ta?a4[yDJw1!#qLsW>6Vyrfzq-pLflpwRe|Js>%!Dt@3Dt&Jvy_[xs~HrnjMuwpsw'RecKu+D#'!t<~Grl~?rjg5u-x,gwp{ah!-(~@:Rg~Ou!5Rh'jXuvvNr}:Rh#cW#X/c;&!#2sLi[v7u7RgpJv)(!iLrxu,Re6j7v@s@5Se[e7d`aW!Za(a`T.a#!a3!&aDa-!9)Dt_=6s+3[x~~DR|h~DS6avhGun5RkZj3w)v-]mkKunB!&*]kb97R|i<ARk<c:Z(6Vy}Juh'!wziMRoS:F|vkLuauJv5vtvQRh1d='T+Y#VyO~DR|jcF#T'7R|g97R|kJv3'!ay<Rj,Jvh&!:ReXcsa6*a+#a#_aIRf9aLRf?c,Z&Rf5Rf7c.Z&Rf;Rf>cQ#%T'p-Rf8Rf=ct#%'(*!,p,Rf4p+Rf6Rf:Rf<d~'Ua%U*^UYa(!a,-!#a4YaTalaEX0a8a<Weo3Dt/3Dsx=Br93Wen~Dr;~<5p<JwNZt2@3p=Pw:5p;Ou!5r3c7&!#:p>3Ds}KvGB)_6Vyk2sM=<r7x'eovA(!hFu1ARf}cV#X&@r5j6rvwQa^Rf3c=Za'wkghJv__g;unRggA53B9=b^}%j6uduo5Jq;!(hIv%2Re`Ou4ARe_e%a#^^^Xa&!a*a2!&a6YaP!*ad!#a:aE/5Rn?[y@>6Vyp;:pE~DrY~<5pBJwNZt8@3pCh=rt3rWPw:5pAJup_[xoNuPpF9c!#'45pD5ARn)d8#X'X*3@rU72s]h>v<<sSjJpqvewOJq/(!hNw'5ReBk0s2u3w/w'5ReE5@Jq.!a+JQ!&WeU23d(#Y&RjG5]jBk!u7w&u0udARjEe#+^^^Ub#!a2/a`Z(agT1!a-a;|@TaG!aS[yV=Re~fow'RguNuPRe?bz#'>RoUWeL>:Cbb|?JwPZtVg6ruRmzJvD'!6Vz(g/vmRh~Jvy_[y(g9voRgyx*cy(#2>Ri2B9b]~9kIw9u7rluJu3Rg]dI#a%UY'@=p%CAx.gQZ&RhwwygtRm{x5g_Z'+ABqR9Woa=Bp&dV#^*Xa'!&@o{g4v]Rk;Jv{!%Rk[wkkiA5RkiwwfUB=x,fUuqC&*!>RfTg8v0RfV~ARfSd;rJsAuAv9wR'ae+/aO!a@aza/a#[yQ@Wg!2Wemg3sEr0JvB_g>uvReWg2v+Re=KupB_+[y!2AbY~-~Hr2AJwD!(h<~El>h<~El?Kun@+_:9b`}Kg-v/Ri3g;vtwyk_9]k_d=&T#*U.6qh@Ab`|K9:H|CJv[!&3Dtex'fDwC%!Rf[9WlMd[(^X,!a%Z06Vz!@WgBg=v~Rgvg,QRe@awd,#Y+jTv|Q~EfWj]uNr|~FRfXdy#Y&^Ua%!aO.!(a)Ua;=!a@aKap!a-,a!Ta]a[rSa]p?[y82sK=Bq~;:p:~<5p8Pw:5p7d'#Y'Wf(;RnRi[u4w&RgJJvG'!6Vyh=<r#ijuuv/sIKuYD'ZtG@3p9~Gr&d2#`(g<vtRgFj`u5w&rqpxRf2CJuY!+:wfnTOu!5Rg}jNs1ucv&RfwJvA!&3@q|BDcC#T,k/unq8w8Q5RkTklwQuzunq8w8Q5Rk9dga#!a'!a=#a0!:+Tb*b@aO.a4!aba8aFJv^}?!VyR~Dr<g;u%Rn.~<5p[x'e`wNZtR@3p]Pw:5pZhNvjBp.woe_g5u-r4JwF!%DtO3:ooc7&!#:p^3DtpLuGw(!+%)Dtk6Vz#2sd=<r8d'#Y([y#<x3gJt`w@!)%}MRiowzikRij=]ilxAf3,U(#B2Rf#g0v-Rm[ck{`U#]giKv3>)!&6Ri154s,KuGB_%@r68r:dJ|t`#X(9<E|u2@H|rx3gJu?w'!+'1Nu7Reg4=H~+9<wxgY95Rm]xLggZ-`(X}U2:Ri4h<uOawRmsJv__5@bb{jbV~3dka#a'a]!,#a+U=a>b6a3b%!/aKa/)!arwve^VyJ;:pR~DpTg3uJpS~<5pOPw;5qmPw:5pNOu!5pQJvG'!6Vyx=<qoJvA!{~Jup!%@qk7Rn/KvyD!}''[xz;>wkh'?Rh,x8gyt`w5D!&),(SgyccRgztJ@3pPB5p#d'(Y#<]mmifubw&RgoJvE&!82s^JvF&!8Rf,ADb]~;x=h'rNu]vK!,%'*0RnORh)4Rh*AqQg-vaRnNg;wHwkh'ba~4cE#Ta*x3gctyw@'!+%RnFRnD<4Rn@hFvK5RnCxWg[#`&a0Ua()`1Rm75Rg[c]%X#qi8Rg^NvdRj>BwzgZauwji7Rm6A4wgg]d1#&(*,.0a#Rm;Rm<Rm=Rm>Rm?Rm@RmARmBe%#^^^Xaea?aC/b+(,!a+a#!a/!>a&Ta<aKbD!2wphBRnk[yPw}hE|.=Br-3Dtm>6Vy~g6urRf.x,hPrNav!%'RnqRo%Ro#Nu;q[Pw;5r+JwNZtM@3r)d'#Y'Weh;xChL#`&RnmRnoKu}>%(!Rne~Bs-;2wjcussJv+'!aYSO}6@B<5?ba~8LrNvj!.%*ROwungw~ng~:9;Ri^>wtnig;wHRnixDh@|(UZ.x1h@|)!#:2<H|*xHn]#-UX'3Ro)z=iT}6ARns=Bwsn_wpnaRncw]aR(#UXa&Ua*a/=]iPd'#Y&Ro'WnXf{QRm2hNvj]nZd`'T~&1`{|`#9b]{}c:'!#Wl{>@=be}]?cl{{U#:5Abb}Jds#^YaF!a*b4a#a3aPa>&Tb!bH!*a_!Eau?/a&RjY<]gj>6Vz*;:pe~DrZg,QRj1JwNZtX@wihspcJvZ&!VyX9WmOJu|!|N2WmHJvh&!]ht~Bpbcn&T(!#RmQ<s7Nu;padH#X'`+WmJ@>RmKCARhnKup=!)&Wf+:RhqNuPpf9c!#'45pd5AwghpARn(Ls@w!%,)!RmP@Wfe<E|IJva!&WmNg8vsRmLd`*.`#Y'Xa!axRn*]hrA8Rhug5s@rXg8u!RmMd8#X'X*3@rV72smdI*#UY&RmICARho~GsgxVgd)Ta'U-Y&Xa!T#RnEWnA@Wffg1uDRi0hFvK5RnBxGnG&#`%owp)@wsf+bX}Ze-*1!a*^^^Ua|!#a.aq&Ya2!a>.a6!a:aO`aJDtL[y`@Wg#>6Vz12@wzoYRoZNuPRi!NuPRhzg=ucRi,@=b`{Yg=ucRi-ACJvB!&Sh[ebSh]ebi`wUuFRm4Jw2_[y0JvB!.<Ju(!&SoG}6Shd}6<Ju(!&SoH}6She}6Kur@._g5vHRieJvx!{L2G{Kx6gd'T#?Rh82Wi5cZ#X(g1w)Rm5dW-Y(Ta#!a)!#aYa=wnfE=su2>>bU{0j9udv:<svj8uQv-7RgHdE%#^'sq9sp=>Bb_{TJv`!&g/r|snj6v(us5d,#Y(56H}[978H}]Jw5!&g1rushJvB!+j;v{u5?zDhd}6}bj;v{u5?zDhe}6}ce*#`(^^^a[aea!=!a6a*aoXb1a.!aAbL!b>,b'aL!aV@Wf|2Wlg3[y/JwNZt^@3piPw:5pgJunZou3@rsJva&!Vy_g<v~Rm#JvG'!6Vz0=<r{Ju{%!:pj@WfsiXuJu3Rm:JvZ&!WfA~Bph@c4Z&Dtwax5rubx(#:awRk1@d,#Y&RfjRfid1#,Y(@Wfp2Wlrg5s@ryKu[@!,'=]ig9wlk?Rk>g5u-rqJvy'!@9RkQcH(T#=>Ri~@<wkj(Wj(KuZB*!&<7rw@9RkRcH(T#=>Ri}@<wkj)Wj)dg(Ta2Xa9X#`-!a*CARhg@@=I}d9x;c~#X%so=<sj>2@@=aybb}XjWv0Q~EfEj3vLv;<d,#Y(56H}`978H}_dgaPaFa'a/!#a3Y0a_a;a|!1(a7-[yE3[xt;:pJNvZrrg3uJrvJwNZt=@3pIh=rt3rxPw:5pGOu!5rpJvG'!6Vys=<rz@c4Z&Dt(ax5rtJvZ!&~BpH@wsfNg-vaRlNci*U#=<wei<F}a5@Jq.!a*JQ!%@qZ23d(#Y&RjH5]jCk!u7w&u0udARjFd/prq=tyvpaEa(a:.!a1aZ(@@=I}:9wpd%=<sX55w_h}@@=I{t=ay<aU@@=I}T=ay<2@@=I})?C9:9au@9Cb]}DP~=x-fAZ(2Wl1=ay<aU@@=I}>5@d##Y+jTv|vV~EfFj]uNpn~FRfGdgaK!Z2&!a8a-Tb({E!acTbM*!a(DtY[yYd'%Y#sl[y*hHvh>Re5x2c{Z}.j4uCvcawRiMd+#X+_x&d!},<5RkX;2Hzw@x,gavfB-!{CcF&T#Roe;RodwWbBg5urRgaKvHC*_6Vz+<4opieuew&Rmq@d]&Y)X,T#X0Rh}<BqP=4qS9:ReMg/ujReNJw0!/<Jui%!bd{kawwnemRelAxUa?a3#*.&UX(Ya+a/RhvRnQ<o}9Wmtd-#Y&RgSRmw9;Rmxay=Rmyg-vaRmuxEhSrNu,v-voC!%(aR.a(a7+1Ro1>Ro5CE{A9b]{@;5x#eO{:g;urRi+KrNA!%(Ro3>Ro79;Ri_Ku@>{;&!x%gX|{KunA_+g5QRj/g3u5Rj#g>uERj%wio/xRhS&!,!#^1U}wba{8>>@=be}qC@:D5ba{7Ku+A&!}x?ba}t>>@=be}se(aA^^^Uat!b0#{pa+awUazbGa#aLb9bgaWac'a5TbS=Br!d1#`%scp_Jvl!#rT>Re0JvX&!VyN=H{Fcm#U&:pY=ReaJv2&!]h0=]nUJvG'!6Vy|=<r%JrM_=]h2@Wlud'#)U'Wf'b]{i=]h/Jvh!&~BpWg=v]RnMx+ny#'Nu;pVwjnu=]nwxJnx,T#`&Reqwjnt=]nvieu9vrRjLLuYwP(#+!th@wih5pX~Gr'g5v/Rh4KunA'!-CARnP@wwiN:Rm_9x'cvw>!|l=<saKvAA!0&3@q}>w^e1bp#&Re2Re3BDx7gH#T|f5H|eKuZ>!%(:qNAH{]Jv6!+3B2B9=b^{X<5<B92:E{ZLvhwA(a;a%!igQuyRmad+#Y}m@3Rh5d8#X'X*:AqUAHzmaxwbh<aXRnVcF}RT#Nw&cj#U(BWnug/vsRntdka)(a3+.Zb7aYYan1!bVa@Xa}[y^@b[{G=H{+hFu73Rj&Pv#5ReQcK%T#sig1v{Rj'Ku+D#'!t]~Grm~?rkKuMB!01d5#`'Vy.ta3Dtu~Hroc8#'{^45s85AwZbP&!#Rn!wghxWn#KvEA!)&2RlA2RlBx:h|#(T,=]j09Wobz>x]z/@awRoTd+#Y(az]hFhCrm4d,#Y+jTv|Q~EfMj]uNr|~FRfOdCa!Xa9_X#@<plJvf!%b`{(9;Rgwc;.!#2x7cw#T|UDb]|T5Ju={(!=@E{&Jv)&!Ab`{'awJvf!~*>>@=be{#KuY>!+&4Ezyi[ugv&RjIdea+T)#UXa&T-T&a!Rh9auRmW=]kLg5vuRn+g3u4Rn-Ow6ARn,hHus5xNk?#UX(U~)/g8v0RkD~AwkkF?Ri.OuNBwkkA?Ri/d|a2`a*^UYa.!aBTZaTa'Xa;!(!2!-a#b2[yC>6Vyq3[xr2Wi?g1rusVh%s?DtF~<5rbJs;%!DtBfswKtCj[uvuSsEu3RgVx3o:u+wN'*Zt;@3rd~Grh~?rfg8w)Lq)qE&-a%!>bI|`jWv0vV~EfCjTv|vV~Ef@j]uNpn~FRfBcK#T']gWNu7x,k7q4ai(0!hHv8<RhmkMu9vrsBuev/RhlCJvB!,g<v{wchh~@:Rhji[vrv{wchi~@:RhkdS&a5UY#Ta!RgPwwiI5BwciI~@:Rh`x'iJvj'!5]iJPu8Bwch]~@:Rhach)U#h3rp]gLh@t|Ax,hTq3ah!-(~@:Ro0Ou!5RhXj^v(pyw8unRhVd|)`,^UYas!a?/a2Z'a^Ta{Tb7Ta(a#!a,Wf&9sZ3DtAadamov=Bqt3[xig8vsRm~>waiL2b`{QJv*_Ouv2qgj<v]v2BqfdR'X*X#Y-@3qr~Gqv~?p6hHv-]glPup5Lq+q?_%*b_{qF{n9b^{rOu4ARhpKvCD!+&~Bqp:5Dbb}nwoiKl&unuTuBv]v+ueunaXRf0=Jvh!0nKufu8v1w&w7q%w&uHrz:Rgnj5w,uxDJq/(!hNw'5ReCk0s2u3w/w'5ReFd>Za&!*UaA=<wkgsRnSJv^!%Refifw3vyRgOKu_B'!,<]gkiiu:w&Rh<=C@a^<B57@2F{[<B5@aW:=3away9A5aW=<B=C@a^<B57@2F{Ie-#`(^^^bCara.b8aza6!/bZ,!adTbnTbOb+aFaS!aAT9@Wf~2Wli3Dtl2@d,#Y&RfnRfmJwJZtN~GqyJva&!VyMg<v~Rm%iXuJu3Rm9Jv[_=]ih9wlkDRkCd1#`(@Wg>2Wls3cH#T(@<Rj*=>Ri|b~'#23s9h<~El.d'#Y&Dtxi^rzvdRl#d*#U%(o|B2s`hJwSaxRmDKv4B&!1:Rmdd5#`'Vx}to~Hq{x'f1v3(!BA5ba|bJv_&!Wfug1v]ReIdO+U/Y#&G}-8wze=Rh{g1v]ReHg/uQRf/by#)ibQwERl/cH#T(@<Rj+=>Ri{cNu+vlax-!(#a0qa9<Rii2;;bU{H;x<i=&X#Rk`<4wwi=C9H~8xAI(Y#<azRi@45wXI<B9;5bb~7dL(X#Xa(+!aL6Vy{g5QqOau:5au2@ay547EzbxOcU(UX-T#Ta#:Cbb|A?wjh/b_|SOw6ARgtihr}u7Rhy<d1#T)X1@@=I|~=ay<2@@=aybb}Sj3vLv;<d,#Y(56H}A978H}@dGpvs@uAu`vcw9*!aFa+ai%(b!aXa8.a?a[ozWey=sU2@G}Nch&U#Rf_WexKu+D#'!t:~Gr`~?r^j]uNr|~FRg*j^psurwJt|RmcKv)@&!)7Rkv~Br[@wxfO:Rl3co#U'6Rezj_q#vIuavjRltwzeyh@vr5JqD0!>aY?C9:9au@9Cb]}9cl#U*5;5<H||jbuus1ucv&Rfvg1v~d/pppzqFr^a--a~!aMat1(hFv;Wiz@@=Izoj5uuv-7Rix~Cw`fk2WlVcZ#X,k)u3vWs@u2]ktg;wEx'fBq(_2Wg/jTv|vV~EfoJv]!15x'hzqG!(P~EfU~CRl_j6v(us5x4i-#T(2WmZ?C2F|d>Kq<aj1!*jTqIsBv=Wl`~Cw`fi2WlWj`v0u*~>RlR=c>Z,k#u3vWs@u2]kr<c1Z+jTqIsBv=Wla~Cw`fm2WlXdmb3!a{(arZa`bkTa%TbQTa-a9+c'!aM!/[yL=Bqug.w'RifhFvyDRj.g>vgwyk^9]k^Jv3_@WfbAARkhJw2_[x|JvB_wkoIRoKwkoJRoLd'(Y#<]gm=<9<H|yd'%_X#skDtb3awwqkgNulRkgdB#^',9:p'hJwSaxRmEBwVb8@4=H|qLu+w50&!)@3qs~?pU>Awwn;;Rn=c:Z'ARn<=<qwKvC@!/&~BqqJv6!&]eVb^z^xRge'/a%+^`#Sge}6<4Rn3=]n0Pw2>Rn8Jw0!&>Rn:>Rn6cY#a7+!a&=<wkaNw~h3z_c5Z{=wjh#=]nLKv^D!&)Vyz=bW|swYb<WetcG#T(2wxa@qVx@gD#Y&b^|V5JwG&!5bb|pg/w&RgD@x=kHs=uAvn!a%%/'+RmSRh694Ro`g-vaRmRhHv-]mlxCcS#`&ba~.5cD#Ta)P~=d,#Y(56H{>978H{Dd_#{2^Y%_+qbbb{6g3sERhsbU{?dfa.,`a(Xa<!aiX#(55RiG54RiHcI#T'WiU3RiVNvdwtfcRlKNvdd,#Y&RlHRlExQgf.1*^T'X#Sgf}6Wn4=]hfPrk>Rn7Jw0!&>Rn5>Rn9Lunw?&a2!,5<oq@@wqfdRlJj5Q~=d,#Y(~ARfcOuN]fdDKw;ay(}i!547E}j?cI#T(@5bV}iCbV}hdv(^^Tb?a40,b##Tbo!a*bR!a<b|a/!aKai!aU[yK=]o^g:v>ReGJwPZtK<7Rh+h<~El,Pv#5ReR@awwxjCg,ulRjDJv6&!]j!z?aQeeg>w=Sh<eeJw;!&axEzOg,Qosc!#*:wkeJ]eJ>x'h-u(!%Ro.w~h.zPdNZ(X,Ya![x{;9ReY;wkgxRiF:x?ap#Y&RmUg<s2Rkod]+UY0TZ'!a&A9sw<=bczLNvuw{gqzNhJwSaxRmCKuLay!#&s_Rf-55b^{uJvZa!!c%#(55Ri654wmiu5RiuawLu,vp!+}^%b_}Y9;wkgxba}o>A9:=b^}zKuh=a''!3awRk3c*'!#aHRk6c+Z&Rk5Rk4Jv)&!awRjSawd9*`#0?C2@EzMj8u<uJ5RmbjQrquJu3x,k>uq@_+=ayb^|W~ARkEOuN]k@7dhzV^X/X&a-#zRzSb`zXcJzTT#2WkVKvDBzW!%FzY9;5bbzWjQrquJu3Jw3%!b`zU=ayb^zQd:#X(T-a!6Vyywxh}=b]{Jg=u1RiAdGp~qHtzv!w(wA+a+a;<!aJaYai'anasb(=azRmV:Cbb{MLq2vb!%')RjuRjrRjtRjqx3jnqCw3!%')Rk(Rk+Rk&Rk)Lq2vb!%')Rj{RjxRjzRjwLq2vb!%')RjsRjpRjfRjex3jcqCw3!%')Rk'Rk*RjkRjl9<CbbzfOu4ARhxLq2vb!%')RjyRjvRjhRjgx=joq*uKvb!%')+-Rk.Rk%Rj~Rk-Rk#Rj}x=jdq*uKvb!%')+-Rk,Rk!Rj|RjmRjjRjidAq&qKs@uAv8Aa.'*-a@a&0!aM@a5[y73Dsy3Ds|3Dt):wxgI2sHJwJZt.~Gqxwsf0ikrzt}Rl0Jvy_[xj~HqzKv_A|D!&WfP8axRoVcf,U#k(v]v+ueunaXRf1Ju}'!g8u#Ri=jQw!sCunLprq>!,')~<5qeGzq9F{W=c##%s5au:5aU3CBE|;d4#X(D!a&6Vygx(b;#(=]ed?C2F{N<capoq2r[a&!aPa9,'Pw;5s:@@=I|,55w_h|@@=IzcP~=x'fCqB_2Wl2>aU@@=I|1OuNBc1Z+jTqIsBv=Wlc~Cw`fl2WlZ~AcTa%!Z+jTqIsBv=Wlb~Cw`fh2WlYk+uNqJsBv=WlSg,u3dca3#UXaMYa)TaB-=cM|7T#<bI}l5@B932:aV2G{BOuNBJq:|M!5Ezt=<B=C@a^<B57@2F{v>cB{/T#=ay<bI{3Jv6!a.6BKq0ah&+!5E}HP~Ef{978BaU@@=Iza<7d#.Y#978BaU@@=IzH~AJq0!(@@=IzG978BaU@@=IzFe,aU*Y&^^^bvJb,b:bFad!a,c2Ta>aL.bo6!a#CbTa'T#Re{2Wlh2@G{yg6t~Ro_NvdRfticuRQRllJv3&!x&c|zs@Jw3!%RflwpfkRlpKuL;%(!Re<@G|C2GzdhIvuBwgjAg-u0RjAKQB%!(GzZ@G|5NuuRl7d='T+Y#Vy[g<v~Rm!==G|>JvA!)@wma=]m1ifuaw&RmnLs@vT'!|/+[y,g:v>ReTJw1!#qX=x!eC{bLu+wT&)ZtZauq_~Graci&U#F|89:r_Lupvq!.)&2RlG8RfaC=x!eF{_h?rpWlmd&'!#X|&]k::xJey#`'T|+<E|&2@H|%dE#(^,g;u.RiEg6vjRiC9xCkA{O|zY#g=ucRmXKs0@!&*@G|m@awRknJuh!,3d(}gY}eJvj!%Rm):Jw3!%Rm+Rm-Ls0w(&!a(a#@b[|6cZ#X'7RkxWgAOu4ARn'dH'U#Y*Vz-Wm'CARm}d]*#a%^a*T'aK!a<9bV{PC=p*Jw4!&SgxcbB5r]idw(wBRmF7xFkt#&`(Rm/Rm8E|!JuY_9:Rl5=wrgr2:bbxd@xXfB(a*#T+!.X0X1Ta/a'T&RlDRfL>RlyARl9b[z[>RfZ:RlL:RfRwlg/ARl;9;RlxKv,A/!%7s69<74=BA5ba{-8Bde#`a<XaKYa1,a'P~=wxfB2bZ}}?C972@@=I}r8@55B9;5bb}G978B2@@=aybb}3j3vLv;<Jw3&!>Rfk=ayb^}4~Ad1#`*@@=aybb{w2@>==<bbz]dx+UY#^UaF!a9!bB'Ya1.!ajXa#%olRhD[y=3Dt#Ov5BrHKuMB%!(Rf^Wep~HrJwkiQjKr|~FRg)Ku+D#'!t5~GrF~?rDdV)UY,Z/_7RkuG{<~BrBg,rlsO:235B@bX}|d?a1!#`(6Vyn5@d##Y+jTv|vV~EfIj]uNpn~FRfH7Lq2vb1!a9-978BaU@@=Iz9978BbU}#~AJq0!(@@=Iz8978BaU@@=Iz7~AJQ|}!978BbU}!JvkaK!AdUa21-U#`a+(g/vsRn~Ou!5RPj:rmu9WhOjXuvvNr}:RhAj^v(pyw8unRn[kPr}p|u7vwv]RiSBd;pppzq@qHQa?(b.!a.a`@.|xa(hFv;Wiyj5uuv-7Riw~Cw`fg2WlU978BbU|wOuNBJqG!(P~EfD~CRlQcZ#X,k)u3vWs@u2]ksg;wEx'f@q1_2Wg.j]uNpn~FRfqJv]!15x'h{qG!(@@=IzK~CRl^j6v(us5x4i,#T(2WmY?C2F{1>Kq<aj1!*jTqIsBv=Wld~Cw`fj2Wl[j`v0u*~>RlT=c>Z,k#u3vWs@u2]kq<c1Z+jTqIsBv=Wle~Cw`fn2Wl]dn1#c(a(b^a2!b/bAT(bj!aDa7bu,a_a{c0!2T0g:v>ReD2@G{42@G{5~DpM~<5rc=Bx6i>{RT#RnI@zCx]y]z:2Jv[!zr5Awyk]9]k]dD(Y+X#6Vz.g=wKtgwhaCwgmTWj2Lu,w%_+/[y-B;b^xeg3u3Rj-2@bX{*KrJ<!+'@Wg(g?QRlC@Jv`!%b[zIwsfII}8JQ_@w|kW|=Jv(%!AqcOuNBJvEzh!bYzjLs@wP#(0!oy@>RkdJwMZtc3Dtd@BcG#T'9bWxg2@2Fznd*#Y+;2x'c}w<zizixNgwa#Z'U+!/!a'!a+w~g~z6wcn{Rn}wcnzRn|5Rh%=]nJg5vuRmvNvdRlvcprJu}w*az*a#!%.a.'Bot9qT]kj@Wg'ay2Gzv@Jv`!%b[zEwsfHI}1;ck#Ux`<Cbbx_Lu+w!a&0*!wko*wwo,So,}6Juqxf!E}PigQuyRm`d3(`#8>Rn%:A5B;bZ~%KvhCa!a2!x>k7#Uxb@b{#xaRk7Jw0!)>wwhlShl}6>wwhmShm}6CJvB!.x'hhvj{!!5Bwkhhbaz}x'hivjz~!5Bwkhibaz|xEhTrNu,v-vpD!a%&/)a3a.,%Ro2t[CE{)@3re9b]{%wjo09:rgc:Z&Ro6=<riifuaw&RmoKrNA!%(Ro4>Ro89;Ri`dSaL'UYzxZb)7Rka3xRhT&!,!#^1U}vbaz{>>@=be}yC@:D5bazzKu+A&!}{?ba}y>>@=be}wxBh[t`u~vJvr!%a!a()a,a0a4RoC=]o;Ju(!%RoGRhdwjh`=]oAg>w#Ro?g5vuRo=NvdRl|Ku]C.!&;RoEJvB!%RoORoMBx'h[v+_?w~h`}~5?w~hd~!xKh]oiptu-utv.vp!#%&a30a@a'a+(a/aOp(o~p!RoDJu(!%RoHRhewjha=]oBNvdRl}g>w#Ro@g5vuRo>c[#X']o<CauRoRAd-#Y':RkpauRoQKu]C.!&;RoFJvB!%RoNRoPBx'h]v+_?w~ha}t5?w~he}ue!/UbhYacXaW^Tc&a;b:a-c/#b&aja1(!cL+!bKbt!bmcRc9aIc?8[yW3Dtt94Rg`Jv}!&SiRMzBhEebShEMNuPRe>x7gL#TzuwjirRipc<Z&>on;>z=h-MSh.Mwqczx'a7vj&!>Re4@=ResJt__NuPRi*NuPRi)j]uNr|~FRfzKrJ>_+@Wfy@Wf]2WocKrJ<!+'@Wg%g/QRl@@Jv`!&awRl<wsfFIzgLu(w*!.*&ShBMwvhIRhI9;RhNx1hK'!#Sn]Mx1hK~0!#:2<H~7cNu+w7D*'1ZtW>Rn1~?rOc:Z&Rn2=<rQ<7wjh&=BSnLMc]#X(6Vz)w[b=a!U#9wzgMc3#&(RgMRitRis<x,gKt`ax!&+SioM=BSilMc3#&(RgKRinRimKurB,!&SiQMzBhDebShDM6BJQ!(P~Efx978B2@@=I}WLrJw!!,a*&@G}O@9wkibRid@@x'fKwC!&SlDMSfLMjUv~Q~EfKKv3@a+!(hFv-]mpx/hYZ(C5RiWz<o/MwkhY?So/M@x,gbvfB*&!SgEM:SoeeehFu3:Rgbda(,^TZa)X/7Sg[eb:2RgI~BrMC@wgkc:wwkcRerx3h(uUvK!&*,SnOM4Sh*MArRg;wHRh(x=h;rJvPwI!a4',a'0@Wg&=BSh/Mg>w=Rh=g3w*wwgGRgGcW(X#;Sg}M2Gzk@Jv`!&awRl=wsfGIz`dKZ*T'Y-:RhR7RhQg5u-p`j6v(us5d,#Y+~Awkia?RicOuNBwkibba}Ld6p~tyu_vbAa'a+!a/'a3aEa8a!>Sh,ebJv{!&Sh@ebSaReb9;SgwebNuPRi(NvdRl)NuPRi'hHu^<Rm^Jvv_@Wl(g;u1Si/ebKu'B&!*Sh?eb@Wl'z@aPeb95Si.ebcpputyvjB)!,&a+0a%ShAMWeK@G}C@WfJ9;RhMwvhH9w{ia}ix,hJvRA1(!zAn[MRhHx1hJ~*!#hFv(BSn[MBJQ!(@@=I~'978B2@@=I}2db.Ua<'X}+T#a0XaG2G}E;wkg|wuh!Rh!x,hZu,@)!&So0MVy)C5RiXACJvB!&5RiY5RiZg8w)cG}*T#2@bU}=KsA>(!a.3wkhZba~(x,h^u(A!&(SoCMRhb5Bz=h[eb?w~hb~6x,h_u(A!&(SoDMRhc5Bz=h]eb?w~hc~6e)aA1T#T,^^^c-bMb&blcPaP(a/!0!bA=b5c@a(!bfbrc#2afwmhARnjwchORnp2Wlf3DtsNvdRl-2@wpa<]m0bx(#:awRk2@Jw3!%RfhwpfgRlnKQB%!(G{V@G|'NuuRl6d='T+Y#VyUg<v~Rl~==G|<Jv+'!aYShC}6@B<5?ba~8@Jw3'!g2QRljhLrpWlOd+#Y'g.w'rIg>w*wgj@g-u0Rj@Lu+wT&)ZtUauq]~GrGci&U#F|39:rELrNvj!.%*RhCwunfw~nf~:9;Ri]>wtnhg;wHRnhx3hDs@v~!/+'@Wfr@9RkSNu&Rlo=@<5GzoKs0@_+@Wl+@awRkmJuh!-3d(}pY#qWJvj!%Rm(:Jw3!%Rm,Rm*de&!1U-U#`)Re;@G|.@9Ri82@wjfvRlq=@<5GzpLvOvr!).&2RlF8Rf`C=x!eE{.Jw3_g2QRlkhLrpWlPde(!#U{s,UXa*Ta'[y'g:v>ReS;x0PZ&RnlRnn~HrKJw1}f!=x!eB|2w]aP(#Xa&a*Ta.Ua2a7=]iOd'#Y&Ro&WnWg;u.RiDg6vjRiBNvdRlzhNvj]nYJuW_2Wm3x)kFze{9d])!a.!,Y01!#&aC!a3RndC=ox~BrC@2b^{pg,rlse7x'ksuq!%Rm.E{xidw(wBRmGx9o+)X#wwo-So-}69:Rl4@xSf@a#XZ'X)X,Ta(/ARl8b[xc>RfY:RlI:RfQwlg.ARl:9;Rlwdn'#^XafaQa1X1TaHTa)@b[{zcZ#X'7RkwWg@Ou4ARn&x)kG#{,g7u/RkGdH'U#Y*Vz'Wm&CARm|bx#(A]gUbUzJj9Q~=d,#Y(56H}l978H{U7d,0#U*2>ABb_xZ978BbU{e~AJQ{g!978BbU{hxMh?ad{oUYZ.x1h?{l!#:2<H{mx3n[t{vl!,&a%3Ro(z=iS}6ARnr=Bwsn^wvn`Rnbd`*T}B0!#^X'BG{c9b]{a>>@=be}F?JvS!&BG{d7BG}(Bde#`a1X,Ya@!a'P~=wxf@2bZ}I56B2@@=aybb}08@55B9;5bb}<j3vLv;<Jw3&!>Rfg=ayb^}&OuNBKuLA!)a!P~=x#fD{f2@>==<bbzl?C972@@=Ix^d6rSu,v7w*C(0a)a6#B+a%!sQ[y?3Dt%3[xn~<5rLOu!5p@Ku+D#'!t7~GrP~?rNKvlaya7'!h+v-5qMg=t|cd,U#5AAaa5Abb{S@52B5@a[@52B5Gx[iXueu;d<#`a(!/549C;ag>23ExY5@Dah89b^~689Jv)!~2b[~1Lv'w(%*!a#bX|aPrmawRe]keu7uhv-q6rxu,q`xTo]/a5aU!bNaDXbi!b-!ao!b<bwA!#5@B932:aV2G|:d-)Y#hJrL>RhG<7@C5<H|_=Cau:5aj5@B932:bJ|ng>vIbs)#?C2F|9jPv0w.vISh-MKvUaz(.!9ABbb|[5;5<H|Eg>unwfh;9:4E|YjQsBt|vjx'hYq3!(?C2F|J:2<BaY?C2F|GOu!5x,g|p{ah!-(?C2F|c9:4E|OjXuvvNr}:Rh&i[w*t|cd+U#jJvsu)vsSn~Mkfrmu9p}u7vwv]So!McW#Xa!ax5@A5aY:5;5<H|>kJv~vYrquJu3x4ib#T)2@SmZM?C2F|Bj:rmu9@xPhI(a*a#U#`a3-5Abb|L~@:RhK9:4E|0@52B5G|#C::aY?C2F|-:2<BaY?C2F|.5Jvk!a)javYrquJu3x4ia#T)2@SmYM?C2F|HAxPhH(!a#U#`a*-5Abb|4~@:RhJ9:4E|R@52B5G|F:2<BaY?C2F|Sc^#Xa2j=Qq5CJvB!-g<v{z;hhM?C2F|Zi[vrv{z;hiM?C2F|XKsA>!a)-g<v{z;h[eb?C2F|]i[vrv{z;h]eb?C2F|^iZu.vix,hZq3ah!.(?C2F|QOu!5ShXM:2<BaY?C2F|P", 13494, 2713, 49, 25, 61), Ye;
(function(e) {
  e[e.VALUE_LENGTH = 49152] = "VALUE_LENGTH", e[e.FLAG13 = 8192] = "FLAG13", e[e.BRANCH_LENGTH = 8064] = "BRANCH_LENGTH", e[e.JUMP_TABLE = 127] = "JUMP_TABLE", e[e.VALUE_MASK = 8191] = "VALUE_MASK";
})(Ye || (Ye = {}));
function zn(e) {
  "@babel/helpers - typeof";
  return zn = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, zn(e);
}
function pu(e, t) {
  if (zn(e) != "object" || !e) return e;
  var n = e[Symbol.toPrimitive];
  if (n !== void 0) {
    var a = n.call(e, t);
    if (zn(a) != "object") return a;
    throw TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function fu(e) {
  var t = pu(e, "string");
  return zn(t) == "symbol" ? t : t + "";
}
function Z(e, t, n) {
  return (t = fu(t)) in e ? Object.defineProperty(e, t, {
    value: n,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = n, e;
}
var nt;
(function(e) {
  e[e.AMP = 38] = "AMP", e[e.NUM = 35] = "NUM", e[e.SEMI = 59] = "SEMI", e[e.EQUALS = 61] = "EQUALS", e[e.ZERO = 48] = "ZERO", e[e.NINE = 57] = "NINE", e[e.LOWER_A = 97] = "LOWER_A", e[e.LOWER_X = 120] = "LOWER_X";
})(nt || (nt = {}));
var Pn = 32, Ai = 21, gu = 2097151, Ea = 2047, Si = 0;
function mu(e) {
  let t = e >>> Ai;
  return t === Ea ? Si : t;
}
function bu(e) {
  return e - nt.ZERO >>> 0 <= 9;
}
function vu(e) {
  return (e | Pn) - nt.LOWER_A >>> 0 <= 5;
}
function zu(e) {
  return (e | Pn) - nt.LOWER_A >>> 0 <= 25;
}
var Pr;
(function(e) {
  e[e.EntityStart = 0] = "EntityStart", e[e.NumericStart = 1] = "NumericStart", e[e.NumericDecimal = 2] = "NumericDecimal", e[e.NumericHex = 3] = "NumericHex", e[e.NamedEntity = 4] = "NamedEntity";
})(Pr || (Pr = {}));
var jr;
(function(e) {
  e[e.Legacy = 0] = "Legacy", e[e.Strict = 1] = "Strict", e[e.Attribute = 2] = "Attribute";
})(jr || (jr = {}));
function qu(e, t, n, a) {
  let r = (t & Ye.BRANCH_LENGTH) >> 7, s = t & Ye.JUMP_TABLE;
  if (s) {
    if (r === 0) return a === s ? n : -1;
    let c = a - s;
    if (c >>> 0 >= r) return -1;
    let d = e[n + c];
    return d === 0 ? -1 : n + r + d - 1 & 65535;
  }
  if (r === 0) return -1;
  let o = r + 1 >> 1, i = n + o + r;
  for (let c = 0; c < r; c++) {
    let d = e[n + (c >> 1)] >> ((c & 1) << 3) & 255;
    if (d === a) return i + e[n + o + c] & 65535;
    if (d > a) return -1;
  }
  return -1;
}
function Ur(e, t, n) {
  return n === 1 ? String.fromCharCode(e[t] & Ye.VALUE_MASK) : n === 2 ? String.fromCharCode(e[t + 1]) : String.fromCharCode(e[t + 1], e[t + 2]);
}
function ku(e, t, n) {
  let a = t + 1, r = 0, s = a;
  if (a < n && (e.charCodeAt(a) | Pn) === nt.LOWER_X) for (a += 1, s = a; a < n; ) {
    let i = e.charCodeAt(a);
    if (bu(i)) r = r * 16 + (i - nt.ZERO);
    else if (vu(i)) r = r * 16 + ((i | Pn) - nt.LOWER_A + 10);
    else break;
    a += 1;
  }
  else for (; a < n; ) {
    let i = e.charCodeAt(a) - nt.ZERO;
    if (i >>> 0 > 9) break;
    r = r * 10 + i, a += 1;
  }
  if (a === s) return 0;
  a < n && e.charCodeAt(a) === nt.SEMI && (a += 1), r > 1114111 && (r = 1114112);
  let o = a - t;
  return o >= Ea && (Si = o, o = Ea), o << Ai | r;
}
function yu(e, t, n) {
  let a = hu, r = e.indexOf("&");
  if (r < 0) return e;
  let s = e.length, o = 0, i = "", c = a[0], d = c & Ye.JUMP_TABLE, h = (c & Ye.BRANCH_LENGTH) >> 7;
  do {
    let p = r + 1, f = e.charCodeAt(p), m, g;
    if (f === nt.NUM) {
      let y = ku(e, p, s);
      m = mu(y), m > 0 && e.charCodeAt(p + m - 1) !== nt.SEMI && (m = 0), g = m === 0 ? "" : du(y & gu);
    } else if (zu(f)) {
      m = 0, g = "";
      let y = f - d, b;
      if (y >>> 0 < h) {
        let N = a[1 + y];
        b = N === 0 ? -1 : h + N & 65535;
      } else b = -1;
      let z = 0, q = 0, C = b < 0 ? 0 : a[b], k = p + 1;
      e: for (; k < s; ) {
        for (; !(C & (Ye.VALUE_LENGTH | Ye.FLAG13)) && C & Ye.JUMP_TABLE; ) {
          let D = C & Ye.JUMP_TABLE, _ = (C & Ye.BRANCH_LENGTH) >> 7;
          if (_ === 0) {
            if (e.charCodeAt(k) !== D) break e;
            b += 1;
          } else {
            let w = e.charCodeAt(k) - D;
            if (w >>> 0 >= _) break e;
            let S = a[b + 1 + w];
            if (S === 0) break e;
            b = b + _ + S & 65535;
          }
          if (C = a[b], k += 1, k >= s) break e;
        }
        if ((C & (Ye.VALUE_LENGTH | Ye.FLAG13)) === Ye.FLAG13) {
          let D = (C & Ye.BRANCH_LENGTH) >> 7;
          if (e.charCodeAt(k) !== (C & Ye.JUMP_TABLE)) break;
          k += 1;
          let _ = D - 1, w = b + 1, S = 0;
          for (; S + 1 < _; S += 2) {
            let B = a[w];
            if (e.charCodeAt(k) !== (B & 255) || (k += 1, e.charCodeAt(k) !== (B >> 8 & 255))) break e;
            k += 1, w += 1;
          }
          if (S < _) {
            if (e.charCodeAt(k) !== (a[w] & 255)) break;
            k += 1;
          }
          b += 1 + (D >> 1), C = a[b];
          continue;
        }
        let N = C >>> 14, v = e.charCodeAt(k);
        if (N !== 0) {
          if (v === nt.SEMI) {
            m = k - p + 1, g = N === 1 ? String.fromCharCode(C & Ye.VALUE_MASK) : Ur(a, b, N);
            break;
          }
          if (N === 1) break;
        }
        let R = qu(a, C, b + (N || 1), v);
        if (R < 0) break;
        b = R, C = a[b], k += 1;
      }
      g === "" && m > 0 && (g = Ur(a, z, q));
    } else m = 0, g = "";
    m === 0 || n ? r = p : (o < r && (i += e.slice(o, r)), i += g, r = o = p + m), e.charCodeAt(r) !== nt.AMP && (r = e.indexOf("&", r));
  } while (r >= 0);
  return i + e.slice(o);
}
function Ti(e) {
  return yu(e, !0, !1);
}
var wu = /* @__PURE__ */ Zn({
  arrayReplaceAt: () => xu,
  asciiTrim: () => Yn,
  callable: () => Di,
  escapeHtml: () => Wt,
  escapeRE: () => Mu,
  fromCodePoint: () => qn,
  isMdAsciiPunct: () => wn,
  isPunctChar: () => Ii,
  isPunctCharCode: () => yn,
  isSpace: () => Le,
  isValidEntityCode: () => Ja,
  isWhiteSpace: () => kn,
  lib: () => Iu,
  normalizeReference: () => Gn,
  unescapeAll: () => on,
  unescapeMd: () => Eu
});
function Di(e) {
  let t = function(...n) {
    return Reflect.construct(e, n, new.target && new.target !== t ? new.target : e);
  };
  return Object.defineProperty(t, "name", { value: e.name }), Object.setPrototypeOf(t, e), t.prototype = e.prototype, t;
}
function xu(e, t, n) {
  return [].concat(e.slice(0, t), n, e.slice(t + 1));
}
function Ja(e) {
  return !(e >= 55296 && e <= 57343 || e >= 64976 && e <= 65007 || (e & 65535) == 65535 || (e & 65535) == 65534 || e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e >= 127 && e <= 159 || e > 1114111);
}
function qn(e) {
  if (e > 65535) {
    e -= 65536;
    let t = 55296 + (e >> 10), n = 56320 + (e & 1023);
    return String.fromCharCode(t, n);
  }
  return String.fromCharCode(e);
}
var Mi = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, _u = RegExp(`${Mi.source}|&([a-z#][a-z0-9]{1,31});`, "gi"), Cu = /^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;
function Nu(e, t) {
  if (t.charCodeAt(0) === 35 && Cu.test(t)) {
    let a = t[1].toLowerCase() === "x" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
    return Ja(a) ? qn(a) : e;
  }
  let n = Ti(e);
  return n === e ? e : n;
}
function Eu(e) {
  return e.indexOf("\\") < 0 ? e : e.replace(Mi, "$1");
}
function on(e) {
  return e.indexOf("\\") < 0 && e.indexOf("&") < 0 ? e : e.replace(_u, function(t, n, a) {
    return n || Nu(t, a);
  });
}
var Ru = /[&<>"]/, Au = /[&<>"]/g, Su = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};
function Tu(e) {
  return Su[e];
}
function Wt(e) {
  return Ru.test(e) ? e.replace(Au, Tu) : e;
}
var Du = /[.?*+^$[\]\\(){}|-]/g;
function Mu(e) {
  return e.replace(Du, "\\$&");
}
function Le(e) {
  switch (e) {
    case 9:
    case 32:
      return !0;
  }
  return !1;
}
function kn(e) {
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
function Ii(e) {
  return Ka.test(e) || Ei.test(e);
}
function yn(e) {
  return Ii(qn(e));
}
function wn(e) {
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
function Gn(e) {
  return e = e.trim().replace(/\s+/g, " "), e.toLowerCase().toUpperCase();
}
function Wr(e) {
  return e === 32 || e === 9 || e === 10 || e === 13;
}
function Yn(e) {
  let t = 0;
  for (; t < e.length && Wr(e.charCodeAt(t)); t++) ;
  let n = e.length - 1;
  for (; n >= t && Wr(e.charCodeAt(n)); n--) ;
  return e.slice(t, n + 1);
}
var Iu = {
  mdurl: ru,
  ucmicro: su
};
function Fu(e, t, n) {
  let a, r, s, o, i = e.posMax, c = e.pos;
  for (e.pos = t + 1, a = 1; e.pos < i; ) {
    if (s = e.src.charCodeAt(e.pos), s === 93 && (a--, a === 0)) {
      r = !0;
      break;
    }
    if (o = e.pos, e.md.inline.skipToken(e), s === 91) {
      if (o === e.pos - 1) a++;
      else if (n) return e.pos = c, -1;
    }
  }
  let d = -1;
  return r && (d = e.pos), e.pos = c, d;
}
function Ou(e, t, n) {
  let a, r = t, s = {
    ok: !1,
    pos: 0,
    str: ""
  };
  if (e.charCodeAt(r) === 60) {
    for (r++; r < n; ) {
      if (a = e.charCodeAt(r), a === 10 || a === 60) return s;
      if (a === 62) return s.pos = r + 1, s.str = on(e.slice(t + 1, r)), s.ok = !0, s;
      a === 92 && r + 1 < n ? r += 2 : r++;
    }
    return s;
  }
  let o = 0;
  for (; r < n && (a = e.charCodeAt(r), !(a === 32 || a < 32 || a === 127)); ) if (a === 92 && r + 1 < n) {
    if (e.charCodeAt(r + 1) === 32) {
      r++;
      continue;
    }
    r += 2;
  } else {
    if (a === 40 && (o++, o > 32)) return s;
    if (a === 41) {
      if (o === 0) break;
      o--;
    }
    r++;
  }
  return t === r || o !== 0 || (s.str = on(e.slice(t, r)), s.pos = r, s.ok = !0), s;
}
function Lu(e, t, n, a) {
  let r, s = t, o = {
    ok: !1,
    can_continue: !1,
    pos: 0,
    str: "",
    marker: 0
  };
  if (a) o.str = a.str, o.marker = a.marker;
  else {
    if (s >= n) return o;
    let i = e.charCodeAt(s);
    if (i !== 34 && i !== 39 && i !== 40) return o;
    t++, s++, i === 40 && (i = 41), o.marker = i;
  }
  for (; s < n; ) {
    if (r = e.charCodeAt(s), r === o.marker) return o.pos = s + 1, o.str += on(e.slice(t, s)), o.ok = !0, o;
    if (r === 40 && o.marker === 41) return o;
    r === 92 && s + 1 < n && s++, s++;
  }
  return o.can_continue = !0, o.str += on(e.slice(t, s)), o;
}
var $u = /* @__PURE__ */ Zn({
  parseLinkDestination: () => Ou,
  parseLinkLabel: () => Fu,
  parseLinkTitle: () => Lu
}), Ht = class {
  constructor(e, t, n) {
    Z(this, "map", null), Z(this, "level", 0), Z(this, "children", null), Z(this, "content", ""), Z(this, "markup", ""), Z(this, "info", ""), Z(this, "block", !1), Z(this, "hidden", !1), this.type = e, this.tag = t, this.attrs = null, this.nesting = n, this.meta = null;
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
}, xn = class {
  constructor() {
    Z(this, "__rules__", []), Z(this, "__cache__", null);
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
}, gt = {};
gt.code_inline = function(e, t, n, a, r) {
  let s = e[t];
  return `<code${r.renderAttrs(s)}>${Wt(s.content)}</code>`;
}, gt.code_block = function(e, t, n, a, r) {
  let s = e[t];
  return `<pre${r.renderAttrs(s)}><code>${Wt(e[t].content)}</code></pre>
`;
}, gt.fence = function(e, t, n, a, r) {
  let s = e[t], o = s.info ? on(s.info).trim() : "", i = "", c = "";
  if (o) {
    let h = o.split(/(\s+)/g);
    i = h[0], c = h.slice(2).join("");
  }
  let d;
  if (d = n.highlight && n.highlight(s.content, i, c) || Wt(s.content), d.indexOf("<pre") === 0) return d + `
`;
  if (o) {
    let h = s.attrIndex("class"), p = s.attrs ? s.attrs.slice() : [];
    h < 0 ? p.push(["class", `${n.langPrefix}${i}`]) : (p[h] = [p[h][0], p[h][1]], p[h][1] += ` ${n.langPrefix}${i}`);
    let f = { attrs: p };
    return `<pre><code${r.renderAttrs(f)}>${d}</code></pre>
`;
  }
  return `<pre><code${r.renderAttrs(s)}>${d}</code></pre>
`;
}, gt.image = function(e, t, n, a, r) {
  let s = e[t];
  return s.attrs[s.attrIndex("alt")][1] = r.renderInlineAsText(s.children, n, a), r.renderToken(e, t, n);
}, gt.hardbreak = function(e, t, n) {
  return n.xhtmlOut ? `<br />
` : `<br>
`;
}, gt.softbreak = function(e, t, n) {
  return n.breaks ? n.xhtmlOut ? `<br />
` : `<br>
` : `
`;
}, gt.text = function(e, t) {
  return Wt(e[t].content);
}, gt.html_block = function(e, t) {
  return e[t].content;
}, gt.html_inline = function(e, t) {
  return e[t].content;
};
var Fi = class {
  constructor() {
    Z(this, "rules", Object.assign({}, gt));
  }
  renderAttrs(e) {
    let t, n, a;
    if (!e.attrs) return "";
    for (a = "", t = 0, n = e.attrs.length; t < n; t++) a += ` ${Wt(e.attrs[t][0])}="${Wt(String(e.attrs[t][1]))}"`;
    return a;
  }
  renderToken(e, t, n) {
    let a = e[t], r = "";
    if (a.hidden) return "";
    let s = t - 1;
    for (; s >= 0 && e[s].hidden && e[s].nesting === 0; ) s--;
    a.block && a.nesting !== -1 && s >= 0 && e[s].hidden && e[s].nesting === -1 && (r += `
`), r += (a.nesting === -1 ? "</" : "<") + a.tag, r += this.renderAttrs(a), a.nesting === 0 && n.xhtmlOut && (r += " /");
    let o = !1;
    if (a.block && (o = !0, a.nesting === 1)) {
      let i = t + 1;
      for (; i < e.length && e[i].hidden && e[i].nesting === 0; ) i++;
      if (i < e.length) {
        let c = e[i];
        (c.type === "inline" || c.hidden || c.nesting === -1 && c.tag === a.tag) && (o = !1);
      }
    }
    return r += o ? `>
` : ">", r;
  }
  renderInline(e, t, n) {
    let a = "", r = this.rules;
    for (let s = 0, o = e.length; s < o; s++) {
      let i = e[s].type;
      r[i] === void 0 ? a += this.renderToken(e, s, t) : a += r[i](e, s, t, n, this);
    }
    return a;
  }
  renderInlineAsText(e, t, n) {
    let a = "";
    for (let r = 0, s = e.length; r < s; r++) switch (e[r].type) {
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
    for (let s = 0, o = e.length; s < o; s++) {
      let i = e[s].type;
      i === "inline" ? a += this.renderInline(e[s].children, t, n) : r[i] === void 0 ? a += this.renderToken(e, s, t) : a += r[i](e, s, t, n, this);
    }
    return a;
  }
}, Oi = class {
  constructor(e, t, n) {
    Z(this, "tokens", []), Z(this, "inlineMode", !1), Z(this, "Token", Ht), this.src = e, this.env = n, this.md = t;
  }
}, Bu = /\r\n?/g, Pu = /\0/g;
function ju(e) {
  let t;
  t = e.src.replace(Bu, `
`), t = t.replace(Pu, "�"), e.src = t;
}
function Uu(e) {
  let t;
  e.inlineMode ? (t = new e.Token("inline", "", 0), t.content = e.src, t.map = [0, 1], t.children = [], e.tokens.push(t)) : e.md.block.parse(e.src, e.md, e.env, e.tokens);
}
function Wu(e) {
  let t = e.tokens, n = 0;
  for (let a = 0; a < t.length; a++) t[a].type !== "reference_definition" && (a !== n && (t[n] = t[a]), n++);
  t.length !== n && (t.length = n);
}
function Hu(e) {
  let t = e.tokens;
  for (let n = 0, a = t.length; n < a; n++) {
    let r = t[n];
    r.type === "inline" && e.md.inline.parse(r.content, e.md, e.env, r.children);
  }
}
function Ku(e) {
  return /^<a[>\s]/i.test(e);
}
function Ju(e) {
  return /^<\/a\s*>/i.test(e);
}
function Zu(e) {
  let t = e.tokens;
  if (e.md.options.linkify) for (let n = 0, a = t.length; n < a; n++) {
    if (t[n].type !== "inline" || !e.md.linkify.test(t[n].content)) continue;
    let r = t[n].children, s = [], o = 0;
    for (let i = r.length - 1; i >= 0; i--) {
      let c = r[i];
      if (c.type === "link_close") for (i--; r[i].level !== c.level && r[i].type !== "link_open"; ) i--;
      else if (c.type === "html_inline" && (Ku(c.content) && o > 0 && o--, Ju(c.content) && o++), !(o > 0) && c.type === "text" && e.md.linkify.test(c.content)) {
        let d = c.content, h = e.md.linkify.match(d), p = [], f = c.level, m = 0;
        h.length > 0 && h[0].index === 0 && i > 0 && r[i - 1].type === "text_special" && (h = h.slice(1));
        for (let g = 0; g < h.length; g++) {
          let y = h[g].url, b = e.md.normalizeLink(y);
          if (!e.md.validateLink(b)) continue;
          let z = h[g].text;
          z = h[g].schema ? h[g].schema === "mailto:" && !/^mailto:/i.test(z) ? e.md.normalizeLinkText(`mailto:${z}`).replace(/^mailto:/, "") : e.md.normalizeLinkText(z) : e.md.normalizeLinkText(`http://${z}`).replace(/^http:\/\//, "");
          let q = h[g].index;
          if (q > m) {
            let v = new e.Token("text", "", 0);
            v.content = d.slice(m, q), v.level = f, p.push(v);
          }
          let C = new e.Token("link_open", "a", 1);
          C.attrs = [["href", b]], C.level = f++, C.markup = "linkify", C.info = "auto", p.push(C);
          let k = new e.Token("text", "", 0);
          k.content = z, k.level = f, p.push(k);
          let N = new e.Token("link_close", "a", -1);
          N.level = --f, N.markup = "linkify", N.info = "auto", p.push(N), m = h[g].lastIndex;
        }
        if (m < d.length) {
          let g = new e.Token("text", "", 0);
          g.content = d.slice(m), g.level = f, p.push(g);
        }
        s.push({
          index: i,
          nodes: p
        });
      }
    }
    if (s.length > 0) {
      let i = r.length;
      for (let p of s) i += p.nodes.length - 1;
      let c = Array(i), d = 0, h = 0;
      s.reverse();
      for (let p = 0; p < r.length; p++) {
        let f = s[d];
        if ((f == null ? void 0 : f.index) === p) {
          for (let m of f.nodes) c[h++] = m;
          d++;
        } else c[h++] = r[p];
      }
      t[n].children = c;
    }
  }
}
var Li = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/, Gu = /\((c|tm|r)\)/i, Yu = /\((c|tm|r)\)/gi, Xu = {
  c: "©",
  r: "®",
  tm: "™"
};
function Vu(e, t) {
  return Xu[t.toLowerCase()];
}
function Qu(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && (a.content = a.content.replace(Yu, Vu)), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function eh(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && Li.test(a.content) && (a.content = a.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/gm, "$1—").replace(/(^|\s)--(?=\s|$)/gm, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, "$1–")), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function th(e) {
  let t;
  if (e.md.options.typographer) for (t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && (Gu.test(e.tokens[t].content) && Qu(e.tokens[t].children), Li.test(e.tokens[t].content) && eh(e.tokens[t].children));
}
var nh = /['"]/, Hr = /['"]/g, Kr = "’", ah = 1e3;
function Jr(e, t, n) {
  for (; e.length > n; ) {
    let a = e.pop();
    a.isSingleQuote ? t.single = a.prevSameQuoteIdx : t.double = a.prevSameQuoteIdx;
  }
}
function Sn(e, t, n, a) {
  e[t] || (e[t] = []), e[t].push({
    pos: n,
    ch: a
  });
}
function rh(e, t) {
  let n = "", a = 0;
  t.sort((r, s) => r.pos - s.pos);
  for (let r = 0; r < t.length; r++) {
    let s = t[r];
    n += e.slice(a, s.pos) + s.ch, a = s.pos + 1;
  }
  return n + e.slice(a);
}
function sh(e, t) {
  let n, a = [], r = {
    single: -1,
    double: -1
  }, s = {};
  for (let o = 0; o < e.length; o++) {
    let i = e[o], c = e[o].level;
    for (n = a.length - 1; n >= 0 && !(a[n].level <= c); n--) ;
    if (Jr(a, r, n + 1), i.type !== "text") continue;
    let d = i.content, h = 0, p = d.length;
    e: for (; h < p; ) {
      Hr.lastIndex = h;
      let f = Hr.exec(d);
      if (!f) break;
      let m = !0, g = !0;
      h = f.index + 1;
      let y = f[0] === "'", b = 32;
      if (f.index - 1 >= 0) b = d.charCodeAt(f.index - 1);
      else for (n = o - 1; n >= 0 && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n--) if (e[n].content) {
        b = e[n].content.charCodeAt(e[n].content.length - 1);
        break;
      }
      let z = 32;
      if (h < p) z = d.charCodeAt(h);
      else for (n = o + 1; n < e.length && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n++) if (e[n].content) {
        z = e[n].content.charCodeAt(0);
        break;
      }
      let q = wn(b) || yn(b), C = wn(z) || yn(z), k = kn(b), N = kn(z);
      if (N ? m = !1 : C && (k || q || (m = !1)), k ? g = !1 : q && (N || C || (g = !1)), z === 34 && f[0] === '"' && b >= 48 && b <= 57 && (g = m = !1), m && g && (m = q, g = C), !m && !g) y && Sn(s, o, f.index, Kr);
      else {
        if (g && (n = y ? r.single : r.double, n >= 0 && a[n].level === c)) {
          let v = a[n], R, D;
          y ? (R = t.md.options.quotes[2], D = t.md.options.quotes[3]) : (R = t.md.options.quotes[0], D = t.md.options.quotes[1]), Sn(s, o, f.index, D), Sn(s, v.tokenIdx, v.contentPos, R), Jr(a, r, n);
          continue e;
        }
        if (m) {
          if (a.length >= ah) return;
          a.push({
            tokenIdx: o,
            contentPos: f.index,
            isSingleQuote: y,
            level: c,
            prevSameQuoteIdx: y ? r.single : r.double
          }), y ? r.single = a.length - 1 : r.double = a.length - 1;
        } else g && y && Sn(s, o, f.index, Kr);
      }
    }
  }
  Object.keys(s).forEach(function(o) {
    let i = Number(o);
    e[i].content = rh(e[i].content, s[o]);
  });
}
function ih(e) {
  if (e.md.options.typographer) for (let t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && nh.test(e.tokens[t].content) && sh(e.tokens[t].children, e);
}
function oh(e) {
  let t, n, a = e.length;
  for (t = 0; t < a; t++) e[t].type === "text_special" && (e[t].type = "text");
  for (t = n = 0; t < a; t++) e[t].type === "text" && t + 1 < a && e[t + 1].type === "text" ? e[t + 1].content = e[t].content + e[t + 1].content : (t !== n && (e[n] = e[t]), n++);
  t !== n && (e.length = n);
}
function lh(e) {
  let t, n, a = e.tokens, r = a.length;
  for (let s = 0; s < r; s++) {
    if (a[s].type !== "inline") continue;
    let o = a[s].children, i = o.length;
    for (t = 0; t < i; t++) o[t].type === "text_special" && (o[t].type = "text"), o[t].children && oh(o[t].children);
    for (t = n = 0; t < i; t++) o[t].type === "text" && t + 1 < i && o[t + 1].type === "text" ? o[t + 1].content = o[t].content + o[t + 1].content : (t !== n && (o[n] = o[t]), n++);
    t !== n && (o.length = n);
  }
}
var sa = [
  ["normalize", ju],
  ["block", Uu],
  ["strip_references", Wu],
  ["inline", Hu],
  ["linkify", Zu],
  ["replacements", th],
  ["smartquotes", ih],
  ["text_join", lh]
], $i = class {
  constructor() {
    Z(this, "ruler", new xn()), Z(this, "State", Oi);
    for (let e = 0; e < sa.length; e++) this.ruler.push(sa[e][0], sa[e][1]);
  }
  process(e) {
    let t = this.ruler.getRules("");
    for (let n = 0, a = t.length; n < a; n++) t[n](e);
  }
}, Bi = class {
  constructor(e, t, n, a) {
    Z(this, "bMarks", []), Z(this, "eMarks", []), Z(this, "tShift", []), Z(this, "sCount", []), Z(this, "bsCount", []), Z(this, "blkIndent", 0), Z(this, "line", 0), Z(this, "lineMax", 0), Z(this, "tight", !1), Z(this, "listIndent", -1), Z(this, "parentType", "root"), Z(this, "level", 0), Z(this, "Token", Ht), this.src = e, this.md = t, this.env = n, this.tokens = a;
    let r = this.src;
    for (let s = 0, o = 0, i = 0, c = 0, d = r.length, h = !1; o < d; o++) {
      let p = r.charCodeAt(o);
      if (!h) {
        if (Le(p)) {
          i++, p === 9 ? c += 4 - c % 4 : c++;
          continue;
        }
        h = !0;
      }
      (p === 10 || o === d - 1) && (p !== 10 && o++, this.bMarks.push(s), this.eMarks.push(o), this.tShift.push(i), this.sCount.push(c), this.bsCount.push(0), h = !1, i = 0, c = 0, s = o + 1);
    }
    this.bMarks.push(r.length), this.eMarks.push(r.length), this.tShift.push(0), this.sCount.push(0), this.bsCount.push(0), this.lineMax = this.bMarks.length - 1;
  }
  push(e, t, n) {
    let a = new Ht(e, t, n);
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
    for (let t = this.src.length; e < t && Le(this.src.charCodeAt(e)); e++) ;
    return e;
  }
  skipSpacesBack(e, t) {
    if (e <= t) return e;
    for (; e > t; ) if (!Le(this.src.charCodeAt(--e))) return e + 1;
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
    for (let s = 0, o = e; o < t; o++, s++) {
      let i = 0, c = this.bMarks[o], d = c, h;
      for (h = o + 1 < t || a ? this.eMarks[o] + 1 : this.eMarks[o]; d < h && i < n; ) {
        let p = this.src.charCodeAt(d);
        if (Le(p)) p === 9 ? i += 4 - (i + this.bsCount[o]) % 4 : i++;
        else if (d - c < this.tShift[o]) i++;
        else break;
        d++;
      }
      i > n ? r[s] = Array(i - n + 1).join(" ") + this.src.slice(d, h) : r[s] = this.src.slice(d, h);
    }
    return r.join("");
  }
}, ch = 65536;
function ia(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
  return e.src.slice(n, a);
}
function Zr(e) {
  let t = [], n = e.length, a = 0, r = e.charCodeAt(a), s = !1, o = 0, i = "";
  for (; a < n; ) r === 124 && (s ? (i += e.substring(o, a - 1), o = a) : (t.push(i + e.substring(o, a)), i = "", o = a + 1)), s = r === 92, a++, r = e.charCodeAt(a);
  return t.push(i + e.substring(o)), t;
}
function dh(e, t, n, a) {
  if (t + 2 > n) return !1;
  let r = t + 1;
  if (e.sCount[r] < e.blkIndent || e.sCount[r] - e.blkIndent >= 4) return !1;
  let s = e.bMarks[r] + e.tShift[r];
  if (s >= e.eMarks[r]) return !1;
  let o = e.src.charCodeAt(s++);
  if (o !== 124 && o !== 45 && o !== 58 || s >= e.eMarks[r]) return !1;
  let i = e.src.charCodeAt(s++);
  if (i !== 124 && i !== 45 && i !== 58 && !Le(i) || o === 45 && Le(i)) return !1;
  for (; s < e.eMarks[r]; ) {
    let k = e.src.charCodeAt(s);
    if (k !== 124 && k !== 45 && k !== 58 && !Le(k)) return !1;
    s++;
  }
  let c = ia(e, t + 1), d = c.split("|"), h = [];
  for (let k = 0; k < d.length; k++) {
    let N = d[k].trim();
    if (!N) {
      if (k === 0 || k === d.length - 1) continue;
      return !1;
    }
    if (!/^:?-+:?$/.test(N)) return !1;
    N.charCodeAt(N.length - 1) === 58 ? h.push(N.charCodeAt(0) === 58 ? "center" : "right") : N.charCodeAt(0) === 58 ? h.push("left") : h.push("");
  }
  if (c = ia(e, t).trim(), c.indexOf("|") === -1 || e.sCount[t] - e.blkIndent >= 4) return !1;
  d = Zr(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop();
  let p = d.length;
  if (p === 0 || p !== h.length) return !1;
  if (a) return !0;
  let f = e.parentType;
  e.parentType = "table";
  let m = e.md.block.ruler.getRules("blockquote"), g = e.push("table_open", "table", 1), y = [t, 0];
  g.map = y;
  let b = e.push("thead_open", "thead", 1);
  b.map = [t, t + 1];
  let z = e.push("tr_open", "tr", 1);
  z.map = [t, t + 1];
  for (let k = 0; k < d.length; k++) {
    let N = e.push("th_open", "th", 1);
    h[k] && (N.attrs = [["style", `text-align:${h[k]}`]]);
    let v = e.push("inline", "", 0);
    v.content = d[k].trim(), v.children = [], e.push("th_close", "th", -1);
  }
  e.push("tr_close", "tr", -1), e.push("thead_close", "thead", -1);
  let q, C = 0;
  for (r = t + 2; r < n && !(e.sCount[r] < e.blkIndent); r++) {
    let k = !1;
    for (let v = 0, R = m.length; v < R; v++) if (m[v](e, r, n, !0)) {
      k = !0;
      break;
    }
    if (k || (c = ia(e, r).trim(), !c) || e.sCount[r] - e.blkIndent >= 4 || (d = Zr(c), d.length && d[0] === "" && d.shift(), d.length && d[d.length - 1] === "" && d.pop(), C += p - d.length, C > ch)) break;
    if (r === t + 2) {
      let v = e.push("tbody_open", "tbody", 1);
      v.map = q = [t + 2, 0];
    }
    let N = e.push("tr_open", "tr", 1);
    N.map = [r, r + 1];
    for (let v = 0; v < p; v++) {
      let R = e.push("td_open", "td", 1);
      h[v] && (R.attrs = [["style", `text-align:${h[v]}`]]);
      let D = e.push("inline", "", 0);
      D.content = d[v] ? d[v].trim() : "", D.children = [], e.push("td_close", "td", -1);
    }
    e.push("tr_close", "tr", -1);
  }
  return q && (e.push("tbody_close", "tbody", -1), q[1] = r), e.push("table_close", "table", -1), y[1] = r, e.parentType = f, e.line = r, !0;
}
function uh(e, t, n) {
  if (e.sCount[t] - e.blkIndent < 4) return !1;
  let a = t + 1, r = a;
  for (; a < n; ) if (e.isEmpty(a)) a++;
  else if (e.sCount[a] - e.blkIndent >= 4) a++, r = a;
  else break;
  e.line = r;
  let s = e.push("code_block", "code", 0);
  return s.content = e.getLines(t, r, 4 + e.blkIndent, !1) + `
`, s.map = [t, e.line], !0;
}
function hh(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], s = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || r + 3 > s) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 126 && o !== 96) return !1;
  let i = r;
  r = e.skipChars(r, o);
  let c = r - i;
  if (c < 3) return !1;
  let d = e.src.slice(i, r), h = e.src.slice(r, s);
  if (o === 96 && h.indexOf(String.fromCharCode(o)) >= 0) return !1;
  if (a) return !0;
  let p = t, f = !1;
  for (; p++, !(p >= n || (r = i = e.bMarks[p] + e.tShift[p], s = e.eMarks[p], r < s && e.sCount[p] < e.blkIndent)); ) if (e.src.charCodeAt(r) === o && !(e.sCount[p] - e.blkIndent >= 4) && (r = e.skipChars(r, o), !(r - i < c) && (r = e.skipSpaces(r), !(r < s)))) {
    f = !0;
    break;
  }
  c = e.sCount[t], e.line = p + +!!f;
  let m = e.push("fence", "code", 0);
  return m.info = h, m.content = e.getLines(t + 1, p, c, !0), m.markup = d, m.map = [t, e.line], !0;
}
function ph(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], s = e.eMarks[t], o = e.lineMax;
  if (e.sCount[t] - e.blkIndent >= 4 || e.src.charCodeAt(r) !== 62) return !1;
  if (a) return !0;
  let i = [], c = [], d = [], h = [], p = e.md.block.ruler.getRules("blockquote"), f = e.parentType;
  e.parentType = "blockquote";
  let m = !1, g;
  for (g = t; g < n; g++) {
    let C = e.sCount[g] < e.blkIndent;
    if (r = e.bMarks[g] + e.tShift[g], s = e.eMarks[g], r >= s) break;
    if (e.src.charCodeAt(r++) === 62 && !C) {
      let N = e.sCount[g] + 1, v, R;
      e.src.charCodeAt(r) === 32 ? (r++, N++, R = !1, v = !0) : e.src.charCodeAt(r) === 9 ? (v = !0, (e.bsCount[g] + N) % 4 == 3 ? (r++, N++, R = !1) : R = !0) : v = !1;
      let D = N;
      for (i.push(e.bMarks[g]), e.bMarks[g] = r; r < s; ) {
        let _ = e.src.charCodeAt(r);
        if (Le(_)) _ === 9 ? D += 4 - (D + e.bsCount[g] + +!!R) % 4 : D++;
        else break;
        r++;
      }
      m = r >= s, c.push(e.bsCount[g]), e.bsCount[g] = e.sCount[g] + 1 + +!!v, d.push(e.sCount[g]), e.sCount[g] = D - N, h.push(e.tShift[g]), e.tShift[g] = r - e.bMarks[g];
      continue;
    }
    if (m) break;
    let k = !1;
    for (let N = 0, v = p.length; N < v; N++) if (p[N](e, g, n, !0)) {
      k = !0;
      break;
    }
    if (k) {
      e.lineMax = g, e.blkIndent !== 0 && (i.push(e.bMarks[g]), c.push(e.bsCount[g]), h.push(e.tShift[g]), d.push(e.sCount[g]), e.sCount[g] -= e.blkIndent);
      break;
    }
    i.push(e.bMarks[g]), c.push(e.bsCount[g]), h.push(e.tShift[g]), d.push(e.sCount[g]), e.sCount[g] = -1;
  }
  let y = e.blkIndent;
  e.blkIndent = 0;
  let b = e.push("blockquote_open", "blockquote", 1);
  b.markup = ">";
  let z = [t, 0];
  b.map = z, e.md.block.tokenize(e, t, g);
  let q = e.push("blockquote_close", "blockquote", -1);
  q.markup = ">", e.lineMax = o, e.parentType = f, z[1] = e.line;
  for (let C = 0; C < h.length; C++) e.bMarks[C + t] = i[C], e.tShift[C + t] = h[C], e.sCount[C + t] = d[C], e.bsCount[C + t] = c[C];
  return e.blkIndent = y, !0;
}
function fh(e, t, n, a) {
  let r = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let s = e.bMarks[t] + e.tShift[t], o = e.src.charCodeAt(s++);
  if (o !== 42 && o !== 45 && o !== 95) return !1;
  let i = 1;
  for (; s < r; ) {
    let d = e.src.charCodeAt(s++);
    if (d !== o && !Le(d)) return !1;
    d === o && i++;
  }
  if (i < 3) return !1;
  if (a) return !0;
  e.line = t + 1;
  let c = e.push("hr", "hr", 0);
  return c.map = [t, e.line], c.markup = Array(i + 1).join(String.fromCharCode(o)), !0;
}
function Gr(e, t) {
  let n = e.eMarks[t], a = e.bMarks[t] + e.tShift[t], r = e.src.charCodeAt(a++);
  return r !== 42 && r !== 45 && r !== 43 || a < n && !Le(e.src.charCodeAt(a)) ? -1 : a;
}
function Yr(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t], r = n;
  if (r + 1 >= a) return -1;
  let s = e.src.charCodeAt(r++);
  if (s < 48 || s > 57) return -1;
  for (; ; ) {
    if (r >= a) return -1;
    if (s = e.src.charCodeAt(r++), s >= 48 && s <= 57) {
      if (r - n >= 10) return -1;
    } else {
      if (s === 41 || s === 46) break;
      return -1;
    }
  }
  return r < a && (s = e.src.charCodeAt(r), !Le(s)) ? -1 : r;
}
function gh(e, t) {
  let n = e.level + 2;
  for (let a = t + 2, r = e.tokens.length - 2; a < r; a++) e.tokens[a].level === n && e.tokens[a].type === "paragraph_open" && (e.tokens[a + 2].hidden = !0, e.tokens[a].hidden = !0, a += 2);
}
function mh(e, t, n, a) {
  let r, s, o, i, c = t, d = !0;
  if (e.sCount[c] - e.blkIndent >= 4 || e.listIndent >= 0 && e.sCount[c] - e.listIndent >= 4 && e.sCount[c] < e.blkIndent) return !1;
  let h = !1;
  a && e.parentType === "paragraph" && e.sCount[c] >= e.blkIndent && (h = !0);
  let p, f, m;
  if ((m = Yr(e, c)) >= 0) {
    if (p = !0, o = e.bMarks[c] + e.tShift[c], f = Number(e.src.slice(o, m - 1)), h && f !== 1) return !1;
  } else if ((m = Gr(e, c)) >= 0) p = !1;
  else return !1;
  if (h && e.skipSpaces(m) >= e.eMarks[c]) return !1;
  if (a) return !0;
  let g = e.src.charCodeAt(m - 1), y = e.tokens.length;
  p ? (i = e.push("ordered_list_open", "ol", 1), f !== 1 && (i.attrs = [["start", f]])) : i = e.push("bullet_list_open", "ul", 1);
  let b = [c, 0];
  i.map = b, i.markup = String.fromCharCode(g);
  let z = !1, q = e.md.block.ruler.getRules("list"), C = e.parentType;
  for (e.parentType = "list"; c < n; ) {
    s = m, r = e.eMarks[c];
    let k = e.sCount[c] + m - (e.bMarks[c] + e.tShift[c]), N = k;
    for (; s < r; ) {
      let M = e.src.charCodeAt(s);
      if (M === 9) N += 4 - (N + e.bsCount[c]) % 4;
      else if (M === 32) N++;
      else break;
      s++;
    }
    let v = s, R;
    R = v >= r ? 1 : N - k, R > 4 && (R = 1);
    let D = k + R;
    i = e.push("list_item_open", "li", 1), i.markup = String.fromCharCode(g);
    let _ = [c, 0];
    i.map = _, p && (i.info = e.src.slice(o, m - 1));
    let w = e.tight, S = e.tShift[c], B = e.sCount[c], j = e.listIndent;
    if (e.listIndent = e.blkIndent, e.blkIndent = D, e.tight = !0, e.tShift[c] = v - e.bMarks[c], e.sCount[c] = N, v >= r && e.isEmpty(c + 1) ? e.line = Math.min(e.line + 2, n) : e.md.block.tokenize(e, c, n), (!e.tight || z) && (d = !1), z = e.line - c > 1 && e.isEmpty(e.line - 1), e.blkIndent = e.listIndent, e.listIndent = j, e.tShift[c] = S, e.sCount[c] = B, e.tight = w, i = e.push("list_item_close", "li", -1), i.markup = String.fromCharCode(g), c = e.line, _[1] = c, c >= n || e.sCount[c] < e.blkIndent || e.sCount[c] - e.blkIndent >= 4) break;
    let T = !1;
    for (let M = 0, x = q.length; M < x; M++) if (q[M](e, c, n, !0)) {
      T = !0;
      break;
    }
    if (T) break;
    if (p) {
      if (m = Yr(e, c), m < 0) break;
      o = e.bMarks[c] + e.tShift[c];
    } else if (m = Gr(e, c), m < 0) break;
    if (g !== e.src.charCodeAt(m - 1)) break;
  }
  return i = p ? e.push("ordered_list_close", "ol", -1) : e.push("bullet_list_close", "ul", -1), i.markup = String.fromCharCode(g), b[1] = c, e.line = c, e.parentType = C, d && gh(e, y), !0;
}
var oa = 999;
function bh(e) {
  let t = e.length;
  for (let n = 0; n < e.length - 1; n++) {
    let a = e.charCodeAt(n);
    if (a < 55296 || a > 56319) continue;
    let r = e.charCodeAt(n + 1);
    r >= 56320 && r <= 57343 && (t--, n++);
  }
  return t;
}
function hn(e, t) {
  return Math.min(e.eMarks[t] + 1, e.src.length);
}
function Tn(e, t) {
  let n = e.lineMax;
  if (t >= n || e.isEmpty(t)) return -1;
  let a = !1;
  if (e.sCount[t] - e.blkIndent > 3 && (a = !0), e.sCount[t] < 0 && (a = !0), !a) {
    let r = e.md.block.ruler.getRules("reference"), s = e.parentType;
    e.parentType = "reference";
    let o = !1;
    for (let i = 0, c = r.length; i < c; i++) if (r[i](e, t, n, !0)) {
      o = !0;
      break;
    }
    if (e.parentType = s, o) return -1;
  }
  return e.bMarks[t] + e.tShift[t];
}
function vh(e, t, n, a) {
  let r = e.src, s = e.bMarks[t] + e.tShift[t], o = t + 1;
  if (e.sCount[t] - e.blkIndent >= 4 || r.charCodeAt(s) !== 91) return !1;
  let i = hn(e, t), c = "", d = -1, h = ++s;
  for (; s < i; ) {
    if (c.length + s - h > oa * 2) return !1;
    let v = r.charCodeAt(s);
    if (v === 91) return !1;
    if (v === 93) {
      d = s;
      break;
    }
    if (v === 92 && (v = r.charCodeAt(++s)), v === 10 && s < i) {
      let R = Tn(e, o);
      if (R < 0) return !1;
      c += r.slice(h, i), s = h = R, i = hn(e, o++);
    } else s++;
  }
  if (d < 0 || r.charCodeAt(d + 1) !== 58 || (c += r.slice(h, d), c.length > oa && bh(c) > oa)) return !1;
  for (s = d + 2; s < i; ) {
    let v = r.charCodeAt(s);
    if (v === 10) {
      let R = Tn(e, o);
      if (R < 0) break;
      s = R, i = hn(e, o++);
    } else if (Le(v)) s++;
    else break;
  }
  let p = e.md.helpers.parseLinkDestination(r, s, i);
  if (!p.ok) return !1;
  let f = e.md.normalizeLink(p.str);
  if (!e.md.validateLink(f)) return !1;
  s = p.pos;
  let m = s, g = i, y = o;
  for (; s < i; ) {
    let v = r.charCodeAt(s);
    if (v === 10) {
      let R = Tn(e, o);
      if (R < 0) break;
      s = R, i = hn(e, o++);
    } else if (Le(v)) s++;
    else break;
  }
  let b = s, z = e.md.helpers.parseLinkTitle(r, s, i);
  for (; z.can_continue; ) {
    let v = Tn(e, o);
    if (v < 0) break;
    s = v, i = hn(e, o++), z = e.md.helpers.parseLinkTitle(r, s, i, z);
  }
  let q;
  for (b !== m && z.ok ? (q = z.str, s = z.pos) : (q = "", s = m, i = g, o = y); s < i && Le(r.charCodeAt(s)); ) s++;
  if (s < i && r.charCodeAt(s) !== 10 && q) for (q = "", s = m, i = g, o = y; s < i && Le(r.charCodeAt(s)); ) s++;
  if (s < i && r.charCodeAt(s) !== 10) return !1;
  let C = Gn(c);
  if (!C) return !1;
  if (a) return !0;
  e.env.references === void 0 && (e.env.references = {}), e.env.references[C] === void 0 && (e.env.references[C] = {
    title: q,
    href: f
  });
  let k = e.push("reference_definition", "", 0);
  k.map = [t, o], k.hidden = !0;
  let N = /* @__PURE__ */ Object.create(null);
  return N.label = C, k.meta = N, e.line = o, !0;
}
var zh = /* @__PURE__ */ "address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul".split("."), qh = `<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^"'=<>\`\\x00-\\x20]+|'[^']*'|"[^"]*"))?)*\\s*\\/?>`, kh = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>", Pi = RegExp(`^(?:${qh}|${kh})`), Bt = [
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
    RegExp(`^</?(${zh.join("|")})(?=(\\s|/?>|$))`, "i"),
    /^$/,
    !0
  ],
  [
    RegExp(`${Pi.source}\\s*$`),
    /^$/,
    !1
  ]
];
function yh(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], s = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || !e.md.options.html || e.src.charCodeAt(r) !== 60) return !1;
  let o = e.src.slice(r, s), i = 0;
  for (; i < Bt.length && !Bt[i][0].test(o); i++) ;
  if (i === Bt.length) return !1;
  if (a) return Bt[i][2];
  let c = t + 1, d = Bt[i][1].test("");
  if (!Bt[i][1].test(o)) {
    for (; c < n && !(e.sCount[c] < e.blkIndent && (d || !e.isEmpty(c))); c++) if (r = e.bMarks[c] + e.tShift[c], s = e.eMarks[c], o = e.src.slice(r, s), Bt[i][1].test(o)) {
      o.length !== 0 && c++;
      break;
    }
  }
  e.line = c;
  let h = e.push("html_block", "", 0);
  return h.map = [t, c], h.content = e.getLines(t, c, e.blkIndent, !0), !0;
}
function wh(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], s = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 35 || r >= s) return !1;
  let i = 1;
  for (o = e.src.charCodeAt(++r); o === 35 && r < s && i <= 6; ) i++, o = e.src.charCodeAt(++r);
  if (i > 6 || r < s && !Le(o)) return !1;
  if (a) return !0;
  s = e.skipSpacesBack(s, r);
  let c = e.skipCharsBack(s, 35, r);
  c > r && Le(e.src.charCodeAt(c - 1)) && (s = c), e.line = t + 1;
  let d = e.push("heading_open", `h${i}`, 1);
  d.markup = "########".slice(0, i), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = Yn(e.src.slice(r, s)), h.map = [t, e.line], h.children = [];
  let p = e.push("heading_close", `h${i}`, -1);
  return p.markup = "########".slice(0, i), !0;
}
function xh(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph");
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let r = e.parentType;
  e.parentType = "paragraph";
  let s = 0, o, i = t + 1;
  for (; i < n && !e.isEmpty(i); i++) {
    if (e.sCount[i] - e.blkIndent > 3) continue;
    if (e.sCount[i] >= e.blkIndent) {
      let m = e.bMarks[i] + e.tShift[i], g = e.eMarks[i];
      if (m < g && (o = e.src.charCodeAt(m), (o === 45 || o === 61) && (m = e.skipChars(m, o), m = e.skipSpaces(m), m >= g))) {
        s = o === 61 ? 1 : 2;
        break;
      }
    }
    if (e.sCount[i] < 0) continue;
    let f = !1;
    for (let m = 0, g = a.length; m < g; m++) if (a[m](e, i, n, !0)) {
      f = !0;
      break;
    }
    if (f) break;
  }
  if (!s) return e.parentType = r, !1;
  let c = Yn(e.getLines(t, i, e.blkIndent, !1));
  e.line = i + 1;
  let d = e.push("heading_open", `h${s}`, 1);
  d.markup = String.fromCharCode(o), d.map = [t, e.line];
  let h = e.push("inline", "", 0);
  h.content = c, h.map = [t, e.line - 1], h.children = [];
  let p = e.push("heading_close", `h${s}`, -1);
  return p.markup = String.fromCharCode(o), e.parentType = r, !0;
}
function _h(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph"), r = e.parentType, s = t + 1;
  for (e.parentType = "paragraph"; s < n && !e.isEmpty(s); s++) {
    if (e.sCount[s] - e.blkIndent > 3 || e.sCount[s] < 0) continue;
    let d = !1;
    for (let h = 0, p = a.length; h < p; h++) if (a[h](e, s, n, !0)) {
      d = !0;
      break;
    }
    if (d) break;
  }
  let o = Yn(e.getLines(t, s, e.blkIndent, !1));
  e.line = s;
  let i = e.push("paragraph_open", "p", 1);
  i.map = [t, e.line];
  let c = e.push("inline", "", 0);
  return c.content = o, c.map = [t, e.line], c.children = [], e.push("paragraph_close", "p", -1), e.parentType = r, !0;
}
var Dn = [
  [
    "table",
    dh,
    ["paragraph", "reference"]
  ],
  ["code", uh],
  [
    "fence",
    hh,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "blockquote",
    ph,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "hr",
    fh,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "list",
    mh,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["reference", vh],
  [
    "html_block",
    yh,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  [
    "heading",
    wh,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["lheading", xh],
  ["paragraph", _h]
], ji = class {
  constructor() {
    Z(this, "ruler", new xn()), Z(this, "State", Bi);
    for (let e = 0; e < Dn.length; e++) this.ruler.push(Dn[e][0], Dn[e][1], { alt: (Dn[e][2] || []).slice() });
  }
  tokenize(e, t, n) {
    let a = this.ruler.getRules(""), r = a.length, s = e.md.options.maxNesting, o = t, i = !1;
    for (; o < n && (e.line = o = e.skipEmptyLines(o), !(o >= n || e.sCount[o] < e.blkIndent)); ) {
      if (e.level >= s) {
        e.line = n;
        break;
      }
      let c = e.line, d = !1;
      for (let h = 0; h < r; h++) if (d = a[h](e, o, n, !1), d) {
        if (c >= e.line) throw Error("block rule didn't increment state.line");
        break;
      }
      if (!d) throw Error("none of the block rules matched");
      e.tight = !i, e.isEmpty(e.line - 1) && (i = !0), o = e.line, o < n && e.isEmpty(o) && (i = !0, o++, e.line = o);
    }
  }
  parse(e, t, n, a) {
    if (!e) return;
    let r = new this.State(e, t, n, a);
    this.tokenize(r, r.line, r.lineMax);
  }
}, Ui = class {
  constructor(e, t, n, a) {
    Z(this, "pos", 0), Z(this, "level", 0), Z(this, "pending", ""), Z(this, "pendingLevel", 0), Z(this, "cache", {}), Z(this, "backticks", {}), Z(this, "backticksScanned", !1), Z(this, "skipHtmlSpecial", !1), Z(this, "linkLevel", 0), Z(this, "delimiters", []), Z(this, "_prev_delimiters", []), Z(this, "Token", Ht), this.src = e, this.env = n, this.md = t, this.tokens = a, this.tokens_meta = Array(a.length), this.posMax = this.src.length;
  }
  pushPending() {
    let e = new Ht("text", "", 0);
    return e.content = this.pending, e.level = this.pendingLevel, this.tokens.push(e), this.pending = "", e;
  }
  push(e, t, n) {
    this.pending && this.pushPending();
    let a = new Ht(e, t, n), r;
    return n < 0 && (this.level--, this.delimiters = this._prev_delimiters.pop()), a.level = this.level, n > 0 && (this.level++, this._prev_delimiters.push(this.delimiters), this.delimiters = [], r = { delimiters: this.delimiters }), this.pendingLevel = this.level, this.tokens.push(a), this.tokens_meta.push(r), a;
  }
  scanDelims(e, t) {
    let n = this.posMax, a = this.src.charCodeAt(e), r;
    if (e === 0) r = 32;
    else if (e === 1) r = this.src.charCodeAt(0), (r & 63488) == 55296 && (r = 65533);
    else if (r = this.src.charCodeAt(e - 1), (r & 64512) == 56320) {
      let g = this.src.charCodeAt(e - 2);
      r = (g & 64512) == 55296 ? 65536 + (g - 55296 << 10) + (r - 56320) : 65533;
    } else (r & 64512) == 55296 && (r = 65533);
    let s = e;
    for (; s < n && this.src.charCodeAt(s) === a; ) s++;
    let o = s - e, i = s < n ? this.src.charCodeAt(s) : 32;
    if ((i & 64512) == 55296) {
      let g = this.src.charCodeAt(s + 1);
      i = (g & 64512) == 56320 ? 65536 + (i - 55296 << 10) + (g - 56320) : 65533;
    } else (i & 64512) == 56320 && (i = 65533);
    let c = wn(r) || yn(r), d = wn(i) || yn(i), h = kn(r), p = kn(i), f = !p && (!d || h || c), m = !h && (!c || p || d);
    return {
      can_open: f && (t || !m || c),
      can_close: m && (t || !f || d),
      length: o
    };
  }
};
function Ch(e) {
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
function Nh(e, t) {
  let n = e.pos;
  for (; n < e.posMax && !Ch(e.src.charCodeAt(n)); ) n++;
  return n !== e.pos && (t || (e.pending += e.src.slice(e.pos, n)), e.pos = n, !0);
}
function Eh(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
function Rh(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 45 || e === 46;
}
function Ah(e, t) {
  if (!e.md.options.linkify || e.linkLevel > 0) return !1;
  let n = e.pos, a = e.posMax;
  if (n + 3 > a || e.src.charCodeAt(n) !== 58 || e.src.charCodeAt(n + 1) !== 47 || e.src.charCodeAt(n + 2) !== 47) return !1;
  let r = n - Math.min(10, e.pending.length, n), s = n;
  for (; s > r && Rh(e.src.charCodeAt(s - 1)); ) s--;
  if (s === n || !Eh(e.src.charCodeAt(s))) return !1;
  let o = n - s, i = e.md.linkify.matchAtStart(e.src.slice(s));
  if (!i) return !1;
  let c = i.url;
  if (c.length <= o) return !1;
  let d = c.length;
  for (; d > 0 && c.charCodeAt(d - 1) === 42; ) d--;
  d !== c.length && (c = c.slice(0, d));
  let h = e.md.normalizeLink(c);
  if (!e.md.validateLink(h)) return !1;
  if (!t) {
    e.pending = e.pending.slice(0, -o);
    let p = e.push("link_open", "a", 1);
    p.attrs = [["href", h]], p.markup = "linkify", p.info = "auto";
    let f = e.push("text", "", 0);
    f.content = e.md.normalizeLinkText(c);
    let m = e.push("link_close", "a", -1);
    m.markup = "linkify", m.info = "auto";
  }
  return e.pos += c.length - o, !0;
}
function Sh(e, t) {
  let n = e.pos;
  if (e.src.charCodeAt(n) !== 10) return !1;
  let a = e.pending.length - 1, r = e.posMax;
  if (!t)
    if (a >= 0 && e.pending.charCodeAt(a) === 32)
      if (a >= 1 && e.pending.charCodeAt(a - 1) === 32) {
        let s = a - 1;
        for (; s >= 1 && e.pending.charCodeAt(s - 1) === 32; ) s--;
        e.pending = e.pending.slice(0, s), e.push("hardbreak", "br", 0);
      } else e.pending = e.pending.slice(0, -1), e.push("softbreak", "br", 0);
    else e.push("softbreak", "br", 0);
  for (n++; n < r && Le(e.src.charCodeAt(n)); ) n++;
  return e.pos = n, !0;
}
var Za = [];
for (let e = 0; e < 256; e++) Za.push(0);
"\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("").forEach(function(e) {
  Za[e.charCodeAt(0)] = 1;
});
function Th(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 92 || (n++, n >= a)) return !1;
  let r = e.src.charCodeAt(n);
  if (r === 10) {
    for (t || e.push("hardbreak", "br", 0), n++; n < a && (r = e.src.charCodeAt(n), Le(r)); ) n++;
    return e.pos = n, !0;
  }
  if (r === 32) {
    if (!t) {
      let i = e.push("text_special", "", 0);
      i.content = "\\", i.markup = "\\", i.info = "escape";
    }
    return e.pos = n, !0;
  }
  let s = e.src[n];
  if (r >= 55296 && r <= 56319 && n + 1 < a) {
    let i = e.src.charCodeAt(n + 1);
    i >= 56320 && i <= 57343 && (s += e.src[n + 1], n++);
  }
  let o = "\\" + s;
  if (!t) {
    let i = e.push("text_special", "", 0);
    i.content = r < 256 && Za[r] !== 0 ? s : o, i.markup = o, i.info = "escape";
  }
  return e.pos = n + 1, !0;
}
function Dh(e) {
  let t = {}, n = 0;
  for (; (n = e.indexOf("`", n)) !== -1; ) {
    let a = n;
    for (; e.charCodeAt(++n) === 96; ) ;
    t[n - a] = a;
  }
  return t;
}
function Mh(e, t) {
  var n;
  let a = e.pos;
  if (e.src.charCodeAt(a) !== 96) return !1;
  let r = e.posMax, s = a + 1;
  for (; s < r && e.src.charCodeAt(s) === 96; ) s++;
  let o = e.src.slice(a, s), i = o.length;
  if (e.backticksScanned || (e.backticks = Dh(e.src), e.backticksScanned = !0), ((n = e.backticks[i]) == null ? -1 : n) >= s) {
    let c = s, d;
    for (; (d = e.src.indexOf("`", c)) !== -1 && d < r; ) {
      for (c = d + 1; e.src.charCodeAt(c) === 96; ) c++;
      if (c > r) break;
      if (c - d === i) {
        if (!t) {
          let h = e.push("code_inline", "code", 0);
          h.markup = o;
          let p = e.src.slice(s, d).replace(/\n/g, " ");
          p.startsWith(" ") && p.endsWith(" ") && /[^ ]/.test(p) && (p = p.slice(1, -1)), h.content = p;
        }
        return e.pos = c, !0;
      }
    }
  }
  return t || (e.pending += o), e.pos = s, !0;
}
function Ih(e, t) {
  let n = e.pos, a = e.src.charCodeAt(n);
  if (t || a !== 126) return !1;
  let r = e.scanDelims(e.pos, !0), s = r.length, o = String.fromCharCode(a);
  if (s < 2) return !1;
  let i;
  s % 2 && (i = e.push("text", "", 0), i.content = o, s--);
  for (let c = 0; c < s; c += 2) i = e.push("text", "", 0), i.content = o + o, e.delimiters.push({
    marker: a,
    length: 0,
    token: e.tokens.length - 1,
    end: -1,
    open: r.can_open,
    close: r.can_close
  });
  return e.pos += r.length, !0;
}
function Xr(e, t) {
  let n, a = [], r = t.length;
  for (let s = 0; s < r; s++) {
    let o = t[s];
    if (o.marker !== 126 || o.end === -1) continue;
    let i = t[o.end];
    n = e.tokens[o.token], n.type = "s_open", n.tag = "s", n.nesting = 1, n.markup = "~~", n.content = "", n = e.tokens[i.token], n.type = "s_close", n.tag = "s", n.nesting = -1, n.markup = "~~", n.content = "", e.tokens[i.token - 1].type === "text" && e.tokens[i.token - 1].content === "~" && a.push(i.token - 1);
  }
  for (; a.length; ) {
    let s = a.pop(), o = s + 1;
    for (; o < e.tokens.length && e.tokens[o].type === "s_close"; ) o++;
    o--, s !== o && (n = e.tokens[o], e.tokens[o] = e.tokens[s], e.tokens[s] = n);
  }
}
function Fh(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Xr(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let s = (a = t[r]) == null ? void 0 : a.delimiters;
    s && Xr(e, s);
  }
}
var Wi = {
  tokenize: Ih,
  postProcess: Fh
};
function Oh(e, t) {
  let n = e.pos, a = e.src.charCodeAt(n);
  if (t || a !== 95 && a !== 42) return !1;
  let r = e.scanDelims(e.pos, a === 42);
  for (let s = 0; s < r.length; s++) {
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
function Vr(e, t) {
  let n = t.length;
  for (let a = n - 1; a >= 0; a--) {
    let r = t[a];
    if (r.marker !== 95 && r.marker !== 42 || r.end === -1) continue;
    let s = t[r.end], o = a > 0 && t[a - 1].end === r.end + 1 && t[a - 1].marker === r.marker && t[a - 1].token === r.token - 1 && t[r.end + 1].token === s.token + 1, i = String.fromCharCode(r.marker), c = e.tokens[r.token];
    c.type = o ? "strong_open" : "em_open", c.tag = o ? "strong" : "em", c.nesting = 1, c.markup = o ? i + i : i, c.content = "";
    let d = e.tokens[s.token];
    d.type = o ? "strong_close" : "em_close", d.tag = o ? "strong" : "em", d.nesting = -1, d.markup = o ? i + i : i, d.content = "", o && (e.tokens[t[a - 1].token].content = "", e.tokens[t[r.end + 1].token].content = "", a--);
  }
}
function Lh(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Vr(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let s = (a = t[r]) == null ? void 0 : a.delimiters;
    s && Vr(e, s);
  }
}
var Hi = {
  tokenize: Oh,
  postProcess: Lh
};
function $h(e, t) {
  let n, a, r, s, o = "", i = "", c = e.pos, d = !0;
  if (e.src.charCodeAt(e.pos) !== 91) return !1;
  let h = e.pos, p = e.posMax, f = e.pos + 1, m = e.md.helpers.parseLinkLabel(e, e.pos, !0);
  if (m < 0) return !1;
  let g = m + 1;
  if (g < p && e.src.charCodeAt(g) === 40) {
    for (d = !1, g++; g < p && (n = e.src.charCodeAt(g), Le(n) || n === 10); g++) ;
    if (g >= p) return !1;
    if (c = g, r = e.md.helpers.parseLinkDestination(e.src, g, e.posMax), r.ok) {
      for (o = e.md.normalizeLink(r.str), e.md.validateLink(o) ? g = r.pos : o = "", c = g; g < p && (n = e.src.charCodeAt(g), Le(n) || n === 10); g++) ;
      if (r = e.md.helpers.parseLinkTitle(e.src, g, e.posMax), g < p && c !== g && r.ok) for (i = r.str, g = r.pos; g < p && (n = e.src.charCodeAt(g), Le(n) || n === 10); g++) ;
    }
    (g >= p || e.src.charCodeAt(g) !== 41) && (d = !0), g++;
  }
  if (d) {
    if (e.env.references === void 0) return !1;
    if (g < p && e.src.charCodeAt(g) === 91 ? (c = g + 1, g = e.md.helpers.parseLinkLabel(e, g), g >= 0 ? a = e.src.slice(c, g++) : g = m + 1) : g = m + 1, a || (a = e.src.slice(f, m)), a = Gn(a), s = e.env.references[a], !s) return e.pos = h, !1;
    o = s.href, i = s.title;
  }
  if (!t) {
    e.pos = f, e.posMax = m;
    let y = e.push("link_open", "a", 1), b = [["href", o]];
    if (y.attrs = b, i && b.push(["title", i]), a) {
      let z = /* @__PURE__ */ Object.create(null);
      z.label = a, y.meta = z;
    }
    e.linkLevel++, e.md.inline.tokenize(e), e.linkLevel--, e.push("link_close", "a", -1);
  }
  return e.pos = g, e.posMax = p, !0;
}
function Bh(e, t) {
  let n, a, r, s, o, i, c, d, h = "", p = e.pos, f = e.posMax;
  if (e.src.charCodeAt(e.pos) !== 33 || e.src.charCodeAt(e.pos + 1) !== 91) return !1;
  let m = e.pos + 2, g = e.md.helpers.parseLinkLabel(e, e.pos + 1, !1);
  if (g < 0) return !1;
  if (s = g + 1, s < f && e.src.charCodeAt(s) === 40) {
    for (s++; s < f && (n = e.src.charCodeAt(s), Le(n) || n === 10); s++) ;
    if (s >= f) return !1;
    for (d = s, i = e.md.helpers.parseLinkDestination(e.src, s, e.posMax), i.ok && (h = e.md.normalizeLink(i.str), e.md.validateLink(h) ? s = i.pos : h = ""), d = s; s < f && (n = e.src.charCodeAt(s), Le(n) || n === 10); s++) ;
    if (i = e.md.helpers.parseLinkTitle(e.src, s, e.posMax), s < f && d !== s && i.ok) for (c = i.str, s = i.pos; s < f && (n = e.src.charCodeAt(s), Le(n) || n === 10); s++) ;
    else c = "";
    if (s >= f || e.src.charCodeAt(s) !== 41) return e.pos = p, !1;
    s++;
  } else {
    if (e.env.references === void 0) return !1;
    if (s < f && e.src.charCodeAt(s) === 91 ? (d = s + 1, s = e.md.helpers.parseLinkLabel(e, s), s >= 0 ? r = e.src.slice(d, s++) : s = g + 1) : s = g + 1, r || (r = e.src.slice(m, g)), r = Gn(r), o = e.env.references[r], !o) return e.pos = p, !1;
    h = o.href, c = o.title;
  }
  if (!t) {
    a = e.src.slice(m, g);
    let y = [];
    e.md.inline.parse(a, e.md, e.env, y);
    let b = e.push("image", "img", 0), z = [["src", h], ["alt", ""]];
    if (b.attrs = z, b.children = y, b.content = a, c && z.push(["title", c]), r) {
      let q = /* @__PURE__ */ Object.create(null);
      q.label = r, b.meta = q;
    }
  }
  return e.pos = s, e.posMax = f, !0;
}
var Ph = /^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/, jh = /^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;
function Uh(e, t) {
  let n = e.pos;
  if (e.src.charCodeAt(n) !== 60) return !1;
  let a = e.pos, r = e.posMax;
  for (; ; ) {
    if (++n >= r) return !1;
    let o = e.src.charCodeAt(n);
    if (o === 60) return !1;
    if (o === 62) break;
  }
  let s = e.src.slice(a + 1, n);
  if (jh.test(s)) {
    let o = e.md.normalizeLink(s);
    if (!e.md.validateLink(o)) return !1;
    if (!t) {
      let i = e.push("link_open", "a", 1);
      i.attrs = [["href", o]], i.markup = "autolink", i.info = "auto";
      let c = e.push("text", "", 0);
      c.content = e.md.normalizeLinkText(s);
      let d = e.push("link_close", "a", -1);
      d.markup = "autolink", d.info = "auto";
    }
    return e.pos += s.length + 2, !0;
  }
  if (Ph.test(s)) {
    let o = e.md.normalizeLink(`mailto:${s}`);
    if (!e.md.validateLink(o)) return !1;
    if (!t) {
      let i = e.push("link_open", "a", 1);
      i.attrs = [["href", o]], i.markup = "autolink", i.info = "auto";
      let c = e.push("text", "", 0);
      c.content = e.md.normalizeLinkText(s);
      let d = e.push("link_close", "a", -1);
      d.markup = "autolink", d.info = "auto";
    }
    return e.pos += s.length + 2, !0;
  }
  return !1;
}
function Wh(e) {
  return /^<a[>\s]/i.test(e);
}
function Hh(e) {
  return /^<\/a\s*>/i.test(e);
}
function Ki(e) {
  let t = e | 32;
  return t >= 97 && t <= 122;
}
function Kh(e, t) {
  let n = e.src, a, r;
  if (n.startsWith("<!--", t)) {
    if (n.startsWith(">", t + 4)) return t + 5;
    if (n.startsWith("->", t + 4)) return t + 6;
    a = t + 4, r = "-->";
  } else if (n.startsWith("<![CDATA[", t)) a = t + 9, r = "]]>";
  else if (n.charCodeAt(t + 1) === 63) a = t + 2, r = "?>";
  else if (Ki(n.charCodeAt(t + 2))) a = t + 3, r = ">";
  else return -1;
  if (e.skipHtmlSpecial) return -1;
  let s = n.indexOf(r, a);
  return s < 0 ? (e.skipHtmlSpecial = !0, -1) : s + r.length;
}
function Jh(e, t) {
  if (!e.md.options.html) return !1;
  let n = e.posMax, a = e.pos;
  if (e.src.charCodeAt(a) !== 60 || a + 2 >= n) return !1;
  let r, s = e.src.charCodeAt(a + 1);
  if (s === 33 || s === 63) r = Kh(e, a);
  else if (s === 47 || Ki(s)) {
    let o = e.src.slice(a).match(Pi);
    r = o ? a + o[0].length : -1;
  } else return !1;
  if (r < 0) return !1;
  if (!t) {
    let o = e.push("html_inline", "", 0);
    o.content = e.src.slice(a, r), Wh(o.content) && e.linkLevel++, Hh(o.content) && e.linkLevel--;
  }
  return e.pos = r, !0;
}
var Zh = /^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i, Gh = /^&([a-z][a-z0-9]{1,31});/i;
function Yh(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 38 || n + 1 >= a) return !1;
  if (e.src.charCodeAt(n + 1) === 35) {
    let r = e.src.slice(n).match(Zh);
    if (r) {
      if (!t) {
        let s = r[1][0].toLowerCase() === "x" ? parseInt(r[1].slice(1), 16) : parseInt(r[1], 10), o = e.push("text_special", "", 0);
        o.content = Ja(s) ? qn(s) : qn(65533), o.markup = r[0], o.info = "entity";
      }
      return e.pos += r[0].length, !0;
    }
  } else {
    let r = e.src.slice(n).match(Gh);
    if (r) {
      let s = Ti(r[0]);
      if (s !== r[0]) {
        if (!t) {
          let o = e.push("text_special", "", 0);
          o.content = s, o.markup = r[0], o.info = "entity";
        }
        return e.pos += r[0].length, !0;
      }
    }
  }
  return !1;
}
function Qr(e) {
  let t = {}, n = e.length;
  if (!n) return;
  let a = 0, r = -2, s = [];
  for (let o = 0; o < n; o++) {
    let i = e[o];
    if (s.push(0), (e[a].marker !== i.marker || r !== i.token - 1) && (a = o), r = i.token, i.length = i.length || 0, !i.close) continue;
    t.hasOwnProperty(i.marker) || (t[i.marker] = [
      -1,
      -1,
      -1,
      -1,
      -1,
      -1
    ]);
    let c = t[i.marker][(i.open ? 3 : 0) + i.length % 3], d = a - s[a] - 1, h = d;
    for (; d > c; d -= s[d] + 1) {
      let p = e[d];
      if (p.marker === i.marker && p.open && p.end < 0) {
        let f = !1;
        if ((p.close || i.open) && (p.length + i.length) % 3 == 0 && (p.length % 3 != 0 || i.length % 3 != 0) && (f = !0), !f) {
          let m = d > 0 && !e[d - 1].open ? s[d - 1] + 1 : 0;
          s[o] = o - d + m, s[d] = m, i.open = !1, p.end = o, p.close = !1, h = -1, r = -2;
          break;
        }
      }
    }
    h !== -1 && (t[i.marker][(i.open ? 3 : 0) + (i.length || 0) % 3] = h);
  }
}
function Xh(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  Qr(e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let s = (a = t[r]) == null ? void 0 : a.delimiters;
    s && Qr(s);
  }
}
function Vh(e) {
  let t, n, a = 0, r = e.tokens, s = e.tokens.length;
  for (t = n = 0; t < s; t++) r[t].nesting < 0 && a--, r[t].level = a, r[t].nesting > 0 && a++, r[t].type === "text" && t + 1 < s && r[t + 1].type === "text" ? r[t + 1].content = r[t].content + r[t + 1].content : (t !== n && (r[n] = r[t]), n++);
  t !== n && (r.length = n);
}
var la = [
  ["text", Nh],
  ["linkify", Ah],
  ["newline", Sh],
  ["escape", Th],
  ["backticks", Mh],
  ["strikethrough", Wi.tokenize],
  ["emphasis", Hi.tokenize],
  ["link", $h],
  ["image", Bh],
  ["autolink", Uh],
  ["html_inline", Jh],
  ["entity", Yh]
], ca = [
  ["balance_pairs", Xh],
  ["strikethrough", Wi.postProcess],
  ["emphasis", Hi.postProcess],
  ["fragments_join", Vh]
], Ji = class {
  constructor() {
    Z(this, "ruler", new xn()), Z(this, "ruler2", new xn()), Z(this, "State", Ui);
    for (let e = 0; e < la.length; e++) this.ruler.push(la[e][0], la[e][1]);
    for (let e = 0; e < ca.length; e++) this.ruler2.push(ca[e][0], ca[e][1]);
  }
  skipToken(e) {
    let t = e.pos, n = this.ruler.getRules(""), a = n.length, r = e.md.options.maxNesting, s = e.cache;
    if (s[t] !== void 0) {
      e.pos = s[t];
      return;
    }
    let o = !1;
    if (e.level < r) {
      for (let i = 0; i < a; i++) if (e.level++, o = n[i](e, !0), e.level--, o) {
        if (t >= e.pos) throw Error("inline rule didn't increment state.pos");
        break;
      }
    } else e.pos = e.posMax;
    o || e.pos++, s[t] = e.pos;
  }
  tokenize(e) {
    let t = this.ruler.getRules(""), n = t.length, a = e.posMax, r = e.md.options.maxNesting;
    for (; e.pos < a; ) {
      let s = e.pos, o = !1;
      if (e.level < r) {
        for (let i = 0; i < n; i++) if (o = t[i](e, !1), o) {
          if (s >= e.pos) throw Error("inline rule didn't increment state.pos");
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
    let s = this.ruler2.getRules(""), o = s.length;
    for (let i = 0; i < o; i++) s[i](r);
  }
}, Qh = class {
  constructor(e = {}) {
    Z(this, "src_Any", Ci.source), Z(this, "src_Cc", Ni.source), Z(this, "src_Z", Ri.source), Z(this, "src_P", Ka.source), Z(this, "src_ZPCc", [
      this.src_Z,
      this.src_P,
      this.src_Cc
    ].join("|")), Z(this, "src_ZCc", [this.src_Z, this.src_Cc].join("|")), Z(this, "cache", {}), Z(this, "opts", {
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
    let a = this.escapeRE(e), r = this.escapeRE(t), s = `(?:(?!${this.src_ZCc}|${a}|${r}).)`, o = `${a}${s}{0,1000}${r}`;
    for (let i = 2; i <= n; i++) o = `${a}(?:${s}|${o}){0,1000}${r}`;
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
}, da = {
  validate: (e, t, n) => {
    let a = n.re.get_http_validator();
    a.lastIndex = t;
    let r = a.exec(e);
    return r ? r[0].length : 0;
  },
  normalize: (e, t) => t.normalize(e)
}, ep = {
  "http:": da,
  "https:": da,
  "ftp:": da,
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
}, tp = "a:cdefgilmnoqrstuwxz|b:abdefghijmnorstvwyz|c:acdfghiklmnoruvwxyz|d:ejkmoz|e:cegrstu|f:ijkmor|g:abdefghilmnpqrstuwy|h:kmnrtu|i:delmnoqrst|j:emop|k:eghimnprwyz|l:abcikrstuvy|m:acdeghklmnopqrstuvwxyz|n:acefgilopruz|o:m|p:aefghklmnrstwy|q:a|r:eosuw|s:abcdeghijklmnortuvxyz|t:cdfghjklmnortvwz|u:agksyz|v:aceginu|w:fs|y:et|z:amw", np = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф";
function ap() {
  let e = np.split("|");
  return tp.split("|").forEach((t) => {
    let n = t.indexOf(":"), a = t.slice(0, n);
    for (let r of t.slice(n + 1)) e.push(a + r);
  }), e;
}
var rp = {
  fuzzyLink: !1,
  fuzzyEmail: !0,
  fuzzyIP: !1,
  "---": !1,
  tlds: ap(),
  urlAuth: !1,
  maxLength: 1e4
}, es = class {
  constructor(e, t, n, a) {
    Z(this, "schema", void 0), Z(this, "index", void 0), Z(this, "lastIndex", void 0), Z(this, "raw", void 0), Z(this, "text", void 0), Z(this, "url", void 0);
    let r = e.slice(n, a);
    this.schema = t.toLowerCase(), this.index = n, this.lastIndex = a, this.raw = r, this.text = r, this.url = r;
  }
}, sp = class {
  constructor(e = {}) {
    Z(this, "__opts__", void 0), Z(this, "__schemas__", void 0), Z(this, "re", void 0);
    let { rebuilder: t, ...n } = e;
    this.__opts__ = {
      ...rp,
      ...n
    }, this.__schemas__ = { ...ep }, this.re = t || new Qh(), this.re.set({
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
        let s = e.slice(Math.max(0, t.index - 65), t.index);
        if (r.test(s)) return !0;
      }
    }
    return !1;
  }
  testSchemaAt(e, t, n) {
    return this.__schemas__[t.toLowerCase()] ? this.__schemas__[t.toLowerCase()].validate(e.slice(0, n + this.__opts__.maxLength), n, this) : 0;
  }
  match(e) {
    let t = [], n = this.re.get_schema_search(), a, r, s, o, i, c, d = !1, h = !1, p = !1, f = 0;
    if (!e.length) return null;
    for (n.lastIndex = 0, this.__opts__.fuzzyLink && this.__schemas__["http:"] && (a = this.re.get_fuzzy_link_search(), a.lastIndex = 0), this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && (r = this.re.get_fuzzy_mail_host_search(), r.lastIndex = 0, s = this.re.get_mail_name_validator()); ; ) {
      let m = Math.max(f - 1, 0);
      if (r && s && !p && (!i || i.index < f)) for (r.lastIndex < m && (r.lastIndex = m); ; ) {
        let q = r.exec(e);
        if (!q) {
          p = !0, i = void 0;
          break;
        }
        let C = s.exec(e.slice(Math.max(0, q.index - 65), q.index));
        if (C) {
          if (i = {
            schema: "mailto:",
            index: q.index - C[1].length,
            lastIndex: q.index + q[0].length
          }, i.index >= f) break;
          r.lastIndex < m && (r.lastIndex = m);
        }
      }
      if (a && !h && (!o || o.index < f)) for (a.lastIndex < m && (a.lastIndex = m); ; ) {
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
        a.lastIndex < m && (a.lastIndex = m);
      }
      let g = i;
      (!g || o && (o.index < g.index || o.index === g.index && o.lastIndex > g.lastIndex)) && (g = o);
      let y;
      if (!d) for (; ; ) {
        if (!c) {
          n.lastIndex < m && (n.lastIndex = m);
          let k = n.exec(e);
          if (!k) {
            d = !0;
            break;
          }
          c = {
            schema: k[2],
            index: k.index + k[1].length,
            lastIndex: k.index + k[0].length
          };
        }
        if (c.index < f) {
          c = void 0;
          continue;
        }
        if (g && c.index > g.index) break;
        let q = c;
        c = void 0;
        let C = this.testSchemaAt(e, q.schema, q.lastIndex);
        if (C) {
          y = {
            schema: q.schema,
            index: q.index,
            lastIndex: q.lastIndex + C
          };
          break;
        }
      }
      let b = y;
      if ((!b || i && (i.index < b.index || i.index === b.index && i.lastIndex > b.lastIndex)) && (b = i), (!b || o && (o.index < b.index || o.index === b.index && o.lastIndex > b.lastIndex)) && (b = o), !b) break;
      b === i ? i = void 0 : b === o && (o = void 0);
      let z = new es(e, b.schema, b.index, b.lastIndex);
      z.schema ? this.__schemas__[z.schema].normalize(z, this) : this.normalize(z), t.push(z), f = b.lastIndex;
    }
    return t.length ? t : null;
  }
  matchAtStart(e) {
    if (!e.length) return null;
    let t = this.re.get_schema_at_start().exec(e);
    if (!t) return null;
    let n = this.testSchemaAt(e, t[2], t[0].length);
    if (!n) return null;
    let a = new es(e, t[2], t.index + t[1].length, t.index + t[0].length + n);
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
}, rn = 2147483647, xt = 36, Zi = 1, jn = 26, ip = 38, op = 700, Gi = 72, Yi = 128, Xi = "-", lp = /^xn--/, cp = /[^\0-\x7F]/, dp = /[\x2E\u3002\uFF0E\uFF61]/g, up = {
  overflow: "Overflow: input needs wider integers to process",
  "not-basic": "Illegal input >= 0x80 (not a basic code point)",
  "invalid-input": "Invalid input"
}, hp = 35, bt = Math.floor, ua = String.fromCharCode;
function At(e) {
  throw RangeError(up[e]);
}
function pp(e, t) {
  let n = [], a = e.length;
  for (; a--; ) n[a] = t(e[a]);
  return n;
}
function ts(e, t) {
  let n = e.split("@"), a = "";
  n.length > 1 && (a = n[0] + "@", e = n[1]), e = e.replace(dp, ".");
  let r = pp(e.split("."), t).join(".");
  return a + r;
}
function Vi(e) {
  let t = [], n = 0, a = e.length;
  for (; n < a; ) {
    let r = e.charCodeAt(n++);
    if (r >= 55296 && r <= 56319 && n < a) {
      let s = e.charCodeAt(n++);
      (s & 64512) == 56320 ? t.push(((r & 1023) << 10) + (s & 1023) + 65536) : (t.push(r), n--);
    } else t.push(r);
  }
  return t;
}
var fp = (e) => String.fromCodePoint(...e), gp = function(e) {
  return e >= 48 && e < 58 ? 26 + (e - 48) : e >= 65 && e < 91 ? e - 65 : e >= 97 && e < 123 ? e - 97 : xt;
}, ns = function(e, t) {
  return e + 22 + 75 * (e < 26) - ((t != 0) << 5);
}, Qi = function(e, t, n) {
  let a = 0;
  for (e = n ? bt(e / op) : e >> 1, e += bt(e / t); e > 455; a += xt) e = bt(e / hp);
  return bt(a + 36 * e / (e + ip));
}, as = function(e) {
  let t = [], n = e.length, a = 0, r = Yi, s = Gi, o = e.lastIndexOf(Xi);
  o < 0 && (o = 0);
  for (let i = 0; i < o; ++i) e.charCodeAt(i) >= 128 && At("not-basic"), t.push(e.charCodeAt(i));
  for (let i = o > 0 ? o + 1 : 0; i < n; ) {
    let c = a;
    for (let h = 1, p = xt; ; p += xt) {
      i >= n && At("invalid-input");
      let f = gp(e.charCodeAt(i++));
      f >= xt && At("invalid-input"), f > bt((rn - a) / h) && At("overflow"), a += f * h;
      let m = p <= s ? Zi : p >= s + jn ? jn : p - s;
      if (f < m) break;
      let g = xt - m;
      h > bt(rn / g) && At("overflow"), h *= g;
    }
    let d = t.length + 1;
    s = Qi(a - c, d, c == 0), bt(a / d) > rn - r && At("overflow"), r += bt(a / d), a %= d, t.splice(a++, 0, r);
  }
  return String.fromCodePoint(...t);
}, rs = function(e) {
  let t = [];
  e = Vi(e);
  let n = e.length, a = Yi, r = 0, s = Gi;
  for (let c of e) c < 128 && t.push(ua(c));
  let o = t.length, i = o;
  for (o && t.push(Xi); i < n; ) {
    let c = rn;
    for (let h of e) h >= a && h < c && (c = h);
    let d = i + 1;
    c - a > bt((rn - r) / d) && At("overflow"), r += (c - a) * d, a = c;
    for (let h of e) if (h < a && ++r > rn && At("overflow"), h === a) {
      let p = r;
      for (let f = xt; ; f += xt) {
        let m = f <= s ? Zi : f >= s + jn ? jn : f - s;
        if (p < m) break;
        let g = p - m, y = xt - m;
        t.push(ua(ns(m + g % y, 0))), p = bt(g / y);
      }
      t.push(ua(ns(p, 0))), s = Qi(r, d, i === o), r = 0, ++i;
    }
    ++r, ++a;
  }
  return t.join("");
}, ss = {
  version: "2.3.1",
  ucs2: {
    decode: Vi,
    encode: fp
  },
  decode: as,
  encode: rs,
  toASCII: function(e) {
    return ts(e, function(t) {
      return cp.test(t) ? "xn--" + rs(t) : t;
    });
  },
  toUnicode: function(e) {
    return ts(e, function(t) {
      return lp.test(t) ? as(t.slice(4).toLowerCase()) : t;
    });
  }
}, mp = {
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
}, bp = /^(vbscript|javascript|file|data):/, vp = /^data:image\/(gif|png|jpeg|webp);/, is = [
  "http:",
  "https:",
  "mailto:"
], mt = class {
  validateLink(e) {
    let t = e.trim().toLowerCase();
    return !bp.test(t) || vp.test(t);
  }
  normalizeLink(e) {
    let t = Na(e, !0);
    if (t.hostname && (!t.protocol || is.indexOf(t.protocol) >= 0)) try {
      t.hostname = ss.toASCII(t.hostname);
    } catch {
    }
    return t.auth && (t.auth = wt(t.auth)), t.hostname && (t.hostname = wt(t.hostname)), t.pathname && (t.pathname = wt(t.pathname)), t.search && (t.search = wt(t.search)), t.hash && (t.hash = wt(t.hash)), Ca(t);
  }
  normalizeLinkText(e) {
    let t = Na(e, !0);
    if (t.hostname && (!t.protocol || is.indexOf(t.protocol) >= 0)) try {
      t.hostname = ss.toUnicode(t.hostname);
    } catch {
    }
    return sn(Ca(t), sn.defaultChars + "%");
  }
  constructor(...e) {
    Z(this, "inline", new Ji()), Z(this, "block", new ji()), Z(this, "core", new $i()), Z(this, "renderer", new Fi()), Z(this, "linkify", new sp()), Z(this, "utils", wu), Z(this, "helpers", Object.assign({}, $u));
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
      if (t = mp[r], !t) throw Error(`Wrong 'markdown-it' preset "${r}", check name`);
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
      ].forEach((s) => {
        var o;
        let i = (o = n[s]) == null ? void 0 : o.rules;
        i && this[s].ruler.enableOnly(i);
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
Z(mt, "Token", Ht), Z(mt, "Ruler", xn), Z(mt, "Renderer", Fi), Z(mt, "ParserCore", $i), Z(mt, "StateCore", Oi), Z(mt, "ParserBlock", ji), Z(mt, "StateBlock", Bi), Z(mt, "ParserInline", Ji), Z(mt, "StateInline", Ui);
var zp = Di(mt);
function qp(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function eo(e) {
  return e instanceof Map ? e.clear = e.delete = e.set = function() {
    throw new Error("map is read-only");
  } : e instanceof Set && (e.add = e.clear = e.delete = function() {
    throw new Error("set is read-only");
  }), Object.freeze(e), Object.getOwnPropertyNames(e).forEach((t) => {
    const n = e[t], a = typeof n;
    (a === "object" || a === "function") && !Object.isFrozen(n) && eo(n);
  }), e;
}
class os {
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
function to(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
function Mt(e, ...t) {
  const n = /* @__PURE__ */ Object.create(null);
  for (const a in e)
    n[a] = e[a];
  return t.forEach(function(a) {
    for (const r in a)
      n[r] = a[r];
  }), /** @type {T} */
  n;
}
const kp = "</span>", ls = (e) => !!e.scope, yp = (e, { prefix: t }) => {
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
class wp {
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
    this.buffer += to(t);
  }
  /**
   * Adds a node open to the output stream (if needed)
   *
   * @param {Node} node */
  openNode(t) {
    if (!ls(t)) return;
    const n = yp(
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
    ls(t) && (this.buffer += kp);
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
const cs = (e = {}) => {
  const t = { children: [] };
  return Object.assign(t, e), t;
};
class Ga {
  constructor() {
    this.rootNode = cs(), this.stack = [this.rootNode];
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
    const n = cs({ scope: t });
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
      Ga._collapse(n);
    }));
  }
}
class xp extends Ga {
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
    return new wp(this, this.options).value();
  }
  finalize() {
    return this.closeAllNodes(), !0;
  }
}
function _n(e) {
  return e ? typeof e == "string" ? e : e.source : null;
}
function no(e) {
  return Zt("(?=", e, ")");
}
function _p(e) {
  return Zt("(?:", e, ")*");
}
function Cp(e) {
  return Zt("(?:", e, ")?");
}
function Zt(...e) {
  return e.map((n) => _n(n)).join("");
}
function Np(e) {
  const t = e[e.length - 1];
  return typeof t == "object" && t.constructor === Object ? (e.splice(e.length - 1, 1), t) : {};
}
function Ya(...e) {
  return "(" + (Np(e).capture ? "" : "?:") + e.map((a) => _n(a)).join("|") + ")";
}
function ao(e) {
  return new RegExp(e.toString() + "|").exec("").length - 1;
}
function Ep(e, t) {
  const n = e && e.exec(t);
  return n && n.index === 0;
}
const Rp = /\[(?:[^\\\]]|\\.)*\]|\(\??|\\([1-9][0-9]*)|\\./;
function Xa(e, { joinWith: t }) {
  let n = 0;
  return e.map((a) => {
    n += 1;
    const r = n;
    let s = _n(a), o = "";
    for (; s.length > 0; ) {
      const i = Rp.exec(s);
      if (!i) {
        o += s;
        break;
      }
      o += s.substring(0, i.index), s = s.substring(i.index + i[0].length), i[0][0] === "\\" && i[1] ? o += "\\" + String(Number(i[1]) + r) : (o += i[0], i[0] === "(" && n++);
    }
    return o;
  }).map((a) => `(${a})`).join(t);
}
const Ap = /\b\B/, ro = "[a-zA-Z]\\w*", Va = "[a-zA-Z_]\\w*", so = "\\b\\d+(\\.\\d+)?", io = "(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)", oo = "\\b(0b[01]+)", Sp = "!|!=|!==|%|%=|&|&&|&=|\\*|\\*=|\\+|\\+=|,|-|-=|/=|/|:|;|<<|<<=|<=|<|===|==|=|>>>=|>>=|>=|>>>|>>|>|\\?|\\[|\\{|\\(|\\^|\\^=|\\||\\|=|\\|\\||~", Tp = (e = {}) => {
  const t = /^#![ ]*\//;
  return e.binary && (e.begin = Zt(
    t,
    /.*\b/,
    e.binary,
    /\b.*/
  )), Mt({
    scope: "meta",
    begin: t,
    end: /$/,
    relevance: 0,
    /** @type {ModeCallback} */
    "on:begin": (n, a) => {
      n.index !== 0 && a.ignoreMatch();
    }
  }, e);
}, Cn = {
  begin: "\\\\[\\s\\S]",
  relevance: 0
}, Dp = {
  scope: "string",
  begin: "'",
  end: "'",
  illegal: "\\n",
  contains: [Cn]
}, Mp = {
  scope: "string",
  begin: '"',
  end: '"',
  illegal: "\\n",
  contains: [Cn]
}, Ip = {
  begin: /\b(a|an|the|are|I'm|isn't|don't|doesn't|won't|but|just|should|pretty|simply|enough|gonna|going|wtf|so|such|will|you|your|they|like|more)\b/
}, Xn = function(e, t, n = {}) {
  const a = Mt(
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
  const r = Ya(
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
      begin: Zt(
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
}, Fp = Xn("//", "$"), Op = Xn("/\\*", "\\*/"), Lp = Xn("#", "$"), $p = {
  scope: "number",
  begin: so,
  relevance: 0
}, Bp = {
  scope: "number",
  begin: io,
  relevance: 0
}, Pp = {
  scope: "number",
  begin: oo,
  relevance: 0
}, jp = {
  scope: "regexp",
  begin: /\/(?=[^/\n]*\/)/,
  end: /\/[gimuy]*/,
  contains: [
    Cn,
    {
      begin: /\[/,
      end: /\]/,
      relevance: 0,
      contains: [Cn]
    }
  ]
}, Up = {
  scope: "title",
  begin: ro,
  relevance: 0
}, Wp = {
  scope: "title",
  begin: Va,
  relevance: 0
}, Hp = {
  // excludes method names from keyword processing
  begin: "\\.\\s*" + Va,
  relevance: 0
}, Kp = function(e) {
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
var Mn = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  APOS_STRING_MODE: Dp,
  BACKSLASH_ESCAPE: Cn,
  BINARY_NUMBER_MODE: Pp,
  BINARY_NUMBER_RE: oo,
  COMMENT: Xn,
  C_BLOCK_COMMENT_MODE: Op,
  C_LINE_COMMENT_MODE: Fp,
  C_NUMBER_MODE: Bp,
  C_NUMBER_RE: io,
  END_SAME_AS_BEGIN: Kp,
  HASH_COMMENT_MODE: Lp,
  IDENT_RE: ro,
  MATCH_NOTHING_RE: Ap,
  METHOD_GUARD: Hp,
  NUMBER_MODE: $p,
  NUMBER_RE: so,
  PHRASAL_WORDS_MODE: Ip,
  QUOTE_STRING_MODE: Mp,
  REGEXP_MODE: jp,
  RE_STARTERS_RE: Sp,
  SHEBANG: Tp,
  TITLE_MODE: Up,
  UNDERSCORE_IDENT_RE: Va,
  UNDERSCORE_TITLE_MODE: Wp
});
function Jp(e, t) {
  e.input[e.index - 1] === "." && t.ignoreMatch();
}
function Zp(e, t) {
  e.className !== void 0 && (e.scope = e.className, delete e.className);
}
function Gp(e, t) {
  t && e.beginKeywords && (e.begin = "\\b(" + e.beginKeywords.split(" ").join("|") + ")(?!\\.)(?=\\b|\\s)", e.__beforeBegin = Jp, e.keywords = e.keywords || e.beginKeywords, delete e.beginKeywords, e.relevance === void 0 && (e.relevance = 0));
}
function Yp(e, t) {
  Array.isArray(e.illegal) && (e.illegal = Ya(...e.illegal));
}
function Xp(e, t) {
  if (e.match) {
    if (e.begin || e.end) throw new Error("begin & end are not supported with match");
    e.begin = e.match, delete e.match;
  }
}
function Vp(e, t) {
  e.relevance === void 0 && (e.relevance = 1);
}
const Qp = (e, t) => {
  if (!e.beforeMatch) return;
  if (e.starts) throw new Error("beforeMatch cannot be used with starts");
  const n = Object.assign({}, e);
  Object.keys(e).forEach((a) => {
    delete e[a];
  }), e.keywords = n.keywords, e.begin = Zt(n.beforeMatch, no(n.begin)), e.starts = {
    relevance: 0,
    contains: [
      Object.assign(n, { endsParent: !0 })
    ]
  }, e.relevance = 0, delete n.beforeMatch;
}, ef = [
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
], tf = "keyword";
function lo(e, t, n = tf) {
  const a = /* @__PURE__ */ Object.create(null);
  return typeof e == "string" ? r(n, e.split(" ")) : Array.isArray(e) ? r(n, e) : Object.keys(e).forEach(function(s) {
    Object.assign(
      a,
      lo(e[s], t, s)
    );
  }), a;
  function r(s, o) {
    t && (o = o.map((i) => i.toLowerCase())), o.forEach(function(i) {
      const c = i.split("|");
      a[c[0]] = [s, nf(c[0], c[1])];
    });
  }
}
function nf(e, t) {
  return t ? Number(t) : af(e) ? 0 : 1;
}
function af(e) {
  return ef.includes(e.toLowerCase());
}
const ds = {}, Kt = (e) => {
  console.error(e);
}, us = (e, ...t) => {
  console.log(`WARN: ${e}`, ...t);
}, Qt = (e, t) => {
  ds[`${e}/${t}`] || (console.log(`Deprecated as of ${e}. ${t}`), ds[`${e}/${t}`] = !0);
}, Un = new Error();
function co(e, t, { key: n }) {
  let a = 0;
  const r = e[n], s = {}, o = {};
  for (let i = 1; i <= t.length; i++)
    o[i + a] = r[i], s[i + a] = !0, a += ao(t[i - 1]);
  e[n] = o, e[n]._emit = s, e[n]._multi = !0;
}
function rf(e) {
  if (Array.isArray(e.begin)) {
    if (e.skip || e.excludeBegin || e.returnBegin)
      throw Kt("skip, excludeBegin, returnBegin not compatible with beginScope: {}"), Un;
    if (typeof e.beginScope != "object" || e.beginScope === null)
      throw Kt("beginScope must be object"), Un;
    co(e, e.begin, { key: "beginScope" }), e.begin = Xa(e.begin, { joinWith: "" });
  }
}
function sf(e) {
  if (Array.isArray(e.end)) {
    if (e.skip || e.excludeEnd || e.returnEnd)
      throw Kt("skip, excludeEnd, returnEnd not compatible with endScope: {}"), Un;
    if (typeof e.endScope != "object" || e.endScope === null)
      throw Kt("endScope must be object"), Un;
    co(e, e.end, { key: "endScope" }), e.end = Xa(e.end, { joinWith: "" });
  }
}
function of(e) {
  e.scope && typeof e.scope == "object" && e.scope !== null && (e.beginScope = e.scope, delete e.scope);
}
function lf(e) {
  of(e), typeof e.beginScope == "string" && (e.beginScope = { _wrap: e.beginScope }), typeof e.endScope == "string" && (e.endScope = { _wrap: e.endScope }), rf(e), sf(e);
}
function cf(e) {
  function t(o, i) {
    return new RegExp(
      _n(o),
      "m" + (e.case_insensitive ? "i" : "") + (e.unicodeRegex ? "u" : "") + (i ? "g" : "")
    );
  }
  class n {
    constructor() {
      this.matchIndexes = {}, this.regexes = [], this.matchAt = 1, this.position = 0;
    }
    // @ts-ignore
    addRule(i, c) {
      c.position = this.position++, this.matchIndexes[this.matchAt] = c, this.regexes.push([c, i]), this.matchAt += ao(i) + 1;
    }
    compile() {
      this.regexes.length === 0 && (this.exec = () => null);
      const i = this.regexes.map((c) => c[1]);
      this.matcherRe = t(Xa(i, { joinWith: "|" }), !0), this.lastIndex = 0;
    }
    /** @param {string} s */
    exec(i) {
      this.matcherRe.lastIndex = this.lastIndex;
      const c = this.matcherRe.exec(i);
      if (!c)
        return null;
      const d = c.findIndex((p, f) => f > 0 && p !== void 0), h = this.matchIndexes[d];
      return c.splice(0, d), Object.assign(c, h);
    }
  }
  class a {
    constructor() {
      this.rules = [], this.multiRegexes = [], this.count = 0, this.lastIndex = 0, this.regexIndex = 0;
    }
    // @ts-ignore
    getMatcher(i) {
      if (this.multiRegexes[i]) return this.multiRegexes[i];
      const c = new n();
      return this.rules.slice(i).forEach(([d, h]) => c.addRule(d, h)), c.compile(), this.multiRegexes[i] = c, c;
    }
    resumingScanAtSamePosition() {
      return this.regexIndex !== 0;
    }
    considerAll() {
      this.regexIndex = 0;
    }
    // @ts-ignore
    addRule(i, c) {
      this.rules.push([i, c]), c.type === "begin" && this.count++;
    }
    /** @param {string} s */
    exec(i) {
      const c = this.getMatcher(this.regexIndex);
      c.lastIndex = this.lastIndex;
      let d = c.exec(i);
      if (this.resumingScanAtSamePosition() && !(d && d.index === this.lastIndex)) {
        const h = this.getMatcher(0);
        h.lastIndex = this.lastIndex + 1, d = h.exec(i);
      }
      return d && (this.regexIndex += d.position + 1, this.regexIndex === this.count && this.considerAll()), d;
    }
  }
  function r(o) {
    const i = new a();
    return o.contains.forEach((c) => i.addRule(c.begin, { rule: c, type: "begin" })), o.terminatorEnd && i.addRule(o.terminatorEnd, { type: "end" }), o.illegal && i.addRule(o.illegal, { type: "illegal" }), i;
  }
  function s(o, i) {
    const c = (
      /** @type CompiledMode */
      o
    );
    if (o.isCompiled) return c;
    [
      Zp,
      // do this early so compiler extensions generally don't have to worry about
      // the distinction between match/begin
      Xp,
      lf,
      Qp
    ].forEach((h) => h(o, i)), e.compilerExtensions.forEach((h) => h(o, i)), o.__beforeBegin = null, [
      Gp,
      // do this later so compiler extensions that come earlier have access to the
      // raw array if they wanted to perhaps manipulate it, etc.
      Yp,
      // default to 1 relevance if not specified
      Vp
    ].forEach((h) => h(o, i)), o.isCompiled = !0;
    let d = null;
    return typeof o.keywords == "object" && o.keywords.$pattern && (o.keywords = Object.assign({}, o.keywords), d = o.keywords.$pattern, delete o.keywords.$pattern), d = d || /\w+/, o.keywords && (o.keywords = lo(o.keywords, e.case_insensitive)), c.keywordPatternRe = t(d, !0), i && (o.begin || (o.begin = /\B|\b/), c.beginRe = t(c.begin), !o.end && !o.endsWithParent && (o.end = /\B|\b/), o.end && (c.endRe = t(c.end)), c.terminatorEnd = _n(c.end) || "", o.endsWithParent && i.terminatorEnd && (c.terminatorEnd += (o.end ? "|" : "") + i.terminatorEnd)), o.illegal && (c.illegalRe = t(
      /** @type {RegExp | string} */
      o.illegal
    )), o.contains || (o.contains = []), o.contains = [].concat(...o.contains.map(function(h) {
      return df(h === "self" ? o : h);
    })), o.contains.forEach(function(h) {
      s(
        /** @type Mode */
        h,
        c
      );
    }), o.starts && s(o.starts, i), c.matcher = r(c), c;
  }
  if (e.compilerExtensions || (e.compilerExtensions = []), e.contains && e.contains.includes("self"))
    throw new Error("ERR: contains `self` is not supported at the top-level of a language.  See documentation.");
  return e.classNameAliases = Mt(e.classNameAliases || {}), s(
    /** @type Mode */
    e
  );
}
function uo(e) {
  return e ? e.endsWithParent || uo(e.starts) : !1;
}
function df(e) {
  return e.variants && !e.cachedVariants && (e.cachedVariants = e.variants.map(function(t) {
    return Mt(e, { variants: null }, t);
  })), e.cachedVariants ? e.cachedVariants : uo(e) ? Mt(e, { starts: e.starts ? Mt(e.starts) : null }) : Object.isFrozen(e) ? Mt(e) : e;
}
var uf = "11.11.1";
class hf extends Error {
  constructor(t, n) {
    super(t), this.name = "HTMLInjectionError", this.html = n;
  }
}
const ha = to, hs = Mt, ps = Symbol("nomatch"), pf = 7, ho = function(e) {
  const t = /* @__PURE__ */ Object.create(null), n = /* @__PURE__ */ Object.create(null), a = [];
  let r = !0;
  const s = "Could not find the language '{}', did you forget to load/include a language module?", o = { disableAutodetect: !0, name: "Plain text", contains: [] };
  let i = {
    ignoreUnescapedHTML: !1,
    throwUnescapedHTML: !1,
    noHighlightRe: /^(no-?highlight)$/i,
    languageDetectRe: /\blang(?:uage)?-([\w-]+)\b/i,
    classPrefix: "hljs-",
    cssSelector: "pre code",
    languages: null,
    // beta configuration options, subject to change, welcome to discuss
    // https://github.com/highlightjs/highlight.js/issues/1086
    __emitter: xp
  };
  function c(x) {
    return i.noHighlightRe.test(x);
  }
  function d(x) {
    let I = x.className + " ";
    I += x.parentNode ? x.parentNode.className : "";
    const A = i.languageDetectRe.exec(I);
    if (A) {
      const $ = D(A[1]);
      return $ || (us(s.replace("{}", A[1])), us("Falling back to no-highlight mode for this block.", x)), $ ? A[1] : "no-highlight";
    }
    return I.split(/\s+/).find(($) => c($) || D($));
  }
  function h(x, I, A) {
    let $ = "", J = "";
    typeof I == "object" ? ($ = x, A = I.ignoreIllegals, J = I.language) : (Qt("10.7.0", "highlight(lang, code, ...args) has been deprecated."), Qt("10.7.0", `Please use highlight(code, options) instead.
https://github.com/highlightjs/highlight.js/issues/2277`), J = x, $ = I), A === void 0 && (A = !0);
    const W = {
      code: $,
      language: J
    };
    T("before:highlight", W);
    const G = W.result ? W.result : p(W.language, W.code, A);
    return G.code = W.code, T("after:highlight", G), G;
  }
  function p(x, I, A, $) {
    const J = /* @__PURE__ */ Object.create(null);
    function W(K, Q) {
      return K.keywords[Q];
    }
    function G() {
      if (!ae.keywords) {
        we.addText(ve);
        return;
      }
      let K = 0;
      ae.keywordPatternRe.lastIndex = 0;
      let Q = ae.keywordPatternRe.exec(ve), te = "";
      for (; Q; ) {
        te += ve.substring(K, Q.index);
        const X = ie.case_insensitive ? Q[0].toLowerCase() : Q[0], fe = W(ae, X);
        if (fe) {
          const [Ne, L] = fe;
          if (we.addText(te), te = "", J[X] = (J[X] || 0) + 1, J[X] <= pf && (Ve += L), Ne.startsWith("_"))
            te += Q[0];
          else {
            const se = ie.classNameAliases[Ne] || Ne;
            ze(Q[0], se);
          }
        } else
          te += Q[0];
        K = ae.keywordPatternRe.lastIndex, Q = ae.keywordPatternRe.exec(ve);
      }
      te += ve.substring(K), we.addText(te);
    }
    function he() {
      if (ve === "") return;
      let K = null;
      if (typeof ae.subLanguage == "string") {
        if (!t[ae.subLanguage]) {
          we.addText(ve);
          return;
        }
        K = p(ae.subLanguage, ve, !0, Ke[ae.subLanguage]), Ke[ae.subLanguage] = /** @type {CompiledMode} */
        K._top;
      } else
        K = m(ve, ae.subLanguage.length ? ae.subLanguage : null);
      ae.relevance > 0 && (Ve += K.relevance), we.__addSublanguage(K._emitter, K.language);
    }
    function be() {
      ae.subLanguage != null ? he() : G(), ve = "";
    }
    function ze(K, Q) {
      K !== "" && (we.startScope(Q), we.addText(K), we.endScope());
    }
    function _e(K, Q) {
      let te = 1;
      const X = Q.length - 1;
      for (; te <= X; ) {
        if (!K._emit[te]) {
          te++;
          continue;
        }
        const fe = ie.classNameAliases[K[te]] || K[te], Ne = Q[te];
        fe ? ze(Ne, fe) : (ve = Ne, G(), ve = ""), te++;
      }
    }
    function $e(K, Q) {
      return K.scope && typeof K.scope == "string" && we.openNode(ie.classNameAliases[K.scope] || K.scope), K.beginScope && (K.beginScope._wrap ? (ze(ve, ie.classNameAliases[K.beginScope._wrap] || K.beginScope._wrap), ve = "") : K.beginScope._multi && (_e(K.beginScope, Q), ve = "")), ae = Object.create(K, { parent: { value: ae } }), ae;
    }
    function De(K, Q, te) {
      let X = Ep(K.endRe, te);
      if (X) {
        if (K["on:end"]) {
          const fe = new os(K);
          K["on:end"](Q, fe), fe.isMatchIgnored && (X = !1);
        }
        if (X) {
          for (; K.endsParent && K.parent; )
            K = K.parent;
          return K;
        }
      }
      if (K.endsWithParent)
        return De(K.parent, Q, te);
    }
    function Je(K) {
      return ae.matcher.regexIndex === 0 ? (ve += K[0], 1) : (Ze = !0, 0);
    }
    function Be(K) {
      const Q = K[0], te = K.rule, X = new os(te), fe = [te.__beforeBegin, te["on:begin"]];
      for (const Ne of fe)
        if (Ne && (Ne(K, X), X.isMatchIgnored))
          return Je(Q);
      return te.skip ? ve += Q : (te.excludeBegin && (ve += Q), be(), !te.returnBegin && !te.excludeBegin && (ve = Q)), $e(te, K), te.returnBegin ? 0 : Q.length;
    }
    function Pe(K) {
      const Q = K[0], te = I.substring(K.index), X = De(ae, K, te);
      if (!X)
        return ps;
      const fe = ae;
      ae.endScope && ae.endScope._wrap ? (be(), ze(Q, ae.endScope._wrap)) : ae.endScope && ae.endScope._multi ? (be(), _e(ae.endScope, K)) : fe.skip ? ve += Q : (fe.returnEnd || fe.excludeEnd || (ve += Q), be(), fe.excludeEnd && (ve = Q));
      do
        ae.scope && we.closeNode(), !ae.skip && !ae.subLanguage && (Ve += ae.relevance), ae = ae.parent;
      while (ae !== X.parent);
      return X.starts && $e(X.starts, K), fe.returnEnd ? 0 : Q.length;
    }
    function ye() {
      const K = [];
      for (let Q = ae; Q !== ie; Q = Q.parent)
        Q.scope && K.unshift(Q.scope);
      K.forEach((Q) => we.openNode(Q));
    }
    let F = {};
    function ee(K, Q) {
      const te = Q && Q[0];
      if (ve += K, te == null)
        return be(), 0;
      if (F.type === "begin" && Q.type === "end" && F.index === Q.index && te === "") {
        if (ve += I.slice(Q.index, Q.index + 1), !r) {
          const X = new Error(`0 width match regex (${x})`);
          throw X.languageName = x, X.badRule = F.rule, X;
        }
        return 1;
      }
      if (F = Q, Q.type === "begin")
        return Be(Q);
      if (Q.type === "illegal" && !A) {
        const X = new Error('Illegal lexeme "' + te + '" for mode "' + (ae.scope || "<unnamed>") + '"');
        throw X.mode = ae, X;
      } else if (Q.type === "end") {
        const X = Pe(Q);
        if (X !== ps)
          return X;
      }
      if (Q.type === "illegal" && te === "")
        return ve += `
`, 1;
      if (He > 1e5 && He > Q.index * 3)
        throw new Error("potential infinite loop, way more iterations than matches");
      return ve += te, te.length;
    }
    const ie = D(x);
    if (!ie)
      throw Kt(s.replace("{}", x)), new Error('Unknown language: "' + x + '"');
    const pe = cf(ie);
    let je = "", ae = $ || pe;
    const Ke = {}, we = new i.__emitter(i);
    ye();
    let ve = "", Ve = 0, Me = 0, He = 0, Ze = !1;
    try {
      if (ie.__emitTokens)
        ie.__emitTokens(I, we);
      else {
        for (ae.matcher.considerAll(); ; ) {
          He++, Ze ? Ze = !1 : ae.matcher.considerAll(), ae.matcher.lastIndex = Me;
          const K = ae.matcher.exec(I);
          if (!K) break;
          const Q = I.substring(Me, K.index), te = ee(Q, K);
          Me = K.index + te;
        }
        ee(I.substring(Me));
      }
      return we.finalize(), je = we.toHTML(), {
        language: x,
        value: je,
        relevance: Ve,
        illegal: !1,
        _emitter: we,
        _top: ae
      };
    } catch (K) {
      if (K.message && K.message.includes("Illegal"))
        return {
          language: x,
          value: ha(I),
          illegal: !0,
          relevance: 0,
          _illegalBy: {
            message: K.message,
            index: Me,
            context: I.slice(Me - 100, Me + 100),
            mode: K.mode,
            resultSoFar: je
          },
          _emitter: we
        };
      if (r)
        return {
          language: x,
          value: ha(I),
          illegal: !1,
          relevance: 0,
          errorRaised: K,
          _emitter: we,
          _top: ae
        };
      throw K;
    }
  }
  function f(x) {
    const I = {
      value: ha(x),
      illegal: !1,
      relevance: 0,
      _top: o,
      _emitter: new i.__emitter(i)
    };
    return I._emitter.addText(x), I;
  }
  function m(x, I) {
    I = I || i.languages || Object.keys(t);
    const A = f(x), $ = I.filter(D).filter(w).map(
      (be) => p(be, x, !1)
    );
    $.unshift(A);
    const J = $.sort((be, ze) => {
      if (be.relevance !== ze.relevance) return ze.relevance - be.relevance;
      if (be.language && ze.language) {
        if (D(be.language).supersetOf === ze.language)
          return 1;
        if (D(ze.language).supersetOf === be.language)
          return -1;
      }
      return 0;
    }), [W, G] = J, he = W;
    return he.secondBest = G, he;
  }
  function g(x, I, A) {
    const $ = I && n[I] || A;
    x.classList.add("hljs"), x.classList.add(`language-${$}`);
  }
  function y(x) {
    let I = null;
    const A = d(x);
    if (c(A)) return;
    if (T(
      "before:highlightElement",
      { el: x, language: A }
    ), x.dataset.highlighted) {
      console.log("Element previously highlighted. To highlight again, first unset `dataset.highlighted`.", x);
      return;
    }
    if (x.children.length > 0 && (i.ignoreUnescapedHTML || (console.warn("One of your code blocks includes unescaped HTML. This is a potentially serious security risk."), console.warn("https://github.com/highlightjs/highlight.js/wiki/security"), console.warn("The element with unescaped HTML:"), console.warn(x)), i.throwUnescapedHTML))
      throw new hf(
        "One of your code blocks includes unescaped HTML.",
        x.innerHTML
      );
    I = x;
    const $ = I.textContent, J = A ? h($, { language: A, ignoreIllegals: !0 }) : m($);
    x.innerHTML = J.value, x.dataset.highlighted = "yes", g(x, A, J.language), x.result = {
      language: J.language,
      // TODO: remove with version 11.0
      re: J.relevance,
      relevance: J.relevance
    }, J.secondBest && (x.secondBest = {
      language: J.secondBest.language,
      relevance: J.secondBest.relevance
    }), T("after:highlightElement", { el: x, result: J, text: $ });
  }
  function b(x) {
    i = hs(i, x);
  }
  const z = () => {
    k(), Qt("10.6.0", "initHighlighting() deprecated.  Use highlightAll() now.");
  };
  function q() {
    k(), Qt("10.6.0", "initHighlightingOnLoad() deprecated.  Use highlightAll() now.");
  }
  let C = !1;
  function k() {
    function x() {
      k();
    }
    if (document.readyState === "loading") {
      C || window.addEventListener("DOMContentLoaded", x, !1), C = !0;
      return;
    }
    document.querySelectorAll(i.cssSelector).forEach(y);
  }
  function N(x, I) {
    let A = null;
    try {
      A = I(e);
    } catch ($) {
      if (Kt("Language definition for '{}' could not be registered.".replace("{}", x)), r)
        Kt($);
      else
        throw $;
      A = o;
    }
    A.name || (A.name = x), t[x] = A, A.rawDefinition = I.bind(null, e), A.aliases && _(A.aliases, { languageName: x });
  }
  function v(x) {
    delete t[x];
    for (const I of Object.keys(n))
      n[I] === x && delete n[I];
  }
  function R() {
    return Object.keys(t);
  }
  function D(x) {
    return x = (x || "").toLowerCase(), t[x] || t[n[x]];
  }
  function _(x, { languageName: I }) {
    typeof x == "string" && (x = [x]), x.forEach((A) => {
      n[A.toLowerCase()] = I;
    });
  }
  function w(x) {
    const I = D(x);
    return I && !I.disableAutodetect;
  }
  function S(x) {
    x["before:highlightBlock"] && !x["before:highlightElement"] && (x["before:highlightElement"] = (I) => {
      x["before:highlightBlock"](
        Object.assign({ block: I.el }, I)
      );
    }), x["after:highlightBlock"] && !x["after:highlightElement"] && (x["after:highlightElement"] = (I) => {
      x["after:highlightBlock"](
        Object.assign({ block: I.el }, I)
      );
    });
  }
  function B(x) {
    S(x), a.push(x);
  }
  function j(x) {
    const I = a.indexOf(x);
    I !== -1 && a.splice(I, 1);
  }
  function T(x, I) {
    const A = x;
    a.forEach(function($) {
      $[A] && $[A](I);
    });
  }
  function M(x) {
    return Qt("10.7.0", "highlightBlock will be removed entirely in v12.0"), Qt("10.7.0", "Please use highlightElement now."), y(x);
  }
  Object.assign(e, {
    highlight: h,
    highlightAuto: m,
    highlightAll: k,
    highlightElement: y,
    // TODO: Remove with v12 API
    highlightBlock: M,
    configure: b,
    initHighlighting: z,
    initHighlightingOnLoad: q,
    registerLanguage: N,
    unregisterLanguage: v,
    listLanguages: R,
    getLanguage: D,
    registerAliases: _,
    autoDetection: w,
    inherit: hs,
    addPlugin: B,
    removePlugin: j
  }), e.debugMode = function() {
    r = !1;
  }, e.safeMode = function() {
    r = !0;
  }, e.versionString = uf, e.regex = {
    concat: Zt,
    lookahead: no,
    either: Ya,
    optional: Cp,
    anyNumberOfTimes: _p
  };
  for (const x in Mn)
    typeof Mn[x] == "object" && eo(Mn[x]);
  return Object.assign(e, Mn), e;
}, ln = ho({});
ln.newInstance = () => ho({});
var ff = ln;
ln.HighlightJS = ln;
ln.default = ln;
const gf = /* @__PURE__ */ qp(ff), fs = "[A-Za-z$_][0-9A-Za-z$_]*", mf = [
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
], bf = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], po = [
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
], fo = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], go = [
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
], vf = [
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
], zf = [].concat(
  go,
  po,
  fo
);
function qf(e) {
  const t = e.regex, n = (A, { after: $ }) => {
    const J = "</" + A[0].slice(1);
    return A.input.indexOf(J, $) !== -1;
  }, a = fs, r = {
    begin: "<>",
    end: "</>"
  }, s = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (A, $) => {
      const J = A[0].length + A.index, W = A.input[J];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        W === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        W === ","
      ) {
        $.ignoreMatch();
        return;
      }
      W === ">" && (n(A, { after: J }) || $.ignoreMatch());
      let G;
      const he = A.input.substring(J);
      if (G = he.match(/^\s*=/)) {
        $.ignoreMatch();
        return;
      }
      if ((G = he.match(/^\s+extends\s+/)) && G.index === 0) {
        $.ignoreMatch();
        return;
      }
    }
  }, i = {
    $pattern: fs,
    keyword: mf,
    literal: bf,
    built_in: zf,
    "variable.language": vf
  }, c = "[0-9](_?[0-9])*", d = `\\.(${c})`, h = "0|[1-9](_?[0-9])*|0[0-7]*[89][0-9]*", p = {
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
    keywords: i,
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
        f
      ],
      subLanguage: "xml"
    }
  }, g = {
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
  }, y = {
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
  }, C = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    g,
    y,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    p
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  f.contains = C.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: i,
    contains: [
      "self"
    ].concat(C)
  });
  const k = [].concat(q, f.contains), N = k.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: i,
      contains: ["self"].concat(k)
    }
  ]), v = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: i,
    contains: N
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
        ...po,
        ...fo
      ]
    }
  }, _ = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, w = {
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
  function B(A) {
    return t.concat("(?!", A.join("|"), ")");
  }
  const j = {
    match: t.concat(
      /\b/,
      B([
        ...go,
        "super",
        "import"
      ].map((A) => `${A}\\s*\\(`)),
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
      v
    ]
  }, x = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", I = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(x)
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
    keywords: i,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: N, CLASS_REFERENCE: D },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      _,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      g,
      y,
      b,
      q,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      p,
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
          q,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: x,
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
                    keywords: i,
                    contains: N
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
              { match: s },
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
      w,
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
      j,
      S,
      R,
      M,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
const Wn = "[A-Za-z$_][0-9A-Za-z$_]*", mo = [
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
], bo = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], vo = [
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
], zo = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], qo = [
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
], ko = [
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
], yo = [].concat(
  qo,
  vo,
  zo
);
function kf(e) {
  const t = e.regex, n = (A, { after: $ }) => {
    const J = "</" + A[0].slice(1);
    return A.input.indexOf(J, $) !== -1;
  }, a = Wn, r = {
    begin: "<>",
    end: "</>"
  }, s = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (A, $) => {
      const J = A[0].length + A.index, W = A.input[J];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        W === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        W === ","
      ) {
        $.ignoreMatch();
        return;
      }
      W === ">" && (n(A, { after: J }) || $.ignoreMatch());
      let G;
      const he = A.input.substring(J);
      if (G = he.match(/^\s*=/)) {
        $.ignoreMatch();
        return;
      }
      if ((G = he.match(/^\s+extends\s+/)) && G.index === 0) {
        $.ignoreMatch();
        return;
      }
    }
  }, i = {
    $pattern: Wn,
    keyword: mo,
    literal: bo,
    built_in: yo,
    "variable.language": ko
  }, c = "[0-9](_?[0-9])*", d = `\\.(${c})`, h = "0|[1-9](_?[0-9])*|0[0-7]*[89][0-9]*", p = {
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
    keywords: i,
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
        f
      ],
      subLanguage: "xml"
    }
  }, g = {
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
  }, y = {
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
  }, C = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    g,
    y,
    b,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    p
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  f.contains = C.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: i,
    contains: [
      "self"
    ].concat(C)
  });
  const k = [].concat(q, f.contains), N = k.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: i,
      contains: ["self"].concat(k)
    }
  ]), v = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: i,
    contains: N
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
        ...vo,
        ...zo
      ]
    }
  }, _ = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, w = {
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
  function B(A) {
    return t.concat("(?!", A.join("|"), ")");
  }
  const j = {
    match: t.concat(
      /\b/,
      B([
        ...qo,
        "super",
        "import"
      ].map((A) => `${A}\\s*\\(`)),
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
      v
    ]
  }, x = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", I = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(x)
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
    keywords: i,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: N, CLASS_REFERENCE: D },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      _,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      g,
      y,
      b,
      q,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      p,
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
          q,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: x,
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
                    keywords: i,
                    contains: N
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
              { match: s },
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
      w,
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
      j,
      S,
      R,
      M,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
function yf(e) {
  const t = e.regex, n = kf(e), a = Wn, r = [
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
  ], s = {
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
  }, i = {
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
    $pattern: Wn,
    keyword: mo.concat(c),
    literal: bo,
    built_in: yo.concat(r),
    "variable.language": ko
  }, h = {
    className: "meta",
    begin: "@" + a
  }, p = (y, b, z) => {
    const q = y.contains.findIndex((C) => C.label === b);
    if (q === -1)
      throw new Error("can not find mode to replace");
    y.contains.splice(q, 1, z);
  };
  Object.assign(n.keywords, d), n.exports.PARAMS_CONTAINS.push(h);
  const f = n.contains.find((y) => y.scope === "attr"), m = Object.assign(
    {},
    f,
    { match: t.concat(a, t.lookahead(/\s*\?:/)) }
  );
  n.exports.PARAMS_CONTAINS.push([
    n.exports.CLASS_REFERENCE,
    // class reference for highlighting the params types
    f,
    // highlight the params key
    m
    // Added for optional property assignment highlighting
  ]), n.contains = n.contains.concat([
    h,
    s,
    o,
    m
    // Added for optional property assignment highlighting
  ]), p(n, "shebang", e.SHEBANG()), p(n, "use_strict", i);
  const g = n.contains.find((y) => y.label === "func.def");
  return g.relevance = 0, Object.assign(n, {
    name: "TypeScript",
    aliases: [
      "ts",
      "tsx",
      "mts",
      "cts"
    ]
  }), n;
}
function wf(e) {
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
const xf = (e) => ({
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
}), _f = [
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
], Cf = [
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
], Nf = [
  ..._f,
  ...Cf
], Ef = [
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
].sort().reverse(), Rf = [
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
].sort().reverse(), Af = [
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
].sort().reverse(), Sf = [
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
function Tf(e) {
  const t = e.regex, n = xf(e), a = { begin: /-(webkit|moz|ms|o)-(?=[a-z])/ }, r = "and or not only", s = /@-?\w[\w]*(-\w+)*/, o = "[a-zA-Z-][a-zA-Z0-9_-]*", i = [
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
          { begin: ":(" + Rf.join("|") + ")" },
          { begin: ":(:)?(" + Af.join("|") + ")" }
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
        begin: "\\b(" + Sf.join("|") + ")\\b"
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
          ...i,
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
              ...i,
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
            begin: s
          },
          {
            begin: /\s/,
            endsWithParent: !0,
            excludeEnd: !0,
            relevance: 0,
            keywords: {
              $pattern: /[a-z-]+/,
              keyword: r,
              attribute: Ef.join(" ")
            },
            contains: [
              {
                begin: /[a-z-]+(?=:)/,
                className: "attribute"
              },
              ...i,
              n.CSS_NUMBER_MODE
            ]
          }
        ]
      },
      {
        className: "selector-tag",
        begin: "\\b(" + Nf.join("|") + ")\\b"
      }
    ]
  };
}
function Df(e) {
  const t = e.regex, n = t.concat(/[\p{L}_]/u, t.optional(/[\p{L}0-9_.-]*:/u), /[\p{L}0-9_.-]*/u), a = /[\p{L}0-9._:-]+/u, r = {
    className: "symbol",
    begin: /&[a-z]+;|&#[0-9]+;|&#x[a-f0-9]+;/
  }, s = {
    begin: /\s/,
    contains: [
      {
        className: "keyword",
        begin: /#?[a-z_][a-z1-9_-]+/,
        illegal: /\n/
      }
    ]
  }, o = e.inherit(s, {
    begin: /\(/,
    end: /\)/
  }), i = e.inherit(e.APOS_STRING_MODE, { className: "string" }), c = e.inherit(e.QUOTE_STRING_MODE, { className: "string" }), d = {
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
          s,
          c,
          i,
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
                  s,
                  o,
                  c,
                  i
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
function Mf(e) {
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
  ], i = {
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
    keywords: i,
    illegal: /#/
  }, h = {
    begin: /\{\{/,
    relevance: 0
  }, p = {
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
  }, f = "[0-9](_?[0-9])*", m = `(\\b(${f}))?\\.(${f})|\\b(${f})\\.`, g = `\\b|${a.join("|")}`, y = {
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
        begin: `(\\b(${f})|(${m}))[eE][+-]?(${f})[jJ]?(?=${g})`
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
        begin: `\\b([1-9](_?[0-9])*|0+(_?0)*)[lLjJ]?(?=${g})`
      },
      {
        begin: `\\b0[bB](_?[01])+[lL]?(?=${g})`
      },
      {
        begin: `\\b0[oO](_?[0-7])+[lL]?(?=${g})`
      },
      {
        begin: `\\b0[xX](_?[0-9a-fA-F])+[lL]?(?=${g})`
      },
      // imagnumber (digitpart-based)
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        begin: `\\b(${f})[jJ](?=${g})`
      }
    ]
  }, b = {
    className: "comment",
    begin: t.lookahead(/# type:/),
    end: /$/,
    keywords: i,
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
  }, z = {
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
        keywords: i,
        contains: [
          "self",
          c,
          y,
          p,
          e.HASH_COMMENT_MODE
        ]
      }
    ]
  };
  return d.contains = [
    p,
    y,
    c
  ], {
    name: "Python",
    aliases: [
      "py",
      "gyp",
      "ipython"
    ],
    unicodeRegex: !0,
    keywords: i,
    illegal: /(<\/|\?)|=>/,
    contains: [
      c,
      y,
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
      p,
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
        contains: [z]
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
          y,
          z,
          p
        ]
      }
    ]
  };
}
function If(e) {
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
  }, s = e.inherit(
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
  }, i = {
    className: "string",
    begin: /"/,
    end: /"/,
    contains: [
      e.BACKSLASH_ESCAPE,
      n,
      r
    ]
  };
  r.contains.push(i);
  const c = {
    match: /\\"/
  }, d = {
    className: "string",
    begin: /'/,
    end: /'/
  }, h = {
    match: /\\'/
  }, p = {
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
  ], m = e.SHEBANG({
    binary: `(${f.join("|")})`,
    relevance: 10
  }), g = {
    className: "function",
    begin: /\w[\w\d_]*\s*\(\s*\)\s*\{/,
    returnBegin: !0,
    contains: [e.inherit(e.TITLE_MODE, { begin: /\w[\w\d_]*/ })],
    relevance: 0
  }, y = [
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
  ], z = { match: /(\/[a-z._-]+)+/ }, q = [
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
  ], C = [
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
  ], k = [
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
  ], N = [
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
      keyword: y,
      literal: b,
      built_in: [
        ...q,
        ...C,
        // Shell modifiers
        "set",
        "shopt",
        ...k,
        ...N
      ]
    },
    contains: [
      m,
      // to catch known shells and boost relevancy
      e.SHEBANG(),
      // to catch unknown shells but still highlight the shebang
      g,
      p,
      s,
      o,
      z,
      i,
      c,
      d,
      h,
      n
    ]
  };
}
function Ff(e) {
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
  }, s = {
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
  }, i = e.inherit(o, { variants: [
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
  }, m = {
    end: ",",
    endsWithParent: !0,
    excludeEnd: !0,
    keywords: t,
    relevance: 0
  }, g = {
    begin: /\{/,
    end: /\}/,
    contains: [m],
    illegal: "\\n",
    relevance: 0
  }, y = {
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
    f,
    // numbers are any valid C-style number that
    // sit isolated from other words
    {
      className: "number",
      begin: e.C_NUMBER_RE + "\\b",
      relevance: 0
    },
    g,
    y,
    s,
    o
  ], z = [...b];
  return z.pop(), z.push(i), m.contains = z, {
    name: "YAML",
    case_insensitive: !0,
    aliases: ["yml"],
    contains: b
  };
}
function Of(e) {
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
  }, s = [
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
  ], i = [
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
  ], p = [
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
  ], m = h, g = [
    ...d,
    ...c
  ].filter((N) => !h.includes(N)), y = {
    scope: "variable",
    match: /@[a-z0-9][a-z0-9_]*/
  }, b = {
    scope: "operator",
    match: /[-+*/=%^~]|&&?|\|\|?|!=?|<(?:=>?|<|>)?|>[>=]?/,
    relevance: 0
  }, z = {
    match: t.concat(/\b/, t.either(...m), /\s*\(/),
    relevance: 0,
    keywords: { built_in: m }
  };
  function q(N) {
    return t.concat(
      /\b/,
      t.either(...N.map((v) => v.replace(/\s+/, "\\s+"))),
      /\b/
    );
  }
  const C = {
    scope: "keyword",
    match: q(f),
    relevance: 0
  };
  function k(N, {
    exceptions: v,
    when: R
  } = {}) {
    const D = R;
    return v = v || [], N.map((_) => _.match(/\|\d+$/) || v.includes(_) ? _ : D(_) ? `${_}|0` : _);
  }
  return {
    name: "SQL",
    case_insensitive: !0,
    // does not include {} or HTML tags `</`
    illegal: /[{}]|<\//,
    keywords: {
      $pattern: /\b[\w\.]+/,
      keyword: k(g, { when: (N) => N.length < 3 }),
      literal: s,
      type: i,
      built_in: p
    },
    contains: [
      {
        scope: "type",
        match: q(o)
      },
      C,
      z,
      y,
      a,
      r,
      e.C_NUMBER_MODE,
      e.C_BLOCK_COMMENT_MODE,
      n,
      b
    ]
  };
}
const Lf = /[\t\n\v\f\r\x1c-\x1f \x85\xa0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000(]/u, $f = /^#([\p{L}\p{N}][\p{L}\p{N}\p{M}_/-]*)/u, Bf = 128, Pf = (e) => [...e].length;
function jf(e) {
  e.inline.ruler.push("tag", (t, n) => {
    const { pos: a, src: r } = t;
    if (r.charCodeAt(a) !== 35 || a > 0 && !Lf.test(r[a - 1])) return !1;
    const s = $f.exec(r.slice(a, t.posMax));
    if (!s) return !1;
    const o = s[1].normalize("NFC");
    if (Pf(o) > Bf) return !1;
    if (!n) {
      const i = t.push("tag", "", 0);
      i.content = s[0], i.meta = { tag: o, inLink: t.linkLevel > 0 };
    }
    return t.pos += s[0].length, !0;
  }), e.renderer.rules.tag = (t, n) => {
    const a = t[n], r = a.meta, s = e.utils.escapeHtml(a.content), o = e.utils.escapeHtml(r.tag);
    return r.inLink ? `<span class="qz-tag" data-tag="${o}">${s}</span>` : `<button type="button" class="qz-tag" data-tag="${o}">${s}</button>`;
  };
}
function Uf(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), r = (s, o, i) => {
    const c = o.toLowerCase(), d = s.get(c);
    s.set(c, d === void 0 || (d == null ? void 0 : d.path) === i.path ? i : null);
  };
  for (const s of e) {
    const o = s.path.replace(/\.md$/i, "");
    r(t, o, s), r(n, o.slice(o.lastIndexOf("/") + 1), s), r(a, s.title.trim(), s);
  }
  return (s) => {
    const o = s.trim(), i = o.includes("/") || /\.md$/i.test(o), c = o.replace(/^\//, "").replace(/\.md$/i, "").toLowerCase();
    if (!c || c.split("/").some((h) => !h || h === "." || h === "..")) return null;
    if (i) return t.get(c) ?? null;
    const d = a.get(c);
    return d === void 0 ? n.get(c) ?? null : d;
  };
}
const Wf = /^\[\[([^\[\]|\r\n]{1,256})(?:\|([^\]\r\n]{0,256}))?\]\]/, Hf = 517;
function Kf(e) {
  e.inline.ruler.after("image", "wikilink", (t, n) => {
    if (n || t.linkLevel || !t.src.startsWith("[[", t.pos)) return !1;
    const a = Wf.exec(t.src.slice(t.pos, Math.min(t.posMax, t.pos + Hf)));
    if (!a) return !1;
    const r = a[1].trim();
    if (!r) return !1;
    const s = t.env.resolveWikilink, o = s == null ? void 0 : s(r), i = t.push("wikilink", "", 0);
    if (i.content = a[0], o) {
      const c = (a[2] ?? "").trim();
      i.content = c || (r.includes("/") || /\.md$/i.test(r) ? o.title : r), i.attrSet("data-note-path", o.path);
    }
    return t.pos += a[0].length, !0;
  }), e.renderer.rules.wikilink = (t, n) => {
    const a = t[n], r = e.utils.escapeHtml(a.content), s = a.attrGet("data-note-path");
    return typeof s == "string" ? `<button type="button" class="qz-wikilink" data-note-path="${e.utils.escapeHtml(s)}">${r}</button>` : r;
  };
}
const Ra = gf.newInstance();
for (const [e, t] of Object.entries({ javascript: qf, typescript: yf, json: wf, css: Tf, xml: Df, python: Mf, bash: If, yaml: Ff, sql: Of }))
  Ra.registerLanguage(e, t);
const ut = new zp({ html: !1, highlight: (e, t) => e.length <= 32768 && Ra.getLanguage(t) ? Ra.highlight(e, { language: t, ignoreIllegals: !0 }).value : "" });
Kf(ut);
jf(ut);
ut.validateLink = (e) => /^(https?:\/\/|mailto:)/i.test(e);
ut.renderer.rules.image = (e, t) => `<span class="qz-note-image">[image: ${ut.utils.escapeHtml(e[t].content || "image")}]</span>`;
ut.renderer.rules.link_open = (e, t, n, a, r) => (e[t].attrSet("target", "_blank"), e[t].attrSet("rel", "noopener noreferrer nofollow"), r.renderToken(e, t, n));
ut.renderer.rules.note_task = (e, t, n, a, r) => r.renderToken(e, t, n) + " ";
ut.core.ruler.push("note_tasks", (e) => {
  const { tokens: t, env: n } = e, a = typeof n.lineOffset == "number" ? n.lineOffset : 0, r = e.src.split(`
`);
  for (let s = 0; s < t.length; s++) {
    const o = t[s];
    if (o.type !== "list_item_open" || !o.map) continue;
    const i = o.map[0], c = /^[ \t]*- \[([ x])\] (.*)$/.exec(r[i] || "");
    if (!c) continue;
    const d = t[s + 1], h = t[s + 2], p = h == null ? void 0 : h.children, f = p == null ? void 0 : p[0], m = `[${c[1]}]`;
    if ((d == null ? void 0 : d.type) !== "paragraph_open" || (h == null ? void 0 : h.type) !== "inline" || !p || (f == null ? void 0 : f.type) !== "text" || f.content !== m && !f.content.startsWith(`${m} `)) continue;
    const g = new e.Token("note_task", "input", 0);
    g.attrSet("type", "checkbox"), g.attrSet("class", "qz-note-task-checkbox"), g.attrSet("data-note-task-line", String(i + a)), g.attrSet("aria-label", c[2].trim() || "Task"), n.editable || g.attrSet("disabled", "");
    const y = c[1] === "x";
    y && g.attrSet("checked", ""), o.attrJoin("class", y ? "qz-note-task qz-note-task-completed" : "qz-note-task"), f.content = f.content.slice(4);
    const b = new e.Token("span_open", "span", 1);
    b.attrSet("class", "qz-note-task-text"), p.unshift(g, b), p.push(new e.Token("span_close", "span", -1));
  }
});
function Jf(e, t, n = {}) {
  let a = e, r = 0;
  const s = /^---[ \t]*\n/.exec(e);
  if (s) {
    const h = /^---[ \t]*(?:\n|$)/gm;
    h.lastIndex = s[0].length, h.test(e) && (r = (e.slice(0, h.lastIndex).match(/\n/g) || []).length, a = e.slice(h.lastIndex));
  }
  const o = { resolveWikilink: t, editable: n.editable === !0, lineOffset: r }, i = ut.parse(a, o), c = a.split(`
`), d = [];
  for (let h = 0; h < i.length; ) {
    const p = h, f = i[h++];
    if (f.nesting === 1) {
      let y = 1;
      for (; h < i.length && y > 0; ) y += i[h++].nesting;
    }
    const m = f.map, g = { html: ut.renderer.render(i.slice(p, h), ut.options, o) };
    if (m) {
      let y = m[1];
      for (; y > m[0] + 1 && /^[ \t]*$/.test(c[y - 1] ?? ""); ) y--;
      g.start = m[0] + r, g.end = y + r;
    }
    d.push(g);
  }
  return d;
}
const Zf = 300, Gf = {
  unreadable: "could not be read",
  not_utf8: "not UTF-8 text",
  changed: "changed on disk"
};
function gs(e) {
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
function Yf({ api: e, workspaceId: t, path: n, hash: a, onMoved: r, onClose: s }) {
  const o = H(null), i = H(null), c = H(s);
  c.current = s;
  const d = cn(), [h, p] = E(n), [f, m] = E({ state: "idle" }), [g, y] = E(!0), [b, z] = E(!1), [q, C] = E(null), k = h.trim();
  V(() => {
    var j;
    const w = o.current;
    if (!w) return;
    const S = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    w.open || (j = w.showModal) == null || j.call(w);
    const B = i.current;
    if (B) {
      B.focus();
      const T = n.lastIndexOf("/") + 1, M = n.toLowerCase().endsWith(".md") ? n.length - 3 : n.length;
      B.setSelectionRange(T, M);
    }
    return () => {
      w.open && w.close(), S != null && S.isConnected && S.focus();
    };
  }, [n]), V(() => {
    if (C(null), !k || k === n) {
      m({ state: "idle" });
      return;
    }
    const w = new AbortController();
    m({ state: "loading" });
    const S = setTimeout(() => {
      Ae(dl(e, t, n, k, { signal: w.signal })).then(
        (B) => {
          w.signal.aborted || m({ state: "ready", data: B });
        },
        (B) => {
          w.signal.aborted || m({ state: "failed", failure: gs(Ce(B)) });
        }
      );
    }, Zf);
    return () => {
      clearTimeout(S), w.abort();
    };
  }, [e, n, k, t]);
  const N = f.state === "failed" && f.failure.code === "unlinkable_path", v = f.state === "ready" ? f.data.links : 0, R = g && !N && v > 0, D = async (w = R) => {
    if (!(!k || k === n || b)) {
      z(!0), C(null);
      try {
        const S = await Ae(hl(e, t, { path: n, newPath: k, expectedHash: a, updateLinks: w }));
        r(S, w);
      } catch (S) {
        C(gs(Ce(S)));
      } finally {
        z(!1);
      }
    }
  }, _ = f.state === "failed" && !N ? f.failure : null;
  return /* @__PURE__ */ l(
    "dialog",
    {
      ref: o,
      className: "qz-changes-dialog qz-move-dialog",
      "aria-labelledby": d,
      onCancel: (w) => {
        w.preventDefault(), b || c.current();
      },
      children: /* @__PURE__ */ u("form", { className: "qz-stack", onSubmit: (w) => {
        w.preventDefault(), D();
      }, children: [
        /* @__PURE__ */ u("div", { className: "qz-changes-heading", children: [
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
              children: /* @__PURE__ */ l(Y, { name: "close" })
            }
          )
        ] }),
        /* @__PURE__ */ u("p", { className: "qz-muted", children: [
          "From ",
          /* @__PURE__ */ l("code", { className: "qz-mono", children: n })
        ] }),
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          "New path",
          /* @__PURE__ */ l(
            "input",
            {
              ref: i,
              className: "qz-input qz-mono",
              value: h,
              spellCheck: !1,
              disabled: b,
              onChange: (w) => p(w.target.value),
              required: !0
            }
          )
        ] }),
        /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              checked: R,
              disabled: b || N || v === 0 || f.state !== "ready",
              onChange: (w) => y(w.target.checked)
            }
          ),
          f.state === "ready" && v > 0 ? `Update ${v} ${v === 1 ? "link" : "links"} in other notes` : "Update links in other notes"
        ] }),
        f.state === "loading" && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Checking links…" }),
        f.state === "ready" && v === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "No other notes link to this note." }),
        N && /* @__PURE__ */ l("p", { className: "qz-notice", role: "note", children: f.failure.message }),
        f.state === "ready" && f.data.notes.length > 0 && R && /* @__PURE__ */ u("section", { className: "qz-stack", "aria-label": "Notes that will change", children: [
          /* @__PURE__ */ l("strong", { children: "Notes that will change" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: f.data.notes.map((w) => /* @__PURE__ */ l("li", { className: "qz-mono", children: w }, w)) })
        ] }),
        f.state === "ready" && f.data.skipped.length > 0 && /* @__PURE__ */ u("section", { className: "qz-stack", "aria-label": "Notes that can’t be updated", children: [
          /* @__PURE__ */ l("strong", { children: "Can’t update" }),
          /* @__PURE__ */ l("ul", { className: "qz-move-preview", children: f.data.skipped.map((w) => /* @__PURE__ */ u("li", { children: [
            /* @__PURE__ */ l("span", { className: "qz-mono", children: w.path }),
            /* @__PURE__ */ u("span", { className: "qz-muted", children: [
              " (",
              Gf[w.reason] ?? w.reason,
              ")"
            ] })
          ] }, w.path)) })
        ] }),
        /* @__PURE__ */ l(xe, { failure: _ ?? q }),
        /* @__PURE__ */ u("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l(
            "button",
            {
              type: "submit",
              className: "qz-button",
              "data-variant": "primary",
              disabled: b || !k || k === n || !!_ || f.state === "loading",
              children: b ? "Moving…" : "Move"
            }
          ),
          (q == null ? void 0 : q.code) === "unlinkable_path" && /* @__PURE__ */ l(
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
const Xf = "quartizo.draft.v1:";
function Aa(e) {
  return Xf + e;
}
function Vf() {
  try {
    return typeof sessionStorage > "u" ? null : sessionStorage;
  } catch {
    return null;
  }
}
function ms(e, t, n, a = Date.now()) {
  if (e)
    try {
      !n || n.lineEnding === "mixed" ? e.removeItem(Aa(t)) : e.setItem(Aa(t), JSON.stringify({ text: n.text, baseHash: n.source.hash, at: a }));
    } catch {
    }
}
function Qf(e, t) {
  if (!e) return null;
  try {
    const n = e.getItem(Aa(t));
    if (!n) return null;
    const a = JSON.parse(n);
    return typeof a.text == "string" && typeof a.baseHash == "string" ? { text: a.text, baseHash: a.baseHash, at: typeof a.at == "number" ? a.at : 0 } : null;
  } catch {
    return null;
  }
}
function eg(e, t) {
  return !e || t.lineEnding === "mixed" || e.text === t.text ? null : e.baseHash === t.source.hash ? { ...t, text: e.text } : { ...t, text: e.text, conflict: !0 };
}
function tg(e) {
  return Math.min(6e4, 2e3 * 2 ** Math.max(0, e - 1));
}
async function ng(e, t, n = Ln) {
  const a = wi(t);
  if (a === null) return { kind: "saved", saved: t };
  const r = new AbortController();
  try {
    const s = await Ae(e.write(a, t.source.hash, r.signal), n, r);
    return { kind: "saved", saved: bn({ ...s, content: a }) };
  } catch (s) {
    const o = Ce(s);
    if (o.code === "conflict") return { kind: "conflict" };
    if (o.code !== "timeout") return { kind: "failed", failure: o };
    let i;
    try {
      i = await Ae(e.read(), n);
    } catch {
      return { kind: "failed", failure: o };
    }
    return i.content === a ? { kind: "saved", saved: bn(i) } : i.hash === t.source.hash ? { kind: "failed", failure: o } : { kind: "conflict" };
  }
}
function ag(e, t) {
  const n = e.lastIndexOf("/") + 1, a = e.slice(0, n), r = e.slice(n).replace(/\.md$/i, "");
  for (let s = 1; ; s++) {
    const o = `${a}${r} (my copy${s === 1 ? "" : ` ${s}`}).md`;
    if (!t.has(o)) return o;
  }
}
const rg = ["defaults", "appearance", "notes", "board", "folders", "skills", "agents"], nn = { lastNote: null, expanded: [], limit: 500, pinned: [] }, sg = { color: "theme", emoji: "" }, ig = {
  appearance: hi,
  accent: "theme",
  highContrast: !1,
  largerInterfaceText: !1,
  interfaceText: "default",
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
  settingsSection: null,
  conversations: {}
}, og = {
  narrow: "Narrow",
  standard: "Standard",
  wide: "Wide",
  full: "Full width"
}, bs = ["chat", "tasks", "todos", "notes", "settings"];
function lt(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function tt(e, t, n) {
  return t.includes(e) ? e : n;
}
function Qa(e) {
  return typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : null;
}
function wo(e) {
  const t = lt(e);
  return {
    headingColor: It(t.headingColor),
    headingLines: pi(t.headingLines),
    lineColor: It(t.lineColor)
  };
}
function vs(e, t) {
  return Object.fromEntries(Object.entries(lt(e)).filter(([n]) => /^[1-9]\d*$/.test(n) && Qa(Number(n)) !== null).map(([n, a]) => [n, t(lt(a))]));
}
const xo = (e) => typeof e == "string" && e.length > 0 && (e.length <= 1024 || Array.from(e).length <= 1024), zs = (e) => Array.isArray(e) ? [...new Set(e.filter(xo))] : [], qs = (e) => tt(e, ["all", "workspace"], "all"), ks = (e) => tt(e, ["open", "done", "all"], "open");
function _o(e) {
  return Array.from(e.replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 8).join("");
}
function lg(e) {
  return Object.fromEntries(Object.entries(lt(e)).flatMap(([t, n]) => {
    const { key: a, path: r, context: s } = lt(n);
    return !/^[0-9a-f]{32}$/.test(t) || typeof a != "string" || typeof r != "string" || typeof s != "string" || s.length > 64 ? [] : a !== "" && !(new RegExp(`^quartizo-w${t}-[0-9a-z]+-[0-9a-z]{6}$`).test(a) && r !== "") ? [] : [[t, { key: a, path: r, context: s }]];
  }));
}
function Hn(e) {
  const t = lt(e), n = lt(t.boardFields), a = It(t.accent);
  return {
    appearance: wo(t.appearance),
    accent: a === "accent" ? "theme" : a,
    highContrast: t.highContrast === !0,
    largerInterfaceText: t.largerInterfaceText === !0,
    // Before 0.18 this was one switch; its "on" is the 1.25× size.
    interfaceText: tt(
      t.interfaceText,
      ["default", "large", "largest"],
      t.largerInterfaceText === !0 ? "large" : "default"
    ),
    motion: tt(t.motion, ["system", "reduced"], "system"),
    startOn: tt(t.startOn, ["last", ...bs], "chat"),
    lastTab: tt(t.lastTab, bs, "tasks"),
    workspaceId: Qa(t.workspaceId),
    noteView: tt(t.noteView, ["rendered", "raw"], "rendered"),
    noteWidth: tt(t.noteWidth, ["narrow", "standard", "wide", "full"], "standard"),
    noteTextSize: tt(t.noteTextSize, ["small", "medium", "large"], "medium"),
    rawTextSize: tt(t.rawTextSize, ["small", "medium", "large"], "medium"),
    noteLineHeight: tt(t.noteLineHeight, ["compact", "normal", "relaxed"], "normal"),
    noteFont: tt(t.noteFont, ["theme", "mono"], "theme"),
    noteFolders: vs(t.noteFolders, (r) => ({
      lastNote: xo(r.lastNote) ? r.lastNote : null,
      expanded: zs(r.expanded),
      limit: typeof r.limit == "number" && Number.isSafeInteger(r.limit) ? Math.min(5e4, Math.max(nn.limit, r.limit)) : nn.limit,
      pinned: zs(r.pinned)
    })),
    folderAppearance: vs(t.folderAppearance, (r) => ({
      color: It(r.color),
      emoji: typeof r.emoji == "string" ? _o(r.emoji) : ""
    })),
    boardDensity: tt(t.boardDensity, ["comfortable", "compact"], "comfortable"),
    boardFields: { progress: n.progress !== !1, path: n.path !== !1, badges: n.badges !== !1 },
    hideEmptyLanes: t.hideEmptyLanes === !0,
    laneSort: Object.fromEntries(Object.entries(lt(t.laneSort)).filter(([r]) => /^\d+:[a-z][a-z0-9_]{0,31}$/.test(r)).map(([r, s]) => [r, tt(s, ["manual", "title"], "manual")])),
    todoScope: qs(t.todoScope),
    todoState: ks(t.todoState),
    todoFilters: Array.isArray(t.todoFilters) ? t.todoFilters.flatMap((r) => {
      const s = lt(r);
      return typeof s.name != "string" || !s.name.trim() ? [] : [{
        name: s.name.trim().slice(0, 40),
        scope: qs(s.scope),
        state: ks(s.state),
        search: typeof s.search == "string" ? s.search.slice(0, 200) : ""
      }];
    }).slice(0, 20) : [],
    settingsSection: rg.includes(t.settingsSection) ? t.settingsSection : null,
    conversations: lg(t.conversations)
  };
}
function ys(e) {
  const t = lt(e), n = Hn(t);
  return Object.fromEntries(Object.entries(n).filter(([a]) => Object.hasOwn(t, a)));
}
const Co = "quartizo-preferences-v1";
function On(e) {
  var t;
  try {
    return ((t = ii()) == null ? void 0 : t.getItem(e)) ?? null;
  } catch {
    return null;
  }
}
function ws(e) {
  try {
    return JSON.parse(On(e) ?? "null");
  } catch {
    return null;
  }
}
function pa(e) {
  const { startOn: t, ...n } = lt(e);
  return t === void 0 || t === "last" ? n : { ...n, startOn: t };
}
function cg() {
  const e = ws(Co);
  if (e && typeof e == "object") {
    const { chatStartMigrated: o, ...i } = lt(e), { values: c, pending: d, legacy: h } = o === !0 ? i : { values: pa(i.values), pending: pa(i.pending), legacy: pa(i.legacy) };
    return { values: Hn(c), pending: ys(d), legacy: ys(h) };
  }
  const t = {}, n = ws("quartizo-notes-appearance"), a = On("quartizo-notes-view"), r = On("quartizo-notes-full-width"), s = Qa(Number(On("quartizo:workspace")));
  return n && (t.appearance = wo(n)), (a === "raw" || a === "rendered") && (t.noteView = a), (r === "true" || r === "false") && (t.noteWidth = r === "true" ? "full" : "standard"), s !== null && (t.workspaceId = s), { values: { ...ig, ...t }, pending: {}, legacy: t };
}
function xs(e) {
  try {
    const t = ii();
    return t ? (t.setItem(Co, JSON.stringify({ ...e, chatStartMigrated: !0 })), !0) : !1;
  } catch {
    return !1;
  }
}
const dg = new Intl.ListFormat("en", { style: "long", type: "conjunction" }), ug = {
  edit_in_raw: "Edit this in Raw",
  ticket_identity: "Quartizo manages this ticket field"
};
function hg(e) {
  const { value: t } = e;
  return t == null ? e.kind === "other" ? "(edit in Raw)" : "" : Array.isArray(t) ? t.map(String).join(", ") : typeof t == "boolean" ? t ? "Yes" : "No" : String(t);
}
function No(e, t) {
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
function pg(e) {
  return e.code === "edit_in_raw" ? { ...e, message: "Edit this in Raw: Quartizo can’t change it in place." } : e.code === "protected_property" ? { ...e, message: `${e.message}.` } : e;
}
function fg({ api: e, workspaceId: t, path: n, hash: a, locked: r, writeProblem: s, columns: o, onWritten: i, onConflict: c }) {
  const [d, h] = E(null), [p, f] = E(null), [m, g] = E(null), [y, b] = E(!1), [z, q] = E(null), [C, k] = E(!1), N = cn();
  V(() => {
    let M = !1;
    return Ae(cl(e, t, n)).then((x) => {
      M || (h(x), g(null));
    }, (x) => {
      M || g(Ce(x));
    }), () => {
      M = !0;
    };
  }, [e, a, n, t]);
  const v = (d == null ? void 0 : d.properties) ?? [], R = v.filter((M) => M.reason === "ticket_identity").map((M) => M.key), D = p ?? v.length > 0, _ = r || !!s || y || (d == null ? void 0 : d.hash) !== a, w = async (M) => {
    if (!d || _) return !1;
    b(!0), g(null);
    try {
      return await Ae(M(d.hash)), q(null), i(), !0;
    } catch (x) {
      const I = Ce(x);
      return I.code === "conflict" ? c() : g(pg(I)), !1;
    } finally {
      b(!1);
    }
  }, S = (M, x, I) => w((A) => sr(e, t, { path: n, expectedHash: A, set: { [M]: x }, ...I ? { kinds: { [M]: I } } : {} })), B = (M) => w((x) => sr(e, t, { path: n, expectedHash: x, unset: [M] })), j = (M) => w((x) => js(e, t, { path: n, expectedHash: x, status: M })), T = v.length;
  return /* @__PURE__ */ u("section", { className: "qz-properties", "aria-label": "Properties", children: [
    /* @__PURE__ */ u(
      "button",
      {
        type: "button",
        className: "qz-properties-toggle",
        "aria-expanded": D,
        "aria-controls": N,
        onClick: () => f(!D),
        children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", "data-open": D ? "" : void 0, children: /* @__PURE__ */ l(Y, { name: "down" }) }),
          "Properties",
          T ? /* @__PURE__ */ u("span", { className: "qz-muted", children: [
            " (",
            T,
            ")"
          ] }) : null
        ]
      }
    ),
    D && /* @__PURE__ */ u("div", { id: N, className: "qz-properties-body", children: [
      r && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "Save first to edit properties: they are written straight to the file." }),
      (d == null ? void 0 : d.error) && /* @__PURE__ */ u("p", { className: "qz-notice", role: "note", children: [
        "The frontmatter can’t be read (",
        d.error.message,
        "). Edit it in Raw."
      ] }),
      T > 0 && /* @__PURE__ */ l("table", { className: "qz-properties-table", children: /* @__PURE__ */ l("tbody", { children: v.map((M) => /* @__PURE__ */ u("tr", { children: [
        /* @__PURE__ */ l("th", { scope: "row", className: "qz-mono", children: M.key }),
        /* @__PURE__ */ l("td", { children: M.reason === "ticket_status" ? /* @__PURE__ */ l(zg, { property: M, columns: o, disabled: _, onChange: j }) : z === M.key && M.editable && !_ ? /* @__PURE__ */ l(
          mg,
          {
            property: M,
            onCancel: () => q(null),
            onCommit: (x, I) => S(M.key, x, I)
          }
        ) : /* @__PURE__ */ l(
          gg,
          {
            property: M,
            readOnly: _,
            onEdit: () => q(M.key),
            onToggle: (x) => void S(M.key, x)
          }
        ) }),
        /* @__PURE__ */ l("td", { className: "qz-properties-actions", children: M.editable && !_ && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": `Remove property ${M.key}`,
            title: "Remove property",
            onClick: () => void B(M.key),
            children: /* @__PURE__ */ l(Y, { name: "close" })
          }
        ) })
      ] }, M.key)) }) }),
      !_ && R.length > 0 && /* @__PURE__ */ u("p", { className: "qz-muted qz-note-message", children: [
        "Quartizo manages ",
        dg.formatToParts(R).map((M, x) => M.type === "element" ? /* @__PURE__ */ l("code", { className: "qz-mono", children: M.value }, x) : /* @__PURE__ */ l("span", { children: M.value }, x)),
        " for this ticket, so ",
        R.length === 1 ? "it is" : "they are",
        " read-only here."
      ] }),
      T === 0 && !(d != null && d.error) && d && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", children: "No properties." }),
      C && !_ ? /* @__PURE__ */ l(
        qg,
        {
          existing: v.map((M) => M.key),
          onCancel: () => k(!1),
          onAdd: async (M, x, I) => {
            await S(M, x, I) && k(!1);
          }
        }
      ) : /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: _ || !!(d != null && d.error),
          onClick: () => k(!0),
          children: [
            /* @__PURE__ */ l(Y, { name: "plus" }),
            "Add property"
          ]
        }
      ),
      /* @__PURE__ */ l(xe, { failure: m })
    ] })
  ] });
}
function gg({ property: e, readOnly: t, onEdit: n, onToggle: a }) {
  if (e.kind === "bool" && e.editable)
    return /* @__PURE__ */ l(
      "input",
      {
        type: "checkbox",
        checked: e.value === !0,
        disabled: t,
        "aria-label": e.key,
        onChange: (s) => a(s.target.checked)
      }
    );
  if (e.kind === "list" && Array.isArray(e.value)) {
    const s = /* @__PURE__ */ l("span", { className: "qz-property-chips", children: e.value.length ? e.value.map((o, i) => /* @__PURE__ */ l("span", { className: "qz-property-chip", children: String(o) }, i)) : /* @__PURE__ */ l("span", { className: "qz-muted", children: "(empty)" }) });
    return e.editable && !t ? /* @__PURE__ */ l("button", { type: "button", className: "qz-property-value", "aria-label": `Edit ${e.key}`, onClick: n, children: s }) : s;
  }
  const r = hg(e);
  if (!e.editable || t) {
    const s = e.reason ? ug[e.reason] : void 0, o = s && !t && e.reason !== "ticket_identity";
    return /* @__PURE__ */ u("span", { className: "qz-property-text", title: s, children: [
      r,
      o ? /* @__PURE__ */ u("span", { className: "qz-muted qz-property-reason", children: [
        " · ",
        s
      ] }) : null
    ] });
  }
  return /* @__PURE__ */ l("button", { type: "button", className: "qz-property-value", "aria-label": `Edit ${e.key}`, onClick: n, children: r || /* @__PURE__ */ l("span", { className: "qz-muted", children: "(empty)" }) });
}
function mg({ property: e, onCommit: t, onCancel: n }) {
  return e.kind === "list" ? /* @__PURE__ */ l(
    vg,
    {
      label: e.key,
      initial: Array.isArray(e.value) ? e.value : [],
      onCommit: (a) => t(a),
      onCancel: n
    }
  ) : /* @__PURE__ */ l(bg, { property: e, onCommit: t, onCancel: n });
}
function bg({ property: e, onCommit: t, onCancel: n }) {
  const a = e.kind === "number" || e.kind === "date" ? e.kind : "string", [r, s] = E(e.value === null ? "" : String(e.value)), [o, i] = E(!1), c = H(null), d = H(!1);
  V(() => {
    var p, f, m;
    (p = c.current) == null || p.focus(), (m = (f = c.current) == null ? void 0 : f.select) == null || m.call(f);
  }, []);
  const h = async () => {
    if (d.current) return;
    if (r === (e.value === null ? "" : String(e.value))) {
      d.current = !0, n();
      return;
    }
    const p = No(a, r);
    if (p === null || Array.isArray(p)) {
      i(!0);
      return;
    }
    if (a === "number" && typeof e.value == "number" && p === e.value) {
      d.current = !0, n();
      return;
    }
    d.current = !0, await t(p, a === "number" ? void 0 : a) || (d.current = !1);
  };
  return /* @__PURE__ */ u("span", { className: "qz-property-edit", children: [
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
        onChange: (p) => {
          s(p.target.value), i(!1);
        },
        onBlur: () => void h(),
        onKeyDown: (p) => {
          p.key === "Enter" && (p.preventDefault(), h()), p.key === "Escape" && (p.preventDefault(), p.stopPropagation(), d.current = !0, n());
        }
      }
    ),
    o && /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", children: a === "number" ? "Enter a number." : "Enter a date." })
  ] });
}
function vg({ label: e, initial: t, onCommit: n, onCancel: a }) {
  const [r, s] = E([...t]), [o, i] = E(""), c = H(null);
  V(() => {
    var p;
    (p = c.current) == null || p.focus();
  }, []);
  const d = () => {
    const p = o.trim();
    p && (s((f) => [...f, p]), i(""));
  }, h = () => {
    const p = o.trim();
    n(p ? [...r, p] : r);
  };
  return /* @__PURE__ */ u("span", { className: "qz-property-edit qz-property-list-edit", role: "group", "aria-label": `Edit ${e}`, children: [
    /* @__PURE__ */ l("span", { className: "qz-property-chips", children: r.map((p, f) => /* @__PURE__ */ u("span", { className: "qz-property-chip", children: [
      String(p),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-property-chip-remove",
          "aria-label": `Remove ${String(p)}`,
          onClick: () => s((m) => m.filter((g, y) => y !== f)),
          children: /* @__PURE__ */ l(Y, { name: "close" })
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
        onChange: (p) => i(p.target.value),
        onKeyDown: (p) => {
          p.key === "Enter" && (p.preventDefault(), o.trim() ? d() : h()), p.key === "Escape" && (p.preventDefault(), p.stopPropagation(), a()), p.key === "Backspace" && !o && r.length && s((f) => f.slice(0, -1));
        }
      }
    ),
    /* @__PURE__ */ u("span", { className: "qz-actions", children: [
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: h, children: "Save" }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: a, children: "Cancel" })
    ] })
  ] });
}
function zg({ property: e, columns: t, disabled: n, onChange: a }) {
  const r = typeof e.value == "string" ? e.value : "", s = t.some((o) => o.id === r);
  return /* @__PURE__ */ u(
    "select",
    {
      className: "qz-input qz-property-status",
      "aria-label": "Ticket column",
      value: r,
      disabled: n,
      onChange: (o) => a(o.target.value),
      children: [
        !s && /* @__PURE__ */ l("option", { value: r, children: r || "(none)" }),
        t.map((o) => /* @__PURE__ */ l("option", { value: o.id, children: o.label }, o.id))
      ]
    }
  );
}
function qg({ existing: e, onAdd: t, onCancel: n }) {
  const [a, r] = E(""), [s, o] = E("string"), [i, c] = E(""), [d, h] = E(""), p = H(null);
  V(() => {
    var m;
    (m = p.current) == null || m.focus();
  }, []);
  const f = () => {
    const m = a.trim();
    if (!/^[A-Za-z_][A-Za-z0-9_.-]{0,127}$/.test(m)) {
      h("Use letters, digits, _, . or -, starting with a letter or _.");
      return;
    }
    if (e.includes(m)) {
      h("This note already has that property.");
      return;
    }
    const g = No(s, i);
    if (g === null) {
      h(s === "number" ? "Enter a number." : "Enter a date.");
      return;
    }
    h(""), t(m, g, s === "string" || s === "date" ? s : void 0);
  };
  return /* @__PURE__ */ u(
    "form",
    {
      className: "qz-property-add",
      "aria-label": "Add property",
      onSubmit: (m) => {
        m.preventDefault(), f();
      },
      onKeyDown: (m) => {
        m.key === "Escape" && (m.preventDefault(), m.stopPropagation(), n());
      },
      children: [
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          "Name",
          /* @__PURE__ */ l("input", { ref: p, className: "qz-input", value: a, onChange: (m) => r(m.target.value) })
        ] }),
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          "Type",
          /* @__PURE__ */ u("select", { className: "qz-input", value: s, onChange: (m) => {
            o(m.target.value), c("");
          }, children: [
            /* @__PURE__ */ l("option", { value: "string", children: "Text" }),
            /* @__PURE__ */ l("option", { value: "number", children: "Number" }),
            /* @__PURE__ */ l("option", { value: "bool", children: "Checkbox" }),
            /* @__PURE__ */ l("option", { value: "date", children: "Date" }),
            /* @__PURE__ */ l("option", { value: "list", children: "List" })
          ] })
        ] }),
        s === "bool" ? /* @__PURE__ */ u("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              checked: i === "true",
              onChange: (m) => c(m.target.checked ? "true" : "false")
            }
          ),
          "Value"
        ] }) : /* @__PURE__ */ u("label", { className: "qz-field", children: [
          s === "list" ? "Items (comma-separated)" : "Value",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input",
              type: s === "number" ? "number" : s === "date" ? "date" : "text",
              step: s === "number" ? "any" : void 0,
              value: i,
              onChange: (m) => c(m.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", children: "Add" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: n, children: "Cancel" })
        ] }),
        d && /* @__PURE__ */ l("p", { className: "qz-muted qz-note-message", role: "alert", children: d })
      ]
    }
  );
}
function _s({ id: e, label: t, options: n, active: a, anchor: r, optionId: s, onPick: o, onHover: i }) {
  const c = H(null);
  return Jt(() => {
    var b, z;
    const d = c.current;
    if (!d) return;
    (z = (b = d.querySelector('[aria-selected="true"]')) == null ? void 0 : b.scrollIntoView) == null || z.call(b, { block: "nearest" });
    const h = d.getBoundingClientRect(), p = document.documentElement.clientWidth || window.innerWidth, f = document.documentElement.clientHeight || window.innerHeight, m = Math.max(8, Math.min(r.left, p - h.width - 8)), g = r.bottom + 4, y = g + h.height > f - 8 && r.top - h.height - 4 > 8 ? r.top - h.height - 4 : g;
    d.style.left = `${m}px`, d.style.top = `${y}px`;
  }, [a, r, n]), /* @__PURE__ */ l(
    "ul",
    {
      ref: c,
      id: e,
      role: "listbox",
      "aria-label": t,
      className: "qz-suggest qz-panel-surface",
      style: { left: r.left, top: r.bottom + 4 },
      children: n.map((d, h) => /* @__PURE__ */ u(
        "li",
        {
          id: s(h),
          role: "option",
          "aria-selected": h === a,
          className: "qz-suggest-option",
          onMouseDown: (p) => p.preventDefault(),
          onMouseMove: () => {
            h !== a && i(h);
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
function fa(e) {
  return Ed(e) ? e : void 0;
}
function jt(e) {
  return `${e.workspaceId}:${e.path}`;
}
function kg(e) {
  const t = e.indexOf(":");
  return { workspaceId: Number(e.slice(0, t)), path: e.slice(t + 1) };
}
const yg = 300;
function wg(e, t) {
  const [n, a] = E(() => /* @__PURE__ */ new Map()), r = H(n), s = H(/* @__PURE__ */ new Map()), o = H(/* @__PURE__ */ new Map()), i = H(Vf());
  function c(z) {
    var C;
    const q = o.current.get(z);
    q !== void 0 && clearTimeout(q), o.current.delete(z), ms(i.current, z, (C = r.current.get(z)) == null ? void 0 : C.draft);
  }
  function d(z, q) {
    var v, R;
    const C = (v = r.current.get(z)) == null ? void 0 : v.draft, k = new Map(r.current);
    k.set(z, q(k.get(z) ?? {})), r.current = k, a(k);
    const N = (R = k.get(z)) == null ? void 0 : R.draft;
    N !== C && (N ? o.current.has(z) || o.current.set(z, setTimeout(() => c(z), yg)) : c(z));
  }
  function h(z, q, C) {
    var k;
    C !== void 0 && (((k = r.current.get(z)) == null ? void 0 : k.draft) ?? null) !== C || d(z, (N) => {
      const v = N.draft ?? N.saved, R = q && v ? { ...q, source: v.source, conflict: v.conflict } : q ?? void 0;
      return {
        ...N,
        draft: N.saving ? R : fa(R),
        didSave: !1,
        failure: q ? N.failure : void 0,
        failures: q ? N.failures : 0,
        recovered: q ? N.recovered : !1
      };
    });
  }
  function p(z, q) {
    d(z, (C) => C.draft ? { ...C, draft: { ...C.draft, source: q, conflict: !1 }, failure: void 0, failures: 0 } : C);
  }
  function f(z, q) {
    var k;
    if ((k = r.current.get(z)) != null && k.draft) return !1;
    const C = eg(Qf(i.current, z), q);
    return C ? (d(z, (N) => ({ ...N, draft: C, recovered: !0 })), !0) : (ms(i.current, z, null), !1);
  }
  function m(z, q) {
    var C;
    q && ((C = r.current.get(z)) == null ? void 0 : C.saved) === q && d(z, (k) => ({ ...k, saved: void 0 }));
  }
  async function g(z) {
    var R, D;
    const q = jt(z), C = (R = r.current.get(q)) == null ? void 0 : R.draft;
    if (!C || C.conflict || C.lineEnding === "mixed") return;
    const k = s.current.get(q);
    if (k) {
      k.next = C;
      return;
    }
    const N = { next: C };
    s.current.set(q, N), d(q, (_) => ({ ..._, saving: !0, didSave: !1, failure: void 0 }));
    const v = {
      write: (_, w, S) => Xo(e, z.workspaceId, z.path, _, w, S),
      read: () => en(e, z.workspaceId, z.path)
    };
    try {
      let _;
      for (; _ = N.next; ) {
        N.next = void 0;
        const w = await ng(v, _);
        if (w.kind === "conflict") {
          d(q, (j) => j.draft ? { ...j, draft: { ...j.draft, conflict: !0 } } : j);
          break;
        }
        if (w.kind === "failed") {
          d(q, (j) => ({ ...j, failure: w.failure, failures: (j.failures ?? 0) + 1 }));
          break;
        }
        const { saved: S } = w, B = (D = s.current.get(q)) == null ? void 0 : D.next;
        B && (N.next = { ...B, source: S.source }), d(q, (j) => ({
          ...j,
          saved: S,
          draft: fa(j.draft && { ...j.draft, source: S.source }),
          didSave: !0,
          failures: 0,
          recovered: !1
        })), t();
      }
    } finally {
      s.current.delete(q), d(q, (_) => ({ ..._, saving: !1, draft: fa(_.draft) }));
    }
  }
  function y() {
    for (const [z, q] of r.current)
      c(z), q.draft && !q.draft.conflict && !q.saving && g(kg(z));
  }
  const b = H(y);
  return b.current = y, V(() => {
    const z = () => {
      document.visibilityState === "hidden" && b.current();
    }, q = () => b.current(), C = (k) => {
      b.current(), [...r.current.values()].some((N) => N.draft || N.saving) && (k.preventDefault(), k.returnValue = "");
    };
    return document.addEventListener("visibilitychange", z), window.addEventListener("pagehide", q), window.addEventListener("beforeunload", C), () => {
      document.removeEventListener("visibilitychange", z), window.removeEventListener("pagehide", q), window.removeEventListener("beforeunload", C), b.current();
    };
  }, []), { edits: n, edit: h, rebase: p, recover: f, loaded: m, save: g };
}
function fn(e, t, n, a = n.length) {
  return {
    text: e.slice(0, t.start) + n + e.slice(t.end),
    caret: t.start + a
  };
}
const Pt = (e) => (t, n) => fn(t, n, e);
function xg(e, t) {
  const n = e.slice(0, t.start), a = n.lastIndexOf(`
`) + 1, r = n.slice(0, a), s = r === "" || !r.endsWith(`

`) ? `
` : "";
  let o = e.slice(t.end);
  o.startsWith(`
`) && (o = o.slice(1));
  const i = r + s + `---
`, c = o.startsWith(`
`);
  return { text: i + (c ? "" : `
`) + o, caret: i.length + (c ? 0 : 1) };
}
function Cs(e) {
  return String(e).padStart(2, "0");
}
function _g(e) {
  return `${e.getFullYear()}-${Cs(e.getMonth() + 1)}-${Cs(e.getDate())}`;
}
const Ns = [
  { id: "h1", label: "Heading 1", keywords: ["h1", "heading", "title"], apply: Pt("# ") },
  { id: "h2", label: "Heading 2", keywords: ["h2", "heading", "subtitle"], apply: Pt("## ") },
  { id: "h3", label: "Heading 3", keywords: ["h3", "heading"], apply: Pt("### ") },
  { id: "todo", label: "TODO", keywords: ["todo", "task", "checkbox", "checklist"], apply: Pt("- [ ] ") },
  { id: "bullet", label: "Bullet list", keywords: ["bullet", "list", "ul", "unordered"], apply: Pt("- ") },
  { id: "numbered", label: "Numbered list", keywords: ["numbered", "list", "ol", "ordered"], apply: Pt("1. ") },
  { id: "quote", label: "Quote", keywords: ["quote", "blockquote", "cite"], apply: Pt("> ") },
  { id: "code", label: "Code block", keywords: ["code", "fence", "snippet"], apply: (e, t) => fn(e, t, "```\n\n```", 4) },
  {
    id: "table",
    label: "Table",
    keywords: ["table", "grid"],
    apply: (e, t) => fn(e, t, `| Column | Column |
| --- | --- |
|  |  |
|  |  |`, 2)
  },
  { id: "divider", label: "Divider", keywords: ["divider", "rule", "hr", "line", "separator"], apply: xg },
  {
    id: "link",
    label: "Link to note",
    keywords: ["link", "note", "wikilink", "wiki"],
    apply: (e, t) => ({ ...fn(e, t, "[["), openWikilinkSuggest: !0 })
  },
  {
    id: "date",
    label: "Today's date",
    keywords: ["date", "today", "now"],
    apply: (e, t, n = /* @__PURE__ */ new Date()) => fn(e, t, _g(n))
  }
];
function Cg(e) {
  const t = e.trim().toLowerCase();
  if (!t) return [...Ns];
  const n = (a) => {
    const r = [a.label.toLowerCase(), ...a.label.toLowerCase().split(/\s+/), ...a.keywords];
    return r.some((s) => s.startsWith(t)) ? 0 : r.some((s) => s.includes(t)) ? 1 : 2;
  };
  return Ns.map((a, r) => ({ item: a, i: r, t: n(a) })).filter((a) => a.t < 2).sort((a, r) => a.t - r.t || a.i - r.i).map((a) => a.item);
}
function Ng(e, t) {
  if (t < 1 || t > e.length) return null;
  const n = e.lastIndexOf(`
`, t - 1) + 1, a = new RegExp("^([ \\t]*)\\/(\\p{L}*)$", "u").exec(e.slice(n, t));
  return a ? { query: a[2], range: { start: n + a[1].length, end: t } } : null;
}
const Eg = 256;
function Rg(e, t) {
  if (t < 2 || t > e.length) return null;
  const n = e.lastIndexOf("[[", t - 2);
  if (n < 0) return null;
  const a = e.slice(n + 2, t);
  return a.length > Eg || /[\][\r\n]/.test(a) ? null : { query: a, range: { start: n, end: t } };
}
function Ag(e, t) {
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
function Eo(e) {
  const t = e.replace(/\.md$/i, "");
  return t.slice(t.lastIndexOf("/") + 1);
}
function Sg(e, t, n = 20) {
  const a = t.toLowerCase(), r = [];
  return e.forEach((s, o) => {
    let i = -1;
    s.title.toLowerCase().startsWith(a) ? i = 0 : Eo(s.path).toLowerCase().startsWith(a) ? i = 1 : s.path.toLowerCase().includes(a) && (i = 2), i >= 0 && r.push({ note: s, tier: i, i: o });
  }), r.sort((s, o) => s.tier - o.tier || s.i - o.i), r.slice(0, n).map((s) => s.note);
}
function Tg(e, t, n = 20) {
  const a = e instanceof Map ? [...e.entries()] : Object.entries(e), r = t.toLowerCase(), s = [];
  for (const [o, i] of a) {
    const c = o.toLowerCase(), d = c.startsWith(r) ? 0 : c.includes(r) ? 1 : -1;
    d >= 0 && s.push({ tag: o, count: i, tier: d });
  }
  return s.sort((o, i) => o.tier - i.tier || i.count - o.count || (o.tag < i.tag ? -1 : o.tag > i.tag ? 1 : 0)), s.slice(0, n).map((o) => o.tag);
}
const Dg = 256;
function Mg(e) {
  return !!e && e.trim() === e && !/[|[\]\r\n]/.test(e) && e.length <= Dg;
}
function Ig(e, t) {
  const n = e.path.replace(/\.md$/i, ""), a = n.includes("/") ? [n, e.path] : [e.path];
  for (const r of [e.title, Eo(e.path), ...a])
    if (Mg(r) && t(r) === e.path) return r;
  return a[0];
}
function Fg(e, t) {
  const n = Rg(e, t);
  if (n) return { kind: "wikilink", ...n };
  const a = Ng(e, t);
  if (a) return { kind: "insert", ...a };
  const r = Ag(e, t);
  return r ? { kind: "tag", ...r } : null;
}
function Og(e, t) {
  let n = 0;
  for (; n < e.length && n < t.length && e[n] === t[n]; ) n++;
  let a = 0;
  for (; a < e.length - n && a < t.length - n && e[e.length - 1 - a] === t[t.length - 1 - a]; ) a++;
  return { start: n, end: e.length - a, insert: t.slice(n, t.length - a) };
}
function Lg(e, t, n) {
  const a = e.startsWith("]]", t.end) ? t.end + 2 : t.end;
  return { start: t.start, end: a, insert: `[[${n}]]` };
}
function $g(e, t) {
  return { start: e.start, end: e.end, insert: `#${t}` };
}
const Bg = { wikilink: "Notes to link", tag: "Tags", insert: "Insert" };
function Es({ notes: e, tagCounts: t, resolve: n, enabled: a }) {
  const s = `${cn()}-suggest`, o = H(null), [i, c] = E(null), [d, h] = E(0), p = H(null), f = H(!1), m = H(""), g = Oe(() => {
    m.current = "", c(null);
  }, []), y = Oe((_ = o.current) => {
    if (!_ || !a || f.current || _.readOnly) {
      c(null);
      return;
    }
    const w = _.selectionStart;
    if (w !== _.selectionEnd || _.ownerDocument.activeElement !== _) {
      c(null);
      return;
    }
    const S = Fg(_.value, w);
    if (!S) {
      p.current = null, c(null);
      return;
    }
    const B = p.current;
    if (B && B.kind === S.kind && B.start === S.range.start) {
      c(null);
      return;
    }
    p.current = null;
    const j = Pd(_, S.range.start), T = `${S.kind}:${S.range.start}:${S.query}`;
    T !== m.current && h(0), m.current = T, c({ ...S, anchor: j });
  }, [a]), b = Xe(() => {
    if (!i) return { options: [] };
    if (i.kind === "wikilink") {
      const w = Sg(e, i.query);
      return { notes: w, options: w.map((S) => ({ key: S.path, label: S.title || S.path, detail: S.path })) };
    }
    if (i.kind === "tag") {
      const w = Tg(t, i.query);
      return { tags: w, options: w.map((S) => ({ key: S, label: `#${S}`, detail: String(t.get(S) ?? "") })) };
    }
    const _ = Cg(i.query);
    return { inserts: _, options: _.map((w) => ({ key: w.id, label: w.label })) };
  }, [e, i, t]), z = !!i && b.options.length > 0, q = z ? Math.min(d, b.options.length - 1) : -1, C = Oe((_) => {
    var B, j, T;
    const w = o.current;
    if (!w || !i) return;
    const S = w.value;
    if (c(null), i.kind === "wikilink") {
      const M = (B = b.notes) == null ? void 0 : B[_];
      if (!M) return;
      const x = Ig(M, (A) => {
        var $;
        return (($ = n(A)) == null ? void 0 : $.path) ?? null;
      }), I = Lg(S, i.range, x);
      ra(w, I.start, I.end, I.insert);
    } else if (i.kind === "tag") {
      const M = (j = b.tags) == null ? void 0 : j[_];
      if (!M) return;
      const x = $g(i.range, M);
      ra(w, x.start, x.end, x.insert), p.current = { kind: "tag", start: i.range.start };
    } else {
      const M = (T = b.inserts) == null ? void 0 : T[_];
      if (!M) return;
      const x = M.apply(S, i.range), I = Og(S, x.text);
      ra(w, I.start, I.end, I.insert, x.caret);
    }
    y(w);
  }, [b, n, i, y]), k = Oe((_) => {
    if (_.nativeEvent.isComposing || !z) return !1;
    const w = b.options.length;
    return _.key === "ArrowDown" || _.key === "ArrowUp" ? (_.preventDefault(), h((q + (_.key === "ArrowDown" ? 1 : w - 1)) % w), !0) : (_.key === "Enter" || _.key === "Tab") && !_.shiftKey && !_.metaKey && !_.ctrlKey && !_.altKey ? (_.preventDefault(), C(q), !0) : _.key === "Escape" ? (_.preventDefault(), _.stopPropagation(), i && (p.current = { kind: i.kind, start: i.range.start }), c(null), !0) : !1;
  }, [q, b.options.length, z, C, i]), N = Oe((_) => {
    o.current = _;
  }, []), v = Oe((_) => y(_.currentTarget), [y]), R = Oe((_) => `${s}-${_}`, [s]), D = z && i ? {
    id: s,
    label: Bg[i.kind],
    options: b.options,
    active: q,
    anchor: i.anchor,
    optionId: R,
    onPick: C,
    onHover: h
  } : null;
  return {
    ref: N,
    onKeyDown: k,
    popup: D,
    close: g,
    /** Spread on the textarea, after the caller's own handlers are composed with `onKeyDown`. */
    textareaProps: {
      "aria-autocomplete": "list",
      "aria-controls": z ? s : void 0,
      "aria-activedescendant": z ? R(q) : void 0,
      onSelect: v,
      onInput: (_) => {
        _.nativeEvent.isComposing || y(_.currentTarget);
      },
      onScroll: () => {
        i && y();
      },
      onCompositionStart: () => {
        f.current = !0, c(null);
      },
      onCompositionEnd: (_) => {
        f.current = !1, y(_.currentTarget);
      }
    }
  };
}
const Pg = 3e3, Rs = typeof navigator < "u" && /Mac|iPhone|iPad/.test(navigator.platform), ga = [], Sa = 25, jg = 800, Ug = 5e4;
function As(e, t) {
  const n = t.split("/").slice(0, -1), a = n.map((r, s) => `${n.slice(0, s + 1).join("/")}/`);
  return [...e.filter((r) => !a.includes(r)), ...a].slice(-50);
}
function Wg(e, t, n) {
  const a = Pa(), [r, s] = E(null), [o, i] = E(null), [c, d] = E(null), [h, p] = E(0);
  V(() => {
    if (!t || !a) return;
    let m = !1, g, y, b;
    const z = async () => {
      try {
        const q = await Ae(Kn(e));
        if (m) return;
        const C = q.workspaces.filter((v) => v.workspace.companion), k = JSON.stringify(C);
        b !== k && (s(C), b = k);
        const N = C.find((v) => v.workspace.id === n);
        if (!q.available) throw new Error(q.error ?? "The Markdown index is unavailable.");
        if (N) {
          const v = `${N.workspace.id}:${N.index.indexedAt ?? ""}`;
          if (v !== y) {
            const R = await Ae(Go(e, N.workspace.id));
            if (m) return;
            i({ workspaceId: N.workspace.id, notes: R.notes }), y = v;
          }
        } else
          i(null);
        d(null);
      } catch (q) {
        m || d(Ce(q));
      } finally {
        m || (g = setTimeout(z, Pg));
      }
    };
    return z(), () => {
      m = !0, clearTimeout(g);
    };
  }, [t, e, h, a, n]);
  const f = r == null ? void 0 : r.find((m) => m.workspace.id === n);
  return {
    current: f,
    failure: c,
    workspaces: r,
    notes: f && (o == null ? void 0 : o.workspaceId) === f.workspace.id ? o.notes : null,
    refresh: () => p((m) => m + 1),
    visible: a
  };
}
function Hg({ api: e, active: t, workspaceId: n, request: a, preferences: r, onPreferencesChange: s, onSettings: o, onAskChat: i, onUnsavedChange: c, noteViewReset: d = 0 }) {
  var ct;
  const [h, p] = E(null), [f, m] = E(null);
  V(() => m(null), [r.noteView, d]);
  const [g, y] = E(""), [b, z] = E(null), [q, C] = E(null), [k, N] = E(null), [v, R] = E(null), D = H(null), [_, w] = E(!1), [S, B] = E(""), [j, T] = E(null), [M, x] = E(!1), I = H(!1), { workspaces: A, current: $, notes: J, failure: W, refresh: G, visible: he } = Wg(e, t, n), { edits: be, edit: ze, rebase: _e, recover: $e, loaded: De, save: Je } = wg(e, G), Be = [...be].filter(([, O]) => O.draft || O.saving).map(([O]) => O).join(`
`);
  V(() => c(new Set(Be ? Be.split(`
`) : [])), [c, Be]);
  const Pe = H(null), ye = H(null), F = H(null), ee = H(null), ie = H(r.noteFolders), pe = H(n), je = H("standard"), ae = r.noteFolders[String(n)] ?? nn, { limit: Ke } = ae, we = Xe(() => new Set(ae.pinned), [ae.pinned]), ve = Xe(() => new Set(ae.expanded), [ae.expanded]), Ve = Oo(g.trim().toLowerCase()), Me = Xe(() => v && J ? J.filter((O) => jt({ workspaceId: n ?? -1, path: O.path }) !== v) : J, [v, J, n]), He = Xe(() => Td(Me ?? ga, Ve, b), [Me, Ve, b]), Ze = Xe(() => Dd(J ?? ga), [J]), K = Xe(() => Md(Ze), [Ze]), Q = !!Ve || !!b, te = Xe(() => He.filter((O) => we.has(O.path)), [He, we]), X = Xe(() => He.filter((O) => !we.has(O.path)), [He, we]), fe = Xe(() => Cd(X.slice(0, Ke)), [X, Ke]), Ne = (ct = $ == null ? void 0 : $.index.writeBlocked) == null ? void 0 : ct.message;
  Jt(() => {
    ie.current = r.noteFolders, pe.current = n, r.noteWidth !== "full" && (je.current = r.noteWidth);
  }, [r.noteFolders, r.noteWidth, n]);
  const L = Oe((O, le) => {
    const ce = ie.current[O] ?? nn, P = le(ce);
    ie.current = { ...ie.current, [O]: P }, s({ noteFolders: { [O]: P } });
  }, [s]), se = Oe((O, le = !1) => {
    p(le ? jt(O) : null), N(null), L(O.workspaceId, (ce) => ({
      ...ce,
      lastNote: O.path,
      expanded: As(ce.expanded, O.path)
    }));
  }, [L]);
  if (V(() => {
    v && J && !J.some((O) => jt({ workspaceId: n ?? -1, path: O.path }) === v) && R(null);
  }, [v, J, n]), V(() => {
    var O, le;
    k && !k.undoing && !k.failure && ((le = ((O = D.current) == null ? void 0 : O.querySelector("button")) ?? D.current) == null || le.focus());
  }, [k == null ? void 0 : k.path, k == null ? void 0 : k.workspaceId]), V(() => {
    y(""), z(null), w(!1), B(""), T(null), p(null);
  }, [n]), V(() => {
    !t || !a || a.workspaceId !== n || a === ee.current || (ee.current = a, se(a), y(""), w(!1));
  }, [t, a, se, n]), V(() => {
    var O;
    _ && ((O = ye.current) == null || O.focus());
  }, [_]), V(() => {
    if (!t || !$) return;
    const O = (le) => {
      var P, ne, me, Ee;
      if (le.defaultPrevented || le.isComposing || le.altKey) return;
      const ce = le.target instanceof Element ? le.target : null;
      if (!(ce && ce !== document.body && !((ne = (P = Pe.current) == null ? void 0 : P.closest(".qz-app")) != null && ne.contains(ce)))) {
        if (le.key === "/" && !le.metaKey && !le.ctrlKey) {
          if (ce != null && ce.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
          le.preventDefault(), (me = F.current) == null || me.focus();
        }
        !le.shiftKey && le.key.toLowerCase() === "n" && (le.metaKey || le.ctrlKey) && !M && !Ne && (le.preventDefault(), w(!0), T(null), (Ee = ye.current) == null || Ee.focus());
      }
    };
    return document.addEventListener("keydown", O), () => document.removeEventListener("keydown", O);
  }, [t, M, $, Ne]), !A) return W ? /* @__PURE__ */ l(xe, { failure: W }) : /* @__PURE__ */ l(ht, { label: "Loading Workspaces…" });
  if (!$) return /* @__PURE__ */ u("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(xe, { failure: W }),
    /* @__PURE__ */ l(Ts, {}),
    /* @__PURE__ */ l(Jn, { onSettings: o, children: "Connect a Workspace, a folder of Markdown files, to browse and edit your notes." })
  ] });
  const ue = $.workspace.id, de = ae.lastNote ? { workspaceId: ue, path: ae.lastNote } : null, re = de ? jt(de) : "", ge = (O) => se({ workspaceId: ue, path: O }), Ie = r.folderAppearance[ue], We = Ie && Dt(Ie.color), ot = Ia($.index), zt = (O) => L(ue, (le) => ({
    ...le,
    expanded: le.expanded.includes(O) ? le.expanded.filter((ce) => ce !== O) : As(le.expanded, O)
  })), Ct = (O) => L(ue, (le) => ({
    ...le,
    pinned: le.pinned.includes(O) ? le.pinned.filter((ce) => ce !== O) : [...le.pinned, O].slice(0, Sa)
  })), at = () => L(ue, (O) => ({
    ...O,
    limit: Math.min(Ug, O.limit + nn.limit)
  })), Qe = (O, le, ce) => {
    const P = { workspaceId: ue, path: le.path };
    C({ key: jt(P), message: $d(le, ce) }), L(ue, (ne) => ({ ...ne, pinned: ne.pinned.map((me) => me === O ? le.path : me) })), se(P), G();
  }, pt = async () => {
    if (!(k != null && k.hash) || k.undoing) return;
    const O = k, le = k.hash;
    N({ ...O, undoing: !0, failure: void 0 });
    try {
      await Ae(Fa(e, O.workspaceId, O.path, le, null)), N(null), R(null);
      const ce = { workspaceId: O.workspaceId, path: O.path };
      C({ key: jt(ce), message: "Note restored." }), pe.current === O.workspaceId && se(ce), G();
    } catch (ce) {
      N({ ...O, undoing: !1, failure: Ce(ce) });
    }
  }, Nt = async () => {
    const O = S.trim(), le = O && (/\.md$/i.test(O) ? `${O.slice(0, -3)}.md` : `${O.replace(/\.+$/, "")}.md`);
    if (!(!le || I.current || Ne)) {
      I.current = !0, x(!0), T(null);
      try {
        const ce = await Ae(Ps(e, ue, le));
        pe.current === ue && (B(""), w(!1), R(null), (ie.current[ue] ?? nn).lastNote === ae.lastNote && se({ workspaceId: ue, path: ce.path }, !0)), G();
      } catch (ce) {
        pe.current === ue && T(Ce(ce));
      } finally {
        I.current = !1, x(!1);
      }
    }
  };
  return /* @__PURE__ */ u("section", { ref: Pe, className: "qz-stack qz-notes-view", "aria-label": "Notes", children: [
    /* @__PURE__ */ u("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ l(Ts, {}),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(di, { workspace: $.workspace, variant: "quiet", onAsk: () => i($.workspace, (de == null ? void 0 : de.path) ?? null) }),
        /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": _,
            "aria-keyshortcuts": "Meta+N Control+N",
            title: "New note (Cmd/Ctrl+N)",
            onClick: () => {
              w((O) => !O), T(null);
            },
            disabled: M || !!Ne,
            children: [
              /* @__PURE__ */ l(Y, { name: "plus" }),
              "New note"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ l(xe, { failure: W }),
    ot && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: ot }),
    (k == null ? void 0 : k.workspaceId) === ue && /* @__PURE__ */ u("div", { ref: D, className: "qz-notice qz-note-deleted", role: "status", tabIndex: -1, children: [
      /* @__PURE__ */ u("span", { children: [
        "Deleted ",
        /* @__PURE__ */ l("code", { className: "qz-mono", children: k.path }),
        ".",
        !k.hash && " It can’t be brought back from Quartizo."
      ] }),
      k.hash && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: k.undoing, onClick: () => void pt(), children: "Undo" }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss",
          onClick: () => N(null),
          children: /* @__PURE__ */ l(Y, { name: "close" })
        }
      ),
      /* @__PURE__ */ l(xe, { failure: k.failure ?? null })
    ] }),
    _ && /* @__PURE__ */ u("form", { className: "qz-note-create qz-panel-surface", onSubmit: (O) => {
      O.preventDefault(), Nt();
    }, children: [
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Note path",
        /* @__PURE__ */ l(
          "input",
          {
            ref: ye,
            className: "qz-input",
            value: S,
            placeholder: "folder/note-name",
            "aria-describedby": "qz-note-path-hint",
            disabled: M,
            onChange: (O) => B(O.target.value),
            required: !0
          }
        )
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !S.trim() || M || !!Ne, children: "Create note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: M, onClick: () => w(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l("p", { id: "qz-note-path-hint", className: "qz-muted qz-note-message", children: "Folders are created as needed, and .md is added if you leave it off." }),
      /* @__PURE__ */ l(xe, { failure: j })
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-notes-layout", "data-note-open": de ? "" : void 0, children: [
      de && /* @__PURE__ */ u(
        "button",
        {
          type: "button",
          className: "qz-button qz-notes-back",
          "data-variant": "quiet",
          onClick: () => L(ue, (O) => ({ ...O, lastNote: null })),
          children: [
            /* @__PURE__ */ l(Y, { name: "back" }),
            "All notes"
          ]
        }
      ),
      /* @__PURE__ */ u("aside", { className: "qz-note-browser qz-panel-surface", "aria-label": "Notes browser", children: [
        /* @__PURE__ */ u("h3", { className: "qz-note-browser-heading", children: [
          We && /* @__PURE__ */ l("span", { className: "qz-folder-dot", "aria-hidden": "true", style: { backgroundColor: We } }),
          /* @__PURE__ */ l("span", { className: "qz-note-browser-icon", "aria-hidden": "true", style: { color: We }, children: (Ie == null ? void 0 : Ie.emoji) || /* @__PURE__ */ l(Y, { name: "folder" }) }),
          $.workspace.name
        ] }),
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          "Search notes",
          /* @__PURE__ */ l(
            "input",
            {
              ref: F,
              type: "search",
              className: "qz-input",
              value: g,
              placeholder: "Title or path (press / to focus)",
              "aria-keyshortcuts": "/",
              onChange: (O) => y(O.target.value)
            }
          )
        ] }),
        (K.length > 0 || b) && /* @__PURE__ */ u("section", { className: "qz-note-tag-filter", "aria-labelledby": "qz-note-tags", children: [
          /* @__PURE__ */ l("h4", { id: "qz-note-tags", className: "qz-note-browser-section", children: "Tags" }),
          /* @__PURE__ */ u("div", { className: "qz-note-tag-row", children: [
            /* @__PURE__ */ u("label", { className: "qz-field", children: [
              /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: "Filter by tag" }),
              /* @__PURE__ */ u("select", { className: "qz-input", value: b ?? "", onChange: (O) => z(O.target.value || null), children: [
                /* @__PURE__ */ l("option", { value: "", children: "All tags" }),
                b && !Ze.has(b) && /* @__PURE__ */ u("option", { value: b, children: [
                  "#",
                  b,
                  " (0)"
                ] }),
                K.map((O) => /* @__PURE__ */ u("option", { value: O, children: [
                  "#",
                  O,
                  " (",
                  Ze.get(O),
                  ")"
                ] }, O))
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
                onClick: () => z(null),
                children: /* @__PURE__ */ l(Y, { name: "close" })
              }
            )
          ] })
        ] }),
        J === null && !W && /* @__PURE__ */ l(ht, { label: "Loading notes…" }),
        J !== null && He.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: Q ? "No notes match your search." : $.index.state === "scanning" ? "Indexing notes…" : "No notes in this Workspace yet." }),
        te.length > 0 && /* @__PURE__ */ u("section", { className: "qz-note-pins", "aria-labelledby": "qz-pinned-notes", children: [
          /* @__PURE__ */ l("h4", { id: "qz-pinned-notes", className: "qz-note-browser-section", children: "Pinned" }),
          /* @__PURE__ */ l("ul", { className: "qz-note-tree", children: te.map((O) => /* @__PURE__ */ l(Ro, { note: O, icon: "pin", selected: de == null ? void 0 : de.path, onOpen: ge }, O.path)) })
        ] }),
        X.length > 0 && te.length > 0 && /* @__PURE__ */ l("h4", { className: "qz-note-browser-section", children: Q ? "Results" : "All notes" }),
        X.length > 0 && /* @__PURE__ */ l(
          Ao,
          {
            branch: fe,
            prefix: "",
            selected: de == null ? void 0 : de.path,
            searching: Q,
            expanded: ve,
            onOpen: ge,
            onToggle: zt
          },
          Q ? "search" : "browse"
        ),
        X.length > Ke && /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            onClick: at,
            children: [
              "Show more notes (",
              Math.min(Ke, X.length),
              " of ",
              X.length,
              " shown)"
            ]
          }
        )
      ] }),
      de ? /* @__PURE__ */ l(
        Gg,
        {
          api: e,
          active: t,
          location: de,
          edits: be.get(re),
          onDraft: (O, le) => ze(re, O, le),
          onLoaded: (O) => De(re, O),
          onRecover: (O) => $e(re, O),
          onRebase: (O) => _e(re, O),
          onSave: () => {
            Ne || Je(de);
          },
          writeBlocked: !!Ne,
          notes: J ?? ga,
          tagCounts: Ze,
          columns: $.workspace.columns,
          onOpen: ge,
          onTag: (O) => z(O),
          onWritten: G,
          initialNotice: (q == null ? void 0 : q.key) === re ? q.message : void 0,
          onMoved: (O, le) => Qe(de.path, O, le),
          historyOn: $.workspace.keepHistory !== !1,
          onDeleted: (O) => {
            O && (N({ workspaceId: ue, path: de.path, hash: O.hash }), R(re)), p(null), C(null), L(ue, (le) => ({ ...le, lastNote: null, pinned: le.pinned.filter((ce) => ce !== de.path) })), G();
          },
          loadBacklinks: t && he,
          indexRevision: $.index.indexedAt,
          view: h === re ? "raw" : f ?? r.noteView,
          focusEditor: h === re,
          width: r.noteWidth,
          pinned: we.has(de.path),
          pinLimitReached: ae.pinned.length >= Sa,
          onPin: () => Ct(de.path),
          onViewChange: (O) => {
            p(null), m(O);
          },
          onWidthChange: () => s({ noteWidth: r.noteWidth === "full" ? je.current : "full" })
        },
        re
      ) : /* @__PURE__ */ u("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(Y, { name: "note" }) }),
        /* @__PURE__ */ l("h3", { children: "Open a note" }),
        /* @__PURE__ */ l("p", { children: "Choose one from the list, or start a new one." }),
        /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-button",
            disabled: M || !!Ne,
            onClick: () => {
              w(!0), T(null);
            },
            children: [
              /* @__PURE__ */ l(Y, { name: "plus" }),
              "Create a note"
            ]
          }
        )
      ] })
    ] })
  ] });
}
const Ss = 1 << 20;
function Kg(e) {
  return e.length > Ss / 4 && new TextEncoder().encode(e).length > Ss;
}
function Ts() {
  return /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Notes" }) });
}
function Ro({ note: e, icon: t = "note", selected: n, onOpen: a }) {
  return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ u(
    "button",
    {
      type: "button",
      "aria-current": e.path === n ? "true" : void 0,
      title: e.path,
      onClick: () => a(e.path),
      children: [
        /* @__PURE__ */ l(Y, { name: t }),
        e.title
      ]
    }
  ) });
}
function Ao({ branch: e, prefix: t, selected: n, searching: a, expanded: r, onOpen: s, onToggle: o }) {
  return /* @__PURE__ */ u("ul", { className: "qz-note-tree", children: [
    [...e.folders].map(([i, c]) => {
      const d = `${t}${i}/`;
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ u("details", { open: a || r.has(d), children: [
        /* @__PURE__ */ u("summary", { title: i, onClick: (h) => {
          a || (h.preventDefault(), o(d));
        }, children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", children: /* @__PURE__ */ l(Y, { name: "down" }) }),
          /* @__PURE__ */ l(Y, { name: "folder" }),
          /* @__PURE__ */ l("span", { className: "qz-note-tree-name", children: i })
        ] }),
        /* @__PURE__ */ l(
          Ao,
          {
            branch: c,
            prefix: d,
            selected: n,
            searching: a,
            expanded: r,
            onOpen: s,
            onToggle: o
          }
        )
      ] }) }, d);
    }),
    e.notes.map((i) => /* @__PURE__ */ l(Ro, { note: i, selected: n, onOpen: s }, i.path))
  ] });
}
function Jg(e) {
  for (let t = e.parentElement; t; t = t.parentElement) {
    const { overflowY: n } = getComputedStyle(t);
    if ((n === "auto" || n === "scroll") && t.scrollHeight > t.clientHeight) return t;
  }
  return null;
}
function Zg(e) {
  if (!e) return 0;
  const t = Jg(e), n = t ? t.getBoundingClientRect().top : 0;
  if (e.getBoundingClientRect().top >= n) return 0;
  for (const a of e.querySelectorAll("[data-block-start]"))
    if (a.getBoundingClientRect().bottom > n + 1) return Number(a.dataset.blockStart) || 0;
  return 0;
}
function Gg({ api: e, active: t, location: n, edits: a, onDraft: r, onLoaded: s, onRecover: o, onRebase: i, onSave: c, writeBlocked: d, notes: h, tagCounts: p, columns: f, onOpen: m, onTag: g, onMoved: y, onDeleted: b, historyOn: z, onWritten: q, initialNotice: C, loadBacklinks: k, indexRevision: N, view: v, focusEditor: R, width: D, pinned: _, pinLimitReached: w, onPin: S, onViewChange: B, onWidthChange: j }) {
  const { workspaceId: T, path: M } = n, { draft: x, saved: I, saving: A } = a ?? {}, [$, J] = E(null), W = v === "rendered", [G, he] = E(C ?? ""), [be, ze] = E(null), [_e, $e] = E(!1), [De, Je] = E(!1), [Be, Pe] = E(!1), [ye, F] = E(null), [ee, ie] = E(null), [pe, je] = E(null), [ae, Ke] = E(!1), [we, ve] = E(!1), [Ve, Me] = E(!1), [He, Ze] = E(!1), [K, Q] = E(null), [te, X] = E(null), [fe, Ne] = E(!1), [L, se] = E(null), [ue, de] = E(!1), [re, ge] = E(!1), [Ie, We] = E(null), ot = H(!1), zt = H(null), Ct = () => {
    var U;
    return ((U = zt.current) == null ? void 0 : U.querySelector(".qz-menu-trigger")) ?? null;
  }, at = H(null), Qe = H(null), pt = H(null), Nt = H(null), ct = !!x, O = x ?? I ?? $, le = O == null ? void 0 : O.text, ce = _e || De || d || (O == null ? void 0 : O.lineEnding) === "mixed", P = d ? "Quartizo can’t write to this Workspace right now." : (O == null ? void 0 : O.lineEnding) === "mixed" ? "This note has mixed line endings and opens read-only." : _e || De ? "Loading the note…" : null, ne = pe && le !== void 0 ? Ad(pe, le) : "", me = (pe == null ? void 0 : pe.original) ?? le, Ee = !ce && !pe, Fe = Xe(() => Uf(h), [h]), Ue = Xe(
    () => W && me !== void 0 ? Jf(me, Fe, { editable: !ce }) : [],
    [W, me, Fe, ce]
  ), rt = Es({ notes: h, tagCounts: p, resolve: Fe, enabled: !ce }), Et = Es({ notes: h, tagCounts: p, resolve: Fe, enabled: !ce }), Gt = `qz-note-column qz-note-column-${D}`, Rn = `Up to ${Sa} notes can be pinned per Workspace. Unpin one first.`;
  Jt(() => {
    var qe;
    const U = pt.current;
    if (!U) return;
    pt.current = null;
    const oe = ((qe = at.current) == null ? void 0 : qe.querySelector(U)) ?? at.current;
    oe == null || oe.focus({ preventScroll: !0 });
  }, [Ue, pe]), Jt(() => {
    var oe, qe;
    const U = Nt.current;
    if (!(!U || !O)) {
      if (U.target === "raw" && !W && Qe.current)
        Nt.current = null, Ud(Qe.current, U.line);
      else if (U.target === "rendered" && W && at.current && Ue.length) {
        Nt.current = null;
        const et = Ue[Id(Ue, U.line)];
        (et == null ? void 0 : et.start) !== void 0 && ((qe = (oe = at.current.querySelector(`[data-block-start="${et.start}"]`)) == null ? void 0 : oe.scrollIntoView) == null || qe.call(oe, { block: "start" }));
      }
    }
  }, [Ue, O, W]), V(() => {
    const U = t && !ot.current;
    if (ot.current = t, !t || ct || A) return;
    if (I && !U && $) {
      J(I), s(I);
      return;
    }
    let oe = !1;
    return $e(!0), ze(null), Ae(en(e, T, M)).then((qe) => {
      if (oe) return;
      const et = bn(qe);
      J(et), s(I), o(et), (O == null ? void 0 : O.source.hash) !== qe.hash && je(null);
    }).catch((qe) => {
      oe || ze(Ce(qe));
    }).finally(() => {
      oe || $e(!1);
    }), () => {
      oe = !0, $e(!1);
    };
  }, [t, e, ct, M, A, T]), V(() => {
    if (!k || N == null) return;
    let U = !1;
    return Ae(Yo(e, T, M)).then((oe) => {
      U || (F(oe), ie(null));
    }).catch((oe) => {
      U || (F(null), ie(Ce(oe)));
    }), () => {
      U = !0;
    };
  }, [e, N, k, M, T]);
  const qt = (a == null ? void 0 : a.failures) ?? 0;
  V(() => {
    if (!x && Be && Pe(!1), Be || !x || x.conflict || ce || A || pe) return;
    if (!t) {
      qt || c();
      return;
    }
    const U = window.setTimeout(c, qt ? tg(qt) : jg);
    return () => window.clearTimeout(U);
  }, [t, x, ce, A, qt, pe, Be]);
  const dn = H(c);
  dn.current = c;
  const Ge = H(!1);
  Ge.current = !!x && !x.conflict && !ce && !A, V(() => () => {
    Ge.current && dn.current();
  }, []);
  const Re = async () => {
    We(null);
    try {
      se(bn(await Ae(en(e, T, M))).text);
    } catch (U) {
      We(Ce(U));
    }
  }, st = async () => {
    if (!re) {
      ge(!0), We(null);
      try {
        i(await Ae(en(e, T, M))), de(!1), se(null), c();
      } catch (U) {
        We(Ce(U));
      } finally {
        ge(!1);
      }
    }
  }, An = async () => {
    if (!x || re) return;
    ge(!0), We(null);
    const U = ag(M, new Set(h.map((oe) => oe.path)));
    try {
      await Ae(Ps(e, T, U, _a(x))), r(null, x), q(), m(U);
    } catch (oe) {
      We(Ce(oe));
    } finally {
      ge(!1);
    }
  }, Yt = async (U = !1, oe = "Note reloaded.") => {
    if (!(_e || A || De)) {
      if (x && !U) {
        Pe(!0);
        return;
      }
      Pe(!1), Je(!0), ze(null), he("");
      try {
        J(bn(await Ae(en(e, T, M)))), r(null, x ?? null), s(I), je(null), Ne(!1), he(oe);
      } catch (qe) {
        ze(Ce(qe));
      } finally {
        Je(!1);
      }
    }
  }, Ft = (U) => {
    !O || ce || U === O.text || (he(""), r({ ...O, text: U }));
  }, Ot = (U, oe) => {
    if (ce || pe || !O) return;
    const qe = Rd(O.text, U, oe);
    qe && je(qe);
  }, Xt = (U, oe = !0) => {
    pe && (U ? Ft(pe.original) : ce || c(), oe && (pt.current = `[data-edit-start="${pe.start}"]`), je(null));
  }, er = (U) => {
    if (U !== v) {
      const oe = W ? Zg(at.current) : Qe.current ? jd(Qe.current) : 0;
      Nt.current = oe > 0 ? { line: oe, target: U } : null;
    }
    pe ? Xt(!1, !1) : ce || c(), U === "rendered" && X(null), B(U);
  }, tr = () => {
    if (!O) return;
    const U = Qe.current, oe = U && !W ? U.value.slice(U.selectionStart, U.selectionEnd) : "";
    W && er("raw"), X((qe) => ({ token: ((qe == null ? void 0 : qe.token) ?? 0) + 1, initial: qe ? qe.initial : oe.includes(`
`) ? "" : oe }));
  }, So = (U) => {
    q(), U ? (Ke(!1), X(null), b()) : Yt(!0, "Version restored.");
  }, To = async () => {
    if (!O || He) return;
    const U = O.source.hash;
    Ze(!0), Q(null);
    try {
      const oe = await Ae(ul(e, T, M, U));
      Me(!1), Ke(!1), X(null), q(), b({ hash: oe.restorable ? U : null });
    } catch (oe) {
      const qe = Ce(oe);
      qe.code === "conflict" ? (Me(!1), Ne(!0)) : Q(qe);
    } finally {
      Ze(!1);
    }
  }, Vt = x ? "Wait for your changes to save first" : P;
  return /* @__PURE__ */ u("section", { className: "qz-note-editor qz-panel-surface", "aria-label": "Note editor", onKeyDown: (U) => {
    if (!(U.defaultPrevented || U.nativeEvent.isComposing || U.altKey || U.shiftKey) && (U.metaKey || U.ctrlKey) && U.key.toLowerCase() === "f") {
      if (U.target instanceof Element && U.target.closest("dialog,[role=dialog],[role=alertdialog],.qz-note-history")) return;
      U.preventDefault(), tr();
    }
  }, children: [
    /* @__PURE__ */ u("div", { ref: zt, className: "qz-toolbar qz-note-toolbar", children: [
      /* @__PURE__ */ u("div", { className: "qz-note-toolbar-file", children: [
        _ && /* @__PURE__ */ u("span", { className: "qz-note-pinned-mark", title: "Pinned", children: [
          /* @__PURE__ */ l(Y, { name: "pin" }),
          /* @__PURE__ */ l("span", { className: "qz-visually-hidden", children: "Pinned" })
        ] }),
        /* @__PURE__ */ l("code", { className: "qz-mono qz-path", title: M, children: M }),
        /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message qz-note-save-status", role: "status", children: A ? "Saving…" : x ? x.conflict || a != null && a.failure ? "Not saved" : "Edited" : G || (a != null && a.didSave ? "Saved" : "") })
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-actions", role: "group", "aria-label": "Note actions", children: [
        /* @__PURE__ */ l(
          Lo,
          {
            segments: [{ key: "rendered", label: "Rendered" }, { key: "raw", label: "Raw" }],
            value: v,
            onChange: (U) => er(U),
            ariaLabel: "Note view",
            collapse: !1
          }
        ),
        /* @__PURE__ */ l(Ba, { label: "More note actions", children: (U) => /* @__PURE__ */ u(ke, { children: [
          /* @__PURE__ */ u(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              "aria-pressed": _,
              "aria-disabled": !_ && w ? !0 : void 0,
              title: !_ && w ? Rn : void 0,
              onClick: () => {
                (_ || !w) && (U(), S());
              },
              children: [
                /* @__PURE__ */ l(Y, { name: "pin" }),
                _ ? "Unpin note" : "Pin note"
              ]
            }
          ),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              "aria-pressed": D === "full",
              onClick: () => {
                U(), j();
              },
              children: "Full width"
            }
          ),
          /* @__PURE__ */ u(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              "aria-label": "Find in note",
              "aria-keyshortcuts": "Meta+F Control+F",
              disabled: !O,
              onClick: () => {
                U(), tr();
              },
              children: [
                /* @__PURE__ */ l(Y, { name: "search" }),
                "Find in note",
                /* @__PURE__ */ u("span", { className: "qz-menu-shortcut", children: [
                  Rs ? "⌘" : "Ctrl+",
                  "F"
                ] })
              ]
            }
          ),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              "aria-pressed": ae,
              disabled: !O,
              onClick: () => {
                U(), Ke((oe) => !oe);
              },
              children: "History"
            }
          ),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              "aria-disabled": Vt ? !0 : void 0,
              title: Vt ?? void 0,
              disabled: !O,
              onClick: () => {
                Vt || (U(), ve(!0));
              },
              children: "Rename or move…"
            }
          ),
          /* @__PURE__ */ u(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              disabled: _e || A || De,
              onClick: () => {
                U(), Yt();
              },
              children: [
                /* @__PURE__ */ l(Y, { name: "refresh" }),
                "Reload from disk"
              ]
            }
          ),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button qz-destructive",
              "data-variant": "quiet",
              "aria-disabled": Vt ? !0 : void 0,
              title: Vt ?? void 0,
              disabled: !O,
              onClick: () => {
                Vt || (U(), Q(null), Me(!0));
              },
              children: "Delete…"
            }
          )
        ] }) }),
        (x || pe) && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: !!(x != null && x.conflict) || ce,
            onClick: () => {
              var U;
              pe ? Xt(!1) : (c(), (U = Qe.current) == null || U.blur());
            },
            children: "Done"
          }
        )
      ] })
    ] }),
    Be && x && /* @__PURE__ */ u(it, { label: "Replace unsaved draft", onCancel: () => Pe(!1), children: [
      /* @__PURE__ */ l("p", { children: "Replace your unsaved draft with the version on disk?" }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void Yt(!0), children: "Replace draft" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => Pe(!1), children: "Keep draft" })
      ] })
    ] }),
    Ve && O && /* @__PURE__ */ u(it, { label: "Delete note", onCancel: () => Me(!1), children: [
      /* @__PURE__ */ u("p", { children: [
        "Delete ",
        /* @__PURE__ */ l("code", { className: "qz-mono", children: M }),
        "? ",
        z ? Kg(O.text) ? "This note is too large for note history (over 1 MiB), so this can’t be undone." : "You can undo it right after." : "Note history is off for this Workspace, so this can’t be undone."
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", disabled: He, onClick: () => void To(), children: "Delete note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: He, onClick: () => Me(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l(xe, { failure: K })
    ] }),
    we && O && /* @__PURE__ */ l(
      Yf,
      {
        api: e,
        workspaceId: T,
        path: M,
        hash: O.source.hash,
        onClose: () => ve(!1),
        onMoved: (U, oe) => {
          ve(!1), y(U, oe);
        }
      }
    ),
    /* @__PURE__ */ l(xe, { failure: be ?? (a == null ? void 0 : a.failure) ?? null }),
    _e && !O && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading note…" }),
    (a == null ? void 0 : a.failure) && x && !x.conflict && !A && /* @__PURE__ */ u("div", { className: "qz-notice", role: "alert", children: [
      "Your changes aren’t saved yet. Quartizo will try again by itself.",
      " ",
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: ce || !!pe, onClick: c, children: "Retry now" })
    ] }),
    (a == null ? void 0 : a.recovered) && x && /* @__PURE__ */ u("div", { className: "qz-notice", role: "status", children: [
      "Your unsaved changes from before were put back",
      x.conflict ? "." : " and will be saved."
    ] }),
    (x == null ? void 0 : x.conflict) && /* @__PURE__ */ u("div", { className: "qz-notice", role: "alert", children: [
      /* @__PURE__ */ l("p", { children: "The note changed on disk while you were editing. Your draft is still here." }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: re, onClick: () => void Re(), children: "Compare" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: re || ce, onClick: () => void An(), children: "Save as new note" }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-destructive",
            disabled: re || ce,
            onClick: () => {
              We(null), de(!0);
            },
            children: "Overwrite…"
          }
        )
      ] }),
      /* @__PURE__ */ l(xe, { failure: Ie })
    ] }),
    L !== null && x && /* @__PURE__ */ u(it, { label: "Your draft and the note on disk", onCancel: () => se(null), children: [
      /* @__PURE__ */ l("p", { children: "Lines removed are only on disk. Lines added are only in your draft." }),
      /* @__PURE__ */ l(Wa, { oldText: L, newText: x.text, label: M, height: 320 }),
      /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => se(null), children: "Close" }) })
    ] }),
    ue && (x == null ? void 0 : x.conflict) && /* @__PURE__ */ u(it, { label: "Overwrite the note on disk", onCancel: () => de(!1), children: [
      /* @__PURE__ */ l("p", { children: "Replace the version on disk with your draft? The changes made on disk will be lost." }),
      /* @__PURE__ */ u("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", disabled: re, onClick: () => void st(), children: "Overwrite" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: re, onClick: () => de(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l(xe, { failure: Ie })
    ] }),
    fe && !(x != null && x.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Reload from disk, then try again." }),
    (O == null ? void 0 : O.lineEnding) === "mixed" && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: "This note has mixed line endings and opens read-only to preserve them." }),
    /* @__PURE__ */ u("div", { className: "qz-note-split", "data-side": ae && O ? "" : void 0, children: [
      /* @__PURE__ */ u("div", { className: "qz-note-main", children: [
        O && W && /* @__PURE__ */ l("div", { className: Gt, children: /* @__PURE__ */ l(
          fg,
          {
            api: e,
            workspaceId: T,
            path: M,
            hash: O.source.hash,
            locked: ct || !!pe,
            writeProblem: P,
            columns: f,
            onConflict: () => Ne(!0),
            onWritten: () => {
              q(), Yt(!0, "Properties saved.");
            }
          }
        ) }),
        O && (W ? /* @__PURE__ */ u(
          "div",
          {
            ref: at,
            className: `qz-notes-rendered qz-note-headings ${Gt}`,
            "aria-label": "Markdown preview",
            tabIndex: -1,
            onClick: (U) => {
              if (!(U.target instanceof Element)) return;
              const oe = U.target.closest("button.qz-tag[data-tag]");
              if (oe != null && oe.dataset.tag) {
                g(oe.dataset.tag);
                return;
              }
              const qe = U.target.closest("button.qz-wikilink[data-note-path]"), et = qe == null ? void 0 : qe.dataset.notePath;
              et && h.some((Te) => Te.path === et) && m(et);
              const Lt = U.target.closest("input.qz-note-task-checkbox[data-note-task-line]");
              if (Lt && !ce) {
                let Te = Number(Lt.dataset.noteTaskLine);
                pe && Te >= pe.end && (Te += ne.split(`
`).length - (pe.end - pe.start));
                const ft = Nd(O.text, Te, Lt.checked);
                ft !== O.text && (pt.current = `input[data-note-task-line="${Te}"]`, je(null), Ft(ft), c());
              }
            },
            children: [
              !Ue.length && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No content yet." }),
              Ue.map(({ html: U, start: oe, end: qe }, et) => {
                if (pe && oe === pe.start)
                  return /* @__PURE__ */ u("div", { className: "qz-note-block-editor", "data-block-start": oe, onBlur: (Te) => {
                    const ft = Te.relatedTarget;
                    ft === Ct() || fr(ft) || ft instanceof Node && Te.currentTarget.contains(ft) || (Et.close(), Xt(!1, !1));
                  }, children: [
                    /* @__PURE__ */ l(
                      "textarea",
                      {
                        ref: Et.ref,
                        "aria-label": "Block Markdown",
                        className: "qz-input qz-note-block-text",
                        autoFocus: !0,
                        spellCheck: !1,
                        rows: Math.max(2, (qe ?? oe + 1) - oe),
                        readOnly: ce,
                        value: ne,
                        ...Et.textareaProps,
                        onChange: (Te) => Ft(Sd(pe, Te.target.value)),
                        onKeyDown: (Te) => {
                          Et.onKeyDown(Te) || Te.nativeEvent.isComposing || (Te.key === "Escape" || Te.key === "Enter" && (Te.metaKey || Te.ctrlKey)) && (Te.preventDefault(), Te.stopPropagation(), Xt(Te.key === "Escape"));
                        }
                      }
                    ),
                    Et.popup && /* @__PURE__ */ l(_s, { ...Et.popup }),
                    /* @__PURE__ */ u("div", { className: "qz-actions", children: [
                      /* @__PURE__ */ u("span", { className: "qz-muted qz-note-message qz-block-hint", children: [
                        "Esc to cancel · ",
                        Rs ? "⌘" : "Ctrl",
                        "+Enter for Done"
                      ] }),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          onMouseDown: (Te) => Te.preventDefault(),
                          onClick: () => Xt(!1),
                          children: "Done"
                        }
                      ),
                      /* @__PURE__ */ l(
                        "button",
                        {
                          type: "button",
                          className: "qz-button",
                          "data-variant": "quiet",
                          onMouseDown: (Te) => Te.preventDefault(),
                          onClick: () => Xt(!0),
                          children: "Cancel"
                        }
                      )
                    ] })
                  ] }, et);
                const Lt = Ee && oe !== void 0 && qe !== void 0;
                return /* @__PURE__ */ u("div", { className: "qz-note-block", "data-block-start": oe, children: [
                  /* @__PURE__ */ l(
                    "div",
                    {
                      className: Lt ? "qz-note-block-content" : void 0,
                      onDoubleClick: Lt ? (Te) => {
                        var ft;
                        Te.target instanceof Element && Te.target.closest("a, button, input, summary") || ((ft = window.getSelection()) == null || ft.removeAllRanges(), Ot(oe, qe));
                      } : void 0,
                      dangerouslySetInnerHTML: { __html: U }
                    }
                  ),
                  Lt && /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button qz-note-edit-block",
                      "data-edit-start": oe,
                      "aria-label": `Edit block at line ${oe + 1}`,
                      title: "Edit block (or double-click it)",
                      onClick: () => Ot(oe, qe),
                      children: /* @__PURE__ */ l(Y, { name: "edit" })
                    }
                  )
                ] }, et);
              })
            ]
          }
        ) : /* @__PURE__ */ u(ke, { children: [
          te && /* @__PURE__ */ l("div", { className: Gt, children: /* @__PURE__ */ l(
            Kd,
            {
              text: O.text,
              textarea: Qe,
              canReplace: !ce,
              initialQuery: te.initial,
              focusToken: te.token,
              onReplace: Ft,
              onClose: () => X(null)
            }
          ) }),
          /* @__PURE__ */ u("label", { className: `qz-field qz-note-source ${Gt}`, children: [
            "Note Markdown",
            /* @__PURE__ */ l(
              "textarea",
              {
                ref: (U) => {
                  Qe.current = U, rt.ref(U);
                },
                autoFocus: R,
                className: "qz-input qz-note-text",
                spellCheck: !1,
                value: O.text,
                readOnly: ce,
                ...rt.textareaProps,
                onChange: (U) => Ft(U.target.value),
                onKeyDown: (U) => {
                  rt.onKeyDown(U);
                },
                onBlur: (U) => {
                  rt.close(), !ce && U.relatedTarget !== Ct() && !fr(U.relatedTarget) && !(U.relatedTarget instanceof Element && U.relatedTarget.closest(".qz-find-bar")) && c();
                }
              }
            )
          ] }),
          rt.popup && /* @__PURE__ */ l(_s, { ...rt.popup })
        ] })),
        O && (ee || !!(ye != null && ye.notes.length)) && /* @__PURE__ */ u("section", { className: "qz-note-backlinks", "aria-label": "Backlinks", children: [
          /* @__PURE__ */ l("h3", { children: "Backlinks" }),
          /* @__PURE__ */ l(xe, { failure: ee }),
          ye && /* @__PURE__ */ l("ul", { children: ye.notes.map((U) => /* @__PURE__ */ l("li", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-wikilink", title: U.path, onClick: () => m(U.path), children: U.title }) }, U.path)) }),
          (ye == null ? void 0 : ye.truncated) && /* @__PURE__ */ u("p", { className: "qz-muted", children: [
            "Only the first ",
            ye.notes.length,
            " backlinks are shown."
          ] })
        ] })
      ] }),
      ae && O && /* @__PURE__ */ l(
        Yd,
        {
          api: e,
          workspaceId: T,
          path: M,
          currentContent: _a(O),
          currentHash: O.source.hash,
          hasDraft: ct,
          writeProblem: P,
          onRestored: So,
          onConflict: () => Ne(!0),
          onClose: () => {
            var U;
            Ke(!1), (U = Ct()) == null || U.focus();
          }
        }
      )
    ] })
  ] });
}
function Yg(e, t) {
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
function Xg(e) {
  const t = !e.companion;
  return {
    checked: e.keepHistory !== !1,
    disabled: t,
    reason: t ? "Note history only applies to folders included in Tasks, Notes, and TODOs." : null
  };
}
const Vg = [
  ["Indigo", "#6757c7"],
  ["Blue", "#19589f"],
  ["Teal", "#147864"],
  ["Rose", "#ad3563"]
];
function Qg(e, t) {
  const n = document.createElement("canvas");
  n.width = n.height = 1;
  const a = n.getContext("2d", { willReadFrequently: !0 });
  if (!a) return null;
  a.fillStyle = t, a.fillRect(0, 0, 1, 1);
  const [r, s, o] = a.getImageData(0, 0, 1, 1).data;
  a.fillStyle = e, a.fillRect(0, 0, 1, 1);
  const [i, c, d] = a.getImageData(0, 0, 1, 1).data, h = wa(r, s, o), p = wa(i, c, d);
  return (Math.max(h, p) + 0.05) / (Math.min(h, p) + 0.05);
}
function Nn({ label: e, value: t, onChange: n, disabled: a, allowAccent: r = !0, checkContrast: s = !1 }) {
  const o = cn(), i = t !== "theme" && t !== "accent", [c, d] = E(i ? t : ""), [h, p] = E(null), f = H(null);
  V(() => d(i ? t : ""), [t, i]), V(() => {
    const y = f.current;
    if (!y || t === "theme" || a) return;
    const b = () => {
      const C = getComputedStyle(y);
      p(Qg(C.color, C.backgroundColor));
    };
    b();
    const z = new MutationObserver(b);
    for (let C = y.parentElement; C; C = C.parentElement)
      z.observe(C, { attributes: !0, attributeFilter: ["class", "style", "data-theme", "data-color-scheme"] });
    const q = matchMedia("(prefers-color-scheme: dark)");
    return q.addEventListener("change", b), () => {
      z.disconnect(), q.removeEventListener("change", b);
    };
  }, [a, t]);
  const m = i && !/^#?[0-9a-f]{6}$/i.test(c), g = s && t !== "theme" && !a && h !== null && h < 4.5;
  return /* @__PURE__ */ u("div", { className: "qz-settings-color-field", children: [
    /* @__PURE__ */ u("div", { className: "qz-settings-color-mode", children: [
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        e,
        /* @__PURE__ */ u(
          "select",
          {
            className: "qz-input",
            value: i ? "custom" : t,
            disabled: a,
            "aria-describedby": g ? `${o}-contrast` : void 0,
            onChange: (y) => n(y.currentTarget.value === "custom" ? na : It(y.currentTarget.value)),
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
    i && /* @__PURE__ */ u(ke, { children: [
      /* @__PURE__ */ u("div", { className: "qz-settings-color-mode", children: [
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          "Hex color",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input qz-mono",
              "aria-label": `${e} hex`,
              value: c,
              disabled: a,
              placeholder: na,
              maxLength: 7,
              spellCheck: !1,
              "aria-invalid": m || void 0,
              "aria-describedby": m ? `${o}-format` : void 0,
              onChange: (y) => {
                const b = y.currentTarget.value;
                d(b);
                const z = b.match(/^#?([0-9a-f]{6})$/i);
                z && n(It(`#${z[1].toLowerCase()}`));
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
            onChange: (y) => n(It(y.currentTarget.value))
          }
        )
      ] }),
      m && /* @__PURE__ */ u("p", { id: `${o}-format`, className: "qz-muted", children: [
        "Use six hexadecimal digits, for example ",
        na,
        "."
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-color-swatches", role: "group", "aria-label": `${e} swatches`, children: Vg.map(([y, b]) => /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          title: y,
          "aria-label": y,
          "aria-pressed": t === b,
          disabled: a,
          style: { backgroundColor: b },
          onClick: () => n(b)
        },
        b
      )) })
    ] }),
    s && /* @__PURE__ */ l("span", { hidden: !0, ref: f, style: { color: Dt(t), backgroundColor: "var(--qz-canvas)" } }),
    g && /* @__PURE__ */ u("p", { id: `${o}-contrast`, className: "qz-notice", role: "status", children: [
      "Low contrast on the current background (",
      h.toFixed(2),
      ":1). Aim for at least 4.5:1."
    ] })
  ] });
}
function em({ api: e, workspaces: t }) {
  const [n, a] = E(null), [r, s] = E(null), [o, i] = E(null), [c, d] = E(null), [h, p] = E(null), [f, m] = E(null), g = Oe(async () => {
    try {
      a(await Hs(e)), s(null);
    } catch (k) {
      s(Ce(k));
    }
  }, [e]);
  V(() => {
    g();
  }, [g]);
  const y = (n == null ? void 0 : n.limits) ?? pl, b = [
    { workspaceId: null, label: "Personal" },
    ...t.map((k) => ({ workspaceId: k.id, label: k.name }))
  ], z = async (k, N) => {
    m(k), p(null);
    try {
      return await N(), await g(), !0;
    } catch (v) {
      return p(Ce(v)), !1;
    } finally {
      m(null);
    }
  }, q = (k) => z(St(k), async () => {
    const N = await va(e, k.workspaceId, k.slug);
    i({ kind: "edit", skill: N, fields: {
      name: N.name,
      description: N.description,
      triggers: N.triggers,
      body: N.body,
      enabled: N.enabled
    } });
  }), C = (k, N) => z(St(k), async () => {
    const v = await va(e, k.workspaceId, k.slug);
    await ir(e, v, { name: v.name, description: v.description, triggers: v.triggers, body: v.body, enabled: N });
  });
  return /* @__PURE__ */ u("div", { className: "qz-stack qz-skills", children: [
    /* @__PURE__ */ u("section", { className: "qz-panel-surface qz-settings-panel", "aria-labelledby": "qz-skills-title", children: [
      /* @__PURE__ */ u("div", { className: "qz-settings-heading", children: [
        /* @__PURE__ */ l("h3", { id: "qz-skills-title", children: "Skills" }),
        !o && /* @__PURE__ */ u(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            onClick: () => {
              p(null), i({ kind: "new", workspaceId: null });
            },
            children: [
              /* @__PURE__ */ l(Y, { name: "plus" }),
              "New skill"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ u("p", { className: "qz-muted", children: [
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
        tm,
        {
          editing: o,
          places: b,
          limits: y,
          existing: (n == null ? void 0 : n.skills) ?? [],
          onCancel: () => i(null),
          onSave: async (k, N, v) => {
            await z("editor", () => o.kind === "edit" ? ir(e, o.skill, v) : fl(e, k, N, v)) && i(null);
          },
          busy: f === "editor",
          failure: f === null ? h : null
        },
        o.kind === "edit" ? St(o.skill) : "new"
      ),
      !o && /* @__PURE__ */ l(xe, { failure: h })
    ] }),
    !n && !r && /* @__PURE__ */ l(ht, { label: "Loading skills…" }),
    n && b.map((k) => {
      const N = n.skills.filter((R) => R.workspaceId === k.workspaceId), v = k.workspaceId === null ? void 0 : n.problems.find((R) => R.workspaceId === k.workspaceId);
      return !N.length && !v && k.workspaceId !== null ? null : /* @__PURE__ */ u(
        "section",
        {
          className: "qz-panel-surface qz-settings-panel qz-skills-place",
          "aria-label": k.workspaceId === null ? "Personal skills" : `Skills in ${k.label}`,
          children: [
            /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: k.workspaceId === null ? "Personal skills" : `In ${k.label}` }) }),
            v && /* @__PURE__ */ u("p", { className: "qz-notice qz-error", role: "alert", children: [
              "Quartizo couldn’t read this Workspace’s skills: ",
              v.error
            ] }),
            !N.length && !v && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No personal skills yet. Use New skill to write one." }),
            !!N.length && /* @__PURE__ */ l("ul", { className: "qz-skills-list", children: N.map((R) => {
              const D = St(R), _ = k.workspaceId === null ? t.filter((w) => n.skills.some((S) => S.workspaceId === w.id && S.slug === R.slug && !S.needsApproval)).map((w) => w.name) : [];
              return /* @__PURE__ */ u("li", { className: "qz-skills-item", "data-skill": D, children: [
                /* @__PURE__ */ u("div", { className: "qz-skills-text", children: [
                  /* @__PURE__ */ l("strong", { children: R.name }),
                  " ",
                  /* @__PURE__ */ l("span", { className: "qz-mono qz-muted", children: R.slug }),
                  /* @__PURE__ */ l("p", { className: "qz-muted", children: R.description || "No description" }),
                  !!R.triggers.length && /* @__PURE__ */ u("p", { className: "qz-muted qz-skills-triggers", children: [
                    "Trigger words: ",
                    R.triggers.join(", ")
                  ] }),
                  R.problem && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: R.problem }),
                  R.needsApproval && !R.problem && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "This skill came with the Workspace or was changed outside Quartizo, so the agent doesn’t use it. Read it with Edit, then turn it on if you trust it." }),
                  !!_.length && /* @__PURE__ */ u("p", { className: "qz-muted", children: [
                    "Replaced in ",
                    _.join(", "),
                    " by that Workspace’s skill."
                  ] })
                ] }),
                /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
                  /* @__PURE__ */ u("label", { className: "qz-settings-check", children: [
                    /* @__PURE__ */ l(
                      "input",
                      {
                        className: "qz-settings-toggle",
                        type: "checkbox",
                        role: "switch",
                        checked: R.enabled,
                        disabled: f !== null || !!R.problem || !!o,
                        "aria-label": `${R.name} is on`,
                        onChange: (w) => void C(R, w.currentTarget.checked)
                      }
                    ),
                    "On"
                  ] }),
                  /* @__PURE__ */ u(
                    "button",
                    {
                      type: "button",
                      className: "qz-button",
                      disabled: f !== null || !!o,
                      "aria-label": `Edit ${R.name}`,
                      onClick: () => void q(R),
                      children: [
                        /* @__PURE__ */ l(Y, { name: "edit" }),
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
                      disabled: f !== null || !!o,
                      "aria-label": `Delete ${R.name}`,
                      onClick: () => d(R),
                      children: "Delete"
                    }
                  )
                ] }),
                c && St(c) === D && /* @__PURE__ */ u(it, { label: `Delete ${R.name}`, onCancel: () => d(null), children: [
                  /* @__PURE__ */ u("p", { children: [
                    "Delete the skill ",
                    /* @__PURE__ */ l("strong", { children: R.name }),
                    "? Its file is removed",
                    k.workspaceId === null ? "" : ` from ${k.label}`,
                    ", and it can’t be restored from Quartizo."
                  ] }),
                  /* @__PURE__ */ u("div", { className: "qz-actions", children: [
                    /* @__PURE__ */ l(
                      "button",
                      {
                        type: "button",
                        className: "qz-button qz-destructive",
                        disabled: f !== null,
                        onClick: () => void z(D, () => gl(e, R)).then((w) => w && d(null)),
                        children: "Delete skill"
                      }
                    ),
                    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => d(null), children: "Cancel" })
                  ] })
                ] })
              ] }, D);
            }) })
          ]
        },
        k.workspaceId ?? "personal"
      );
    })
  ] });
}
function tm({ editing: e, places: t, limits: n, existing: a, busy: r, failure: s, onCancel: o, onSave: i }) {
  var x;
  const c = cn(), d = e.kind === "edit" ? e.fields : { name: "", description: "", triggers: [], body: "", enabled: !0 }, [h, p] = E(e.kind === "edit" ? e.skill.workspaceId : e.workspaceId), [f, m] = E(d.name), [g, y] = E(e.kind === "edit" ? e.skill.slug : ""), [b, z] = E(!1), [q, C] = E(d.description), [k, N] = E(d.triggers.join(", ")), [v, R] = E(d.body), [D, _] = E(d.enabled), w = e.kind === "new", S = w && !b ? ml(f) : g, B = w && a.some((I) => I.workspaceId === h && I.slug === S), j = vl(k), T = f.trim() ? w && !bl.test(S) ? "The short name uses a–z, 0–9 and dashes, and starts and ends with a letter or digit." : B ? "There is already a skill with this short name here." : q.trim() ? v.trim() ? v.length > n.body ? `Instructions are limited to ${n.body.toLocaleString()} characters.` : j.length > n.triggers ? `Use at most ${n.triggers} trigger words.` : j.some((I) => I.length > n.trigger) ? `Each trigger word is limited to ${n.trigger} characters.` : "" : "Write the instructions." : "Describe when the agent should use it." : "Give the skill a name.", M = ((x = t.find((I) => I.workspaceId === h)) == null ? void 0 : x.label) ?? "Personal";
  return /* @__PURE__ */ u(
    "form",
    {
      className: "qz-stack qz-skills-editor",
      "aria-label": w ? "New skill" : `Edit ${e.skill.name}`,
      onSubmit: (I) => {
        I.preventDefault(), !(T || r) && i(h, S, { name: f.trim(), description: q.trim(), triggers: j, body: v, enabled: D });
      },
      children: [
        /* @__PURE__ */ u("div", { className: "qz-settings-fields", children: [
          w ? /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Where",
            /* @__PURE__ */ l("select", { className: "qz-input", value: h ?? "", onChange: (I) => p(I.currentTarget.value ? Number(I.currentTarget.value) : null), children: t.map((I) => /* @__PURE__ */ l("option", { value: I.workspaceId ?? "", children: I.workspaceId === null ? "Personal: every Workspace" : `Only in ${I.label}` }, I.workspaceId ?? "")) })
          ] }) : /* @__PURE__ */ l("p", { className: "qz-muted", children: h === null ? "Personal skill, used in every Workspace." : `Saved in ${M}.` }),
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Name",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                value: f,
                maxLength: n.name,
                required: !0,
                onChange: (I) => m(I.currentTarget.value),
                placeholder: "Weekly review"
              }
            )
          ] }),
          /* @__PURE__ */ u("div", { className: "qz-skills-field", children: [
            /* @__PURE__ */ u("label", { className: "qz-field", children: [
              "Short name",
              /* @__PURE__ */ l(
                "input",
                {
                  className: "qz-input qz-mono",
                  value: S,
                  maxLength: 64,
                  readOnly: !w,
                  "aria-describedby": `${c}-slug`,
                  onChange: (I) => {
                    z(!0), y(I.currentTarget.value);
                  }
                }
              )
            ] }),
            /* @__PURE__ */ l("small", { id: `${c}-slug`, className: "qz-muted", children: w ? "The file name, and how the agent refers to it. It can’t be changed later." : "The file name. It can’t be changed." })
          ] })
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-skills-field", children: [
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Description",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                value: q,
                maxLength: n.description,
                required: !0,
                "aria-describedby": `${c}-description`,
                onChange: (I) => C(I.currentTarget.value),
                placeholder: "Sum up what changed in my notes and tickets this week"
              }
            )
          ] }),
          /* @__PURE__ */ l("small", { id: `${c}-description`, className: "qz-muted", children: "What it does and when to use it. The agent reads this to decide whether the skill fits." })
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-skills-field", children: [
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Trigger words",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                value: k,
                onChange: (I) => N(I.currentTarget.value),
                "aria-describedby": `${c}-triggers`,
                placeholder: "weekly review, week recap"
              }
            )
          ] }),
          /* @__PURE__ */ l("small", { id: `${c}-triggers`, className: "qz-muted", children: "Optional, separated by commas: words in a message that mean this skill fits." })
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-skills-field", children: [
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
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
          /* @__PURE__ */ u("small", { id: `${c}-count`, className: "qz-muted", "data-over": v.length > n.body || void 0, children: [
            v.length.toLocaleString(),
            " / ",
            n.body.toLocaleString(),
            " characters. Markdown, written as you would ask the agent."
          ] })
        ] }),
        /* @__PURE__ */ u("label", { className: "qz-settings-check", children: [
          /* @__PURE__ */ l("input", { className: "qz-settings-toggle", type: "checkbox", role: "switch", checked: D, onChange: (I) => _(I.currentTarget.checked) }),
          "On"
        ] }),
        T && (f || v || q) && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: T }),
        /* @__PURE__ */ l(xe, { failure: s }),
        /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !!T || r, children: r ? "Saving…" : w ? "Add skill" : "Save skill" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: r, onClick: o, children: "Cancel" })
        ] })
      ]
    }
  );
}
function Vn() {
  const [e, t] = E(!1), [n, a] = E(null);
  return { busy: e, failure: n, run: async (s) => {
    t(!0), a(null);
    try {
      return await s(), !0;
    } catch (o) {
      return a(Ce(o)), !1;
    } finally {
      t(!1);
    }
  } };
}
const Ds = {
  defaults: "Defaults",
  appearance: "Appearance",
  notes: "Notes",
  board: "Board",
  folders: "Workspaces",
  skills: "Skills",
  agents: "Agents"
}, nm = {
  loading: "Loading preferences…",
  saving: "Saving…",
  saved: "Saved",
  local: "Saved in this browser. Waiting to sync.",
  unavailable: "Preferences couldn’t be saved."
}, am = { chat: "Chat", tasks: "Tasks", todos: "TODOs", notes: "Notes", settings: "Settings" };
function rm({
  api: e,
  preferences: t,
  onPreferencesChange: n,
  status: a,
  section: r,
  onSectionChange: s,
  workspaceId: o,
  onWorkspaceChange: i,
  onWorkspacesChanged: c
}) {
  var j;
  const [d, h] = E(null), [p, f] = E(null), [m, g] = E(null), [y, b] = E(/* @__PURE__ */ new Set()), [z, q] = E(0), [C, k] = E(!1), [N, v] = E(null);
  V(() => {
    var T, M;
    N === null || !(d != null && d.some((x) => x.id === N)) || ((M = (T = document.querySelector(`.qz-settings-folder[data-workspace-id="${N}"]`)) == null ? void 0 : T.scrollIntoView) == null || M.call(T, { block: "nearest", behavior: "smooth" }), v(null));
  }, [N, d]), V(() => {
    if (a === "saving" && k(!0), a !== "saved") return;
    const T = setTimeout(() => k(!1), 4e3);
    return () => clearTimeout(T);
  }, [a]);
  const R = r ?? (d === null ? p ? "folders" : null : d.length ? "defaults" : "folders"), D = (d == null ? void 0 : d.filter((T) => T.companion)) ?? [], w = D.find((T) => T.id === o) ?? D[0], S = H(/* @__PURE__ */ new Set());
  w && R === "board" && S.current.add(w.id);
  const B = () => {
    q((T) => T + 1), c();
  };
  return V(() => {
    let T = !1;
    return Promise.all([Bs(e), Kn(e)]).then(([M, x]) => {
      T || (h(M), g(x.writeBlocked ?? null), b(/* @__PURE__ */ new Set([
        ...M.filter((I) => I.missing).map((I) => I.id),
        ...x.workspaces.filter(({ index: I }) => {
          var A;
          return typeof I.error == "object" && ((A = I.error) == null ? void 0 : A.code) === "root_missing";
        }).map(({ workspace: I }) => I.id)
      ])), f(null));
    }).catch((M) => !T && f(Ce(M))), () => {
      T = !0;
    };
  }, [e, z]), /* @__PURE__ */ u("div", { className: "qz-settings", children: [
    /* @__PURE__ */ u("header", { className: "qz-settings-header", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Settings" }),
      /* @__PURE__ */ l("span", { className: "qz-muted qz-settings-saved", role: "status", children: a === "saved" && !C ? "" : nm[a] })
    ] }),
    /* @__PURE__ */ l("nav", { "aria-label": "Settings sections", className: "qz-settings-nav", children: Object.keys(Ds).map((T) => /* @__PURE__ */ l(
      "button",
      {
        type: "button",
        className: "qz-button",
        "aria-current": R === T ? "true" : void 0,
        onClick: () => s(T),
        children: Ds[T]
      },
      T
    )) }),
    /* @__PURE__ */ u("div", { className: "qz-settings-body", children: [
      /* @__PURE__ */ l(xe, { failure: p }),
      /* @__PURE__ */ l(xe, { failure: m }),
      !R && /* @__PURE__ */ l(ht, { label: "Loading settings…" }),
      R === "defaults" && /* @__PURE__ */ u(Ut, { title: "Defaults", children: [
        /* @__PURE__ */ u("div", { className: "qz-settings-fields", children: [
          /* @__PURE__ */ l(
            yt,
            {
              label: "Start on",
              value: t.startOn,
              options: { last: "Last used tab", ...am },
              onChange: (T) => n({ startOn: T })
            }
          ),
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Default workspace",
            /* @__PURE__ */ u("select", { className: "qz-input", value: t.workspaceId && D.some((T) => T.id === t.workspaceId) ? String(t.workspaceId) : "", onChange: (T) => i(Number(T.currentTarget.value) || null), children: [
              /* @__PURE__ */ l("option", { value: "", children: "First connected Workspace" }),
              D.map((T) => {
                var M;
                return /* @__PURE__ */ l("option", { value: T.id, children: [(M = t.folderAppearance[T.id]) == null ? void 0 : M.emoji, T.name].filter(Boolean).join(" ") }, T.id);
              })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ l("p", { className: "qz-muted", children: "Changing the Workspace here or in the header remembers it for your next visit." })
      ] }),
      R === "appearance" && /* @__PURE__ */ l(Ut, { title: "Appearance", children: /* @__PURE__ */ u("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(
          Nn,
          {
            label: "Accent color",
            value: t.accent,
            allowAccent: !1,
            checkContrast: !0,
            onChange: (T) => n({ accent: T })
          }
        ),
        /* @__PURE__ */ u("div", { className: "qz-stack", children: [
          /* @__PURE__ */ u("label", { className: "qz-settings-check", children: [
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
          /* @__PURE__ */ l(
            yt,
            {
              label: "Interface text size",
              value: t.interfaceText,
              options: { default: "Default", large: "Larger (125%)", largest: "Largest (150%)" },
              onChange: (T) => n({ interfaceText: T, largerInterfaceText: T !== "default" })
            }
          ),
          /* @__PURE__ */ l(
            yt,
            {
              label: "Motion",
              value: t.motion,
              options: { system: "Follow system", reduced: "Reduce motion" },
              onChange: (T) => n({ motion: T })
            }
          )
        ] })
      ] }) }),
      R === "notes" && /* @__PURE__ */ l(im, { preferences: t, onPreferencesChange: n }),
      /* @__PURE__ */ u("div", { className: "qz-stack", hidden: R !== "board", children: [
        /* @__PURE__ */ l(Ut, { title: "Board view", children: /* @__PURE__ */ l(zi, { preferences: t, onPreferencesChange: n, workspace: w }) }),
        /* @__PURE__ */ u(Ut, { title: "Board columns", children: [
          /* @__PURE__ */ l("p", { className: "qz-muted", children: w ? /* @__PURE__ */ u(ke, { children: [
            "Columns for ",
            /* @__PURE__ */ l("strong", { children: w.name }),
            ". Choose another with the Workspace picker. Use Save columns to apply your changes."
          ] }) : "Connect a Workspace to customize its board columns." }),
          !D.length && /* @__PURE__ */ l("button", { className: "qz-button", type: "button", onClick: () => s("folders"), children: "Manage Workspaces" }),
          D.filter((T) => T === w || S.current.has(T.id)).map((T) => /* @__PURE__ */ l(
            "section",
            {
              "aria-label": T.name,
              className: "qz-settings-board-folder",
              hidden: T !== w,
              children: /* @__PURE__ */ l(
                lm,
                {
                  api: e,
                  workspace: T,
                  onSaved: (M) => {
                    h((x) => (x == null ? void 0 : x.map((I) => I.id === M.id ? { ...I, ...M } : I)) ?? null), c();
                  }
                }
              )
            },
            T.id
          ))
        ] })
      ] }),
      R === "skills" && /* @__PURE__ */ l(em, { api: e, workspaces: D }),
      R === "agents" && /* @__PURE__ */ l(Ut, { title: "Agents", children: /* @__PURE__ */ l(cm, { defaultFolder: ((j = D.find((T) => T.id === t.workspaceId) ?? D[0]) == null ? void 0 : j.name) ?? null }) }),
      R === "folders" && /* @__PURE__ */ u("div", { className: "qz-settings-grid", "data-empty": (d == null ? void 0 : d.length) === 0 || void 0, children: [
        (d == null ? void 0 : d.length) !== 0 && /* @__PURE__ */ u("section", { className: "qz-settings-folders", "aria-labelledby": "qz-settings-folders", children: [
          /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { id: "qz-settings-folders", children: "Connected Workspaces" }) }),
          !d && !p && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading Workspaces…" }),
          d == null ? void 0 : d.map((T) => /* @__PURE__ */ l(
            om,
            {
              api: e,
              workspace: T,
              writeBlocked: m,
              missing: y.has(T.id),
              onChanged: B,
              preferences: t,
              onPreferencesChange: n
            },
            T.id
          ))
        ] }),
        /* @__PURE__ */ l(sm, { api: e, onAdded: (T) => {
          s("folders"), D.length || i(T.id), v(T.id), B();
        } }),
        (d == null ? void 0 : d.length) === 0 && /* @__PURE__ */ l(Ut, { title: "Get started", children: /* @__PURE__ */ u("ol", { className: "qz-onboarding", children: [
          /* @__PURE__ */ l("li", { children: "Add a Workspace: a local folder that contains or will hold Markdown files." }),
          /* @__PURE__ */ l("li", { children: "Open Notes and create your first note." }),
          /* @__PURE__ */ l("li", { children: "Open Tasks and create a ticket or turn an existing note into one." })
        ] }) })
      ] })
    ] })
  ] });
}
function Ut({ title: e, children: t }) {
  return /* @__PURE__ */ u("section", { className: "qz-panel-surface qz-settings-panel", "aria-label": e, children: [
    /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: e }) }),
    t
  ] });
}
function yt({ label: e, value: t, options: n, onChange: a }) {
  return /* @__PURE__ */ u("label", { className: "qz-field", children: [
    e,
    /* @__PURE__ */ l("select", { className: "qz-input", value: t, onChange: (r) => a(r.currentTarget.value), children: Object.entries(n).map(([r, s]) => /* @__PURE__ */ l("option", { value: r, children: s }, r)) })
  ] });
}
function sm({ api: e, onAdded: t }) {
  var q;
  const [n, a] = E(""), [r, s] = E(""), [o, i] = E(null), { busy: c, failure: d, run: h } = Vn(), p = n.trim(), f = p.startsWith("/"), m = (o == null ? void 0 : o.path) === p ? o : null, g = p && !f ? "Enter an absolute folder path starting with /." : (q = m == null ? void 0 : m.failure) == null ? void 0 : q.message;
  V(() => {
    if (!f) return;
    const C = new AbortController(), k = setTimeout(() => {
      e.post(`${vt}/workspaces/validate`, { path: p }, { signal: C.signal }).then(() => {
        C.signal.aborted || i({ path: p, failure: null });
      }).catch((N) => {
        if (C.signal.aborted) return;
        const v = Ce(N);
        v.code && v.status && v.status < 500 && v.code !== "not_found" && i({ path: p, failure: v });
      });
    }, 300);
    return () => {
      clearTimeout(k), C.abort();
    };
  }, [e, f, p]);
  const [y, b] = E(""), z = () => h(async () => {
    const C = await $o(e, p, r.trim() || void 0);
    a(""), s(""), i(null), b(`Added ${C.name}.`), t(C);
  });
  return /* @__PURE__ */ u(
    "form",
    {
      className: "qz-panel-surface qz-settings-add",
      "aria-labelledby": "qz-settings-add",
      "aria-busy": c,
      onSubmit: (C) => {
        C.preventDefault(), f && !g && !c && z();
      },
      children: [
        /* @__PURE__ */ u("div", { children: [
          /* @__PURE__ */ l("h3", { id: "qz-settings-add", children: "Add a Workspace" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "Enter the path to a local folder. To use the same files in Kiro Notes, attach it there too." })
        ] }),
        /* @__PURE__ */ u("div", { children: [
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Folder path",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                placeholder: "/home/you/notes",
                value: n,
                disabled: c,
                "aria-invalid": !!g,
                "aria-describedby": "qz-folder-path-check",
                onChange: (C) => {
                  a(C.target.value), i(null), b("");
                }
              }
            )
          ] }),
          /* @__PURE__ */ l("p", { className: "qz-muted", id: "qz-folder-path-check", role: "status", children: g || (m ? "Ready to connect." : y) })
        ] }),
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          /* @__PURE__ */ u("span", { children: [
            "Name ",
            /* @__PURE__ */ l("span", { className: "qz-muted", children: "(optional)" })
          ] }),
          /* @__PURE__ */ l("input", { className: "qz-input", placeholder: "e.g. Project notes", value: r, disabled: c, onChange: (C) => s(C.target.value) })
        ] }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "submit", disabled: c || !f || !!g, children: "Add Workspace" }),
        /* @__PURE__ */ l(xe, { failure: d })
      ]
    }
  );
}
const Ms = { small: "Small", medium: "Medium", large: "Large" };
function im({ preferences: e, onPreferencesChange: t }) {
  const { appearance: n } = e, a = (s) => t({ appearance: { ...n, ...s } }), r = n.headingColor === "theme" && n.headingLines === "theme" && n.lineColor === "theme";
  return /* @__PURE__ */ u(ke, { children: [
    /* @__PURE__ */ l(Ut, { title: "Reading and editing", children: /* @__PURE__ */ u("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        yt,
        {
          label: "Note view",
          value: e.noteView,
          options: { rendered: "Rendered", raw: "Raw" },
          onChange: (s) => t({ noteView: s })
        }
      ),
      /* @__PURE__ */ l(
        yt,
        {
          label: "Reading width",
          value: e.noteWidth,
          options: og,
          onChange: (s) => t({ noteWidth: s })
        }
      ),
      /* @__PURE__ */ l(
        yt,
        {
          label: "Reading text size",
          value: e.noteTextSize,
          options: Ms,
          onChange: (s) => t({ noteTextSize: s })
        }
      ),
      /* @__PURE__ */ l(
        yt,
        {
          label: "Raw editor text size",
          value: e.rawTextSize,
          options: Ms,
          onChange: (s) => t({ rawTextSize: s })
        }
      ),
      /* @__PURE__ */ l(
        yt,
        {
          label: "Line spacing",
          value: e.noteLineHeight,
          options: { compact: "Compact", normal: "Normal", relaxed: "Relaxed" },
          onChange: (s) => t({ noteLineHeight: s })
        }
      ),
      /* @__PURE__ */ l(
        yt,
        {
          label: "Reading font",
          value: e.noteFont,
          options: { theme: "Theme default", mono: "Monospace" },
          onChange: (s) => t({ noteFont: s })
        }
      )
    ] }) }),
    /* @__PURE__ */ u("section", { className: "qz-panel-surface qz-settings-panel", "aria-labelledby": "qz-note-appearance", children: [
      /* @__PURE__ */ u("div", { className: "qz-settings-heading", children: [
        /* @__PURE__ */ l("h3", { id: "qz-note-appearance", children: "Notes appearance" }),
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            type: "button",
            "data-variant": "quiet",
            disabled: r,
            onClick: () => t({ appearance: hi }),
            children: "Reset defaults"
          }
        )
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(Nn, { label: "Heading text color", value: n.headingColor, checkContrast: !0, onChange: (s) => a({ headingColor: s }) }),
        /* @__PURE__ */ u("div", { className: "qz-settings-color-mode", children: [
          /* @__PURE__ */ u("label", { className: "qz-field", children: [
            "Heading lines",
            /* @__PURE__ */ u("select", { className: "qz-input", value: n.headingLines, onChange: (s) => a({ headingLines: pi(s.currentTarget.value) }), children: [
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
          Nn,
          {
            label: "Heading line color",
            value: n.lineColor,
            disabled: n.headingLines === "none",
            checkContrast: !0,
            onChange: (s) => a({ lineColor: s })
          }
        )
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-fields", children: ["Light", "Dark"].map((s) => /* @__PURE__ */ u(
        "div",
        {
          "data-preview-theme": s.toLowerCase(),
          className: "qz-note-headings qz-settings-panel-preview",
          role: "group",
          "aria-label": `${s} background preview`,
          children: [
            /* @__PURE__ */ u("span", { children: [
              s,
              " background"
            ] }),
            /* @__PURE__ */ l("h2", { children: "Project notes" }),
            /* @__PURE__ */ l("h3", { children: "Next steps" }),
            /* @__PURE__ */ l("p", { children: "Draft the plan and share it with the team." })
          ]
        },
        s
      )) })
    ] })
  ] });
}
function om(e) {
  const { api: t, workspace: n, preferences: a, onPreferencesChange: r } = e, s = a.folderAppearance[n.id] ?? sg, o = (z) => {
    r({ folderAppearance: { [n.id]: { ...s, ...z } } });
  }, { busy: i, failure: c, run: d } = Vn(), [h, p] = E(null), [f, m] = E(!1), [g, y] = E(!1), b = Xg(n);
  return V(() => {
    if (!h) return;
    const z = setTimeout(() => p(null), 3e3);
    return () => clearTimeout(z);
  }, [h]), /* @__PURE__ */ u("section", { "aria-label": n.name, className: "qz-panel-surface qz-settings-folder", "data-workspace-id": n.id, children: [
    /* @__PURE__ */ u("div", { className: "qz-settings-folder-identity", children: [
      /* @__PURE__ */ l("span", { className: "qz-settings-folder-icon", "aria-hidden": "true", style: { color: Dt(s.color) }, children: s.emoji || /* @__PURE__ */ l(Y, { name: "folder" }) }),
      /* @__PURE__ */ u("div", { children: [
        /* @__PURE__ */ l("h4", { children: n.name }),
        /* @__PURE__ */ l("code", { className: "qz-mono qz-muted", children: n.path })
      ] })
    ] }),
    e.missing && /* @__PURE__ */ u("div", { role: "note", className: "qz-notice qz-error qz-settings-missing", children: [
      /* @__PURE__ */ l("strong", { children: "This Workspace’s folder is missing." }),
      " ",
      n.path,
      " no longer exists on disk. Restore or reconnect it, or remove it here.",
      n.companion && " Turn off “Use in Chat, Tasks, Notes, and TODOs” to hide it from the other views."
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-settings-folder-controls", children: [
      /* @__PURE__ */ u("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-settings-toggle",
            type: "checkbox",
            role: "switch",
            checked: !!n.companion,
            disabled: i,
            onChange: () => void d(() => jo(t, n.id, !n.companion)).then((z) => z && e.onChanged())
          }
        ),
        "Use in Chat, Tasks, Notes, and TODOs"
      ] }),
      /* @__PURE__ */ u("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-settings-toggle",
            type: "checkbox",
            role: "switch",
            checked: b.checked,
            disabled: i || b.disabled,
            onChange: () => {
              b.checked ? y(!0) : d(() => rr(t, n.id, !0)).then((z) => z && e.onChanged());
            }
          }
        ),
        "Keep note history"
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-actions", children: !f && /* @__PURE__ */ l("button", { className: "qz-button qz-destructive", "data-variant": "quiet", type: "button", onClick: () => m(!0), disabled: i, children: "Remove…" }) })
    ] }),
    /* @__PURE__ */ u("p", { className: "qz-muted qz-settings-help", children: [
      "Quartizo keeps recent versions of each note (up to 30 days) in its app data folder, so you can see changes and undo them. This is a second copy of your notes’ contents.",
      b.reason && ` ${b.reason}`
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "Folder emoji",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            placeholder: "Optional",
            value: s.emoji,
            maxLength: 16,
            onChange: (z) => o({ emoji: _o(z.currentTarget.value) })
          }
        )
      ] }),
      /* @__PURE__ */ l(Nn, { label: "Workspace color", value: s.color, onChange: (z) => o({ color: z }) })
    ] }),
    /* @__PURE__ */ l(dm, { workspace: n }),
    /* @__PURE__ */ u("details", { className: "qz-settings-disclosure", children: [
      /* @__PURE__ */ l("summary", { children: "Advanced" }),
      /* @__PURE__ */ u("div", { className: "qz-stack", children: [
        n.companion && /* @__PURE__ */ u("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "Rescan all notes if Tasks, Notes, or TODOs is missing recent changes." }),
          /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l(
            "button",
            {
              className: "qz-button",
              "data-variant": "quiet",
              type: "button",
              disabled: i,
              onClick: () => void d(() => Ma(t, { workspaceId: n.id, manual: !0, rebuild: !0 })).then((z) => z && p("Rescan requested.")),
              children: "Rescan"
            }
          ) })
        ] }),
        !!n.oldTasks && /* @__PURE__ */ l(um, { api: t, workspace: n, writeBlocked: e.writeBlocked, onChanged: e.onChanged })
      ] })
    ] }),
    f && /* @__PURE__ */ u(it, { label: "Remove Workspace", className: "qz-notice qz-settings-notice", onCancel: () => m(!1), children: [
      /* @__PURE__ */ u("p", { children: [
        "Stop showing “",
        n.name,
        "” in Quartizo? Your folder and files stay on disk.",
        !!n.oldTasks && ` Removing this Workspace also deletes its ${n.oldTasks} saved task(s) from the old Quartizo board.`
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            "data-destructive": !0,
            type: "button",
            onClick: () => void d(() => Po(t, n.id, !!n.oldTasks)).then((z) => z && e.onChanged()),
            disabled: i,
            children: n.oldTasks ? `Remove and delete ${n.oldTasks} task(s)` : "Remove"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => m(!1), disabled: i, children: "Cancel" })
      ] })
    ] }),
    g && /* @__PURE__ */ u(it, { label: "Turn off note history", className: "qz-notice qz-settings-notice", onCancel: () => y(!1), children: [
      /* @__PURE__ */ u("p", { children: [
        "Turn off note history for ",
        n.name,
        "? Saved versions of its notes will be deleted."
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            "data-destructive": !0,
            type: "button",
            disabled: i,
            onClick: () => void d(() => rr(t, n.id, !1)).then((z) => {
              z && (y(!1), e.onChanged());
            }),
            children: "Turn off and delete"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => y(!1), disabled: i, children: "Cancel" })
      ] })
    ] }),
    h && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: h }),
    /* @__PURE__ */ l(xe, { failure: c })
  ] });
}
function lm({ api: e, workspace: t, onSaved: n }) {
  const [a, r] = E(null), [s, o] = E(""), [i, c] = E(null), [d, h] = E(""), { busy: p, failure: f, run: m } = Vn(), g = (a == null ? void 0 : a.columns) ?? t.columns, y = i ?? s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32), b = g.length < 20 && !!s.trim() && /^[a-z][a-z0-9_]{0,31}$/.test(y) && y !== "repair" && !g.some((v) => v.id === y), z = t.columns.some((v) => !g.some((R) => R.id === v.id)), q = (v) => {
    r({ columns: v, version: (a == null ? void 0 : a.version) ?? t.columnsVersion }), h("");
  }, C = (v, R) => {
    const D = [...g], [_] = D.splice(v, 1);
    D.splice(v + R, 0, _), q(D);
  }, k = () => m(async () => {
    if (!a) return;
    const v = await Bo(e, t.id, g, a.version);
    n(v), r(null), h("Board columns saved.");
  }), N = JSON.stringify(g) !== JSON.stringify(t.columns);
  return /* @__PURE__ */ l(ke, { children: /* @__PURE__ */ l(ke, { children: /* @__PURE__ */ u("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l("p", { className: "qz-muted", children: "The first column is the default for new tickets." }),
    /* @__PURE__ */ l("ul", { className: "qz-column-list", children: g.map((v, R) => /* @__PURE__ */ u("li", { className: "qz-column-row", children: [
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        /* @__PURE__ */ l("span", { className: "qz-mono", children: v.id }),
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            "aria-label": `Name for ${v.id}`,
            value: v.label,
            maxLength: 40,
            disabled: p,
            onChange: (D) => q(g.map((_) => _.id === v.id ? { ..._, label: D.target.value } : _))
          }
        )
      ] }),
      /* @__PURE__ */ l(
        Nn,
        {
          label: `Color for ${v.id}`,
          value: It(v.color),
          allowAccent: !1,
          disabled: p,
          onChange: (D) => q(g.map((_) => _.id !== v.id ? _ : D === "theme" ? { id: _.id, label: _.label } : { ..._, color: D }))
        }
      ),
      /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${v.id} up`, disabled: p || R === 0, onClick: () => C(R, -1), children: /* @__PURE__ */ l(Y, { name: "up" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${v.id} down`, disabled: p || R === g.length - 1, onClick: () => C(R, 1), children: /* @__PURE__ */ l(Y, { name: "down" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Remove column ${v.id}`, disabled: p || g.length === 1, onClick: () => q(g.filter((D) => D.id !== v.id)), children: "Remove" })
      ] })
    ] }, v.id)) }),
    g.length < 20 && /* @__PURE__ */ u("form", { className: "qz-column-row", onSubmit: (v) => {
      v.preventDefault(), !(p || !b) && (q([...g, { id: y, label: s.trim() }]), o(""), c(null));
    }, children: [
      /* @__PURE__ */ u("label", { className: "qz-field", children: [
        "New column name",
        /* @__PURE__ */ l("input", { className: "qz-input", value: s, maxLength: 40, disabled: p, onChange: (v) => o(v.target.value) })
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-stack", children: [
        /* @__PURE__ */ u("label", { className: "qz-field", children: [
          "New status value",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input qz-mono",
              value: y,
              maxLength: 32,
              disabled: p,
              "aria-describedby": `qz-column-id-${t.id}`,
              onChange: (v) => c(v.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ l("p", { className: "qz-muted", id: `qz-column-id-${t.id}`, children: "The status value is saved as “status:” in your Markdown notes. Quartizo suggests it from the name. Use lowercase letters, digits and underscores, starting with a letter." })
      ] }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: p || !b, children: "Add column" })
    ] }),
    z && /* @__PURE__ */ l("p", { className: "qz-notice", children: "Tickets in removed columns move to Needs a column. Move those tickets to an active column or restore the old status ID." }),
    /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: p || !N || g.some((v) => !v.label.trim()), onClick: () => void k(), children: "Save columns" }),
      N && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: p, onClick: () => {
        r(null), h("");
      }, children: "Discard changes" }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: d })
    ] }),
    /* @__PURE__ */ l(xe, { failure: f })
  ] }) }) });
}
const Is = `kirocrew agent create --name notes --display-name "Notes"
kirocrew agent update notes --kiro-agent quartizo-notes`;
function cm({ defaultFolder: e }) {
  const [t, n] = E(""), a = H(null), r = async () => {
    var s, o;
    try {
      await navigator.clipboard.writeText(Is), n("Commands copied.");
    } catch {
      (s = a.current) == null || s.focus(), (o = a.current) == null || o.select(), n("Copy the selected commands.");
    }
  };
  return /* @__PURE__ */ u("div", { className: "qz-stack", children: [
    /* @__PURE__ */ u("p", { children: [
      "Quartizo installs the ",
      /* @__PURE__ */ l("strong", { children: "quartizo-notes" }),
      " agent. Use it from the ",
      /* @__PURE__ */ l("strong", { children: "Chat" }),
      " tab,",
      " ",
      /* @__PURE__ */ l("strong", { children: "Ask in Chat" }),
      " on Tasks and Notes, the KiroCrew Command Bar, or the chat agent picker."
    ] }),
    /* @__PURE__ */ u("p", { className: "qz-muted", children: [
      e ? /* @__PURE__ */ u(ke, { children: [
        "When you don’t name a Workspace, it works in your default Workspace, now ",
        /* @__PURE__ */ l("strong", { children: e }),
        ". Change it under Defaults."
      ] }) : "Connect a Workspace under Workspaces so the agent has somewhere to work.",
      " ",
      "Add an ",
      /* @__PURE__ */ l("code", { children: "AGENTS.md" }),
      " at a Workspace’s root to tell it how that Workspace works."
    ] }),
    /* @__PURE__ */ l("h4", { children: "Keep it as a Bot" }),
    /* @__PURE__ */ u("p", { className: "qz-muted", children: [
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
    /* @__PURE__ */ l("textarea", { ref: a, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Bot commands", value: Is, rows: 2, readOnly: !0 }),
    /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ u("button", { type: "button", className: "qz-button", onClick: () => void r(), children: [
        /* @__PURE__ */ l(Y, { name: "copy" }),
        "Copy commands"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: t })
    ] })
  ] });
}
function dm({ workspace: e }) {
  const t = Yg(e.path, e.columns), n = H(null), a = H(null), [r, s] = E(""), o = async () => {
    var i, c;
    try {
      await navigator.clipboard.writeText(t), s("Agent prompt copied.");
    } catch {
      a.current && (a.current.open = !0), (i = n.current) == null || i.focus(), (c = n.current) == null || c.select(), s("Copy the selected text to use the prompt.");
    }
  };
  return e.companion ? /* @__PURE__ */ u("div", { className: "qz-stack", children: [
    /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ u("button", { type: "button", className: "qz-button", onClick: () => void o(), children: [
        /* @__PURE__ */ l(Y, { name: "copy" }),
        "Copy agent prompt"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: r })
    ] }),
    /* @__PURE__ */ u("details", { ref: a, className: "qz-settings-disclosure", children: [
      /* @__PURE__ */ l("summary", { children: "Agent instructions" }),
      /* @__PURE__ */ u("div", { className: "qz-stack", children: [
        /* @__PURE__ */ l("p", { className: "qz-muted", children: "Paste the prompt into another tool or chat, then add your request. Or pick a Bot in the KiroCrew chat composer. The agent needs access to this Workspace’s folder." }),
        /* @__PURE__ */ l("textarea", { ref: n, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Agent prompt", value: t, rows: 8, readOnly: !0 })
      ] })
    ] })
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted", children: "Turn on “Use in Chat, Tasks, Notes, and TODOs” to ask a Bot about this Workspace’s notes and tickets." });
}
function um({ api: e, workspace: t, writeBlocked: n, onChanged: a }) {
  const [r, s] = E(null), [o, i] = E(null), [c, d] = E(!1), [h, p] = E(!1), { busy: f, failure: m, run: g } = Vn(), y = async () => {
    const z = await sl(e, t.id), q = URL.createObjectURL(new Blob([JSON.stringify(z, null, 2)], { type: "application/json" })), C = document.createElement("a");
    C.href = q, C.download = `quartizo-old-tasks-${t.id}.json`, C.click(), setTimeout(() => URL.revokeObjectURL(q), 1e3), d(!0);
  }, b = async () => {
    if (!r) return;
    const z = await rl(e, t.id, r.planHash, h);
    i(z), s(null), a();
  };
  return /* @__PURE__ */ u("section", { className: "qz-settings-migration", "aria-label": `Old tasks in ${t.name}`, children: [
    /* @__PURE__ */ l("strong", { children: "Old task migration" }),
    /* @__PURE__ */ u("p", { className: "qz-muted", children: [
      "Convert ",
      t.oldTasks,
      " saved ",
      t.oldTasks === 1 ? "task" : "tasks",
      " from the old board into Markdown ticket notes."
    ] }),
    /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: f, onClick: () => void g(y), children: "Export old tasks" }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "button", disabled: f || !t.companion, onClick: () => void g(async () => {
        s(await al(e, t.id)), i(null), p(!1);
      }), children: "Preview migration" })
    ] }),
    c && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: "Export downloaded." }),
    r && /* @__PURE__ */ u(it, { label: "Confirm old task migration", className: "qz-notice qz-settings-notice", onCancel: () => s(null), children: [
      /* @__PURE__ */ u("strong", { children: [
        "Create ",
        r.tasks.filter((z) => !z.migrated).length,
        " ticket note(s)"
      ] }),
      /* @__PURE__ */ l("p", { children: "Quartizo backs up the database tasks before writing each ticket to a new file." }),
      r.warnings.map((z, q) => /* @__PURE__ */ l("p", { children: z }, q)),
      /* @__PURE__ */ l("ul", { className: "qz-settings-migration-files", children: r.tasks.map((z) => /* @__PURE__ */ u("li", { children: [
        z.title,
        " → ",
        /* @__PURE__ */ l("code", { children: z.path }),
        " (",
        z.status,
        ")",
        z.migrated && " · already migrated",
        z.noteRef && /* @__PURE__ */ u("span", { children: [
          " · linked note: ",
          z.noteRef
        ] }),
        z.slotId && /* @__PURE__ */ u("span", { children: [
          " · session: ",
          z.slotId
        ] })
      ] }, z.uid)) }),
      r.tasks.some((z) => z.changed) && !r.complete && /* @__PURE__ */ u("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: h, onChange: (z) => p(z.target.checked), disabled: f }),
        "I reviewed the changed converted notes; keep their latest contents when resuming"
      ] }),
      /* @__PURE__ */ u("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: f || !!n || r.complete || !r.tasks.length, onClick: () => void g(b), children: r.backup ? "Resume and verify migration" : "Back up and migrate" }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: f, onClick: () => s(null), children: "Cancel" })
      ] })
    ] }),
    o && /* @__PURE__ */ u("div", { className: "qz-settings-notice qz-settings-result", role: "status", children: [
      /* @__PURE__ */ u("p", { children: [
        o.migrated.length,
        " ticket note(s) migrated. ",
        o.complete ? "Migration verified." : `${o.remaining} task(s) remain; preview again to continue.`
      ] }),
      /* @__PURE__ */ u("code", { className: "qz-mono qz-muted", children: [
        "Backup: ",
        o.backup.directory
      ] })
    ] }),
    /* @__PURE__ */ l(xe, { failure: m })
  ] });
}
const ma = `${vt}/preferences`, ba = 5e3, hm = 3e4;
function In(e, t) {
  return {
    ...e,
    ...t,
    ...t.noteFolders && { noteFolders: { ...e.noteFolders, ...t.noteFolders } },
    ...t.folderAppearance && { folderAppearance: { ...e.folderAppearance, ...t.folderAppearance } },
    ...t.laneSort && { laneSort: { ...e.laneSort, ...t.laneSort } },
    ...t.conversations && { conversations: { ...e.conversations, ...t.conversations } }
  };
}
function Fn(e, t) {
  const n = Object.entries(t).filter(([a, r]) => (e == null ? void 0 : e[a]) !== r);
  return n.length ? Object.fromEntries(n) : void 0;
}
function Fs(e, t) {
  const { noteFolders: n, folderAppearance: a, laneSort: r, conversations: s, ...o } = t, i = Object.fromEntries(Object.entries(o).filter(([f, m]) => e[f] !== m)), c = n && Fn(e.noteFolders, n), d = a && Fn(e.folderAppearance, a), h = r && Fn(e.laneSort, r), p = s && Fn(e.conversations, s);
  return c && (i.noteFolders = c), d && (i.folderAppearance = d), h && (i.laneSort = h), p && (i.conversations = p), i;
}
const pm = /* @__PURE__ */ new Set(["lastTab", "conversations"]);
function fm(e) {
  const [t, n] = E(cg), a = H(t), r = H(), s = H(), [o, i] = E("loading"), [c, d] = E(!1), h = Oe((f) => (a.current = f, n(f), xs(f)), []), p = Oe((f) => {
    const m = a.current, g = Fs(m.values, f);
    Object.keys(g).length && (h({ ...m, values: In(m.values, g), pending: In(m.pending, g) }), clearTimeout(s.current), s.current = setTimeout(() => {
      var y;
      return (y = r.current) == null ? void 0 : y.call(r);
    }, 120));
  }, [h]);
  return V(() => {
    let f = !1, m = !1, g = !1, y;
    const b = () => ({ signal: AbortSignal.timeout(ba) }), z = async () => {
      if (!(f || m)) {
        clearTimeout(y), m = !0;
        try {
          if (!g) {
            const { legacy: q } = a.current, C = await Ae(Object.keys(q).length ? e.patch(ma, { changes: q, onlyIfMissing: !0 }, b()) : e.get(ma, b()), ba);
            if (f) return;
            const { pending: k } = a.current;
            h({ values: In(Hn(C.preferences), k), pending: k, legacy: {} }), g = !0;
          }
          for (; Object.keys(a.current.pending).length; ) {
            const q = a.current.pending;
            Object.keys(q).some((N) => !pm.has(N)) && i("saving");
            const C = await Ae(e.patch(ma, { changes: q }, b()), ba);
            if (f) return;
            const k = Fs(q, a.current.pending);
            h({ values: In(Hn(C.preferences), k), pending: k, legacy: {} });
          }
          i("saved");
        } catch {
          if (f) return;
          i(xs(a.current) ? "local" : "unavailable"), y = setTimeout(() => void z(), hm);
        } finally {
          m = !1, f || d(!0);
        }
      }
    };
    return r.current = () => void z(), z(), () => {
      f = !0, clearTimeout(y), clearTimeout(s.current), r.current = void 0;
    };
  }, [e, h]), { preferences: t.values, status: o, ready: c, update: p };
}
const gm = '.qz-app{--qz-canvas: var(--bg, Canvas);--qz-surface: var(--card, Canvas);--qz-elevated: var(--bg-elevated, Canvas);--qz-border: var(--border, color-mix(in srgb, CanvasText 18%, Canvas));--qz-text: var(--text-strong, CanvasText);--qz-muted: color-mix(in srgb, var(--muted, CanvasText) 78%, var(--qz-text));--qz-scale: 1;--qz-action-size: 32px;--qz-accent: var(--qz-accent-override, var(--accent, LinkText));--qz-accent-soft: var(--accent-subtle, color-mix(in srgb, var(--qz-accent) 13%, transparent));--qz-link: color-mix(in srgb, var(--qz-accent) 70%, var(--qz-text));--qz-ok: var(--ok, #4e9a6b);--qz-warning: var(--warn, #ad7628);--qz-danger: var(--danger, #c7465d);--qz-info: var(--info, #3d7fd9);--qz-progress: #8a6bd1;--qz-font-caption: .6875rem;--qz-font-footnote: .75rem;--qz-font-body: .8125rem;--qz-font-title: 1.0625rem;--qz-font-large-title: 1.5rem;--qz-space-1: 4px;--qz-space-2: 8px;--qz-space-3: 12px;--qz-space-4: 16px;--qz-space-5: 24px;--qz-space-6: 32px;--qz-radius-control: 6px;--qz-radius-card: 10px;--qz-radius-pill: 999px;--qz-reading-width: 1100px;container:qz-app / inline-size;width:100%;max-width:1560px;min-width:0;margin-inline:auto;padding:var(--qz-space-5) clamp(var(--qz-space-4),3%,40px) var(--qz-space-6);color:var(--qz-text)}.qz-app,.qz-app *{box-sizing:border-box}.qz-app [hidden]{display:none!important}.qz-app[data-contrast=high]{--qz-border: var(--qz-text);--qz-muted: var(--qz-text)}.qz-app[data-accent=custom]{--qz-accent-soft: color-mix(in srgb, var(--qz-accent) 13%, transparent)}.qz-app[data-motion=reduced] :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}@media (prefers-reduced-motion: reduce){.qz-app :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}.qz-app :where(h1,h2,h3,p,ul){margin:0}.qz-app :where(button,input,textarea,select){font:inherit}.qz-app :is(button,summary,input,textarea,select,.qz-board):focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-app :is(button,input,textarea,select):disabled{opacity:.55;cursor:default}.qz-app input[type=checkbox]{accent-color:var(--qz-accent)}.qz-icon{width:1rem;height:1rem;flex:none}.qz-header,.qz-brand,.qz-tabs,.qz-view-heading,.qz-toolbar,.qz-actions,.qz-inline-field{display:flex;align-items:center;min-width:0}.qz-header,.qz-view-heading,.qz-toolbar{justify-content:space-between;flex-wrap:wrap;gap:var(--qz-space-3) var(--qz-space-4)}.qz-header{padding:0 0 var(--qz-space-3);border-bottom:1px solid var(--qz-border)}.qz-brand{gap:var(--qz-space-2)}.qz-mark{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid color-mix(in srgb,var(--qz-accent) 34%,var(--qz-border));border-radius:var(--qz-radius-card);background:linear-gradient(145deg,var(--qz-accent-soft),var(--qz-surface));color:var(--qz-accent)}.qz-mark .qz-icon{width:21px;height:21px}.qz-brand h1{font-size:calc(var(--qz-font-title) * var(--qz-scale, 1));font-weight:700;letter-spacing:-.035em;line-height:1.1}.qz-workspace-slot{display:grid;flex:0 1 auto;align-items:center;max-width:100%}.qz-workspace-slot>*{grid-area:1 / 1}.qz-workspace{max-width:100%}.qz-workspace-note{justify-self:end;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-workspace[data-hidden]{visibility:hidden}.qz-workspace .qz-input{width:min(260px,65vw)}.qz-folder-dot{width:12px;height:12px;flex:none;border:1px solid var(--qz-border);border-radius:50%}.qz-return{justify-self:start;margin-block-end:var(--qz-space-2)}.qz-preference-notice{margin-block-end:var(--qz-space-3)}.qz-tabs{max-width:100%;gap:var(--qz-space-1);padding:var(--qz-space-1);border:1px solid var(--qz-border);border-radius:var(--qz-radius-card);background:var(--qz-surface)}.qz-tabs button{display:flex;align-items:center;justify-content:center;gap:var(--qz-space-2);min-height:36px;padding:var(--qz-space-2) var(--qz-space-3);border:1px solid transparent;border-radius:var(--qz-radius-control);background:transparent;color:var(--qz-muted);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:600;cursor:pointer}.qz-tabs button:hover{color:var(--qz-text);background:var(--qz-elevated)}.qz-tabs button[aria-selected=true]{border-color:color-mix(in srgb,var(--qz-accent) 25%,var(--qz-border));background:var(--qz-accent-soft);color:var(--qz-text)}.qz-tabs button[aria-selected=true] .qz-icon{color:var(--qz-accent)}.qz-content{padding-top:var(--qz-space-5)}.qz-stack{display:grid;gap:var(--qz-space-3);min-width:0}.qz-section-title{font-size:calc(var(--qz-font-large-title) * var(--qz-scale, 1));font-weight:700;letter-spacing:-.032em;line-height:1.17}.qz-section-description{margin-top:var(--qz-space-1);color:var(--qz-muted)}.qz-muted{color:var(--qz-muted);font-weight:400}.qz-mono{font:400 calc(var(--qz-font-footnote) * var(--qz-scale, 1))/1.5 var(--mono, ui-monospace, monospace)}.qz-path{display:block;min-width:0;overflow:hidden;color:var(--qz-muted);text-overflow:ellipsis;white-space:nowrap}.qz-note-headings :is(h1,h2,h3,h4,h5,h6){color:var(--qz-note-heading-color, var(--qz-preview-text, var(--qz-text)));line-height:1.25;font-weight:600}.qz-note-headings h1{font-size:1.802em;font-weight:700}.qz-note-headings h2{font-size:1.602em}.qz-note-headings h3{font-size:1.422em}.qz-note-headings h4{font-size:1.278em}.qz-note-headings h5{font-size:1.121em}.qz-note-headings h6{font-size:1em}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h1,h2),.qz-app[data-note-heading-lines=all] .qz-note-headings :is(h1,h2,h3,h4,h5,h6){padding-block-end:.25em;border-block-end:1px solid var(--qz-note-line-color, var(--mdnb-heading-rule-soft, var(--qz-border)))}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h3,h4,h5,h6){padding-inline-start:var(--qz-space-2);margin-inline-start:-10px;border-inline-start:2px solid var(--qz-note-line-color, var(--mdnb-heading-rail, var(--qz-border)))}.qz-actions{gap:var(--qz-space-2);flex-wrap:wrap}.qz-button{display:inline-flex;align-items:center;justify-content:center;gap:var(--qz-space-2);max-width:100%;min-height:36px;padding:var(--qz-space-1) var(--qz-space-3);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-surface);color:var(--qz-text);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:600;text-align:center;cursor:pointer}.qz-button:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-button[data-variant=primary]{border-color:var(--qz-accent);background:var(--qz-accent);color:var(--accent-fg, var(--qz-canvas))}.qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--accent-hover, var(--qz-accent));background:var(--accent-hover, var(--qz-accent))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]{color:var(--qz-accent-foreground, var(--qz-canvas))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--qz-accent);background:color-mix(in srgb,var(--qz-accent) 90%,var(--qz-canvas))}.qz-button[data-variant=quiet]{border-color:transparent;background:transparent;color:var(--qz-muted)}.qz-button[data-variant=quiet]:not(:disabled):hover{color:var(--qz-text)}.qz-icon-button{min-width:36px;padding-inline:var(--qz-space-2)}.qz-input{min-width:0;max-width:100%;min-height:36px;padding:var(--qz-space-2) var(--qz-space-2);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-elevated);color:var(--qz-text);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-input::placeholder{color:var(--qz-muted);opacity:1}.qz-field{display:grid;gap:var(--qz-space-1);min-width:0;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:600}.qz-field .qz-input{width:100%;font-weight:400}.qz-inline-field{gap:var(--qz-space-2);color:var(--qz-muted);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-inline-field .qz-input{max-width:min(36ch,52%);font-weight:600}.qz-check-label{display:flex;align-items:center;gap:var(--qz-space-2)}.qz-panel-surface{min-width:0;border:1px solid var(--qz-border);border-radius:var(--qz-radius-card);background:var(--qz-surface)}.qz-notice{padding:var(--qz-space-3) var(--qz-space-3);border:1px solid color-mix(in srgb,var(--qz-warning) 42%,var(--qz-border));border-radius:var(--qz-radius-card);background:color-mix(in srgb,var(--qz-warning) 7%,var(--qz-surface));font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-notice[data-variant=neutral]{border-color:var(--qz-border);background:var(--qz-surface)}.qz-notice.qz-error{border-color:color-mix(in srgb,var(--qz-danger) 53%,var(--qz-border));background:color-mix(in srgb,var(--qz-danger) 9%,var(--qz-surface))}.qz-empty{display:grid;place-items:center;gap:var(--qz-space-2);padding:var(--qz-space-5) var(--qz-space-4);border:1px dashed var(--qz-border);border-radius:var(--qz-radius-card);color:var(--qz-muted);text-align:center}.qz-empty :is(h2,h3){color:var(--qz-text);font-size:calc(var(--qz-font-title) * var(--qz-scale, 1));font-weight:650}.qz-empty .qz-button{margin-top:var(--qz-space-1)}.qz-empty-icon,.qz-note-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:var(--qz-radius-card);background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.qz-board-meta{gap:2px var(--qz-space-3);padding-block:2px}.qz-board-meta>.qz-actions{margin-inline-start:auto}.qz-result-count{color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));font-weight:600}.qz-index{display:inline-flex;align-items:baseline;gap:var(--qz-space-2);color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-index:empty{display:none}.qz-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(172px,1fr);gap:var(--qz-space-3);min-width:0;padding:2px 2px var(--qz-space-3);overflow-x:auto;overscroll-behavior-inline:contain}.qz-lane{--qz-status: var(--qz-muted);min-width:0;min-height:308px;padding:var(--qz-space-2);border:1px solid color-mix(in srgb,var(--qz-status) 20%,var(--qz-border));border-radius:var(--qz-radius-card);background:linear-gradient(180deg,color-mix(in srgb,var(--qz-status) 7%,var(--qz-surface)),var(--qz-surface) 105px)}.qz-app [data-lane-status=ready]{--qz-status: var(--qz-info)}.qz-app [data-lane-status=in_progress]{--qz-status: var(--qz-progress)}.qz-app [data-lane-status=review]{--qz-status: var(--qz-warning)}.qz-app [data-lane-status=done]{--qz-status: var(--qz-ok)}.qz-app [data-lane-status=repair]{--qz-status: var(--qz-danger)}.qz-lane-heading{display:flex;align-items:center;gap:var(--qz-space-2);padding:var(--qz-space-1) 2px var(--qz-space-3);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-dot{width:8px;height:8px;flex:none;border-radius:50%;background:var(--qz-status, var(--qz-ok))}.qz-dot[data-attention=true]{background:var(--qz-warning)}.qz-count{margin-inline-start:auto;padding:1px var(--qz-space-2);border:1px solid var(--qz-border);border-radius:var(--qz-radius-pill);color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-lane-empty{padding:var(--qz-space-3);border:1px dashed var(--qz-border);border-radius:var(--qz-radius-control);color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));text-align:center}.qz-cards,.qz-todo-list{list-style:none;padding:0}.qz-cards{display:grid;gap:var(--qz-space-2)}.qz-cards li{min-width:0}.qz-cards li[draggable=true]{cursor:grab}.qz-cards li[draggable=true]:active{cursor:grabbing}.qz-ticket{border:1px solid var(--qz-border);border-radius:var(--qz-radius-card);background:var(--qz-elevated);box-shadow:var(--shadow-sm, none)}.qz-ticket:hover,.qz-ticket:focus-within{border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-content{display:grid;gap:var(--qz-space-1);padding:var(--qz-space-3) var(--qz-space-3) var(--qz-space-2)}.qz-note-link{display:flex;align-items:start;justify-content:space-between;gap:var(--qz-space-2);min-height:28px;padding:var(--qz-space-1) 0;border:0;background:transparent;color:var(--qz-text);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:650;line-height:1.4;text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-link .qz-icon{width:13px;height:13px;margin-top:var(--qz-space-1);color:var(--qz-muted)}.qz-note-link:hover{text-decoration:underline}.qz-ticket-progress{display:flex;align-items:center;gap:var(--qz-space-2);margin-top:var(--qz-space-1);color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-ticket-progress progress{width:min(54px,40%);height:5px;accent-color:var(--qz-ok);border:0;border-radius:var(--qz-radius-control);overflow:hidden}.qz-ticket-progress progress::-webkit-progress-bar{background:var(--qz-border)}.qz-ticket-progress progress::-webkit-progress-value{border-radius:var(--qz-radius-control);background:var(--qz-ok)}.qz-badge{padding:2px var(--qz-space-1);border-radius:var(--qz-radius-control);background:color-mix(in srgb,var(--qz-warning) 17%,var(--qz-surface));font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-ticket-footer{position:relative;padding:var(--qz-space-1);border-top:1px solid var(--qz-border)}.qz-ticket-status{padding-inline-end:calc(var(--qz-action-size) + var(--qz-space-2))}.qz-ticket-status .qz-input{width:100%;min-height:var(--qz-action-size);padding:var(--qz-space-1) var(--qz-space-2);border-color:var(--qz-border);background:var(--qz-surface);color:var(--qz-text)}.qz-ticket-status .qz-input:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-actions summary{position:absolute;inset-block-start:5px;inset-inline-end:5px;min-height:var(--qz-action-size);min-width:var(--qz-action-size);list-style:none}.qz-ticket-actions summary::-webkit-details-marker{display:none}.qz-ticket-action-list{display:grid;gap:1px;margin-top:var(--qz-space-1);padding-top:var(--qz-space-1);border-top:1px solid var(--qz-border)}.qz-ticket-action-list .qz-button{justify-content:start;min-height:32px;text-align:start}.qz-app .qz-destructive:not(:disabled),.qz-app .qz-destructive:not(:disabled):hover{color:var(--qz-danger)}.qz-app [role=alertdialog]:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-app dialog.qz-dialog{margin:auto;width:min(460px,calc(100vw - 32px));max-height:calc(100dvh - 48px);padding:var(--qz-space-4);border:1px solid var(--qz-border);border-radius:var(--qz-radius-card);background:var(--qz-elevated, var(--qz-surface));color:var(--qz-text);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));overflow-wrap:anywhere;overflow-y:auto;box-shadow:0 12px 40px #00000040}.qz-app dialog.qz-dialog::backdrop{background:#00000059}.qz-app dialog.qz-dialog>p{margin:0}.qz-lane[data-drop-target]{border-color:var(--qz-accent);box-shadow:0 0 0 2px var(--qz-accent-soft),inset 0 0 0 1px var(--qz-accent)}.qz-cards li[data-drop-before]{box-shadow:0 -3px 0 -1px var(--qz-accent)}.qz-cards li[data-drop-before]{position:relative}.qz-cards li[data-drop-before]:before{content:"";position:absolute;inset-inline:0;inset-block-start:-6px;height:3px;border-radius:2px;background:var(--qz-accent)}.qz-ticket-form{display:grid;gap:var(--qz-space-3);max-width:630px;padding:var(--qz-space-4)}.qz-ticket-form h3{font-size:calc(var(--qz-font-title) * var(--qz-scale, 1));font-weight:650}.qz-note-preview{max-height:180px;margin:0;padding:var(--qz-space-3);overflow:auto;background:var(--qz-canvas);white-space:pre-wrap;overflow-wrap:anywhere}.qz-todos{width:100%;max-width:var(--qz-reading-width)}.qz-todo-search-row{display:flex;align-items:center;gap:var(--qz-space-2)}.qz-todo-search{flex:1}.qz-todo-search-row .qz-count{margin-inline-start:var(--qz-space-1)}.qz-todo-filters{display:flex;flex-wrap:wrap;gap:var(--qz-space-3);padding:var(--qz-space-3)}.qz-todo-filters .qz-field{flex:1 1 160px}.qz-search{position:relative;display:block}.qz-search .qz-icon{position:absolute;inset-block-start:10px;inset-inline-start:9px;color:var(--qz-muted);pointer-events:none}.qz-search .qz-input{padding-inline-start:var(--qz-space-6)}.qz-todo-header{display:flex;align-items:center;gap:var(--qz-space-3);min-width:0;padding:var(--qz-space-3) var(--qz-space-3)}.qz-todo-identity{flex:1;min-width:0}.qz-todo-identity h3{display:flex;align-items:center;flex-wrap:wrap;gap:var(--qz-space-1) var(--qz-space-2);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-todo-meta{display:flex;align-items:baseline;gap:var(--qz-space-2);color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-todo-meta>span:first-child{min-width:0;overflow-wrap:anywhere}.qz-status-pill{--qz-status: var(--qz-muted);display:inline-flex;align-items:center;gap:var(--qz-space-1);padding:1px var(--qz-space-2);border-radius:var(--qz-radius-pill);background:color-mix(in srgb,var(--qz-status) 13%,var(--qz-surface));font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));font-weight:500}.qz-status-pill .qz-dot{width:6px;height:6px}.qz-todo-row{display:flex;align-items:center;border-top:1px solid var(--qz-border)}.qz-todo-row:hover,.qz-todo-row:focus-within{background:var(--qz-elevated)}.qz-todo-row:last-child{border-radius:0 0 var(--qz-radius-card) var(--qz-radius-card)}.qz-todo-check{display:flex;flex:none;align-self:stretch;align-items:start;padding:var(--qz-space-3) 0 var(--qz-space-3) var(--qz-space-3);cursor:pointer}.qz-todo-check input{flex:none;-webkit-appearance:none;-moz-appearance:none;appearance:none;display:grid;place-content:center;width:18px;height:18px;margin:1px 0 0;border:1.5px solid var(--qz-muted);border-radius:50%;background:transparent;cursor:inherit}.qz-todo-check input:checked{border-color:var(--qz-accent);background:var(--qz-accent)}.qz-todo-check input:checked:after{content:"";width:8px;height:8px;border-radius:50%;background:var(--qz-surface)}.qz-todo-check input:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-todo-check:has(input:disabled){cursor:default;opacity:.6}.qz-todo-open{display:grid;flex:1;gap:2px;min-width:0;padding:var(--qz-space-3);border:0;background:none;color:inherit;font:inherit;text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-todo-open:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px;border-radius:var(--qz-radius-control)}.qz-todo-where{color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-todo-row[data-checked=true] .qz-todo-text{color:var(--qz-muted);text-decoration:line-through}@container qz-app (max-width: 650px){.qz-board{grid-auto-columns:clamp(170px,65cqi,244px)}}@container qz-app (max-width: 820px){.qz-header{gap:var(--qz-space-3)}.qz-brand h1,.qz-workspace-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.qz-tabs{flex:1 1 auto;justify-content:center}.qz-header .qz-workspace .qz-input{width:min(200px,30cqi);max-width:100%}}@container qz-app (max-width: 1200px){.qz-app[data-interface-text] .qz-header{display:flex}.qz-app[data-interface-text] .qz-tabs{width:100%;order:1;flex-wrap:wrap;justify-content:center}.qz-app[data-interface-text] .qz-tabs button{padding-inline:var(--qz-space-1)}}@container qz-app (max-width: 520px){.qz-header{flex-wrap:wrap;gap:var(--qz-space-3);padding-bottom:var(--qz-space-3)}.qz-header .qz-workspace .qz-input{width:auto}.qz-tabs{width:100%;order:1}.qz-tabs button{flex:1;gap:var(--qz-space-1);padding-inline:var(--qz-space-1)}.qz-content{padding-top:var(--qz-space-4)}.qz-inline-field{width:100%}.qz-inline-field .qz-input{flex:1;max-width:none}.qz-board-meta>.qz-actions{margin-inline-start:0}.qz-todo-header{padding-inline:var(--qz-space-3)}.qz-todo-header .qz-note-icon{display:none}}@media (pointer: coarse){.qz-app{--qz-action-size: 44px}.qz-app :is(.qz-button,.qz-tabs button,.qz-input,.qz-ticket-status .qz-input,.qz-ticket-actions summary,.qz-note-tree :is(summary,button),.qz-todo-check,.qz-settings-check,.qz-note-link){min-height:44px}.qz-app :is(.qz-icon-button,.qz-color-swatches button){min-width:44px}.qz-color-swatches button{min-height:44px}.qz-todo-check input{width:22px;height:22px}.qz-todo-open{min-height:44px}.qz-note-link{align-items:center}}@media (hover: none){.qz-note-block .qz-note-edit-block{opacity:1}}@container qz-app (max-width: 440px){.qz-tabs .qz-icon{display:none}}@container qz-app (max-width: 360px){.qz-tabs{gap:0;padding-inline:1px;flex-wrap:wrap}.qz-tabs button{padding-inline:1px}.qz-header .qz-workspace .qz-input{max-width:min(190px,60vw)}}.qz-app[data-interface-text=large]{--qz-scale: 1.25}.qz-app[data-interface-text=largest]{--qz-scale: 1.5}.qz-loading{padding:var(--qz-space-2) 2px}.qz-skeleton{display:grid;gap:var(--qz-space-2)}.qz-skeleton-bar{display:block;height:12px;border-radius:var(--qz-radius-control);background:color-mix(in srgb,var(--qz-muted) 16%,transparent);animation:qz-pulse 1.4s ease-in-out infinite}.qz-skeleton-bar:nth-child(2){width:82%}.qz-skeleton-bar:nth-child(3){width:64%}@keyframes qz-pulse{50%{opacity:.45}}.qz-board-hint{font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-menu{position:relative}.qz-menu-list{position:absolute;inset-block-start:calc(100% + 4px);inset-inline-end:0;z-index:5;display:grid;gap:2px;min-width:200px;padding:var(--qz-space-1);background:var(--qz-elevated);box-shadow:var(--shadow-md, 0 6px 20px rgb(0 0 0 / .18))}.qz-menu-list .qz-button{justify-content:start;width:100%;text-align:start}.qz-menu-list .qz-button[aria-pressed=true]:after{content:"";flex:none;width:.55em;height:.3em;margin-inline-start:auto;border-inline-start:2px solid currentColor;border-block-end:2px solid currentColor;transform:translateY(-.1em) rotate(-45deg)}.qz-menu-list .qz-button[aria-disabled=true]{opacity:.55;cursor:default}.qz-menu-list hr{width:100%;margin:var(--qz-space-1) 0;border:0;border-top:1px solid var(--qz-border)}.qz-board-wrap{position:relative;min-width:0}.qz-board-wrap:before,.qz-board-wrap:after{content:"";position:absolute;inset-block:0;z-index:1;width:28px;opacity:0;pointer-events:none;transition:opacity .15s}.qz-board-wrap:before{inset-inline-start:0;background:linear-gradient(to right,var(--qz-canvas),transparent)}.qz-board-wrap:after{inset-inline-end:0;background:linear-gradient(to left,var(--qz-canvas),transparent)}.qz-board-wrap[data-more-start]:before,.qz-board-wrap[data-more-end]:after{opacity:.9}', mm = ".qz-chat{width:100%;max-width:var(--qz-reading-width)}.qz-chat-heading{position:relative}.qz-chat-heading>div:first-child{min-width:0;max-width:100%}.qz-chat-workspace{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 var(--qz-space-2);min-width:0;margin:var(--qz-space-1) 0 0;color:var(--qz-muted);overflow-wrap:anywhere}.qz-chat-workspace strong{color:var(--qz-text)}.qz-chat-workspace-path{font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-chat-composer-controls{display:contents}.qz-chat-controls{display:flex;flex-wrap:wrap;align-items:center;gap:var(--qz-space-2)}.qz-chat-embed{height:max(380px,calc(100dvh - 264px));overflow:hidden}.qz-chat-embed [data-role=user] .message-bubble.user-bubble{max-width:min(78%,680px);border:1px solid color-mix(in srgb,var(--qz-accent) 38%,var(--qz-border));border-end-end-radius:4px;background:color-mix(in srgb,var(--qz-accent) 16%,var(--qz-surface));color:var(--qz-text)}.qz-chat-embed [data-role=assistant] .message-bubble:not(.user-bubble){padding-inline-start:var(--qz-space-3);border-inline-start:3px solid color-mix(in srgb,var(--qz-muted) 45%,transparent)}@media (forced-colors: active){.qz-chat-embed [data-role=user] .message-bubble.user-bubble{border-color:Highlight}.qz-chat-embed [data-role=assistant] .message-bubble:not(.user-bubble){border-inline-start-color:CanvasText}.qz-picker-trigger[aria-expanded=true]{outline:1px solid Highlight;outline-offset:-1px}.qz-picker-list{border:1px solid CanvasText}.qz-picker-option:disabled{color:GrayText;opacity:1}.qz-picker-option[aria-checked=true]{color:Highlight}}.qz-picker{position:relative;display:inline-flex;flex:none}.qz-picker-trigger{display:inline-flex;align-items:center;gap:var(--qz-space-1);height:28px;padding:0 var(--qz-space-2);border:0;border-radius:var(--qz-radius-control);background:transparent;color:var(--qz-muted);font:inherit;font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));white-space:nowrap;cursor:pointer}.qz-picker-trigger:hover,.qz-picker-trigger[aria-expanded=true]{background:var(--qz-accent-soft);color:var(--qz-text)}.qz-picker-trigger:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px}.qz-picker-trigger .qz-icon{flex:none;width:13px;height:13px}.qz-picker-label{overflow:hidden;max-width:16ch;text-overflow:ellipsis}.qz-picker-list{position:fixed;z-index:30;display:grid;gap:2px;width:min(280px,calc(100vw - 16px));max-height:calc(100dvh - 16px);overflow-y:auto;padding:var(--qz-space-1);background:var(--qz-elevated, var(--qz-surface));box-shadow:0 8px 24px #00000038}.qz-picker-choices{display:grid;gap:2px}.qz-picker-option{display:flex;align-items:flex-start;gap:var(--qz-space-2);width:100%;padding:var(--qz-space-2) var(--qz-space-2);border:0;border-radius:var(--qz-radius-control);background:transparent;color:var(--qz-text);font:inherit;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));text-align:start;cursor:pointer}.qz-picker-option:hover:not(:disabled),.qz-picker-option:focus-visible{background:var(--qz-accent-soft)}.qz-picker-option:focus-visible{outline:2px solid var(--qz-accent);outline-offset:-2px}.qz-picker-option:disabled{cursor:default;opacity:.55}.qz-picker-option[aria-checked=true]{color:var(--qz-link)}.qz-picker-option .qz-icon{flex:none;width:13px;height:13px;margin-block-start:var(--qz-space-1)}.qz-picker-text{display:grid;flex:1;min-width:0}.qz-picker-text strong{font-weight:600;overflow-wrap:anywhere}.qz-picker-text small{color:var(--qz-muted);font-size:calc(var(--qz-font-caption) * var(--qz-scale, 1));line-height:1.35}.qz-picker-error,.qz-picker-note{margin:0;padding:var(--qz-space-1) var(--qz-space-2);font-size:calc(var(--qz-font-caption) * var(--qz-scale, 1))}.qz-picker-error{color:var(--qz-danger)}.qz-picker-note{color:var(--qz-muted)}.qz-approval [data-mode=reads]{color:var(--qz-accent)}.qz-approval [data-mode=trust]{color:var(--qz-ok)}.qz-approval [data-mode=yolo]{color:var(--qz-danger)}.qz-chat-start{display:grid;gap:var(--qz-space-3);min-width:0}.qz-chat-suggestions{justify-content:center}.qz-chat-above{display:grid;gap:var(--qz-space-2);min-width:0;max-height:40dvh;overflow-y:auto}.qz-chat-above:empty{display:none}.qz-chat-embed .qz-chat-above{padding:var(--qz-space-2) var(--qz-space-3)}.qz-chat-embed .qz-chat-above:empty{padding:0}.qz-chat-message{display:flex;align-items:center;justify-content:space-between;gap:var(--qz-space-2)}.qz-chat-failed{max-height:120px;margin:0;padding-inline-start:var(--qz-space-3);border-inline-start:3px solid var(--qz-border);overflow-y:auto;white-space:pre-wrap}.qz-chat-chip{display:flex;align-items:center;justify-self:start;gap:var(--qz-space-2);max-width:100%;padding-inline-start:var(--qz-space-3);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-accent-soft)}.qz-chat-chip .qz-icon-button{flex:none}.qz-chat-note,.qz-chat-skill{gap:var(--qz-space-2)}.qz-chat-composer{display:grid;gap:var(--qz-space-2);padding:var(--qz-space-3)}.qz-chat-composer textarea{width:100%;min-height:76px;resize:vertical}.qz-chat-composer .qz-actions{justify-content:flex-end}.qz-link-button{padding:0;border:0;background:none;color:var(--qz-link, var(--qz-accent));font:inherit;text-decoration:underline;cursor:pointer}.qz-link-button:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-changes-dialog{margin:auto;width:min(960px,calc(100vw - 32px));max-height:calc(100dvh - 48px);padding:var(--qz-space-4);border:1px solid var(--qz-border);border-radius:var(--qz-radius-card);background:var(--qz-elevated, var(--qz-surface));color:var(--qz-text);overflow-y:auto}.qz-changes-dialog::backdrop{background:#00000059}.qz-changes-dialog h2,.qz-changes-dialog h3{margin:0}.qz-changes-heading,.qz-changes-group{display:flex;align-items:center;justify-content:space-between;gap:var(--qz-space-2)}.qz-change-list{display:grid;gap:var(--qz-space-2);margin:0;padding:0;list-style:none}.qz-change{display:grid;gap:var(--qz-space-2);min-width:0;padding:var(--qz-space-2);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control)}.qz-change-head{display:flex;flex-wrap:wrap;align-items:center;gap:var(--qz-space-2);min-width:0}.qz-change-path{min-width:0;overflow-wrap:anywhere}.qz-change-counts{color:var(--qz-muted)}.qz-change-lint{color:var(--qz-warning)}.qz-change-actions{display:flex;gap:var(--qz-space-2);margin-inline-start:auto}.qz-change-summary,.qz-change-outcome{margin:0}.qz-change-outcome[data-status=restored]{color:var(--qz-ok)}.qz-change-outcome[data-status=conflict],.qz-change-outcome[data-status=failed]{color:var(--qz-danger)}.qz-change-findings{margin:0;padding-inline-start:var(--qz-space-4)}.qz-change-findings [data-severity=error]{color:var(--qz-danger)}.qz-diff{overflow:auto;border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-surface)}.qz-diff-row{display:flex;box-sizing:border-box;min-width:max-content;line-height:18px;white-space:pre}.qz-diff-row[data-kind=add]{background:color-mix(in srgb,var(--qz-ok) 16%,transparent)}.qz-diff-row[data-kind=del]{background:color-mix(in srgb,var(--qz-danger) 16%,transparent)}.qz-diff-row[data-kind=hunk]{color:var(--qz-muted);background:var(--qz-accent-soft)}.qz-diff-num{flex:none;width:4.5ch;padding-inline-end:1ch;color:var(--qz-muted);text-align:end;-webkit-user-select:none;user-select:none}.qz-diff-sign{flex:none;width:2ch;-webkit-user-select:none;user-select:none}.qz-diff-text{padding-inline-end:var(--qz-space-2)}.qz-diff-notes{margin:0;padding-inline-start:var(--qz-space-4)}.qz-diff-both{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:var(--qz-space-2)}", bm = '.qz-board-view-panel{padding:var(--qz-space-3)}.qz-board-view-settings{display:flex;flex-wrap:wrap;align-items:start;gap:var(--qz-space-4) var(--qz-space-5);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-board-view-settings>.qz-check-label{align-self:center}.qz-board-setting-group{display:grid;gap:var(--qz-space-2);min-inline-size:0;margin:0;padding:0;border:0}.qz-board-setting-group legend{margin-bottom:var(--qz-space-2);padding:0;font-weight:600}.qz-board-order-group{flex-basis:100%}.qz-board-order-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:var(--qz-space-2) var(--qz-space-3)}.qz-board[data-density=compact]{gap:var(--qz-space-2)}.qz-board[data-density=compact] .qz-lane{padding:var(--qz-space-2)}.qz-board[data-density=compact] .qz-lane-heading{padding-block-end:var(--qz-space-2)}.qz-board[data-density=compact] .qz-cards{gap:var(--qz-space-1)}.qz-board[data-density=compact] .qz-ticket-content{gap:2px;padding:var(--qz-space-2)}.qz-board[data-density=compact] .qz-ticket-footer{padding-block:2px}.qz-board[data-density=compact] .qz-ticket{--qz-ticket-inset: var(--qz-space-1)}.qz-board[data-density=compact] .qz-ticket-status+.qz-ticket-actions summary{inset-block-start:2px}.qz-lane-help{margin:0 2px var(--qz-space-2);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-folder-label{display:inline-flex;align-items:center;gap:var(--qz-space-1);overflow-wrap:anywhere}.qz-folder-label-dot{flex:none;width:.55em;height:.55em;border-radius:50%;background:var(--qz-folder-label-color)}.qz-ticket-badges{flex-wrap:wrap}.qz-ticket-badges .qz-folder-label{padding:2px var(--qz-space-1);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-todo-saved-filters{flex-basis:100%}.qz-todo-saved-filters summary{display:inline-flex;width:fit-content;list-style:none}.qz-todo-saved-filters summary::-webkit-details-marker{display:none}.qz-todo-saved-filters summary:after{content:"▾";color:var(--qz-muted)}.qz-todo-saved-filters[open] summary:after{content:"▴"}.qz-todo-saved-controls{display:grid;gap:var(--qz-space-2);padding-block-start:var(--qz-space-3)}.qz-todo-saved-row{display:flex;flex-wrap:wrap;align-items:end;gap:var(--qz-space-2)}.qz-todo-filters .qz-todo-saved-row .qz-field{flex:0 1 240px}.qz-todo-saved-row>p{flex-basis:100%;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}.qz-header>.qz-workspace{justify-self:end}@container qz-app (max-width: 860px){.qz-header{display:flex}}.qz-success{display:flex;align-items:center;gap:var(--qz-space-2);padding:var(--qz-space-2) var(--qz-space-3);border:1px solid color-mix(in srgb,var(--qz-ok) 45%,var(--qz-border));border-radius:var(--qz-radius-card);background:color-mix(in srgb,var(--qz-ok) 9%,var(--qz-surface));font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-success .qz-icon{color:var(--qz-ok)}.qz-notice-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--qz-space-2) var(--qz-space-3)}.qz-form-hint,.qz-field-hint{font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));font-weight:400}.qz-todo-heading{color:var(--qz-muted);font-size:.9em}@media (pointer: coarse){.qz-board-hint{display:none}}@media (max-width: 640px){.qz-tasks-view .qz-section-description,.qz-narrow-hide{display:none}.qz-board-meta{margin-block:-4px}}.qz-ticket{position:relative;--qz-ticket-inset: var(--qz-space-2)}.qz-ticket-footer:not(:has(.qz-ticket-status)){position:static;padding:0;border-top:0}.qz-ticket:not(:has(.qz-ticket-status)) .qz-ticket-content{padding-block-start:var(--qz-ticket-inset);padding-inline-end:calc(var(--qz-action-size) + var(--qz-space-4))}.qz-ticket:not(:has(.qz-ticket-status)) .qz-note-link{min-height:var(--qz-action-size);align-items:center;padding-block:0}.qz-ticket:not(:has(.qz-ticket-status)) .qz-note-link .qz-icon{width:16px;height:16px;align-self:flex-start;margin-top:calc((var(--qz-action-size) - 16px) / 2)}.qz-ticket-footer:not(:has(.qz-ticket-status)) .qz-ticket-actions summary{inset-block-start:var(--qz-ticket-inset);inset-inline-end:var(--qz-space-2);width:var(--qz-action-size);padding:0;color:var(--qz-muted)}.qz-ticket-footer:not(:has(.qz-ticket-status)) .qz-ticket-actions[open] .qz-ticket-action-list{margin:0 var(--qz-space-1) var(--qz-space-1)}.qz-ticket-move{display:grid;gap:1px;padding-bottom:var(--qz-space-1);border-bottom:1px solid var(--qz-border)}.qz-ticket-move-label{padding:var(--qz-space-1) var(--qz-space-2) 0;font-size:calc(var(--qz-font-caption) * var(--qz-scale, 1))}.qz-ticket-move .qz-button{justify-content:start;gap:var(--qz-space-2);min-height:32px;text-align:start}.qz-board-view-heading{display:flex;align-items:center;justify-content:space-between;gap:var(--qz-space-2);margin-bottom:var(--qz-space-2)}.qz-board-view-heading h3,.qz-notice-title{margin:0;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}', vm = ".qz-notes-layout{display:grid;grid-template-columns:minmax(190px,1fr) minmax(0,3fr);gap:var(--qz-space-3);align-items:start}.qz-note-browser,.qz-note-editor,.qz-note-create{display:grid;gap:var(--qz-space-3);padding:var(--qz-space-3)}.qz-note-browser{max-height:72vh;overflow:auto}.qz-note-browser-heading{display:flex;align-items:center;gap:var(--qz-space-2);min-width:0;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-note-browser-icon{display:inline-flex;flex:none;color:var(--qz-accent)}.qz-note-pins{display:grid;gap:var(--qz-space-1)}.qz-note-create{grid-template-columns:minmax(0,1fr) auto;align-items:end}.qz-note-create .qz-error,.qz-note-create>p{grid-column:1 / -1;margin:0}.qz-note-tree{display:grid;gap:var(--qz-space-1);padding:0;list-style:none}.qz-note-tree .qz-note-tree{margin-inline-start:var(--qz-space-3)}.qz-note-tree :is(summary,button){width:100%;min-height:32px;padding:var(--qz-space-1) var(--qz-space-2);border:1px solid transparent;border-radius:var(--qz-radius-control);background:transparent;color:var(--qz-text);text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-tree :is(summary,button){display:flex;align-items:center;gap:var(--qz-space-2)}.qz-note-tree summary{list-style:none}.qz-note-tree summary::-webkit-details-marker{display:none}.qz-note-tree-arrow{display:flex;flex:none;transform:rotate(-90deg)}.qz-note-tree details[open]>summary>.qz-note-tree-arrow{transform:none}.qz-note-tree-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-tree :is(summary,button):hover{background:var(--qz-elevated)}.qz-note-tree button[aria-current=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-note-toolbar{gap:var(--qz-space-2)}.qz-note-toolbar-file{display:flex;flex:1 1 18ch;align-items:center;gap:var(--qz-space-2);min-width:0}.qz-note-toolbar-file .qz-path{min-width:0}.qz-note-pinned-mark{display:inline-flex;flex:none;color:var(--qz-muted)}.qz-menu-shortcut{margin-inline-start:auto;padding-inline-start:var(--qz-space-3);color:var(--qz-muted)}.qz-note-column{width:100%;max-width:800px;margin-inline:auto;padding-inline:var(--qz-space-4)}.qz-note-column-narrow{max-width:620px}.qz-note-column-wide{max-width:1000px}.qz-note-column-full{max-width:none}.qz-note-text,.qz-note-block-text{resize:vertical;font:400 var(--qz-note-raw-size, 1rem)/var(--qz-note-line-height, 1.55) var(--mono, ui-monospace, monospace)}.qz-app:has(.qz-notes-tab:not([hidden]) .qz-note-source),.qz-content:has(>.qz-notes-tab:not([hidden]) .qz-note-source),.qz-notes-tab:has(.qz-note-source),.qz-notes-view:has(.qz-note-source),.qz-note-editor:has(.qz-note-source),.qz-note-source{display:flex;flex:1;flex-direction:column}.qz-notes-layout:has(.qz-note-source){flex:1}.qz-note-split:has(.qz-note-source){flex:1}.qz-note-main:has(.qz-note-source){display:flex;flex-direction:column;gap:var(--qz-space-3)}.qz-note-editor:has(.qz-note-source){align-self:stretch}.qz-note-text{flex:1 0 auto;min-height:360px}.qz-app .qz-note-source textarea.qz-note-text{min-height:360px}.qz-note-message{font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-note-message:empty{display:none}.qz-note-save-status{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-notes-rendered{min-width:0;min-height:360px;padding-block:var(--qz-space-3) var(--qz-space-6);font:400 var(--qz-note-text-size, 1rem)/var(--qz-note-line-height, 1.55) var(--qz-note-font, var(--font-body, sans-serif));overflow-wrap:anywhere}.qz-notes-rendered :is(p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6){margin:0 0 .9em}.qz-notes-rendered :is(ul,ol){padding-inline-start:1.5em}.qz-notes-rendered :is(code,pre){font-family:var(--mono, ui-monospace, monospace);font-size:.9em}.qz-notes-rendered pre code{font-size:inherit}.qz-notes-rendered pre{overflow-x:auto;padding:var(--qz-space-3);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-elevated)}.qz-notes-rendered blockquote{padding:var(--qz-space-2) var(--qz-space-3);border-inline-start:3px solid var(--qz-border)}.qz-notes-rendered blockquote>:last-child{margin-block-end:0}.qz-notes-rendered :not(pre)>code{padding:.1em .3em;border-radius:var(--qz-radius-control);background:var(--qz-elevated)}.qz-notes-rendered :is(.hljs-keyword,.hljs-selector-tag,.hljs-meta){color:color-mix(in srgb,var(--qz-accent) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-string,.hljs-regexp){color:color-mix(in srgb,var(--qz-ok) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-number,.hljs-literal,.hljs-variable){color:color-mix(in srgb,var(--qz-warning) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-title,.hljs-attr,.hljs-built_in,.hljs-attribute){color:color-mix(in srgb,var(--qz-info) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-comment,.hljs-quote){color:var(--qz-muted);font-style:italic}.qz-notes-rendered table{display:block;border-collapse:collapse;overflow-x:auto}.qz-notes-rendered :is(th,td){padding:var(--qz-space-1) var(--qz-space-2);border:1px solid var(--qz-border)}.qz-notes-rendered a{color:var(--qz-link)}.qz-note-task{list-style:none}.qz-note-task-checkbox{accent-color:var(--qz-accent);margin-inline:0 .25em}.qz-note-task-completed>.qz-note-task-text,.qz-note-task-completed>p>.qz-note-task-text{color:var(--qz-muted);text-decoration:line-through}.qz-note-block{position:relative;display:flow-root}.qz-note-block:has(.qz-note-edit-block){padding-inline-end:28px}.qz-note-block .qz-note-edit-block{position:absolute;inset-block-start:0;inset-inline-end:0;min-height:24px;width:24px;padding:2px;color:var(--qz-muted);opacity:0}.qz-note-block:hover .qz-note-edit-block,.qz-note-block:focus-within .qz-note-edit-block,.qz-note-edit-block:focus-visible{opacity:1}.qz-note-block-editor{display:grid;gap:var(--qz-space-2);margin-block-end:.9em}.qz-note-block-editor .qz-actions{justify-content:end}.qz-block-hint{margin-inline-end:auto}.qz-wikilink{max-width:100%;padding:0;border:0;background:transparent;color:var(--qz-link);font:inherit;text-align:start;text-decoration:underline;overflow-wrap:anywhere;cursor:pointer}.qz-note-backlinks{border-top:1px solid var(--qz-border);padding-top:var(--qz-space-3)}.qz-note-backlinks h3{margin:0 0 var(--qz-space-2);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-note-backlinks ul{display:grid;gap:var(--qz-space-1);margin:0;padding-inline-start:1.25em}.qz-note-image{color:var(--qz-muted)}.qz-note-deleted{display:flex;flex-wrap:wrap;align-items:center;gap:var(--qz-space-2)}.qz-note-deleted>span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.qz-note-deleted .qz-error{flex-basis:100%}.qz-notes-back{display:none;justify-self:start}.qz-note-split{display:grid;gap:var(--qz-space-3);min-width:0}.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr) minmax(240px,340px)}.qz-note-main{display:grid;gap:var(--qz-space-3);align-content:start;min-width:0}.qz-tag{display:inline;padding:0 .35em;border:0;border-radius:var(--qz-radius-pill);background:var(--qz-accent-soft);color:color-mix(in srgb,var(--qz-accent) 55%,var(--qz-text));font:inherit;font-size:.92em;white-space:nowrap}button.qz-tag{cursor:pointer}button.qz-tag:hover{background:color-mix(in srgb,var(--qz-accent) 22%,transparent)}button.qz-tag:focus-visible{outline:2px solid var(--qz-accent);outline-offset:1px}a .qz-tag{background:transparent;color:inherit;padding:0}.qz-note-tag-filter{display:grid;gap:var(--qz-space-1)}.qz-note-tag-row{display:flex;align-items:end;gap:var(--qz-space-2)}.qz-note-tag-row .qz-field{flex:1}.qz-note-browser-section{margin:var(--qz-space-2) 0 0;color:var(--qz-muted);font-size:calc(var(--qz-font-caption) * var(--qz-scale, 1));font-weight:600;letter-spacing:.04em;text-transform:uppercase}.qz-suggest{position:fixed;z-index:50;min-width:220px;max-width:min(420px,calc(100vw - 16px));max-height:260px;margin:0;padding:var(--qz-space-1);overflow-y:auto;list-style:none;border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-elevated, var(--qz-surface));box-shadow:0 6px 20px #0000002e}.qz-suggest-option{display:flex;align-items:baseline;gap:var(--qz-space-2);min-width:0;padding:var(--qz-space-1) var(--qz-space-2);border-radius:var(--qz-radius-control);cursor:pointer}.qz-suggest-option[aria-selected=true]{background:var(--qz-accent-soft)}.qz-suggest-label{flex:none;max-width:60%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-suggest-detail{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-find-bar{display:flex;flex-wrap:wrap;align-items:end;gap:var(--qz-space-2);padding:var(--qz-space-2);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);background:var(--qz-elevated)}.qz-find-field{flex:1 1 160px}.qz-find-count{align-self:center;min-width:7ch;font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-find-options{align-items:center}.qz-find-mark{position:fixed;z-index:5;border-radius:var(--qz-radius-control);background:color-mix(in srgb,var(--qz-warning, #e5a50a) 35%,transparent);outline:2px solid var(--qz-warning, #e5a50a);pointer-events:none}.qz-find-note{flex-basis:100%;margin:0;font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-note-history{display:grid;gap:var(--qz-space-3);align-content:start;align-self:start;min-width:0;padding:var(--qz-space-3)}.qz-note-history-heading{display:flex;align-items:center;justify-content:space-between;gap:var(--qz-space-2)}.qz-note-history-heading h3{margin:0;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-version-list{display:grid;gap:var(--qz-space-1);max-height:40vh;margin:0;padding:0;overflow-y:auto;list-style:none}.qz-version{display:grid;gap:2px;width:100%;padding:var(--qz-space-2) var(--qz-space-2);border:1px solid transparent;border-radius:var(--qz-radius-control);background:transparent;color:var(--qz-text);font:inherit;text-align:start;cursor:pointer}.qz-version:hover{background:var(--qz-elevated)}.qz-version[aria-pressed=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-version-head{display:flex;flex-wrap:wrap;align-items:center;gap:var(--qz-space-2)}.qz-version-source{font-weight:600}.qz-version-badge{padding:0 var(--qz-space-2);border:1px solid var(--qz-border);border-radius:var(--qz-radius-pill);color:var(--qz-muted);font-size:calc(var(--qz-font-caption) * var(--qz-scale, 1))}.qz-version-time,.qz-version-summary{font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-version-caption{margin:0;font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1))}.qz-version-detail{min-width:0}.qz-properties{display:grid;gap:var(--qz-space-2);padding-block:var(--qz-space-2) 0;border-bottom:1px solid var(--qz-border)}.qz-properties-toggle{display:inline-flex;align-items:center;gap:var(--qz-space-2);justify-self:start;padding:2px var(--qz-space-1);border:0;background:transparent;color:var(--qz-text);font:inherit;font-weight:600;cursor:pointer}.qz-properties-toggle .qz-note-tree-arrow{transform:rotate(-90deg)}.qz-properties-toggle .qz-note-tree-arrow[data-open]{transform:none}.qz-properties-body{display:grid;gap:var(--qz-space-2);padding-block-end:var(--qz-space-3)}.qz-properties-table{width:100%;border-collapse:collapse}.qz-properties-table th,.qz-properties-table td{padding:var(--qz-space-1) var(--qz-space-2);vertical-align:middle;text-align:start}.qz-properties-table th{width:28%;color:var(--qz-muted);font-weight:400;overflow-wrap:anywhere}.qz-properties-actions{width:32px}.qz-property-value{width:100%;min-height:28px;padding:2px var(--qz-space-2);border:1px solid transparent;border-radius:var(--qz-radius-control);background:transparent;color:var(--qz-text);font:inherit;text-align:start;overflow-wrap:anywhere;cursor:text}.qz-property-value:hover{border-color:var(--qz-border)}.qz-property-text{padding-inline:var(--qz-space-2);overflow-wrap:anywhere}.qz-property-edit{display:flex;flex-wrap:wrap;align-items:center;gap:var(--qz-space-2)}.qz-property-edit>.qz-input{flex:1 1 140px}.qz-property-chips{display:inline-flex;flex-wrap:wrap;gap:var(--qz-space-1)}.qz-property-chip{display:inline-flex;align-items:center;gap:2px;padding:0 var(--qz-space-2);border-radius:var(--qz-radius-pill);background:var(--qz-elevated);border:1px solid var(--qz-border)}.qz-property-chip-remove{display:inline-flex;padding:0;border:0;background:transparent;color:var(--qz-muted);cursor:pointer}.qz-property-chip-remove .qz-icon{width:12px;height:12px}.qz-property-status{max-width:260px}.qz-property-add{display:flex;flex-wrap:wrap;align-items:end;gap:var(--qz-space-2)}.qz-property-add .qz-field{flex:1 1 120px}.qz-property-add [role=alert]{flex-basis:100%;margin:0}.qz-move-dialog{width:min(640px,calc(100vw - 32px))}.qz-move-dialog p{margin:0}.qz-move-preview{max-height:30vh;margin:0;padding-inline-start:var(--qz-space-4);overflow-y:auto;overflow-wrap:anywhere}@container qz-app (max-width: 900px){.qz-note-split[data-side]{grid-template-columns:minmax(0,1fr)}}@container qz-app (max-width: 680px){.qz-notes-layout,.qz-note-create{grid-template-columns:minmax(0,1fr)}.qz-notes-layout:has(.qz-note-source){grid-template-rows:auto 1fr}.qz-note-browser{max-height:none}.qz-notes-layout[data-note-open]>.qz-note-browser{display:none}.qz-notes-layout[data-note-open]>.qz-notes-back{display:inline-flex}}", zm = '.qz-settings{display:grid;grid-template-columns:minmax(150px,190px) minmax(0,1fr);align-items:start;align-content:start;gap:var(--qz-space-4) var(--qz-space-5);width:100%;max-width:var(--qz-reading-width);min-width:0}.qz-settings-header{grid-column:1 / -1}.qz-settings .qz-settings-nav{position:sticky;inset-block-start:56px;flex-direction:column;align-items:stretch;gap:2px}.qz-settings .qz-settings-nav .qz-button{justify-content:start;border-color:transparent;background:none;text-align:start}.qz-settings-body{display:grid;align-content:start;gap:var(--qz-space-4);min-width:0;container:qz-settings / inline-size}@container qz-app (max-width: 640px){.qz-settings{grid-template-columns:minmax(0,1fr)}.qz-settings .qz-settings-nav{position:static;flex-direction:row;flex-wrap:wrap}}.qz-settings .qz-settings-grid,.qz-settings-fields{display:grid;align-items:start;gap:var(--qz-space-4)}.qz-settings-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))}.qz-settings-grid[data-empty]{align-items:start}.qz-settings-header{position:sticky;inset-block-start:0;z-index:2;padding-block:var(--qz-space-2);background:var(--qz-canvas)}.qz-settings-header,.qz-settings-nav{display:flex;flex-wrap:wrap;align-items:center;gap:var(--qz-space-2)}.qz-settings-header{justify-content:space-between}.qz-settings-saved{font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-settings .qz-settings-nav .qz-button[aria-current=true]{background:var(--qz-accent-soft);color:var(--qz-text);font-weight:600}.qz-onboarding{display:grid;gap:var(--qz-space-2);padding-inline-start:var(--qz-space-4);margin-block:0;list-style:decimal}.qz-settings-panel{display:grid;gap:var(--qz-space-3);padding:var(--qz-space-4)}.qz-settings-panel .qz-settings-heading{justify-content:space-between}.qz-settings-panel .qz-settings-heading .qz-button{min-height:32px}.qz-settings-color-field{display:grid;gap:var(--qz-space-2);min-width:0;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-settings-color-mode{display:flex;align-items:end;gap:var(--qz-space-2);min-width:0}.qz-settings-color-mode .qz-field{flex:1}.qz-settings-color-field input[type=color]{flex:none;width:40px;padding:var(--qz-space-1);cursor:pointer}.qz-color-swatches{display:flex;flex-wrap:wrap;gap:var(--qz-space-2)}.qz-color-swatches button{width:32px;height:32px;padding:0;border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);cursor:pointer}.qz-color-swatches button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px #000}.qz-settings-panel-preview{display:grid;gap:var(--qz-space-2);min-width:0;padding:var(--qz-space-4) var(--qz-space-4);border:1px solid var(--qz-border);border-radius:var(--qz-radius-control);color:var(--qz-preview-text);background:var(--qz-preview-background);font-family:var(--qz-note-font, var(--font-body, sans-serif));font-size:var(--qz-note-text-size);line-height:var(--qz-note-line-height)}.qz-settings-panel-preview[data-preview-theme=light]{--qz-preview-background: #fff;--qz-preview-text: #20232a}.qz-settings-panel-preview[data-preview-theme=dark]{--qz-preview-background: #17191e;--qz-preview-text: #ececf0}.qz-settings-panel-preview>span{font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}@container qz-settings (min-width: 760px){.qz-settings .qz-settings-grid{grid-template-columns:minmax(0,1fr) minmax(260px,330px)}.qz-settings .qz-settings-grid[data-empty]{grid-template-columns:repeat(2,minmax(0,1fr))}}.qz-settings .qz-settings-folders,.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder,.qz-settings .qz-settings-migration,.qz-settings .qz-settings-notice{display:grid;min-width:0;gap:var(--qz-space-3)}.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder{padding:var(--qz-space-4)}.qz-settings .qz-settings-add p{margin-block-start:var(--qz-space-1)}.qz-settings .qz-settings-add .qz-input{width:100%}.qz-settings .qz-settings-add>.qz-button{justify-self:start}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-folder-controls,.qz-settings .qz-settings-actions,.qz-settings .qz-settings-check{display:flex;align-items:center}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-check{gap:var(--qz-space-3)}.qz-settings .qz-settings-heading h3,.qz-settings .qz-settings-add h3,.qz-settings .qz-settings-folder h4{margin:0;color:var(--qz-text);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));font-weight:650}.qz-settings .qz-settings-count{padding:1px var(--qz-space-2);border:1px solid var(--qz-border);border-radius:var(--qz-radius-pill);color:var(--qz-muted);font-size:calc(var(--qz-font-footnote) * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-settings .qz-settings-folder-icon{display:grid;flex:none;width:36px;height:36px;place-items:center;border-radius:var(--qz-radius-card);background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-settings .qz-settings-folder-identity>div{display:grid;min-width:0;gap:var(--qz-space-1);overflow-wrap:anywhere}.qz-settings .qz-settings-folder-controls{justify-content:space-between;flex-wrap:wrap;gap:var(--qz-space-2) var(--qz-space-3);padding-block-start:var(--qz-space-3);border-top:1px solid var(--qz-border)}.qz-settings .qz-settings-actions{flex-wrap:wrap;gap:var(--qz-space-1)}.qz-settings .qz-settings-check{min-height:32px;font-size:calc(var(--qz-font-body) * var(--qz-scale, 1));cursor:pointer}.qz-settings .qz-settings-check input{flex:none;accent-color:var(--qz-accent)}.qz-settings .qz-settings-toggle{display:inline-grid;align-items:center;justify-items:start;-webkit-appearance:none;-moz-appearance:none;appearance:none;width:34px;height:20px;padding:2px;margin:0;border:1px solid var(--qz-muted);border-radius:var(--qz-radius-pill);background:var(--qz-elevated);cursor:inherit}.qz-settings .qz-settings-toggle:before{width:12px;height:12px;border-radius:50%;background:var(--qz-muted);content:""}.qz-settings .qz-settings-toggle:checked{justify-items:end;border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-settings .qz-settings-toggle:checked:before{background:var(--qz-accent)}.qz-settings .qz-settings-toggle:disabled{opacity:.6;cursor:default}@media (forced-colors: active){.qz-settings .qz-settings-toggle{display:inline-block;-webkit-appearance:auto;-moz-appearance:auto;appearance:auto;width:16px;height:16px}}.qz-settings .qz-settings-migration,.qz-settings .qz-settings-result{padding:var(--qz-space-3);border:1px solid var(--qz-border);border-radius:var(--qz-radius-card);background:var(--qz-canvas);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-settings .qz-settings-migration{gap:var(--qz-space-2)}.qz-settings .qz-settings-notice{gap:var(--qz-space-2);overflow-wrap:anywhere}.qz-settings .qz-settings-migration-files{max-height:200px;margin:0;padding-inline-start:var(--qz-space-4);overflow-y:auto;list-style:disc}.qz-settings .qz-button[data-destructive]{color:var(--qz-danger)}.qz-settings-disclosure{border-top:1px solid var(--qz-border);font-size:calc(var(--qz-font-body) * var(--qz-scale, 1))}.qz-settings-disclosure>summary{padding-block:var(--qz-space-2);font-weight:650;cursor:pointer}.qz-column-list{display:grid;gap:var(--qz-space-2);padding:0;list-style:none}.qz-column-row{display:flex;flex-wrap:wrap;align-items:end;gap:var(--qz-space-2) var(--qz-space-3)}.qz-column-row .qz-field{flex:1 1 140px}.qz-column-row .qz-field>span{overflow-wrap:anywhere}.qz-column-row .qz-input,.qz-agent-prompt{width:100%}.qz-column-row .qz-settings-actions{align-items:end}.qz-column-row>.qz-stack{flex:1 1 160px;gap:var(--qz-space-1)}.qz-settings-board-folder h4{margin-block:0 var(--qz-space-2)}.qz-settings-panel h4{margin-block:var(--qz-space-2) 0}.qz-skills-list{display:grid;gap:var(--qz-space-3);margin:0;padding:0;list-style:none}.qz-skills-item{display:flex;flex-wrap:wrap;align-items:start;justify-content:space-between;gap:var(--qz-space-2) var(--qz-space-4);padding-block:var(--qz-space-3);border-top:1px solid var(--qz-border)}.qz-skills-item:first-child{border-top:0;padding-top:0}.qz-skills-item>[role=alertdialog]{flex-basis:100%}.qz-skills-text{flex:1 1 280px;min-width:0;overflow-wrap:anywhere}.qz-skills-text p{margin-block:var(--qz-space-1) 0}.qz-skills-editor .qz-field,.qz-skills-field{display:grid;gap:var(--qz-space-1)}.qz-skills-editor .qz-input{width:100%}.qz-skills-body{min-height:12em;resize:vertical}.qz-skills-editor [data-over]{color:var(--qz-danger)}', Rt = [
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "tasks", label: "Tasks", icon: "board" },
  { id: "todos", label: "TODOs", icon: "checklist" },
  { id: "notes", label: "Notes", icon: "note" },
  { id: "settings", label: "Settings", icon: "settings" }
], Os = { small: ".875rem", medium: "1rem", large: "1.1875rem" }, qm = { compact: 1.45, normal: 1.65, relaxed: 1.9 }, km = { chat: "Back to Chat", tasks: "Back to board", todos: "Back to TODOs" };
function Nm() {
  const e = Fo(), { preferences: t, status: n, ready: a, update: r } = fm(e), [s, o] = E(null), [i, c] = E(null), d = i ?? t.settingsSection, h = (F) => {
    c(F), F !== t.settingsSection && r({ settingsSection: F });
  }, [p, f] = E(null), [m, g] = E(null), [y, b] = E(null), [z, q] = E(0), [C, k] = E({}), [N, v] = E(/* @__PURE__ */ new Set()), R = H(!1), D = H(null);
  V(() => {
    let F = !1, ee = !1, ie;
    const pe = async () => {
      if (!(F || ee)) {
        ee = !0, clearTimeout(ie);
        try {
          const je = await Ae(Bs(e));
          F || b(je);
        } catch {
          F || (ie = setTimeout(() => void pe(), 3e3));
        } finally {
          ee = !1;
        }
      }
    };
    return pe(), window.addEventListener("focus", pe), () => {
      F = !0, clearTimeout(ie), window.removeEventListener("focus", pe);
    };
  }, [e, z]);
  const _ = s ?? (t.startOn === "last" ? t.lastTab : t.startOn);
  _ === "chat" && (R.current = !0);
  const w = (y == null ? void 0 : y.filter((F) => F.companion)) ?? [], S = w.find((F) => F.id === t.workspaceId) ?? w[0], B = _ === "notes" && p ? w.find((F) => F.id === p.workspaceId) ?? S : S, j = B ? t.folderAppearance[B.id] : void 0, T = (B == null ? void 0 : B.id) ?? null, M = t.appearance, x = {
    "--qz-accent-override": Dt(t.accent),
    "--qz-accent-foreground": id(t.accent),
    "--qz-note-heading-color": Dt(M.headingColor),
    "--qz-note-line-color": Dt(M.lineColor),
    "--qz-note-text-size": Os[t.noteTextSize],
    "--qz-note-raw-size": Os[t.rawTextSize],
    "--qz-note-line-height": qm[t.noteLineHeight],
    "--qz-note-font": t.noteFont === "mono" ? "var(--mono, ui-monospace, monospace)" : void 0
  }, I = _ === "settings" ? d === "board" : !(_ === "todos" && t.todoScope === "all"), A = (F) => {
    o(F), F !== "notes" && (f(null), g(null)), r({ lastTab: F });
  }, $ = (F) => {
    var ee, ie;
    return (ie = (ee = D.current) == null ? void 0 : ee.querySelector(`#qz-tab-${F}`)) == null ? void 0 : ie.focus();
  }, J = (F) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(F.key)) return;
    F.preventDefault();
    const ee = Rt.findIndex((pe) => pe.id === _), ie = F.key === "Home" ? Rt[0] : F.key === "End" ? Rt[Rt.length - 1] : Rt[(ee + (F.key === "ArrowRight" ? 1 : Rt.length - 1)) % Rt.length];
    A(ie.id), $(ie.id);
  }, W = (F) => {
    h(F), A("settings"), $("settings");
  }, G = (F) => {
    (_ === "chat" || _ === "tasks" || _ === "todos") && g({ tab: _, workspaceId: t.workspaceId }), f(F), A("notes"), $("notes");
  }, he = () => {
    m && (r({ workspaceId: m.workspaceId }), A(m.tab), $(m.tab));
  }, be = (F) => {
    f(null), r({ workspaceId: F });
  }, [ze, _e] = E(0), [$e, De] = E(0), Je = (F) => {
    "noteView" in F && De((ee) => ee + 1), r(F);
  }, Be = (F, ee = null) => {
    be(F.id), ee !== null && k((ie) => ({ ...ie, [F.uid]: ee })), A("chat"), $("chat"), _e((ie) => ie + 1);
  }, Pe = (F, ee) => k((ie) => {
    if (ie[F] !== ee) return ie;
    const { [F]: pe, ...je } = ie;
    return je;
  }), ye = () => W("folders");
  return /* @__PURE__ */ u(
    "div",
    {
      className: "qz-app",
      "data-note-heading-lines": M.headingLines,
      style: x,
      "data-contrast": t.highContrast ? "high" : void 0,
      "data-motion": t.motion,
      "data-interface-text": t.interfaceText === "default" ? void 0 : t.interfaceText,
      "data-accent": t.accent !== "theme" ? "custom" : void 0,
      children: [
        /* @__PURE__ */ l("style", { children: gm }),
        /* @__PURE__ */ l("style", { children: mm }),
        /* @__PURE__ */ l("style", { children: bm }),
        /* @__PURE__ */ l("style", { children: vm }),
        /* @__PURE__ */ l("style", { children: zm }),
        /* @__PURE__ */ u("header", { className: "qz-header", children: [
          /* @__PURE__ */ u("div", { className: "qz-brand", children: [
            /* @__PURE__ */ l("span", { className: "qz-mark", children: /* @__PURE__ */ l(Y, { name: "gem" }) }),
            /* @__PURE__ */ l("h1", { children: "Quartizo" })
          ] }),
          /* @__PURE__ */ l("div", { className: "qz-tabs", ref: D, role: "tablist", "aria-label": "Quartizo", onKeyDown: J, children: Rt.map((F) => /* @__PURE__ */ u(
            "button",
            {
              id: `qz-tab-${F.id}`,
              type: "button",
              role: "tab",
              "aria-selected": _ === F.id,
              "aria-controls": "qz-panel",
              tabIndex: _ === F.id ? 0 : -1,
              onClick: () => A(F.id),
              children: [
                /* @__PURE__ */ l(Y, { name: F.icon }),
                F.label
              ]
            },
            F.id
          )) }),
          /* @__PURE__ */ u("div", { className: "qz-workspace-slot", children: [
            !I && _ === "todos" && /* @__PURE__ */ l("span", { className: "qz-muted qz-workspace-note", children: "Showing all Workspaces" }),
            /* @__PURE__ */ u("label", { className: "qz-workspace qz-inline-field", "data-hidden": I ? void 0 : "", children: [
              (j == null ? void 0 : j.color) && j.color !== "theme" && /* @__PURE__ */ l(
                "span",
                {
                  "aria-hidden": "true",
                  className: "qz-folder-dot",
                  style: { backgroundColor: Dt(j.color) }
                }
              ),
              /* @__PURE__ */ l("span", { className: "qz-workspace-label", children: "Workspace" }),
              /* @__PURE__ */ u(
                "select",
                {
                  className: "qz-input",
                  value: T ?? "",
                  disabled: !w.length || !a,
                  title: B == null ? void 0 : B.name,
                  onChange: (F) => be(Number(F.currentTarget.value)),
                  children: [
                    !B && /* @__PURE__ */ l("option", { value: "", children: y === null ? "Loading Workspaces…" : "No Workspace connected" }),
                    w.map((F) => {
                      var ie;
                      const ee = (ie = t.folderAppearance[F.id]) == null ? void 0 : ie.emoji;
                      return /* @__PURE__ */ l("option", { value: F.id, children: ee ? `${ee} ${F.name}` : F.name }, F.id);
                    })
                  ]
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ u("div", { className: "qz-content", id: "qz-panel", role: "tabpanel", "aria-labelledby": `qz-tab-${_}`, children: [
          n === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-notice qz-preference-notice", role: "status", children: "Quartizo can’t save preferences. Changes are kept until you close or reload this page." }),
          /* @__PURE__ */ u(ke, { children: [
            R.current && /* @__PURE__ */ l("div", { hidden: _ !== "chat", children: /* @__PURE__ */ l(
              ad,
              {
                api: e,
                active: _ === "chat",
                ready: a,
                workspaces: y && w,
                workspaceId: (S == null ? void 0 : S.id) ?? null,
                conversations: t.conversations,
                onPreferencesChange: r,
                notes: C,
                onNoteDone: Pe,
                unsavedNotes: N,
                onOpenNote: G,
                onSettings: ye,
                focusRequest: ze,
                onManageSkills: () => W("skills")
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: _ !== "tasks", children: /* @__PURE__ */ l(
              ud,
              {
                api: e,
                active: _ === "tasks",
                workspaceId: (S == null ? void 0 : S.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: ye,
                onBoardSettings: () => W("board"),
                onOpenNote: G,
                onAskChat: Be
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: _ !== "todos", children: /* @__PURE__ */ l(
              qd,
              {
                api: e,
                active: _ === "todos",
                workspaceId: (S == null ? void 0 : S.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: ye,
                onOpenNote: G
              }
            ) }),
            /* @__PURE__ */ u("div", { className: "qz-notes-tab", hidden: _ !== "notes", children: [
              m && /* @__PURE__ */ u("button", { className: "qz-button qz-return", type: "button", "data-variant": "quiet", onClick: he, children: [
                /* @__PURE__ */ l(Y, { name: "back" }),
                km[m.tab]
              ] }),
              /* @__PURE__ */ l(
                Hg,
                {
                  api: e,
                  active: _ === "notes",
                  workspaceId: T,
                  request: p,
                  preferences: t,
                  onPreferencesChange: r,
                  onSettings: ye,
                  onAskChat: Be,
                  onUnsavedChange: v,
                  noteViewReset: $e
                }
              )
            ] }),
            _ === "settings" && /* @__PURE__ */ l(
              rm,
              {
                api: e,
                preferences: t,
                onPreferencesChange: Je,
                status: n,
                section: d,
                onSectionChange: h,
                workspaceId: T,
                onWorkspaceChange: be,
                onWorkspacesChanged: () => q((F) => F + 1)
              }
            )
          ] })
        ] })
      ]
    }
  );
}
export {
  Nm as default
};
