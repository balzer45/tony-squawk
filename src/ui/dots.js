// Waiting for a voice: three dots that swell and fade one after the other, until the line is ready to be heard. Only then do its words appear, at the pace of the voice.
import { clamp } from '../core/math.js';
/** Nobody waits longer than this many seconds: then the words come without the voice. A line that starts right away shows no dots at all. */
export const PATIENT = 12, BRIEF = 0.12;
/** What became of one line: ready once its voice has started. */
export class Line {
  constructor(text) { this.text = text; this.ready = false; this.t = 0; this.rate = 48; }
  /** The voice begins, and lasts this long. 0: there is none. */
  start(secs = 0) { if (this.ready) return; this.ready = true; this.t = 0; if (secs > 0) this.rate = clamp(this.text.length / (secs * 0.88), 14, 75); }
  tick(dt, most = PATIENT) { this.t += dt; if (!this.ready && this.t > most) this.start(); }
  /** How many letters are to be seen. */
  get n() { return this.ready ? Math.min(this.text.length, Math.floor(this.t * this.rate)) : 0; }
  get done() { return this.ready && this.n >= this.text.length; }
}
/** How strong dot i is right now, 0 to 1. */
export const dotAt = (i, t) => 0.5 - 0.5 * Math.cos(clamp(((((t * 0.85 - i * 0.16) % 1) + 1) % 1) / 0.72, 0, 1) * 2 * Math.PI);
/** x, y: where the middle of the first dot is. size: that of the letters around it. */
export function dots(g, x, y, size, t, color = '#fff6e0') { g.save(); g.fillStyle = color; for (let i = 0; i < 3; i++) { const a = dotAt(i, t); g.globalAlpha = 0.15 + 0.85 * a; g.beginPath(); g.arc(x + i * size * 0.8, y - size * 0.16 * a, size * (0.12 + 0.15 * a), 0, 2 * Math.PI); g.fill(); } g.restore(); }
