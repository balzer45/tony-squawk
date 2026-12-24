// The camera behind the play: up on the stick is towards the hoop, and everybody at this computer stays in the picture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { VIEWS, nextView, playCam, turned } from '../src/party/hoopsCam.js';
import { COURT } from '../src/party/hoopsGame.js';

const start = (n = 6, human = 1, seed = 'CAM', size = 3) => { const s = new PartySim('hoops', Array.from({ length: n }, (_, i) => ({ name: `B${i}`, key: `b${i}`, human: i < human ? i : -1, look: {}, mods: {}, skill: 0.6 })), { seed, extra: { deal: { size, secs: 60, periods: 4, sides: 'mixed', clubs: ['stilts', 'skaters'] } } }); while (s.phase === 'countdown') s.step([]); return s; };
/** Where a point lands on a 16:9 picture, -1 to 1 both ways, or null when it is behind the camera. */
const shown = (e, [x, y, z], aspect = 16 / 9) => { const f = e.l.map((v, i) => v - e.p[i]), n = Math.hypot(...f), F = f.map((v) => v / n), h = Math.hypot(F[0], F[2]), R = [-F[2] / h, 0, F[0] / h], U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], d = [x - e.p[0], y - e.p[1], z - e.p[2]], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], deep = dot(F), t = Math.tan((e.fov * Math.PI) / 360); return deep <= 0 ? null : [dot(R) / deep / t / aspect, dot(U) / deep / t]; };

test('up on the stick runs at the hoop you attack, right goes right on screen', () => {
  const s = start(); for (const team of [0, 1]) {
    s.free = s.inb = s.tip = null; s.ball.by = s.birds.find((b) => b.team === team).id; const cam = playCam(s, () => [0]); let e; for (let i = 0; i < 240; i++) { e = cam.aim(1 / 60, s.birds, 16 / 9); cam.sticks([{ mx: 0, my: 0 }], [0], 1 / 60); }
    const dir = COURT.hoops[team].dx, up = cam.sticks([{ mx: 0, my: 1, ax: 0, ay: 1 }], [0], 1 / 60)[0], b = { ...s.birds[0], view: 0 }, w = s.steer(b, up); assert.ok(Math.abs(w.wx - dir) < 1e-6 && Math.abs(w.wz) < 1e-6); assert.ok(Math.abs(-up.ax - dir) < 1e-6);
    const r = s.steer(b, turned({ mx: 1, my: 0 }, cam.yaw)), a = shown(e, [0, 0, 0]), c = shown(e, [r.wx * 2, 0, r.wz * 2]); assert.ok(c[0] > a[0] + 0.05, 'right is right'); const hoop = shown(e, [COURT.hoops[team].x, 5, 0]); assert.ok(hoop && Math.abs(hoop[0]) < 0.9 && hoop[1] < 0.95, 'the hoop shows');
  }
});

test('a held direction outlasts the cut for a moment, and a new one counts at once', () => {
  const s = start(), P = (t) => s.birds.find((b) => b.team === t).id, cam = playCam(s, () => [0]), go = (n, mx, my) => { let o; for (let i = 0; i < n; i++) { cam.aim(1 / 60, s.birds, 1.7); o = cam.sticks([{ mx, my }], [0], 1 / 60)[0]; } return o; };
  s.free = s.inb = s.tip = null; s.ball.by = P(0); go(120, 0, 0); const a = go(5, 0, 1); s.ball.by = P(1); const b = go(30, 0, 1); assert.deepEqual([a.mx, a.my].map(Math.round), [b.mx, b.my].map(Math.round)); assert.equal(Math.round(go(1, 0, -1).mx), Math.round(a.mx)); assert.equal(Math.round(go(1, 0, 1).mx), -Math.round(a.mx));
  s.ball.by = P(0); go(10, 0, 0); s.ball.by = P(1); const y = cam.yaw; go(5, 0, 0); assert.equal(cam.yaw, y, 'a ball that is knocked loose and won back does not turn the view');
});

test('players here stay in the picture through whole matches, alone and with four', () => {
  for (const [n, h, size] of [[6, 1, 3], [10, 4, 5], [6, 2, 3]]) {
    const s = start(n, h, `IN${h}`, size), me = () => s.locals().map((b) => b.id), cam = playCam(s, me); let seen = 0, all = 0; for (let i = 0; i < 60 * 150 && s.phase === 'play'; i++) {
      const inp = s.birds.map(() => ({})); for (const b of s.locals()) { const o = s.think(b, STEP); inp[b.human] = { ...o, mx: -(o.wx ?? 0), my: o.wz ?? 0 }; } s.step(inp); const e = cam.aim(STEP, s.birds, 16 / 9); assert.ok([...e.p, ...e.l].every(Number.isFinite)); assert.ok(e.p[1] > 4 && Math.hypot(e.l[0] - e.p[0], e.l[2] - e.p[2]) > 6);
      for (const id of me()) { const q = s.birds[id], v = shown(e, [q.x, 1.5, q.z]); all++; if (v && Math.abs(v[0]) < 1 && Math.abs(v[1]) < 1) seen++; }
    } assert.ok(seen / all > 0.96, `${n}/${h}: ${(seen / all).toFixed(3)}`);
  }
});

test('the view can be switched from the pad, both keyboards, the rules card and Options', () => {
  assert.equal(nextView('play'), 'side'); assert.equal(nextView('side'), 'play'); assert.equal(nextView(undefined), 'side'); assert.equal(Object.keys(VIEWS).length, 2);
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'); assert.match(read('input/InputManager.js'), /view: 'KeyV'[\s\S]*view: 'KeyN'[\s\S]*inp\.view \|\|= edge\(BTN\.UP\)/); assert.match(read('party/menu.js'), /opt\('Camera'/); assert.match(read('main.js'), /court: \['Basketball camera'/);
});
