// All sound is synthesised: footsteps, squawks, wind, nitro, and a small wah-funk loop.
import { clamp } from '../core/math.js';
export class GameAudio {
  constructor() { this.enabled = true; this.ctx = null; }
  start() { // must follow a user gesture
    if (this.ctx) return this.ctx.resume();
    const c = (this.ctx = new AudioContext());
    this.master = c.createGain(); this.master.gain.value = this.enabled ? 0.55 : 0;
    const comp = c.createDynamicsCompressor(); this.master.connect(comp).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.voices = [-0.45, 0.45].map((p) => { // one persistent wind and drift-squeal layer per player
      const pan = c.createStereoPanner(); pan.pan.value = p; pan.connect(this.master);
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8; const wind = c.createGain(); wind.gain.value = 0;
      src.connect(bp).connect(wind).connect(pan); src.start();
      const osc = c.createOscillator(); osc.type = 'sawtooth'; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 27; lg.gain.value = 45; lfo.connect(lg).connect(osc.frequency);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 4; const sq = c.createGain(); sq.gain.value = 0;
      osc.connect(f).connect(sq).connect(pan); osc.start(); lfo.start();
      return { pan, bp, wind, osc, sq };
    });
    this.music = c.createGain(); this.music.gain.value = 0.32; this.music.connect(this.master); this.beat = 0; this.nextBeat = c.currentTime + 0.1; this.tempo = 104;
  }
  setEnabled(on) { this.enabled = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05); }
  tone(out, { f0, f1 = f0, t = 0.1, type = 'square', g = 0.2, at = this.ctx.currentTime, lp }) {
    const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + t);
    a.gain.setValueAtTime(g, at); a.gain.exponentialRampToValueAtTime(0.001, at + t);
    let n = o; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 9; f.frequency.setValueAtTime(lp[0], at); f.frequency.exponentialRampToValueAtTime(lp[1], at + t); n = o.connect(f); }
    n.connect(a).connect(out); o.start(at); o.stop(at + t + 0.02);
  }
  hiss(out, { t = 0.1, f = 1000, g = 0.2, at = this.ctx.currentTime }) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f;
    a.gain.setValueAtTime(g, at); a.gain.exponentialRampToValueAtTime(0.001, at + t); s.connect(b).connect(a).connect(out); s.start(at, Math.random() * 0.5, t + 0.02);
  }
  honk(i) { if (!this.ctx) return; const o = this.voices[i].pan; for (const k of [0, 0.16]) this.tone(o, { f0: 520 - k * 500, f1: 260, t: 0.17, type: 'sawtooth', g: 0.3, at: this.ctx.currentTime + k, lp: [2600, 700] }); }
  events(i, evs) {
    if (!this.ctx) return; const o = this.voices[i].pan;
    for (const e of evs) {
      if (e.type === 'step') { this.tone(o, { f0: 105 + e.gear * 24 + e.rpm * 45, f1: 55, t: 0.06, type: 'triangle', g: 0.26 }); this.hiss(o, { t: 0.03, f: 1800 + e.gear * 350, g: 0.08 }); }
      else if (e.type === 'shift' && e.up) this.tone(o, { f0: 420 + e.gear * 70, f1: 620 + e.gear * 90, t: 0.08, type: 'triangle', g: 0.13 });
      else if (e.type === 'driftTier') this.tone(o, { f0: 500 * 1.33 ** e.tier, f1: 760 * 1.33 ** e.tier, t: 0.18, g: 0.12 });
      else if (e.type === 'boost' || e.type === 'nitro') { this.tone(o, { f0: 170, f1: 38, t: 0.5, type: 'sine', g: 0.7 }); this.hiss(o, { t: 0.6, f: 900, g: 0.4 }); if (e.tier >= 2) this.honk(i); }
      else if (e.type === 'wall' || e.type === 'bump') { this.tone(o, { f0: 130, f1: 45, t: 0.16, type: 'sine', g: 0.6 * e.force }); this.hiss(o, { t: 0.13, f: 600, g: 0.4 * e.force }); }
      else if (e.type === 'land') this.tone(o, { f0: 110, f1: 50, t: 0.13, type: 'sine', g: 0.45 });
      else if (e.type === 'count') this.tone(o, { f0: 440, t: 0.2, g: 0.12 }); else if (e.type === 'go') this.tone(o, { f0: 880, t: 0.5, g: 0.14 });
      else if (e.type === 'lap') this.tone(o, { f0: 660, f1: 990, t: 0.25, type: 'triangle', g: 0.25 });
      else if (e.type === 'finish') { [0, 4, 7, 12].forEach((n, k) => this.tone(o, { f0: 523 * 2 ** (n / 12), t: 0.35, g: 0.12, at: this.ctx.currentTime + k * 0.11 })); this.hiss(o, { t: 1, f: 1100, g: 0.25 }); }
    }
  }
  update(racers, { active, finalLap, listeners }) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime;
    this.voices.forEach((v, i) => {
      const f = racers[i], on = active && f && i < listeners, r = on ? clamp(f.speed / 60, 0, 1) : 0, dr = on && f.drift.mode === 'drift';
      v.wind.gain.setTargetAtTime(r * r * 0.42, now, 0.08); v.bp.frequency.setTargetAtTime(300 + r * 1700, now, 0.08);
      v.sq.gain.setTargetAtTime(dr ? 0.13 : 0, now, 0.04); if (dr) v.osc.frequency.setTargetAtTime(560 + f.drift.tier * 110 + Math.abs(f.slip) * 260, now, 0.05);
    });
    // Look-ahead scheduler: sixteenth notes, E minor. Tempo climbs on the final lap.
    this.tempo += ((finalLap ? 128 : 104) - this.tempo) * 0.02;
    if (this.nextBeat < now - 0.2) this.nextBeat = now + 0.05;
    while (this.nextBeat < now + 0.12) {
      const s = this.beat++ % 32, at = this.nextBeat, hz = (n) => 82.41 * 2 ** (n / 12), root = s < 16 ? 0 : s < 24 ? 5 : 3;
      this.nextBeat += 15 / this.tempo;
      if (!active) continue;
      if ([0, 3, 6, 10, 12, 15].includes(s % 16)) this.tone(this.music, { f0: hz(root + [0, 0, 10, 12, 7, 10][[0, 3, 6, 10, 12, 15].indexOf(s % 16)]), t: 0.2, type: 'sawtooth', g: 0.5, at, lp: [900, 160] });
      if (s % 4 === 2 || s % 8 === 5) for (const n of [24, 27, 31, 34]) this.tone(this.music, { f0: hz(root + n), t: 0.13, type: 'sawtooth', g: 0.08, at, lp: [500 + 1700 * Math.abs(Math.sin(this.beat * 0.21)), 420] });
      if (s % 8 === 0) this.tone(this.music, { f0: 135, f1: 42, t: 0.16, type: 'sine', g: 0.9, at }); if (s % 8 === 4) this.hiss(this.music, { t: 0.13, f: 1900, g: 0.55, at }); this.hiss(this.music, { t: 0.03, f: 8000, g: s % 2 ? 0.1 : 0.2, at });
    }
  }
}
