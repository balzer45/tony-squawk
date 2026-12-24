// Killcams for Beak Ops and the island. The last few seconds of what this computer drew are kept, and whoever is knocked out sees them again from the other
// bird's eyes, in their own pane only. Nothing waits for it: the match runs on, and the replay is over before anybody comes back. When the last kill
// decides a match, everybody sees that one.
import * as THREE from 'three';
import { clamp, lerp, lerpAngle } from '../core/math.js';
import { cast } from './arena.js';
import { GUNS, eyeOf, gunOf, tall } from './ops.js';
const KEEP = 4.2, EVERY = 1 / 45, LEAD = 1.5, AFTER = 0.35, SLOW = 0.5, WAIT = 0.6, hyp = Math.hypot, smooth = (t) => t * t * (3 - 2 * t), MIX = ['x', 'y', 'z', 'stride', 'tilt', 'ads', 'duck', 'flat'];
const v3 = new THREE.Vector3(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), C = new THREE.Color();
/** Kills made by looking down a barrel, or with the beak, are worth seeing through the eyes behind it. The rest are seen from outside. */
const AIMED = new Set(['beak', ...Object.values(GUNS).filter((G) => !G.rocket).map((G) => G.name)]);

/** What to show for this death, or null when there is nothing to see or no time to show it. tape: [{ t, v }] with every bird's view at that moment. */
export function planFor(tape, o, how, back = o.back) {
  const by = o.killer; if (!by || by.id === o.id || !tape.length) return null; const room = back - WAIT - 0.1, slow = (0.2 + AFTER) / SLOW, lead = Math.min(LEAD, room - slow + 0.2, o.outAt - tape[0].t); if (lead < 0.6) return null;
  const last = tape.findLast((f) => f.t <= o.outAt - 0.02)?.v[by.id], seen = tape.findLast((f) => f.t <= o.outAt - 0.02)?.v[o.id]; if (!last || !seen) return null;
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(seen.x - last.x, seen.z - last.z) - last.view), Math.cos(Math.atan2(seen.x - last.x, seen.z - last.z) - last.view)));
  return { by: by.id, on: o.id, how, died: o.outAt, from: o.outAt - lead, at: o.outAt - lead, to: o.outAt + AFTER, inside: AIMED.has(how) && !last.out && !last.fly && off < 0.7, left: Math.max(1, Math.ceil(by.hp)) };
}
/** The tape runs at full speed, then at half speed as the shot lands. */
export const advance = (P, dt) => (P.at += dt * (P.at > P.died - 0.2 ? SLOW : 1)) < P.to;

/** Seconds until this bird is back. On the island a second wind has a time of its own; elsewhere wind is only breath. */
export const backIn = (s, b) => (s.isle && b.wind > 0 ? b.wind - s.time : b.back);

export class KillCam {
  constructor(ses) {
    this.ses = ses; this.tape = []; this.on = new Map(); this.met = new Map(); this.final = false; this.held = {};
    this.bits = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshLambertMaterial({ color: '#ffffff' }), 40); this.bits.frustumCulled = false; this.bits.visible = false; this.bits.setColorAt(0, C.set('#fff')); ses.scene.add(this.bits);
  }
  /** Once a frame, after the birds have been drawn where they are now. */
  step(dt, players) {
    const { ses, tape } = this, s = ses.sim; if (ses.settings.killcam === false) { this.on.clear(); this.final = true; return; } if (s.phase !== 'play' && s.phase !== 'done') return;
    if (!tape.length || s.time - tape.at(-1).t >= EVERY) { tape.push({ t: s.time, v: ses.view }); while (tape.length > 2 && s.time - tape[0].t > KEEP) tape.shift(); } else if (s.time < tape.at(-1).t - 0.5) tape.length = 0;
    for (const b of ses.humans) {
      const P = this.on.get(b.id), p = players[b.human] ?? {}, press = !!p.jump, hit = press && !this.held[b.id]; this.held[b.id] = press;
      if (P) { if (P.wait > 0) { P.wait -= dt; continue; } const gone = !P.final && !b.out; if (gone || (hit && P.shown > 0.3) || !advance(P, dt)) { this.on.delete(b.id); continue; } P.shown += dt; continue; }
      if (s.phase !== 'play' || !b.out || this.met.get(b.id) === b.outAt) continue; this.met.set(b.id, b.outAt); const F = s.feed.findLast((f) => f.o === b), N = planFor(tape, b, F?.how ?? '', backIn(s, b)); if (N) this.start(b.id, N, WAIT);
    }
    if (s.phase === 'done' && !this.final) { this.final = true; const F = s.feed.at(-1); if (F?.by && s.time - F.t < 1.2 && F.o.killer) { const N = planFor(tape, { ...F.o, outAt: F.t, killer: F.by }, F.how, 99); if (N) for (const b of ses.humans) this.start(b.id, { ...N, final: true }, 0.5); } }
  }
  start(id, P, wait) {
    P.tape = this.tape.slice(); P.wait = wait; P.shown = 0; P.color = this.ses.sim.birds[P.on].color; const o = this.eye(P, P.on, P.died - 0.05), k = this.eye(P, P.by, P.died - 0.05), s = this.ses.sim; this.on.set(id, P); if (P.inside) return;
    // From outside: a few steps off to one side of the line between the two, wherever there is room.
    const a = Math.atan2(k.x - o.x, k.z - o.z), p = { x: o.x, y: o.y + 2, z: o.z }; let best = null, far = 0; for (const off of [0.6, -0.6, 1.5, -1.5, 2.4, -2.4]) { const d = { x: Math.sin(a + off) * 0.92, y: 0.39, z: Math.cos(a + off) * 0.92 }, t = Math.min(8.5, cast(s, p, d, 9).t - 0.5); if (t > far + 0.5) { far = t; best = d; } } const d = best ?? { x: 0, y: 1, z: 0.01 }; far = Math.max(2, far); P.eye = [p.x + d.x * far, p.y + d.y * far, p.z + d.z * far];
  }
  /** What this seat's pane is showing right now, if it is a replay. */
  now(id) { const P = this.on.get(id); return P && !(P.wait > 0) ? P : null; }
  get busy() { for (const P of this.on.values()) if (P.final) return true; return false; }
  /** One bird as it was at that moment. */
  eye(P, i, at = P.at) {
    const T = P.tape; let n = P.n ?? 1; if (T[n - 1]?.t > at) n = 1; while (n < T.length - 1 && T[n].t < at) n++; if (at === P.at) P.n = n; const a = T[n - 1], b = T[n]; if (!b) return a.v[i]; const p = a.v[i], q = b.v[i], u = clamp((at - a.t) / Math.max(1e-4, b.t - a.t), 0, 1); if (p.out !== q.out || hyp(q.x - p.x, q.z - p.z) > 4) return u > 0.5 ? q : p;
    const o = { ...p, psi: lerpAngle(p.psi, q.psi, u), view: lerpAngle(p.view, q.view, u) }; for (const k of MIX) o[k] = lerp(p[k], q[k], u); return o;
  }
  aim(P, cam, base) {
    if (P.inside) { const v = this.eye(P, P.by), G = gunOf(v), c = Math.cos(v.tilt), y = v.y + eyeOf(v); cam.fov = lerp(base, G.fov * (base / 66), smooth(clamp(v.ads, 0, 1))); cam.position.set(v.x, y, v.z); cam.lookAt(v.x + Math.sin(v.view) * c * 10, y + Math.sin(v.tilt) * 10, v.z + Math.cos(v.view) * c * 10); return; }
    const o = this.eye(P, P.on); cam.fov = base * 0.85; cam.position.set(...P.eye); cam.lookAt(v3.set(o.x, o.y + 1.4, o.z));
  }
  /** Puts every bird near the camera back where it was, for one pane. dress: how the set hangs guns and helmets on a bird. */
  stage(P, cam, dress) {
    const { ses } = this, s = ses.sim; ses.models.forEach((m, i) => { const v = this.eye(P, i); ses.discs[i].visible = false; const show = !(P.inside && i === P.by) && hyp(v.x - cam.position.x, v.z - cam.position.z) < 160 && !(v.out && (!ses.gore || v.gibbed)) && !v.fly; m.root.visible = show; if (!show) return; ses.stand(i, v, 0); dress(i, v, 0, P.at); });
    // Feathers, and worse when the option is on, flying from where the bird stood.
    const t = P.at - P.died, o = s.birds[P.on], at = this.eye(P, P.on, P.died - 0.02), n = t < 0 ? 0 : o.gibbed && ses.gore ? 40 : 18; this.bits.visible = n > 0; for (let i = 0; i < 40; i++) { if (i >= n) { this.bits.setMatrixAt(i, HIDE); continue; } const a = i * 2.4, r = 1.5 + ((i * 37) % 23) / 6, u = 3 + ((i * 53) % 17) / 3, k = 0.6 + ((i * 29) % 11) / 12; M4.compose(v3.set(at.x + Math.sin(a) * r * t * 2, Math.max(at.y + 0.1, at.y + 1.8 * tall(at) + u * t - 9 * t * t), at.z + Math.cos(a) * r * t * 2), Q.setFromEuler(E.set(t * 7 + i, t * 5, i)), S.set(k, k * 0.5, k * 1.3)); this.bits.setMatrixAt(i, M4); this.bits.setColorAt(i, C.set(ses.gore && i % 3 ? (i % 2 ? '#8a0010' : '#c81020') : i % 2 ? '#ffffff' : P.color)); } this.bits.instanceMatrix.needsUpdate = true; this.bits.instanceColor.needsUpdate = true;
  }
  /** And back to the present for everybody else. */
  strike(dress) { const { ses } = this; this.bits.visible = false; ses.models.forEach((m, i) => { const v = ses.view[i]; if (!ses.shown[i]) return; ses.stand(i, v, 0); dress(i, v, 0, ses.sim.time); }); }
}
