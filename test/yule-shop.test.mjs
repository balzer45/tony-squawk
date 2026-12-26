import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/game/Campaign.js';
import { COSMETICS, farAway, seasonal, wares } from '../src/core/data.js';
import { newSave, normalise } from '../src/game/Save.js';
import { setSeason } from '../src/core/season.js';
import { DANCES } from '../src/render/dances.js';
import { FlamingoModel, resolveLook } from '../src/render/FlamingoModel.js';
import { eyewearMesh, shoeParts } from '../src/render/wardrobe.js';
import { rivalLook } from '../src/game/rivals.js';
import { makeRng } from '../src/core/rng.js';

const still = { x: 0, y: 0, z: 0, psi: 0, speed: 0, fwd: 0, stride: 0, slope: 0, pitch: 0, steer: 0, throttle: 0, brake: 0, yawRate: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 } };
test('Christmas things are sold at Christmas only, and whoever bought one keeps it all year', () => {
  const s = newSave(), p = s.players[0]; p.sequins = 5000; try {
    setSeason(false); for (const k of Object.keys(COSMETICS.yule)) assert.ok(C.shelf(p, k).every((c) => !seasonal(k, c.id)), k); assert.equal(C.chooseCosmetic(p, 'hat', 'santa'), 'gone'); assert.equal(p.sequins, 5000);
    setSeason(true); for (const k of Object.keys(COSMETICS.yule)) assert.equal(C.shelf(p, k).length, wares(k).filter((c) => !c.when && !farAway(k, c.id)).length); assert.equal(C.chooseCosmetic(p, 'hat', 'santa'), 'bought'); assert.equal(C.chooseCosmetic(p, 'decal', 'sweater'), 'bought'); assert.equal(p.sequins, 5000 - 400 - 1200);
    setSeason(false); const q = normalise(JSON.parse(JSON.stringify(s))).players[0]; assert.equal(q.look.hat, 'santa'); assert.equal(q.look.decal, 'sweater'); assert.ok(C.shelf(q, 'hat').some((c) => c.id === 'santa')); assert.equal(C.chooseCosmetic(q, 'hat', 'none'), 'equipped'); assert.equal(C.chooseCosmetic(q, 'hat', 'santa'), 'equipped'); assert.ok(resolveLook(q.look).decal.mode === 52);
    assert.equal(normalise(JSON.parse(JSON.stringify(newSave()))).players[0].look.hat, undefined);
  } finally { setSeason(null); }
});
test('every piece can be worn, has its own shape, and never turns up on a rival by itself', () => {
  for (const [slot, list] of Object.entries(COSMETICS.yule)) for (const c of list) { const m = new FlamingoModel({ [slot]: c.id }); m.pose(still, 1 / 30, 0); assert.equal(!!m.hat, slot === 'hat' && c.id !== 'none', c.id); assert.equal(c.level, 1); assert.ok(!COSMETICS.items[slot]?.some((x) => x.id === c.id), c.id); if (slot === 'dance') assert.ok(DANCES[c.id], c.id); if (slot === 'eyewear') assert.ok(eyewearMesh(c)); if (slot === 'shoes') assert.ok(shoeParts(c).length); }
  const hats = COSMETICS.yule.hat.slice(1).map((h) => new FlamingoModel({ hat: h.id }).hat.geometry.attributes.position.count); assert.equal(new Set(hats).size, hats.length);
  for (const k of ['decal', 'trail']) { const n = wares(k).map((x) => x.mode ?? 0).sort((a, b) => a - b); assert.deepEqual(n, n.map((_, i) => i), k); }
  for (let i = 0; i < 80; i++) for (const [k, v] of Object.entries(rivalLook(makeRng(`r${i}`), i % 10))) assert.ok(!seasonal(k, v), `${k} ${v}`);
});
test('the Christmas dances keep everything finite and nobody sinks into the floor', () => {
  for (const { id } of COSMETICS.yule.dance) { const m = new FlamingoModel({ dance: id }); for (let i = 0; i < 400; i++) { m.pose(still, 1 / 30, i / 30, 'cheer'); m.root.updateMatrixWorld(true); assert.ok(m.head.matrixWorld.elements.every(Number.isFinite), id); assert.ok(m.head.matrixWorld.elements[13] > 0.3, `${id} ${i} ${m.head.matrixWorld.elements[13]}`); } }
});
