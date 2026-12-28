// The television graphics of the formula races, drawn in our own style after the way grands prix are shown: a timing tower with three-letter names, sectors in purple, green and yellow, race control, pit stop clocks, battles, the starting grid and the winner.
// Everything is read from the race itself, so a guest on a LAN sees the same as the host.
import { warning } from './steward.js';
import { TEAMS } from './crews.js';
import { timeOf } from './race.js';
import { TIRE_COLORS } from './motorSet.js';

export const TV = '"Avenir Next Condensed","Roboto Condensed","Liberation Sans Narrow","Arial Narrow","Helvetica Neue",system-ui,sans-serif';
export const DARK = '#15151e', PURPLE = '#b138dd', GREEN = '#2fd05a', YELLOW = '#ffd21f', RED = '#ff3344', WHITE = '#ffffff', DIM = '#a9a9b8';
const { min, max, floor, abs } = Math, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = (t) => 1 - (1 - clamp(t, 0, 1)) ** 3, LETTER = { soft: 'S', medium: 'M', hard: 'H', inter: 'I', wet: 'W' };
/** Three letters for every driver, no two the same: the first three of the last name, or others from it where somebody already has those. */
export function codesOf(names) {
  const used = new Set(); return names.map((n, i) => {
    const words = `${n}`.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}]/gu, '')).filter(Boolean), L = [...(words.at(-1)?.length >= 3 || words.length < 2 ? words.at(-1) ?? '' : words.join(''))], tries = [L.slice(0, 3).join('')];
    for (let a = 1; a < L.length; a++) for (let b = a + 1; b < L.length; b++) tries.push(L[0] + L[a] + L[b]); if (words.length > 1) tries.push([...words[0]][0] + L.slice(0, 2).join('')); let c = tries.find((t) => t && !used.has(t)); for (let k = i + 1; !c; k++) if (!used.has(`${L[0] ?? 'P'}${k}`)) c = `${L[0] ?? 'P'}${k}`; used.add(c); return c;
  });
}
export const gapWord = (b, i, sum, mode, len) => (i === 0 ? (mode ? 'Leader' : 'Interval') : b.gap === undefined ? '' : mode ? (sum.lap >= 1 ? `+${sum.lap} lap${sum.lap > 1 ? 's' : ''}` : `+${sum.t.toFixed(1)}`) : b.gap > len ? '1 lap' : `+${b.gap.toFixed(1)}`);

/** What television would tell next: compares the race with how it was a moment ago. Gives a list of captions { k, id, a, b, p }; p: 1 is more important. */
export function newsOf(s, was) {
  const out = [], B = s.birds; if (!was.on) { Object.assign(was, { on: true, fast: s.fast?.t, pen: B.map((b) => b.pen), job: B.map(() => null), out: B.map((b) => !!b.dnf), warn: B.map((b) => b.warns), fin: !!B[s.order[0]]?.fin }); return out; }
  if (s.fast && s.fast.t !== was.fast) { if (B[s.fast.id].lap > 1) out.push({ k: 'fast', id: s.fast.id, a: 'Fastest lap', b: timeOf(s.fast.t), p: 2 }); was.fast = s.fast.t; }
  B.forEach((b, i) => {
    if (b.pen > was.pen[i]) out.push({ k: 'control', id: i, a: `${b.pen - was.pen[i]} second time penalty`, b: b.why ?? '', p: 1 }); was.pen[i] = b.pen;
    if (b.warns === 3 && was.warn[i] < 3) out.push({ k: 'warn', id: i, a: 'Black and white flag', b: 'Track limits', p: 1 }); was.warn[i] = b.warns;
    if (b.job) was.job[i] = { up: b.job.up ?? 0, all: b.job.all, mash: b.job.mash }; else if (was.job[i]) { const J = was.job[i]; if (b.human >= 0 || b.place <= 5) out.push({ k: 'pit', id: i, a: 'Pit stop', b: `${(J.mash ? J.up : J.all).toFixed(1)} seconds`, p: b.human >= 0 ? 1 : 3 }); was.job[i] = null; }
    if (b.dnf && !b.fin && !was.out[i]) { was.out[i] = true; out.push({ k: 'out', id: i, a: 'Out of the race', b: '', p: 1 }); }
  });
  return out;
}

/** H: the HUD. One call for each pane and frame; n: which pane. */
export function tvOf(H, s, dt, time) {
  let V = H.tv; if (!V || V.sim !== s) V = H.tv = { sim: s, codes: codesOf(s.birds.map((b) => b.name)), was: {}, list: [], now: null, panes: [], last: time }; if (V.at !== time) { V.at = time; if (s.flag !== 'film' && s.flag !== 'plan') { V.list.push(...newsOf(s, V.was)); if (V.list.length > 4) V.list = V.list.sort((a, b) => a.p - b.p).slice(0, 4); }
    if (V.now && (V.now.t += dt) > (V.list.length ? 3.2 : 4.6)) V.now = null; if (!V.now && V.list.length) { V.list.sort((a, b) => a.p - b.p); V.now = { ...V.list.shift(), t: 0 }; } } return V;
}
export function tvPane(H, V, s, dt, n) {
  const g = H.g, P = (V.panes[n] ??= { y: {}, was: {}, move: {}, duel: 0 }), font = (z) => { g.font = `700 ${z}px ${TV}`; };
  /** Words that never get squeezed: too long, and they get smaller. */
  const put = (t, x, y, z, col = WHITE, al = 'left', most = 0) => { t = `${t}`; z = max(8, z); font(z); if (most) { const w = g.measureText(t).width; if (w > most) { z = max(6, (z * most) / w); font(z); } } g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); }, wide = (t, z) => { font(max(8, z)); return g.measureText(`${t}`).width; };
  const box = (x, y, w, h, col = DARK, a = 0.9) => { g.globalAlpha *= a; g.fillStyle = col; g.fillRect(x, y, w, h); g.globalAlpha /= a; }, slab = (x, y, w, h, col, a = 1) => { const c = min(8, h * 0.25); g.globalAlpha *= a; g.fillStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.lineTo(x + w, y + h - c); g.lineTo(x + w - c, y + h); g.lineTo(x, y + h); g.closePath(); g.fill(); g.globalAlpha /= a; };
  const lit = (c) => { const q = parseInt(`${c}`.slice(1, 7), 16); return ((q >> 16) * 0.3 + ((q >> 8) & 255) * 0.59 + (q & 255) * 0.11) / 255; }, team = (b) => (lit(b.car.a) < 0.2 && lit(b.car.b) > lit(b.car.a) ? b.car.b : b.car.a), tire = (b, x, y, r) => { g.strokeStyle = TIRE_COLORS[b.tire]; g.lineWidth = r * 0.34; g.beginPath(); g.arc(x, y, r, 0.35, Math.PI - 0.35); g.stroke(); g.beginPath(); g.arc(x, y, r, Math.PI + 0.35, Math.PI * 2 - 0.35); g.stroke(); put(LETTER[b.tire] ?? '', x, y + r * 0.45, r * 1.25, WHITE, 'center'); };
  /** Slides in from the left and out again. */
  const wipe = (x, y, w, h, t, end, draw) => { const v = min(ease(t / 0.45), end === undefined ? 1 : ease((end - t) / 0.35)); if (v <= 0.01) return; g.save(); g.beginPath(); g.rect(x, y, w * v, h); g.clip(); draw(); g.restore(); };

  function tower(b, x, y, B, k) {
    const R = 19 * k, w2 = 176 * k, lead = s.birds[s.order[0]], C = s.caution ? ['Safety car', YELLOW, DARK] : s.vsc > 0 ? ['Virtual safety car', YELLOW, DARK] : s.checkered ? ['Finish', WHITE, DARK] : s.white ? ['Final lap', WHITE, DARK] : null, quali = s.flag === 'quali', mode = floor(s.clock / 20) % 2;
    const mapH = B >= 280 * k ? 136 * k : 14 * k, avail = B - 46 * k - (C ? 20 * k : 0) - mapH, most = max(3, min(22, floor(avail / R))), at = s.order.indexOf(b.id), rows = s.order.length <= most ? s.order.map((_, i) => i) : at < most - 1 ? Array.from({ length: most }, (_, i) => i) : [0, 1, ...Array.from({ length: most - 2 }, (_, i) => clamp(at - floor((most - 2) / 2), 2, s.order.length - most + 2) + i)];
    box(x, y, w2, 30 * k, DARK, 0.94); if (quali) put('Qualifying', x + 9 * k, y + 21 * k, 17 * k, WHITE, 'left', w2 - 18 * k); else { put('Lap', x + 9 * k, y + 21 * k, 13 * k, DIM); const n = `${clamp(s.lead + 1, 1, s.laps)}`; const lx = x + 34 * k; put(n, lx, y + 22 * k, 20 * k); put(`/${s.laps}`, lx + wide(n, 20 * k) + 2 * k, y + 22 * k, 14 * k, DIM); } y += 30 * k;
    if (C) { if (C[0] === 'Finish') { const q = 5 * k; for (let i = 0; i * q < w2; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#fff' : '#111'; g.fillRect(x + i * q, y + j * q, min(q, w2 - i * q), q); } } else { box(x, y, w2, 20 * k, C[1], 1); put(C[0], x + w2 / 2, y + 15 * k, 14 * k, C[2], 'center', w2 - 10 * k); } y += 20 * k; }
    box(x, y, w2, rows.length * R + 2 * k, DARK, 0.78); g.save(); g.beginPath(); g.rect(x, y, w2 + 54 * k, rows.length * R + 2 * k); g.clip(); const sums = []; { let t = 0; s.order.forEach((id, i) => { const o = s.birds[id]; t += i ? o.gap ?? 0 : 0; sums.push({ t, lap: max(0, floor((lead.run - o.run) / s.track.len)) }); }); }
    const split = rows.findIndex((r, j) => j && rows[j - 1] !== r - 1), nextSec = {};
    rows.forEach((i, j) => {
      const o = s.birds[s.order[i]], sec = split > 0 && j >= split ? 1 : 0, to = j * R, from = P.y[o.id], sameSec = P.sec?.[o.id] === sec; nextSec[o.id] = sec;
      const yy0 = (P.y[o.id] = from === undefined || !sameSec || abs(from - to) > R * 6 ? to : from + (to - from) * min(1, dt * 8)), yy = y + k + yy0, out = o.dnf && !o.fin, me = o.id === b.id;
      if (P.was[o.id] !== undefined && P.was[o.id] !== i && s.flag === 'green' && s.since > 6) P.move[o.id] = { up: i < P.was[o.id], t: 2.2 }; P.was[o.id] = i; const M = P.move[o.id]; if (M && (M.t -= dt) <= 0) delete P.move[o.id];
      if (me) box(x, yy, w2, R, WHITE, 0.92); else if (M) box(x, yy, w2, R, M.up ? GREEN : RED, 0.34 * min(1, M.t)); const ink = me ? DARK : out ? DIM : WHITE;
      put(out ? '' : i + 1, x + 23.5 * k, yy + 14.5 * k, 13.5 * k, ink, 'right', 15 * k); if (M) { g.fillStyle = M.up ? '#0d9a3a' : RED; const mx = x + 4.2 * k, my = yy + R / 2, q = 2.8 * k * (M.up ? 1 : -1); g.beginPath(); g.moveTo(mx - 2.8 * k, my + q); g.lineTo(mx + 2.8 * k, my + q); g.lineTo(mx, my - q); g.fill(); }
      g.fillStyle = team(o); g.fillRect(x + 27 * k, yy + 3 * k, 4 * k, R - 6 * k); put(V.codes[o.id], x + 36 * k, yy + 14.5 * k, 15 * k, ink, 'left', 38 * k);
      const q1 = quali ? lead.lapQ : 0, word = out ? 'Out' : o.fin ? (i ? (sums[i].lap ? gapWord(o, i, sums[i], 1, 999) : `+${max(0, (o.time2 ?? 0) + o.pen - (lead.time2 ?? 0) - lead.pen).toFixed(1)}`) : 'Winner') : o.pit || o.job ? 'In pit' : quali ? (o.lapQ ? (i ? `+${(o.lapQ - q1).toFixed(3)}` : timeOf(o.lapQ)) : 'No time') : s.flag === 'grid' ? '' : s.caution ? '' : gapWord(o, i, sums[i], mode, s.track.len / 60); put(word, x + w2 - 24 * k, yy + 14 * k, 13 * k, o.pit || o.job ? (me ? '#0b6fae' : '#7fdcff') : out ? DIM : me ? DARK : i ? WHITE : DIM, 'right', 68 * k);
      if (!out) { if (me) { g.fillStyle = DARK; g.beginPath(); g.arc(x + w2 - 11 * k, yy + R / 2, 8.4 * k, 0, 7); g.fill(); } tire(o, x + w2 - 11 * k, yy + R / 2, 6.2 * k); } let bx = x + w2 + 2 * k; if (s.fast?.id === o.id && !quali && !out) { box(bx, yy + k, 17 * k, R - 2 * k, PURPLE, 1); g.strokeStyle = WHITE; g.lineWidth = 1.5 * k; const cx = bx + 8.5 * k, cy = yy + R / 2 + k; g.beginPath(); g.arc(cx, cy, 4.6 * k, 0, 7); g.moveTo(cx, cy); g.lineTo(cx, cy - 3 * k); g.moveTo(cx - 1.5 * k, cy - 6.6 * k); g.lineTo(cx + 1.5 * k, cy - 6.6 * k); g.stroke(); bx += 19 * k; } if (o.pen > 0 && !out) { box(bx, yy + k, 26 * k, R - 2 * k, RED, 1); put(`+${o.pen}s`, bx + 13 * k, yy + 14 * k, 12.5 * k, WHITE, 'center', 24 * k); }
    });
    if (split > 0) box(x, y + k + split * R - k * 0.6, w2, 1.2 * k, WHITE, 0.7);
    P.sec = nextSec; g.restore();
  }

  function times(b, x1, y, k) {
    const w2 = 168 * k, x = x1 - w2, quali = s.flag === 'quali', now = b.secs ?? [], lap = V.lapAt?.[b.id]; void lap; box(x, y, w2, 82 * k, DARK, 0.88); g.fillStyle = team(b); g.fillRect(x, y, 5 * k, 82 * k); put(`P${b.place}`, x + 14 * k, y + 27 * k, 26 * k); put(V.codes[b.id], x1 - 10 * k, y + 25 * k, 18 * k, WHITE, 'right');
    put('Last', x + 14 * k, y + 45 * k, 12.5 * k, DIM); put(timeOf(b.last), x1 - 10 * k, y + 45 * k, 14 * k, b.last && b.last === b.best ? (s.fast?.id === b.id ? '#dc8cff' : GREEN) : WHITE, 'right'); put('Best', x + 14 * k, y + 61 * k, 12.5 * k, DIM); put(timeOf(b.best), x1 - 10 * k, y + 61 * k, 14 * k, s.fast?.id === b.id ? '#dc8cff' : WHITE, 'right');
    const sw = (w2 - 24 * k) / 3; for (let i = 0; i < 3; i++) { g.fillStyle = now[i] === undefined ? '#45455a' : [YELLOW, GREEN, PURPLE][now[i]]; g.fillRect(x + 14 * k + i * sw, y + 69 * k, sw - 3 * k, 6 * k); }
    let yy = y + 82 * k; const line = (t, col, ink = WHITE) => { box(x, yy + 2 * k, w2, 20 * k, col, 0.92); put(t, x + w2 / 2, yy + 16.5 * k, 13 * k, ink, 'center', w2 - 12 * k); yy += 22 * k; }; if (b.pen > 0 || b.owed) line(`${b.owed || b.pen} second penalty${b.owed ? ' to serve' : ''}`, RED); if (b.warns) line(`Track limits: ${b.warns} of 4`, b.warns > 2 ? WHITE : DARK, b.warns > 2 ? DARK : YELLOW); if (s.twoKinds && (b.kinds?.length ?? 1) < 2) line('One more kind of tire to use', DARK); void quali; return yy + 4 * k;
  }

  /** Race control, fastest laps, pit stops, and the duel you are in. They come one at a time under the lap times. */
  function captions(b, x1, y, k) {
    const w2 = 214 * k, h = 50 * k, x = x1 - w2, C = V.now, ahead = b.place > 1 && !b.fin && !b.pit && s.flag === 'green' && !s.checkered && b.gap > 0 && b.gap < 1 && s.since > 15 ? s.birds[s.order[b.place - 2]] : null; P.duel = ahead ? min(9, P.duel + dt) : max(0, P.duel - dt * 3);
    if (C) { const o = s.birds[C.id], col = { fast: PURPLE, control: '#1f4fb8', warn: WHITE, pit: DARK, out: DARK }[C.k], ink = C.k === 'warn' ? DARK : WHITE; wipe(x, y, w2, h, C.t, V.list.length ? 3.2 : 4.6, () => { slab(x, y, w2, h, col, 0.96); g.fillStyle = team(o); g.fillRect(x, y, 5 * k, h); const cw = wide(V.codes[C.id], 24 * k); put(V.codes[C.id], x + 14 * k, y + 33 * k, 24 * k, ink); const tx = x + 14 * k + cw + 10 * k, room = x1 - tx - 8 * k; if (C.b) { put(C.a, tx, y + 20 * k, 13 * k, ink, 'left', room); put(C.b, tx, y + 40 * k, 18 * k, ink, 'left', room); } else put(C.a, tx, y + 31 * k, 16 * k, ink, 'left', room); }); return; }
    if (P.duel > 2 && ahead) wipe(x, y, w2, h, P.duel - 2, undefined, () => { slab(x, y, w2, h, DARK, 0.92); put(`Battle for P${ahead.place}`, x + w2 / 2, y + 16 * k, 13 * k, DIM, 'center'); g.fillStyle = team(ahead); g.fillRect(x, y, 5 * k, h); g.fillStyle = team(b); g.fillRect(x1 - 5 * k, y, 5 * k, h * 0.75); put(V.codes[ahead.id], x + 14 * k, y + 40 * k, 20 * k); put(b.gap.toFixed(1), x + w2 / 2, y + 40 * k, 20 * k, b.over ? GREEN : YELLOW, 'center'); put(V.codes[b.id], x1 - 14 * k, y + 40 * k, 20 * k, WHITE, 'right'); });
  }

  function flags(b, x, y, k) {
    const near = warning(s, b), C = s.caution, F = C ? ['Safety car', C.why, YELLOW, DARK] : s.vsc > 0 ? ['Virtual safety car', 'Slow down, no passing', YELLOW, DARK] : b.orange ? ['Black and orange flag', 'Pit for repairs', '#ff8a1f', DARK] : near ? [...near, YELLOW, DARK] : b.blue ? ['Blue flag', 'Let the faster car by', '#2f6fe8', WHITE] : s.checkered ? ['Checkered flag', b.fin ? '' : 'Finish this lap', WHITE, DARK] : s.white ? ['Final lap', '', WHITE, DARK] : s.flag === 'green' && s.since < 4 ? ['Lights out, go!', '', GREEN, DARK] : null; if (!F) { P.flag = null; return; } if (P.flag?.a !== F[0]) P.flag = { a: F[0], t: 0 }; P.flag.t += dt;
    const w2 = max(wide(F[0], 20 * k), F[1] ? wide(F[1], 14 * k) : 0) + 44 * k, W2 = min(w2, 420 * k), h = (F[1] ? 50 : 32) * k; wipe(x - W2 / 2, y, W2, h, P.flag.t, undefined, () => { slab(x - W2 / 2, y, W2, h, F[2], 0.96); put(F[0], x, y + 23 * k, 20 * k, F[3], 'center', W2 - 20 * k); if (F[1]) put(F[1], x, y + 42 * k, 14 * k, F[3], 'center', W2 - 20 * k); });
  }
  function lights(x, y, k) { if (s.flag !== 'grid') return; for (let i = 0; i < 5; i++) { const cx = x + (i - 2) * 50 * k; box(cx - 21 * k, y, 42 * k, 80 * k, '#08080c', 0.94); for (const q of [0, 1]) { const on = i < s.lights; g.fillStyle = on ? '#ff1420' : '#2c1216'; g.beginPath(); g.arc(cx, y + (22 + q * 36) * k, 14 * k, 0, 7); g.fill(); } } }

  /** The clock of a pit stop, four tires that light up, and for whoever does it by hand the button to hit. */
  function stop(b, x, y, k, key) {
    const J = b.job, w2 = 280 * k, h = (J.mash ? 104 : 58) * k, x0 = x - w2 / 2, got = J.mash ? J.done : clamp(1 - J.t / max(0.1, J.all - (J.wait ?? 0)), 0, 1); slab(x0, y, w2, h, DARK, 0.94); g.fillStyle = team(b); g.fillRect(x0, y, 5 * k, h); put(J.hold > 0 ? 'Penalty first' : 'Pit stop', x0 + 16 * k, y + 20 * k, 13 * k, J.hold > 0 ? RED : DIM); put((J.hold > 0 ? J.hold : J.up ?? 0).toFixed(1), x0 + 16 * k, y + 48 * k, 30 * k);
    for (let i = 0; i < 4; i++) { const cx = x0 + (124 + i * 38) * k, cy = y + 31 * k, on = J.hold > 0 ? 0 : clamp(got * 4 - i, 0, 1); g.lineWidth = 5 * k; g.strokeStyle = '#45455a'; g.beginPath(); g.arc(cx, cy, 13 * k, 0, 7); g.stroke(); if (on > 0) { g.strokeStyle = on === 1 ? GREEN : TIRE_COLORS[b.plan.tire]; g.beginPath(); g.arc(cx, cy, 13 * k, -Math.PI / 2, -Math.PI / 2 + on * Math.PI * 2); g.stroke(); } }
    if (J.mash) { const beat = 1 + 0.12 * max(0, Math.sin(V.at * 26)); put(J.hold > 0 ? `Get ready to tap ${key}` : J.done >= 1 ? 'Go!' : `Tap ${key}  as fast as you can!`, x, y + 88 * k, (J.hold > 0 || J.done >= 1 ? 19 : 19 * beat) * k, J.done >= 1 ? GREEN : YELLOW, 'center', w2 - 20 * k); }
  }

  function winner(b, X, Y, W, B, k) { const L = s.birds[s.order[0]], w2 = min(W - 28 * k, 520 * k), h2 = 102 * k, x = X + W / 2 - w2 / 2, y = clamp(Y + B - max(20 * k, B * 0.085) - h2, Y + 12 * k, max(Y + 12 * k, Y + B - h2 - 10 * k)), leftW = max(60 * k, w2 * 0.56), rightW = max(40 * k, w2 - leftW - 50 * k); P.end = (P.end ?? 0) + dt; wipe(x, y, w2, h2, P.end, undefined, () => { slab(x, y, w2, 66 * k, DARK, 0.95); g.fillStyle = team(L); g.fillRect(x, y, 7 * k, 66 * k); put(L.fin ? 'Winner' : 'In front at the end', x + 20 * k, y + 21 * k, 14 * k, YELLOW, 'left', w2 - 36 * k); put(L.name, x + 20 * k, y + 52 * k, 30 * k, WHITE, 'left', leftW); put(TEAMS[L.car.team]?.[0] ?? L.car.by, x + w2 - 16 * k, y + 50 * k, 17 * k, DIM, 'right', rightW); slab(x, y + 68 * k, w2, 34 * k, WHITE, 0.95); put(b.dnf && !b.fin ? `${b.name}: out of the race` : `${b.name}: P${b.place}, started P${b.from}`, x + 20 * k, y + 91 * k, 18 * k, DARK, 'left', w2 - 40 * k); }); }

  /** The opening: the track, the race, and the starting grid two by two with what qualifying and penalties made of it. */
  function titles(X, Y, W, B, k, t, skip) {
    const v = s.track.V, m = 30 * k, bars = B * 0.07; g.fillStyle = '#000'; g.fillRect(X, Y, W, bars); g.fillRect(X, Y + B - bars, W, bars); const x = X + m, base = Y + B - bars - 24 * k, w2 = min(W - m * 2, 480 * k);
    if (t > 0.6 && t < 5.2) wipe(x, base - 92 * k, w2, 92 * k, t - 0.6, 4.6, () => { slab(x, base - 92 * k, w2, 60 * k, DARK, 0.94); g.fillStyle = RED; g.fillRect(x, base - 92 * k, 7 * k, 60 * k); put(v.name, x + 20 * k, base - 50 * k, 40 * k, WHITE, 'left', w2 - 40 * k); slab(x, base - 30 * k, w2, 30 * k, WHITE, 0.95); put(v.real, x + 20 * k, base - 9 * k, 18 * k, DARK, 'left', w2 - 40 * k); });
    if (t > 5.6 && t < 9.6) wipe(x, base - 92 * k, w2, 92 * k, t - 5.6, 4, () => { slab(x, base - 92 * k, w2, 92 * k, DARK, 0.94); g.fillStyle = RED; g.fillRect(x, base - 92 * k, 7 * k, 92 * k); [['Laps', s.laps], ['One lap', `${(s.track.len / 1000).toFixed(3)} km`], ['Weather', s.wet > 0.6 ? 'Rain' : s.wet > 0.1 ? 'Damp' : 'Dry']].forEach(([a, c], i) => { const cx = x + 22 * k + (i * (w2 - 30 * k)) / 3; put(a, cx, base - 62 * k, 15 * k, DIM); put(c, cx, base - 24 * k, 30 * k, WHITE, 'left', (w2 - 60 * k) / 3); }); });
    if (t > 10 && t < 14.8) { if (s.quali) wipe(x, base - 60 * k, w2, 60 * k, t - 10, 4.8, () => { slab(x, base - 60 * k, w2, 60 * k, DARK, 0.94); g.fillStyle = PURPLE; g.fillRect(x, base - 60 * k, 7 * k, 60 * k); put('Qualifying', x + 20 * k, base - 32 * k, 24 * k); put('One flying lap', x + 20 * k, base - 11 * k, 16 * k, DIM); }); else {
      const R = 25 * k, cols = 2, room = max(3, min(11, floor((B - bars * 2 - 80 * k) / R))), mine = s.birds.filter((q) => q.human >= 0), show = s.order.slice(0, room * 2), extra = mine.filter((q) => !show.includes(q.id)).map((q) => q.id); if (extra.length) show.splice(show.length - extra.length, extra.length, ...extra); const n = Math.ceil(show.length / 2), y0 = base - n * R - 34 * k, cw = w2 / cols; wipe(x, y0, w2, n * R + 34 * k, t - 10, 4.8, () => { slab(x, y0, w2, 32 * k, RED, 0.96); put('Starting grid', x + 14 * k, y0 + 22 * k, 19 * k);
        show.forEach((id, i) => { const o = s.birds[id], cx = x + (i % 2) * cw, cy = y0 + 34 * k + floor(i / 2) * R, me = o.human >= 0; box(cx, cy, cw - 3 * k, R - 2 * k, me ? WHITE : DARK, 0.92); const ink = me ? DARK : WHITE; put(s.order.indexOf(id) + 1, cx + 26 * k, cy + 17 * k, 17 * k, ink, 'right'); g.fillStyle = team(o); g.fillRect(cx + 32 * k, cy + 3 * k, 4 * k, R - 8 * k); const pen = o.dropped ? 66 * k : 0; put(o.name, cx + 43 * k, cy + 17 * k, 15.5 * k, ink, 'left', cw - 54 * k - pen); if (pen) put(o.dropped > 15 ? 'To the back' : `${o.dropped} back`, cx + cw - 10 * k, cy + 17 * k, 13 * k, RED, 'right', pen - 6 * k); }); }); } }
    if (t > 1.6 && !n) put(skip, X + W - m, Y + bars * 0.68, 13 * k, DIM, 'right');
  }
  return { put, box, tower, times, captions, flags, lights, stop, winner, titles };
}
