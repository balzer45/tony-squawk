// What a driver sees from the seat: dash, wheel, switches, cage or halo, belts and padding, and instruments that really read the car. Built only for the player who looks out of it.
import * as THREE from 'three';
import { merged } from '../render/gear.js';
import { CARS } from './cars.js';
import { Q } from '../render/quality.js';

const { PI, sin, cos, min, max, round, abs, floor, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), at = (g, x, y, z) => g.translate(x, y, z), FONT = '"Arial Narrow",Arial,sans-serif';
/** A bar between two points. */
const bar = (a, b, r, n = 12) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = rod(r, r, d.length(), n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); return g.translate(m.x, m.y, m.z); };
const hose = (pts, r, n = 28) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 9);
/** A slab with rounded corners, lying in the x-y plane. */
const slab = (w, h, d, r = 0.02, bevel = 0.004) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5 }); g.deleteAttribute('uv'); return g.translate(0, 0, -d / 2); };
const knob = (r, h, color, tip = '#ffffff') => (x, y, z) => [['#0e0f13', at(rod(r * 1.25, r * 1.35, 0.006, 20).rotateX(PI / 2), x, y, z)], [color, at(rod(r * 0.86, r, h, 14).rotateX(PI / 2), x, y, z - h / 2)], [tip, at(box(r * 0.22, r * 0.9, 0.002), x, y + r * 0.35, z - h - 0.001)]];

class Screen {
  constructor(w, h, W, H, glow = true) { this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h; this.g = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 4; this.t.generateMipmaps = false; this.t.minFilter = THREE.LinearFilter; this.m = new THREE.Mesh(new THREE.PlaneGeometry(W, H).rotateY(PI), glow ? new THREE.MeshBasicMaterial({ map: this.t, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: this.t, roughness: 0.7, transparent: true })); }
  done() { this.t.needsUpdate = true; }
}
const text = (g, s, x, y, size, color = '#fff', align = 'center', weight = 700) => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.fillStyle = color; g.fillText(s, x, y); };
const time = (t) => (t > 0 ? `${t >= 60 ? `${floor(t / 60)}:` : ''}${(t % 60).toFixed(2).padStart(t >= 60 ? 5 : 1, '0')}` : '--.--');
const heatColor = (t, best) => (t < best - 30 ? '#4aa8ff' : t < best + 12 ? '#3fe07a' : t < best + 28 ? '#ffd21f' : '#ff4a3a');

/** What the gauges show, worked out in one place: the same numbers for both cars, for the screen in the corner, and for the tests. */
export function readings(b, kind) { const c = CARS[kind], grand = kind === 'grand', speed = (b.speed ?? 0) * (grand ? 3.6 : 2.23694); return { speed: round(speed), unit: grand ? 'km/h' : 'mph', needle: clamp(speed / (grand ? 380 : 220), 0, 1), rpm: b.rpm ?? 0, rev: clamp((b.rpm ?? 0) / (grand ? 13000 : 10000), 0, 1), gear: b.gear < 1 || ((b.speed ?? 0) < 0.5 && (b.thr ?? 0) < 0.05) ? 'N' : `${b.gear}`, shift: clamp(((b.rpm ?? 0) / c.red - 0.8) / 0.18, 0, 1) }; }

/** A round gauge with numbers and a needle. */
function dial(g, x, y, r, { from = 0, to, step, small, value, red = Infinity, name, unit }) {
  const a0 = PI * 0.75, a1 = PI * 2.25, ang = (v) => a0 + (a1 - a0) * clamp((v - from) / (to - from), 0, 1); g.fillStyle = '#07080b'; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); g.lineWidth = r * 0.045; g.strokeStyle = '#8b909c'; g.stroke();
  for (let v = from; v <= to + 1e-6; v += small) { const a = ang(v), big = abs(v / step - round(v / step)) < 1e-6, q = big ? 0.78 : 0.86; g.strokeStyle = v >= red ? '#ff4038' : '#f3efe6'; g.lineWidth = big ? r * 0.032 : r * 0.014; g.beginPath(); g.moveTo(x + cos(a) * r * q, y + sin(a) * r * q); g.lineTo(x + cos(a) * r * 0.93, y + sin(a) * r * 0.93); g.stroke(); if (big) text(g, `${v}`, x + cos(a) * r * 0.62, y + sin(a) * r * 0.62 + r * 0.06, r * 0.17, v >= red ? '#ff6a60' : '#f3efe6'); }
  text(g, name, x, y - r * 0.24, r * 0.13, '#a9adb8'); if (unit) text(g, unit, x, y + r * 0.86, r * 0.14, '#a9adb8'); const a = ang(value); g.strokeStyle = '#ff5a2a'; g.lineWidth = r * 0.05; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - cos(a) * r * 0.16, y - sin(a) * r * 0.16); g.lineTo(x + cos(a) * r * 0.84, y + sin(a) * r * 0.84); g.stroke(); g.lineCap = 'butt'; g.fillStyle = '#23252d'; g.beginPath(); g.arc(x, y, r * 0.1, 0, PI * 2); g.fill();
}
function stockDash(S, b, s) {
  const g = S.g, R = readings(b, 'stock'), W = 896, H = 384; g.fillStyle = '#0b0c10'; g.fillRect(0, 0, W, H); dial(g, 176, 200, 162, { to: 10, step: 1, small: 0.5, value: R.rpm / 1000, red: 9, name: 'RPM ×1000' }); dial(g, W - 176, 200, 162, { to: 220, step: 40, small: 10, value: R.speed, name: 'SPEED', unit: 'MPH' });
  g.fillStyle = '#14161d'; g.fillRect(356, 14, 184, 356); text(g, R.gear, 400, 98, 100, R.shift > 0.9 ? '#ff5a4a' : '#fff'); text(g, `${R.speed}`, 485, 82, 58, '#ffe27a'); text(g, 'MPH', 485, 104, 18, '#8f95a3'); const row = (n, v, y, c = '#fff') => { text(g, n, 368, y, 22, '#8f95a3', 'left'); text(g, v, 530, y, 27, c, 'right'); };
  row('WATER', `${round((b.water ?? 88) * 1.8 + 32)}°F`, 142, b.water > 118 ? '#ff5a4a' : '#7ff5c0'); row('FUEL', b.left2 ? `${floor(b.left2)} laps` : `${round((b.fuel ?? 1) * 100)}%`, 176, b.fuel < 0.12 ? '#ff5a4a' : '#ffe27a'); row('POS', `${b.place} / ${s.birds.length}`, 210); row('LAP', `${clamp((b.lap ?? 0) + 1, 1, s.laps ?? 1)} / ${s.laps ?? 1}`, 244); row('LAST', time(b.last), 308); const D = max(...(b.dent ?? [0])), left = round((1 - max(...(b.tires ?? [0]))) * 100); if (D > 0.08) row('DAMAGE', D > 0.5 ? 'HEAVY' : D > 0.25 ? 'MEDIUM' : 'LIGHT', 342, '#ff6a60'); else row('TIRES', b.flat?.some((q) => q) ? 'FLAT' : `${max(0, left)}%`, 342, left < 30 ? '#ff6a60' : '#c79dff'); S.done();
}
function grandScreen(S, b, s) {
  const g = S.g, R = readings(b, 'grand'), W = 512, H = 300; g.fillStyle = b.boosting ? '#1a0c26' : '#050609'; g.fillRect(0, 0, W, H); for (let i = 0; i < 24; i++) { const on = i / 24 < R.rev; g.fillStyle = on ? (i > 21 ? '#c050ff' : i > 17 ? '#ff4038' : '#3fe07a') : '#1a1c24'; g.fillRect(12 + i * 20.4, 8, 17, 16); }
  text(g, R.gear, W / 2, 158, 142, R.shift > 0.9 ? '#ff5a4a' : '#fff'); text(g, `${R.speed}`, 88, 92, 62, '#ffe27a'); text(g, 'KM/H', 88, 116, 19, '#8f95a3'); text(g, `P${b.place}`, 424, 88, 54, '#fff'); text(g, `LAP ${clamp((b.lap ?? 0) + 1, 1, s.laps ?? 1)}/${s.laps ?? 1}`, 424, 116, 22, '#8f95a3'); text(g, time(b.last), 88, 158, 32, '#fff'); text(g, 'LAST', 88, 178, 16, '#8f95a3'); text(g, b.gap ? `+${b.gap.toFixed(1)}` : 'LEAD', 424, 158, 32, '#7ff5c0'); text(g, 'AHEAD', 424, 178, 16, '#8f95a3');
  g.fillStyle = '#1a1c24'; g.fillRect(12, 196, 488, 26); g.fillStyle = b.boosting ? '#d070ff' : '#ffd21f'; g.fillRect(12, 196, 488 * clamp(b.store ?? 0, 0, 1), 26); text(g, `BATTERY ${round((b.store ?? 0) * 100)}%`, W / 2, 216, 20, '#000'); [0, 1, 2, 3].forEach((i) => { const x = 14 + i * 74, t = b.heats?.[i] ?? 80, left = clamp(1 - (b.tires?.[i] ?? 0), 0.04, 1); g.fillStyle = '#6a6d78'; g.fillRect(x, 234, 66, 54); g.fillStyle = b.flat?.[i] ? '#ff2020' : heatColor(t, 100); g.fillRect(x, 234 + 54 * (1 - left), 66, 54 * left); text(g, ['FL', 'FR', 'RL', 'RR'][i], x + 33, 253, 17, '#0a0b0e'); text(g, `${round(t)}°`, x + 33, 279, 25, '#0a0b0e'); });
  text(g, b.wing > 0.5 ? 'STRAIGHT' : 'CORNER', 404, 256, 25, b.wing > 0.5 ? '#3fe07a' : '#8f95a3'); text(g, b.over ? 'OVERTAKE OK' : `FUEL ${round((b.fuel ?? 1) * 100)}%`, 404, 285, 22, b.over ? '#ff8aff' : '#ffe27a'); S.done();
}
/** The mirror: road, sky and every car behind, where it really is. bias: which side the glass looks to, + is left. */
function mirror(S, me, view, birds, bias, sky) {
  const g = S.g, W = S.c.width, H = S.c.height, hz = H * 0.4, foc = H * (bias ? 1.7 : 1.25), lean = bias * W * 0.3; let q = g.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, sky[0]); q.addColorStop(1, sky[1]); g.fillStyle = q; g.fillRect(0, 0, W, hz); g.fillStyle = '#54704a'; g.fillRect(0, hz, W, H - hz); const mid = W / 2 + lean, d = me.d ?? 0; g.fillStyle = '#5c5e64'; g.beginPath(); g.moveTo(mid - 3, hz); g.lineTo(mid + 3, hz); g.lineTo(mid + (7 - d * -1) * foc / 3, H); g.lineTo(mid - (7 - d) * foc / 3, H); g.fill();
  const S1 = sin(me.psi), C1 = cos(me.psi), L = []; for (const o of view) { const b = birds[o.id]; if (o.id === me.id || b.gone) continue; const dx = o.x - me.x, dz = o.z - me.z, f = -(dx * S1 + dz * C1), l = dx * C1 - dz * S1; if (f > 2.5 && f < 160 && abs(l) < f * 1.6 + 4) L.push([f, l, b]); } L.sort((a, b) => b[0] - a[0]);
  for (const [f, l, b] of L) { const k = foc / f, x = mid - l * k, w = 1.9 * k, h = 1.25 * k, y = hz + 1.05 * k; g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - w * 0.55, y - h * 0.08, w * 1.1, h * 0.14); g.fillStyle = b.car?.a ?? '#fff'; g.fillRect(x - w / 2, y - h * 0.62, w, h * 0.52); g.fillStyle = '#1c2530'; g.fillRect(x - w * 0.34, y - h, w * 0.68, h * 0.4); g.fillStyle = '#fff6d0'; g.fillRect(x - w * 0.45, y - h * 0.48, w * 0.2, h * 0.12); g.fillRect(x + w * 0.25, y - h * 0.48, w * 0.2, h * 0.12); g.fillStyle = '#101014'; g.fillRect(x - w * 0.5, y - h * 0.16, w * 0.18, h * 0.16); g.fillRect(x + w * 0.32, y - h * 0.16, w * 0.18, h * 0.16); }
  S.done();
}
function labels(list, w, h, W, H, back = null) { const S = new Screen(w, h, W, H, false), g = S.g; if (back) { g.fillStyle = back; g.fillRect(0, 0, w, h); } for (const [t, x, y, size, c] of list) text(g, t, x, y, size, c ?? '#e8e8ee'); S.done(); return S; }

function stockParts(tint) {
  const P = [], G = [], X = 0.36, black = '#121317', grey = '#2a2c34', alu = '#a9adb6', cage = '#c9ccd4', foam = '#1b1c22', red = '#c8313a';
  // dash: a folded metal panel with a padded hood over the instruments
  P.push([black, at(slab(1.62, 0.2, 0.03, 0.03).rotateX(-0.12), 0, 0.77, 0.53)], ['#17181d', at(box(1.66, 0.022, 0.2), 0, 0.878, 0.6)], [grey, at(slab(0.56, 0.255, 0.05, 0.03).rotateX(0.16), X, 0.875, 0.475)], ['#0c0d10', at(slab(0.58, 0.018, 0.13, 0.008), X, 1.014, 0.45)], ...[-1, 1].map((q) => ['#0c0d10', at(box(0.014, 0.25, 0.11), X + q * 0.29, 0.885, 0.45)]));
  for (const x of [-0.76, -0.5, -0.24, 0.02, 0.7]) for (const y of [0.7, 0.84]) P.push([alu, at(rod(0.0065, 0.0065, 0.008, 6).rotateX(PI / 2), x, y, 0.508 + (y - 0.77) * 0.12)]);
  for (const [x, y] of [[-0.26, 0.11], [0.26, 0.11], [-0.26, -0.11], [0.26, -0.11]]) P.push([alu, at(rod(0.006, 0.006, 0.01, 6).rotateX(PI / 2), X + x, 0.878 + y, 0.445 + y * 0.16)]);
  // switch panel: a row of toggles with guards, covered starter, breakers and lamps
  P.push(['#1e2027', at(slab(0.4, 0.17, 0.02, 0.012), -0.17, 0.775, 0.49)]); for (let i = 0; i < 6; i++) { const x = -0.02 - i * 0.06; P.push([alu, at(rod(0.0075, 0.0075, 0.012, 8).rotateX(PI / 2), x, 0.8, 0.476)], ['#dfe2e8', at(rod(0.0035, 0.005, 0.034, 8).rotateX(-PI / 2 + (i % 3 ? 0.45 : -0.45)), x, 0.8 + (i % 3 ? 0.008 : -0.008), 0.456)], [i % 2 ? red : '#3a3d47', at(box(0.004, 0.034, 0.028), x + 0.018, 0.8, 0.468)]); G.push([['#3fe07a', '#ffb52e', '#3fe07a', '#35c4ff', '#3fe07a', '#ff4038'][i], at(rod(0.0055, 0.0055, 0.008, 10).rotateX(PI / 2), x, 0.838, 0.476)]); }
  P.push([red, at(rod(0.017, 0.019, 0.02, 18).rotateX(PI / 2), -0.04, 0.735, 0.472)], ...knob(0.014, 0.022, '#e8b51c')(-0.12, 0.735, 0.478), ...knob(0.014, 0.022, '#3a78ff')(-0.2, 0.735, 0.478), ...[0, 1, 2].map((i) => ['#0e0f13', at(rod(0.008, 0.008, 0.016, 10).rotateX(PI / 2), -0.27 - i * 0.03, 0.735, 0.474)]));
  // radio, fire bottle, cooling box and their hoses, on the empty passenger side
  P.push([grey, at(slab(0.22, 0.09, 0.16, 0.01), -0.58, 0.62, 0.42)], ['#0e0f13', at(rod(0.012, 0.012, 0.014, 12).rotateX(PI / 2), -0.5, 0.62, 0.332)], ['#0e0f13', at(rod(0.012, 0.012, 0.014, 12).rotateX(PI / 2), -0.54, 0.62, 0.332)], [red, at(new THREE.CapsuleGeometry(0.07, 0.34, 6, 18).rotateZ(PI / 2), -0.38, 0.32, 0.05)], [alu, at(rod(0.018, 0.018, 0.05, 10).rotateZ(PI / 2), -0.16, 0.32, 0.05)], ...[-0.5, -0.26].map((x) => [alu, at(new THREE.TorusGeometry(0.075, 0.006, 6, 22).rotateY(PI / 2), x, 0.32, 0.05)]), ['#e8e8ee', at(slab(0.3, 0.2, 0.26, 0.02), -0.52, 0.36, -0.42)]);
  P.push(['#30333d', hose([[-0.4, 0.46, -0.4], [-0.3, 0.8, -0.3], [-0.1, 1.05, -0.5], [0.12, 1.14, -0.62]], 0.024)], ['#30333d', hose([[-0.62, 0.7, 0.5], [-0.5, 0.86, 0.62], [-0.3, 0.9, 0.7]], 0.034)], ['#30333d', hose([[0.1, 0.7, 0.55], [0.06, 0.84, 0.64], [0, 0.89, 0.72]], 0.034)], ['#3a78ff', hose([[-0.17, 0.32, 0.05], [0, 0.4, 0.2], [0.02, 0.6, 0.5]], 0.007)], ['#e8b51c', hose([[-0.5, 0.58, 0.46], [-0.2, 0.55, 0.52], [0.1, 0.62, 0.55]], 0.006)], ['#e23c3c', hose([[-0.52, 0.59, 0.46], [-0.2, 0.57, 0.53], [0.1, 0.65, 0.56]], 0.006)]);
  // the cage: front hoop, center bar, roof cross and door bars, padded where a helmet could hit
  P.push([cage, bar([0.72, 0.86, 0.62], [0.55, 1.225, 0.02], 0.021)], [cage, bar([-0.72, 0.86, 0.62], [-0.55, 1.225, 0.02], 0.021)], [cage, bar([0.55, 1.225, 0.02], [-0.55, 1.225, 0.02], 0.021)], [cage, bar([0.02, 0.885, 0.64], [0.01, 1.225, 0.02], 0.015)], [cage, bar([0.55, 1.225, 0.02], [0.57, 1.215, -0.9], 0.021)], [cage, bar([-0.55, 1.225, 0.02], [-0.57, 1.215, -0.9], 0.021)], [cage, bar([0.55, 1.225, 0.02], [-0.57, 1.215, -0.9], 0.018)], [foam, bar([0.7, 0.92, 0.55], [0.6, 1.13, 0.17], 0.027)], [foam, bar([0.55, 1.217, -0.02], [0.565, 1.212, -0.5], 0.03)], ...[0.42, 0.55, 0.68, 0.81].map((y, i) => [cage, bar([0.86, y, 0.5], [0.87, y - 0.02 + i * 0.012, -0.9], 0.02)]), ...[0.2, -0.3].map((z) => [cage, bar([0.862, 0.4, z], [0.868, 0.82, z - 0.12], 0.016)]), [grey, at(box(0.02, 0.5, 1.4), 0.905, 0.6, -0.15)]);
  for (const [x, y, z] of [[0.55, 1.225, 0.02], [-0.55, 1.225, 0.02], [0.72, 0.86, 0.62], [-0.72, 0.86, 0.62]]) P.push([cage, at(new THREE.SphereGeometry(0.027, 12, 8), x, y, z)]);
  // the seat: carbon shell, head surrounds that end at the corner of your eye, bolsters and belts
  P.push([black, at(slab(0.05, 0.3, 0.3, 0.02), X + 0.26, 1.03, -0.4)], [black, at(slab(0.05, 0.3, 0.3, 0.02), X - 0.26, 1.03, -0.4)], [red, at(slab(0.03, 0.24, 0.26, 0.012), X + 0.225, 1.03, -0.41)], [red, at(slab(0.03, 0.24, 0.26, 0.012), X - 0.225, 1.03, -0.41)], ...[-1, 1].map((q) => [black, at(slab(0.05, 0.22, 0.5, 0.02), X + q * 0.25, 0.42, -0.42)]));
  // window net: straps up, across, and the bar it hangs from
  for (let i = 0; i < 8; i++) P.push(['#0f1014', at(box(0.004, 0.34, 0.02).rotateX(0.02), 0.79, 1.04, -0.12 - i * 0.075)]); for (let i = 0; i < 5; i++) P.push(['#0f1014', at(box(0.005, 0.02, 0.56), 0.792, 0.9 + i * 0.075, -0.38)]); P.push([alu, bar([0.79, 1.21, -0.08], [0.79, 1.21, -0.68], 0.007)]);
  // shifter, tunnel and pedals
  P.push([grey, at(slab(0.24, 0.3, 1.2, 0.05), 0, 0.3, 0)], ['#0e0f13', at(new THREE.ConeGeometry(0.06, 0.1, 16), 0.05, 0.5, 0.1)], [alu, bar([0.05, 0.5, 0.1], [0.08, 0.72, 0.06], 0.009)], ['#f4f4f6', at(new THREE.SphereGeometry(0.027, 18, 12), 0.08, 0.735, 0.056)], ...[0.24, 0.36, 0.48].map((x, i) => [alu, at(slab(i === 2 ? 0.06 : 0.07, i === 2 ? 0.16 : 0.09, 0.012, 0.01).rotateX(0.5), x, 0.34, 0.72)]));
  // mirror frame and its arms
  P.push([black, at(slab(0.45, 0.07, 0.022, 0.018), 0.2, 1.158, -0.005)], [alu, bar([0.32, 1.19, 0], [0.33, 1.225, 0.02], 0.005)], [alu, bar([0.08, 1.19, 0], [0.07, 1.225, 0.02], 0.005)]); void tint;
  return [P, G];
}
function stockWheel(tint) {
  const P = [['#15161a', new THREE.TorusGeometry(0.178, 0.0165, 14, 56)], ...[0, 1, 2].map((i) => { const a = PI / 2 + PI + (i - 1) * 1.75; return ['#c2c6cf', at(slab(0.03, 0.145, 0.006, 0.008), 0, 0.09, 0).rotateZ(a - PI / 2)]; }), ['#1a1b21', at(rod(0.062, 0.066, 0.03, 28).rotateX(PI / 2), 0, 0, -0.012)], ['#ffd21f', at(new THREE.TorusGeometry(0.052, 0.004, 8, 28), 0, 0, -0.029)], ['#ffd21f', at(box(0.018, 0.036, 0.036), 0, 0.178, 0)], ...Array.from({ length: 6 }, (_, i) => ['#8b909c', at(rod(0.0045, 0.0045, 0.01, 6).rotateX(PI / 2), cos(i * PI / 3) * 0.042, sin(i * PI / 3) * 0.042, -0.029)]), ...[[0.05, '#ff4038'], [-0.05, '#3fe07a']].map(([x, c]) => [c, at(rod(0.0105, 0.0115, 0.016, 14).rotateX(PI / 2), x * 1.75, 0.02, -0.014)]), ['#1a1b21', at(rod(0.024, 0.03, 0.2, 16).rotateX(PI / 2), 0, 0, 0.11)]];
  for (let i = 0; i < 44; i++) { const a = (i / 44) * PI * 2; P.push(['#2b2d35', at(new THREE.TorusGeometry(0.0172, 0.0011, 4, 10).rotateY(PI / 2), 0.178, 0, 0).rotateZ(a)]); }   // stitching
  return [...P, ...wings(tint, 0.178, 0.02)];
}
/** Wingtips wrapped round a rim: three feathers each and a thumb. */
const wings = (tint, r, y) => [-1, 1].flatMap((e) => [...[0, 1, 2].map((i) => [tint, at(new THREE.CapsuleGeometry(0.0118, 0.036, 6, 14).scale(1, 1, 0.75).rotateZ(PI / 2 + e * (0.22 - i * 0.12)), e * (r + 0.008), y + 0.024 - i * 0.0215, -0.012 - (i === 1 ? 0.003 : 0))]), [tint, at(new THREE.CapsuleGeometry(0.0095, 0.026, 6, 12).rotateZ(e * 0.7), e * (r - 0.02), y + 0.048, -0.016)]]);

function grandParts(tint) {
  const P = [], G = [], carbon = '#17181d', foam = '#23252d', alu = '#a9adb6'; void tint;
  // the rim of the tub, the padding round the helmet, and the little screen in front
  for (const e of [-1, 1]) P.push([foam, hose([[e * 0.3, 0.8, -0.5], [e * 0.31, 0.835, -0.2], [e * 0.31, 0.8, 0.12], [e * 0.25, 0.755, 0.36], [e * 0.12, 0.745, 0.5]], 0.034, 36)], [carbon, at(box(0.02, 0.34, 0.9), e * 0.325, 0.6, -0.02)], ['#3a3d47', hose([[e * 0.3, 0.79, 0.1], [e * 0.24, 0.72, 0.3], [e * 0.1, 0.68, 0.42]], 0.006)], ...[0, 1, 2, 3].map((i) => [alu, at(rod(0.006, 0.006, 0.008, 6), e * (0.335 - i * 0.012), 0.812, -0.12 + i * 0.13)]),
    // mirrors on their stalks
    [carbon, at(slab(0.205, 0.096, 0.035, 0.025), e * 0.63, 0.785, 0.525)], [carbon, bar([e * 0.38, 0.69, 0.5], [e * 0.55, 0.765, 0.54], 0.008)], [carbon, bar([e * 0.38, 0.62, 0.5], [e * 0.62, 0.745, 0.54], 0.007)], [alu, at(box(0.12, 0.004, 0.05), e * 0.63, 0.835, 0.53)]);
  P.push([carbon, at(slab(0.4, 0.05, 0.05, 0.02).rotateX(-0.5), 0, 0.735, 0.56)], ['#0d0e12', at(slab(0.2, 0.02, 0.12, 0.008), 0, 0.752, 0.66)], [alu, bar([0, 0.72, 0.95], [0, 0.86, 0.95], 0.004)], [alu, bar([0, 0.86, 0.95], [0, 0.86, 1.02], 0.0045)], ['#ff8a1f', at(slab(0.035, 0.03, 0.05, 0.008), 0.09, 0.74, 0.86)]);
  // steering column, bias lever, knee padding and pedals
  P.push([carbon, bar([0, 0.72, 0.36], [0, 0.6, 0.75], 0.032)], [foam, at(slab(0.5, 0.12, 0.05, 0.03).rotateX(-0.7), 0, 0.6, 0.5)], ['#ffd21f', at(box(0.012, 0.05, 0.02), 0.29, 0.66, 0.16)], ...[-0.08, 0.08].map((x) => [alu, at(slab(0.08, 0.14, 0.012, 0.012).rotateX(0.5), x, 0.32, 1.25)])); G.push(['#3fe07a', at(rod(0.005, 0.005, 0.006, 10).rotateX(PI / 2), 0.14, 0.744, 0.535)], ['#ffb52e', at(rod(0.005, 0.005, 0.006, 10).rotateX(PI / 2), -0.14, 0.744, 0.535)]);
  return [P, G];
}
function grandWheel(tint) {
  const carbon = '#15161a', P = [[carbon, slab(0.262, 0.146, 0.022, 0.03)], [carbon, at(slab(0.2, 0.03, 0.02, 0.012), 0, 0.084, 0)], ...[-1, 1].flatMap((e) => [['#24262e', at(new THREE.CapsuleGeometry(0.0175, 0.105, 8, 18), e * 0.146, -0.006, 0)], ...Array.from({ length: 7 }, (_, i) => ['#33363f', at(new THREE.TorusGeometry(0.0182, 0.0012, 4, 14).rotateX(PI / 2), e * 0.146, -0.05 + i * 0.0145, 0)]), [carbon, at(slab(0.075, 0.058, 0.004, 0.014).rotateY(e * 0.2), e * 0.105, 0.024, 0.036)], ['#3a3d47', at(slab(0.07, 0.036, 0.004, 0.012).rotateY(e * 0.2), e * 0.1, -0.052, 0.036)]])];
  const B = [['#ff3b3b', 0.112, 0.056], ['#35c4ff', 0.112, 0.03], ['#ffd21f', 0.112, -0.022], ['#3fe07a', -0.112, 0.056], ['#ff8a1f', -0.112, 0.03], ['#d070ff', -0.112, -0.022]]; for (const [c, x, y] of B) P.push(['#0a0b0e', at(rod(0.0105, 0.0105, 0.006, 18).rotateX(PI / 2), x, y, -0.013)], [c, at(rod(0.0074, 0.0082, 0.011, 16).rotateX(PI / 2), x, y, -0.017)]);
  P.push(...knob(0.0125, 0.013, '#e8e8ee', '#17181d')(0.06, -0.053, -0.013), ...knob(0.0125, 0.013, '#ff8a1f')(0, -0.053, -0.013), ...knob(0.0125, 0.013, '#35c4ff')(-0.06, -0.053, -0.013)); for (const x of [0.093, -0.093]) for (const y of [0.062, -0.06]) P.push(['#a9adb6', at(rod(0.0035, 0.0035, 0.005, 6).rotateX(PI / 2), x, y, -0.014)]); for (const e of [-1, 1]) P.push(['#3a3d47', at(rod(0.0085, 0.0085, 0.007, 18).rotateZ(PI / 2), e * 0.127, 0.004, -0.012)]);
  return [...P, ...wings(tint, 0.146, -0.002)];
}

/** Where each mirror looks from, in the car, how far it turns outward, how much it takes in from top to bottom, and how many dots it has. The stock car's hangs inside, so its eye sits behind the rear window. */
const EYES = { grand: [[0.66, 0.8, 0.4, 0.15, 26, 512, 196], [-0.66, 0.8, 0.4, 0.15, 26, 512, 196]], stock: [[0, 1.32, -2.3, 0, 13, 1120, 144]] };
/** A real mirror: the world behind the car, drawn from where the glass is, and turned round as a mirror does. */
class Glass {
  constructor(screen, [x, y, z, out, tall, w, h]) {
    this.t = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); this.cam = new THREE.PerspectiveCamera(tall, w / h, 0.12, 7000); this.at = new THREE.Vector3(x, y, z); this.to = new THREE.Vector3(x + Math.sign(x) * sin(out) * 20, y - 0.55, z - cos(out) * 20); this.ready = false;
    this.t.texture.repeat.x = -1; this.t.texture.offset.x = 1; this.screen = screen; this.painted = screen.m.material; this.real = new THREE.MeshBasicMaterial({ map: this.t.texture, toneMapped: false, color: '#e6eaee' });
  }
  draw(r, scene, car) { const c = this.cam; c.position.copy(this.at).applyMatrix4(car); V.copy(this.to).applyMatrix4(car); c.up.setFromMatrixColumn(car, 1).normalize(); c.lookAt(V); r.setRenderTarget(this.t); r.render(scene, c); if (!this.ready) { if (r.isWebGPURenderer) { this.t.texture.repeat.y = -1; this.t.texture.offset.y = 1; } this.ready = true; this.screen.m.material = this.real; } }
  paint() { if (this.ready) { this.ready = false; this.screen.m.material = this.painted; } }
  dispose() { this.t.dispose(); this.real.dispose(); this.painted.map?.dispose(); this.painted.dispose(); }
}
const V = new THREE.Vector3();

const SKY = { day: ['#2f74c8', '#a9d2f0'], damp: ['#7f93a8', '#c4d0da'], rain: ['#525f6e', '#8d9aa6'], night: ['#070b1c', '#1c2444'] };
/** One cockpit, to hang in a car. spot: where its steering wheel sits. */
export class Cockpit {
  constructor(kind, { tint = '#ff7fb0', name = '', sky = 'day' } = {}) {
    const grand = kind === 'grand', [P, G] = grand ? grandParts(tint) : stockParts(tint), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.12, side: THREE.DoubleSide }), lamp = (this.lampMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); this.kind = kind; this.sky = SKY[sky] ?? SKY.day; this.root = new THREE.Group(); this.root.visible = false; this.wait = 0;
    const add = (o, x = 0, y = 0, z = 0, rx = 0, to = this.root) => { o.position.set(x, y, z); o.rotation.x = rx; to.add(o); return o; }; add(new THREE.Mesh(merged(P), mat)); add(new THREE.Mesh(merged(G), lamp));
    const wheel = new THREE.Group(); this.turn = new THREE.Group(); wheel.add(this.turn); this.turn.add(new THREE.Mesh(merged(grand ? grandWheel(tint) : stockWheel(tint)), mat)); add(wheel, grand ? 0 : 0.36, grand ? 0.765 : 0.712, grand ? 0.33 : 0.17, grand ? 0.3 : 0.38);
    // shift lights: green, red, blue on the wheel; amber to red over the stock car's dash
    const n = grand ? 15 : 9; this.leds = new THREE.InstancedMesh(new THREE.SphereGeometry(grand ? 0.0042 : 0.0075, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), n); this.leds.frustumCulled = false; const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) this.leds.setMatrixAt(i, grand ? M.makeTranslation(0.084 - i * 0.012, 0.087, -0.0125) : M.makeTranslation(0.36 + 0.2 - i * 0.05, 1.002, 0.378)); this.tones = Array.from({ length: n }, (_, i) => new THREE.Color(grand ? (i < 5 ? '#3fe07a' : i < 10 ? '#ff3a30' : '#4a7dff') : i < 4 ? '#3fe07a' : i < 7 ? '#ffb52e' : '#ff3a30')); (grand ? this.turn : this.root).add(this.leds);
    if (grand) { this.dash = new Screen(512, 300, 0.142, 0.083); add(this.dash.m, 0, 0.022, -0.0162, 0, this.turn); const t = labels([['N', 25, 24, 18], ['OT', 25, 60, 18], ['MARK', 30, 132, 14], ['PIT', 360, 24, 18], ['RADIO', 354, 60, 14], ['WING', 354, 132, 14], ['MIX', 107, 194, 15], ['BIAS', 192, 194, 15], ['DIFF', 277, 194, 15]], 384, 204, 0.25, 0.133); add(t.m, 0, 0.004, -0.0158, 0, this.turn); this.glass = [1, -1].map((e) => { const S = new Screen(192, 80, 0.178, 0.068); add(S.m, e * 0.627, 0.786, 0.492); S.m.rotation.y = e * 0.1; return [S, e]; }); }
    else { this.dash = new Screen(896, 384, 0.52, 0.223); add(this.dash.m, 0.36, 0.878, 0.44, 0.16); const t = labels([['IGN', 48, 26, 20], ['FUEL', 125, 26, 18], ['FAN 1', 202, 26, 18], ['FAN 2', 279, 26, 18], ['WATER', 356, 26, 18], ['LIGHT', 433, 26, 18], ['START', 73, 206, 20, '#ff8a80'], ['BIAS', 176, 206, 18], ['TRACK BAR', 280, 206, 17], ['BREAKERS', 405, 206, 17]], 512, 218, 0.4, 0.17); add(t.m, -0.17, 0.775, 0.4745); const S = new Screen(560, 72, 0.428, 0.055); add(S.m, 0.2, 1.158, -0.0215); this.glass = [[S, 0]]; }
    this.mirrors = this.glass.map(([S], i) => new Glass(S, EYES[kind][i]));
    const plate = labels([[name.toUpperCase().slice(0, 14), 128, 44, 38, '#17171c']], 256, 60, grand ? 0.13 : 0.2, grand ? 0.03 : 0.045, '#ffd21f'); if (grand) add(plate.m, 0, 0.7355, 0.527, -0.5); else add(plate.m, -0.5, 0.835, 0.507, -0.12);
  }
  /** v: the car as drawn this frame. */
  update(b, v, s, view, dt) {
    const grand = this.kind === 'grand', R = readings(b, this.kind); this.turn.rotation.z = -(v.steerW ?? 0) * RATIO[this.kind]; const n = this.leds.count, lit = Math.ceil(R.shift * n), blink = R.shift >= 1 && Math.floor(performance.now() / 70) % 2; for (let i = 0; i < n; i++) this.leds.setColorAt(i, i < lit && !blink ? this.tones[i] : OUT); this.leds.instanceColor.needsUpdate = true;
    if ((this.wait -= dt) > 0) return; this.wait = 1 / 40; (grand ? grandScreen : stockDash)(this.dash, b, s); this.beat = (this.beat ?? 0) + 1; const [S, e] = this.glass[this.beat % this.glass.length]; if (!this.mirrors[0].ready) mirror(S, v, view, s.birds, e, this.sky);
  }
  /** After the picture of this player is drawn: what the mirrors show in the next one. car: where the car is. busy: how many players look out of a cockpit; they share the work, so four mirrors cost no more than one. Reflections switched off: a painted mirror, which costs next to nothing. */
  reflect(r, scene, car, busy = 1) {
    if (!Q.shine) return this.mirrors.forEach((m) => m.paint()); this.turnOf = (this.turnOf ?? -1) + 1; const all = Q.shine > 1 && busy < 2, L = this.mirrors; if (!all && this.turnOf % (busy * (L.length > 1 ? 1 : 2)) && L[0].ready) return;
    const was = r.getRenderTarget(), shade = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; this.next = ((this.next ?? 0) + 1) % L.length; L.forEach((m, i) => { if (all || !m.ready || i === this.next) m.draw(r, scene, car); }); r.shadowMap.autoUpdate = shade; r.setRenderTarget(was);
  }
  dispose() { this.mirrors.forEach((m) => m.dispose()); this.root.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
}
const OUT = new THREE.Color('#1c1d22');
/** How far the steering wheel turns for every degree of the front wheels. */
export const RATIO = { grand: 7, stock: 9 };
void hypot;
