// The tally of trivia questions: how often each one was asked, in whatever game, and in which order. Questions nobody has heard come first, then those heard least often, and among them the ones that rested longest.
//   The browser remembers it and the game's server keeps a copy on disk (saves.mjs), so another browser goes on where this one stopped. Without a store (in tests) nothing is remembered, and every game with the same seed is the same. In LAN the hosting computer picks the questions.
import { TWINS } from './quizTwice.js';
const KEEP = 'tony-squawk-asked', MOST = 12000;
let store = null, list = new Map(), send = null, due = 0;
/** A question in a few letters. */
const mark = (q) => { let h = 5381; for (let i = 0; i < q.length; i++) h = (Math.imul(h, 33) ^ q.charCodeAt(i)) >>> 0; return h.toString(36); };
const kin = new Map(); for (const [a, b] of TWINS) for (const [x, y] of [[mark(a), mark(b)], [mark(b), mark(a)]]) kin.set(x, [...(kin.get(x) ?? []), y]);
/** "mark" or "mark:how often", the longest ago first. */
const parse = (text) => new Map(`${text ?? ''}`.split(' ').filter(Boolean).map((t, i) => { const [m, n] = t.split(':'); return [m, { n: Math.max(1, +n || 1), at: i + 1 }]; }));
const text = (L) => [...L].map(([m, { n }]) => (n > 1 ? `${m}:${n}` : m)).join(' '), read = () => { try { return parse(store?.getItem(KEEP)); } catch { return new Map(); } };
const keep = () => { try { store.setItem(KEEP, text(list)); } catch { /* full: it lasts until the page closes */ } };
/** Two tallies in one: what only the other one has counts as asked longer ago. */
const join = (mine, other) => { const out = [...other].filter(([m]) => !mine.has(m)).concat([...mine].map(([m, v]) => [m, { n: Math.max(v.n, other.get(m)?.n ?? 0) }])).slice(-MOST); return new Map(out.map(([m, v], i) => [m, { n: v.n, at: i + 1 }])); };
/** From now on questions are remembered there. */
export function remember(st) { store = st; list = read(); send = null; }
/** The copy on disk: fetches it, adds what this browser knows, and sends every change from now on. A page from another computer has no disk here, and nothing happens. */
export async function shareTally(ask = (o) => fetch('/saves/asked', { ...o, headers: { 'x-tony-squawk': 'saves' } }), wait = 900) {
  try { const r = await ask({}); if (!r.ok || !store) return false; list = join(read(), parse((await r.json()).text)); keep(); } catch { return false; }
  send = () => { if (!due) due = setTimeout(() => { due = 0; const body = JSON.stringify({ text: text(list) }); ask({ method: 'POST', body }).catch(() => {}); }, wait); }; if (list.size) send(); return true;
}
const of = (q) => { const m = mark(q); return [m, ...(kin.get(m) ?? [])].map((k) => list.get(k)).filter(Boolean); };
/** Do these two ask for the same fact, in other words or the other way round? */
export const twins = (a, b) => a === b || !!kin.get(mark(a))?.includes(mark(b));
/** Is anything remembered at all? */
export const tallying = () => !!store;
/** 0: never asked here, nor its twin. Otherwise the higher, the more recently. */
export const asked = (q) => (store ? Math.max(0, ...of(q).map((v) => v.at)) : 0);
/** How often it was asked here, in either wording. */
export const times = (q) => (store ? of(q).reduce((n, v) => n + v.n, 0) : 0);
/** This question is on the screen now. */
export function note(q) {
  if (!store || !q) return; const m = mark(q), was = join(read(), list); /* another window may have asked something too */ const n = (was.get(m)?.n ?? 0) + 1; was.delete(m); was.set(m, { n }); list = new Map([...was].slice(-MOST).map(([k, v], i) => [k, { n: v.n, at: i + 1 }])); keep(); send?.();
}
/** The ones never asked here; if there are none, a third of them: those asked least often, and of those the longest ago. */
export function rested(L, q = (x) => x) { const N = L.filter((x) => !asked(q(x))); if (N.length || L.length < 2) return N.length ? N : L; return [...L].sort((a, b) => times(q(a)) - times(q(b)) || asked(q(a)) - asked(q(b))).slice(0, Math.max(1, Math.ceil(L.length / 3))); }
/** How worn a column of questions is: first by how often its questions were asked here, then by how old they are in the game and how many of their answers were heard before (old and echo: functions), then by how recently. */
export const worn = (rows, old = () => 0, echo = () => false) => (store ? rows.reduce((n, [q]) => n + times(q) * 1e6 + (echo(q) ? 6e4 : 0), 0) + Math.max(...rows.map(([q]) => old(q))) * 1e5 + Math.max(0, ...rows.map(([q]) => asked(q))) : 0);
/** "You have heard 120 of these 1,650", or nothing when that is none. */
export function tally(qs) { if (!store || !list.size) return ''; const n = qs.reduce((k, q) => k + (asked(q) ? 1 : 0), 0), s = (v) => v.toLocaleString('en-US'); return n ? `Heard here so far: ${s(n)} of ${s(qs.length)}` : ''; }
