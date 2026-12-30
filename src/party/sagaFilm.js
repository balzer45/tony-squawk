// Draws the scenes of saga.js: a friend or a foe comes in before a minigame, and has a word to say after it. Only pictures and voices: nothing here changes a game.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { fateOf } from '../game/saga.js';
import { point } from './hoopsFlair.js';
import { BRIEF, Line, PATIENT, dots } from '../ui/dots.js';

const { sin, cos, abs, PI, hypot, atan2, min, max, floor } = Math, ENTER = 1.7, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, wide = { up: 0, reach: 1.6 };
/** Moves, in the shape of a dance step (FlamingoModel.pose). t: seconds, u: 0 to 1 as the move sets in. */
const MOVES = {
  stare: (t, u) => ({ pitch: 0.12 * u, neck: (k) => [0, -0.1 * k * u, 0.35 * k * u], head: [0.08, 0.05 * sin(t * 1.3), 0.16 * u] }),
  puff: (t, u) => ({ pitch: -0.24 * u, neck: (k) => [0, 0.12 * k * u, -0.1 * k], head: [-0.2 * u, 0.1 * sin(t * 2), 0], wing: (k) => point(k, 0.9, 0.1, 0.35), reach: 1.5 * u }),
  point: (t, u) => ({ pitch: 0.06, neck: (k) => [0, 0, 0.12 * k], head: [0.02, 0, 0.1 * sin(t * 5)], wing: (k) => (k > 0 ? point(k, 0.15, 0.35 + 0.1 * sin(t * 8), 1) : point(k, 0.7, -0.5, 0.1)), reach: 2 * u }),
  laugh: (t, u) => ({ up: 0.05 * abs(sin(t * 9)), pitch: -0.16 * u, neck: (k) => [0, 0.05 * k * sin(t * 18), -0.24 * k * u], head: [-0.42 * u + 0.12 * sin(t * 18), 0, 0], wing: (k) => point(k, 0.4, -0.3, 0.6), reach: 1.2 * u }),
  bow: (t, u) => { const d = max(0, sin(min(PI, t * 1.6))); return { pitch: 0.75 * d, neck: (k) => [0, -0.55 * k * d, 0.35 * k * d], head: [0.4 * d, 0, 0], wing: (k) => point(k, 0.9, 0.2 * d, -0.3), reach: 1.6 * u }; },
  stomp: (t, u) => ({ up: -0.06 * abs(cos(t * 6)), pitch: 0.2 * u, neck: (k) => [0, -0.05 * k, 0.2 * k], head: [0.1 + 0.1 * sin(t * 12), 0, 0], hip: (k) => 0.1 + 0.75 * max(0, sin(t * 6 + (k > 0 ? PI : 0))), knee: (k) => 0.1 + 1.1 * max(0, sin(t * 6 + (k > 0 ? PI : 0))), wing: (k) => point(k, 0.8, 0.5, 0.4), reach: 1.6 * u }),
  shrug: (t, u) => { const d = 0.5 + 0.5 * sin(t * 2.4); return { up: 0.03 * d, neck: (k) => [0, -0.14 * k * d, 0], head: [-0.05, 0, 0.3 * d], wing: (k) => point(k, 0.9, 0.15 + 0.45 * d, 0.3), reach: 1.7 * u }; },
  preen: (t, u) => ({ neck: (k) => [0.3 * k * k * u, -0.1 * k, -0.12 * k], head: [0.2, 0.75 * u + 0.12 * sin(t * 6), 0.22], wing: (k) => (k > 0 ? point(k, 0.6, 0.6, 0.35) : point(k, 0.7, -0.4, 0)), reach: 1.5 * u }),
  wave: (t, u) => ({ up: 0.05 * abs(sin(t * 5)), neck: (k) => [0.06 * k * sin(t * 5), 0.05 * k, 0], head: [-0.1, 0, 0.18 * sin(t * 5)], wing: (k) => (k > 0 ? point(k, 0.55 + 0.35 * sin(t * 10), 1, 0.1) : point(k, 0.7, -0.4, 0)), reach: 2 * u }),
  nod: (t, u) => ({ pitch: 0.05, neck: (k) => [0, -0.06 * k * abs(sin(t * 3)), 0.08 * k], head: [0.22 * abs(sin(t * 3)) * u, 0, 0.05] }),
  swoon: (t, u) => ({ pitch: -0.3 * u, twist: 0.12 * sin(t * 1.4), neck: (k) => [0.22 * k * sin(t * 1.4) * u, 0, -0.38 * k * u], head: [-0.4 * u, 0.15 * sin(t), 0.35 * u], wing: (k) => (k > 0 ? point(k, 0.3, 1, 0.35) : point(k, 0.95, 0.2, 0)), reach: 1.8 * u }),
  count: (t, u) => ({ neck: (k) => [0, 0.03 * k, 0.05 * k], head: [0.1, 0.25 * sin(floor(t * 2.4) * 2.1), 0.08], wing: (k) => (k > 0 ? point(k, 0.25, 0.5 + 0.3 * (floor(t * 4) % 2), 0.8) : point(k, 0.6, 0, 0.6)), reach: 1.8 * u }),
  sulk: (t, u) => ({ up: -0.08 * u, pitch: 0.22 * u, neck: (k) => [0, -0.32 * k * u, 0.22 * k * u], head: [0.45 * u, 0.2 * sin(t * 1.2), 0] }),
};
/** The way in. u: 0 to 1. Returns where the bird is, measured from where it ends up: forward, sideways, up, turned by, how fast its legs go, and how it holds itself. */
const WAYS = {
  walk: (u) => ({ f: -5 * (1 - u), v: 4 }), march: (u) => ({ f: -5 * (1 - u), v: 5, act: 'puff' }), dash: (u) => ({ f: -9 * (1 - ease(u * 1.5)), v: u < 0.66 ? 16 : 0 }), sneak: (u) => ({ s: 4.5 * (1 - ease(u)), v: 2.4, turn: -PI / 2 * (1 - ease(u * 2 - 1)), act: 'stare' }),
  slide: (u) => ({ s: 6 * (1 - u) * (1 - u), v: 0, act: 'nod' }), drop: (u) => ({ up: 9 * max(0, 1 - (u * 1.55) ** 2), v: 0, air: u < 0.62, wing: true }), rise: (u) => ({ up: -3.6 * (1 - ease(u)), v: 0, act: 'puff' }), spin: (u) => ({ f: -2.5 * (1 - ease(u)), v: 2, turn: PI * 4 * (1 - ease(u)) }),
  hop: (u) => ({ f: -4 * (1 - u), up: 0.9 * abs(sin(u * PI * 4)), v: 0, air: abs(sin(u * PI * 4)) > 0.2 }), back: (u) => ({ v: 0, turn: PI * (1 - ease(u * 2 - 1)) }),
};

// ---------- what it brings along, out of a few simple shapes. It stands beside the bird, about as high as its knees.
const G = { box: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(0.5, 20, 14), rod: new THREE.CylinderGeometry(0.5, 0.5, 1, 18), cone: new THREE.ConeGeometry(0.5, 1, 18) };
const BUILD = {
  crate: (a) => { a('box', [0, 0.5, 0], [1, 1, 1], '#b9793f'); for (const y of [0.12, 0.88]) a('box', [0, y, 0], [1.06, 0.14, 1.06], '#7d4c24'); }, trophy: (a) => { a('box', [0, 0.14, 0], [0.7, 0.28, 0.7], '#5a3420'); a('rod', [0, 0.5, 0], [0.14, 0.5, 0.14], '#ffcf3a'); a('cone', [0, 1, 0], [0.9, 0.8, 0.9], '#ffcf3a', PI); a('ball', [0, 1.4, 0], [0.7, 0.2, 0.7], '#ffe48a'); },
  broom: (a) => { a('rod', [0, 1.2, 0], [0.09, 2.2, 0.09], '#a8713c'); a('cone', [0, 0.3, 0], [0.7, 0.7, 0.4], '#e8c65a'); }, flag: (a, c) => { a('rod', [0, 1.5, 0], [0.09, 3, 0.09], '#e6ecff'); a('box', [0.65, 2.6, 0], [1.2, 0.7, 0.05], c); a('ball', [0, 3.05, 0], [0.2, 0.2, 0.2], '#ffcf3a'); },
  balloon: (a, c) => { a('rod', [0, 1.1, 0], [0.03, 2.2, 0.03], '#ffffff'); a('ball', [0, 2.7, 0], [1, 1.2, 1], c); a('box', [0, 0.1, 0], [0.4, 0.2, 0.4], '#5a3420'); }, suitcase: (a) => { a('box', [0, 0.45, 0], [1.1, 0.8, 0.4], '#8a4a2c'); a('box', [0, 0.92, 0], [0.4, 0.12, 0.12], '#2a1420'); for (const x of [-0.3, 0.3]) a('box', [x, 0.45, 0], [0.1, 0.84, 0.44], '#e8c65a'); },
  lantern: (a) => { a('rod', [0, 0.08, 0], [0.7, 0.16, 0.7], '#3a2a48'); a('rod', [0, 0.55, 0], [0.5, 0.8, 0.5], '#ffe48a', 0, true); a('cone', [0, 1.12, 0], [0.8, 0.4, 0.8], '#3a2a48'); }, drum: (a, c) => { a('rod', [0, 0.45, 0], [1.1, 0.8, 1.1], c); a('rod', [0, 0.88, 0], [1.16, 0.08, 1.16], '#fff4dc'); a('rod', [0, 0.06, 0], [1.16, 0.1, 1.16], '#ffcf3a'); },
  book: (a, c) => { for (const [y, w, k] of [[0.12, 1, c], [0.36, 0.86, '#e6ecff'], [0.6, 0.94, '#5a3420']]) a('box', [0, y, 0], [w, 0.22, 0.7], k); }, flowers: (a, c) => { a('rod', [0, 0.35, 0], [0.5, 0.7, 0.5], '#5cc8ff'); for (const [x, y, z, k] of [[0, 1.3, 0, c], [-0.28, 1.1, 0.1, '#ffd21f'], [0.28, 1.15, -0.08, '#ff7ad9'], [0.05, 1.02, 0.3, '#ffffff']]) { a('rod', [x * 0.6, y - 0.3, z * 0.6], [0.05, 0.7, 0.05], '#3f9a4d'); a('ball', [x, y, z], [0.32, 0.32, 0.32], k); } },
  cake: (a) => { a('rod', [0, 0.35, 0], [0.12, 0.7, 0.12], '#e6ecff'); a('rod', [0, 0.72, 0], [1.2, 0.06, 1.2], '#e6ecff'); a('rod', [0, 0.95, 0], [0.95, 0.4, 0.95], '#ffd9e8'); a('rod', [0, 1.2, 0], [0.98, 0.12, 0.98], '#ff7ad9'); a('ball', [0, 1.34, 0], [0.2, 0.2, 0.2], '#e0263c'); }, bell: (a) => { a('rod', [0, 0.06, 0], [0.9, 0.12, 0.9], '#5a3420'); a('cone', [0, 0.6, 0], [0.95, 0.95, 0.95], '#ffcf3a'); a('ball', [0, 1.08, 0], [0.22, 0.22, 0.22], '#ffe48a'); },
  umbrella: (a, c) => { a('rod', [0, 1.1, 0], [0.07, 2.2, 0.07], '#3a2a48'); a('cone', [0, 2.35, 0], [2, 0.6, 2], c); },
};
function build(name, color) { const g = new THREE.Group(); BUILD[name]?.((shape, p, s, c, turn = 0, glow = false) => { const m = new THREE.Mesh(G[shape], glow ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })); m.position.set(...p); m.scale.set(...s); m.rotation.x = turn; m.castShadow = !glow; g.add(m); }, color); return g; }

export class SagaFilm {
  constructor(director) { this.D = director; this.ses = director.ses; this.S = this.ses.sim.saga ?? null; this.queue = []; this.key = ''; this.spot = null; if (this.S && this.voices?.on) for (const b of this.S.before.beats) this.voices.ahead(this.bird(), this.S.name, b.text); }
  get voices() { return this.ses.audio?.birds; }
  bird() { return { id: this.S.bond, foe: this.S.foe, tie: this.S.foe ? -100 : this.S.warm ? 60 : 0 }; }
  /** Seconds of the scene before the game: 0 when there is none. */
  static before(s) { return s.saga && !s.saga.quiet ? s.saga.before.secs : 0; }
  /** The scene after the game, or null. */
  get after() { const s = this.ses.sim, S = this.S; if (!S?.after || s.phase !== 'done' || s.game.motor || s.film) return null; const k = fateOf(s, s.birds[S.pal], s.birds[S.who]); return k && this.floor() ? S.after[k] : null; }
  /** Somewhere to stand once the game is over: where it is, where it began, or next to whoever won. */
  floor() {
    if (this.place !== undefined) return this.place; const s = this.ses.sim, b = s.birds[this.S.who], w = s.birds.find((x) => x.rank === 1 && !x.out) ?? b, ok = (x, z) => { try { const y = s.game.floor(s, x, z, b); return Number.isFinite(y) && y > -9 ? { x, y, z } : null; } catch { return null; } }; this.place = null; const free = (x, z) => s.birds.every((o) => o === b || o.out || hypot(o.x - x, o.z - z) > 1.5), ring = [2.4, 3.4].flatMap((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [w.x + d * sin(k * PI / 4), w.z + d * cos(k * PI / 4)])); if (!b.out && free(b.x, b.z)) { const y = ok(b.x, b.z)?.y; if (s.id === 'longShot' || (y !== undefined && b.y - y > 3)) return (this.place = { x: b.x, y: b.y, z: b.z });   /* on the ice, or on top of a tower it has built */ try { if (s.game.floor(s, b.x, b.z, b) > -50 && abs(s.game.floor(s, b.x, b.z, b) - b.y) < 0.5) return (this.place = { x: b.x, y: b.y, z: b.z }); } catch { /* no floor to ask */ } }
    for (const [x, z] of [...(b.out ? [] : [[b.x, b.z]]), [b.x0, b.z0], ...ring]) { const p = free(x, z) && ok(x, z); if (p) { this.place = p; break; } } return this.place;
  }
  /** Which moment is on: { scene, t, u of the entrance, beat, i, at } */
  now(scene, t) { const lead = scene.enter ? ENTER : 0; if (t < lead) return { scene, t, in: t / lead, beat: null, i: -1, at: 0 }; let at = t - lead, i = 0; while (i < scene.beats.length - 1 && at >= scene.beats[i].secs) at -= scene.beats[i++].secs; return { scene, t, in: 1, beat: scene.beats[i], i, at }; }
  /** The camera for this moment. Also puts the bird where the scene wants it. */
  shot(scene, t) {
    const { ses, S, D } = this, N = this.now(scene, t), v0 = ses.view[S.who], name = `${scene === S.before ? 'b' : 'a'}`; if (this.spotOf !== name) { this.spotOf = name; const p = scene === S.before ? v0 : this.floor() ?? v0; this.spot = { x: p.x, y: p.y, z: p.z, psi: v0.psi }; D.key = null; } const P = this.spot; this.N = N;
    ses.view[S.who] = { ...v0, x: P.x, y: P.y, z: P.z, speed: 0, out: false, grounded: true, tilt: 0 }; const L = N.beat ? N.beat.shot : 'far', turn = S.sig.side * (S.sig.turn * (N.beat ? N.at / N.beat.secs - 0.5 : N.in - 0.5)), key = `saga${name}${N.i}`, tall = (this.tall ??= max(3, ses.models[S.who]?.size?.high ?? 3.6)) + 0.7, r = { front: 1.72, low: 1.72, round: 1.85, high: 1.9, far: 2.35, both: 1.8 }[L] * tall * 0.94;
    let e = null; if (L === 'both') e = this.over(P); if (!e) { e = D.close(S.who, key, r, L === 'round' ? turn * 2.6 : turn); const d = hypot(e.p[0] - e.l[0], e.p[2] - e.l[2]), lift = e.p[1] - e.l[1]; e.l[1] = P.y + tall + 0.3 - 0.385 * 2 * d * Math.tan(e.fov * PI / 360); e.p[1] = e.l[1] + lift;   /* its head just below the upper bar, the words in the lower third */ if (L === 'low') { e.p[1] -= 1.1; e.fov = 46; } else if (L === 'high') e.p[1] += 2; } else D.face = [S.who, atan2(e.pal.x - P.x, e.pal.z - P.z)];
    const face = D.face[1]; let w = { f: 0, s: 0, up: 0, turn: 0, v: 0 }; if (N.in < 1) { w = { ...w, ...WAYS[scene.enter](N.in) }; const x = P.x + sin(face) * w.f + cos(face) * w.s * S.sig.side, z = P.z + cos(face) * w.f - sin(face) * w.s * S.sig.side; if (!this.solid(x, z, P.y)) w = { f: 0, s: 0, turn: 0, v: 0, up: 9 * max(0, 1 - (N.in * 1.55) ** 2), air: N.in < 0.62, wing: true }; }
    const v = ses.view[S.who]; v.x += sin(face) * w.f + cos(face) * w.s * S.sig.side; v.z += cos(face) * w.f - sin(face) * w.s * S.sig.side; v.y += w.up; v.speed = w.v; v.stride = t * w.v * 0.42; v.grounded = !w.air; v.airTime = w.air ? 0.5 : 0; this.way = w; D.face = [S.who, face + w.turn * S.sig.side]; this.facing = face; return e;
  }
  solid(x, z, y) { const s = this.ses.sim; try { const f = s.game.floor(s, x, z, s.birds[this.S.who]); return Math.abs(f - y) < 1.2; } catch { return false; } }
  /** Over the player's shoulder, when the two stand at a good distance and nothing is in the way. */
  over(P) {
    const { ses, S, D } = this, a = ses.view[S.pal], dx = a.x - P.x, dz = a.z - P.z, d = hypot(dx, dz); if (a.out || d < 3 || d > 12 || abs(a.y - P.y) > 1.5) return null; for (const k of [1, -1]) { const p = [a.x + (dx / d) * 3.6 + (dz / d) * 1.9 * k, a.y + 3.9, a.z + (dz / d) * 3.6 - (dx / d) * 1.9 * k], l = [P.x, P.y + 1.8, P.z]; if (D.open(p, l, S.who)) return { p, l, fov: 44, pal: a }; } return null;
  }
  /** The scene stands still until the voice for this moment is there, and does not go on before it has finished. Guests on a LAN go by the host's clock. */
  hold(live, dt) {
    const { ses } = this, s = ses.sim, c = s.cine, L = this.line, N = this.N, before = s.phase !== 'done'; if (!L || !this.key || !(live || !before)) return void (this.stop = null); if (this.stop && (this.stop.c !== c || (c && !(c.left > 0)) || s.endSkip)) { this.stop = null; return; }
    const far = ses.wire?.guest && before; L.tick(dt, this.asking ? Infinity : far ? 1.5 : PATIENT); const wait = !L.ready || (N?.beat && N.at > N.beat.secs - 0.25 && this.over10 < 10 && (!L.done || ses.audio.talking?.('saga'))); if (!wait || far) { this.stop = null; return; }
    this.stop ??= { c, left: c?.left, idle: ses.idle }; this.extra += dt; if (L.ready) this.over10 += dt; if (before) { if (c) c.left = this.stop.left; } else ses.idle = this.stop.idle;
  }
  /** Once a frame, on or off: words, sounds, and what stands beside the bird. */
  tick(scene, live) {
    const A = this.ses.audio; if (!scene) { if (this.set) this.set.visible = false; if (this.key) { this.key = ''; this.line = null; if (!this.ended) { for (const q of this.queue) q.drop = true; this.queue = []; } }   /* skipped: what was not said yet stays unsaid. Over by itself: the last words are still finished */ this.drain(); return; }
    const N = this.N, S = this.S; if (!N) return; this.ended = N.i === scene.beats.length - 1 && N.at > N.beat.secs - 0.3; this.dress(N); const key = `${this.spotOf}${N.i}`; if (live && key !== this.key) { this.key = key; if (N.i < 0 || (N.i === 0 && !scene.enter)) A.fx?.(scene.sound); if (N.i < 0 && ['drop', 'dash'].includes(scene.enter)) this.puff = true; if (N.beat) { this.extra = this.over10 = 0; this.stop = null; this.line = new Line(N.beat.text); this.queue.push({ beat: N.beat, key, line: this.line }); if (this.voices?.on) for (const b of scene.beats) this.voices.ahead(this.bird(), S.name, b.text); } }
    if (this.puff && N.in > 0.62) { this.puff = false; const P = this.spot; this.ses.fx.burst(P.x, P.y + 0.2, P.z, 26, [S.sig.light, 0xffffff], 7, 0.8, 5); } this.drain();
  }
  /** One line after the other: nobody is cut off, and nobody talks over themselves. */
  drain() {
    const A = this.ses.audio, q = this.queue[0]; if (!q || this.asking || A.talking?.('saga')) return; this.queue.shift(); const { beat: b } = q, begin = (secs) => q.line.start(secs), S = this.S, old = () => { if (b.say && A.say?.(b.say, { who: 'saga', rate: S.rate, then: begin })) return; const m = A.mumble?.(`live/${b.text}`, 'x-side', b.text); if (!m || !A.say?.(m, { who: 'saga', rate: S.rate, then: begin })) begin(); };
    if (!this.voices?.on) return old(); this.asking = true; this.voices.say(this.bird(), S.name, b.text, { who: 'saga', still: () => { this.asking = false; return !q.drop; }, otherwise: old, started: begin });
  }
  /** The light, and whatever it has brought along. */
  dress(N) {
    const S = this.S, P = this.spot; if (!this.set) { const g = this.set = new THREE.Group(), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.3, 13, 32, 1, true), new THREE.MeshBasicMaterial({ color: S.sig.light, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false })), ring = new THREE.Mesh(new THREE.CircleGeometry(2.3, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: S.sig.light, transparent: true, opacity: 0.28, depthWrite: false })); beam.position.y = 6.5; ring.position.y = 0.05; this.beam = beam; this.prop = build(S.sig.prop, S.sig.light); g.add(beam, ring, this.prop); this.ses.scene.add(g); }
    const on = ease(N.t * 1.4), a = this.facing ?? P.psi, k = S.sig.side; this.set.visible = true; this.set.position.set(P.x, P.y, P.z); this.beam.scale.set(on, 1, on); this.beam.material.opacity = (N.scene.mood === 'dark' ? 0.17 : 0.11) * on; this.prop.position.set(cos(a) * 1.75 * k + sin(a) * 0.35, 0, -sin(a) * 1.75 * k + cos(a) * 0.35); this.prop.rotation.y = a + 0.3 * k; const s = ease((N.t - 0.9) * 2.5); this.prop.scale.setScalar(max(0.001, s * (1 + 0.12 * sin(min(PI, max(0, N.t - 0.9) * 5)))));
  }
  /** How the bird holds itself right now, or null for everybody else. */
  pose(i, scene) {
    if (!scene || !this.N || i !== this.S.who) return null; const N = this.N, q = this.S.sig.speed; if (N.in < 1) { const w = this.way; if (w.wing) return { ...wide, wing: (k) => point(k, 1, 0.4 + 0.4 * sin(N.t * 16), 0), head: [0.1, 0, 0], reach: 2 }; return w.act ? MOVES[w.act](N.t * q, 1) : { head: [0, 0, 0] }; }
    const at = N.at + (this.extra ?? 0), L = this.line, u = ease(at * 3), J = MOVES[scene.sulk && N.i % 2 === 0 ? 'sulk' : N.beat.act](at * q, u), talk = L?.ready && (!L.done || this.ses.audio?.talking?.('saga')) ? 0.05 * sin(at * 15) * sin(at * 3.7) : 0; return { ...J, head: [(J.head?.[0] ?? 0) + talk, J.head?.[1] ?? 0, J.head?.[2] ?? 0] };
  }
  hud(H, scene, w, h, u) {
    const N = this.N, S = this.S, g = H.g, bar = h * 0.09; if (!N) return; g.save(); g.fillStyle = '#12061c'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar); g.restore(); const color = S.foe ? '#ff6f6f' : S.warm ? '#7ee081' : '#ffd21f';
    if (!N.beat) { H.text(S.name, w / 2, h * 0.76, 54 * u, { align: 'center', color, max: w * 0.9 }); H.text(S.rank, w / 2, h * 0.76 + 40 * u, 26 * u, { align: 'center', max: w * 0.9 }); }
    else {
      const size = Math.min(34 * u, w / 22), most = min(w * 0.86, 1000 * u), line = this.line, wait = !line?.ready, L = wait ? [''] : wrap(H, N.beat.text, size, most), y0 = h - bar - 22 * u - (L.length - 1) * size * 1.25, box = L.length * size * 1.25 + 58 * u; g.save(); g.globalAlpha = 0.82; g.fillStyle = '#1c0a30'; g.beginPath(); g.roundRect((w - most) / 2 - 26 * u, h - bar - box - 6 * u, most + 52 * u, box, 18 * u); g.fill(); g.restore();
      H.text(S.name, (w - most) / 2, h - bar - box + 24 * u, 24 * u, { color, max: most * 0.5 }); if (wait && line?.t > BRIEF) dots(g, (w - most) / 2 + 8 * u, y0 - size * 0.3, size, line.t); let left = line?.n ?? 0; L.forEach((t, i) => { if (left > 0) H.text(t.slice(0, left), (w - most) / 2, y0 + i * size * 1.25, size, {}); left -= t.length; });
    } H.text('Any button skips', w - 22 * u, h - bar * 0.38, 17 * u, { align: 'right' });
  }
}
/** Lines that fit, broken between words. */
function wrap(H, text, size, most) { const g = H.g, out = ['']; g.font = `${size}px "Arial Rounded MT Bold",system-ui`; for (const w of text.split(' ')) { const t = out.at(-1) ? `${out.at(-1)} ${w}` : w; if (g.measureText(t).width > most * 0.96 && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; }
