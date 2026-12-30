import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { sweepArc, wingHandsHold, wingOf, wingTipReach } from '../src/party/wingReach.js';
import { tennis } from '../src/party/tennis.js';

function makeBirdModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.set(0, 1.7, 0);
  root.add(body);
  const wings = [-1, 1].map((side) => {
    const g = new THREE.Group();
    g.position.set(side * 0.36, 0.2, 0.14);
    body.add(g);
    return { side, g };
  });
  root.updateMatrixWorld(true);
  return { root, body, wings };
}

describe('Wing-tip IK and sports animations', () => {
  it('wingTipReach places a bare wing tip directly onto the target point', () => {
    const m = makeBirdModel();
    const rw = wingOf(m, -1);
    const target = new THREE.Vector3(-0.6, 1.4, 1.1);
    const res = wingTipReach(rw, target.x, target.y, target.z, 1);
    assert.equal(res.reached, true);
    m.root.updateMatrixWorld(true);
    const tipWorld = rw.g.localToWorld(new THREE.Vector3(0, -0.16, -0.88));
    assert.ok(tipWorld.distanceTo(target) < 0.05, `expected wing tip near target, got dist=${tipWorld.distanceTo(target)}`);
  });

  it('wingTipReach places a held tennis racket head directly on the ball contact point', () => {
    const m = makeBirdModel();
    const rw = wingOf(m, -1);
    const contact = new THREE.Vector3(-1.1, 1.85, 1.75);
    const res = wingTipReach(rw, contact.x, contact.y, contact.z, 1, { tipZ: 1.72, tipY: -0.1, minScale: 0.9, maxScale: 1.45 });
    assert.equal(res.reached, true);
    m.root.updateMatrixWorld(true);
    const racketHead = rw.g.localToWorld(new THREE.Vector3(0, -0.1, -1.72));
    assert.ok(racketHead.distanceTo(contact) < 0.05, `expected racket head on ball, got dist=${racketHead.distanceTo(contact)}`);
  });

  it('wingHandsHold puts both wing tips on opposite sides of a ball', () => {
    const m = makeBirdModel();
    const ballPos = new THREE.Vector3(0, 2.0, 0.95);
    const radius = 0.34;
    wingHandsHold(m, ballPos.x, ballPos.y, ballPos.z, 0, radius, 1);
    m.root.updateMatrixWorld(true);
    const leftTip = wingOf(m, 1).g.localToWorld(new THREE.Vector3(0, -0.16, -0.88));
    const rightTip = wingOf(m, -1).g.localToWorld(new THREE.Vector3(0, -0.16, -0.88));
    assert.ok(leftTip.distanceTo(new THREE.Vector3(radius, 2.0, 0.95)) < 0.05);
    assert.ok(rightTip.distanceTo(new THREE.Vector3(-radius, 2.0, 0.95)) < 0.05);
  });

  it('sweepArc passes directly through the contact point at peak and continues to follow-through', () => {
    const from = [-1, 2, -1];
    const hit = [0.5, 1.5, 1.2];
    const through = [1.2, 2.4, 0.8];
    const close = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
    assert.ok(close(sweepArc(from, hit, through, 0.45, 0.45), hit));
    assert.ok(close(sweepArc(from, hit, through, 0, 0.45), from));
    assert.ok(close(sweepArc(from, hit, through, 1, 0.45), through));
  });

  it('tennis whiff records hit=false with a target visibly short of an out-of-reach ball', () => {
    const b = { team: 0, x: 0, z: -10, prep: { kind: 'top', age: 0.2 }, held: { gap: 4 }, swing: null };
    const o = { x: 4.2, y: 1.4, z: -10 };
    let told = null;
    const s = { time: 5.0, tell: (_b, ev) => { told = ev; } };
    tennis.whiff(s, b, o, 2.25);
    assert.equal(b.swing.hit, false);
    assert.equal(b.prep, null);
    assert.equal(told, 'swing');
    const missGap = Math.hypot(b.swing.cx - o.x, b.swing.cy - o.y, b.swing.cz - o.z);
    assert.ok(missGap > 0.6, `expected whiff target to visibly miss ball, got gap=${missGap}`);
  });
});
