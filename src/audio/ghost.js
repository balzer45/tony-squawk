// A voice from beyond: what is done to the recordings of Peregrine Velvet while they play. All of it lies around the voice, never over it, so that every word stays clear.
//   ghost: a second and a third Velvet a little beside the first, wavering, in a great stone hall.   doom: slower and deeper, with a tremble and a long echo.   shaken: a little higher, and out of breath.
export const MOODS = { ghost: { rate: 1, dry: 0.86, twins: 0.34, sway: [0.55, 0.0035], echo: [0.27, 0.24, 0.2], hall: 0.26, low: 2, shiver: 0 }, doom: { rate: 0.86, dry: 0.76, twins: 0.42, sway: [0.3, 0.005], echo: [0.41, 0.42, 0.3], hall: 0.38, low: 5, shiver: 0.22 }, shaken: { rate: 1.06, dry: 0.88, twins: 0.3, sway: [5.4, 0.0011], echo: [0.16, 0.2, 0.18], hall: 0.2, low: 0, shiver: 0.12 } };
const halls = new WeakMap();
/** The great hall as an echo: noise that dies away, worked out once. */
function hall(c) { let b = halls.get(c); if (!b) { const n = Math.round(c.sampleRate * 2.3); b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let soft = 0, x = 7 + k * 12; for (let i = 0; i < n; i++) { x = (x * 16807) % 2147483647; const u = i / n; soft += (x / 1073741823.5 - 1 - soft) * (0.55 - 0.4 * u); d[i] = soft * (1 - u) ** 3.2; } } halls.set(c, b); } return b; }
/** Puts the mood between a source and where it is going. Returns { rate, end(): call when the source has ended }. */
export function haunt(c, from, to, kind) {
  const M = MOODS[kind] ?? MOODS.ghost, gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; }, body = c.createBiquadFilter(), out = gain(1), waves = []; body.type = 'lowshelf'; body.frequency.value = 220; body.gain.value = M.low; from.connect(body);
  const wave = (hz, depth, param) => { const o = c.createOscillator(), g = gain(depth); o.frequency.value = hz; o.connect(g).connect(param); o.start(); waves.push(o); }; body.connect(gain(M.dry)).connect(out);
  [[0.019, 1], [0.031, -1]].forEach(([d, k]) => { const D = c.createDelay(0.1), P = c.createStereoPanner(); D.delayTime.value = d; wave(M.sway[0] * (k > 0 ? 1 : 1.27), M.sway[1] * k, D.delayTime); P.pan.value = 0.6 * k; body.connect(D).connect(gain(M.twins)).connect(P).connect(out); });
  const [t, back, wet] = M.echo, E = c.createDelay(1), F = c.createBiquadFilter(), again = gain(back); E.delayTime.value = t; F.type = 'lowpass'; F.frequency.value = 2100; body.connect(E).connect(F).connect(gain(wet)).connect(out); F.connect(again).connect(E); const H = c.createConvolver(); H.buffer = hall(c); body.connect(H).connect(gain(M.hall)).connect(out);
  if (M.shiver) { out.gain.value = 1 - M.shiver / 2; wave(kind === 'doom' ? 7 : 11, M.shiver / 2, out.gain); } out.connect(to);
  return { rate: M.rate, end() { setTimeout(() => { waves.forEach((o) => o.stop()); out.disconnect(); }, 3200); } };
}
