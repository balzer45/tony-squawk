// World War Two on screen: trenches and the birds in them, bombs, strafing fighters, dogfights, smoke, and a word in a star when something goes off.
// The rules in src/track/war.js decide everything that can touch a racer. The rest here is for show and may use Math.random.
import * as THREE from 'three';
import { TAU, clamp, lerp, mod, smoothstep } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { shownRoad } from '../track/space.js';
import { BOMB, STRAFE, bombs, laneAt, strafes, trenchAt } from '../track/war.js';
import { K, Sculpt, wonderMaterial } from './wonders/kit.js';
import { ARMY, bombShape, fighter, soldier } from './wonders/warbirds.js';
import { GLSL, TRIP } from './psychedelia.js';
import * as TSL from './tsl/index.js';

const PI = Math.PI, m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(), pos = new THREE.Vector3(), size = new THREE.Vector3(), tint = new THREE.Color();
/** An instanced mesh filled afresh every frame: begin, put as many as are wanted, end. */
class Pool {
  constructor(geo, mat, max, colored = false) { this.max = max; this.im = new THREE.InstancedMesh(geo, mat, max); this.im.frustumCulled = false; if (colored) for (let i = 0; i < max; i++) this.im.setColorAt(i, tint.set(0xffffff)); this.colored = colored; this.im.count = 0; }
  begin() { this.im.count = 0; }
  put(x, y, z, s = 1, turn = 0, pitch = 0, roll = 0, color) { const i = this.im.count; if (i >= this.max) return; this.im.setMatrixAt(i, m4.compose(pos.set(x, y, z), quat.setFromEuler(eul.set(pitch, turn, roll, 'YXZ')), typeof s === 'number' ? size.setScalar(s) : size.set(...s))); if (color !== undefined) this.im.setColorAt(i, tint.set(color)); this.im.count = i + 1; }
  end() { this.im.instanceMatrix.needsUpdate = true; if (this.colored) this.im.instanceColor.needsUpdate = true; }
}
/** Smoke draws back from any camera that comes near, so running through a blast never blinds a player. */
const smoke = () => { if (TSL.usable()) return TSL.warSmoke();   // the node twin of the patch below: smoke draws back from the camera
  const m = new THREE.MeshStandardMaterial({ roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.04 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n { float r = length(instanceMatrix[0].xyz); transformed *= smoothstep(r + 2., r + 14., distance((modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz, cameraPosition)); }\n#endif'); }; return m; };
/** A star never covers more of the view than it does from 36 m away, and is gone by the time a camera reaches it. */
const starMaterial = (map) => { if (TSL.usable()) return TSL.starSprite(map);   // a star never covers more of the view than it would from 36 m
  const m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('* scale;', '* scale * min(1., -mvPosition.z / 36.) * smoothstep(5., 13., -mvPosition.z);'); }; return m; };
const noise = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

const SIGNS = ['NO MAN\'S PUDDLE', 'MIND THE BIRDS', 'SHRIMP THIS WAY', 'DUCK! (NO, FLAMINGO)', 'KNEES TOGETHER', 'NO STANDING ON ONE LEG', 'WASH YOUR BEAK', 'HOME: 412 MILES', 'WET PAINT, WET EVERYTHING', 'KEEP YOUR NECK DOWN'];
function board(text) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#c99d63'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#1a141c'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118); g.fillStyle = '#1a141c'; g.textAlign = 'center'; g.textBaseline = 'middle'; let n = 64; do g.font = `800 ${n}px "Arial Rounded MT Bold",system-ui,sans-serif`; while (g.measureText(text).width > 460 && --n > 20); g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const WORDS = [['BOOM!', '#ffd21f', '#e2402b'], ['WHAAM!', '#fff0cf', '#e2402b'], ['KRAKK!', '#ff7fae', '#23222c'], ['SQUAWK!', '#ffd21f', '#23222c'], ['BLAM!', '#fff0cf', '#2f6fa8']];
function star([word, fill, ink], k) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const g = cv.getContext('2d'); g.translate(256, 192); g.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * TAU, r = i % 2 ? 0.66 + 0.08 * noise(i, k) : 0.88 + 0.12 * noise(i, k + 9); g.lineTo(Math.cos(a) * 250 * r, Math.sin(a) * 186 * r); } g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 11; g.lineJoin = 'round'; g.strokeStyle = '#1a141c'; g.stroke();
  g.rotate(-0.1); g.font = `900 italic ${word.length > 6 ? 76 : 96}px "Arial Black",Impact,system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeText(word, 0, 4); g.fillStyle = ink; g.fillText(word, 0, 4); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** A disc that lies on the road wherever it is put. Shows where a bomb will land, then the hole it made. */
class Mark {
  constructor() {
    this.n = 18; this.rings = [0.02, 0.35, 0.62, 0.84, 1]; const g = new THREE.BufferGeometry(), k = this.rings.length * this.n, idx = []; g.setAttribute('position', this.p = new THREE.BufferAttribute(new Float32Array(k * 3), 3)); g.setAttribute('aL', this.l = new THREE.BufferAttribute(new Float32Array(k * 2), 2));
    for (let r = 0; r < this.rings.length - 1; r++) for (let i = 0; i < this.n; i++) { const a = r * this.n + i, b = r * this.n + ((i + 1) % this.n), c = a + this.n, d = b + this.n; idx.push(a, b, c, b, d, c); } g.setIndex(idx);
    this.u = { ...TRIP, uU: { value: -9 }, uId: { value: 0 } }; this.id = null;
    this.mesh = new THREE.Mesh(g, TSL.usable() ? TSL.warMark(BOMB, TSL.clock(this.u.uU), TSL.clock(this.u.uId)) : new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: 'attribute vec2 aL; varying vec2 vL; void main(){ vL=aL; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `${GLSL} varying vec2 vL; uniform float uU,uId; void main(){ float r=length(vL), a=atan(vL.y,vL.x), al=0.; vec3 c=lin(vec3(1.,.93,.78)), red=lin(vec3(.93,.16,.10));
        if(uU<0.){ float p=clamp(1.+uU/${BOMB.warn.toFixed(2)},0.,1.), R=${BOMB.r.toFixed(2)}; float rim=smoothstep(.34,.26,abs(r-R+.4)), inn=smoothstep(.30,.22,abs(r-mix(R-.8,.5,p))), cross=smoothstep(.20,.13,min(abs(vL.x),abs(vL.y)))*step(R*.55,r)*step(r,R-.5);
          c=mix(red,c,step(.5,fract(a*1.9099+uTime*.15))*rim); al=max(max(rim,inn),max(cross,(.16+.26*p)*step(r,R-.4)))*smoothstep(0.,.08,p); }
        else { float w=1.+.22*sin(a*5.+uId)+.12*sin(a*9.+uId*2.), hole=r/(${BOMB.crater.toFixed(2)}*w), fade=smoothstep(${BOMB.scar.toFixed(2)},${(BOMB.scar - 1.4).toFixed(2)},uU); float n=noise(vL*1.7+uId); c=mix(lin(vec3(.10,.07,.07)),lin(vec3(.36,.24,.14)),smoothstep(.55,1.15,hole+.25*n)); c=mix(c,uInk[1],smoothstep(.62,.74,n)*smoothstep(1.,.3,hole)*exp(-uU*.6)); al=smoothstep(1.55,1.2,hole+.3*n)*fade*.94; }
        if(al<.02) discard; gl_FragColor=vec4(c,al); }` })); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 2;
  }
  lay(track, b) { this.id = b.id; this.u.uId.value = b.id % 61; TSL.syncClock(this.u.uId); let k = 0; for (const r of this.rings) for (let i = 0; i < this.n; i++, k++) { const a = (i / this.n) * TAU, x = Math.cos(a) * r * (BOMB.r + 0.4), y = Math.sin(a) * r * (BOMB.r + 0.4), s = b.s + x, d = b.d + y, c = track.sample(s); this.p.setXYZ(k, c.x - Math.cos(c.psi) * d, track.heightAt(s, d) + 0.1, c.z + Math.sin(c.psi) * d); this.l.setXY(k, x, y); } this.p.needsUpdate = this.l.needsUpdate = true; }
}

export class WarScene {
  constructor(track, particles) {
    Object.assign(this, { track, particles, group: new THREE.Group(), was: new Map(), last: null, shells: [], tracers: [], blooms: [], cue: null, owed: 0, eggs: 0 }); const near = wonderMaterial(1), high = wonderMaterial(0.6, true), W = track.war, rng = makeRng(`${track.seed}/war/look`), add = (...o) => this.group.add(...o);
    this.P = (s, d, y) => { const c = track.sample(s); return [c.x - Math.cos(c.psi) * d, y, c.z + Math.sin(c.psi) * d]; };
    this.dig(near, rng); this.fighters = ARMY.map((a) => new Pool(fighter(new Sculpt(), a).geometry(), high, W.fighters.length + 3)); this.troops = ARMY.map((a) => new Pool(soldier(new Sculpt(), a).geometry(), near, 60)); this.bombs = new Pool(bombShape(new Sculpt()).geometry(), near, 30);
    const glow = (c) => new THREE.MeshBasicMaterial({ color: c }); this.shots = new Pool(new THREE.BoxGeometry(0.16, 0.16, 1), glow(0xffe9a0), 110); this.lanes = new Pool(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3b24, transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 60);
    this.puffs = new Pool(new THREE.IcosahedronGeometry(1, 1), smoke(), 380, true); this.marks = Array.from({ length: 16 }, () => new Mark());
    add(...this.fighters.map((p) => p.im), ...this.troops.map((p) => p.im), this.bombs.im, this.shots.im, this.lanes.im, this.puffs.im, ...this.marks.map((m) => m.mesh)); const tex = WORDS.map(star); this.tex = tex;
    this.signs = Array.from({ length: 5 }, () => { const s = new THREE.Sprite(starMaterial(tex[0])); s.visible = false; s.renderOrder = 4; add(s); return { s, t: 9 }; });
    const b = track.bounds, clear = (x, z) => { let m = 1e12; for (let i = 0; i < track.N; i += 5) m = Math.min(m, (x - track.x[i]) ** 2 + (z - track.z[i]) ** 2); return Math.sqrt(m); }, spot = (lo, hi, x0 = b.x0 - 200, x1 = b.x1 + 200, z0 = b.z0 - 200, z1 = b.z1 + 200) => { for (let i = 0; i < 200; i++) { const x = rng.range(x0, x1), z = rng.range(z0, z1), n = clear(x, z); if (n > lo && n < hi) return { x, z }; } return { x: b.x1 + 60, z: b.z1 + 60 }; };
    this.duels = [0, 1, 2].map((i) => { const c = track.sample(((i + 0.5) / 3) * track.L); return { x: c.x, z: c.z, w: rng.range(80, 120), d: rng.range(60, 90), y: rng.range(38, 58), a: rng.range(0, TAU), dir: rng.chance(0.5) ? 1 : -1, period: rng.range(22, 30), phase: rng.range(0, 30), ends: Array.from({ length: 5 }, () => spot(34, 150, c.x - 170, c.x + 170, c.z - 170, c.z + 170)) }; });
    this.plumes = Array.from({ length: 7 }, () => ({ ...spot(48, 240), k: rng.range(1.4, 3), a: rng.range(0, 9) })); this.update(0, 0, [track.sample(0)]);
  }

  // ---- trenches: a bank of earth each side of a zigzag floor, sandbags on the lip, wire in front, birds inside
  /** How high a plane must stay at a spot so that it clears the racers; it comes down again gently beside the road. */
  lift(x, z) { let m = 0; for (const p of shownRoad(this.track)) { const a = p.x - x, b = p.z - z; if (a > 60 || a < -60 || b > 60 || b < -60) continue; const d = Math.hypot(a, b); if (d < 60) m = Math.max(m, (p.y + 14) * smoothstep(60, 22, d)); } return m; }
  dig(mat, rng) {
    const { track, P } = this, side = [[-4.4, -0.3], [-2.9, 1.5], [-1.9, 1.7], [-1.45, 0.15], [1.45, 0.15], [1.9, 1.25], [2.8, 1.15], [4.6, -0.3]]; this.men = []; const bag = new THREE.SphereGeometry(0.62, 7, 5).scale(1.05, 0.55, 0.72); for (const k of ['uv']) bag.deleteAttribute(k); const cloth = new THREE.MeshStandardMaterial({ color: 0xd9bd84, roughness: 1 }), wood = new THREE.MeshStandardMaterial({ color: 0x6a4a30, roughness: 1 });
    track.war.trenches.forEach((q, n) => {
      const S = new Sculpt(), len = q.s1 - q.s0, at = (s, x, y) => P(s, trenchAt(track, q, s) + q.side * x, y), turn = (s, x) => { const a = at(s - 0.5, x, 0), b = at(s + 0.5, x, 0); return Math.atan2(b[0] - a[0], b[2] - a[2]); };
      S.sheet(Math.ceil(len / 2.4), 7, (u, v) => { const [x, h] = side[Math.round(v * 7)], s = lerp(q.s0, q.s1, u), end = smoothstep(0, 3, Math.min(s - q.s0, q.s1 - s)); return at(s, x, (h + (h > 1 ? 0.28 * Math.sin(s * 0.9 + x * 2) : 0)) * (h > 0.5 ? 0.25 + 0.75 * end : 1)); }, K.bone, { flat: true, color: 0x8a5f3a, su: len * 0.3, sv: 3, glow: 0.12 });
      const coil = []; for (let s = q.s0 + 2; s < q.s1 - 2; s += 0.42) { const a = s * 3.4; coil.push(at(s, -7.4 + Math.cos(a) * 0.55, 0.75 + Math.sin(a) * 0.6)); } S.tube(coil, 0.045, K.plain, { color: 0x3b3642, seg: 3 }); for (let s = q.s0 + 2; s < q.s1; s += 9) for (const k of [-1, 1]) { const p = at(s, -7.4, 0.7); S.box(0.16, 2.6, 0.16, p, K.plain, { color: 0x6a4a30, rot: [0, turn(s, -7.4) + PI / 2, k * 0.7] }); }
      if (n % 4 === 0) { const s = lerp(q.s0, q.s1, 0.3), p = at(s, 2.6, 0); S.cone(0.12, 0.09, 9, p, K.plain, { color: 0x6a4a30, seg: 5 }).sheet(6, 2, (u, v) => [p[0] + u * 3.6 * Math.sin(turn(s, 0)), 8.7 - v * 2 - 0.35 * Math.sin(u * 5), p[2] + u * 3.6 * Math.cos(turn(s, 0))], K.plain, { color: ARMY[q.side > 0 ? 1 : 0].paint, glow: 0.35 }); }
      this.group.add(S.mesh(mat)); const bags = []; for (let s = q.s0 + 2; s < q.s1 - 2; s += 1.28) bags.push([s, 1.98], [s + 0.6, 2.42]); const im = new THREE.InstancedMesh(bag, cloth, bags.length); bags.forEach(([s, h], i) => { const p = at(s, -2.35, h - 0.02 + 0.2 * Math.sin(s * 0.9 - 4.7)); im.setMatrixAt(i, m4.compose(pos.set(...p), quat.setFromEuler(eul.set(0, turn(s, -2.35) + PI / 2, 0.1 * Math.sin(s * 7), 'YXZ')), size.setScalar(1))); }); im.computeBoundingSphere(); this.group.add(im);
      for (let s = q.s0 + 4; s < q.s1 - 3; s += rng.range(4.5, 9)) this.men.push({ q, s, side: q.side, runs: rng.chance(0.16), a: rng.range(0, 9), T: rng.range(4.5, 8), n: this.men.length });
      if (n % 3 === 1) { const s = lerp(q.s0, q.s1, rng.range(0.3, 0.7)), c = track.sample(s), p = P(s, q.side * (c.half + track.shoulder + 5.4), 0), m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: board(SIGNS[(n / 3 | 0) % SIGNS.length]), side: THREE.DoubleSide })), post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), wood), h = c.y + 2.9; m.position.set(p[0], h, p[2]); m.rotation.y = c.psi + PI + q.side * 0.35; post.scale.y = h; post.position.set(p[0] + Math.sin(c.psi) * 0.25, h / 2 - 0.4, p[2] + Math.cos(c.psi) * 0.25); this.group.add(m, post); }
    });
  }

  say(x, y, z, k = 1) { const g = this.signs.reduce((a, b) => (b.t > a.t ? b : a)); if (g.t < 0.5) return; g.t = 0; g.k = k; g.s.material.map = this.tex[Math.floor(Math.random() * this.tex.length)]; g.s.position.set(x, y, z); }
  dirt(x, y, z, n, speed) { this.particles.burst(x, y, z, n, [0x6a4528, 0x8a5f3a, 0x3b2a20], speed, 1.1, 22); }
  /** Smoke and flame from one explosion, u seconds after it. k: size. */
  boom(x, y, z, u, k, key) {
    if (u < 0 || u > 2.6) return; for (let i = 0; i < 9; i++) { const a = noise(i, key) * TAU, r = (0.5 + 2.4 * noise(i + 3, key)) * (1 - Math.exp(-u * 5)), rise = (1.2 + 3.6 * noise(i + 7, key)) * (1 - Math.exp(-u * 3)) + u * 1.6, grow = Math.min(1, u * 9) * (1.5 + 1.1 * noise(i + 5, key)) * smoothstep(2.6, 0.9, u), hot = u - 0.12 * i * 0.6; if (grow > 0.05) this.puffs.put(x + Math.cos(a) * r * k, y + rise * k, z + Math.sin(a) * r * k, grow * k, a, a, 0, hot < 0.16 ? 0xffe9a0 : hot < 0.42 ? 0xffa02e : hot < 0.7 ? 0xc8402a : 0x4a4048); }
  }

  update(dt, time, eyes) {
    const { track, P, puffs, shots } = this, all = [...this.fighters, ...this.troops, this.bombs, shots, this.lanes, puffs]; for (const p of all) p.begin(); const jump = this.last === null || Math.abs(time - this.last) > 0.5; this.last = time;
    const seen = (x, z, r) => eyes.some((e) => (e.x - x) ** 2 + (e.z - z) ** 2 < r * r), far = (x, z) => Math.sqrt(Math.min(...eyes.map((e) => (e.x - x) ** 2 + (e.z - z) ** 2)));
    // ---- bombs that count
    const live = bombs(track, time), ids = new Set(live.map((b) => b.id)); for (const m of this.marks) if (m.id !== null && !ids.has(m.id)) { m.id = null; m.mesh.visible = false; }
    for (const b of live) {
      const p = P(b.s, b.d, track.heightAt(b.s, b.d)), d = far(p[0], p[2]), before = this.was.get(b.id); this.was.set(b.id, b.u);
      if (d < 260) { let m = this.marks.find((k) => k.id === b.id); if (!m && (m = this.marks.find((k) => k.id === null))) { m.lay(track, b); m.mesh.visible = true; } if (m) { m.u.uU.value = b.u; TSL.syncClock(m.u.uU); } }
      if (b.u < 0) { const f = -b.u / BOMB.warn, h = 105 * f ** 1.15; this.bombs.put(p[0] + 20 * f, p[1] + h, p[2] + 14 * f, 1.5, b.id, 0.25 * f, 0); if (!jump && before === undefined && d < 150) this.cue?.('whistle', p[0], p[2]); }
      else { this.boom(p[0], p[1], p[2], b.u, 1.5, b.id); if (!jump && before < 0) { this.cue?.('boom', p[0], p[2]); if (d < 170) { this.dirt(p[0], p[1] + 0.3, p[2], 46, 19); this.say(p[0], p[1] + 8.5, p[2], 1); } } }
    }
    for (const id of this.was.keys()) if (!ids.has(id)) this.was.delete(id);
    // ---- fighters working the road
    const last = STRAFE.len / STRAFE.v; for (const q of strafes(track, time)) {
      const fly = (u) => { const s = q.s + q.dir * STRAFE.v * (u - q.u) - q.dir * 44, mid = [0, 0, 0]; for (const k of [-24, -8, 8, 24]) { const c = track.sample(s + k), l = laneAt(q, 0) * 0.8; mid[0] += (c.x - Math.cos(c.psi) * l) / 4; mid[1] += c.y / 4; mid[2] += (c.z + Math.sin(c.psi) * l) / 4; } mid[1] = Math.max(mid[1], track.sample(s - 12).y - 5, track.sample(s + 12).y - 5) + 15 + 34 * Math.max(0, -u / STRAFE.warn) ** 1.5 + 11 * Math.max(0, u - last + 0.4) ** 2; return mid; };
      const a = fly(q.u), b = fly(q.u + 0.06), c = fly(q.u + 0.3), h = Math.atan2(b[0] - a[0], b[2] - a[2]), h2 = Math.atan2(c[0] - b[0], c[2] - b[2]), flat = Math.hypot(b[0] - a[0], b[2] - a[2]), army = (q.i + q.k) & 1; this.fighters[army].put(...a, 1.25, h, -Math.atan2(b[1] - a[1], flat), clamp(-Math.atan2(Math.sin(h2 - h), Math.cos(h2 - h)) * 4, -1.1, 1.1));
      if (q.u > last) continue; const ends = q.firing ? 0 : (1 + q.u / STRAFE.warn) ** 2;
      for (let i = 0; i < 9; i++) { const on = 8 + i * 9 - mod(q.u * STRAFE.v, 9); if (on < 2 || (q.u + on / STRAFE.v) > last || (!q.firing && i / 9 > ends * 1.2)) continue; const s = q.s + q.dir * on, d = laneAt(q, on), e = track.sample(s), g = P(s, d, track.heightAt(s, d) + 0.14), g2 = track.heightAt(s + 1, d); this.lanes.put(...g, [STRAFE.w * 1.5, 1, 3.4 * (1 - i / 14)], e.psi, -Math.atan2(g2 - g[1] + 0.14, 1), Math.atan(Math.tan(e.bank)) ); }
      if (!q.firing) continue; const hit = P(q.s, q.d, track.heightAt(q.s, q.d)); for (let i = 0; i < 10; i++) { const f = ((q.u * 5 + i / 5) % 1), w = i % 2 ? 1 : -1, x = lerp(a[0] + Math.cos(h) * w * 2.6, hit[0], f), y = lerp(a[1] - 0.3, hit[1], f), z = lerp(a[2] - Math.sin(h) * w * 2.6, hit[2], f), dx = hit[0] - a[0], dy = hit[1] - a[1], dz = hit[2] - a[2]; shots.put(x, y, z, [1.4, 1.4, 4], Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))); }
      if (seen(hit[0], hit[2], 150)) { for (let k = 0; k < 70 * dt + Math.random() - 0.5; k++) { const w = (Math.random() < 0.5 ? -1 : 1) * STRAFE.w * 0.8; this.particles.emit(hit[0] + w, hit[1] + 0.2, hit[2] + w * 0.3, (Math.random() - 0.5) * 5, 5 + Math.random() * 7, (Math.random() - 0.5) * 5, Math.random() < 0.5 ? 0xffe9a0 : 0x8a5f3a, 0.55, 18); } if (!jump && Math.floor(q.u * 9) !== Math.floor((q.u - dt) * 9)) this.cue?.('guns', hit[0], hit[2]); }
      if (!jump && q.u >= 0 && q.u - dt < 0) this.cue?.('flyby', hit[0], hit[2]);
    }
    // ---- dogfights: a chaser three quarters of a second behind, and after a while the one in front goes down
    this.duels.forEach((q, i) => {
      const t = time + q.phase, k = Math.floor(t / q.period), u = t - k * q.period, left = q.period - u, dive = 5.2, end = q.ends[mod(k, 5)], army = k & 1;
      const path = (v) => { const a = q.a + q.dir * (k * q.period + v) * 0.42, x = q.x + Math.sin(a) * q.w, z = q.z + Math.sin(a * 2 + 0.6) * q.d, y = q.y + 13 * Math.sin(a * 1.7 + i) + 90 * smoothstep(4, 0, v), f = smoothstep(q.period - dive, q.period, v); const px = lerp(x, end.x, f), pz = lerp(z, end.z, f); return [px, Math.max(lerp(y, 0, f ** 1.6), this.lift(px, pz) * smoothstep(1, 0.92, f)), pz]; }, plane = (v, pool, spin = 0) => { const a = path(v), b = path(v + 0.05), c = path(v + 0.4), h = Math.atan2(b[0] - a[0], b[2] - a[2]), h2 = Math.atan2(c[0] - b[0], c[2] - b[2]); pool.put(...a, 1.45, h, -Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])), clamp(-Math.atan2(Math.sin(h2 - h), Math.cos(h2 - h)) * 2.6, -1.25, 1.25) + spin); return a; };
      const hurt = left < dive + 3.5, a = plane(u, this.fighters[army], left < dive ? (dive - left) ** 2 * 0.5 : 0), chase = Math.min(u - 0.8, q.period - dive - 0.8), b = left > dive - 0.8 ? plane(chase, this.fighters[1 - army]) : (() => { const e = path(chase), f = path(chase + 0.05), v = dive - 0.8 - left, h = Math.atan2(f[0] - e[0], f[2] - e[2]); const o = [e[0] + (f[0] - e[0]) * 20 * v, e[1] + v * v * 6, e[2] + (f[2] - e[2]) * 20 * v]; this.fighters[1 - army].put(...o, 1.45, h, -0.35, v * 1.6); return null; })();
      if (hurt) for (let j = 1; j < 15; j++) { const v = u - j * 0.16; if (v < q.period - dive - 3.5) break; const s = path(v); puffs.put(s[0] + noise(j, k) - 0.5, s[1] + j * 0.12, s[2], (0.5 + j * 0.17) * smoothstep(15, 9, j), j, j, 0, j < 3 && left < dive ? 0xffa02e : 0x4a4048); }
      if (b && !hurt || (b && left > dive)) if (u % 3.4 < 1.5) for (let j = 0; j < 4; j++) { const f = (u * 2.6 + j / 4) % 1, dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2], miss = (noise(k, Math.floor(u * 2.6 + j / 4)) - 0.5) * 6 * f; shots.put(b[0] + dx * f * 1.3 + miss, b[1] + dy * f * 1.3 + miss * 0.5, b[2] + dz * f * 1.3, [1.5, 1.5, 4.5], Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))); }
      const old = q.ends[mod(k - 1, 5)]; this.boom(old.x, 0, old.z, u, 2.6, k); if (!jump && u < dt) { this.cue?.('boom', old.x, old.z); if (seen(old.x, old.z, 190)) { this.dirt(old.x, 0.5, old.z, 40, 22); this.say(old.x, 14, old.z, 1.7); } }
    });
    // ---- smoke on the horizon
    for (const q of this.plumes) for (let j = 0; j < 9; j++) { const f = (((time * 0.045 + j / 9 + q.a) % 1) + 1) % 1; puffs.put(q.x + 22 * f * f * q.k + 1.6 * Math.sin(j * 5 + q.a), f * 34 * q.k, q.z + 10 * f * f * q.k, q.k * (0.9 + 4.2 * f) * smoothstep(1, 0.75, f) * smoothstep(0, 0.06, f), j, j, 0, f < 0.1 ? 0xd8582a : 0x5a4e54); }
    // ---- birds in the trenches: duck, pop up, fire, duck
    const up = this.up ??= []; up.length = 0;
    for (const m of this.men) {
      const c = track.sample(m.s); if (!seen(c.x, c.z, 125)) continue; let s = m.s, h = -1.15, tilt = 0, face = Math.atan2(m.side * Math.cos(c.psi), -m.side * Math.sin(c.psi));
      if (m.runs) { const len = m.q.s1 - m.q.s0 - 8, w = mod(time * 4.2 + m.a * 30, len * 2), on = w < len; s = m.q.s0 + 4 + (on ? w : 2 * len - w); const e = track.sample(s); h = -0.55 + 0.16 * Math.abs(Math.sin(time * 8 + m.a)); face = e.psi + (on ? 0 : PI); }
      else { const v = mod(time + m.a, m.T), out = smoothstep(0, 0.35, v) * smoothstep(m.T * 0.6, m.T * 0.6 - 0.4, v); h = lerp(-1.15, 0.16, out); const shot = mod(v - 0.6, 0.9); if (out > 0.95) { tilt = shot < 0.2 ? -0.14 * (1 - shot / 0.2) : 0; m.gun = [m, shot]; if (shot < 0.3) { const p = P(s, trenchAt(track, m.q, s) - m.q.side * 3.2, h + 2.5); puffs.put(...p, 0.12 + shot * 1.3, m.a, m.a, 0, 0xf6e7c4); } up.push(m); } }
      const p = P(s, trenchAt(track, m.q, s) - (m.runs ? 0 : m.side * 0.85), h); this.troops[m.side > 0 ? 1 : 0].put(...p, 1, face, tilt);
    }
    // ---- what they send each other, over the road
    this.owed = Math.min(3, this.owed + dt * Math.min(16, up.length * 1.2)); while (this.owed >= 1) { this.owed--; if (this.tracers.length < 44 && up.length) this.tracers.push(this.throw(up[Math.floor(Math.random() * up.length)], 0.62, 5 + Math.random() * 4)); }
    this.eggs -= dt; if (this.eggs < 0 && up.length) { this.eggs = 0.9 + Math.random() * 1.3; this.shells.push(this.throw(up[Math.floor(Math.random() * up.length)], 2, 17 + Math.random() * 8)); }
    const bend = (q, f) => { const g = 1 - f; return [0, 1, 2].map((i) => g * g * q.a[i] + 2 * g * f * q.m[i] + f * f * q.b[i]); }, step = (list, done) => { for (let i = list.length - 1; i >= 0; i--) { const q = list[i]; q.t += dt; if (q.t >= q.T) { list.splice(i, 1); done?.(q); } } };
    step(this.tracers); step(this.shells, (q) => { this.dirt(...q.b, 16, 12); this.blooms.push({ p: q.b, t: 0, k: Math.random() * 99 }); this.cue?.('thud', q.b[0], q.b[2]); }); for (const q of this.tracers) { const p = bend(q, q.t / q.T), n = bend(q, Math.min(1, q.t / q.T + 0.05)), dx = n[0] - p[0], dy = n[1] - p[1], dz = n[2] - p[2]; shots.put(...p, [1, 1, 3], Math.atan2(dx, dz), -Math.atan2(dy, Math.hypot(dx, dz))); } for (const q of this.shells) this.bombs.put(...bend(q, q.t / q.T), 0.55, 0, q.t * 5);
    for (let i = this.blooms.length - 1; i >= 0; i--) { const q = this.blooms[i]; q.t += dt; if (q.t > 2.6) this.blooms.splice(i, 1); else this.boom(...q.p, q.t, 0.85, q.k); }
    for (const g of this.signs) { g.t += dt; const v = g.t < 0.16 ? (g.t / 0.16) * 1.18 : g.t < 0.26 ? 1.18 - 1.8 * (g.t - 0.16) : smoothstep(1.15, 0.85, g.t); g.s.visible = v > 0.02 && g.t < 1.15; g.s.scale.set(11 * v * g.k, 8.25 * v * g.k, 1); }
    for (const p of all) p.end();
  }
  /** Something fired from one trench to the other in a high arc. */
  throw(m, T, over) { const { track, P } = this, a = P(m.s, trenchAt(track, m.q, m.s) - m.side * 2.6, 2.5), s = m.s + (Math.random() - 0.5) * 34, c = track.sample(s), b = P(s, -m.side * (c.half + track.shoulder + 9 + Math.random() * 9), 0.4), top = c.y + track.rampLift(s) + over; return { a, b, m: [(a[0] + b[0]) / 2, 2 * top - (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], t: 0, T: T * (0.9 + Math.random() * 0.25) }; }
}
