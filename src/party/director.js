// What the films of reel.js look like: a flight over the arena and a close look at the players, big moments again in slow motion, and the winner. Only pictures: nothing here changes a game.
import { clamp, lerp, lerpAngle } from '../core/math.js';
import { clear } from './arena.js';
import { filmHUD } from './film.js';
import { HERO, reeling } from './reel.js';
import { SagaFilm } from './sagaFilm.js';

const { sin, cos, atan2, hypot, max, min } = Math, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, FLY = 2;
/** Seconds the winner's shot adds to the end of a game, and when it begins. */
export const BOW = 0.9, OUTRO = 5.2;
const plain = (v) => v === null || typeof v !== 'object' && typeof v !== 'function', KEEP = new Set(['phase', 'cine', 'cines', 'cineAt', 'cineHeld', 'limit', 'films', 'endT', 'endSkip']);
const simple = (o) => { const q = {}; for (const k in o) if (plain(o[k]) && !KEEP.has(k)) q[k] = o[k]; return q; };

export class Director {
  constructor(ses) { this.ses = ses; this.tape = []; this.head = 0; this.at = null; this.say = ''; this.last = null; this.records = ses.sim.cines > 0; this.saga = ses.sim.saga && ses.sim.films ? new SagaFilm(this) : null; }
  /** The scene of a friend or a foe that is on right now: [scene, seconds into it] or null. */
  get met() {
    const F = this.saga, s = this.ses.sim, c = s.cine; if (!F) return null; if (reeling(s)) { const t = c.span - c.left - FLY; return c.k === 'open' && !F.S.quiet && t >= 0 ? [F.S.before, t] : null; }
    const A = s.phase === 'done' && !s.endSkip ? F.after : null, t = A ? this.ses.idle - this.bows : -1; return A && t >= 0 && t < A.secs + 1 ? [A, t] : null;
  }
  /** When the winner has had their moment. */
  get bows() { return this.winners().length ? OUTRO : 1.4; }
  /** open, replay, hero, end, or nothing at all. */
  get mode() {
    const { ses } = this, s = ses.sim; if (!s.films) return ''; if (this.met) return 'saga'; if (reeling(s)) return s.cine.k === 'open' ? 'open' : s.cine.span - s.cine.left < s.cine.span - HERO && this.tape.length > 9 ? 'replay' : 'hero';
    return s.phase === 'done' && !s.film && !s.game.motor && ses.idle > BOW && !ses.kcam?.busy && this.winners().length ? 'end' : '';
  }
  winners() { const s = this.ses.sim; if (s.phase !== 'done' || s.birds.length < 2) return []; if (!s.birds.some((b) => b.rank === 1)) s.rank(); const W = s.birds.filter((b) => b.rank === 1); return W.length < s.birds.length ? W.filter((b) => !b.out && b.y > -9) : []; }
  /** How long the end of the game stays on the screen. */
  get stay() { const s = this.ses.sim; return !s.films || s.film || s.game.motor || s.birds.length < 2 ? 2.6 : s.endSkip ? 0 : this.saga?.after ? this.bows + this.saga.after.secs : this.winners().length ? OUTRO : 2.6; }

  // ---------- the tape
  /** After every frame of play. What was drawn is kept as it is: the birds of the next frame are new ones. */
  keep() {
    const s = this.ses.sim; if (!this.records || s.phase !== 'play') return; const T = this.tape, end = T.at(-1); if (end && s.time - end.t < 1 / 75) return;
    T.push({ t: s.time, birds: this.ses.view, ball: s.ball ? simple(s.ball) : null, s: simple(s) }); while (s.time - T[0].t > 7) T.shift();
  }
  /** Puts the game back to how it stood then, for the picture only. Always followed by back(). */
  rewind() {
    const { ses } = this, s = ses.sim, c = s.cine, T = this.tape, t = min(c.to, c.from + (c.span - c.left) * c.rate); let i = T.findIndex((f) => f.t >= t); if (i < 0) i = T.length - 1; const b = T[i], a = T[max(0, i - 1)], u = clamp((t - a.t) / max(1e-4, b.t - a.t), 0, 1);
    this.was = { view: ses.view, birds: s.birds.map((o) => ({ ...o })), ball: s.ball && { ...s.ball }, s: simple(s) };
    ses.view = b.birds.map((q, k) => { const p = a.birds[k] ?? q, far = hypot(q.x - p.x, q.z - p.z) > 4; return far ? { ...q } : { ...q, x: lerp(p.x, q.x, u), y: lerp(p.y, q.y, u), z: lerp(p.z, q.z, u), psi: lerpAngle(p.psi, q.psi, u), stride: lerp(p.stride, q.stride, u) }; });
    s.birds.forEach((o, k) => { const v = ses.view[k]; for (const key in v) if (key !== 'events' && key !== 'human' && key !== 'S') o[key] = v[key]; }); for (const k in b.s) if (plain(s[k]) && s[k] !== undefined) s[k] = b.s[k];
    if (s.ball && b.ball) { Object.assign(s.ball, b.ball); if (a.ball && hypot(a.ball.x - b.ball.x, a.ball.z - b.ball.z) < 4) for (const k of ['x', 'y', 'z']) s.ball[k] = lerp(a.ball[k], b.ball[k], u); this.ball = { x: s.ball.x, y: s.ball.y, z: s.ball.z }; } else this.ball = null;
  }
  back() {
    const W = this.was, s = this.ses.sim; if (!W) return; this.was = null; const home = (o, w) => { for (const k in o) if (!(k in w)) delete o[k]; Object.assign(o, w); };
    s.birds.forEach((o, k) => home(o, W.birds[k])); if (W.ball) home(s.ball, W.ball); for (const k in simple(s)) if (!(k in W.s)) delete s[k]; Object.assign(s, W.s);
  }

  // ---------- the cameras
  /** The usual view of this game, as a place to look from and one to look at. */
  usual() {
    const { ses } = this, G = ses.sim.game; if (this.home) return this.home; if (typeof G.camera === 'object' && !G.eye) return (this.home = { p: [0, G.camera.y, -G.camera.z], l: [0, G.camera.look ?? 0, G.camera.at ?? 0], fov: G.camera.fov }); if (G.eye) { const e = G.eye(ses.sim); return (this.home = { p: [...e.p], l: [...e.l], fov: e.fov }); }
    return null;
  }
  /** Which way a camera should stand from here: where the usual one is, or in front of the bird. */
  side(v) { const s = this.ses.sim, h = this.usual(); if (s.id === 'flamingoal' && Math.abs(v.x) > 8) return atan2(-v.x, -v.z);   /* out of the goal, not through its posts */
    return h ? atan2(h.p[0] - h.l[0], h.p[2] - h.l[2]) : v.psi; }
  /** Nobody and no wall between the camera and the bird. */
  open(p, l, me) {
    const s = this.ses.sim, dx = l[0] - p[0], dz = l[2] - p[2], L = dx * dx + dz * dz || 1; if (s.boxes || s.crates || this.ses.first || s.game.camera === 'orbit') { try { for (const y of [this.ses.view[me].y + 1, p[1]]) if (!clear(s, l[0], l[2], p[0], p[2], y)) return false; } catch { /* an arena without walls */ } }
    for (const b of s.ball ? [...this.ses.view, { ...s.ball, id: -1 }] : this.ses.view) { if (b.id === me || b.out) continue; const u = clamp(((b.x - p[0]) * dx + (b.z - p[2]) * dz) / L, 0, 0.94), d = hypot(b.x - p[0] - dx * u, b.z - p[2] - dz * u); if (d < 1.25 && Math.abs(b.y - me2(this.ses, me)) < 5) return false; } return true;
  }
  /** A close look at one bird. key: the same angle is kept as long as this stays the same. */
  close(i, key, r = 6.4, turn = 0) {
    const v = this.ses.view[i], y = v.y + 2.15 + (this.ses.fits?.[i] ? 0.4 : 0), l = [v.x, y, v.z], cam = (a, far) => [v.x + sin(a) * r * far, y + 0.45, v.z + cos(a) * r * far];
    if (this.key !== key) { this.key = key; const a = this.side(v); this.angle = [a + 0.3, 1.35, 2.6]; out: for (const far of [1, 0.8, 0.62]) for (const w of [0.3, -0.3, 0.75, -0.75, 1.2, -1.2, 0, 1.8, -1.8, 2.6, -2.6]) if (this.open(cam(a + w, far), l, i) && this.open(cam(a + w + 0.3, far), l, i)) { this.angle = [a + w, far, 0]; break out; } }
    this.face = [i, this.angle[0] + turn + (i % 2 ? 0.4 : -0.4)]; const p = cam(this.angle[0] + turn, this.angle[1]); p[1] += this.angle[2]; return { p, l, fov: 42 };   /* nothing but neighbours all round: over their heads */
  }
  /** Who is introduced: the players first, then whoever is left, three at most (four if that many play). */
  cast() { const s = this.ses.sim, H = this.ses.humans.slice(0, 4), rest = s.birds.filter((b) => b.human < 0 && !H.includes(b)).sort((a, b) => !!b.tag - !!a.tag); return (this.list ??= [...H, ...s.birds.filter((b) => b.human >= 4), ...rest].slice(0, max(3, H.length)).filter((b) => !b.out)); }
  shot() {
    const { ses } = this, s = ses.sim, m = this.mode, c = s.cine;
    this.face = null; if (m === 'saga') return this.saga.shot(...this.met); if (m === 'open') {
      const t = c.span - c.left, L = this.cast(), each = (c.span - FLY) / max(1, L.length); if (t >= FLY && L.length) { const i = min(L.length - 1, Math.floor((t - FLY) / each)), u = (t - FLY) / each - i; this.now = { b: L[i], t: u * each }; return this.close(L[i].id, `o${i}`, 6.6 - u * 0.9, (i % 2 ? -1 : 1) * 0.16 * (u - 0.5)); }
      this.now = null; const h = this.usual(), u = ease(t / FLY); if (h) { const d = [0, 1, 2].map((k) => h.p[k] - h.l[k]), tight = !!s.game.eye, a = tight ? lerp(-0.09, 0.05, u) : lerp(-0.42, 0.06, u), z = tight ? lerp(1, 0.96, u) : lerp(1.18, 0.9, u);   /* a stadium has stands on every side */  return { p: [h.l[0] + (d[0] * cos(a) + d[2] * sin(a)) * z, h.l[1] + d[1] * (tight ? lerp(1.5, 1, u) : lerp(0.82, 0.95, u)), h.l[2] + (d[2] * cos(a) - d[0] * sin(a)) * z], l: h.l, fov: h.fov }; }
      const v = ses.view[L[0]?.id ?? 0], w = v.psi + lerp(2.5, 1.2, u), r = lerp(26, 15, u); return { p: [v.x + sin(w) * r, v.y + lerp(24, 13, u), v.z + cos(w) * r], l: [v.x, v.y + 2, v.z], fov: 52 };
    }
    if (m === 'replay') {
      const v = ses.view[c.who], o = this.ball ?? v, k = clamp(1 - hypot(o.x - v.x, o.z - v.z) / 26, 0.25, 0.75), x = lerp(o.x, v.x, k), z = lerp(o.z, v.z, k), y = v.y + 1.6 + max(0, (this.ball?.y ?? 0) - 3) * (1 - k); if (this.at !== c.from) { this.at = c.from; this.eye = { x, y, z, a: this.side(v) + (c.who % 2 ? 0.75 : -0.75) }; }
      const E = this.eye, q = 0.12, wide = hypot(o.x - v.x, o.z - v.z); E.x += (x - E.x) * q; E.y += (y - E.y) * q; E.z += (z - E.z) * q; const r = clamp(9 + wide * 0.75, 9, s.id === 'tennis' ? 17 : 34), a = E.a + 0.14 * (c.span - c.left) * (c.who % 2 ? -1 : 1) * 0.5, p = [E.x + sin(a) * r, max(1.7, E.y + r * 0.22), E.z + cos(a) * r]; if (s.id === 'tennis') { p[0] = clamp(p[0], -s.W - 3, s.W + 3); p[2] = clamp(p[2], -14, 14); p[1] = max(p[1], 4.5); } return { p, l: [E.x, E.y, E.z], fov: 46 };
    }
    if (m === 'hero') return this.close(c.who, `h${c.from}`, 5.8, 0.12 * (HERO - c.left));
    const W = this.winners(), t = ses.idle - BOW, w = W.find((b) => b.human >= 0) ?? W[0]; const e = this.close(w.id, 'end', 7.6 - min(1, t * 0.3), 0.22 * sin(t * 0.7)); e.l[1] += 0.5; return e;   /* room to jump for joy */
  }
  aim(cam, aspect) { const e = this.mode === 'saga' ? this.shotNow ?? this.shot() : this.shot(), far = max(1, min(1.5, 1.35 / aspect)); cam.fov = e.fov * far; cam.position.set(...e.p); cam.lookAt(...e.l); }
  /** Once a frame: the sounds that go with a new shot. */
  tick(live, dt = 0) {
    const { ses } = this, s = ses.sim; this.saga?.hold(live, dt); const M = this.met; if (M) { this.shotNow = this.shot(); const f = this.face; ses.view[f[0]] = { ...ses.view[f[0]], psi: f[1] }; } this.saga?.tick(M?.[0] ?? null, live || s.phase === 'done'); if (this.mode && this.mode !== 'replay' && this.mode !== 'saga') { this.shot(); const v = this.face && ses.view[this.face[0]]; if (v && !v.race && !(v.y > 6)) ses.view[this.face[0]] = { ...v, psi: this.face[1] }; }   // whoever is shown turns to the camera
    const m = live || s.phase === 'done' ? this.mode : '', A = ses.audio, key = m === 'open' ? `open${this.now ? this.now.b.id : ''}` : m; if (key === this.last) return; this.last = key; if (!m || m === 'saga') return;
    if (key === 'open') A.fx?.('curtain'); else if (m === 'open') { const b = this.now.b; A.fx?.('spotlight'); ses.fx.burst(b.x, b.y + 3.6, b.z, 26, [b.color, 0xffffff], 7, 0.9, 5); } else if (m === 'replay') A.fx?.('spotlight'); else if (m === 'hero') A.fx?.('applause'); else if (m === 'end') { A.fx?.('bigCheer'); A.fx?.('confetti', { after: 0.2 }); for (const b of this.winners().slice(0, 4)) ses.fx.burst(b.x, b.y + 5, b.z, 120, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 14, 2.6, 5); }
  }
  /** Is this bird the one the camera looks at? Then it shows off. */
  proud(i) { const m = this.mode; return m === 'open' ? this.now?.b.id === i : m === 'hero' ? this.ses.sim.cine.who === i : false; }
  hud(H, w, h, u) {
    const { ses } = this, s = ses.sim, m = this.mode, c = s.cine; if (m === 'saga') return this.saga.hud(H, this.met[0], w, h, u); if (m === 'open') { const n = this.now; return n ? filmHUD(H, { title: n.b.name, sub: n.b.tag ? n.b.tag : n.b.human >= 0 ? s.game.teams || s.game.versus ? 'Ready to play' : 'Ready' : 'Out to spoil it', color: n.b.color, t: n.t, card: true }, w, h, u) : filmHUD(H, { title: s.game.name, sub: s.game.title ?? '', t: c.span - c.left - 0.15 }, w, h, u); }
    if (m === 'end') { const W = this.winners(); return filmHUD(H, { title: s.game.final ? s.game.final(s) : W.length > 3 ? `${W.find((b) => b.human >= 0)?.name ?? W[0].name}'s side wins!` : `${W.map((b) => b.name).join(' and ')} ${W.length > 1 ? 'win' : 'wins'}!`, color: W[0].color, t: ses.idle - BOW, card: true }, w, h, u, 'Any button goes on'); }
    filmHUD(H, { title: c.title, sub: c.sub, color: c.color, t: c.span - c.left, card: true }, w, h, u, m === 'replay' ? 'Replay. Any button skips' : 'Any button skips');
  }
}
const me2 = (ses, i) => ses.view[i]?.y ?? 0;
