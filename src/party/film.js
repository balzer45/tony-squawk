// The films of the quiz shows: an opening that introduces everybody, a close look when somebody bets, and a winner's shot. The rules only know that a film is on and that a button ends it; the pictures, titles and music are up to each screen.
import { clamp, lerp } from '../core/math.js';
import { yule } from '../core/season.js';
import { CUTS, cutting, shotNow, titleOf } from './cut.js';
import { eyeAt, sideOf } from './pinFlight.js';
import { showShot } from './castleShots.js';

/** Seconds of the opening. */
export const FILM = 11.5;
const MEET = 2.8, LAST = 2.9, ease = (t) => t * t * (3 - 2 * t), between = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/** The name in lights at the start. */
export const NAMES = { quiz: 'Flamingenius', kingdom: 'Mingo Kingdom', who: 'The Fibbing Parlor' };
const GALLERY = (i) => [(i - 2) * -6.1, 8.7, 9.5];   // where the portraits of the manor hang (fowlSet.js)
const MUSIC = { fowl: 'cueFowl', quiz: 'cueShow', kingdom: 'cueKingdom', who: 'cueParlor' };
/** The opening is on. */
export const filming = (s) => !!s.film && s.phase === 'play' && s.stage === (s.id === 'quiz' ? 'film' : 'hello');
/** A subject is being introduced on the great screen (quizScreen.js). */
export const presenting = (s) => !!s.film && s.id === 'quiz' && s.phase === 'play' && s.stage === 'intro';
/** Where the camera comes from for each subject, and where it comes to rest: [from, to, from there it looks at]. */
const INTROS = [[[0, 2.6, -21], [0, 8.4, -13.5], [0, 13, 8]], [[-14, 4, -10], [-5, 7.6, -13], [-8, 5, 4]], [[12, 2.4, -10], [5, 6.8, -13], [6, 4, 0]], [[0, 12, -27], [0, 8.8, -11.5], [0, 5, 0]], [[-7, 17, -9], [-2.5, 9.4, -13.5], [-3, 3, -2]], [[15, 10, -7], [4, 8.6, -13.5], [9, 9, 6]]];
/** Any fresh press ends it, whoever it comes from: the same on every computer, because it goes by the same buttons as the game. */
export function skipFilm(s, inputs) { const mid = cutting(s); if (!mid && !filming(s)) return false; const on = inputs.some((p) => p && (p.jump || p.circle || p.taps?.length || p.phone?.do === 'buzz')); if (on && s.filmHeld === false && (mid ? s.span - s.left : s.time) > 0.5) s.left = 0; s.filmHeld = on; return true; }
/** Who is being introduced: { i, t } or null. t runs from 0 to 1. */
export function meeting(s) { const t = s.span - s.left, each = (s.span - MEET - LAST) / s.birds.length, i = Math.floor((t - MEET) / each); return t < MEET || i >= s.birds.length ? null : { i, t: (t - MEET) / each - i }; }
/** Does nothing stand between a camera and a bird? The camera itself keeps further away from things. */
function sees(s, p, l, me, view, beside = 0) {
  const S = s.game.solids ?? [], G = s.game.leaves ?? [], at = (b) => view?.[b.id] ?? b; if (G.some(([x, z, r, h]) => p[1] < h + 0.4 && Math.hypot(p[0] - x, p[2] - z) < r + 0.7) || S.some(([x, z, r, h]) => p[1] < h + 1 && Math.hypot(p[0] - x, p[2] - z) < r + 1)) return false;
  for (let i = 0; i <= 16; i++) { const [x, y, z] = between(p, l, i / 16); if (G.some(([a, c, r, h]) => y < h && y > 0.6 && Math.hypot(x - a, z - c) < r) || S.some(([a, c, r, h]) => y < h && Math.hypot(x - a, z - c) < r)) return false; if (Math.hypot(x - l[0], z - l[2]) >= beside && s.birds.some((o) => o !== me && y < at(o).y + 3.2 && Math.hypot(x - at(o).x, z - at(o).z) < 0.9)) return false; } return true;
}
/** The angle to watch a bird from, as near to its face as can be with a free view all the way through the shot. rig(angle) gives the shot's cameras. beside: neighbors this close to the bird do not count. */
export function freeAngle(s, b, view, l, rig, beside) { const face = view?.[b.id]?.psi ?? b.psi; for (let i = 0; i < 25; i++) { const a = face + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26; if (rig(a).every((p) => sees(s, p, l, b, view, beside))) return a; } return null; }
const eyes = new Map();   // angles that were looked for once stay the same for as long as the shot lasts
/** One shot of a short film. On a stage everybody stands in a row and looks this way; in the park a free view has to be found first. */
function shotOfCut(s, view) {
  const c = s.cut, [name, t, i] = shotNow(s), u = ease(t), at = (b) => view?.[b.id] ?? b, a = s.birds[c.who], b = s.birds[c.pal], start = t < 0.04, d = i % 2 ? -c.d : c.d;
  if (s.id === 'kingdom') {
    if (name === 'show') return showShot(c.n, t, c.d);
    if (name === 'fly') { sideOf(s, view, (rig) => { const v = at(a); return freeAngle(s, a, { ...view, [a.id]: { ...v, psi: Math.PI } }, [v.x, v.y + 1.9, v.z], rig, 0.6); });   /* whoever shares the space stands beside, and that is fine */ return eyeAt(s, view, t); }
    if (name === 'castle' || !a) return { p: between([9 * c.d, 4.5, -19], [2 * c.d, 7.5, -15], u), l: between([0, 7, 0], [0, 4, 0], u), fov: 48, cut: start };
    const v = at(a), pal = name === 'duo' && b ? at(b) : null, l = pal ? [(v.x + pal.x) / 2, v.y + 2, (v.z + pal.z) / 2] : [v.x, v.y + 2.2, v.z], [r0, r1, up, w0, w1] = { close: [6.8, 5.2, 0.8, 0.15, 0.02], low: [7.4, 6.6, 0.2, -0.32, 0.32], duo: [8.4, 7, 1, -0.2, 0.2] }[name] ?? [7, 6, 0.8, 0.1, 0], key = `${s.seed ?? ''}/${s.no}/${i}`;
    let e = eyes.get(key); const cam = (w, k, far = 1) => { const q = w + d * lerp(w0, w1, k), r = lerp(r0, r1, k) * far; return [l[0] + Math.sin(q) * r, l[1] + up * far + (far > 1 ? 1.5 : 0), l[2] + Math.cos(q) * r]; };
    if (e === undefined) { e = null; for (const far of [1, 0.8, 1.35]) { const w = freeAngle(s, a, pal ? { ...view, [a.id]: { ...v, psi: Math.atan2(pal.x - v.x, pal.z - v.z) + (Math.PI / 2) * (Math.cos(Math.atan2(pal.x - v.x, pal.z - v.z) + Math.PI / 2) < 0 ? 1 : -1) }, [b.id]: { ...pal, y: -99 } } : { ...view, [a.id]: { ...v, psi: Math.PI } }, l, (q) => [0, 0.5, 1].map((k) => cam(q, k, far))); if (w !== null) { e = [w, far]; break; } } if (eyes.size > 30) eyes.clear(); eyes.set(key, e); }
    return e ? { p: cam(e[0], u, e[1]), l, fov: 42, cut: start } : { p: between([v.x * 0.5 + 9 * c.d, 13, v.z - 17], [v.x * 0.5 + 6 * c.d, 11, v.z - 14], u), l, fov: 40, cut: start };
  }
  const X = s.birds.map((o) => at(o).x), lo = Math.min(...X), hi = Math.max(...X), wide = Math.max(4, (hi - lo) / 2), high = (v) => v.y + 2.5;
  if (name === 'portrait') { const L = GALLERY(c.n); return { p: between([L[0] * 0.3 + c.d * 3, 9.6, -7], [L[0], 8.9, 2.6], ease(Math.min(1, u * 1.25))), l: between([0, 8.6, 9], L, ease(Math.min(1, u * 1.4))), fov: 42, cut: start }; }
  if (name === 'crane') return { p: between([-c.d * 9, 11, -25], [0, 6, -20], u), l: between([0, 6.5, 4], [0, 3.6, 0], u), fov: 48, cut: start };
  if (name === 'sweep' || !a) return { p: [lerp(-wide, wide, u) * c.d, high(at(s.birds[0])) + 0.7, -11], l: [lerp(-wide, wide, u) * c.d * 0.72, high(at(s.birds[0])) - 0.2, 0], fov: 46, cut: start };
  if (name === 'duo' && b) { const v = at(a), q = at(b), mx = (v.x + q.x) / 2, far = Math.max(9, Math.abs(v.x - q.x) * 1.15); return { p: [mx + c.d * (1.4 - u * 1.4), high(v) + 0.8, v.z - far + u * 0.8], l: [mx, high(v), (v.z + q.z) / 2], fov: 46, cut: start }; }
  const v = at(name === 'other' && b ? b : a), y = high(v);
  // Now and then a bird stands in two rows. Then the camera steps aside, or comes closer, until nobody is in the way.
  const me = name === 'other' && b ? b : a, how = { low: (k, w, r) => { const q = lerp(-0.42, 0.34, k) * d + w; return [v.x + Math.sin(q) * r * 7, y - 0.4, v.z - Math.cos(q) * r * 7]; }, slow: (k, w, r) => [v.x + c.d * (1.6 - k) + w * 7, y + 0.7 - k * 0.3, v.z - (9.5 - k * 4.2) * r] }[name] ?? ((k, w, r) => [v.x + d * (2.4 - k * 1.2) + w * 7, y + 0.6, v.z - (7.4 - k * 1.2) * r]), l = [v.x, y, v.z];
  const key = `${s.id}${s.seed ?? ''}/${s.no}/${i}`; let e = eyes.get(key); if (!e) { e = [0, 1]; out: for (const r of [1, 0.8, 0.6]) for (const w of [0, 0.35, -0.35, 0.7, -0.7]) if ([0, 0.5, 1].every((k) => sees(s, how(k, w, r), l, me, view))) { e = [w, r]; break out; } if (eyes.size > 30) eyes.clear(); eyes.set(key, e); }
  return { p: how(u, ...e), l, fov: name === 'low' ? 42 : 38, cut: start };
}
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
  if (cutting(s)) return shotOfCut(s, view);
  if (presenting(s)) { const [a, b, l] = INTROS[(s.nth + (s.round - 1) * 3) % INTROS.length], t = s.time - (s.introAt ?? s.time), u = ease(clamp(t / 2.2, 0, 1)), c = [0, 8.2, 8.6]; return { p: between(a, b, u).map((v, i) => v + (i === 2 ? Math.min(1.2, Math.max(0, t - 1.6) * 0.12) : 0)), l: between(l, c, ease(clamp(t / 1.5, 0, 1))), fov: 46, cut: t < 0.03 }; }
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
    const s = ses.sim, A = this.audio; if (!live && s.phase !== 'done') return; const on = filming(s), now = on ? 'film' : cutting(s) ? `cut${s.no}` : presenting(s) ? `sub${s.no}` : s.phase === 'done' ? 'done' : s.id === 'quiz' && s.stage === 'wager' ? `bet${s.no}` : '';
    if (on) { const m = meeting(s); if (m && m.i !== this.seen) { this.seen = m.i; A.fx?.('spotlight'); A.honk?.(Math.min(3, m.i)); ses.fx.burst(s.birds[m.i].x, s.birds[m.i].y + 3.4, s.birds[m.i].z, 30, [s.birds[m.i].color, 0xffffff], 7, 0.9, 5); } }
    if (now === this.at) return; const was = this.at; this.at = now;
    if (now === 'film') { A.quiet?.(true); A.fx?.('curtain'); A.fx?.(MUSIC[s.id] ?? 'cueParlor', { out: 'music' }); A.fx?.('applause', { after: 0.6 }); if (yule()) ses.callSanta = true; } else if (was === 'film') A.quiet?.(false);
    if (now.startsWith('sub')) { A.fx?.('spotlight'); ses.fx.burst(0, 12.4, 7.6, 46, [0xffd54f, 0xff4f8b, 0xffffff], 9, 1.3, 5); }
    if (now.startsWith('cut')) { const [, , , sound, glad] = CUTS[s.cut.kind], b = s.birds[s.cut.who]; A.fx?.(sound); A.fx?.('spotlight'); if (glad) { A.fx?.('applause', { after: 0.3 }); if (b) ses.fx.burst(b.x, b.y + 4.4, b.z, 70, [b.color, 0xffd54f, 0xffffff], 9, 1.8, 5); } }
    if (now.startsWith('bet')) A.fx?.('cueDouble', { out: 'music' }); if (now === 'done' && s.film) { A.fx?.('cueWinner', { out: 'music' }); A.fx?.('bigCheer', { after: 0.3 }); A.fx?.('confetti', { after: 0.2 }); const b = s.birds.find((q) => q.rank === 1); if (b) ses.fx.burst(b.x, b.y + 5, b.z, 160, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 14, 2.6, 5); }
  }
}
/** Two dark bars, a title, and how to skip. */
export function filmHUD(H, { title, sub = '', color = '#ffd21f', t = 1, card = false }, w, h, u, skip = 'Press any button to skip') {
  const g = H.g, bar = h * 0.09; g.save(); g.fillStyle = '#12061c'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar); g.restore(); g.globalAlpha = clamp(t * 5, 0, 1);
  if (title) H.text(title, w / 2, card ? h * 0.8 : h * 0.3, (card ? 46 : 78) * u, { align: 'center', color, max: w * 0.9 }); if (sub) H.text(sub, w / 2, (card ? h * 0.8 : h * 0.3) + 34 * u, 23 * u, { align: 'center' }); g.globalAlpha = 0.75; if (!H.glass) H.text(skip, w - 22 * u, h - bar * 0.38, 17 * u, { align: 'right' }); g.globalAlpha = 1;
}
export function showHUD(H, s, w, h, u) {
  if (cutting(s) && s.cut.kind === 'castle') { const [title, sub] = titleOf(s), bar = h * 0.09; filmHUD(H, { title: '' }, w, h, u, 'Any button skips'); H.text(`${title}. ${sub}`, 22 * u, h - bar * 0.38, 24 * u, { color: s.birds[s.cut.who]?.color ?? '#ffd21f', max: w - 260 * u }); return; }   // in the dark bar, so that nothing covers the show
  if (cutting(s)) { const [title, sub] = titleOf(s), c = s.cut; return filmHUD(H, { title, sub, color: s.birds[c.who]?.color ?? '#ffd21f', t: (s.span - s.left) * 0.8, card: true }, w, h, u, 'Any button skips'); }
  const m = meeting(s), t = s.span - s.left, b = m && s.birds[m.i]; if (b) return filmHUD(H, { title: b.name, sub: s.game.meet ? s.game.meet[m.i % s.game.meet.length] : s.id === 'who' ? 'Truthful. Probably.' : s.id === 'kingdom' ? 'has a ticket for the park' : `is standing at lectern ${m.i + 1}`, color: b.color, t: m.t * 3, card: true }, w, h, u); filmHUD(H, t < MEET ? { title: NAMES[s.id] ?? s.game.name, t: t - 0.4, sub: yule() ? 'The Christmas show' : s.game.web ? s.game.short : '' } : { title: '' }, w, h, u); }
