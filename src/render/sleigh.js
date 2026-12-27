// The Santa Flamingo: at Christmas he crosses the sky once in a while, in every mode there is, and calls something down. In each hangout he also has a hiding place.
//   He is only drawn, each computer for itself, high up at the edge of the picture where he hides nobody. Pure looks, no rules.
import * as THREE from 'three';
import { yule } from '../core/season.js';
import { SANTA, saysFor, SAYS } from '../story/santa.js';
import { clip } from '../story/spoken.js';
import { merged } from './gear.js';
import { hatParts } from './santa.js';

const PINK = '#ff7fae', RED = '#d81f30', WHITE = '#ffffff', GOLD = '#ffcf4a', BROWN = '#7a4a26', DARK = '#2a1a22', H = Math.PI / 2;
const ball = (x, y, z, a, b = a, c = a) => new THREE.SphereGeometry(1, 12, 8).scale(a, b, c).translate(x, y, z), box = (x, y, z, a, b, c) => new THREE.BoxGeometry(a, b, c).translate(x, y, z);
/** A bent pipe through some points. */
const pipe = (r, ...P) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), 10, r, 6);
const shift = (parts, x, y = 0, z = 0) => parts.map(([c, g, l]) => [c, g.translate(x, y, z), l]);
const felt = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.05 });
/** Neck, head, beak, beard and hat, looking along +x. beard: only he has one. */
function head(beard) {
  const P = [[PINK, pipe(0.1, [0.32, 0, 0], [0.62, 0.32, 0], [0.42, 0.75, 0], [0.55, 1.08, 0])], [PINK, ball(0.62, 1.16, 0, 0.21, 0.19, 0.18)], ['#ffe9d2', pipe(0.075, [0.74, 1.15, 0], [0.98, 1.12, 0], [1.05, 0.96, 0])], [DARK, ball(1.05, 0.95, 0, 0.075, 0.11, 0.07)]];
  for (const s of [-1, 1]) P.push([WHITE, ball(0.7, 1.24, s * 0.14, 0.07)], [DARK, ball(0.75, 1.25, s * 0.18, 0.035)]);
  if (beard) P.push([WHITE, ball(0.68, 0.9, 0, 0.2, 0.24, 0.2)], [WHITE, ball(0.8, 1.04, 0.09, 0.12, 0.06, 0.09)], [WHITE, ball(0.8, 1.04, -0.09, 0.12, 0.06, 0.09)]); if (beard) P.push(...shift(hatParts(0.22, true).map(([c, g]) => [c, g.rotateY(H).rotateZ(0.15)]), 0.58, 1.3)); return P;
}
/** Him in his coat, from the seat up. */
const santa = () => [[RED, ball(0, 0.05, 0, 0.5, 0.46, 0.42)], [WHITE, new THREE.TorusGeometry(0.42, 0.075, 7, 20).rotateX(H).scale(1.12, 1, 0.98).translate(0, -0.12, 0)], [DARK, new THREE.TorusGeometry(0.44, 0.05, 6, 20).rotateX(H).scale(1.08, 1, 0.96).translate(0, 0.08, 0)], [GOLD, box(0.49, 0.08, 0, 0.05, 0.15, 0.17)], [WHITE, ball(0.32, 0.36, 0, 0.17, 0.09, 0.17)], ...[-1, 1].flatMap((s) => [[RED, ball(0.12, 0.12, s * 0.4, 0.36, 0.22, 0.13)], [WHITE, ball(0.44, 0.06, s * 0.42, 0.09, 0.12, 0.1)]]), ...head(true)];
/** One of the flock that pulls: antlers of twigs, a bell, legs trailing. */
const puller = (nose) => [[PINK, ball(0, 0, 0, 0.48, 0.3, 0.27)], ['#ff5c96', ball(-0.48, 0.06, 0, 0.24, 0.13, 0.14)], ...head(false), [RED, new THREE.TorusGeometry(0.17, 0.05, 6, 14).rotateY(H).translate(0.42, 0.12, 0)], [GOLD, ball(0.5, -0.08, 0, 0.08), 1], ...(nose ? [[RED, ball(1.07, 1.06, 0, 0.09), 1]] : []),
  ...[-1, 1].flatMap((s) => [['#ff8a5c', pipe(0.035, [-0.25, -0.15, s * 0.1], [-0.75, -0.3, s * 0.1], [-1.2, -0.22, s * 0.1])], [BROWN, pipe(0.03, [0.56, 1.32, s * 0.08], [0.5, 1.55, s * 0.24], [0.56, 1.78, s * 0.28])], [BROWN, pipe(0.024, [0.5, 1.53, s * 0.23], [0.66, 1.62, s * 0.34], [0.7, 1.74, s * 0.38])]])];
const sleigh = () => [[RED, box(-0.1, -0.35, 0, 1.7, 0.4, 0.96)], [RED, box(-0.86, 0.02, 0, 0.2, 0.9, 0.96)], [RED, new THREE.CylinderGeometry(0.34, 0.34, 0.96, 16, 1, false, 0, Math.PI).rotateX(H).translate(0.72, -0.3, 0)], [GOLD, box(-0.1, -0.13, 0, 1.74, 0.06, 1)], [GOLD, box(-0.86, 0.48, 0, 0.26, 0.07, 1.02)], ['#2f9a52', ball(-0.55, 0.42, 0, 0.42, 0.52, 0.42)], [GOLD, new THREE.TorusGeometry(0.15, 0.05, 6, 12).rotateX(H).translate(-0.55, 0.92, 0)], ['#4fc3ff', box(-0.36, 0.86, 0.22, 0.3, 0.3, 0.3)], ['#ffd54f', box(-0.72, 0.84, -0.2, 0.26, 0.34, 0.26)],
  ...[-1, 1].flatMap((s) => [[GOLD, pipe(0.05, [-1.2, -0.72, s * 0.4], [0.5, -0.74, s * 0.4], [1.1, -0.6, s * 0.4], [1.25, -0.25, s * 0.4])], [GOLD, box(-0.6, -0.62, s * 0.4, 0.06, 0.24, 0.06)], [GOLD, box(0.4, -0.62, s * 0.4, 0.06, 0.24, 0.06)], [BROWN, pipe(0.018, [0.45, 0.05, s * 0.38], [1.7, 0.12, s * 0.22], [3.1, 0.16, s * 0.18], [5.7, 0.35, s * 0.16])]])];
const AT = [[2.6, 0.12], [4.1, 0.24], [5.6, 0.36]];
/** The whole team, flying along +x, about nine metres long, with wings that beat. */
export function sleighTeam() {
  const G = new THREE.Group(), mat = felt(), body = new THREE.Mesh(merged([...sleigh(), ...shift(santa(), 0.1, 0.22), ...AT.flatMap(([x, y], i) => shift(puller(i === 2), x, y))]), mat); G.add(body);
  G.wings = [-1, 1].map((s) => { const w = new THREE.Mesh(merged(AT.flatMap(([x]) => [[PINK, ball(x - 0.12, 0, s * 0.42, 0.3, 0.05, 0.46)], ['#ff5c96', ball(x - 0.26, 0, s * 0.72, 0.24, 0.035, 0.3)], [DARK, ball(x - 0.34, 0, s * 0.94, 0.17, 0.03, 0.15)]])), mat); w.position.set(0, 0.34, 0); G.add(w); return w; });
  G.traverse((o) => { o.castShadow = o.receiveShadow = false; o.frustumCulled = false; }); return G;
}
/** Him on his break, standing on the ground with a cup of cocoa, looking along +z. */
export function resting() {
  const P = [...shift(santa(), 0, 1.25), ...[-1, 1].flatMap((s) => [['#ff8a5c', pipe(0.05, [0, 0.95, s * 0.16], [0.04, 0.5, s * 0.16], [0, 0.06, s * 0.16])], [DARK, box(0.08, 0.07, s * 0.16, 0.34, 0.14, 0.17)]]), [WHITE, new THREE.CylinderGeometry(0.12, 0.1, 0.24, 14).translate(0.6, 1.36, 0.42)], [BROWN, new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14).translate(0.6, 1.475, 0.42)]];
  const m = new THREE.Mesh(merged(P.map(([c, g, l]) => [c, g.rotateY(-H), l])), felt()); m.castShadow = true; return m;
}

const SECS = 8.5, FIGHT = new Set(['ops', 'royale', 'brawl']), SPORT = new Set(['hoops', 'flootball', 'soccer', 'baseball', 'tennis', 'golf', 'decathlon']), QUIZ = new Set(['quiz', 'kingdom', 'who', 'fowl', 'quip', 'lies', 'doodle', 'chain', 'tees', 'flock', 'nest', 'acro', 'peck']);
/** What he may call out here. */
export const kindOf = (ses) => { const id = ses?.id; if (ses?.ctx === 'hang') return 'any'; if (QUIZ.has(id)) return 'quiz'; if (FIGHT.has(id) || ses?.first) return 'fight'; if (SPORT.has(id)) return 'sport'; return ses?.party && !ses?.motor ? 'party' : 'race'; };
export class SantaFlight {
  constructor(audio, rng = Math.random) { Object.assign(this, { audio, rng, ses: null, wait: 0, t: -1, eyes: [], last: '' }); }
  /** Somebody speaks right now. */
  busy() { return [...(this.audio.lips?.values() ?? [])].some((m) => m.on); }
  say(text) { const id = clip(SANTA, text), A = this.audio; return A.say?.(A.has?.(id) ? id : A.mumble?.(id, SANTA, text), { who: 'santa' }); }
  pick(L) { const M = L.filter((x) => x !== this.last); return (this.last = M[Math.floor(this.rng() * M.length)]); }
  /** Once a frame. live: people are really playing. Gives back the panes, with him in them while he flies by. */
  fly(ses, ps, dt, live) {
    if (!yule()) { this.stop(); return ps; } if (ses !== this.ses) { this.stop(); this.ses = ses; this.wait = ses?.party && !ses.motor ? 14 + this.rng() * 22 : 25 + this.rng() * 45; this.count = 0; }
    if (ses?.callSanta) { ses.callSanta = false; if (this.t < 0) this.wait = 0; }
    if (this.t < 0) { if (!live || !ps.length || ses.ctx === 'attract' || (this.wait -= dt) > 0) return ps; this.t = 0; this.side = this.rng() < 0.5 ? -1 : 1; this.called = false; this.count++; this.eyes = []; this.bells(); }
    this.t += dt; if (this.t >= SECS) { this.stop(); this.wait = 150 + this.rng() * 150; return ps; }
    if (!this.called && this.t > 2.2 && live) { this.called = true; if (!this.busy()) this.say(this.pick(saysFor(kindOf(ses)))); }
    const G = (this.G ??= sleighTeam()), beat = 0.25 + 0.6 * Math.sin(this.t * 11); G.wings[0].rotation.x = beat; G.wings[1].rotation.x = -beat;
    return ps.map((p, k) => ({ ...p, before: () => { p.before?.(); this.place(p, k, ses.world?.scene, dt); } }));
  }
  bells() { if (this.audio.fx?.('xSleigh')) return; const A = this.audio, o = A.lanes?.fx ?? A.voices?.[0]?.pan; if (!A.ctx || !o) return; for (let i = 0; i < 22; i++) for (const f of [2637, 3520]) A.tone(o, { f0: f * (1 + (i % 3) * 0.012), t: 0.1, type: 'triangle', g: 0.045 * Math.sin(((i + 1) / 23) * Math.PI), at: A.ctx.currentTime + i * 0.17 }); }
  /** Into this pane: across the upper part of the picture, a bit behind when the view is thrown around, always the right way up. */
  place(p, k, scene, dt) {
    const G = this.G, cam = p.camera, home = p.scene ?? scene; if (!G || !home || !cam?.isPerspectiveCamera) return; if (G.parent !== home) home.add(G); const V = (this.v ??= new THREE.Vector3()), R = (this.r ??= new THREE.Vector3());
    cam.updateMatrixWorld(); cam.getWorldDirection(V); const yaw = Math.atan2(V.x, V.z), E = (this.eyes[k] ??= { yaw }), off = Math.atan2(Math.sin(yaw - E.yaw), Math.cos(yaw - E.yaw)); E.yaw = p.cut ? yaw : E.yaw + off * (1 - Math.exp(-1.6 * dt)); const lag = Math.abs(V.y) > 0.75 ? 0 : -Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(yaw - E.yaw), Math.cos(yaw - E.yaw))));
    const u = this.t / SECS, tan = Math.tan((cam.fov * Math.PI) / 360) / (cam.zoom || 1), x = (u * 2.9 - 1.45) * this.side, y = 0.66 + 0.09 * Math.sin(u * 7), down = V.y < -0.2 ? Math.max(5, (cam.position.y * 0.5) / -V.y) : 99, D = Math.min(24, down);
    V.set(x * tan * cam.aspect * D, y * tan * D, -D).applyQuaternion(cam.quaternion).applyAxisAngle(R.set(0, 1, 0), lag); G.position.copy(cam.position).add(V); R.set(this.side, 0, 0).applyQuaternion(cam.quaternion); G.rotation.set(0, Math.atan2(-R.z, R.x) + lag + this.side * 0.25, 0.1 * Math.cos(u * 7), 'YXZ');
    const wide = Math.min(1, cam.aspect); G.scale.setScalar(D * tan * 0.062 * wide); G.updateMatrixWorld(true);
  }
  stop() { this.t = -1; this.G?.removeFromParent(); }
}
/** His hiding place in a hangout: far from where you arrive, in a free spot, better behind something. [x, z] or null. */
export function hidingPlace(P, solids, free, folk = []) {
  const [sx, sz] = P.start, all = [...solids, ...folk.map((n) => ({ x: n.x, z: n.z, hx: 0.8, hz: 0 }))]; let best = null;
  for (let i = 0; i < 700; i++) { const a = i * 2.399963 + 0.7, d = 10 + ((i * 0.618034) % 1) * (Math.min(P.r, 75) - 14), x = Math.sin(a) * d, z = Math.cos(a) * d; if (Math.hypot(x - sx, z - sz) < 18 || !free(P, all, x, z, 1.1)) continue; const l = Math.hypot(x - sx, z - sz); let cover = 0; for (const o of solids) { if ((o.h ?? 0) < 2.2) continue; const u = ((o.x - sx) * (x - sx) + (o.z - sz) * (z - sz)) / l, side = Math.abs((o.x - sx) * (z - sz) - (o.z - sz) * (x - sx)) / l; if (u > 0 && u < l && side < Math.max(o.hx, o.hz || 0)) cover += l - u < 8 ? 3 : 1; } const m = Math.min(cover, 5) - l * 0.01; if (!best || m > best[0]) best = [m, x, z]; }
  return best && [+best[1].toFixed(2), +best[2].toFixed(2)];
}
/** Once a frame in a hangout: whoever walks up to him hears about it. den: { m, x, z, rest }, people: where the players at this screen are. */
export function visit(den, people, audio, dt, time) {
  if (!den) return null; den.rest -= dt; const near = people.some((v) => Math.hypot(v.x - den.x, v.z - den.z) < 3.6), talk = !!audio?.talking?.('santa'); den.m.position.y = talk ? 0.05 * Math.abs(Math.sin(time * 9)) : 0; den.m.scale.y = 1 + 0.012 * Math.sin(time * 1.7);
  if (!audio || !near || den.rest > 0 || [...(audio?.lips?.values() ?? [])].some((m) => m.on)) return null; den.rest = 14; const L = SAYS.found, text = L[(den.n = (den.n ?? Math.floor(Math.random() * L.length)) + 1) % L.length], id = clip(SANTA, text); audio?.say?.(audio.has?.(id) ? id : audio.mumble?.(id, SANTA, text), { who: 'santa' }); return text;
}
