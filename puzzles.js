import { photo, img } from "./app.js?v=15";
const svg = (vb, s) => `<svg viewBox="${vb}" aria-hidden="true">${s}</svg>`;
export const ICONS = {
  ice: svg("0 0 64 64", '<path d="M12 20l20-10 20 10v26L32 56 12 46z" fill="#bfe6ff" stroke="#5fb2e6" stroke-width="3" stroke-linejoin="round"/><path d="M12 20l20 10 20-10M32 30v26" fill="none" stroke="#5fb2e6" stroke-width="3"/><path d="M19 30v10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'),
  card: svg("0 0 64 64", '<rect x="4" y="12" width="56" height="40" rx="3" fill="#ffd9a0" stroke="#16203f" stroke-width="2"/><path d="M6 42h52" stroke="#2f7fd1" stroke-width="7"/><path d="M4 36h56" stroke="#d9402b" stroke-width="3"/><path d="M20 42V18M44 42V18" stroke="#d9402b" stroke-width="4"/><path d="M4 28Q14 32 20 19Q32 46 44 19Q50 32 60 28" fill="none" stroke="#d9402b" stroke-width="2"/>'),
  note: svg("0 0 64 64", '<path d="M12 8h40v36L42 56H12z" fill="#ffe680" stroke="#16203f" stroke-width="2"/><path d="M20 20h24M20 29h24M20 38h14" stroke="#16203f" stroke-width="3" stroke-linecap="round"/>'),
  album: svg("0 0 64 64", '<rect x="6" y="10" width="52" height="44" rx="4" fill="#7a3b1d" stroke="#ffd9a0" stroke-width="2"/><rect x="16" y="19" width="32" height="25" fill="#ffe9c4"/><path d="M16 44l10-12 8 7 6-5 8 10z" fill="#4a9a78"/>'),
  ticket: svg("0 0 64 64", '<path d="M4 18h56v9a5 5 0 000 10v9H4v-9a5 5 0 000-10z" fill="#ff5f4a" stroke="#16203f" stroke-width="2"/><path d="M22 20v24" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/>') };
const field = (h, label, go, btn, props = {}) => {
  const i = h("input", { type: "text", autocomplete: "off", autocapitalize: "characters", spellcheck: false, "aria-label": label, placeholder: label, onkeydown: e => { if (e.key === "Enter") go(i.value, i); }, ...props });
  return [i, h("p"), h("button", { className: "btn wide", onclick: () => go(i.value, i) }, btn)];
};
const nice = ["Nope. No one will remember that.", "Not that. Try again.", "Brave answer. Wrong, but brave."];
const nope = () => nice[Math.random() * 3 | 0];

let mapsP; const maps = key => mapsP ||= new Promise((yes, no) => {
  window.__maps = yes; window.gm_authFailure = () => no(new Error("key"));
  const s = document.createElement("script"); s.src = `https://maps.googleapis.com/maps/api/js?key=${key}&callback=__maps&loading=async&language=en`; s.onerror = no; document.head.append(s); setTimeout(() => no(new Error("slow")), 12000);
});

export const PUZZLES = {
  lantern({ h, area, z, say, solve }) {
    let n = 0; const ask = h("p", { className: "note" }), box = h("div", { className: "lan", role: "application", "aria-label": "A dark photo. Drag to move the light, tap to pick things up." });
    let left, at; area.append(ask, box);
    const stage = () => {
      const q = z.scenes[n]; ask.textContent = q.ask; box.classList.remove("lit"); left = q.items.map(i => ({ ...i }));
      const dark = h("div", { className: "dark" });
      left.forEach(i => { i.el = h("div", { className: "it", style: `left:${i.x}%;top:${i.y}%`, html: i.icon ? ICONS[i.icon] : "" }); });
      box.replaceChildren(img(q.pic), ...left.map(i => i.el), dark); box.classList.toggle("wide", q.pic === "lan1");
      at = e => { const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100; dark.style.setProperty("--x", x + "%"); dark.style.setProperty("--y", y + "%"); return [x, y, r]; };
    };
    stage(); let busy;
    box.onpointerdown = e => { box.setPointerCapture(e.pointerId); at(e); }; box.onpointermove = e => at(e);
    box.onpointerup = e => { if (busy) return; const [x, y, r] = at(e), hit = left.find(i => Math.hypot((x - i.x) * r.width, (y - i.y) * r.height) / 100 < 36); if (!hit) return;
      hit.el.style.opacity = 0; left.splice(left.indexOf(hit), 1); say(hit.t, true); if (left.length) return;
      box.classList.add("lit"); busy = 1; n++; if (n === z.scenes.length) return solve(); setTimeout(() => { busy = 0; stage(); }, 1900); };
  },

  who({ h, area, z, people, say, wrong, solve, mem, save }) {
    mem.v ||= Array(10).fill("");
    const names = [...new Set(people.map(p => p[1].split(" (")[0]))].sort().concat("Stefan (birthday boy)", "Nobody (self-timer)");
    const val = n => n.startsWith("Nobody") ? "_" : n[0];
    const strip = h("div", { className: "initials", "aria-label": "Initials so far" });
    const draw = () => strip.replaceChildren(...mem.v.map(n => h("i", { className: n ? "on" : "" }, n ? val(n).replace("_", " ") : "?")));
    area.append(h("div", { className: "grid" }, z.photos.map((q, i) => photo(q, i, h("select", { "aria-label": `Who took photo ${i + 1}?`, onchange: e => { mem.v[i] = e.target.value; save(mem); draw(); say(""); } }, h("option", { value: "" }, "Who took it?"), names.map(n => h("option", { value: n, selected: mem.v[i] === n }, n)))))), strip,
      h("button", { className: "btn wide", onclick: () => {
        if (mem.v.some(n => !n)) return say("Pick someone for every photo first.");
        const ok = mem.v.filter((n, i) => val(n) === z.photos[i].a).length;
        if (ok === 10) { say("That spells it!", true); return solve(); }
        wrong(mem.v.filter(n => n === "Anca").length > 3 ? z.anca : `${ok} of 10 are right.`);
      } }, "Check")); draw();
  },

  cipher({ h, area, z, norm, say, wrong, solve }) {
    const out = h("div", { className: "cip", "aria-live": "polite" }, z.cipher), ask = h("div", { hidden: true });
    const dec = k => { let i = 0; return k ? [...z.cipher].map(c => c === " " ? c : String.fromCharCode((c.charCodeAt(0) - k.charCodeAt(i++ % k.length) + 26) % 26 + 65)).join("") : z.cipher; };
    const key = h("input", { type: "text", autocomplete: "off", spellcheck: false, id: "kw", oninput: () => { const k = norm(key.value).replace(/\d/g, ""); out.textContent = dec(k); const ok = k === z.key; if (ok && ask.hidden) { ask.hidden = false; say("Now that's English.", true); } } });
    ask.append(h("h3", {}, z.q), ...field(h, "The place", v => z.a.includes(norm(v)) ? (say("That's the one.", true), solve()) : wrong(nope()), "Go there"));
    area.append(out, h("label", { htmlFor: "kw" }, "Keyword"), key, ask);
  },

  geo({ h, area, z, say, wrong, norm, solve, got, mapsKey, mem, save }) {
    let past = [];   // older pictures of the same spot, when Google lists them
    const el = h("div", { className: "pano" }, h("p", {}, "Loading the street...")); let view;
    if (z.verse) area.append(h("div", { className: "verse" }, z.verse.map(l => h("div", {}, l))));
    if (z.ticket) area.append(h("p", { className: "note" }, z.ticket));
    area.append(el);
    const go = g => { if (!view || !g) return; if (g.pano) view.setPano(g.pano); else view.setPosition({ lat: g.lat, lng: g.lng }); view.setZoom(0); view.setPov({ heading: g.heading || 0, pitch: g.pitch || 0 }); };
    if (z.time) {
      const M = "January February March April May June July August September October November December".split(" "), now = new Date();
      const y = h("select", { "aria-label": "Year" }, Array.from({ length: now.getFullYear() - 2007 }, (_, i) => h("option", { value: now.getFullYear() - i }, now.getFullYear() - i)));
      area.append(h("h3", {}, "Time machine"), h("div", { className: "row", style: "flex-wrap:nowrap;margin-bottom:16px" }, y, h("button", { className: "btn sun", onclick: () => {
        const Y = +y.value, old = past.filter(q => q.y === Y).sort((a, b) => Math.abs(a.m - z.time.m) - Math.abs(b.m - z.time.m))[0], tried = mem.y ||= [], spot = z.time.geo || z.geo;
        if (Y === z.time.y) { go(z.time.geo || (old && { ...z.geo, pano: old.pano })); return say(`Welcome to ${M[z.time.m - 1]} ${Y}. Look around.`, true); }
        go(old ? { ...spot, pano: old.pano } : z.geo);
        const t = Y === now.getFullYear() ? "That's now. No banner." : old ? `This is ${M[old.m - 1]} ${Y}. Wrong year.` : `Nobody took pictures here in ${Y}. Back to today.`;
        if (got || Y === now.getFullYear() || tried.includes(Y)) say(t); else { tried.push(Y); save(mem); wrong(t + " −5 points."); }
      } }, "Go")));
    }
    if (z.ph) area.append(h("p", { className: "note" }, z.ph));
    area.append(...field(h, z.field || "The word you found", v => z.a.includes(norm(v)) ? (say("Found it.", true), solve()) : wrong(nope()), z.btn || "That's the word"));
    maps(mapsKey).then(() => google.maps.importLibrary("streetView")).then(({ StreetViewPanorama }) => {
      el.replaceChildren();
      view = new StreetViewPanorama(el, { zoom: 0, addressControl: false, showRoadLabels: false, linksControl: true, clickToGo: true, fullscreenControl: false, motionTracking: false, motionTrackingControl: false, enableCloseButton: false });
      view.addListener("status_changed", () => { if (view.getStatus() !== "OK" && view.getPano()) view.setPosition({ lat: z.geo.lat, lng: z.geo.lng }); });   // if Google retires that exact picture
      go(z.geo);
      if (z.time) new google.maps.StreetViewService().getPanorama({ location: { lat: (z.time.geo || z.geo).lat, lng: (z.time.geo || z.geo).lng }, radius: 50 }).then(({ data }) => {
        past = (data.time || []).map(t => ({ pano: t.pano, d: Object.values(t).find(v => v instanceof Date) })).filter(t => t.d).map(t => ({ pano: t.pano, y: t.d.getFullYear(), m: t.d.getMonth() + 1 }));
      }).catch(() => {});
    }).catch(() => el.replaceChildren(h("p", {}, "Street View didn't load. Refresh the page to try again.")));
  },

  cross({ h, area, z, norm, say, wrong, solve, mem, save }) {
    const { w, h: H, words, marks } = z.cw; mem.g ||= {};
    const cells = {}, sol = {}, bar = h("div", { className: "bar", hidden: true }), clues = {};
    words.forEach(q => { q.k = [...q.a].map((c, i) => { const k = (q.x + (q.d === "a" ? i : 0)) + "," + (q.y + (q.d === "d" ? i : 0)); sol[k] = c; return k; }); });
    const grid = h("div", { className: "cw", style: `grid-template-columns:repeat(${w},1fr)` });
    for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
      const k = x + "," + y; if (!sol[k]) { grid.append(h("i")); continue; }
      const st = words.find(q => q.x === x && q.y === y), m = marks.find(q => q[0] === x && q[1] === y), t = h("span");
      const c = cells[k] = h("button", { "aria-label": `Square ${x + 1}, ${y + 1}`, onclick: () => { const o = words.filter(q => q.k.includes(k)); pick(o[(o.indexOf(cur) + 1) % o.length]); } }, st && h("sup", {}, st.n), t, m && h("sub", {}, m[2])); c.t = t; grid.append(c);
    }
    let cur;
    const draw = () => { for (const k in cells) { cells[k].t.textContent = mem.g[k] || ""; cells[k].className = cur?.k.includes(k) ? "sel" : ""; } words.forEach((q, i) => clues[i]?.classList.toggle("ok", q.k.every(k => mem.g[k]))); };
    const check = () => { if (Object.keys(sol).every(k => mem.g[k] === sol[k])) { say("Every word is right!", true); bar.hidden = true; solve(); return true; } };
    const pick = q => { cur = q; draw(); const inp = h("input", { type: "text", autocomplete: "off", spellcheck: false, maxLength: 24, "aria-label": "Your answer", value: q.k.every(k => mem.g[k]) ? q.k.map(k => mem.g[k]).join("") : "", onkeydown: e => { if (e.key === "Enter") put(); } });
      const put = () => { const v = norm(inp.value).replace(/\d/g, ""); if (v.length !== q.a.length) return say(`It needs ${q.a.length} letters. That's ${v.length}.`); q.k.forEach((k, i) => { mem.g[k] = v[i]; }); save(mem); say(""); cur = null; bar.hidden = true; draw(); check(); };
      bar.replaceChildren(h("label", {}, `${q.n} ${q.d === "a" ? "across" : "down"}: ${q.c} (${q.a.length})`), h("div", { className: "row", style: "flex-wrap:nowrap" }, inp, h("button", { className: "btn", onclick: put }, "Fill in"))); bar.hidden = false; inp.focus({ preventScroll: true }); };
    const list = d => h("ul", { className: "clues" }, words.map((q, i) => q.d === d && (clues[i] = h("button", { onclick: () => pick(q) }, h("b", {}, q.n + ". "), `${q.c} (${q.a.length})`))).filter(Boolean).map(b => h("li", {}, b)));
    area.append(grid, h("button", { className: "btn ghost wide", onclick: () => { const bad = Object.keys(sol).filter(k => mem.g[k] && mem.g[k] !== sol[k]); draw(); bad.forEach(k => cells[k].classList.add("err")); if (bad.length) wrong(`${bad.length} ${bad.length === 1 ? "square is" : "squares are"} wrong.`); else say("Everything so far is right.", true); } }, "Check my letters"), h("h3", {}, "Across"), list("a"), h("h3", {}, "Down"), list("d"), bar); draw();
  },

  suitcase({ h, area, z, got, norm, say, wrong, solve, mem, save }) {
    mem.t ||= []; const max = got ? 5 : 6;   // the ice cube gives the first row
    const mark = w => { const r = Array(5).fill("n"), left = {}; [...z.word].forEach((c, i) => { if (w[i] === c) r[i] = "g"; else left[c] = (left[c] || 0) + 1; }); [...w].forEach((c, i) => { if (r[i] !== "g" && left[c]) { r[i] = "y"; left[c]--; } }); return r; };
    const ice = h("div", { className: "ice" }), lower = h("div"); area.append(ice, lower);
    const draw = () => {
      const all = [...(got ? [z.first] : []), ...mem.t], won = mem.t.includes(z.word), best = Math.max(0, ...all.map(w => mark(w).filter(x => x === "g").length));
      ice.style.setProperty("--ice", won ? 0 : .9 - best * .15);
      ice.replaceChildren(...Array.from({ length: won ? all.length : 6 }, (_, r) => h("div", { className: "gr" }, Array.from({ length: 5 }, (_, i) => h("i", { className: all[r] ? mark(all[r])[i] : "" }, all[r]?.[i] || "")))));
      if (won) return lock();
      lower.replaceChildren(...field(h, "Five letters", (v, i) => { v = norm(v); if (!/^[A-Z]{5}$/.test(v)) return say("It has to be five letters."); mem.t.push(v); i.value = "";
        if (v === z.word) say("The ice has melted.", true); else if (mem.t.length >= max) { mem.t = []; wrong("It froze over again. Start from the top."); } else say("A bit more melted.", true);
        save(mem); draw(); }, "Guess", { maxLength: 5 }));
    };
    const lock = () => { const d = [0, 0, 0, 0, 0]; lower.replaceChildren(h("h3", {}, "Now the lock. Five digits."), dials(h, d), h("button", { className: "btn wide", onclick: () => d.join("") === z.code ? (say("Click.", true), solve()) : wrong("It doesn't budge. Which letters had digits in the crossword?") }, "Open the suitcase")); };
    draw();
  },

  shapes({ h, area, z, say, wrong, solve }) {
    const word = [...new Set(z.word)], fakeL = [..."XQZJVWKY"].filter(c => !word.includes(c));
    const real = [[[185, 58], [195, 28], [230, 24], [238, 52], [225, 62]], [[234, 36], [268, 47], [238, 52]], [[170, 102], [185, 58], [225, 62], [225, 97]], [[80, 122], [170, 102], [200, 172], [110, 187]], [[170, 102], [225, 97], [235, 152], [200, 172]], [[80, 122], [110, 187], [20, 194], [14, 166]], [[140, 182], [172, 177], [167, 228], [145, 228]]];
    const fake = [[[0, 0], [58, 0], [29, 52]], [[0, 12], [44, 0], [60, 40], [14, 52]], [[0, 0], [70, 0], [70, 22], [0, 30]]];
    const mid = p => p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]);
    const all = [...real.map((p, i) => ({ p, ok: 1, l: word[i % word.length] })), ...fake.map((p, i) => ({ p, ok: 0, l: fakeL[i] }))];
    const slots = [7, 2, 5, 9, 0, 4, 1, 3, 8, 6], cols = ["#ff9f43", "#5aa9ff", "#4fce8d", "#ffd12e", "#ff8a7a"];
    const poly = p => `<polygon points="${p.map(q => q.join()).join(" ")}"/>`;
    area.append(h("div", { html: `<svg class="shapes" viewBox="0 0 320 400" role="application" aria-label="Drag the pieces onto the shadow"><g fill="#9fb4d6" stroke="#9fb4d6" stroke-width="3" stroke-linejoin="round" style="cursor:default">${real.map(poly).join("")}</g><path d="M0 250H320" stroke="#b9cbe6" stroke-dasharray="6 6"/>${all.map((q, i) => { const m = mid(q.p); return `<g data-i="${i}"><g transform="translate(${-m[0]} ${-m[1]})" fill="${cols[i % 5]}" stroke="#16203f" stroke-width="2" stroke-linejoin="round">${poly(q.p)}</g><text text-anchor="middle" y="7" font-size="20" font-weight="700" fill="#16203f">${q.l}</text></g>`; }).join("")}<text id="nm2" x="150" y="152" text-anchor="middle" font-family="Impact, sans-serif" font-size="46" fill="#16203f" opacity="0">${z.num}</text></svg>` }));
    const S = area.querySelector(".shapes"), gs = [...S.querySelectorAll("g[data-i]")]; let left = 7;
    const place = (i, x, y, s) => { all[i].x = x; all[i].y = y; gs[i].setAttribute("transform", `translate(${x} ${y}) scale(${s})`); };
    const tray = i => { const s = slots[i]; place(i, 36 + (s % 5) * 62, s < 5 ? 288 : 356, .52); };
    all.forEach((_, i) => tray(i));
    const pt = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(S.getScreenCTM().inverse());
    gs.forEach((g, i) => { let off;
      g.onpointerdown = e => { if (all[i].set) return; e.preventDefault(); S.append(g); g.setPointerCapture(e.pointerId); const p = pt(e); off = [all[i].x - p.x, all[i].y - p.y]; place(i, all[i].x, all[i].y, 1); };
      g.onpointermove = e => { if (off) { const p = pt(e); place(i, p.x + off[0], p.y + off[1], 1); } };
      g.onpointerup = g.onpointercancel = () => { if (!off) return; off = null; const q = all[i], m = mid(q.p);
        if (q.ok && Math.hypot(q.x - m[0], q.y - m[1]) < 26) { place(i, m[0], m[1], 1); q.set = 1; g.style.cursor = "default"; S.insertBefore(g, gs.find(k => !all[+k.dataset.i].set) || null); if (!--left) { S.querySelectorAll("text").forEach(t => t.setAttribute("opacity", 0)); S.append(S.querySelector("#nm2")); S.querySelector("#nm2").setAttribute("opacity", 1); say("Coo.", true); solve(); } }
        else if (!q.ok && q.y < 250) { tray(i); wrong(`Fake. There's no ${q.l} in your word.`); } else if (q.y >= 250) tray(i); }; });
  },

  riddle({ h, area, z, norm, say, wrong, solve }) {
    area.append(h("div", { className: "verse" }, z.lines.map(l => h("div", {}, l))), h("h3", {}, z.q),
      ...field(h, "Your answer", v => { v = norm(v); if (z.a.includes(v)) { say("That's the one.", true); solve(); } else if (z.near[v]) say(z.near[v]); else wrong(nope()); }, "Answer"));
  },

  order({ h, area, z, got, norm, say, wrong, solve, mem, save }) {
    mem.o ||= []; const mix = [6, 2, 9, 0, 4, 7, 1, 8, 3, 5], row = h("div", { className: "initials" }), grid = h("div", { className: "grid" });
    const tiles = mix.map((k, i) => photo(z.photos[k], i, null, () => { mem.o.push(k); save(mem); draw(); }));
    const draw = () => {
      row.replaceChildren(...Array.from({ length: 10 }, (_, i) => { const k = mem.o[i]; return k == null ? h("i", {}, "") : h("button", { "aria-label": `Take out photo ${mix.indexOf(k) + 1}`, onclick: () => { mem.o.splice(i, 1); save(mem); draw(); } }, got ? z.photos[k].l : String(mix.indexOf(k) + 1), got && h("small", {}, z.photos[k].n)); }));
      grid.replaceChildren(...mix.map((k, i) => { const e = tiles[i], used = mem.o.includes(k); e.querySelector(".im").disabled = used; e.classList.toggle("used", used); return e; }));
    };
    area.append(row, h("button", { className: "btn wide", style: "margin-bottom:14px", onclick: () => {
      if (mem.o.length < 10) return say("Put all ten in the row first.");
      const s = mem.o.map(k => z.photos[k].l).join(""), r = mem.o.filter((k, i) => k === i).length;
      if (mem.o.every((k, i) => k === i)) { say(got ? "That spells it!" : "All ten, from memory!", true); solve(); } else wrong(got && z.a.includes(s) ? "It reads right, but two photos with the same letter are swapped." : `${r} of 10 are in the right place.`);
    } }, "Check the order"), grid);
    if (got) area.append(h("h3", {}, "Already know what it spells?"), ...field(h, "Two words", v => z.a.includes(norm(v)) ? (say("You remembered.", true), solve()) : wrong(nope()), "That's it"));
    draw();
  },

  safe({ h, area, z, say, wrong, solve }) { const d = [0, 0, 0, 0]; area.append(dials(h, d), h("button", { className: "btn wide", onclick: () => d.join("") === z.code ? (say("Clunk.", true), solve()) : wrong("It stays shut.") }, "Open the safe")); }
};
function dials(h, d) {
  return h("div", { className: "dials" }, d.map((_, i) => { const o = h("output", {}, "0"), t = n => () => { d[i] = (d[i] + n + 10) % 10; o.textContent = d[i]; }; return h("div", {}, h("button", { "aria-label": `Digit ${i + 1} up`, onclick: t(1) }, "▲"), o, h("button", { "aria-label": `Digit ${i + 1} down`, onclick: t(-1) }, "▼")); }));
}

/* Random red/green noise hides a number that only differs along blue/yellow.
   Someone who can't tell red from green isn't distracted by the noise. */
/* The decoy is drawn in red and green, which normal eyes notice first. The real number only differs in blue and yellow. */
export function dotPlate(cv, text, decoy) {
  const N = 640, x = cv.getContext("2d"), mask = t => { const m = Object.assign(document.createElement("canvas"), { width: N, height: N }).getContext("2d"); m.font = "900 400px Impact, 'Arial Black', sans-serif"; m.textAlign = "center"; m.textBaseline = "middle"; m.fillText(t, N / 2, N / 2 + 12);
    const d = m.getImageData(0, 0, N, N).data; return (a, b) => d[((b | 0) * N + (a | 0)) * 4 + 3] > 120; };
  const real = mask(text), fake = mask(decoy); let s = 29; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lab = (L, a, b) => { const y = (L + 16) / 116, f = t => t > .2069 ? t ** 3 : (t - 16 / 116) / 7.787, X = .9505 * f(y + a / 500), Y = f(y), Z = 1.089 * f(y - b / 200); return "rgb(" + [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map(v => Math.round(255 * Math.min(1, Math.max(0, v <= .0031 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)))) + ")"; };
  x.fillStyle = "#f3efe4"; x.fillRect(0, 0, N, N); const D = [];
  for (let t = 0; t < 26000; t++) { const r = 5 + R() * 9 * (1 - t / 30000), a = R() * 6.283, q = Math.sqrt(R()) * (N / 2 - 16), cx = N / 2 + q * Math.cos(a), cy = N / 2 + q * Math.sin(a);
    if (D.some(d => (d[0] - cx) ** 2 + (d[1] - cy) ** 2 < (d[2] + r + 1.5) ** 2)) continue; D.push([cx, cy, r]);
    const red = R() < .95 ? fake(cx, cy) : !fake(cx, cy); x.fillStyle = lab(52 + R() * 20, red ? 42 + R() * 14 : -42 + R() * 12, (real(cx, cy) ? 10 : 42) + (R() - .5) * 6); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); }
}
