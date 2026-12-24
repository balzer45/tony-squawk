// The parts a created flamingo can swap: tail, eyes, brows, beak, hair and face markings. With an empty form these build the standard bird.
import * as THREE from 'three';
import { lerp } from '../core/math.js';

const BALL = new THREE.SphereGeometry(1, 16, 12), LID = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), CONE = new THREE.ConeGeometry(1, 1, 10), PILL = new THREE.CapsuleGeometry(1, 2, 3, 8), PI = Math.PI;
/** How much further than its ordinary end a slider goes when pushed all the way, where the usual 1.8 would tear the bird apart. */
const WILD = { skullW: 1.35, skullH: 1.35, skullL: 1.35, neckBase: 1.25, neckTop: 1.4, neckBend: 1.4, neckW: 1.6, leg: 1.7, stance: 1.5, bib: 1.3, toes: 1.5, web: 1.5, beakW: 1.6, beakH: 1.6, eyeH: 1.3, wings: 1.7 };
/** Turns a slider into a number: mid when untouched, lo or hi at 1, and from there to 2 well past it. Angles and offsets (mid 0) roughly double. */
export const dial = (form) => (k, lo, hi, mid = 1) => {
  const v = form[k] ?? 0, a = Math.abs(v), end = v < 0 ? lo : hi; if (a <= 1) return lerp(mid, end, a);
  return end * lerp(1, mid === 0 ? 2 : end > mid ? WILD[k] ?? 1.8 : k === 'leg' ? 0.6 : 0.5, a - 1);
};
const set = (m, p, s, r = [0, 0, 0]) => { m.position.set(...p); m.scale.set(...s); m.rotation.set(...r); return m; };

export function buildTail(add, hull, form, D, pink, dark, trim) {
  const g = new THREE.Group(), k = D('tail', 0.55, 1.7); hull.add(g); g.position.set(0, 0.1, -0.5); g.scale.set(k * D('tailW', 0.55, 1.7), k, k); g.rotation.x = D('tailUp', -0.55, 0.8, 0);
  const plume = (m, x, y, z, w, l, up, out) => set(add(BALL, m, g), [x, y, z], [w, 0.07, l], [up, out, 0]), kind = form.tailKind ?? 'short';
  if (kind === 'short') for (let i = -1; i <= 1; i++) plume(i ? dark : pink, i * 0.16, 0.02, -0.22, 0.13, 0.42, 0.45, i * -0.35);
  else if (kind === 'plume') for (let i = -1; i <= 1; i++) { plume(i ? dark : pink, i * 0.14, -0.04, -0.48, 0.11, 0.74, 0.1, i * -0.2); plume(trim, i * 0.29, -0.1, -1.05, 0.08, 0.2, 0.1, i * -0.2); }
  else if (kind === 'peacock') for (let i = -4; i <= 4; i++) { const a = i * 0.3, s = Math.sin(a), c = Math.cos(a); set(add(BALL, i % 2 ? dark : pink, g), [s * 0.5, c * 0.5, -0.2], [0.13, 0.52, 0.045], [-0.3, 0, -a]); set(add(BALL, trim, g), [s * 0.88, c * 0.88, -0.33], [0.09, 0.11, 0.05], [-0.3, 0, -a]); }
  else if (kind === 'fork') for (const s of [-1, 1]) { plume(pink, s * 0.1, 0.02, -0.3, 0.12, 0.44, 0.25, s * -0.15); plume(dark, s * 0.27, 0.08, -0.78, 0.085, 0.52, 0.18, s * -0.42); plume(trim, s * 0.47, 0.17, -1.2, 0.045, 0.2, 0.18, s * -0.42); }
  else if (kind === 'fan') for (let i = -5; i <= 5; i++) { const a = i * 0.27, s = Math.sin(a), c = Math.cos(a); set(add(BALL, i % 2 ? pink : dark, g), [s * 0.36, c * 0.36 - 0.05, -0.16], [0.11, 0.4, 0.05], [-0.25, 0, -a]); set(add(BALL, trim, g), [s * 0.68, c * 0.68 - 0.05, -0.25], [0.105, 0.045, 0.045], [-0.25, 0, -a]); }
  else if (kind === 'puff') { set(add(BALL, trim, g), [0, 0.12, -0.24], [0.21, 0.21, 0.21]); for (let i = 0; i < 8; i++) { const a = i * 2.4, y = 0.8 - i * 0.22, r = Math.sqrt(Math.max(0, 1 - y * y)); set(add(BALL, i % 2 ? pink : trim, g), [Math.sin(a) * r * 0.16, 0.12 + y * 0.16, -0.26 + Math.cos(a) * r * 0.16], [0.11, 0.11, 0.11]); } }
  else if (kind === 'ribbon') for (let i = -1; i <= 1; i++) for (let j = 0; j < 6; j++) plume([pink, trim, dark][(i + 1 + j) % 3], i * (0.1 + j * 0.05), 0.08 + Math.sin(j * 1.15 + i) * 0.09, -0.15 - j * 0.23, 0.075, 0.16, Math.cos(j * 1.15 + i) * -0.5, i * -0.12);
  else for (let i = 0; i < 9; i++) { const a = i * 0.62, r = 0.3 - i * 0.022; add(BALL, i % 2 ? dark : pink, g).position.set(0, 0.16 + Math.sin(a - PI / 2) * r + 0.12, -0.3 - Math.cos(a - PI / 2) * r); g.children.at(-1).scale.setScalar(0.13 - i * 0.008); }
}

/** Paint on the back. Every mark lies on the egg the body is made of: a is how far round from the top, z how far along. */
export function buildCoat(add, hull, kind, m) {
  const on = (a, z, w, l, roll = 0, geo = BALL, thick = 0.02, out = 1) => { const k = Math.sqrt(Math.max(0.05, 1 - (z / 0.68) ** 2)) * out, x = Math.sin(a) * 0.42 * k, y = Math.cos(a) * 0.44 * k, g = add(geo, m, hull); g.position.set(x, y, z); g.up.set(0, 0, 1); g.scale.set(w, thick, l); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x / 0.176, y / 0.194, z / 0.462).normalize()); g.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), roll)); return g; };
  if (kind === 'speckles') for (let i = 0; i < 18; i++) { const r = 0.028 + 0.012 * (i % 3); on(Math.sin(i * 2.4) * 1.15, -0.5 + i * 0.053, r, r * 1.3); }
  else if (kind === 'saddle') { on(0, -0.02, 0.3, 0.34, 0, BALL, 0.075, 0.96); }
  else if (kind === 'stripes') for (let i = 0; i < 5; i++) for (let j = -3; j <= 3; j++) on(j * 0.33, -0.42 + i * 0.19, 0.075, 0.034);
  else if (kind === 'chevrons') for (let i = 0; i < 4; i++) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) on(s * (0.13 + j * 0.27), -0.3 + i * 0.2 - j * 0.07, 0.07, 0.03, s * 0.5);
  else if (kind === 'stars') for (const [a, z, k] of [[0, 0.22, 1], [-0.75, 0.02, 0.8], [0.75, 0.02, 0.8], [0, -0.24, 0.85], [-0.8, -0.36, 0.6], [0.8, -0.36, 0.6]]) for (let j = 0; j < 3; j++) on(a, z, 0.125 * k, 0.034 * k, (j * PI) / 3 + 0.5);
  else if (kind === 'flowers') for (const [a, z, k] of [[0, 0.18, 1], [-0.85, -0.02, 0.9], [0.85, -0.02, 0.9], [0, -0.3, 0.9]]) for (let j = 0; j < 5; j++) { const w = (j * PI * 2) / 5; on(a + (Math.sin(w) * 0.085 * k) / 0.42, z + Math.cos(w) * 0.085 * k, 0.052 * k, 0.052 * k); }
  else if (kind === 'spine') for (let i = 0; i < 6; i++) set(add(CONE, m, hull), [0, 0.44 * Math.sqrt(1 - ((0.32 - i * 0.16) / 0.68) ** 2) + 0.04, 0.32 - i * 0.16], [0.045, 0.2 - Math.abs(i - 2) * 0.025, 0.07], [-0.6, 0, 0]);
}
/** Feathers on one wing, which lies along -z from the shoulder. Both sides are covered, so a spread wing shows them too. */
export function buildWing(add, arm, kind, m, tip, main) {
  const f = (mm, y, z, w, h, l, rx = 0) => set(add(BALL, mm, arm), [0, y, z], [w, h, l], [rx, 0, 0]);
  if (kind === 'layered') { f(m, -0.14, -0.3, 0.096, 0.13, 0.34, 0.1); f(main, -0.02, -0.2, 0.105, 0.13, 0.28); f(m, 0.05, -0.12, 0.11, 0.07, 0.18); }
  else if (kind === 'long') for (let i = 0; i < 4; i++) f(i % 2 ? tip : m, -0.06 - i * 0.06, -0.8 + i * 0.05, 0.045, 0.045, 0.34 - i * 0.03, 0.08 * i);
  else if (kind === 'barred') for (let i = 0; i < 3; i++) f(m, -0.1, -0.08 - i * 0.17, 0.12 - i * 0.012, 0.21 - i * 0.02, 0.045);
  else if (kind === 'spotted') for (const [y, z, k] of [[0.02, -0.2, 1], [-0.16, -0.14, 0.8], [-0.12, -0.34, 1.1], [0, -0.42, 0.7], [-0.2, -0.46, 0.8]]) f(m, y, z, 0.125, 0.06 * k, 0.06 * k);
  else if (kind === 'shoulder') f(m, 0, -0.06, 0.112, 0.15, 0.2);
  else if (kind === 'fringed') for (let i = 0; i < 6; i++) f(i % 2 ? m : tip, -0.3, -0.05 - i * 0.12, 0.02, 0.1, 0.045, 0.35);
}

export function buildFace(add, head, form, D, { plain, white, black, nib, mat, simple = false }) {
  head.scale.setScalar(D('head', 0.72, 1.5)); const W = D('skullW', 0.78, 1.32), H = D('skullH', 0.8, 1.4), L = D('skullL', 0.8, 1.35); set(add(BALL, plain, head), [0, 0.17 * (H - 1) * 0.5, 0], [0.17 * W, 0.17 * H, 0.22 * L]);
  // The beak hangs from the front of the skull, so length, depth and droop all keep it attached.
  const b = new THREE.Group(), bw = D('beakW', 0.65, 1.6), bh = D('beakH', 0.7, 1.55), bl = D('beak', 0.6, 1.75), hook = D('hook', 0.55, 1.7); head.add(b); b.position.set(0, -0.02 + D('beakAt', -0.045, 0.05, 0), 0.13 * L); b.rotation.x = D('beakUp', 0.45, -0.5, 0); b.scale.set(bw, bh, bl);
  set(add(new THREE.ConeGeometry(0.1, 0.34, 12), white, b), [0, -0.02, 0.17], [1, 1, 1], [PI / 2 + 0.25, 0, 0]); const tipK = D('nib', 0.7, 1.4), bendK = form.beakBend ?? 0; set(add(new THREE.ConeGeometry(0.085, 0.24, 12), form.bill === 'solid' ? white : nib, b), [0, -0.13 - 0.05 * (hook - 1), 0.33], [tipK, hook * tipK, tipK / Math.sqrt(bl)], [PI - 0.55 * D('hook', 1.3, 0.5), 0, 0]);
  if (bendK) set(add(BALL, white, b), [0, bendK > 0 ? 0.035 + 0.02 * bendK : -0.075, bendK > 0 ? 0.17 : 0.2], [0.055, 0.035 + 0.03 * Math.abs(bendK), 0.12], [0.3, 0, 0]);   // Roman: a bump on the bridge. Dished: weight under it
  if (form.bill && !simple) {
    if (form.bill === 'band' || form.bill === 'bands') for (const z of form.bill === 'band' ? [0.17] : [0.11, 0.2]) set(add(BALL, nib, b), [0, -0.02 - (z - 0.17) * 0.26, z], [0.108 - z * 0.27, 0.108 - z * 0.27, 0.016], [0.25, 0, 0]);
    else if (form.bill === 'bridge') set(add(BALL, nib, b), [0, 0.032, 0.16], [0.03, 0.02, 0.13], [0.42, 0, 0]);
    else if (form.bill === 'freckled') for (let i = 0; i < 8; i++) { const z = 0.08 + i * 0.022, a = (i % 2 ? 1 : -1) * (0.5 + (i % 3) * 0.35), q = 0.103 - z * 0.27; set(add(BALL, nib, b), [Math.sin(a) * q, -0.02 - (z - 0.17) * 0.26 + Math.cos(a) * q, z], [0.011, 0.011, 0.011]); }
  }
  if (form.jaw) set(add(new THREE.ConeGeometry(0.075, 0.26, 10), white, b), [0, -0.115 - 0.02 * form.jaw, 0.13 + 0.05 * form.jaw], [1, 0.8 + 0.5 * form.jaw, 0.6], [PI / 2 + 0.5, 0, 0]);
  if (form.nostril && !simple) for (const s of [-1, 1]) set(add(BALL, black, b), [s * 0.062, 0.015, 0.13], [0.012, 0.009 + 0.011 * form.nostril, 0.016 + 0.02 * form.nostril], [0.4, s * 0.25, 0]);
  if (form.cheeks) for (const s of [-1, 1]) { const c = form.cheeks; set(add(BALL, plain, head), [s * 0.1 * W, -0.06, 0.085 * L], [0.05 + 0.05 * c, 0.05 + 0.045 * c, 0.06 + 0.04 * c]); }
  if (form.chin) { const c = form.chin; set(add(BALL, plain, head), [0, -0.13 * H, 0.05 * L], [0.09 + 0.03 * c, 0.04 + 0.05 * c, 0.09 + 0.03 * c]); if (c > 0.5) set(add(BALL, plain, head), [0, -0.13 * H - 0.05 * c, 0.0], [0.1, 0.05, 0.09]); }
  const style = form.eyes ?? 'button', size = D('eye', 0.6, 1.75), pupil = Math.min(1.7, D('pupil', 0.45, 1.5)), lid = Math.min(1, form.lid ?? 0) + Math.max(0, (form.lid ?? 0) - 1) * 0.3, brow = form.brow ?? 0, tilt = form.browTilt ?? 0, y = 0.05 + D('eyeUp', -0.06, 0.07, 0), z = (0.09 + D('eyeGap', 0.05, -0.08, 0)) * L;
  // How far out the skull is at the eye, so eyes sit on the surface whatever its shape.
  const rim = (yy, zz) => Math.sqrt(Math.max(0.1, 1 - (yy / (0.17 * H)) ** 2 - (zz / (0.22 * L)) ** 2)) * 0.17 * W, x = rim(y, z) * 0.98, iris = form.cEye ? mat(form.cEye) : null, light = mat('#fffdf5'), lids = form.cLid ? mat(form.cLid) : plain, shadow = form.bags && !simple ? mat('#7a3f6a') : null, browM = form.cBrow || form.cTuft ? mat(form.cBrow ?? form.cTuft) : black;
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); head.add(e); e.position.set(s * (style === 'button' ? Math.max(x, 0.145 * W) : x * 0.86), y, z); e.rotation.set(0, s * 1.05, s * 0.45 * (form.eyeTilt ?? 0)); e.scale.y = D('eyeH', 0.62, 1.4); const r = style === 'button' ? 0.04 * size : 0.072 * size;   // each eye looks along its own +z
    const gaze = 0.3 * Math.max(-1.6, Math.min(1.6, form.pupilUp ?? 0)) * r, spot = (m, d, w, h = w, dx = 0, dy = 0) => set(add(BALL, m, e), [dx, dy + gaze, d * r * (gaze ? 0.97 : 1)], [w * r, h * r, 0.22 * r]);
    if (style === 'button') { add(BALL, iris ?? black, e).scale.setScalar(r); if (iris) spot(black, 0.86, 0.55 * pupil); }
    else {
      add(BALL, style === 'cat' ? iris ?? mat('#ffd21f') : style === 'robot' ? mat('#5a6070') : style === 'goat' ? iris ?? mat('#d99a2b') : style === 'owl' ? iris ?? mat('#ffc61a') : light, e).scale.setScalar(style === 'owl' ? r * 1.18 : r);
      if (style === 'cat') spot(black, 0.93, 0.17 * pupil, 0.72); else if (style === 'goat') spot(black, 0.93, 0.66, 0.2 * pupil); else if (style === 'owl') { spot(light, 0.94, 0.86); spot(iris ?? mat('#ffc61a'), 1.0, 0.72); spot(black, 1.1, 0.46 * pupil); }
      else if (style === 'heart') { const m = iris ?? mat('#ff2f5f'), k = 0.3 * Math.sqrt(pupil); for (const q of [-1, 1]) set(add(BALL, m, e), [q * k * 0.62 * r, k * 0.35 * r + gaze, 0.95 * r], [k * 0.78 * r, k * 1.25 * r, 0.2 * r], [0, 0, q * -0.62]); }
      else if (style === 'hypno') { for (const [k, w] of [[0, 0.78], [1, 0.58], [2, 0.38], [3, 0.18]]) spot(k % 2 ? light : iris ?? black, 0.8 + k * 0.075, w); }
      else if (style === 'robot') { set(add(new THREE.TorusGeometry(0.72, 0.16, 6, 18), light, e), [0, 0, 0.62 * r], [r, r, r]); spot(iris ?? mat('#ff3b3b'), 0.92, 0.5 * pupil); } else if (style === 'ring') { spot(iris ?? mat('#ff8416'), 0.84, 0.66); spot(black, 0.98, 0.36 * pupil); } else { spot(iris ?? black, 0.86, 0.6 * (iris ? 1 : pupil)); if (iris) spot(black, 0.99, 0.36 * pupil); }
      if (style !== 'hypno' && style !== 'robot') spot(light, style === 'owl' ? 1.24 : 1.1, style === 'starry' ? 0.24 : 0.13, undefined, -s * 0.2 * r, 0.26 * r); if (style === 'starry') spot(light, 1.08, 0.13, undefined, s * 0.2 * r, -0.2 * r);
    }
    if (lid > 0.02) { const l = add(LID, lids, e); l.scale.setScalar(r * (style === 'owl' ? 1.3 : 1.12)); l.rotation.x = lerp(-0.75, 0.42, lid); }
    if (form.bags && !simple) for (const k of form.bags > 0.6 ? [0, 1] : [0]) set(add(new THREE.TorusGeometry(1, 0.13, 5, 12, PI * 0.8), lids === plain ? shadow : lids, e), [0, -0.012 * k, r * (0.42 - 0.1 * k)], [r * (1.02 + 0.14 * k), r * (0.9 + 0.35 * form.bags + 0.14 * k), r], [0, 0, PI * 1.1]);
    if (form.lash && !simple) for (let k = 0; k < 4; k++) { const a = PI / 2 - s * (0.95 - k * 0.42), l = r * (0.45 + 0.75 * form.lash); set(add(CONE, black, e), [Math.cos(a) * (r + l * 0.35), Math.sin(a) * (r + l * 0.35), r * 0.45], [0.008 + 0.005 * form.lash, l, 0.008], [0.35, 0, a - PI / 2]); }
    if (brow > 0.02) { const t = 0.009 + 0.018 * brow, w = (0.03 + 0.012 * brow) * D('browW', 0.6, 1.5); set(add(PILL, browM, e), [0, r * 1.05 + 0.03 + t + D('browUp', -0.022, 0.05, 0), r * 0.8], [t, w * Math.max(1, size ** 0.5), t * 0.9], [0, 0, PI / 2 + s * tilt * 0.6]); }
  }
  const mark = form.mark ?? 'none'; if (mark === 'none') return; const paint = (d) => mat(form.cMark ?? d), dab = (m, s, yy, zz, a, c, roll = 0, geo = BALL) => { const out = rim(yy, zz), g = add(geo, m, head); set(g, [s * out, yy, zz], [0.012, a, c]); g.rotation.set(roll, s * Math.atan2(-zz, 0.28), 0); return g; };
  const low = y - 0.075 * Math.max(1, size * 0.8), front = z + 0.03;
  if (mark === 'moustache') { const m = paint('#3a2418'); for (const s of [-1, 1]) for (const [x0, y0, z0, w, h, a] of [[0.055, -0.055, 0.12, 0.06, 0.03, -0.25], [0.12, -0.05, 0.075, 0.045, 0.022, 0.35], [0.155, -0.025, 0.05, 0.022, 0.018, 0.9]]) set(add(BALL, m, b), [s * x0 * W, y0, z0 * L], [w, h, 0.026], [0, s * 0.5, s * a]); return; }
  if (mark === 'goatee') { const m = paint('#3a2418'); for (const [y0, w, h] of [[-0.17, 0.055, 0.055], [-0.24, 0.04, 0.065], [-0.31, 0.022, 0.05]]) set(add(BALL, m, head), [0, y0, 0.12 * L], [w, h, w * 0.8]); return; }
  if (mark === 'sun') { const m = paint('#ffc61a'), up = 0.1 * H, out = 0.22 * L * Math.sqrt(Math.max(0.1, 1 - (up / (0.17 * H)) ** 2)); set(add(BALL, m, head), [0, up, out], [0.034, 0.034, 0.012], [-0.5, 0, 0]); for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; set(add(BALL, m, head), [Math.sin(a) * 0.056, up + Math.cos(a) * 0.05, out - Math.cos(a) * 0.026], [0.007, 0.02, 0.008], [-0.5, 0, -a]); } return; }
  for (const s of [-1, 1]) {
    if (mark === 'heart') { const m = paint('#ff2f5f'); for (const q of [-1, 1]) dab(m, s, low - 0.004, front + q * 0.013, 0.031, 0.0165, q * 0.6); }
    else if (mark === 'bolt') { const m = paint('#ffe93d'); dab(m, s, low + 0.026, front - 0.004, 0.032, 0.012, 0.5); dab(m, s, low, front, 0.0105, 0.03, 0.25); dab(m, s, low - 0.028, front + 0.004, 0.032, 0.0105, 0.5); }
    else if (mark === 'clown') { dab(paint('#e0243a'), s, low, front, 0.036, 0.036); const m = mat('#19b8ff'); for (const q of [-1, 1]) dab(m, s, y + q * (0.085 + 0.03 * size), z, 0.03, 0.011); }
    else if (mark === 'whiskers') { const m = paint('#fff3d1'); for (const k of [-1, 0, 1]) set(add(CONE, m, head), [s * (0.15 + 0.05) * W, low + 0.002 + k * 0.024, front + 0.03], [0.006, 0.2, 0.006], [0, s * -0.5, s * (-PI / 2 + k * 0.2)]); }
    else if (mark === 'mask') { const m = paint('#1c1a22'); const g = dab(m, s, y + 0.002, z, 0.075 + 0.022 * size, 0.115); g.scale.x = 0.02; g.position.x -= s * 0.006; dab(m, s, y + 0.02, z - 0.13, 0.035, 0.08); }
    else if (mark === 'blush') dab(paint('#ff6b8f'), s, low - 0.005, front, 0.032, 0.045);
    else if (mark === 'freckles') { const m = paint('#8a3b1e'); for (const [a, c] of [[0, 0], [0.024, 0.026], [-0.02, 0.034], [0.012, -0.034], [-0.026, -0.014]]) dab(m, s, low + a * 0.8, front + c, 0.0095, 0.0095); }
    else if (mark === 'spot' && s > 0) dab(paint('#1c1a22'), s, low, front + 0.04, 0.014, 0.014);
    else if (mark === 'scar' && s > 0) { const m = paint('#fff0e6'); dab(m, s, y, z + 0.005, 0.12, 0.01, 0.3).position.x += 0.02 + 0.03 * size; for (const k of [-1, 1]) dab(m, s, y + k * 0.075, z + 0.005 + k * 0.022, 0.008, 0.03, 0.3).position.x += 0.012; }
    else if (mark === 'stripes') { const m = paint('#2f6bff'); for (const k of [0, 1]) dab(m, s, low - k * 0.034, front - 0.005, 0.0115, 0.07, 0.15); }
    else if (mark === 'tear' && s > 0) { const m = paint('#19b8ff'); dab(m, s, low - 0.012, front, 0.02, 0.016); dab(m, s, low + 0.01, front, 0.022, 0.007); }
    else if (mark === 'star') { const m = paint('#ffd21f'); for (let k = 0; k < 5; k++) { const a = (k / 5) * PI * 2; dab(m, s, low - 0.008 + Math.cos(a) * 0.02, front + Math.sin(a) * 0.02, 0.026, 0.009, a); } }
  }
}

export function buildHair(add, head, form, D, m) {
  const kind = form.tuft ?? 'none'; if (kind === 'none') return; const g = new THREE.Group(), top = 0.17 * D('skullH', 0.8, 1.4) + 0.085 * (D('skullH', 0.8, 1.4) - 1); head.add(g); g.position.set(0, top - 0.02 - 0.03 * Math.abs(form.tuftAt ?? 0), D('tuftAt', -0.08, 0.07, 0)); g.rotation.x = D('tuftTilt', -0.6, 0.6, 0); g.scale.setScalar(D('tuftSize', 0.65, 1.6)); const W = D('skullW', 0.78, 1.32), L = D('skullL', 0.8, 1.35);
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
  else if (kind === 'pigtails') { lock([0, 0, -0.02], [0.17 * W, 0.065, 0.19 * L]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) lock([s * (0.18 * W + 0.02 + i * 0.022), 0.01 - i * 0.075, -0.05 - i * 0.012], [0.052 - i * 0.006, 0.062, 0.052 - i * 0.006]); }
  else if (kind === 'buns') { lock([0, 0, -0.02], [0.165 * W, 0.06, 0.18 * L]); for (const s of [-1, 1]) { lock([s * 0.12 * W, 0.09, -0.02], [0.08, 0.075, 0.08]); lock([s * 0.12 * W, 0.155, -0.02], [0.045, 0.03, 0.045]); } }
  else if (kind === 'beehive') for (let i = 0; i < 6; i++) lock([0, 0.0 + i * 0.075, -0.03 - i * 0.012], [(0.19 - i * i * 0.0052) * W, 0.062, (0.2 - i * i * 0.0052) * L]);
  else if (kind === 'bowl') { lock([0, 0.005, 0], [0.2 * W, 0.085, 0.225 * L]); set(add(new THREE.TorusGeometry(1, 0.17, 6, 20).rotateX(PI / 2), m, g), [0, -0.035, 0], [0.19 * W, 0.2, 0.215 * L]); }
  else if (kind === 'flattop') { lock([0, 0, -0.01], [0.17 * W, 0.07, 0.19 * L]); set(add(new THREE.CylinderGeometry(1.08, 0.95, 1, 14), m, g), [0, 0.09, -0.01], [0.155 * W, 0.17, 0.17 * L]); }
  else if (kind === 'locs') { lock([0, 0.01, -0.02], [0.175 * W, 0.07, 0.195 * L]); for (let i = 0; i < 9; i++) { const a = PI + (i / 8 - 0.5) * 3.5, n = 3 + (i % 2); for (let j = 0; j < n; j++) lock([Math.sin(a) * (0.17 + 0.012 * j) * W, -0.03 - j * 0.085, Math.cos(a) * (0.19 + 0.012 * j) * L], [0.026, 0.055, 0.026]); } }
  else if (kind === 'wave') { lock([0, 0.01, -0.05], [0.175 * W, 0.085, 0.2 * L], [0.1, 0, 0]); lock([0.03, 0.08, 0.08], [0.14, 0.075, 0.12], [-0.35, 0, -0.25]); lock([0.09, 0.075, 0.17], [0.085, 0.05, 0.075], [0.35, 0, -0.55]); lock([0.145, 0.015, 0.18], [0.045, 0.055, 0.04]); }
  else if (kind === 'comb') for (let i = 0; i < 5; i++) { const a = -0.75 + i * 0.42, h = [0.075, 0.105, 0.12, 0.105, 0.08][i]; lock([0, Math.cos(a) * 0.1 + h * 0.45 - 0.05, -Math.sin(a) * 0.18 * L], [0.03, h, 0.052], [-a * 0.8, 0, 0]); }
  else if (kind === 'flame') for (let i = 0; i < 8; i++) { const a = i * 2.4, r = Math.sqrt(i / 8), h = 0.42 - r * 0.2; spike([Math.sin(a) * r * 0.12 * W, h * 0.42 - 0.02, Math.cos(a) * r * 0.13 - 0.05 - h * 0.12], [0.062, h, 0.062], [-0.35 + Math.cos(a) * r * 0.35, 0, -Math.sin(a) * r * 0.4]); }
  else if (kind === 'palm') { const trunk = add.mat('#8a5a2a'); for (let i = 0; i < 4; i++) set(add(new THREE.CylinderGeometry(0.8, 1, 1, 8), trunk, g), [0, 0.04 + i * 0.065, -0.012 * i], [0.034 - i * 0.003, 0.072, 0.034 - i * 0.003], [-0.12, 0, 0]); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2, s = Math.sin(a), c = Math.cos(a); lock([s * 0.12, 0.3, c * 0.12 - 0.05], [0.032, 0.014, 0.125], [0.28, a, 0]); lock([s * 0.25, 0.235, c * 0.25 - 0.05], [0.026, 0.012, 0.075], [0.85, a, 0]); } }
  else if (kind === 'crest') for (let i = -3; i <= 3; i++) { const a = i * 0.33, h = 0.17 - Math.abs(i) * 0.012; lock([Math.sin(a) * h * 1.15, Math.cos(a) * h * 1.05, -0.07], [0.038, h, 0.018], [-0.25, 0, -a]); lock([Math.sin(a) * h * 2.05, Math.cos(a) * h * 1.95, -0.1], [0.03, 0.03, 0.018]); }
  else if (kind === 'plumes') for (let i = -1; i <= 1; i++) { const h = i ? 0.2 : 0.27; lock([i * 0.055, h * 0.75, -0.06 - Math.abs(i) * 0.02], [0.034, h, 0.018], [-0.35, 0, -i * 0.3]); lock([i * 0.125, h * 1.58, -0.17], [0.046, 0.05, 0.03]); }
}
