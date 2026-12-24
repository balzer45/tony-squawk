// The decathlon on screen: what to press right now, the gauge that goes with it, how everybody is doing, and the points after each event.
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { word } from './opsHUD.js';
import { sheetOf } from './hoopsHUD.js';
import { EV, GREEN, HURDLES, SECTOR, pointsOf } from './decaEvents.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', GOLD = '#ffd21f', MINT = '#4fe07f', ROSE = '#ff7a6a', PINK = '#ffc9e3', FONT = '"Arial Rounded MT Bold",system-ui', v3 = new Vector3(), { PI, min, max, abs } = Math;
const box = (g, x, y, w, h, r, a = 0.9) => { g.globalAlpha = a; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
const put = (g, t, x, y, z, c = CREAM, align = 'left', most) => { g.font = `${z}px ${FONT}`; g.textAlign = align; g.fillStyle = c; g.fillText(t, x, y, most); };
const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
/** The words for this player's own controller or keys. */
const names = (ses, b) => ({ run: word(ses, b, 'Cross', ['Space', 'Right Shift']), act: word(ses, b, 'Square', ['E', '.']), stick: word(ses, b, 'the left stick', ['W A S D', 'the arrow keys']) });
const fill = (t, N) => t.replace(/\{(\w+)\}/g, (_, k) => N[k]);
/** A bar with a green part. v: 0..1 where the needle is. */
function gauge(g, x, y, w, h, k, v, zone, o = {}) { box(g, x - 7 * k, y - 7 * k, w + 14 * k, h + 14 * k, 12 * k, 0.94); g.fillStyle = PLUM; g.fillRect(x, y, w, h); if (o.fill) { g.fillStyle = o.fill; g.fillRect(x, y, w * clamp(v, 0, 1), h); } if (zone) { g.fillStyle = MINT; g.globalAlpha = o.fill ? 0.75 : 1; g.fillRect(x + w * clamp(zone[0], 0, 1), y, w * (clamp(zone[1], 0, 1) - clamp(zone[0], 0, 1)), h); g.globalAlpha = 1; } if (o.line !== undefined) { g.fillStyle = '#ff2d3a'; g.fillRect(x + w * o.line - 2 * k, y - 5 * k, 4 * k, h + 10 * k); } g.fillStyle = CREAM; g.fillRect(x + w * clamp(v, 0, 1) - 3 * k, y - 6 * k, 6 * k, h + 12 * k); }
/** An angle, drawn as one: flat on the right, steep at the top. */
function protractor(g, x, y, r, k, a, good) { const A = (d) => -((d * PI) / 180); box(g, x - 16 * k, y - r - 14 * k, r + 34 * k, r + 30 * k, 16 * k, 0.9); g.lineCap = 'butt'; g.lineWidth = 15 * k; g.strokeStyle = PLUM; g.beginPath(); g.arc(x, y, r - 8 * k, A(70), 0); g.stroke(); g.strokeStyle = MINT; g.beginPath(); g.arc(x, y, r - 8 * k, A(good + 7), A(good - 7)); g.stroke(); g.strokeStyle = CREAM; g.lineWidth = 6 * k; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(A(a)) * r, y + Math.sin(A(a)) * r); g.stroke(); g.lineCap = 'butt'; }
function closing(g, x, y, k, at, slack) { const R = 34 * k, ok = abs(at - 1) < slack; g.lineWidth = 9 * k; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.lineWidth = 5 * k; g.strokeStyle = ok ? MINT : CREAM; g.beginPath(); g.arc(x, y, R, 0, 7); g.stroke(); g.strokeStyle = ok ? MINT : GOLD; g.lineWidth = 5 * k; g.beginPath(); g.arc(x, y, max(4 * k, R * (1 + (1 - at) * 2.6)), 0, 7); g.stroke(); }

/** What to do now, in one line, and whether it is urgent. */
function advice(s, b, E, N) {
  const m = b.mode, tap = `Tap ${N.run}`; if (m === 'rest' || m === 'mark' || m === 'home') return null;
  if (m === 'marks') return s.stageT < s.gun ? ['Wait for the gun…', GOLD] : [E.id === 'mile' ? `Hold ${N.run}` : tap, MINT];
  if (E.kind === 'run') { if (E.id === 'mile') return b.kick === 1 ? ['Kick! Give it everything', GOLD] : b.blown ? ['Let go and breathe', ROSE] : b.last && !b.kick ? [`${N.act}: final kick`, GOLD] : b.en < 0.25 ? ['Let go for a moment', ROSE] : b.pack ? ['In the slipstream: running costs less', MINT] : [`Hold ${N.run} to push`, CREAM]; if (E.id === 'quarter' && (b.blown || (b.en < 0.2 && b.s < -60))) return ['Ease off, your legs are going', ROSE]; if (E.id === 'dash' && b.s > -14 && !b.leaned) return [`${N.act} on the line to lean`, GOLD]; if (E.id === 'hurdles') { const n = EV.hurdles.next(b), d = n < 0 ? 99 : HURDLES[n] - b.s; if (d < EV.hurdles.ideal(b) + 0.9 && d > 0.6) return [`${N.act}!`, MINT]; } return b.need < GREEN[0] ? [`${tap} faster`, GOLD] : ['Keep that rhythm', MINT]; }
  if (E.id === 'long' || E.id === 'spear' || E.id === 'vault') { if (m === 'ready') return [`${tap} to run`, GOLD]; if (m === 'run') return -b.s < 9 ? [`Hold ${N.act} in the green`, MINT] : [b.need < GREEN[0] ? `${tap} faster` : 'Good speed', b.need < GREEN[0] ? GOLD : MINT]; if (m === 'plant') return ['Let go in the green', MINT]; if (m === 'bend') return ['Keep holding… let go in the green', MINT]; if (E.id === 'long' && m === 'fly') return b.grade ? null : [`${N.act} as you land`, GOLD]; return null; }
  if (E.id === 'shot') return m === 'ready' ? [`Hold ${N.run} to wind up`, GOLD] : m === 'load' ? ['Let go when it is full', MINT] : m === 'aim' ? [`${N.run} in the green`, MINT] : null;
  if (E.id === 'discus') return m === 'ready' ? [`${tap} to spin`, GOLD] : m === 'spin' ? [b.spin < 0.7 ? `${tap} faster, ${N.act} throws` : `${N.act} when the arrow is in the green`, b.spin < 0.7 ? GOLD : MINT] : null;
  return m === 'ready' ? ['Here you go…', CREAM] : m === 'run' ? [`${N.run} when the ring closes`, GOLD] : b.grade ? null : [`${N.run} again at the top`, GOLD];
}
/** The gauge for what is happening now, along the bottom of the pane. */
function gauges(H, ses, b, p, X, Y, W, HH, k) {
  const g = H.g, s = ses.sim, E = EV[s.ev], w = min(340 * k, W * 0.62), x = X + (W - w) / 2, y = Y + HH - 42 * k, h = 20 * k, m = b.meter, mid = X + W / 2;
  if (m?.kind === 'angle') return protractor(g, X + W * 0.2, Y + HH - 26 * k, 96 * k, k, m.at, E.best);
  if (m?.kind === 'power') return gauge(g, x, y, w, h, k, m.at, [0.93, 1], { fill: '#ff3f97' });
  if (m?.kind === 'bend') return gauge(g, x, y, w, h, k, m.at / 1.12, [(E.sweet - 0.075) / 1.12, (E.sweet + 0.075) / 1.12], { fill: '#ff3f97' });
  if (m?.kind === 'ring') { if (m.top && b.grade) return; const v = ses.view[b.id]; v3.set(v.x, v.y + 1.1, v.z).project(p.camera); if (v3.z < 1) closing(g, X + ((v3.x + 1) / 2) * W, Y + ((1 - v3.y) / 2) * HH, k, m.at, m.top ? 0.17 : 0.06); return; }
  if (b.mode === 'spin') return gauge(g, x, y, w, h, k, b.spin, null, { fill: b.spin > 0.85 ? GOLD : '#ff3f97' });
  if (b.mode !== 'run' && b.mode !== 'ready') return;
  if (E.id === 'mile') { gauge(g, x, y, w, h, k, b.en, null, { fill: b.blown ? ROSE : b.pack ? MINT : b.en < 0.25 ? '#ff9a3d' : '#35c4ff' }); put(g, 'Breath', x, y - 13 * k, 15 * k); return; }
  if (['long', 'spear', 'vault'].includes(E.id) && b.s > -13) { const zone = { long: [0.12, 0.9], spear: [0.1, 1.6], vault: E.plant }[E.id], at = (d) => 1 - (d + 1) / 14; return gauge(g, x, y, w, h, k, at(-b.s), [at(zone[1]), at(zone[0])], { line: at(0) }); }
  if (E.kind === 'run' || ['long', 'spear', 'vault'].includes(E.id)) { const top = 1.75; gauge(g, x, y, w, h, k, b.need / top, [GREEN[0] / top, (GREEN[1] + 0.1) / top]); if (E.id === 'quarter') { gauge(g, x, y - 38 * k, w, 12 * k, k, b.en, null, { fill: b.en < 0.25 ? ROSE : '#35c4ff' }); put(g, 'Legs', x, y - 49 * k, 14 * k); } }
}
/** One pane. */
export function decaPane(H, ses, b, p, X, Y, W, HH, k) {
  const g = H.g, s = ses.sim, E = EV[s.ev], N = names(ses, b), m = 14 * k; if (s.phase !== 'play' || s.stage === 'card') return;
  if (s.stage === 'show') {
    const w = min(620 * k, W - 16), q = min(k, (HH - 12) / 300), h = (118 + E.how.length * 29) * q, x = X + (W - w) / 2, y = Y + HH - h - 14 * k; box(g, x, y, w, h, 20 * q, 0.93); put(g, `Event ${s.k + 1} of ${s.list.length}`, x + w / 2, y + 26 * q, 16 * q, PINK, 'center'); put(g, E.name, x + w / 2, y + 60 * q, 34 * q, GOLD, 'center', w - 30 * q); E.how.forEach((t, i) => { const yy = y + (92 + i * 29) * q; g.fillStyle = b.color; g.beginPath(); g.arc(x + 26 * q, yy - 5 * q, 10 * q, 0, 7); g.fill(); put(g, `${i + 1}`, x + 26 * q, yy, 14 * q, INK, 'center'); put(g, fill(t, N), x + 44 * q, yy, 17 * q, CREAM, 'left', w - 58 * q); }); put(g, `${N.run}: ready`, x + w / 2, y + h - 11 * q, 17 * q, MINT, 'center'); return;
  }
  // who I am: event, points, and which go this is
  const run = E.kind === 'run', bw = 196 * k; box(g, X + m, Y + m, bw, 76 * k, 16 * k); put(g, E.short, X + m + 13 * k, Y + m + 26 * k, 20 * k, GOLD, 'left', bw - 84 * k); put(g, `${s.k + 1}/${s.list.length}`, X + m + bw - 13 * k, Y + m + 25 * k, 15 * k, PINK, 'right'); put(g, run ? (E.id === 'mile' ? `${max(1, Math.ceil(-b.s / 400))} lap${-b.s > 400 ? 's' : ''} to go` : b.s < 0 ? `${Math.ceil(-b.s)} m to go` : 'Home') : b.mode === 'rest' ? 'All done' : `Try ${min(E.tries, b.tries.length + (b.mode === 'mark' ? 0 : 1))} of ${E.tries}`, X + m + 13 * k, Y + m + 47 * k, 16 * k); put(g, `${b.score} points, ${ORD[b.rank - 1]}`, X + m + 13 * k, Y + m + 67 * k, 14 * k, PINK, 'left', bw - 24 * k);
  // how the event stands
  const value = (q) => (run ? (q.res ? 1e6 - q.res : q.mode === 'home' ? -1e6 : q.s) : q.best), L = [...s.birds].sort((a, c) => value(c) - value(a) || a.id - c.id); if (W > 500 * k) { const n = min(L.length, HH < 420 * k ? 4 : 8), lw = 178 * k, lx = X + W - m - lw; box(g, lx, Y + m, lw, (n * 20 + 12) * k, 12 * k, 0.78); const list = L.slice(0, n); if (!list.includes(b)) list[n - 1] = b; list.forEach((q, i) => { const y = Y + m + (20 + i * 20) * k; g.fillStyle = q.color; g.beginPath(); g.arc(lx + 13 * k, y - 4.5 * k, 4.5 * k, 0, 7); g.fill(); put(g, q.name, lx + 23 * k, y, 14 * k, q === b ? GOLD : CREAM, 'left', lw - 92 * k); put(g, run ? (q.res ? E.show(q.res).replace(' s', '') : q.mode === 'home' ? 'out' : L[0] === q ? 'leads' : `+${max(0, L[0].res ? -q.s : L[0].s - q.s).toFixed(0)} m`) : q.best ? E.show(q.best) : '–', lx + lw - 10 * k, y, 14 * k, q === b ? GOLD : CREAM, 'right'); }); }
  if (run) { const t = b.res ?? max(0, s.stageT - s.gun) * E.haste; H.text(E.show(t), X + W / 2, Y + 42 * k, 32 * k, { align: 'center', color: b.res ? MINT : CREAM }); } else if (E.bar) H.text(b.mode === 'rest' ? `Best ${b.best ? E.show(b.best) : 'none'}` : `Bar at ${E.show(b.bar)}`, X + W / 2, Y + 40 * k, 27 * k, { align: 'center', color: GOLD }); else if (b.best) H.text(`Best ${E.show(b.best)}, ${pointsOf(E, b.best)} points`, X + W / 2, Y + 38 * k, 22 * k, { align: 'center', color: GOLD });
  if (b.human < 0) return; gauges(H, ses, b, p, X, Y, W, HH, k); const A = advice(s, b, E, N), tall = b.meter?.kind === 'angle' ? 34 : b.meter?.kind === 'ring' ? 26 : E.id === 'quarter' ? 112 : E.id === 'mile' ? 84 : 66; if (A) H.text(A[0], X + W / 2, Y + HH - tall * k, 25 * k, { align: 'center', color: A[1] });
  if (b.mode === 'rest' || (b.mode === 'home' && b.v < 3)) { const left = s.birds.filter((q) => q.mode !== 'rest' && q.mode !== 'home').length; if (left) put(g, `Waiting for ${left} more`, X + W / 2, Y + HH - 24 * k, 18 * k, CREAM, 'center'); }
}
/** Across the whole screen after each event. */
export function decaCard(H, ses, w, h, u) {
  const s = ses.sim, g = H.g; if (s.phase !== 'play' || s.stage !== 'card') return; const E = EV[s.ev], i = s.k, birds = [...s.birds].sort((a, b) => b.score - a.score || a.id - b.id), first = max(...birds.map((b) => b.pts[i] ?? 0)), was = (b) => b.score - (b.pts[i] ?? 0), old = [...birds].sort((a, b) => was(b) - was(a) || a.id - b.id), W = min(720 * u, w - 24), k = min(u * 1.25, (h - 120 * u) / (57 + 23 * birds.length)), y = max(66 * u, (h - (57 + 23 * birds.length) * k) / 2); g.fillStyle = 'rgba(42,13,63,.3)'; g.fillRect(0, 0, w, h);
  const T = { title: `${E.name}: after ${i + 1} of ${s.list.length}`, color: GOLD, heads: ['', E.kind === 'run' ? 'Time' : E.bar ? 'Height' : 'Distance', 'Points', 'Total', 'Move'], rows: birds.map((b, n) => { const d = old.indexOf(b) - n; return { me: b.human >= 0, cells: [`${n + 1}  ${b.name}`, b.feats[i] ? E.show(b.feats[i]) : 'No mark', `+${b.pts[i] ?? 0}`, b.score, i ? (d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : '•') : '•'], colors: [null, null, b.pts[i] === first ? GOLD : null, null, d > 0 ? '#7ff5c0' : d < 0 ? '#ff9a8a' : null] }; }) };
  const Yy = sheetOf(H, [T], (w - W) / 2, y, W, k, 0.3); H.text(i + 1 < s.list.length ? `Press to go on. Next: ${EV[s.list[i + 1]].name}` : 'That was the last event!', w / 2, min(h - 14 * u, Yy + 22 * u), 19 * u, { align: 'center' });
}
