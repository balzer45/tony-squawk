// The shared engine under every party minigame: running, jumping, gliding, dashing and shoving. Fixed step, seeded, no rendering.
import { tread, treads } from './tread.js';
import { hold } from './voice.js';
import { skipFilm } from './film.js';
import { reel, startReel } from './reel.js';
import { clamp, wrapAngle } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { buildTuning } from '../sim/tuning.js';
import { ease, partyStats } from './stats.js';
import { ceiling } from './sportRotation.js';
import { GAMES } from './games.js';

export const STEP = 1 / 60, FIELD = 6;
export const COLORS = ['#ff3f97', '#35c4ff', '#ffd21f', '#4fe07f', '#ff8a2e', '#b98cff', '#7ff5e6', '#ff8f8f'];
export const RUN = 9, JUMP = 9.6, G = 26, DASH = 20, R = 0.88;   // metres and seconds for a stock bird; R is its radius
const REST = { mx: 0, my: 0, ax: 0, ay: 0, jump: false, dash: false, fire: false, taps: [] };

export class PartySim {
  /** entrants: [{ key, name, human: 0..3 | -1, mods, look, skill?, color? }] */
  constructor(id, entrants, { seed = 'PARTY', skill = 0.6, game = GAMES[id], extra = {} } = {}) {   // game, extra: how the hangouts bring their own rules
    if (!game) throw new Error(`Unknown minigame: ${id}`); if (game.variant) game = game.variant(extra);
    Object.assign(this, { id, game, skill, seed, rng: makeRng(`${seed}/${id}`), time: -3.4, phase: 'countdown', marks: [], limit: game.time, ...extra }); if (this.film) this.time = -0.05;   // the film takes the place of three, two, one
    this.birds = entrants.map((e, i) => ({
      id: i, key: e.key, name: e.name, ...(e.phone ? { phone: true } : {}), ...(e.tag ? { tag: String(e.tag).slice(0, 90) } : {}), at: e.at, kits: e.kits, cars: e.cars, ...(e.court ? { court: e.court } : {}), human: e.human, ...(e.corner === undefined ? {} : { corner: e.corner }), ...(e.bird === undefined ? {} : { bird: e.bird, slot: e.slot, solo: !!e.solo }), color: e.color ?? COLORS[i], S: partyStats(buildTuning(e.mods ?? {})), skill: clamp(e.skill ?? skill + this.rng.range(-0.1, 0.1), 0.05, 1),
      x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, psi: Math.PI, view: 0, tilt: 0, speed: 0, stride: 0, yawRate: 0, grounded: true, airTime: 0, stun: 0, safe: 0,
      dashT: 0, dashX: 0, dashZ: 0, charge: 0, wind: 1, zip: 0, latch: false, blown: false, held: {}, out: false, outAt: 0, finished: false, score: 0, rank: 1, hitBy: null, hitAt: -9, events: [], mind: { t: 0, inp: {} },
    }));
    this.birds.forEach((b) => { b.charge = this.charges(b); });
    game.init(this); this.birds.forEach((b) => { b.x0 = b.x; b.z0 = b.z; }); this.rank(); if (this.films !== undefined) startReel(this);
  }
  humans() { return this.birds.filter((b) => b.human >= 0); }
  /** Players at this screen; people at other computers on a LAN count from 4. */
  locals() { return this.birds.filter((b) => b.human >= 0 && b.human < 4); }
  alive() { return this.birds.filter((b) => !b.out); }
  /** Survival games stop at the last bird standing. A bird playing alone keeps going until it falls. */
  settled() { return this.alive().length <= (this.birds.length > 1 ? 1 : 0); }
  charges(b) { return 1 + (b.S.tank >= 1.25 ? 1 : 0); }
  mark(type, x, y, z, more) { this.marks.push({ type, x, y, z, ...more }); }
  tell(b, type, more) { b.events.push({ type, ...more }); }
  say(b, text, color) { b.events.push({ type: 'say', text, color }); }

  step(inputs = []) {
    const dt = STEP, was = this.time; if (this.films && reel(this, inputs, dt)) return; this.time += dt;
    if (this.phase === 'countdown') {
      for (const n of [3, 2, 1]) if (was < -n && this.time >= -n) this.birds.forEach((b) => this.tell(b, 'count', { n }));
      if (this.time < 0) { this.game.ready?.(this, inputs); return; }
      this.phase = 'play'; this.birds.forEach((b) => this.tell(b, 'go'));
    }
    skipFilm(this, inputs);
    if (this.phase === 'done') { for (const b of this.birds) if (!b.out && !this.game.own) this.move(b, 0, 0, REST, dt); return; }
    for (const b of this.birds) {
      if (b.stun > 0) b.stun -= dt; if (b.safe > 0) b.safe -= dt;
      b.charge = Math.min(this.charges(b), b.charge + (dt / 1.7) * b.S.recharge);
      if (b.out) { if (b.human >= 0 && inputs[b.human]) this.game.dead?.(this, b, this.read(inputs[b.human])); continue; }
      const raw = inputs[b.human] ?? REST, inp = b.inp = b.human >= 0 ? this.steer(b, this.read(raw)) : this.think(b, dt);
      if (this.game.own) this.game.own(this, b, inp, dt); else this.move(b, inp.wx, inp.wz, inp, dt);
    }
    if (!this.game.ghosts) this.bump();
    if (this.hosting) hold(this, dt); this.game.step(this, dt); this.rank();
    if (this.time >= this.limit || this.game.over?.(this)) { this.game.end?.(this); this.rank(); this.phase = 'done'; this.birds.forEach((b) => this.tell(b, 'finish')); }
  }

  /** Buttons as this game understands them. Where birds can sprint, the right trigger does that and nothing else; on the keyboard it is Q or comma. */
  read(p) { const q = this.game.sprint ? { ...p, fire: !!p.fire && !p.r2, run: !!p.r2 || (!!p.keys && !!p.l2) } : p; return this.game.input?.(q, this) ?? q; }
  /** Stick to world. The view yaw is 0 when everyone shares one camera; right on screen is minus x there. */
  steer(b, p) {
    let { mx = 0, my = 0 } = p; const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    const s = Math.sin(b.view), c = Math.cos(b.view);
    return { ...REST, ...p, mx, my, wx: s * my - c * mx, wz: c * my + s * mx };
  }
  /** Rivals decide a few times a second and hold it, so better ones are quicker rather than psychic. */
  think(b, dt) {
    const M = b.mind, slow = ease(b), fresh = (M.t -= dt) <= 0; if (fresh) { M.t = 0.26 - 0.19 * b.skill + 0.22 * slow; M.inp = { ...REST, wx: 0, wz: 0, ...this.game.bot(this, b) }; if (this.rng.chance((1 - b.skill) * 0.2)) { M.inp.wx *= 0.25; M.inp.wz *= 0.25; } const m = Math.hypot(M.inp.wx, M.inp.wz); if (m > 1) { M.inp.wx /= m; M.inp.wz /= m; } M.inp.wx *= 1 - 0.2 * slow; M.inp.wz *= 1 - 0.2 * slow; }
    if (slow && this.time > 0) { if ((M.idle = (M.idle ?? this.rng.range(1, 5)) - dt) < -0.35 - 0.6 * slow) M.idle = this.rng.range(2.5, 6.5); if (M.idle < 0) return { ...REST, wx: M.inp.wx * 0.25, wz: M.inp.wz * 0.25 }; }   // a beginner loses the plot now and then
    const out = this.game.live && !fresh ? { ...M.inp, ...this.game.live(this, b, dt) } : M.inp; return this.game.sprint ? { ...out, run: Math.hypot(out.wx ?? 0, out.wz ?? 0) > 0.9 && (this.game.effort ? this.game.effort(this, b) : this.keen(b)) } : out;
  }
  /** Does a rival feel like sprinting? It runs down to its last breath and rests; better ones rest for less long. */
  keen(b) { const M = b.mind; if (b.blown || b.wind < 0.12) M.run = false; else if (b.wind > 0.95 - 0.5 * b.skill) M.run = true; return !!M.run; }
  /** Sprinting: hold the button, or click the stick once and keep going until it is let go. Returns how much faster that makes the bird.
   *  game.sprint: { secs: how long a full breath lasts, more: how much faster }. The boost tank stretches a breath, recharge brings it back. */
  pace(b, inp, want, dt, o = {}) {
    const G = this.game.sprint, S = b.S; if (inp.l3 && !b.held.l3) b.latch = !b.latch; b.held.l3 = !!inp.l3; if (want < 0.3) b.latch = false;
    b.sprint = !!(inp.run || b.latch) && want > 0.3 && b.stun <= 0 && !b.blown && o.run !== false;
    if (b.sprint) { b.wind = Math.max(0, b.wind - dt / (G.secs * (o.breath ?? 1) * S.tank ** 0.5)); if (b.wind <= 0) { b.blown = true; b.latch = false; } } else { const cap = Number.isFinite(b.energy) ? ceiling(b) : 1; b.wind = b.wind > cap ? Math.max(cap, b.wind - dt * 0.4) : Math.min(cap, b.wind + (dt / 4.5) * S.recharge); if (b.wind > 0.3) b.blown = false; }   // the four team sports (sportRotation.js): a tired bird breathes back only as far as its legs allow, never through its ceiling
    // When sprint stamina empties (b.blown), maintain momentum briefly (G.coast) instead of slamming to a halt; voluntary release drops crisp for cuts.
    const drop = b.blown && G.coast && want > 0.3 ? 1 / G.coast : 5;
    b.zip = clamp(b.zip + (b.sprint ? dt * 5.5 : -dt * drop), 0, 1); return 1 + (o.more ?? G.more) * b.zip;
  }

  /** On foot. o: { max: speed multiplier, ice: 0..1 of normal traction, dash: false to forbid, push and halt: how quickly the feet change speed and direction, and stop }. */
  move(b, wx, wz, inp, dt, o = this.game.feel?.(this, b) ?? {}) {
    const S = b.S, ice = o.ice ?? 1; if (b.stun > 0) wx = wz = 0; wx ||= 0; wz ||= 0;
    const want = Math.hypot(wx, wz), top = RUN * S.speed * (o.max ?? 1) * (this.game.sprint ? this.pace(b, inp, want, dt, o) : 1), was = b.psi;
    if (inp.dash && !b.held.dash && b.charge >= 1 && b.stun <= 0 && o.dash !== false) {
      const k = want > 0.2 ? 1 / want : 0; b.dashX = k ? wx * k : Math.sin(b.psi); b.dashZ = k ? wz * k : Math.cos(b.psi); b.charge -= 1; b.dashT = 0.2; b.psi = o.face ?? Math.atan2(b.dashX, b.dashZ); this.tell(b, 'dash');
    }
    if (b.dashT > 0) { b.dashT -= dt; const v = DASH * (0.75 + 0.25 * S.dash) * (o.max ?? 1); b.vx = b.dashX * v; b.vz = b.dashZ * v; }
    else if (this.game.tread && treads(b, o)) tread(b, wx, wz, top, dt, { push: o.push, halt: o.halt, build: o.push === undefined });
    else {
      b.cutting = false; b.dig = b.kick = 0; const tx = wx * top, tz = wz * top, dx = tx - b.vx, dz = tz - b.vz, d = Math.hypot(dx, dz), v = Math.hypot(b.vx, b.vz);
      // Starting, stopping and turning are three different upgrades.
      const across = want > 0.1 && v > 1 ? Math.abs(b.vx * wz - b.vz * wx) / (v * want) : 0;
      let rate = want < 0.1 ? 34 * S.stop * (o.halt ?? 1) : 38 * (S.accel * (1 - across) + S.turn * across) * (o.push ?? 1); rate *= (b.grounded ? (ice < 1 ? ice * S.grip : 1) : 0.4 * S.air) * (b.stun > 0 ? 0.25 : 1);
      if (d > 1e-6) { const k = Math.min(1, (rate * dt) / d); b.vx += dx * k; b.vz += dz * k; }
    }
    if (inp.jump && !b.held.jump && b.grounded && b.stun <= 0 && o.jump !== false) { b.vy = JUMP * Math.sqrt(S.jump); b.grounded = false; this.tell(b, 'jump'); }
    b.held.jump = !!inp.jump; b.held.dash = !!inp.dash; b.gliding = !b.grounded && b.vy < 0 && !!inp.jump && b.stun <= 0;
    b.x += b.vx * dt; b.z += b.vz * dt; this.game.walls?.(this, b);
    this.fall(b, b.gliding ? G * 0.42 / S.glide : G, dt);
    if (o.face !== undefined) b.psi = o.face; else if (want > 0.15 && b.dashT <= 0) b.psi += wrapAngle(Math.atan2(wx, wz) - b.psi) * Math.min(1, 13 * S.turn * dt);
    b.speed = Math.hypot(b.vx, b.vz); b.yawRate = wrapAngle(b.psi - was) / dt;
    const st = b.stride; b.stride += (b.grounded ? b.speed : 0) * dt / (this.game.pace?.(b.speed) ?? 2.1); if (Math.floor(st) !== Math.floor(b.stride) && b.speed > 2) this.tell(b, 'step', { gear: 1, rpm: b.zip > 0.5 ? 0.7 : 0.4 });
  }
  fall(b, g, dt) {
    const floor = this.game.floor(this, b.x, b.z, b), up = b.grounded;
    if (b.grounded && floor > b.y - 0.35 && floor < b.y + 0.7) { b.y = floor; b.vy = 0; b.airTime = 0; return; }
    b.grounded = false; b.airTime += dt; b.vy -= g * (this.grav ?? 1) * dt; b.y += b.vy * dt;
    if (up) b.coyote = this.time;
    if (b.vy <= 0 && b.y <= floor && b.y > floor - 1.4) { const hard = -b.vy; b.y = floor; b.vy = 0; b.grounded = true; if (b.airTime > 0.2) this.tell(b, 'land', { grade: 'ok', force: clamp(hard / 16, 0.1, 1) }); b.airTime = 0; return; }
    if (this.phase !== 'done' && b.y < (this.game.abyss?.(this, b) ?? -13)) this.game.fell?.(this, b);
  }

  /** Bodies push apart; a dash sends the other bird flying, less far if it has good balance. */
  bump() {
    const A = this.birds; const r = this.game.radius ?? R;
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], b = A[j]; if (a.out || b.out || a.fly || b.fly || a.ghost || b.ghost || Math.abs(a.y - b.y) > 2.4) continue;
      let nx = b.x - a.x, nz = b.z - a.z, d = Math.hypot(nx, nz); if (d >= r * 2) continue; if (d < 1e-4) { nx = 1; nz = 0; d = 1; } nx /= d; nz /= d;
      const gap = (r * 2 - d) / 2, meet = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, own = this.game.press; if (!own) { a.x -= nx * gap; a.z -= nz * gap; b.x += nx * gap; b.z += nz * gap; }
      const da = a.dashT > 0 && a.dashX * nx + a.dashZ * nz > 0.3, db = b.dashT > 0 && b.dashX * nx + b.dashZ * nz < -0.3;
      if (da && b.safe <= 0) this.shove(b, nx, nz, 15 * a.S.dash, 4.5, a); if (db && a.safe <= 0) this.shove(a, -nx, -nz, 15 * b.S.dash, 4.5, b);
      if (da) a.dashT = 0; if (db) b.dashT = 0;
      if (own) own.call(this.game, this, a, b, nx, nz, gap * 2, da, db); else if (!da && !db) { const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (rel > 0) { const k = rel * 0.6, w = b.S.steady / (a.S.steady + b.S.steady); a.vx -= nx * k * w * 2 * 0.8; a.vz -= nz * k * w * 2 * 0.8; b.vx += nx * k * (1 - w) * 2 * 0.8; b.vz += nz * k * (1 - w) * 2 * 0.8; if (rel > 3.5) { a.hitBy = b; b.hitBy = a; a.hitAt = b.hitAt = this.time; } if (rel > 5) { this.tell(a, 'bump', { force: 0.4 }); this.tell(b, 'bump', { force: 0.4 }); } } }
      this.game.touch?.(this, a, b, da, db, meet);
    }
  }
  shove(b, nx, nz, power, lift, by = null) {
    const k = power / b.S.steady; b.vx = nx * k; b.vz = nz * k; b.vy = Math.max(b.vy, lift); b.grounded = false; b.dashT = 0; b.stun = Math.max(b.stun, 0.38 / b.S.steady);
    if (by) { b.hitBy = by; b.hitAt = this.time; } this.tell(b, 'bump', { force: 1 }); if (by) this.tell(by, 'bump', { force: 0.5 }); this.mark('pow', b.x, b.y + 1.6, b.z, { color: b.color });
  }
  knockOut(b) { if (b.out) return; b.out = true; b.outAt = this.time; this.tell(b, 'eliminated'); this.mark('poof', b.x, Math.max(b.y, -6) + 1.5, b.z, { color: b.color }); }
  spawnAt(b, x, z, psi = Math.PI, y = 0) { Object.assign(b, { x, z, y, vx: 0, vy: 0, vz: 0, psi, grounded: true, airTime: 0, stun: 0, dashT: 0 }); }
  ring(r, psi = Math.PI) { const n = this.birds.length; this.birds.forEach((b, i) => { const a = (i / n) * Math.PI * 2; this.spawnAt(b, Math.sin(a) * r, Math.cos(a) * r, psi); }); }
  nearest(b, list = this.alive(), test = () => true) { let best = null, bd = Infinity; for (const o of list) { if (o === b || !test(o)) continue; const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd) { bd = d; best = o; } } return best && { o: best, d: bd }; }

  /** Higher worth is better; equal worth shares a place. */
  worth(b) { return this.game.worth ? this.game.worth(this, b) : this.game.survival ? (b.out ? b.outAt : 1e6 + b.score) : b.score; }
  rank() { const w = this.birds.map((b) => this.worth(b)); this.birds.forEach((b, i) => { b.rank = 1 + w.filter((x) => x > w[i] + 1e-9).length; }); this.ranked = [...this.birds].sort((a, b) => a.rank - b.rank || a.id - b.id); }
}
