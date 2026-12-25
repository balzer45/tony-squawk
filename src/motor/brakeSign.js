// The countdown to the braking point, for whoever has the racing line on. It fills as the point comes closer and turns red when it is time.
export const WARN = 1.6;
/** What the line says about the brakes: seconds until they have to go on, 0 for now, or null for nothing to say. A: from readAhead. */
export function cueOf(A, s, v) { if (A.at === null || v < 8) return null; const t = Math.max(0, A.at - s) / v; return t < 0.09 ? 0 : t < WARN ? t : null; }
export function brakeSign(g, cue, x, y, k, font) {
  if (cue === null || cue === undefined) return; const w = 190 * k, h = 34 * k, now = cue <= 0; g.save(); g.fillStyle = now ? '#e0202a' : '#14101c'; g.globalAlpha = now ? 1 : 0.82; g.beginPath(); g.roundRect(x - w / 2, y, w, h, 9 * k); g.fill();
  if (!now) { g.globalAlpha = 1; g.fillStyle = '#ffc21f'; g.beginPath(); g.roundRect(x - w / 2 + 4 * k, y + h - 9 * k, Math.max(0.01, (w - 8 * k) * (1 - cue / WARN)), 5 * k, 2 * k); g.fill(); } g.fillStyle = '#ffffff'; g.font = `${(now ? 23 : 18) * k}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(now ? 'BRAKE' : 'Get ready to brake', x, y + (now ? 25 : 20) * k); g.restore();
}
