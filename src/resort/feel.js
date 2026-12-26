// How a ride feels: the rattle in your seat, the wind, the chain, the launch and the drop, for the eyes, the ears and the hands.
import { distAt, indexAt } from './tracks.js';
import { RIDE, late, seatsOf } from './rides.js';
const { sin, min, max, abs, PI } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));
/** Each kind of running gear: how much it shakes, how fast, and its voice: pitch of the roar, how loud, how much low rumble, and how hard it shakes the pad. */
export const GEAR = {
  rattle: [0.05, 11, 900, 0.16, 0.5, 0.34], ice: [0.045, 14, 1700, 0.15, 0.34, 0.3], rush: [0.02, 9, 620, 0.13, 0.55, 0.24], roar: [0.018, 8, 520, 0.17, 0.6, 0.26], chug: [0.016, 3.4, 420, 0.05, 0.4, 0.1], hum: [0.004, 3, 300, 0.05, 0.25, 0.03], clop: [0.02, 2.2, 700, 0.02, 0.1, 0.06], motor: [0.014, 13, 260, 0.08, 0.4, 0.14], whir: [0.004, 5, 480, 0.035, 0.16, 0.04], water: [0.014, 0.9, 800, 0.05, 0.12, 0.05],
};
const KIND_OF = { toot: 'chug', boat: 'water', cars: 'motor' };
export const gearOf = (R) => GEAR[R.loud] ?? GEAR[KIND_OF[R.loud]] ?? (R.boat ? GEAR.water : GEAR.whir);
/** What a seat does at a moment beyond following the rails: metres to the side and up, and a little roll. The same on every screen. */
export function shakeOf(R, T, time, b, out = {}) {
  const [a, f] = gearOf(R), v = clamp((b.fast ?? 0) / 24, 0, 1.3), chain = hangAt(R, T, time, b) === 3, w = time * f * 2 * PI, k = chain ? 0.35 * abs(sin(time * 19)) ** 6 : v * (0.6 + 0.4 * sin(time * 1.7)); out.side = a * k * (sin(w * 1.13) + 0.6 * sin(w * 2.31 + 1)) * 0.7; out.up = a * k * (sin(w) + 0.5 * sin(w * 1.87 + 2)); out.roll = a * k * 0.22 * sin(w * 0.71 + 0.5);
  if (R.boat) { out.up += 0.05 * sin(time * 1.6); out.roll += 0.014 * sin(time * 1.1); } return out;
}
/** What moves the train: 1 rolling up by itself, 2 a launch, 3 the chain. */
export function hangAt(R, T, time, b) { return (b.ride && T[R.id]?.hang?.[stepOf(R, T, time, b)]) ?? 0; }
/** Which step of its track somebody is on. */
export function stepOf(R, T, time, b) { const t = T[R.id]; if (!t) return 0; const [v, c] = seatsOf(R)[b.ride.n]; return indexAt(t, distAt(t, time + late(R, t, v)) - c * R.gap); }
/** Seconds until the launch, or null. */
export function countdown(R, T, time, b) { if (!R.hold) return null; const t = T[R.id], s = t.stops.find((q) => q.g === 9), [v] = seatsOf(R)[b.ride.n], at = (((time + late(R, t, v)) % t.lap) + t.lap) % t.lap; return at >= s.from && at < s.to + 1 ? s.to - at : null; }

/** The noise of the rides, one set for each player on this screen, and what their pads do. */
export class RideNoise {
  constructor(audio, input) { Object.assign(this, { audio, input, on: [] }); }
  stop(i) { const N = this.on[i]; if (!N) return; const t = this.audio.ctx.currentTime; for (const g of N.gains) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.12); } for (const s of N.src) s.stop(t + 0.8); this.on[i] = null; }
  start(i, id) {
    const c = this.audio.ctx, out = this.audio.voices[i].pan, mk = (buffer, type, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = buffer; s.loop = true; f.type = type; f.Q.value = q; f.frequency.value = 200; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(0, Math.random() * 0.8); return [s, f, g]; }, [s1, f1, g1] = mk(this.audio.noise, 'bandpass', 0.9), [s2, f2, g2] = mk(this.audio.breeze, 'lowpass', 0.6);
    return (this.on[i] = { id, src: [s1, s2], f1, f2, gains: [g1, g2], clack: 0, was: 0, high: 0, call: 0, said: 9, beat: 0 });
  }
  tick(birds, T, time, live) {
    const A = this.audio; birds.forEach((b) => { const i = b.human; if (i < 0 || i > 3) return; const R = live && b.ride ? RIDE[b.ride.id] : null; if (!R || !A.ctx) { if (A.ctx) this.stop(i); return; } let N = this.on[i]; if (N?.id !== R.id) { this.stop(i); N = this.start(i, R.id); }
      const c = A.ctx, now = c.currentTime, out = A.voices[i].pan, [, , pitch, loud, low, hand] = gearOf(R), v = clamp(b.fast / 26, 0, 1.4), hang = hangAt(R, T, time, b), set = (p, x) => p.setTargetAtTime(x, now, 0.08), joint = R.coaster ? 0.8 + 0.2 * sin(time * (6 + b.fast)) : 1, pad = this.input?.slots?.[i]?.rumble;
      set(N.f1.frequency, pitch * (0.6 + v * 0.9)); set(N.gains[0].gain, loud * v * joint * (hang === 3 ? 0.4 : 1)); set(N.f2.frequency, 90 + v * 190); set(N.gains[1].gain, low * v); if (hand > 0.05) pad?.hold(hand * v * joint, hand * v * 0.5);
      if (hang === 3 && now > N.clack) { /* tooth by tooth */ N.clack = now + (R.id === 'gosling' ? 0.2 : 0.15); A.tone(out, { f0: 210, f1: 90, t: 0.05, type: 'square', g: 0.09 }); A.hiss(out, { t: 0.035, f: 2300, g: 0.12 }); pad?.jolt(0.28, 0.4, 60); }
      if (R.loud === 'chug' && b.fast > 1 && now > N.clack) { N.clack = now + clamp(4.4 / b.fast, 0.16, 0.7); N.beat++; A.hiss(out, { t: 0.13, f: 520, g: N.beat % 4 ? 0.07 : 0.13 }); if (N.beat % 90 === 6) for (const f of [622, 740, 932]) A.tone(out, { f0: f, f1: f * 0.96, t: 0.9, type: 'triangle', g: 0.05 }); }
      if (R.loud === 'clop' && b.fast > 0.5 && now > N.clack) { N.clack = now + 0.24; N.beat++; A.tone(out, { f0: N.beat % 2 ? 620 : 520, f1: 260, t: 0.06, type: 'sine', g: 0.11 }); }
      const left = countdown(R, T, time, b); if (left !== null) { const n = left > 0 ? Math.ceil(left) : 0; if (n !== N.said) { N.said = n; if (n > 0 && n <= 3) A.tone(out, { f0: 440, f1: 440, t: 0.22, type: 'square', g: 0.1 }); else if (n === 0) { A.tone(out, { f0: 880, f1: 880, t: 0.5, type: 'square', g: 0.1 }); A.swell(out, { f: [200, 900, 2600], t: 3.2, g: 0.34, peak: 0.3, noise: true }); A.swell(out, { f: [55, 120, 210], t: 3, g: 0.22, peak: 0.3, type: 'sawtooth', lp: [200, 900] }); pad?.jolt(1, 0.8, 1500); } } } else N.said = 9;
      /* over the top and down: everybody squawks */ N.high = max(N.high, b.y); if (R.coaster && b.pitch < -0.32 && b.fast > 9 && N.high - b.y > 3.5 && now > N.call) { N.call = now + 5; N.high = b.y; A.honk?.(i); for (const q of [0.12, 0.3, 0.46, 0.7]) { const f = 520 + Math.random() * 420; A.tone(out, { f0: f, f1: f * 1.5, t: 0.5 + Math.random() * 0.4, type: 'sawtooth', g: 0.028, at: now + q, lp: [1500, 2600] }); } pad?.jolt(0.5, 0.2, 500); } if (b.pitch > 0) N.high = b.y;
      if (R.boat && b.pitch < -0.3) N.wet = true; else if (N.wet && b.pitch > -0.08) { N.wet = false; A.hiss(out, { t: 0.9, f: 900, g: 0.4 }); A.hiss(out, { t: 0.5, f: 2600, g: 0.2, at: now + 0.08 }); pad?.jolt(0.7, 0.4, 420); }
      /* the brakes at the end */ if (R.coaster && N.was - b.fast > 0.07 && b.fast > 2 && b.fast < 14 && now > (N.brake ?? 0) && abs(b.pitch) < 0.12) { N.brake = now + 9; A.swell(out, { f: [3200, 5200, 1500], t: 0.9, g: 0.09, peak: 0.15, noise: true }); } N.was = b.fast;
    });
  }
}
