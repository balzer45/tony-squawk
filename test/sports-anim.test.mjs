import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { sweepArc, wingHandsHold, wingOf, wingTipReach } from '../src/party/wingReach.js';
import { tennis } from '../src/party/tennis.js';
import { Flair } from '../src/party/hoopsFlair.js';
import { flootPose } from '../src/party/flootSet.js';
import { poseOf as pitchPose } from '../src/party/pitchSet.js';
import { parkPose } from '../src/party/parkSet.js';
import { baseballPose } from '../src/party/baseballSet.js';
import { tennisPose } from '../src/party/tennisSet.js';
import { golfPose } from '../src/party/golfSet.js';
import { decaPose } from '../src/party/decaSet.js';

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

function assertValidPose(pose, label) {
  assert.ok(pose && typeof pose === 'object', `${label}: expected non-null pose`);
  const f = new Flair();
  const out = f.step(pose, 1 / 60);
  assert.ok(out, `${label}: Flair.step returned null`);
  for (const k of ['up', 'dx', 'dz', 'roll', 'pitch', 'twist', 'yaw', 'flip', 'wheel', 'legs', 'arms', 'reach', 'stand']) {
    assert.ok(Number.isFinite(out[k]), `${label}: out.${k} is not finite (${out[k]})`);
  }
  for (const s of [-1, 1]) {
    assert.ok(Number.isFinite(out.hip(s)), `${label}: hip(${s}) not finite`);
    assert.ok(Number.isFinite(out.knee(s)), `${label}: knee(${s}) not finite`);
    const w = out.wing(s);
    assert.ok(w.every(Number.isFinite), `${label}: wing(${s}) not finite`);
  }
  const n = out.neck(0.5);
  assert.ok(n.every(Number.isFinite), `${label}: neck not finite`);
  assert.ok(out.head.every(Number.isFinite), `${label}: head not finite`);
}

describe('Sports mode full-body animations', () => {
  it('flootPose covers catches, broken tackles, hauled tackles, falls, collisions, throws, kicks, sheds, and moves', () => {
    const baseState = { phase: 'play', play: 'live', off: 0, P: { who: 0 }, ball: { by: -1 } };
    const mk = (o = {}) => ({ id: 1, team: 0, seat: 3, x: 0, z: 0, speed: 5, ...o });

    // All catch / breakup / muff animations
    for (const k of ['high', 'spec', 'toe', 'safe', 'run', 'pick', 'scoop', 'muff', 'tip']) {
      assertValidPose(flootPose(baseState, mk({ catchT: 0.25, catchK: k }), { speed: 5 }, 1.2), `floot catch ${k}`);
    }
    // Broken tackle & missed tackle stumble
    assertValidPose(flootPose(baseState, mk({ brokeT: 0.24, brokeDir: 1 }), { speed: 6 }, 1.2), 'floot brokeT');
    assertValidPose(flootPose(baseState, mk({ missT: 0.24, brokeDir: -1 }), { speed: 4 }, 1.2), 'floot missT');
    // Hauled / dragging tackle (both carrier and tackler)
    const haulState = { ...baseState, P: { who: 1, haul: { c: 1, d: 2, side: 1 } } };
    assertValidPose(flootPose(haulState, mk({ id: 1 }), { speed: 4 }, 1.5), 'floot haul carrier');
    assertValidPose(flootPose(haulState, mk({ id: 2, team: 1 }), { speed: 4 }, 1.5), 'floot haul tackler');
    // All directional falls
    for (const k of ['slide', 'dive', 'knee', 'cut', 'big', 'sack', 'fumble', 'wrap']) {
      assertValidPose(flootPose(baseState, mk({ down: true, fallK: k, fallAge: 0.3, fallDir: 1 }), { speed: 0 }, 2.0), `floot fall ${k}`);
    }
    // General body-to-body collision bump & stun
    assertValidPose(flootPose(baseState, mk({ bumpT: 0.16, bumpSide: -1, bumpF: 0.9 }), { speed: 4 }, 1.0), 'floot bump');
    assertValidPose(flootPose(baseState, mk({ stun: 0.4 }), { speed: 1 }, 1.0), 'floot stun');
    // Throws, kicks, sheds
    for (const k of ['bullet', 'lob', 'pitch', 'hand', 'spike']) {
      assertValidPose(flootPose(baseState, mk({ throwT: 0.2, throwK: k }), { speed: 1 }, 1.0), `floot throw ${k}`);
    }
    for (const k of ['goal', 'punt', 'kick']) {
      assertValidPose(flootPose(baseState, mk({ kickT: 0.22, kickK: k }), { speed: 2 }, 1.0), `floot kick ${k}`);
    }
    for (const k of ['rip', 'swim', 'bull', 'off']) {
      assertValidPose(flootPose(baseState, mk({ shedT: 0.2, shedK: k }), { speed: 3 }, 1.0), `floot shed ${k}`);
    }
    // Runner moves
    for (const k of ['knee', 'stiff', 'truck', 'reach', 'juke', 'hurdle', 'stop', 'spin', 'pump', 'joy']) {
      assertValidPose(flootPose(baseState, mk({ move: k, moveT: 0.2, jukeDir: 1 }), { speed: 6 }, 1.0), `floot move ${k}`);
    }
    // Fair catch, trench blocking, pre-snap 3-point stance
    assertValidPose(flootPose({ ...baseState, ball: { mode: 'boot' } }, mk({ fair: true }), { speed: 0 }, 1.0), 'floot fair catch');
    assertValidPose(flootPose(baseState, mk({ eng: 4 }), { speed: 1 }, 1.0), 'floot engage');
    assertValidPose(flootPose({ ...baseState, play: 'set', meter: null, los: 0 }, mk({ seat: 3 }), { speed: 0, z: 1 }, 1.0), 'floot pre-snap OL');
  });

  it('pitchPose covers throw-in follow-through, stun, bump recoil, trap cushion, and calling for pass', () => {
    const mk = (o = {}) => ({ id: 0, team: 0, seat: 4, fallen: 0, dT: -1, lT: -1, kickT: 0, kickK: '', joy: 0, trickT: 0, stun: 0, bumpT: 0, trapT: 0, call: 0, ...o });
    const s = { play: 'live', ball: { by: -1, x: 0 }, birds: [mk()] };
    assertValidPose(pitchPose(s, mk({ kickT: 0.2, kickK: 'throw' }), 1.0), 'pitch throw-in');
    assertValidPose(pitchPose(s, mk({ stun: 0.35 }), 1.0), 'pitch stun');
    assertValidPose(pitchPose(s, mk({ bumpT: 0.2 }), 1.0), 'pitch bump');
    assertValidPose(pitchPose(s, mk({ trapT: 0.16 }), 1.0), 'pitch trap');
    assertValidPose(pitchPose(s, mk({ call: 0.5 }), 1.0), 'pitch call');
  });

  it('parkPose covers diving catches, bobbles, tags, catch recoil, base slides, HR trot, and strikeouts', () => {
    const P = { id: 0, team: 1, role: 'field', at: 'P' };
    const F = { id: 1, team: 1, role: 'field', at: 'SS' };
    const B = { id: 2, team: 0, role: 'run', at: 'CF' };
    const s = { phase: 'play', play: 'live', wide: true, time: 10, bat: 0, birds: [P, F, B], side: [[B], [P, F]], arm: [0, 0], runs: [{ b: B, p: 1.9, goal: 2, free: false }] };
    assertValidPose(parkPose(s, { ...F, dive: 0.25 }, {}, 10), 'park dive');
    assertValidPose(parkPose(s, { ...F, stun: 0.3 }, {}, 10), 'park post-dive stun');
    assertValidPose(parkPose(s, { ...F, fumble: 10.5 }, {}, 10), 'park bobble');
    assertValidPose(parkPose(s, { ...F, tagT: 0.2 }, {}, 10), 'park tag');
    assertValidPose(parkPose(s, { ...F, catchT: 0.2, catchK: 'fly' }, {}, 10), 'park fly catch');
    assertValidPose(parkPose(s, B, {}, 10), 'park base slide');
    assertValidPose(parkPose({ ...s, homer: true }, B, {}, 10), 'park HR trot');
    assertValidPose(parkPose(s, { ...B, kT: 0.8 }, {}, 10), 'park strikeout slump');
    assertValidPose(parkPose(s, { ...P, joyT: 0.7 }, {}, 10), 'park pitcher joy');
    assertValidPose(parkPose({ ...s, play: 'ready', wide: false }, { ...F, at: 'C' }, {}, 10), 'park catcher squat');
  });

  it('baseballPose covers pitcher windup, diving dash, bobble, tag, catch, HR trot, and strikeout', () => {
    const P = { id: 0, team: 1, threw: 9.7 };
    const F = { id: 1, team: 1 };
    const B = { id: 2, team: 0, role: 'bat' };
    const s = { phase: 'play', play: 'live', time: 10, bat: 0, pitcher: P };
    assertValidPose(baseballPose(s, P, {}, 10), 'baseball pitcher windup');
    assertValidPose(baseballPose(s, { ...F, dashT: 0.15 }, {}, 10), 'baseball diving dash');
    assertValidPose(baseballPose(s, { ...F, fumble: 10.4 }, {}, 10), 'baseball bobble');
    assertValidPose(baseballPose(s, { ...F, tagT: 0.2 }, {}, 10), 'baseball tag');
    assertValidPose(baseballPose(s, { ...F, catchT: 0.2 }, {}, 10), 'baseball catch');
    assertValidPose(baseballPose({ ...s, homer: true }, B, {}, 10), 'baseball HR trot');
    assertValidPose(baseballPose(s, { ...B, kT: 0.8 }, {}, 10), 'baseball strikeout');
  });

  it('tennisPose covers lunge, serve trophy, overhead smash, stun, point celebration/slump, and ready crouch', () => {
    const b = { id: 0, team: 0, role: 'on', speed: 0 };
    const s = { phase: 'play', play: 'live', time: 5, t: 0.3, server: 0 };
    assertValidPose(tennisPose(s, { ...b, stun: 0.6 }, { speed: 0 }, 5), 'tennis stun');
    assertValidPose(tennisPose(s, { ...b, lunge: { t: 0.15, T: 0.35 } }, { speed: 8 }, 5), 'tennis lunge');
    assertValidPose(tennisPose(s, { ...b, swing: { t: 4.85, k: 'over' } }, { speed: 1 }, 5), 'tennis overhead');
    assertValidPose(tennisPose({ ...s, play: 'toss' }, b, { speed: 0 }, 5), 'tennis serve trophy');
    assertValidPose(tennisPose({ ...s, play: 'dead', pointWinner: 0 }, b, { speed: 0 }, 5), 'tennis point won');
    assertValidPose(tennisPose({ ...s, play: 'dead', pointWinner: 1 }, b, { speed: 0 }, 5), 'tennis point lost');
    assertValidPose(tennisPose(s, b, { speed: 0.5 }, 5), 'tennis ready crouch');
  });

  it('golfPose covers putting crouch, full address, post-shot body English, and hole-out reactions', () => {
    const b = { id: 0, club: 0, mode: 'aim', modeT: 0.5, strokes: 3 };
    const s = { phase: 'play' };
    assertValidPose(golfPose(s, { ...b, club: 12 }, {}, 2, 4), 'golf putting crouch');
    assertValidPose(golfPose(s, b, {}, 2, 4), 'golf full address');
    assertValidPose(golfPose(s, { ...b, mode: 'fly', modeT: 1.2 }, {}, 2, 4), 'golf body English');
    assertValidPose(golfPose(s, { ...b, mode: 'in', modeT: 1.0, strokes: 3 }, {}, 2, 4), 'golf birdie');
    assertValidPose(golfPose(s, { ...b, mode: 'in', modeT: 1.0, strokes: 4 }, {}, 2, 4), 'golf par');
    assertValidPose(golfPose(s, { ...b, mode: 'in', modeT: 1.0, strokes: 6 }, {}, 2, 4), 'golf over par');
  });

  it('decaPose covers hurdle-clip stumble, sprint finish dip, and long-jump sand-pit landing', () => {
    assertValidPose(decaPose({ ev: 'hurdles', stage: 'play' }, { id: 0, mode: 'run', modeT: 4, lock: 0.25, jumpT: -1, s: -40 }, 4), 'deca hurdle stumble');
    assertValidPose(decaPose({ ev: 'dash', stage: 'play' }, { id: 0, mode: 'run', modeT: 9, lock: 0, jumpT: -1, s: -1.0 }, 9), 'deca sprint finish dip');
    assertValidPose(decaPose({ ev: 'long', stage: 'play' }, { id: 0, mode: 'mark', modeT: 0.15, last: 7.5 }, 5), 'deca long-jump sand landing');
  });
});
