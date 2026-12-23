// How a golf ball flies, bounces, rolls and drops. Pure: the same step moves the real balls and the ones the caddy tries out in its head.
//   o, a ball: { x, y, z, vx, vy, vz, mode: rest | fly | roll | cup | wet, t, bite, curve, hit, sx, sz }. sx and sz: the last dry ground it touched.
import { clamp } from '../core/math.js';
import { CUP, FLAG, LIES, MILL, SEA, blows, shut } from './golfCourse.js';

const hyp = Math.hypot, D2R = Math.PI / 180;
export const PULL = 16, RAD = 0.16;
/** far: metres through the air with a full swing on level ground. bite: how much a landing slows it down. */
export const CLUBS = [
  { name: 'Driver', far: 82, loft: 25, bite: 0 }, { name: '3 wood', far: 71, loft: 28, bite: 0.05 }, { name: '5 iron', far: 60, loft: 33, bite: 0.12 }, { name: '7 iron', far: 50, loft: 39, bite: 0.2 },
  { name: '9 iron', far: 40, loft: 45, bite: 0.3 }, { name: 'Pitching wedge', far: 29, loft: 51, bite: 0.42 }, { name: 'Sand wedge', far: 18, loft: 58, bite: 0.5 },
  { name: 'Putter, 25 m', putt: 25 }, { name: 'Putter, 12 m', putt: 12 }, { name: 'Putter, 5 m', putt: 5 },
];
export const PUTT = 7, SPOONS = CLUBS.length;
export const newBall = (x, y, z) => ({ x, y, z, vx: 0, vy: 0, vz: 0, mode: 'rest', t: 0, bite: 0, curve: 0, hit: 0, sx: x, sz: z, trees: 0, flag: false, near: 99 });
/** How far a club goes for this bird from this ground, in metres through the air. */
export function reachOf(S, club, lie, H, boost = 1) {
  const C = CLUBS[club]; if (C.putt) return C.putt; const L = LIES[lie], soft = L.hit >= 1 ? 1 : 1 - (1 - L.hit) / S.rough ** 1.6, wedge = lie === 'sand' && C.loft > 50 ? 0.92 : soft, off = club === 0 && lie !== 'tee' ? 0.84 : 1; return (C.far * (1 + (S.dash - 1) * 0.26) * wedge * off * boost) / H.grav;
}
/** Sends the ball off. power 0 to 1, err: -1 to 1 for how badly timed, spin: -1 back to 1 top. */
export function strike(o, H, S, { view, club, power, err = 0, spin = 0, lie, boost = 1 }) {
  const C = CLUBS[club], wild = err * (LIES[lie].wild ?? 1) / (0.6 + 0.4 * S.steady); o.t = 0; o.hit = 0; o.trees = 0; o.flag = false; o.near = 99; o.curve = 0;
  if (C.putt) { const a = view + wild * 0.05, v = Math.sqrt(2 * LIES.green.drag * C.putt * Math.max(0.01, power)); Object.assign(o, { mode: 'roll', vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 0, bite: 0 }); return o; }
  const a = view + wild * 0.13, up = C.loft * D2R, far = reachOf(S, club, lie, H, boost) * Math.max(0.03, power) * (1 - 0.12 * Math.abs(err)), v = Math.sqrt((far * PULL * H.grav) / Math.sin(2 * up)); Object.assign(o, { mode: 'fly', y: o.y + 0.02, vx: Math.sin(a) * Math.cos(up) * v, vz: Math.cos(a) * Math.cos(up) * v, vy: Math.sin(up) * v, bite: clamp(C.bite * S.grip ** 0.7 - spin * 0.45, -0.35, 0.92), curve: wild * 0.16 }); return o;
}
/** One step of dt seconds. env: { t: the clock, wind: { x, z }, tell(type, data), ghost: true while the caddy is only thinking }. */
export function ballStep(o, H, env, dt) {
  if (o.mode !== 'fly' && o.mode !== 'roll') return; const tell = env.tell, px = o.x, py = o.y, pz = o.z, t = env.t ?? 0; o.t += dt; const pin = H.pin;
  if (o.mode === 'fly') {
    const w = env.wind, v = hyp(o.vx, o.vz), g = PULL * H.grav; if (w && v > 1) { o.vx += w.x * 0.26 * dt; o.vz += w.z * 0.26 * dt; } if (o.curve && !o.hit) { const k = o.curve * dt * 1.6; [o.vx, o.vz] = [o.vx + o.vz * k, o.vz - o.vx * k]; }
    o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt - 0.5 * g * dt * dt; o.vy -= g * dt;
    for (let i = 0; i < H.rings.length; i++) { const [rx, ry, rz, r] = H.rings[i]; if ((pz - rz) * (o.z - rz) <= 0 && !(o.trees & (1 << (20 + i)))) { const u = (rz - pz) / (o.z - pz || 1); if (hyp(px + (o.x - px) * u - rx, py + (o.y - py) * u - ry) < r) { o.trees |= 1 << (20 + i); o.vx *= 1.22; o.vz *= 1.22; o.vy = Math.max(o.vy, 5); tell?.('hoop', { x: rx, y: ry, z: rz }); } } }
    for (const [x, z, p, q] of H.geysers) if (blows([x, z, p, q], t) && !env.ghost && hyp(o.x - x, o.z - z) < 1.5 && o.y < H.height(x, z) + 9) o.vy += 44 * dt;
    if (o.y > H.top + 9) return; for (const q of H.trees) { const d = hyp(o.x - q.x, o.z - q.z); if (d < q.r && Math.abs(o.y - q.y - q.h) < q.r * 0.8) { if (o.leaf !== q) { o.leaf = q; o.vx *= 0.34; o.vz *= 0.34; o.vy *= 0.4; o.curve = 0; tell?.('leaf', { x: o.x, y: o.y, z: o.z }); } break; } }
    if (H.mill) mill(o, H, t, px, pz, env); const near = hyp(o.x - pin.x, o.z - pin.z); if (!o.flag && near < 0.42 && o.y > pin.y && o.y < pin.y + FLAG) { o.flag = true; o.vx *= 0.16; o.vz *= 0.16; o.curve = 0; tell?.('flag', { x: pin.x, y: o.y, z: pin.z }); }
    if (o.y > H.top) return; if (H.edge(o.x, o.z) > 0) { if (o.y < SEA) { o.mode = 'wet'; tell?.('wet', { x: o.x, y: SEA, z: o.z }); } return; }
    const h = H.height(o.x, o.z); if (o.y > h + RAD) return; const lie = H.lie(o.x, o.z); if (lie === 'water') { o.mode = 'wet'; o.y = h; tell?.('wet', { x: o.x, y: h + 0.8, z: o.z }); return; } if (o.y < h - 2.5 && py < h - 2.5) { o.vx *= -0.4; o.vz *= -0.4; o.x = px; o.z = pz; return; }   // into the cliff from the side
    o.y = h + RAD; if (near < CUP * 1.15 && !env.nocup) { o.mode = 'cup'; tell?.('cup', {}); return; } o.sx = o.x; o.sz = o.z;
    for (const [x, z, r, lift, kx, kz] of H.pads) if (hyp(o.x - x, o.z - z) < r) { const s = Math.max(9, hyp(o.vx, o.vz)); o.vy = lift; o.vx = o.vx * 0.55 + kx * 16; o.vz = o.vz * 0.55 + kz * 16; const n = hyp(o.vx, o.vz); if (n > s) { o.vx *= s / n; o.vz *= s / n; } o.bite = 0.3; o.hit++; tell?.('boing', { x, y: h, z }); return; }
    const L = LIES[lie], [gx, gz] = H.slope(o.x, o.z), m = hyp(gx, 1, gz), nx = -gx / m, ny = 1 / m, nz = -gz / m, vn = o.vx * nx + o.vy * ny + o.vz * nz; tell?.(lie === 'sand' ? 'sand' : 'land', { x: o.x, y: h, z: o.z, q: clamp(-vn / 16, 0, 1) }); let up = Math.max(0, -vn) * L.up; const keep = L.keep * (o.hit ? 1 - 0.3 * Math.max(0, o.bite) : 1 - o.bite); o.hit++; o.curve = 0; if (o.hit > 12) up = 0;
    o.vx = (o.vx - vn * nx) * keep; o.vz = (o.vz - vn * nz) * keep; o.vy = (o.vy - vn * ny) * keep; if (up < 1.5) { o.mode = 'roll'; o.vy = 0; } else { o.vx += nx * up; o.vy += ny * up; o.vz += nz * up; } return;
  }
  // rolling: the slope pulls, the grass holds
  const lie = H.lie(o.x, o.z), v = hyp(o.vx, o.vz); if (lie === 'sea') { o.mode = 'fly'; o.vy = 0; return; } if (lie === 'water') { o.mode = 'wet'; tell?.('wet', { x: o.x, y: H.height(o.x, o.z) + 0.8, z: o.z }); return; }
  const [gx, gz] = H.slope(o.x, o.z), pull = PULL * H.grav, ax = -gx * pull, az = -gz * pull, drag = LIES[lie].drag * (H.grav < 1 ? 0.7 : 1); o.sx = o.x; o.sz = o.z; let push = false;
  for (const [x, z, a, b, r, k] of H.strips) { const dx = o.x - x, dz = o.z - z, c = Math.cos(r), s = Math.sin(r); if (Math.abs(dx * c - dz * s) < a && Math.abs(dx * s + dz * c) < b) { push = true; o.vx += (Math.sin(r) * k - o.vx) * Math.min(1, 5 * dt); o.vz += (Math.cos(r) * k - o.vz) * Math.min(1, 5 * dt); if (!(o.trees & (1 << 30))) { o.trees |= 1 << 30; tell?.('zoom', { x: o.x, y: o.y, z: o.z }); } } }
  if (!push) { if (v < 0.16 + drag * dt && hyp(ax, az) < drag) { o.vx = o.vz = 0; o.mode = 'rest'; return; } const k = v > 1e-5 ? Math.max(0, 1 - (drag * dt) / v) : 0; o.vx = o.vx * k + ax * dt; o.vz = o.vz * k + az * dt; } if (o.t > 16 && !push) { o.vx = o.vz = 0; o.mode = 'rest'; return; }
  o.x += o.vx * dt; o.z += o.vz * dt; o.y = H.height(o.x, o.z) + RAD;
  for (const [x, z, p, q] of H.geysers) if (!env.ghost && blows([x, z, p, q], t) && hyp(o.x - x, o.z - z) < 1.5) { o.mode = 'fly'; o.vy = 15; o.hit = 1; o.bite = 0.2; const n = hyp(o.vx, o.vz) || 1; o.vx = (o.vx / n) * Math.max(n, 9); o.vz = (o.vz / n) * Math.max(n, 9); tell?.('whoosh', { x, y: o.y, z }); return; }
  for (const [x, z, X, Z, a] of H.pipes) if (hyp(o.x - x, o.z - z) < 1.15) { o.x = X; o.z = Z; o.y = H.height(X, Z) + 1.2; o.mode = 'fly'; o.vx = Math.sin(a) * 7; o.vz = Math.cos(a) * 7; o.vy = 4; o.hit = 2; o.bite = 0.3; tell?.('pipe', { x, z, X, Z }); return; }
  for (const q of H.trees) if (o.leaf !== q && hyp(o.x - q.x, o.z - q.z) < 0.5) { const nx = (o.x - q.x) * 2, nz = (o.z - q.z) * 2, n = o.vx * nx + o.vz * nz; if (n < 0) { o.vx = (o.vx - 1.8 * n * nx) * 0.6; o.vz = (o.vz - 1.8 * n * nz) * 0.6; tell?.('leaf', { x: o.x, y: o.y, z: o.z }); } }
  if (H.mill) mill(o, H, t, px, pz, env);
  // the cup: whatever passes over it slowly enough drops, a little too fast and it catches the lip
  const dx = o.x - px, dz = o.z - pz, L2 = dx * dx + dz * dz || 1e-9, u = clamp(((pin.x - px) * dx + (pin.z - pz) * dz) / L2, 0, 1), d = hyp(px + dx * u - pin.x, pz + dz * u - pin.z), s = hyp(o.vx, o.vz); if (d < o.near) o.near = d; if (env.nocup) return; if (d < CUP * (env.wide ?? 1)) { if (s < 6.4 * (1 - 0.45 * (d / CUP) ** 2)) { o.mode = 'cup'; tell?.('cup', {}); } else if (d < CUP * 0.8 && !(o.trees & (1 << 29))) { o.trees |= 1 << 29; const side = Math.sign((pin.x - px) * o.vz - (pin.z - pz) * o.vx) || 1, a = side * 0.35, c = Math.cos(a), q = Math.sin(a); [o.vx, o.vz] = [(o.vx * c + o.vz * q) * 0.72, (o.vz * c - o.vx * q) * 0.72]; tell?.('lip', {}); } }
}
function mill(o, H, t, px, pz, env) {
  const [x, z, r] = H.mill, c = Math.cos(r), s = Math.sin(r), at = (X, Z) => [(X - x) * c - (Z - z) * s, (X - x) * s + (Z - z) * c], [u, v] = at(o.x, o.z); if (Math.abs(u) > MILL.w || Math.abs(v) > MILL.d || o.y > H.height(x, z) + 7) return; const [a, b] = at(px, pz); if (Math.abs(a) < MILL.w && Math.abs(b) < MILL.d) { if (Math.abs(u) > MILL.door && Math.abs(a) <= MILL.door) { o.x = px; const U = -(o.vx * c - o.vz * s) * 0.5, V = o.vx * s + o.vz * c; o.vx = U * c + V * s; o.vz = -U * s + V * c; } return; }
  if (Math.abs(u) < MILL.door && o.y < H.height(o.x, o.z) + 2 && Math.abs(b) >= MILL.d && (env.ghost || !shut(t))) return; let U = o.vx * c - o.vz * s, V = o.vx * s + o.vz * c; if (Math.abs(b) >= MILL.d) V *= -0.5; else U *= -0.5; o.vx = U * c + V * s; o.vz = -U * s + V * c; o.x = px; o.z = pz; env.tell?.('clunk', { x: o.x, y: o.y, z: o.z });
}
