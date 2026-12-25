// What Flock 'n' Roll looks like: the road, everything that moves on it, the shrimps, and the balls with a flamingo in each.
import * as THREE from 'three';
import { propMaterial } from '../render/psychedelia.js';
import { INK, Q, HIDE, canvas, deck, disc, many, mesh, paint, put, shrimpGeo } from './setkit.js';
import { BALL, barOf, fallen, heightOf, postAt, spotOf, swayOf } from './rollout.js';
import { WORLDS } from './rollLevels.js';

const CLASSIC = [['#8f7bf0', '#9d8bf4', '#ffd21f'], ['#ff8a5c', '#ff9a70', '#fff3d1'], ['#35b8a8', '#48c4b4', '#fff3d1']], CURVED = ['pipe', 'waves'];
const sign = (text) => canvas(1024, 144, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd21f'; let z = 104; do g.font = `${z}px "Arial Rounded MT Bold",system-ui`; while (g.measureText(text).width > w - 60 && (z -= 4) > 40); g.textAlign = 'center'; g.fillText(text, w / 2, 72 + z * 0.36); });
/** One plate, bent to the shape the rules use. The group it hangs in stands at the start of the plate and points along it. */
function plate(g, mats) {
  const bent = CURVED.includes(g.kind), geo = new THREE.BoxGeometry(g.w, 0.8, g.L, g.kind === 'pipe' ? 12 : 1, 1, bent ? 40 : 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getZ(i) + g.L / 2, v = p.getX(i); p.setY(i, heightOf(g, u, v) - g.y + (p.getY(i) > 0 ? 0 : -0.8)); p.setZ(i, u); } geo.computeVertexNormals(); const m = new THREE.Mesh(geo, mats); m.receiveShadow = true; return m;
}
/** A pipe along the edge of a plate, following its height. */
function rail(g, k, mat, lift = 0.75) { const pts = []; for (let i = 0; i <= 14; i++) { const u = 3 + ((g.L - 6) * i) / 14; pts.push(new THREE.Vector3((k * g.w) / 2, heightOf(g, u, (k * g.w) / 2) - g.y + lift, u)); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.16, 8), mat); m.castShadow = true; return m; }

export function rollSet(s, scene) {
  const cr = s.course, L = s.game.L, W = L && WORLDS[L.world], cols = W ? [W.deck, W.alt, W.deck] : CLASSIC, art = [0, 1, 2].map((i) => (W && i === 2 ? null : deck(...cols[i], 'waves'))); if (W) art[2] = art[0];
  const side = paint(INK), gold = paint('#ffd21f'), pink = paint('#ff2d86'), cream = paint('#fff3d1'), ice = paint('#dff4ff', { roughness: 0.12, metalness: 0.1 }), moves = [];
  for (const g of cr.segs) {
    const q = new THREE.Group(), top = g.kind === 'ice' ? ice : art[g.i % 3]; q.position.set(g.x, g.y, g.z); q.rotation.y = g.h; scene.add(q); if (g.kind !== 'crumble') q.add(plate(g, [side, side, top, side, side, side]));
    if (g.rail) for (const k of [-1, 1]) q.add(rail(g, k, gold));
    const flat = (geo, mat, x, u, lift = 0.03) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, heightOf(g, u, x) - g.y + lift, u); m.rotation.x = Math.atan(-g.m); q.add(m); return m; };
    if (g.jump) { flat(new THREE.BoxGeometry(g.w, 0.12, 1), gold, 0, g.L - 0.5); flat(new THREE.BoxGeometry(g.w * 0.8, 0.1, 0.4), cream, 0, g.L - 1.8); }
    if (g.kind === 'boost') { const arrow = new THREE.Shape(); arrow.moveTo(-1.7, -0.9); arrow.lineTo(0, 0.5); arrow.lineTo(1.7, -0.9); arrow.lineTo(1.7, 0.1); arrow.lineTo(0, 1.5); arrow.lineTo(-1.7, 0.1); const geo = new THREE.ShapeGeometry(arrow).rotateX(Math.PI / 2), mat = new THREE.MeshBasicMaterial({ color: '#5ff0df', side: THREE.DoubleSide }); for (let k = 0; k < 5; k++) flat(geo, mat, 0, g.L * (0.27 + 0.1 * k), 0.06); }
    if (g.kind === 'sway') moves.push((dt, t) => { const v = swayOf(g, s.time); q.position.set(g.x + g.cz * v, g.y, g.z - g.sx * v); });
    if (g.kind === 'spin') { const hub = flat(new THREE.CylinderGeometry(0.7, 0.9, 2.2, 20), pink, 0, g.L / 2, 1.1), bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 8.2, 6, 14).rotateX(Math.PI / 2), propMaterial(0.4, 0.5, 0.5)); hub.castShadow = bar.castShadow = true; bar.position.set(g.x + (g.sx * g.L) / 2, g.y + (g.m * g.L) / 2 + 1.5, g.z + (g.cz * g.L) / 2); scene.add(bar); moves.push(() => { bar.rotation.y = barOf(g, s.time).a; }); }
    if (g.kind === 'wind') for (const u of [0.3, 0.7]) { const k = -g.way, fan = new THREE.Group(), blades = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.18, 10, 32), pink); for (let a = 0; a < 4; a++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.12), cream); b.position.set(Math.sin((a * Math.PI) / 2) * 0.8, Math.cos((a * Math.PI) / 2) * 0.8, 0); b.rotation.set(0, 0.5, (-a * Math.PI) / 2, 'ZYX'); blades.add(b); } fan.add(ring, blades); fan.position.set(k * (g.w / 2 + 1.6), g.m * g.L * u + 2, g.L * u); fan.rotation.y = -k * Math.PI / 2; q.add(fan); moves.push((dt) => { blades.rotation.z += dt * (4 + 2.5 * Math.sin(s.time * 0.9 + g.ph)); }); }
  }
  // Tiles that fall: two abreast, a little apart so that you can see where one ends.
  const tiles = cr.crumbs.flatMap((c) => { const g = cr.segs[c.seg]; return Array.from({ length: c.n * 2 }, (_, i) => ({ g, u: ((Math.floor(i / 2) + 0.5) * g.L) / c.n, v: (i % 2 ? 1 : -1) * g.w * 0.25, w: g.w / 2 - 0.12, l: g.L / c.n - 0.12 })); }), slabs = tiles.length ? many(scene, new THREE.BoxGeometry(1, 0.7, 1), paint('#ffffff'), tiles.length) : null, warm = new THREE.Color('#ff7a3a'), tint = new THREE.Color();
  if (slabs) moves.push(() => { tiles.forEach((k, i) => { const f = fallen(s, i), t = s.time - (s.cracks[i] ?? -99), soon = t >= 0 && t < 0.9 ? t / 0.9 : 0, gone = f > 0 ? t - 0.9 : 0, y = heightOf(k.g, k.u, k.v) - 0.35 - soon * 0.12 - gone * gone * 11, z = f >= 1 && gone > 1.6 ? 0 : 1; put(slabs, i, k.g.x + k.g.sx * k.u + k.g.cz * k.v, y, k.g.z + k.g.cz * k.u - k.g.sx * k.v, k.w * z, z, k.l * z, Math.atan(-k.g.m) + gone * 0.6, k.g.h, 0); slabs.setColorAt(i, tint.set(cols[(i + (i >> 1)) & 1][0]).lerp(warm, soon)); }); slabs.instanceMatrix.needsUpdate = true; slabs.instanceColor.needsUpdate = true; });
  const chequer = paint('#ffffff', { map: canvas(256, 256, (c) => { for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { c.fillStyle = (a + b) & 1 ? INK : '#fff3d1'; c.fillRect(a * 32, b * 32, 32, 32); } }) });
  cr.pads.forEach((p, i) => { const g = disc(scene, p.r, i === cr.pads.length - 1 ? chequer : art[(i + 1) % 3], side); g.position.set(p.x, p.y - 0.015, p.z); g.scale.y = 0.4; });
  for (const p of cr.posts) { if (!p.swing) { mesh(scene, new THREE.CylinderGeometry(p.r * 0.8, p.r, 3, 20), propMaterial(p.x * 0.03, 0.6, 0.5), p.x, p.y + 1.4, p.z); continue; }
    const g = cr.segs[p.seg], gate = new THREE.Group(), H = 9; gate.position.set(p.x, p.y, p.z); gate.rotation.y = g.h; for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, H + 3, 12), pink); c.position.set(k * (g.w / 2 + 0.7), H / 2 - 1.5, 0); c.castShadow = true; gate.add(c); } const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, g.w + 1.4, 12).rotateZ(Math.PI / 2), pink); beam.position.y = H; beam.castShadow = true; const arm = new THREE.Group(), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1, 10).translate(0, -0.5, 0), cream), head = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 2.3, 24).rotateZ(Math.PI / 2), propMaterial(0.15, 0.6, 0.5)); head.castShadow = rod.castShadow = true; arm.position.y = H; arm.add(rod, head); gate.add(beam, arm); scene.add(gate);
    moves.push(() => { const v = postAt(p, cr, s.time).v, a = Math.atan2(v, H - 1.7), len = Math.hypot(v, H - 1.7); arm.rotation.z = a; rod.scale.y = len; head.position.y = -len; }); }
  const e = cr.pads.at(-1), arch = new THREE.Group(); arch.position.set(e.x, e.y, e.z); arch.rotation.y = cr.segs.at(-1).h; for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 8, 14), propMaterial(0.2, 0.5, 0.5)); c.position.set(k * 6, 4, 0); arch.add(c); } const flag = new THREE.Mesh(new THREE.BoxGeometry(13, 1.8, 0.3), new THREE.MeshBasicMaterial({ map: sign('HOME ROOST') })); flag.position.y = 8.4; flag.rotation.y = Math.PI; arch.add(flag); scene.add(arch);
  const count = (gold2) => Math.max(1, cr.shrimp.filter((f) => f.gold === gold2).length), food = { false: many(scene, shrimpGeo(), paint('#ff8f7a', { emissive: '#ff5a3a', emissiveIntensity: 0.25 }), count(false)), true: many(scene, shrimpGeo(), paint('#ffd21f', { emissive: '#c98a00', emissiveIntensity: 0.5, metalness: 0.3 }), count(true)) };
  const balls = s.birds.map((b) => { const g = new THREE.Group(), glass = new THREE.Mesh(new THREE.SphereGeometry(BALL, 28, 20), new THREE.MeshStandardMaterial({ color: b.color, transparent: true, opacity: 0.2, roughness: 0.1, depthWrite: false })), spin = new THREE.Group(), band = paint(b.color); for (const a of [0, Math.PI / 2]) { const r = new THREE.Mesh(new THREE.TorusGeometry(BALL * 1.005, 0.07, 8, 48), band); r.rotation.y = a; r.castShadow = true; spin.add(r); } g.add(glass, spin); scene.add(g); return { g, spin }; }), ax = new THREE.Vector3();
  return { update(dt, t, view) {
    view.forEach((v, i) => { const b = balls[i]; b.g.position.set(v.x, v.y + BALL, v.z); const sp = Math.hypot(v.vx, v.vz); if (sp > 0.2 && dt && s.phase !== 'countdown') b.spin.quaternion.premultiply(Q.setFromAxisAngle(ax.set(v.vz / sp, 0, -v.vx / sp), (sp * dt) / BALL)); }); for (const f of moves) f(dt, t);
    const n = { false: 0, true: 0 }; cr.shrimp.forEach((f, i) => { const m = food[f.gold], k = n[f.gold]++, away = s.time - (s.eaten[i] ?? -99); if (away < 1.2) { m.setMatrixAt(k, HIDE); return; } const p = spotOf(s, f), z = (f.gold ? 1.5 : 1.15) * Math.min(1, (away - 1.2) * 4); put(m, k, p.x, p.y + Math.sin(t * 2 + i) * 0.15, p.z, z, z, z, 0.3, t * 1.6 + i, 0.4); }); for (const k in food) food[k].instanceMatrix.needsUpdate = true;
  } };
}

const box = new THREE.Vector3();
/** How small a flamingo has to be to stay inside its ball whatever it does: every pose is tried once, and the point that sticks out farthest decides. Its feet stand on the inside of the glass. */
export function fitBall(model, poses) {
  let k = 1; for (const pose of poses) { pose(); model.root.updateMatrixWorld(true); const o = new THREE.Vector3().setFromMatrixPosition(model.root.matrixWorld); model.root.traverse((m) => { const p = m.geometry?.attributes?.position; if (!p || !m.visible || m.isSprite || m.isPoints || m.userData.trail) return; const step = Math.max(1, Math.floor(p.count / 160)); for (let i = 0; i < p.count; i += step) { if (m.isSkinnedMesh) m.getVertexPosition(i, box); else box.fromBufferAttribute(p, i); box.applyMatrix4(m.matrixWorld).sub(o); k = Math.min(k, inside(box)); } }); } return k;
}
/** The largest scale at which a point stays within the glass, with the bird's origin FOOT above the bottom of the ball. */
export const FOOT = 0.42;
export function inside(p, R = BALL - 0.12) { const c = BALL - FOOT, a = p.x * p.x + p.y * p.y + p.z * p.z; if (a < 1e-6) return 1; const h = p.y * c, d = h * h - a * (c * c - R * R); return d <= 0 ? 1 : (h + Math.sqrt(d)) / a; }
