import test from 'node:test';
import { assert, RaceSim, trackFromCode, field } from './helpers.mjs';
import { BOMB, STRAFE, bombs, strafes, laneAt, touchWar, trenchAt } from '../src/track/war.js';

const CODES = ['WAR/T1', 'WAR/T2', 'WAR/T3', 'WAR/T4/RALLY'], last = STRAFE.len / STRAFE.v;

test('the war is worked out from the clock: two computers see the same bombs and the same planes', () => {
  for (const c of CODES) { const a = trackFromCode(c), b = trackFromCode(c); for (let t = 180; t > 0; t -= 7.3) strafes(b, t); for (let t = 0; t < 180; t += 3.7) { assert.deepEqual(bombs(a, t), bombs(b, t)); assert.deepEqual(strafes(a, t), strafes(b, t)); } }
});

test('nothing lands on the grid, everything lands on the road, and bombs reach every part of it', () => {
  for (const c of CODES) {
    const t = trackFromCode(c), hit = new Set(), seen = new Set(); let runs = 0;
    for (let time = 0; time < 200; time += 0.1) {
      for (const b of bombs(t, time)) { if (b.u >= 0) assert.ok(time - b.u >= 7 - 1e-6, `${c}: bomb at ${time - b.u}`); assert.ok(b.u >= -BOMB.warn && b.s > 0 && b.s < (t.goal || t.L), `${c}: bomb at ${b.s}`); assert.ok(Math.abs(b.d) < t.sample(b.s).half, 'on the road'); hit.add(Math.floor(b.s / 150)); seen.add(b.id); }
      for (const q of strafes(t, time)) { if (!q.firing) continue; runs++; assert.ok(time > 7 && q.u <= last); assert.ok(Math.abs(q.d) < t.sample(q.s).half + 1.5, `${c}: bullets at ${q.d}`); }
    }
    const parts = Math.floor(((t.goal || t.L) - 200) / 150); assert.ok(hit.size >= parts * 0.9, `${c}: bombs on ${hit.size} of ${parts} stretches`); assert.ok(seen.size > 60 && runs > 200, `${c}: ${seen.size} bombs`);
  }
});

/** A bird that follows one lane and never looks up. */
const sleepwalk = (t, lane, secs) => { const r = { s: 0, d: 0, y: 0, vx: 0, vz: 0, speed: 38, grounded: true, events: [] }; for (let time = 0; time < secs; time += 1 / 120) { r.s = (38 * time) % t.L; r.d = lane * t.sample(r.s).half * 0.5; r.y = t.heightAt(r.s, r.d); r.vx = r.vz = 1; touchWar(r, t, time, 1 / 120, (q, type) => q.events.push({ type })); } return r.events; };

test('one bomb throws a bird once, and one run of bullets slows it once', () => {
  const t = trackFromCode('WAR/T1'); let b; for (let time = 10; !b; time += 0.05) { const q = bombs(t, time).find((k) => k.u > -0.1 && k.u < 0); if (q) b = { ...q, time }; }
  const r = { s: b.s, d: b.d + 1, y: t.heightAt(b.s, b.d + 1), vx: 0, vz: 20, speed: 20, grounded: true, events: [] }; for (let k = 0; k < 120; k++) touchWar(r, t, b.time + k / 120, 1 / 120, (q, type) => { q.events.push({ type }); q.grounded = false; });
  assert.equal(r.events.filter((e) => e.type === 'bombed').length, 1); assert.ok(r.vy > 4);
  let q, at = 10; for (; !q; at += 0.02) q = strafes(t, at).find((k) => k.firing && k.u > 0.5 && k.u < 2); const f = { s: q.s + q.dir * 7, d: laneAt(q, 7), vx: 0, vz: 30, speed: 30, grounded: true, events: [] }; f.y = t.heightAt(f.s, f.d); for (let k = 0; k < 90; k++) touchWar(f, t, at + k / 120, 1 / 120, () => {}); assert.equal(f.events.filter((e) => e.type === 'strafed').length, 1); assert.ok(f.vz < 30 && f.vz > 15);
});

test('rivals look up: they are hit far less often than a bird that does not', () => {
  let asleep = 0, dist = 0, awake = 0, run = 0; const hits = (l) => l.filter((e) => e.type === 'bombed' || e.type === 'strafed').length;
  for (const c of ['WAR/A1', 'WAR/A2', 'WAR/A3', 'WAR/A4']) { const t = trackFromCode(c); for (const lane of [-1, 0, 1]) { asleep += hits(sleepwalk(t, lane, 170)); dist += 170 * 38; } const s = new RaceSim(t, field(c, 2)); while (s.phase !== 'done' && s.time < 400) { s.step([]); for (const r of s.racers) { awake += hits(r.events); r.events.length = 0; } } run += 24 * t.L; }
  const a = (awake / run) * 1000, b = (asleep / dist) * 1000; console.log(`  hits per km: rivals ${a.toFixed(2)}, never looking ${b.toFixed(2)}`); assert.ok(a < b * 0.6 && b > 0.15);
});

test('trenches run on both sides and stay clear of every stretch of road', () => {
  for (const c of [...CODES, 'WAR/T5/OPART', 'WAR/T6/GLASS']) { const t = trackFromCode(c), W = t.war; for (const side of [-1, 1]) assert.ok(W.trenches.some((q) => q.side === side), `${c}: no trench on side ${side}`); assert.ok(W.trenches.reduce((n, q) => n + q.s1 - q.s0, 0) > 500, c);
    for (const q of W.trenches) for (let s = q.s0; s <= q.s1; s += 6) { const p = t.sample(s), d = trenchAt(t, q, s), x = p.x - Math.cos(p.psi) * d, z = p.z + Math.sin(p.psi) * d; for (let i = 0; i < t.N; i += 2) assert.ok(Math.hypot(x - t.x[i], z - t.z[i]) > p.half + t.shoulder + 5, `${c}: trench at ${s} meets the road`); } }
});

test('an original road gets the scenery but no bombs, and other maps have no war', () => {
  const t = trackFromCode('WAR/T1/CLASSIC'); for (let time = 0; time < 90; time += 1.7) assert.equal(bombs(t, time).length + strafes(t, time).length, 0); assert.ok(t.war.trenches.length); for (const b of ['SALT', 'FIRE', 'FROZEN']) assert.equal(trackFromCode(`${b}/T1`).war, undefined);
});
