// Shared state. Uses Firestore when it can, otherwise this phone only.
const FB = "https://www.gstatic.com/firebasejs/13.5.1/firebase-";
const COLS = ["groups", "scores", "rsvp"];
const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === "object" ? merge(a[k] && typeof a[k] === "object" ? a[k] : {}, b[k]) : b[k]; return a; };
const later = (ms, why) => new Promise((_, no) => setTimeout(() => no(new Error(why)), ms));

export const store = { online: false, why: "", state: { groups: {}, scores: {}, rsvp: {} }, room: "test", onchange() {} };

function goLocal(why) {
  const key = "b29-local-" + store.room;
  store.online = false; store.why = why;
  try { store.state = merge({ groups: {}, scores: {}, rsvp: {} }, JSON.parse(localStorage.getItem(key) || "{}")); } catch {}
  store.merge = async (col, id, data) => {
    merge(store.state, { [col]: { [id]: data } });
    try { localStorage.setItem(key, JSON.stringify(store.state)); } catch {}
    store.onchange();
  };
  store.reset = async () => { store.state = { groups: {}, scores: {}, rsvp: {} }; try { localStorage.removeItem(key); } catch {} store.onchange(); };
}

export async function connect(cfg, room, solo) {
  store.room = room; if (solo) return goLocal("solo test");
  try {
    const [app, auth, fs] = await Promise.race([Promise.all(["app", "auth", "firestore"].map(m => import(FB + m + ".js"))), later(9000, "Firebase didn't load")]);
    const a = app.initializeApp(cfg.firebase), db = fs.getFirestore(a);
    await Promise.race([auth.signInAnonymously(auth.getAuth(a)), later(9000, "Sign-in timed out")]);
    const seen = {};
    await Promise.race([new Promise((yes, no) => COLS.forEach(col => fs.onSnapshot(fs.collection(db, "rooms", room, col), snap => {
      const docs = {}; snap.forEach(d => { docs[d.id] = d.data(); });
      store.state[col] = docs; seen[col] = 1;
      if (COLS.every(c => seen[c])) yes();
      store.onchange();
    }, no))), later(9000, "The database didn't answer")]);
    store.online = true;
    store.merge = (col, id, data) => fs.setDoc(fs.doc(db, "rooms", room, col, id), data, { merge: true });
    store.reset = () => Promise.all(COLS.flatMap(col => Object.keys(store.state[col]).map(id => fs.deleteDoc(fs.doc(db, "rooms", room, col, id)))));
  } catch (e) { console.warn("Playing on this phone only:", e); goLocal(e.code || e.message || "unknown"); }
}
