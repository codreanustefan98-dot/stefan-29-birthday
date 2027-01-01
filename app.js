import { store, connect } from "./store.js?v=19";
import { PUZZLES, ICONS, dotPlate } from "./puzzles.js?v=19";

/* Everything private is encrypted. The key is the last part of the link (#k=...) and is never in the repo. */
const b64 = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const given = new URLSearchParams(location.hash.slice(1)).get("k");
let KEY; try { if (given) localStorage.setItem("b29-key", given); } catch {}
const open1 = async (url, k) => { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); const d = await r.arrayBuffer(); return crypto.subtle.decrypt({ name: "AES-GCM", iv: d.slice(0, 12) }, k, d.slice(12)); };
async function unlock() {
  let t = given; try { t ||= localStorage.getItem("b29-key"); } catch {}
  if (!t) throw new Error("no key");
  KEY = await crypto.subtle.importKey("raw", b64(t), "AES-GCM", false, ["decrypt"]);
  return JSON.parse(new TextDecoder().decode(await open1("pack.bin?v=19", KEY)));
}
export const C = await unlock().catch(e => {
  console.warn(e);
  const el = (t, p, ...k) => { const x = Object.assign(document.createElement(t), p); x.append(...k); return x; };
  const net = /pack\.bin|fetch/i.test(e.message), inp = el("input", { type: "text", placeholder: "Paste the full link here", autocomplete: "off" });
  inp.setAttribute("aria-label", "Paste the full link here");
  const msg = el("p", { className: "msg bad" });
  const go = () => { const v = inp.value.trim(), k = (v.match(/[#&?]k=([\w-]+)/) || v.match(/^([\w-]{22})$/) || [])[1]; if (!k) { msg.textContent = "That doesn't have the last part either. It should end with #k= and some letters."; return; } location.hash = "k=" + k; location.reload(); };
  document.querySelector("#hub").append(el("div", { className: "card" }, el("h2", {}, net ? "The page didn't load properly" : "This link is missing its last part"),
    el("p", {}, net ? "Check your connection and try again." : "Some apps cut the end off. Copy the whole link from the message and paste it here."),
    ...(net ? [] : [inp, el("p", {})]), el("button", { className: "btn sun wide", onclick: net ? () => location.reload() : go }, net ? "Try again" : "Open the game"), msg));
  throw e;
});
const urls = {};
const pic = id => urls[id] ||= open1("p/" + C.pics[id][0], KEY).then(b => URL.createObjectURL(new Blob([b], { type: "image/webp" }))).catch(e => { delete urls[id]; throw e; });
const CFG = window.CONFIG, DEV = new URLSearchParams(location.search).has("dev");
const HOST = new URLSearchParams(location.search).has("host");
const ROOM = CFG.live && !DEV ? "live" : "test";
const $ = s => document.querySelector(s), hub = $("#hub"), panel = $("#panel");
const PIDS = ["p1", "p2", "p3", "p4"];

/* ---------- helpers ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)");
export function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "html") e.innerHTML = v;
    else if (k === "style") e.style.cssText = v;
    else if (k in e && k !== "list") e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
}
export const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
export const img = (id, alt = "", cls = "") => {
  const e = h("img", { alt, className: cls, style: `aspect-ratio:${C.pics[id][1]}`, draggable: false });
  pic(id).then(u => { e.src = u; }).catch(() => { e.alt = "This photo didn't load"; }); return e;
};
const flip = (ids, cls) => { const e = img(ids[0], "A moving photo", cls); if (!still.matches) Promise.all(ids.map(pic)).then(u => { let i = 0; const t = setInterval(() => { if (i > 3 && !e.isConnected) return clearInterval(t); e.src = u[++i % u.length]; }, 480); }).catch(() => {}); return e; };
export function zoom(e) {
  const box = h("button", { className: "zoom", "aria-label": "Close the photo", onclick: () => box.remove() }, e); document.body.append(box); box.focus();
  box.onkeydown = k => { if (k.key === "Escape") box.remove(); };
}
const face = (id, cls = "") => C.stickers[id] ? h("img", { className: "stk " + cls, alt: "", src: C.stickers[id], draggable: false }) : null;
const load = (k, d) => { try { return JSON.parse(localStorage.getItem("b29-" + ROOM + "-" + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem("b29-" + ROOM + "-" + k, JSON.stringify(v)); } catch {} };
let toastT;
export function toast(t) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove("on"), 3800); }
export function confetti() {
  if (still.matches) return;
  const c = $("#confetti"), x = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight;
  const P = Array.from({ length: 130 }, () => ({ x: W / 2, y: H * .55, vx: (Math.random() - .5) * 17, vy: -Math.random() * 17 - 5, r: Math.random() * 6, c: ["#ffd12e", "#ff5f4a", "#4fce8d", "#5aa9ff", "#fff"][Math.random() * 5 | 0] }));
  let n = 0; (function f() {
    x.clearRect(0, 0, W, H);
    for (const p of P) { p.x += p.vx; p.y += p.vy; p.vy += .5; p.vx *= .985; p.r += .15; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-5, -3, 10, 6); x.restore(); }
    if (++n < 130) requestAnimationFrame(f); else x.clearRect(0, 0, W, H);
  })();
}

/* ---------- falling photos you can catch ---------- */
const ALL = [...C.rain, ...C.flips.map((_, i) => "flip" + i)];
const view = (id, cls) => id.startsWith("flip") ? flip(C.flips[id[4]], cls) : img(id, "A photo of friends", cls);
const caught = () => load(me + "caught", []);
let catchT;
function rain(n) {
  if (!me) return;
  const got = caught(), up = [...document.querySelectorAll(".fall")].map(e => e.dataset.id);
  const left = ALL.filter(id => !got.includes(id) && !up.includes(id)).sort(() => Math.random() - .5).slice(0, n);
  left.forEach((id, i) => {
    const b = h("button", { className: "fall", "aria-label": "Catch this photo", style: `left:${4 + Math.random() * 68}%;--r:${Math.random() * 50 - 25}deg;--d:${7 + Math.random() * 4}s;--w:${i * .55}s;top:${still.matches ? 8 + i % 5 * 17 + "%" : ""}`, onclick: () => {
      const c = caught(); if (!c.includes(id)) { c.push(id); save(me + "caught", c); }
      b.classList.add("got"); setTimeout(() => b.remove(), 450); toast(`Caught it! ${c.length} of ${ALL.length} in your album.`);
      clearTimeout(catchT); catchT = setTimeout(() => score({ caught: c.length }), 1500);
    } }, view(id));
    b.dataset.id = id; b.addEventListener("animationend", () => b.remove()); if (still.matches) setTimeout(() => b.remove(), 9000);
    $("#rain").append(b);
  });
}
setInterval(() => { if (me && !open && !document.hidden) rain(1); }, 16000);
function openAlbum() {
  show(b => {
    const all = grp("final").solved, c = all ? ALL : caught();
    b.append(topbar(), h("h2", {}, "Your album"), h("p", {}, all ? "The final lock is open, so here's every photo." : c.length ? `You've caught ${c.length} of ${ALL.length}. The rest appear when the final lock opens.` : "Nothing yet. Photos fall when a puzzle is solved, and now and then on the main screen. Tap one to catch it."),
      h("div", { className: "album" }, c.map(id => h("button", { "aria-label": "Open the photo", onclick: () => zoom(view(id)) }, view(id)))), onward(back, "Back to the game"));
  }, "album");
}

/* ---------- player and scores ---------- */
let me = load("me", null), open = null;
/* +1s live in the scores list with a label and who they came with. They only count as players once they've opened the game (at). */
const plus = () => Object.entries(store.state.scores).filter(([, s]) => s.label && C.people.some(p => p[0] === s.with)).map(([id, s]) => [id, `${s.label} (+1 of ${C.people.find(p => p[0] === s.with)[1].split(" (")[0]})`, s.group]);
/* Only a +1 that somebody else added can be on the list without having played. */
const played = s => !!s && !!(s.at || !s.label);
const everyone = () => [...C.people, ...plus()];
const person = id => C.people.find(p => p[0] === id) || plus().find(p => p[0] === id);
function addPlus(label, host) {
  label = label.trim().replace(/\s+/g, " ").slice(0, 30); if (!label) return null;
  const id = `p-${host}-${norm(label).toLowerCase().slice(0, 14) || Math.random().toString(36).slice(2, 8)}`, d = { name: id, label, with: host, group: person(host)[2] };
  store.state.scores[id] = { ...store.state.scores[id], ...d };
  store.merge("scores", id, d).catch(lost); return id;
}
const first = id => (person(id)?.[1] || "Someone").split(" (")[0];
const grp = g => store.state.groups[g] || {};
const solved = (g, p) => grp(g).solved?.[p];
const gotClue = g => grp(g).got;
const my = () => store.state.scores[me] || {};
const total = s => Object.values(s.pts || {}).reduce((a, b) => a + b, 0) - Object.values(s.hints || {}).reduce((a, n) => a + 15 * n * (n + 1) / 2, 0)   // 15, then 30, then 45
    - 5 * (s.wrong || 0) + (s.caught || 0);
/* Group points, the same for everyone in the group: clues sent, clues received while ahead, and time in the lead. */
const LEAD = 2 * 36e5, count = g => PIDS.filter(p => solved(g, p)).length;
const needer = g => PIDS.find(p => puzzle(g, p).needs);
const useful = g => !gotClue(g) && !solved(g, needer(g));   // a clue is worth nothing once they've solved it
const ahead = (a, b) => count(a) > count(b);
function leadTime() {
  const G = Object.keys(C.names), n = {}, ms = {}; G.forEach(g => { n[g] = ms[g] = 0; });
  const ev = G.flatMap(g => PIDS.filter(p => solved(g, p)).map(p => [solved(g, p).at, g])).sort((a, b) => a[0] - b[0]);
  const end = Math.max(grp("final").solved?.at || Date.now(), ...ev.map(e => e[0]));
  ev.forEach(([at, g], i) => { n[g]++; const top = Math.max(...G.map(k => n[k])), l = G.filter(k => n[k] === top); if (l.length === 1) ms[l[0]] += (ev[i + 1]?.[0] ?? end) - at; });
  return ms;
}
function bonus(g) {
  const sent = 20 * Object.keys(C.names).filter(k => gotClue(k)?.from === g).length, got = gotClue(g)?.ahead ? 30 : 0;
  const lead = Math.min(30, 5 * Math.floor(leadTime()[g] / LEAD));
  return { sent, got, lead, all: sent + got + lead };
}
const mine = () => total(my()) + bonus(person(me)[2]).all;
const score = d => store.merge("scores", me, { name: me, group: person(me)[2], ...d }).catch(lost);
const lost = e => { console.warn(e); toast("That didn't save. Check your connection."); };
const puzzle = (g, p) => C.paths[g][PIDS.indexOf(p)];
const groupDone = g => !!solved(g, "p4");

function solve(g, p) {
  const had = solved(g, p), mine = my().pts?.[p];
  if (!mine) score({ pts: { [p]: had ? 50 : 100 } });
  if (!had) store.merge("groups", g, { solved: { [p]: { by: me, at: Date.now() } } }).catch(lost);
  confetti(); rain(9);
}
function sendClue(g, s) {
  if (!useful(s.to)) return;
  const up = ahead(s.to, g);
  store.merge("groups", s.to, { got: { by: me, from: g, at: Date.now(), ahead: up } }).catch(lost);
  toast(`Sent. 20 points for everyone in ${C.names[g]}${up ? `, and 30 for ${C.names[s.to]}` : ""}.`);
}

/* ---------- panel ---------- */
let cleanup = null;
function show(build, key) {
  cleanup?.(); cleanup = null;
  if (!history.state?.p) history.pushState({ p: 1 }, "");
  open = key; document.body.classList.add("lock"); panel.hidden = false; panel.scrollTop = 0;
  const body = h("div", { className: "pin" }); if (me) body.dataset.g = person(me)[2];
  panel.replaceChildren(body); cleanup = build(body) || null;
}
function close() { cleanup?.(); cleanup = null; open = null; panel.hidden = true; panel.replaceChildren(); document.body.classList.remove("lock"); drawHub(); }
const back = () => { if (open) close(); };   // the phone's own Back button arrives as popstate
addEventListener("popstate", () => { if (open) close(); });
const onward = (go = back, t = "Continue") => h("button", { className: "btn sun wide onward", onclick: go }, t);
const topbar = (right) => h("div", { className: "top" }, h("button", { onclick: back }, "← Back"), right);

function hintBox(key, hints, title) {
  const used = () => my().hints?.[key] || 0;
  const box = h("div");
  const text = () => h("a", { className: "btn", target: "_blank", rel: "noopener", href: `https://wa.me/${C.mom}?text=` + encodeURIComponent(`Hi Vali's mom, it's ${first(me)}. I'm stuck on “${title}”. 🙏`) }, "Text Vali's mom");
  const list = () => { box.replaceChildren(...hints.slice(0, used()).map(t => h("div", { className: "note" }, t)), ...(used() >= hints.length ? [h("div", { className: "note" }, h("p", {}, "That's all she'll say on the phone. She does answer texts."), text())] : [])); btn.hidden = used() >= hints.length; btn.textContent = `Call Vali's mom (−${15 * (used() + 1)})`; };
  const btn = h("button", { onclick: async () => {
    const n = used(); if (n >= hints.length) return list();
    btn.disabled = true;
    for (const t of C.hintcall) { toast(t); await new Promise(r => setTimeout(r, 1300)); }
    await score({ hints: { [key]: n + 1 } }); btn.disabled = false; list(); box.scrollIntoView({ block: "center" });
  } }, "Call Vali's mom (−15)");
  list(); return { box, btn };
}
const itemCard = (icon, text) => h("div", { className: "item" }, h("div", { html: ICONS[icon], style: "display:contents" }), h("div", {}, text));

function openPuzzle(g, p, replay) {
  const z = puzzle(g, p), done = solved(g, p), mine = my().pts?.[p];
  if (done && !replay) return show(b => {
    b.append(topbar(), h("h2", {}, z.t), h("p", { className: "by" }, face(done.by, "sm"), `Solved by ${done.by === me ? "you" : first(done.by)}.`), h("p", {}, z.reward), z.pics && h("div", { className: "pics" }, z.pics.map(id => h("button", { "aria-label": "Open the photo", onclick: () => zoom(img(id)) }, img(id, "A photo")))) || "");
    if (z.digits) b.append(h("p", { className: "note" }, h("b", {}, "Letters and their digits: "), Object.entries(z.digits).map(([l, d]) => l + d).join("  ")));
    if (z.type === "order") b.append(h("div", { className: "initials" }, z.photos.map(q => h("i", { className: "on" }, h("span", {}, q.l, h("small", {}, q.n))))));
    if (z.ticket && z.type === "suitcase") b.append(itemCard("ticket", z.ticket));
    if (z.final) b.append(h("p", { className: "note" }, "Your group's final answer: ", h("b", {}, z.final)));
    if (z.send) {
      const s = z.send, sent = gotClue(s.to), ok = useful(s.to), to = C.names[s.to], up = ahead(s.to, g);
      b.append(itemCard(s.icon, h("div", {}, h("p", { style: "margin-bottom:8px" }, sent ? `${to} has ${s.label}. ${first(sent.by)} sent it.` : !ok ? `${to} managed without ${s.label}. It's worth nothing now.`
          : up ? `This would help ${to}, and they're ahead of you. Send it and everyone in your group gets 20 points, but everyone in theirs gets 30.` : `This would help ${to}, who aren't ahead of you. Send it and everyone in your group gets 20 points.`),
        ok && h("p", { style: "margin-bottom:8px" }, "If they solve it on their own first, you get nothing."),
        ok && h("button", { className: "btn sun", onclick: () => { sendClue(g, s); setTimeout(() => openPuzzle(g, p), 60); } }, `Send ${s.label} to ${to}`))));
    }
    const next = PIDS[PIDS.indexOf(p) + 1];
    b.append(h("div", { className: "row" }, onward(next ? () => openPuzzle(g, next) : back),
      !mine && h("button", { className: "btn ghost", onclick: () => openPuzzle(g, p, true) }, "Play it anyway (+50)")));
  }, "done-" + g + p);

  show(b => {
    const hb = hintBox(p, z.hints, z.t), msg = h("div", { className: "msg", role: "status" }), area = h("div");
    b.append(topbar(hb.btn), h("h2", {}, z.t), z.pic ? h("div", { className: "lead" }, img(z.pic, "A photo from the show")) : "", h("p", {}, z.intro), hb.box);
    const got = gotClue(g), needs = z.needs;
    if (needs) b.append(got ? itemCard(needs.icon, needs.text || `${C.names[needs.from]} sent you ${needs.label}.`)
      : h("div", { className: "note" }, h("p", {}, `${needs.need} ${C.names[needs.from]} ${needs.find}`),
        h("a", { className: "btn", target: "_blank", rel: "noopener", href: "https://wa.me/?text=" + encodeURIComponent(`${C.names[needs.from]}! ${needs.ask} It's 20 points for each of you. 🙏`) }, "Ask them on WhatsApp")));
    b.append(area, msg);
    const say = (t, ok) => { msg.textContent = t; msg.className = "msg " + (ok ? "ok" : "bad"); };
    const ctx = { z, h, norm, area, say, got: !!got, dev: DEV, mapsKey: CFG.mapsKey, people: C.people,
      mem: load(me + p + g, {}), save: v => save(me + p + g, v),
      wrong(t) { score({ wrong: (my().wrong || 0) + 1 }); say(t); },
      solve() { solve(g, p); setTimeout(() => { if (open === "play-" + g + p) openPuzzle(g, p); }, 900); } };
    if (DEV) b.append(h("button", { className: "btn ghost", onclick: ctx.solve }, "Dev: solve this"));
    return PUZZLES[z.type](ctx);
  }, "play-" + g + p);
}

/* ---------- other screens ---------- */
function openDead() {
  show(b => {
    let n = 0; const D = C.dead, line = h("p", { className: "msg ok" }, D.lines[0]);
    const nugs = Array.from({ length: 9 }, (_, i) => h("b", { style: `left:${10 + (i % 5) * 17}%;top:${44 + (i / 5 | 0) * 14}px` }, "🍗"));
    const drop = d => nugs.forEach((e, i) => { e.style.transform = d ? `translate(${(i * 37 % 60) - 30}px,${105 + i * 13 % 40}px) rotate(${i * 67}deg)` : ""; });
    const box = h("button", { className: "nug", "aria-label": "A box of nuggets", onclick: () => { if (n >= 3) return; n++; line.textContent = D.lines[n]; drop(n % 2); shots.append(...D.pics[n].map(id => h("button", { "aria-label": "Open the photo", onclick: () => zoom(img(id)) }, img(id, "A photo from that night")))); if (n === 3) b.append(h("p", {}, D.end), onward()); } }, nugs), shots = h("div", { className: "pics" });
    b.append(topbar(), h("h2", {}, D.t), h("p", {}, "Tap the box."), box, line, shots);
  }, "dead");
}
export const photo = (q, i, extra, pick) => h("div", { className: "ph" }, h("button", { className: "im", "aria-label": pick ? `Choose photo ${i + 1}` : `Open photo ${i + 1}`, onclick: pick || (() => zoom(img(q.pic))) }, img(q.pic, `Photo ${i + 1}`), h("b", {}, i + 1)), pick && h("button", { className: "mag", "aria-label": `Look closer at photo ${i + 1}`, onclick: () => zoom(img(q.pic)) }, "Look closer"), extra);

function openFinal() {
  show(b => {
    const F = C.final, hb = hintBox("final", F.hints, F.t), msg = h("div", { className: "msg bad", role: "status" }), cv = h("canvas", { className: "dots", width: 640, height: 640, "aria-label": "A circle of coloured dots with a hidden number" });
    const ins = ["First", "Second", "Third"].map(t => h("input", { type: "text", autocomplete: "off", "aria-label": t + " answer", placeholder: t + " answer", style: "margin-bottom:10px" }));
    const num = h("input", { type: "text", inputMode: "numeric", autocomplete: "off", "aria-label": "Number in the dots", placeholder: "The number in the dots", style: "margin-bottom:14px" });
    b.append(topbar(hb.btn), h("h2", {}, F.t), h("p", {}, F.intro), hb.box, ...ins, cv, num, h("button", { className: "btn wide", onclick: () => {
      const v = ins.map(i => norm(i.value)), right = v.every((x, i) => x === F.order[i]), same = [...v].sort().join() === [...F.order].sort().join();
      if (right && norm(num.value) === F.dots) return finish();
      score({ wrong: (my().wrong || 0) + 1 });
      msg.textContent = right ? (norm(num.value) === F.decoy ? F.wrongDecoy : F.wrongDots) : same ? F.wrongOrder : "No one will remember these answers. At least one is wrong.";
    } }, "Open it"), msg);
    if (DEV) b.append(h("button", { className: "btn ghost", onclick: finish }, "Dev: solve this"));
    dotPlate(cv, F.dots, F.decoy);
  }, "final");
}
function finish() {
  score({ pts: { final: 100 } });
  if (!grp("final").solved) store.merge("groups", "final", { solved: { by: me, at: Date.now() } }).catch(lost);
  confetti(); if (open) back(); rain(24);
}
function openWish() {
  show(b => {
    const W = C.candles, inp = h("input", { type: "text", autocomplete: "off", "aria-label": "The word" }), msg = h("div", { className: "msg bad", role: "status" });
    const list = () => b.replaceChildren(topbar(), h("h2", {}, W.t), h("p", {}, W.intro), h("p", { className: "note" }, h("b", {}, W.note)), h("ul", { className: "steps" }, W.items.map((i, n) => h("li", { className: "item" }, h("div", {}, h("b", {}, `${n + 1}. ${i[0]}`), i[1] && h("span", {}, i[1]))))), onward());
    if (load(me + "wish", 0)) return list();
    b.append(topbar(), h("h2", {}, W.ask), h("p", {}, "One of them isn't blinking like the others."), inp, h("p"), h("button", { className: "btn wide", onclick: () => { if (norm(inp.value) === W.word) { save(me + "wish", 1); confetti(); list(); } else msg.textContent = W.no; } }, "Blow them out"), msg);
  }, "wish");
}
function openBoard() {
  show(b => {
    const S = Object.values(store.state.scores).filter(s => played(s) && person(s.name)), g0 = person(me)[2], b0 = bonus(g0), fmt = n => Math.round(n);
    const avg = g => { const l = S.filter(s => s.group === g); return (l.length ? l.reduce((a, s) => a + total(s), 0) / l.length : 0) + bonus(g).all; };
    b.append(topbar(), h("h2", {}, "Leaderboard"), h("h3", {}, "Groups"), h("table", {}, h("tr", {}, h("th", {}, "Group"), h("th", {}, "Solved"), h("th", {}, "Points per player")),
      Object.keys(C.names).sort((a, c) => avg(c) - avg(a)).map(g => h("tr", {}, h("td", {}, h("b", {}, C.names[g])), h("td", {}, PIDS.filter(p => solved(g, p)).length + " of 4"), h("td", {}, fmt(avg(g)))))),
      h("h3", {}, "Group bonus"), h("table", {}, h("tr", {}, ["Group", "Clues sent", "Clue while ahead", "In the lead"].map(t => h("th", {}, t))), Object.keys(C.names).map(g => { const q = bonus(g); return h("tr", {}, h("td", {}, h("b", {}, C.names[g])), h("td", {}, q.sent), h("td", {}, q.got), h("td", {}, q.lead)); })),
      h("h3", {}, "Inside " + C.names[g0]), h("table", {}, S.filter(s => s.group === g0).sort((a, c) => total(c) - total(a)).map((s, i) => h("tr", {}, h("td", {}, h("span", { className: "by" }, face(s.name, "sm"), `${i + 1}. ${first(s.name)}${s.name === me ? " (you)" : ""}`)), h("td", {}, fmt(total(s) + b0.all))))),
      h("p", { style: "margin-top:16px;color:var(--soft)" }, "First to solve gets 100, and playing it later gets 50. Each photo you catch is 1. Hints cost 15, then 30, then 45 on the same puzzle, and wrong answers cost 5. The group bonus is added to everyone in that group."), onward(back, "Back to the game"));
  }, "board");
}
function openRules() { show(b => { b.append(h("h2", { style: "margin-top:14px" }, "How this works"), h("ol", { className: "rules" }, C.rules.map(r => h("li", {}, r))), onward()); }, "rules"); }

/* ---------- main screen ---------- */
const cake = `<svg viewBox="0 0 210 170" aria-hidden="true"><ellipse cx="105" cy="160" rx="100" ry="9" fill="#13285f"/><rect x="22" y="100" width="166" height="56" rx="10" fill="#ff5f4a"/><path d="M22 112q0-14 14-14h138q14 0 14 14v8q-10 12-21 0-10 12-21 0-10 12-21 0-10 12-20 0-10 12-21 0-10 12-21 0-10 12-20 0-10 12-21 0z" fill="#fff"/><rect x="50" y="64" width="110" height="38" rx="8" fill="#ffd12e"/>${[0, 1, 2, 3, 4].map(i => `<rect x="${59 + i * 21}" y="38" width="8" height="28" rx="2" fill="${i % 2 ? "#5aa9ff" : "#fff"}"/><path class="flame" data-i="${i}" d="M${63 + i * 21} 15q8 11 0 20q-8-9 0-20z" fill="#ffb21c"/>`).join("")}</svg>`;
const ang = (a, r) => `${50 + r * Math.sin(a)} ${50 - r * Math.cos(a)}`;
const clock = `<svg class="clock" viewBox="0 0 100 100" role="img" aria-label="A clock showing 3:12"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#16203f" stroke-width="6"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${ang(i * Math.PI / 6, 38)}L${ang(i * Math.PI / 6, i % 3 ? 34 : 30)}" stroke="#16203f" stroke-width="3"/>`).join("")}<path d="M50 50L${ang(Math.PI * 2 * (3.2 / 12), 20)}" stroke="#16203f" stroke-width="7" stroke-linecap="round"/><path d="M50 50L${ang(Math.PI * 2 * .2, 31)}" stroke="#ff5f4a" stroke-width="4.5" stroke-linecap="round"/><circle cx="50" cy="50" r="4" fill="#16203f"/></svg>`;
let picks; const crew = () => { const all = C.people.map(p => p[0]).filter(id => id !== me).sort(() => Math.random() - .5); if (!picks || picks.me !== me) { picks = ["host", ...(C.stickers[me] ? [me] : []), ...all].slice(0, 5); picks.me = me; } return picks; };
const scene = () => h("div", { className: "scene" }, h("div", { html: clock, style: "display:contents" }),
  crew().map((id, i) => h("span", { className: "spot s" + i }, face(id))),
  h("button", { className: "cakebtn", "aria-label": "A birthday cake with five candles", onclick: () => me && openWish(), html: cake }));

/* One candle says something, slowly, in dots and dashes. */
const MORSE = { B: "-...", R: ".-.", E: ".", A: ".-", D: "-.." };
const seq = []; for (const l of C.candles.word) { for (const s of MORSE[l]) seq.push([1, s === "-" ? 3 : 1], [0, 1]); seq[seq.length - 1][1] = 3; } seq[seq.length - 1][1] = 12;
let mi = 0; (function tick() {
  const [on, n] = seq[mi++ % seq.length];
  document.querySelectorAll('.flame[data-i="2"]').forEach(f => { f.style.opacity = on ? 1 : .08; });
  setTimeout(tick, n * 380);
})();
setInterval(() => { if (!still.matches) document.querySelectorAll('.flame:not([data-i="2"])').forEach(f => { f.style.transform = `scale(${.9 + Math.random() * .15},${.85 + Math.random() * .25})`; }); }, 240);

/* ?host: who's coming and how far everyone is. It only reads. */
function hostBoard() {
  const S = Object.values(store.state.scores).filter(s => played(s) && person(s.name)), G = Object.keys(C.names), B = Object.fromEntries(G.map(g => [g, bonus(g)])), fmt = n => Math.round(n);
  const avg = g => { const l = S.filter(s => s.group === g); return (l.length ? l.reduce((a, s) => a + total(s), 0) / l.length : 0) + B[g].all; }, pts = s => total(s) + B[s.group].all;
  const tab = (heads, rows) => h("table", {}, h("tr", {}, heads.map(t => h("th", {}, t))), rows.map(r => h("tr", {}, r.map((c, i) => h("td", {}, i ? c : h("b", {}, c))))));
  return h("div", { className: "card" }, h("h2", {}, "Leaderboard"), h("h3", {}, "Groups"), tab(["Group", "Solved", "Points per player"], [...G].sort((a, c) => avg(c) - avg(a)).map(g => [C.names[g], count(g) + " of 4", fmt(avg(g))])),
    h("h3", {}, "Group bonus"), tab(["Group", "Clues sent", "Clue while ahead", "In the lead"], G.map(g => [C.names[g], B[g].sent, B[g].got, B[g].lead])),
    h("h3", {}, "Everyone playing"), S.length ? tab(["Player", "Group", "Points"], [...S].sort((a, c) => pts(c) - pts(a)).map((s, i) => [`${i + 1}. ${person(s.name)[1]}`, C.names[s.group], fmt(pts(s))])) : h("p", {}, "Nobody has started yet."));
}
function hostPage() {
  const S = store.state, P = everyone(), ans = id => S.rsvp[id]?.ans, n = a => P.filter(p => ans(p[0]) === a).length;
  const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 60 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };
  return [h("h1", {}, "IT'S MY BIRTHDAY!"), hostBoard(), h("div", { className: "card" }, h("h2", {}, "Who's coming"), h("p", {}, `${n("yes")} yes, ${n("no")} no, ${P.length - n("yes") - n("no")} no answer yet.`),
    ...Object.keys(C.names).flatMap(g => { const last = PIDS.filter(p => solved(g, p)).map(p => solved(g, p).at).sort().pop();
      return [h("h3", {}, `${C.names[g]}: ${count(g)} of 4 solved${last ? ", last one " + ago(last) : ""}`), h("table", {}, P.filter(p => p[2] === g).map(p => h("tr", {}, h("td", {}, p[1]), h("td", {}, { yes: "✓ Coming", no: "Can't make it" }[ans(p[0])] || (played(S.scores[p[0]]) ? "Playing" : "Not opened yet")))))]; }),
    h("p", { style: "margin-top:16px" }, grp("final").solved ? `${first(grp("final").solved.by)} opened the Final Lock.` : "The Final Lock is still closed."))];
}
function drawHub() {
  if (HOST) return hub.replaceChildren(...hostPage(), h("p", { className: "foot" }, CFG.version + (ROOM === "test" ? " · test room" : " · real game")));
  const kids = [h("h1", {}, "IT'S MY BIRTHDAY!"), scene()];
  if (!me) hub.dataset.g = "", kids.push(login());
  else {
    const g = hub.dataset.g = person(me)[2], allDone = Object.keys(C.names).every(groupDone), fin = grp("final").solved;
    kids.push(h("div", { className: "who" }, h("b", {}, `Hi, ${first(me).split(" ")[0]}`), h("span", { className: "pill" }, `${C.names[g]} · ${mine()} points`)));
    if (fin) kids.push(invite());
    kids.push(h("ol", { className: "steps" }, PIDS.map((p, i) => {
      const z = puzzle(g, p), d = solved(g, p), can = !i || solved(g, PIDS[i - 1]), unsent = d && z.send && useful(z.send.to);
      const sub = d ? (unsent ? `You have ${z.send.label} for ${C.names[z.send.to]}` : `Solved by ${d.by === me ? "you" : first(d.by)}`) : !can ? "Locked" : z.needs && !gotClue(g) ? `Easier with help from ${C.names[z.needs.from]}` : "Ready to play";
      return h("li", { className: d ? "done" : "" }, h("button", { disabled: !can, onclick: () => openPuzzle(g, p) }, h("span", { className: "num" }, d ? "✓" : i + 1), h("span", {}, h("b", {}, can ? z.t : "???"), h("small", {}, sub))));
    })));
    const doorOpen = solved(g, { g1: "p1", g2: "p3", g3: "p3" }[g]);
    if (doorOpen) kids.push(h("ul", { className: "steps" }, h("li", {}, h("button", { onclick: openDead }, h("span", { className: "num" }, "!"), h("span", {}, h("b", {}, C.dead.t), h("small", {}, "It's open. It looks important."))))));
    if (!fin) kids.push(h("div", { className: "card" }, h("h2", {}, C.final.t), allDone ? h("button", { className: "btn sun wide", onclick: openFinal }, "Try to open it")
      : h("p", { style: "margin:0" }, "It needs all three groups. ", Object.keys(C.names).map(k => `${C.names[k]}: ${PIDS.filter(p => solved(k, p)).length} of 4`).join(". ") + ".")));
    kids.push(h("div", { className: "nav" }, h("button", { className: "btn sun wide", style: "grid-column:1/-1", onclick: openAlbum }, `Your album (${fin ? ALL.length : caught().length} of ${ALL.length})`), h("button", { className: "btn ghost", onclick: openBoard }, "Leaderboard"), h("button", { className: "btn ghost", onclick: openRules }, "How this works")));
  }
  if (!store.online) kids.push(h("div", { className: "note bad" }, `Shared progress isn't connected, so this only plays on your phone. (${store.why})`));
  kids.push(h("p", { className: "foot" }, CFG.version + (ROOM === "test" ? " · test room" : "")));
  hub.replaceChildren(...kids);
}
function login() {
  const sel = h("select", { id: "nm" }, h("option", { value: "" }, "Choose your name"), everyone().sort((a, b) => a[1].localeCompare(b[1])).map(p => h("option", { value: p[0] }, p[1])));
  const card = h("div", { className: "card" }, h("h2", {}, "Who are you?"), h("p", {}, "There's a party. The invite is locked, and you'll need your friends to open it."), h("label", { htmlFor: "nm" }, "Your name"), sel, h("p"),
    h("button", { className: "btn sun wide", onclick: () => {
      if (!sel.value) return toast("Pick your name first.");
      sure(sel.value);
    } }, "That's me"), h("button", { className: "btn ghost wide", style: "margin-top:10px", onclick: plusOne }, "I'm someone's +1"));
  function plusOne() {
    const nm = h("input", { type: "text", id: "pn", autocomplete: "given-name", maxLength: 30 }), w = h("select", { id: "pw" }, h("option", { value: "" }, "Choose your friend"), [...C.people].sort((a, b) => a[1].localeCompare(b[1])).map(p => h("option", { value: p[0] }, p[1])));
    card.replaceChildren(h("h2", {}, "Welcome, +1!"), h("p", {}, "You'll play in your friend's group."), h("label", { htmlFor: "pn" }, "Your name"), nm, h("p"), h("label", { htmlFor: "pw" }, "Who are you coming with?"), w, h("p"),
      h("div", { className: "row" }, h("button", { className: "btn sun", onclick: () => { if (!nm.value.trim()) return toast("Type your name first."); if (!w.value) return toast("Pick who you're coming with."); const id = addPlus(nm.value, w.value); if (store.state.scores[id].at) sure(id); else go(id); } }, "Let's play"), h("button", { className: "btn ghost", onclick: drawHub }, "Go back")));
  }
  function go(id) { me = id; save("me", me); score({ at: Date.now() }); drawHub(); openRules(); }
  function sure(id) {
      card.replaceChildren(face(id, "big") || "", h("h2", {}, `Are you really ${person(id)[1]}?`), played(store.state.scores[id]) ? h("p", { className: "note" }, `${first(id)} has already started playing. Carry on if that was you on another phone.`) : "",
        h("div", { className: "row" }, h("button", { className: "btn sun", onclick: () => go(id) }, "Yes, that's me"), h("button", { className: "btn ghost", onclick: drawHub }, "No, go back")));
  }
  return card;
}
const bring = () => { const i = h("input", { type: "text", maxLength: 30, autocomplete: "off", "aria-label": "Your +1's name", placeholder: "Bringing a +1? Their name" });
  return h("div", { className: "row", style: "flex-wrap:nowrap" }, i, h("button", { className: "btn", onclick: () => { const id = addPlus(i.value, me); if (!id) return toast("Type their name first."); store.merge("rsvp", id, { name: id, ans: "yes", at: Date.now() }).catch(lost); toast(`${first(id)} is on the list!`); drawHub(); } }, "Add")); };
const albumLink = () => h("a", { className: "btn", target: "_blank", rel: "noopener", href: C.album }, "Add photos to the album");
function invite() {
  const I = C.invite, r = store.state.rsvp[me]?.ans, mate = plus().filter(p => store.state.scores[p[0]].with === me), set = ans => { store.merge("rsvp", me, { name: me, ans, at: Date.now() }).catch(lost); if (ans === "yes") confetti(); toast(ans === "yes" ? "See you there!" : "We'll miss you."); };
  return h("div", { className: "card inv" }, flip(I.flip, "party"), h("h2", {}, I.t), h("p", {}, I.line), h("div", { className: "big" }, I.date), h("p", {}, I.time, h("br"), I.place),
    h("div", { className: "row", style: "justify-content:center" }, h("button", { className: "btn " + (r === "no" ? "ghost" : "sun"), onclick: () => set("yes") }, r === "yes" ? "✓ I'm in!" : "I'm in!"), h("button", { className: "btn ghost", onclick: () => set("no") }, r === "no" ? "✓ Can't make it" : "Can't make it")),
    r === "yes" && C.people.some(p => p[0] === me) && h("div", { style: "margin-top:16px" }, mate.length ? h("p", { style: "margin:0 0 8px" }, `Coming with you: ${mate.map(p => first(p[0])).join(", ")}.`) : "", bring()),
    h("p", { style: "margin:16px 0 0" }, "Got photos of us from the past year? ", h("br"), h("span", { style: "display:inline-block;margin-top:10px" }, albumLink())),
    load(me + "wish", 0) ? h("button", { className: "btn sun wide", style: "margin-top:16px", onclick: openWish }, "Open the wish list")
      : h("div", {}, h("div", { className: "verse", style: "margin-top:20px;text-align:left" }, I.nudge.map(l => h("div", {}, l)))));
}

/* ---------- live updates ---------- */
let prev = "{}";
function changed() {
  const old = JSON.parse(prev); prev = JSON.stringify(store.state.groups);
  if (me && old.__ready) {
    const g = person(me)[2], a = old[g] || {}, b = grp(g);
    for (const p of PIDS) if (b.solved?.[p] && !a.solved?.[p] && b.solved[p].by !== me) { toast(`${first(b.solved[p].by)} just solved ${puzzle(g, p).t}.`); rain(5); }
    if (b.got && !a.got) { toast(`${first(b.got.by)} sent you something from ${C.names[b.got.from]}.`); const p = PIDS.find(p => puzzle(g, p).needs); if (open === "play-" + g + p) openPuzzle(g, p, true); }
    if (grp("final").solved && !old.final?.solved && grp("final").solved.by !== me) { toast(`${first(grp("final").solved.by)} opened the final lock!`); confetti(); rain(24); }
  }
  prev = prev.replace(/^\{/, '{"__ready":1' + (prev.length > 2 ? "," : ""));
  if (!open) { const y = scrollY; const typing = document.activeElement?.id === "nm" || (document.activeElement?.tagName === "INPUT" && document.activeElement.value) || (!HOST && !me && hub.querySelector(".card")); if (!typing) drawHub(); scrollTo(0, y); }
}
hub.append(h("h1", {}, "IT'S MY BIRTHDAY!"), h("p", { className: "foot" }, "Lighting the candles..."));
await connect(CFG, ROOM, DEV && new URLSearchParams(location.search).has("solo"));
if (HOST || (me && !person(me))) me = null;
if (me && store.online && !my().at) score({ at: Date.now() });   // the first visit was offline, so the start was never saved
store.onchange = changed; hub.replaceChildren(); changed(); drawHub();
if (DEV) document.body.append(h("div", { className: "dev" }, h("button", { onclick: () => { me = null; save("me", null); if (open) back(); else drawHub(); } }, "Switch player"), h("button", { onclick: async e => { if (e.target.dataset.sure) { await store.reset(); Object.keys(localStorage).filter(k => k.startsWith("b29-test-")).forEach(k => localStorage.removeItem(k)); location.reload(); } else { e.target.dataset.sure = 1; e.target.textContent = "Sure? Tap again"; } } }, "Reset test room")));
