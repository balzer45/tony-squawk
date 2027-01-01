// Procedural flamingo: no assets, every joint posed from physics state each frame.
import * as THREE from 'three';
import { clamp, lerp, damp, DEG } from '../core/math.js';
import { plumage } from './psychedelia.js';
import { COSMETICS, wareOf } from '../core/data.js';
import { merged, gearMaterial } from './gear.js';
import { buff } from '../core/parts.js';
import { DANCES, Glide } from './dances.js';
import { eyewearMesh, shoeParts } from './wardrobe.js';
import { buildCoat, buildTail, buildFace, buildHair, buildWing, dial } from './features.js';
import { Steps } from './steps.js';
import { cleanForm, tamed } from '../core/form.js';
import { yule } from '../core/season.js';
import { santaHat, festiveHat } from './santa.js';

const Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
const SPHERE = new THREE.SphereGeometry(1, 16, 12), LIMB = new THREE.CylinderGeometry(1, 1, 1, 8);
/** Colours for the athletic strip, picked clear of the bird's own so it always shows. */
const TRIM = ['#ffffff', '#ffd21f', '#19b8ff', '#ff3f6e', '#7ff5c0', '#b06bff', '#ff8416'];
const colorGap = (c, a) => Math.hypot(c.r - a.r, c.g - a.g, c.b - a.b);

function bone(mesh, a, b, r) { // stretch a unit cylinder between two points
  tmp.subVectors(b, a);
  const len = tmp.length() || 1e-4;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(Y, tmp.divideScalar(len));
  mesh.scale.set(r, len, r);
}

/** Muscle and lungs keep growing to the tenth tier, in smaller steps after the fifth. */
const pickItem = (slot, id) => (typeof id === 'number' ? COSMETICS.items[slot][id % COSMETICS.items[slot].length] : wareOf(slot, id)) ?? COSMETICS.items[slot][0];
const aim = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), fore = new THREE.Vector3();
const ax = new THREE.Vector3(), az = new THREE.Vector3(), basis = new THREE.Matrix4();
/** Put a group at joint a with its +y axis pointing at joint b and its +z axis as near to forward as that allows. */
function hang(g, a, b) { g.position.copy(a); aim.subVectors(b, a).normalize(); ax.set(aim.y, -aim.x, 0).normalize(); az.crossVectors(ax, aim); g.quaternion.setFromRotationMatrix(basis.makeBasis(ax, aim, az)); }
/** Accepts a player's saved look or a rival's { color, eyewear, shoes } and returns the actual items. */
export function resolveLook(look = {}) {
  const pal = pickItem('palette', look.palette), form = cleanForm(look.form);   // colours mixed in the creator go over the palette, which still lends its shine
  return { form, body: form.cBody ?? look.color ?? pal.body, accent: form.cAccent ?? (look.color ? '#fff3d1' : pal.accent), tip: form.cTip ?? (look.color || form.cBody ? null : pal.tip ?? null), finish: look.color ? 0 : pal.finish ?? 0, eyewear: pickItem('eyewear', look.eyewear), shoes: pickItem('shoes', look.shoes), decal: pickItem('decal', look.decal), trail: pickItem('trail', look.trail), dance: pickItem('dance', look.dance), hat: look.hat && look.hat !== 'none' ? look.hat : null, buff: buff(look.gear) };
}

/** The muscles of a torso, for the right side: where they lie on the ball, how wide and how long they are, and how far they rise. Chest, shoulder, back, behind, and three of the six on the belly. */
const MUSCLES = [[0.52, 0.3, 0.72, 0.4, 0.36, 0.1], [0.5, 0.75, 0.16, 0.36, 0.48, 0.085], [0.62, 0.52, -0.42, 0.34, 0.42, 0.075], [0.5, -0.12, -0.8, 0.42, 0.42, 0.09], [0.19, -1, 0.62, 0.17, 0.16, 0.035], [0.19, -1, 0.22, 0.17, 0.16, 0.035], [0.19, -1, -0.18, 0.17, 0.16, 0.035]];
const bodies = new Map();
/** A ball with those muscles on it, in twenty steps of training; every bird of a step shares it. */
function trained(b) {
  const step = Math.max(1, Math.round(b * 20)); if (bodies.has(step)) return bodies.get(step);
  const g = new THREE.SphereGeometry(1, 64, 44), P = g.attributes.position, v = new THREE.Vector3(), k = 0.3 + 0.7 * (step / 20), M = MUSCLES.map(([x, y, z, w, h, up]) => { const c = new THREE.Vector3(x, y, z).normalize(), side = new THREE.Vector3(0, 0, 1).cross(c).normalize(); return [c, side, c.clone().cross(side), w, h, up * k]; });
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const sx = v.x < 0 ? -1 : 1; let up = 0; v.x *= sx; for (const [c, a, l, w, h, r] of M) { if (v.dot(c) < 0.5) continue; const q = (v.dot(a) / w) ** 2 + (v.dot(l) / h) ** 2; if (q < 1) up = Math.max(up, r * 1.5 * (1 - q) ** 0.45); } v.x *= sx; v.multiplyScalar(1 + up); P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const N = g.attributes.normal; for (let r = 0; r <= 44; r++) { const i = r * 65, j = i + 64; v.fromBufferAttribute(N, i).add(tmp.fromBufferAttribute(N, j)).normalize(); N.setXYZ(i, v.x, v.y, v.z); N.setXYZ(j, v.x, v.y, v.z); }   // no seam
  g.userData.shared = true; bodies.set(step, g); return g;
}

export class FlamingoModel {
  /** npc: nobody plays this one, so it wears a santa hat at Christmas. simple: fewer parts for AI rivals. light: plainer gear meshes, for rivals and for three or four panes. tame: see tamed() in form.js. */
  constructor(look = {}, { simple = false, light = simple, tame = null, npc = false } = {}) {
    const L = (this.look = resolveLook(look)); L.form = tamed(L.form, tame); const color = L.body, accent = L.accent, B = L.buff, ripped = B > 0.02 && !simple, tip = L.tip ?? color;   // B: how trained the body is, from 0 to 1
    const D = (this.D = dial(L.form)), hue = L.form;
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, flatShading: false });
    const skin = { accent, finish: L.finish, tip: L.tip }, mode = L.decal.mode ?? 0, shade = L.tip ? new THREE.Color(L.tip) : new THREE.Color(color).multiplyScalar(0.55);
    const pink = plumage(color, mode, skin), dark = plumage(shade, 0, skin), sleeve = plumage(shade, mode, skin), thighM = plumage(color, 0, skin);
    const fade = [0, 0.33, 0.67, 1].map((k) => plumage(L.tip ? new THREE.Color(color).lerp(new THREE.Color(tip), k) : color, 0, skin)), plain = fade[3], along = (t) => fade[Math.round(t * 3)], legM = mat(hue.cLegs ?? 0xff9d76), black = mat(0x1c1a22), white = mat(accent);
    this.root = new THREE.Group(); this.lean = new THREE.Group(); this.root.add(this.lean);
    const add = (geo, m, parent = this.lean) => { const x = new THREE.Mesh(geo, m); x.castShadow = !simple; parent.add(x); return x; }; add.mat = mat;

    this.body = new THREE.Group(); this.lean.add(this.body); const hull = (this.hull = new THREE.Group()); this.body.add(hull);   // the hull stretches, and takes whatever is bolted to it along
    this.girth = D('chest', 0.76, 1.3); const tall = D('belly', 0.8, 1.3), far = D('length', 0.8, 1.22); hull.scale.set(this.girth, tall, far); this.hullBase = { x: this.girth, y: tall, z: far }; this.gut = 0.46 * tall; this.front = 0.46 * Math.max(1, far / 1.22); this.back = Math.max(0, this.gut - 0.6) * 0.75;   // a very round bird carries its belly, and the root of its neck, higher
    const torso = add(SPHERE, pink, hull); torso.castShadow = true; torso.scale.set(0.42 * (1 + 0.05 * B), 0.44 * (1 + 0.03 * B), 0.68);
    const own = (c, m = 0) => plumage(c, m, { ...skin, tip: null }), tailM = hue.cTail ? [own(hue.cTail), own(new THREE.Color(hue.cTail).multiplyScalar(0.6))] : [pink, dark];
    buildTail(add, hull, L.form, D, ...tailM, white); if (hue.hips > 0) { const r = add(SPHERE, pink, hull); r.scale.set(0.42 + 0.1 * hue.hips, 0.3 + 0.06 * hue.hips, 0.42); r.position.set(0, -0.17, -0.14); } if (hue.hump) { const r = add(SPHERE, pink, hull); r.scale.set(0.3 + 0.04 * hue.hump, 0.24 + 0.1 * hue.hump, 0.5); r.position.set(0, 0.2 + 0.09 * hue.hump, -0.02); }
    const bib = add(SPHERE, white, hull), bibK = D('bib', 0.5, 1.35); bib.scale.set(0.3 * bibK, 0.27 * bibK, 0.05 + 0.03 * Math.max(0, bibK - 1)); bib.position.set(0, 0.02, 0.655);   // race number plate

    if (hue.coat && !simple) buildCoat(add, hull, hue.coat, mat(hue.cCoat ?? accent));
    if (ripped) torso.geometry = trained(B);   // the muscles are part of the body, so whatever is painted on it runs over them

    const neckM = hue.cNeck ? own(hue.cNeck) : null, ringM = hue.neckKind ? own(hue.cNeckP ?? accent) : null, rainbow = hue.neckKind === 'fade' && !simple ? ['#ff3f97', '#ff8416', '#ffd21f', '#4fe07f', '#19b8ff', '#9a45ff'].map((c) => own(c)) : null, inRing = { ring: (i) => i === 5, rings: (i) => i === 3 || i === 5 || i === 7, stripes: (i) => i % 2 === 1, dipped: (i) => i > 5, collar: (i) => i < 2, fade: () => simple }[hue.neckKind] ?? (() => false),
      scruff = (t) => { const i = Math.min(8, Math.floor(t * 8.99)); return rainbow ? rainbow[Math.floor(i * 0.66)] : inRing(i) ? ringM : neckM ?? along(t); };
    this.neck = Array.from({ length: 9 }, (_, i) => add(LIMB, scruff(i / 8)));
    this.joints = simple ? [] : Array.from({ length: 10 }, (_, i) => add(SPHERE, scruff(i / 9)));
    this.crop = hue.crop && !simple ? add(SPHERE, scruff(0.5)) : null; this.ruff = null;
    if (hue.ruff) { const g = new THREE.TorusGeometry(0.17, 0.1, 8, 40).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.2 * hue.ruff * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 9); p.setXYZ(i, p.getX(i) * k, p.getY(i) * (0.7 + 0.5 * hue.ruff), p.getZ(i) * k); } g.computeVertexNormals(); this.ruff = new THREE.Group(); this.lean.add(this.ruff); add(g, hue.cTuft ? own(hue.cTuft) : white, this.ruff).position.y = 0.03; }
    this.head = new THREE.Group(); this.lean.add(this.head);
    buildFace(add, this.head, L.form, D, { simple, plain: hue.cHead ? own(hue.cHead) : plain, white: hue.cBeak ? mat(hue.cBeak) : white, black, nib: hue.cNib ? mat(hue.cNib) : black, mat }); buildHair(add, this.head, L.form, D, hue.cTuft ? plumage(hue.cTuft, 0, skin) : dark);
    const band = add(new THREE.TorusGeometry(0.175, 0.03, 6, 20), white, this.head); band.rotation.x = Math.PI / 2 - 0.2; band.position.y = 0.09; band.scale.set(D('skullW', 0.82, 1.25), D('skullL', 0.85, 1.25), 1); band.visible = !['afro', 'bun', 'fringe', 'mullet', 'quiff', 'pigtails', 'buns', 'beehive', 'bowl', 'flattop', 'locs', 'wave'].includes(hue.tuft);

    const W = D('skullW', 0.78, 1.32), H = D('skullH', 0.8, 1.4), Z = D('skullL', 0.8, 1.35), more = (v, end) => Math.max(1, v / end), big = more(D('eye', 0.6, 1.75), 1.75) ** 1.4;   // hats and glasses grow along with a head that outgrows them
    const specs = eyewearMesh(L.eyewear); if (specs) { specs.scale.multiply(tmp.set(more(W, 1.32) * big, big, more(Z, 1.35) * lerp(1, big, 0.4))); if (Math.abs(hue.eyeUp ?? 0) > 1) specs.position.y += D('eyeUp', -0.06, 0.07, 0); this.head.add(specs); }
    if (L.hat) this.head.add((this.hat = festiveHat(L.hat, hue.tuft, W, H, Z))); else if (npc && yule()) this.head.add((this.santa = santaHat(hue.tuft, W, H, Z)));
    const shoe = L.shoes.color ? { upper: mat(L.shoes.color), sole: mat(L.shoes.sole) } : null; this.heel = L.shoes.lift ?? (L.shoes.tall ? 0.16 : shoe ? 0.05 : 0); this.lift = this.heel;
    this.buff = B; this.muscle = 1 + 0.17 * B; this.long = D('leg', 0.72, 1.24); this.thick = D('legW', 0.7, 1.45); this.ham = this.thick * D('thigh', 0.8, 1.5); this.knob = D('knee', 0.75, 1.65); this.wide = D('stance', 0.55, 1.5); this.paw = D('foot', 0.72, 1.5); const kneeM = hue.cKnee ? mat(hue.cKnee) : legM, footM = hue.cFoot ? mat(hue.cFoot) : legM; this.calfW = D('shinW', 0.65, 1.6); this.webW = D('web', 0.65, 1.5); this.toeL = D('toes', 0.7, 1.45); this.toeOut = D('toeOut', -0.45, 0.6, 0);
    const legP = hue.legKind ? mat(hue.cLegP ?? accent) : null, paintLeg = (part, side) => ({ stockings: part === 'shin', shorts: part === 'thigh', odd: side > 0, harlequin: (part === 'thigh') === side > 0 })[hue.legKind] ? legP : null;
    this.legs = [-1, 1].map((side) => ({
      side, thigh: add(LIMB, paintLeg('thigh', side) ?? thighM), shin: add(LIMB, paintLeg('shin', side) ?? legM), bands: hue.legKind === 'bands' && !simple ? [0.3, 0.5, 0.7].map(() => add(LIMB, legP)) : null, knee: add(SPHERE, kneeM), bump: hue.ankle && !simple ? add(SPHERE, kneeM) : null, spur: hue.spur && !simple ? add(new THREE.ConeGeometry(0.03, 0.1 + 0.2 * hue.spur, 7).translate(0, 0.05 + 0.1 * hue.spur, 0), hue.cNib ? mat(hue.cNib) : black) : null,
      foot: shoe ? null : add(new THREE.ConeGeometry(0.24, 0.5, 3), footM), shoe: null, calf: B > 0.02 ? add(SPHERE, paintLeg('shin', side) ?? legM) : null, quad: ripped ? add(SPHERE, paintLeg('thigh', side) ?? thighM) : null, ham: ripped ? add(SPHERE, paintLeg('thigh', side) ?? thighM) : null,
    }));
    const extra = shoe && shoeParts(L.shoes), extraGeo = extra?.length ? merged(extra) : null, extraMat = extraGeo && gearMaterial();
    if (shoe) for (const leg of this.legs) {
      const g = (leg.shoe = new THREE.Group()); this.lean.add(g); g.scale.set(this.paw ** 0.8, 1, this.paw ** 0.8); const h = this.heel + 0.05;
      const sole = add(SPHERE, shoe.sole, g); sole.visible = !L.shoes.bare; sole.scale.set(0.17, h, 0.32); sole.position.set(0, h * 0.6 - 0.05, 0.1);
      const up = add(SPHERE, shoe.upper, g); up.scale.set(0.15, 0.14, 0.28); up.position.set(0, h + 0.05, 0.08);
      const tall = L.shoes.cuff ?? (L.shoes.id === 'hightops' ? 0.3 : 0.14), cuff = add(LIMB, shoe.upper, g); cuff.scale.set(0.11, tall, 0.11); cuff.position.set(0, h + 0.1 + tall / 2, -0.04);
      if (extraGeo) add(extraGeo, extraMat, g).position.y = h;
    }
    const wingM = hue.cWing ? own(hue.cWing, mode) : sleeve, tipM = hue.cWingTip ? mat(hue.cWingTip) : black;
    this.wings = [-1, 1].map((side) => {
      const g = new THREE.Group(); this.body.add(g); g.position.set(side * 0.36 * this.girth, 0.2 + D('wingY', -0.16, 0.13, 0), 0.14); const arm = new THREE.Group(), size = D('wings', 0.7, 1.35), wide = D('wingW', 0.6, 2); arm.scale.set(size * wide, size, size); arm.rotation.z = side * D('wingRest', -0.1, 0.35, 0); g.add(arm);
      const upper = add(SPHERE, wingM, arm); upper.scale.set(0.09, 0.24, 0.4); upper.position.set(0, -0.1, -0.25);
      const feathers = add(SPHERE, tipM, arm); feathers.scale.set(0.055, 0.15, 0.3); feathers.position.set(0, -0.16, -0.62);
      if (hue.wingKind && !simple) buildWing(add, arm, hue.wingKind, mat(hue.cWingP ?? accent), tipM, wingM);
      if (ripped) { const m = add(SPHERE, wingM, arm); m.scale.set(0.075 + 0.035 * B, 0.16, 0.2); m.position.set(side * 0.012, -0.03, -0.12); }   // shoulder
      return { side, g, arm, size, wide, baseX: side * 0.36 * this.girth, tipZ: 0.88 * size };
    });
    this.build = { leg: 1, neck: 1, frame: 1, wing: 1, lift: 1 };   // a sport's own size, from sportBuild.js
    this.trim = null;   // the sport's athletic strip, made the first time a build arrives
    this.p = { spread: 0, tuck: 0, roll: 0, pitch: 0, slide: 0, crouch: 0, flap: 0 };
    this.v = Array.from({ length: 10 }, () => new THREE.Vector3());
    this.hip = new THREE.Vector3(); this.kneeP = new THREE.Vector3(); this.ankle = new THREE.Vector3(); this.end = new THREE.Vector3(); this.from = new THREE.Vector3();
  }

  /** f: interpolated physics state. mood: undefined | 'cheer' | 'sulk'. step: a pose worked out elsewhere, in the shape of a dance step; its legs, arms and reach say how much of it to take. */
  pose(f, dt, time, mood, step = null) {
    const J = step && mood !== 'cheer' ? step : (this.glide ??= new Glide()).to(mood === 'cheer' ? (DANCES[this.look.dance.id] ?? DANCES.hop)(time * 7, time) : null, dt);   // dance step, if any
    const P = this.p, run = clamp(f.speed / 48, 0, 1.3), drift = f.drift.mode === 'drift', air = !f.grounded && f.airTime > 0.15;
    const braking = f.brake > 0.1 && f.fwd > 2 ? f.brake : 0;
    const latG = clamp((-f.yawRate * f.fwd) / 27, -1, 1);       // + = cornering right
    P.roll = damp(P.roll, drift ? f.drift.dir * 45 * DEG : f.heave ? -f.heave.side * 21 * DEG : latG * 24 * DEG, f.heave ? 16 : 9, dt);
    P.pitch = damp(P.pitch, air ? -f.pitch : braking ? -0.42 * braking : 0.12 + 0.2 * run + (f.boosting ? 0.12 : 0) + f.throttle * 0.05 - f.slope + (f.heave ? f.heave.fwd * (f.heave.fwd > 0 ? 0.4 : 0.5) : 0), f.heave ? 14 : 9, dt);
    P.spread = damp(P.spread, mood === 'cheer' ? 1 : air ? 1 : braking ? 0.95 : f.boosting ? 0.35 : drift ? 0.55 : 0, 10, dt);
    P.tuck = damp(P.tuck, f.draft.active ? 1 : f.boosting ? 0.75 : run * 0.4, 5, dt);
    P.slide = damp(P.slide, drift ? 1 : 0, 12, dt);
    P.crouch = damp(P.crouch, drift ? 0.3 : f.draft.active ? 0.14 : (f.low ?? 0) + (f.heave ? 0.16 * Math.min(1, Math.hypot(f.heave.fwd, f.heave.side)) : 0), 10, dt);
    const phase = f.stride * Math.PI, amp = clamp(f.speed / 14, 0, 1) * (1 - P.slide) * (air ? 0.25 : 1);
    const bob = Math.abs(Math.sin(phase)) * 0.14 * amp + Math.min(0, J?.up ?? 0) + (f.speed < 1 ? Math.sin(time * 2.2) * 0.02 : 0);
    const K = this.long * this.build.leg, hipY = 0.04 + 1.38 * K - P.crouch * K + bob + this.lift, D = this.D;

    this.root.position.set(f.x, f.y, f.z); this.root.rotation.y = f.psi + (J?.yaw ?? 0);
    this.lean.rotation.set(P.pitch * 0.55 + (J?.flip ?? 0), 0, P.roll + (J?.roll ?? 0) + (J?.wheel ?? 0)); this.lean.position.set(J?.dx ?? 0, Math.max(0, J?.up ?? 0), J?.dz ?? 0);   // jumps lift the whole bird, dips only bend the knees
    if (J?.flip || J?.wheel) this.lean.position.add(tmp.set(0, 1.9, 0)).sub(tmp.applyEuler(this.lean.rotation));   // turn about the middle, not the feet
    const up = Math.max(0, this.gut + 0.1 - (1.38 * K + this.lift + 0.32)), top = hipY + up; this.body.position.set(0, top + 0.28, 0); this.body.rotation.set(P.pitch * 0.5 - 0.32 + (J?.pitch ?? 0), -Math.sin(phase) * 0.12 * amp + (J?.twist ?? 0), 0); this.body.rotation.x -= D('posture', -0.22, 0.26, 0);

    // Neck: cubic Bezier from chest to head; tucks into a javelin at speed.
    const sulk = mood === 'sulk' ? 1 : 0, sway = -clamp(f.steer, -1, 1) * 0.28;
    const ax = 0, ay = top + 0.45 + this.back, az = this.front;
    const hx = sway, stretch = D('neck', 0.58, 1.4) * this.build.neck, bend = D('neckBend', 0.25, 1.7), hy = ay + lerp(1.15 * stretch, 0.35, P.tuck) - sulk * 0.85 * Math.min(1, stretch), hz = az + lerp(0.28, 1.15, P.tuck) + sulk * 0.4 + D('neckLean', -0.26, 0.34, 0) * (1 - P.tuck);
    for (let i = 0; i < 10; i++) {
      const t = i / 9, u = 1 - t, b0 = u * u * u, b1 = 3 * u * u * t, b2 = 3 * u * t * t, b3 = t * t * t;
      this.v[i].set(b0 * ax + b2 * hx * 0.7 + b3 * hx,
        b0 * ay + b1 * (ay + 0.25) + b2 * (hy - 0.05 + 0.25 * (1 - P.tuck)) + b3 * hy,
        b0 * az + b1 * (az + 0.52 * bend) + b2 * (hz - 0.42 * bend) + b3 * hz);
      if (J?.neck) { const [x, y, z] = J.neck(t); this.v[i].x += x; this.v[i].y += y; this.v[i].z += z; }
      const r = Math.min(0.5, lerp(0.17 * (1 + 0.16 * this.buff) * D('neckBase', 0.8, 1.5), 0.085, Math.sqrt(t)) * D('neckW', 0.68, 1.6) * lerp(1, D('neckTop', 0.72, 1.45), t));
      if (this.joints[i]) { this.joints[i].position.copy(this.v[i]); this.joints[i].scale.setScalar(r); }
      if (i) bone(this.neck[i - 1], this.v[i - 1], this.v[i], r * 1.02);
    }
    this.head.position.copy(this.v[9]); this.head.rotation.set(sulk * 0.7 - P.pitch * 0.3 - D('nod', -0.32, 0.32, 0) + (J?.head?.[0] ?? 0), sway * 1.2 + (J?.head?.[1] ?? 0), -P.roll * 0.55 + (J?.head?.[2] ?? 0));
    { const w = D('neckW', 0.68, 1.6); if (this.ruff) { hang(this.ruff, this.v[2], this.v[4]); const k = w * D('neckBase', 0.8, 1.5) * (0.6 + 0.3 * this.look.form.ruff); this.ruff.scale.set(k, k, k); } if (this.crop) { const c = this.look.form.crop; this.crop.position.copy(this.v[5]).add(tmp.set(0, 0, 0.04 + 0.05 * c)); this.crop.scale.setScalar((0.07 + 0.06 * c) * w); } }

    // Legs: sprinter's cycle (high knee drive, heel tucked on recovery); planted sideways in a drift.
    const pins = f.pin ? (this.steps ??= new Steps()) : null; pins?.begin(this.lean); if (!pins && this.steps) this.steps = null;
    for (const L of this.legs) {
      const ph = phase + (L.side > 0 ? Math.PI : 0), sw = Math.sin(ph);
      let hipA = lerp(0.05, 0.28 + 0.95 * sw, amp), kneeA = lerp(0.08, 0.35 + 1.15 * Math.max(0, Math.cos(ph)) + 0.25 * Math.max(0, sw), amp);
      if (braking && !drift) { hipA = lerp(hipA, 0.75, braking * 0.8); kneeA = lerp(kneeA, 0.12, braking * 0.8); }
      if (air) { hipA = 0.5 * L.side; kneeA = 0.9; }
      hipA = lerp(hipA, 0.12 * L.side, P.slide); kneeA = lerp(kneeA, 0.3, P.slide);
      if (J?.hip) hipA = lerp(hipA, J.hip(L.side), J.hipShare ?? J.legs ?? 1); if (J?.knee) kneeA = lerp(kneeA, J.knee(L.side), J.kneeShare ?? J.legs ?? 1);
      const splay = 0.17 * this.wide + P.slide * 0.34, hipX = 0.17 * lerp(1, this.wide, 0.5) * D('hips', 0.75, 1.3) * this.build.frame;
      this.hip.set(L.side * hipX, hipY, 0);
      this.kneeP.set(L.side * lerp(hipX, splay, 0.5), hipY - Math.cos(hipA) * 0.68 * K, Math.sin(hipA) * 0.68 * K);
      let s = hipA - kneeA;
      this.ankle.set(L.side * splay, Math.max(0.06 + this.lift, this.kneeP.y - Math.cos(s) * 0.7 * K), this.kneeP.z + Math.sin(s) * 0.7 * K);
      if (pins) { const i = L.side > 0 ? 1 : 0, w = air || !f.grounded ? 0 : 1 - (J?.hip ? (J.hipShare ?? J.legs ?? 1) * (1 - (J.stand ?? 0)) : 0), psi = this.root.rotation.y, m = pins.place(i, f, psi, dt, K, splay); if (w > 0.02) { pins.bend(i, f, psi, this.lean, this.hip, this.kneeP, this.ankle, K, 0.06 + this.lift, w); s = lerp(s, m.on ? 0 : 0.5, w); } }
      bone(L.thigh, this.hip, this.kneeP, 0.085 * this.muscle * this.muscle * this.ham); bone(L.shin, this.kneeP, this.ankle, 0.05 * this.muscle * this.thick * this.calfW); L.bands?.forEach((m, i) => bone(m, this.from.lerpVectors(this.kneeP, this.ankle, 0.24 + i * 0.2), this.end.lerpVectors(this.kneeP, this.ankle, 0.3 + i * 0.2), 0.062 * this.muscle * this.thick * this.calfW)); const cuff = this.trim?.cuffs?.[L.side > 0 ? 1 : 0]; if (cuff?.visible) bone(cuff, this.from.lerpVectors(this.kneeP, this.ankle, 0.33), this.end.lerpVectors(this.kneeP, this.ankle, 0.45), 0.062 * this.muscle * this.thick * this.calfW + 0.008);
      if (L.calf) { const k = this.muscle * this.thick * this.calfW * (0.72 + 0.28 * this.buff); L.calf.position.lerpVectors(this.kneeP, this.ankle, 0.27); L.calf.position.z -= 0.024 * this.thick; L.calf.scale.set(0.058 * k, 0.2 * K, 0.074 * k); }
      if (L.quad) { const w = this.muscle * this.muscle * this.ham * (0.85 + 0.15 * this.buff); aim.subVectors(this.kneeP, this.hip).normalize(); fore.set(0, 0, 1).addScaledVector(aim, -aim.z).normalize(); for (const [m, t, o, r] of [[L.quad, 0.47, 0.026, 0.082], [L.ham, 0.42, -0.026, 0.08]]) { m.position.lerpVectors(this.hip, this.kneeP, t).addScaledVector(fore, o * w); m.scale.set(r * w, 0.3 * K, r * w); m.quaternion.setFromUnitVectors(DOWN, aim); } }
      L.knee.position.copy(this.kneeP); L.knee.scale.setScalar(0.085 * this.knob * Math.sqrt(this.thick));
      if (L.bump) { L.bump.position.copy(this.ankle).y += 0.03; L.bump.scale.setScalar((0.055 + 0.04 * this.look.form.ankle) * Math.sqrt(this.thick)); } if (L.spur) { L.spur.position.copy(this.ankle).add(tmp.set(0, 0.07, -0.03)); L.spur.rotation.x = -1.9; }
      const turn = L.side * this.toeOut * (1 - 0.6 * amp);
      if (L.shoe) { L.shoe.position.copy(this.ankle).y -= this.heel + 0.02; L.shoe.rotation.set(clamp(-s, -0.4, 0.9) * amp * 0.8, turn, 0); continue; }
      const toe = 0.14 + 0.25 * (this.toeL - 1) * this.paw; L.foot.position.copy(this.ankle).add(tmp.set(Math.sin(turn) * toe, -0.02, Math.cos(turn) * toe));
      L.foot.rotation.set(-Math.PI / 2 + clamp(-s, -0.4, 0.9) * amp * 0.8, 0, turn); L.foot.scale.set(this.paw * this.webW, this.paw * this.toeL, 0.16);
    }
    P.flap += dt * (mood === 'cheer' ? 16 : 9);
    for (const w of this.wings) {
      const pump = Math.sin(phase + (w.side > 0 ? 0 : Math.PI)) * 0.85 * amp * (1 - P.spread);
      const flap = Math.sin(P.flap) * 0.18 * P.spread;
      w.g.rotation.set(pump, w.side * -1.25 * P.spread, w.side * (0.12 + 0.75 * P.spread + flap));
      w.g.scale.set(1, 1 + P.spread * 0.35, 1 + P.spread * 0.9); if (!J?.wing) continue; const [x, y, z] = J.wing(w.side), k = J.arms ?? 1, r = w.g.rotation;
      r.set(lerp(r.x, x, k), lerp(r.y, y, k), lerp(r.z, z, k)); if (J.reach) w.g.scale.set(1, lerp(w.g.scale.y, 1.15, k), lerp(w.g.scale.z, J.reach, k));
    }
  }
  /** A sport's own size for this bird: multipliers around 1 for legs, neck, frame and wings, and lift for the field's scale. Kits, colours, faces and gear are untouched, so a bird is still itself. */
  setBuild(b) {
    const q = (this.build = { leg: 1, neck: 1, frame: 1, wing: 1, lift: 1, ...(b ?? {}) });
    this.hull.scale.set(this.hullBase.x * q.frame, this.hullBase.y, this.hullBase.z * (1 + (q.frame - 1) * 0.45));   // a solid bird is broader before it is longer
    for (const w of this.wings) {
      w.g.position.x = w.baseX * q.frame;
      // Full span includes the chest. The last feather ends at 0.62 + 0.30 along the arm.
      w.tipZ = q.halfSpan ? Math.max(0.5, q.halfSpan - Math.abs(w.g.position.x)) : 0.92 * w.size * q.wing;
      w.arm.scale.set(w.size * w.wide * q.wing, w.size * q.wing, w.tipZ / 0.92);
    }
    if (q.units) {
      // Roster looks already have height sliders. Apply the measurements once, up to the skull rather than its pivot.
      q.leg /= this.long; q.neck /= this.D('neck', 0.58, 1.4);
      const skull = this.head.children[0], crown = (skull.position.y + skull.scale.y) * this.head.scale.y;
      q.lift = q.units / (q.units / q.lift + crown + this.lift + this.back);
    }
    this.lean.scale.set(1, q.lift, 1);
    this.setTrim(q.band, q.tint);
  }
  /** The athletic trim is made once and then only shown, coloured and posed: a slim headband, two shin bands or two wing sleeves. */
  trimOf() {
    if (this.trim) return this.trim;
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.08 }), D = this.D;
    const headBase = [D('skullW', 0.78, 1.32) * 1.02, D('skullL', 0.8, 1.35) * 1.02, 1], head = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 6, 22), mat); head.rotation.x = Math.PI / 2 - 0.2; head.position.y = 0.12; head.scale.set(...headBase); this.head.add(head);
    const cuffs = [-1, 1].map(() => { const m = new THREE.Mesh(LIMB, mat); m.castShadow = false; this.lean.add(m); return m; });
    const sleeveBase = [1, 1.7, 1], sleeves = this.wings.map((w) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.026, 6, 16), mat); m.position.set(0, -0.05, -0.18); m.scale.set(...sleeveBase); m.castShadow = false; w.arm.add(m); return m; });
    return (this.trim = { mat, head, headBase, cuffs, sleeves, sleeveBase });
  }
  /** A strip in a colour that stands off the bird's own, chosen by place and a stable tint: the kit and any hat stay exactly as they were. */
  setTrim(band = 0, tint = 0) {
    const t = this.trimOf(), style = (this.hat || this.santa) && band === 0 ? 2 : band, body = new THREE.Color(this.look.body), accent = new THREE.Color(this.look.accent);
    let best = TRIM[tint % TRIM.length], gap = -1;
    for (let i = 0; i < TRIM.length; i++) { const q = TRIM[(tint + i) % TRIM.length], c = new THREE.Color(q), d = Math.min(colorGap(c, body), colorGap(c, accent)); if (d > 0.42) { best = q; break; } if (d > gap) { gap = d; best = q; } }
    const tiny = [1e-4, 1e-4, 1e-4]; t.mat.color.set(best); t.head.visible = style === 0; t.head.scale.set(...(style === 0 ? t.headBase : tiny));
    t.cuffs.forEach((m) => { m.visible = style === 1; if (style !== 1) m.scale.setScalar(1e-4); }); t.sleeves.forEach((m) => { m.visible = style === 2; m.scale.set(...(style === 2 ? t.sleeveBase : tiny)); });   // a hidden strip shrinks away, so measurements and cameras never see it
  }
  /** For cameras: how high the head stands and how far the bird reaches to the side, in metres. A standard one: 3 and 0.8. */
  get size() { const k = this.D; return { high: this.head.position.y, wide: Math.max(0.42 * this.girth, 0.2 * k('head', 0.72, 1.5) * k('skullW', 0.78, 1.32)) + 0.38 }; }
}
