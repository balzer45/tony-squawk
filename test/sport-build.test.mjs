import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { FlamingoModel } from '../src/render/FlamingoModel.js';
import { athlete, buildFor, bodyGait, speedTier, stepTier } from '../src/party/sportBuild.js';
import { SPORTS } from '../src/party/sportKinds.js';
import { hoopsBuild } from '../src/party/hoopsBody.js';
import { parkBuild } from '../src/party/park.js';
import { pitchBuild } from '../src/party/pitch.js';

const still = { x: 0, y: 0, z: 0, psi: 0, speed: 0, fwd: 0, stride: 0, slope: 0, pitch: 0, steer: 0, throttle: 0, brake: 0, yawRate: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 } };
const crown = (m) => new THREE.Box3().setFromObject(m.head.children[0], true).max;
const stand = (build, opts = { tame: 'trunk' }, look = {}) => { const m = new FlamingoModel(look, opts); m.setBuild(build); m.pose(still, 1 / 30, 0); m.pose(still, 1 / 30, 0); m.root.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(m.root).getSize(new THREE.Vector3()), head = crown(m); return { m, box, head }; };

test('a bird is built the same way every time, and exact size leaves the jitter out', () => {
  const b = { bird: 7 }, a = athlete(b, 'C'), c = athlete(b, 'C');
  assert.deepEqual(a, c);
  assert.ok(a.height > 80 && a.height < 94 && a.span > a.height && a.frame >= 0.85 && a.frame <= 1.25);
  assert.ok(Math.abs(a.reach - a.span / 78) < 0.001, `${a.reach} ${a.span}`);
  const one = athlete(b, 'C', 84, 88, 1.12, true), two = athlete({ bird: 8 }, 'C', 84, 88, 1.12, true);
  assert.equal(one.height, 84); assert.equal(one.span, 88); assert.equal(one.frame, 1.12);
  assert.deepEqual([one.height, one.span, one.frame, one.reach], [two.height, two.span, two.frame, two.reach], 'exact dimensions do not depend on the bird');
  assert.equal(one.band, two.band, 'the place, not the bird, chooses the kind of strip');
  const loose = athlete(b, 'C', 84, 88, 1.12);
  assert.ok(Math.abs(loose.height - 84) <= 0.95, 'slight jitter only');
  // basketball's b.key is a clock, so a number there must never be mistaken for a name
  assert.deepEqual(athlete({ key: 0.4 }, 'SG', 76, 79, 1, true), athlete({ key: 2.9 }, 'SG', 76, 79, 1, true));
  // the sports decide the place themselves; athlete only supplies the size of the bird in it
  assert.equal(hoopsBuild({ type: 'Bruiser' }).role, 'PF');
  assert.equal(parkBuild({ key: 'x', slot: 'C' }).role, 'CA');
  assert.equal(pitchBuild({ key: 'x', slot: 'GK' }).role, 'GK');
});

test('a taller bird stands taller on its own field, and a longer span makes longer wings', () => {
  for (const [kind, per] of [['hoops', 1 / 24], ['pitch', 1 / 24], ['park', 0.42 / 12]]) {
    let last = 0;
    for (const inches of [66, 72, 78, 84]) {
      const q = buildFor(athlete({ bird: 'x' }, 'C', inches, inches + 4, 1, true), kind), got = stand(q);
      assert.ok(Math.abs(got.head.y - inches * per) < 0.08, `${kind} ${inches}: head ${got.head.y} wanted ${inches * per}`);
      assert.ok(got.head.y > last, `${kind} taller should stand taller`); last = got.head.y;
    }
  }
  // a wing really gets longer: the tip the model reports and wingReach.js uses grows with the span
  const short = stand(buildFor(athlete({ bird: 'w' }, 'WR', 72, 74, 1, true), 'floot')), long = stand(buildFor(athlete({ bird: 'w' }, 'WR', 72, 84, 1, true), 'floot'));
  assert.ok(long.m.wings[0].tipZ > short.m.wings[0].tipZ * 1.05, `${short.m.wings[0].tipZ} ${long.m.wings[0].tipZ}`);
  // a rival's plain, simple model is built to the same size as a full one, and a tall one keeps its hat and kit
  const tall = buildFor(athlete({ bird: 's' }, 'C', 84, 88, 1.2, true), 'hoops');
  const spread = stand(tall).m.wings.reduce((sum, w) => sum + Math.abs(w.g.position.x) + 0.92 * w.arm.scale.z, 0);
  assert.ok(Math.abs(spread - 88 / 24) < 1e-6, 'wingspan includes both shoulders and both feather tips');
  for (const opts of [{ simple: true, light: true }, { tame: 'trunk' }, {}]) { const q = stand(tall, opts); assert.ok(Math.abs(q.head.y - 84 / 24) < 0.08, `${JSON.stringify(opts)} head ${q.head.y}`); }
  // a wide frame carries its shoulders out with its belly, so the wings are never swallowed
  const narrow = stand(buildFor(athlete({ bird: 'q' }, 'SF', 78, 80, 1, true), 'hoops')), broad = stand(buildFor(athlete({ bird: 'q' }, 'SF', 78, 80, 1.25, true), 'hoops'));
  assert.ok(Math.abs(Math.abs(broad.m.wings[0].g.position.x) / Math.abs(narrow.m.wings[0].g.position.x) - 1.25) < 1e-6);
  // size changes shape only: the look, colours and accent are the bird's own
  const painted = new FlamingoModel({ palette: 'pink' });
  const body = painted.look.body, accent = painted.look.accent, tint = painted.hull.children.find((c) => c.isMesh).material.color.getHexString();
  painted.setBuild(buildFor(athlete({ bird: 'p' }, 'C', 86, 90, 1.25, true), 'hoops'));
  assert.equal(painted.look.body, body); assert.equal(painted.look.accent, accent);
  assert.equal(painted.hull.children.find((c) => c.isMesh).material.color.getHexString(), tint);
  // changing size never adds or drops a mesh, so a bird keeps its face, kit and colours
  const meshes = (m) => { let n = 0; m.root.traverse((o) => { if (o.isMesh) n++; }); return n; };
  const before = meshes(short.m); short.m.setBuild(buildFor(athlete({ bird: 'z' }, 'C', 90, 96, 1.25, true), 'hoops'));
  assert.equal(meshes(short.m), before);
  // the sport's strip: a headband, two shin bands or two wing sleeves, made once and only shown afterwards
  const band = (bird, role) => stand(buildFor(athlete({ bird }, role, 80, 84, 1, true), 'hoops'));
  const head = band('h', 'PG'), legs = band('h', 'C'), sleeve = band('h', 'SF');
  assert.ok(head.m.trim.head.visible && !head.m.trim.cuffs[0].visible && !head.m.trim.sleeves[0].visible);
  assert.ok(!legs.m.trim.head.visible && legs.m.trim.cuffs.every((m) => m.visible) && !legs.m.trim.sleeves[0].visible);
  assert.ok(!sleeve.m.trim.head.visible && !sleeve.m.trim.cuffs[0].visible && sleeve.m.trim.sleeves.every((m) => m.visible));
  const bare = new FlamingoModel({}); assert.equal(meshes(sleeve.m), meshes(bare) + 5, 'one strip, made once');
  const kept = meshes(sleeve.m); sleeve.m.setBuild(buildFor(athlete({ bird: 'h' }, 'PG', 80, 84, 1, true), 'hoops'));
  assert.equal(meshes(sleeve.m), kept, 'another place only shows another strip');
  assert.ok(['ffffff', 'ffd21f', '19b8ff', 'ff3f6e', '7ff5c0', 'b06bff', 'ff8416'].includes(sleeve.m.trim.mat.color.getHexString()));
  // a custom hat keeps its place: the headband steps aside for a wing sleeve
  const hatted = stand(buildFor(athlete({ bird: 'h' }, 'PG', 80, 84, 1, true), 'hoops'), { tame: 'trunk' }, { hat: 'crown' });
  assert.ok(hatted.m.hat && !hatted.m.trim.head.visible && hatted.m.trim.sleeves.every((m) => m.visible), 'a hat is never covered');
  // a rival's plain, simple model wears the strip too
  const rival = stand(buildFor(athlete({ bird: 'r' }, 'C', 86, 90, 1.2, true), 'hoops'), { simple: true, light: true });
  assert.ok(rival.m.trim.cuffs.every((m) => m.visible), 'simple models get the strip as well');
  // a bird swapped for another carries only the new size: the same build on a fresh model stands at the same height
  const other = buildFor(athlete({ bird: 'y' }, 'PG', 69, 72, 0.9, true), 'hoops');
  short.m.setBuild(other); short.m.pose(still, 1 / 30, 0); short.m.pose(still, 1 / 30, 0); short.m.root.updateMatrixWorld(true);
  const swapped = crown(short.m);
  assert.ok(Math.abs(swapped.y - 69 / 24) < 0.08, `a swapped-in guard stands at ${swapped.y}, not the old height`);
  for (const n of [-0.9, 0.9]) {
    const dressed = stand(tall, { tame: 'trunk' }, { form: { leg: n, neck: n, skullH: n } });
    assert.ok(Math.abs(dressed.head.y - 84 / 24) < 0.04, 'cosmetic sliders must not count the listed height twice');
  }
});

test('speed and first step have their own curves, bounded and rising with the rating', () => {
  assert.ok(Math.abs(speedTier(0) - 0.84) < 1e-9 && Math.abs(speedTier(0.5) - 1.1) < 1e-9 && Math.abs(speedTier(1) - 1.37) < 1e-9);
  assert.ok(Math.abs(stepTier(0) - 0.74) < 1e-9 && Math.abs(stepTier(0.5) - 1.15) < 1e-9 && Math.abs(stepTier(1) - 1.55) < 1e-9);
  let prev = 0; for (let k = 0; k <= 1.0001; k += 0.05) { const v = speedTier(k); assert.ok(v >= prev - 1e-12 && v >= 0.84 - 1e-9 && v <= 1.37 + 1e-9); prev = v; }
  // all three sports read the curves; nothing else does
  const low = { speed: 55, moves: 55, power: 55, tackle: 55, block: 55, hands: 55, cover: 55, arm: 55, stay: 55, glove: 55, bat: 55, eye: 55, stuff: 55, control: 55, touch: 55, pass: 55, shot: 55, keep: 55 };
  const high = Object.fromEntries(Object.keys(low).map((k) => [k, 99]));
  for (const [kind, m] of [['floot', SPORTS.floot.mods], ['park', SPORTS.park.mods], ['pitch', SPORTS.pitch.mods]]) {
    const slow = m(low, false, 'FW'), fast = m(high, false, 'FW');
    assert.ok(Math.abs(slow.vMax.mul - speedTier(0)) < 1e-9, `${kind} slow vMax ${slow.vMax.mul}`);
    assert.ok(Math.abs(fast.vMax.mul - speedTier(1)) < 1e-9, `${kind} fast vMax ${fast.vMax.mul}`);
    assert.ok(fast.vMax.mul > slow.vMax.mul && fast.accelMul.mul > slow.accelMul.mul, kind);
    assert.ok(slow.accelMul.mul >= stepTier(0) - 1e-9 && fast.accelMul.mul <= stepTier(1) + 1e-9, kind);
  }
  for (const X of Object.values(SPORTS)) assert.equal(typeof X.mods, 'function');
  // a heavy frame is slower off the mark, slower in the open, and gains less from a sprint
  const light = bodyGait({ frame: 0.9 }), heavy = bodyGait({ frame: 1.2 }), plain = bodyGait({ frame: 1.02 });
  assert.ok(light.first > heavy.first && light.top > heavy.top && light.sprint > heavy.sprint);
  assert.deepEqual(plain, { first: 1, top: 1, sprint: 1 });
  assert.ok(Math.abs(heavy.first - 0.8) < 1e-9 && Math.abs(heavy.top - 0.9) < 1e-9 && Math.abs(heavy.sprint - 0.9) < 1e-9);
});
