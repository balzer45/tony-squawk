// Procedural flamingo: no assets, every joint posed from physics state each frame.
import * as THREE from 'three';
import { clamp, lerp, damp, DEG } from '../core/math.js';
import { plumage } from './psychedelia.js';
import { COSMETICS } from '../core/data.js';
import { gearKit, gearLevels, flames, merged, gearMaterial } from './gear.js';
import { DANCES } from './dances.js';
import { eyewearMesh, shoeParts } from './wardrobe.js';
import { buildTail, buildFace, buildHair, dial } from './features.js';
import { cleanForm } from '../core/form.js';

const Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
const SPHERE = new THREE.SphereGeometry(1, 16, 12), LIMB = new THREE.CylinderGeometry(1, 1, 1, 8);

function bone(mesh, a, b, r) { // stretch a unit cylinder between two points
  tmp.subVectors(b, a);
  const len = tmp.length() || 1e-4;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, tmp.divideScalar(len));
  mesh.scale.set(r, len, r);
}

const pickItem = (slot, id) => (typeof id === 'number' ? COSMETICS.items[slot][id % COSMETICS.items[slot].length] : COSMETICS.items[slot].find((c) => c.id === id)) ?? COSMETICS.items[slot][0];
const aim = new THREE.Vector3();
const ax = new THREE.Vector3(), az = new THREE.Vector3(), basis = new THREE.Matrix4();
/** Put a group at joint a with its +y axis pointing at joint b and its +z axis as near to forward as that allows. */
function hang(g, a, b) { g.position.copy(a); aim.subVectors(b, a).normalize(); ax.set(aim.y, -aim.x, 0).normalize(); az.crossVectors(ax, aim); g.quaternion.setFromRotationMatrix(basis.makeBasis(ax, aim, az)); }
/** Accepts a player's saved look or a rival's { color, eyewear, shoes } and returns the actual items. */
export function resolveLook(look = {}) {
  const pal = pickItem('palette', look.palette), form = cleanForm(look.form);   // colours mixed in the creator go over the palette, which still lends its shine
  return { form, body: form.cBody ?? look.color ?? pal.body, accent: form.cAccent ?? (look.color ? '#fff3d1' : pal.accent), tip: form.cTip ?? (look.color || form.cBody ? null : pal.tip ?? null), finish: look.color ? 0 : pal.finish ?? 0, eyewear: pickItem('eyewear', look.eyewear), shoes: pickItem('shoes', look.shoes), decal: pickItem('decal', look.decal), trail: pickItem('trail', look.trail), dance: pickItem('dance', look.dance), gear: gearLevels(look.gear) };
}

export class FlamingoModel {
  /** simple: fewer parts for AI rivals. light: plainer gear meshes, for rivals and for three or four panes. */
  constructor(look = {}, { simple = false, light = simple } = {}) {
    const L = (this.look = resolveLook(look)), color = L.body, accent = L.accent, G = L.gear, kit = gearKit(G, !light, light), tip = L.tip ?? color;   // G: garage tier of each part
    const D = (this.D = dial(L.form)), hue = L.form;
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: false });
    const skin = { accent, finish: L.finish, tip: L.tip }, mode = L.decal.mode ?? 0, shade = L.tip ? new THREE.Color(L.tip) : new THREE.Color(color).multiplyScalar(0.55);
    const pink = plumage(color, mode, skin), dark = plumage(shade, 0, skin), sleeve = plumage(shade, mode, skin), thighM = plumage(color, 0, skin);
    const fade = [0, 0.33, 0.67, 1].map((k) => plumage(L.tip ? new THREE.Color(color).lerp(new THREE.Color(tip), k) : color, 0, skin)), plain = fade[3], along = (t) => fade[Math.round(t * 3)], legM = mat(hue.cLegs ?? 0xff9d76), black = mat(0x1c1a22), white = mat(accent);
    this.root = new THREE.Group(); this.lean = new THREE.Group(); this.root.add(this.lean);
    const add = (geo, m, parent = this.lean) => { const x = new THREE.Mesh(geo, m); x.castShadow = !simple; parent.add(x); return x; };

    this.body = new THREE.Group(); this.lean.add(this.body); const hull = (this.hull = new THREE.Group()); this.body.add(hull);   // the hull stretches, and takes whatever is bolted to it along
    this.girth = D('chest', 0.76, 1.3); hull.scale.set(this.girth, D('belly', 0.8, 1.3), D('length', 0.8, 1.22));
    const torso = add(SPHERE, pink, hull); torso.castShadow = true; torso.scale.set(0.42 * (1 + 0.035 * G.diet), 0.44 * (1 + 0.02 * G.diet), 0.68);   // bigger lungs
    buildTail(add, hull, L.form, D, pink, dark, white);
    const bib = add(SPHERE, white, hull); bib.scale.set(0.3, 0.27, 0.05); bib.position.set(0, 0.02, 0.655);   // race number plate

    const onBody = kit('body'); if (onBody) hull.add(onBody);
    this.rotor = kit('rotor'); if (this.rotor) { this.rotor.position.set(0, -0.1, -0.84); hull.add(this.rotor); }
    this.gyro = kit('gyro'); if (this.gyro) { this.gyro.position.set(0, -0.56, 0.16); hull.add(this.gyro); }
    this.flames = flames(G.diet); if (this.flames) hull.add(this.flames);

    this.neck = Array.from({ length: 9 }, (_, i) => add(LIMB, along(i / 8)));
    this.joints = simple ? [] : Array.from({ length: 10 }, (_, i) => add(SPHERE, along(i / 9)));
    [this.cowl, this.throat, this.nape] = ['neck', 'throat', 'nape'].map((j) => { const g = kit(j); if (g) this.lean.add(g); return g; });
    this.head = new THREE.Group(); this.lean.add(this.head);
    buildFace(add, this.head, L.form, D, { plain, white: hue.cBeak ? mat(hue.cBeak) : white, black, nib: hue.cNib ? mat(hue.cNib) : black, mat }); buildHair(add, this.head, L.form, D, hue.cTuft ? plumage(hue.cTuft, 0, skin) : dark);
    const band = add(new THREE.TorusGeometry(0.175, 0.03, 6, 20), white, this.head); band.rotation.x = Math.PI / 2 - 0.2; band.position.y = 0.09; band.scale.set(D('skullW', 0.82, 1.25), D('skullL', 0.85, 1.25), 1); band.visible = !['afro', 'bun', 'fringe', 'mullet', 'quiff'].includes(hue.tuft);

    const specs = eyewearMesh(L.eyewear); if (specs) this.head.add(specs);
    const crest = kit('head'); if (crest) this.head.add(crest);
    const shoe = L.shoes.color ? { upper: mat(L.shoes.color), sole: mat(L.shoes.sole) } : null; this.heel = L.shoes.lift ?? (L.shoes.tall ? 0.16 : shoe ? 0.05 : 0); this.lift = this.heel + [0, 0.02, 0.06, 0.06, 0.05, 0.1][G.feet];
    this.muscle = 1 + 0.13 * G.legs; this.long = D('leg', 0.72, 1.24); this.thick = D('legW', 0.7, 1.45); this.ham = this.thick * D('thigh', 0.8, 1.5); this.knob = D('knee', 0.75, 1.65); this.wide = D('stance', 0.55, 1.5); this.paw = D('foot', 0.72, 1.5); const metal = G.legs >= 3 ? mat(G.legs === 5 ? 0xffc61a : 0x3a3648) : legM, webbing = 1 + 0.05 * G.feet;
    this.legs = [-1, 1].map((side) => ({
      side, thigh: add(LIMB, thighM), shin: add(LIMB, metal), knee: add(SPHERE, legM),
      foot: shoe ? null : add(new THREE.ConeGeometry(0.24 * webbing, 0.5 * webbing, 3), legM), shoe: null, calf: G.legs ? add(SPHERE, metal) : null,
      thighGear: kit('thigh'), shinGear: kit('shin'), kneeGear: kit('knee'), footGear: kit('foot'),
    }));
    for (const leg of this.legs) for (const g of [leg.thighGear, leg.shinGear, leg.kneeGear, leg.footGear]) if (g) this.lean.add(g);
    const extra = shoe && shoeParts(L.shoes), extraGeo = extra?.length ? merged(extra) : null, extraMat = extraGeo && gearMaterial();
    if (shoe) for (const leg of this.legs) {
      const g = (leg.shoe = new THREE.Group()); this.lean.add(g); g.scale.set(this.paw ** 0.8, 1, this.paw ** 0.8); const h = this.heel + 0.05;
      const sole = add(SPHERE, shoe.sole, g); sole.visible = !L.shoes.bare; sole.scale.set(0.17, h, 0.32); sole.position.set(0, h * 0.6 - 0.05, 0.1);
      const up = add(SPHERE, shoe.upper, g); up.scale.set(0.15, 0.14, 0.28); up.position.set(0, h + 0.05, 0.08);
      const tall = L.shoes.cuff ?? (L.shoes.id === 'hightops' ? 0.3 : 0.14), cuff = add(LIMB, shoe.upper, g); cuff.scale.set(0.11, tall, 0.11); cuff.position.set(0, h + 0.1 + tall / 2, -0.04);
      if (extraGeo) add(extraGeo, extraMat, g).position.y = h;
    }
    this.wings = [-1, 1].map((side) => {
      const g = new THREE.Group(); this.body.add(g); g.position.set(side * 0.36 * this.girth, 0.2, 0.14); const arm = new THREE.Group(); arm.scale.setScalar(D('wings', 0.7, 1.35)); g.add(arm);
      const upper = add(SPHERE, sleeve, arm); upper.scale.set(0.09, 0.24, 0.4); upper.position.set(0, -0.1, -0.25);
      const feathers = add(SPHERE, black, arm); feathers.scale.set(0.055, 0.15, 0.3); feathers.position.set(0, -0.16, -0.62);
      const gear = kit('wing'); if (gear) { gear.scale.x = side; arm.add(gear); }
      return { side, g };
    });
    this.p = { spread: 0, tuck: 0, roll: 0, pitch: 0, slide: 0, crouch: 0, flap: 0 };
    this.v = Array.from({ length: 10 }, () => new THREE.Vector3());
    this.hip = new THREE.Vector3(); this.kneeP = new THREE.Vector3(); this.ankle = new THREE.Vector3();
  }

  /** f: interpolated physics state. mood: undefined | 'cheer' | 'sulk'. */
  pose(f, dt, time, mood) {
    const J = mood === 'cheer' ? (DANCES[this.look.dance.id] ?? DANCES.hop)(time * 7, time) : null;   // dance step, if any
    const P = this.p, run = clamp(f.speed / 48, 0, 1.3), drift = f.drift.mode === 'drift', air = !f.grounded && f.airTime > 0.15;
    const braking = f.brake > 0.1 && f.fwd > 2 ? f.brake : 0;
    const latG = clamp((-f.yawRate * f.fwd) / 27, -1, 1);       // + = cornering right
    P.roll = damp(P.roll, drift ? f.drift.dir * 45 * DEG : latG * 24 * DEG, 9, dt);
    P.pitch = damp(P.pitch, air ? -f.pitch : braking ? -0.42 * braking : 0.12 + 0.2 * run + (f.boosting ? 0.12 : 0) + f.throttle * 0.05 - f.slope, 9, dt);
    P.spread = damp(P.spread, mood === 'cheer' ? 1 : air ? 1 : braking ? 0.95 : f.boosting ? 0.35 : drift ? 0.55 : 0, 10, dt);
    P.tuck = damp(P.tuck, f.draft.active ? 1 : f.boosting ? 0.75 : run * 0.4, 5, dt);
    P.slide = damp(P.slide, drift ? 1 : 0, 12, dt);
    P.crouch = damp(P.crouch, drift ? 0.3 : f.draft.active ? 0.14 : f.low ?? 0, 10, dt);
    const phase = f.stride * Math.PI, amp = clamp(f.speed / 14, 0, 1) * (1 - P.slide) * (air ? 0.25 : 1);
    const bob = Math.abs(Math.sin(phase)) * 0.14 * amp + Math.min(0, J?.up ?? 0) + (f.speed < 1 ? Math.sin(time * 2.2) * 0.02 : 0);
    const K = this.long, hipY = 0.04 + 1.38 * K - P.crouch * K + bob + this.lift, D = this.D;

    this.root.position.set(f.x, f.y, f.z); this.root.rotation.y = f.psi + (J?.yaw ?? 0);
    this.lean.rotation.set(P.pitch * 0.55 + (J?.flip ?? 0), 0, P.roll + (J?.roll ?? 0) + (J?.wheel ?? 0)); this.lean.position.set(J?.dx ?? 0, Math.max(0, J?.up ?? 0), J?.dz ?? 0);   // jumps lift the whole bird, dips only bend the knees
    if (J?.flip || J?.wheel) this.lean.position.add(tmp.set(0, 1.9, 0)).sub(tmp.applyEuler(this.lean.rotation));   // turn about the middle, not the feet
    this.body.position.set(0, hipY + 0.28, 0); this.body.rotation.set(P.pitch * 0.5 - 0.32 + (J?.pitch ?? 0), -Math.sin(phase) * 0.12 * amp + (J?.twist ?? 0), 0); this.body.rotation.x -= D('posture', -0.22, 0.26, 0);

    // Neck: cubic Bezier from chest to head; tucks into a javelin at speed.
    const sulk = mood === 'sulk' ? 1 : 0, sway = -clamp(f.steer, -1, 1) * 0.28;
    const ax = 0, ay = hipY + 0.45, az = 0.46;
    const hx = sway, stretch = D('neck', 0.58, 1.4), bend = D('neckBend', 0.25, 1.7), hy = ay + lerp(1.15 * stretch, 0.35, P.tuck) - sulk * 0.85 * Math.min(1, stretch), hz = az + lerp(0.28, 1.15, P.tuck) + sulk * 0.4;
    for (let i = 0; i < 10; i++) {
      const t = i / 9, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
      this.v[i].set(b0 * ax + b2 * hx * 0.7 + b3 * hx,
        b0 * ay + b1 * (ay + 0.25) + b2 * (hy - 0.05 + 0.25 * (1 - P.tuck)) + b3 * hy,
        b0 * az + b1 * (az + 0.52 * bend) + b2 * (hz - 0.42 * bend) + b3 * hz);
      if (J?.neck) { const [x, y, z] = J.neck(t); this.v[i].x += x; this.v[i].y += y; this.v[i].z += z; }
      const r = lerp(0.17 * D('neckBase', 0.8, 1.5), 0.085, Math.sqrt(t)) * D('neckW', 0.68, 1.6);
      if (this.joints[i]) { this.joints[i].position.copy(this.v[i]); this.joints[i].scale.setScalar(r); }
      if (i) bone(this.neck[i - 1], this.v[i - 1], this.v[i], r * 1.02);
    }
    this.head.position.copy(this.v[9]); this.head.rotation.set(sulk * 0.7 - P.pitch * 0.3 + (J?.head?.[0] ?? 0), sway * 1.2 + (J?.head?.[1] ?? 0), -P.roll * 0.55 + (J?.head?.[2] ?? 0));
    if (this.cowl) hang(this.cowl, this.v[1], this.v[3]); if (this.throat) hang(this.throat, this.v[5], this.v[7]); if (this.nape) hang(this.nape, this.v[4], this.v[6]); { const w = D('neckW', 0.68, 1.6); for (const g of [this.cowl, this.throat, this.nape]) g?.scale.set(w, 1, w); }
    if (this.rotor) this.rotor.rotation.z = time * (2 + 3 * Math.min(run, 1)); if (this.gyro) this.gyro.rotation.y = time * 1.6;

    // Legs: sprinter's cycle (high knee drive, heel tucked on recovery); planted sideways in a drift.
    for (const L of this.legs) {
      const ph = phase + (L.side > 0 ? Math.PI : 0), sw = Math.sin(ph);
      let hipA = lerp(0.05, 0.28 + 0.95 * sw, amp), kneeA = lerp(0.08, 0.35 + 1.15 * Math.max(0, Math.cos(ph)) + 0.25 * Math.max(0, sw), amp);
      if (braking && !drift) { hipA = lerp(hipA, 0.75, braking * 0.8); kneeA = lerp(kneeA, 0.12, braking * 0.8); }
      if (air) { hipA = 0.5 * L.side; kneeA = 0.9; }
      hipA = lerp(hipA, 0.12 * L.side, P.slide); kneeA = lerp(kneeA, 0.3, P.slide);
      if (J?.hip) hipA = J.hip(L.side); if (J?.knee) kneeA = J.knee(L.side);
      const splay = 0.17 * this.wide + P.slide * 0.34, hipX = 0.17 * lerp(1, this.wide, 0.5);
      this.hip.set(L.side * hipX, hipY, 0);
      this.kneeP.set(L.side * lerp(hipX, splay, 0.5), hipY - Math.cos(hipA) * 0.68 * K, Math.sin(hipA) * 0.68 * K);
      const s = hipA - kneeA;
      this.ankle.set(L.side * splay, Math.max(0.06 + this.lift, this.kneeP.y - Math.cos(s) * 0.7 * K), this.kneeP.z + Math.sin(s) * 0.7 * K);
      bone(L.thigh, this.hip, this.kneeP, 0.085 * this.muscle * this.muscle * this.ham); bone(L.shin, this.kneeP, this.ankle, 0.05 * this.muscle * this.thick);
      if (L.calf) { L.calf.position.lerpVectors(this.kneeP, this.ankle, 0.28); L.calf.position.z -= 0.03; L.calf.scale.set(0.062 * this.muscle * this.thick, 0.15 * K, 0.075 * this.muscle * this.thick); }
      if (L.thighGear) { hang(L.thighGear, this.hip, this.kneeP); const w = this.muscle * this.muscle * this.ham; L.thighGear.scale.set(w, K, w); }
      if (L.shinGear) { hang(L.shinGear, this.kneeP, this.ankle); L.shinGear.scale.set(this.thick, K, this.thick); }
      if (L.kneeGear) { hang(L.kneeGear, this.kneeP, this.ankle); const j = this.look.gear.knees === 5 ? Math.sin(time * 9 + L.side) * 0.05 * (0.4 + amp) : 0; L.kneeGear.scale.set(1 + j, 1 - j, 1 + j); }
      if (L.footGear) { L.footGear.position.copy(this.ankle).y -= 0.02; L.footGear.rotation.x = clamp(-s, -0.4, 0.9) * amp * 0.8; }
      L.knee.position.copy(this.kneeP); L.knee.scale.setScalar(0.085 * this.knob * Math.sqrt(this.thick));
      if (L.shoe) { L.shoe.position.copy(this.ankle).y -= this.heel + 0.02; L.shoe.rotation.x = clamp(-s, -0.4, 0.9) * amp * 0.8; continue; }
      L.foot.position.copy(this.ankle).add(tmp.set(0, -0.02, 0.14));
      L.foot.rotation.set(-Math.PI / 2 + clamp(-s, -0.4, 0.9) * amp * 0.8, 0, 0); L.foot.scale.set(this.paw, this.paw, 0.16);
    }
    if (this.flames) { this.flames.visible = f.boosting; this.flames.scale.set(1, 1, 0.9 + 0.12 * Math.sin(time * 9)); }
    P.flap += dt * (mood === 'cheer' ? 16 : 9);
    for (const w of this.wings) {
      const pump = Math.sin(phase + (w.side > 0 ? 0 : Math.PI)) * 0.85 * amp * (1 - P.spread);
      const flap = Math.sin(P.flap) * 0.18 * P.spread;
      w.g.rotation.set(pump, w.side * -1.25 * P.spread, w.side * (0.12 + 0.75 * P.spread + flap));
      if (J?.wing) w.g.rotation.set(...J.wing(w.side));
      w.g.scale.set(1, 1 + P.spread * 0.35, 1 + P.spread * 0.9);
    }
  }
}
