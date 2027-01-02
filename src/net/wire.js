// The two ends of a LAN game. The host's computer runs the only real simulation and tells the others what changed; each guest shows it a blink later
// and works out its own birds' next steps itself, so the controls feel immediate.
import { clamp, wrapAngle } from '../core/math.js';
import { stepFlamingo } from '../sim/FlamingoPhysics.js';
import { STEP } from '../sim/RaceSim.js';
import { inWarp, roadOf, startWarp } from '../track/tour.js';
import { STEP as PSTEP } from '../party/PartySim.js';
import { shapeBird } from '../party/hoopsBody.js';
import { Listener, Teller } from './graph.js';

// ---------- what a player pressed, packed small and never trusted on arrival. at: what a player's cursor is on in a list, see ROW in hang.js
const AXES = ['throttle', 'brake', 'steer', 'pitch', 'mx', 'my', 'ax', 'ay', 'at'], HELD = ['drift', 'boost', 'lookBack', 'analog', 'jump', 'dash', 'fire', 'keys', 'circle', 'sq', 'tri', 'l2', 'r1', 'r3', 'next', 'prev', 'l1', 'r2', 'l3', 'du', 'dd', 'dl', 'dr', 'pad', 'wheel', 'mouse', 'gup', 'gdown'], ONCE = ['honk', 'reset'];
export const packInput = (p) => [AXES.map((k) => Math.round((+p[k] || 0) * 1e3) / 1e3), HELD.reduce((n, k, i) => n | (p[k] ? 1 << i : 0), 0), ONCE.reduce((n, k, i) => n | (p[k] ? 1 << i : 0), 0), (p.taps ?? []).slice(0, 8)];
export function readInput(raw) {
  const [a, h, o, t] = Array.isArray(raw) ? raw : [], p = {}; AXES.forEach((k, i) => { const v = +a?.[i]; p[k] = Number.isFinite(v) ? clamp(v, -1, 1) : 0; }); p.throttle = Math.max(0, p.throttle); p.brake = Math.max(0, p.brake);
  HELD.forEach((k, i) => { p[k] = !!(h & (1 << i)); }); ONCE.forEach((k, i) => { p[k] = !!(o & (1 << i)); }); p.taps = (Array.isArray(t) ? t : []).filter((x) => x === 0 || x === 1 || x === 2 || x === 3).slice(0, 8); return p;
}
export const REST = readInput(null);

/** Host end. seats: [{ peer, seat }] for the players at other computers, in the order they count from 4. */
export class HostWire {
  constructor(ses, seats, send) { this.ses = ses; this.seats = seats; this.out = send; this.tell = new Teller(ses.sim); this.now = seats.map(() => ({ ...REST, taps: [] })); this.last = seats.map(() => 0); this.acks = {}; this.clock = 0; this.since = 1; this.evs = null; this.marks = []; }
  /** Input from another computer. A press is kept until the game has had a chance to see it. */
  heard(peer, n, list, seen) { const age = Number.isFinite(seen) ? clamp(this.ses.sim.time - seen, 0, 0.2) : 0; this.acks[peer] = n; this.seats.forEach((q, i) => { if (q.peer !== peer) return; const p = readInput(list?.[q.seat]), was = this.now[i]; this.last[i] = this.clock; this.now[i] = { ...p, ago: age, late: 0.15, honk: p.honk || was.honk, reset: p.reset || was.reset, taps: [...was.taps, ...p.taps].slice(-8) }; }); }
  /** Local players keep seats 0 to 3; the rest follow. */
  inputs(players) { const out = [...players]; this.now.forEach((q, i) => { const p = this.clock - this.last[i] > 0.5 ? (this.now[i] = { ...REST, taps: [] }) : q;   // a covered window falls silent: let go of everything
    out[4 + i] = { ...p, taps: [...p.taps] }; p.honk = p.reset = false; p.taps = []; }); return out; }
  gone(peer) { this.seats.forEach((q, i) => { if (q.peer === peer) this.now[i] = { ...REST, taps: [] }; }); }
  push(evs, marks, dt) {
    this.clock += dt; this.since += dt; if (!this.evs) this.evs = evs.map(() => []); evs.forEach((e, i) => this.evs[i].push(...e)); this.marks.push(...marks); if (this.since < 1 / 63 && !this.ses.idle) return; this.since = 0;
    const T = this.tell, d = T.diff(), e = this.evs.flatMap((l, i) => (l.length ? [[i, T.copy(l)]] : [])), f = { t: 'f', c: +this.clock.toFixed(4), a: this.acks, d }; if (e.length) f.e = e; if (this.marks.length) f.m = T.copy(this.marks); this.evs = null; this.marks = []; this.out(f);
  }
}

const twin = (r, skip) => { const o = { ...r, events: [] }; for (const k in o) { const v = o[k]; if (v && typeof v === 'object' && !skip.has(k)) { const p = Object.getPrototypeOf(v); if (p === Object.prototype) o[k] = { ...v }; else if (Array.isArray(v)) o[k] = v.slice(); } } return o; };
const KEEP = new Set(['T', 'S', 'ai', 'look', 'mind', 'killer', 'hitBy', 'events', 'foe']);

/** Guest end. me: this computer's number at the host. */
export class GuestWire {
  constructor(ses, me, send) { this.guest = true; this.ses = ses; this.me = me; this.out = send; this.ear = new Listener(ses.sim); this.queue = []; this.play = null; this.a = 0; this.b = 0; this.n = 0; this.past = []; this.ack = 0; this.gap = 1 / 60; this.ghost = new Map(); this.sent = 0; }
  heard(f) { const last = this.queue.at(-1)?.c ?? this.b; if (f.c > last) this.gap = Math.max(this.gap * 0.995, Math.min(0.1, f.c - last)); const now = performance.now(); if (this.at) this.late = Math.max((this.late ?? 0) * 0.99, Math.min(0.15, (now - this.at) / 1000 - (f.c - last))); this.at = now; this.queue.push(f); }
  pull(ses, dt, players, live, evs) {
    const mine = live ? players.slice(0, 4).map(packInput) : [0, 1, 2, 3].map(() => packInput(REST)); this.n++; this.past.push({ n: this.n, dt, p: mine.map(readInput) }); if (this.past.length > 240) this.past.shift(); this.out({ t: 'in', n: this.n, s: +(ses.sim.time - Math.max(0, this.b - (this.play ?? this.b))).toFixed(3), p: mine.slice(0, Math.max(1, ses.sim.locals().length)) });
    if (!this.queue.length && this.play === null) return; const end = this.queue.at(-1)?.c ?? this.b, aim = end - Math.min(0.12, this.gap + 0.004 + (this.late ?? 0) * 0.7);
    if (this.play === null || Math.abs(this.play - aim) > 0.3) this.play = aim; else this.play += dt + (aim - this.play) * Math.min(1, dt * 4);
    while (this.queue.length && (this.play >= this.b || this.queue.length > 30)) {
      const f = this.queue.shift(); ses.snap(); this.ear.apply(f.d); this.ack = f.a?.[this.me] ?? this.ack; this.fresh = true; for (const [i, l] of f.e ?? []) evs[i]?.push(...this.ear.paste(l)); if (f.m) ses.marks?.(this.ear.paste(f.m)); this.a = this.b; this.b = f.c;
    }
    // Own birds live on a steady clock of their own: the moment at the host when what is pressed now will count. Acknowledgements arrive unevenly, so it only leans towards them.
    let air = 0; for (const e of this.past) if (e.n > this.ack) air += e.dt; const want = this.b + Math.min(air, 0.4); if (this.now === undefined || Math.abs(this.now + dt - want) > 0.25) this.now = want; else this.now += dt + (want - this.now - dt) * Math.min(1, dt * 1.2);
    ses.acc = clamp((this.play - this.a) / Math.max(1e-3, this.b - this.a), 0, 1) * (ses.party ? PSTEP : STEP);
  }
  /** Basketball sends who a bird is and never the numbers it plays with (graph.js leaves S out), so a bird who walks on is measured again here,
   *  from this computer's own s.people, before it is played ahead. PartySession.reseat dresses the same bird and asks the same question, so only
   *  the numbers belong here. The field sports keep their own bench (sportRotation), so only a sport with a bench of people and no field bench
   *  is reseated. The body rule runs on a copy: `build` and `position` belong to the graph. */
  reseat(s) {
    const people = s.people; if (!people || s.reserves) return;
    this.seated ??= s.birds.map((b) => b.who);
    s.birds.forEach((b, i) => {
      if (b.who === this.seated[i]) return; this.seated[i] = b.who; const p = people[b.who]; if (!p) return;
      const q = { ...b, S: p.S }; shapeBird(q); b.S = q.S;
    });
  }
  /** Own birds: start from what the host last said and replay everything pressed since. Small disagreements melt away instead of jerking. */
  predict(ses, dt) {
    const s = ses.sim; this.reseat(s);   // who walked on, and the numbers he plays with, before either is played ahead
    if (this.now === undefined) return;   // the host has not said anything yet
    const party = ses.party, G = s.game, on = party ? s.phase === 'play' && G.foresee && !(s.cine?.wait <= 0) : s.phase === 'racing'; if (!on) { this.ghost.clear(); return; }
    for (const r of s.locals()) {
      const g0 = this.ghost.get(r.id); if (r.out || r.finished || (party && r.stun > 0)) { this.ghost.delete(r.id); continue; }
      const q = twin(r, KEEP), step = party ? PSTEP : STEP, run = clamp(this.now - this.b, 0, 0.4); let i = this.past.length, back = run, acc = 0; while (i > 0 && back > 0) back -= this.past[--i].dt; const first = this.past[Math.max(0, i - 1)]; q.held = { jump: !!first?.p[r.human].jump, dash: !!first?.p[r.human].dash, l3: !!first?.p[r.human].l3 }; acc = back;   // back: how much of the oldest press is already in what the host sent
      for (; i < this.past.length; i++) { const e = this.past[i], p = e.p[r.human]; for (acc += e.dt; acc >= step; acc -= step) { if (party) G.foresee(s, q, p, step); else if (!inWarp(q, ses.track, step)) { const road = roadOf(ses.track, q); stepFlamingo(q, { ...p, reset: false }, step, road); startWarp(q, ses.track); } } }
      const go = q.warp > 0 ? 0 : 1, x = q.x + go * (q.vx ?? 0) * acc, z = q.z + go * (q.vz ?? 0) * acc, gx = g0 ? g0.x + g0.vx * dt : x, gz = g0 ? g0.z + g0.vz * dt : z; let ox = (g0?.ox ?? 0) + gx - x, oz = (g0?.oz ?? 0) + gz - z, oy = (g0?.oy ?? 0) + (g0 ? g0.y - q.y : 0), op = (g0?.op ?? 0) + (g0 ? wrapAngle(g0.psi - q.psi) : 0); if (!g0 || Math.hypot(ox, oz) > 5) ox = oz = oy = op = 0;
      const fade = Math.exp(-14 * dt); ox *= fade; oz *= fade; oy *= Math.exp(-30 * dt); op *= Math.exp(-40 * dt); this.ghost.set(r.id, { x, y: q.y, z, psi: q.psi, vx: go * q.vx, vz: go * q.vz, ox, oz, oy, op });
      const v = ses.view[r.id]; if (party && G.carried?.(r)) { Object.assign(v, { view: q.view, tilt: q.tilt }); this.ghost.set(r.id, { x: v.x, y: v.y, z: v.z, psi: v.psi, vx: r.vx, vz: r.vz, ox: 0, oz: 0, oy: 0, op: 0 }); continue; }   // a passenger stays on what carries it, a blink behind like everything else on screen
      Object.assign(v, party ? { view: q.view, tilt: q.tilt, psi: q.psi, vx: q.vx, vz: q.vz, speed: q.speed, stride: q.stride } : { ...q, events: r.events, lap: r.lap, rank: r.rank, dist: r.dist, psi: q.psi + op }); v.x = x + ox; v.z = z + oz; v.y = q.y + oy;
    }
  }
}
