import test from 'node:test';
import assert from 'node:assert/strict';
import { BASES, BEHIND, FENCE, SIDES, WALL, baseball } from '../src/party/baseball.js';
import { cleanCars } from '../src/motor/garage.js';
import fs from 'node:fs';

test('the small ballpark has a wall all the way round: a ball on the ground never gets out', () => {
  const home = BASES[0].z; for (let d = 0; d < 360; d += 5) for (const v of [14, 26, 40]) { const a = (d * Math.PI) / 180, o = { x: 0, y: 0.5, z: home, vx: Math.sin(a) * v, vy: 2, vz: Math.cos(a) * v }; for (let i = 0; i < 480; i++) { baseball.fall(o, 1 / 60); if (o.y < WALL) assert.ok(Math.abs(o.x) <= SIDES + 0.01 && o.z >= home - BEHIND - 0.01 && Math.hypot(o.x, o.z - home) <= FENCE + 0.7, `${d} degrees at ${v}: ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`); } }
});
test('a switch in the car garage remembers the click', () => {
  assert.equal(cleanCars({}).post, true, 'the beam is there until somebody hides it'); assert.equal(cleanCars(cleanCars({ post: false })).post, false);
  const src = fs.readFileSync(new URL('../src/motor/garageMenu.js', import.meta.url), 'utf8'); assert.doesNotMatch(src, /P\(\)\.cars\.(\w+) = !all\(\)\.\1/, 'all() puts a fresh copy in place, so the old one must not be written to');
});
