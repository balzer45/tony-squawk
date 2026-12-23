// Procedural flamingo: no assets, every joint posed from physics state each frame.
import * as THREE from 'three';
import { clamp, lerp, damp, DEG } from '../core/math.js';
import { plumage } from './psychedelia.js';

const Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
const SPHERE = new THREE.SphereGeometry(1, 16, 12), LIMB = new THREE.CylinderGeometry(1, 1, 1, 8);

function bone(mesh, a, b, r) { // stretch a unit cylinder between two points
  tmp.subVectors(b, a);
  const len = tmp.length() || 1e-4;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, tmp.divideScalar(len));
  mesh.scale.set(r, len, r);
}

export class FlamingoModel {
  constructor(color = 0xff5fa2, accent = 0xffffff) {
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: false });
    const pink = plumage(color), dark = plumage(new THREE.Color(color).multiplyScalar(0.55)), legM = mat(0xff9d76), black = mat(0x1c1a22), white = mat(accent);
    this.root = new THREE.Group(); this.lean = new THREE.Group(); this.root.add(this.lean);
    const add = (geo, m, parent = this.lean) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; parent.add(x); return x; };

    this.body = new THREE.Group(); this.lean.add(this.body);
    const torso = add(SPHERE, pink, this.body); torso.scale.set(0.42, 0.44, 0.68);
    for (let i = -1; i <= 1; i++) { // tail fan
      const t = add(SPHERE, i ? dark : pink, this.body); t.scale.set(0.13, 0.07, 0.42); t.position.set(i * 0.16, 0.12, -0.72); t.rotation.set(0.45, i * -0.35, 0);
    }
    const bib = add(SPHERE, white, this.body); bib.scale.set(0.3, 0.27, 0.05); bib.position.set(0, 0.02, 0.655);   // race number plate

    this.neck = Array.from({ length: 9 }, () => add(LIMB, pink));
    this.joints = Array.from({ length: 10 }, () => add(SPHERE, pink));
    this.head = new THREE.Group(); this.lean.add(this.head);
    add(SPHERE, pink, this.head).scale.set(0.17, 0.17, 0.22);
    const beak = add(new THREE.ConeGeometry(0.1, 0.34, 10), white, this.head); beak.position.set(0, -0.04, 0.3); beak.rotation.x = Math.PI / 2 + 0.25;
    const tip = add(new THREE.ConeGeometry(0.085, 0.24, 10), black, this.head); tip.position.set(0, -0.15, 0.46); tip.rotation.x = Math.PI - 0.55;
    for (const s of [-1, 1]) { const e = add(SPHERE, black, this.head); e.scale.setScalar(0.04); e.position.set(s * 0.145, 0.05, 0.09); }
    const band = add(new THREE.TorusGeometry(0.175, 0.03, 6, 20), white, this.head); band.rotation.x = Math.PI / 2 - 0.2; band.position.y = 0.09;

    this.legs = [-1, 1].map((side) => ({
      side, thigh: add(LIMB, pink), shin: add(LIMB, legM), knee: add(SPHERE, legM),
      foot: add(new THREE.ConeGeometry(0.24, 0.5, 3), legM),
    }));
    this.wings = [-1, 1].map((side) => {
      const g = new THREE.Group(); this.body.add(g); g.position.set(side * 0.36, 0.2, 0.14);
      const upper = add(SPHERE, dark, g); upper.scale.set(0.09, 0.24, 0.4); upper.position.set(0, -0.1, -0.25);
      const feathers = add(SPHERE, black, g); feathers.scale.set(0.055, 0.15, 0.3); feathers.position.set(0, -0.16, -0.62);
      return { side, g };
    });
    this.p = { spread: 0, tuck: 0, roll: 0, pitch: 0, slide: 0, crouch: 0, flap: 0 };
    this.v = Array.from({ length: 10 }, () => new THREE.Vector3());
    this.hip = new THREE.Vector3(); this.kneeP = new THREE.Vector3(); this.ankle = new THREE.Vector3();
  }

  /** f: interpolated physics state. mood: undefined | 'cheer' | 'sulk'. */
  pose(f, dt, time, mood) {
    const P = this.p, run = clamp(f.speed / 48, 0, 1.3), drift = f.drift.mode === 'drift', air = !f.grounded && f.airTime > 0.15;
    const braking = f.brake > 0.1 && f.fwd > 2 ? f.brake : 0;
    const latG = clamp((-f.yawRate * f.fwd) / 27, -1, 1);       // + = cornering right
    P.roll = damp(P.roll, drift ? f.drift.dir * 45 * DEG : latG * 24 * DEG, 9, dt);
    P.pitch = damp(P.pitch, air ? -f.pitch : braking ? -0.42 * braking : 0.12 + 0.2 * run + (f.boosting ? 0.12 : 0) + f.throttle * 0.05 - f.slope, 9, dt);
    P.spread = damp(P.spread, mood === 'cheer' ? 1 : air ? 1 : braking ? 0.95 : f.boosting ? 0.35 : drift ? 0.55 : 0, 10, dt);
    P.tuck = damp(P.tuck, f.draft.active ? 1 : f.boosting ? 0.75 : run * 0.4, 5, dt);
    P.slide = damp(P.slide, drift ? 1 : 0, 12, dt);
    P.crouch = damp(P.crouch, drift ? 0.3 : f.draft.active ? 0.14 : 0, 10, dt);
    const phase = f.stride * Math.PI, amp = clamp(f.speed / 14, 0, 1) * (1 - P.slide) * (air ? 0.25 : 1);
    const bob = Math.abs(Math.sin(phase)) * 0.14 * amp + (mood === 'cheer' ? Math.abs(Math.sin(time * 7)) * 0.45 : 0) + (f.speed < 1 ? Math.sin(time * 2.2) * 0.02 : 0);
    const hipY = 1.42 - P.crouch + bob;

    this.root.position.set(f.x, f.y, f.z); this.root.rotation.y = f.psi;
    this.lean.rotation.set(P.pitch * 0.55, 0, P.roll);
    this.body.position.set(0, hipY + 0.28, 0); this.body.rotation.set(P.pitch * 0.5 - 0.32, -Math.sin(phase) * 0.12 * amp, 0);

    // Neck: cubic Bezier from chest to head; tucks into a javelin at speed.
    const sulk = mood === 'sulk' ? 1 : 0, sway = -clamp(f.steer, -1, 1) * 0.28;
    const ax = 0, ay = hipY + 0.45, az = 0.46;
    const hx = sway, hy = ay + lerp(1.15, 0.35, P.tuck) - sulk * 0.85, hz = az + lerp(0.28, 1.15, P.tuck) + sulk * 0.4;
    for (let i = 0; i < 10; i++) {
      const t = i / 9, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
      this.v[i].set(b0 * ax + b2 * hx * 0.7 + b3 * hx,
        b0 * ay + b1 * (ay + 0.25) + b2 * (hy - 0.05 + 0.25 * (1 - P.tuck)) + b3 * hy,
        b0 * az + b1 * (az + 0.52) + b2 * (hz - 0.42) + b3 * hz);
      const r = lerp(0.17, 0.085, Math.sqrt(t));
      this.joints[i].position.copy(this.v[i]); this.joints[i].scale.setScalar(r);
      if (i) bone(this.neck[i - 1], this.v[i - 1], this.v[i], r * 1.02);
    }
    this.head.position.copy(this.v[9]); this.head.rotation.set(sulk * 0.7 - P.pitch * 0.3, sway * 1.2, -P.roll * 0.55);

    // Legs: sprinter's cycle (high knee drive, heel tucked on recovery); planted sideways in a drift.
    for (const L of this.legs) {
      const ph = phase + (L.side > 0 ? Math.PI : 0), sw = Math.sin(ph);
      let hipA = lerp(0.05, 0.28 + 0.95 * sw, amp), kneeA = lerp(0.08, 0.35 + 1.15 * Math.max(0, Math.cos(ph)) + 0.25 * Math.max(0, sw), amp);
      if (braking && !drift) { hipA = lerp(hipA, 0.75, braking * 0.8); kneeA = lerp(kneeA, 0.12, braking * 0.8); }
      if (air) { hipA = 0.5 * L.side; kneeA = 0.9; }
      hipA = lerp(hipA, 0.12 * L.side, P.slide); kneeA = lerp(kneeA, 0.3, P.slide);
      const splay = 0.17 + P.slide * 0.34;
      this.hip.set(L.side * 0.17, hipY, 0);
      this.kneeP.set(L.side * lerp(0.17, splay, 0.5), hipY - Math.cos(hipA) * 0.68, Math.sin(hipA) * 0.68);
      const s = hipA - kneeA;
      this.ankle.set(L.side * splay, Math.max(0.06, this.kneeP.y - Math.cos(s) * 0.7), this.kneeP.z + Math.sin(s) * 0.7);
      bone(L.thigh, this.hip, this.kneeP, 0.085); bone(L.shin, this.kneeP, this.ankle, 0.05);
      L.knee.position.copy(this.kneeP); L.knee.scale.setScalar(0.085);
      L.foot.position.copy(this.ankle).add(tmp.set(0, -0.02, 0.14));
      L.foot.rotation.set(-Math.PI / 2 + clamp(-s, -0.4, 0.9) * amp * 0.8, 0, 0); L.foot.scale.set(1, 1, 0.16);
    }
    P.flap += dt * (mood === 'cheer' ? 16 : 9);
    for (const w of this.wings) {
      const pump = Math.sin(phase + (w.side > 0 ? 0 : Math.PI)) * 0.85 * amp * (1 - P.spread);
      const flap = Math.sin(P.flap) * 0.18 * P.spread;
      w.g.rotation.set(pump, w.side * -1.25 * P.spread, w.side * (0.12 + 0.75 * P.spread + flap));
      w.g.scale.set(1, 1 + P.spread * 0.35, 1 + P.spread * 0.9);
    }
  }
}
