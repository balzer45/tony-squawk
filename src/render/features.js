// The parts a created flamingo can swap: tail, eyes, brows, beak, hair and face markings. With an empty form these build the standard bird.
import * as THREE from 'three';
import { lerp } from '../core/math.js';

const BALL = new THREE.SphereGeometry(1, 16, 12), LID = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), CONE = new THREE.ConeGeometry(1, 1, 10), PILL = new THREE.CapsuleGeometry(1, 2, 3, 8), PI = Math.PI;
/** Turns a slider into a number: mid when untouched, sliding to lo or hi at the ends. */
export const dial = (form) => (k, lo, hi, mid = 1) => { const v = form[k] ?? 0; return v < 0 ? lerp(mid, lo, -v) : lerp(mid, hi, v); };
const set = (m, p, s, r = [0, 0, 0]) => { m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); return m; };

export function buildTail(add, hull, form, D, pink, dark, trim) {
  const g = new THREE.Group(), k = D('tail', 0.55, 1.7); hull.add(g); g.position.set(0, 0.1, -0.5); g.scale.setScalar(k); g.rotation.x = D('tailUp', -0.55, 0.8, 0);
  const plume = (m, x, y, z, w, l, up, out) => set(add(BALL, m, g), [x, y, z], [w, 0.07, l], [up, out, 0]), kind = form.tailKind ?? 'short';
  if (kind === 'short') for (let i = -1; i <= 1; i++) plume(i ? dark : pink, i * 0.16, 0.02, -0.22, 0.13, 0.42, 0.45, i * -0.35);
  else if (kind === 'plume') for (let i = -1; i <= 1; i++) { plume(i ? dark : pink, i * 0.14, -0.04, -0.48, 0.11, 0.74, 0.1, i * -0.2); plume(trim, i * 0.29, -0.1, -1.05, 0.08, 0.2, 0.1, i * -0.2); }
  else if (kind === 'peacock') for (let i = -4; i <= 4; i++) { const a = i * 0.3, s = Math.sin(a), c = Math.cos(a); set(add(BALL, i % 2 ? dark : pink, g), [s * 0.5, c * 0.5, -0.2], [0.13, 0.52, 0.045], [-0.3, 0, -a]); set(add(BALL, trim, g), [s * 0.88, c * 0.88, -0.33], [0.09, 0.11, 0.05], [-0.3, 0, -a]); }
  else for (let i = 0; i < 9; i++) { const a = i * 0.62, r = 0.3 - i * 0.022; add(BALL, i % 2 ? dark : pink, g).position.set(0, 0.16 + Math.sin(a - PI / 2) * r + 0.12, -0.3 - Math.cos(a - PI / 2) * r); g.children.at(-1).scale.setScalar(0.13 - i * 0.008); }
}

export function buildFace(add, head, form, D, { plain, white, black, nib, mat }) {
  head.scale.setScalar(D('head', 0.72, 1.5)); const W = D('skullW', 0.78, 1.32), H = D('skullH', 0.8, 1.4), L = D('skullL', 0.8, 1.35); set(add(BALL, plain, head), [0, 0.17 * (H - 1) * 0.5, 0], [0.17 * W, 0.17 * H, 0.22 * L]);
  // The beak hangs from the front of the skull, so length, depth and droop all keep it attached.
  const b = new THREE.Group(), bw = D('beakW', 0.65, 1.6), bh = D('beakH', 0.7, 1.55), bl = D('beak', 0.6, 1.75), hook = D('hook', 0.55, 1.7); head.add(b); b.position.set(0, -0.02, 0.13 * L); b.rotation.x = D('beakUp', 0.45, -0.5, 0); b.scale.set(bw, bh, bl);
  set(add(new THREE.ConeGeometry(0.1, 0.34, 12), white, b), [0, -0.02, 0.17], [1, 1, 1], [PI / 2 + 0.25, 0, 0]); set(add(new THREE.ConeGeometry(0.085, 0.24, 12), nib, b), [0, -0.13 - 0.05 * (hook - 1), 0.33], [1, hook, 1 / Math.sqrt(bl)], [PI - 0.55 * D('hook', 1.3, 0.5), 0, 0]);
  const style = form.eyes ?? 'button', size = D('eye', 0.6, 1.75), pupil = D('pupil', 0.45, 1.5), lid = form.lid ?? 0, brow = form.brow ?? 0, tilt = form.browTilt ?? 0, y = 0.05 + D('eyeUp', -0.06, 0.07, 0), z = (0.09 + D('eyeGap', 0.05, -0.08, 0)) * L;
  // How far out the skull is at the eye, so eyes sit on the surface whatever its shape.
  const rim = (yy, zz) => Math.sqrt(Math.max(0.1, 1 - (yy / (0.17 * H)) ** 2 - (zz / (0.22 * L)) ** 2)) * 0.17 * W, x = rim(y, z) * 0.98, iris = form.cEye ? mat(form.cEye) : null, light = mat('#fffdf5');
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); head.add(e); e.position.set(s * (style === 'button' ? Math.max(x, 0.145 * W) : x * 0.86), y, z); e.rotation.y = s * 1.05; const r = style === 'button' ? 0.04 * size : 0.072 * size;   // each eye looks along its own +z
    const spot = (m, d, w, h = w, dx = 0, dy = 0) => set(add(BALL, m, e), [dx, dy, d * r], [w * r, h * r, 0.22 * r]);
    if (style === 'button') { add(BALL, iris ?? black, e).scale.setScalar(r); if (iris) spot(black, 0.86, 0.55 * pupil); }
    else {
      add(BALL, style === 'cat' ? iris ?? mat('#ffd21f') : light, e).scale.setScalar(r);
      if (style === 'cat') spot(black, 0.93, 0.17 * pupil, 0.72); else if (style === 'ring') { spot(iris ?? mat('#ff8416'), 0.84, 0.66); spot(black, 0.98, 0.36 * pupil); } else { spot(iris ?? black, 0.86, 0.6 * (iris ? 1 : pupil)); if (iris) spot(black, 0.99, 0.36 * pupil); }
      spot(light, 1.1, style === 'starry' ? 0.24 : 0.13, undefined, -s * 0.2 * r, 0.26 * r); if (style === 'starry') spot(light, 1.08, 0.13, undefined, s * 0.2 * r, -0.2 * r);
    }
    if (lid > 0.02) { const l = add(LID, plain, e); l.scale.setScalar(r * 1.12); l.rotation.x = lerp(-0.75, 0.42, lid); }
    if (brow > 0.02) { const t = 0.009 + 0.018 * brow, w = 0.03 + 0.012 * brow; set(add(PILL, form.cTuft ? mat(form.cTuft) : black, e), [0, r * 1.05 + 0.03 + t, r * 0.8], [t, w * Math.max(1, size ** 0.5), t * 0.9], [0, 0, PI / 2 + s * tilt * 0.6]); }
  }
  const mark = form.mark ?? 'none'; if (mark === 'none') return; const paint = (d) => mat(form.cMark ?? d), dab = (m, s, yy, zz, a, c, roll = 0, geo = BALL) => { const out = rim(yy, zz), g = add(geo, m, head); set(g, [s * out, yy, zz], [0.012, a, c]); g.rotation.set(roll, s * Math.atan2(-zz, 0.28), 0); return g; };
  const low = y - 0.075 * Math.max(1, size * 0.8), front = z + 0.03;
  for (const s of [-1, 1]) {
    if (mark === 'blush') dab(paint('#ff6b8f'), s, low - 0.005, front, 0.032, 0.045);
    else if (mark === 'freckles') { const m = paint('#8a3b1e'); for (const [a, c] of [[0, 0], [0.024, 0.026], [-0.02, 0.034], [0.012, -0.034], [-0.026, -0.014]]) dab(m, s, low + a * 0.8, front + c, 0.0095, 0.0095); }
    else if (mark === 'spot' && s > 0) dab(paint('#1c1a22'), s, low, front + 0.04, 0.014, 0.014);
    else if (mark === 'scar' && s > 0) { const m = paint('#fff0e6'); dab(m, s, y, z + 0.005, 0.12, 0.01, 0.3).position.x += 0.02 + 0.03 * size; for (const k of [-1, 1]) dab(m, s, y + k * 0.075, z + 0.005 + k * 0.022, 0.008, 0.03, 0.3).position.x += 0.012; }
    else if (mark === 'stripes') { const m = paint('#2f6bff'); for (const k of [0, 1]) dab(m, s, low - k * 0.034, front - 0.005, 0.0115, 0.07, 0.15); }
    else if (mark === 'tear' && s > 0) { const m = paint('#19b8ff'); dab(m, s, low - 0.012, front, 0.02, 0.016); dab(m, s, low + 0.01, front, 0.022, 0.007); }
    else if (mark === 'star') { const m = paint('#ffd21f'); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; dab(m, s, low - 0.008 + Math.cos(a) * 0.02, front + Math.sin(a) * 0.02, 0.026, 0.009, a); } }
  }
}

export function buildHair(add, head, form, D, m) {
  const kind = form.tuft ?? 'none'; if (kind === 'none') return; const g = new THREE.Group(), top = 0.17 * D('skullH', 0.8, 1.4) + 0.085 * (D('skullH', 0.8, 1.4) - 1); head.add(g); g.position.set(0, top - 0.02, 0); g.scale.setScalar(D('tuftSize', 0.65, 1.6)); const W = D('skullW', 0.78, 1.32), L = D('skullL', 0.8, 1.35);
  const lock = (p, s, r) => set(add(BALL, m, g), p, s, r), spike = (p, s, r) => set(add(CONE, m, g), p, s, r);
  if (kind === 'quiff') { lock([0, 0.05, 0.1], [0.12, 0.09, 0.12], [-0.5, 0, 0]); lock([0, 0.13, 0.13], [0.1, 0.1, 0.1]); lock([0, 0.19, 0.07], [0.07, 0.06, 0.1], [0.5, 0, 0]); lock([0, 0.02, -0.06], [0.14 * W, 0.05, 0.15 * L]); }
  else if (kind === 'mohawk') for (let i = 0; i < 7; i++) { const a = -0.75 + i * 0.36; spike([0, Math.cos(a) * 0.12 - 0.03, -Math.sin(a) * 0.19 * L], [0.036, 0.25 - Math.abs(i - 3) * 0.02, 0.06], [-a, 0, 0]); }
  else if (kind === 'afro') { lock([0, 0.15, -0.1], [0.27, 0.25, 0.25]); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 1 - (i / 13) * 1.15, r = Math.sqrt(1 - y * y * 0.98); lock([Math.sin(a) * r * 0.22, 0.17 + y * 0.2, -0.1 + Math.cos(a) * r * 0.2], [0.1, 0.1, 0.1]); } }
  else if (kind === 'spikes') for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9); spike([Math.sin(a) * r * 0.13 * W, 0.08 - r * 0.03, Math.cos(a) * r * 0.14 - 0.02], [0.038, 0.22, 0.038], [Math.cos(a) * r * 0.9, 0, -Math.sin(a) * r * 0.9]); }
  else if (kind === 'curl') for (let i = 0; i < 11; i++) { const a = i * 0.55, r = 0.085 - i * 0.0058; lock([0, 0.1 - Math.cos(a) * r, 0.03 + Math.sin(a) * r], [0.026, 0.026, 0.026]); }
  else if (kind === 'pom') { set(add(PILL, m, g), [0, 0.08, 0], [0.016, 0.05, 0.016]); lock([0, 0.22, 0], [0.095, 0.095, 0.095]); }
  else if (kind === 'bun') { lock([0, 0, -0.02], [0.155 * W, 0.06, 0.17 * L]); lock([0, 0.1, -0.06], [0.1, 0.09, 0.1]); }
  else if (kind === 'fringe') { lock([0, 0.0, -0.03], [0.175 * W, 0.075, 0.2 * L]); for (let i = -2; i <= 2; i++) lock([i * 0.055 * W, -0.035, 0.165 * L - Math.abs(i) * 0.02], [0.036, 0.075, 0.03], [-0.35, 0, i * 0.12]); }
  else if (kind === 'mullet') { lock([0, 0, -0.03], [0.18 * W, 0.075, 0.2 * L]); for (let i = -1; i <= 1; i++) lock([i * 0.075, -0.17, -0.2 * L], [0.065, 0.21, 0.055], [0.25, 0, i * 0.12]); }
  else if (kind === 'plumes') for (let i = -1; i <= 1; i++) { const h = i ? 0.2 : 0.27; lock([i * 0.055, h * 0.75, -0.06 - Math.abs(i) * 0.02], [0.034, h, 0.018], [-0.35, 0, -i * 0.3]); lock([i * 0.125, h * 1.58, -0.17], [0.046, 0.05, 0.03]); }
}
