// What a flight adds to the overlay: the way there with everybody on it, height, wing flaps, wind, what you are carrying, and one tip per stage.
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { familyOf, padWords } from '../input/pads.js';
import { END, FLIGHTS, STAGES, breeze, wings } from './longshot.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', GOLD = '#ffd21f', v3 = new Vector3(), DOTS = ['#ffd21f', '#ff8fb8', '#d9a35a', '#8b7bd8', '#7ff5c0'];
export function flightHUD(H, ses, b, p, X, Y, W, HH, k, m) {
  const slot = ses.input?.slots?.[b.human], key = (pad, keys) => (slot?.index >= 0 ? padWords(pad, familyOf(slot.id)) : keys[ses.input?.layouts?.()[b.human]] ?? keys[0]), flap = key('Circle', ['Left Shift', 'Enter']), jump = key('Cross', ['Space', 'Right Shift']);
  const g = H.g, s = ses.sim, T = (t, x, y, z, o) => H.text(t, x, y, z, o), cx = X + W / 2, live = s.phase === 'play', v = ses.view[b.id];
  T(`Flight ${s.round} of ${FLIGHTS}`, X + m, Y + m + 68 * k, 17 * k, { color: '#ffc9e3' });
  // the way there: a stripe for each stage, a dot for each bird
  const w = Math.min(W * 0.4, 330 * k), x0 = cx - w / 2, y0 = Y + m + 26 * k, at = (z) => x0 + w * clamp(z / END, 0, 1); g.fillStyle = INK; g.beginPath(); g.roundRect(x0 - 4 * k, y0 - 4 * k, w + 8 * k, 15 * k, 8 * k); g.fill();
  STAGES.forEach((q, i) => { const a = at(q.z), e = at(STAGES[i + 1]?.z ?? END); g.globalAlpha = b.stage === i ? 1 : 0.5; g.fillStyle = DOTS[i]; g.fillRect(a + 1, y0, e - a - 2, 7 * k); }); g.globalAlpha = 1;
  for (const o of [...s.birds.filter((q) => q !== b), b]) { g.fillStyle = o.color; g.strokeStyle = o === b ? CREAM : INK; g.lineWidth = 2 * k; g.beginPath(); g.arc(at(o.z), y0 + 3.5 * k, (o === b ? 7 : 4.5) * k, 0, 7); g.fill(); g.stroke(); } if (b.mode !== 'rest') T(STAGES[b.stage].name, cx, y0 + 31 * k, 18 * k, { align: 'center' });
  const air = breeze(s, b.z); if (Math.abs(air) > 0.3) T(`Wind ${air > 0 ? '◀' : '▶'} ${Math.abs(air).toFixed(1)}`, X + W - m, Y + m + 56 * k, 16 * k, { align: 'right', color: '#ffc9e3' }); if (!live) return;
  const flying = b.mode === 'fly' || b.mode === 'drop', by = Y + HH - m;
  if (flying) {
    T(`${Math.max(0, Math.round(v.y))} m up`, X + m, by - 6 * k, 22 * k, { color: v.y < 14 && b.stage < 4 ? '#ff7a7a' : CREAM }); T(`${Math.round(v.v * 2.24)} mph`, X + m, by - 32 * k, 17 * k, { color: b.rush > 0.6 ? GOLD : '#ffc9e3' });
    const n = wings(b), gap = 25 * k; for (let i = 0; i < n; i++) { const x = X + W - m - (n - i - 0.5) * gap, f = clamp(b.flaps - i, 0, 1); g.fillStyle = INK; g.beginPath(); g.arc(x, by - 11 * k, 11 * k, 0, 7); g.fill(); g.fillStyle = PLUM; g.beginPath(); g.arc(x, by - 11 * k, 8 * k, 0, 7); g.fill(); if (f > 0.02) { g.fillStyle = f >= 1 ? '#8fe8ff' : '#5f8fb0'; g.beginPath(); g.moveTo(x, by - 11 * k); g.arc(x, by - 11 * k, 8 * k, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.fill(); } } T('Flaps', X + W - m, by - 28 * k, 14 * k, { align: 'right' });
  }
  const have = [b.egg && ['Landing ×2', GOLD], b.bubble && ['Bubble', '#d6c9ff'], b.pull > 0 && [`Magnet ${Math.ceil(b.pull)}`, '#ff9ac0'], b.hot > 0 && [`Chili ${Math.ceil(b.hot)}`, '#ff9a5c']].filter(Boolean); have.forEach(([t, c], i) => T(t, X + W - m, by - (50 + i * 22) * k, 17 * k, { align: 'right', color: c }));
  if (b.human < 0) return; const t = s.time - s.t0, hint = b.mode === 'ramp' ? `${jump} at the yellow lip!` : b.mode === 'drop' ? `${jump} opens your wings again` : b.mode === 'fly' && b.toss <= 0 && (b.z - STAGES[b.stage].z < 95 || b.stage === 4) ? (v.y < 16 && b.stage < 4 ? `Too low! ${flap} flaps your wings` : b.stage === 4 ? `${jump} folds your wings: drop on the target` : STAGES[b.stage].tip) : b.mode === 'fly' && v.y < 16 && b.toss <= 0 ? `Too low! ${flap} flaps your wings` : ''; void t; if (hint) T(hint, cx, by - 8 * k, 17 * k, { align: 'center', color: '#ffe9f4' });
  // where the target is, once it matters
  if (b.stage >= 3 && flying) { v3.set(s.goal.x, 4, s.goal.z).project(p.camera); if (v3.z < 1) { const x = clamp(X + ((v3.x + 1) / 2) * W, X + 20 * k, X + W - 20 * k), y = clamp(Y + ((1 - v3.y) / 2) * HH, Y + 80 * k, by - 60 * k); T('▼', x, y - 12 * k, 20 * k, { align: 'center', color: GOLD }); T(`${Math.max(0, Math.round(s.goal.z - v.z))} m`, x, y - 32 * k, 15 * k, { align: 'center', color: GOLD }); } }
}
