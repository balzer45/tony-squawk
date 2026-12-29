// What the ten looks of the hangouts are written with. Each file in kits/ is one hangout, and nothing in it is used by another: its own shops, race board, cabinets, court, houses, trees, lamps, things to pick up, ground and wonder.
//   A drawer gets p, the brush, standing at the thing it draws, and o, its measures: hx, hz (0 = round), h. p(shape, color, x, y, z, sx, sy, sz, { rx, ry, rz, glow }).
import * as THREE from 'three';
import { ARC, HOLE, RIM } from '../party/hoops.js';
import { canvas, mesh, paint } from '../party/setkit.js';
import { merged } from '../render/gear.js';
import * as TSL from '../render/tsl/index.js';
import { ballKit } from '../party/hoopsSet.js';
import { cabinetName } from '../party/kinds.js';
import { GEO } from './bricks.js';
import { COURT_D, COURT_W } from './places.js';
import pond from './kits/pond.js';
import marsh from './kits/marsh.js';
import lagoon from './kits/lagoon.js';
import world from './kits/world.js';
import apex from './kits/apex.js';
import motel from './kits/motel.js';
import front from './kits/front.js';
import city from './kits/city.js';
import light from './kits/light.js';
import edge from './kits/edge.js';

export const KITS = { pond, marsh, lagoon, world, apex, motel, front, city, light, edge };
export const rnd = (n) => { const v = Math.sin(n * 91.7 + 2.3) * 43758.5; return v - Math.floor(v); };

/** Words in the lettering of the place. */
export function words(g, text, x, y, w, size, font, line = 1.08) { const L = text.split('\n'); let z = size; const set = () => { g.font = font.replace('$', z); }; set(); while (z > 14 && Math.max(...L.map((t) => g.measureText(t).width)) > w) { z -= 2; set(); } g.textAlign = 'center'; g.textBaseline = 'middle'; L.forEach((t, i) => g.fillText(t, x, y + (i - (L.length - 1) / 2) * z * line)); return z; }

/** The brush of a place: draws into bricks B, at x, z, turned. */
export function brush(S, B, kit, moves) {
  const F = new THREE.Matrix4(), stand = (x, y, z, turn = 0) => {
    const p = (shape, color, ...a) => { B.frame = F.makeRotationY(turn).setPosition(x, y, z); const o = typeof a.at(-1) === 'object' ? a.pop() : undefined; const [u = 0, v = 0, w = 0, sx = 1, sy = sx, sz = sx] = a; B.put(shape, color, u, v, w, sx, sy, sz, o); B.frame = null; return p; };
    p.x = x; p.z = z; p.turn = turn; p.S = S; p.kit = kit; p.rnd = rnd(x * 1.31 + z * 0.77); p.at = (u, v, w, t = 0) => stand(x + u * Math.cos(turn) + w * Math.sin(turn), y + v, z - u * Math.sin(turn) + w * Math.cos(turn), turn + t);
    /** A panel with writing. */
    p.sign = (text, u, v, w, wide, high, { bg = kit.ink, fg = kit.trim, ry = 0, rx = 0, art = null, size = 110, both = false } = {}) => {
      const W = 512, H = Math.max(40, Math.round((W * high) / wide)), map = canvas(W, H, (g) => { if (art) art(g, W, H); else { g.fillStyle = bg; g.fillRect(0, 0, W, H); } if (text) { g.fillStyle = fg; words(g, text, W / 2, H / 2 + 3, W - 44, Math.min(size, H * 0.72), kit.font); } }), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; S.scene.add(g);
      const m = mesh(g, new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map, side: both ? THREE.DoubleSide : THREE.FrontSide }), u, v, w, false); m.rotation.set(rx, ry, 0, 'YXZ'); return m; };
    /** A group that can move, in the same place. parts: bricks. f(group, t, dt), each frame. */
    p.part = (parts, u, v, w, f) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; S.scene.add(g); const m = mesh(g, blob(parts), stuff(kit), u, v, w); if (f) moves.push((t, dt) => f(m, t, dt)); return m; };
    p.move = (f) => { moves.push(f); return p; };
    p.glass = (shape, color, alpha, u, v, w, sx, sy = sx, sz = sx, turn2 = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; S.scene.add(g); const m = mesh(g, GEO[shape](), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: alpha, depthWrite: false, side: THREE.DoubleSide }), u, v, w, false); m.scale.set(sx, sy, sz); m.rotation.y = turn2; return m; };
    return p;
  };
  return stand;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), V = new THREE.Vector3(), W3 = new THREE.Vector3();
/** Many shapes in one: [shape, color, x, y, z, sx, sy, sz, { rx, ry, rz, glow }]. */
export function blob(parts) {
  return merged(parts.map(([shape, color, ...a]) => { const o = typeof a.at(-1) === 'object' ? a.pop() : {}, [x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx] = a, g = GEO[shape](); g.applyMatrix4(M.compose(V.set(x, y, z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), W3.set(sx, sy, sz))); return [color, g, o.glow]; }));
}
/** The same shapes as pure light, to be tinted one by one. */
export const lit = () => new THREE.MeshBasicMaterial({ vertexColors: true });
/** The stuff those are made of: painted, and what glows glows. */
export function stuff(kit, k = 1) {
  if (TSL.usable()) return TSL.kitStuff(kit.finish, k);   // painted, and what glows glows: the same aGlow the GLSL adds to the light
  const m = paint('#ffffff', { vertexColors: true, ...(kit.finish ?? {}) }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * ${(0.75 * k).toFixed(2)};`); }; m.customProgramCacheKey = () => `kit${k}`; return m;
}

/** The hoop of a place: its post and board come from the kit, the ring, the net and how they move from here. */
export function kitHoop(S, stand, kit) {
  const h = S.place.hoop, turn = Math.atan2(h.dx, h.dz), p = stand(h.x, 0, h.z, turn), K = kit.net; kit.skins.hoop(p, { rim: RIM }); const g = new THREE.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = turn; S.scene.add(g);
  mesh(g, new THREE.TorusGeometry(HOLE + 0.08, 0.07, K.sides ? 4 : 10, K.sides ?? 32).rotateX(Math.PI / 2), paint(K.rim, { emissive: K.rim, emissiveIntensity: 0.4 }), 0, RIM, 0); mesh(g, new THREE.BoxGeometry(0.3, 0.1, 0.32), paint(K.rim), 0, RIM, 0.82);
  const cord = canvas(256, 128, (q, w, H) => { q.clearRect(0, 0, w, H); q.strokeStyle = q.fillStyle = K.color; q.lineWidth = K.wide ?? 7; K.draw(q, w, H); }); cord.wrapS = THREE.RepeatWrapping;
  const net = mesh(g, new THREE.CylinderGeometry(HOLE + 0.06, HOLE * (K.taper ?? 0.62), K.long ?? 1.15, 20, 1, true).translate(0, -(K.long ?? 1.15) / 2, 0), new THREE.MeshBasicMaterial({ map: cord, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), 0, RIM, 0, false); let puff = 0;
  return { swish() { puff = 1; }, update(dt, t) { puff *= Math.exp(-3.4 * dt); net.scale.set(1 + 0.3 * puff * Math.sin(t * 19), 1 + 0.32 * puff * Math.cos(t * 16), 1 + 0.3 * puff * Math.sin(t * 19)); } };
}
/** The half court: painted by the kit, with the same lines everywhere, as those are the rules. */
export function kitCourt(S, stand, kit) {
  if (S.place.court[1] < -4000) return { hoop: { swish() {} }, update() {} };
  const [x, z] = S.place.court, k = 50, map = canvas(COURT_W * k, COURT_D * k, (g, W, H) => { const cx = W / 2, cz = H - 3.4 * k; g.save(); kit.court.paint(g, W, H, cx, cz, k); g.restore(); g.strokeStyle = kit.court.line; g.lineWidth = kit.court.wide ?? 9; g.setLineDash(kit.court.dash ?? []); g.save(); g.beginPath(); g.rect(0.4 * k, 0.4 * k, W - 0.8 * k, H - 0.8 * k); g.clip(); g.beginPath(); g.arc(cx, cz, ARC * k, 0, 7); g.stroke(); g.strokeRect(cx - 2.4 * k, cz - 5.6 * k, 4.8 * k, 9 * k); g.restore(); g.strokeRect(0.4 * k, 0.4 * k, W - 0.8 * k, H - 0.8 * k); });
  const m = mesh(S.scene, new THREE.PlaneGeometry(COURT_W, COURT_D).rotateX(-Math.PI / 2).rotateY(Math.PI), paint('#ffffff', { map, roughness: 0.6, ...(kit.court.finish ?? {}) }), x, 0.045, z); m.castShadow = false;
  const hoop = kitHoop(S, stand, kit), ball = ballKit(S.sim, S.scene, S, canvas(256, 128, kit.court.ball)); return { hoop, update(dt, t, view) { hoop.update(dt, t); ball.update(dt, t, view); } };
}
/** The arcade: one cabinet per party game, made and lettered the way the place does it. */
export function kitArcade(S, stand, kit) {
  S.place.cabinets.forEach((q, i) => {
    const p = stand(q.x, 0, q.z, q.turn), c = kit.cabinet; kit.skins.cabinet(p, { i }); const W = 280, H = Math.round((280 * c.h) / c.w);
    const label = cabinetName(q.id).replace('Flamingsketball', 'Flaming-\nsketball').split(' ').join('\n');
    p.sign('', 0, c.y, c.z, c.w, c.h, { rx: c.rx ?? 0, art: (g) => { g.scale(512 / W, (Math.max(40, Math.round((512 * c.h) / c.w))) / H); c.art(g, W, H, i); g.lineJoin = 'round'; g.fillStyle = c.fg; if (c.edge) { g.shadowColor = c.edge; g.shadowBlur = 0; g.shadowOffsetX = 3; g.shadowOffsetY = 3; } words(g, label, W / 2, H * (c.mid ?? 0.5), W * (c.wide ?? 0.86), 56, kit.font); } });
  });
}
