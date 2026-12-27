import test from 'node:test';
import assert from 'node:assert/strict';
import { allPosts, flagFor, local, postsOf, warning } from '../src/motor/steward.js';
import { PartySim } from '../src/party/PartySim.js';
import { field } from './helpers.mjs';

const race = (id, venue, extra = {}, player = false) => { const s = new PartySim(id, field('look', 3, 8).map((e, i) => ({ ...e, human: player && !i ? 0 : -1 })), { seed: 'flag', extra: { car: { venue, laps: 12, field: 8, drama: false, ...extra } } }); for (let i = 0; i < 9000 && s.flag !== 'green'; i++) { for (const b of s.birds) if (b.book) b.book.ready = true; s.step([]); } return s; };
const run = (s, secs, stop) => { for (let i = 0; i < secs * 60; i++) { s.step([]); if (stop?.()) return i / 60; } return null; }, burn = (b) => { b.dead = b.mind.c.dead = true; b.mind.c.dent.engine = 1; };

test('a burning car brings out the safety car or the caution within a second, also right after the start and after a restart', () => {
  for (const [id, venue] of [['formula', 'spielberg'], ['flockcar', 'bristol'], ['flockcar', 'glen']]) for (const wait of [0.2, 2, 9]) { const s = race(id, venue); run(s, wait); const b = s.birds[s.order[4]]; burn(b); const t = run(s, 5, () => s.caution); assert.ok(t !== null && t < 1, `${id} ${venue} ${wait}: ${t}`); assert.match(s.caution.why, /on fire/); assert.ok(b.dnf); }
  const s = race('formula', 'spielberg'); run(s, 1); burn(s.birds[s.order[5]]); run(s, 3); assert.ok(s.caution); assert.ok(run(s, 200, () => s.flag === 'green') !== null, 'and it goes on again'); burn(s.birds[s.order[2]]); const t = run(s, 3, () => s.caution); assert.ok(t !== null && t < 1, `after the restart ${t}`);
});
test('on the last lap of a formula race double yellow flags wave, and before a player only for what lies ahead', () => {
  const s = race('formula', 'spielberg', { laps: 3 }); run(s, 3); s.white = true; const b = s.birds[s.order[3]]; burn(b); const t = run(s, 3, () => s.spots?.length); assert.ok(t !== null && t < 1); assert.deepEqual([s.spots[0].id, s.spots[0].n], [b.id, 2]);
  const at = s.spots[0].at, L = s.track.len; assert.equal(flagFor(s, at - 200)?.id, b.id); assert.equal(flagFor(s, at + 30), null); assert.equal(flagFor(s, at - 900), null); assert.equal(flagFor(s, at - 100 + L)?.id, b.id, 'over the line'); assert.equal(local(s, { id: b.id, at: at - 5 }), null); const P = postsOf(s.track, s.spots); assert.equal(P.length, 2); for (const p of P) assert.ok(Math.abs(p.d) > s.track.hw[0] * 0.5 && P.every((q) => q.n === 2));
});
test('a car standing on the road gets a yellow flag while it stands, and nobody gets one for a clean race', () => {
  const s = race('formula', 'spielberg'); let any = 0; run(s, 25, () => { any += s.spots?.length ?? 0; }); assert.equal(any, 0); const b = s.birds[s.order[3]]; const t = run(s, 2.3, () => { Object.assign(b.mind.c, { vx: 0.5, vy: 0, r: 0 }); return s.spots?.length; }); assert.ok(t !== null && t < 1, `${t}`); assert.equal(s.spots[0].n, 1); assert.ok(run(s, 12, () => !s.spots.length) !== null, 'and it goes when the car does');
});
test('a car that is a danger is shown the black and orange flag, once', () => {
  const s = race('formula', 'spielberg', {}, true), b = s.birds.find((q) => q.human === 0); run(s, 7); b.mind.c.dent.front = 0.7; run(s, 0.5); assert.equal(b.orange, true); run(s, 9); b.mind.c.dent.front = 0.7; assert.equal(b.orange, false, 'not for ever'); b.mind.c.dent.front = 0; run(s, 0.2); b.mind.c.dent.front = 0.7; run(s, 0.2); assert.equal(b.orange, true, 'again after it was mended');
});
test('who races without flags gets none', () => { const s = race('formula', 'spielberg', { rules: false }); run(s, 3); burn(s.birds[s.order[4]]); let any = 0; run(s, 8, () => { any += (s.caution ? 1 : 0) + (s.spots?.length ?? 0); }); assert.equal(any, 0); });
test('a short race stays a race: a fire costs seconds, a stopped car only a yellow flag where it is, and there is one caution at most', () => {
  for (const [id, venue, most] of [['formula', 'spielberg', 8], ['flockcar', 'bristol', 20]]) { const s = race(id, venue, { laps: 3 }); let slow = 0, before = s.count ?? 0; const tick = () => { if (s.caution || s.vsc > 0) slow++; }; run(s, 7, tick); burn(s.birds[s.order[4]]); const t = run(s, 2, () => s.caution || s.vsc > 0); assert.ok(t !== null && t < 1, `${id} ${t}`); run(s, 25, tick); assert.ok(slow / 60 > 2 && slow / 60 < most, `${id}: ${slow / 60} s`); assert.equal(s.flag, 'green');
    if (id === 'flockcar') { burn(s.birds[s.order[3]]); let spots = 0; run(s, 5, () => { spots += s.spots?.length ?? 0; }); assert.ok(spots > 0); assert.equal(s.count - before, 1); } }
  const s = race('flockcar', 'bristol', { laps: 3 }); run(s, 8); const b = s.birds[s.order[3]]; let seen = 0; run(s, 2.4, () => { Object.assign(b.mind.c, { vx: 0.5, vy: 0, r: 0 }); seen += s.spots?.length ?? 0; assert.ok(!s.caution); }); assert.ok(seen > 0);
});
test('the screen says how far away it is, and stops when it is behind; under a caution flags wave all around, never on the road', () => {
  const s = race('formula', 'spielberg'); s.spots = [{ at: 1000, id: 3, n: 1 }]; assert.deepEqual(warning(s, { id: 0, at: 790 }), ['Yellow flag', 'Trouble in 200 m. Slow down']); assert.equal(warning(s, { id: 0, at: 1010 }), null); assert.equal(warning(s, { id: 3, at: 900 }), null); s.spots = []; assert.equal(warning(s, { id: 0, at: 790 }), null);
  for (const [id, venue] of [['formula', 'monaco'], ['flockcar', 'bristol'], ['formula', 'spielberg']]) { const T = race(id, venue).track, P = allPosts(T); assert.ok(P.length >= 6); for (const p of P) assert.ok(Math.abs(p.d) > T.hw[Math.round(p.at / T.ds) % T.n] + 0.9, venue); }
});
