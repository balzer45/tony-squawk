// Engines, tires, wind and steel. Every engine note is built from its own firing order: single explosions sent down an exhaust pipe, recorded at several speeds, on the gas and off it, and blended by revs and load.
import { clamp, damp } from '../core/math.js';
import { groundAt } from './road.js';

const RATE = 22050;
/** stock: a crossplane V8 whose two banks fire unevenly, which is what makes it burble. grand: a small V6 with a turbine in the pipe, three bangs a turn. */
const BUILD = {
  stock: { at: [1000, 1700, 2500, 3400, 4300, 5300, 6400, 7600, 8900], cyl: 8, turns: 2, bank: [0, 1, 0, 0, 1, 0, 1, 1], pipes: [0.0068, 0.0089], ring: [[92, 5, 1], [188, 6, 0.9], [410, 5, 0.55], [860, 4, 0.36], [1750, 3, 0.2]], bite: 0.55, rasp: 0.34, uneven: 0.2, body: [[62, 1.1, 1], [135, 1.4, 0.8]], rumble: 0.5, dark: [2300, 1300] },
  grand: { at: [3600, 4700, 5800, 6900, 8000, 9100, 10200, 11300, 12400], cyl: 6, turns: 2, bank: [0, 1, 0, 1, 0, 1], pipes: [0.0031, 0.0034], ring: [[240, 4, 0.8], [520, 5, 1], [1150, 5, 0.8], [2300, 4, 0.5], [4200, 3, 0.25]], bite: 0.8, rasp: 0.3, uneven: 0.16, body: [[95, 1.1, 1], [210, 1.4, 0.9]], rumble: 0.42, dark: [3300, 1900] },
};
const cache = {};
/** One second or so of engine at a steady speed, closed into a loop. load: on the gas, or trailing. */
export function engineLoop(kind, rpm, load) {
  const B = BUILD[kind], cycle = 120 / rpm, cycles = Math.max(6, Math.round(0.9 / cycle)), n = Math.round(cycles * cycle * RATE), x = [new Float32Array(n), new Float32Array(n)]; let seed = Math.round(rpm) * 7 + (load ? 1 : 2); const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let c = 0; c < cycles; c++) for (let k = 0; k < B.cyl; k++) { const odd = kind === 'grand' ? (k % 2 ? 0.04 : 0) : [0, 0.006, -0.004, 0.003, 0, -0.005, 0.004, 0][k], at = ((c + (k + odd + (rnd() - 0.5) * 0.012) / B.cyl) / cycles) * n, amp = (load ? 0.86 + rnd() * 0.28 : 0.22 + rnd() * rnd() * 0.6) * (1 + B.uneven * Math.sin(k * 2.4 + 0.7) + B.uneven * 0.6 * Math.sin(k * 0.79 + 1)), len = RATE * Math.min(0.0045, (cycle / B.cyl) * 0.85), w = x[B.bank[k]], pop = !load && rnd() > 0.93 ? 1.8 : 0; for (let i = 0; i < len; i++) { const t = i / len, p = (Math.exp(-t * 5) - Math.exp(-t * 34)) * Math.cos(t * 5.2) * amp + (rnd() - 0.5) * B.rasp * Math.exp(-t * 6) * (load ? 1 : 0.3 + pop); w[(Math.floor(at) + i) % n] += p; } }
  // The body of the car: gas and metal shaking slowly under the note, heavier on the gas.
  const shake = new Float32Array(n); for (let i = 0; i < n; i++) shake[i] = rnd() - 0.5; const low = B.body.map(([f, q, g]) => { const w = (2 * Math.PI * f) / RATE, a = Math.sin(w) / (2 * q); return { b: a / (1 + a), a1: (-2 * Math.cos(w)) / (1 + a), a2: (1 - a) / (1 + a), g, x1: 0, x2: 0, y1: 0, y2: 0 }; }), k1 = 1 - Math.exp((-2 * Math.PI * B.dark[load ? 0 : 1]) / RATE); let dull = 0;
  const out = new Float32Array(n), F = B.ring.map(([f, q, g]) => { const w = (2 * Math.PI * f) / RATE, a = Math.sin(w) / (2 * q); return { b: a / (1 + a), a1: (-2 * Math.cos(w)) / (1 + a), a2: (1 - a) / (1 + a), g: g * (load ? 1 : f > 700 ? 0.35 : 0.85), x1: 0, x2: 0, y1: 0, y2: 0 }; }), D = B.pipes.map((t) => ({ buf: new Float32Array(Math.max(2, Math.round(t * RATE))), i: 0, lp: 0 }));
  // Twice round, keeping the second time, so the ringing of the end is already there at the start.
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { let v = 0; for (let k = 0; k < 2; k++) { const d = D[k], back = d.buf[d.i]; d.lp += (back - d.lp) * 0.45; const y = x[k][i] - d.lp * 0.52; d.buf[d.i] = y; d.i = (d.i + 1) % d.buf.length; v += y; } let sum = v * B.bite * (load ? 0.6 : 0.3); for (const f of F) { const y = f.b * (v - f.x2) - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = v; f.y2 = f.y1; f.y1 = y; sum += y * f.g * 2.4; } let deep = 0; for (const f of low) { const y = f.b * (shake[i] - f.x2) - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = shake[i]; f.y2 = f.y1; f.y1 = y; deep += y * f.g; } const hard = Math.tanh(sum * (load ? 1.5 : 1.1)); dull += (hard - dull) * k1; if (pass) out[i] = dull * 0.88 + hard * 0.12 + deep * B.rumble * (load ? 7 : 4); }
  let e = 0; for (const v of out) e += v * v; const g = 0.2 / Math.sqrt(e / n + 1e-9); for (let i = 0; i < n; i++) out[i] *= g; return out;
}

/** Metal under the bonnet: valves, rockers and gears ticking over once a cycle, recorded at one speed and played faster or slower. */
const TICK = { stock: 3000, grand: 8000 };
export function clatterLoop(kind) {
  const rpm = TICK[kind], cycle = 120 / rpm, n = Math.round(cycle * 24 * RATE), x = new Float32Array(n), out = new Float32Array(n), hits = kind === 'stock' ? 16 : 12; let seed = 77; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let c = 0; c < 24; c++) for (let k = 0; k < hits; k++) { const at = Math.floor(((c + (k + (k % 2 ? 0.18 : 0) + (rnd() - 0.5) * 0.06) / hits) / 24) * n), g = 0.4 + rnd() * 0.8, len = Math.min(90, Math.floor(n / 24 / hits)); for (let i = 0; i < len; i++) x[(at + i) % n] += (rnd() - 0.5) * g * Math.exp(-i / (kind === 'stock' ? 22 : 10)); }
  const F = (kind === 'stock' ? [[1450, 5], [2600, 6], [4100, 5]] : [[2900, 5], [4700, 6], [7200, 5]]).map(([f, q]) => { const w = (2 * Math.PI * f) / RATE, a = Math.sin(w) / (2 * q); return { b: a / (1 + a), a1: (-2 * Math.cos(w)) / (1 + a), a2: (1 - a) / (1 + a), x1: 0, x2: 0, y1: 0, y2: 0 }; });
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) { let v = 0; for (const f of F) { const y = f.b * (x[i] - f.x2) - f.a1 * f.y1 - f.a2 * f.y2; f.x2 = f.x1; f.x1 = x[i]; f.y2 = f.y1; f.y1 = y; v += y; } if (pass) out[i] = v; }
  let e = 0; for (const v of out) e += v * v; const g = 0.12 / Math.sqrt(e / n + 1e-9); for (let i = 0; i < n; i++) out[i] = clamp(out[i] * g, -0.9, 0.9); return out;
}
const early = new Map();
/** Builds the notes of an engine one by one in idle moments, while the rules are still on the screen, so nothing halts when the race begins. */
export function warmEngine(kind) {
  const jobs = [...BUILD[kind].at.flatMap((q) => [1, 0].map((load) => [`${kind}${q}${load}`, () => engineLoop(kind, q, load)])), [`clat${kind}`, () => clatterLoop(kind)]].filter(([k]) => !cache[k] && !early.has(k));
  const next = () => { const j = jobs.shift(); if (!j) return; if (!cache[j[0]] && !early.has(j[0])) early.set(j[0], j[1]()); setTimeout(next, 30); }; setTimeout(next, 200);
}
const bufferOf = (c, key, make) => (cache[key] ??= (() => { const d = early.get(key) ?? make(); early.delete(key); const b = c.createBuffer(1, d.length, RATE); b.copyToChannel(d, 0); return b; })());

/** One engine: the exhaust on and off the gas, and for your own car also the intake, the metal, the gears and the turbine. */
class Engine {
  constructor(c, kind, out, { share = 1, full = false, noise = null } = {}) {
    this.c = c; this.kind = kind; this.share = share; const B = BUILD[kind]; this.at = full ? B.at : B.at.filter((_, i) => i % 2 === 0); this.top = B.at.at(-1); this.gain = c.createGain(); this.gain.gain.value = 0; this.low = c.createBiquadFilter(); this.low.type = 'lowpass'; this.low.frequency.value = 9000;
    // Off the gas the middle of the note falls away, which is what makes a car sound as if it is coasting.
    this.mid = c.createBiquadFilter(); this.mid.type = 'peaking'; this.mid.frequency.value = kind === 'stock' ? 380 : 900; this.mid.Q.value = 0.8; this.low.connect(this.mid).connect(this.gain).connect(out); this.ends = [];
    const play = (buf) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; s.loop = true; g.gain.value = 0; s.connect(g); s.start(0, Math.random() * 0.4); this.ends.push(s); return { s, g }; }, hum = (type) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = 0; o.connect(g).connect(this.gain); o.start(); this.ends.push(o); return { o, g }; };
    this.parts = this.at.flatMap((q, i) => [1, 0].map((load) => { const P = play(bufferOf(c, `${kind}${q}${load}`, () => engineLoop(kind, q, load))); P.g.connect(this.low); return { ...P, r: q, i, load }; }));
    if (full) {
      this.clat = play(bufferOf(c, `clat${kind}`, () => clatterLoop(kind))); this.clat.g.connect(this.gain); this.gears = hum('triangle');
      // The intake: air gulped once per cylinder, so noise that beats at the firing rate.
      this.gulp = play(noise); this.gulp.F = c.createBiquadFilter(); this.gulp.F.type = 'bandpass'; this.gulp.F.Q.value = 1.1; this.gulp.beat = c.createGain(); this.gulp.beat.gain.value = 0.55; const o = c.createOscillator(), d = c.createGain(); d.gain.value = 0.45; o.connect(d).connect(this.gulp.beat.gain); o.start(); this.ends.push(o); this.gulp.o = o; this.gulp.g.connect(this.gulp.F).connect(this.gulp.beat).connect(this.gain);
    }
    if (kind === 'grand') { this.motor = hum('triangle'); this.turbo = hum('sine'); this.rush = full ? play(noise) : null; if (this.rush) { this.rush.F = c.createBiquadFilter(); this.rush.F.type = 'bandpass'; this.rush.F.Q.value = 2.5; this.rush.g.connect(this.rush.F).connect(this.gain); } }
    this.rpm = B.at[0]; this.load = 0; this.spool = 0;
  }
  set(rpm, load, vol, dt, { cut = 0, pitch = 1, muffle = 12000, motor = 0, inside = 0, effort = load } = {}) {
    const now = this.c.currentTime, A = this.at, to = (p, v, t = 0.03) => p.setTargetAtTime(v, now, t); this.rpm = damp(this.rpm, clamp(rpm, A[0] * 0.55, this.top * 1.08), 26, dt); this.load = damp(this.load, load, 18, dt); const high = clamp(this.rpm / this.top, 0, 1); this.spool = damp(this.spool, load * high, load * high > this.spool ? 1.9 : 4.5, dt);
    let i = 0; while (i < A.length - 2 && this.rpm > A[i + 1]) i++; const t = clamp((this.rpm - A[i]) / (A[i + 1] - A[i]), 0, 1), on = Math.sqrt(this.load), off = Math.sqrt(1 - this.load) * 0.4;
    for (const p of this.parts) { const w = p.i === i ? Math.cos((t * Math.PI) / 2) : p.i === i + 1 ? Math.sin((t * Math.PI) / 2) : 0; to(p.g.gain, w * (p.load ? on : off), 0.018); to(p.s.playbackRate, (this.rpm / p.r) * pitch, 0.012); }
    to(this.low.frequency, Math.min(muffle, 2000 + 8000 * high * (0.3 + 0.7 * this.load))); to(this.mid.gain, -7 * (1 - this.load)); to(this.gain.gain, vol * this.share * (0.5 + 0.5 * high) * (1 - cut), cut ? 0.004 : 0.02);
    if (this.clat) {
      const stock = this.kind === 'stock', near = 0.4 + 0.6 * inside; to(this.clat.s.playbackRate, clamp(this.rpm / TICK[this.kind], 0.2, 3.2)); to(this.clat.g.gain, (stock ? 0.42 : 0.12) * near * (1.15 - 0.4 * high));
      to(this.gears.o.frequency, 180 + motor * (stock ? 21 : 43)); to(this.gears.g.gain, (stock ? 0.022 : 0.012) * near * clamp(motor / 30, 0, 1) * (0.25 + 0.75 * Math.abs(effort)));
      to(this.gulp.F.frequency, (stock ? 260 : 620) + (stock ? 620 : 1500) * high); to(this.gulp.o.frequency, Math.max(8, (this.rpm / 120) * BUILD[this.kind].cyl)); to(this.gulp.g.gain, (stock ? 0.62 : 0.4) * this.load ** 2 * (0.25 + 0.75 * high) * (inside ? 1.15 : 0.75));
    }
    if (this.motor) { to(this.motor.o.frequency, (900 + motor * 34) * pitch); to(this.motor.g.gain, 0.016 * clamp(motor / 40, 0, 1) * (0.4 + 0.6 * Math.abs(effort)), 0.05); to(this.turbo.o.frequency, (2600 + 6200 * this.spool) * pitch, 0.05); to(this.turbo.g.gain, 0.018 * this.spool, 0.08); if (this.rush) { to(this.rush.F.frequency, 1800 + 3800 * this.spool, 0.05); to(this.rush.g.gain, 0.09 * this.spool, 0.08); } }
  }
  stop() { const now = this.c.currentTime; this.gain.gain.setTargetAtTime(0, now, 0.05); for (const s of this.ends) s.stop(now + 0.4); setTimeout(() => this.gain.disconnect(), 700); }
}

const BEDS = ['wind', 'hiss', 'buffet', 'howl', 'howl2', 'squeal', 'squeal2', 'scrub', 'roll', 'dirt', 'teeth', 'plank', 'crowd'];
/** Everything a race sounds like, for up to four people at one computer. */
export class MotorSound {
  constructor(audio, kind) { this.a = audio; this.kind = kind; this.seats = new Map(); this.dead = false; }
  seat(b) {
    let S = this.seats.get(b.id); if (S) return S; const A = this.a, c = A.ctx, out = A.voices[b.human]?.pan; if (!out) return null;
    // The ears: from outside everything is open; in the cabin the highs go and the tin booms; a helmet shuts out still more. The radio does not pass through here, so it always cuts through.
    const mix = c.createGain(), boom = c.createBiquadFilter(), ear = c.createBiquadFilter(); boom.type = 'peaking'; boom.frequency.value = this.kind === 'stock' ? 105 : 190; boom.Q.value = 0.9; ear.type = 'lowpass'; ear.frequency.value = 18000; ear.Q.value = 0.4; boom.connect(ear).connect(mix).connect(out);
    const loop = (buf, type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const F = c.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(boom); s.start(0, Math.random()); return { s, F, g }; };
    S = { me: new Engine(c, this.kind, boom, { full: true, noise: A.noise }), other: new Engine(c, this.kind, boom, { share: 0.8 }), wind: loop(A.breeze, 'lowpass', 500, 0.4), hiss: loop(A.noise, 'bandpass', 1400, 0.5), buffet: loop(A.breeze, 'lowpass', 95, 1.2), howl: loop(A.noise, 'bandpass', 430, 16), howl2: loop(A.noise, 'bandpass', 860, 18), squeal: loop(A.noise, 'bandpass', 900, 11), squeal2: loop(A.noise, 'bandpass', 1340, 14), scrub: loop(A.noise, 'bandpass', 300, 1.6), roll: loop(A.breeze, 'bandpass', 170, 0.8), dirt: loop(A.noise, 'bandpass', 700, 0.6), teeth: loop(A.noise, 'lowpass', 420, 0.7), plank: loop(A.noise, 'bandpass', 3400, 2.2), crowd: loop(A.noise, 'bandpass', 620, 0.7), cut: 0, lift: 0, was: 0, duck: 1, seam: 0, on: 'road', out: boom, radio: out, mix, boom, ear, t: Math.random() * 9 };
    // A curb is a row of teeth: its noise is chopped as often as teeth pass under the wheel.
    const chop = c.createOscillator(), depth = c.createGain(), gate = c.createGain(); gate.gain.value = 0.5; depth.gain.value = 0.5; chop.type = 'square'; chop.connect(depth).connect(gate.gain); chop.start(); S.teeth.g.disconnect(); S.teeth.g.connect(gate).connect(boom); S.chop = chop;
    // Walls throw the engine back, later the further away they are.
    S.back = c.createDelay(0.25); S.echo = c.createGain(); S.echo.gain.value = 0; S.me.gain.connect(S.back).connect(S.echo).connect(boom);
    // The field: many engines at nearly the same revs, beating against each other.
    const B = BUILD[this.kind], mid = B.at[6]; S.pack = c.createGain(); S.pack.gain.value = 0; const dull = c.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = 900; S.pack.connect(dull).connect(boom); S.field = [0.965, 1, 1.04].map((k) => { const s = c.createBufferSource(); s.buffer = bufferOf(c, `${this.kind}${mid}1`, () => engineLoop(this.kind, mid, 1)); s.loop = true; s.connect(S.pack); s.start(0, Math.random() * 0.5); return { s, k }; }); S.mid = mid;
    this.seats.set(b.id, S); return S;
  }
  /** Somebody talks on the radio to this seat: the car steps back while they do. */
  duck(id, on) { const S = this.seats.get(id); if (S) S.duck = on ? 0.5 : 1; }
  update(dt, s, view, humans, cams) {
    const A = this.a; if (!A?.ctx || !A.voices || this.dead) return; const now = A.ctx.currentTime, share = 1 / Math.sqrt(Math.max(1, humans.length)), stock = this.kind === 'stock', T = s.track;
    humans.forEach((h, k) => {
      if (!(h.human >= 0 && h.human < 4)) return; const S = this.seat(h); if (!S) return; const b = s.birds[h.id], v = view[h.id], film = s.flag === 'film', ear = cams[k], inside = (b.camera === 2 || b.camera === 5) && !film && !b.fin, off = b.gone || s.flag === 'over', to = (p, x, t = 0.05) => p.setTargetAtTime(x, now, t), set = (n, g, f) => { to(n.g.gain, g * share); if (f) to(n.F.frequency, f); }, sp = v.speed, thr = clamp(b.thr, 0, 1); S.cut = Math.max(0, S.cut - dt); S.t += dt;
      to(S.ear.frequency, inside ? (stock ? 7200 : 5200) : 18000, 0.08); to(S.boom.gain, inside ? (stock ? 6 : 3) : 0, 0.08); to(S.mix.gain, S.duck, S.duck < 1 ? 0.06 : 0.35);
      const far = ear && (film || b.fin || b.camera === 4) ? Math.hypot(ear.x - v.x, ear.z - v.z) : 0, loud = off ? 0 : ((inside ? 0.48 : 0.6) * share) / (1 + far / 30); S.me.set(b.rpm, thr, loud, dt, { cut: S.cut > 0 ? 0.75 : 0, motor: sp, inside: inside ? 1 : 0, effort: clamp(thr - (b.brk ?? 0) * 0.6, -1, 1) });
      // Lifting: unburned fuel cracks in the pipe, and the turbine lets its breath go.
      const high = clamp((b.rpm - S.me.at[0]) / (S.me.top - S.me.at[0]), 0, 1); if (S.was > 0.6 && thr < 0.25 && high > 0.35 && !off && S.lift <= 0) { S.lift = stock ? 1.4 : 0.7; if (!stock) A.swell(S.out, { noise: true, f: [5200, 1700], t: 0.28, g: 0.1 * high * share, peak: 0.15 }); } S.was = Math.max(thr, S.was - dt * 4); if (thr > 0.4) S.lift = 0; if (S.lift > 0) { S.lift -= dt; if (Math.random() < dt * (stock ? 15 : 12) * high * Math.min(1, S.lift)) { const g = (0.35 + Math.random() * 0.65) * share * (inside ? 0.6 : 1); A.tone(S.out, stock ? { f0: 130 + Math.random() * 50, f1: 48, t: 0.055, type: 'triangle', g: 0.3 * g } : { f0: 320 + Math.random() * 160, f1: 110, t: 0.03, type: 'triangle', g: 0.17 * g }); A.hiss(S.out, { t: stock ? 0.045 : 0.025, f: stock ? 800 : 2300, g: 0.2 * g }); } }
      // The loudest other car, with its pitch bent by how fast it comes or goes, and the drone of all the rest.
      let best = null, bd = 90, crowd = 0, revs = 0; for (const o of s.birds) { if (o === b || o.gone) continue; const w = view[o.id], d = Math.hypot(w.x - v.x, w.z - v.z); if (d < 140) { const g = 1 / (6 + d); crowd += g; revs += g * o.rpm; } if (d < bd) { bd = d; best = o; } } if (best && !off) { const w = view[best.id], dx = (w.x - v.x) / (bd || 1), dz = (w.z - v.z) / (bd || 1), away = (best.vx - b.vx) * dx + (best.vz - b.vz) * dz; S.other.set(best.rpm, clamp(best.thr, 0, 1), (0.5 * share) / (1 + bd / 7), dt, { pitch: 343 / (343 + clamp(away, -90, 90)), muffle: 9000 / (1 + bd / 40), motor: best.speed }); } else S.other.set(stock ? 1200 : 4000, 0, 0, dt);
      const rest = Math.max(0, crowd - (best ? 1 / (6 + bd) : 0)); to(S.pack.gain, off ? 0 : clamp(rest * (stock ? 0.55 : 0.4), 0, 0.3) * share * (inside ? 0.6 : 1), 0.12); if (crowd > 0) for (const q of S.field) to(q.s.playbackRate, clamp((revs / crowd / S.mid) * q.k, 0.3, 1.6), 0.1);
      const i = Math.floor((((b.at % T.len) + T.len) % T.len) / T.ds) % T.n, on = b.pit ? 'pit' : groundAt(T, i, b.d ?? 0, false), hw = T.hw[i], wet = s.wet ?? 0, q = Math.min(1, sp / 85), roll = Math.min(1, sp / 40);
      // Walls: beside an oval's outside, and on both sides of a street.
      const street = !T.oval && (T.V.run ?? 99) < 6, gapW = T.oval ? hw + 0.6 - (b.d ?? 0) : street ? hw + (T.V.run ?? 3) - Math.abs(b.d ?? 0) : 99, wall = gapW < 40 && !off ? 1 / (1 + Math.max(0, gapW) / 5) : 0; to(S.echo.gain, wall * (street ? 0.42 : 0.34), 0.08); to(S.back.delayTime, clamp((2 * Math.max(0.5, gapW)) / 343, 0.004, 0.2), 0.08);
      // Air: a steady rush alone, thumping and tugging in the tow of others.
      const buff = clamp(b.buff ?? 0, 0, 1), side = Math.min(1, b.side ?? 0), gust = 0.65 + 0.35 * Math.sin(S.t * 23 + Math.sin(S.t * 7.3) * 2.6); set(S.wind, off ? 0 : 0.5 * q * q * (inside && stock ? 1.2 : 1) * (1 - 0.3 * buff), 260 + 900 * q + 260 * side); set(S.hiss, off ? 0 : (stock ? 0.07 : 0.12) * q ** 3 * (1 - 0.4 * buff), 900 + 1900 * q); set(S.buffet, off ? 0 : (inside ? 0.45 : 0.9) * (buff + 0.4 * side) * q * gust, 80 + 50 * q);
      // Tires. A howl grows as they near their best, and turns into a shriek past it; a wheel with little weight on it sings higher.
      const quiet = off || sp < 4 || wet > 0.4 || on === 'grass' || on === 'gravel', edge = quiet ? 0 : clamp(b.edge ?? 0, 0, 1) * Math.min(1, sp / 14), past = quiet ? 0 : clamp(((b.lock ? 0.9 : b.skid) - 0.1) * 1.25, 0, 1), light = 1 + 0.16 * (1 - clamp((sp / (stock ? 80 : 60)) ** 2, 0, 1)) + (b.loose ?? 0) * 0.1; set(S.howl, 2.7 * edge * (1 - 0.75 * past), (stock ? 330 : 420) * light + sp * 1.4 + 60 * edge); set(S.howl2, 1.2 * edge * (1 - 0.6 * past), ((stock ? 330 : 420) * light + sp * 1.4 + 60 * edge) * 2.02); set(S.squeal, past * 1.7, (720 + 240 * past + sp * 2) * light * (b.lock && !stock ? 1.35 : 1)); set(S.squeal2, past * 0.95, (1130 + 300 * past + sp * 3) * light * (b.lock && !stock ? 1.35 : 1)); set(S.scrub, quiet ? 0 : 0.7 * (b.scrub ?? 0) * roll, 210 + sp * 2.4);
      // The road itself: tar hums, concrete roars, wet hisses, grass rustles, gravel rattles against the floor, and curbs buzz.
      const loose = on === 'grass' || on === 'gravel', rough = b.rough ?? 0; set(S.roll, off ? 0 : (T.V.concrete ? 0.46 : 0.34) * roll + (loose ? 0.42 : 0.2 * rough) * Math.min(1, sp / 25), (T.V.concrete ? 165 : 120) + sp * 1.6 - (loose ? 40 : 0)); set(S.dirt, off ? 0 : (on === 'gravel' ? 0.42 : on === 'grass' ? 0.2 : on === 'apron' ? 0.05 : 0.22 * wet) * Math.min(1, sp / 22), on === 'gravel' ? 900 + sp * 8 : on === 'grass' ? 480 + sp * 5 : 2600 + sp * 20); set(S.teeth, off || on !== 'curb' ? 0 : (stock ? 0.9 : 0.75) * Math.min(1, sp / 18), stock ? 380 : 620); to(S.chop.frequency, clamp(sp * 1.05, 4, 95), 0.02);
      if (!off && sp > 8) { if (Math.random() < dt * (on === 'gravel' ? 26 : on === 'grass' ? 5 : 0.7) * roll) A.hiss(S.out, { t: 0.012 + Math.random() * 0.02, f: 2200 + Math.random() * 3600, g: (on === 'gravel' ? 0.22 : 0.09) * share * (0.4 + Math.random()) }); const slab = T.V.concrete ? Math.floor(b.at / 9) : 0; if (slab !== S.seam) { S.seam = slab; if (T.V.concrete && !loose) A.tone(S.out, { f0: 88, f1: 46, t: 0.045, type: 'sine', g: 0.16 * share * roll }); } }
      if (on !== S.on) { if (!off && sp > 8 && (on === 'curb' || loose || on === 'apron' || S.on === 'curb')) { A.tone(S.out, { f0: stock ? 92 : 130, f1: 38, t: 0.11, type: 'sine', g: 0.42 * share * Math.min(1, sp / 45) }); A.hiss(S.out, { t: 0.05, f: stock ? 420 : 900, g: 0.16 * share }); } S.on = on; }
      // A formula car's floor touches down where the road pushes up hard at speed.
      const w = 6, press = (sp * sp * (T.G[(i + w) % T.n] - T.G[(i - w + T.n) % T.n])) / (2 * w * T.ds); S.floor = !stock && !off && !loose ? clamp((press - 4) / 10 + (q > 0.8 && rough > 0 ? 0.25 : 0), 0, 1) : 0; set(S.plank, 0.3 * S.floor * (0.6 + 0.4 * Math.random()), 2700 + 1500 * q);
      // The light and beep that say "now" to somebody shifting for themselves.
      if (!stock && inside && !off && thr > 0.6 && b.rpm > S.me.top * 0.955) { if (!S.beeped) A.tone(S.radio, { f0: 1480, t: 0.06, type: 'sine', g: 0.05 * share }); S.beeped = true; } else if (b.rpm < S.me.top * 0.9) S.beeped = false;
      const stand = Math.abs(((b.at + T.len / 2) % T.len) - T.len / 2); set(S.crowd, (film || s.checkered ? 0.12 : 0.05) * Math.exp(-stand / 260) * (inside ? 0.5 : 1)); for (const e of this.heard?.get(h.id) ?? []) this.event(S, e, share); this.heard?.get(h.id)?.splice(0);
    });
  }
  /** What the session tells about a car of somebody here. */
  hear(id, list) { this.heard ??= new Map(); const L = this.heard.get(id) ?? []; L.push(...list); this.heard.set(id, L.slice(-12)); }
  event(S, e, k) {
    const A = this.a, o = ['say', 'click', 'yellow', 'penalty', 'light', 'green'].includes(e.type) ? S.radio : S.out, at = A.ctx.currentTime; if (e.type === 'gear') { const grand = this.kind === 'grand'; S.cut = grand ? 0.035 : 0.07; A.tone(o, { f0: grand ? 210 : 105, f1: grand ? 80 : 42, t: grand ? 0.035 : 0.08, type: 'triangle', g: (grand ? 0.18 : 0.3) * k }); A.hiss(o, { t: grand ? 0.02 : 0.045, f: grand ? 2600 : 1500, g: 0.13 * k }); if (!grand) A.tone(o, { f0: 640, f1: 410, t: 0.03, type: 'triangle', g: 0.07 * k, at: at + 0.012 }); }
    else if (e.type === 'crash') { const f = clamp(e.force ?? 0.4, 0.05, 1); A.tone(o, { f0: 95, f1: 32, t: 0.12 + 0.24 * f, type: 'sine', g: 0.75 * f * k }); A.hiss(o, { t: 0.1 + 0.3 * f, f: 520, g: 0.6 * f * k }); for (const [f0, d] of [[431, 0.25], [713, 0.2], [1187, 0.16], [1931, 0.1]]) A.tone(o, { f0: f0 * (0.94 + Math.random() * 0.12), t: d * (0.5 + f), type: 'triangle', g: 0.11 * f * k }); if (f > 0.45) for (let i = 0; i < 7; i++) A.hiss(o, { t: 0.05, f: 3200 + Math.random() * 3000, g: 0.14 * f * k, at: at + 0.08 + Math.random() * 0.5 }); }
    else if (e.type === 'light') A.tone(o, { f0: 620, t: 0.14, type: 'square', g: 0.08 * k }); else if (e.type === 'green') A.tone(o, { f0: 1240, t: 0.35, type: 'square', g: 0.09 * k }); else if (e.type === 'gun') { for (let i = 0; i < 9; i++) A.hiss(o, { t: 0.03, f: 2400, g: 0.26 * k, at: at + i * 0.028 }); A.tone(o, { f0: 480, f1: 1300, t: 0.26, type: 'sawtooth', g: 0.06 * k }); } else if (e.type === 'jack') { A.hiss(o, { t: 0.5, f: 1500, g: 0.2 * k }); A.tone(o, { f0: 90, f1: 150, t: 0.3, type: 'sine', g: 0.3 * k }); } else if (e.type === 'drop') { A.tone(o, { f0: 120, f1: 38, t: 0.2, type: 'sine', g: 0.7 * k }); A.hiss(o, { t: 0.12, f: 700, g: 0.3 * k }); } else if (e.type === 'puncture') { A.tone(o, { f0: 160, f1: 40, t: 0.16, type: 'sine', g: 0.8 * k }); A.hiss(o, { t: 0.7, f: 2600, g: 0.3 * k }); }
    else if (e.type === 'say') { A.hiss(o, { t: 0.05, f: 2100, g: 0.1 * k }); A.tone(o, { f0: 1500, t: 0.03, type: 'square', g: 0.03 * k }); } else if (e.type === 'click') A.tone(o, { f0: 1750, t: 0.025, type: 'square', g: 0.05 * k }); else if (e.type === 'yellow') { for (const i of [0, 1, 2]) A.tone(o, { f0: 740, t: 0.09, type: 'square', g: 0.06 * k, at: at + i * 0.16 }); } else if (e.type === 'penalty') A.tone(o, { f0: 330, f1: 220, t: 0.4, type: 'square', g: 0.07 * k });
  }
  stop() { this.dead = true; const now = this.a?.ctx?.currentTime ?? 0; for (const S of this.seats.values()) { S.me.stop(); S.other.stop(); for (const k of BEDS) { S[k].g.gain.setTargetAtTime(0, now, 0.05); S[k].s.stop(now + 0.4); } S.pack.gain.setTargetAtTime(0, now, 0.05); for (const q of S.field) q.s.stop(now + 0.4); S.chop.stop(now + 0.4); setTimeout(() => S.mix.disconnect(), 900); } this.seats.clear(); }
}
