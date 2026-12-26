// The films of the quiz shows: an opening that introduces everybody, a close look when somebody bets, and a winner's shot. The rules only know that a film is on and that a button ends it; the pictures, titles and music are up to each screen.
import { clamp, lerp } from '../core/math.js';
import { yule } from '../core/season.js';

/** Seconds of the opening. */
export const FILM = 11.5;
const MEET = 2.8, LAST = 2.9, ease = (t) => t * t * (3 - 2 * t), between = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** The name in lights at the start. */
export const NAMES = { quiz: 'Flamingenius', kingdom: 'Mingo Kingdom', who: 'The Fibbing Parlor' };
const MUSIC = { quiz: 'cueShow', kingdom: 'cueKingdom', who: 'cueParlor' };
/** The opening is on. */
export const filming = (s) => !!s.film && s.phase === 'play' && s.stage === (s.id === 'quiz' ? 'film' : 'hello');
/** Any fresh press ends it, whoever it comes from: the same on every computer, because it goes by the same buttons as the game. */
export function skipFilm(s, inputs) { if (!filming(s)) return false; const on = inputs.some((p) => p && (p.jump || p.circle || p.taps?.length || p.phone?.do === 'buzz')); if (on && s.filmHeld === false && s.time > 0.5) s.left = 0; s.filmHeld = on; return true; }
/** Who is being introduced: { i, t } or null. t runs from 0 to 1. */
export function meeting(s) { const t = s.span - s.left, each = (s.span - MEET - LAST) / s.birds.length, i = Math.floor((t - MEET) / each); return t < MEET || i >= s.birds.length ? null : { i, t: (t - MEET) / each - i }; }
/** Does nothing stand between a camera and a bird? The camera itself keeps further away from things. */
function sees(s, p, l, me, view) {
  const S = s.game.solids ?? [], at = (b) => view?.[b.id] ?? b; if (S.some(([x, z, r, h]) => p[1] < h + 1 && Math.hypot(p[0] - x, p[2] - z) < r + 1)) return false;
  for (let i = 0; i <= 16; i++) { const [x, y, z] = between(p, l, i / 16); if (S.some(([a, c, r, h]) => y < h && Math.hypot(x - a, z - c) < r)) return false; if (s.birds.some((o) => o !== me && y < at(o).y + 3.2 && Math.hypot(x - at(o).x, z - at(o).z) < 0.9)) return false; } return true;
}
/** The angle to watch a bird from, as near to its face as can be with a free view all the way through the shot. rig(angle) gives the shot's cameras. */
export function freeAngle(s, b, view, l, rig) { const face = view?.[b.id]?.psi ?? b.psi; for (let i = 0; i < 25; i++) { const a = face + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26; if (rig(a).every((p) => sees(s, p, l, b, view))) return a; } return null; }
/** From where to watch this moment: { p, l, fov, cut } or null for the usual view. */
export function shotOf(s, view) {
  const at = (b) => view?.[b.id] ?? b, k = Math.min(1, s.birds.length / 4), flat = s.id === 'kingdom';
  if (filming(s)) {
    const t = s.span - s.left, m = meeting(s);
    if (t < MEET) { const u = ease(t / MEET); return flat ? { p: between([26, 5, -22], [12, 15, -24], u), l: between([0, 2, 6], [0, 1, 0], u), fov: 48, cut: t < 0.05 } : { p: between([-9, 2.2, -27], [2, 9.5, -21], u), l: between([0, 13, 9], [0, 8, 4], u), fov: 50, cut: t < 0.05 }; }
    if (m && flat) { // everybody looks away from the castle
      const b = s.birds[m.i], v = at(b), l = [v.x, v.y + 2.2, v.z], d = m.i % 2 ? -1 : 1, cam = (a, u) => { const w = a + d * (0.42 - u * 0.24), r = 7.2 - u * 0.7; return [v.x + Math.sin(w) * r, l[1] + 0.5, v.z + Math.cos(w) * r]; }, out = { ...at(b), psi: Math.atan2(v.x, v.z) }, a = freeAngle(s, b, { ...view, [b.id]: out }, l, (w) => [cam(w, 0), cam(w, 1)]);
      return { p: cam(a ?? Math.atan2(v.x, v.z), m.t), l, fov: 40, cut: true };
    }
    if (m) { const v = at(s.birds[m.i]), d = m.i % 2 ? -1 : 1, high = v.y + (s.game.web ? 2.35 : 2.1); return { p: [v.x + d * (2.6 - m.t * 1.3), high + 0.5, v.z - (s.game.web ? 7.6 : 5.6) + m.t * 0.5], l: [v.x, high, v.z], fov: 40, cut: true }; }
    const u = ease(clamp((t - s.span + LAST) / LAST, 0, 1)), g = s.game.camera; return { p: between(flat ? [-11, 8, -19] : [-15, 5, -9], [0, g.y, -g.z], u), l: between([2, 3, 0], [0, g.look ?? 0, g.at ?? 0], u), fov: lerp(52, g.fov, u), cut: u < 0.03 };
  }
  if (s.id === 'quiz' && s.phase === 'play' && s.stage === 'wager' && s.span - s.left < 2.4 && s.who >= 0) { const v = at(s.birds[s.who]), u = ease((s.span - s.left) / 2.4); return { p: [v.x + 2.4 - u * 2, v.y + 3 - u * 0.4, v.z - 9 + u * 3.2], l: [v.x, v.y + 2.1, v.z], fov: 42, cut: u < 0.02 }; }
  if (s.phase === 'done' && s.film) { const b = s.birds.find((q) => q.rank === 1), v = b && at(b); if (!v) return null; s.bow ??= s.time; if (flat) {
    const l = [v.x, v.y + 2.2, v.z], cam = (w, r) => [v.x + Math.sin(w) * r, v.y + 3, v.z + Math.cos(w) * r]; if (s.bowed === undefined) { s.bowed = null; for (const [r, w] of [[7.4, 0.45], [6.4, 0.25], [5.4, 0.1]]) { const a = freeAngle(s, b, view, l, (q) => [cam(q - w, r), cam(q, r), cam(q + w, r)]); if (a !== null) { s.bowed = [a, r, w]; break; } } }
    const [a, r, w] = s.bowed ?? [Math.PI, 5.4, 0]; return { p: cam(a + Math.sin((s.time - s.bow) * 0.55) * w, r), l, fov: 42, cut: s.time - s.bow < 0.05 };
  } const a = 0.5 * Math.sin((s.time - s.bow) * 0.55); return { p: [v.x + Math.sin(a) * 7, v.y + 3, v.z - Math.cos(a) * 7 * (0.8 + 0.2 * k)], l: [v.x, v.y + 2, v.z], fov: 42, cut: s.time - s.bow < 0.05 }; }
  return null;
}
/** What a film sounds like on this computer. Once a frame. */
export class FilmSound {
  constructor(audio) { this.audio = audio; this.at = ''; this.seen = -1; }
  tick(ses, live) {
    const s = ses.sim, A = this.audio; if (!live && s.phase !== 'done') return; const on = filming(s), now = on ? 'film' : s.phase === 'done' ? 'done' : s.id === 'quiz' && s.stage === 'wager' ? `bet${s.no}` : '';
    if (on) { const m = meeting(s); if (m && m.i !== this.seen) { this.seen = m.i; A.fx?.('spotlight'); A.honk?.(Math.min(3, m.i)); ses.fx.burst(s.birds[m.i].x, s.birds[m.i].y + 3.4, s.birds[m.i].z, 30, [s.birds[m.i].color, 0xffffff], 7, 0.9, 5); } }
    if (now === this.at) return; const was = this.at; this.at = now;
    if (now === 'film') { A.quiet?.(true); A.fx?.('curtain'); A.fx?.(MUSIC[s.id] ?? 'cueParlor', { out: 'music' }); A.fx?.('applause', { after: 0.6 }); if (yule()) ses.callSanta = true; } else if (was === 'film') A.quiet?.(false);
    if (now.startsWith('bet')) A.fx?.('cueDouble', { out: 'music' }); if (now === 'done' && s.film) { A.fx?.('cueWinner', { out: 'music' }); A.fx?.('bigCheer', { after: 0.3 }); A.fx?.('confetti', { after: 0.2 }); const b = s.birds.find((q) => q.rank === 1); if (b) ses.fx.burst(b.x, b.y + 5, b.z, 160, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 14, 2.6, 5); }
  }
}
/** Two dark bars, a title, and how to skip. */
export function filmHUD(H, { title, sub = '', color = '#ffd21f', t = 1, card = false }, w, h, u, skip = 'Press any button to skip') {
  const g = H.g, bar = h * 0.09; g.save(); g.fillStyle = '#12061c'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar); g.restore(); g.globalAlpha = clamp(t * 5, 0, 1);
  if (title) H.text(title, w / 2, card ? h * 0.8 : h * 0.3, (card ? 46 : 78) * u, { align: 'center', color, max: w * 0.9 }); if (sub) H.text(sub, w / 2, (card ? h * 0.8 : h * 0.3) + 34 * u, 23 * u, { align: 'center' }); g.globalAlpha = 0.75; H.text(skip, w - 22 * u, h - bar * 0.38, 17 * u, { align: 'right' }); g.globalAlpha = 1;
}
export function showHUD(H, s, w, h, u) { const m = meeting(s), t = s.span - s.left, b = m && s.birds[m.i]; if (b) return filmHUD(H, { title: b.name, sub: s.game.meet ? s.game.meet[m.i % s.game.meet.length] : s.id === 'who' ? 'Truthful. Probably.' : s.id === 'kingdom' ? 'has a ticket for the park' : `is standing at lectern ${m.i + 1}`, color: b.color, t: m.t * 3, card: true }, w, h, u); filmHUD(H, t < MEET ? { title: NAMES[s.id] ?? s.game.name, t: t - 0.4, sub: yule() ? 'The Christmas show' : s.game.web ? s.game.short : '' } : { title: '' }, w, h, u); }
