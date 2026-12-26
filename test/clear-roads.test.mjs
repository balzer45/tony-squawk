// Nothing that is only there to be looked at may stand in a road: not the land, not a landmark, and not the road itself.
import test from 'node:test';
import * as THREE from 'three';
import { assert, trackFromCode, BIOMES } from './helpers.mjs';
import { awayFrom, shownRoad } from '../src/track/space.js';
const fake = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 64 : k === 'measureText' ? () => ({ width: 50 }) : k === 'createImageData' || k === 'getImageData' ? (a, b, c, d) => ({ data: new Uint8ClampedArray((c || a) * (d || b) * 4), width: c || a, height: d || b }) : fake()), set: () => true, apply: () => fake() });
const cv = () => { const ctx = fake(); return { width: 64, height: 64, style: {}, getContext: () => ctx, addEventListener() {}, toDataURL: () => '' }; };
globalThis.document ??= { createElement: cv, createElementNS: cv, body: { append() {} }, addEventListener() {} };
const { trackOf, surface } = await import('../src/motor/track.js'), { buildVenue } = await import('../src/motor/land.js'), { makeRng } = await import('../src/core/rng.js');

const roads = Object.keys(BIOMES).flatMap((b, i) => [`${b}/CLR-${i}/60S`, `${b}/CLR-${i}/90S`].map(trackFromCode));
test('landmarks keep to the room they were given, also beside a road that curls', () => { for (const t of roads) for (const l of t.landmarks) assert.ok(awayFrom(t, l.x, l.z, 0, 1e9) > l.room, `${t.code} ${l.kind}`); });
test('a curled road never runs through itself', () => {
  let n = 0; for (const t of roads) { const P = shownRoad(t).filter((p) => p.curl && !p.fly); for (const a of P) for (const b of P) { if (b.s - a.s < 60 || b.s - a.s > 400) continue; n++; const flat = Math.hypot(a.x - b.x, a.z - b.z), up = Math.abs(a.y - b.y); assert.ok(up > 5 || flat > (a.w + b.w) * 0.8, `${t.code} at ${a.s} and ${b.s}: ${flat.toFixed(1)} beside, ${up.toFixed(1)} above`); } } assert.ok(n > 100);
});
test('the land beside a car circuit never comes up through it, not where it crosses itself either', () => {
  for (const [kind, id] of [['grand', 'suzuka'], ['grand', 'monaco'], ['grand', 'baku'], ['stock', 'bristol'], ['stock', 'daytona']]) { const T = trackOf(kind, id), v = buildVenue(T, new THREE.Scene(), { rng: makeRng('clear') });
    for (let i = 0; i < T.n; i += 2) for (const k of [-1, -0.5, 0, 0.5, 1]) { const d = k * T.hw[i], x = T.X[i] - Math.cos(T.H[i]) * d, z = T.Z[i] + Math.sin(T.H[i]) * d; assert.ok(v.heightAt(x, z) < surface(T, i * T.ds, d), `${id} ${i} ${k}`); } }
});
