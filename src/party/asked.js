// Which trivia questions this computer has asked before, in whatever game, so that new ones come first and then those that were asked longest ago.
//   The browser remembers it. Without a store (in tests) nothing is remembered, and every game with the same seed is the same. In LAN the hosting computer picks the questions.
const KEEP = 'tony-squawk-asked', MOST = 12000;
let store = null, list = new Map();
/** A question in a few letters. */
const mark = (q) => { let h = 5381; for (let i = 0; i < q.length; i++) h = (Math.imul(h, 33) ^ q.charCodeAt(i)) >>> 0; return h.toString(36); };
const read = () => { try { return new Map((store?.getItem(KEEP) ?? '').split(' ').filter(Boolean).map((m, i) => [m, i + 1])); } catch { return new Map(); } };
/** From now on questions are remembered there. */
export function remember(st) { store = st; list = read(); }
/** 0: never asked here. Otherwise the higher, the more recently. */
export const asked = (q) => (store ? list.get(mark(q)) ?? 0 : 0);
/** This question is on the screen now. */
export function note(q) {
  if (!store || !q) return; const m = mark(q); list = read(); /* another window may have asked something too */ list.delete(m); const L = [...list.keys(), m].slice(-MOST); list = new Map(L.map((k, i) => [k, i + 1])); try { store.setItem(KEEP, L.join(' ')); } catch { /* full: it just forgets */ }
}
/** The ones never asked here; if there are none, the third of them that was asked longest ago. */
export function rested(L, q = (x) => x) { const N = L.filter((x) => !asked(q(x))); if (N.length || L.length < 2) return N.length ? N : L; return [...L].sort((a, b) => asked(q(a)) - asked(q(b))).slice(0, Math.max(1, Math.ceil(L.length / 3))); }
/** How worn a column of questions is: first by how many of them were asked here, then by how recently. */
export const worn = (rows) => rows.reduce((n, [q]) => n + (asked(q) ? 1e6 : 0), 0) + Math.max(0, ...rows.map(([q]) => asked(q)));
