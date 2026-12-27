// The fourteen newer things to do: no hangout has a kind twice, each can be won by a bird that really walks there, and saves from before keep what was done.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAY, WAS, rollerAt, targetAt } from '../src/hangout/fresh.js';
import { cleanHang } from '../src/hangout/hang.js';
import { FUN } from '../src/hangout/fun.js';
import { PLAN } from '../src/hangout/grow.js';
import { PLACES } from '../src/hangout/places.js';
import { begin, at, REST } from './hangouts-kit.mjs';

const hyp = Math.hypot;
test('no hangout has the same kind of district twice, and no two districts anywhere share a name', () => { const all = []; for (const P of PLACES) { const t = P.districts.map((d) => d.t); assert.equal(new Set(t).size, t.length, `${P.id}: ${t}`); all.push(...P.districts.map((d) => d.name)); } assert.equal(new Set(all).size, all.length); });

/** A bird that plays: it looks at what is on the screen, turns that way and walks. Returns [how it ended, seconds]. */
function play(P, li, T, seed) {
  const s = begin(at(li), li, 1, undefined, seed), b = s.birds[0], G = s.toys[T.i], M = []; let t = 0, tapped = 0;
  const step = (o = {}) => { s.step([{ ...REST, ...o }]); M.push(...s.marks.splice(0)); b.events.length = 0; t += 1 / 60; }, go = ([x, z], o = {}, slack = 0.25) => { const d = hyp(x - b.x, z - b.z); if (d < slack) return step(o); b.view = Math.atan2(x - b.x, z - b.z); step({ my: Math.min(1, Math.max(0.35, d / 1.6)), ...o }); }, won = () => M.find((m) => m.type === 'job' && m.i === T.i);
  s.spawnAt(b, ...(T.k === 'pins' ? [T.x + (T.x - T.spots[0][0]) * 0.5, T.z + (T.z - T.spots[0][1]) * 0.5] : [T.x, T.z]), 0, T.y ?? 0); b.y = T.y ?? 0; for (let i = 0; i < 20; i++) step(); if (T.k !== 'pins') { assert.equal(b.near?.id, T.i, `${P.id} ${T.name}: ${b.near?.label}`); step({ sq: true }); step(); assert.ok(b.job, `${T.name} starts`); assert.ok(s.toys[T.i]); } t = 0;
  let k = 0, wait = 0; const snake = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12], known = new Map();
  while (!won() && t < 80 && (b.job || T.k === 'pins')) {
    const J = b.job;
    if (T.k === 'sneak') J.eye ? step() : go(T.spots[0]); else if (T.k === 'tiles') { const n = snake.map((i) => i)[G.c.length] ?? 0; go(T.spots[n]); } else if (T.k === 'catch') go(G.f, {}, 0.5); else if (T.k === 'hide') { const c = G.c.filter((q) => q[2]).sort((p, q) => hyp(p[0] - b.x, p[1] - b.z) - hyp(q[0] - b.x, q[1] - b.z))[0]; const a = Math.atan2(b.x - T.x, b.z - T.z), e = Math.atan2(c[0] - T.x, c[1] - T.z), off = Math.atan2(Math.sin(e - a), Math.cos(e - a)); go(Math.abs(off) < 0.15 ? c : hyp(b.x - T.x, b.z - T.z) < 9.4 && Math.abs(off) < 0.7 ? [T.x + Math.sin(e - Math.sign(off) * 0.39) * 11.5, T.z + Math.cos(e - Math.sign(off) * 0.39) * 11.5] : [T.x + Math.sin(a + Math.sign(off) * 0.4) * 11.2, T.z + Math.cos(a + Math.sign(off) * 0.4) * 11.2]); }
    else if (T.k === 'dodge') { const wide = Math.abs(T.spots[1][0] - T.spots[0][0]) > 1, mid = [T.spots[10], T.spots[11]].reduce((a, p) => [a[0] + p[0] / 2, a[1] + p[1] / 2], [0, 0]), out = Math.sign(wide ? mid[1] - T.z : mid[0] - T.x), stand = wide ? [mid[0], T.z + out * 7.1] : [T.x + out * 7.1, mid[1]]; let hot = false; G.c.forEach((c, i) => { if (c[0] <= 0) return; const [x, z] = rollerAt(T, c, i), [x2, z2] = rollerAt(T, [c[0] + 0.02, c[1]], i), d = hyp(b.x - x, b.z - z); if (d < 3.4 && hyp(b.x - x2, b.z - z2) < d && Math.abs(wide ? b.z - z : b.x - x) < 1.6) hot = true; }); go(stand, { jump: hot }); }
    else if (T.k === 'parcel') go(J.has ? T.spots[G.k] : [T.x, T.z], {}, 0.6); else if (T.k === 'moles') go(T.spots[G.lit], {}, 0.6); else if (T.k === 'snail') step({ sq: ++tapped % 11 < 4 }); else if (T.k === 'launch') { const J2 = targetAt(T, G.n, G.t + 0.35); b.y < 0.75 && b.vy <= 0 ? go(T.spots[0], { jump: b.grounded && b.y > 0.5 }, 0.1) : go(J2, {}, 0.3); }
    else if (T.k === 'pairs') { G.up.forEach((i) => known.set(i, G.v[i])); const open = [...T.spots.keys()].filter((i) => !G.got.includes(i)); let n; if (G.up.length === 1) n = open.find((i) => i !== G.up[0] && known.get(i) === G.v[G.up[0]]) ?? open.find((i) => !known.has(i)) ?? open.find((i) => i !== G.up[0]); else { const pair = open.find((i) => known.has(i) && open.some((j) => j !== i && known.get(j) === known.get(i))); n = pair ?? open.find((i) => !known.has(i)) ?? open[0]; } const [x, z] = T.spots[n], on = [...T.spots.keys()].find((i) => i !== n && open.includes(i) && !G.up.includes(i) && hyp(T.spots[i][0] - b.x, T.spots[i][1] - b.z) < 1.9); void on; go([x, z], { jump: hyp(x - b.x, z - b.z) > 2.2 }); }
    else if (T.k === 'paint') { const i = [0, 1, 2, 3, 4, 5, 6].flatMap((r) => (r % 2 ? [6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6]).map((x) => r * 7 + x)).filter((x) => !G.c[x]); go(T.spots[i[0]] ?? T.spots[0]); }
    else if (T.k === 'pins') { const [px, pz] = T.spots[0], dx = px - T.x, dz = pz - T.z, L = hyp(dx, dz); if (hyp(G.x - T.x, G.z - T.z) < 0.4 && G.y < 1) go([G.x + (dx / L) * 2, G.z + (dz / L) * 2], { run: true, dash: true }); else step(); }
    else if (T.air) { const [x, y, z] = T.path[J.n]; go([x, z], { jump: b.y < y + 1 }, 0.4); } else { const [x, , z] = T.path[J.n]; go([x, z], {}, 0.1); }
  } void k; void wait; return [won(), t, M];
}
test('a bird that walks can win every one of them, in every hangout that has it', () => {
  const kinds = new Set(); PLACES.forEach((P, li) => { for (const T of P.things) { const id = T.air ? 'air' : T.thin ? 'thin' : T.k; if (!PLAY[id] && !['air', 'thin', 'pins'].includes(id)) continue; kinds.add(id); let ok = null; const tried = []; for (let n = 0; n < 6 && !ok; n++) { const r = play(P, li, T, n); ok = r[0]; tried.push(r[1].toFixed(1)); } if (process.env.SAY) console.log(P.id, id, T.name, ok ? 'won' : 'LOST', tried.join(' ')); else assert.ok(ok, `${P.id} ${T.name} ${tried}`); } }); assert.equal(kinds.size, 14, [...kinds].join());
});
test('standing still wins none of them', () => { const seen = new Set(); PLACES.forEach((P, li) => { for (const T of P.things) { if (!PLAY[T.k] || seen.has(T.k)) continue; seen.add(T.k); const s = begin(at(li), li), b = s.birds[0]; s.spawnAt(b, T.x, T.z, 0); s.step([REST]); s.step([REST]); s.step([{ ...REST, sq: true }]); assert.ok(b.job, T.k); for (let i = 0; i < 80 * 60 && b.job; i++) { s.step([REST]); b.events.length = 0; } assert.ok(!b.job && !s.done.includes(T.i), T.k); assert.ok(!s.toys[T.i].on); } }); });
test('a save from before the repeats went keeps what was done, and forgets only what is gone', () => {
  const ids = PLACES.map((p) => p.id), raw = { done: {}, shrimp: {} }; for (const id of ids) { raw.done[id] = [0, 1, 2, 3, 25, 26, 27, 28]; raw.shrimp[id] = [0, 1, 2, 60, 61, 62]; } const h = cleanHang(raw, ids); assert.equal(h.plan, PLAN);
  for (const P of PLACES) { const d = h.done[P.id] ?? [], q = h.shrimp[P.id] ?? []; assert.ok(d.every((i) => i < P.things.length) && q.every((i) => i < P.shrimps.length)); if (P.things.some((T) => FUN[T.k])) { assert.ok(d.every((i) => !FUN[P.things[i].k]), P.id); continue; } assert.deepEqual(d.slice(0, 4), [0, 1, 2, 3], P.id); assert.deepEqual(q.slice(0, 3), [0, 1, 2]); if (!WAS[P.id]) assert.deepEqual(d, raw.done[P.id].filter((i) => i < P.things.length)); }
  assert.deepEqual(cleanHang(JSON.parse(JSON.stringify(h)), ids).done, h.done, 'and only once');
});
