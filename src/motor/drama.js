// The stories of a race. Before the start a few are picked and given to drivers of this race; while it runs they watch what really happens and speak up, and now and then they make something happen. The race manager and the spotter live here too: they are there with or without stories.
// It runs where the race is worked out. Everybody else gets the lines as events: { type: 'radio', who, say, plain, p }.
import { makeRng } from '../core/rng.js';
import { CALLS, PLACE_CALL, SPOT, STORIES, VOICE, voiceOf } from './raceTalk.js';

const near = (a, b, T) => { let d = a - b; if (d > T.len / 2) d -= T.len; if (d < -T.len / 2) d += T.len; return d; };
/** What the storyteller remembers. It stays on the computer that works the race out and never travels. */
const BOOKS = new WeakMap();
export const talesOf = (s) => BOOKS.get(s)?.plot ?? [];
const people = (s) => s.birds.filter((b) => b.human >= 0), nth = (r, n) => Math.floor(r.next() * n);
/** Fills the names in. Gives [who, words with names, words without], the second only where there was a name to say. */
export function line([k, full, plain], A) { const who = VOICE[k] ?? voiceOf(k === 'V' ? A.twoName : A.foeName), names = { foe: A.foeName, me: A.meName, two: A.twoName, want: A.wantWord }; const o = plain ? { who, say: full.replace(/\{(\w+)\}/g, (_, q) => names[q] ?? ''), plain } : { who, say: null, plain: full }; if (k === 'F' || k === 'V') o.name = names[k === 'V' ? 'two' : 'foe']; return o; }
const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** The stories of this race: one for every player and up to two about the others. */
export function plotOf(s) {
  const r = makeRng(`${s.seed ?? 'race'}/plot`), kind = s.track.kind, order = s.order, free = new Set(s.birds.filter((b) => b.human < 0).map((b) => b.id)), P = [], used = new Set(), at = (id) => order.indexOf(id), take = (L) => { const M = L.filter((id) => free.has(id)); if (!M.length) return null; const id = M[nth(r, M.length)]; free.delete(id); return id; };
  const pickAll = (X) => { const o = {}; for (const [k, L] of Object.entries(X)) if (Array.isArray(L) && k !== 'kinds') o[k] = nth(r, L.length); return o; }, add = (id, me, foe, two = -1) => { const X = STORIES[id], A = { id, me, foe, two, n: pickAll(X), done: {} }, name = (i) => (i >= 0 ? s.birds[i].name : ''); A.foeName = name(foe); A.meName = name(me); A.twoName = name(two); used.add(id); P.push(A); return A; };
  const long = s.laps * s.track.len > 6500;
  for (const b of people(s)) {
    const i = at(b.id), L = ['grudge', 'bet', 'money', 'promise', ...(kind === 'grand' && !b.same ? ['mates'] : [])].filter((k) => !used.has(k) && (free.size > 1 || STORIES[k].cast === 'none') && (k !== 'promise' || kind === 'stock' || long)); if (!L.length) break; const id = L[nth(r, L.length)], X = STORIES[id];
    const mate = X.cast === 'mate' ? s.birds.find((o) => free.has(o.id) && o.car?.team === b.car?.team)?.id : undefined, foe = X.cast === 'none' ? -1 : mate ?? take(order.filter((q) => Math.abs(at(q) - i) <= 3)) ?? take(order); if (foe === null) continue; free.delete(foe); const A = add(id, b.id, foe);
    if (id === 'money') { A.want = Math.max(1, Math.min(10, Math.round((i + 1) * 0.7))); A.wantWord = WORDS[A.want]; if (A.want < 2) { A.want = 3; A.wantWord = 'three'; } A.want = Math.min(A.want, Math.max(1, s.birds.length - 1)); A.wantWord = WORDS[A.want]; }
  }
  const world = Object.keys(STORIES).filter((k) => !STORIES[k].me && (long || !STORIES[k].trouble) && (s.rules || k !== 'checked')), most = free.size > 8 ? 2 : free.size > 3 ? 1 : 0;
  for (let q = 0; q < most; q++) { const L = world.filter((k) => !used.has(k) && !(STORIES[k].trouble && P.some((A) => STORIES[A.id].trouble))); if (!L.length) break; const id = L[nth(r, L.length)], n = order.length, part = { front: order.slice(0, Math.ceil(n / 3)), mid: order.slice(Math.floor(n / 4), Math.ceil((n * 3) / 4)), back: order.slice(-Math.ceil(n / 4)), pair: order.slice(0, Math.ceil(n / 2)) }[STORIES[id].cast], foe = take(part); if (foe === null) continue; const two = STORIES[id].cast === 'pair' ? take(order.filter((o) => Math.abs(at(o) - at(foe)) <= 4)) : -1; if (two === null) continue; const A = add(id, -1, foe, two); if (id === 'sick') A.fate = r.next() < 0.55; if (id === 'gamble') A.fate = r.next() < 0.7; if (id === 'checked') A.fate = r.next() < 0.5; }
  return P;
}
/** Everything the stories of this race may say: [{ who, text }], what comes first in front. For getting the voices ready. */
export function namedLines(s) { const first = [], rest = []; for (const A of talesOf(s)) for (const [k, L] of Object.entries(STORIES[A.id])) if (Array.isArray(L) && k !== 'kinds') for (const l of L[A.n[k]]) { const q = line(l, A); if (q.say) (k === 'pre' ? first : rest).push({ who: q.who, text: q.say }); } return [...first, ...rest]; }

/** One word to one player, or to everybody. p: 0 where the cars around one player are, 1 cannot wait, 2 matters, 3 good to know, 4 when nothing else is going on. */
const send = (s, b, l, p) => { for (const o of b ? [b] : people(s)) s.tell(o, 'radio', { ...l, p }); };
function call(s, b, key, p = 3, L = CALLS[key]) { const M = b.mind.talk, n = L.length; let i = nth(BOOKS.get(s).rng, n); if (n > 1 && M.last[key] === i) i = (i + 1) % n; M.last[key] = i; send(s, b, line(L[i], {}), p); }
function tale(s, A, k, p) { const X = STORIES[A.id][k]; if (!X || A.done[k]) return false; A.done[k] = 1; const b = A.me >= 0 ? s.birds[A.me] : null; X[A.n[k]].forEach((l) => send(s, b, line(l, A), p)); return true; }

export function startDrama(s, on = true) {
  BOOKS.set(s, { rng: makeRng(`${s.seed ?? 'race'}/talk`), plot: on ? plotOf(s) : [], t: 0 }); for (const b of s.birds) if (b.human >= 0) b.mind.talk = { last: {}, was: { place: b.place, stops: 0, dent: 0, lap: -1 }, wait: 0, quiet: 0, cool: {}, side: '' };
  for (const A of talesOf(s)) { const f = A.foe >= 0 ? s.birds[A.foe].mind : null; if (!f) continue; if (A.id === 'grudge') { f.keen = A.me; f.pace += 0.006; } if (A.id === 'bet' || A.id === 'mates') f.pace += 0.004; if (A.id === 'oldhand') f.pace += 0.007; if (A.id === 'rookie') { f.pace += 0.02; } if (A.id === 'gamble') f.pace += 0.008; if (A.id === 'feud') { f.keen = A.two; s.birds[A.two].mind.keen = A.foe; } }
}
/** Contact between two cars, from the race itself. */
export function touched(s, a, b, dv) { if (dv < 1.2) return; for (const A of talesOf(s)) if ((A.me === a.id && A.foe === b.id) || (A.me === b.id && A.foe === a.id) || (A.two >= 0 && ((A.two === a.id && A.foe === b.id) || (A.two === b.id && A.foe === a.id)))) tale(s, A, 'hit', 2); }

/** Five times a second: look at the race and say what is worth saying. */
export function drama(s, dt) {
  const book = BOOKS.get(s); if (!book) return; book.t -= dt; if (book.t > 0) return; const step = 0.2, plot = book.plot; book.t = step; const T = s.track, grand = T.kind === 'grand', green = s.flag === 'green' && !s.caution, P = people(s);
  if (s.flag === 'film' || s.flag === 'plan') { if (s.flag === 'film' && s.film < 13.2) { const L = [...plot.filter((A) => A.me < 0), ...plot.filter((A) => A.me >= 0)]; for (const A of L) tale(s, A, 'pre', 4); } return; }
  const part = Math.max(0, s.birds[s.order[0]].run) / (T.len * s.laps), over = s.flag === 'over';
  // ---- the race manager
  for (const b of P) {
    const M = b.mind.talk, W = M.was, cool = (k, secs) => { if ((M.cool[k] ?? 0) > s.clock) return false; M.cool[k] = s.clock + secs; return true; }; if (!M) continue; M.quiet += step;
    const tell = (key, p, L) => { M.quiet = 0; call(s, b, key, p, L); };
    if (b.dnf) { if (!W.out) { W.out = true; tell('dead', 1); } continue; }
    if (b.fin) { if (!W.fin) { W.fin = true; if (!grand) call(s, b, 'flag', 2, SPOT.flag); const n = b.place; tell(n === 1 ? 'win' : n <= 3 ? 'podium' : n <= Math.max(6, s.birds.length * 0.5) ? 'points' : 'low', 1); } continue; }
    if (s.flag === 'quali' || s.flag === 'grid') continue;
    if (green && !W.green) { W.green = true; tell(grand ? 'green' : 'roll', 1); W.place = b.place; } if (s.caution && !W.yellow) { W.yellow = true; tell('yellow', 1); } if (!s.caution) W.yellow = false;
    if (b.pitReq && !W.req && !b.pit) { tell('box', 1); } W.req = b.pitReq; if (b.job) { W.job = b.job; } else if (W.job) { tell(W.job.slow ? 'slow' : 'out', 2); W.job = null; W.place = b.place; }
    if (b.lap !== W.lap && b.lap >= 0) { W.lap = b.lap; const left = s.laps - b.lap; if (left === 1 && s.laps > 1) { if (!grand) call(s, b, 'white', 2, SPOT.white); else tell('last', 2); } else if (left === 2 && s.laps > 4) tell('two', 2); else if (s.laps >= 6 && b.lap === Math.floor(s.laps / 2)) tell('ten', 3); else if (s.fast?.id === b.id && b.lap > 1 && s.fast.t !== W.fast) tell('fast', 3); else if (b.left2 && b.left2 < left - 0.3 && cool('fuel', 60)) tell('fuel', 2); W.fast = s.fast?.t; }
    if (!green || b.pit) { W.place = b.place; W.since = 0; continue; }
    // Places are told once they have held for a moment.
    if (b.place !== W.seen) { W.seen = b.place; W.since = 0; } else W.since = (W.since ?? 0) + step; if (b.place !== W.place && W.since > 1.6 && s.since > 8) { const up = b.place < W.place, was = W.place; W.place = b.place; if (cool('place', 7)) { if (b.place === 1) tell('lead', 2); else if (was === 1) tell('lost', 2); else if (up && b.place <= 20 && book.rng.next() < 0.6) tell(`p${b.place}`, 3, PLACE_CALL[b.place]); else tell(up ? 'up' : 'down', 3); } }
    const D = Math.max(...b.dent); if (D > W.dent + 0.1) { W.dent = D; if (cool('bent', 12)) tell(D > 0.4 ? 'bad' : 'bent', 2); } if (D < W.dent) W.dent = D; if (b.loose > 0.75 && b.speed > 18 && b.lat && Math.abs(b.lat) > 0.6) W.slid = 0.8; else if (W.slid > 0 && (W.slid -= step) <= 0 && cool('slide', 45)) tell('slide', 3);
    const wide = Math.abs(b.d) > T.hw[Math.floor((((b.at % T.len) + T.len) % T.len) / T.ds) % T.n] + 2.4; if (wide) W.off = true; else if (W.off) { W.off = false; if (cool('dirt', 30)) tell('dirt', 3); } if (Math.max(...b.tires) > 0.72 && cool('worn', 90)) tell('worn', 2); else if (grand && Math.max(...b.heats) > 122 && cool('hot', 60)) tell('hot', 3);
    const i = s.order.indexOf(b.id), behind = s.birds[s.order[i + 1]], gapA = b.gap, gapB = behind?.gap ?? 99; if (M.quiet > 14 && s.since > 15) { if (gapB > 0 && gapB < 1 && !behind.dnf && cool('close', 50)) tell('close', 3); else if (i > 0 && gapA < 1.2 && cool('hunt', 50)) tell('hunt', 3); else if ((i === 0 || gapA > 4) && gapB > 4 && cool('alone', 90)) tell('alone', 4); }
    // ---- the spotter: who is beside you, and when they are gone
    if (!grand) { let lo = false, hi = false, push = false, wreck = false; for (const o of s.birds) { if (o === b || o.gone) continue; const ds = near(o.at, b.at, T), dd = o.d - b.d; if (Math.abs(ds) < 5.6 && Math.abs(dd) < 4.4 && Math.abs(dd) > 1.1) { if (dd < 0) lo = true; else hi = true; } if (ds < -4 && ds > -6.6 && Math.abs(dd) < 1 && b.speed > 40) push = true; if (ds > 20 && ds < 190 && o.speed < 18 && !o.pit && b.speed > 30) wreck = true; }
      const now = lo && hi ? 'wide' : lo ? 'inside' : hi ? 'outside' : ''; if (wreck && cool('wreck', 14)) call(s, b, 'wreck', 1, SPOT.wreck); if (now !== M.side) { if ((M.hold = (M.hold ?? 0) + step) >= (now ? 0.2 : 0.5)) { call(s, b, now || 'clear', 0, SPOT[now || 'clear']); M.side = now; M.hold = 0; M.beside = 0; } } else { M.hold = 0; if (now && (M.beside = (M.beside ?? 0) + step) > 7) { M.beside = 0; call(s, b, 'still', 0, SPOT.still); } else if (!now && push && T.V.type === 'super' && s.since > 12 && cool('push', 40)) call(s, b, 'push', 2, SPOT.push); else if (!now && (b.buff ?? 0) > 0.4 && T.V.type === 'super' && s.since > 25 && cool('pack', 70)) call(s, b, 'pack', 3, SPOT.pack); } }
  }
  // ---- the stories
  for (const A of plot) {
    const X = STORIES[A.id], f = A.foe >= 0 ? s.birds[A.foe] : null, b = A.me >= 0 ? s.birds[A.me] : null, W = (A.was ??= {});
    if (b) {
      const ended = b.fin || b.dnf; if (ended && !A.end) { if (!f) { A.end = true; const good = A.id === 'money' ? b.fin && b.place <= A.want : !!b.fin; tale(s, A, good ? 'won' : 'lost2', 2); } else if (b.dnf || f.fin || f.dnf || b.fin) { A.end = true; tale(s, A, b.fin && (b.place < f.place || f.dnf) ? 'won' : 'lost2', 2); } }
      if (!green || ended || s.since < 6) { W.ahead = f ? f.place < b.place : false; continue; }
      if (!f) { if (part > 0.5) { if (A.id === 'money') tale(s, A, b.place <= A.want ? 'safe' : 'risk', 3); else tale(s, A, 'safe', 3); } continue; }
      if (f.dnf || f.pit || b.pit) continue; const ahead = f.place < b.place, ds = Math.abs(f.run - b.run); if (ahead !== W.ahead) { W.ahead = ahead; if (ds < 60) tale(s, A, ahead ? 'gotme' : 'gotfoe', 2); } else if (ds < Math.max(14, b.speed * 1.1) && s.since > 14) tale(s, A, ahead ? 'ahead' : 'behind', 3);
      f.mind.chase = !ahead && ds < 90 ? 1 : 0; continue;
    }
    if (!f) continue; const v = A.two >= 0 ? s.birds[A.two] : null;
    if ((f.fin || f.dnf) && !A.end && (s.checkered || f.dnf)) { if (f.dnf && A.done.broke) A.end = true; else if (!v || v.fin || v.dnf || s.clock - (s.flagAt ?? s.clock) > 6) { A.end = true; tale(s, A, v ? (f.place < v.place ? 'won' : 'lost2') : f.fin === 1 ? 'won' : 'lost2', 4); } }
    if (!green || s.since < 8 || f.dnf || f.fin) continue; if (f.place === 1 && f.from > 1 && part > 0.12) tale(s, A, 'first', 3); if (part > 0.4 && (A.id !== 'rookie' || f.place < f.from)) tale(s, A, 'mid', 4);
    for (const h of P) { const up = f.place < h.place, k = `w${h.id}`; if (W[k] !== undefined && W[k] !== up && Math.abs(f.run - h.run) < 40 && !h.pit && !f.pit) tale(s, A, up ? 'gotme' : 'gotfoe', 3); W[k] = up; }
    if (v && !v.dnf) { const up = f.place < v.place; if (W.up !== undefined && up !== W.up) tale(s, A, up ? 'swapA' : 'swapB', 4); W.up = up; }
    if (X.trouble === 'engine' && !A.over) { const c = f.mind.c; if (part > 0.4) c.dent.engine = Math.max(c.dent.engine, Math.min(0.3, (part - 0.4) * 0.8)); if (part > 0.66) { A.over = true; if (A.fate) { c.dent.engine = 1; f.dead = true; tale(s, A, 'broke', 2); } } }
    if (X.trouble === 'fuel' && !A.over && part > 1 - Math.min(0.3, 0.75 / s.laps)) { A.over = true; if (A.fate) { f.mind.pace *= 0.86; tale(s, A, 'broke', 3); } }
    if (X.trouble === 'steward' && !A.over && part > 0.55) { A.over = true; tale(s, A, A.fate ? 'broke' : 'clean', 3); if (A.fate) f.pen += grand ? 5 : 0; if (A.fate && !grand) f.mind.pace *= 0.985; }
  }
  void over;
}
