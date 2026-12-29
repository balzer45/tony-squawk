// The two off-track 3D sets: the garage turntable and the podium.
import { sleighTeam } from './sleigh.js';
import * as THREE from 'three';
import { FlamingoModel, resolveLook } from './FlamingoModel.js';
import { Particles, disposeScene } from './World.js';
import { damp } from '../core/math.js';
import { RainbowTrail, groundMaterial, propMaterial, makeSky, setLook } from './psychedelia.js';
import { lookOf } from './styles.js';
import { setSceneLook as bindScene } from './tsl/index.js';
import { beside } from '../ui/scale.js';
import { flurry } from './flurry.js';
import { yule } from '../core/season.js';
import { manyHats } from './santa.js';

export const still = { x: 0, y: 0, z: 0, psi: 0, speed: 0, fwd: 0, stride: 0, slope: 0, pitch: 0, steer: 0, throttle: 0, brake: 0, yawRate: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 } };

export class Stage {
  /** tint: other inks or horizon for this set alone. */
  constructor(biome, style, tint) {
    this.biome = biome;
    const look = { ...lookOf(biome, style), ...tint }, lit = look.light > 0.8 ? 1 : 0.75; this.inks = look; setLook(look); this.scene = new THREE.Scene(); bindScene(this.scene, look); this.sky = makeSky(); this.cam = new THREE.PerspectiveCamera(42, 1, 0.1, 2000); this.t = 0; this.birds = [];
    this.scene.add(this.sky, new THREE.HemisphereLight(0xfff4fb, 0xb07de0, 1.8 * lit));
    const key = new THREE.DirectionalLight(0xfff0d8, 2.6 * lit); key.position.set(-6, 14, 12); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 50 }); key.shadow.bias = -0.001; this.scene.add(key);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(300, 64), groundMaterial()); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; this.scene.add(floor); this.land = floor;
    this.fx = new Particles(900); this.scene.add(this.fx.mesh, flurry(500));
  }
  bird(look, state, mood, npc = false) { const m = new FlamingoModel(look, { npc }); this.scene.add(m.root); const b = { m, s: { ...still, ...state }, mood }; this.birds.push(b); return b; }
  update(dt) { this.t += dt; for (const b of this.birds) b.m.pose(b.s, dt, this.t + (b.offset ?? 0), b.mood); this.fx.update(dt); }
  /** shift: fraction of the width the subject moves right, to clear a panel on the left. */
  frame(aspect, shift, eye, look) { this.cam.aspect = aspect; this.cam.position.set(...eye); this.cam.lookAt(...look); this.cam.setViewOffset(1000 * aspect, 1000, -shift * 1000 * aspect, 0, 1000 * aspect, 1000); this.sky.position.copy(this.cam.position); }
  dispose() { disposeScene(this.scene); }
}

/** Camera close-ups: [turn of the bird, height, zoom, distance forward], for the five upgrades and for cosmetics. */
const VIEWS = { engine: [0.8, 1.35, 1.6], grip: [2.4, 1.1, 1.7], aero: [2.1, 2.2, 1.45, -0.2], boost: [2.7, 2.1, 1.5, -0.3], balance: [0.45, 2.1, 1.5, 0.3] };
/** A close-up made for a standard bird, [turn, height, zoom, forward], moved to where that part is on this one. */
export function fitView([turn, y, zoom, ...more], m) {
  const { high, wide } = m.size, hip = 1.38 * m.long, head = Math.max(1, m.D('head', 0.72, 1.5) / 1.3), was = y;
  if (was > 3) { y = high + 0.5 + (was - 3.52) * head; zoom /= head ** 0.85; } else if (was > 2.6) { y = (high + hip) / 2 + 0.6; zoom /= Math.max(1, (high - hip) / 2.2); } else if (was < 1.7) { y = Math.max(0.8, hip * 0.9 + was - 1.25); zoom /= Math.max(1, hip / 1.75); }
  else if (zoom > 1.2) { y += hip - 1.38; zoom /= Math.max(1, wide / 0.95, m.gut / 0.62); } else { y = Math.max(was - 0.4, high * 0.5) + 0.55; zoom /= Math.max(1, high / 3.8, wide / 1.1); }
  return [turn, y, zoom, ...more];
}
const SLOT_VIEWS = { eyewear: [0.8, 3.4, 2.7, 0.95], hat: [0.8, 3.7, 2.1, 0.95], shoes: [0.7, 0.85, 2.3], decal: [1.25, 2.1, 1.55], dance: [null, 2.35, 0.78] };
export class GarageStage extends Stage {
  constructor(look) {
    super('boardwalk'); this.turn = 0; this.close = { x: 0, y: 1.95, zoom: 1 };
    const table = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 0.5, 48), propMaterial(0.2, 0.5, 0.4)); table.position.y = 0.25; table.receiveShadow = true; this.scene.add(table);
    for (const [x, z, s] of [[-7, -7, 0.5], [8, -8, 0.62], [-11, -3, 0.4], [12, -3, 0.45], [2, -13, 0.8]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2, 11, 18), propMaterial(0.13 * x, 0.18, 0.8)); l.scale.setScalar(s); l.position.set(x, 5.5 * s, z); this.scene.add(l); }
    this.setLook(look);
  }
  /** Try something on without owning it. Emotes loop and trails unfurl for as long as the preview lasts. */
  preview(look, slot) {
    this.setLook(look, slot === 'dance'); if (slot === 'dance') this.danceT = Infinity;
    if (slot === 'trail') { this.trail = new RainbowTrail(resolveLook(look).trail.mode ?? 0); this.scene.add(this.trail.mesh); this.b.s.psi = -0.95; }
    this.focus = SLOT_VIEWS[slot] ? fitView(SLOT_VIEWS[slot], this.b.m) : null;
  }
  /** fresh: the upgrade on show. The bird turns the muscles that do that work to the camera, which moves in. */
  setLook(look, dance = false, fresh) { if (this.trail) { this.scene.remove(this.trail.mesh); disposeScene(this.trail.mesh); this.trail = null; } if (this.b) { this.scene.remove(this.b.m.root); disposeScene(this.b.m.root); this.birds.length = 0; } this.b = this.bird(look, { y: 0.5, psi: this.b?.s.psi ?? 0.6 }, dance ? 'cheer' : undefined); this.b.m.pose(this.b.s, 1 / 60, 0); this.focus = VIEWS[fresh] ? fitView(VIEWS[fresh], this.b.m) : null; this.rest = fitView([null, 1.95, 1], this.b.m); this.danceT = dance ? 3.5 : 0; }
  sparkle() { this.fx.burst(0, 2, 0, 70, [0xffd21f, 0xff4fd8, 0x5ff0df, 0xffffff], 9, 1.1, 7); }
  update(dt) { const F = this.focus, s = this.b.s, c = this.close; c.y = damp(c.y, F?.[1] ?? this.rest?.[1] ?? 1.95, 6, dt); c.zoom = damp(c.zoom, F?.[2] ?? this.rest?.[2] ?? 1, 6, dt); c.x = damp(c.x, (F?.[3] ?? 0) * Math.sin(s.psi), 6, dt);
    if (F && F[0] !== null) { const gap = F[0] + this.turn + (this.turn ? 0 : 0.45) * Math.sin(this.t * 0.8) - s.psi; s.psi += (gap - Math.PI * 2 * Math.round(gap / (Math.PI * 2))) * Math.min(1, dt * 6); } else s.psi += dt * (this.trail ? 0.12 : 0.55);
    this.trail?.showcase(this.b.s, dt); if (this.danceT > 0 && (this.danceT -= dt) <= 0) this.b.mood = undefined; super.update(dt); }
  view(aspect) { this.frame(aspect, aspect > 1.1 ? Math.min(0.32, Math.max(0.2, beside(325))) : 0, [this.close.x, this.close.y + 0.95 / this.close.zoom, (aspect > 1.1 ? 8.6 : 13) / this.close.zoom], [this.close.x, this.close.y, 0]); }
}

/** Party lobby: the players' own flamingos, side by side, showing off their dances. */
export class LineupStage extends Stage {
  constructor(looks) { super('salt', 'liquid'); this.show(looks); }
  show(looks) {
    for (const b of this.birds) { this.scene.remove(b.m.root); disposeScene(b.m.root); } this.birds.length = 0; this.pads?.forEach((p) => { this.scene.remove(p); disposeScene(p); }); this.pads = []; this.n = looks.length;
    const cols = this.cols = this.n > 2 ? Math.ceil(this.n / 2) : this.n;      // three or four birds stand in two rows, the back one raised
    looks.forEach((l, i) => { const row = Math.floor(i / cols), wide = Math.min(cols, this.n - row * cols), x = ((i % cols) - (wide - 1) / 2) * 3.1, h = 0.4 + row * 3.2, z = -row * 2.6, p = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, h, 32), propMaterial(0.2 * i, 0.5, 0.35)); p.position.set(x, h / 2, z); p.receiveShadow = true; this.scene.add(p); this.pads.push(p); this.bird(l, { x, y: h, z, psi: -0.1 * Math.sign(x) }, 'cheer').offset = i * 0.6; });
  }
  view(aspect) { const wide = aspect > 1.1, room = wide ? Math.max(0.3, 1 - beside(760)) : 0.9, tall = this.n > 2, z = Math.max(tall ? 15 : 10, (this.cols * 3.1 + 0.2) / (0.768 * aspect * room)); this.frame(aspect, wide ? 0.5 - room / 2 : 0, [0, tall ? 4.4 : 2.9, z], [0, tall ? 3.3 : 2.1, 0]); }
}

/** Two birds eye to eye: yours with its back to us, the other one full in the picture. The camera comes slowly closer. */
export class FaceStage extends Stage {
  constructor(mine, theirs, mood, film = true) { super('salt', 'liquid'); this.film = film; this.her = this.bird(theirs, { x: -0.3, y: 0, z: 0, psi: 0.42 }, mood); this.me = this.bird(mine, { x: 2.3, y: 0, z: 2.6, psi: Math.PI * 1.24 }); this.me.offset = 1.3; this.her.m.pose(this.her.s, 1 / 60, 0); this.high = this.her.m.size.high; }
  view(aspect) { const u = this.film ? 1 - (1 - Math.min(1, this.t / 7)) ** 2 : 0.6, wide = aspect > 1.1, room = wide ? Math.max(0.36, 1 - beside(760)) : 0.9, r = (wide ? 8.4 : 13) - u * 2.8, h = this.high * 0.78, a = 0.1 + u * 0.12; this.frame(aspect, wide ? 0.5 - room / 2 : 0, [Math.sin(a) * r, h + 0.7 - u * 0.5, Math.cos(a) * r], [0.2, h - (wide ? 0.1 : 2.9), 0]); }
}

export class PodiumStage extends Stage {
  /** racers in finishing order: [{ look }] */
  constructor(racers, biome, style) {
    super(biome, style);
    [[0, 2.2], [-3.3, 1.5], [3.3, 1]].forEach(([x, h], i) => {
      if (!racers[i]) return;
      const box = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, h, 36), propMaterial(0.2 * i, 0.35, 0.35)); box.position.set(x, h / 2, 0); box.receiveShadow = box.castShadow = true; this.scene.add(box);
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = ['#ffd21f', '#e6ecff', '#ff9a4d'][i]; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#2a0d3f'; g.font = '92px "Arial Rounded MT Bold",system-ui'; g.textAlign = 'center'; g.fillText(i + 1, 64, 97);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; const num = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ map: tex })); num.position.set(x, h * 0.55, 1.68); this.scene.add(num);
      const b = this.bird(racers[i].look, { x, y: h, z: 0, psi: x * -0.05 }, 'cheer', !(racers[i].human >= 0)); b.offset = i * 0.7;
    });
    racers.slice(3, 9).forEach((r, i) => { const b = this.bird(r.look, { x: (i % 2 ? 1 : -1) * (6.2 + Math.floor(i / 2) * 2), y: 0, z: -2.4 - Math.floor(i / 2) * 0.8, psi: (i % 2 ? -1 : 1) * 0.35 }, 'sulk', !(r.human >= 0)); b.offset = i; });
    // Crowd: one instanced silhouette per spectator, bouncing.
    const body = new THREE.LatheGeometry([[0, 0], [0.5, 0.25], [0.58, 0.7], [0.3, 1.05], [0.13, 1.3], [0.11, 2], [0.24, 2.15], [0.24, 2.4], [0, 2.55]].map(([x, y]) => new THREE.Vector2(x, y)), 10); this.crowd = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 150);
    this.seats = Array.from({ length: 150 }, (_, i) => { const row = Math.floor(i / 30), a = ((i % 30) / 29 - 0.5) * 2.1; return { x: Math.sin(a) * (17 + row * 2.2), z: -Math.cos(a) * (17 + row * 2.2) + 5, y: row * 1.1, p: Math.random() * 6 }; });
    const cols = ['#ff3f97', '#ff9d2e', '#b06bff', '#2fe0c0', '#ffe14d'].map((c) => new THREE.Color(c)); this.seats.forEach((_, i) => this.crowd.setColorAt(i, cols[(i * 7) % 5])); this.scene.add(this.crowd); this.hats = yule() ? manyHats(150, 0.25, 0, 2.4, 0) : null; if (this.hats) this.scene.add(this.hats); this.m4 = new THREE.Matrix4(); this.pop = 0;
  }
  update(dt) {
    super.update(dt);
    this.seats.forEach((s, i) => { this.crowd.setMatrixAt(i, this.m4.makeTranslation(s.x, s.y + Math.abs(Math.sin(this.t * 5 + s.p)) * 0.6, s.z)); this.hats?.setMatrixAt(i, this.m4); }); this.crowd.instanceMatrix.needsUpdate = true; if (this.hats) this.hats.instanceMatrix.needsUpdate = true;
    if (this.hats) this.gifts(dt);
    if ((this.pop -= dt) <= 0) { this.pop = 0.45; const x = (Math.random() - 0.5) * 12; this.fx.burst(x, 6, -1, 40, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 9, 3, 4); }
  }
  /** At Christmas the sleigh comes over and drops a few presents. */
  gifts(dt) {
    if (!this.santa) { this.santa = sleighTeam(); this.scene.add(this.santa); const mat = ['#e0243a', '#2f9a52', '#4fc3ff', '#ffcf4a'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 })), box = new THREE.BoxGeometry(0.7, 0.7, 0.7); this.drops = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Mesh(box, mat[i % 4]); m.visible = false; m.castShadow = true; this.scene.add(m); return { m, vy: 0, at: 0.24 + i * 0.075 }; }); }
    const T = this.t % 16, u = T / 6, G = this.santa; G.visible = u < 1; if (u < 1) { G.position.set(-17 + 34 * u, 8 + 1.2 * Math.sin(u * 3), -4.5); G.scale.setScalar(0.8); const w = 0.25 + 0.6 * Math.sin(this.t * 11); G.wings[0].rotation.x = w; G.wings[1].rotation.x = -w; }
    for (const [i, d] of this.drops.entries()) { if (u < d.at) { d.on = false; if (T < dt * 2) d.m.visible = false; continue; } if (!d.on) { d.on = true; if (u > 1) continue; d.m.visible = true; d.vy = 0; d.m.position.set(-17 + 34 * u - 1, 7.4, 2.6 - (i % 2) * 5.4); } d.vy -= 13 * dt; d.m.position.y += d.vy * dt; if (d.m.position.y < 0.35) { d.m.position.y = 0.35; d.vy = d.vy < -2 ? -d.vy * 0.35 : 0; } else d.m.rotation.y += dt * 3; }
  }
  view(aspect) { const s = Math.sin(this.t * 0.25) * 2.2, wide = aspect > 1.1, z = wide ? 15 * Math.max(1, 1.95 / aspect) : 22; this.frame(aspect, wide ? 0.235 : 0, [s, 3.8, z], [0, 2.6, 0]); }
}
