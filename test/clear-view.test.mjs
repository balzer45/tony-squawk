import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setSeason } from '../src/core/season.js';
import { PartySim } from '../src/party/PartySim.js';
import { dressGame, inSight, lookouts } from '../src/party/yuleSet.js';

const birds = Array.from({ length: 18 }, (_, i) => ({ name: `B${i}`, human: i ? -1 : 0, skill: 0.5, color: '#ff4f8b', look: {} }));
// the size of what each set builds: field, stands and lamps
for (const [id, extra, box] of [['soccer', { pitch: { size: 11 } }, [-84, 0, -42, 84, 40, 73]], ['soccer', { pitch: { size: 7 } }, [-60, 0, -35, 60, 40, 60]], ['flootball', {}, [-80, 0, -127, 80, 40, 127]], ['baseball', { base: {} }, [-100, 0, -60, 100, 40, 130]], ['baseball', {}, [-50, 0, -30, 50, 13, 55]]]) test(`nothing for Christmas stands between the camera and ${id} ${JSON.stringify(extra)}`, () => {
  setSeason(true); try {
    const s = new PartySim(id, extra.base ? birds : birds.slice(0, 4), { seed: 'VIEW', extra }), scene = new THREE.Scene(), built = new THREE.Mesh(new THREE.BoxGeometry(box[3] - box[0], box[4], box[5] - box[2]).translate((box[0] + box[3]) / 2, box[4] / 2 - 60, (box[2] + box[5]) / 2)); scene.add(built);
    const G = dressGame(id, s, scene, [built]), views = lookouts(id, s), M = new THREE.Matrix4(), p = new THREE.Vector3(); assert.ok(views.length >= 50); let tall = 0, bad = 0; G.traverse((m) => { if (m.isInstancedMesh) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); p.setFromMatrixPosition(M); if (p.y < 9) continue; tall++; if (inSight(views, p.x, p.z, 0)) bad++; } });
    assert.ok(tall > 200, `${tall} pieces of trees and lights are still there`); assert.equal(bad, 0, `${bad} of ${tall} in the picture`);
  } finally { setSeason(null); }
});
