// The synthesised band that plays songs.js. Works on any AudioContext, live or offline.
import { SONGS, notesAt } from './songs.js';

export class Band {
  constructor(ctx, out, noise) {
    this.c = ctx; this.noise = noise; this.out = ctx.createGain(); this.out.connect(out);
    const d = ctx.createDelay(1), fb = ctx.createGain(), lp = ctx.createBiquadFilter(), wet = ctx.createGain(); lp.frequency.value = 2200; fb.gain.value = 0.42; wet.gain.value = 0.5; this.delay = d;   // tape echo
    this.echo = ctx.createGain(); this.echo.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(wet).connect(this.out);
    const shaper = ctx.createWaveShaper(), cab = ctx.createBiquadFilter(), g = ctx.createGain(); shaper.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 9)); cab.frequency.value = 2600; g.gain.value = 0.2; this.fuzz = ctx.createGain(); this.fuzz.connect(shaper).connect(cab).connect(g).connect(this.out);
  }
  /** Two loud guitar amps, one each side: lots of gain, tight lows, scooped mids. Built when first needed. */
  get amps() {
    if (this.amps_) return this.amps_; const c = this.c, filt = (type, f, q = 0.7, gain = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; }, curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = ((i - 1024) / 1024) * 26; return Math.tanh(x + 0.35) * 0.96 - Math.tanh(0.35) * 0.96; });
    return (this.amps_ = [-0.85, 0.85, 0].map((p) => { const into = c.createGain(), sh = c.createWaveShaper(), g = c.createGain(), pan = c.createStereoPanner(); sh.curve = curve; sh.oversample = '2x'; pan.pan.value = p; g.gain.value = p ? 0.2 : 0.15; into.connect(filt('highpass', 95)).connect(filt('peaking', 900, 0.8, 5)).connect(sh).connect(filt('highpass', 72)).connect(filt('peaking', 480, 0.9, -7)).connect(filt('peaking', 2700, 0.9, 5)).connect(filt('lowpass', 4700)).connect(filt('lowpass', 5600)).connect(g).connect(pan).connect(this.out); return into; }));
  }
  /** A big stone room and a choir's vowels, built the first time a song needs them. */
  get hall() {
    if (this.hall_) return this.hall_;
    const c = this.c, n = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, n, c.sampleRate), conv = c.createConvolver(), wet = c.createGain(), lp = c.createBiquadFilter(), into = c.createGain();
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2 * Math.min(1, i / 500); }
    conv.buffer = ir; lp.frequency.value = 4200; wet.gain.value = 0.55; into.connect(conv).connect(lp).connect(wet).connect(this.out); return (this.hall_ = into);
  }
  /** Formant filters turn a sawtooth into a sung "ah" (bright) or "oh" (dark). */
  vowel(name) {
    const key = `v_${name}`; if (this[key]) return this[key];
    const c = this.c, into = c.createGain(), sum = c.createGain(), F = name === 'ah' ? [[820, 4, 1.5], [1180, 6, 1], [2850, 8, 0.7], [3600, 9, 0.35]] : [[430, 4, 1.7], [780, 5, 1.1], [2500, 9, 0.35]];
    for (const [f, q, g] of F) { const b = c.createBiquadFilter(), v = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.value = g; into.connect(b).connect(v).connect(sum); }
    const body = c.createBiquadFilter(), bg = c.createGain(); body.frequency.value = 420; bg.gain.value = 0.3; sum.gain.value = 2.2; into.connect(body).connect(bg).connect(sum); sum.connect(this.out); sum.connect(this.hall); return (this[key] = into);
  }
  /** Several slightly different singers on one note. */
  sing(f, at, len, g, vowel, { a = 0.05, r = 0.18, vib = 0.007, voices = [-13, -4, 5, 12], sustain = 0.9 } = {}) { for (const d of voices) this.osc(f, at, len, g / voices.length, { a, r, vib, detune: d, sustain, bend: 0.985, to: this.vowel(vowel) }); }
  /** One oscillator note with an attack, a hold and a tail, and an optional filter sweep. */
  osc(f, at, len, g, { type = 'sawtooth', a = 0.005, r = 0.06, lp, q = 1, bend, vib = 0, detune = 0, to = this.out, bp, sustain = 0.6 } = {}) {
    const c = this.c, o = c.createOscillator(), v = c.createGain(), end = at + Math.max(len, a + 0.02); o.type = type; o.detune.value = detune; o.frequency.setValueAtTime(bend ? f * bend : f, at); if (bend) o.frequency.exponentialRampToValueAtTime(f, at + Math.min(0.09, len * 0.6));
    if (vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5.6; lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(f * vib, at + 0.25); l.connect(lg).connect(o.frequency); l.start(at); l.stop(end + r); }
    v.gain.setValueAtTime(0.0001, at); v.gain.linearRampToValueAtTime(g, at + a); v.gain.linearRampToValueAtTime(g * sustain, end); v.gain.exponentialRampToValueAtTime(0.0001, end + r);
    let n = o; if (lp) { const b = c.createBiquadFilter(); b.type = bp ? 'bandpass' : 'lowpass'; b.Q.value = q; b.frequency.setValueAtTime(lp[0], at); b.frequency.exponentialRampToValueAtTime(lp[1], end); n = o.connect(b); }
    n.connect(v); for (const t of [].concat(to)) v.connect(t); o.start(at); o.stop(end + r + 0.02);
  }
  hit(at, t, f, g, type = 'bandpass', q = 1) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.001, at + t); s.connect(b).connect(v).connect(this.out); s.start(at, Math.random() * 0.5, t + 0.02); }
  thump(at, f0, f1, t, g) { const c = this.c, o = c.createOscillator(), v = c.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + t); v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.001, at + t); o.connect(v).connect(this.out); o.start(at); o.stop(at + t + 0.02); }
  drum(d, at, v) {
    if (d === 'k') this.thump(at, 135, 42, 0.17, 0.9 * v); else if (d === 's') { this.hit(at, 0.14, 1900, 0.55 * v); this.thump(at, 210, 150, 0.08, 0.3 * v); }
    else if (d === 'h') this.hit(at, 0.03, 8000, 0.2 * v, 'highpass'); else if (d === 'o') this.hit(at, 0.16, 7500, 0.16 * v, 'highpass'); else if (d === 'm') this.hit(at, 0.05, 6000, 0.09 * v);
    else if (d === 'p') { for (const k of [0, 0.012, 0.024]) this.hit(at + k, 0.09, 1300, 0.42 * v, 'bandpass', 1.4); } else if (d === 'c') { this.osc(562, at, 0.05, 0.1 * v, { type: 'square', lp: [2600, 1400] }); this.osc(845, at, 0.05, 0.08 * v, { type: 'square', lp: [3000, 1600] }); }
    else if (d === 'T') { this.thump(at, 82, 73.4, 0.5, 0.42 * v); this.hit(at, 0.09, 420, 0.3 * v, 'lowpass'); this.osc(110, at, 0.05, 0.12 * v, { type: 'sine', r: 0.25, to: this.hall }); }
    else if (d === 'B') { this.thump(at, 88, 34, 0.42, 0.62 * v); this.hit(at, 0.12, 180, 0.5 * v, 'lowpass'); } else if (d === 'C') { this.hit(at, 1.7, 5200, 0.2 * v, 'highpass'); this.hit(at, 0.9, 2600, 0.12 * v); }
    else if (d === 'K') { this.thump(at, 110, 46, 0.1, 0.85 * v); this.hit(at, 0.012, 3800, 0.5 * v, 'bandpass', 0.8); } else if (d === 'S') { this.hit(at, 0.2, 2300, 0.75 * v, 'bandpass', 0.6); this.thump(at, 240, 165, 0.12, 0.55 * v); this.hit(at, 0.04, 5200, 0.3 * v, 'highpass'); } else if (d === 'r') { this.hit(at, 0.35, 6200, 0.13 * v, 'highpass'); this.osc(3140, at, 0.03, 0.02 * v, { type: 'triangle', r: 0.2 }); }
    else if (d === 't') this.thump(at, 150, 92, 0.24, 0.5 * v); else if (d === 'i') this.thump(at, 420, 300, 0.09, 0.3 * v);
  }
  bass(inst, f, at, t) {
    if (inst === 'chug') { const mute = t < 0.11, len = mute ? 0.045 : t * 0.9, A = this.amps; for (const k of [0, 1]) for (const [m, g] of [[2, 0.34], [3, 0.24], [4, 0.12]]) this.osc(f * m, at + k * 0.004, len, g, { to: A[k], detune: k ? 6 : -6, a: 0.002, r: mute ? 0.025 : 0.05, lp: mute ? [1500, 260] : [4200, 2600], sustain: mute ? 0.35 : 0.85 }); this.osc(f, at, len, 0.34, { type: 'triangle', lp: [900, 300], sustain: 0.7, r: 0.04 }); return; }
    if (inst === 'pulse') { this.osc(f, at, t * 0.7, 0.3, { lp: [1500, 260], q: 9, sustain: 0.3, r: 0.04 }); this.osc(f / 2, at, t * 0.8, 0.22, { type: 'square', lp: [420, 160] }); return; }
    if (inst === 'cellos') { for (const x of [-8, 7]) this.osc(f, at, t * 0.62, 0.2, { lp: [1500, 480], q: 1.5, detune: x, a: 0.012, r: 0.07, sustain: 0.55, to: [this.out, this.hall] }); return; }
    if (inst === 'round') { this.osc(f, at, t * 0.85, 0.5, { type: 'triangle', lp: [1400, 420] }); this.osc(f, at, t * 0.85, 0.28, { type: 'sine' }); } else this.osc(f, at, t * 0.8, 0.42, { lp: [900, 170], q: 7, sustain: 0.35 }); }
  chord(inst, fs, at, t, n) {
    const E = [this.out, this.echo];
    if (inst === 'crunch') { for (const k of [0, 1]) fs.forEach((f) => this.osc(f / 2, at + k * 0.006, t * 0.95, 0.2, { to: this.amps[k], detune: k ? 7 : -7, sustain: 0.8, r: 0.08 })); return; }
    if (inst === 'mello') { fs.slice(0, 3).forEach((f) => { for (const d of [-9, 0, 10]) this.osc(f, at, t * 0.98, 0.03, { lp: [900, 1900], a: 0.16, r: 0.4, detune: d, vib: 0.006, sustain: 0.95, to: [this.out, this.hall] }); }); return; }
    if (inst === 'strum') { fs.forEach((f, k) => this.osc(f * 2, at + k * 0.009, 0.05, 0.07, { lp: [4600, 1100], r: 0.09, sustain: 0.35 })); this.hit(at, 0.02, 4200, 0.04); return; } { fs.slice(0, 3).forEach((f) => { this.sing(f, at, t * 0.72, 0.17, 'ah', { a: 0.02, r: 0.12 }); this.sing(f / 2, at, t * 0.72, 0.2, 'oh', { a: 0.02, r: 0.12, voices: [-9, 8] }); }); return; }
    if (inst === 'choir') { fs.slice(0, 3).forEach((f) => { this.sing(f, at, t * 0.98, 0.13, 'ah', { a: 0.3, r: 0.6 }); this.sing(f / 2, at, t * 0.98, 0.13, 'oh', { a: 0.3, r: 0.6, voices: [-9, 8] }); }); return; }
    for (const f of fs) {
      if (inst === 'wah') this.osc(f, at, 0.11, 0.075, { lp: [500 + 1700 * Math.abs(Math.sin(n * 0.21)), 420], q: 8 });
      else if (inst === 'clean') this.osc(f * 2, at, 0.07, 0.07, { type: 'triangle', lp: [3600, 900], r: 0.1 });
      else if (inst === 'organ') { this.osc(f, at, t * 0.95, 0.045, { type: 'sine', sustain: 1 }); this.osc(f * 2, at, t * 0.95, 0.03, { type: 'sine', sustain: 1 }); this.osc(f * 3, at, t * 0.95, 0.018, { type: 'sine', sustain: 1 }); }
      else if (inst === 'skank') this.osc(f * 2, at, 0.06, 0.09, { type: 'square', lp: [1500, 700], r: 0.05, to: E });
      else if (inst === 'drone') { this.osc(f / 2, at, t, 0.05, { lp: [500, 1300], q: 6, a: 0.12, r: 0.5, sustain: 1 }); this.osc(f, at + t * 0.25, t * 0.7, 0.035, { lp: [1800, 700], q: 8, a: 0.05, r: 0.4 }); }
      else if (inst === 'fuzz') this.osc(f / 2, at, Math.min(t, 4 * 0.13) * 0.9, 0.16, { to: this.fuzz, sustain: 0.8 });
      else if (inst === 'piano') this.osc(f, at, 0.09, 0.07, { type: 'triangle', lp: [4200, 800], r: 0.12, sustain: 0.3 });
      else if (inst === 'pad') for (const d of [-7, 7]) this.osc(f, at, t, 0.026, { lp: [500, 1700], a: 0.35, r: 0.6, detune: d, sustain: 1 });
    }
  }
  lead(inst, f, at, t) {
    const E = [this.out, this.echo];
    if (inst === 'soprano') { this.sing(f, at, t * 0.97, 0.27, 'ah', { a: 0.07, r: 0.3, vib: 0.013, voices: [-3, 4], sustain: 1 }); this.osc(f, at, t * 0.97, 0.17, { type: 'sine', a: 0.08, r: 0.3, vib: 0.013, bend: 0.985, sustain: 1, to: [this.out, this.hall] }); return; }
    if (inst === 'horns') { for (const d of [-7, 0, 8]) this.osc(f, at, t * 0.92, 0.1, { lp: [520, 1900], a: 0.035, r: 0.12, detune: d, sustain: 0.85, bend: 0.985, to: [this.out, this.hall] }); this.osc(f / 2, at, t * 0.92, 0.13, { lp: [420, 1100], a: 0.035, r: 0.12, sustain: 0.85, to: [this.out, this.hall] }); return; }
    if (inst === 'crunchlead' || inst === 'shred') { const A = this.amps[2]; this.osc(f, at, t * 0.96, 0.32, { to: A, bend: inst === 'shred' ? undefined : 0.94, vib: t > 0.25 ? 0.012 : 0, sustain: 0.9, r: 0.03 }); this.osc(f * 1.003, at, t * 0.96, 0.16, { to: [A, this.echo], sustain: 0.6, r: 0.03, type: 'square' }); return; }
    if (inst === 'twang') { this.osc(f, at, Math.min(t * 0.9, 0.5), 0.13, { lp: [4200, 900], q: 3, r: 0.22, sustain: 0.35, to: [this.out, this.hall] }); this.osc(f * 2, at, 0.05, 0.04, { type: 'square', lp: [5200, 1500], r: 0.1, to: [this.out, this.hall] }); return; }
    if (inst === 'whistle') { this.osc(f, at, t * 0.96, 0.16, { type: 'sine', a: 0.06, r: 0.16, vib: 0.012, bend: 0.96, sustain: 0.95, to: [this.out, this.hall] }); this.hit(at, 0.12, f * 1.5, 0.03, 'bandpass', 5); return; }
    if (inst === 'banjo') { this.osc(f, at, 0.05, 0.13, { lp: [5200, 1300], q: 4, r: 0.13, sustain: 0.25 }); this.osc(f * 3, at, 0.02, 0.03, { type: 'triangle', r: 0.05 }); this.hit(at, 0.015, 2600, 0.08); return; }
    if (inst === 'fiddle') { for (const d of [-5, 6]) this.osc(f, at, t * 0.96, 0.05, { lp: [2600, 3400], q: 2, a: 0.035, r: 0.07, detune: d, vib: 0.007, bend: 0.97, sustain: 0.95, to: [this.out, this.hall] }); return; }
    if (inst === 'mello') { for (const d of [-9, 0, 10]) this.osc(f, at, t * 0.98, 0.055, { lp: [1100, 2100], a: 0.12, r: 0.3, detune: d, vib: 0.007, sustain: 0.95, to: [this.out, this.hall] }); return; }
    if (inst === 'vibes') { this.osc(f, at, 0.12, 0.17, { type: 'sine', r: 0.7, sustain: 0.6, vib: 0.004, to: [this.out, this.hall] }); this.osc(f * 4, at, 0.03, 0.04, { type: 'sine', r: 0.12 }); return; }
    if (inst === 'clav') this.osc(f, at, t * 0.6, 0.1, { type: 'square', lp: [2600, 500], q: 5 });
    else if (inst === 'brass') for (const d of [-9, 0, 8]) this.osc(f, at, t * 0.85, 0.06, { lp: [700, 2300], a: 0.03, detune: d, sustain: 0.8, bend: 0.97 });
    else if (inst === 'strings') for (const d of [-8, 8]) this.osc(f, at, t * 0.98, 0.042, { lp: [2200, 2800], a: 0.07, r: 0.15, detune: d, vib: 0.005, sustain: 0.95 });
    else if (inst === 'arp') this.osc(f, at, 0.09, 0.075, { type: 'square', lp: [2400, 500], q: 6, r: 0.09, sustain: 0.4, to: E });
    else if (inst === 'moog') { this.osc(f, at, t * 0.97, 0.1, { lp: [2600, 1100], q: 6, bend: 0.94, vib: 0.007, sustain: 0.8, to: E }); this.osc(f * 1.004, at, t * 0.97, 0.05, { type: 'square', lp: [1800, 900], bend: 0.94, sustain: 0.8 }); }
    else if (inst === 'sitar') { this.osc(f, at, t * 1.1, 0.13, { lp: [3400, 900], q: 9, bend: 0.944, sustain: 0.25, r: 0.25, to: E }); this.osc(f * 2.003, at, t * 0.7, 0.04, { lp: [5200, 1600], q: 12, bp: true, sustain: 0.3, r: 0.2 }); this.osc(f / 2, at, 0.3, 0.02, { lp: [3000, 1500], q: 10, bp: true }); }
    else if (inst === 'flute') { this.osc(f, at, t * 0.95, 0.15, { type: 'sine', a: 0.05, r: 0.12, vib: 0.009, sustain: 0.9, to: E }); this.osc(f * 2, at, t * 0.95, 0.03, { type: 'triangle', a: 0.06, sustain: 0.8 }); this.hit(at, 0.08, f * 2, 0.05, 'bandpass', 4); }
    else if (inst === 'fuzzlead') this.osc(f / 2, at, t * 0.95, 0.3, { to: this.fuzz, bend: 0.95, vib: 0.006, sustain: 0.85 });
    else if (inst === 'organlead') for (const [k, g] of [[1, 0.07], [2, 0.05], [3, 0.035], [4, 0.02]]) this.osc(f * k, at, t * 0.92, g, { type: 'sine', vib: 0.006, sustain: 1, r: 0.03 });
    else if (inst === 'melodica') this.osc(f, at, t * 0.9, 0.11, { type: 'square', lp: [1500, 1900], a: 0.04, vib: 0.006, sustain: 0.85, to: E });
  }
  /** Play everything that starts on this step. beat = seconds per sixteenth. */
  play(id, step, at, beat) {
    this.out.gain.setValueAtTime(SONGS[id].gain, at); this.delay.delayTime.setValueAtTime(Math.min(0.95, beat * 3), at);
    for (const n of notesAt(id, step)) { const t = beat * (n.steps ?? 1); if (n.part === 'drum') this.drum(n.drum, at, n.vel); else if (n.part === 'bass') this.bass(n.inst, n.hz, at, t); else if (n.part === 'chord') this.chord(n.inst, n.hz, at, t, n.step ?? step); else this.lead(n.inst, n.hz, at, t); }
  }
}
