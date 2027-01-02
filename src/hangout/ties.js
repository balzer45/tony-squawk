// What the birds of the city are to each other: relatives, colleagues, friends and rivals, and what they notice of one another out in the street. No drawing.
//   Who likes whom is part of who they are. It is the same in every game and no player can change it: what you do to one bird changes how that bird feels about you, and nothing else.
import { makeRng } from '../core/rng.js';
import { perWorld } from './cityGrid.js';
import { WALKERS, around, crowdOf, doingOf, idOf, theFolk, upset } from './townsfolk.js';
import { firstName, storyOf } from './lives.js';

const WHY = ['a parking space', 'a borrowed umbrella', 'a game of cards in 1974', 'whose turn it was', 'a pie contest', 'a tuba', 'a very small debt', 'a hat', 'the last shrimp roll', 'a dance partner', 'a hedge', 'a song that was too loud'], HOW = ['since school', 'from the bus', 'from the dance class', 'since a very long queue', 'from the choir', 'from bingo night', 'since the big flood', 'from the pond club'];
/** Friends and rivals are made where birds keep running into each other: at the same corner, bench or counter. Always both ways. */
const neighbors = perWorld(() => {
  const near = new Map(), grid = new Map(), F = theFolk(), at = (x, z) => `${Math.floor(x / 14)},${Math.floor(z / 14)}`, add = (a, b, t) => { near.set(a, [...(near.get(a) ?? []), { id: b, ...t }]); };
  for (const f of F.slice(0, WALKERS)) for (const L of f.legs) if (L.stay) { const k = at(L.x, L.z); grid.has(k) ? grid.get(k).add(f.id) : grid.set(k, new Set([f.id])); }
  const met = new Set(); for (const ids of grid.values()) { const L = [...ids].sort((a, b) => a - b); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [a, b] = [L[i], L[j]], key = `${a}/${b}`; if (met.has(key) || F[a].name === F[b].name) continue; met.add(key); if ((near.get(a)?.length ?? 0) >= 14 || (near.get(b)?.length ?? 0) >= 14) continue; const r = makeRng(`tie/${key}`); if (!r.chance(0.62)) continue; const foe = r.chance(0.36), t = foe ? { rel: 'rival', good: false, why: r.pick(WHY) } : { rel: 'friend', good: true, why: r.pick(HOW) }; add(a, b, t); add(b, a, t); } } return near;
});
/** Everybody a bird has something to do with, the closest first: [{ id, rel, good, why }]. */
export function tiesOf(i) {
  const F = theFolk()[i]; if (!F) return []; const L = storyOf({ id: idOf(i), name: F.name }), out = []; if (L.kin) out.push({ id: L.kin.id, rel: L.kin.rel, good: L.kin.good, why: '' }); if (L.mate) out.push({ id: L.mateId, rel: 'colleague', good: true, why: '' }); for (const t of neighbors().get(i) ?? []) if (!out.some((o) => o.id === t.id)) out.push(t); return out;
}
export const tieBetween = (a, b) => tiesOf(a).find((t) => t.id === b) ?? null;
/** The same in words, for the talk: whom to name when somebody asks about friends or enemies. */
export function tieWords(i, text = '') {
  if (!/\b(?:friends?|enem\w+|rivals?|nemesis|like|hate|know|who|neighbou?rs?|anybody|anyone|gossip|famil\w+|colleagues?)\b/i.test(text)) return []; const T = tiesOf(i), bad = /\b(?:enem|rival|nemesis|hate|gossip)/i.test(text), L = [...T].sort((a, b) => (a.good === b.good ? 0 : a.good === bad ? 1 : -1)).slice(0, 2);
  return L.map((t) => { const n = theFolk()[t.id].name; return t.rel === 'rival' ? `${n} is your rival. You fell out over ${t.why}.` : t.rel === 'friend' ? `${n} is your good friend ${t.why}.` : `${n} is your ${t.rel}${t.good ? '' : ', and you two are not speaking'}.`; });
}

const HI = {
  friend: [['{n}! There you are!', 'You still owe me a coffee, {n}!'], ['Look who it is! {n}!', 'I was just talking about you!'], ['{n}, you look well!', 'It is the new hat, {n}.'], ['Same time tomorrow, {n}?', 'I would not miss it.']], colleague: [['Did the boss see you leave, {n}?', 'I was never here, {n}.'], ['You left the lights on, {n}.', 'That was you, {n}!'], ['Long day, {n}?', 'They are all long, {n}.']],
  kin: [['{n}! Did you call home?', 'I was going to, {n}.'], ['{n}, you still have my casserole dish.', 'What casserole dish?'], ['Dinner on Sunday, {n}?', 'Only if you do not cook, {n}.']], cross: [['Oh. It is you, {n}.', 'I have nothing to say to you, {n}.'], ['{n}. Still wearing that, I see.', 'Still talking, I see.'], ['You could have written, {n}!', 'You could have read it, {n}!']], rival: [['You! {n}!', 'Oh, not you again!'], ['I have not forgotten {w}, {n}!', 'It was years ago, {n}!'], ['Say that to my beak, {n}!', 'I said it to your beak the last time!'], ['This is my side of the street, {n}!', 'Show me where it says so!']],
  none: [['Nice weather.', 'It was nicer yesterday.'], ['Is this the line?', 'There is no line.'], ['Do I know you?', 'I hope not.'], ['Did you hear that noise?', 'That was me. Sorry.']],
  bad: [['You forgot my birthday, {n}!', 'You forgot mine first, {n}!'], ['I heard what you said about me, {n}.', 'Then you heard right.'], ['Where is my umbrella, {n}?', 'What a way to say hello, {n}!']], truce: [['Nice hat, {n}. I mean it.', 'That is... thank you, {n}.'], ['Truce, {n}? Just for today?', 'Just for today, {n}.'], ['I miss the old days, {n}.', 'So do I. Do not tell anybody.']],
  warm: [['I love your feathers!', 'Oh! You have made my day!'], ['You dropped this.', 'My keys! You are an angel!'], ['After you.', 'No, after you! How kind!']], rude: [['You are standing on my foot.', 'You have two.'], ['Could you not hum?', 'Could you not listen?'], ['You are in my way.', 'You are in my sunlight.']],
}, SEE = {
  down: { good: ['{n}! Are you hurt?', 'Somebody help {n}!', 'Hold on, {n}!'], bad: ['Ha! Is that {n} down there?', 'Need a hand, {n}? No? Good.', 'I would laugh, {n}. I am laughing.'] }, flee: { good: ['Wait for me, {n}!', 'If {n} runs, I run!'], bad: ['Run faster, {n}!', 'Look at {n} go!'] }, dance: { good: ['Go on, {n}!', 'That is my {n}!'], bad: ['{n} dances like a deck chair.', 'Somebody stop {n}.'] }, row: { good: ['Leave {n} alone!', 'You tell them, {n}!'], bad: ['Of course it is {n}.', '{n} started it. {n} always does.'] },
};
const WHAT = { down: 'get knocked down', flee: 'run away in a panic', dance: 'dance in the street', row: 'have a loud argument', meet: 'stop for a chat', cheer: 'cheer at a stunt', gone: 'get hurt badly' }, books = new WeakMap(), book = (s) => { let B = books.get(s); if (!B) books.set(s, (B = { due: 0, log: [], was: {}, met: new Map(), how: new Map() })); return B; };
const fill = (t, n, w = '') => t.replaceAll('{n}', firstName(n)).replaceAll('{w}', w), turn = (s, x, z, i) => { const V = crowdOf(s); return Math.atan2(x - V.x[i], z - V.z[i]); };
/** Two birds stop for each other: a chat, or a row. */
export function meetUp(s, a, b) {
  const F = theFolk(), V = crowdOf(s), t = tieBetween(a, b), u = s.rng.range(0, 1), last = book(s).how.get(a < b ? `${a}/${b}` : `${b}/${a}`) ?? 0, how = !t ? (u > 0.75 ? 1 : u < 0.2 ? -1 : 0) : t.good ? (u + last * 0.15 > 0.3 ? 1 : u + last * 0.15 > 0.12 ? 0 : -1) : u + last * 0.15 > 0.9 ? 1 : u > 0.72 ? 0 : -1, kind = !t && how ? (how > 0 ? 'warm' : 'rude') : t?.good && how < 0 ? 'bad' : t && !t.good && how >= 0 ? 'truce' : !t ? 'none' : t.rel === 'rival' ? 'rival' : !t.good ? 'cross' : t.rel === 'friend' || t.rel === 'colleague' ? t.rel : 'kin', L = HI[kind], P = L[Math.floor(s.rng.range(0, L.length)) % L.length], st = ['rival', 'cross', 'bad', 'rude'].includes(kind) ? 'row' : 'meet'; { const H = book(s).how; if (H.size > 300) H.clear(); H.set(a < b ? `${a}/${b}` : `${b}/${a}`, how); }
  const A = upset(s, a, st, { a: turn(s, V.x[b], V.z[b], a), say: fill(P[0], F[b].name, t?.why), mate: b, later: null }); if (!A) return false; upset(s, b, st, { a: turn(s, V.x[a], V.z[a], b), later: fill(P[1], F[a].name, t?.why), mate: a, say: null }); s.mark('chirp', V.x[a], 2, V.z[a], { voice: F[a].voice }); return st;
}
/** Once in a while, close to a player: whoever stands together talks, and whoever sees something happen to somebody they know has something to say. Never in the way of anything a player does. */
export function socialStep(s, dt) {
  const B = book(s); for (const k in s.wild) { const w = s.wild[k]; if (w.later && w.t > 1.6) { w.say = w.later; w.later = null; } if (WHAT[w.st] && B.was[k] !== w.st) { B.log.unshift({ t: s.time, i: +k, st: w.st, x: w.x, z: w.z, mate: w.mate }); B.log.length = Math.min(B.log.length, 16); if (SEE[w.st]) tellNeighbors(s, +k, w); } B.was[k] = w.st; } for (const k in B.was) if (!s.wild[k]) delete B.was[k];
  if ((B.due -= dt) > 0) return; B.due = 0.9; if (Object.keys(s.wild).length > 26) return; const F = theFolk(), V = crowdOf(s);
  for (const b of s.birds) {
    const L = around(s, b.x, b.z, 26, 14).map(([, i]) => i).filter((i) => !s.wild[i] && !F[i].fast); let best = null; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [p, q] = [L[i], L[j]], d = Math.hypot(V.x[p] - V.x[q], V.z[p] - V.z[q]); if (d > 9 || d < 0.7) continue; const tie = !!tieBetween(p, q); if (!tie && d > 3.6) continue; const key = p < q ? `${p}/${q}` : `${q}/${p}`; if (s.time - (B.met.get(key) ?? -1e3) < 70) continue; const n = d - (tie ? 10 : 0); if (!best || n < best.n) best = { n, p, q, key }; }
    if (best && (best.n < 0 || s.rng.range(0, 1) < 0.22)) { B.met.set(best.key, s.time); if (B.met.size > 200) B.met.clear(); meetUp(s, best.p, best.q); }
  }
}
function tellNeighbors(s, i, w) {
  const F = theFolk(), V = crowdOf(s); let n = 0; for (const [d, j] of around(s, w.x, w.z, 13, 8)) { if (j === i || j === w.mate || d < 0.5 || F[j].fast || n > 1) continue; const o = s.wild[j]; if (o && o.st !== 'gawk') continue; const t = tieBetween(i, j); if (!t && !(w.st === 'row' && s.rng.range(0, 1) < 0.4)) continue; n++; const a = Math.atan2(w.x - V.x[j], w.z - V.z[j]); if (!t) { upset(s, j, 'gawk', { a, quiet: true, next: true }); continue; }
    const L = SEE[w.st][t.good ? 'good' : 'bad'], say = fill(L[Math.floor(s.rng.range(0, L.length)) % L.length], F[i].name), st = w.st === 'dance' && t.good ? 'dance' : w.st === 'down' && !t.good ? 'cheer' : 'gawk'; if (w.st === 'flee' && t.good) { const x = Math.atan2(w.dx, w.dz); upset(s, j, 'flee', { dx: Math.sin(x) * 6.4, dz: Math.cos(x) * 6.4, a: x, turn: 0, long: 5, quiet: true, next: true }); if (s.wild[j]) s.wild[j].say = say; } else { upset(s, j, st, { a, quiet: true, next: true }); if (s.wild[j]) s.wild[j].say = say; } }
}
/** What bird i can see right now and has just seen, in short sentences for the talk. */
export function gossip(s, i, text = '') {
  const B = book(s), V = crowdOf(s), F = theFolk(), out = [...tieWords(i, text)], asks = /\b(?:see|saw|happen\w*|around|going on|gossip|news|there|that|those|who|look|everybody|everyone|people|birds?|street)\b/i.test(text); const old = B.log.filter((e) => e.i !== i && s.time - e.t < 120 && Math.hypot(e.x - V.x[i], e.z - V.z[i]) < 30).slice(0, asks ? 2 : 1), who = (j) => { const t = tieBetween(i, j); return `${F[j].name}${t ? `, your ${t.rel},` : ''}`; }, mine = B.log.find((e) => e.i === i && e.mate !== undefined && s.time - e.t < 180); if (mine) { const h = B.how.get(i < mine.mate ? `${i}/${mine.mate}` : `${mine.mate}/${i}`) ?? 0; out.push(`A moment ago you ${h > 0 ? 'had a lovely chat with' : h < 0 ? 'had a row with' : 'said hello to'} ${who(mine.mate)}.`); }
  if (asks || old.some((e) => tieBetween(i, e.i))) for (const e of old) out.push(`A moment ago you saw ${who(e.i)} ${WHAT[e.st]}.`); if (asks) for (const [, j] of around(s, V.x[i], V.z[i], 14, 4)) if (j !== i && out.length < 4 && !old.some((e) => e.i === j)) out.push(`Near you now: ${who(j)} ${doingOf(s, j)}.`); return out.slice(0, 4);
}
