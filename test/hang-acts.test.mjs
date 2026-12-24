import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { HANG, cleanHang, newHang } from '../src/hangout/hang.js';
import { ACTS, BLOCKS, CANNON, FILM, RINGS, actOf, medalOf, ringAt } from '../src/hangout/acts.js';
import { BOTS } from './act-bots.js';
import { PLACES, R } from '../src/hangout/places.js';
import { Listener, Teller } from '../src/net/graph.js';

const begin = (id, n = 1) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'T', extra: { place: PLACES.find((p) => p.id === id), folk: [], found: [], chat: () => ({ lines: ['hi'] }) } });
const step = (s, inp) => { s.step(inp); const m = s.marks.splice(0); for (const b of s.birds) b.events.length = 0; return m.filter((q) => q.type === 'fun'); };
/** Walks up to the attraction and presses the button. */
const start = (id, n = 1, s = begin(id, n)) => { const [x, z] = actOf(s).at; s.birds.forEach((b, i) => s.spawnAt(b, x + (i % 2) * 0.8, z + (i >> 1) * 0.8, 0)); step(s, s.birds.map(() => ({}))); assert.equal(s.birds[0].near?.kind, 'act', id); step(s, s.birds.map(() => ({ sq: true }))); assert.ok(s.birds.every((b) => b.act?.id === id)); return s; };
const play = (s, id, secs = 260, each) => { const out = []; for (let i = 0; i < secs * 60 && s.birds.some((b) => b.act); i++) { out.push(...step(s, s.birds.map((b) => (b.act ? BOTS[id](s, b, i + b.id * 7) : {})))); each?.(i); for (const b of s.birds) for (const k of ['x', 'y', 'z', 'vx', 'vz']) assert.ok(Number.isFinite(b[k]), `${id} ${k}`); } return out; };

test('every attraction can be walked up to, played to the end, and puts you back where you were', () => {
  for (const id of Object.keys(ACTS)) for (const n of [1, 3]) {
    const s = start(id, n), was = s.birds.map((b) => b.act.from), hud = []; const out = play(s, id, 260, (i) => { if (i % 50 === 0) for (const b of s.birds) if (b.act) { const h = ACTS[id].hud(s, b); hud.push(h); for (const [, k] of h.bars) assert.ok(k > -0.001 && k < 1.01, `${id} ${JSON.stringify(h.bars)}`); } });
    assert.equal(out.length, n, id); console.log(`# ${id} x${n}: ${out.map((m) => `${m.pts} (${medalOf(id, m.pts)})`).join(', ')} after ${s.time.toFixed(0)} s`); s.birds.forEach((b, i) => { assert.ok(Math.hypot(b.x - was[i][0], b.z - was[i][1]) < 0.7, id); assert.ok(!b.ghost); }); assert.equal(s.fun, null); assert.ok(out.every((m) => m.pts > 0)); assert.ok(Math.max(...out.map((m) => medalOf(id, m.pts))) >= 1, `${id} pays a decent player`);
  }
});
test('doing nothing earns no medal, and you can leave early', () => {
  for (const id of Object.keys(ACTS)) { let s = start(id), end = []; for (let i = 0; i < 230 * 60 && s.birds[0].act; i++) end.push(...step(s, [id === 'marsh' ? { jump: i % 90 === 40 } : {}])); assert.equal(end.length, 1, id); assert.equal(medalOf(id, end[0].pts), 0, `${id} ${end[0].pts}`); s = start(id); for (let i = 0; i < 70; i++) end.push(...step(s, [{ l1: true }])); assert.equal(s.birds[0].act, null); assert.equal(end.length, 1, 'leaving pays nothing'); assert.ok(Math.hypot(s.birds[0].x, s.birds[0].z) < R); }
});
test('a LAN guest sees the same show', () => {
  for (const id of Object.keys(ACTS)) { const s = begin(id, 2), far = begin(id, 2), T = new Teller(s), L = new Listener(far); start(id, 2, s); let most = 0; play(s, id, 95, (i) => { if (i % 3 === 0) { const m = JSON.stringify(T.diff()); if (i > 60) most = Math.max(most, m.length); L.apply(JSON.parse(m)); } if (i % 600 === 599 && s.birds[0].act) { assert.deepEqual(ACTS[id].hud(far, far.birds[0]).left, ACTS[id].hud(s, s.birds[0]).left); assert.ok(Math.abs(far.birds[0].x - s.birds[0].x) < 3); assert.equal(far.birds[1].act.id, id); } }); console.log(`# ${id}: biggest message ${most}`); assert.ok(most < 9000, `${id} ${most}`); }
});
test('a guest computer may guess ahead without disturbing what the host said', () => {
  for (const id of Object.keys(ACTS)) { const s = start(id, 1), b = s.birds[0]; for (let i = 0; i < 40; i++) step(s, [{}]); const act = JSON.stringify(b.act), was = JSON.stringify([b.x, b.y, b.z]), q = { ...b, held: {}, events: [] }; for (let i = 0; i < 20; i++) HANG.foresee(s, q, { mx: 0.3, my: 1, ax: 0.4, tri: i > 10 }, 1 / 60); assert.equal(JSON.stringify(b.act), act, id); assert.equal(JSON.stringify([b.x, b.y, b.z]), was); assert.equal(!!HANG.carried(b), id !== 'lagoon'); if (id === 'lagoon') assert.ok(q.z > b.z + 0.5, 'your own steps show at once'); }
});
test('the sky, the set and the save are in order', () => {
  for (let i = 0; i < RINGS; i++) { const q = ringAt(i); assert.ok(Math.hypot(q.x, q.z) < R - 4 && q.y > 5 && q.y < 32); } assert.ok(BLOCKS.length > 25); for (const o of BLOCKS) assert.ok(Math.abs(o.x) < FILM.half - 3 && Math.abs(o.z - FILM.z) < FILM.half - 3); assert.ok(Math.hypot(...CANNON) < R);
  assert.deepEqual(cleanHang({ fun: { pond: 700.5, marsh: -1, lagoon: 'x', nowhere: 5 } }, PLACES.map((p) => p.id)).fun, { pond: 700 }); assert.deepEqual(newHang().fun, {});
  for (const P of PLACES) { const X = ACTS[P.id]; if (!X) continue; const s = begin(P.id); s.spawnAt(s.birds[0], X.at[0], X.at[1]); step(s, [{}]); assert.ok(Math.hypot(s.birds[0].x - X.at[0], s.birds[0].z - X.at[1]) < 0.1, `${P.id}: something stands in the way`); assert.ok(!s.waters.some(([x, z, r]) => Math.hypot(X.at[0] - x, X.at[1] - z) < r + 0.5)); }
});
