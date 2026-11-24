var ui = Object.defineProperty;
var di = (e, t, n) => t in e ? ui(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var Wt = (e, t, n) => di(e, typeof t != "symbol" ? t + "" : t, n);
import { jsx as l, jsxs as f, Fragment as ye } from "react/jsx-runtime";
import { ChatEmbed as hi, useNavigate as Ba, useAppApi as pi } from "@kirocrew/app-sdk";
import { useRef as ae, useEffect as ue, useState as T, useLayoutEffect as kn, useCallback as je, useMemo as Be, useDeferredValue as fi, useId as gi } from "react";
import { SegmentedControl as mi } from "@kirocrew/app-sdk/ui";
const xn = "quartizo-notes", bi = "quartizo", cn = "/api/chat/slots", vi = "/api/chat?ws=1", zi = 86400, La = /^[0-9a-z]{1,64}$/, $a = /^quartizo-w([0-9a-z]{1,64})-[0-9a-z]+-[0-9a-z]{6}$/;
function ki(e) {
  if (typeof e != "string" || !La.test(e)) throw new Error(`invalid workspace uid: ${JSON.stringify(e)}`);
  return e;
}
function xi(e, t = Date.now(), n = Math.random) {
  const a = Math.floor(n() * 2176782336).toString(36).padStart(6, "0");
  return `quartizo-w${ki(e)}-${t.toString(36)}-${a}`;
}
function ja(e, t) {
  var n;
  return typeof e != "string" || typeof t != "string" || !La.test(t) ? !1 : ((n = $a.exec(e)) == null ? void 0 : n[1]) === t;
}
function wi(e) {
  return typeof e == "string" && $a.test(e);
}
const On = {
  permission: "Quartizo does not have permission to use chat. Check its access in KiroCrew settings, then try again.",
  agent_unavailable: "The Notes agent is not available. Reinstall or re-enable it in KiroCrew, then start a new Conversation.",
  not_found: "This Conversation no longer exists. Start a new Conversation to continue.",
  unauthorized: "You are signed out of KiroCrew. Reload the page and sign in again.",
  context_rejected: "Quartizo could not share your folder with the agent, so nothing was sent. Try again in a moment.",
  timeout: "KiroCrew took too long to respond. Check your connection and try again.",
  unknown: "Something went wrong."
};
function qi(e) {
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
function un(e, t = {}) {
  const n = e, a = typeof (n == null ? void 0 : n.message) == "string" ? n.message : String(e), r = (s, c) => ({
    kind: s,
    ...c === void 0 ? {} : { status: c },
    message: s === "unknown" ? `${On.unknown} ${a}` : On[s]
  });
  if ((n == null ? void 0 : n.name) === "AppApiPermissionError") return r("permission");
  if ((n == null ? void 0 : n.name) === "AbortError" || (n == null ? void 0 : n.name) === "TimeoutError") return r("timeout");
  const i = typeof (n == null ? void 0 : n.status) == "number" ? n.status : void 0, o = qi(n == null ? void 0 : n.body);
  return o === "agent_choice_unavailable" || i === 409 && o === void 0 ? r("agent_unavailable", i) : o === "context_secret_shaped" || o === "context_not_queued" || o === "capacity_reached" ? r("context_rejected", i) : o === "slot_not_found" || i === 404 && t.missingIsNotFound !== !1 ? r("not_found", i) : r(i === 401 || o === "unauthorized" ? "unauthorized" : i === 403 ? "permission" : i === 408 || i === 504 ? "timeout" : "unknown", i);
}
function pt(e) {
  return JSON.stringify(String(e)).replace(/[\u0085\u2028\u2029]/g, (t) => `\\u${t.charCodeAt(0).toString(16).padStart(4, "0")}`);
}
function yi(e) {
  const t = e.columns.map((n) => `${pt(n.id)} (${pt(n.label)})`).join(", ");
  return `Folder: ${pt(e.path)}
Workspace name: ${pt(e.name)}
Board columns, in order: ${t}

When you mention a note in a reply, write its path as an absolute path inside that folder, because only absolute paths there are clickable.`;
}
function _i(e) {
  return `The person is referring to this note: ${pt(e)}`;
}
function Ci(e) {
  let t = 2166136261, n = 16777619;
  for (let a = 0; a < e.length; a++) {
    const r = e.charCodeAt(a);
    t = Math.imul(t ^ r, 16777619) >>> 0, n = Math.imul(n + r + 2654435769, 2246822507) >>> 0, n ^= n >>> 13;
  }
  return `${e.length.toString(36)}-${t.toString(36)}${(n >>> 0).toString(36)}`;
}
function Dt(e, t) {
  return !e || !ja(e.key, t.uid) ? !0 : e.path !== t.path;
}
async function Ei(e, t) {
  const n = xi(t), a = await e.post(cn, {
    name: n,
    agent: xn,
    agent_kind: "template",
    app_agent_owner: "quartizo"
  }), r = a == null ? void 0 : a.key;
  if (!ja(r, t))
    throw new Error(`KiroCrew returned an unexpected Conversation key: ${JSON.stringify(r)}`);
  return r;
}
function Ri(e) {
  const t = e;
  return !!(t && (t.running || t.stopping || t.pending_approval));
}
async function Ni(e, t) {
  const { key: n, workspace: a, lastContext: r, note: i, message: o, meta: s } = t;
  if (!wi(n)) throw new Error(`refusing to use a key not named by Quartizo: ${JSON.stringify(n)}`);
  const c = encodeURIComponent(n);
  await e.get(`${cn}/${c}?limit=1`);
  const u = (g, m) => e.post(`${cn}/${c}/context`, { content: g, source: bi, ...m ? { maxAge: m } : {} }), p = yi(a), d = Ci(p);
  return d !== r && await u(p), i && await u(_i(i), zi), await e.post(vi, { message: o, slot: n, agent: xn, ...s ? { meta: s } : {} }), { context: d };
}
function In(e) {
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
function Ai(e, t) {
  const n = In(e);
  if (n === null || !/[^/]\.md$/i.test(n) || /\/$/.test(e)) return null;
  let a = null;
  for (const r of t) {
    if (!r.companion) continue;
    const i = In(r.path);
    if (i === null) continue;
    const o = i === "/" ? "/" : i + "/";
    !n.startsWith(o) || n.length === o.length || (!a || i.length > a.root.length) && (a = { id: r.id, root: i });
  }
  return a ? { workspaceId: a.id, path: n.slice(a.root === "/" ? 1 : a.root.length + 1) } : null;
}
const Di = 3e4;
class St extends Error {
  constructor(n, a) {
    super(a instanceof Error ? a.message : String(a));
    Wt(this, "step");
    Wt(this, "reason");
    this.step = n, this.reason = a;
  }
}
function Si() {
  return new St("check", Object.assign(new Error("Conversation replaced"), { status: 404 }));
}
const Pa = "Quartizo doesn’t have permission to use chat yet. Open Quartizo on KiroCrew’s Apps page and choose “Approve new permissions”, then try again.", Ti = "KiroCrew didn’t confirm this message, so it may already have arrived. Check the Conversation before you retry.";
function Fi(e) {
  const t = e instanceof St ? e.step : void 0, n = un(e instanceof St ? e.reason : e, { missingIsNotFound: t !== "create" }), a = t === "send" && n.kind !== "permission" && (n.status === void 0 || n.status === 408 || n.status >= 500);
  return {
    ...n,
    uncertain: a,
    message: n.kind === "permission" ? Pa : a ? Ti : n.message
  };
}
function Mi(e, t) {
  const n = () => ({ signal: AbortSignal.timeout(Di) });
  return {
    ...e,
    get: (a) => (t("check"), e.get(a, n())),
    post: (a, r) => (t(a.endsWith("/slots") ? "create" : a.endsWith("/context") ? "context" : "send"), e.post(a, r, n()))
  };
}
async function Oi(e, t) {
  const { workspace: n, message: a, meta: r, note: i, onConversation: o } = t, { uid: s, path: c } = n;
  let u = "create";
  const p = Mi(e, (d) => {
    u = d;
  });
  try {
    let d = t.stored;
    (!d || Dt(d, n)) && (d = { key: await Ei(p, s), path: c, context: "" }, o(d));
    const { key: g } = d, { context: m } = await Ni(p, {
      key: g,
      workspace: n,
      lastContext: d.context || void 0,
      note: i,
      message: a,
      meta: r
    }), h = { ...d, context: m };
    return o(h), h;
  } catch (d) {
    throw new St(u, d);
  }
}
async function Bn(e, t) {
  const n = await e.get(
    `/api/chat/slots/${encodeURIComponent(t)}?limit=1`,
    { signal: AbortSignal.timeout(1e4) }
  ), a = Array.isArray(n == null ? void 0 : n.messages) && n.messages.length > 0 || (n == null ? void 0 : n.has_more) === !0;
  return { key: t, running: Ri(n), hasMessages: a, error: null };
}
function Ii(e, t, n) {
  if (!e || Dt(e, t)) return "start";
  const a = (n == null ? void 0 : n.key) === e.key ? n : null;
  return a != null && a.hasMessages ? "embed" : e.context ? a ? "embed" : "checking" : "start";
}
function Bi(e, t) {
  return `${e.replace(/\/+$/, "")}/${t}`;
}
const Ua = [
  "What on the board needs my attention next?",
  "Find my open TODOs and group them by theme.",
  "Create a ticket for something I need to do: "
];
function Li(e, t) {
  return !e.trim() || Ua.some((n) => n === e) ? t : `${e.trimEnd()}

${t}`;
}
const $i = {
  gem: /* @__PURE__ */ l("path", { d: "M8 4h8l4.5 5L12 21 3.5 9 8 4Zm-4.5 5h17M8 4l1 5 3 12 3-12 1-5" }),
  chat: /* @__PURE__ */ l("path", { d: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" }),
  close: /* @__PURE__ */ l("path", { d: "M6 6l12 12M18 6 6 18" }),
  board: /* @__PURE__ */ f(ye, { children: [
    /* @__PURE__ */ l("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M9 4v16m6-16v16M6 8h.1M12 8h.1m6 0h.1" })
  ] }),
  checklist: /* @__PURE__ */ l("path", { d: "m3 6 2 2 3-4m3 3h10M3 13l2 2 3-4m3 3h10M3 20h5m3 0h10" }),
  settings: /* @__PURE__ */ f(ye, { children: [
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
  more: /* @__PURE__ */ f(ye, { children: [
    /* @__PURE__ */ l("circle", { cx: "5", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "12", cy: "12", r: "1" }),
    /* @__PURE__ */ l("circle", { cx: "19", cy: "12", r: "1" })
  ] }),
  copy: /* @__PURE__ */ f(ye, { children: [
    /* @__PURE__ */ l("rect", { x: "8", y: "8", width: "12", height: "12", rx: "2" }),
    /* @__PURE__ */ l("path", { d: "M16 4H6a2 2 0 0 0-2 2v10" })
  ] }),
  search: /* @__PURE__ */ f(ye, { children: [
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
      children: $i[e]
    }
  );
}
function we({ failure: e }) {
  const t = ae(null);
  return ue(() => {
    var n, a;
    e && ((a = (n = t.current) == null ? void 0 : n.scrollIntoView) == null || a.call(n, { block: "nearest" }));
  }, [e]), e ? /* @__PURE__ */ l("div", { ref: t, role: "alert", className: "qz-notice qz-error", "data-code": e.code, children: e.message }) : null;
}
function ji({ label: e, icon: t = "more", children: n }) {
  const [a, r] = T(!1), i = ae(null);
  return ue(() => {
    if (!a) return;
    const o = (s) => {
      var c;
      s.target instanceof Node && ((c = i.current) != null && c.contains(s.target)) || r(!1);
    };
    return document.addEventListener("mousedown", o), () => document.removeEventListener("mousedown", o);
  }, [a]), /* @__PURE__ */ f("div", { ref: i, className: "qz-menu", onKeyDown: (o) => {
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
function Ln(e) {
  return e instanceof Element && !!e.closest('[role="alertdialog"]');
}
function lt({ label: e, onCancel: t, className: n = "qz-notice qz-stack", children: a }) {
  const r = ae(null), i = ae(t);
  return i.current = t, ue(() => {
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
function Ja() {
  try {
    return window.localStorage;
  } catch {
    return;
  }
}
function wn() {
  const [e, t] = T(() => typeof document > "u" || document.visibilityState !== "hidden");
  return ue(() => {
    const n = () => t(document.visibilityState !== "hidden");
    return document.addEventListener("visibilitychange", n), () => document.removeEventListener("visibilitychange", n);
  }, []), e;
}
const Pi = 5e3, $n = "That Conversation was deleted in KiroCrew. Your next message starts a new one.";
function Ui({ workspaces: e, workspaceId: t, active: n, ready: a, onSettings: r, ...i }) {
  const o = ae(/* @__PURE__ */ new Set()), s = e == null ? void 0 : e.find((c) => c.id === t);
  return n && a && s && o.current.add(s.uid), !e || !a ? /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: e ? "Loading preferences…" : "Loading folders…" }) : s ? /* @__PURE__ */ l(ye, { children: e.filter((c) => o.current.has(c.uid)).map((c) => /* @__PURE__ */ l("div", { hidden: c !== s, children: /* @__PURE__ */ l(Ji, { ...i, workspace: c, workspaces: e, active: n && c === s }) }, c.uid)) }) : /* @__PURE__ */ f("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Connect a notes folder" }),
    /* @__PURE__ */ l("p", { children: "The Notes agent works in one Workspace at a time. Connect a folder of Markdown files to start." }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: r, children: "Connect a folder" })
  ] });
}
function Ji({
  api: e,
  active: t,
  workspace: n,
  workspaces: a,
  conversations: r,
  onPreferencesChange: i,
  notes: o,
  onNoteDone: s,
  unsavedNotes: c,
  onOpenNote: u
}) {
  var Ne;
  const { uid: p } = n, d = wn(), g = r[p], m = o[p], [h, z] = T(""), [v, x] = T(!1), [_, w] = T(null), [q, R] = T(null), [k, N] = T(""), [C, D] = T(0), [U, B] = T(!1), [V, Z] = T(!1), se = ae(null), J = ae(null), E = ae(!1), O = ae(0), S = ae(Promise.resolve()), P = ae(null), K = ae({ workspace: n, stored: g, note: m });
  kn(() => {
    K.current = { workspace: n, stored: g, note: m };
  });
  const ee = Ii(g, n, q), W = g && !Dt(g, n) ? g.key : null, oe = (q == null ? void 0 : q.key) === W ? q : null, re = je(($) => {
    K.current = { ...K.current, stored: $ }, i({ conversations: { [p]: $ } });
  }, [i, p]), pe = je(($) => {
    var H;
    ((H = K.current.stored) == null ? void 0 : H.key) === $ && (R(null), B(!1), re({ key: "", path: K.current.workspace.path, context: "" }));
  }, [re]);
  ue(() => {
    if (!t || !d || !W) return;
    let $ = !1, H;
    const fe = async () => {
      if (!O.current)
        try {
          const ve = await Bn(e, W);
          if ($) return;
          O.current || R(ve);
        } catch (ve) {
          if ($) return;
          const be = un(ve);
          if (!O.current) {
            if (be.kind === "not_found") {
              pe(W), N($n);
              return;
            }
            R((xe) => ({ key: W, running: null, hasMessages: (xe == null ? void 0 : xe.key) === W && xe.hasMessages, error: be }));
          }
        }
      $ || (H = setTimeout(() => void fe(), Pi));
    };
    return fe(), () => {
      $ = !0, clearTimeout(H);
    };
  }, [t, e, pe, W, C, d]), ue(() => {
    var $;
    E.current && (E.current = !1, t && (($ = ee === "embed" ? J.current : se.current) == null || $.focus()));
  }, [t, ee, W]);
  const M = async ($, H, fe) => {
    const { workspace: ve, stored: be, note: xe } = K.current;
    w((A) => A && $.includes(A.message) ? null : A), N("");
    let I = (be == null ? void 0 : be.key) ?? "";
    try {
      if (fe && ((be == null ? void 0 : be.key) !== fe || Dt(be, ve))) throw Si();
      const A = await Oi(e, {
        workspace: ve,
        stored: be,
        message: $,
        meta: H,
        note: xe === void 0 ? void 0 : Bi(ve.path, xe),
        onConversation: (y) => {
          var b;
          y.context && ((b = K.current.stored) == null ? void 0 : b.key) !== y.key || (I = y.key, re(y));
        }
      });
      R({ key: A.key, running: !0, hasMessages: !0, error: null }), w((y) => y && $.includes(y.message) ? null : y), z((y) => y.trim() === $ ? "" : y), xe !== void 0 && s(p, xe);
    } catch (A) {
      const y = Fi(A);
      throw y.kind === "not_found" ? (pe(fe ?? I), P.current = { message: $, meta: H }, z($), N($n)) : w({ message: $, meta: H, failure: y }), A;
    }
  }, ce = ($, H, fe = null) => {
    O.current += 1, x(!0);
    const ve = S.current.then(() => M($, H, fe)).finally(() => {
      O.current -= 1, O.current || x(!1), D((be) => be + 1);
    });
    return S.current = ve.catch(() => {
    }), ve;
  }, le = () => {
    var fe;
    const $ = h.trim();
    if (!$ || O.current) return;
    const H = ((fe = P.current) == null ? void 0 : fe.message) === $ ? P.current.meta : void 0;
    ce($, H).then(() => {
      P.current = null, z(""), E.current = !0;
    }, () => {
    });
  }, F = () => {
    !_ || O.current || (ee === "embed" ? ce(_.message, _.meta, W).catch(() => {
    }) : le());
  }, X = ($) => {
    $.key !== "Enter" || $.shiftKey || $.nativeEvent.isComposing || $.keyCode === 229 || ($.preventDefault(), le());
  }, me = async () => {
    var $;
    if (!(!W || V || O.current)) {
      Z(!0);
      try {
        const H = await Bn(e, W);
        if (H.running) {
          R(H), B(!1), N("The agent is still working. Wait for it to finish, then start a new chat.");
          return;
        }
      } catch (H) {
        const fe = un(H);
        if (fe.kind !== "not_found" && (oe == null ? void 0 : oe.running) !== null) {
          R({ key: W, running: null, hasMessages: (oe == null ? void 0 : oe.hasMessages) ?? !1, error: fe });
          return;
        }
      } finally {
        Z(!1);
      }
      O.current || (($ = K.current.stored) == null ? void 0 : $.key) !== W || (E.current = !0, w(null), N(""), z(""), P.current = null, pe(W));
    }
  }, Me = ($) => {
    const H = Ai($, a.map((fe) => ({ id: fe.id, path: fe.path, companion: !!fe.companion })));
    if (!H) {
      N("Quartizo can only open Markdown notes inside a connected Workspace.");
      return;
    }
    N(""), u(H);
  }, ie = ((Ne = oe == null ? void 0 : oe.error) == null ? void 0 : Ne.kind) === "permission", qe = !!oe && oe.running === null, de = v || (oe == null ? void 0 : oe.running) === !0, ke = m !== void 0 && c.has(`${n.id}:${m}`), ge = `The Notes agent is given this folder’s path, ${n.path}, and its board columns.`, G = /* @__PURE__ */ f("div", { className: "qz-chat-above", children: [
    k && /* @__PURE__ */ f("div", { className: "qz-notice qz-chat-message", role: "status", children: [
      /* @__PURE__ */ l("span", { children: k }),
      /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          className: "qz-button qz-icon-button",
          "data-variant": "quiet",
          "aria-label": "Dismiss message",
          onClick: () => N(""),
          children: /* @__PURE__ */ l(ne, { name: "close" })
        }
      )
    ] }),
    _ && /* @__PURE__ */ f("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": _.failure.kind, children: [
      /* @__PURE__ */ l("p", { children: _.failure.message }),
      ee === "embed" && /* @__PURE__ */ l("blockquote", { className: "qz-chat-failed", "aria-label": "Unconfirmed message", children: _.message }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: v || ee !== "embed" && !h.trim(), onClick: F, children: "Retry" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: v, onClick: () => w(null), children: "Dismiss" })
      ] })
    ] }),
    m !== void 0 && /* @__PURE__ */ f("div", { className: "qz-stack qz-chat-note", children: [
      /* @__PURE__ */ f("div", { className: "qz-chat-chip", children: [
        /* @__PURE__ */ l(ne, { name: "note" }),
        /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: m, children: m }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            disabled: v,
            "aria-label": `Remove ${m} from the next message`,
            title: "Remove note",
            onClick: () => s(p, m),
            children: /* @__PURE__ */ l(ne, { name: "close" })
          }
        )
      ] }),
      ke && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "This note has unsaved changes. The agent sees only what is saved on disk." })
    ] })
  ] });
  return /* @__PURE__ */ f("section", { className: "qz-chat qz-stack", "aria-label": `Chat in ${n.name}`, children: [
    /* @__PURE__ */ f("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ f("p", { className: "qz-chat-workspace", title: ge, children: [
        "Working in ",
        /* @__PURE__ */ l("strong", { children: n.name }),
        /* @__PURE__ */ f("span", { className: "qz-visually-hidden", children: [
          ". ",
          ge
        ] })
      ] }),
      W && /* @__PURE__ */ f(
        "button",
        {
          type: "button",
          className: "qz-button",
          "data-variant": "quiet",
          disabled: de || V || U,
          title: de ? "Wait for the agent to finish before starting a new chat" : "Start a new Conversation in this Workspace",
          onClick: () => B(!0),
          children: [
            /* @__PURE__ */ l(ne, { name: "plus" }),
            "New chat"
          ]
        }
      )
    ] }),
    U && W && /* @__PURE__ */ f(lt, { label: "Start a new Conversation", onCancel: () => B(!1), children: [
      /* @__PURE__ */ f("p", { children: [
        "Start a new Conversation in ",
        n.name,
        "? The current one stays in KiroCrew’s chat list."
      ] }),
      qe && /* @__PURE__ */ l("p", { role: "status", children: "Quartizo can’t check whether the agent is still working. If it is, it keeps working in the old Conversation." }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: de || V,
            onClick: () => void me(),
            children: "Start new chat"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: V, onClick: () => B(!1), children: "Cancel" })
      ] })
    ] }),
    ie ? /* @__PURE__ */ f("div", { className: "qz-notice qz-error qz-stack", role: "alert", "data-code": "permission", children: [
      /* @__PURE__ */ l("p", { children: Pa }),
      /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => D(($) => $ + 1), children: "Check again" }) })
    ] }) : qe && /* @__PURE__ */ l("p", { className: "qz-notice", role: "status", children: "Quartizo can’t check whether the agent is still working. You can start a new chat, but a running reply would continue in the old Conversation." }),
    ee === "checking" && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading Conversation…" }),
    ee === "embed" && W && !ie && /* @__PURE__ */ l(
      "div",
      {
        ref: J,
        className: "qz-chat-embed qz-panel-surface",
        role: "region",
        "aria-label": `Conversation in ${n.name}`,
        tabIndex: -1,
        children: /* @__PURE__ */ l(
          hi,
          {
            slotKey: W,
            agent: xn,
            frameless: !0,
            startAtBottom: !0,
            onFileOpen: Me,
            aboveComposer: G,
            placeholder: `Message the Notes agent in ${n.name}`,
            onSend: ($, H) => ce($, H, W)
          },
          W
        )
      }
    ),
    ee === "start" && /* @__PURE__ */ f("div", { className: "qz-chat-start", children: [
      /* @__PURE__ */ f("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "chat" }) }),
        /* @__PURE__ */ l("h2", { children: "Chat with the Notes agent" }),
        /* @__PURE__ */ l("p", { children: "Ask about the notes, tickets and TODOs in this Workspace." }),
        /* @__PURE__ */ l("div", { className: "qz-actions qz-chat-suggestions", role: "group", "aria-label": "Suggestions", children: Ua.map(($) => /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: v, onClick: () => {
          var H;
          z((fe) => Li(fe, $)), (H = se.current) == null || H.focus();
        }, children: $.replace(/: $/, "…") }, $)) })
      ] }),
      G,
      /* @__PURE__ */ f("form", { className: "qz-chat-composer qz-panel-surface", onSubmit: ($) => {
        $.preventDefault(), le();
      }, children: [
        /* @__PURE__ */ l(
          "textarea",
          {
            ref: se,
            className: "qz-input",
            rows: 3,
            value: h,
            readOnly: v,
            "aria-label": `Message the Notes agent in ${n.name}`,
            placeholder: "Ask the Notes agent… (Shift+Enter for a new line)",
            onChange: ($) => z($.target.value),
            onKeyDown: X
          }
        ),
        /* @__PURE__ */ f("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message", role: "status", children: v ? "Sending…" : "" }),
          /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: v || !h.trim(), children: "Send" })
        ] })
      ] })
    ] })
  ] });
}
function Wa({ workspace: e, variant: t, onAsk: n }) {
  return /* @__PURE__ */ f(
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
const We = "/apps/quartizo/api", Wi = 15e3, Ha = { id: "repair", label: "Needs a column" };
function De(e) {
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
function Ee(e, t = Wi) {
  let n;
  const a = new Promise((r, i) => {
    n = setTimeout(() => i(new Error(`request timed out after ${Math.round(t / 1e3)} s`)), t);
  });
  return Promise.race([e, a]).finally(() => clearTimeout(n));
}
function qn(e) {
  const t = Object.entries(e).filter((n) => n[1] !== void 0 && n[1] !== "").map(([n, a]) => `${encodeURIComponent(n)}=${encodeURIComponent(a)}`);
  return t.length ? `?${t.join("&")}` : "";
}
async function Ka(e) {
  return (await e.get(`${We}/workspaces`)).workspaces;
}
async function Hi(e, t, n) {
  return (await e.post(`${We}/workspaces`, n ? { path: t, name: n, companion: !0 } : { path: t, companion: !0 })).workspace;
}
async function Ki(e, t, n, a) {
  return (await e.put(Re(t, "columns"), { columns: n, columnsVersion: a })).workspace;
}
async function Zi(e, t, n = !1) {
  await e.del(`${We}/workspaces/${t}${n ? "?deleteOldTasks=1" : ""}`);
}
const yn = `${We}/companion`;
function Lt(e) {
  return e.get(yn);
}
function Gi(e, t, n) {
  return e.put(`${We}/workspaces/${t}/companion`, { enabled: n });
}
function _n(e, t = {}) {
  const n = {};
  return t.workspaceId !== void 0 && (n.workspaceId = t.workspaceId), t.rebuild && (n.rebuild = !0), t.manual && (n.manual = !0), e.post(`${yn}/refresh`, n);
}
function Xi(e, t) {
  return e.get(`${We}/workspaces/${t}/board`);
}
function Yi(e, t, n) {
  return e.get(`${yn}/todos${qn({ workspace: n === void 0 ? void 0 : String(n), state: t })}`);
}
function Vi(e, t) {
  const n = [], a = new Map(e.map((r) => [r.id, []]));
  a.set(Ha.id, n);
  for (const r of t) (a.get(r.lane) ?? n).push(r);
  return Object.fromEntries(a);
}
function Cn(e) {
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
function Qi(e, t = Date.now()) {
  if (!e) return "";
  if (e.state === "scanning") {
    if (!e.progress) return "Scan queued…";
    const { notes: a, rebuild: r } = e.progress;
    return `Scanning… ${a} ${a === 1 ? "note" : "notes"} read${r ? " (rebuild)" : ""}`;
  }
  if (!e.indexedAt) return "";
  const n = e.files ?? 0;
  return `${n} ${n === 1 ? "note" : "notes"} indexed ${es(e.indexedAt, t)}`;
}
function es(e, t) {
  const n = Math.max(0, Math.round((t - e) / 1e3));
  if (n < 5) return "just now";
  if (n < 60) return `${n} s ago`;
  const a = Math.round(n / 60);
  return a < 60 ? `${a} min ago` : new Date(e).toLocaleString();
}
function ts(e, t) {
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
function Ht(e) {
  return e.trim() || "(empty)";
}
function Re(e, t) {
  return `${We}/workspaces/${e}/${t}`;
}
function dn(e, t, n) {
  return e.get(Re(t, "source") + qn({ path: n }));
}
function ns(e, t) {
  return e.get(Re(t, "notes"));
}
function as(e, t, n) {
  return e.get(Re(t, "backlinks") + qn({ path: n }));
}
function rs(e, t, n) {
  return e.post(Re(t, "notes"), { path: n });
}
function is(e, t, n, a, r) {
  return e.put(Re(t, "source"), { path: n, content: a, expectedHash: r });
}
function ss(e, t, n) {
  return e.post(Re(t, "tickets"), n);
}
function os(e, t, n, a) {
  return e.post(Re(t, "tickets/promote"), { path: n.path, expectedHash: n.hash, ...a === void 0 ? {} : { status: a } });
}
function ls(e, t, n) {
  return e.post(Re(t, "tickets/move"), n);
}
function cs(e, t, n, a) {
  return e.post(Re(t.workspaceId, "todos/toggle"), {
    path: t.path,
    expectedHash: t.hash,
    markerStart: n.markerStart,
    line: n.line,
    column: n.column,
    checked: a
  });
}
function us(e, t, n, a = !1) {
  return e.post(Re(t, "tickets/rebalance"), { status: n, confirm: !0, reconcile: a });
}
function Pe(e, t) {
  var n, a;
  return e != null && e.writeBlocked ? e.writeBlocked.message : e != null && e.migrationPending ? "Finish the old task migration in Settings before editing this workspace." : !e || e.state !== "ready" || e.complete !== !0 || e.retained || e.outdated || e.error ? "Wait for a complete, current index before editing. Refresh if needed." : t != null && t.status && ((n = e.maintenance) != null && n.includes(t.status)) ? "This column has unfinished order maintenance. Resume maintenance before moving cards." : t && (!t.hash || t.retained || (a = t.diagnostics) != null && a.some((r) => r.code !== "unconfigured_status")) ? "Repair or refresh this note before editing it." : null;
}
function ds(e, t, n, a) {
  if (!t.hash) throw new Error("Refresh this ticket before moving it.");
  const r = e.filter((u) => u.path !== t.path && u.lane === n);
  if (a !== void 0 && (!Number.isInteger(a) || a < 0 || a > r.length))
    throw new Error("The destination card changed. Refresh before moving this ticket.");
  const i = a ?? r.length, o = r[i - 1], s = r[i], c = (u) => {
    if (!u.hash || u.retained || u.diagnostics.length || !u.id || !u.order) throw new Error("Refresh or repair the destination column before moving cards.");
    return { path: u.path, hash: u.hash };
  };
  return {
    path: t.path,
    expectedHash: t.hash,
    status: n,
    ...o ? { before: c(o) } : {},
    ...s ? { after: c(s) } : {}
  };
}
function hs(e, t) {
  return e.get(Re(t, "migration"));
}
function ps(e, t, n, a = !1) {
  return e.post(Re(t, "migration"), { planHash: n, confirm: !0, ...a ? { acceptCurrent: !0 } : {} });
}
function fs(e, t) {
  return e.get(Re(t, "legacy-tasks"));
}
function gs(e, t, n) {
  return e.post(Re(t, "tickets/demote"), { path: n.path, expectedHash: n.hash });
}
const Za = "/md-notebook";
function ms(e) {
  return (e.split("/").pop() ?? e).replace(/\.md$/i, "");
}
const Kt = "#6757c7", Ga = {
  headingColor: "theme",
  headingLines: "theme",
  lineColor: "theme"
};
function Ye(e) {
  return e === "accent" ? "accent" : typeof e == "string" && /^#[\da-f]{6}$/i.test(e) ? e : "theme";
}
function Xa(e) {
  return e === "all" || e === "none" ? e : "theme";
}
function Ge(e) {
  if (e !== "theme")
    return e === "accent" ? "var(--qz-accent)" : e;
}
function Zt(e) {
  const t = e / 255;
  return t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4;
}
function hn(e, t, n) {
  return 0.2126 * Zt(e) + 0.7152 * Zt(t) + 0.0722 * Zt(n);
}
function bs(e) {
  if (!e.startsWith("#")) return;
  const t = parseInt(e.slice(1, 3), 16), n = parseInt(e.slice(3, 5), 16), a = parseInt(e.slice(5, 7), 16);
  return hn(t, n, a) >= Math.sqrt(1.05 * 0.05) - 0.05 ? "#000" : "#fff";
}
const vs = 1500, zs = 3e3;
function Ya(e, t, n) {
  const [a, r] = T(null), [i, o] = T(null);
  return ue(() => {
    if (!t) return;
    let s = !1;
    return Lt(e).then((c) => {
      s || (r(c.workspaces.filter((u) => u.workspace.companion)), o(c.available ? null : { message: c.error ?? "The Markdown index is unavailable." }));
    }).catch((c) => !s && o(De(c))), () => {
      s = !0;
    };
  }, [e, t, n]), { companions: a, failure: i };
}
function Va(e, t, n, a, r, i, o) {
  const s = wn(), [c, u] = T(null), p = (c == null ? void 0 : c.key) === n ? c.data : null, [d, g] = T(null), [m, h] = T(0), [z, v] = T(!1), x = ae(r), _ = ae(i), w = ae(o);
  x.current = r, _.current = i, w.current = o, ue(() => {
    u(null), g(null);
  }, [n]), ue(() => {
    if (!t || !s) return;
    let k = !1, N, C, D;
    const U = async () => {
      let B = !1;
      try {
        const V = await Ee(Lt(e));
        if (k) return;
        if (!V.available) throw new Error(V.error ?? "The Markdown index is unavailable.");
        const Z = V.workspaces.filter(({ workspace: S }) => S.companion), se = Z.filter(({ workspace: S }) => a === void 0 || S.id === a), J = Object.fromEntries(se.map(({ workspace: S, index: P }) => [S.id, P]));
        B = se.some(({ index: S }) => S.state === "scanning");
        const E = JSON.stringify(Z.map(({ workspace: S, index: P }) => [S.id, S.columnsVersion, P.indexedAt])), O = JSON.stringify(J);
        if (C !== E) {
          const S = await Ee(x.current());
          if (k) return;
          u({ key: n, data: S }), C = E, D = void 0;
        } else if (D !== O) {
          const S = w.current;
          u((P) => (P == null ? void 0 : P.key) === n ? { key: n, data: S(P.data, J) } : P), D = O;
        }
        g(null), v(!1);
      } catch (V) {
        k || (g(De(V)), v(!1));
      }
      k || (N = setTimeout(U, B ? vs : zs));
    };
    return U(), () => {
      k = !0, clearTimeout(N);
    };
  }, [t, e, s, n, m, a]);
  const q = je(async () => {
    v(!0);
    try {
      await Ee(_.current()), g(null), h((k) => k + 1);
    } catch (k) {
      g(De(k));
    } finally {
      v(!1);
    }
  }, []), R = je(() => {
    v(!0), h((k) => k + 1);
  }, []);
  return { data: p, failure: d, busy: z, refresh: q, reload: R };
}
function Qa({ statuses: e }) {
  const t = Date.now(), n = e.map((a) => Qi(a, t)).filter(Boolean);
  return /* @__PURE__ */ l("span", { className: "qz-index", role: "status", children: n.length > 0 && /* @__PURE__ */ f(ye, { children: [
    /* @__PURE__ */ l("span", { className: "qz-dot", "data-attention": e.some((a) => a.state === "scanning" || !!Cn(a)) }),
    n.join(" · ")
  ] }) });
}
function er({ statuses: e, names: t, onSettings: n }) {
  const a = new Set(e.map((i, o) => {
    const s = Cn(i);
    return s && (t != null && t[o]) ? `${t[o]}: ${s}` : s;
  }).filter(Boolean)), r = e.some((i) => i.state === "stale" || i.state === "error");
  return /* @__PURE__ */ l(ye, { children: [...a].map((i) => /* @__PURE__ */ f("div", { role: "note", className: "qz-notice qz-notice-action", children: [
    /* @__PURE__ */ l("span", { children: i }),
    r && n && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: n, children: "Check folders in Settings" })
  ] }, i)) });
}
function ks() {
  const [e, t] = T("");
  return ue(() => {
    if (!e) return;
    const n = setTimeout(() => t(""), 4e3);
    return () => clearTimeout(n);
  }, [e]), [e, t];
}
function tr({ path: e, compact: t = !1 }) {
  const n = ms(e), [a, r] = T("idle");
  ue(() => {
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
  return /* @__PURE__ */ f(ye, { children: [
    /* @__PURE__ */ f(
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
function nr({ onSettings: e }) {
  return /* @__PURE__ */ f("div", { className: "qz-empty", children: [
    /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
    /* @__PURE__ */ l("h2", { children: "Get started with Quartizo" }),
    /* @__PURE__ */ f("ol", { className: "qz-start-checklist", children: [
      /* @__PURE__ */ l("li", { children: "Add a folder of Markdown files in Settings." }),
      /* @__PURE__ */ l("li", { children: "Create a note in Notes." }),
      /* @__PURE__ */ l("li", { children: "Create a ticket or turn your note into one in Tasks." })
    ] }),
    /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: e, children: "Open Settings" })
  ] });
}
function xs(e) {
  var i;
  const t = e.active ?? !0, { companions: n, failure: a } = Ya(e.api, t, e.workspaceId), r = (i = n == null ? void 0 : n.find((o) => o.workspace.id === e.workspaceId)) == null ? void 0 : i.workspace;
  return a && !n ? /* @__PURE__ */ l(we, { failure: a }) : n ? /* @__PURE__ */ f("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(we, { failure: a }),
    /* @__PURE__ */ l("div", { className: "qz-view-heading", children: /* @__PURE__ */ f("div", { children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Tasks" }),
      /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Plan and track tickets stored in your notes." })
    ] }) }),
    n.length === 0 && /* @__PURE__ */ l(nr, { onSettings: e.onSettings }),
    n.length > 0 && !r && !a && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the selected folder…" }),
    n.map(({ workspace: o }) => /* @__PURE__ */ l("div", { hidden: o.id !== (r == null ? void 0 : r.id), children: /* @__PURE__ */ l(
      _s,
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
const ws = [
  ["progress", "Checklist progress"],
  ["path", "Note path"],
  ["badges", "Ticket badges"]
];
function ar({ preferences: e, onPreferencesChange: t, workspace: n }) {
  return /* @__PURE__ */ f("div", { className: "qz-board-view-settings", children: [
    /* @__PURE__ */ f("label", { className: "qz-field", children: [
      "Card density",
      /* @__PURE__ */ f("select", { className: "qz-input", value: e.boardDensity, onChange: (a) => t({ boardDensity: a.target.value === "compact" ? "compact" : "comfortable" }), children: [
        /* @__PURE__ */ l("option", { value: "comfortable", children: "Comfortable" }),
        /* @__PURE__ */ l("option", { value: "compact", children: "Compact" })
      ] })
    ] }),
    /* @__PURE__ */ f("fieldset", { className: "qz-board-setting-group", children: [
      /* @__PURE__ */ l("legend", { children: "Show on cards" }),
      ws.map(([a, r]) => /* @__PURE__ */ f("label", { className: "qz-check-label", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: e.boardFields[a], onChange: (i) => t({ boardFields: { ...e.boardFields, [a]: i.target.checked } }) }),
        r
      ] }, a))
    ] }),
    /* @__PURE__ */ f("label", { className: "qz-check-label", children: [
      /* @__PURE__ */ l("input", { type: "checkbox", checked: e.hideEmptyLanes, onChange: (a) => t({ hideEmptyLanes: a.target.checked }) }),
      "Hide empty columns"
    ] }),
    n && /* @__PURE__ */ f("fieldset", { className: "qz-board-setting-group qz-board-order-group", children: [
      /* @__PURE__ */ f("legend", { children: [
        "Column order in ",
        n.name
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-board-order-fields", children: n.columns.map((a) => {
        const r = `${n.id}:${a.id}`;
        return /* @__PURE__ */ f("label", { className: "qz-field", children: [
          a.label,
          " order",
          /* @__PURE__ */ f("select", { className: "qz-input", value: e.laneSort[r] ?? "manual", onChange: (i) => {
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
function En(e) {
  const [t, n] = T(!1), [a, r] = T(null), i = ae(!0), o = ae(!1);
  ue(() => (i.current = !0, () => {
    i.current = !1;
  }), []);
  const s = async (u) => {
    if (o.current) return !1;
    o.current = !0, n(!0), r(null);
    try {
      return await Ee(u()), i.current && e(), !0;
    } catch (p) {
      if (i.current) {
        const d = De(p);
        d.status === 409 && (d.message += " Refresh to review the current file, then retry your change."), (d.message.includes("timed out") || !d.status) && (d.message += " The result may be unknown; refresh and check the file before retrying."), r(d);
      }
      return !1;
    } finally {
      o.current = !1, i.current && n(!1);
    }
  }, c = je(() => r(null), []);
  return { pending: t, failure: a, run: s, clear: c };
}
const qs = new Intl.Collator(void 0, { numeric: !0, sensitivity: "base" });
function ys(e) {
  return e ? { "--qz-status": e } : void 0;
}
function rr({ name: e, appearance: t }) {
  const n = t && Ge(t.color);
  return /* @__PURE__ */ f("span", { className: "qz-folder-label", style: n ? { "--qz-folder-label-color": n } : void 0, children: [
    n && /* @__PURE__ */ l("span", { className: "qz-folder-label-dot", "aria-hidden": "true" }),
    (t == null ? void 0 : t.emoji) && /* @__PURE__ */ l("span", { "aria-hidden": "true", children: t.emoji }),
    e
  ] });
}
function _s(e) {
  var ve, be, xe, I, A, y;
  const { api: t, workspace: n, active: a, preferences: r } = e, i = n.id, o = Ba(), { data: s, failure: c, busy: u, refresh: p, reload: d } = Va(
    t,
    a,
    String(i),
    i,
    () => Xi(t, i),
    () => _n(t, { workspaceId: i, manual: !0 }),
    (b, L) => ({ ...b, index: L[String(i)] ?? b.index })
  ), g = En(d), [m, h] = ks(), z = (s == null ? void 0 : s.workspace.columns) ?? n.columns, { laneSort: v, hideEmptyLanes: x } = r, _ = Be(() => {
    const b = Vi(z, (s == null ? void 0 : s.tickets) ?? []);
    for (const L of z)
      v[`${i}:${L.id}`] === "title" && b[L.id].sort((Y, te) => qs.compare(Y.title, te.title));
    return b;
  }, [z, s, v, i]), [w, q] = T(!1), R = ae(null), [k, N] = T(!1);
  ue(() => {
    N(!1);
  }, [x]);
  const C = z.filter((b) => _[b.id].length === 0).length, D = [
    ...z.filter((b) => !x || k || _[b.id].length > 0),
    ..._.repair.length > 0 ? [Ha] : []
  ], U = ae(null), B = ae(null), [V, Z] = T({ start: !1, end: !1 }), se = !!s && D.length > 0;
  ue(() => {
    const b = U.current;
    if (!b) return;
    const L = () => {
      const te = Math.abs(b.scrollLeft) > 1, Q = b.scrollWidth - b.clientWidth - Math.abs(b.scrollLeft) > 1;
      Z((he) => he.start === te && he.end === Q ? he : { start: te, end: Q });
    };
    L(), b.addEventListener("scroll", L, { passive: !0 });
    const Y = typeof ResizeObserver > "u" ? null : new ResizeObserver(L);
    return Y == null || Y.observe(b), () => {
      b.removeEventListener("scroll", L), Y == null || Y.disconnect();
    };
  }, [se, D.length]);
  const [J, E] = T(null), [O, S] = T(null), [P, K] = T(null), ee = ae(null);
  ue(() => {
    var b;
    P && ((b = ee.current) == null || b.focus());
  }, [P]);
  const [W, oe] = T(!1), re = !a || !!c || u || g.pending || W || !!Pe(s == null ? void 0 : s.index), [pe, M] = T(""), ce = ((ve = z.find((b) => b.id === pe)) == null ? void 0 : ve.id) ?? ((be = s == null ? void 0 : s.index.maintenance) == null ? void 0 : be[0]) ?? z[0].id, [le, F] = T(!1), [X, me] = T(!1), [Me, ie] = T(!1), qe = s ? [s.index] : [], de = je((b) => {
    M(b), ie(!0);
  }, []), [ke, ge] = T(null);
  ue(() => {
    var L;
    if (!ke || re || !s) return;
    const b = Array.from(((L = U.current) == null ? void 0 : L.querySelectorAll("[data-note-path]")) ?? []).find((Y) => Y.dataset.notePath === ke);
    b == null || b.focus(), ge(null);
  }, [ke, re, s]);
  const G = (b, L, Y) => {
    var Q;
    if (re || Pe(s == null ? void 0 : s.index, b) || !s || (Q = s.index.maintenance) != null && Q.includes(L)) return;
    const te = v[`${i}:${L}`] === "title";
    te && b.lane === L || g.run(() => ls(t, i, ds(s.tickets, b, L, te ? void 0 : Y))).then((he) => {
      var Ve;
      if (!he) return;
      ge(b.path);
      const Ce = ((Ve = z.find((qt) => qt.id === L)) == null ? void 0 : Ve.label) ?? L;
      h(b.lane === L ? `Reordered “${b.title}”.` : `Moved “${b.title}” to ${Ce}.`);
    });
  }, Ne = (b) => () => {
    g.clear(), h(b), K(null), d();
  }, $ = (b, L) => {
    var Q;
    const Y = B.current;
    if (re || !Y || L === "repair" || Y.lane === L && v[`${i}:${L}`] === "title") return;
    b.preventDefault(), b.stopPropagation();
    const te = ((Q = b.target.closest("li[data-ticket-path]")) == null ? void 0 : Q.getAttribute("data-ticket-path")) ?? void 0;
    E((he) => (he == null ? void 0 : he.lane) === L && he.before === te ? he : { lane: L, before: te });
  }, H = (b, L, Y) => {
    b.preventDefault(), b.stopPropagation();
    const te = B.current;
    if (B.current = null, E(null), !te || (Y == null ? void 0 : Y.path) === te.path) return;
    const Q = Y && v[`${i}:${L}`] !== "title" ? _[L].filter((he) => he.path !== te.path).findIndex((he) => he.path === Y.path) : void 0;
    Q !== void 0 && Q < 0 || G(te, L, Q);
  }, fe = (b) => {
    var Ve, qt;
    const L = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"], Y = b.target;
    if (!Y.hasAttribute("data-lane")) return;
    const te = Number(Y.dataset.lane), Q = Number(Y.dataset.index);
    if (!L.includes(b.key) || Number.isNaN(te) || Number.isNaN(Q)) return;
    let he = te, Ce = Q;
    if (b.key === "ArrowUp" && (Ce = Math.max(0, Q - 1)), b.key === "ArrowDown" && (Ce = Q + 1), b.key === "Home" && (Ce = 0), b.key === "End" && (Ce = Number.MAX_SAFE_INTEGER), b.key === "ArrowLeft" || b.key === "ArrowRight") {
      const ci = b.key === "ArrowLeft" ? -1 : 1;
      do
        he += ci;
      while (he >= 0 && he < D.length && _[D[he].id].length === 0);
      if (he < 0 || he >= D.length) return;
    }
    Ce = Math.min(Ce, _[D[he].id].length - 1), b.preventDefault(), (qt = (Ve = U.current) == null ? void 0 : Ve.querySelector(`[data-lane="${he}"][data-index="${Ce}"]`)) == null || qt.focus();
  };
  return /* @__PURE__ */ f("div", { className: "qz-stack", children: [
    /* @__PURE__ */ f("div", { className: "qz-toolbar", children: [
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ f(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": P === "create",
            onClick: () => {
              q(!1), K(P === "create" ? null : "create");
            },
            disabled: g.pending || W,
            children: [
              /* @__PURE__ */ l(ne, { name: "plus" }),
              "New ticket"
            ]
          }
        ),
        /* @__PURE__ */ f(
          "button",
          {
            type: "button",
            className: "qz-button",
            "aria-expanded": P === "promote",
            onClick: () => {
              q(!1), K(P === "promote" ? null : "promote");
            },
            disabled: g.pending || W,
            children: [
              /* @__PURE__ */ l(ne, { name: "note" }),
              "Use existing note"
            ]
          }
        )
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ f(
          "button",
          {
            ref: R,
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": w,
            "aria-controls": `qz-board-view-${i}`,
            onClick: () => {
              K(null), q((b) => !b);
            },
            onKeyDown: (b) => {
              b.key === "Escape" && w && (b.stopPropagation(), q(!1));
            },
            children: [
              /* @__PURE__ */ l(ne, { name: "settings" }),
              "View"
            ]
          }
        ),
        /* @__PURE__ */ l(ji, { label: "More actions", children: (b) => /* @__PURE__ */ f(ye, { children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            b(), e.onSettings();
          }, children: "Customize columns" }),
          /* @__PURE__ */ l(
            "button",
            {
              type: "button",
              className: "qz-button",
              "data-variant": "quiet",
              disabled: re,
              onClick: () => {
                b(), ie(!0);
              },
              children: "Rebalance…"
            }
          ),
          /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => {
            b(), o(Za);
          }, children: [
            /* @__PURE__ */ l(ne, { name: "external" }),
            "Open Kiro Notes"
          ] }),
          /* @__PURE__ */ l(Wa, { workspace: (s == null ? void 0 : s.workspace) ?? n, variant: "quiet", onAsk: () => {
            b(), e.onAskChat((s == null ? void 0 : s.workspace) ?? n);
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
        hidden: !w,
        onKeyDown: (b) => {
          var L;
          b.key === "Escape" && (b.stopPropagation(), q(!1), (L = R.current) == null || L.focus());
        },
        children: /* @__PURE__ */ l(ar, { preferences: r, onPreferencesChange: e.onPreferencesChange, workspace: (s == null ? void 0 : s.workspace) ?? n })
      }
    ),
    ["create", "promote"].map((b) => /* @__PURE__ */ l("div", { hidden: P !== b, children: /* @__PURE__ */ l(Es, { mode: b, api: t, workspace: n, columns: z, firstField: P === b ? ee : void 0, disabled: !a || !!c || u || g.pending || !!Pe(s == null ? void 0 : s.index), maintenance: (s == null ? void 0 : s.index.maintenance) ?? [], onBusy: oe, onChanged: Ne(b === "create" ? "Ticket created. It is in the first column." : "Note added to the board."), onClose: () => K(null), onMaintenanceNeeded: de }) }, b)),
    /* @__PURE__ */ f("div", { className: "qz-toolbar qz-board-meta", children: [
      s && /* @__PURE__ */ f("span", { className: "qz-result-count", children: [
        s.tickets.length,
        " ",
        s.tickets.length === 1 ? "ticket" : "tickets"
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        s && x && C > 0 && /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            "aria-expanded": k,
            onClick: () => N((b) => !b),
            children: k ? "Hide empty columns" : `Show empty columns (${C})`
          }
        ),
        /* @__PURE__ */ l(Qa, { statuses: qe }),
        /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => void p(), disabled: u || g.pending, children: [
          /* @__PURE__ */ l(ne, { name: "refresh" }),
          "Refresh"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(er, { statuses: qe, names: [n.name], onSettings: e.onSettings }),
    /* @__PURE__ */ l(we, { failure: c }),
    /* @__PURE__ */ l(we, { failure: g.failure }),
    m && !g.failure && /* @__PURE__ */ f("p", { className: "qz-success", role: "status", children: [
      /* @__PURE__ */ l(ne, { name: "check" }),
      m
    ] }),
    Pe(s == null ? void 0 : s.index) && s && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: Pe(s.index) }),
    Me || ((xe = g.failure) == null ? void 0 : xe.code) === "rank_exhausted" || ((I = g.failure) == null ? void 0 : I.code) === "maintenance_pending" || (A = s == null ? void 0 : s.index.maintenance) != null && A.length ? /* @__PURE__ */ f("div", { className: "qz-notice qz-stack", children: [
      /* @__PURE__ */ l("p", { children: "Rebalance a column to restore space between card positions. Progress is saved if interrupted." }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("select", { className: "qz-input", "aria-label": "Column to rebalance", value: ce, onChange: (b) => M(b.target.value), children: z.map((b) => /* @__PURE__ */ l("option", { value: b.id, children: b.label }, b.id)) }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => F(!0), disabled: !a || g.pending || !!(s != null && s.index.writeBlocked), children: "Review column…" })
      ] }),
      le && /* @__PURE__ */ f(lt, { label: "Rebalance column", className: "qz-stack", onCancel: () => F(!1), children: [
        /* @__PURE__ */ l("p", { children: "Update ordering in each note of this column? Other editors may see progress before all files finish." }),
        !!((y = s == null ? void 0 : s.index.maintenance) != null && y.includes(ce)) && /* @__PURE__ */ f("label", { className: "qz-check-label", children: [
          /* @__PURE__ */ l("input", { type: "checkbox", checked: X, onChange: (b) => me(b.target.checked), disabled: g.pending }),
          "Keep the latest note contents and resume ordering after an external edit"
        ] }),
        /* @__PURE__ */ f("div", { className: "qz-actions", children: [
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: !a || g.pending || !!(s != null && s.index.writeBlocked), onClick: () => void g.run(() => us(t, i, ce, X)).then((b) => {
            b && (F(!1), me(!1));
          }), children: "Rebalance column" }),
          /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: g.pending, onClick: () => F(!1), children: "Cancel" })
        ] })
      ] })
    ] }) : null,
    O && /* @__PURE__ */ f(lt, { label: "Remove ticket", className: "qz-notice qz-stack", onCancel: () => S(null), children: [
      /* @__PURE__ */ f("p", { children: [
        "Remove “",
        O.title,
        "” from the board? Its note and TODOs will remain."
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-destructive",
            disabled: g.pending,
            onClick: () => {
              const b = O;
              S(null), g.run(() => gs(t, i, b)).then((L) => {
                L && h(`Removed “${b.title}” from the board. The note is untouched.`);
              });
            },
            children: "Remove ticket"
          }
        ),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => S(null), children: "Cancel" })
      ] })
    ] }),
    !s && !c && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading the board…" }),
    s && s.tickets.length === 0 && s.index.state !== "scanning" && /* @__PURE__ */ f("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "board" }) }),
      /* @__PURE__ */ f("h3", { children: [
        "No tickets in “",
        n.name,
        "” yet"
      ] }),
      /* @__PURE__ */ l("p", { children: "Create a ticket, or turn an existing note into one." }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "primary", disabled: g.pending || W, onClick: () => K("create"), children: [
          /* @__PURE__ */ l(ne, { name: "plus" }),
          "New ticket"
        ] }),
        /* @__PURE__ */ f("button", { type: "button", className: "qz-button", disabled: g.pending || W, onClick: () => K("promote"), children: [
          /* @__PURE__ */ l(ne, { name: "note" }),
          "Use existing note"
        ] })
      ] })
    ] }),
    s && D.length > 0 && /* @__PURE__ */ l("p", { className: "qz-muted qz-board-hint", children: "Tip: focus a card title, then use the arrow keys to move between cards. Scroll sideways for more columns." }),
    s && D.length > 0 && /* @__PURE__ */ l("div", { className: "qz-board-wrap", "data-more-start": V.start || void 0, "data-more-end": V.end || void 0, children: /* @__PURE__ */ l("div", { ref: U, className: "qz-board", "data-density": r.boardDensity, tabIndex: 0, onKeyDown: fe, "aria-label": `Board of ${n.name}`, role: "group", children: D.map(({ id: b, label: L, color: Y }, te) => /* @__PURE__ */ f(
      "section",
      {
        "aria-label": L,
        className: "qz-lane",
        "data-lane-status": b,
        style: ys(Y),
        "data-drop-target": (J == null ? void 0 : J.lane) === b || void 0,
        onDragOver: (Q) => $(Q, b),
        onDragLeave: (Q) => {
          Q.relatedTarget instanceof Node && Q.currentTarget.contains(Q.relatedTarget) || E((he) => (he == null ? void 0 : he.lane) === b ? null : he);
        },
        onDrop: (Q) => {
          b !== "repair" && H(Q, b);
        },
        children: [
          /* @__PURE__ */ f("h3", { className: "qz-lane-heading", children: [
            /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
            L,
            /* @__PURE__ */ l("span", { className: "qz-count", children: _[b].length })
          ] }),
          b === "repair" && /* @__PURE__ */ l("p", { className: "qz-lane-help qz-muted", children: "Choose a column for tickets with an old status. Open a note to fix other ticket details." }),
          _[b].length === 0 && /* @__PURE__ */ l("p", { className: "qz-lane-empty", children: "No tickets" }),
          /* @__PURE__ */ l("ul", { className: "qz-cards", children: _[b].map((Q, he) => /* @__PURE__ */ l(
            "li",
            {
              "data-ticket-path": Q.path,
              "data-drop-before": (J == null ? void 0 : J.lane) === b && J.before === Q.path || void 0,
              draggable: !re && !Pe(s.index, Q),
              onDragStart: (Ce) => {
                B.current = Q, Ce.dataTransfer.setData("text/plain", Q.path), Ce.dataTransfer.effectAllowed = "move";
              },
              onDragEnd: () => {
                B.current = null, E(null);
              },
              onDrop: (Ce) => {
                b !== "repair" && H(Ce, b, Q);
              },
              children: /* @__PURE__ */ l(
                Rs,
                {
                  ticket: Q,
                  lane: te,
                  index: he,
                  columns: z,
                  onOpen: () => e.onOpenNote({ workspaceId: i, path: Q.path }),
                  disabled: re || !!Pe(s.index, Q),
                  maintenance: s.index.maintenance ?? [],
                  canReorder: v[`${i}:${b}`] !== "title",
                  fields: r.boardFields,
                  folder: n.name,
                  folderAppearance: r.folderAppearance[String(i)],
                  onMove: (Ce, Ve) => G(Q, Ce, Ve),
                  onDemote: () => S(Q),
                  count: _[b].length
                }
              )
            },
            Q.path
          )) })
        ]
      },
      b
    )) }) })
  ] });
}
function Cs(e) {
  const t = e.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
  return t ? `tickets/${t}.md` : "";
}
function Es(e) {
  const [t, n] = T(""), [a, r] = T(!1), [i, o] = T(""), [s, c] = T(""), [u, p] = T(""), d = (e.columns.find((J) => J.id === u) ?? e.columns[0]).id, [g, m] = T(null), [h, z] = T(null), [v, x] = T(!1), _ = ae(0), w = ae(!0);
  ue(() => (w.current = !0, () => {
    w.current = !1, _.current++;
  }), []);
  const q = En(e.onChanged);
  ue(() => (e.onBusy(q.pending), () => e.onBusy(!1)), [q.pending, e.onBusy]);
  const R = e.disabled || q.pending || v, k = e.maintenance.includes(d);
  ue(() => {
    var J, E;
    (((J = q.failure) == null ? void 0 : J.code) === "rank_exhausted" || ((E = q.failure) == null ? void 0 : E.code) === "maintenance_pending") && e.onMaintenanceNeeded(d);
  }, [q.failure, e.onMaintenanceNeeded, d]);
  const N = () => {
    _.current++, x(!1), n(""), r(!1), o(""), c(""), m(null), z(null), e.onClose();
  }, C = t.trim().endsWith(".md") ? t.trim() : `${t.trim()}.md`, D = async () => {
    const J = ++_.current;
    x(!0), z(null), m(null);
    try {
      const E = await Ee(dn(e.api, e.workspace.id, C));
      w.current && J === _.current && m(E);
    } catch (E) {
      w.current && J === _.current && z(De(E));
    } finally {
      w.current && J === _.current && x(!1);
    }
  }, U = async () => {
    await q.run(() => e.mode === "create" ? ss(e.api, e.workspace.id, { path: C, title: i.trim(), body: s, status: d }) : os(e.api, e.workspace.id, g, d)) && w.current && (n(""), r(!1), o(""), c(""), m(null), e.onClose());
  }, B = e.mode === "create", V = B ? "New ticket" : "Use existing note", Z = !R && !k && !!t.trim() && (B ? !!i.trim() : !!g), se = B ? i.trim() ? t.trim() ? "" : "Enter a note path" : "Enter a title" : t.trim() ? g ? "" : "Preview the note first" : "Enter the note’s path";
  return /* @__PURE__ */ f("section", { className: "qz-panel-surface qz-ticket-form", "aria-label": V, children: [
    /* @__PURE__ */ l("h3", { children: V }),
    /* @__PURE__ */ f("form", { className: "qz-stack", onSubmit: (J) => {
      J.preventDefault(), Z && U();
    }, children: [
      B && /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Title",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: e.firstField,
            placeholder: "Fix login",
            value: i,
            disabled: q.pending,
            onChange: (J) => {
              o(J.target.value), a || n(Cs(J.target.value));
            }
          }
        )
      ] }),
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Note path in ",
        e.workspace.name,
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            ref: B ? void 0 : e.firstField,
            placeholder: "tickets/fix-login.md",
            value: t,
            disabled: q.pending,
            onChange: (J) => {
              _.current++, x(!1), n(J.target.value), r(!!J.target.value), m(null);
            }
          }
        ),
        B && !a && !!t && /* @__PURE__ */ l("span", { className: "qz-muted qz-field-hint", children: "Suggested from the title. Edit it to choose another location." })
      ] }),
      B ? /* @__PURE__ */ f("label", { className: "qz-field", children: [
        /* @__PURE__ */ f("span", { children: [
          "Description ",
          /* @__PURE__ */ l("span", { className: "qz-muted", children: "· Optional Markdown" })
        ] }),
        /* @__PURE__ */ l("textarea", { className: "qz-input", placeholder: "What needs to happen?", value: s, disabled: q.pending, onChange: (J) => c(J.target.value), rows: 4 })
      ] }) : /* @__PURE__ */ f(ye, { children: [
        /* @__PURE__ */ l("div", { className: "qz-actions", children: /* @__PURE__ */ l("button", { type: "button", className: "qz-button", disabled: R || !t.trim(), onClick: () => void D(), children: "Preview note" }) }),
        g && /* @__PURE__ */ f(ye, { children: [
          /* @__PURE__ */ l("pre", { className: "qz-mono qz-note-preview", children: g.content }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "The note’s content and existing properties are preserved." })
        ] })
      ] }),
      (B || g) && /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Initial status",
        /* @__PURE__ */ l("select", { className: "qz-input", value: d, disabled: q.pending, onChange: (J) => p(J.target.value), children: e.columns.map((J) => /* @__PURE__ */ l("option", { value: J.id, children: J.label }, J.id)) })
      ] }),
      k && /* @__PURE__ */ l("span", { className: "qz-notice", children: "Resume ordering maintenance for this column before adding a ticket." }),
      /* @__PURE__ */ l(we, { failure: h }),
      /* @__PURE__ */ l(we, { failure: q.failure }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !Z, children: B ? "Create ticket" : "Add to board" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: q.pending, onClick: N, children: "Cancel" }),
        !Z && se && /* @__PURE__ */ f("span", { className: "qz-muted qz-form-hint", children: [
          se,
          " to continue."
        ] })
      ] })
    ] })
  ] });
}
function Rs(e) {
  const { ticket: t, fields: n, folderAppearance: a } = e, r = t.lane === "repair" ? "" : t.lane, i = a && (a.emoji || a.color !== "theme"), o = ae(null);
  return ue(() => {
    const s = (c) => {
      const u = o.current;
      u != null && u.open && !(c.target instanceof Node && u.contains(c.target)) && (u.open = !1);
    };
    return document.addEventListener("mousedown", s), () => document.removeEventListener("mousedown", s);
  }, []), /* @__PURE__ */ f("article", { className: "qz-ticket", children: [
    /* @__PURE__ */ f("div", { className: "qz-ticket-content", children: [
      /* @__PURE__ */ f("button", { type: "button", className: "qz-note-link", "data-lane": e.lane, "data-index": e.index, "data-note-path": t.path, "aria-label": `Open note: ${t.title}`, onClick: e.onOpen, children: [
        t.title,
        /* @__PURE__ */ l(ne, { name: "external" })
      ] }),
      n.path && /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: t.path, children: t.path }),
      n.progress && t.todos.total > 0 && /* @__PURE__ */ f("div", { className: "qz-ticket-progress", children: [
        /* @__PURE__ */ l("progress", { value: t.todos.done, max: t.todos.total, "aria-label": `Checklist progress for ${t.title}` }),
        /* @__PURE__ */ f("span", { title: "Completed TODOs", children: [
          t.todos.done,
          "/",
          t.todos.total
        ] })
      ] }),
      n.badges && (i || t.diagnostics.length > 0) && /* @__PURE__ */ f("div", { className: "qz-actions qz-ticket-badges", children: [
        i && /* @__PURE__ */ l(rr, { name: e.folder, appearance: a }),
        t.diagnostics.map((s) => /* @__PURE__ */ l("span", { className: "qz-badge", title: s.message, children: s.code.replace(/_/g, " ") }, s.code))
      ] })
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-ticket-footer", children: [
      /* @__PURE__ */ l("div", { className: "qz-ticket-status", children: /* @__PURE__ */ f(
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
      /* @__PURE__ */ f("details", { ref: o, className: "qz-ticket-actions", onKeyDown: (s) => {
        var c, u;
        s.key !== "Escape" || !((c = o.current) != null && c.open) || (s.stopPropagation(), o.current.open = !1, (u = o.current.querySelector("summary")) == null || u.focus());
      }, children: [
        /* @__PURE__ */ l("summary", { className: "qz-button qz-icon-button", "data-variant": "quiet", "aria-label": `Actions for ${t.title}`, title: "Ticket actions", children: /* @__PURE__ */ l(ne, { name: "more" }) }),
        /* @__PURE__ */ f("div", { className: "qz-ticket-action-list", children: [
          /* @__PURE__ */ l(tr, { path: t.path }),
          e.canReorder && /* @__PURE__ */ f(ye, { children: [
            /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} up`, disabled: e.disabled || e.index === 0 || !r, onClick: () => e.onMove(r, e.index - 1), children: [
              /* @__PURE__ */ l(ne, { name: "up" }),
              "Move up"
            ] }),
            /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "quiet", "aria-label": `Move ${t.title} down`, disabled: e.disabled || e.index >= e.count - 1 || !r, onClick: () => e.onMove(r, e.index + 1), children: [
              /* @__PURE__ */ l(ne, { name: "down" }),
              "Move down"
            ] })
          ] }),
          /* @__PURE__ */ f("button", { type: "button", className: "qz-button qz-destructive", "data-variant": "quiet", "aria-label": `Remove ${t.title} from board`, disabled: e.disabled, onClick: e.onDemote, children: [
            /* @__PURE__ */ l(ne, { name: "minus" }),
            "Remove ticket…"
          ] })
        ] })
      ] })
    ] })
  ] });
}
const jn = 20, Ns = 40, As = 200;
function Ds(e) {
  var le;
  const { api: t, preferences: n, onPreferencesChange: a, workspaceId: r, active: i = !0 } = e, o = Ba(), { companions: s, failure: c } = Ya(t, i, r), { todoScope: u, todoState: p, todoFilters: d } = n, [g, m] = T(""), h = ae(null), [z, v] = T(""), [x, _] = T(""), w = d.find((F) => F.name.toLocaleLowerCase() === x.trim().toLocaleLowerCase()), q = !!x.trim() && (d.length < jn || !!w), R = d.find((F) => F.name === z), k = (R == null ? void 0 : R.scope) === u && (R == null ? void 0 : R.state) === p && (R == null ? void 0 : R.search) === g ? R.name : "", N = (F) => {
    const X = d.find((me) => me.name === F);
    v(F), X && (a({ todoScope: X.scope, todoState: X.state }), m(X.search));
  }, C = (F) => {
    if (F.preventDefault(), !q) return;
    const X = { name: (w == null ? void 0 : w.name) ?? x.trim(), scope: u, state: p, search: g };
    a({ todoFilters: w ? d.map((me) => me === w ? X : me) : [...d, X] }), v(X.name), _("");
  }, D = () => {
    a({ todoFilters: d.filter((F) => F.name !== k) }), v("");
  }, U = (le = s == null ? void 0 : s.find((F) => F.workspace.id === r)) == null ? void 0 : le.workspace.name, B = u === "workspace" ? r ?? void 0 : void 0, V = i && !!(s != null && s.length) && (u === "all" || B !== void 0), { data: Z, failure: se, busy: J, refresh: E, reload: O } = Va(
    t,
    V,
    `${u}:${B ?? ""}:${p}`,
    B,
    () => Yi(t, p, B),
    () => _n(t, { workspaceId: B, manual: !0 }),
    (F, X) => ({ ...F, index: X })
  ), S = Be(() => ts((Z == null ? void 0 : Z.groups) ?? [], g), [Z, g]), P = S.reduce((F, X) => F + X.items.length, 0), K = Z ? Object.entries(Z.index) : [], ee = K.map(([, F]) => F), W = K.map(([F]) => {
    var X;
    return (X = s == null ? void 0 : s.find((me) => String(me.workspace.id) === F)) == null ? void 0 : X.workspace.name;
  }), oe = En(O), [re, pe] = T(null), M = (F, X) => `${F.workspaceId}:${F.path}:${X.ordinal}`, ce = (F, X, me) => {
    !i || oe.pending || se || J || Pe(Z == null ? void 0 : Z.index[String(F.workspaceId)], F) || X.markerStart === void 0 || (pe(M(F, X)), oe.run(() => cs(t, F, X, me)).finally(() => pe(null)));
  };
  return c ? /* @__PURE__ */ l(we, { failure: c }) : s ? s.length === 0 ? /* @__PURE__ */ l(nr, { onSettings: e.onSettings }) : /* @__PURE__ */ f("div", { className: "qz-stack qz-todos", children: [
    /* @__PURE__ */ f("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ f("div", { children: [
        /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "TODOs" }),
        /* @__PURE__ */ l("p", { className: "qz-section-description", children: "Find and complete Markdown TODOs across your shared folders." })
      ] }),
      /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => o(Za), children: [
        /* @__PURE__ */ l(ne, { name: "external" }),
        "Open Kiro Notes"
      ] })
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-todo-filters qz-panel-surface", children: [
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Search",
        /* @__PURE__ */ f("span", { className: "qz-search", children: [
          /* @__PURE__ */ l(ne, { name: "search" }),
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input",
              ref: h,
              type: "search",
              placeholder: "Search tasks or notes…",
              value: g,
              maxLength: As,
              onChange: (F) => m(F.target.value)
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Folder scope",
        /* @__PURE__ */ f("select", { className: "qz-input", value: u, onChange: (F) => a({ todoScope: F.target.value === "workspace" ? "workspace" : "all" }), children: [
          /* @__PURE__ */ l("option", { value: "all", children: "All folders" }),
          /* @__PURE__ */ l("option", { value: "workspace", children: U ? `Current folder (${U})` : "Current folder" })
        ] })
      ] }),
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Show",
        /* @__PURE__ */ f("select", { className: "qz-input", value: p, onChange: (F) => a({ todoState: F.target.value }), children: [
          /* @__PURE__ */ l("option", { value: "open", children: "Open" }),
          /* @__PURE__ */ l("option", { value: "done", children: "Completed" }),
          /* @__PURE__ */ l("option", { value: "all", children: "All" })
        ] })
      ] }),
      /* @__PURE__ */ f("details", { className: "qz-todo-saved-filters", children: [
        /* @__PURE__ */ l("summary", { className: "qz-button", "data-variant": "quiet", children: "Saved filters" }),
        /* @__PURE__ */ f("div", { className: "qz-todo-saved-controls", children: [
          d.length > 0 && /* @__PURE__ */ f("div", { className: "qz-todo-saved-row", children: [
            /* @__PURE__ */ f("label", { className: "qz-field", children: [
              "Saved filter",
              /* @__PURE__ */ f("select", { className: "qz-input", value: k, onChange: (F) => N(F.target.value), children: [
                /* @__PURE__ */ l("option", { value: "", disabled: !0, children: "Choose a filter" }),
                d.map((F) => /* @__PURE__ */ l("option", { value: F.name, children: F.name }, F.name))
              ] })
            ] }),
            /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: !k, onClick: D, children: "Remove saved filter" })
          ] }),
          /* @__PURE__ */ f("form", { className: "qz-todo-saved-row", onSubmit: C, children: [
            /* @__PURE__ */ f("label", { className: "qz-field", children: [
              "Filter name",
              /* @__PURE__ */ l("input", { className: "qz-input", value: x, maxLength: Ns, onChange: (F) => _(F.target.value) })
            ] }),
            /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: !q, children: w ? "Update saved filter" : "Save current filter" }),
            d.length >= jn && !w && /* @__PURE__ */ l("p", { className: "qz-muted", children: "Remove a saved filter to add another." })
          ] })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-toolbar qz-board-meta", children: [
      Z && /* @__PURE__ */ f("span", { className: "qz-result-count", role: "status", children: [
        P,
        " ",
        P === 1 ? "item" : "items",
        " in ",
        S.length,
        " ",
        S.length === 1 ? "note" : "notes"
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(Qa, { statuses: ee }),
        /* @__PURE__ */ f("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => void E(), disabled: J || oe.pending, children: [
          /* @__PURE__ */ l(ne, { name: "refresh" }),
          "Refresh"
        ] })
      ] })
    ] }),
    /* @__PURE__ */ l(er, { statuses: ee, names: W, onSettings: e.onSettings }),
    /* @__PURE__ */ l(we, { failure: se }),
    /* @__PURE__ */ l(we, { failure: oe.failure }),
    (Z == null ? void 0 : Z.truncated) && /* @__PURE__ */ l("div", { role: "note", className: "qz-notice", children: "Only the first items are listed. Narrow the list by folder or completion status." }),
    !Z && !se && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading TODOs…" }),
    Z && S.length === 0 && /* @__PURE__ */ f("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: g.trim() ? "search" : "checklist" }) }),
      /* @__PURE__ */ l("h3", { children: g.trim() ? "No matching TODOs" : "No TODOs to show" }),
      /* @__PURE__ */ l("p", { children: g.trim() ? "Try a different search or clear the filter." : "Choose a different folder or completion status to see more." }),
      g.trim() && /* @__PURE__ */ l("button", { type: "button", className: "qz-button", onClick: () => {
        var F;
        m(""), (F = h.current) == null || F.focus();
      }, children: "Clear search" })
    ] }),
    /* @__PURE__ */ l("div", { className: "qz-stack", children: S.map((F) => /* @__PURE__ */ f("section", { "aria-label": F.title, className: "qz-todo-note qz-panel-surface", children: [
      /* @__PURE__ */ f("header", { className: "qz-todo-header", children: [
        /* @__PURE__ */ l("span", { className: "qz-note-icon", children: /* @__PURE__ */ l(ne, { name: "note" }) }),
        /* @__PURE__ */ f("div", { className: "qz-todo-identity", children: [
          /* @__PURE__ */ f("h3", { children: [
            F.title,
            F.ticket && F.status && /* @__PURE__ */ f("span", { className: "qz-status-pill", "data-lane-status": F.status, children: [
              /* @__PURE__ */ l("span", { className: "qz-dot", "aria-hidden": "true" }),
              F.statusLabel ?? F.status
            ] })
          ] }),
          /* @__PURE__ */ f("p", { className: "qz-todo-meta", children: [
            /* @__PURE__ */ l(rr, { name: F.workspace, appearance: n.folderAppearance[String(F.workspaceId)] }),
            /* @__PURE__ */ l("span", { "aria-hidden": "true", children: "/" }),
            /* @__PURE__ */ l("span", { className: "qz-mono qz-path", title: F.path, children: F.path })
          ] })
        ] }),
        /* @__PURE__ */ l(tr, { path: F.path, compact: !0 })
      ] }),
      /* @__PURE__ */ l("ul", { className: "qz-todo-list", children: F.items.map((X) => /* @__PURE__ */ f("li", { className: "qz-todo-row", "data-checked": X.checked, style: { paddingInlineStart: `${Math.min(X.depth, 4) * 0.8}rem` }, children: [
        /* @__PURE__ */ f("label", { className: "qz-todo-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              type: "checkbox",
              "aria-label": `Complete ${Ht(X.text)}`,
              checked: X.checked,
              disabled: re === M(F, X) || !!se || !!Pe(Z == null ? void 0 : Z.index[String(F.workspaceId)], F) || X.markerStart === void 0,
              "aria-busy": re === M(F, X) || void 0,
              onChange: (me) => ce(F, X, me.target.checked)
            }
          ),
          /* @__PURE__ */ f("span", { children: [
            Ht(X.text),
            X.heading && /* @__PURE__ */ f("span", { className: "qz-todo-heading", children: [
              " · ",
              X.heading
            ] })
          ] })
        ] }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            title: `Open note · ${F.path}:${X.line}:${X.column}${X.heading ? ` · ${X.heading}` : ""}`,
            "aria-label": `Open note: ${Ht(X.text)}`,
            onClick: () => e.onOpenNote({ workspaceId: F.workspaceId, path: F.path }),
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            children: /* @__PURE__ */ l(ne, { name: "external" })
          }
        )
      ] }, X.ordinal)) })
    ] }, `${F.workspaceId}:${F.path}`)) })
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
}
/*! markdown-it 15.0.3 https://github.com/markdown-it/markdown-it @license MIT */
var Pn = Object.defineProperty, $t = (e, t) => {
  let n = {};
  for (var a in e) Pn(n, a, {
    get: e[a],
    enumerable: !0
  });
  return Pn(n, Symbol.toStringTag, { value: "Module" }), n;
}, Un = {};
function Ss(e) {
  let t = Un[e];
  if (t) return t;
  t = Un[e] = [];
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
function ct(e, t) {
  typeof t != "string" && (t = ct.defaultChars);
  let n = Ss(t);
  return e.replace(/(%[a-f0-9]{2})+/gi, function(a) {
    let r = "";
    for (let i = 0, o = a.length; i < o; i += 3) {
      let s = parseInt(a.slice(i + 1, i + 3), 16);
      if (s < 128) r += n[s];
      else {
        if ((s & 224) == 192 && i + 3 < o) {
          let c = parseInt(a.slice(i + 4, i + 6), 16);
          if ((c & 192) == 128) {
            let u = s << 6 & 1984 | c & 63;
            r += u < 128 ? "��" : String.fromCharCode(u), i += 3;
            continue;
          }
        }
        if ((s & 240) == 224 && i + 6 < o) {
          let c = parseInt(a.slice(i + 4, i + 6), 16), u = parseInt(a.slice(i + 7, i + 9), 16);
          if ((c & 192) == 128 && (u & 192) == 128) {
            let p = s << 12 & 61440 | c << 6 & 4032 | u & 63;
            r += p < 2048 || p >= 55296 && p <= 57343 ? "���" : String.fromCharCode(p), i += 6;
            continue;
          }
        }
        if ((s & 248) == 240 && i + 9 < o) {
          let c = parseInt(a.slice(i + 4, i + 6), 16), u = parseInt(a.slice(i + 7, i + 9), 16), p = parseInt(a.slice(i + 10, i + 12), 16);
          if ((c & 192) == 128 && (u & 192) == 128 && (p & 192) == 128) {
            let d = s << 18 & 1835008 | c << 12 & 258048 | u << 6 & 4032 | p & 63;
            d < 65536 || d > 1114111 ? r += "����" : (d -= 65536, r += String.fromCharCode(55296 + (d >> 10), 56320 + (d & 1023))), i += 9;
            continue;
          }
        }
        r += "�";
      }
    }
    return r;
  });
}
ct.defaultChars = ";/?:@&=+$,#", ct.componentChars = "";
var Jn = {};
function Ts(e) {
  let t = Jn[e];
  if (t) return t;
  t = Jn[e] = [];
  for (let n = 0; n < 128; n++) {
    let a = String.fromCharCode(n);
    /^[0-9a-z]$/i.test(a) ? t.push(a) : t.push("%" + ("0" + n.toString(16).toUpperCase()).slice(-2));
  }
  for (let n = 0; n < e.length; n++) t[e.charCodeAt(n)] = e[n];
  return t;
}
function Ue(e, t, n) {
  typeof t != "string" && (n = t, t = Ue.defaultChars), n === void 0 && (n = !0);
  let a = Ts(t), r = "";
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
Ue.defaultChars = ";/?:@&=+$,-_.!~*'()#", Ue.componentChars = "-_.!~*'()";
function pn(e) {
  let t = "";
  return t += e.protocol || "", t += e.slashes ? "//" : "", t += e.auth ? e.auth + "@" : "", e.hostname && e.hostname.indexOf(":") !== -1 ? t += "[" + e.hostname + "]" : t += e.hostname || "", t += e.port ? ":" + e.port : "", t += e.pathname || "", t += e.search || "", t += e.hash || "", t;
}
function Tt() {
  this.protocol = null, this.slashes = null, this.auth = null, this.port = null, this.hostname = null, this.hash = null, this.search = null, this.pathname = null;
}
var Fs = /^([a-z0-9.+-]+:)/i, Ms = /:[0-9]*$/, Os = /^(\/\/?(?!\/)[^\?\s]*)(\?[^\s]*)?$/, Wn = [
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
], Hn = [
  "/",
  "?",
  "#"
], Is = 255, Kn = /^[+a-z0-9A-Z_-]{0,63}$/, Bs = /^([+a-z0-9A-Z_-]{0,63})(.*)$/, Zn = {
  javascript: !0,
  "javascript:": !0
}, Gn = {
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
function fn(e, t) {
  if (e && e instanceof Tt) return e;
  let n = new Tt();
  return n.parse(e, t), n;
}
Tt.prototype.parse = function(e, t) {
  let n, a, r, i = e;
  if (i = i.trim(), !t && e.split("#").length === 1) {
    let u = Os.exec(i);
    if (u) return this.pathname = u[1], u[2] && (this.search = u[2]), this;
  }
  let o = Fs.exec(i);
  if (o && (o = o[0], n = o.toLowerCase(), this.protocol = o, i = i.substr(o.length)), (t || o || i.match(/^\/\/[^@\/]+@[^@\/]+/)) && (r = i.substr(0, 2) === "//", r && !(o && Zn[o]) && (i = i.substr(2), this.slashes = !0)), !Zn[o] && (r || o && !Gn[o])) {
    let u = -1;
    for (let h = 0; h < Hn.length; h++) a = i.indexOf(Hn[h]), a !== -1 && (u === -1 || a < u) && (u = a);
    let p, d;
    d = u === -1 ? i.lastIndexOf("@") : i.lastIndexOf("@", u), d !== -1 && (p = i.slice(0, d), i = i.slice(d + 1), this.auth = p), u = -1;
    for (let h = 0; h < Wn.length; h++) a = i.indexOf(Wn[h]), a !== -1 && (u === -1 || a < u) && (u = a);
    u === -1 && (u = i.length), i[u - 1] === ":" && u--;
    let g = i.slice(0, u);
    i = i.slice(u), this.parseHost(g), this.hostname = this.hostname || "";
    let m = this.hostname[0] === "[" && this.hostname[this.hostname.length - 1] === "]";
    if (!m) {
      let h = this.hostname.split(/\./);
      for (let z = 0, v = h.length; z < v; z++) {
        let x = h[z];
        if (x && !x.match(Kn)) {
          let _ = "";
          for (let w = 0, q = x.length; w < q; w++) x.charCodeAt(w) > 127 ? _ += "x" : _ += x[w];
          if (!_.match(Kn)) {
            let w = h.slice(0, z), q = h.slice(z + 1), R = x.match(Bs);
            R && (w.push(R[1]), q.unshift(R[2])), q.length && (i = q.join(".") + i), this.hostname = w.join(".");
            break;
          }
        }
      }
    }
    this.hostname.length > Is && (this.hostname = ""), m && (this.hostname = this.hostname.substr(1, this.hostname.length - 2));
  }
  let s = i.indexOf("#");
  s !== -1 && (this.hash = i.substr(s), i = i.slice(0, s));
  let c = i.indexOf("?");
  return c !== -1 && (this.search = i.substr(c), i = i.slice(0, c)), i && (this.pathname = i), Gn[n] && this.hostname && !this.pathname && (this.pathname = ""), this;
}, Tt.prototype.parseHost = function(e) {
  let t = Ms.exec(e);
  t && (t = t[0], t !== ":" && (this.port = t.substr(1)), e = e.substr(0, e.length - t.length)), e && (this.hostname = e);
};
var Ls = /* @__PURE__ */ $t({
  decode: () => ct,
  encode: () => Ue,
  format: () => pn,
  parse: () => fn
}), $s = /* @__PURE__ */ $t({
  Any: () => ir,
  Cc: () => sr,
  Cf: () => js,
  P: () => Rn,
  S: () => or,
  Z: () => lr
}), ir = /[\0-\uD7FF\uE000-\uFFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:[^\uD800-\uDBFF]|^)[\uDC00-\uDFFF]/, sr = /[\0-\x1F\x7F-\x9F]/, js = /[\xAD\u0600-\u0605\u061C\u06DD\u070F\u0890\u0891\u08E2\u180E\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF\uFFF9-\uFFFB]|\uD804[\uDCBD\uDCCD]|\uD80D[\uDC30-\uDC3F]|\uD82F[\uDCA0-\uDCA3]|\uD834[\uDD73-\uDD7A]|\uDB40[\uDC01\uDC20-\uDC7F]/, Rn = /[!-#%-\*,-\/:;\?@\[-\]_\{\}\xA1\xA7\xAB\xB6\xB7\xBB\xBF\u037E\u0387\u055A-\u055F\u0589\u058A\u05BE\u05C0\u05C3\u05C6\u05F3\u05F4\u0609\u060A\u060C\u060D\u061B\u061D-\u061F\u066A-\u066D\u06D4\u0700-\u070D\u07F7-\u07F9\u0830-\u083E\u085E\u0964\u0965\u0970\u09FD\u0A76\u0AF0\u0C77\u0C84\u0DF4\u0E4F\u0E5A\u0E5B\u0F04-\u0F12\u0F14\u0F3A-\u0F3D\u0F85\u0FD0-\u0FD4\u0FD9\u0FDA\u104A-\u104F\u10FB\u1360-\u1368\u1400\u166E\u169B\u169C\u16EB-\u16ED\u1735\u1736\u17D4-\u17D6\u17D8-\u17DA\u1800-\u180A\u1944\u1945\u1A1E\u1A1F\u1AA0-\u1AA6\u1AA8-\u1AAD\u1B4E\u1B4F\u1B5A-\u1B60\u1B7D-\u1B7F\u1BFC-\u1BFF\u1C3B-\u1C3F\u1C7E\u1C7F\u1CC0-\u1CC7\u1CD3\u2010-\u2027\u2030-\u2043\u2045-\u2051\u2053-\u205E\u207D\u207E\u208D\u208E\u2308-\u230B\u2329\u232A\u2768-\u2775\u27C5\u27C6\u27E6-\u27EF\u2983-\u2998\u29D8-\u29DB\u29FC\u29FD\u2CF9-\u2CFC\u2CFE\u2CFF\u2D70\u2E00-\u2E2E\u2E30-\u2E4F\u2E52-\u2E5D\u3001-\u3003\u3008-\u3011\u3014-\u301F\u3030\u303D\u30A0\u30FB\uA4FE\uA4FF\uA60D-\uA60F\uA673\uA67E\uA6F2-\uA6F7\uA874-\uA877\uA8CE\uA8CF\uA8F8-\uA8FA\uA8FC\uA92E\uA92F\uA95F\uA9C1-\uA9CD\uA9DE\uA9DF\uAA5C-\uAA5F\uAADE\uAADF\uAAF0\uAAF1\uABEB\uFD3E\uFD3F\uFE10-\uFE19\uFE30-\uFE52\uFE54-\uFE61\uFE63\uFE68\uFE6A\uFE6B\uFF01-\uFF03\uFF05-\uFF0A\uFF0C-\uFF0F\uFF1A\uFF1B\uFF1F\uFF20\uFF3B-\uFF3D\uFF3F\uFF5B\uFF5D\uFF5F-\uFF65]|\uD800[\uDD00-\uDD02\uDF9F\uDFD0]|\uD801\uDD6F|\uD802[\uDC57\uDD1F\uDD3F\uDE50-\uDE58\uDE7F\uDEF0-\uDEF6\uDF39-\uDF3F\uDF99-\uDF9C]|\uD803[\uDD6E\uDEAD\uDED0\uDF55-\uDF59\uDF86-\uDF89]|\uD804[\uDC47-\uDC4D\uDCBB\uDCBC\uDCBE-\uDCC1\uDD40-\uDD43\uDD74\uDD75\uDDC5-\uDDC8\uDDCD\uDDDB\uDDDD-\uDDDF\uDE38-\uDE3D\uDEA9\uDFD4\uDFD5\uDFD7\uDFD8]|\uD805[\uDC4B-\uDC4F\uDC5A\uDC5B\uDC5D\uDCC6\uDDC1-\uDDD7\uDE41-\uDE43\uDE60-\uDE6C\uDEB9\uDF3C-\uDF3E]|\uD806[\uDC3B\uDD44-\uDD46\uDDE2\uDE3F-\uDE46\uDE9A-\uDE9C\uDE9E-\uDEA2\uDF00-\uDF09\uDFE1]|\uD807[\uDC41-\uDC45\uDC70\uDC71\uDEF7\uDEF8\uDF43-\uDF4F\uDFFF]|\uD809[\uDC70-\uDC74]|\uD80B[\uDFF1\uDFF2]|\uD81A[\uDE6E\uDE6F\uDEF5\uDF37-\uDF3B\uDF44]|\uD81B[\uDD6D-\uDD6F\uDE97-\uDE9A\uDFE2]|\uD82F\uDC9F|\uD836[\uDE87-\uDE8B]|\uD839\uDDFF|\uD83A[\uDD5E\uDD5F]/, or = /[\$\+<->\^`\|~\xA2-\xA6\xA8\xA9\xAC\xAE-\xB1\xB4\xB8\xD7\xF7\u02C2-\u02C5\u02D2-\u02DF\u02E5-\u02EB\u02ED\u02EF-\u02FF\u0375\u0384\u0385\u03F6\u0482\u058D-\u058F\u0606-\u0608\u060B\u060E\u060F\u06DE\u06E9\u06FD\u06FE\u07F6\u07FE\u07FF\u0888\u09F2\u09F3\u09FA\u09FB\u0AF1\u0B70\u0BF3-\u0BFA\u0C7F\u0D4F\u0D79\u0E3F\u0F01-\u0F03\u0F13\u0F15-\u0F17\u0F1A-\u0F1F\u0F34\u0F36\u0F38\u0FBE-\u0FC5\u0FC7-\u0FCC\u0FCE\u0FCF\u0FD5-\u0FD8\u109E\u109F\u1390-\u1399\u166D\u17DB\u1940\u19DE-\u19FF\u1B61-\u1B6A\u1B74-\u1B7C\u1FBD\u1FBF-\u1FC1\u1FCD-\u1FCF\u1FDD-\u1FDF\u1FED-\u1FEF\u1FFD\u1FFE\u2044\u2052\u207A-\u207C\u208A-\u208C\u20A0-\u20C1\u2100\u2101\u2103-\u2106\u2108\u2109\u2114\u2116-\u2118\u211E-\u2123\u2125\u2127\u2129\u212E\u213A\u213B\u2140-\u2144\u214A-\u214D\u214F\u218A\u218B\u2190-\u2307\u230C-\u2328\u232B-\u2429\u2440-\u244A\u249C-\u24E9\u2500-\u2767\u2794-\u27C4\u27C7-\u27E5\u27F0-\u2982\u2999-\u29D7\u29DC-\u29FB\u29FE-\u2B73\u2B76-\u2BFF\u2CE5-\u2CEA\u2E50\u2E51\u2E80-\u2E99\u2E9B-\u2EF3\u2F00-\u2FD5\u2FF0-\u2FFF\u3004\u3012\u3013\u3020\u3036\u3037\u303E\u303F\u309B\u309C\u3190\u3191\u3196-\u319F\u31C0-\u31E5\u31EF\u3200-\u321E\u322A-\u3247\u3250\u3260-\u327F\u328A-\u32B0\u32C0-\u33FF\u4DC0-\u4DFF\uA490-\uA4C6\uA700-\uA716\uA720\uA721\uA789\uA78A\uA828-\uA82B\uA836-\uA839\uAA77-\uAA79\uAB5B\uAB6A\uAB6B\uFB29\uFBB2-\uFBD2\uFD40-\uFD4F\uFD90\uFD91\uFDC8-\uFDCF\uFDFC-\uFDFF\uFE62\uFE64-\uFE66\uFE69\uFF04\uFF0B\uFF1C-\uFF1E\uFF3E\uFF40\uFF5C\uFF5E\uFFE0-\uFFE6\uFFE8-\uFFEE\uFFFC\uFFFD]|\uD800[\uDD37-\uDD3F\uDD79-\uDD89\uDD8C-\uDD8E\uDD90-\uDD9C\uDDA0\uDDD0-\uDDFC]|\uD802[\uDC77\uDC78\uDEC8]|\uD803[\uDD8E\uDD8F\uDED1-\uDED8]|\uD805\uDF3F|\uD807[\uDFD5-\uDFF1]|\uD81A[\uDF3C-\uDF3F\uDF45]|\uD82F\uDC9C|\uD833[\uDC00-\uDCEF\uDCFA-\uDCFC\uDD00-\uDEB3\uDEBA-\uDED0\uDEE0-\uDEF0\uDF50-\uDFC3]|\uD834[\uDC00-\uDCF5\uDD00-\uDD26\uDD29-\uDD64\uDD6A-\uDD6C\uDD83\uDD84\uDD8C-\uDDA9\uDDAE-\uDDEA\uDE00-\uDE41\uDE45\uDF00-\uDF56]|\uD835[\uDEC1\uDEDB\uDEFB\uDF15\uDF35\uDF4F\uDF6F\uDF89\uDFA9\uDFC3]|\uD836[\uDC00-\uDDFF\uDE37-\uDE3A\uDE6D-\uDE74\uDE76-\uDE83\uDE85\uDE86]|\uD838[\uDD4F\uDEFF]|\uD83B[\uDCAC\uDCB0\uDD2E\uDEF0\uDEF1]|\uD83C[\uDC00-\uDC2B\uDC30-\uDC93\uDCA0-\uDCAE\uDCB1-\uDCBF\uDCC1-\uDCCF\uDCD1-\uDCF5\uDD0D-\uDDAD\uDDE6-\uDE02\uDE10-\uDE3B\uDE40-\uDE48\uDE50\uDE51\uDE60-\uDE65\uDF00-\uDFFF]|\uD83D[\uDC00-\uDED8\uDEDC-\uDEEC\uDEF0-\uDEFC\uDF00-\uDFD9\uDFE0-\uDFEB\uDFF0]|\uD83E[\uDC00-\uDC0B\uDC10-\uDC47\uDC50-\uDC59\uDC60-\uDC87\uDC90-\uDCAD\uDCB0-\uDCBB\uDCC0\uDCC1\uDCD0-\uDCD8\uDD00-\uDE57\uDE60-\uDE6D\uDE70-\uDE7C\uDE80-\uDE8A\uDE8E-\uDEC6\uDEC8\uDECD-\uDEDC\uDEDF-\uDEEA\uDEEF-\uDEF8\uDF00-\uDF92\uDF94-\uDFEF\uDFFA]/, lr = /[ \xA0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/, Ps = [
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
function Us(e) {
  return e === 0 || e >= 55296 && e <= 57343 || e > 1114111;
}
function Js(e) {
  return Us(e) ? 65533 : e >= 128 && e <= 159 && Ps[e - 128] || e;
}
function Ws(e) {
  return e - 1 >>> 0 < 127 || e - 160 >>> 0 < 55136 ? String.fromCharCode(e) : String.fromCodePoint(Js(e));
}
var Fe = /* @__PURE__ */ (() => {
  let e = /* @__PURE__ */ new Uint8Array(127), t = 0;
  for (let n = 33; n <= 126; n++) n !== 34 && n !== 36 && n !== 92 && (e[n] = t++);
  return e;
})();
function Hs(e, t, n, a, r, i) {
  let o = e.length, s = i * 90, c = 0, u = () => {
    let C = Fe[e.charCodeAt(c++)];
    return C < i ? C : C * 91 - s + Fe[e.charCodeAt(c++)];
  }, p = n - a, d = n + r, g = new Int32Array(d);
  g.fill(-1, a, i), g.fill(-1, i + p, d);
  let m = new Int32Array(d), h = new Int32Array(d);
  function z(C, D) {
    let U = 0, B = D, V = D + C;
    for (; B < V; ) {
      let Z = Fe[e.charCodeAt(c++)];
      if (Z < 89) U += Z, g[B++] = U;
      else if (Z === 89) {
        let se = Fe[e.charCodeAt(c++)] + 2;
        for (; se--; ) g[B++] = ++U;
      } else {
        let se = Fe[e.charCodeAt(c++)];
        U += 89 + (se < 90 ? se * 91 + Fe[e.charCodeAt(c++)] : Fe[e.charCodeAt(c++)] * 8281 + Fe[e.charCodeAt(c++)] * 91 + Fe[e.charCodeAt(c++)]), g[B++] = U;
      }
    }
  }
  z(a, 0), z(p, i);
  let v = new Int32Array(r * 2), x = 0, _ = 0;
  function w(C, D) {
    for (let U = 0; U < C; U++) {
      let B = D + U, V = u(), Z = u();
      v[_ * 2] = V, v[_ * 2 + 1] = Z, _ += 1, m[B] = x;
      let se = (g[V] < 0 ? h[V] : 1) + (g[Z] < 0 ? h[Z] : 1);
      h[B] = se, x += se;
    }
  }
  w(r - i + a, i + p), w(i - a, a);
  let q = new Uint16Array(x), R = 0;
  for (let C = 0; C < _; C++) for (let D = 0; D < 2; D++) {
    let U = v[C * 2 + D], B = g[U];
    if (B < 0) {
      let V = m[U], Z = V + h[U];
      for (; V < Z; ) q[R++] = q[V++];
    } else q[R++] = B;
  }
  let k = new Uint16Array(t), N = 0;
  for (; c < o; ) {
    let C = Fe[e.charCodeAt(c++)];
    C >= i && (C = C * 91 - s + Fe[e.charCodeAt(c++)]);
    let D = g[C];
    if (D < 0) {
      let U = m[C], B = U + h[C];
      for (; U < B; ) k[N++] = q[U++];
    } else k[N++] = D;
  }
  return k;
}
var Ks = /* @__PURE__ */ Hs("!}.&u%}'&}*'~!6*)%&,~!J~!J~%L~y<~!R,~~%Lu~~#GD~~#|)1#%}^%}2%+#.##%##%}&%##%'#%##&%#%#'%#&#%#&#'#%%#&#%##%#)%''%&%#%#'%#%%#%%}%%%#%#&(23#%%#&-%0%('1#(##%#'##+%'*.:1}#%#6-+(%'%%#%%%}#L'2351&('%}&/N'(0(/*-%(%%}#'+&T%7.2}#&%&#%#36/5##%&%%#&#%%#))2%%##%&&'0~!#*+&'%1~!%).'3q?&%'1~!.##%6(~!+%%%(Gw'rT~!E#<nA%#jZ~!H%(~!42##~!*31&~!G%U~#)5~#`3~!J~!Z~%]~%Y~%C~!q~!u~#kz~%#~!6'~!D~!U~!?~#T~!c%~!G#'~%7|~!G~!J~!G&~#pb~(Df}#%}*&}#%##%##%##&#-}&'#'&%#.++}%mI,#,@&(}*%}*'%&##&#%##%}&0}#.},U},%}+%}&%}#%##&}B%(}(%}+%)})%##%#&}&%##%&}<%}>%#%&}*%}(%}9%}/%})%}*%}*%}?&}&%}3%}&*#%})%#%#)}#&#-#+*%E%%'%'#%}#*V##&##I}#&&##%&%#&&Qf%%))w/0+&%#(#.%-''''++++7}>%4'',##1,#%#&%##&#'##&#*#9)%&%}#*}%,#+P(%A&%#'&##wSD',9E00#y#@}(+}&%&>~!#~!X}#*}(&&}(&}(,%}%&#+&}#&}I%#%}%)#(},'%#*}4%%#%}(''}#/##(##),%-##%%)#&}(.}&%#&}%%}*&#%},&&}&%}#%*'#%})%}D&}&%}-&}6&#&}-,%}#%})-(~+`~,=?~I9'9%~!,#%})%})%}@%}?%}(~!?~#<~#pP~#BG~#=1#%K+~#?#~%;)~#A~#mF1~#A'~'X%'~#lR~#N~'N~#r~#m#-~#i'?%#'%~#B%##%,%#~#_%#0%~#]732~,w~2+#:&#%&'0%&>%}#>##F+)#%&&#(+_}4&}-%}(&}@&}O7Fdf0@+/v4}&WU##&/0#&'('B#%}.%}'+#%}#%%&#&%#%##+#&#)#6#'#.},%}c%},%#%##%&#&%#&~#>'*-.%##%##%}#%%}%'~#)D1}#%*&~#_%%'(~#S2%'.}#~#=##*'*-%}&'%'##&&~'E%.#&~#M4}%%##&'%#~#O1##%&#'+~#<B%##%%'%+~#;#@%}#&%#&&%#(~#H1}'%'##&&~#?A}&'~#D#%32}'&&&&~#[}'(#%}'~#;C})&}%%#%~#=&%,3}%'(#%%~#^'#&&)#%'~#Y%-~#d-%'~#^%%&#&&&}#~#b~2t*&'~&(~&@~0%~e~3}%*''0})&}+~!9##-}#%-hD*)1fC#%/&/fB#40~!+#)*4~!+~!K'&:~!/*7~!.#~!H~!L':~%x&~!H#~!*~%1~!I#~!+A~#p'~!F~~#-#~,,(~.Z~!V~%;'B'mq-W~!N~%I%#&&#&}#%},%%}'%}+X#%}#&}(%}'%}<%}#%}%%'}'%}:~![)9@~%>~#UA%-%##&~!C%~!-.9:~!1~!-^2/:a~!y,D*J#-5)/4~%23,~#G~!L1~!0X3`~!2+~!!0-~&E~!W~!o,>Y&]~%cZx_&~#O*9#A#'#+I'%#)~!0B*-5A+-((F&*M#)(-7-5+'-3a5Vi~!Y~!?+[)%3),ERHm~!+:D,VG.+)?fB%%*(%)'(#&80%1'8`K8?`+'Z#&O&'H5#*9)A%%5&3))0%39+.*7#()&&*=4@**L)<'_&*+..;(#*+)./&0#3)%')-8(4ixD(&.}%,('aI:,)%,k2231T)I'#/-W7,/'Q#.'Y24+h')37</31&83##&0#),H(?'&?/1##%#&&#%''-%&&&#(&''&#.-'%#%%(,')*'&#&#'##%(%(#%('#&##%%%%('%#%#%%#%#&%##h>w+v<ayvyvcg.uuhKr}g/v|g>u9i[~>g5uI~=RvdwEg;v/g;uk!!TTSx]@RT!U!#!@VBRUU!'UTe-d0c`e&gSdicedFcrdTaqb.kYcAohdYd@a3e+d}dMdtd.aJ#bqcK`dle/e.e'dwdPdodddjbEb}ogd^ofdpduc6j?l%d{drdqc)d7bacOdQ%T#Y)X.sR[yH>6Vyv3[xwLu>vo'!*.[yBacahoj>6Rew3[xqdZa#!a&#^(X-[yG>6Vyu3[xvg3sEr|g.u/Ri9db0T#^(Xa)!-[y;>6Vylg4wKs{JwNZt3@3r=c4Z([xlg;wKt!cpq's@v7A'*a(a+!-a#[y<3Dt?3Dt'>6Vym3[xmg9rxsNJwLZt4~?r?db1T#`-!(Xa,!0[yS>6Vz%NuQs.g4wKtnJwNZtS@3r>c4Z([y%g;wKtrdga8!a(!#&T*Y-Xa#!a0<or[yc3Dtq>6Vz43[y3JwNZtf@3s!Ju}!%Dti:pm3c_%X#tjB5pkd6q!r]u?voC'*-a.a2!0a&a+[yI3DtI3Ds~3DtH>6Vyw3[xx;:s#~<5pKJwNZtE@3r~d`a)!a2T#a.(!+U.X1[yT3Dt`3Dtv>6Vz&3[y&g9rxwzcxstPu.<rAJwLZtT~?r@dZa%!a.&^*Za(/Reu[ya>6Vz23[y1g3sEr}wkg{NuQRg{ci(U#5@b`~,cg#U(2WnH5wugcRh7dX#T(Y,a'Ta!!a,[yZ<]mj>6Vz,3[y+Pv#5ReZKu+=,%!H}7ABwkaS?Rh:BcW(X#<]mrj:ubv/ARekdg%!(!a.*Ta(Y.X1!#sP>Rl*Dt6[y>>6Vyo3Wf*jOvuumvuRgRJuq*!:9<B@bX~3jVv&v@s@5Re[d/rQt{uAvo&a&a*)a2!,0Wf!3Dt0=Bs'>6Re}3[xy~<5s%JwJZt1~Gs)c;&!#2sJkNuXvzq7rxu,Re8dka4!a8(aEZ+a@Y.X1Xa)[yd=Bs(3DtP>6Vz53[y4cX#X&Re:avRe9~<5s&JwJZtQ~Gs*i^rzvdRg+Jv{%!2sbB@bX}kdga,!Za?&^*T1/!a'Dt+[y6>6Vyf3Wf%g/u;s4hGu6?Rh-JvZ,!c%#&RoX54Rivj7uyvf8RgTKvZB%*!2sGh<vu5Rgq<=C::9bb~#dZ#T&Ta6Y.X*Dt>[y93Wf)coZ(T,6VyifluvRgC@95@B@bX~/hFu34cC#T,k/unq8w8Q5RkUklwQuzunq8w8Q5Rk8d/rJu?v8w9)-&!a0a;a&aIWejg3sEr/h1s<DtDJvyZqY5aws3Jvy!&Wei~Hr1:au5@Bag>23E~5c:Z&bX};kKv?w&unuVu5Rjc;>bs)#~@:Rh.=ay<a]C;b`}Vd6s/t{uAvoaxa()!a,a7%-a#a2Dt,[yF2Wo[>6Vyt3[xuNuPRi&NuPwpi#RoWh?vf8Ri%Jv]!%Ri:KvxD!.'2WeAjZu`q9rxu,Re7woeAg-unLq(qA_/*2Wg_g3u5q^9:4E}/jTrxrzv=Wkkd~0UX#^^Xa-a1a5T&a=U1a'*aEa]!a*aPaA-adok[y54Rn>;:p3~Dp5g9rpsFNvZqjg3uJp4~<5p0Pw;5qlJwNZt*@3p1Pw:5p/Ou!5p2JvG'!6Vye=<qnJvh_[xhg3v,Rh3kOwOw-sDuev/Re^dha[a%!%!a+#Ta7)-5TaCaO!aka!a)sf[yb2>Rl!9ARiq5E}Qg=ucRkBE|oJrJ_@Wk~@Wk{JrJ_@Wk|@WkyJrJ_@Wk}@WkzJvO_[y2g-vMRmiKuYC!)&>Ri;>Ri<@3RkNc](X#@9Rk=g5vuRmhKvDB!+'=]meg3u4Rmgd)#Y'Vz3CARmfd`a+!%T'!+#Ta1Ta6TaM-sTDt9[yA9sYd'%Y#s[[xpj:ueunaXRgEjRq,v-vuqdd2'`#6Rev<32@5>:2<E}5xIo9a*X#Y(;5RePJvD_g>vyRgNj8w)v8<wggs:RgXiZt|vjx,hSq3ah!-(~@:Ro/Ou!5RhWj^v(pyw8unRhUdx-UY#^Ua.a3a70!)%UX1TaDa)'omRiRRhE[y:3Dsz=Br,>6Vyj3[xkg6ruwjcqsrPw;5r*Ku]D'Zt-@3r(~?r.i[vwv]dU1a--U#`a4(g/vsRhPOu!5RhLj:rmu9Wo!~@:wdh@g/vsRiTjXuvvNr}:RhBj^v(pyw8unRn]dz1UYa'a+^Y(!aETZalaRY.Ta?a4[yDJw1!#qLsW>6Vyrfzq-pLflpwRe|Js>%!Dt@3Dt&Jvy_[xs~HrnjMuwpsw'RecKu+D#'!t<~Grl~?rjg5u-x,gwp{ah!-(~@:Rg~Ou!5Rh'jXuvvNr}:Rh#cW#X/c;&!#2sLi[v7u7RgpJv)(!iLrxu,Re6j7v@s@5Se[e7d`aW!Za(a`T.a#!a3!&aDa-!9)Dt_=6s+3[x~~DR|h~DS6avhGun5RkZj3w)v-]mkKunB!&*]kb97R|i<ARk<c:Z(6Vy}Juh'!wziMRoS:F|vkLuauJv5vtvQRh1d='T+Y#VyO~DR|jcF#T'7R|g97R|kJv3'!ay<Rj,Jvh&!:ReXcsa6*a+#a#_aIRf9aLRf?c,Z&Rf5Rf7c.Z&Rf;Rf>cQ#%T'p-Rf8Rf=ct#%'(*!,p,Rf4p+Rf6Rf:Rf<d~'Ua%U*^UYa(!a,-!#a4YaTalaEX0a8a<Weo3Dt/3Dsx=Br93Wen~Dr;~<5p<JwNZt2@3p=Pw:5p;Ou!5r3c7&!#:p>3Ds}KvGB)_6Vyk2sM=<r7x'eovA(!hFu1ARf}cV#X&@r5j6rvwQa^Rf3c=Za'wkghJv__g;unRggA53B9=b^}%j6uduo5Jq;!(hIv%2Re`Ou4ARe_e%a#^^^Xa&!a*a2!&a6YaP!*ad!#a:aE/5Rn?[y@>6Vyp;:pE~DrY~<5pBJwNZt8@3pCh=rt3rWPw:5pAJup_[xoNuPpF9c!#'45pD5ARn)d8#X'X*3@rU72s]h>v<<sSjJpqvewOJq/(!hNw'5ReBk0s2u3w/w'5ReE5@Jq.!a+JQ!&WeU23d(#Y&RjG5]jBk!u7w&u0udARjEe#+^^^Ub#!a2/a`Z(agT1!a-a;|@TaG!aS[yV=Re~fow'RguNuPRe?bz#'>RoUWeL>:Cbb|?JwPZtVg6ruRmzJvD'!6Vz(g/vmRh~Jvy_[y(g9voRgyx*cy(#2>Ri2B9b]~9kIw9u7rluJu3Rg]dI#a%UY'@=p%CAx.gQZ&RhwwygtRm{x5g_Z'+ABqR9Woa=Bp&dV#^*Xa'!&@o{g4v]Rk;Jv{!%Rk[wkkiA5RkiwwfUB=x,fUuqC&*!>RfTg8v0RfV~ARfSd;rJsAuAv9wR'ae+/aO!a@aza/a#[yQ@Wg!2Wemg3sEr0JvB_g>uvReWg2v+Re=KupB_+[y!2AbY~-~Hr2AJwD!(h<~El>h<~El?Kun@+_:9b`}Kg-v/Ri3g;vtwyk_9]k_d=&T#*U.6qh@Ab`|K9:H|CJv[!&3Dtex'fDwC%!Rf[9WlMd[(^X,!a%Z06Vz!@WgBg=v~Rgvg,QRe@awd,#Y+jTv|Q~EfWj]uNr|~FRfXdy#Y&^Ua%!aO.!(a)Ua;=!a@aKap!a-,a!Ta]a[rSa]p?[y82sK=Bq~;:p:~<5p8Pw:5p7d'#Y'Wf(;RnRi[u4w&RgJJvG'!6Vyh=<r#ijuuv/sIKuYD'ZtG@3p9~Gr&d2#`(g<vtRgFj`u5w&rqpxRf2CJuY!+:wfnTOu!5Rg}jNs1ucv&RfwJvA!&3@q|BDcC#T,k/unq8w8Q5RkTklwQuzunq8w8Q5Rk9dga#!a'!a=#a0!:+Tb*b@aO.a4!aba8aFJv^}?!VyR~Dr<g;u%Rn.~<5p[x'e`wNZtR@3p]Pw:5pZhNvjBp.woe_g5u-r4JwF!%DtO3:ooc7&!#:p^3DtpLuGw(!+%)Dtk6Vz#2sd=<r8d'#Y([y#<x3gJt`w@!)%}MRiowzikRij=]ilxAf3,U(#B2Rf#g0v-Rm[ck{`U#]giKv3>)!&6Ri154s,KuGB_%@r68r:dJ|t`#X(9<E|u2@H|rx3gJu?w'!+'1Nu7Reg4=H~+9<wxgY95Rm]xLggZ-`(X}U2:Ri4h<uOawRmsJv__5@bb{jbV~3dka#a'a]!,#a+U=a>b6a3b%!/aKa/)!arwve^VyJ;:pR~DpTg3uJpS~<5pOPw;5qmPw:5pNOu!5pQJvG'!6Vyx=<qoJvA!{~Jup!%@qk7Rn/KvyD!}''[xz;>wkh'?Rh,x8gyt`w5D!&),(SgyccRgztJ@3pPB5p#d'(Y#<]mmifubw&RgoJvE&!82s^JvF&!8Rf,ADb]~;x=h'rNu]vK!,%'*0RnORh)4Rh*AqQg-vaRnNg;wHwkh'ba~4cE#Ta*x3gctyw@'!+%RnFRnD<4Rn@hFvK5RnCxWg[#`&a0Ua()`1Rm75Rg[c]%X#qi8Rg^NvdRj>BwzgZauwji7Rm6A4wgg]d1#&(*,.0a#Rm;Rm<Rm=Rm>Rm?Rm@RmARmBe%#^^^Xaea?aC/b+(,!a+a#!a/!>a&Ta<aKbD!2wphBRnk[yPw}hE|.=Br-3Dtm>6Vy~g6urRf.x,hPrNav!%'RnqRo%Ro#Nu;q[Pw;5r+JwNZtM@3r)d'#Y'Weh;xChL#`&RnmRnoKu}>%(!Rne~Bs-;2wjcussJv+'!aYSO}6@B<5?ba~8LrNvj!.%*ROwungw~ng~:9;Ri^>wtnig;wHRnixDh@|(UZ.x1h@|)!#:2<H|*xHn]#-UX'3Ro)z=iT}6ARns=Bwsn_wpnaRncw]aR(#UXa&Ua*a/=]iPd'#Y&Ro'WnXf{QRm2hNvj]nZd`'T~&1`{|`#9b]{}c:'!#Wl{>@=be}]?cl{{U#:5Abb}Jds#^YaF!a*b4a#a3aPa>&Tb!bH!*a_!Eau?/a&RjY<]gj>6Vz*;:pe~DrZg,QRj1JwNZtX@wihspcJvZ&!VyX9WmOJu|!|N2WmHJvh&!]ht~Bpbcn&T(!#RmQ<s7Nu;padH#X'`+WmJ@>RmKCARhnKup=!)&Wf+:RhqNuPpf9c!#'45pd5AwghpARn(Ls@w!%,)!RmP@Wfe<E|IJva!&WmNg8vsRmLd`*.`#Y'Xa!axRn*]hrA8Rhug5s@rXg8u!RmMd8#X'X*3@rV72smdI*#UY&RmICARho~GsgxVgd)Ta'U-Y&Xa!T#RnEWnA@Wffg1uDRi0hFvK5RnBxGnG&#`%owp)@wsf+bX}Ze-*1!a*^^^Ua|!#a.aq&Ya2!a>.a6!a:aO`aJDtL[y`@Wg#>6Vz12@wzoYRoZNuPRi!NuPRhzg=ucRi,@=b`{Yg=ucRi-ACJvB!&Sh[ebSh]ebi`wUuFRm4Jw2_[y0JvB!.<Ju(!&SoG}6Shd}6<Ju(!&SoH}6She}6Kur@._g5vHRieJvx!{L2G{Kx6gd'T#?Rh82Wi5cZ#X(g1w)Rm5dW-Y(Ta#!a)!#aYa=wnfE=su2>>bU{0j9udv:<svj8uQv-7RgHdE%#^'sq9sp=>Bb_{TJv`!&g/r|snj6v(us5d,#Y(56H}[978H}]Jw5!&g1rushJvB!+j;v{u5?zDhd}6}bj;v{u5?zDhe}6}ce*#`(^^^a[aea!=!a6a*aoXb1a.!aAbL!b>,b'aL!aV@Wf|2Wlg3[y/JwNZt^@3piPw:5pgJunZou3@rsJva&!Vy_g<v~Rm#JvG'!6Vz0=<r{Ju{%!:pj@WfsiXuJu3Rm:JvZ&!WfA~Bph@c4Z&Dtwax5rubx(#:awRk1@d,#Y&RfjRfid1#,Y(@Wfp2Wlrg5s@ryKu[@!,'=]ig9wlk?Rk>g5u-rqJvy'!@9RkQcH(T#=>Ri~@<wkj(Wj(KuZB*!&<7rw@9RkRcH(T#=>Ri}@<wkj)Wj)dg(Ta2Xa9X#`-!a*CARhg@@=I}d9x;c~#X%so=<sj>2@@=aybb}XjWv0Q~EfEj3vLv;<d,#Y(56H}`978H}_dgaPaFa'a/!#a3Y0a_a;a|!1(a7-[yE3[xt;:pJNvZrrg3uJrvJwNZt=@3pIh=rt3rxPw:5pGOu!5rpJvG'!6Vys=<rz@c4Z&Dt(ax5rtJvZ!&~BpH@wsfNg-vaRlNci*U#=<wei<F}a5@Jq.!a*JQ!%@qZ23d(#Y&RjH5]jCk!u7w&u0udARjFd/prq=tyvpaEa(a:.!a1aZ(@@=I}:9wpd%=<sX55w_h}@@=I{t=ay<aU@@=I}T=ay<2@@=I})?C9:9au@9Cb]}DP~=x-fAZ(2Wl1=ay<aU@@=I}>5@d##Y+jTv|vV~EfFj]uNpn~FRfGdgaK!Z2&!a8a-Tb({E!acTbM*!a(DtY[yYd'%Y#sl[y*hHvh>Re5x2c{Z}.j4uCvcawRiMd+#X+_x&d!},<5RkX;2Hzw@x,gavfB-!{CcF&T#Roe;RodwWbBg5urRgaKvHC*_6Vz+<4opieuew&Rmq@d]&Y)X,T#X0Rh}<BqP=4qS9:ReMg/ujReNJw0!/<Jui%!bd{kawwnemRelAxUa?a3#*.&UX(Ya+a/RhvRnQ<o}9Wmtd-#Y&RgSRmw9;Rmxay=Rmyg-vaRmuxEhSrNu,v-voC!%(aR.a(a7+1Ro1>Ro5CE{A9b]{@;5x#eO{:g;urRi+KrNA!%(Ro3>Ro79;Ri_Ku@>{;&!x%gX|{KunA_+g5QRj/g3u5Rj#g>uERj%wio/xRhS&!,!#^1U}wba{8>>@=be}qC@:D5ba{7Ku+A&!}x?ba}t>>@=be}se(aA^^^Uat!b0#{pa+awUazbGa#aLb9bgaWac'a5TbS=Br!d1#`%scp_Jvl!#rT>Re0JvX&!VyN=H{Fcm#U&:pY=ReaJv2&!]h0=]nUJvG'!6Vy|=<r%JrM_=]h2@Wlud'#)U'Wf'b]{i=]h/Jvh!&~BpWg=v]RnMx+ny#'Nu;pVwjnu=]nwxJnx,T#`&Reqwjnt=]nvieu9vrRjLLuYwP(#+!th@wih5pX~Gr'g5v/Rh4KunA'!-CARnP@wwiN:Rm_9x'cvw>!|l=<saKvAA!0&3@q}>w^e1bp#&Re2Re3BDx7gH#T|f5H|eKuZ>!%(:qNAH{]Jv6!+3B2B9=b^{X<5<B92:E{ZLvhwA(a;a%!igQuyRmad+#Y}m@3Rh5d8#X'X*:AqUAHzmaxwbh<aXRnVcF}RT#Nw&cj#U(BWnug/vsRntdka)(a3+.Zb7aYYan1!bVa@Xa}[y^@b[{G=H{+hFu73Rj&Pv#5ReQcK%T#sig1v{Rj'Ku+D#'!t]~Grm~?rkKuMB!01d5#`'Vy.ta3Dtu~Hroc8#'{^45s85AwZbP&!#Rn!wghxWn#KvEA!)&2RlA2RlBx:h|#(T,=]j09Wobz>x]z/@awRoTd+#Y(az]hFhCrm4d,#Y+jTv|Q~EfMj]uNr|~FRfOdCa!Xa9_X#@<plJvf!%b`{(9;Rgwc;.!#2x7cw#T|UDb]|T5Ju={(!=@E{&Jv)&!Ab`{'awJvf!~*>>@=be{#KuY>!+&4Ezyi[ugv&RjIdea+T)#UXa&T-T&a!Rh9auRmW=]kLg5vuRn+g3u4Rn-Ow6ARn,hHus5xNk?#UX(U~)/g8v0RkD~AwkkF?Ri.OuNBwkkA?Ri/d|a2`a*^UYa.!aBTZaTa'Xa;!(!2!-a#b2[yC>6Vyq3[xr2Wi?g1rusVh%s?DtF~<5rbJs;%!DtBfswKtCj[uvuSsEu3RgVx3o:u+wN'*Zt;@3rd~Grh~?rfg8w)Lq)qE&-a%!>bI|`jWv0vV~EfCjTv|vV~Ef@j]uNpn~FRfBcK#T']gWNu7x,k7q4ai(0!hHv8<RhmkMu9vrsBuev/RhlCJvB!,g<v{wchh~@:Rhji[vrv{wchi~@:RhkdS&a5UY#Ta!RgPwwiI5BwciI~@:Rh`x'iJvj'!5]iJPu8Bwch]~@:Rhach)U#h3rp]gLh@t|Ax,hTq3ah!-(~@:Ro0Ou!5RhXj^v(pyw8unRhVd|)`,^UYas!a?/a2Z'a^Ta{Tb7Ta(a#!a,Wf&9sZ3DtAadamov=Bqt3[xig8vsRm~>waiL2b`{QJv*_Ouv2qgj<v]v2BqfdR'X*X#Y-@3qr~Gqv~?p6hHv-]glPup5Lq+q?_%*b_{qF{n9b^{rOu4ARhpKvCD!+&~Bqp:5Dbb}nwoiKl&unuTuBv]v+ueunaXRf0=Jvh!0nKufu8v1w&w7q%w&uHrz:Rgnj5w,uxDJq/(!hNw'5ReCk0s2u3w/w'5ReFd>Za&!*UaA=<wkgsRnSJv^!%Refifw3vyRgOKu_B'!,<]gkiiu:w&Rh<=C@a^<B57@2F{[<B5@aW:=3away9A5aW=<B=C@a^<B57@2F{Ie-#`(^^^bCara.b8aza6!/bZ,!adTbnTbOb+aFaS!aAT9@Wf~2Wli3Dtl2@d,#Y&RfnRfmJwJZtN~GqyJva&!VyMg<v~Rm%iXuJu3Rm9Jv[_=]ih9wlkDRkCd1#`(@Wg>2Wls3cH#T(@<Rj*=>Ri|b~'#23s9h<~El.d'#Y&Dtxi^rzvdRl#d*#U%(o|B2s`hJwSaxRmDKv4B&!1:Rmdd5#`'Vx}to~Hq{x'f1v3(!BA5ba|bJv_&!Wfug1v]ReIdO+U/Y#&G}-8wze=Rh{g1v]ReHg/uQRf/by#)ibQwERl/cH#T(@<Rj+=>Ri{cNu+vlax-!(#a0qa9<Rii2;;bU{H;x<i=&X#Rk`<4wwi=C9H~8xAI(Y#<azRi@45wXI<B9;5bb~7dL(X#Xa(+!aL6Vy{g5QqOau:5au2@ay547EzbxOcU(UX-T#Ta#:Cbb|A?wjh/b_|SOw6ARgtihr}u7Rhy<d1#T)X1@@=I|~=ay<2@@=aybb}Sj3vLv;<d,#Y(56H}A978H}@dGpvs@uAu`vcw9*!aFa+ai%(b!aXa8.a?a[ozWey=sU2@G}Nch&U#Rf_WexKu+D#'!t:~Gr`~?r^j]uNr|~FRg*j^psurwJt|RmcKv)@&!)7Rkv~Br[@wxfO:Rl3co#U'6Rezj_q#vIuavjRltwzeyh@vr5JqD0!>aY?C9:9au@9Cb]}9cl#U*5;5<H||jbuus1ucv&Rfvg1v~d/pppzqFr^a--a~!aMat1(hFv;Wiz@@=Izoj5uuv-7Rix~Cw`fk2WlVcZ#X,k)u3vWs@u2]ktg;wEx'fBq(_2Wg/jTv|vV~EfoJv]!15x'hzqG!(P~EfU~CRl_j6v(us5x4i-#T(2WmZ?C2F|d>Kq<aj1!*jTqIsBv=Wl`~Cw`fi2WlWj`v0u*~>RlR=c>Z,k#u3vWs@u2]kr<c1Z+jTqIsBv=Wla~Cw`fm2WlXdmb3!a{(arZa`bkTa%TbQTa-a9+c'!aM!/[yL=Bqug.w'RifhFvyDRj.g>vgwyk^9]k^Jv3_@WfbAARkhJw2_[x|JvB_wkoIRoKwkoJRoLd'(Y#<]gm=<9<H|yd'%_X#skDtb3awwqkgNulRkgdB#^',9:p'hJwSaxRmEBwVb8@4=H|qLu+w50&!)@3qs~?pU>Awwn;;Rn=c:Z'ARn<=<qwKvC@!/&~BqqJv6!&]eVb^z^xRge'/a%+^`#Sge}6<4Rn3=]n0Pw2>Rn8Jw0!&>Rn:>Rn6cY#a7+!a&=<wkaNw~h3z_c5Z{=wjh#=]nLKv^D!&)Vyz=bW|swYb<WetcG#T(2wxa@qVx@gD#Y&b^|V5JwG&!5bb|pg/w&RgD@x=kHs=uAvn!a%%/'+RmSRh694Ro`g-vaRmRhHv-]mlxCcS#`&ba~.5cD#Ta)P~=d,#Y(56H{>978H{Dd_#{2^Y%_+qbbb{6g3sERhsbU{?dfa.,`a(Xa<!aiX#(55RiG54RiHcI#T'WiU3RiVNvdwtfcRlKNvdd,#Y&RlHRlExQgf.1*^T'X#Sgf}6Wn4=]hfPrk>Rn7Jw0!&>Rn5>Rn9Lunw?&a2!,5<oq@@wqfdRlJj5Q~=d,#Y(~ARfcOuN]fdDKw;ay(}i!547E}j?cI#T(@5bV}iCbV}hdv(^^Tb?a40,b##Tbo!a*bR!a<b|a/!aKai!aU[yK=]o^g:v>ReGJwPZtK<7Rh+h<~El,Pv#5ReR@awwxjCg,ulRjDJv6&!]j!z?aQeeg>w=Sh<eeJw;!&axEzOg,Qosc!#*:wkeJ]eJ>x'h-u(!%Ro.w~h.zPdNZ(X,Ya![x{;9ReY;wkgxRiF:x?ap#Y&RmUg<s2Rkod]+UY0TZ'!a&A9sw<=bczLNvuw{gqzNhJwSaxRmCKuLay!#&s_Rf-55b^{uJvZa!!c%#(55Ri654wmiu5RiuawLu,vp!+}^%b_}Y9;wkgxba}o>A9:=b^}zKuh=a''!3awRk3c*'!#aHRk6c+Z&Rk5Rk4Jv)&!awRjSawd9*`#0?C2@EzMj8u<uJ5RmbjQrquJu3x,k>uq@_+=ayb^|W~ARkEOuN]k@7dhzV^X/X&a-#zRzSb`zXcJzTT#2WkVKvDBzW!%FzY9;5bbzWjQrquJu3Jw3%!b`zU=ayb^zQd:#X(T-a!6Vyywxh}=b]{Jg=u1RiAdGp~qHtzv!w(wA+a+a;<!aJaYai'anasb(=azRmV:Cbb{MLq2vb!%')RjuRjrRjtRjqx3jnqCw3!%')Rk(Rk+Rk&Rk)Lq2vb!%')Rj{RjxRjzRjwLq2vb!%')RjsRjpRjfRjex3jcqCw3!%')Rk'Rk*RjkRjl9<CbbzfOu4ARhxLq2vb!%')RjyRjvRjhRjgx=joq*uKvb!%')+-Rk.Rk%Rj~Rk-Rk#Rj}x=jdq*uKvb!%')+-Rk,Rk!Rj|RjmRjjRjidAq&qKs@uAv8Aa.'*-a@a&0!aM@a5[y73Dsy3Ds|3Dt):wxgI2sHJwJZt.~Gqxwsf0ikrzt}Rl0Jvy_[xj~HqzKv_A|D!&WfP8axRoVcf,U#k(v]v+ueunaXRf1Ju}'!g8u#Ri=jQw!sCunLprq>!,')~<5qeGzq9F{W=c##%s5au:5aU3CBE|;d4#X(D!a&6Vygx(b;#(=]ed?C2F{N<capoq2r[a&!aPa9,'Pw;5s:@@=I|,55w_h|@@=IzcP~=x'fCqB_2Wl2>aU@@=I|1OuNBc1Z+jTqIsBv=Wlc~Cw`fl2WlZ~AcTa%!Z+jTqIsBv=Wlb~Cw`fh2WlYk+uNqJsBv=WlSg,u3dca3#UXaMYa)TaB-=cM|7T#<bI}l5@B932:aV2G{BOuNBJq:|M!5Ezt=<B=C@a^<B57@2F{v>cB{/T#=ay<bI{3Jv6!a.6BKq0ah&+!5E}HP~Ef{978BaU@@=Iza<7d#.Y#978BaU@@=IzH~AJq0!(@@=IzG978BaU@@=IzFe,aU*Y&^^^bvJb,b:bFad!a,c2Ta>aL.bo6!a#CbTa'T#Re{2Wlh2@G{yg6t~Ro_NvdRfticuRQRllJv3&!x&c|zs@Jw3!%RflwpfkRlpKuL;%(!Re<@G|C2GzdhIvuBwgjAg-u0RjAKQB%!(GzZ@G|5NuuRl7d='T+Y#Vy[g<v~Rm!==G|>JvA!)@wma=]m1ifuaw&RmnLs@vT'!|/+[y,g:v>ReTJw1!#qX=x!eC{bLu+wT&)ZtZauq_~Graci&U#F|89:r_Lupvq!.)&2RlG8RfaC=x!eF{_h?rpWlmd&'!#X|&]k::xJey#`'T|+<E|&2@H|%dE#(^,g;u.RiEg6vjRiC9xCkA{O|zY#g=ucRmXKs0@!&*@G|m@awRknJuh!,3d(}gY}eJvj!%Rm):Jw3!%Rm+Rm-Ls0w(&!a(a#@b[|6cZ#X'7RkxWgAOu4ARn'dH'U#Y*Vz-Wm'CARm}d]*#a%^a*T'aK!a<9bV{PC=p*Jw4!&SgxcbB5r]idw(wBRmF7xFkt#&`(Rm/Rm8E|!JuY_9:Rl5=wrgr2:bbxd@xXfB(a*#T+!.X0X1Ta/a'T&RlDRfL>RlyARl9b[z[>RfZ:RlL:RfRwlg/ARl;9;RlxKv,A/!%7s69<74=BA5ba{-8Bde#`a<XaKYa1,a'P~=wxfB2bZ}}?C972@@=I}r8@55B9;5bb}G978B2@@=aybb}3j3vLv;<Jw3&!>Rfk=ayb^}4~Ad1#`*@@=aybb{w2@>==<bbz]dx+UY#^UaF!a9!bB'Ya1.!ajXa#%olRhD[y=3Dt#Ov5BrHKuMB%!(Rf^Wep~HrJwkiQjKr|~FRg)Ku+D#'!t5~GrF~?rDdV)UY,Z/_7RkuG{<~BrBg,rlsO:235B@bX}|d?a1!#`(6Vyn5@d##Y+jTv|vV~EfIj]uNpn~FRfH7Lq2vb1!a9-978BaU@@=Iz9978BbU}#~AJq0!(@@=Iz8978BaU@@=Iz7~AJQ|}!978BbU}!JvkaK!AdUa21-U#`a+(g/vsRn~Ou!5RPj:rmu9WhOjXuvvNr}:RhAj^v(pyw8unRn[kPr}p|u7vwv]RiSBd;pppzq@qHQa?(b.!a.a`@.|xa(hFv;Wiyj5uuv-7Riw~Cw`fg2WlU978BbU|wOuNBJqG!(P~EfD~CRlQcZ#X,k)u3vWs@u2]ksg;wEx'f@q1_2Wg.j]uNpn~FRfqJv]!15x'h{qG!(@@=IzK~CRl^j6v(us5x4i,#T(2WmY?C2F{1>Kq<aj1!*jTqIsBv=Wld~Cw`fj2Wl[j`v0u*~>RlT=c>Z,k#u3vWs@u2]kq<c1Z+jTqIsBv=Wle~Cw`fn2Wl]dn1#c(a(b^a2!b/bAT(bj!aDa7bu,a_a{c0!2T0g:v>ReD2@G{42@G{5~DpM~<5rc=Bx6i>{RT#RnI@zCx]y]z:2Jv[!zr5Awyk]9]k]dD(Y+X#6Vz.g=wKtgwhaCwgmTWj2Lu,w%_+/[y-B;b^xeg3u3Rj-2@bX{*KrJ<!+'@Wg(g?QRlC@Jv`!%b[zIwsfII}8JQ_@w|kW|=Jv(%!AqcOuNBJvEzh!bYzjLs@wP#(0!oy@>RkdJwMZtc3Dtd@BcG#T'9bWxg2@2Fznd*#Y+;2x'c}w<zizixNgwa#Z'U+!/!a'!a+w~g~z6wcn{Rn}wcnzRn|5Rh%=]nJg5vuRmvNvdRlvcprJu}w*az*a#!%.a.'Bot9qT]kj@Wg'ay2Gzv@Jv`!%b[zEwsfHI}1;ck#Ux`<Cbbx_Lu+w!a&0*!wko*wwo,So,}6Juqxf!E}PigQuyRm`d3(`#8>Rn%:A5B;bZ~%KvhCa!a2!x>k7#Uxb@b{#xaRk7Jw0!)>wwhlShl}6>wwhmShm}6CJvB!.x'hhvj{!!5Bwkhhbaz}x'hivjz~!5Bwkhibaz|xEhTrNu,v-vpD!a%&/)a3a.,%Ro2t[CE{)@3re9b]{%wjo09:rgc:Z&Ro6=<riifuaw&RmoKrNA!%(Ro4>Ro89;Ri`dSaL'UYzxZb)7Rka3xRhT&!,!#^1U}vbaz{>>@=be}yC@:D5bazzKu+A&!}{?ba}y>>@=be}wxBh[t`u~vJvr!%a!a()a,a0a4RoC=]o;Ju(!%RoGRhdwjh`=]oAg>w#Ro?g5vuRo=NvdRl|Ku]C.!&;RoEJvB!%RoORoMBx'h[v+_?w~h`}~5?w~hd~!xKh]oiptu-utv.vp!#%&a30a@a'a+(a/aOp(o~p!RoDJu(!%RoHRhewjha=]oBNvdRl}g>w#Ro@g5vuRo>c[#X']o<CauRoRAd-#Y':RkpauRoQKu]C.!&;RoFJvB!%RoNRoPBx'h]v+_?w~ha}t5?w~he}ue!/UbhYacXaW^Tc&a;b:a-c/#b&aja1(!cL+!bKbt!bmcRc9aIc?8[yW3Dtt94Rg`Jv}!&SiRMzBhEebShEMNuPRe>x7gL#TzuwjirRipc<Z&>on;>z=h-MSh.Mwqczx'a7vj&!>Re4@=ResJt__NuPRi*NuPRi)j]uNr|~FRfzKrJ>_+@Wfy@Wf]2WocKrJ<!+'@Wg%g/QRl@@Jv`!&awRl<wsfFIzgLu(w*!.*&ShBMwvhIRhI9;RhNx1hK'!#Sn]Mx1hK~0!#:2<H~7cNu+w7D*'1ZtW>Rn1~?rOc:Z&Rn2=<rQ<7wjh&=BSnLMc]#X(6Vz)w[b=a!U#9wzgMc3#&(RgMRitRis<x,gKt`ax!&+SioM=BSilMc3#&(RgKRinRimKurB,!&SiQMzBhDebShDM6BJQ!(P~Efx978B2@@=I}WLrJw!!,a*&@G}O@9wkibRid@@x'fKwC!&SlDMSfLMjUv~Q~EfKKv3@a+!(hFv-]mpx/hYZ(C5RiWz<o/MwkhY?So/M@x,gbvfB*&!SgEM:SoeeehFu3:Rgbda(,^TZa)X/7Sg[eb:2RgI~BrMC@wgkc:wwkcRerx3h(uUvK!&*,SnOM4Sh*MArRg;wHRh(x=h;rJvPwI!a4',a'0@Wg&=BSh/Mg>w=Rh=g3w*wwgGRgGcW(X#;Sg}M2Gzk@Jv`!&awRl=wsfGIz`dKZ*T'Y-:RhR7RhQg5u-p`j6v(us5d,#Y+~Awkia?RicOuNBwkibba}Ld6p~tyu_vbAa'a+!a/'a3aEa8a!>Sh,ebJv{!&Sh@ebSaReb9;SgwebNuPRi(NvdRl)NuPRi'hHu^<Rm^Jvv_@Wl(g;u1Si/ebKu'B&!*Sh?eb@Wl'z@aPeb95Si.ebcpputyvjB)!,&a+0a%ShAMWeK@G}C@WfJ9;RhMwvhH9w{ia}ix,hJvRA1(!zAn[MRhHx1hJ~*!#hFv(BSn[MBJQ!(@@=I~'978B2@@=I}2db.Ua<'X}+T#a0XaG2G}E;wkg|wuh!Rh!x,hZu,@)!&So0MVy)C5RiXACJvB!&5RiY5RiZg8w)cG}*T#2@bU}=KsA>(!a.3wkhZba~(x,h^u(A!&(SoCMRhb5Bz=h[eb?w~hb~6x,h_u(A!&(SoDMRhc5Bz=h]eb?w~hc~6e)aA1T#T,^^^c-bMb&blcPaP(a/!0!bA=b5c@a(!bfbrc#2afwmhARnjwchORnp2Wlf3DtsNvdRl-2@wpa<]m0bx(#:awRk2@Jw3!%RfhwpfgRlnKQB%!(G{V@G|'NuuRl6d='T+Y#VyUg<v~Rl~==G|<Jv+'!aYShC}6@B<5?ba~8@Jw3'!g2QRljhLrpWlOd+#Y'g.w'rIg>w*wgj@g-u0Rj@Lu+wT&)ZtUauq]~GrGci&U#F|39:rELrNvj!.%*RhCwunfw~nf~:9;Ri]>wtnhg;wHRnhx3hDs@v~!/+'@Wfr@9RkSNu&Rlo=@<5GzoKs0@_+@Wl+@awRkmJuh!-3d(}pY#qWJvj!%Rm(:Jw3!%Rm,Rm*de&!1U-U#`)Re;@G|.@9Ri82@wjfvRlq=@<5GzpLvOvr!).&2RlF8Rf`C=x!eE{.Jw3_g2QRlkhLrpWlPde(!#U{s,UXa*Ta'[y'g:v>ReS;x0PZ&RnlRnn~HrKJw1}f!=x!eB|2w]aP(#Xa&a*Ta.Ua2a7=]iOd'#Y&Ro&WnWg;u.RiDg6vjRiBNvdRlzhNvj]nYJuW_2Wm3x)kFze{9d])!a.!,Y01!#&aC!a3RndC=ox~BrC@2b^{pg,rlse7x'ksuq!%Rm.E{xidw(wBRmGx9o+)X#wwo-So-}69:Rl4@xSf@a#XZ'X)X,Ta(/ARl8b[xc>RfY:RlI:RfQwlg.ARl:9;Rlwdn'#^XafaQa1X1TaHTa)@b[{zcZ#X'7RkwWg@Ou4ARn&x)kG#{,g7u/RkGdH'U#Y*Vz'Wm&CARm|bx#(A]gUbUzJj9Q~=d,#Y(56H}l978H{U7d,0#U*2>ABb_xZ978BbU{e~AJQ{g!978BbU{hxMh?ad{oUYZ.x1h?{l!#:2<H{mx3n[t{vl!,&a%3Ro(z=iS}6ARnr=Bwsn^wvn`Rnbd`*T}B0!#^X'BG{c9b]{a>>@=be}F?JvS!&BG{d7BG}(Bde#`a1X,Ya@!a'P~=wxf@2bZ}I56B2@@=aybb}08@55B9;5bb}<j3vLv;<Jw3&!>Rfg=ayb^}&OuNBKuLA!)a!P~=x#fD{f2@>==<bbzl?C972@@=Ix^d6rSu,v7w*C(0a)a6#B+a%!sQ[y?3Dt%3[xn~<5rLOu!5p@Ku+D#'!t7~GrP~?rNKvlaya7'!h+v-5qMg=t|cd,U#5AAaa5Abb{S@52B5@a[@52B5Gx[iXueu;d<#`a(!/549C;ag>23ExY5@Dah89b^~689Jv)!~2b[~1Lv'w(%*!a#bX|aPrmawRe]keu7uhv-q6rxu,q`xTo]/a5aU!bNaDXbi!b-!ao!b<bwA!#5@B932:aV2G|:d-)Y#hJrL>RhG<7@C5<H|_=Cau:5aj5@B932:bJ|ng>vIbs)#?C2F|9jPv0w.vISh-MKvUaz(.!9ABbb|[5;5<H|Eg>unwfh;9:4E|YjQsBt|vjx'hYq3!(?C2F|J:2<BaY?C2F|GOu!5x,g|p{ah!-(?C2F|c9:4E|OjXuvvNr}:Rh&i[w*t|cd+U#jJvsu)vsSn~Mkfrmu9p}u7vwv]So!McW#Xa!ax5@A5aY:5;5<H|>kJv~vYrquJu3x4ib#T)2@SmZM?C2F|Bj:rmu9@xPhI(a*a#U#`a3-5Abb|L~@:RhK9:4E|0@52B5G|#C::aY?C2F|-:2<BaY?C2F|.5Jvk!a)javYrquJu3x4ia#T)2@SmYM?C2F|HAxPhH(!a#U#`a*-5Abb|4~@:RhJ9:4E|R@52B5G|F:2<BaY?C2F|Sc^#Xa2j=Qq5CJvB!-g<v{z;hhM?C2F|Zi[vrv{z;hiM?C2F|XKsA>!a)-g<v{z;h[eb?C2F|]i[vrv{z;h]eb?C2F|^iZu.vix,hZq3ah!.(?C2F|QOu!5ShXM:2<BaY?C2F|P", 13494, 2713, 49, 25, 61), _e;
(function(e) {
  e[e.VALUE_LENGTH = 49152] = "VALUE_LENGTH", e[e.FLAG13 = 8192] = "FLAG13", e[e.BRANCH_LENGTH = 8064] = "BRANCH_LENGTH", e[e.JUMP_TABLE = 127] = "JUMP_TABLE", e[e.VALUE_MASK = 8191] = "VALUE_MASK";
})(_e || (_e = {}));
function ft(e) {
  "@babel/helpers - typeof";
  return ft = typeof Symbol == "function" && typeof Symbol.iterator == "symbol" ? function(t) {
    return typeof t;
  } : function(t) {
    return t && typeof Symbol == "function" && t.constructor === Symbol && t !== Symbol.prototype ? "symbol" : typeof t;
  }, ft(e);
}
function Zs(e, t) {
  if (ft(e) != "object" || !e) return e;
  var n = e[Symbol.toPrimitive];
  if (n !== void 0) {
    var a = n.call(e, t);
    if (ft(a) != "object") return a;
    throw TypeError("@@toPrimitive must return a primitive value.");
  }
  return (t === "string" ? String : Number)(e);
}
function Gs(e) {
  var t = Zs(e, "string");
  return ft(t) == "symbol" ? t : t + "";
}
function j(e, t, n) {
  return (t = Gs(t)) in e ? Object.defineProperty(e, t, {
    value: n,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = n, e;
}
var Ae;
(function(e) {
  e[e.AMP = 38] = "AMP", e[e.NUM = 35] = "NUM", e[e.SEMI = 59] = "SEMI", e[e.EQUALS = 61] = "EQUALS", e[e.ZERO = 48] = "ZERO", e[e.NINE = 57] = "NINE", e[e.LOWER_A = 97] = "LOWER_A", e[e.LOWER_X = 120] = "LOWER_X";
})(Ae || (Ae = {}));
var Ft = 32, cr = 21, Xs = 2097151, gn = 2047, ur = 0;
function Ys(e) {
  let t = e >>> cr;
  return t === gn ? ur : t;
}
function Vs(e) {
  return e - Ae.ZERO >>> 0 <= 9;
}
function Qs(e) {
  return (e | Ft) - Ae.LOWER_A >>> 0 <= 5;
}
function eo(e) {
  return (e | Ft) - Ae.LOWER_A >>> 0 <= 25;
}
var Xn;
(function(e) {
  e[e.EntityStart = 0] = "EntityStart", e[e.NumericStart = 1] = "NumericStart", e[e.NumericDecimal = 2] = "NumericDecimal", e[e.NumericHex = 3] = "NumericHex", e[e.NamedEntity = 4] = "NamedEntity";
})(Xn || (Xn = {}));
var Yn;
(function(e) {
  e[e.Legacy = 0] = "Legacy", e[e.Strict = 1] = "Strict", e[e.Attribute = 2] = "Attribute";
})(Yn || (Yn = {}));
function to(e, t, n, a) {
  let r = (t & _e.BRANCH_LENGTH) >> 7, i = t & _e.JUMP_TABLE;
  if (i) {
    if (r === 0) return a === i ? n : -1;
    let c = a - i;
    if (c >>> 0 >= r) return -1;
    let u = e[n + c];
    return u === 0 ? -1 : n + r + u - 1 & 65535;
  }
  if (r === 0) return -1;
  let o = r + 1 >> 1, s = n + o + r;
  for (let c = 0; c < r; c++) {
    let u = e[n + (c >> 1)] >> ((c & 1) << 3) & 255;
    if (u === a) return s + e[n + o + c] & 65535;
    if (u > a) return -1;
  }
  return -1;
}
function Vn(e, t, n) {
  return n === 1 ? String.fromCharCode(e[t] & _e.VALUE_MASK) : n === 2 ? String.fromCharCode(e[t + 1]) : String.fromCharCode(e[t + 1], e[t + 2]);
}
function no(e, t, n) {
  let a = t + 1, r = 0, i = a;
  if (a < n && (e.charCodeAt(a) | Ft) === Ae.LOWER_X) for (a += 1, i = a; a < n; ) {
    let s = e.charCodeAt(a);
    if (Vs(s)) r = r * 16 + (s - Ae.ZERO);
    else if (Qs(s)) r = r * 16 + ((s | Ft) - Ae.LOWER_A + 10);
    else break;
    a += 1;
  }
  else for (; a < n; ) {
    let s = e.charCodeAt(a) - Ae.ZERO;
    if (s >>> 0 > 9) break;
    r = r * 10 + s, a += 1;
  }
  if (a === i) return 0;
  a < n && e.charCodeAt(a) === Ae.SEMI && (a += 1), r > 1114111 && (r = 1114112);
  let o = a - t;
  return o >= gn && (ur = o, o = gn), o << cr | r;
}
function ao(e, t, n) {
  let a = Ks, r = e.indexOf("&");
  if (r < 0) return e;
  let i = e.length, o = 0, s = "", c = a[0], u = c & _e.JUMP_TABLE, p = (c & _e.BRANCH_LENGTH) >> 7;
  do {
    let d = r + 1, g = e.charCodeAt(d), m, h;
    if (g === Ae.NUM) {
      let z = no(e, d, i);
      m = Ys(z), m > 0 && e.charCodeAt(d + m - 1) !== Ae.SEMI && (m = 0), h = m === 0 ? "" : Ws(z & Xs);
    } else if (eo(g)) {
      m = 0, h = "";
      let z = g - u, v;
      if (z >>> 0 < p) {
        let R = a[1 + z];
        v = R === 0 ? -1 : p + R & 65535;
      } else v = -1;
      let x = 0, _ = 0, w = v < 0 ? 0 : a[v], q = d + 1;
      e: for (; q < i; ) {
        for (; !(w & (_e.VALUE_LENGTH | _e.FLAG13)) && w & _e.JUMP_TABLE; ) {
          let C = w & _e.JUMP_TABLE, D = (w & _e.BRANCH_LENGTH) >> 7;
          if (D === 0) {
            if (e.charCodeAt(q) !== C) break e;
            v += 1;
          } else {
            let U = e.charCodeAt(q) - C;
            if (U >>> 0 >= D) break e;
            let B = a[v + 1 + U];
            if (B === 0) break e;
            v = v + D + B & 65535;
          }
          if (w = a[v], q += 1, q >= i) break e;
        }
        if ((w & (_e.VALUE_LENGTH | _e.FLAG13)) === _e.FLAG13) {
          let C = (w & _e.BRANCH_LENGTH) >> 7;
          if (e.charCodeAt(q) !== (w & _e.JUMP_TABLE)) break;
          q += 1;
          let D = C - 1, U = v + 1, B = 0;
          for (; B + 1 < D; B += 2) {
            let V = a[U];
            if (e.charCodeAt(q) !== (V & 255) || (q += 1, e.charCodeAt(q) !== (V >> 8 & 255))) break e;
            q += 1, U += 1;
          }
          if (B < D) {
            if (e.charCodeAt(q) !== (a[U] & 255)) break;
            q += 1;
          }
          v += 1 + (C >> 1), w = a[v];
          continue;
        }
        let R = w >>> 14, k = e.charCodeAt(q);
        if (R !== 0) {
          if (k === Ae.SEMI) {
            m = q - d + 1, h = R === 1 ? String.fromCharCode(w & _e.VALUE_MASK) : Vn(a, v, R);
            break;
          }
          if (R === 1) break;
        }
        let N = to(a, w, v + (R || 1), k);
        if (N < 0) break;
        v = N, w = a[v], q += 1;
      }
      h === "" && m > 0 && (h = Vn(a, x, _));
    } else m = 0, h = "";
    m === 0 || n ? r = d : (o < r && (s += e.slice(o, r)), s += h, r = o = d + m), e.charCodeAt(r) !== Ae.AMP && (r = e.indexOf("&", r));
  } while (r >= 0);
  return s + e.slice(o);
}
function dr(e) {
  return ao(e, !0, !1);
}
var ro = /* @__PURE__ */ $t({
  arrayReplaceAt: () => io,
  asciiTrim: () => Pt,
  callable: () => hr,
  escapeHtml: () => tt,
  escapeRE: () => mo,
  fromCodePoint: () => gt,
  isMdAsciiPunct: () => vt,
  isPunctChar: () => fr,
  isPunctCharCode: () => bt,
  isSpace: () => ze,
  isValidEntityCode: () => Nn,
  isWhiteSpace: () => mt,
  lib: () => bo,
  normalizeReference: () => jt,
  unescapeAll: () => ut,
  unescapeMd: () => co
});
function hr(e) {
  let t = function(...n) {
    return Reflect.construct(e, n, new.target && new.target !== t ? new.target : e);
  };
  return Object.defineProperty(t, "name", { value: e.name }), Object.setPrototypeOf(t, e), t.prototype = e.prototype, t;
}
function io(e, t, n) {
  return [].concat(e.slice(0, t), n, e.slice(t + 1));
}
function Nn(e) {
  return !(e >= 55296 && e <= 57343 || e >= 64976 && e <= 65007 || (e & 65535) == 65535 || (e & 65535) == 65534 || e >= 0 && e <= 8 || e === 11 || e >= 14 && e <= 31 || e >= 127 && e <= 159 || e > 1114111);
}
function gt(e) {
  if (e > 65535) {
    e -= 65536;
    let t = 55296 + (e >> 10), n = 56320 + (e & 1023);
    return String.fromCharCode(t, n);
  }
  return String.fromCharCode(e);
}
var pr = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g, so = RegExp(`${pr.source}|&([a-z#][a-z0-9]{1,31});`, "gi"), oo = /^#((?:x[a-f0-9]{1,8}|[0-9]{1,8}))$/i;
function lo(e, t) {
  if (t.charCodeAt(0) === 35 && oo.test(t)) {
    let a = t[1].toLowerCase() === "x" ? parseInt(t.slice(2), 16) : parseInt(t.slice(1), 10);
    return Nn(a) ? gt(a) : e;
  }
  let n = dr(e);
  return n === e ? e : n;
}
function co(e) {
  return e.indexOf("\\") < 0 ? e : e.replace(pr, "$1");
}
function ut(e) {
  return e.indexOf("\\") < 0 && e.indexOf("&") < 0 ? e : e.replace(so, function(t, n, a) {
    return n || lo(t, a);
  });
}
var uo = /[&<>"]/, ho = /[&<>"]/g, po = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;"
};
function fo(e) {
  return po[e];
}
function tt(e) {
  return uo.test(e) ? e.replace(ho, fo) : e;
}
var go = /[.?*+^$[\]\\(){}|-]/g;
function mo(e) {
  return e.replace(go, "\\$&");
}
function ze(e) {
  switch (e) {
    case 9:
    case 32:
      return !0;
  }
  return !1;
}
function mt(e) {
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
function fr(e) {
  return Rn.test(e) || or.test(e);
}
function bt(e) {
  return fr(gt(e));
}
function vt(e) {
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
function jt(e) {
  return e = e.trim().replace(/\s+/g, " "), e.toLowerCase().toUpperCase();
}
function Qn(e) {
  return e === 32 || e === 9 || e === 10 || e === 13;
}
function Pt(e) {
  let t = 0;
  for (; t < e.length && Qn(e.charCodeAt(t)); t++) ;
  let n = e.length - 1;
  for (; n >= t && Qn(e.charCodeAt(n)); n--) ;
  return e.slice(t, n + 1);
}
var bo = {
  mdurl: Ls,
  ucmicro: $s
};
function vo(e, t, n) {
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
  let u = -1;
  return r && (u = e.pos), e.pos = c, u;
}
function zo(e, t, n) {
  let a, r = t, i = {
    ok: !1,
    pos: 0,
    str: ""
  };
  if (e.charCodeAt(r) === 60) {
    for (r++; r < n; ) {
      if (a = e.charCodeAt(r), a === 10 || a === 60) return i;
      if (a === 62) return i.pos = r + 1, i.str = ut(e.slice(t + 1, r)), i.ok = !0, i;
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
  return t === r || o !== 0 || (i.str = ut(e.slice(t, r)), i.pos = r, i.ok = !0), i;
}
function ko(e, t, n, a) {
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
    if (r = e.charCodeAt(i), r === o.marker) return o.pos = i + 1, o.str += ut(e.slice(t, i)), o.ok = !0, o;
    if (r === 40 && o.marker === 41) return o;
    r === 92 && i + 1 < n && i++, i++;
  }
  return o.can_continue = !0, o.str += ut(e.slice(t, i)), o;
}
var xo = /* @__PURE__ */ $t({
  parseLinkDestination: () => zo,
  parseLinkLabel: () => vo,
  parseLinkTitle: () => ko
}), nt = class {
  constructor(e, t, n) {
    j(this, "map", null), j(this, "level", 0), j(this, "children", null), j(this, "content", ""), j(this, "markup", ""), j(this, "info", ""), j(this, "block", !1), j(this, "hidden", !1), this.type = e, this.tag = t, this.attrs = null, this.nesting = n, this.meta = null;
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
}, zt = class {
  constructor() {
    j(this, "__rules__", []), j(this, "__cache__", null);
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
}, Oe = {};
Oe.code_inline = function(e, t, n, a, r) {
  let i = e[t];
  return `<code${r.renderAttrs(i)}>${tt(i.content)}</code>`;
}, Oe.code_block = function(e, t, n, a, r) {
  let i = e[t];
  return `<pre${r.renderAttrs(i)}><code>${tt(e[t].content)}</code></pre>
`;
}, Oe.fence = function(e, t, n, a, r) {
  let i = e[t], o = i.info ? ut(i.info).trim() : "", s = "", c = "";
  if (o) {
    let p = o.split(/(\s+)/g);
    s = p[0], c = p.slice(2).join("");
  }
  let u;
  if (u = n.highlight && n.highlight(i.content, s, c) || tt(i.content), u.indexOf("<pre") === 0) return u + `
`;
  if (o) {
    let p = i.attrIndex("class"), d = i.attrs ? i.attrs.slice() : [];
    p < 0 ? d.push(["class", `${n.langPrefix}${s}`]) : (d[p] = [d[p][0], d[p][1]], d[p][1] += ` ${n.langPrefix}${s}`);
    let g = { attrs: d };
    return `<pre><code${r.renderAttrs(g)}>${u}</code></pre>
`;
  }
  return `<pre><code${r.renderAttrs(i)}>${u}</code></pre>
`;
}, Oe.image = function(e, t, n, a, r) {
  let i = e[t];
  return i.attrs[i.attrIndex("alt")][1] = r.renderInlineAsText(i.children, n, a), r.renderToken(e, t, n);
}, Oe.hardbreak = function(e, t, n) {
  return n.xhtmlOut ? `<br />
` : `<br>
`;
}, Oe.softbreak = function(e, t, n) {
  return n.breaks ? n.xhtmlOut ? `<br />
` : `<br>
` : `
`;
}, Oe.text = function(e, t) {
  return tt(e[t].content);
}, Oe.html_block = function(e, t) {
  return e[t].content;
}, Oe.html_inline = function(e, t) {
  return e[t].content;
};
var gr = class {
  constructor() {
    j(this, "rules", Object.assign({}, Oe));
  }
  renderAttrs(e) {
    let t, n, a;
    if (!e.attrs) return "";
    for (a = "", t = 0, n = e.attrs.length; t < n; t++) a += ` ${tt(e.attrs[t][0])}="${tt(String(e.attrs[t][1]))}"`;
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
}, mr = class {
  constructor(e, t, n) {
    j(this, "tokens", []), j(this, "inlineMode", !1), j(this, "Token", nt), this.src = e, this.env = n, this.md = t;
  }
}, wo = /\r\n?/g, qo = /\0/g;
function yo(e) {
  let t;
  t = e.src.replace(wo, `
`), t = t.replace(qo, "�"), e.src = t;
}
function _o(e) {
  let t;
  e.inlineMode ? (t = new e.Token("inline", "", 0), t.content = e.src, t.map = [0, 1], t.children = [], e.tokens.push(t)) : e.md.block.parse(e.src, e.md, e.env, e.tokens);
}
function Co(e) {
  let t = e.tokens, n = 0;
  for (let a = 0; a < t.length; a++) t[a].type !== "reference_definition" && (a !== n && (t[n] = t[a]), n++);
  t.length !== n && (t.length = n);
}
function Eo(e) {
  let t = e.tokens;
  for (let n = 0, a = t.length; n < a; n++) {
    let r = t[n];
    r.type === "inline" && e.md.inline.parse(r.content, e.md, e.env, r.children);
  }
}
function Ro(e) {
  return /^<a[>\s]/i.test(e);
}
function No(e) {
  return /^<\/a\s*>/i.test(e);
}
function Ao(e) {
  let t = e.tokens;
  if (e.md.options.linkify) for (let n = 0, a = t.length; n < a; n++) {
    if (t[n].type !== "inline" || !e.md.linkify.test(t[n].content)) continue;
    let r = t[n].children, i = [], o = 0;
    for (let s = r.length - 1; s >= 0; s--) {
      let c = r[s];
      if (c.type === "link_close") for (s--; r[s].level !== c.level && r[s].type !== "link_open"; ) s--;
      else if (c.type === "html_inline" && (Ro(c.content) && o > 0 && o--, No(c.content) && o++), !(o > 0) && c.type === "text" && e.md.linkify.test(c.content)) {
        let u = c.content, p = e.md.linkify.match(u), d = [], g = c.level, m = 0;
        p.length > 0 && p[0].index === 0 && s > 0 && r[s - 1].type === "text_special" && (p = p.slice(1));
        for (let h = 0; h < p.length; h++) {
          let z = p[h].url, v = e.md.normalizeLink(z);
          if (!e.md.validateLink(v)) continue;
          let x = p[h].text;
          x = p[h].schema ? p[h].schema === "mailto:" && !/^mailto:/i.test(x) ? e.md.normalizeLinkText(`mailto:${x}`).replace(/^mailto:/, "") : e.md.normalizeLinkText(x) : e.md.normalizeLinkText(`http://${x}`).replace(/^http:\/\//, "");
          let _ = p[h].index;
          if (_ > m) {
            let k = new e.Token("text", "", 0);
            k.content = u.slice(m, _), k.level = g, d.push(k);
          }
          let w = new e.Token("link_open", "a", 1);
          w.attrs = [["href", v]], w.level = g++, w.markup = "linkify", w.info = "auto", d.push(w);
          let q = new e.Token("text", "", 0);
          q.content = x, q.level = g, d.push(q);
          let R = new e.Token("link_close", "a", -1);
          R.level = --g, R.markup = "linkify", R.info = "auto", d.push(R), m = p[h].lastIndex;
        }
        if (m < u.length) {
          let h = new e.Token("text", "", 0);
          h.content = u.slice(m), h.level = g, d.push(h);
        }
        i.push({
          index: s,
          nodes: d
        });
      }
    }
    if (i.length > 0) {
      let s = r.length;
      for (let d of i) s += d.nodes.length - 1;
      let c = Array(s), u = 0, p = 0;
      i.reverse();
      for (let d = 0; d < r.length; d++) {
        let g = i[u];
        if ((g == null ? void 0 : g.index) === d) {
          for (let m of g.nodes) c[p++] = m;
          u++;
        } else c[p++] = r[d];
      }
      t[n].children = c;
    }
  }
}
var br = /\+-|\.\.|\?\?\?\?|!!!!|,,|--/, Do = /\((c|tm|r)\)/i, So = /\((c|tm|r)\)/gi, To = {
  c: "©",
  r: "®",
  tm: "™"
};
function Fo(e, t) {
  return To[t.toLowerCase()];
}
function Mo(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && (a.content = a.content.replace(So, Fo)), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function Oo(e) {
  let t = 0;
  for (let n = e.length - 1; n >= 0; n--) {
    let a = e[n];
    a.type === "text" && !t && br.test(a.content) && (a.content = a.content.replace(/\+-/g, "±").replace(/\.{2,}/g, "…").replace(/([?!])…/g, "$1..").replace(/([?!]){4,}/g, "$1$1$1").replace(/,{2,}/g, ",").replace(/(^|[^-])---(?=[^-]|$)/gm, "$1—").replace(/(^|\s)--(?=\s|$)/gm, "$1–").replace(/(^|[^-\s])--(?=[^-\s]|$)/gm, "$1–")), a.type === "link_open" && a.info === "auto" && t--, a.type === "link_close" && a.info === "auto" && t++;
  }
}
function Io(e) {
  let t;
  if (e.md.options.typographer) for (t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && (Do.test(e.tokens[t].content) && Mo(e.tokens[t].children), br.test(e.tokens[t].content) && Oo(e.tokens[t].children));
}
var Bo = /['"]/, ea = /['"]/g, ta = "’", Lo = 1e3;
function na(e, t, n) {
  for (; e.length > n; ) {
    let a = e.pop();
    a.isSingleQuote ? t.single = a.prevSameQuoteIdx : t.double = a.prevSameQuoteIdx;
  }
}
function yt(e, t, n, a) {
  e[t] || (e[t] = []), e[t].push({
    pos: n,
    ch: a
  });
}
function $o(e, t) {
  let n = "", a = 0;
  t.sort((r, i) => r.pos - i.pos);
  for (let r = 0; r < t.length; r++) {
    let i = t[r];
    n += e.slice(a, i.pos) + i.ch, a = i.pos + 1;
  }
  return n + e.slice(a);
}
function jo(e, t) {
  let n, a = [], r = {
    single: -1,
    double: -1
  }, i = {};
  for (let o = 0; o < e.length; o++) {
    let s = e[o], c = e[o].level;
    for (n = a.length - 1; n >= 0 && !(a[n].level <= c); n--) ;
    if (na(a, r, n + 1), s.type !== "text") continue;
    let u = s.content, p = 0, d = u.length;
    e: for (; p < d; ) {
      ea.lastIndex = p;
      let g = ea.exec(u);
      if (!g) break;
      let m = !0, h = !0;
      p = g.index + 1;
      let z = g[0] === "'", v = 32;
      if (g.index - 1 >= 0) v = u.charCodeAt(g.index - 1);
      else for (n = o - 1; n >= 0 && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n--) if (e[n].content) {
        v = e[n].content.charCodeAt(e[n].content.length - 1);
        break;
      }
      let x = 32;
      if (p < d) x = u.charCodeAt(p);
      else for (n = o + 1; n < e.length && e[n].type !== "softbreak" && e[n].type !== "hardbreak"; n++) if (e[n].content) {
        x = e[n].content.charCodeAt(0);
        break;
      }
      let _ = vt(v) || bt(v), w = vt(x) || bt(x), q = mt(v), R = mt(x);
      if (R ? m = !1 : w && (q || _ || (m = !1)), q ? h = !1 : _ && (R || w || (h = !1)), x === 34 && g[0] === '"' && v >= 48 && v <= 57 && (h = m = !1), m && h && (m = _, h = w), !m && !h) z && yt(i, o, g.index, ta);
      else {
        if (h && (n = z ? r.single : r.double, n >= 0 && a[n].level === c)) {
          let k = a[n], N, C;
          z ? (N = t.md.options.quotes[2], C = t.md.options.quotes[3]) : (N = t.md.options.quotes[0], C = t.md.options.quotes[1]), yt(i, o, g.index, C), yt(i, k.tokenIdx, k.contentPos, N), na(a, r, n);
          continue e;
        }
        if (m) {
          if (a.length >= Lo) return;
          a.push({
            tokenIdx: o,
            contentPos: g.index,
            isSingleQuote: z,
            level: c,
            prevSameQuoteIdx: z ? r.single : r.double
          }), z ? r.single = a.length - 1 : r.double = a.length - 1;
        } else h && z && yt(i, o, g.index, ta);
      }
    }
  }
  Object.keys(i).forEach(function(o) {
    let s = Number(o);
    e[s].content = $o(e[s].content, i[o]);
  });
}
function Po(e) {
  if (e.md.options.typographer) for (let t = e.tokens.length - 1; t >= 0; t--) e.tokens[t].type === "inline" && Bo.test(e.tokens[t].content) && jo(e.tokens[t].children, e);
}
function Uo(e) {
  let t, n, a = e.length;
  for (t = 0; t < a; t++) e[t].type === "text_special" && (e[t].type = "text");
  for (t = n = 0; t < a; t++) e[t].type === "text" && t + 1 < a && e[t + 1].type === "text" ? e[t + 1].content = e[t].content + e[t + 1].content : (t !== n && (e[n] = e[t]), n++);
  t !== n && (e.length = n);
}
function Jo(e) {
  let t, n, a = e.tokens, r = a.length;
  for (let i = 0; i < r; i++) {
    if (a[i].type !== "inline") continue;
    let o = a[i].children, s = o.length;
    for (t = 0; t < s; t++) o[t].type === "text_special" && (o[t].type = "text"), o[t].children && Uo(o[t].children);
    for (t = n = 0; t < s; t++) o[t].type === "text" && t + 1 < s && o[t + 1].type === "text" ? o[t + 1].content = o[t].content + o[t + 1].content : (t !== n && (o[n] = o[t]), n++);
    t !== n && (o.length = n);
  }
}
var Gt = [
  ["normalize", yo],
  ["block", _o],
  ["strip_references", Co],
  ["inline", Eo],
  ["linkify", Ao],
  ["replacements", Io],
  ["smartquotes", Po],
  ["text_join", Jo]
], vr = class {
  constructor() {
    j(this, "ruler", new zt()), j(this, "State", mr);
    for (let e = 0; e < Gt.length; e++) this.ruler.push(Gt[e][0], Gt[e][1]);
  }
  process(e) {
    let t = this.ruler.getRules("");
    for (let n = 0, a = t.length; n < a; n++) t[n](e);
  }
}, zr = class {
  constructor(e, t, n, a) {
    j(this, "bMarks", []), j(this, "eMarks", []), j(this, "tShift", []), j(this, "sCount", []), j(this, "bsCount", []), j(this, "blkIndent", 0), j(this, "line", 0), j(this, "lineMax", 0), j(this, "tight", !1), j(this, "listIndent", -1), j(this, "parentType", "root"), j(this, "level", 0), j(this, "Token", nt), this.src = e, this.md = t, this.env = n, this.tokens = a;
    let r = this.src;
    for (let i = 0, o = 0, s = 0, c = 0, u = r.length, p = !1; o < u; o++) {
      let d = r.charCodeAt(o);
      if (!p) {
        if (ze(d)) {
          s++, d === 9 ? c += 4 - c % 4 : c++;
          continue;
        }
        p = !0;
      }
      (d === 10 || o === u - 1) && (d !== 10 && o++, this.bMarks.push(i), this.eMarks.push(o), this.tShift.push(s), this.sCount.push(c), this.bsCount.push(0), p = !1, s = 0, c = 0, i = o + 1);
    }
    this.bMarks.push(r.length), this.eMarks.push(r.length), this.tShift.push(0), this.sCount.push(0), this.bsCount.push(0), this.lineMax = this.bMarks.length - 1;
  }
  push(e, t, n) {
    let a = new nt(e, t, n);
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
    for (let t = this.src.length; e < t && ze(this.src.charCodeAt(e)); e++) ;
    return e;
  }
  skipSpacesBack(e, t) {
    if (e <= t) return e;
    for (; e > t; ) if (!ze(this.src.charCodeAt(--e))) return e + 1;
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
      let s = 0, c = this.bMarks[o], u = c, p;
      for (p = o + 1 < t || a ? this.eMarks[o] + 1 : this.eMarks[o]; u < p && s < n; ) {
        let d = this.src.charCodeAt(u);
        if (ze(d)) d === 9 ? s += 4 - (s + this.bsCount[o]) % 4 : s++;
        else if (u - c < this.tShift[o]) s++;
        else break;
        u++;
      }
      s > n ? r[i] = Array(s - n + 1).join(" ") + this.src.slice(u, p) : r[i] = this.src.slice(u, p);
    }
    return r.join("");
  }
}, Wo = 65536;
function Xt(e, t) {
  let n = e.bMarks[t] + e.tShift[t], a = e.eMarks[t];
  return e.src.slice(n, a);
}
function aa(e) {
  let t = [], n = e.length, a = 0, r = e.charCodeAt(a), i = !1, o = 0, s = "";
  for (; a < n; ) r === 124 && (i ? (s += e.substring(o, a - 1), o = a) : (t.push(s + e.substring(o, a)), s = "", o = a + 1)), i = r === 92, a++, r = e.charCodeAt(a);
  return t.push(s + e.substring(o)), t;
}
function Ho(e, t, n, a) {
  if (t + 2 > n) return !1;
  let r = t + 1;
  if (e.sCount[r] < e.blkIndent || e.sCount[r] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[r] + e.tShift[r];
  if (i >= e.eMarks[r]) return !1;
  let o = e.src.charCodeAt(i++);
  if (o !== 124 && o !== 45 && o !== 58 || i >= e.eMarks[r]) return !1;
  let s = e.src.charCodeAt(i++);
  if (s !== 124 && s !== 45 && s !== 58 && !ze(s) || o === 45 && ze(s)) return !1;
  for (; i < e.eMarks[r]; ) {
    let q = e.src.charCodeAt(i);
    if (q !== 124 && q !== 45 && q !== 58 && !ze(q)) return !1;
    i++;
  }
  let c = Xt(e, t + 1), u = c.split("|"), p = [];
  for (let q = 0; q < u.length; q++) {
    let R = u[q].trim();
    if (!R) {
      if (q === 0 || q === u.length - 1) continue;
      return !1;
    }
    if (!/^:?-+:?$/.test(R)) return !1;
    R.charCodeAt(R.length - 1) === 58 ? p.push(R.charCodeAt(0) === 58 ? "center" : "right") : R.charCodeAt(0) === 58 ? p.push("left") : p.push("");
  }
  if (c = Xt(e, t).trim(), c.indexOf("|") === -1 || e.sCount[t] - e.blkIndent >= 4) return !1;
  u = aa(c), u.length && u[0] === "" && u.shift(), u.length && u[u.length - 1] === "" && u.pop();
  let d = u.length;
  if (d === 0 || d !== p.length) return !1;
  if (a) return !0;
  let g = e.parentType;
  e.parentType = "table";
  let m = e.md.block.ruler.getRules("blockquote"), h = e.push("table_open", "table", 1), z = [t, 0];
  h.map = z;
  let v = e.push("thead_open", "thead", 1);
  v.map = [t, t + 1];
  let x = e.push("tr_open", "tr", 1);
  x.map = [t, t + 1];
  for (let q = 0; q < u.length; q++) {
    let R = e.push("th_open", "th", 1);
    p[q] && (R.attrs = [["style", `text-align:${p[q]}`]]);
    let k = e.push("inline", "", 0);
    k.content = u[q].trim(), k.children = [], e.push("th_close", "th", -1);
  }
  e.push("tr_close", "tr", -1), e.push("thead_close", "thead", -1);
  let _, w = 0;
  for (r = t + 2; r < n && !(e.sCount[r] < e.blkIndent); r++) {
    let q = !1;
    for (let k = 0, N = m.length; k < N; k++) if (m[k](e, r, n, !0)) {
      q = !0;
      break;
    }
    if (q || (c = Xt(e, r).trim(), !c) || e.sCount[r] - e.blkIndent >= 4 || (u = aa(c), u.length && u[0] === "" && u.shift(), u.length && u[u.length - 1] === "" && u.pop(), w += d - u.length, w > Wo)) break;
    if (r === t + 2) {
      let k = e.push("tbody_open", "tbody", 1);
      k.map = _ = [t + 2, 0];
    }
    let R = e.push("tr_open", "tr", 1);
    R.map = [r, r + 1];
    for (let k = 0; k < d; k++) {
      let N = e.push("td_open", "td", 1);
      p[k] && (N.attrs = [["style", `text-align:${p[k]}`]]);
      let C = e.push("inline", "", 0);
      C.content = u[k] ? u[k].trim() : "", C.children = [], e.push("td_close", "td", -1);
    }
    e.push("tr_close", "tr", -1);
  }
  return _ && (e.push("tbody_close", "tbody", -1), _[1] = r), e.push("table_close", "table", -1), z[1] = r, e.parentType = g, e.line = r, !0;
}
function Ko(e, t, n) {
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
function Zo(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || r + 3 > i) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 126 && o !== 96) return !1;
  let s = r;
  r = e.skipChars(r, o);
  let c = r - s;
  if (c < 3) return !1;
  let u = e.src.slice(s, r), p = e.src.slice(r, i);
  if (o === 96 && p.indexOf(String.fromCharCode(o)) >= 0) return !1;
  if (a) return !0;
  let d = t, g = !1;
  for (; d++, !(d >= n || (r = s = e.bMarks[d] + e.tShift[d], i = e.eMarks[d], r < i && e.sCount[d] < e.blkIndent)); ) if (e.src.charCodeAt(r) === o && !(e.sCount[d] - e.blkIndent >= 4) && (r = e.skipChars(r, o), !(r - s < c) && (r = e.skipSpaces(r), !(r < i)))) {
    g = !0;
    break;
  }
  c = e.sCount[t], e.line = d + +!!g;
  let m = e.push("fence", "code", 0);
  return m.info = p, m.content = e.getLines(t + 1, d, c, !0), m.markup = u, m.map = [t, e.line], !0;
}
function Go(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t], o = e.lineMax;
  if (e.sCount[t] - e.blkIndent >= 4 || e.src.charCodeAt(r) !== 62) return !1;
  if (a) return !0;
  let s = [], c = [], u = [], p = [], d = e.md.block.ruler.getRules("blockquote"), g = e.parentType;
  e.parentType = "blockquote";
  let m = !1, h;
  for (h = t; h < n; h++) {
    let w = e.sCount[h] < e.blkIndent;
    if (r = e.bMarks[h] + e.tShift[h], i = e.eMarks[h], r >= i) break;
    if (e.src.charCodeAt(r++) === 62 && !w) {
      let R = e.sCount[h] + 1, k, N;
      e.src.charCodeAt(r) === 32 ? (r++, R++, N = !1, k = !0) : e.src.charCodeAt(r) === 9 ? (k = !0, (e.bsCount[h] + R) % 4 == 3 ? (r++, R++, N = !1) : N = !0) : k = !1;
      let C = R;
      for (s.push(e.bMarks[h]), e.bMarks[h] = r; r < i; ) {
        let D = e.src.charCodeAt(r);
        if (ze(D)) D === 9 ? C += 4 - (C + e.bsCount[h] + +!!N) % 4 : C++;
        else break;
        r++;
      }
      m = r >= i, c.push(e.bsCount[h]), e.bsCount[h] = e.sCount[h] + 1 + +!!k, u.push(e.sCount[h]), e.sCount[h] = C - R, p.push(e.tShift[h]), e.tShift[h] = r - e.bMarks[h];
      continue;
    }
    if (m) break;
    let q = !1;
    for (let R = 0, k = d.length; R < k; R++) if (d[R](e, h, n, !0)) {
      q = !0;
      break;
    }
    if (q) {
      e.lineMax = h, e.blkIndent !== 0 && (s.push(e.bMarks[h]), c.push(e.bsCount[h]), p.push(e.tShift[h]), u.push(e.sCount[h]), e.sCount[h] -= e.blkIndent);
      break;
    }
    s.push(e.bMarks[h]), c.push(e.bsCount[h]), p.push(e.tShift[h]), u.push(e.sCount[h]), e.sCount[h] = -1;
  }
  let z = e.blkIndent;
  e.blkIndent = 0;
  let v = e.push("blockquote_open", "blockquote", 1);
  v.markup = ">";
  let x = [t, 0];
  v.map = x, e.md.block.tokenize(e, t, h);
  let _ = e.push("blockquote_close", "blockquote", -1);
  _.markup = ">", e.lineMax = o, e.parentType = g, x[1] = e.line;
  for (let w = 0; w < p.length; w++) e.bMarks[w + t] = s[w], e.tShift[w + t] = p[w], e.sCount[w + t] = u[w], e.bsCount[w + t] = c[w];
  return e.blkIndent = z, !0;
}
function Xo(e, t, n, a) {
  let r = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let i = e.bMarks[t] + e.tShift[t], o = e.src.charCodeAt(i++);
  if (o !== 42 && o !== 45 && o !== 95) return !1;
  let s = 1;
  for (; i < r; ) {
    let u = e.src.charCodeAt(i++);
    if (u !== o && !ze(u)) return !1;
    u === o && s++;
  }
  if (s < 3) return !1;
  if (a) return !0;
  e.line = t + 1;
  let c = e.push("hr", "hr", 0);
  return c.map = [t, e.line], c.markup = Array(s + 1).join(String.fromCharCode(o)), !0;
}
function ra(e, t) {
  let n = e.eMarks[t], a = e.bMarks[t] + e.tShift[t], r = e.src.charCodeAt(a++);
  return r !== 42 && r !== 45 && r !== 43 || a < n && !ze(e.src.charCodeAt(a)) ? -1 : a;
}
function ia(e, t) {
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
  return r < a && (i = e.src.charCodeAt(r), !ze(i)) ? -1 : r;
}
function Yo(e, t) {
  let n = e.level + 2;
  for (let a = t + 2, r = e.tokens.length - 2; a < r; a++) e.tokens[a].level === n && e.tokens[a].type === "paragraph_open" && (e.tokens[a + 2].hidden = !0, e.tokens[a].hidden = !0, a += 2);
}
function Vo(e, t, n, a) {
  let r, i, o, s, c = t, u = !0;
  if (e.sCount[c] - e.blkIndent >= 4 || e.listIndent >= 0 && e.sCount[c] - e.listIndent >= 4 && e.sCount[c] < e.blkIndent) return !1;
  let p = !1;
  a && e.parentType === "paragraph" && e.sCount[c] >= e.blkIndent && (p = !0);
  let d, g, m;
  if ((m = ia(e, c)) >= 0) {
    if (d = !0, o = e.bMarks[c] + e.tShift[c], g = Number(e.src.slice(o, m - 1)), p && g !== 1) return !1;
  } else if ((m = ra(e, c)) >= 0) d = !1;
  else return !1;
  if (p && e.skipSpaces(m) >= e.eMarks[c]) return !1;
  if (a) return !0;
  let h = e.src.charCodeAt(m - 1), z = e.tokens.length;
  d ? (s = e.push("ordered_list_open", "ol", 1), g !== 1 && (s.attrs = [["start", g]])) : s = e.push("bullet_list_open", "ul", 1);
  let v = [c, 0];
  s.map = v, s.markup = String.fromCharCode(h);
  let x = !1, _ = e.md.block.ruler.getRules("list"), w = e.parentType;
  for (e.parentType = "list"; c < n; ) {
    i = m, r = e.eMarks[c];
    let q = e.sCount[c] + m - (e.bMarks[c] + e.tShift[c]), R = q;
    for (; i < r; ) {
      let J = e.src.charCodeAt(i);
      if (J === 9) R += 4 - (R + e.bsCount[c]) % 4;
      else if (J === 32) R++;
      else break;
      i++;
    }
    let k = i, N;
    N = k >= r ? 1 : R - q, N > 4 && (N = 1);
    let C = q + N;
    s = e.push("list_item_open", "li", 1), s.markup = String.fromCharCode(h);
    let D = [c, 0];
    s.map = D, d && (s.info = e.src.slice(o, m - 1));
    let U = e.tight, B = e.tShift[c], V = e.sCount[c], Z = e.listIndent;
    if (e.listIndent = e.blkIndent, e.blkIndent = C, e.tight = !0, e.tShift[c] = k - e.bMarks[c], e.sCount[c] = R, k >= r && e.isEmpty(c + 1) ? e.line = Math.min(e.line + 2, n) : e.md.block.tokenize(e, c, n), (!e.tight || x) && (u = !1), x = e.line - c > 1 && e.isEmpty(e.line - 1), e.blkIndent = e.listIndent, e.listIndent = Z, e.tShift[c] = B, e.sCount[c] = V, e.tight = U, s = e.push("list_item_close", "li", -1), s.markup = String.fromCharCode(h), c = e.line, D[1] = c, c >= n || e.sCount[c] < e.blkIndent || e.sCount[c] - e.blkIndent >= 4) break;
    let se = !1;
    for (let J = 0, E = _.length; J < E; J++) if (_[J](e, c, n, !0)) {
      se = !0;
      break;
    }
    if (se) break;
    if (d) {
      if (m = ia(e, c), m < 0) break;
      o = e.bMarks[c] + e.tShift[c];
    } else if (m = ra(e, c), m < 0) break;
    if (h !== e.src.charCodeAt(m - 1)) break;
  }
  return s = d ? e.push("ordered_list_close", "ol", -1) : e.push("bullet_list_close", "ul", -1), s.markup = String.fromCharCode(h), v[1] = c, e.line = c, e.parentType = w, u && Yo(e, z), !0;
}
var Yt = 999;
function Qo(e) {
  let t = e.length;
  for (let n = 0; n < e.length - 1; n++) {
    let a = e.charCodeAt(n);
    if (a < 55296 || a > 56319) continue;
    let r = e.charCodeAt(n + 1);
    r >= 56320 && r <= 57343 && (t--, n++);
  }
  return t;
}
function ht(e, t) {
  return Math.min(e.eMarks[t] + 1, e.src.length);
}
function _t(e, t) {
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
function el(e, t, n, a) {
  let r = e.src, i = e.bMarks[t] + e.tShift[t], o = t + 1;
  if (e.sCount[t] - e.blkIndent >= 4 || r.charCodeAt(i) !== 91) return !1;
  let s = ht(e, t), c = "", u = -1, p = ++i;
  for (; i < s; ) {
    if (c.length + i - p > Yt * 2) return !1;
    let k = r.charCodeAt(i);
    if (k === 91) return !1;
    if (k === 93) {
      u = i;
      break;
    }
    if (k === 92 && (k = r.charCodeAt(++i)), k === 10 && i < s) {
      let N = _t(e, o);
      if (N < 0) return !1;
      c += r.slice(p, s), i = p = N, s = ht(e, o++);
    } else i++;
  }
  if (u < 0 || r.charCodeAt(u + 1) !== 58 || (c += r.slice(p, u), c.length > Yt && Qo(c) > Yt)) return !1;
  for (i = u + 2; i < s; ) {
    let k = r.charCodeAt(i);
    if (k === 10) {
      let N = _t(e, o);
      if (N < 0) break;
      i = N, s = ht(e, o++);
    } else if (ze(k)) i++;
    else break;
  }
  let d = e.md.helpers.parseLinkDestination(r, i, s);
  if (!d.ok) return !1;
  let g = e.md.normalizeLink(d.str);
  if (!e.md.validateLink(g)) return !1;
  i = d.pos;
  let m = i, h = s, z = o;
  for (; i < s; ) {
    let k = r.charCodeAt(i);
    if (k === 10) {
      let N = _t(e, o);
      if (N < 0) break;
      i = N, s = ht(e, o++);
    } else if (ze(k)) i++;
    else break;
  }
  let v = i, x = e.md.helpers.parseLinkTitle(r, i, s);
  for (; x.can_continue; ) {
    let k = _t(e, o);
    if (k < 0) break;
    i = k, s = ht(e, o++), x = e.md.helpers.parseLinkTitle(r, i, s, x);
  }
  let _;
  for (v !== m && x.ok ? (_ = x.str, i = x.pos) : (_ = "", i = m, s = h, o = z); i < s && ze(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10 && _) for (_ = "", i = m, s = h, o = z; i < s && ze(r.charCodeAt(i)); ) i++;
  if (i < s && r.charCodeAt(i) !== 10) return !1;
  let w = jt(c);
  if (!w) return !1;
  if (a) return !0;
  e.env.references === void 0 && (e.env.references = {}), e.env.references[w] === void 0 && (e.env.references[w] = {
    title: _,
    href: g
  });
  let q = e.push("reference_definition", "", 0);
  q.map = [t, o], q.hidden = !0;
  let R = /* @__PURE__ */ Object.create(null);
  return R.label = w, q.meta = R, e.line = o, !0;
}
var tl = /* @__PURE__ */ "address.article.aside.base.basefont.blockquote.body.caption.center.col.colgroup.dd.details.dialog.dir.div.dl.dt.fieldset.figcaption.figure.footer.form.frame.frameset.h1.h2.h3.h4.h5.h6.head.header.hr.html.iframe.legend.li.link.main.menu.menuitem.nav.noframes.ol.optgroup.option.p.param.search.section.summary.table.tbody.td.tfoot.th.thead.title.tr.track.ul".split("."), nl = `<[A-Za-z][A-Za-z0-9\\-]*(?:\\s+[a-zA-Z_:][a-zA-Z0-9:._-]*(?:\\s*=\\s*(?:[^"'=<>\`\\x00-\\x20]+|'[^']*'|"[^"]*"))?)*\\s*\\/?>`, al = "<\\/[A-Za-z][A-Za-z0-9\\-]*\\s*>", kr = RegExp(`^(?:${nl}|${al})`), Qe = [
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
    RegExp(`^</?(${tl.join("|")})(?=(\\s|/?>|$))`, "i"),
    /^$/,
    !0
  ],
  [
    RegExp(`${kr.source}\\s*$`),
    /^$/,
    !1
  ]
];
function rl(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4 || !e.md.options.html || e.src.charCodeAt(r) !== 60) return !1;
  let o = e.src.slice(r, i), s = 0;
  for (; s < Qe.length && !Qe[s][0].test(o); s++) ;
  if (s === Qe.length) return !1;
  if (a) return Qe[s][2];
  let c = t + 1, u = Qe[s][1].test("");
  if (!Qe[s][1].test(o)) {
    for (; c < n && !(e.sCount[c] < e.blkIndent && (u || !e.isEmpty(c))); c++) if (r = e.bMarks[c] + e.tShift[c], i = e.eMarks[c], o = e.src.slice(r, i), Qe[s][1].test(o)) {
      o.length !== 0 && c++;
      break;
    }
  }
  e.line = c;
  let p = e.push("html_block", "", 0);
  return p.map = [t, c], p.content = e.getLines(t, c, e.blkIndent, !0), !0;
}
function il(e, t, n, a) {
  let r = e.bMarks[t] + e.tShift[t], i = e.eMarks[t];
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let o = e.src.charCodeAt(r);
  if (o !== 35 || r >= i) return !1;
  let s = 1;
  for (o = e.src.charCodeAt(++r); o === 35 && r < i && s <= 6; ) s++, o = e.src.charCodeAt(++r);
  if (s > 6 || r < i && !ze(o)) return !1;
  if (a) return !0;
  i = e.skipSpacesBack(i, r);
  let c = e.skipCharsBack(i, 35, r);
  c > r && ze(e.src.charCodeAt(c - 1)) && (i = c), e.line = t + 1;
  let u = e.push("heading_open", `h${s}`, 1);
  u.markup = "########".slice(0, s), u.map = [t, e.line];
  let p = e.push("inline", "", 0);
  p.content = Pt(e.src.slice(r, i)), p.map = [t, e.line], p.children = [];
  let d = e.push("heading_close", `h${s}`, -1);
  return d.markup = "########".slice(0, s), !0;
}
function sl(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph");
  if (e.sCount[t] - e.blkIndent >= 4) return !1;
  let r = e.parentType;
  e.parentType = "paragraph";
  let i = 0, o, s = t + 1;
  for (; s < n && !e.isEmpty(s); s++) {
    if (e.sCount[s] - e.blkIndent > 3) continue;
    if (e.sCount[s] >= e.blkIndent) {
      let m = e.bMarks[s] + e.tShift[s], h = e.eMarks[s];
      if (m < h && (o = e.src.charCodeAt(m), (o === 45 || o === 61) && (m = e.skipChars(m, o), m = e.skipSpaces(m), m >= h))) {
        i = o === 61 ? 1 : 2;
        break;
      }
    }
    if (e.sCount[s] < 0) continue;
    let g = !1;
    for (let m = 0, h = a.length; m < h; m++) if (a[m](e, s, n, !0)) {
      g = !0;
      break;
    }
    if (g) break;
  }
  if (!i) return e.parentType = r, !1;
  let c = Pt(e.getLines(t, s, e.blkIndent, !1));
  e.line = s + 1;
  let u = e.push("heading_open", `h${i}`, 1);
  u.markup = String.fromCharCode(o), u.map = [t, e.line];
  let p = e.push("inline", "", 0);
  p.content = c, p.map = [t, e.line - 1], p.children = [];
  let d = e.push("heading_close", `h${i}`, -1);
  return d.markup = String.fromCharCode(o), e.parentType = r, !0;
}
function ol(e, t, n) {
  let a = e.md.block.ruler.getRules("paragraph"), r = e.parentType, i = t + 1;
  for (e.parentType = "paragraph"; i < n && !e.isEmpty(i); i++) {
    if (e.sCount[i] - e.blkIndent > 3 || e.sCount[i] < 0) continue;
    let u = !1;
    for (let p = 0, d = a.length; p < d; p++) if (a[p](e, i, n, !0)) {
      u = !0;
      break;
    }
    if (u) break;
  }
  let o = Pt(e.getLines(t, i, e.blkIndent, !1));
  e.line = i;
  let s = e.push("paragraph_open", "p", 1);
  s.map = [t, e.line];
  let c = e.push("inline", "", 0);
  return c.content = o, c.map = [t, e.line], c.children = [], e.push("paragraph_close", "p", -1), e.parentType = r, !0;
}
var Ct = [
  [
    "table",
    Ho,
    ["paragraph", "reference"]
  ],
  ["code", Ko],
  [
    "fence",
    Zo,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "blockquote",
    Go,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "hr",
    Xo,
    [
      "paragraph",
      "reference",
      "blockquote",
      "list"
    ]
  ],
  [
    "list",
    Vo,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["reference", el],
  [
    "html_block",
    rl,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  [
    "heading",
    il,
    [
      "paragraph",
      "reference",
      "blockquote"
    ]
  ],
  ["lheading", sl],
  ["paragraph", ol]
], xr = class {
  constructor() {
    j(this, "ruler", new zt()), j(this, "State", zr);
    for (let e = 0; e < Ct.length; e++) this.ruler.push(Ct[e][0], Ct[e][1], { alt: (Ct[e][2] || []).slice() });
  }
  tokenize(e, t, n) {
    let a = this.ruler.getRules(""), r = a.length, i = e.md.options.maxNesting, o = t, s = !1;
    for (; o < n && (e.line = o = e.skipEmptyLines(o), !(o >= n || e.sCount[o] < e.blkIndent)); ) {
      if (e.level >= i) {
        e.line = n;
        break;
      }
      let c = e.line, u = !1;
      for (let p = 0; p < r; p++) if (u = a[p](e, o, n, !1), u) {
        if (c >= e.line) throw Error("block rule didn't increment state.line");
        break;
      }
      if (!u) throw Error("none of the block rules matched");
      e.tight = !s, e.isEmpty(e.line - 1) && (s = !0), o = e.line, o < n && e.isEmpty(o) && (s = !0, o++, e.line = o);
    }
  }
  parse(e, t, n, a) {
    if (!e) return;
    let r = new this.State(e, t, n, a);
    this.tokenize(r, r.line, r.lineMax);
  }
}, wr = class {
  constructor(e, t, n, a) {
    j(this, "pos", 0), j(this, "level", 0), j(this, "pending", ""), j(this, "pendingLevel", 0), j(this, "cache", {}), j(this, "backticks", {}), j(this, "backticksScanned", !1), j(this, "skipHtmlSpecial", !1), j(this, "linkLevel", 0), j(this, "delimiters", []), j(this, "_prev_delimiters", []), j(this, "Token", nt), this.src = e, this.env = n, this.md = t, this.tokens = a, this.tokens_meta = Array(a.length), this.posMax = this.src.length;
  }
  pushPending() {
    let e = new nt("text", "", 0);
    return e.content = this.pending, e.level = this.pendingLevel, this.tokens.push(e), this.pending = "", e;
  }
  push(e, t, n) {
    this.pending && this.pushPending();
    let a = new nt(e, t, n), r;
    return n < 0 && (this.level--, this.delimiters = this._prev_delimiters.pop()), a.level = this.level, n > 0 && (this.level++, this._prev_delimiters.push(this.delimiters), this.delimiters = [], r = { delimiters: this.delimiters }), this.pendingLevel = this.level, this.tokens.push(a), this.tokens_meta.push(r), a;
  }
  scanDelims(e, t) {
    let n = this.posMax, a = this.src.charCodeAt(e), r;
    if (e === 0) r = 32;
    else if (e === 1) r = this.src.charCodeAt(0), (r & 63488) == 55296 && (r = 65533);
    else if (r = this.src.charCodeAt(e - 1), (r & 64512) == 56320) {
      let h = this.src.charCodeAt(e - 2);
      r = (h & 64512) == 55296 ? 65536 + (h - 55296 << 10) + (r - 56320) : 65533;
    } else (r & 64512) == 55296 && (r = 65533);
    let i = e;
    for (; i < n && this.src.charCodeAt(i) === a; ) i++;
    let o = i - e, s = i < n ? this.src.charCodeAt(i) : 32;
    if ((s & 64512) == 55296) {
      let h = this.src.charCodeAt(i + 1);
      s = (h & 64512) == 56320 ? 65536 + (s - 55296 << 10) + (h - 56320) : 65533;
    } else (s & 64512) == 56320 && (s = 65533);
    let c = vt(r) || bt(r), u = vt(s) || bt(s), p = mt(r), d = mt(s), g = !d && (!u || p || c), m = !p && (!c || d || u);
    return {
      can_open: g && (t || !m || c),
      can_close: m && (t || !g || u),
      length: o
    };
  }
};
function ll(e) {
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
function cl(e, t) {
  let n = e.pos;
  for (; n < e.posMax && !ll(e.src.charCodeAt(n)); ) n++;
  return n !== e.pos && (t || (e.pending += e.src.slice(e.pos, n)), e.pos = n, !0);
}
function ul(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122;
}
function dl(e) {
  return e >= 65 && e <= 90 || e >= 97 && e <= 122 || e >= 48 && e <= 57 || e === 43 || e === 45 || e === 46;
}
function hl(e, t) {
  if (!e.md.options.linkify || e.linkLevel > 0) return !1;
  let n = e.pos, a = e.posMax;
  if (n + 3 > a || e.src.charCodeAt(n) !== 58 || e.src.charCodeAt(n + 1) !== 47 || e.src.charCodeAt(n + 2) !== 47) return !1;
  let r = n - Math.min(10, e.pending.length, n), i = n;
  for (; i > r && dl(e.src.charCodeAt(i - 1)); ) i--;
  if (i === n || !ul(e.src.charCodeAt(i))) return !1;
  let o = n - i, s = e.md.linkify.matchAtStart(e.src.slice(i));
  if (!s) return !1;
  let c = s.url;
  if (c.length <= o) return !1;
  let u = c.length;
  for (; u > 0 && c.charCodeAt(u - 1) === 42; ) u--;
  u !== c.length && (c = c.slice(0, u));
  let p = e.md.normalizeLink(c);
  if (!e.md.validateLink(p)) return !1;
  if (!t) {
    e.pending = e.pending.slice(0, -o);
    let d = e.push("link_open", "a", 1);
    d.attrs = [["href", p]], d.markup = "linkify", d.info = "auto";
    let g = e.push("text", "", 0);
    g.content = e.md.normalizeLinkText(c);
    let m = e.push("link_close", "a", -1);
    m.markup = "linkify", m.info = "auto";
  }
  return e.pos += c.length - o, !0;
}
function pl(e, t) {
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
  for (n++; n < r && ze(e.src.charCodeAt(n)); ) n++;
  return e.pos = n, !0;
}
var An = [];
for (let e = 0; e < 256; e++) An.push(0);
"\\!\"#$%&'()*+,./:;<=>?@[]^_`{|}~-".split("").forEach(function(e) {
  An[e.charCodeAt(0)] = 1;
});
function fl(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 92 || (n++, n >= a)) return !1;
  let r = e.src.charCodeAt(n);
  if (r === 10) {
    for (t || e.push("hardbreak", "br", 0), n++; n < a && (r = e.src.charCodeAt(n), ze(r)); ) n++;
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
    s.content = r < 256 && An[r] !== 0 ? i : o, s.markup = o, s.info = "escape";
  }
  return e.pos = n + 1, !0;
}
function gl(e) {
  let t = {}, n = 0;
  for (; (n = e.indexOf("`", n)) !== -1; ) {
    let a = n;
    for (; e.charCodeAt(++n) === 96; ) ;
    t[n - a] = a;
  }
  return t;
}
function ml(e, t) {
  var n;
  let a = e.pos;
  if (e.src.charCodeAt(a) !== 96) return !1;
  let r = e.posMax, i = a + 1;
  for (; i < r && e.src.charCodeAt(i) === 96; ) i++;
  let o = e.src.slice(a, i), s = o.length;
  if (e.backticksScanned || (e.backticks = gl(e.src), e.backticksScanned = !0), ((n = e.backticks[s]) == null ? -1 : n) >= i) {
    let c = i, u;
    for (; (u = e.src.indexOf("`", c)) !== -1 && u < r; ) {
      for (c = u + 1; e.src.charCodeAt(c) === 96; ) c++;
      if (c > r) break;
      if (c - u === s) {
        if (!t) {
          let p = e.push("code_inline", "code", 0);
          p.markup = o;
          let d = e.src.slice(i, u).replace(/\n/g, " ");
          d.startsWith(" ") && d.endsWith(" ") && /[^ ]/.test(d) && (d = d.slice(1, -1)), p.content = d;
        }
        return e.pos = c, !0;
      }
    }
  }
  return t || (e.pending += o), e.pos = i, !0;
}
function bl(e, t) {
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
function sa(e, t) {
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
function vl(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  sa(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && sa(e, i);
  }
}
var qr = {
  tokenize: bl,
  postProcess: vl
};
function zl(e, t) {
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
function oa(e, t) {
  let n = t.length;
  for (let a = n - 1; a >= 0; a--) {
    let r = t[a];
    if (r.marker !== 95 && r.marker !== 42 || r.end === -1) continue;
    let i = t[r.end], o = a > 0 && t[a - 1].end === r.end + 1 && t[a - 1].marker === r.marker && t[a - 1].token === r.token - 1 && t[r.end + 1].token === i.token + 1, s = String.fromCharCode(r.marker), c = e.tokens[r.token];
    c.type = o ? "strong_open" : "em_open", c.tag = o ? "strong" : "em", c.nesting = 1, c.markup = o ? s + s : s, c.content = "";
    let u = e.tokens[i.token];
    u.type = o ? "strong_close" : "em_close", u.tag = o ? "strong" : "em", u.nesting = -1, u.markup = o ? s + s : s, u.content = "", o && (e.tokens[t[a - 1].token].content = "", e.tokens[t[r.end + 1].token].content = "", a--);
  }
}
function kl(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  oa(e, e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && oa(e, i);
  }
}
var yr = {
  tokenize: zl,
  postProcess: kl
};
function xl(e, t) {
  let n, a, r, i, o = "", s = "", c = e.pos, u = !0;
  if (e.src.charCodeAt(e.pos) !== 91) return !1;
  let p = e.pos, d = e.posMax, g = e.pos + 1, m = e.md.helpers.parseLinkLabel(e, e.pos, !0);
  if (m < 0) return !1;
  let h = m + 1;
  if (h < d && e.src.charCodeAt(h) === 40) {
    for (u = !1, h++; h < d && (n = e.src.charCodeAt(h), ze(n) || n === 10); h++) ;
    if (h >= d) return !1;
    if (c = h, r = e.md.helpers.parseLinkDestination(e.src, h, e.posMax), r.ok) {
      for (o = e.md.normalizeLink(r.str), e.md.validateLink(o) ? h = r.pos : o = "", c = h; h < d && (n = e.src.charCodeAt(h), ze(n) || n === 10); h++) ;
      if (r = e.md.helpers.parseLinkTitle(e.src, h, e.posMax), h < d && c !== h && r.ok) for (s = r.str, h = r.pos; h < d && (n = e.src.charCodeAt(h), ze(n) || n === 10); h++) ;
    }
    (h >= d || e.src.charCodeAt(h) !== 41) && (u = !0), h++;
  }
  if (u) {
    if (e.env.references === void 0) return !1;
    if (h < d && e.src.charCodeAt(h) === 91 ? (c = h + 1, h = e.md.helpers.parseLinkLabel(e, h), h >= 0 ? a = e.src.slice(c, h++) : h = m + 1) : h = m + 1, a || (a = e.src.slice(g, m)), a = jt(a), i = e.env.references[a], !i) return e.pos = p, !1;
    o = i.href, s = i.title;
  }
  if (!t) {
    e.pos = g, e.posMax = m;
    let z = e.push("link_open", "a", 1), v = [["href", o]];
    if (z.attrs = v, s && v.push(["title", s]), a) {
      let x = /* @__PURE__ */ Object.create(null);
      x.label = a, z.meta = x;
    }
    e.linkLevel++, e.md.inline.tokenize(e), e.linkLevel--, e.push("link_close", "a", -1);
  }
  return e.pos = h, e.posMax = d, !0;
}
function wl(e, t) {
  let n, a, r, i, o, s, c, u, p = "", d = e.pos, g = e.posMax;
  if (e.src.charCodeAt(e.pos) !== 33 || e.src.charCodeAt(e.pos + 1) !== 91) return !1;
  let m = e.pos + 2, h = e.md.helpers.parseLinkLabel(e, e.pos + 1, !1);
  if (h < 0) return !1;
  if (i = h + 1, i < g && e.src.charCodeAt(i) === 40) {
    for (i++; i < g && (n = e.src.charCodeAt(i), ze(n) || n === 10); i++) ;
    if (i >= g) return !1;
    for (u = i, s = e.md.helpers.parseLinkDestination(e.src, i, e.posMax), s.ok && (p = e.md.normalizeLink(s.str), e.md.validateLink(p) ? i = s.pos : p = ""), u = i; i < g && (n = e.src.charCodeAt(i), ze(n) || n === 10); i++) ;
    if (s = e.md.helpers.parseLinkTitle(e.src, i, e.posMax), i < g && u !== i && s.ok) for (c = s.str, i = s.pos; i < g && (n = e.src.charCodeAt(i), ze(n) || n === 10); i++) ;
    else c = "";
    if (i >= g || e.src.charCodeAt(i) !== 41) return e.pos = d, !1;
    i++;
  } else {
    if (e.env.references === void 0) return !1;
    if (i < g && e.src.charCodeAt(i) === 91 ? (u = i + 1, i = e.md.helpers.parseLinkLabel(e, i), i >= 0 ? r = e.src.slice(u, i++) : i = h + 1) : i = h + 1, r || (r = e.src.slice(m, h)), r = jt(r), o = e.env.references[r], !o) return e.pos = d, !1;
    p = o.href, c = o.title;
  }
  if (!t) {
    a = e.src.slice(m, h);
    let z = [];
    e.md.inline.parse(a, e.md, e.env, z);
    let v = e.push("image", "img", 0), x = [["src", p], ["alt", ""]];
    if (v.attrs = x, v.children = z, v.content = a, c && x.push(["title", c]), r) {
      let _ = /* @__PURE__ */ Object.create(null);
      _.label = r, v.meta = _;
    }
  }
  return e.pos = i, e.posMax = g, !0;
}
var ql = /^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)$/, yl = /^([a-zA-Z][a-zA-Z0-9+.-]{1,31}):([^<>\x00-\x20]*)$/;
function _l(e, t) {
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
  if (yl.test(i)) {
    let o = e.md.normalizeLink(i);
    if (!e.md.validateLink(o)) return !1;
    if (!t) {
      let s = e.push("link_open", "a", 1);
      s.attrs = [["href", o]], s.markup = "autolink", s.info = "auto";
      let c = e.push("text", "", 0);
      c.content = e.md.normalizeLinkText(i);
      let u = e.push("link_close", "a", -1);
      u.markup = "autolink", u.info = "auto";
    }
    return e.pos += i.length + 2, !0;
  }
  if (ql.test(i)) {
    let o = e.md.normalizeLink(`mailto:${i}`);
    if (!e.md.validateLink(o)) return !1;
    if (!t) {
      let s = e.push("link_open", "a", 1);
      s.attrs = [["href", o]], s.markup = "autolink", s.info = "auto";
      let c = e.push("text", "", 0);
      c.content = e.md.normalizeLinkText(i);
      let u = e.push("link_close", "a", -1);
      u.markup = "autolink", u.info = "auto";
    }
    return e.pos += i.length + 2, !0;
  }
  return !1;
}
function Cl(e) {
  return /^<a[>\s]/i.test(e);
}
function El(e) {
  return /^<\/a\s*>/i.test(e);
}
function _r(e) {
  let t = e | 32;
  return t >= 97 && t <= 122;
}
function Rl(e, t) {
  let n = e.src, a, r;
  if (n.startsWith("<!--", t)) {
    if (n.startsWith(">", t + 4)) return t + 5;
    if (n.startsWith("->", t + 4)) return t + 6;
    a = t + 4, r = "-->";
  } else if (n.startsWith("<![CDATA[", t)) a = t + 9, r = "]]>";
  else if (n.charCodeAt(t + 1) === 63) a = t + 2, r = "?>";
  else if (_r(n.charCodeAt(t + 2))) a = t + 3, r = ">";
  else return -1;
  if (e.skipHtmlSpecial) return -1;
  let i = n.indexOf(r, a);
  return i < 0 ? (e.skipHtmlSpecial = !0, -1) : i + r.length;
}
function Nl(e, t) {
  if (!e.md.options.html) return !1;
  let n = e.posMax, a = e.pos;
  if (e.src.charCodeAt(a) !== 60 || a + 2 >= n) return !1;
  let r, i = e.src.charCodeAt(a + 1);
  if (i === 33 || i === 63) r = Rl(e, a);
  else if (i === 47 || _r(i)) {
    let o = e.src.slice(a).match(kr);
    r = o ? a + o[0].length : -1;
  } else return !1;
  if (r < 0) return !1;
  if (!t) {
    let o = e.push("html_inline", "", 0);
    o.content = e.src.slice(a, r), Cl(o.content) && e.linkLevel++, El(o.content) && e.linkLevel--;
  }
  return e.pos = r, !0;
}
var Al = /^&#((?:x[a-f0-9]{1,6}|[0-9]{1,7}));/i, Dl = /^&([a-z][a-z0-9]{1,31});/i;
function Sl(e, t) {
  let n = e.pos, a = e.posMax;
  if (e.src.charCodeAt(n) !== 38 || n + 1 >= a) return !1;
  if (e.src.charCodeAt(n + 1) === 35) {
    let r = e.src.slice(n).match(Al);
    if (r) {
      if (!t) {
        let i = r[1][0].toLowerCase() === "x" ? parseInt(r[1].slice(1), 16) : parseInt(r[1], 10), o = e.push("text_special", "", 0);
        o.content = Nn(i) ? gt(i) : gt(65533), o.markup = r[0], o.info = "entity";
      }
      return e.pos += r[0].length, !0;
    }
  } else {
    let r = e.src.slice(n).match(Dl);
    if (r) {
      let i = dr(r[0]);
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
function la(e) {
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
    let c = t[s.marker][(s.open ? 3 : 0) + s.length % 3], u = a - i[a] - 1, p = u;
    for (; u > c; u -= i[u] + 1) {
      let d = e[u];
      if (d.marker === s.marker && d.open && d.end < 0) {
        let g = !1;
        if ((d.close || s.open) && (d.length + s.length) % 3 == 0 && (d.length % 3 != 0 || s.length % 3 != 0) && (g = !0), !g) {
          let m = u > 0 && !e[u - 1].open ? i[u - 1] + 1 : 0;
          i[o] = o - u + m, i[u] = m, s.open = !1, d.end = o, d.close = !1, p = -1, r = -2;
          break;
        }
      }
    }
    p !== -1 && (t[s.marker][(s.open ? 3 : 0) + (s.length || 0) % 3] = p);
  }
}
function Tl(e) {
  let t = e.tokens_meta, n = e.tokens_meta.length;
  la(e.delimiters);
  for (let r = 0; r < n; r++) {
    var a;
    let i = (a = t[r]) == null ? void 0 : a.delimiters;
    i && la(i);
  }
}
function Fl(e) {
  let t, n, a = 0, r = e.tokens, i = e.tokens.length;
  for (t = n = 0; t < i; t++) r[t].nesting < 0 && a--, r[t].level = a, r[t].nesting > 0 && a++, r[t].type === "text" && t + 1 < i && r[t + 1].type === "text" ? r[t + 1].content = r[t].content + r[t + 1].content : (t !== n && (r[n] = r[t]), n++);
  t !== n && (r.length = n);
}
var Vt = [
  ["text", cl],
  ["linkify", hl],
  ["newline", pl],
  ["escape", fl],
  ["backticks", ml],
  ["strikethrough", qr.tokenize],
  ["emphasis", yr.tokenize],
  ["link", xl],
  ["image", wl],
  ["autolink", _l],
  ["html_inline", Nl],
  ["entity", Sl]
], Qt = [
  ["balance_pairs", Tl],
  ["strikethrough", qr.postProcess],
  ["emphasis", yr.postProcess],
  ["fragments_join", Fl]
], Cr = class {
  constructor() {
    j(this, "ruler", new zt()), j(this, "ruler2", new zt()), j(this, "State", wr);
    for (let e = 0; e < Vt.length; e++) this.ruler.push(Vt[e][0], Vt[e][1]);
    for (let e = 0; e < Qt.length; e++) this.ruler2.push(Qt[e][0], Qt[e][1]);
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
}, Ml = class {
  constructor(e = {}) {
    j(this, "src_Any", ir.source), j(this, "src_Cc", sr.source), j(this, "src_Z", lr.source), j(this, "src_P", Rn.source), j(this, "src_ZPCc", [
      this.src_Z,
      this.src_P,
      this.src_Cc
    ].join("|")), j(this, "src_ZCc", [this.src_Z, this.src_Cc].join("|")), j(this, "cache", {}), j(this, "opts", {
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
}, en = {
  validate: (e, t, n) => {
    let a = n.re.get_http_validator();
    a.lastIndex = t;
    let r = a.exec(e);
    return r ? r[0].length : 0;
  },
  normalize: (e, t) => t.normalize(e)
}, Ol = {
  "http:": en,
  "https:": en,
  "ftp:": en,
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
}, Il = "a:cdefgilmnoqrstuwxz|b:abdefghijmnorstvwyz|c:acdfghiklmnoruvwxyz|d:ejkmoz|e:cegrstu|f:ijkmor|g:abdefghilmnpqrstuwy|h:kmnrtu|i:delmnoqrst|j:emop|k:eghimnprwyz|l:abcikrstuvy|m:acdeghklmnopqrstuvwxyz|n:acefgilopruz|o:m|p:aefghklmnrstwy|q:a|r:eosuw|s:abcdeghijklmnortuvxyz|t:cdfghjklmnortvwz|u:agksyz|v:aceginu|w:fs|y:et|z:amw", Bl = "biz|com|edu|gov|net|org|pro|web|xxx|aero|asia|coop|info|museum|name|shop|рф";
function Ll() {
  let e = Bl.split("|");
  return Il.split("|").forEach((t) => {
    let n = t.indexOf(":"), a = t.slice(0, n);
    for (let r of t.slice(n + 1)) e.push(a + r);
  }), e;
}
var $l = {
  fuzzyLink: !1,
  fuzzyEmail: !0,
  fuzzyIP: !1,
  "---": !1,
  tlds: Ll(),
  urlAuth: !1,
  maxLength: 1e4
}, ca = class {
  constructor(e, t, n, a) {
    j(this, "schema", void 0), j(this, "index", void 0), j(this, "lastIndex", void 0), j(this, "raw", void 0), j(this, "text", void 0), j(this, "url", void 0);
    let r = e.slice(n, a);
    this.schema = t.toLowerCase(), this.index = n, this.lastIndex = a, this.raw = r, this.text = r, this.url = r;
  }
}, jl = class {
  constructor(e = {}) {
    j(this, "__opts__", void 0), j(this, "__schemas__", void 0), j(this, "re", void 0);
    let { rebuilder: t, ...n } = e;
    this.__opts__ = {
      ...$l,
      ...n
    }, this.__schemas__ = { ...Ol }, this.re = t || new Ml(), this.re.set({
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
    let t = [], n = this.re.get_schema_search(), a, r, i, o, s, c, u = !1, p = !1, d = !1, g = 0;
    if (!e.length) return null;
    for (n.lastIndex = 0, this.__opts__.fuzzyLink && this.__schemas__["http:"] && (a = this.re.get_fuzzy_link_search(), a.lastIndex = 0), this.__opts__.fuzzyEmail && this.__schemas__["mailto:"] && (r = this.re.get_fuzzy_mail_host_search(), r.lastIndex = 0, i = this.re.get_mail_name_validator()); ; ) {
      let m = Math.max(g - 1, 0);
      if (r && i && !d && (!s || s.index < g)) for (r.lastIndex < m && (r.lastIndex = m); ; ) {
        let _ = r.exec(e);
        if (!_) {
          d = !0, s = void 0;
          break;
        }
        let w = i.exec(e.slice(Math.max(0, _.index - 65), _.index));
        if (w) {
          if (s = {
            schema: "mailto:",
            index: _.index - w[1].length,
            lastIndex: _.index + _[0].length
          }, s.index >= g) break;
          r.lastIndex < m && (r.lastIndex = m);
        }
      }
      if (a && !p && (!o || o.index < g)) for (a.lastIndex < m && (a.lastIndex = m); ; ) {
        let _ = a.exec(e);
        if (!_) {
          p = !0, o = void 0;
          break;
        }
        if (o = {
          schema: "",
          index: _.index + _[1].length,
          lastIndex: _.index + _[0].length
        }, o.index >= g) break;
        a.lastIndex < m && (a.lastIndex = m);
      }
      let h = s;
      (!h || o && (o.index < h.index || o.index === h.index && o.lastIndex > h.lastIndex)) && (h = o);
      let z;
      if (!u) for (; ; ) {
        if (!c) {
          n.lastIndex < m && (n.lastIndex = m);
          let q = n.exec(e);
          if (!q) {
            u = !0;
            break;
          }
          c = {
            schema: q[2],
            index: q.index + q[1].length,
            lastIndex: q.index + q[0].length
          };
        }
        if (c.index < g) {
          c = void 0;
          continue;
        }
        if (h && c.index > h.index) break;
        let _ = c;
        c = void 0;
        let w = this.testSchemaAt(e, _.schema, _.lastIndex);
        if (w) {
          z = {
            schema: _.schema,
            index: _.index,
            lastIndex: _.lastIndex + w
          };
          break;
        }
      }
      let v = z;
      if ((!v || s && (s.index < v.index || s.index === v.index && s.lastIndex > v.lastIndex)) && (v = s), (!v || o && (o.index < v.index || o.index === v.index && o.lastIndex > v.lastIndex)) && (v = o), !v) break;
      v === s ? s = void 0 : v === o && (o = void 0);
      let x = new ca(e, v.schema, v.index, v.lastIndex);
      x.schema ? this.__schemas__[x.schema].normalize(x, this) : this.normalize(x), t.push(x), g = v.lastIndex;
    }
    return t.length ? t : null;
  }
  matchAtStart(e) {
    if (!e.length) return null;
    let t = this.re.get_schema_at_start().exec(e);
    if (!t) return null;
    let n = this.testSchemaAt(e, t[2], t[0].length);
    if (!n) return null;
    let a = new ca(e, t[2], t.index + t[1].length, t.index + t[0].length + n);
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
}, ot = 2147483647, Je = 36, Er = 1, Mt = 26, Pl = 38, Ul = 700, Rr = 72, Nr = 128, Ar = "-", Jl = /^xn--/, Wl = /[^\0-\x7F]/, Hl = /[\x2E\u3002\uFF0E\uFF61]/g, Kl = {
  overflow: "Overflow: input needs wider integers to process",
  "not-basic": "Illegal input >= 0x80 (not a basic code point)",
  "invalid-input": "Invalid input"
}, Zl = 35, Le = Math.floor, tn = String.fromCharCode;
function Ke(e) {
  throw RangeError(Kl[e]);
}
function Gl(e, t) {
  let n = [], a = e.length;
  for (; a--; ) n[a] = t(e[a]);
  return n;
}
function ua(e, t) {
  let n = e.split("@"), a = "";
  n.length > 1 && (a = n[0] + "@", e = n[1]), e = e.replace(Hl, ".");
  let r = Gl(e.split("."), t).join(".");
  return a + r;
}
function Dr(e) {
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
var Xl = (e) => String.fromCodePoint(...e), Yl = function(e) {
  return e >= 48 && e < 58 ? 26 + (e - 48) : e >= 65 && e < 91 ? e - 65 : e >= 97 && e < 123 ? e - 97 : Je;
}, da = function(e, t) {
  return e + 22 + 75 * (e < 26) - ((t != 0) << 5);
}, Sr = function(e, t, n) {
  let a = 0;
  for (e = n ? Le(e / Ul) : e >> 1, e += Le(e / t); e > 455; a += Je) e = Le(e / Zl);
  return Le(a + 36 * e / (e + Pl));
}, ha = function(e) {
  let t = [], n = e.length, a = 0, r = Nr, i = Rr, o = e.lastIndexOf(Ar);
  o < 0 && (o = 0);
  for (let s = 0; s < o; ++s) e.charCodeAt(s) >= 128 && Ke("not-basic"), t.push(e.charCodeAt(s));
  for (let s = o > 0 ? o + 1 : 0; s < n; ) {
    let c = a;
    for (let p = 1, d = Je; ; d += Je) {
      s >= n && Ke("invalid-input");
      let g = Yl(e.charCodeAt(s++));
      g >= Je && Ke("invalid-input"), g > Le((ot - a) / p) && Ke("overflow"), a += g * p;
      let m = d <= i ? Er : d >= i + Mt ? Mt : d - i;
      if (g < m) break;
      let h = Je - m;
      p > Le(ot / h) && Ke("overflow"), p *= h;
    }
    let u = t.length + 1;
    i = Sr(a - c, u, c == 0), Le(a / u) > ot - r && Ke("overflow"), r += Le(a / u), a %= u, t.splice(a++, 0, r);
  }
  return String.fromCodePoint(...t);
}, pa = function(e) {
  let t = [];
  e = Dr(e);
  let n = e.length, a = Nr, r = 0, i = Rr;
  for (let c of e) c < 128 && t.push(tn(c));
  let o = t.length, s = o;
  for (o && t.push(Ar); s < n; ) {
    let c = ot;
    for (let p of e) p >= a && p < c && (c = p);
    let u = s + 1;
    c - a > Le((ot - r) / u) && Ke("overflow"), r += (c - a) * u, a = c;
    for (let p of e) if (p < a && ++r > ot && Ke("overflow"), p === a) {
      let d = r;
      for (let g = Je; ; g += Je) {
        let m = g <= i ? Er : g >= i + Mt ? Mt : g - i;
        if (d < m) break;
        let h = d - m, z = Je - m;
        t.push(tn(da(m + h % z, 0))), d = Le(h / z);
      }
      t.push(tn(da(d, 0))), i = Sr(r, u, s === o), r = 0, ++s;
    }
    ++r, ++a;
  }
  return t.join("");
}, fa = {
  version: "2.3.1",
  ucs2: {
    decode: Dr,
    encode: Xl
  },
  decode: ha,
  encode: pa,
  toASCII: function(e) {
    return ua(e, function(t) {
      return Wl.test(t) ? "xn--" + pa(t) : t;
    });
  },
  toUnicode: function(e) {
    return ua(e, function(t) {
      return Jl.test(t) ? ha(t.slice(4).toLowerCase()) : t;
    });
  }
}, Vl = {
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
}, Ql = /^(vbscript|javascript|file|data):/, ec = /^data:image\/(gif|png|jpeg|webp);/, ga = [
  "http:",
  "https:",
  "mailto:"
], Ie = class {
  validateLink(e) {
    let t = e.trim().toLowerCase();
    return !Ql.test(t) || ec.test(t);
  }
  normalizeLink(e) {
    let t = fn(e, !0);
    if (t.hostname && (!t.protocol || ga.indexOf(t.protocol) >= 0)) try {
      t.hostname = fa.toASCII(t.hostname);
    } catch {
    }
    return t.auth && (t.auth = Ue(t.auth)), t.hostname && (t.hostname = Ue(t.hostname)), t.pathname && (t.pathname = Ue(t.pathname)), t.search && (t.search = Ue(t.search)), t.hash && (t.hash = Ue(t.hash)), pn(t);
  }
  normalizeLinkText(e) {
    let t = fn(e, !0);
    if (t.hostname && (!t.protocol || ga.indexOf(t.protocol) >= 0)) try {
      t.hostname = fa.toUnicode(t.hostname);
    } catch {
    }
    return ct(pn(t), ct.defaultChars + "%");
  }
  constructor(...e) {
    j(this, "inline", new Cr()), j(this, "block", new xr()), j(this, "core", new vr()), j(this, "renderer", new gr()), j(this, "linkify", new jl()), j(this, "utils", ro), j(this, "helpers", Object.assign({}, xo));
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
      if (t = Vl[r], !t) throw Error(`Wrong 'markdown-it' preset "${r}", check name`);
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
j(Ie, "Token", nt), j(Ie, "Ruler", zt), j(Ie, "Renderer", gr), j(Ie, "ParserCore", vr), j(Ie, "StateCore", mr), j(Ie, "ParserBlock", xr), j(Ie, "StateBlock", zr), j(Ie, "ParserInline", Cr), j(Ie, "StateInline", wr);
var tc = hr(Ie);
function nc(e) {
  return e && e.__esModule && Object.prototype.hasOwnProperty.call(e, "default") ? e.default : e;
}
function Tr(e) {
  return e instanceof Map ? e.clear = e.delete = e.set = function() {
    throw new Error("map is read-only");
  } : e instanceof Set && (e.add = e.clear = e.delete = function() {
    throw new Error("set is read-only");
  }), Object.freeze(e), Object.getOwnPropertyNames(e).forEach((t) => {
    const n = e[t], a = typeof n;
    (a === "object" || a === "function") && !Object.isFrozen(n) && Tr(n);
  }), e;
}
class ma {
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
function Fr(e) {
  return e.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
function Xe(e, ...t) {
  const n = /* @__PURE__ */ Object.create(null);
  for (const a in e)
    n[a] = e[a];
  return t.forEach(function(a) {
    for (const r in a)
      n[r] = a[r];
  }), /** @type {T} */
  n;
}
const ac = "</span>", ba = (e) => !!e.scope, rc = (e, { prefix: t }) => {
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
class ic {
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
    this.buffer += Fr(t);
  }
  /**
   * Adds a node open to the output stream (if needed)
   *
   * @param {Node} node */
  openNode(t) {
    if (!ba(t)) return;
    const n = rc(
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
    ba(t) && (this.buffer += ac);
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
const va = (e = {}) => {
  const t = { children: [] };
  return Object.assign(t, e), t;
};
class Dn {
  constructor() {
    this.rootNode = va(), this.stack = [this.rootNode];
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
    const n = va({ scope: t });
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
      Dn._collapse(n);
    }));
  }
}
class sc extends Dn {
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
    return new ic(this, this.options).value();
  }
  finalize() {
    return this.closeAllNodes(), !0;
  }
}
function kt(e) {
  return e ? typeof e == "string" ? e : e.source : null;
}
function Mr(e) {
  return rt("(?=", e, ")");
}
function oc(e) {
  return rt("(?:", e, ")*");
}
function lc(e) {
  return rt("(?:", e, ")?");
}
function rt(...e) {
  return e.map((n) => kt(n)).join("");
}
function cc(e) {
  const t = e[e.length - 1];
  return typeof t == "object" && t.constructor === Object ? (e.splice(e.length - 1, 1), t) : {};
}
function Sn(...e) {
  return "(" + (cc(e).capture ? "" : "?:") + e.map((a) => kt(a)).join("|") + ")";
}
function Or(e) {
  return new RegExp(e.toString() + "|").exec("").length - 1;
}
function uc(e, t) {
  const n = e && e.exec(t);
  return n && n.index === 0;
}
const dc = /\[(?:[^\\\]]|\\.)*\]|\(\??|\\([1-9][0-9]*)|\\./;
function Tn(e, { joinWith: t }) {
  let n = 0;
  return e.map((a) => {
    n += 1;
    const r = n;
    let i = kt(a), o = "";
    for (; i.length > 0; ) {
      const s = dc.exec(i);
      if (!s) {
        o += i;
        break;
      }
      o += i.substring(0, s.index), i = i.substring(s.index + s[0].length), s[0][0] === "\\" && s[1] ? o += "\\" + String(Number(s[1]) + r) : (o += s[0], s[0] === "(" && n++);
    }
    return o;
  }).map((a) => `(${a})`).join(t);
}
const hc = /\b\B/, Ir = "[a-zA-Z]\\w*", Fn = "[a-zA-Z_]\\w*", Br = "\\b\\d+(\\.\\d+)?", Lr = "(-?)(\\b0[xX][a-fA-F0-9]+|(\\b\\d+(\\.\\d*)?|\\.\\d+)([eE][-+]?\\d+)?)", $r = "\\b(0b[01]+)", pc = "!|!=|!==|%|%=|&|&&|&=|\\*|\\*=|\\+|\\+=|,|-|-=|/=|/|:|;|<<|<<=|<=|<|===|==|=|>>>=|>>=|>=|>>>|>>|>|\\?|\\[|\\{|\\(|\\^|\\^=|\\||\\|=|\\|\\||~", fc = (e = {}) => {
  const t = /^#![ ]*\//;
  return e.binary && (e.begin = rt(
    t,
    /.*\b/,
    e.binary,
    /\b.*/
  )), Xe({
    scope: "meta",
    begin: t,
    end: /$/,
    relevance: 0,
    /** @type {ModeCallback} */
    "on:begin": (n, a) => {
      n.index !== 0 && a.ignoreMatch();
    }
  }, e);
}, xt = {
  begin: "\\\\[\\s\\S]",
  relevance: 0
}, gc = {
  scope: "string",
  begin: "'",
  end: "'",
  illegal: "\\n",
  contains: [xt]
}, mc = {
  scope: "string",
  begin: '"',
  end: '"',
  illegal: "\\n",
  contains: [xt]
}, bc = {
  begin: /\b(a|an|the|are|I'm|isn't|don't|doesn't|won't|but|just|should|pretty|simply|enough|gonna|going|wtf|so|such|will|you|your|they|like|more)\b/
}, Ut = function(e, t, n = {}) {
  const a = Xe(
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
  const r = Sn(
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
      begin: rt(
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
}, vc = Ut("//", "$"), zc = Ut("/\\*", "\\*/"), kc = Ut("#", "$"), xc = {
  scope: "number",
  begin: Br,
  relevance: 0
}, wc = {
  scope: "number",
  begin: Lr,
  relevance: 0
}, qc = {
  scope: "number",
  begin: $r,
  relevance: 0
}, yc = {
  scope: "regexp",
  begin: /\/(?=[^/\n]*\/)/,
  end: /\/[gimuy]*/,
  contains: [
    xt,
    {
      begin: /\[/,
      end: /\]/,
      relevance: 0,
      contains: [xt]
    }
  ]
}, _c = {
  scope: "title",
  begin: Ir,
  relevance: 0
}, Cc = {
  scope: "title",
  begin: Fn,
  relevance: 0
}, Ec = {
  // excludes method names from keyword processing
  begin: "\\.\\s*" + Fn,
  relevance: 0
}, Rc = function(e) {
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
var Et = /* @__PURE__ */ Object.freeze({
  __proto__: null,
  APOS_STRING_MODE: gc,
  BACKSLASH_ESCAPE: xt,
  BINARY_NUMBER_MODE: qc,
  BINARY_NUMBER_RE: $r,
  COMMENT: Ut,
  C_BLOCK_COMMENT_MODE: zc,
  C_LINE_COMMENT_MODE: vc,
  C_NUMBER_MODE: wc,
  C_NUMBER_RE: Lr,
  END_SAME_AS_BEGIN: Rc,
  HASH_COMMENT_MODE: kc,
  IDENT_RE: Ir,
  MATCH_NOTHING_RE: hc,
  METHOD_GUARD: Ec,
  NUMBER_MODE: xc,
  NUMBER_RE: Br,
  PHRASAL_WORDS_MODE: bc,
  QUOTE_STRING_MODE: mc,
  REGEXP_MODE: yc,
  RE_STARTERS_RE: pc,
  SHEBANG: fc,
  TITLE_MODE: _c,
  UNDERSCORE_IDENT_RE: Fn,
  UNDERSCORE_TITLE_MODE: Cc
});
function Nc(e, t) {
  e.input[e.index - 1] === "." && t.ignoreMatch();
}
function Ac(e, t) {
  e.className !== void 0 && (e.scope = e.className, delete e.className);
}
function Dc(e, t) {
  t && e.beginKeywords && (e.begin = "\\b(" + e.beginKeywords.split(" ").join("|") + ")(?!\\.)(?=\\b|\\s)", e.__beforeBegin = Nc, e.keywords = e.keywords || e.beginKeywords, delete e.beginKeywords, e.relevance === void 0 && (e.relevance = 0));
}
function Sc(e, t) {
  Array.isArray(e.illegal) && (e.illegal = Sn(...e.illegal));
}
function Tc(e, t) {
  if (e.match) {
    if (e.begin || e.end) throw new Error("begin & end are not supported with match");
    e.begin = e.match, delete e.match;
  }
}
function Fc(e, t) {
  e.relevance === void 0 && (e.relevance = 1);
}
const Mc = (e, t) => {
  if (!e.beforeMatch) return;
  if (e.starts) throw new Error("beforeMatch cannot be used with starts");
  const n = Object.assign({}, e);
  Object.keys(e).forEach((a) => {
    delete e[a];
  }), e.keywords = n.keywords, e.begin = rt(n.beforeMatch, Mr(n.begin)), e.starts = {
    relevance: 0,
    contains: [
      Object.assign(n, { endsParent: !0 })
    ]
  }, e.relevance = 0, delete n.beforeMatch;
}, Oc = [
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
], Ic = "keyword";
function jr(e, t, n = Ic) {
  const a = /* @__PURE__ */ Object.create(null);
  return typeof e == "string" ? r(n, e.split(" ")) : Array.isArray(e) ? r(n, e) : Object.keys(e).forEach(function(i) {
    Object.assign(
      a,
      jr(e[i], t, i)
    );
  }), a;
  function r(i, o) {
    t && (o = o.map((s) => s.toLowerCase())), o.forEach(function(s) {
      const c = s.split("|");
      a[c[0]] = [i, Bc(c[0], c[1])];
    });
  }
}
function Bc(e, t) {
  return t ? Number(t) : Lc(e) ? 0 : 1;
}
function Lc(e) {
  return Oc.includes(e.toLowerCase());
}
const za = {}, at = (e) => {
  console.error(e);
}, ka = (e, ...t) => {
  console.log(`WARN: ${e}`, ...t);
}, it = (e, t) => {
  za[`${e}/${t}`] || (console.log(`Deprecated as of ${e}. ${t}`), za[`${e}/${t}`] = !0);
}, Ot = new Error();
function Pr(e, t, { key: n }) {
  let a = 0;
  const r = e[n], i = {}, o = {};
  for (let s = 1; s <= t.length; s++)
    o[s + a] = r[s], i[s + a] = !0, a += Or(t[s - 1]);
  e[n] = o, e[n]._emit = i, e[n]._multi = !0;
}
function $c(e) {
  if (Array.isArray(e.begin)) {
    if (e.skip || e.excludeBegin || e.returnBegin)
      throw at("skip, excludeBegin, returnBegin not compatible with beginScope: {}"), Ot;
    if (typeof e.beginScope != "object" || e.beginScope === null)
      throw at("beginScope must be object"), Ot;
    Pr(e, e.begin, { key: "beginScope" }), e.begin = Tn(e.begin, { joinWith: "" });
  }
}
function jc(e) {
  if (Array.isArray(e.end)) {
    if (e.skip || e.excludeEnd || e.returnEnd)
      throw at("skip, excludeEnd, returnEnd not compatible with endScope: {}"), Ot;
    if (typeof e.endScope != "object" || e.endScope === null)
      throw at("endScope must be object"), Ot;
    Pr(e, e.end, { key: "endScope" }), e.end = Tn(e.end, { joinWith: "" });
  }
}
function Pc(e) {
  e.scope && typeof e.scope == "object" && e.scope !== null && (e.beginScope = e.scope, delete e.scope);
}
function Uc(e) {
  Pc(e), typeof e.beginScope == "string" && (e.beginScope = { _wrap: e.beginScope }), typeof e.endScope == "string" && (e.endScope = { _wrap: e.endScope }), $c(e), jc(e);
}
function Jc(e) {
  function t(o, s) {
    return new RegExp(
      kt(o),
      "m" + (e.case_insensitive ? "i" : "") + (e.unicodeRegex ? "u" : "") + (s ? "g" : "")
    );
  }
  class n {
    constructor() {
      this.matchIndexes = {}, this.regexes = [], this.matchAt = 1, this.position = 0;
    }
    // @ts-ignore
    addRule(s, c) {
      c.position = this.position++, this.matchIndexes[this.matchAt] = c, this.regexes.push([c, s]), this.matchAt += Or(s) + 1;
    }
    compile() {
      this.regexes.length === 0 && (this.exec = () => null);
      const s = this.regexes.map((c) => c[1]);
      this.matcherRe = t(Tn(s, { joinWith: "|" }), !0), this.lastIndex = 0;
    }
    /** @param {string} s */
    exec(s) {
      this.matcherRe.lastIndex = this.lastIndex;
      const c = this.matcherRe.exec(s);
      if (!c)
        return null;
      const u = c.findIndex((d, g) => g > 0 && d !== void 0), p = this.matchIndexes[u];
      return c.splice(0, u), Object.assign(c, p);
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
      return this.rules.slice(s).forEach(([u, p]) => c.addRule(u, p)), c.compile(), this.multiRegexes[s] = c, c;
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
      let u = c.exec(s);
      if (this.resumingScanAtSamePosition() && !(u && u.index === this.lastIndex)) {
        const p = this.getMatcher(0);
        p.lastIndex = this.lastIndex + 1, u = p.exec(s);
      }
      return u && (this.regexIndex += u.position + 1, this.regexIndex === this.count && this.considerAll()), u;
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
      Ac,
      // do this early so compiler extensions generally don't have to worry about
      // the distinction between match/begin
      Tc,
      Uc,
      Mc
    ].forEach((p) => p(o, s)), e.compilerExtensions.forEach((p) => p(o, s)), o.__beforeBegin = null, [
      Dc,
      // do this later so compiler extensions that come earlier have access to the
      // raw array if they wanted to perhaps manipulate it, etc.
      Sc,
      // default to 1 relevance if not specified
      Fc
    ].forEach((p) => p(o, s)), o.isCompiled = !0;
    let u = null;
    return typeof o.keywords == "object" && o.keywords.$pattern && (o.keywords = Object.assign({}, o.keywords), u = o.keywords.$pattern, delete o.keywords.$pattern), u = u || /\w+/, o.keywords && (o.keywords = jr(o.keywords, e.case_insensitive)), c.keywordPatternRe = t(u, !0), s && (o.begin || (o.begin = /\B|\b/), c.beginRe = t(c.begin), !o.end && !o.endsWithParent && (o.end = /\B|\b/), o.end && (c.endRe = t(c.end)), c.terminatorEnd = kt(c.end) || "", o.endsWithParent && s.terminatorEnd && (c.terminatorEnd += (o.end ? "|" : "") + s.terminatorEnd)), o.illegal && (c.illegalRe = t(
      /** @type {RegExp | string} */
      o.illegal
    )), o.contains || (o.contains = []), o.contains = [].concat(...o.contains.map(function(p) {
      return Wc(p === "self" ? o : p);
    })), o.contains.forEach(function(p) {
      i(
        /** @type Mode */
        p,
        c
      );
    }), o.starts && i(o.starts, s), c.matcher = r(c), c;
  }
  if (e.compilerExtensions || (e.compilerExtensions = []), e.contains && e.contains.includes("self"))
    throw new Error("ERR: contains `self` is not supported at the top-level of a language.  See documentation.");
  return e.classNameAliases = Xe(e.classNameAliases || {}), i(
    /** @type Mode */
    e
  );
}
function Ur(e) {
  return e ? e.endsWithParent || Ur(e.starts) : !1;
}
function Wc(e) {
  return e.variants && !e.cachedVariants && (e.cachedVariants = e.variants.map(function(t) {
    return Xe(e, { variants: null }, t);
  })), e.cachedVariants ? e.cachedVariants : Ur(e) ? Xe(e, { starts: e.starts ? Xe(e.starts) : null }) : Object.isFrozen(e) ? Xe(e) : e;
}
var Hc = "11.11.1";
class Kc extends Error {
  constructor(t, n) {
    super(t), this.name = "HTMLInjectionError", this.html = n;
  }
}
const nn = Fr, xa = Xe, wa = Symbol("nomatch"), Zc = 7, Jr = function(e) {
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
    __emitter: sc
  };
  function c(E) {
    return s.noHighlightRe.test(E);
  }
  function u(E) {
    let O = E.className + " ";
    O += E.parentNode ? E.parentNode.className : "";
    const S = s.languageDetectRe.exec(O);
    if (S) {
      const P = C(S[1]);
      return P || (ka(i.replace("{}", S[1])), ka("Falling back to no-highlight mode for this block.", E)), P ? S[1] : "no-highlight";
    }
    return O.split(/\s+/).find((P) => c(P) || C(P));
  }
  function p(E, O, S) {
    let P = "", K = "";
    typeof O == "object" ? (P = E, S = O.ignoreIllegals, K = O.language) : (it("10.7.0", "highlight(lang, code, ...args) has been deprecated."), it("10.7.0", `Please use highlight(code, options) instead.
https://github.com/highlightjs/highlight.js/issues/2277`), K = E, P = O), S === void 0 && (S = !0);
    const ee = {
      code: P,
      language: K
    };
    se("before:highlight", ee);
    const W = ee.result ? ee.result : d(ee.language, ee.code, S);
    return W.code = ee.code, se("after:highlight", W), W;
  }
  function d(E, O, S, P) {
    const K = /* @__PURE__ */ Object.create(null);
    function ee(I, A) {
      return I.keywords[A];
    }
    function W() {
      if (!G.keywords) {
        $.addText(H);
        return;
      }
      let I = 0;
      G.keywordPatternRe.lastIndex = 0;
      let A = G.keywordPatternRe.exec(H), y = "";
      for (; A; ) {
        y += H.substring(I, A.index);
        const b = de.case_insensitive ? A[0].toLowerCase() : A[0], L = ee(G, b);
        if (L) {
          const [Y, te] = L;
          if ($.addText(y), y = "", K[b] = (K[b] || 0) + 1, K[b] <= Zc && (fe += te), Y.startsWith("_"))
            y += A[0];
          else {
            const Q = de.classNameAliases[Y] || Y;
            pe(A[0], Q);
          }
        } else
          y += A[0];
        I = G.keywordPatternRe.lastIndex, A = G.keywordPatternRe.exec(H);
      }
      y += H.substring(I), $.addText(y);
    }
    function oe() {
      if (H === "") return;
      let I = null;
      if (typeof G.subLanguage == "string") {
        if (!t[G.subLanguage]) {
          $.addText(H);
          return;
        }
        I = d(G.subLanguage, H, !0, Ne[G.subLanguage]), Ne[G.subLanguage] = /** @type {CompiledMode} */
        I._top;
      } else
        I = m(H, G.subLanguage.length ? G.subLanguage : null);
      G.relevance > 0 && (fe += I.relevance), $.__addSublanguage(I._emitter, I.language);
    }
    function re() {
      G.subLanguage != null ? oe() : W(), H = "";
    }
    function pe(I, A) {
      I !== "" && ($.startScope(A), $.addText(I), $.endScope());
    }
    function M(I, A) {
      let y = 1;
      const b = A.length - 1;
      for (; y <= b; ) {
        if (!I._emit[y]) {
          y++;
          continue;
        }
        const L = de.classNameAliases[I[y]] || I[y], Y = A[y];
        L ? pe(Y, L) : (H = Y, W(), H = ""), y++;
      }
    }
    function ce(I, A) {
      return I.scope && typeof I.scope == "string" && $.openNode(de.classNameAliases[I.scope] || I.scope), I.beginScope && (I.beginScope._wrap ? (pe(H, de.classNameAliases[I.beginScope._wrap] || I.beginScope._wrap), H = "") : I.beginScope._multi && (M(I.beginScope, A), H = "")), G = Object.create(I, { parent: { value: G } }), G;
    }
    function le(I, A, y) {
      let b = uc(I.endRe, y);
      if (b) {
        if (I["on:end"]) {
          const L = new ma(I);
          I["on:end"](A, L), L.isMatchIgnored && (b = !1);
        }
        if (b) {
          for (; I.endsParent && I.parent; )
            I = I.parent;
          return I;
        }
      }
      if (I.endsWithParent)
        return le(I.parent, A, y);
    }
    function F(I) {
      return G.matcher.regexIndex === 0 ? (H += I[0], 1) : (xe = !0, 0);
    }
    function X(I) {
      const A = I[0], y = I.rule, b = new ma(y), L = [y.__beforeBegin, y["on:begin"]];
      for (const Y of L)
        if (Y && (Y(I, b), b.isMatchIgnored))
          return F(A);
      return y.skip ? H += A : (y.excludeBegin && (H += A), re(), !y.returnBegin && !y.excludeBegin && (H = A)), ce(y, I), y.returnBegin ? 0 : A.length;
    }
    function me(I) {
      const A = I[0], y = O.substring(I.index), b = le(G, I, y);
      if (!b)
        return wa;
      const L = G;
      G.endScope && G.endScope._wrap ? (re(), pe(A, G.endScope._wrap)) : G.endScope && G.endScope._multi ? (re(), M(G.endScope, I)) : L.skip ? H += A : (L.returnEnd || L.excludeEnd || (H += A), re(), L.excludeEnd && (H = A));
      do
        G.scope && $.closeNode(), !G.skip && !G.subLanguage && (fe += G.relevance), G = G.parent;
      while (G !== b.parent);
      return b.starts && ce(b.starts, I), L.returnEnd ? 0 : A.length;
    }
    function Me() {
      const I = [];
      for (let A = G; A !== de; A = A.parent)
        A.scope && I.unshift(A.scope);
      I.forEach((A) => $.openNode(A));
    }
    let ie = {};
    function qe(I, A) {
      const y = A && A[0];
      if (H += I, y == null)
        return re(), 0;
      if (ie.type === "begin" && A.type === "end" && ie.index === A.index && y === "") {
        if (H += O.slice(A.index, A.index + 1), !r) {
          const b = new Error(`0 width match regex (${E})`);
          throw b.languageName = E, b.badRule = ie.rule, b;
        }
        return 1;
      }
      if (ie = A, A.type === "begin")
        return X(A);
      if (A.type === "illegal" && !S) {
        const b = new Error('Illegal lexeme "' + y + '" for mode "' + (G.scope || "<unnamed>") + '"');
        throw b.mode = G, b;
      } else if (A.type === "end") {
        const b = me(A);
        if (b !== wa)
          return b;
      }
      if (A.type === "illegal" && y === "")
        return H += `
`, 1;
      if (be > 1e5 && be > A.index * 3)
        throw new Error("potential infinite loop, way more iterations than matches");
      return H += y, y.length;
    }
    const de = C(E);
    if (!de)
      throw at(i.replace("{}", E)), new Error('Unknown language: "' + E + '"');
    const ke = Jc(de);
    let ge = "", G = P || ke;
    const Ne = {}, $ = new s.__emitter(s);
    Me();
    let H = "", fe = 0, ve = 0, be = 0, xe = !1;
    try {
      if (de.__emitTokens)
        de.__emitTokens(O, $);
      else {
        for (G.matcher.considerAll(); ; ) {
          be++, xe ? xe = !1 : G.matcher.considerAll(), G.matcher.lastIndex = ve;
          const I = G.matcher.exec(O);
          if (!I) break;
          const A = O.substring(ve, I.index), y = qe(A, I);
          ve = I.index + y;
        }
        qe(O.substring(ve));
      }
      return $.finalize(), ge = $.toHTML(), {
        language: E,
        value: ge,
        relevance: fe,
        illegal: !1,
        _emitter: $,
        _top: G
      };
    } catch (I) {
      if (I.message && I.message.includes("Illegal"))
        return {
          language: E,
          value: nn(O),
          illegal: !0,
          relevance: 0,
          _illegalBy: {
            message: I.message,
            index: ve,
            context: O.slice(ve - 100, ve + 100),
            mode: I.mode,
            resultSoFar: ge
          },
          _emitter: $
        };
      if (r)
        return {
          language: E,
          value: nn(O),
          illegal: !1,
          relevance: 0,
          errorRaised: I,
          _emitter: $,
          _top: G
        };
      throw I;
    }
  }
  function g(E) {
    const O = {
      value: nn(E),
      illegal: !1,
      relevance: 0,
      _top: o,
      _emitter: new s.__emitter(s)
    };
    return O._emitter.addText(E), O;
  }
  function m(E, O) {
    O = O || s.languages || Object.keys(t);
    const S = g(E), P = O.filter(C).filter(U).map(
      (re) => d(re, E, !1)
    );
    P.unshift(S);
    const K = P.sort((re, pe) => {
      if (re.relevance !== pe.relevance) return pe.relevance - re.relevance;
      if (re.language && pe.language) {
        if (C(re.language).supersetOf === pe.language)
          return 1;
        if (C(pe.language).supersetOf === re.language)
          return -1;
      }
      return 0;
    }), [ee, W] = K, oe = ee;
    return oe.secondBest = W, oe;
  }
  function h(E, O, S) {
    const P = O && n[O] || S;
    E.classList.add("hljs"), E.classList.add(`language-${P}`);
  }
  function z(E) {
    let O = null;
    const S = u(E);
    if (c(S)) return;
    if (se(
      "before:highlightElement",
      { el: E, language: S }
    ), E.dataset.highlighted) {
      console.log("Element previously highlighted. To highlight again, first unset `dataset.highlighted`.", E);
      return;
    }
    if (E.children.length > 0 && (s.ignoreUnescapedHTML || (console.warn("One of your code blocks includes unescaped HTML. This is a potentially serious security risk."), console.warn("https://github.com/highlightjs/highlight.js/wiki/security"), console.warn("The element with unescaped HTML:"), console.warn(E)), s.throwUnescapedHTML))
      throw new Kc(
        "One of your code blocks includes unescaped HTML.",
        E.innerHTML
      );
    O = E;
    const P = O.textContent, K = S ? p(P, { language: S, ignoreIllegals: !0 }) : m(P);
    E.innerHTML = K.value, E.dataset.highlighted = "yes", h(E, S, K.language), E.result = {
      language: K.language,
      // TODO: remove with version 11.0
      re: K.relevance,
      relevance: K.relevance
    }, K.secondBest && (E.secondBest = {
      language: K.secondBest.language,
      relevance: K.secondBest.relevance
    }), se("after:highlightElement", { el: E, result: K, text: P });
  }
  function v(E) {
    s = xa(s, E);
  }
  const x = () => {
    q(), it("10.6.0", "initHighlighting() deprecated.  Use highlightAll() now.");
  };
  function _() {
    q(), it("10.6.0", "initHighlightingOnLoad() deprecated.  Use highlightAll() now.");
  }
  let w = !1;
  function q() {
    function E() {
      q();
    }
    if (document.readyState === "loading") {
      w || window.addEventListener("DOMContentLoaded", E, !1), w = !0;
      return;
    }
    document.querySelectorAll(s.cssSelector).forEach(z);
  }
  function R(E, O) {
    let S = null;
    try {
      S = O(e);
    } catch (P) {
      if (at("Language definition for '{}' could not be registered.".replace("{}", E)), r)
        at(P);
      else
        throw P;
      S = o;
    }
    S.name || (S.name = E), t[E] = S, S.rawDefinition = O.bind(null, e), S.aliases && D(S.aliases, { languageName: E });
  }
  function k(E) {
    delete t[E];
    for (const O of Object.keys(n))
      n[O] === E && delete n[O];
  }
  function N() {
    return Object.keys(t);
  }
  function C(E) {
    return E = (E || "").toLowerCase(), t[E] || t[n[E]];
  }
  function D(E, { languageName: O }) {
    typeof E == "string" && (E = [E]), E.forEach((S) => {
      n[S.toLowerCase()] = O;
    });
  }
  function U(E) {
    const O = C(E);
    return O && !O.disableAutodetect;
  }
  function B(E) {
    E["before:highlightBlock"] && !E["before:highlightElement"] && (E["before:highlightElement"] = (O) => {
      E["before:highlightBlock"](
        Object.assign({ block: O.el }, O)
      );
    }), E["after:highlightBlock"] && !E["after:highlightElement"] && (E["after:highlightElement"] = (O) => {
      E["after:highlightBlock"](
        Object.assign({ block: O.el }, O)
      );
    });
  }
  function V(E) {
    B(E), a.push(E);
  }
  function Z(E) {
    const O = a.indexOf(E);
    O !== -1 && a.splice(O, 1);
  }
  function se(E, O) {
    const S = E;
    a.forEach(function(P) {
      P[S] && P[S](O);
    });
  }
  function J(E) {
    return it("10.7.0", "highlightBlock will be removed entirely in v12.0"), it("10.7.0", "Please use highlightElement now."), z(E);
  }
  Object.assign(e, {
    highlight: p,
    highlightAuto: m,
    highlightAll: q,
    highlightElement: z,
    // TODO: Remove with v12 API
    highlightBlock: J,
    configure: v,
    initHighlighting: x,
    initHighlightingOnLoad: _,
    registerLanguage: R,
    unregisterLanguage: k,
    listLanguages: N,
    getLanguage: C,
    registerAliases: D,
    autoDetection: U,
    inherit: xa,
    addPlugin: V,
    removePlugin: Z
  }), e.debugMode = function() {
    r = !1;
  }, e.safeMode = function() {
    r = !0;
  }, e.versionString = Hc, e.regex = {
    concat: rt,
    lookahead: Mr,
    either: Sn,
    optional: lc,
    anyNumberOfTimes: oc
  };
  for (const E in Et)
    typeof Et[E] == "object" && Tr(Et[E]);
  return Object.assign(e, Et), e;
}, dt = Jr({});
dt.newInstance = () => Jr({});
var Gc = dt;
dt.HighlightJS = dt;
dt.default = dt;
const Xc = /* @__PURE__ */ nc(Gc), qa = "[A-Za-z$_][0-9A-Za-z$_]*", Yc = [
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
], Vc = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], Wr = [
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
], Hr = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], Kr = [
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
], Qc = [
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
], eu = [].concat(
  Kr,
  Wr,
  Hr
);
function tu(e) {
  const t = e.regex, n = (S, { after: P }) => {
    const K = "</" + S[0].slice(1);
    return S.input.indexOf(K, P) !== -1;
  }, a = qa, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (S, P) => {
      const K = S[0].length + S.index, ee = S.input[K];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        ee === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        ee === ","
      ) {
        P.ignoreMatch();
        return;
      }
      ee === ">" && (n(S, { after: K }) || P.ignoreMatch());
      let W;
      const oe = S.input.substring(K);
      if (W = oe.match(/^\s*=/)) {
        P.ignoreMatch();
        return;
      }
      if ((W = oe.match(/^\s+extends\s+/)) && W.index === 0) {
        P.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: qa,
    keyword: Yc,
    literal: Vc,
    built_in: eu,
    "variable.language": Qc
  }, c = "[0-9](_?[0-9])*", u = `\\.(${c})`, p = "0|[1-9](_?[0-9])*|0[0-7]*[89][0-9]*", d = {
    className: "number",
    variants: [
      // DecimalLiteral
      { begin: `(\\b(${p})((${u})|\\.)?|(${u}))[eE][+-]?(${c})\\b` },
      { begin: `\\b(${p})\\b((${u})\\b|\\.)?|(${u})\\b` },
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
  }, h = {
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
  }, v = {
    className: "string",
    begin: "`",
    end: "`",
    contains: [
      e.BACKSLASH_ESCAPE,
      g
    ]
  }, _ = {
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
  }, w = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    h,
    z,
    v,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    d
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  g.contains = w.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(w)
  });
  const q = [].concat(_, g.contains), R = q.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(q)
    }
  ]), k = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: s,
    contains: R
  }, N = {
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
  }, C = {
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
        ...Wr,
        ...Hr
      ]
    }
  }, D = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, U = {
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
    contains: [k],
    illegal: /%/
  }, B = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function V(S) {
    return t.concat("(?!", S.join("|"), ")");
  }
  const Z = {
    match: t.concat(
      /\b/,
      V([
        ...Kr,
        "super",
        "import"
      ].map((S) => `${S}\\s*\\(`)),
      a,
      t.lookahead(/\s*\(/)
    ),
    className: "title.function",
    relevance: 0
  }, se = {
    begin: t.concat(/\./, t.lookahead(
      t.concat(a, /(?![0-9A-Za-z$_(])/)
    )),
    end: a,
    excludeBegin: !0,
    keywords: "prototype",
    className: "property",
    relevance: 0
  }, J = {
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
      k
    ]
  }, E = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", O = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(E)
    ],
    keywords: "async",
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      k
    ]
  };
  return {
    name: "JavaScript",
    aliases: ["js", "jsx", "mjs", "cjs"],
    keywords: s,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: R, CLASS_REFERENCE: C },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      D,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      h,
      z,
      v,
      _,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      d,
      C,
      {
        scope: "attr",
        match: a + t.lookahead(":"),
        relevance: 0
      },
      O,
      {
        // "value" container
        begin: "(" + e.RE_STARTERS_RE + "|\\b(case|return|throw)\\b)\\s*",
        keywords: "return throw case",
        relevance: 0,
        contains: [
          _,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: E,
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
      U,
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
          k,
          e.inherit(e.TITLE_MODE, { begin: a, className: "title.function" })
        ]
      },
      // catch ... so it won't trigger the property rule below
      {
        match: /\.\.\./,
        relevance: 0
      },
      se,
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
        contains: [k]
      },
      Z,
      B,
      N,
      J,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
const It = "[A-Za-z$_][0-9A-Za-z$_]*", Zr = [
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
], Gr = [
  "true",
  "false",
  "null",
  "undefined",
  "NaN",
  "Infinity"
], Xr = [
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
], Yr = [
  "Error",
  "EvalError",
  "InternalError",
  "RangeError",
  "ReferenceError",
  "SyntaxError",
  "TypeError",
  "URIError"
], Vr = [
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
], Qr = [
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
], ei = [].concat(
  Vr,
  Xr,
  Yr
);
function nu(e) {
  const t = e.regex, n = (S, { after: P }) => {
    const K = "</" + S[0].slice(1);
    return S.input.indexOf(K, P) !== -1;
  }, a = It, r = {
    begin: "<>",
    end: "</>"
  }, i = /<[A-Za-z0-9\\._:-]+\s*\/>/, o = {
    begin: /<[A-Za-z0-9\\._:-]+/,
    end: /\/[A-Za-z0-9\\._:-]+>|\/>/,
    /**
     * @param {RegExpMatchArray} match
     * @param {CallbackResponse} response
     */
    isTrulyOpeningTag: (S, P) => {
      const K = S[0].length + S.index, ee = S.input[K];
      if (
        // HTML should not include another raw `<` inside a tag
        // nested type?
        // `<Array<Array<number>>`, etc.
        ee === "<" || // the , gives away that this is not HTML
        // `<T, A extends keyof T, V>`
        ee === ","
      ) {
        P.ignoreMatch();
        return;
      }
      ee === ">" && (n(S, { after: K }) || P.ignoreMatch());
      let W;
      const oe = S.input.substring(K);
      if (W = oe.match(/^\s*=/)) {
        P.ignoreMatch();
        return;
      }
      if ((W = oe.match(/^\s+extends\s+/)) && W.index === 0) {
        P.ignoreMatch();
        return;
      }
    }
  }, s = {
    $pattern: It,
    keyword: Zr,
    literal: Gr,
    built_in: ei,
    "variable.language": Qr
  }, c = "[0-9](_?[0-9])*", u = `\\.(${c})`, p = "0|[1-9](_?[0-9])*|0[0-7]*[89][0-9]*", d = {
    className: "number",
    variants: [
      // DecimalLiteral
      { begin: `(\\b(${p})((${u})|\\.)?|(${u}))[eE][+-]?(${c})\\b` },
      { begin: `\\b(${p})\\b((${u})\\b|\\.)?|(${u})\\b` },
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
  }, h = {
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
  }, v = {
    className: "string",
    begin: "`",
    end: "`",
    contains: [
      e.BACKSLASH_ESCAPE,
      g
    ]
  }, _ = {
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
  }, w = [
    e.APOS_STRING_MODE,
    e.QUOTE_STRING_MODE,
    m,
    h,
    z,
    v,
    // Skip numbers when they are part of a variable name
    { match: /\$\d+/ },
    d
    // This is intentional:
    // See https://github.com/highlightjs/highlight.js/issues/3288
    // hljs.REGEXP_MODE
  ];
  g.contains = w.concat({
    // we need to pair up {} inside our subst to prevent
    // it from ending too early by matching another }
    begin: /\{/,
    end: /\}/,
    keywords: s,
    contains: [
      "self"
    ].concat(w)
  });
  const q = [].concat(_, g.contains), R = q.concat([
    // eat recursive parens in sub expressions
    {
      begin: /(\s*)\(/,
      end: /\)/,
      keywords: s,
      contains: ["self"].concat(q)
    }
  ]), k = {
    className: "params",
    // convert this to negative lookbehind in v12
    begin: /(\s*)\(/,
    // to match the parms with
    end: /\)/,
    excludeBegin: !0,
    excludeEnd: !0,
    keywords: s,
    contains: R
  }, N = {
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
  }, C = {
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
        ...Xr,
        ...Yr
      ]
    }
  }, D = {
    label: "use_strict",
    className: "meta",
    relevance: 10,
    begin: /^\s*['"]use (strict|asm)['"]/
  }, U = {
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
    contains: [k],
    illegal: /%/
  }, B = {
    relevance: 0,
    match: /\b[A-Z][A-Z_0-9]+\b/,
    className: "variable.constant"
  };
  function V(S) {
    return t.concat("(?!", S.join("|"), ")");
  }
  const Z = {
    match: t.concat(
      /\b/,
      V([
        ...Vr,
        "super",
        "import"
      ].map((S) => `${S}\\s*\\(`)),
      a,
      t.lookahead(/\s*\(/)
    ),
    className: "title.function",
    relevance: 0
  }, se = {
    begin: t.concat(/\./, t.lookahead(
      t.concat(a, /(?![0-9A-Za-z$_(])/)
    )),
    end: a,
    excludeBegin: !0,
    keywords: "prototype",
    className: "property",
    relevance: 0
  }, J = {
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
      k
    ]
  }, E = "(\\([^()]*(\\([^()]*(\\([^()]*\\)[^()]*)*\\)[^()]*)*\\)|" + e.UNDERSCORE_IDENT_RE + ")\\s*=>", O = {
    match: [
      /const|var|let/,
      /\s+/,
      a,
      /\s*/,
      /=\s*/,
      /(async\s*)?/,
      // async is optional
      t.lookahead(E)
    ],
    keywords: "async",
    className: {
      1: "keyword",
      3: "title.function"
    },
    contains: [
      k
    ]
  };
  return {
    name: "JavaScript",
    aliases: ["js", "jsx", "mjs", "cjs"],
    keywords: s,
    // this will be extended by TypeScript
    exports: { PARAMS_CONTAINS: R, CLASS_REFERENCE: C },
    illegal: /#(?![$_A-z])/,
    contains: [
      e.SHEBANG({
        label: "shebang",
        binary: "node",
        relevance: 5
      }),
      D,
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE,
      m,
      h,
      z,
      v,
      _,
      // Skip numbers when they are part of a variable name
      { match: /\$\d+/ },
      d,
      C,
      {
        scope: "attr",
        match: a + t.lookahead(":"),
        relevance: 0
      },
      O,
      {
        // "value" container
        begin: "(" + e.RE_STARTERS_RE + "|\\b(case|return|throw)\\b)\\s*",
        keywords: "return throw case",
        relevance: 0,
        contains: [
          _,
          e.REGEXP_MODE,
          {
            className: "function",
            // we have to count the parens to make sure we actually have the
            // correct bounding ( ) before the =>.  There could be any number of
            // sub-expressions inside also surrounded by parens.
            begin: E,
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
      U,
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
          k,
          e.inherit(e.TITLE_MODE, { begin: a, className: "title.function" })
        ]
      },
      // catch ... so it won't trigger the property rule below
      {
        match: /\.\.\./,
        relevance: 0
      },
      se,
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
        contains: [k]
      },
      Z,
      B,
      N,
      J,
      {
        match: /\$[(.]/
        // relevance booster for a pattern common to JS libs: `$(something)` and `$.something`
      }
    ]
  };
}
function au(e) {
  const t = e.regex, n = nu(e), a = It, r = [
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
  ], u = {
    $pattern: It,
    keyword: Zr.concat(c),
    literal: Gr,
    built_in: ei.concat(r),
    "variable.language": Qr
  }, p = {
    className: "meta",
    begin: "@" + a
  }, d = (z, v, x) => {
    const _ = z.contains.findIndex((w) => w.label === v);
    if (_ === -1)
      throw new Error("can not find mode to replace");
    z.contains.splice(_, 1, x);
  };
  Object.assign(n.keywords, u), n.exports.PARAMS_CONTAINS.push(p);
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
    p,
    i,
    o,
    m
    // Added for optional property assignment highlighting
  ]), d(n, "shebang", e.SHEBANG()), d(n, "use_strict", s);
  const h = n.contains.find((z) => z.label === "func.def");
  return h.relevance = 0, Object.assign(n, {
    name: "TypeScript",
    aliases: [
      "ts",
      "tsx",
      "mts",
      "cts"
    ]
  }), n;
}
function ru(e) {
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
const iu = (e) => ({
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
}), su = [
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
], ou = [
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
], lu = [
  ...su,
  ...ou
], cu = [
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
].sort().reverse(), uu = [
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
].sort().reverse(), du = [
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
].sort().reverse(), hu = [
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
function pu(e) {
  const t = e.regex, n = iu(e), a = { begin: /-(webkit|moz|ms|o)-(?=[a-z])/ }, r = "and or not only", i = /@-?\w[\w]*(-\w+)*/, o = "[a-zA-Z-][a-zA-Z0-9_-]*", s = [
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
          { begin: ":(" + uu.join("|") + ")" },
          { begin: ":(:)?(" + du.join("|") + ")" }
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
        begin: "\\b(" + hu.join("|") + ")\\b"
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
              attribute: cu.join(" ")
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
        begin: "\\b(" + lu.join("|") + ")\\b"
      }
    ]
  };
}
function fu(e) {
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
  }), s = e.inherit(e.APOS_STRING_MODE, { className: "string" }), c = e.inherit(e.QUOTE_STRING_MODE, { className: "string" }), u = {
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
        contains: [u],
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
        contains: [u],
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
            starts: u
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
function gu(e) {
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
  }, u = {
    className: "subst",
    begin: /\{/,
    end: /\}/,
    keywords: s,
    illegal: /#/
  }, p = {
    begin: /\{\{/,
    relevance: 0
  }, d = {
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
          p,
          u
        ]
      },
      {
        begin: /([fF][rR]|[rR][fF]|[fF])"""/,
        end: /"""/,
        contains: [
          e.BACKSLASH_ESCAPE,
          c,
          p,
          u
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
          p,
          u
        ]
      },
      {
        begin: /([fF][rR]|[rR][fF]|[fF])"/,
        end: /"/,
        contains: [
          e.BACKSLASH_ESCAPE,
          p,
          u
        ]
      },
      e.APOS_STRING_MODE,
      e.QUOTE_STRING_MODE
    ]
  }, g = "[0-9](_?[0-9])*", m = `(\\b(${g}))?\\.(${g})|\\b(${g})\\.`, h = `\\b|${a.join("|")}`, z = {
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
        begin: `(\\b(${g})|(${m}))[eE][+-]?(${g})[jJ]?(?=${h})`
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
        begin: `\\b([1-9](_?[0-9])*|0+(_?0)*)[lLjJ]?(?=${h})`
      },
      {
        begin: `\\b0[bB](_?[01])+[lL]?(?=${h})`
      },
      {
        begin: `\\b0[oO](_?[0-7])+[lL]?(?=${h})`
      },
      {
        begin: `\\b0[xX](_?[0-9a-fA-F])+[lL]?(?=${h})`
      },
      // imagnumber (digitpart-based)
      // https://docs.python.org/3.9/reference/lexical_analysis.html#imaginary-literals
      {
        begin: `\\b(${g})[jJ](?=${h})`
      }
    ]
  }, v = {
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
  }, x = {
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
          d,
          e.HASH_COMMENT_MODE
        ]
      }
    ]
  };
  return u.contains = [
    d,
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
      d,
      v,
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
        contains: [x]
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
          x,
          d
        ]
      }
    ]
  };
}
function mu(e) {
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
  }, u = {
    className: "string",
    begin: /'/,
    end: /'/
  }, p = {
    match: /\\'/
  }, d = {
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
  }), h = {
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
  ], v = [
    "true",
    "false"
  ], x = { match: /(\/[a-z._-]+)+/ }, _ = [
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
  ], w = [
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
  ], q = [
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
      literal: v,
      built_in: [
        ..._,
        ...w,
        // Shell modifiers
        "set",
        "shopt",
        ...q,
        ...R
      ]
    },
    contains: [
      m,
      // to catch known shells and boost relevancy
      e.SHEBANG(),
      // to catch unknown shells but still highlight the shebang
      h,
      d,
      i,
      o,
      x,
      s,
      c,
      u,
      p,
      n
    ]
  };
}
function bu(e) {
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
  }, h = {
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
  }, v = [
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
    h,
    z,
    i,
    o
  ], x = [...v];
  return x.pop(), x.push(s), m.contains = x, {
    name: "YAML",
    case_insensitive: !0,
    aliases: ["yml"],
    contains: v
  };
}
function vu(e) {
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
  ], u = [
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
  ], p = [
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
  ], d = [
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
  ], m = p, h = [
    ...u,
    ...c
  ].filter((R) => !p.includes(R)), z = {
    scope: "variable",
    match: /@[a-z0-9][a-z0-9_]*/
  }, v = {
    scope: "operator",
    match: /[-+*/=%^~]|&&?|\|\|?|!=?|<(?:=>?|<|>)?|>[>=]?/,
    relevance: 0
  }, x = {
    match: t.concat(/\b/, t.either(...m), /\s*\(/),
    relevance: 0,
    keywords: { built_in: m }
  };
  function _(R) {
    return t.concat(
      /\b/,
      t.either(...R.map((k) => k.replace(/\s+/, "\\s+"))),
      /\b/
    );
  }
  const w = {
    scope: "keyword",
    match: _(g),
    relevance: 0
  };
  function q(R, {
    exceptions: k,
    when: N
  } = {}) {
    const C = N;
    return k = k || [], R.map((D) => D.match(/\|\d+$/) || k.includes(D) ? D : C(D) ? `${D}|0` : D);
  }
  return {
    name: "SQL",
    case_insensitive: !0,
    // does not include {} or HTML tags `</`
    illegal: /[{}]|<\//,
    keywords: {
      $pattern: /\b[\w\.]+/,
      keyword: q(h, { when: (R) => R.length < 3 }),
      literal: i,
      type: s,
      built_in: d
    },
    contains: [
      {
        scope: "type",
        match: _(o)
      },
      w,
      x,
      z,
      a,
      r,
      e.C_NUMBER_MODE,
      e.C_BLOCK_COMMENT_MODE,
      n,
      v
    ]
  };
}
function zu(e) {
  const t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map(), r = (i, o, s) => {
    const c = o.toLowerCase(), u = i.get(c);
    i.set(c, u === void 0 || (u == null ? void 0 : u.path) === s.path ? s : null);
  };
  for (const i of e) {
    const o = i.path.replace(/\.md$/i, "");
    r(t, o, i), r(n, o.slice(o.lastIndexOf("/") + 1), i), r(a, i.title.trim(), i);
  }
  return (i) => {
    const o = i.trim(), s = o.includes("/") || /\.md$/i.test(o), c = o.replace(/^\//, "").replace(/\.md$/i, "").toLowerCase();
    if (!c || c.split("/").some((p) => !p || p === "." || p === "..")) return null;
    if (s) return t.get(c) ?? null;
    const u = a.get(c);
    return u === void 0 ? n.get(c) ?? null : u;
  };
}
const ku = /^\[\[([^\[\]\r\n]{1,256})\]\]/;
function xu(e) {
  e.inline.ruler.after("image", "wikilink", (t, n) => {
    if (n || t.linkLevel || !t.src.startsWith("[[", t.pos)) return !1;
    const a = ku.exec(t.src.slice(t.pos, Math.min(t.posMax, t.pos + 260)));
    if (!a) return !1;
    const r = a[1].indexOf("|"), i = (r < 0 ? a[1] : a[1].slice(0, r)).trim();
    if (!i) return !1;
    const o = t.env.resolveWikilink, s = o == null ? void 0 : o(i), c = t.push("wikilink", "", 0);
    if (c.content = a[0], s) {
      const u = r < 0 ? "" : a[1].slice(r + 1).trim();
      c.content = u || (i.includes("/") || /\.md$/i.test(i) ? s.title : i), c.attrSet("data-note-path", s.path);
    }
    return t.pos += a[0].length, !0;
  }), e.renderer.rules.wikilink = (t, n) => {
    const a = t[n], r = e.utils.escapeHtml(a.content), i = a.attrGet("data-note-path");
    return typeof i == "string" ? `<button type="button" class="qz-wikilink" data-note-path="${e.utils.escapeHtml(i)}">${r}</button>` : r;
  };
}
const mn = Xc.newInstance();
for (const [e, t] of Object.entries({ javascript: tu, typescript: au, json: ru, css: pu, xml: fu, python: gu, bash: mu, yaml: bu, sql: vu }))
  mn.registerLanguage(e, t);
const $e = new tc({ html: !1, highlight: (e, t) => e.length <= 32768 && mn.getLanguage(t) ? mn.highlight(e, { language: t, ignoreIllegals: !0 }).value : "" });
xu($e);
$e.validateLink = (e) => /^(https?:\/\/|mailto:)/i.test(e);
$e.renderer.rules.image = (e, t) => `<span class="qz-note-image">[image: ${$e.utils.escapeHtml(e[t].content || "image")}]</span>`;
$e.renderer.rules.link_open = (e, t, n, a, r) => (e[t].attrSet("target", "_blank"), e[t].attrSet("rel", "noopener noreferrer nofollow"), r.renderToken(e, t, n));
$e.renderer.rules.note_task = (e, t, n, a, r) => r.renderToken(e, t, n) + " ";
$e.core.ruler.push("note_tasks", (e) => {
  const { tokens: t, env: n } = e, a = typeof n.lineOffset == "number" ? n.lineOffset : 0, r = e.src.split(`
`);
  for (let i = 0; i < t.length; i++) {
    const o = t[i];
    if (o.type !== "list_item_open" || !o.map) continue;
    const s = o.map[0], c = /^[ \t]*- \[([ x])\] (.*)$/.exec(r[s] || "");
    if (!c) continue;
    const u = t[i + 1], p = t[i + 2], d = p == null ? void 0 : p.children, g = d == null ? void 0 : d[0], m = `[${c[1]}]`;
    if ((u == null ? void 0 : u.type) !== "paragraph_open" || (p == null ? void 0 : p.type) !== "inline" || !d || (g == null ? void 0 : g.type) !== "text" || g.content !== m && !g.content.startsWith(`${m} `)) continue;
    const h = new e.Token("note_task", "input", 0);
    h.attrSet("type", "checkbox"), h.attrSet("class", "qz-note-task-checkbox"), h.attrSet("data-note-task-line", String(s + a)), h.attrSet("aria-label", c[2].trim() || "Task"), n.editable || h.attrSet("disabled", "");
    const z = c[1] === "x";
    z && h.attrSet("checked", ""), o.attrJoin("class", z ? "qz-note-task qz-note-task-completed" : "qz-note-task"), g.content = g.content.slice(4);
    const v = new e.Token("span_open", "span", 1);
    v.attrSet("class", "qz-note-task-text"), d.unshift(h, v), d.push(new e.Token("span_close", "span", -1));
  }
});
function wu(e, t, n = {}) {
  let a = e, r = 0;
  const i = /^---[ \t]*\n/.exec(e);
  if (i) {
    const p = /^---[ \t]*(?:\n|$)/gm;
    p.lastIndex = i[0].length, p.test(e) && (r = (e.slice(0, p.lastIndex).match(/\n/g) || []).length, a = e.slice(p.lastIndex));
  }
  const o = { resolveWikilink: t, editable: n.editable === !0, lineOffset: r }, s = $e.parse(a, o), c = a.split(`
`), u = [];
  for (let p = 0; p < s.length; ) {
    const d = p, g = s[p++];
    if (g.nesting === 1) {
      let z = 1;
      for (; p < s.length && z > 0; ) z += s[p++].nesting;
    }
    const m = g.map, h = { html: $e.renderer.render(s.slice(d, p), $e.options, o) };
    if (m) {
      let z = m[1];
      for (; z > m[0] + 1 && /^[ \t]*$/.test(c[z - 1] ?? ""); ) z--;
      h.start = m[0] + r, h.end = z + r;
    }
    u.push(h);
  }
  return u;
}
function qu(e) {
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
function bn(e) {
  const t = e.content.startsWith("\uFEFF") ? "\uFEFF" : "", n = e.content.slice(t.length), a = n.replace(/\r\n/g, ""), r = a.length !== n.length, i = a.includes("\r") || r && a.includes(`
`) ? "mixed" : r ? `\r
` : `
`;
  return { source: e, text: n.replace(/\r\n?/g, `
`), bom: t, lineEnding: i };
}
function ti(e) {
  return e.lineEnding === "mixed" ? e.source.content : e.bom + (e.lineEnding === `\r
` ? e.text.replace(/\n/g, `\r
`) : e.text);
}
function ni(e, t, n) {
  const a = e.split(`
`);
  if (!Number.isInteger(t) || !Number.isInteger(n) || t < 0 || n <= t || n > a.length) return null;
  let r = 0;
  for (let o = 0; o < t; o++) r += a[o].length + 1;
  let i = r + a[t].length;
  for (let o = t + 1; o < n; o++) i += 1 + a[o].length;
  return { from: r, to: i };
}
function yu(e, t, n) {
  const a = ni(e, t, t + 1);
  if (!a) return e;
  const r = /^([ \t]*- \[)( |x)(\] )/.exec(e.slice(a.from, a.to));
  if (!r) return e;
  const i = a.from + r[1].length;
  return e.slice(0, i) + (n ? "x" : " ") + e.slice(i + 1);
}
const st = { lastNote: null, expanded: [], limit: 500, pinned: [] }, _u = { color: "theme", emoji: "" }, Cu = {
  appearance: Ga,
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
}, Eu = {
  narrow: "Narrow",
  standard: "Standard",
  wide: "Wide",
  full: "Full width"
}, ya = ["chat", "tasks", "todos", "notes", "settings"];
function Te(e) {
  return e && typeof e == "object" && !Array.isArray(e) ? e : {};
}
function Se(e, t, n) {
  return t.includes(e) ? e : n;
}
function Mn(e) {
  return typeof e == "number" && Number.isSafeInteger(e) && e > 0 ? e : null;
}
function ai(e) {
  const t = Te(e);
  return {
    headingColor: Ye(t.headingColor),
    headingLines: Xa(t.headingLines),
    lineColor: Ye(t.lineColor)
  };
}
function _a(e, t) {
  return Object.fromEntries(Object.entries(Te(e)).filter(([n]) => /^[1-9]\d*$/.test(n) && Mn(Number(n)) !== null).map(([n, a]) => [n, t(Te(a))]));
}
const ri = (e) => typeof e == "string" && e.length > 0 && (e.length <= 1024 || Array.from(e).length <= 1024), Ca = (e) => Array.isArray(e) ? [...new Set(e.filter(ri))] : [], Ea = (e) => Se(e, ["all", "workspace"], "all"), Ra = (e) => Se(e, ["open", "done", "all"], "open");
function ii(e) {
  return Array.from(e.replace(/[\u0000-\u001f\u007f]/g, "").trim()).slice(0, 8).join("");
}
function Ru(e) {
  return Object.fromEntries(Object.entries(Te(e)).flatMap(([t, n]) => {
    const { key: a, path: r, context: i } = Te(n);
    return !/^[0-9a-f]{32}$/.test(t) || typeof a != "string" || typeof r != "string" || typeof i != "string" || i.length > 64 ? [] : a !== "" && !(new RegExp(`^quartizo-w${t}-[0-9a-z]+-[0-9a-z]{6}$`).test(a) && r !== "") ? [] : [[t, { key: a, path: r, context: i }]];
  }));
}
function Bt(e) {
  const t = Te(e), n = Te(t.boardFields), a = Ye(t.accent);
  return {
    appearance: ai(t.appearance),
    accent: a === "accent" ? "theme" : a,
    highContrast: t.highContrast === !0,
    largerInterfaceText: t.largerInterfaceText === !0,
    motion: Se(t.motion, ["system", "reduced"], "system"),
    startOn: Se(t.startOn, ["last", ...ya], "chat"),
    lastTab: Se(t.lastTab, ya, "tasks"),
    workspaceId: Mn(t.workspaceId),
    noteView: Se(t.noteView, ["rendered", "raw"], "rendered"),
    noteWidth: Se(t.noteWidth, ["narrow", "standard", "wide", "full"], "standard"),
    noteTextSize: Se(t.noteTextSize, ["small", "medium", "large"], "medium"),
    rawTextSize: Se(t.rawTextSize, ["small", "medium", "large"], "medium"),
    noteLineHeight: Se(t.noteLineHeight, ["compact", "normal", "relaxed"], "normal"),
    noteFont: Se(t.noteFont, ["theme", "mono"], "theme"),
    noteFolders: _a(t.noteFolders, (r) => ({
      lastNote: ri(r.lastNote) ? r.lastNote : null,
      expanded: Ca(r.expanded),
      limit: typeof r.limit == "number" && Number.isSafeInteger(r.limit) ? Math.min(5e4, Math.max(st.limit, r.limit)) : st.limit,
      pinned: Ca(r.pinned)
    })),
    folderAppearance: _a(t.folderAppearance, (r) => ({
      color: Ye(r.color),
      emoji: typeof r.emoji == "string" ? ii(r.emoji) : ""
    })),
    boardDensity: Se(t.boardDensity, ["comfortable", "compact"], "comfortable"),
    boardFields: { progress: n.progress !== !1, path: n.path !== !1, badges: n.badges !== !1 },
    hideEmptyLanes: t.hideEmptyLanes === !0,
    laneSort: Object.fromEntries(Object.entries(Te(t.laneSort)).filter(([r]) => /^\d+:[a-z][a-z0-9_]{0,31}$/.test(r)).map(([r, i]) => [r, Se(i, ["manual", "title"], "manual")])),
    todoScope: Ea(t.todoScope),
    todoState: Ra(t.todoState),
    todoFilters: Array.isArray(t.todoFilters) ? t.todoFilters.flatMap((r) => {
      const i = Te(r);
      return typeof i.name != "string" || !i.name.trim() ? [] : [{
        name: i.name.trim().slice(0, 40),
        scope: Ea(i.scope),
        state: Ra(i.state),
        search: typeof i.search == "string" ? i.search.slice(0, 200) : ""
      }];
    }).slice(0, 20) : [],
    conversations: Ru(t.conversations)
  };
}
function Na(e) {
  const t = Te(e), n = Bt(t);
  return Object.fromEntries(Object.entries(n).filter(([a]) => Object.hasOwn(t, a)));
}
const si = "quartizo-preferences-v1";
function At(e) {
  var t;
  try {
    return ((t = Ja()) == null ? void 0 : t.getItem(e)) ?? null;
  } catch {
    return null;
  }
}
function Aa(e) {
  try {
    return JSON.parse(At(e) ?? "null");
  } catch {
    return null;
  }
}
function an(e) {
  const { startOn: t, ...n } = Te(e);
  return t === void 0 || t === "last" ? n : { ...n, startOn: t };
}
function Nu() {
  const e = Aa(si);
  if (e && typeof e == "object") {
    const { chatStartMigrated: o, ...s } = Te(e), { values: c, pending: u, legacy: p } = o === !0 ? s : { values: an(s.values), pending: an(s.pending), legacy: an(s.legacy) };
    return { values: Bt(c), pending: Na(u), legacy: Na(p) };
  }
  const t = {}, n = Aa("quartizo-notes-appearance"), a = At("quartizo-notes-view"), r = At("quartizo-notes-full-width"), i = Mn(Number(At("quartizo:workspace")));
  return n && (t.appearance = ai(n)), (a === "raw" || a === "rendered") && (t.noteView = a), (r === "true" || r === "false") && (t.noteWidth = r === "true" ? "full" : "standard"), i !== null && (t.workspaceId = i), { values: { ...Cu, ...t }, pending: {}, legacy: t };
}
function Da(e) {
  try {
    const t = Ja();
    return t ? (t.setItem(si, JSON.stringify({ ...e, chatStartMigrated: !0 })), !0) : !1;
  } catch {
    return !1;
  }
}
function rn(e) {
  return e && (e.conflict || ti(e) !== e.source.content) ? e : void 0;
}
function vn(e) {
  return `${e.workspaceId}:${e.path}`;
}
function Au(e, t) {
  const [n, a] = T(() => /* @__PURE__ */ new Map()), r = ae(n), i = ae(/* @__PURE__ */ new Map());
  function o(p, d) {
    const g = new Map(r.current);
    g.set(p, d(g.get(p) ?? {})), r.current = g, a(g);
  }
  function s(p, d, g) {
    var m;
    g !== void 0 && (((m = r.current.get(p)) == null ? void 0 : m.draft) ?? null) !== g || o(p, (h) => {
      const z = h.draft ?? h.saved, v = d && z ? { ...d, source: z.source, conflict: z.conflict } : d ?? void 0;
      return { ...h, draft: h.saving ? v : rn(v), didSave: !1, failure: d ? h.failure : void 0 };
    });
  }
  function c(p, d) {
    var g;
    d && ((g = r.current.get(p)) == null ? void 0 : g.saved) === d && o(p, (m) => ({ ...m, saved: void 0 }));
  }
  async function u(p) {
    var z, v;
    const d = vn(p), g = (z = r.current.get(d)) == null ? void 0 : z.draft;
    if (!g || g.conflict || g.lineEnding === "mixed") return;
    const m = i.current.get(d);
    if (m) {
      m.next = g;
      return;
    }
    const h = { next: g };
    i.current.set(d, h), o(d, (x) => ({ ...x, saving: !0, didSave: !1, failure: void 0 }));
    try {
      let x;
      for (; x = h.next; ) {
        h.next = void 0;
        const _ = ti(x);
        if (_ === x.source.content) continue;
        const w = await Ee(is(e, p.workspaceId, p.path, _, x.source.hash)), q = bn({ ...w, content: _ }), R = (v = i.current.get(d)) == null ? void 0 : v.next;
        R && (h.next = { ...R, source: q.source }), o(d, (k) => ({
          ...k,
          saved: q,
          draft: rn(k.draft && { ...k.draft, source: q.source }),
          didSave: !0
        })), t();
      }
    } catch (x) {
      const _ = De(x);
      o(d, (w) => _.code === "conflict" && w.draft ? { ...w, draft: { ...w.draft, conflict: !0 } } : { ...w, failure: _ });
    } finally {
      i.current.delete(d), o(d, (x) => ({ ...x, saving: !1, draft: rn(x.draft) }));
    }
  }
  return { edits: n, edit: s, loaded: c, save: u };
}
const Du = 3e3, Su = typeof navigator < "u" && /Mac|iPhone|iPad/.test(navigator.platform), sn = [], zn = 25, Tu = 5e4;
function Sa(e, t) {
  const n = t.split("/").slice(0, -1), a = n.map((r, i) => `${n.slice(0, i + 1).join("/")}/`);
  return [...e.filter((r) => !a.includes(r)), ...a].slice(-50);
}
function Fu(e, t, n) {
  const a = wn(), [r, i] = T(null), [o, s] = T(null), [c, u] = T(null), [p, d] = T(0);
  ue(() => {
    if (!t || !a) return;
    let m = !1, h, z, v;
    const x = async () => {
      try {
        const _ = await Ee(Lt(e));
        if (m) return;
        const w = _.workspaces.filter((k) => k.workspace.companion), q = JSON.stringify(w);
        v !== q && (i(w), v = q);
        const R = w.find((k) => k.workspace.id === n);
        if (!_.available) throw new Error(_.error ?? "The Markdown index is unavailable.");
        if (R) {
          const k = `${R.workspace.id}:${R.index.indexedAt ?? ""}`;
          if (k !== z) {
            const N = await Ee(ns(e, R.workspace.id));
            if (m) return;
            s({ workspaceId: R.workspace.id, notes: N.notes }), z = k;
          }
        } else
          s(null);
        u(null);
      } catch (_) {
        m || u(De(_));
      } finally {
        m || (h = setTimeout(x, Du));
      }
    };
    return x(), () => {
      m = !0, clearTimeout(h);
    };
  }, [t, e, p, a, n]);
  const g = r == null ? void 0 : r.find((m) => m.workspace.id === n);
  return {
    current: g,
    failure: c,
    workspaces: r,
    notes: g && (o == null ? void 0 : o.workspaceId) === g.workspace.id ? o.notes : null,
    refresh: () => d((m) => m + 1),
    visible: a
  };
}
function Mu({ api: e, active: t, workspaceId: n, request: a, preferences: r, onPreferencesChange: i, onSettings: o, onAskChat: s, onUnsavedChange: c }) {
  var A;
  const [u, p] = T(null), [d, g] = T(""), [m, h] = T(!1), [z, v] = T(""), [x, _] = T(null), [w, q] = T(!1), R = ae(!1), { workspaces: k, current: N, notes: C, failure: D, refresh: U, visible: B } = Fu(e, t, n), { edits: V, edit: Z, loaded: se, save: J } = Au(e, U), E = [...V].filter(([, y]) => y.draft || y.saving).map(([y]) => y).join(`
`);
  ue(() => c(new Set(E ? E.split(`
`) : [])), [c, E]);
  const O = ae(null), S = ae(null), P = ae(null), K = ae(null), ee = ae(r.noteFolders), W = ae(n), oe = ae("standard"), re = r.noteFolders[String(n)] ?? st, { limit: pe } = re, M = Be(() => new Set(re.pinned), [re.pinned]), ce = Be(() => new Set(re.expanded), [re.expanded]), le = fi(d.trim().toLowerCase()), F = Be(() => le ? (C ?? sn).filter((y) => y.title.toLowerCase().includes(le) || y.path.toLowerCase().includes(le)) : C ?? sn, [C, le]), X = Be(() => F.filter((y) => M.has(y.path)), [F, M]), me = Be(() => F.filter((y) => !M.has(y.path)), [F, M]), Me = Be(() => qu(me.slice(0, pe)), [me, pe]), ie = (A = N == null ? void 0 : N.index.writeBlocked) == null ? void 0 : A.message;
  kn(() => {
    ee.current = r.noteFolders, W.current = n, r.noteWidth !== "full" && (oe.current = r.noteWidth);
  }, [r.noteFolders, r.noteWidth, n]);
  const qe = je((y, b) => {
    const L = ee.current[y] ?? st, Y = b(L);
    ee.current = { ...ee.current, [y]: Y }, i({ noteFolders: { [y]: Y } });
  }, [i]), de = je((y, b = !1) => {
    p(b ? vn(y) : null), qe(y.workspaceId, (L) => ({
      ...L,
      lastNote: y.path,
      expanded: Sa(L.expanded, y.path)
    }));
  }, [qe]);
  if (ue(() => {
    g(""), h(!1), v(""), _(null), p(null);
  }, [n]), ue(() => {
    !t || !a || a.workspaceId !== n || a === K.current || (K.current = a, de(a), g(""), h(!1));
  }, [t, a, de, n]), ue(() => {
    var y;
    m && ((y = S.current) == null || y.focus());
  }, [m]), ue(() => {
    if (!t || !N) return;
    const y = (b) => {
      var Y, te, Q, he;
      if (b.defaultPrevented || b.isComposing || b.altKey) return;
      const L = b.target instanceof Element ? b.target : null;
      if (!(L && L !== document.body && !((te = (Y = O.current) == null ? void 0 : Y.closest(".qz-app")) != null && te.contains(L)))) {
        if (b.key === "/" && !b.metaKey && !b.ctrlKey) {
          if (L != null && L.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
          b.preventDefault(), (Q = P.current) == null || Q.focus();
        }
        !b.shiftKey && b.key.toLowerCase() === "n" && (b.metaKey || b.ctrlKey) && !w && !ie && (b.preventDefault(), h(!0), _(null), (he = S.current) == null || he.focus());
      }
    };
    return document.addEventListener("keydown", y), () => document.removeEventListener("keydown", y);
  }, [t, w, N, ie]), !k) return D ? /* @__PURE__ */ l(we, { failure: D }) : /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading folders…" });
  if (!N) return /* @__PURE__ */ f("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l(we, { failure: D }),
    /* @__PURE__ */ f("div", { className: "qz-empty", children: [
      /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "folder" }) }),
      /* @__PURE__ */ l("h2", { children: "Connect a notes folder" }),
      /* @__PURE__ */ l("p", { children: "Add a folder of Markdown files in Settings to browse and edit your notes." }),
      /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "primary", onClick: o, children: "Open Settings" })
    ] })
  ] });
  const ke = N.workspace.id, ge = re.lastNote ? { workspaceId: ke, path: re.lastNote } : null, G = ge ? vn(ge) : "", Ne = (y) => de({ workspaceId: ke, path: y }), $ = r.folderAppearance[ke], H = $ && Ge($.color), fe = Cn(N.index), ve = (y) => qe(ke, (b) => ({
    ...b,
    expanded: b.expanded.includes(y) ? b.expanded.filter((L) => L !== y) : Sa(b.expanded, y)
  })), be = (y) => qe(ke, (b) => ({
    ...b,
    pinned: b.pinned.includes(y) ? b.pinned.filter((L) => L !== y) : [...b.pinned, y].slice(0, zn)
  })), xe = () => qe(ke, (y) => ({
    ...y,
    limit: Math.min(Tu, y.limit + st.limit)
  })), I = async () => {
    const y = z.trim();
    if (!(!y || R.current || ie)) {
      R.current = !0, q(!0), _(null);
      try {
        const b = await Ee(rs(e, ke, y));
        W.current === ke && (v(""), h(!1), (ee.current[ke] ?? st).lastNote === re.lastNote && de({ workspaceId: ke, path: b.path }, !0)), U();
      } catch (b) {
        W.current === ke && _(De(b));
      } finally {
        R.current = !1, q(!1);
      }
    }
  };
  return /* @__PURE__ */ f("section", { ref: O, className: "qz-stack qz-notes-view", "aria-label": "Notes", children: [
    /* @__PURE__ */ f("div", { className: "qz-view-heading", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Notes" }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l(Wa, { workspace: N.workspace, variant: "quiet", onAsk: () => s(N.workspace, (ge == null ? void 0 : ge.path) ?? null) }),
        /* @__PURE__ */ f(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            "aria-expanded": m,
            "aria-keyshortcuts": "Meta+N Control+N",
            title: "New note (Cmd/Ctrl+N)",
            onClick: () => {
              h((y) => !y), _(null);
            },
            disabled: w || !!ie,
            children: [
              /* @__PURE__ */ l(ne, { name: "plus" }),
              "New note"
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ l(we, { failure: D }),
    fe && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: fe }),
    m && /* @__PURE__ */ f("form", { className: "qz-note-create qz-panel-surface", onSubmit: (y) => {
      y.preventDefault(), I();
    }, children: [
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Note path",
        /* @__PURE__ */ l(
          "input",
          {
            ref: S,
            className: "qz-input",
            value: z,
            placeholder: "projects/launch.md",
            disabled: w,
            onChange: (y) => v(y.target.value),
            required: !0
          }
        )
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "submit", className: "qz-button", "data-variant": "primary", disabled: !z.trim() || w || !!ie, children: "Create note" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", disabled: w, onClick: () => h(!1), children: "Cancel" })
      ] }),
      /* @__PURE__ */ l(we, { failure: x })
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-notes-layout", "data-note-open": ge ? "" : void 0, children: [
      ge && /* @__PURE__ */ f(
        "button",
        {
          type: "button",
          className: "qz-button qz-notes-back",
          "data-variant": "quiet",
          onClick: () => qe(ke, (y) => ({ ...y, lastNote: null })),
          children: [
            /* @__PURE__ */ l(ne, { name: "back" }),
            "All notes"
          ]
        }
      ),
      /* @__PURE__ */ f("aside", { className: "qz-note-browser qz-panel-surface", "aria-label": "Notes browser", children: [
        /* @__PURE__ */ f("h3", { className: "qz-note-browser-heading", children: [
          H && /* @__PURE__ */ l("span", { className: "qz-folder-dot", "aria-hidden": "true", style: { backgroundColor: H } }),
          /* @__PURE__ */ l("span", { className: "qz-note-browser-icon", "aria-hidden": "true", style: { color: H }, children: ($ == null ? void 0 : $.emoji) || /* @__PURE__ */ l(ne, { name: "folder" }) }),
          N.workspace.name
        ] }),
        /* @__PURE__ */ f("label", { className: "qz-field", children: [
          "Search notes",
          /* @__PURE__ */ l(
            "input",
            {
              ref: P,
              type: "search",
              className: "qz-input",
              value: d,
              placeholder: "Title or path (press / to focus)",
              "aria-keyshortcuts": "/",
              onChange: (y) => g(y.target.value)
            }
          )
        ] }),
        C === null && !D && /* @__PURE__ */ l("p", { role: "status", className: "qz-muted qz-loading", children: "Loading notes…" }),
        C !== null && F.length === 0 && /* @__PURE__ */ l("p", { className: "qz-muted", children: le ? "No notes match your search." : N.index.state === "scanning" ? "Indexing notes…" : "No notes in this folder yet." }),
        X.length > 0 && /* @__PURE__ */ f("section", { className: "qz-note-pins", "aria-labelledby": "qz-pinned-notes", children: [
          /* @__PURE__ */ l("h4", { id: "qz-pinned-notes", children: "Pinned notes" }),
          /* @__PURE__ */ l("ul", { className: "qz-note-tree", children: X.map((y) => /* @__PURE__ */ l(oi, { note: y, icon: "pin", selected: ge == null ? void 0 : ge.path, onOpen: Ne }, y.path)) })
        ] }),
        me.length > 0 && /* @__PURE__ */ l(
          li,
          {
            branch: Me,
            prefix: "",
            selected: ge == null ? void 0 : ge.path,
            searching: !!le,
            expanded: ce,
            onOpen: Ne,
            onToggle: ve
          },
          le ? "search" : "browse"
        ),
        me.length > pe && /* @__PURE__ */ f(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "quiet",
            onClick: xe,
            children: [
              "Show more notes (",
              Math.min(pe, me.length),
              " of ",
              me.length,
              " shown)"
            ]
          }
        )
      ] }),
      ge ? /* @__PURE__ */ l(
        Ou,
        {
          api: e,
          active: t,
          location: ge,
          edits: V.get(G),
          onDraft: (y, b) => Z(G, y, b),
          onLoaded: (y) => se(G, y),
          onSave: () => {
            ie || J(ge);
          },
          writeBlocked: !!ie,
          notes: C ?? sn,
          onOpen: Ne,
          loadBacklinks: t && B,
          indexRevision: N.index.indexedAt,
          view: u === G ? "raw" : r.noteView,
          focusEditor: u === G,
          width: r.noteWidth,
          pinned: M.has(ge.path),
          pinLimitReached: re.pinned.length >= zn,
          onPin: () => be(ge.path),
          onViewChange: (y) => {
            p(null), i({ noteView: y });
          },
          onWidthChange: () => i({ noteWidth: r.noteWidth === "full" ? oe.current : "full" })
        },
        G
      ) : /* @__PURE__ */ f("div", { className: "qz-empty", children: [
        /* @__PURE__ */ l("span", { className: "qz-empty-icon", children: /* @__PURE__ */ l(ne, { name: "note" }) }),
        /* @__PURE__ */ l("h3", { children: "Open a note" }),
        /* @__PURE__ */ l("p", { children: "Choose one from the folder tree or create a new note." })
      ] })
    ] })
  ] });
}
function oi({ note: e, icon: t = "note", selected: n, onOpen: a }) {
  return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ f(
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
function li({ branch: e, prefix: t, selected: n, searching: a, expanded: r, onOpen: i, onToggle: o }) {
  return /* @__PURE__ */ f("ul", { className: "qz-note-tree", children: [
    [...e.folders].map(([s, c]) => {
      const u = `${t}${s}/`;
      return /* @__PURE__ */ l("li", { children: /* @__PURE__ */ f("details", { open: a || r.has(u), children: [
        /* @__PURE__ */ f("summary", { title: s, onClick: (p) => {
          a || (p.preventDefault(), o(u));
        }, children: [
          /* @__PURE__ */ l("span", { className: "qz-note-tree-arrow", children: /* @__PURE__ */ l(ne, { name: "down" }) }),
          /* @__PURE__ */ l(ne, { name: "folder" }),
          /* @__PURE__ */ l("span", { className: "qz-note-tree-name", children: s })
        ] }),
        /* @__PURE__ */ l(
          li,
          {
            branch: c,
            prefix: u,
            selected: n,
            searching: a,
            expanded: r,
            onOpen: i,
            onToggle: o
          }
        )
      ] }) }, u);
    }),
    e.notes.map((s) => /* @__PURE__ */ l(oi, { note: s, selected: n, onOpen: i }, s.path))
  ] });
}
function Ou({ api: e, active: t, location: n, edits: a, onDraft: r, onLoaded: i, onSave: o, writeBlocked: s, notes: c, onOpen: u, loadBacklinks: p, indexRevision: d, view: g, focusEditor: m, width: h, pinned: z, pinLimitReached: v, onPin: x, onViewChange: _, onWidthChange: w }) {
  const { workspaceId: q, path: R } = n, { draft: k, saved: N, saving: C } = a ?? {}, [D, U] = T(null), B = g === "rendered", [V, Z] = T(""), [se, J] = T(null), [E, O] = T(!1), [S, P] = T(!1), [K, ee] = T(!1), [W, oe] = T(null), [re, pe] = T(null), [M, ce] = T(null), le = ae(!1), F = ae(null), X = ae(null), me = ae(null), Me = !!k, ie = k ?? N ?? D, qe = ie == null ? void 0 : ie.text, de = E || S || s || (ie == null ? void 0 : ie.lineEnding) === "mixed", ke = M && qe !== void 0 ? qe.slice(M.from, qe.length - (M.original.length - M.to)) : "", ge = (M == null ? void 0 : M.original) ?? qe, G = !de && !M, Ne = Be(() => zu(c), [c]), $ = Be(
    () => B && ge !== void 0 ? wu(ge, Ne, { editable: !de }) : [],
    [B, ge, Ne, de]
  ), H = `qz-note-column qz-note-column-${h}`, fe = `Up to ${zn} notes can be pinned per folder. Unpin one first.`;
  kn(() => {
    var b;
    const A = me.current;
    if (!A) return;
    me.current = null;
    const y = ((b = X.current) == null ? void 0 : b.querySelector(A)) ?? X.current;
    y == null || y.focus({ preventScroll: !0 });
  }, [$]), ue(() => {
    const A = t && !le.current;
    if (le.current = t, !t || Me || C) return;
    if (N && !A && D) {
      U(N), i(N);
      return;
    }
    let y = !1;
    return O(!0), J(null), Ee(dn(e, q, R)).then((b) => {
      y || (U(bn(b)), i(N), (ie == null ? void 0 : ie.source.hash) !== b.hash && ce(null));
    }).catch((b) => {
      y || J(De(b));
    }).finally(() => {
      y || O(!1);
    }), () => {
      y = !0, O(!1);
    };
  }, [t, e, Me, R, C, q]), ue(() => {
    if (!p || d == null) return;
    let A = !1;
    return Ee(as(e, q, R)).then((y) => {
      A || (oe(y), pe(null));
    }).catch((y) => {
      A || (oe(null), pe(De(y)));
    }), () => {
      A = !0;
    };
  }, [e, d, p, R, q]);
  const ve = async (A = !1) => {
    if (!(E || C || S)) {
      if (k && !A) {
        ee(!0);
        return;
      }
      ee(!1), P(!0), J(null), Z("");
      try {
        U(bn(await Ee(dn(e, q, R)))), r(null, k ?? null), i(N), ce(null), Z("Note reloaded.");
      } catch (y) {
        J(De(y));
      } finally {
        P(!1);
      }
    }
  }, be = (A) => {
    !ie || de || A === ie.text || (Z(""), r({ ...ie, text: A }));
  }, xe = (A, y) => {
    if (de || M || !ie) return;
    const b = ni(ie.text, A, y);
    b && ce({ start: A, end: y, ...b, original: ie.text });
  }, I = (A, y = !0) => {
    M && (A ? be(M.original) : de || o(), y && (me.current = `[data-edit-start="${M.start}"]`), ce(null));
  };
  return /* @__PURE__ */ f("section", { className: "qz-note-editor qz-panel-surface", "aria-label": "Note editor", children: [
    /* @__PURE__ */ f("div", { className: "qz-toolbar qz-note-toolbar", children: [
      /* @__PURE__ */ f("div", { className: "qz-note-toolbar-file", children: [
        /* @__PURE__ */ l("code", { className: "qz-mono qz-path", title: R, children: R }),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button qz-note-pin-button",
            "data-variant": "quiet",
            "aria-label": "Pin note",
            "aria-pressed": z,
            "aria-disabled": !z && v ? !0 : void 0,
            "aria-describedby": !z && v ? "qz-pin-limit" : void 0,
            title: z ? "Unpin note" : v ? fe : "Pin note",
            onClick: () => {
              (z || !v) && x();
            },
            children: /* @__PURE__ */ l(ne, { name: "pin" })
          }
        ),
        !z && v && /* @__PURE__ */ l("span", { id: "qz-pin-limit", className: "qz-muted qz-note-message", role: "status", children: fe })
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", role: "group", "aria-label": "Reading options", children: [
        /* @__PURE__ */ l(
          mi,
          {
            segments: [{ key: "rendered", label: "Rendered" }, { key: "raw", label: "Raw" }],
            value: g,
            onChange: (A) => {
              M ? I(!1, !1) : de || o(), _(A);
            },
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
            "aria-pressed": h === "full",
            title: h === "full" ? "Full width is on. Click to return to reading width" : "Use the full width of the page",
            onClick: w,
            children: "Full width"
          }
        )
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-actions", role: "group", "aria-label": "Note actions", children: [
        /* @__PURE__ */ l("span", { className: "qz-muted qz-note-message qz-note-save-status", role: "status", children: C ? "Saving note…" : k ? "Unsaved changes" : V || (a != null && a.didSave ? "Note saved." : "") }),
        /* @__PURE__ */ l(
          "button",
          {
            ref: F,
            type: "button",
            className: "qz-button qz-icon-button",
            "data-variant": "quiet",
            "aria-label": "Reload from disk",
            title: "Reload from disk",
            disabled: E || C || S,
            onMouseDown: (A) => A.preventDefault(),
            onClick: () => void ve(),
            children: /* @__PURE__ */ l(ne, { name: "refresh" })
          }
        ),
        /* @__PURE__ */ l(
          "button",
          {
            type: "button",
            className: "qz-button",
            "data-variant": "primary",
            disabled: !k || k.conflict || de,
            onClick: () => {
              M ? I(!1) : o();
            },
            children: "Save note"
          }
        )
      ] })
    ] }),
    K && k && /* @__PURE__ */ f(lt, { label: "Replace unsaved draft", onCancel: () => ee(!1), children: [
      /* @__PURE__ */ l("p", { children: "Replace your unsaved draft with the version on disk?" }),
      /* @__PURE__ */ f("div", { className: "qz-actions", children: [
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button qz-destructive", onClick: () => void ve(!0), children: "Replace draft" }),
        /* @__PURE__ */ l("button", { type: "button", className: "qz-button", "data-variant": "quiet", onClick: () => ee(!1), children: "Keep draft" })
      ] })
    ] }),
    /* @__PURE__ */ l(we, { failure: se ?? (a == null ? void 0 : a.failure) ?? null }),
    E && !ie && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading note…" }),
    (k == null ? void 0 : k.conflict) && /* @__PURE__ */ l("div", { className: "qz-notice", role: "alert", children: "The note changed on disk. Your draft is still here. Copy or review your changes before reloading from disk." }),
    (ie == null ? void 0 : ie.lineEnding) === "mixed" && /* @__PURE__ */ l("div", { className: "qz-notice", role: "note", children: "This note has mixed line endings and opens read-only to preserve them." }),
    ie && (B ? /* @__PURE__ */ f(
      "div",
      {
        ref: X,
        className: `qz-notes-rendered qz-note-headings ${H}`,
        "aria-label": "Markdown preview",
        tabIndex: -1,
        onClick: (A) => {
          if (!(A.target instanceof Element)) return;
          const y = A.target.closest("button.qz-wikilink[data-note-path]"), b = y == null ? void 0 : y.dataset.notePath;
          b && c.some((Y) => Y.path === b) && u(b);
          const L = A.target.closest("input.qz-note-task-checkbox[data-note-task-line]");
          if (L && !de) {
            let Y = Number(L.dataset.noteTaskLine);
            M && Y >= M.end && (Y += ke.split(`
`).length - (M.end - M.start));
            const te = yu(ie.text, Y, L.checked);
            te !== ie.text && (me.current = `input[data-note-task-line="${Y}"]`, ce(null), be(te), o());
          }
        },
        children: [
          !$.length && /* @__PURE__ */ l("p", { className: "qz-muted", children: "No content yet." }),
          $.map(({ html: A, start: y, end: b }, L) => {
            if (M && y === M.start)
              return /* @__PURE__ */ f("div", { className: "qz-note-block-editor", onBlur: (te) => {
                const Q = te.relatedTarget;
                Q === F.current || Ln(Q) || Q instanceof Node && te.currentTarget.contains(Q) || I(!1, !1);
              }, children: [
                /* @__PURE__ */ l(
                  "textarea",
                  {
                    "aria-label": "Block Markdown",
                    className: "qz-input qz-note-block-text",
                    autoFocus: !0,
                    spellCheck: !1,
                    rows: Math.max(2, (b ?? y + 1) - y),
                    readOnly: de,
                    value: ke,
                    onChange: (te) => be(M.original.slice(0, M.from) + te.target.value + M.original.slice(M.to)),
                    onKeyDown: (te) => {
                      te.nativeEvent.isComposing || (te.key === "Escape" || te.key === "Enter" && (te.metaKey || te.ctrlKey)) && (te.preventDefault(), te.stopPropagation(), I(te.key === "Escape"));
                    }
                  }
                ),
                /* @__PURE__ */ f("div", { className: "qz-actions", children: [
                  /* @__PURE__ */ f("span", { className: "qz-muted qz-note-message qz-block-hint", children: [
                    "Esc cancels · ",
                    Su ? "⌘" : "Ctrl",
                    "+Enter saves"
                  ] }),
                  /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button",
                      onMouseDown: (te) => te.preventDefault(),
                      onClick: () => I(!1),
                      children: "Done"
                    }
                  ),
                  /* @__PURE__ */ l(
                    "button",
                    {
                      type: "button",
                      className: "qz-button",
                      "data-variant": "quiet",
                      onMouseDown: (te) => te.preventDefault(),
                      onClick: () => I(!0),
                      children: "Cancel"
                    }
                  )
                ] })
              ] }, L);
            const Y = G && y !== void 0 && b !== void 0;
            return /* @__PURE__ */ f("div", { className: "qz-note-block", children: [
              /* @__PURE__ */ l(
                "div",
                {
                  className: Y ? "qz-note-block-content" : void 0,
                  onClick: Y ? (te) => {
                    var Q;
                    te.target instanceof Element && !te.target.closest("a, button, input, summary") && !((Q = window.getSelection()) != null && Q.toString()) && xe(y, b);
                  } : void 0,
                  dangerouslySetInnerHTML: { __html: A }
                }
              ),
              Y && /* @__PURE__ */ l(
                "button",
                {
                  type: "button",
                  className: "qz-button qz-note-edit-block",
                  "data-edit-start": y,
                  "aria-label": `Edit block at line ${y + 1}`,
                  title: "Edit block",
                  onClick: () => xe(y, b),
                  children: /* @__PURE__ */ l(ne, { name: "edit" })
                }
              )
            ] }, L);
          })
        ]
      }
    ) : /* @__PURE__ */ f("label", { className: `qz-field qz-note-source ${H}`, children: [
      "Note Markdown",
      /* @__PURE__ */ l(
        "textarea",
        {
          autoFocus: m,
          className: "qz-input qz-note-text",
          spellCheck: !1,
          value: ie.text,
          readOnly: de,
          onChange: (A) => be(A.target.value),
          onBlur: (A) => {
            !de && A.relatedTarget !== F.current && !Ln(A.relatedTarget) && o();
          }
        }
      )
    ] })),
    ie && (re || !!(W != null && W.notes.length)) && /* @__PURE__ */ f("section", { className: "qz-note-backlinks", "aria-label": "Backlinks", children: [
      /* @__PURE__ */ l("h3", { children: "Backlinks" }),
      /* @__PURE__ */ l(we, { failure: re }),
      W && /* @__PURE__ */ l("ul", { children: W.notes.map((A) => /* @__PURE__ */ l("li", { children: /* @__PURE__ */ l("button", { type: "button", className: "qz-wikilink", title: A.path, onClick: () => u(A.path), children: A.title }) }, A.path)) }),
      (W == null ? void 0 : W.truncated) && /* @__PURE__ */ f("p", { className: "qz-muted", children: [
        "Only the first ",
        W.notes.length,
        " backlinks are shown."
      ] })
    ] })
  ] });
}
function Iu(e, t) {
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
const Bu = [
  ["Indigo", "#6757c7"],
  ["Blue", "#19589f"],
  ["Teal", "#147864"],
  ["Rose", "#ad3563"]
];
function Lu(e, t) {
  const n = document.createElement("canvas");
  n.width = n.height = 1;
  const a = n.getContext("2d", { willReadFrequently: !0 });
  if (!a) return null;
  a.fillStyle = t, a.fillRect(0, 0, 1, 1);
  const [r, i, o] = a.getImageData(0, 0, 1, 1).data;
  a.fillStyle = e, a.fillRect(0, 0, 1, 1);
  const [s, c, u] = a.getImageData(0, 0, 1, 1).data, p = hn(r, i, o), d = hn(s, c, u);
  return (Math.max(p, d) + 0.05) / (Math.min(p, d) + 0.05);
}
function wt({ label: e, value: t, onChange: n, disabled: a, allowAccent: r = !0, checkContrast: i = !1 }) {
  const o = gi(), s = t !== "theme" && t !== "accent", [c, u] = T(s ? t : ""), [p, d] = T(null), g = ae(null);
  ue(() => u(s ? t : ""), [t, s]), ue(() => {
    const z = g.current;
    if (!z || t === "theme" || a) return;
    const v = () => {
      const w = getComputedStyle(z);
      d(Lu(w.color, w.backgroundColor));
    };
    v();
    const x = new MutationObserver(v);
    for (let w = z.parentElement; w; w = w.parentElement)
      x.observe(w, { attributes: !0, attributeFilter: ["class", "style", "data-theme", "data-color-scheme"] });
    const _ = matchMedia("(prefers-color-scheme: dark)");
    return _.addEventListener("change", v), () => {
      x.disconnect(), _.removeEventListener("change", v);
    };
  }, [a, t]);
  const m = s && !/^#?[0-9a-f]{6}$/i.test(c), h = i && t !== "theme" && !a && p !== null && p < 4.5;
  return /* @__PURE__ */ f("div", { className: "qz-settings-color-field", children: [
    /* @__PURE__ */ f("div", { className: "qz-settings-color-mode", children: [
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        e,
        /* @__PURE__ */ f(
          "select",
          {
            className: "qz-input",
            value: s ? "custom" : t,
            disabled: a,
            "aria-describedby": h ? `${o}-contrast` : void 0,
            onChange: (z) => n(z.currentTarget.value === "custom" ? Kt : Ye(z.currentTarget.value)),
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
    s && /* @__PURE__ */ f(ye, { children: [
      /* @__PURE__ */ f("div", { className: "qz-settings-color-mode", children: [
        /* @__PURE__ */ f("label", { className: "qz-field", children: [
          "Hex color",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input qz-mono",
              "aria-label": `${e} hex`,
              value: c,
              disabled: a,
              placeholder: Kt,
              maxLength: 7,
              spellCheck: !1,
              "aria-invalid": m || void 0,
              "aria-describedby": m ? `${o}-format` : void 0,
              onChange: (z) => {
                const v = z.currentTarget.value;
                u(v);
                const x = v.match(/^#?([0-9a-f]{6})$/i);
                x && n(Ye(`#${x[1].toLowerCase()}`));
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
            onChange: (z) => n(Ye(z.currentTarget.value))
          }
        )
      ] }),
      m && /* @__PURE__ */ f("p", { id: `${o}-format`, className: "qz-muted", children: [
        "Use six hexadecimal digits, for example ",
        Kt,
        "."
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-color-swatches", role: "group", "aria-label": `${e} swatches`, children: Bu.map(([z, v]) => /* @__PURE__ */ l(
        "button",
        {
          type: "button",
          title: z,
          "aria-label": z,
          "aria-pressed": t === v,
          disabled: a,
          style: { backgroundColor: v },
          onClick: () => n(v)
        },
        v
      )) })
    ] }),
    i && /* @__PURE__ */ l("span", { hidden: !0, ref: g, style: { color: Ge(t), backgroundColor: "var(--qz-canvas)" } }),
    h && /* @__PURE__ */ f("p", { id: `${o}-contrast`, className: "qz-notice", role: "status", children: [
      "Low contrast on the current background (",
      p.toFixed(2),
      ":1). Aim for at least 4.5:1."
    ] })
  ] });
}
function Jt() {
  const [e, t] = T(!1), [n, a] = T(null);
  return { busy: e, failure: n, run: async (i) => {
    t(!0), a(null);
    try {
      return await i(), !0;
    } catch (o) {
      return a(De(o)), !1;
    } finally {
      t(!1);
    }
  } };
}
const Ta = {
  defaults: "Defaults",
  appearance: "Appearance",
  notes: "Notes",
  board: "Board",
  folders: "Folders",
  agents: "Bots & agents"
}, $u = {
  loading: "Loading preferences…",
  saving: "Saving…",
  saved: "Saved",
  local: "Saved in this browser. Waiting to sync.",
  unavailable: "Preferences couldn’t be saved."
}, ju = { chat: "Chat", tasks: "Tasks", todos: "TODOs", notes: "Notes", settings: "Settings" };
function Pu({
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
  var N;
  const [u, p] = T(null), [d, g] = T(null), [m, h] = T(null), [z, v] = T(/* @__PURE__ */ new Set()), [x, _] = T(0), w = r ?? (u === null ? d ? "folders" : null : u.length ? "defaults" : "folders"), q = (u == null ? void 0 : u.filter((C) => C.companion)) ?? [], R = q.find((C) => C.id === o), k = () => {
    _((C) => C + 1), c();
  };
  return ue(() => {
    let C = !1;
    return Promise.all([Ka(e), Lt(e)]).then(([D, U]) => {
      C || (p(D), h(U.writeBlocked ?? null), v(/* @__PURE__ */ new Set([
        ...D.filter((B) => B.missing).map((B) => B.id),
        ...U.workspaces.filter(({ index: B }) => {
          var V;
          return typeof B.error == "object" && ((V = B.error) == null ? void 0 : V.code) === "root_missing";
        }).map(({ workspace: B }) => B.id)
      ])), g(null));
    }).catch((D) => !C && g(De(D))), () => {
      C = !0;
    };
  }, [e, x]), /* @__PURE__ */ f("div", { className: "qz-settings", children: [
    /* @__PURE__ */ f("header", { className: "qz-settings-header", children: [
      /* @__PURE__ */ l("h2", { className: "qz-section-title", children: "Settings" }),
      /* @__PURE__ */ l("span", { className: "qz-muted qz-settings-saved", role: "status", children: $u[a] })
    ] }),
    /* @__PURE__ */ l("nav", { "aria-label": "Settings sections", className: "qz-settings-nav", children: Object.keys(Ta).map((C) => /* @__PURE__ */ l(
      "button",
      {
        type: "button",
        className: "qz-button",
        "aria-current": w === C ? "true" : void 0,
        onClick: () => i(C),
        children: Ta[C]
      },
      C
    )) }),
    /* @__PURE__ */ l(we, { failure: d }),
    /* @__PURE__ */ l(we, { failure: m }),
    !w && /* @__PURE__ */ l("p", { className: "qz-muted qz-loading", role: "status", children: "Loading settings…" }),
    w === "defaults" && /* @__PURE__ */ f(et, { title: "Defaults", children: [
      /* @__PURE__ */ f("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(
          Ze,
          {
            label: "Start on",
            value: t.startOn,
            options: { last: "Last used tab", ...ju },
            onChange: (C) => n({ startOn: C })
          }
        ),
        /* @__PURE__ */ f("label", { className: "qz-field", children: [
          "Default workspace",
          /* @__PURE__ */ f("select", { className: "qz-input", value: t.workspaceId && q.some((C) => C.id === t.workspaceId) ? String(t.workspaceId) : "", onChange: (C) => s(Number(C.currentTarget.value) || null), children: [
            /* @__PURE__ */ l("option", { value: "", children: "First connected folder" }),
            q.map((C) => {
              var D;
              return /* @__PURE__ */ l("option", { value: C.id, children: [(D = t.folderAppearance[C.id]) == null ? void 0 : D.emoji, C.name].filter(Boolean).join(" ") }, C.id);
            })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Changing the workspace here or in the header remembers that folder for your next visit." })
    ] }),
    w === "appearance" && /* @__PURE__ */ l(et, { title: "Appearance", children: /* @__PURE__ */ f("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        wt,
        {
          label: "Accent color",
          value: t.accent,
          allowAccent: !1,
          checkContrast: !0,
          onChange: (C) => n({ accent: C })
        }
      ),
      /* @__PURE__ */ f("div", { className: "qz-stack", children: [
        /* @__PURE__ */ f("label", { className: "qz-settings-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-settings-toggle",
              type: "checkbox",
              role: "switch",
              checked: t.highContrast,
              onChange: (C) => n({ highContrast: C.currentTarget.checked })
            }
          ),
          "High contrast"
        ] }),
        /* @__PURE__ */ f("label", { className: "qz-settings-check", children: [
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-settings-toggle",
              type: "checkbox",
              role: "switch",
              checked: t.largerInterfaceText,
              onChange: (C) => n({ largerInterfaceText: C.currentTarget.checked })
            }
          ),
          "Larger interface text"
        ] }),
        /* @__PURE__ */ l(
          Ze,
          {
            label: "Motion",
            value: t.motion,
            options: { system: "Follow system", reduced: "Reduce motion" },
            onChange: (C) => n({ motion: C })
          }
        )
      ] })
    ] }) }),
    w === "notes" && /* @__PURE__ */ l(Ju, { preferences: t, onPreferencesChange: n }),
    /* @__PURE__ */ f("div", { className: "qz-stack", hidden: w !== "board", children: [
      /* @__PURE__ */ l(et, { title: "Board view", children: /* @__PURE__ */ l(ar, { preferences: t, onPreferencesChange: n, workspace: R }) }),
      /* @__PURE__ */ f(et, { title: "Board columns", children: [
        /* @__PURE__ */ l("p", { className: "qz-muted", children: "Customize columns for each enabled folder. Use Save columns to apply your changes." }),
        !q.length && /* @__PURE__ */ l("button", { className: "qz-button", type: "button", onClick: () => i("folders"), children: "Manage folders" }),
        q.map((C) => /* @__PURE__ */ f("section", { "aria-label": C.name, className: "qz-settings-board-folder", children: [
          /* @__PURE__ */ l("h4", { children: C.name }),
          /* @__PURE__ */ l(
            Hu,
            {
              api: e,
              workspace: C,
              onSaved: (D) => {
                p((U) => (U == null ? void 0 : U.map((B) => B.id === D.id ? { ...B, ...D } : B)) ?? null), c();
              }
            }
          )
        ] }, C.id))
      ] })
    ] }),
    w === "agents" && /* @__PURE__ */ l(et, { title: "Bots & agents", children: /* @__PURE__ */ l(Ku, { defaultFolder: ((N = q.find((C) => C.id === t.workspaceId) ?? q[0]) == null ? void 0 : N.name) ?? null }) }),
    w === "folders" && /* @__PURE__ */ f("div", { className: "qz-settings-grid", "data-empty": (u == null ? void 0 : u.length) === 0 || void 0, children: [
      (u == null ? void 0 : u.length) !== 0 && /* @__PURE__ */ f("section", { className: "qz-settings-folders", "aria-labelledby": "qz-settings-folders", children: [
        /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { id: "qz-settings-folders", children: "Connected folders" }) }),
        !u && !d && /* @__PURE__ */ l("p", { className: "qz-muted", role: "status", children: "Loading folders…" }),
        u == null ? void 0 : u.map((C) => /* @__PURE__ */ l(
          Wu,
          {
            api: e,
            workspace: C,
            writeBlocked: m,
            missing: z.has(C.id),
            onChanged: k,
            preferences: t,
            onPreferencesChange: n
          },
          C.id
        ))
      ] }),
      /* @__PURE__ */ l(Uu, { api: e, onAdded: (C) => {
        s(C.id), k();
      } }),
      (u == null ? void 0 : u.length) === 0 && /* @__PURE__ */ l(et, { title: "Get started", children: /* @__PURE__ */ f("ol", { className: "qz-onboarding", children: [
        /* @__PURE__ */ l("li", { children: "Add a folder that contains or will hold Markdown files." }),
        /* @__PURE__ */ l("li", { children: "Open Notes and create your first note." }),
        /* @__PURE__ */ l("li", { children: "Open Tasks and create a ticket or turn an existing note into one." })
      ] }) })
    ] })
  ] });
}
function et({ title: e, children: t }) {
  return /* @__PURE__ */ f("section", { className: "qz-panel-surface qz-settings-panel", "aria-label": e, children: [
    /* @__PURE__ */ l("div", { className: "qz-settings-heading", children: /* @__PURE__ */ l("h3", { children: e }) }),
    t
  ] });
}
function Ze({ label: e, value: t, options: n, onChange: a }) {
  return /* @__PURE__ */ f("label", { className: "qz-field", children: [
    e,
    /* @__PURE__ */ l("select", { className: "qz-input", value: t, onChange: (r) => a(r.currentTarget.value), children: Object.entries(n).map(([r, i]) => /* @__PURE__ */ l("option", { value: r, children: i }, r)) })
  ] });
}
function Uu({ api: e, onAdded: t }) {
  var v;
  const [n, a] = T(""), [r, i] = T(""), [o, s] = T(null), { busy: c, failure: u, run: p } = Jt(), d = n.trim(), g = d.startsWith("/"), m = (o == null ? void 0 : o.path) === d ? o : null, h = d && !g ? "Enter an absolute folder path starting with /." : (v = m == null ? void 0 : m.failure) == null ? void 0 : v.message;
  ue(() => {
    if (!g) return;
    const x = new AbortController(), _ = setTimeout(() => {
      e.post(`${We}/workspaces/validate`, { path: d }, { signal: x.signal }).then(() => {
        x.signal.aborted || s({ path: d, failure: null });
      }).catch((w) => {
        if (x.signal.aborted) return;
        const q = De(w);
        q.code && q.status && q.status < 500 && q.code !== "not_found" && s({ path: d, failure: q });
      });
    }, 300);
    return () => {
      clearTimeout(_), x.abort();
    };
  }, [e, g, d]);
  const z = () => p(async () => {
    const x = await Hi(e, d, r.trim() || void 0);
    a(""), i(""), s(null), t(x);
  });
  return /* @__PURE__ */ f(
    "form",
    {
      className: "qz-panel-surface qz-settings-add",
      "aria-labelledby": "qz-settings-add",
      "aria-busy": c,
      onSubmit: (x) => {
        x.preventDefault(), g && !h && !c && z();
      },
      children: [
        /* @__PURE__ */ f("div", { children: [
          /* @__PURE__ */ l("h3", { id: "qz-settings-add", children: "Add a folder" }),
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "Enter the path to a local folder. To use the same files in Kiro Notes, attach it there too." })
        ] }),
        /* @__PURE__ */ f("div", { children: [
          /* @__PURE__ */ f("label", { className: "qz-field", children: [
            "Folder path",
            /* @__PURE__ */ l(
              "input",
              {
                className: "qz-input",
                placeholder: "/home/you/notes",
                value: n,
                disabled: c,
                "aria-invalid": !!h,
                "aria-describedby": "qz-folder-path-check",
                onChange: (x) => {
                  a(x.target.value), s(null);
                }
              }
            )
          ] }),
          /* @__PURE__ */ l("p", { className: "qz-muted", id: "qz-folder-path-check", role: "status", children: h || (m ? "Folder is ready to connect." : "") })
        ] }),
        /* @__PURE__ */ f("label", { className: "qz-field", children: [
          /* @__PURE__ */ f("span", { children: [
            "Name ",
            /* @__PURE__ */ l("span", { className: "qz-muted", children: "(optional)" })
          ] }),
          /* @__PURE__ */ l("input", { className: "qz-input", placeholder: "e.g. Project notes", value: r, disabled: c, onChange: (x) => i(x.target.value) })
        ] }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "submit", disabled: c || !g || !!h, children: "Add folder" }),
        /* @__PURE__ */ l(we, { failure: u })
      ]
    }
  );
}
const Fa = { small: "Small", medium: "Medium", large: "Large" };
function Ju({ preferences: e, onPreferencesChange: t }) {
  const { appearance: n } = e, a = (i) => t({ appearance: { ...n, ...i } }), r = n.headingColor === "theme" && n.headingLines === "theme" && n.lineColor === "theme";
  return /* @__PURE__ */ f(ye, { children: [
    /* @__PURE__ */ l(et, { title: "Reading and editing", children: /* @__PURE__ */ f("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ l(
        Ze,
        {
          label: "Note view",
          value: e.noteView,
          options: { rendered: "Rendered", raw: "Raw" },
          onChange: (i) => t({ noteView: i })
        }
      ),
      /* @__PURE__ */ l(
        Ze,
        {
          label: "Reading width",
          value: e.noteWidth,
          options: Eu,
          onChange: (i) => t({ noteWidth: i })
        }
      ),
      /* @__PURE__ */ l(
        Ze,
        {
          label: "Reading text size",
          value: e.noteTextSize,
          options: Fa,
          onChange: (i) => t({ noteTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        Ze,
        {
          label: "Raw editor text size",
          value: e.rawTextSize,
          options: Fa,
          onChange: (i) => t({ rawTextSize: i })
        }
      ),
      /* @__PURE__ */ l(
        Ze,
        {
          label: "Line spacing",
          value: e.noteLineHeight,
          options: { compact: "Compact", normal: "Normal", relaxed: "Relaxed" },
          onChange: (i) => t({ noteLineHeight: i })
        }
      ),
      /* @__PURE__ */ l(
        Ze,
        {
          label: "Reading font",
          value: e.noteFont,
          options: { theme: "Theme default", mono: "Monospace" },
          onChange: (i) => t({ noteFont: i })
        }
      )
    ] }) }),
    /* @__PURE__ */ f("section", { className: "qz-panel-surface qz-settings-panel", "aria-labelledby": "qz-note-appearance", children: [
      /* @__PURE__ */ f("div", { className: "qz-settings-heading", children: [
        /* @__PURE__ */ l("h3", { id: "qz-note-appearance", children: "Notes appearance" }),
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            type: "button",
            "data-variant": "quiet",
            disabled: r,
            onClick: () => t({ appearance: Ga }),
            children: "Reset defaults"
          }
        )
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-settings-fields", children: [
        /* @__PURE__ */ l(wt, { label: "Heading text color", value: n.headingColor, checkContrast: !0, onChange: (i) => a({ headingColor: i }) }),
        /* @__PURE__ */ f("div", { className: "qz-settings-color-mode", children: [
          /* @__PURE__ */ f("label", { className: "qz-field", children: [
            "Heading lines",
            /* @__PURE__ */ f("select", { className: "qz-input", value: n.headingLines, onChange: (i) => a({ headingLines: Xa(i.currentTarget.value) }), children: [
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
          wt,
          {
            label: "Heading line color",
            value: n.lineColor,
            disabled: n.headingLines === "none",
            checkContrast: !0,
            onChange: (i) => a({ lineColor: i })
          }
        )
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-fields", children: ["Light", "Dark"].map((i) => /* @__PURE__ */ f(
        "div",
        {
          "data-preview-theme": i.toLowerCase(),
          className: "qz-note-headings qz-settings-panel-preview",
          role: "group",
          "aria-label": `${i} background preview`,
          children: [
            /* @__PURE__ */ f("span", { children: [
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
function Wu(e) {
  const { api: t, workspace: n, preferences: a, onPreferencesChange: r } = e, i = a.folderAppearance[n.id] ?? _u, o = (h) => {
    r({ folderAppearance: { [n.id]: { ...i, ...h } } });
  }, { busy: s, failure: c, run: u } = Jt(), [p, d] = T(null), [g, m] = T(!1);
  return ue(() => {
    if (!p) return;
    const h = setTimeout(() => d(null), 3e3);
    return () => clearTimeout(h);
  }, [p]), /* @__PURE__ */ f("section", { "aria-label": n.name, className: "qz-panel-surface qz-settings-folder", children: [
    /* @__PURE__ */ f("div", { className: "qz-settings-folder-identity", children: [
      /* @__PURE__ */ l("span", { className: "qz-settings-folder-icon", "aria-hidden": "true", style: { color: Ge(i.color) }, children: i.emoji || /* @__PURE__ */ l(ne, { name: "folder" }) }),
      /* @__PURE__ */ f("div", { children: [
        /* @__PURE__ */ l("h4", { children: n.name }),
        /* @__PURE__ */ l("code", { className: "qz-mono qz-muted", children: n.path })
      ] })
    ] }),
    e.missing && /* @__PURE__ */ f("div", { role: "note", className: "qz-notice qz-error qz-settings-missing", children: [
      /* @__PURE__ */ l("strong", { children: "This folder is missing." }),
      " ",
      n.path,
      " no longer exists on disk. Restore or reconnect it, or remove it here.",
      n.companion && " Turn off “Include in Tasks, Notes, and TODOs” to hide it from the other views."
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-settings-folder-controls", children: [
      /* @__PURE__ */ f("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-settings-toggle",
            type: "checkbox",
            role: "switch",
            checked: !!n.companion,
            disabled: s,
            onChange: () => void u(() => Gi(t, n.id, !n.companion)).then((h) => h && e.onChanged())
          }
        ),
        "Include in Tasks, Notes, and TODOs"
      ] }),
      /* @__PURE__ */ l("div", { className: "qz-settings-actions", children: !g && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => m(!0), disabled: s, children: "Remove…" }) })
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-settings-fields", children: [
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "Folder emoji",
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            placeholder: "Optional",
            value: i.emoji,
            maxLength: 16,
            onChange: (h) => o({ emoji: ii(h.currentTarget.value) })
          }
        )
      ] }),
      /* @__PURE__ */ l(wt, { label: "Folder color", value: i.color, onChange: (h) => o({ color: h }) })
    ] }),
    /* @__PURE__ */ f("details", { className: "qz-settings-disclosure", children: [
      /* @__PURE__ */ l("summary", { children: "Advanced" }),
      /* @__PURE__ */ f("div", { className: "qz-stack", children: [
        n.companion && /* @__PURE__ */ f("div", { className: "qz-stack", children: [
          /* @__PURE__ */ l("p", { className: "qz-muted", children: "Rescan all notes if Tasks, Notes, or TODOs is missing recent changes." }),
          /* @__PURE__ */ l("div", { children: /* @__PURE__ */ l(
            "button",
            {
              className: "qz-button",
              "data-variant": "quiet",
              type: "button",
              disabled: s,
              onClick: () => void u(() => _n(t, { workspaceId: n.id, manual: !0, rebuild: !0 })).then((h) => h && d("Folder rescan requested.")),
              children: "Rescan folder"
            }
          ) })
        ] }),
        /* @__PURE__ */ l(Zu, { workspace: n }),
        !!n.oldTasks && /* @__PURE__ */ l(Gu, { api: t, workspace: n, writeBlocked: e.writeBlocked, onChanged: e.onChanged })
      ] })
    ] }),
    g && /* @__PURE__ */ f(lt, { label: "Remove folder", className: "qz-notice qz-settings-notice", onCancel: () => m(!1), children: [
      /* @__PURE__ */ f("p", { children: [
        "Stop showing “",
        n.name,
        "” in Quartizo? Your folder and files stay on disk.",
        !!n.oldTasks && ` Removing this folder also deletes its ${n.oldTasks} saved task(s) from the old Quartizo board.`
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l(
          "button",
          {
            className: "qz-button",
            "data-destructive": !0,
            type: "button",
            onClick: () => void u(() => Zi(t, n.id, !!n.oldTasks)).then((h) => h && e.onChanged()),
            disabled: s,
            children: n.oldTasks ? `Remove and delete ${n.oldTasks} task(s)` : "Remove"
          }
        ),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", onClick: () => m(!1), disabled: s, children: "Cancel" })
      ] })
    ] }),
    p && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: p }),
    /* @__PURE__ */ l(we, { failure: c })
  ] });
}
function Hu({ api: e, workspace: t, onSaved: n }) {
  const [a, r] = T(null), [i, o] = T(""), [s, c] = T(null), [u, p] = T(""), { busy: d, failure: g, run: m } = Jt(), h = (a == null ? void 0 : a.columns) ?? t.columns, z = s ?? i.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 32), v = h.length < 20 && !!i.trim() && /^[a-z][a-z0-9_]{0,31}$/.test(z) && z !== "repair" && !h.some((k) => k.id === z), x = t.columns.some((k) => !h.some((N) => N.id === k.id)), _ = (k) => {
    r({ columns: k, version: (a == null ? void 0 : a.version) ?? t.columnsVersion }), p("");
  }, w = (k, N) => {
    const C = [...h], [D] = C.splice(k, 1);
    C.splice(k + N, 0, D), _(C);
  }, q = () => m(async () => {
    if (!a) return;
    const k = await Ki(e, t.id, h, a.version);
    n(k), r(null), p("Board columns saved.");
  }), R = JSON.stringify(h) !== JSON.stringify(t.columns);
  return /* @__PURE__ */ l(ye, { children: /* @__PURE__ */ l(ye, { children: /* @__PURE__ */ f("div", { className: "qz-stack", children: [
    /* @__PURE__ */ l("p", { className: "qz-muted", children: "The first column is the default for new tickets." }),
    /* @__PURE__ */ l("ul", { className: "qz-column-list", children: h.map((k, N) => /* @__PURE__ */ f("li", { className: "qz-column-row", children: [
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        /* @__PURE__ */ l("span", { className: "qz-mono", children: k.id }),
        /* @__PURE__ */ l(
          "input",
          {
            className: "qz-input",
            "aria-label": `Name for ${k.id}`,
            value: k.label,
            maxLength: 40,
            disabled: d,
            onChange: (C) => _(h.map((D) => D.id === k.id ? { ...D, label: C.target.value } : D))
          }
        )
      ] }),
      /* @__PURE__ */ l(
        wt,
        {
          label: `Color for ${k.id}`,
          value: Ye(k.color),
          allowAccent: !1,
          disabled: d,
          onChange: (C) => _(h.map((D) => D.id !== k.id ? D : C === "theme" ? { id: D.id, label: D.label } : { ...D, color: C }))
        }
      ),
      /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${k.id} up`, disabled: d || N === 0, onClick: () => w(N, -1), children: /* @__PURE__ */ l(ne, { name: "up" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Move column ${k.id} down`, disabled: d || N === h.length - 1, onClick: () => w(N, 1), children: /* @__PURE__ */ l(ne, { name: "down" }) }),
        /* @__PURE__ */ l("button", { className: "qz-button", type: "button", "aria-label": `Remove column ${k.id}`, disabled: d || h.length === 1, onClick: () => _(h.filter((C) => C.id !== k.id)), children: "Remove" })
      ] })
    ] }, k.id)) }),
    h.length < 20 && /* @__PURE__ */ f("form", { className: "qz-column-row", onSubmit: (k) => {
      k.preventDefault(), !(d || !v) && (_([...h, { id: z, label: i.trim() }]), o(""), c(null));
    }, children: [
      /* @__PURE__ */ f("label", { className: "qz-field", children: [
        "New column name",
        /* @__PURE__ */ l("input", { className: "qz-input", value: i, maxLength: 40, disabled: d, onChange: (k) => o(k.target.value) })
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-stack", children: [
        /* @__PURE__ */ f("label", { className: "qz-field", children: [
          "New status value",
          /* @__PURE__ */ l(
            "input",
            {
              className: "qz-input qz-mono",
              value: z,
              maxLength: 32,
              disabled: d,
              "aria-describedby": `qz-column-id-${t.id}`,
              onChange: (k) => c(k.target.value)
            }
          )
        ] }),
        /* @__PURE__ */ l("p", { className: "qz-muted", id: `qz-column-id-${t.id}`, children: "The status value is saved as “status:” in your Markdown notes. Quartizo suggests it from the name. Use lowercase letters, digits and underscores, starting with a letter." })
      ] }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "submit", disabled: d || !v, children: "Add column" })
    ] }),
    x && /* @__PURE__ */ l("p", { className: "qz-notice", children: "Tickets in removed columns move to Needs repair. Move those tickets to an active column or restore the old status ID." }),
    /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: d || !R || h.some((k) => !k.label.trim()), onClick: () => void q(), children: "Save columns" }),
      R && /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: d, onClick: () => {
        r(null), p("");
      }, children: "Discard changes" }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: u })
    ] }),
    /* @__PURE__ */ l(we, { failure: g })
  ] }) }) });
}
const Ma = `kirocrew agent create --name notes --display-name "Notes"
kirocrew agent update notes --kiro-agent quartizo-notes`;
function Ku({ defaultFolder: e }) {
  const [t, n] = T(""), a = ae(null), r = async () => {
    var i, o;
    try {
      await navigator.clipboard.writeText(Ma), n("Commands copied.");
    } catch {
      (i = a.current) == null || i.focus(), (o = a.current) == null || o.select(), n("Copy the selected commands.");
    }
  };
  return /* @__PURE__ */ f("div", { className: "qz-stack", children: [
    /* @__PURE__ */ f("p", { children: [
      "Quartizo installs the ",
      /* @__PURE__ */ l("strong", { children: "quartizo-notes" }),
      " agent. Use it from the ",
      /* @__PURE__ */ l("strong", { children: "Chat" }),
      " tab,",
      " ",
      /* @__PURE__ */ l("strong", { children: "Ask in Chat" }),
      " on Tasks and Notes, the KiroCrew Command Bar, or the chat agent picker."
    ] }),
    /* @__PURE__ */ f("p", { className: "qz-muted", children: [
      e ? /* @__PURE__ */ f(ye, { children: [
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
    /* @__PURE__ */ f("p", { className: "qz-muted", children: [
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
    /* @__PURE__ */ l("textarea", { ref: a, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Bot commands", value: Ma, rows: 2, readOnly: !0 }),
    /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ f("button", { type: "button", className: "qz-button", onClick: () => void r(), children: [
        /* @__PURE__ */ l(ne, { name: "copy" }),
        "Copy commands"
      ] }),
      /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: t })
    ] })
  ] });
}
function Zu({ workspace: e }) {
  const t = Iu(e.path, e.columns), n = ae(null), [a, r] = T(""), i = async () => {
    var o, s;
    try {
      await navigator.clipboard.writeText(t), r("Agent prompt copied.");
    } catch {
      (o = n.current) == null || o.focus(), (s = n.current) == null || s.select(), r("Copy the selected text to use the prompt.");
    }
  };
  return /* @__PURE__ */ l("div", { className: "qz-stack", children: e.companion ? /* @__PURE__ */ f("details", { className: "qz-settings-disclosure", children: [
    /* @__PURE__ */ l("summary", { children: "Agent instructions" }),
    /* @__PURE__ */ f("div", { className: "qz-stack", children: [
      /* @__PURE__ */ l("p", { className: "qz-muted", children: "Pick a Bot or agent in the KiroCrew chat composer, then add your request and send it. The agent needs access to this folder." }),
      /* @__PURE__ */ l("textarea", { ref: n, className: "qz-input qz-mono qz-agent-prompt", "aria-label": "Agent prompt", value: t, rows: 8, readOnly: !0 }),
      /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ f("button", { type: "button", className: "qz-button", onClick: () => void i(), children: [
          /* @__PURE__ */ l(ne, { name: "copy" }),
          "Copy agent prompt"
        ] }),
        /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: a })
      ] })
    ] })
  ] }) : /* @__PURE__ */ l("p", { className: "qz-muted", children: "Enable this folder to ask a Bot about its notes and tickets." }) });
}
function Gu({ api: e, workspace: t, writeBlocked: n, onChanged: a }) {
  const [r, i] = T(null), [o, s] = T(null), [c, u] = T(!1), [p, d] = T(!1), { busy: g, failure: m, run: h } = Jt(), z = async () => {
    const x = await fs(e, t.id), _ = URL.createObjectURL(new Blob([JSON.stringify(x, null, 2)], { type: "application/json" })), w = document.createElement("a");
    w.href = _, w.download = `quartizo-old-tasks-${t.id}.json`, w.click(), setTimeout(() => URL.revokeObjectURL(_), 1e3), u(!0);
  }, v = async () => {
    if (!r) return;
    const x = await ps(e, t.id, r.planHash, p);
    s(x), i(null), a();
  };
  return /* @__PURE__ */ f("section", { className: "qz-settings-migration", "aria-label": `Old tasks in ${t.name}`, children: [
    /* @__PURE__ */ l("strong", { children: "Old task migration" }),
    /* @__PURE__ */ f("p", { className: "qz-muted", children: [
      "Convert ",
      t.oldTasks,
      " saved ",
      t.oldTasks === 1 ? "task" : "tasks",
      " from the old board into Markdown ticket notes."
    ] }),
    /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
      /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: g, onClick: () => void h(z), children: "Export old tasks" }),
      /* @__PURE__ */ l("button", { className: "qz-button", type: "button", disabled: g || !t.companion, onClick: () => void h(async () => {
        i(await hs(e, t.id)), s(null), d(!1);
      }), children: "Preview migration" })
    ] }),
    c && /* @__PURE__ */ l("span", { className: "qz-muted", role: "status", children: "Export downloaded." }),
    r && /* @__PURE__ */ f(lt, { label: "Confirm old task migration", className: "qz-notice qz-settings-notice", onCancel: () => i(null), children: [
      /* @__PURE__ */ f("strong", { children: [
        "Create ",
        r.tasks.filter((x) => !x.migrated).length,
        " ticket note(s)"
      ] }),
      /* @__PURE__ */ l("p", { children: "Quartizo backs up the database tasks before writing each ticket to a new file." }),
      r.warnings.map((x, _) => /* @__PURE__ */ l("p", { children: x }, _)),
      /* @__PURE__ */ l("ul", { className: "qz-settings-migration-files", children: r.tasks.map((x) => /* @__PURE__ */ f("li", { children: [
        x.title,
        " → ",
        /* @__PURE__ */ l("code", { children: x.path }),
        " (",
        x.status,
        ")",
        x.migrated && " · already migrated",
        x.noteRef && /* @__PURE__ */ f("span", { children: [
          " · linked note: ",
          x.noteRef
        ] }),
        x.slotId && /* @__PURE__ */ f("span", { children: [
          " · session: ",
          x.slotId
        ] })
      ] }, x.uid)) }),
      r.tasks.some((x) => x.changed) && !r.complete && /* @__PURE__ */ f("label", { className: "qz-settings-check", children: [
        /* @__PURE__ */ l("input", { type: "checkbox", checked: p, onChange: (x) => d(x.target.checked), disabled: g }),
        "I reviewed the changed converted notes; keep their latest contents when resuming"
      ] }),
      /* @__PURE__ */ f("div", { className: "qz-settings-actions", children: [
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "primary", type: "button", disabled: g || !!n || r.complete || !r.tasks.length, onClick: () => void h(v), children: r.backup ? "Resume and verify migration" : "Back up and migrate" }),
        /* @__PURE__ */ l("button", { className: "qz-button", "data-variant": "quiet", type: "button", disabled: g, onClick: () => i(null), children: "Cancel" })
      ] })
    ] }),
    o && /* @__PURE__ */ f("div", { className: "qz-settings-notice qz-settings-result", role: "status", children: [
      /* @__PURE__ */ f("p", { children: [
        o.migrated.length,
        " ticket note(s) migrated. ",
        o.complete ? "Migration verified." : `${o.remaining} task(s) remain; preview again to continue.`
      ] }),
      /* @__PURE__ */ f("code", { className: "qz-mono qz-muted", children: [
        "Backup: ",
        o.backup.directory
      ] })
    ] }),
    /* @__PURE__ */ l(we, { failure: m })
  ] });
}
const on = `${We}/preferences`, ln = 5e3, Xu = 3e4;
function Rt(e, t) {
  return {
    ...e,
    ...t,
    ...t.noteFolders && { noteFolders: { ...e.noteFolders, ...t.noteFolders } },
    ...t.folderAppearance && { folderAppearance: { ...e.folderAppearance, ...t.folderAppearance } },
    ...t.laneSort && { laneSort: { ...e.laneSort, ...t.laneSort } },
    ...t.conversations && { conversations: { ...e.conversations, ...t.conversations } }
  };
}
function Nt(e, t) {
  const n = Object.entries(t).filter(([a, r]) => (e == null ? void 0 : e[a]) !== r);
  return n.length ? Object.fromEntries(n) : void 0;
}
function Oa(e, t) {
  const { noteFolders: n, folderAppearance: a, laneSort: r, conversations: i, ...o } = t, s = Object.fromEntries(Object.entries(o).filter(([g, m]) => e[g] !== m)), c = n && Nt(e.noteFolders, n), u = a && Nt(e.folderAppearance, a), p = r && Nt(e.laneSort, r), d = i && Nt(e.conversations, i);
  return c && (s.noteFolders = c), u && (s.folderAppearance = u), p && (s.laneSort = p), d && (s.conversations = d), s;
}
const Yu = /* @__PURE__ */ new Set(["lastTab", "conversations"]);
function Vu(e) {
  const [t, n] = T(Nu), a = ae(t), r = ae(), [i, o] = T("loading"), [s, c] = T(!1), u = je((d) => (a.current = d, n(d), Da(d)), []), p = je((d) => {
    var h;
    const g = a.current, m = Oa(g.values, d);
    Object.keys(m).length && (u({ ...g, values: Rt(g.values, m), pending: Rt(g.pending, m) }), (h = r.current) == null || h.call(r));
  }, [u]);
  return ue(() => {
    let d = !1, g = !1, m = !1, h;
    const z = () => ({ signal: AbortSignal.timeout(ln) }), v = async () => {
      if (!(d || g)) {
        clearTimeout(h), g = !0;
        try {
          if (!m) {
            const { legacy: x } = a.current, _ = await Ee(Object.keys(x).length ? e.patch(on, { changes: x, onlyIfMissing: !0 }, z()) : e.get(on, z()), ln);
            if (d) return;
            const { pending: w } = a.current;
            u({ values: Rt(Bt(_.preferences), w), pending: w, legacy: {} }), m = !0;
          }
          for (; Object.keys(a.current.pending).length; ) {
            const x = a.current.pending;
            Object.keys(x).some((q) => !Yu.has(q)) && o("saving");
            const _ = await Ee(e.patch(on, { changes: x }, z()), ln);
            if (d) return;
            const w = Oa(x, a.current.pending);
            u({ values: Rt(Bt(_.preferences), w), pending: w, legacy: {} });
          }
          o("saved");
        } catch {
          if (d) return;
          o(Da(a.current) ? "local" : "unavailable"), h = setTimeout(() => void v(), Xu);
        } finally {
          g = !1, d || c(!0);
        }
      }
    };
    return r.current = () => void v(), v(), () => {
      d = !0, clearTimeout(h), r.current = void 0;
    };
  }, [e, u]), { preferences: t.values, status: i, ready: s, update: p };
}
const Qu = '.qz-app{--qz-canvas: var(--bg, Canvas);--qz-surface: var(--card, Canvas);--qz-elevated: var(--bg-elevated, Canvas);--qz-border: var(--border, color-mix(in srgb, CanvasText 18%, Canvas));--qz-text: var(--text-strong, CanvasText);--qz-muted: color-mix(in srgb, var(--muted, CanvasText) 78%, var(--qz-text));--qz-scale: 1;--qz-action-size: 32px;--qz-accent: var(--qz-accent-override, var(--accent, LinkText));--qz-accent-soft: var(--accent-subtle, color-mix(in srgb, var(--qz-accent) 13%, transparent));--qz-link: color-mix(in srgb, var(--qz-accent) 70%, var(--qz-text));--qz-ok: var(--ok, #4e9a6b);--qz-warning: var(--warn, #ad7628);--qz-danger: var(--danger, #c7465d);--qz-info: var(--info, var(--qz-accent));container:qz-app / inline-size;width:100%;max-width:1560px;min-width:0;margin-inline:auto;padding:24px clamp(16px,3%,40px) 36px;color:var(--qz-text)}.qz-app,.qz-app *{box-sizing:border-box}.qz-app [hidden]{display:none!important}.qz-app[data-contrast=high]{--qz-border: var(--qz-text);--qz-muted: var(--qz-text)}.qz-app[data-accent=custom]{--qz-accent-soft: color-mix(in srgb, var(--qz-accent) 13%, transparent)}.qz-app[data-motion=reduced] :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}@media (prefers-reduced-motion: reduce){.qz-app :where(*,*:before,*:after){animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}.qz-app :where(h1,h2,h3,p,ul){margin:0}.qz-app :where(button,input,textarea,select){font:inherit}.qz-app :is(button,summary,input,textarea,select,.qz-board):focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-app :is(button,input,textarea,select):disabled{opacity:.55;cursor:default}.qz-app input[type=checkbox]{accent-color:var(--qz-accent)}.qz-icon{width:1rem;height:1rem;flex:none}.qz-header,.qz-brand,.qz-tabs,.qz-view-heading,.qz-toolbar,.qz-actions,.qz-inline-field{display:flex;align-items:center;min-width:0}.qz-header,.qz-view-heading,.qz-toolbar{justify-content:space-between;flex-wrap:wrap;gap:12px 20px}.qz-header{padding:0 0 12px;border-bottom:1px solid var(--qz-border)}.qz-brand{gap:9px}.qz-mark{display:grid;place-items:center;flex:none;width:36px;height:36px;border:1px solid color-mix(in srgb,var(--qz-accent) 34%,var(--qz-border));border-radius:13px;background:linear-gradient(145deg,var(--qz-accent-soft),var(--qz-surface));color:var(--qz-accent)}.qz-mark .qz-icon{width:21px;height:21px}.qz-brand h1{font-size:calc(21px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.035em;line-height:1.1}.qz-workspace{flex:0 1 auto;max-width:100%}.qz-workspace .qz-input{max-width:min(240px,65vw)}.qz-folder-dot{width:12px;height:12px;flex:none;border:1px solid var(--qz-border);border-radius:50%}.qz-return{justify-self:start;margin-block-end:6px}.qz-preference-notice{margin-block-end:12px}.qz-tabs{max-width:100%;gap:3px;padding:4px;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-tabs button{display:flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:6px 12px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;cursor:pointer}.qz-tabs button:hover{color:var(--qz-text);background:var(--qz-elevated)}.qz-tabs button[aria-selected=true]{border-color:color-mix(in srgb,var(--qz-accent) 25%,var(--qz-border));background:var(--qz-accent-soft);color:var(--qz-text)}.qz-tabs button[aria-selected=true] .qz-icon{color:var(--qz-accent)}.qz-content{padding-top:24px}.qz-stack{display:grid;gap:14px;min-width:0}.qz-section-title{font-size:calc(27px * var(--qz-scale, 1));font-weight:700;letter-spacing:-.032em;line-height:1.17}.qz-section-description{margin-top:5px;color:var(--qz-muted)}.qz-muted{color:var(--qz-muted);font-weight:400}.qz-mono{font:400 calc(12px * var(--qz-scale, 1))/1.5 var(--mono, ui-monospace, monospace)}.qz-path{display:block;min-width:0;overflow:hidden;color:var(--qz-muted);text-overflow:ellipsis;white-space:nowrap}.qz-note-headings :is(h1,h2,h3,h4,h5,h6){color:var(--qz-note-heading-color, var(--qz-preview-text, var(--qz-text)));line-height:1.25;font-weight:600}.qz-note-headings h1{font-size:1.802em;font-weight:700}.qz-note-headings h2{font-size:1.602em}.qz-note-headings h3{font-size:1.422em}.qz-note-headings h4{font-size:1.278em}.qz-note-headings h5{font-size:1.121em}.qz-note-headings h6{font-size:1em}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h1,h2),.qz-app[data-note-heading-lines=all] .qz-note-headings :is(h1,h2,h3,h4,h5,h6){padding-block-end:.25em;border-block-end:1px solid var(--qz-note-line-color, var(--mdnb-heading-rule-soft, var(--qz-border)))}.qz-app[data-note-heading-lines=theme] .qz-note-headings :is(h3,h4,h5,h6){padding-inline-start:8px;margin-inline-start:-10px;border-inline-start:2px solid var(--qz-note-line-color, var(--mdnb-heading-rail, var(--qz-border)))}.qz-actions{gap:6px;flex-wrap:wrap}.qz-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;max-width:100%;min-height:36px;padding:5px 11px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-surface);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1));font-weight:600;text-align:center;cursor:pointer}.qz-button:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-button[data-variant=primary]{border-color:var(--qz-accent);background:var(--qz-accent);color:var(--accent-fg, var(--qz-canvas))}.qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--accent-hover, var(--qz-accent));background:var(--accent-hover, var(--qz-accent))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]{color:var(--qz-accent-foreground, var(--qz-canvas))}.qz-app[data-accent=custom] .qz-button[data-variant=primary]:not(:disabled):hover{border-color:var(--qz-accent);background:color-mix(in srgb,var(--qz-accent) 90%,var(--qz-canvas))}.qz-button[data-variant=quiet]{border-color:transparent;background:transparent;color:var(--qz-muted)}.qz-button[data-variant=quiet]:not(:disabled):hover{color:var(--qz-text)}.qz-icon-button{min-width:36px;padding-inline:8px}.qz-input{min-width:0;max-width:100%;min-height:36px;padding:6px 9px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-elevated);color:var(--qz-text);font-size:calc(13px * var(--qz-scale, 1))}.qz-input::placeholder{color:var(--qz-muted);opacity:1}.qz-field{display:grid;gap:5px;min-width:0;font-size:calc(13px * var(--qz-scale, 1));font-weight:600}.qz-field .qz-input{width:100%;font-weight:400}.qz-inline-field{gap:8px;color:var(--qz-muted);font-size:calc(13px * var(--qz-scale, 1))}.qz-inline-field .qz-input{max-width:min(36ch,52%);font-weight:600}.qz-check-label{display:flex;align-items:center;gap:8px}.qz-panel-surface{min-width:0;border:1px solid var(--qz-border);border-radius:12px;background:var(--qz-surface)}.qz-notice{padding:11px 13px;border:1px solid color-mix(in srgb,var(--qz-warning) 42%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-warning) 7%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-notice[data-variant=neutral]{border-color:var(--qz-border);background:var(--qz-surface)}.qz-notice.qz-error{border-color:color-mix(in srgb,var(--qz-danger) 53%,var(--qz-border));background:color-mix(in srgb,var(--qz-danger) 9%,var(--qz-surface))}.qz-empty{display:grid;place-items:center;gap:8px;padding:28px 16px;border:1px dashed var(--qz-border);border-radius:12px;color:var(--qz-muted);text-align:center}.qz-empty :is(h2,h3){color:var(--qz-text);font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-empty .qz-button{margin-top:4px}.qz-empty-icon,.qz-note-icon{display:grid;place-items:center;flex:none;width:36px;height:36px;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-visually-hidden{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.qz-board-meta{gap:2px 12px;padding-block:2px}.qz-board-meta>.qz-actions{margin-inline-start:auto}.qz-result-count{color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-weight:600}.qz-index{display:inline-flex;align-items:baseline;gap:7px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-index:empty{display:none}.qz-board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(172px,1fr);gap:10px;min-width:0;padding:2px 2px 10px;overflow-x:auto;overscroll-behavior-inline:contain}.qz-lane{--qz-status: var(--qz-muted);min-width:0;min-height:308px;padding:9px;border:1px solid color-mix(in srgb,var(--qz-status) 20%,var(--qz-border));border-radius:12px;background:linear-gradient(180deg,color-mix(in srgb,var(--qz-status) 7%,var(--qz-surface)),var(--qz-surface) 105px)}.qz-app [data-lane-status=ready]{--qz-status: var(--qz-info)}.qz-app [data-lane-status=in_progress]{--qz-status: var(--qz-accent)}.qz-app [data-lane-status=review]{--qz-status: var(--qz-warning)}.qz-app [data-lane-status=done]{--qz-status: var(--qz-ok)}.qz-app [data-lane-status=repair]{--qz-status: var(--qz-danger)}.qz-lane-heading{display:flex;align-items:center;gap:7px;padding:3px 2px 10px;font-size:calc(13px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-dot{width:8px;height:8px;flex:none;border-radius:50%;background:var(--qz-status, var(--qz-ok))}.qz-dot[data-attention=true]{background:var(--qz-warning)}.qz-count{margin-inline-start:auto;padding:1px 6px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-lane-empty{padding:11px;border:1px dashed var(--qz-border);border-radius:8px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));text-align:center}.qz-cards,.qz-todo-list{list-style:none;padding:0}.qz-cards{display:grid;gap:8px}.qz-cards li{min-width:0}.qz-cards li[draggable=true]{cursor:grab}.qz-cards li[draggable=true]:active{cursor:grabbing}.qz-ticket{border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-elevated);box-shadow:var(--shadow-sm, none)}.qz-ticket:hover,.qz-ticket:focus-within{border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-content{display:grid;gap:5px;padding:10px 10px 8px}.qz-note-link{display:flex;align-items:start;justify-content:space-between;gap:6px;padding:0;border:0;background:transparent;color:var(--qz-text);font-size:calc(14px * var(--qz-scale, 1));font-weight:650;line-height:1.4;text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-link .qz-icon{width:13px;height:13px;margin-top:3px;color:var(--qz-muted)}.qz-note-link:hover{text-decoration:underline}.qz-ticket-progress{display:flex;align-items:center;gap:8px;margin-top:3px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-ticket-progress progress{width:min(54px,40%);height:5px;accent-color:var(--qz-ok);border:0;border-radius:6px;overflow:hidden}.qz-ticket-progress progress::-webkit-progress-bar{background:var(--qz-border)}.qz-ticket-progress progress::-webkit-progress-value{border-radius:6px;background:var(--qz-ok)}.qz-badge{padding:2px 5px;border-radius:5px;background:color-mix(in srgb,var(--qz-warning) 17%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-ticket-footer{position:relative;padding:5px;border-top:1px solid var(--qz-border)}.qz-ticket-status{padding-inline-end:calc(var(--qz-action-size) + 7px)}.qz-ticket-status .qz-input{width:100%;min-height:var(--qz-action-size);padding:3px 6px;border-color:var(--qz-border);background:var(--qz-surface);color:var(--qz-text)}.qz-ticket-status .qz-input:not(:disabled):hover{background:var(--qz-elevated);border-color:var(--border-strong, var(--qz-muted))}.qz-ticket-actions summary{position:absolute;inset-block-start:5px;inset-inline-end:5px;min-height:var(--qz-action-size);min-width:var(--qz-action-size);list-style:none}.qz-ticket-actions summary::-webkit-details-marker{display:none}.qz-ticket-action-list{display:grid;gap:1px;margin-top:5px;padding-top:5px;border-top:1px solid var(--qz-border)}.qz-ticket-action-list .qz-button{justify-content:start;min-height:32px;text-align:start}.qz-ticket-action-list .qz-destructive:not(:disabled),.qz-notice .qz-destructive:not(:disabled){color:var(--qz-danger)}.qz-app [role=alertdialog]:focus-visible{outline:2px solid var(--qz-accent);outline-offset:2px}.qz-lane[data-drop-target]{border-color:var(--qz-accent);box-shadow:0 0 0 2px var(--qz-accent-soft),inset 0 0 0 1px var(--qz-accent)}.qz-cards li[data-drop-before]{box-shadow:0 -3px 0 -1px var(--qz-accent)}.qz-cards li[data-drop-before]{position:relative}.qz-cards li[data-drop-before]:before{content:"";position:absolute;inset-inline:0;inset-block-start:-6px;height:3px;border-radius:2px;background:var(--qz-accent)}.qz-ticket-form{display:grid;gap:12px;max-width:630px;padding:16px}.qz-ticket-form h3{font-size:calc(17px * var(--qz-scale, 1));font-weight:650}.qz-note-preview{max-height:180px;margin:0;padding:10px;overflow:auto;background:var(--qz-canvas);white-space:pre-wrap;overflow-wrap:anywhere}.qz-todos{width:100%;max-width:1100px;margin-inline:auto}.qz-todo-filters{display:flex;flex-wrap:wrap;gap:12px;padding:12px}.qz-todo-filters .qz-field{flex:1 1 135px}.qz-todo-filters .qz-field:first-child{flex:3 1 245px}.qz-search{position:relative;display:block}.qz-search .qz-icon{position:absolute;inset-block-start:10px;inset-inline-start:9px;color:var(--qz-muted);pointer-events:none}.qz-search .qz-input{padding-inline-start:32px}.qz-todo-header{display:flex;align-items:center;gap:10px;min-width:0;padding:12px 14px}.qz-todo-identity{flex:1;min-width:0}.qz-todo-identity h3{display:flex;align-items:center;flex-wrap:wrap;gap:5px 9px;font-size:calc(15px * var(--qz-scale, 1));font-weight:650;overflow-wrap:anywhere}.qz-todo-meta{display:flex;align-items:baseline;gap:6px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-meta>span:first-child{min-width:0;overflow-wrap:anywhere}.qz-status-pill{--qz-status: var(--qz-muted);display:inline-flex;align-items:center;gap:5px;padding:1px 7px;border-radius:999px;background:color-mix(in srgb,var(--qz-status) 13%,var(--qz-surface));font-size:calc(12px * var(--qz-scale, 1));font-weight:500}.qz-status-pill .qz-dot{width:6px;height:6px}.qz-todo-row{display:flex;align-items:center;border-top:1px solid var(--qz-border)}.qz-todo-row:hover,.qz-todo-row:focus-within{background:var(--qz-elevated)}.qz-todo-row:last-child{border-radius:0 0 12px 12px}.qz-todo-check{display:flex;align-items:baseline;gap:10px;flex:1;min-width:0;padding:10px 14px;overflow-wrap:anywhere;cursor:pointer}.qz-todo-check input{flex:none;align-self:start;width:16px;height:16px;margin:2px 0 0}.qz-todo-check:has(input:disabled){cursor:default}.qz-todo-row[data-checked=true] .qz-todo-check span{color:var(--qz-muted);text-decoration:line-through}.qz-todo-row>.qz-button{margin-inline-end:6px}@container qz-app (max-width: 650px){.qz-board{grid-auto-columns:clamp(170px,65cqi,244px)}}@container qz-app (max-width: 520px){.qz-header{gap:14px;padding-bottom:14px}.qz-tabs{width:100%;order:1}.qz-tabs button{flex:1;gap:5px;padding-inline:5px}.qz-content{padding-top:18px}.qz-section-title{font-size:calc(24px * var(--qz-scale, 1))}.qz-inline-field{width:100%}.qz-inline-field .qz-input{flex:1;max-width:none}.qz-board-meta>.qz-actions{margin-inline-start:0}.qz-todo-filters .qz-field:first-child{flex-basis:100%}.qz-todo-header{padding-inline:10px}.qz-todo-header .qz-note-icon{display:none}}@media (pointer: coarse){.qz-app{--qz-action-size: 44px}.qz-app :is(.qz-button,.qz-tabs button,.qz-input,.qz-ticket-status .qz-input,.qz-ticket-actions summary,.qz-note-tree :is(summary,button),.qz-todo-check,.qz-settings-check,.qz-note-link){min-height:44px}.qz-app :is(.qz-icon-button,.qz-color-swatches button){min-width:44px}.qz-color-swatches button{min-height:44px}.qz-todo-check input{width:22px;height:22px}.qz-note-link{align-items:center}}@media (hover: none){.qz-note-block .qz-note-edit-block{opacity:1}}@container qz-app (max-width: 440px){.qz-tabs .qz-icon{display:none}}@container qz-app (max-width: 360px){.qz-tabs button{padding-inline:2px}.qz-workspace .qz-input{max-width:min(140px,40vw)}}.qz-app[data-interface-text=large]{--qz-scale: 1.2}.qz-loading{padding:8px 2px}.qz-board-hint{font-size:calc(12px * var(--qz-scale, 1))}.qz-menu{position:relative}.qz-menu-list{position:absolute;inset-block-start:calc(100% + 4px);inset-inline-end:0;z-index:5;display:grid;gap:2px;min-width:200px;padding:4px;background:var(--qz-elevated);box-shadow:var(--shadow-md, 0 6px 20px rgb(0 0 0 / .18))}.qz-menu-list .qz-button{justify-content:start;width:100%;text-align:start}.qz-board-wrap{position:relative;min-width:0}.qz-board-wrap:before,.qz-board-wrap:after{content:"";position:absolute;inset-block:0;z-index:1;width:28px;opacity:0;pointer-events:none;transition:opacity .15s}.qz-board-wrap:before{inset-inline-start:0;background:linear-gradient(to right,var(--qz-canvas),transparent)}.qz-board-wrap:after{inset-inline-end:0;background:linear-gradient(to left,var(--qz-canvas),transparent)}.qz-board-wrap[data-more-start]:before,.qz-board-wrap[data-more-end]:after{opacity:.9}', ed = ".qz-chat{width:100%;max-width:1100px;margin-inline:auto}.qz-chat-workspace{min-width:0;overflow-wrap:anywhere}.qz-chat-embed{height:max(380px,calc(100dvh - 220px));overflow:hidden}.qz-chat-start{display:grid;gap:12px;min-width:0}.qz-chat-suggestions{justify-content:center}.qz-chat-above{display:grid;gap:8px;min-width:0;max-height:40dvh;overflow-y:auto}.qz-chat-above:empty{display:none}.qz-chat-embed .qz-chat-above{padding:8px 12px}.qz-chat-embed .qz-chat-above:empty{padding:0}.qz-chat-message{display:flex;align-items:center;justify-content:space-between;gap:8px}.qz-chat-failed{max-height:120px;margin:0;padding-inline-start:10px;border-inline-start:3px solid var(--qz-border);overflow-y:auto;white-space:pre-wrap}.qz-chat-chip{display:flex;align-items:center;justify-self:start;gap:7px;max-width:100%;padding-inline-start:10px;border:1px solid var(--qz-border);border-radius:8px;background:var(--qz-accent-soft)}.qz-chat-chip .qz-icon-button{flex:none}.qz-chat-note{gap:6px}.qz-chat-composer{display:grid;gap:8px;padding:10px}.qz-chat-composer textarea{width:100%;min-height:76px;resize:vertical}.qz-chat-composer .qz-actions{justify-content:flex-end}", td = '.qz-start-checklist{margin:0;padding-inline-start:1.5em;text-align:start}.qz-board-view-panel{padding:14px}.qz-board-view-settings{display:flex;flex-wrap:wrap;align-items:start;gap:16px 24px;font-size:calc(13px * var(--qz-scale, 1))}.qz-board-view-settings>.qz-check-label{align-self:center}.qz-board-setting-group{display:grid;gap:8px;min-inline-size:0;margin:0;padding:0;border:0}.qz-board-setting-group legend{margin-bottom:6px;padding:0;font-weight:600}.qz-board-order-group{flex-basis:100%}.qz-board-order-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:8px 12px}.qz-board[data-density=compact]{gap:6px}.qz-board[data-density=compact] .qz-lane{padding:6px}.qz-board[data-density=compact] .qz-lane-heading{padding-block-end:6px}.qz-board[data-density=compact] .qz-cards{gap:4px}.qz-board[data-density=compact] .qz-ticket-content{gap:2px;padding:6px}.qz-board[data-density=compact] .qz-ticket-footer{padding-block:2px}.qz-board[data-density=compact] .qz-ticket-actions summary{inset-block-start:2px}.qz-lane-help{margin:0 2px 8px;font-size:calc(12px * var(--qz-scale, 1))}.qz-folder-label{display:inline-flex;align-items:center;gap:4px;overflow-wrap:anywhere}.qz-folder-label-dot{flex:none;width:.55em;height:.55em;border-radius:50%;background:var(--qz-folder-label-color)}.qz-ticket-badges{flex-wrap:wrap}.qz-ticket-badges .qz-folder-label{padding:2px 5px;border:1px solid var(--qz-border);border-radius:5px;font-size:calc(12px * var(--qz-scale, 1))}.qz-todo-saved-filters{flex-basis:100%}.qz-todo-saved-filters summary{display:inline-flex;width:fit-content;list-style:none}.qz-todo-saved-filters summary::-webkit-details-marker{display:none}.qz-todo-saved-filters summary:after{content:"▾";color:var(--qz-muted)}.qz-todo-saved-filters[open] summary:after{content:"▴"}.qz-todo-saved-controls{display:grid;gap:8px;padding-block-start:10px}.qz-todo-saved-row{display:flex;flex-wrap:wrap;align-items:end;gap:8px}.qz-todo-filters .qz-todo-saved-row .qz-field{flex:0 1 240px}.qz-todo-saved-row>p{flex-basis:100%;font-size:calc(13px * var(--qz-scale, 1))}.qz-header{display:grid;grid-template-columns:1fr auto 1fr;align-items:center}.qz-header>.qz-workspace{justify-self:end}@container qz-app (max-width: 860px){.qz-header{display:flex}}.qz-success{display:flex;align-items:center;gap:7px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--qz-ok) 45%,var(--qz-border));border-radius:9px;background:color-mix(in srgb,var(--qz-ok) 9%,var(--qz-surface));font-size:calc(13px * var(--qz-scale, 1))}.qz-success .qz-icon{color:var(--qz-ok)}.qz-notice-action{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}.qz-form-hint,.qz-field-hint{font-size:calc(12px * var(--qz-scale, 1));font-weight:400}.qz-todo-heading{color:var(--qz-muted);font-size:.9em}@media (pointer: coarse){.qz-board-hint{display:none}}', nd = ".qz-notes-layout{display:grid;grid-template-columns:minmax(190px,1fr) minmax(0,3fr);gap:14px;align-items:start}.qz-note-browser,.qz-note-editor,.qz-note-create{display:grid;gap:12px;padding:14px}.qz-note-browser{max-height:72vh;overflow:auto}.qz-note-browser-heading{display:flex;align-items:center;gap:8px;min-width:0;font-size:calc(15px * var(--qz-scale, 1));overflow-wrap:anywhere}.qz-note-browser-icon{display:inline-flex;flex:none;color:var(--qz-accent)}.qz-note-pins{display:grid;gap:5px}.qz-note-pins h4{margin:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-note-create{grid-template-columns:minmax(0,1fr) auto;align-items:end}.qz-note-create .qz-error{grid-column:1 / -1}.qz-note-tree{display:grid;gap:3px;padding:0;list-style:none}.qz-note-tree .qz-note-tree{margin-inline-start:10px}.qz-note-tree :is(summary,button){width:100%;min-height:32px;padding:5px 7px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--qz-text);text-align:start;overflow-wrap:anywhere;cursor:pointer}.qz-note-tree :is(summary,button){display:flex;align-items:center;gap:7px}.qz-note-tree summary{list-style:none}.qz-note-tree summary::-webkit-details-marker{display:none}.qz-note-tree-arrow{display:flex;flex:none;transform:rotate(-90deg)}.qz-note-tree details[open]>summary>.qz-note-tree-arrow{transform:none}.qz-note-tree-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qz-note-tree :is(summary,button):hover{background:var(--qz-elevated)}.qz-note-tree button[aria-current=true]{border-color:color-mix(in srgb,var(--qz-accent) 26%,var(--qz-border));background:var(--qz-accent-soft)}.qz-note-toolbar{gap:8px}.qz-note-toolbar-file{display:flex;flex:1 1 18ch;align-items:center;gap:6px;min-width:0}.qz-note-toolbar-file .qz-path{min-width:0}.qz-note-toolbar .qz-note-pin-button{flex:none;padding-inline:8px}.qz-note-pin-button[aria-pressed=true]{color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-note-column{width:100%;max-width:800px;margin-inline:auto;padding-inline:20px}.qz-note-column-narrow{max-width:620px}.qz-note-column-wide{max-width:1000px}.qz-note-column-full{max-width:none}.qz-note-text,.qz-note-block-text{resize:vertical;font:400 var(--qz-note-raw-size, 16px)/var(--qz-note-line-height, 1.55) var(--mono, ui-monospace, monospace)}.qz-app:has(.qz-notes-tab:not([hidden]) .qz-note-source),.qz-content:has(>.qz-notes-tab:not([hidden]) .qz-note-source),.qz-notes-tab:has(.qz-note-source),.qz-notes-view:has(.qz-note-source),.qz-note-editor:has(.qz-note-source),.qz-note-source{display:flex;flex:1;flex-direction:column}.qz-notes-layout:has(.qz-note-source){flex:1}.qz-note-editor:has(.qz-note-source){align-self:stretch}.qz-note-text{flex:1 0 auto;min-height:360px}.qz-note-message{font-size:calc(12px * var(--qz-scale, 1))}.qz-note-message:empty{display:none}.qz-note-save-status{white-space:nowrap}.qz-note-pin-button[aria-disabled=true]{opacity:.55;cursor:default}.qz-notes-rendered{min-width:0;min-height:360px;padding-block:14px 32px;font:400 var(--qz-note-text-size, 16px)/var(--qz-note-line-height, 1.55) var(--qz-note-font, var(--font-body, sans-serif));overflow-wrap:anywhere}.qz-notes-rendered :is(p,ul,ol,pre,blockquote,table,h1,h2,h3,h4,h5,h6){margin:0 0 .9em}.qz-notes-rendered :is(ul,ol){padding-inline-start:1.5em}.qz-notes-rendered :is(code,pre){font-family:var(--mono, ui-monospace, monospace);font-size:.9em}.qz-notes-rendered pre code{font-size:inherit}.qz-notes-rendered pre{overflow-x:auto;padding:10px;border:1px solid var(--qz-border);border-radius:6px;background:var(--qz-elevated)}.qz-notes-rendered blockquote{padding:6px 12px;border-inline-start:3px solid var(--qz-border)}.qz-notes-rendered blockquote>:last-child{margin-block-end:0}.qz-notes-rendered :not(pre)>code{padding:.1em .3em;border-radius:4px;background:var(--qz-elevated)}.qz-notes-rendered :is(.hljs-keyword,.hljs-selector-tag,.hljs-meta){color:color-mix(in srgb,var(--qz-accent) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-string,.hljs-regexp){color:color-mix(in srgb,var(--qz-ok) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-number,.hljs-literal,.hljs-variable){color:color-mix(in srgb,var(--qz-warning) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-title,.hljs-attr,.hljs-built_in,.hljs-attribute){color:color-mix(in srgb,var(--qz-info) 65%,var(--qz-text))}.qz-notes-rendered :is(.hljs-comment,.hljs-quote){color:var(--qz-muted);font-style:italic}.qz-notes-rendered table{display:block;border-collapse:collapse;overflow-x:auto}.qz-notes-rendered :is(th,td){padding:5px 8px;border:1px solid var(--qz-border)}.qz-notes-rendered a{color:var(--qz-link)}.qz-note-task{list-style:none}.qz-note-task-checkbox{accent-color:var(--qz-accent);margin-inline:0 .25em}.qz-note-task-completed>.qz-note-task-text,.qz-note-task-completed>p>.qz-note-task-text{color:var(--qz-muted);text-decoration:line-through}.qz-note-block{position:relative;display:flow-root}.qz-note-block-content{cursor:text}.qz-note-block .qz-note-edit-block{position:absolute;inset-block-start:0;inset-inline-end:-20px;min-height:24px;width:24px;padding:2px;color:var(--qz-muted);opacity:0}.qz-note-block:hover .qz-note-edit-block,.qz-note-edit-block:focus-visible{opacity:1}.qz-note-block-editor{display:grid;gap:6px;margin-block-end:.9em}.qz-note-block-editor .qz-actions{justify-content:end}.qz-block-hint{margin-inline-end:auto}.qz-wikilink{max-width:100%;padding:0;border:0;background:transparent;color:var(--qz-link);font:inherit;text-align:start;text-decoration:underline;overflow-wrap:anywhere;cursor:pointer}.qz-note-backlinks{border-top:1px solid var(--qz-border);padding-top:12px}.qz-note-backlinks h3{margin:0 0 6px;font-size:calc(14px * var(--qz-scale, 1))}.qz-note-backlinks ul{display:grid;gap:4px;margin:0;padding-inline-start:1.25em}.qz-note-image{color:var(--qz-muted)}.qz-notes-back{display:none;justify-self:start}@container qz-app (max-width: 680px){.qz-notes-layout,.qz-note-create{grid-template-columns:minmax(0,1fr)}.qz-notes-layout:has(.qz-note-source){grid-template-rows:auto 1fr}.qz-note-browser{max-height:none}.qz-notes-layout[data-note-open]>.qz-note-browser{display:none}.qz-notes-layout[data-note-open]>.qz-notes-back{display:inline-flex}}", ad = '.qz-settings{display:grid;align-content:start;gap:20px;width:100%;max-width:1100px;min-width:0;margin-inline:auto;container:qz-settings / inline-size}.qz-settings .qz-settings-grid,.qz-settings-fields{display:grid;align-items:start;gap:20px}.qz-settings-fields{grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr))}.qz-settings-grid[data-empty]{align-items:start}.qz-settings-header{position:sticky;inset-block-start:0;z-index:2;padding-block:8px;background:var(--qz-canvas)}.qz-settings-header,.qz-settings-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.qz-settings-header{justify-content:space-between}.qz-settings-saved{font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-nav .qz-button[aria-current=true]{border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-onboarding{display:grid;gap:8px;padding-inline-start:20px;margin-block:0}.qz-settings-panel{display:grid;gap:12px;padding:16px}.qz-settings-panel .qz-settings-heading{justify-content:space-between}.qz-settings-panel .qz-settings-heading .qz-button{min-height:32px}.qz-settings-color-field{display:grid;gap:8px;min-width:0;font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-color-mode{display:flex;align-items:end;gap:6px;min-width:0}.qz-settings-color-mode .qz-field{flex:1}.qz-settings-color-field input[type=color]{flex:none;width:40px;padding:4px;cursor:pointer}.qz-color-swatches{display:flex;flex-wrap:wrap;gap:7px}.qz-color-swatches button{width:32px;height:32px;padding:0;border:1px solid var(--qz-border);border-radius:8px;cursor:pointer}.qz-color-swatches button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,inset 0 0 0 3px #000}.qz-settings-panel-preview{display:grid;gap:8px;min-width:0;padding:16px 20px;border:1px solid var(--qz-border);border-radius:8px;color:var(--qz-preview-text);background:var(--qz-preview-background);font-family:var(--qz-note-font, var(--font-body, sans-serif));font-size:var(--qz-note-text-size);line-height:var(--qz-note-line-height)}.qz-settings-panel-preview[data-preview-theme=light]{--qz-preview-background: #fff;--qz-preview-text: #20232a}.qz-settings-panel-preview[data-preview-theme=dark]{--qz-preview-background: #17191e;--qz-preview-text: #ececf0}.qz-settings-panel-preview>span{font-size:calc(13px * var(--qz-scale, 1))}@container qz-settings (min-width: 760px){.qz-settings .qz-settings-grid{grid-template-columns:minmax(0,1fr) minmax(260px,330px)}.qz-settings .qz-settings-grid[data-empty]{grid-template-columns:repeat(2,minmax(0,1fr))}}.qz-settings .qz-settings-folders,.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder,.qz-settings .qz-settings-migration,.qz-settings .qz-settings-notice{display:grid;min-width:0;gap:12px}.qz-settings .qz-settings-add,.qz-settings .qz-settings-folder{padding:16px}.qz-settings .qz-settings-add p{margin-block-start:4px}.qz-settings .qz-settings-add .qz-input{width:100%}.qz-settings .qz-settings-add>.qz-button{justify-self:start}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-folder-controls,.qz-settings .qz-settings-actions,.qz-settings .qz-settings-check{display:flex;align-items:center}.qz-settings .qz-settings-heading,.qz-settings .qz-settings-folder-identity,.qz-settings .qz-settings-check{gap:10px}.qz-settings .qz-settings-heading h3,.qz-settings .qz-settings-add h3,.qz-settings .qz-settings-folder h4{margin:0;color:var(--qz-text);font-size:calc(15px * var(--qz-scale, 1));font-weight:650}.qz-settings .qz-settings-count{padding:1px 7px;border:1px solid var(--qz-border);border-radius:999px;color:var(--qz-muted);font-size:calc(12px * var(--qz-scale, 1));font-variant-numeric:tabular-nums}.qz-settings .qz-settings-folder-icon{display:grid;flex:none;width:36px;height:36px;place-items:center;border-radius:9px;background:var(--qz-accent-soft);color:var(--qz-accent)}.qz-settings .qz-settings-folder-identity>div{display:grid;min-width:0;gap:3px;overflow-wrap:anywhere}.qz-settings .qz-settings-folder-controls{justify-content:space-between;flex-wrap:wrap;gap:8px 12px;padding-block-start:10px;border-top:1px solid var(--qz-border)}.qz-settings .qz-settings-actions{flex-wrap:wrap;gap:4px}.qz-settings .qz-settings-check{min-height:32px;font-size:calc(13px * var(--qz-scale, 1));cursor:pointer}.qz-settings .qz-settings-check input{flex:none;accent-color:var(--qz-accent)}.qz-settings .qz-settings-toggle{display:inline-grid;align-items:center;justify-items:start;-webkit-appearance:none;-moz-appearance:none;appearance:none;width:34px;height:20px;padding:2px;margin:0;border:1px solid var(--qz-muted);border-radius:999px;background:var(--qz-elevated);cursor:inherit}.qz-settings .qz-settings-toggle:before{width:12px;height:12px;border-radius:50%;background:var(--qz-muted);content:""}.qz-settings .qz-settings-toggle:checked{justify-items:end;border-color:var(--qz-accent);background:var(--qz-accent-soft)}.qz-settings .qz-settings-toggle:checked:before{background:var(--qz-accent)}.qz-settings .qz-settings-toggle:disabled{opacity:.6;cursor:default}@media (forced-colors: active){.qz-settings .qz-settings-toggle{display:inline-block;-webkit-appearance:auto;-moz-appearance:auto;appearance:auto;width:16px;height:16px}}.qz-settings .qz-settings-migration,.qz-settings .qz-settings-result{padding:12px;border:1px solid var(--qz-border);border-radius:9px;background:var(--qz-canvas);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings .qz-settings-migration{gap:6px}.qz-settings .qz-settings-notice{gap:8px;overflow-wrap:anywhere}.qz-settings .qz-settings-migration-files{max-height:200px;margin:0;padding-inline-start:20px;overflow-y:auto;list-style:disc}.qz-settings .qz-button[data-destructive]{color:var(--qz-danger)}.qz-settings-disclosure{border-top:1px solid var(--qz-border);font-size:calc(13px * var(--qz-scale, 1))}.qz-settings-disclosure>summary{padding-block:8px;font-weight:650;cursor:pointer}.qz-column-list{display:grid;gap:8px;padding:0;list-style:none}.qz-column-row{display:flex;flex-wrap:wrap;align-items:end;gap:6px 10px}.qz-column-row .qz-field{flex:1 1 140px}.qz-column-row .qz-field>span{overflow-wrap:anywhere}.qz-column-row .qz-input,.qz-agent-prompt{width:100%}.qz-column-row .qz-settings-actions{align-items:end}.qz-column-row>.qz-stack{flex:1 1 160px;gap:4px}.qz-settings-board-folder h4{margin-block:0 6px}.qz-settings-panel h4{margin-block:8px 0}', He = [
  { id: "chat", label: "Chat", icon: "chat" },
  { id: "tasks", label: "Tasks", icon: "board" },
  { id: "todos", label: "TODOs", icon: "checklist" },
  { id: "notes", label: "Notes", icon: "note" },
  { id: "settings", label: "Settings", icon: "settings" }
], Ia = { small: "14px", medium: "16px", large: "19px" }, rd = { compact: 1.45, normal: 1.65, relaxed: 1.9 }, id = { chat: "Back to Chat", tasks: "Back to board", todos: "Back to TODOs" };
function dd() {
  const e = pi(), { preferences: t, status: n, ready: a, update: r } = Vu(e), [i, o] = T(null), [s, c] = T(null), [u, p] = T(null), [d, g] = T(null), [m, h] = T(null), [z, v] = T(0), [x, _] = T({}), [w, q] = T(/* @__PURE__ */ new Set()), R = ae(!1), k = ae(null);
  ue(() => {
    let M = !1, ce = !1, le;
    const F = async () => {
      if (!(M || ce)) {
        ce = !0, clearTimeout(le);
        try {
          const X = await Ee(Ka(e));
          M || h(X);
        } catch {
          M || (le = setTimeout(() => void F(), 3e3));
        } finally {
          ce = !1;
        }
      }
    };
    return F(), window.addEventListener("focus", F), () => {
      M = !0, clearTimeout(le), window.removeEventListener("focus", F);
    };
  }, [e, z]);
  const N = i ?? (t.startOn === "last" ? t.lastTab : t.startOn);
  N === "chat" && (R.current = !0);
  const C = (m == null ? void 0 : m.filter((M) => M.companion)) ?? [], D = C.find((M) => M.id === t.workspaceId) ?? C[0], U = N === "notes" && u ? C.find((M) => M.id === u.workspaceId) ?? D : D, B = U ? t.folderAppearance[U.id] : void 0, V = (U == null ? void 0 : U.id) ?? null, Z = t.appearance, se = {
    "--qz-accent-override": Ge(t.accent),
    "--qz-accent-foreground": bs(t.accent),
    "--qz-note-heading-color": Ge(Z.headingColor),
    "--qz-note-line-color": Ge(Z.lineColor),
    "--qz-note-text-size": Ia[t.noteTextSize],
    "--qz-note-raw-size": Ia[t.rawTextSize],
    "--qz-note-line-height": rd[t.noteLineHeight],
    "--qz-note-font": t.noteFont === "mono" ? "var(--mono, ui-monospace, monospace)" : void 0
  }, J = N === "settings" ? s === "board" : !(N === "todos" && t.todoScope === "all"), E = (M) => {
    o(M), M !== "notes" && (p(null), g(null)), r({ lastTab: M });
  }, O = (M) => {
    var ce, le;
    return (le = (ce = k.current) == null ? void 0 : ce.querySelector(`#qz-tab-${M}`)) == null ? void 0 : le.focus();
  }, S = (M) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(M.key)) return;
    M.preventDefault();
    const ce = He.findIndex((F) => F.id === N), le = M.key === "Home" ? He[0] : M.key === "End" ? He[He.length - 1] : He[(ce + (M.key === "ArrowRight" ? 1 : He.length - 1)) % He.length];
    E(le.id), O(le.id);
  }, P = (M) => {
    c(M), E("settings"), O("settings");
  }, K = (M) => {
    (N === "chat" || N === "tasks" || N === "todos") && g({ tab: N, workspaceId: t.workspaceId }), p(M), E("notes"), O("notes");
  }, ee = () => {
    d && (r({ workspaceId: d.workspaceId }), E(d.tab), O(d.tab));
  }, W = (M) => {
    p(null), r({ workspaceId: M });
  }, oe = (M, ce = null) => {
    W(M.id), ce !== null && _((le) => ({ ...le, [M.uid]: ce })), E("chat"), O("chat");
  }, re = (M, ce) => _((le) => {
    if (le[M] !== ce) return le;
    const { [M]: F, ...X } = le;
    return X;
  }), pe = () => P("folders");
  return /* @__PURE__ */ f(
    "div",
    {
      className: "qz-app",
      "data-note-heading-lines": Z.headingLines,
      style: se,
      "data-contrast": t.highContrast ? "high" : void 0,
      "data-motion": t.motion,
      "data-interface-text": t.largerInterfaceText ? "large" : void 0,
      "data-accent": t.accent !== "theme" ? "custom" : void 0,
      children: [
        /* @__PURE__ */ l("style", { children: Qu }),
        /* @__PURE__ */ l("style", { children: ed }),
        /* @__PURE__ */ l("style", { children: td }),
        /* @__PURE__ */ l("style", { children: nd }),
        /* @__PURE__ */ l("style", { children: ad }),
        /* @__PURE__ */ f("header", { className: "qz-header", children: [
          /* @__PURE__ */ f("div", { className: "qz-brand", children: [
            /* @__PURE__ */ l("span", { className: "qz-mark", children: /* @__PURE__ */ l(ne, { name: "gem" }) }),
            /* @__PURE__ */ l("h1", { children: "Quartizo" })
          ] }),
          /* @__PURE__ */ l("div", { className: "qz-tabs", ref: k, role: "tablist", "aria-label": "Quartizo", onKeyDown: S, children: He.map((M) => /* @__PURE__ */ f(
            "button",
            {
              id: `qz-tab-${M.id}`,
              type: "button",
              role: "tab",
              "aria-selected": N === M.id,
              "aria-controls": "qz-panel",
              tabIndex: N === M.id ? 0 : -1,
              onClick: () => E(M.id),
              children: [
                /* @__PURE__ */ l(ne, { name: M.icon }),
                M.label
              ]
            },
            M.id
          )) }),
          J && /* @__PURE__ */ f("label", { className: "qz-workspace qz-inline-field", children: [
            (B == null ? void 0 : B.color) && B.color !== "theme" && /* @__PURE__ */ l(
              "span",
              {
                "aria-hidden": "true",
                className: "qz-folder-dot",
                style: { backgroundColor: Ge(B.color) }
              }
            ),
            /* @__PURE__ */ l("span", { children: "Workspace" }),
            /* @__PURE__ */ f(
              "select",
              {
                className: "qz-input",
                value: V ?? "",
                disabled: !C.length || !a,
                onChange: (M) => W(Number(M.currentTarget.value)),
                children: [
                  !U && /* @__PURE__ */ l("option", { value: "", children: m === null ? "Loading folders…" : "No folders connected" }),
                  C.map((M) => {
                    var le;
                    const ce = (le = t.folderAppearance[M.id]) == null ? void 0 : le.emoji;
                    return /* @__PURE__ */ l("option", { value: M.id, children: ce ? `${ce} ${M.name}` : M.name }, M.id);
                  })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ f("div", { className: "qz-content", id: "qz-panel", role: "tabpanel", "aria-labelledby": `qz-tab-${N}`, children: [
          n === "unavailable" && /* @__PURE__ */ l("p", { className: "qz-notice qz-preference-notice", role: "status", children: "Quartizo can’t save preferences. Changes are kept until you close or reload this page." }),
          /* @__PURE__ */ f(ye, { children: [
            R.current && /* @__PURE__ */ l("div", { hidden: N !== "chat", children: /* @__PURE__ */ l(
              Ui,
              {
                api: e,
                active: N === "chat",
                ready: a,
                workspaces: m && C,
                workspaceId: (D == null ? void 0 : D.id) ?? null,
                conversations: t.conversations,
                onPreferencesChange: r,
                notes: x,
                onNoteDone: re,
                unsavedNotes: w,
                onOpenNote: K,
                onSettings: pe
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: N !== "tasks", children: /* @__PURE__ */ l(
              xs,
              {
                api: e,
                active: N === "tasks",
                workspaceId: (D == null ? void 0 : D.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: pe,
                onBoardSettings: () => P("board"),
                onOpenNote: K,
                onAskChat: oe
              }
            ) }),
            /* @__PURE__ */ l("div", { hidden: N !== "todos", children: /* @__PURE__ */ l(
              Ds,
              {
                api: e,
                active: N === "todos",
                workspaceId: (D == null ? void 0 : D.id) ?? null,
                preferences: t,
                onPreferencesChange: r,
                onSettings: pe,
                onOpenNote: K
              }
            ) }),
            /* @__PURE__ */ f("div", { className: "qz-notes-tab", hidden: N !== "notes", children: [
              d && /* @__PURE__ */ f("button", { className: "qz-button qz-return", type: "button", "data-variant": "quiet", onClick: ee, children: [
                /* @__PURE__ */ l(ne, { name: "back" }),
                id[d.tab]
              ] }),
              /* @__PURE__ */ l(
                Mu,
                {
                  api: e,
                  active: N === "notes",
                  workspaceId: V,
                  request: u,
                  preferences: t,
                  onPreferencesChange: r,
                  onSettings: pe,
                  onAskChat: oe,
                  onUnsavedChange: q
                }
              )
            ] }),
            N === "settings" && /* @__PURE__ */ l(
              Pu,
              {
                api: e,
                preferences: t,
                onPreferencesChange: r,
                status: n,
                section: s,
                onSectionChange: c,
                workspaceId: V,
                onWorkspaceChange: W,
                onWorkspacesChanged: () => v((M) => M + 1)
              }
            )
          ] })
        ] })
      ]
    }
  );
}
export {
  dd as default
};
