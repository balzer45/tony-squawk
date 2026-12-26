// What every screen needs once a bird is inside a building: the camera between the walls, the light of the room, what you put on, and the words. The resort and the open world both use it.
import * as THREE from 'three';
import { clamp, damp, wrapAngle } from '../core/math.js';
import { PANE } from '../render/psychedelia.js';
import { FAR, layout, lightAt, roomOf } from './rooms.js';
import { mood } from './roomSet.js';
import { FIX } from './fixtures.js';
import { WARES } from './wares.js';
import { dressUp } from './wareSet.js';

const INK = '#2a0d3f', inRoom = (b) => (b.room ?? null) !== null && b.x > FAR;
/** One long line as two. */
const halves = (s) => { const m = s.length / 2; let at = -1; for (let i = 0; i < s.length; i++) if (s[i] === ' ' && Math.abs(i - m) < Math.abs(at - m)) at = i; return at < 0 ? [s] : [s.slice(0, at), s.slice(at + 1)]; };
export const INDOOR = {
  /** The light of the room a camera is in. */
  moodAt(x, z) { let best = null, bd = 1e9; for (const b of this.humans) { const R = inRoom(b) && roomOf(this.sim, b); if (!R) continue; const d = Math.abs(R.at[0] - x) + Math.abs(R.at[1] + R.d / 2 - z); if (d < bd) { bd = d; best = R; } } return best ? mood(best) : ['#8a7a68', '#c8d0e8', 1]; },
  /** What a bird wears and carries; what it is just looking at goes on at once. */
  wearing(b, m, i) { const w = b.pick && WARES[b.pick.list[b.pick.i]], want = { hat: b.hat ?? null, back: b.back ?? null, beak: b.hold?.id ?? null, left: b.hold?.all ? b.hold.left / b.hold.all : 1 }; if (w) { want[w.slot] = b.pick.list[b.pick.i]; if (w.slot === 'beak') want.left = 1; } const key = `${want.hat}/${want.back}/${want.beak}/${want.left}`, W = (this.worn2 ??= [])[i]; if (W?.m === m && W.key === key) return; this.worn2[i] = { m, key }; dressUp(m, want); },
  /** Indoors the camera stays between the walls, and comes close when you try something on. */
  aimIn(cam, k, seat, aspect, dt) {
    const E = this.eyes[k], v = this.view[seat.id], b = this.sim.birds[seat.id], R = roomOf(this.sim, b), [X, Z] = R.at, tall = Math.max(1, 1.25 / aspect), near = !!b.pick, S = b.seat, want = near ? 4.6 * Math.min(1.35, tall) : (b.game ? 5.6 : 7.4) * tall, ty = near ? 3 : b.game ? 2.5 : S ? S.y + (S.lie ? 1 : 1.7) : v.y + 2.9, tilt = near ? 0.13 : Math.max(v.tilt, -0.2) + (b.game ? 0.1 : 0.06);
    cam.up.set(0, 1, 0); cam.aspect = aspect; cam.near = 0.12; cam.far = 260; cam.rotation.order = 'XYZ'; if (!E.on || Math.hypot(E.p.x - v.x, E.p.z - v.z) > 12) { E.on = true; E.p.set(v.x, ty, v.z); E.yaw = v.view; E.tilt = tilt; E.back = 3; }
    E.yaw += wrapAngle(v.view - E.yaw) * (1 - Math.exp(-16 * dt)); E.tilt = damp(E.tilt, tilt, 10, dt); E.p.x = damp(E.p.x, v.x, 20, dt); E.p.z = damp(E.p.z, v.z, 20, dt); E.p.y = damp(E.p.y, ty, 7, dt); const s = Math.sin(E.yaw), c = Math.cos(E.yaw), ct = Math.cos(E.tilt), st = Math.sin(E.tilt), L = layout(R); let far = 1.2;
    for (; far < want; far += 0.25) { const x = E.p.x - s * ct * far - X, y = E.p.y + st * far, z = E.p.z - c * ct * far - Z; if (Math.abs(x) > R.w / 2 - 0.35 || z < 0.3 || z > R.d - 0.35 || y > R.high - 0.45 || y < 0.4) break; if (L.some((o) => !FIX[o.k].soft && o.h > y - (near ? 1 : 0.4) && Math.abs(x - o.x) < o.hx + 0.25 && Math.abs(z - o.z) < o.hz + 0.25 && !(b.seat?.j === o.j))) break; }
    far = Math.min(far, want); E.back = damp(E.back, far, far < E.back ? 26 : 5, dt); const lift = Math.max(0, 3.4 - E.back) * 0.28; cam.position.set(E.p.x - s * ct * E.back, Math.min(R.high - 0.4, Math.max(0.4, E.p.y + st * E.back + lift)), E.p.z - c * ct * E.back); cam.lookAt(E.p.x, E.p.y, E.p.z); E.fov = damp(E.fov ?? 64, near ? 50 : aspect > 2.4 ? 50 : 66, 5, dt); cam.fov = E.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1;
  },
  /** The games in the arcade: a light runs to and fro, stop it in the middle. */
  meter(b, x, y, k, sq, ci, pill) { const G = b.game, H = this.hud, g = H.g, w = 210 * k, h = 26 * k; g.fillStyle = INK; g.beginPath(); g.roundRect(x - w - 8 * k, y - 8 * k, w * 2 + 16 * k, h + 16 * k, 14 * k); g.fill(); for (const [a, c] of [[1, '#4a3a7a'], [0.42, '#e8823a'], [0.2, '#ffd21f'], [0.07, '#5affa0']]) { g.fillStyle = c; g.fillRect(x - w * a, y, w * 2 * a, h); } if (!G.done) { const u = lightAt(G) * 2 - 1; g.fillStyle = '#ffffff'; g.fillRect(x + u * w - 4 * k, y - 6 * k, 8 * k, h + 12 * k); } H.text(G.pts.map((p) => `${p}`).join('   +   ') || 'Stop the light in the middle', x, y - 20 * k, 22 * k, { align: 'center', color: '#fff3d1' }); if (G.done) pill('', G.won ? `${G.sum} points. You won: ${WARES[b.hold?.id]?.name ?? 'a prize'}!` : `${G.sum} points. 190 wins a prize`, ''); else pill(sq, `Go ${G.go + 1} of 3`, `${ci}: stop playing`); },
  /** The name of the room, what was said, and what you are busy with. True when that needs the place at the bottom. */
  roomWords(b, X, Y, W, HH, k, IN, dt, sq, ci, pill) {
    const H = this.hud, g = H.g, mid = X + W / 2;
    const TB = (this.titles ??= [])[b.human] ??= { i: null, t: 0 }; if (TB.i !== (IN?.i ?? null)) { TB.i = IN?.i ?? null; TB.t = IN ? 3.4 : 0; } if (TB.t > 0) { TB.t -= dt; g.globalAlpha = clamp(TB.t, 0, 1); let z = 38 * k; H.text('', 0, 0, z); const wd = g.measureText(IN.name).width; if (wd > W - 40 * k) z *= (W - 40 * k) / wd; H.text(IN.name, mid, Y + HH * 0.2, z, { align: 'center', color: '#ffd21f' }); g.globalAlpha = 1; }
    if (b.told) { let z = 24 * k; H.text('', 0, 0, z); const wd = g.measureText(b.told.text).width, L = wd > W - 40 * k ? halves(b.told.text) : [b.told.text], big = Math.max(...L.map((q) => g.measureText(q).width)); if (big > W - 40 * k) z *= (W - 40 * k) / big; const y = Y + HH - 154 * k - (L.length - 1) * z * 1.15; if (b.told.who) H.text(b.told.who, mid, y - z * 1.1, 15 * k, { align: 'center', color: '#9ff0ff' }); L.forEach((q, i) => H.text(q, mid, y + i * z * 1.15, z, { align: 'center', color: '#fff3d1' })); }
    if (b.pick) { const P = b.pick, w = WARES[P.list[P.i]]; if (P.mirror) pill(sq, b.hat || b.back || b.hold ? 'Take everything off' : 'Looking good', `${ci}: keep it on`); else { pill(sq, `${w.slot === 'beak' ? 'Take' : 'Wear'}: ${w.name}`, `◀ ▶: ${P.i + 1} of ${P.list.length}     ${ci}: no, thanks`); for (const e of [-1, 1]) H.text(e < 0 ? '◀' : '▶', mid + e * W * 0.32, Y + HH * 0.55, 40 * k, { align: 'center', color: '#ffd21f' }); } }
    else if (b.game) this.meter(b, mid, Y + HH * 0.7, k, sq, ci, pill);
    else if (b.seat) pill('', b.seat.lie ? 'Lying down' : 'Sitting down', b.hold ? `${sq}: ${b.hold.all ? 'take a bite' : 'play with it'}     ${ci}: get up` : `${ci}: get up`);
    else return false; return true;
  },
};
