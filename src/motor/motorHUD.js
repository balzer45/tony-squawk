// The dashboard of the car games, one for every pane: rev lights, gear, speed, tires, fuel, battery, the running order, flags, the crew's list, the start lights and the titles of the opening film.
import { Vector3 } from 'three';
import { CARS } from './cars.js';
import { rowsOf, timeOf } from './race.js';
import { TIRE_COLORS } from './motorSet.js';
import { ICON } from './signs.js';
import { brakeSign } from './brakeSign.js';
import { starOf } from './cheer.js';
import { warning } from './steward.js';
import { drawCar, hurtColor, hurtWord, partsOf } from './carPanel.js';
import { DARK, TV, tvOf, tvPane } from './tv.js';
import { JOBS, LOADS, YELLOWS, flaw, lifeOf, linesOf } from './strategy.js';

const FONT = '"Arial Rounded MT Bold",system-ui', CREAM = '#fff3d1', INK = '#14101c', PLUM = '#3a3048', GOLD = '#ffd21f', GOOD = '#4fe07f', BAD = '#ff5c5c', v3 = new Vector3(), { min, max, floor, round, abs, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), nice = (n) => { const w = n.split(' '); return w.length > 1 && !/^Player/.test(n) ? w.at(-1) : n; };
const TIRE_WORD = { soft: 'Soft', medium: 'Medium', hard: 'Hard', inter: 'Intermediate', wet: 'Full wet', wets: 'Wet weather', slick: 'Slicks' }, LETTER = { soft: 'S', medium: 'M', hard: 'H', inter: 'I', wet: 'W', wets: 'W', slick: '' };
const heat = (t, grand) => (t < (grand ? 70 : 60) ? '#5fa8ff' : t < (grand ? 85 : 78) ? '#8fe0ff' : t < (grand ? 112 : 112) ? GOOD : t < (grand ? 124 : 128) ? GOLD : BAD);

export function motorHUD(H, ses, ps, dt) {
  const s = ses.sim, V = s.track.kind === 'grand' ? tvOf(H, s, dt, ses.time) : null, FACE = V ? `700 {}px ${TV}` : `{}px ${FONT}`, g = H.g, { w, h } = H, grand = s.track.kind === 'grand', spec = CARS[s.track.kind];
  const put = (t, x, y, z, col = CREAM, al = 'left', most) => { z = max(9, z); g.font = FACE.replace('{}', z); if (most) { const w1 = g.measureText(`${t}`).width; if (w1 > most) g.font = FACE.replace('{}', max(6, (z * most) / w1)); } g.textAlign = al; g.fillStyle = V && col === CREAM ? '#fff' : col; g.fillText(t, x, y); }, box = (x, y, W, B, r, col = INK, a = 0.82) => { g.globalAlpha = a; g.fillStyle = V && col === INK ? DARK : col; g.beginPath(); g.roundRect(x, y, W, B, V ? min(r, 3) : r); g.fill(); g.globalAlpha = 1; };
  const bar = (x, y, W, B, v, col) => { g.fillStyle = PLUM; g.fillRect(x, y, W, B); g.fillStyle = col; g.fillRect(x, y, W * clamp(v, 0, 1), B); };
  ps.forEach((p, n) => {
    const X = p.x * w, Y = (1 - p.y - p.h) * h, W = p.w * w, B = p.h * h, k = clamp(min(W / 1000, B / 600), 0.5, 1.5) * (H.size ?? 1), m = 14 * k, seat = p.seat, b = s.birds[seat.id]; g.save(); g.beginPath(); g.rect(X, Y, W, B); g.clip(); g.textBaseline = 'alphabetic'; const G = V ? tvPane(H, V, s, dt, n) : null;
    if (V && s.flag === 'film') { G.titles(X, Y, W, B, k, 15 - s.film, ICON(ses, ses.humans[0]).skip); g.restore(); return; }
    if (s.flag === 'cheer') { cheerCard(n, X, Y, W, B, k); g.restore(); return; }
    if (V && (s.phase === 'done' || s.flag === 'over')) { G.winner(b, X, Y, W, B, k); g.restore(); return; }
    if (s.flag === 'film') { titles(n, X, Y, W, B, k); g.restore(); return; }
    if (s.flag === 'plan') { if (b.book) planCard(ses, b, X, Y, W, B, k); g.restore(); return; }
    if (s.phase === 'done' || s.flag === 'over') { const L = s.birds[s.order[0]], w2 = min(W - 28 * k, 480 * k), h2 = 96 * k, x0 = X + W / 2 - w2 / 2, y0 = clamp(Y + B - max(20 * k, B * 0.085) - h2, Y + 12 * k, max(Y + 12 * k, Y + B - h2 - 10 * k)); box(x0, y0, w2, h2, 14 * k, INK, 0.92); g.fillStyle = L.car?.a ?? GOLD; g.fillRect(x0, y0 + 10 * k, 6 * k, h2 - 20 * k); put(L.fin ? 'Victory Lane' : 'Race Finish', x0 + 20 * k, y0 + 22 * k, 13.5 * k, GOLD, 'left', w2 * 0.5); put(L.car?.by ?? '', x0 + w2 - 18 * k, y0 + 22 * k, 13 * k, '#cfc6da', 'right', w2 * 0.42); put(`${nice(L.name)} wins`, x0 + 20 * k, y0 + 54 * k, 30 * k, CREAM, 'left', w2 - 38 * k); put(b.dnf && !b.fin ? `${b.name}: out of the race` : `${b.name}: ${nth(b.place)}, started ${nth(b.from)} on the grid`, x0 + 20 * k, y0 + 80 * k, 17 * k, b.place <= 3 && !b.dnf ? GOLD : '#cfc6da', 'left', w2 - 38 * k); g.restore(); return; }
    brakeSign(g, H.brake?.[b.human], X + W / 2, Y + B * 0.13, k, FONT); if (b.camera !== 2 && b.camera !== 5) names(p, b, X, Y, W, B, k); if ((s.flag === 'green' || s.flag === 'yellow' || s.flag === 'grid') && !b.fin && !b.dnf && !b.job) arrows(b, X, Y, W, B, k, n); G ? G.tower(b, X + m, Y + m, B, k) : tower(b, X + m, Y + m, B, k); if (B >= 280 * k) map(b, X + m, Y + B - m - 118 * k, 118 * k); const inside = b.camera === 2 && B >= 420; dash(b, X + W - m, Y + B - m, k, W, inside); if (inside && (b.pit || b.pitReq)) { box(X + W / 2 - 60 * k, Y + B * 0.2, 120 * k, 28 * k, 8 * k, b.pit ? '#2f7fe0' : '#8a6a00', 1); put(b.pit ? 'Pit road' : 'Pit this lap', X + W / 2, Y + B * 0.2 + 20 * k, 17 * k, '#fff', 'center'); } if (G) { const yy = G.times(b, X + W - m, Y + m, k); if (!(b.shown > 0) && B > 330 * k) G.captions(b, X + W - m, yy, k); G.flags(b, X + W / 2, Y + m, k); G.lights(X + W / 2, Y + B * 0.18, k); } else { times(b, X + W - m, Y + m, k); flags(b, X + W / 2, Y + m, k); } if (b.gear < 1 && !b.auto && (s.flag === 'grid' || s.flag === 'green') && !b.fin && !b.dnf) { const I = ICON(ses, b), go = s.flag === 'green', w2 = 250 * k, yy = Y + B * (go ? 0.26 : 0.34); box(X + W / 2 - w2 / 2, yy, w2, 32 * k, 9 * k, go ? '#1f8f4a' : INK, 0.92); put(go ? `Shift up (${I.up}) to go!` : `Neutral · ${I.up} for 1st`, X + W / 2, yy + 22 * k, 16 * k, go ? '#fff' : GOLD, 'center', w2 - 16 * k); } if (b.shown > 0 && !b.fin) crew(ses, b, X + W - m, max(Y + 104 * k, min(Y + B * 0.34, Y + B - m - (186 + rowsOf(s.track.kind).length * 25 + 54) * k)), k); if (s.caution?.step === 'choose' && !b.dnf) choose(ses, b, X + W / 2, Y + B * 0.45, k); if (b.job) G ? G.stop(b, X + W / 2, Y + B * 0.68, k, ICON(ses, b).yes) : working(b, X + W / 2, Y + B * 0.62, k);
    const M = H.msg[b.human]; if (M) { H.text(M.text, X + W / 2, Y + B * 0.33 - (1 - M.time / M.max) * 10 * k, 27 * k, { align: 'center', color: M.color }); M.time -= dt; if (M.time <= 0) H.msg[b.human] = null; }
    if (b.fin) put(`Finished ${nth(b.place)}. The others are on their way`, X + W / 2, Y + B * 0.8, 22 * k, GOOD, 'center', W * 0.6); else if (b.dnf) put('You are out. Watching the leader', X + W / 2, Y + B * 0.8, 22 * k, BAD, 'center', W * 0.6); g.restore();
  });

  // ---- the running order, as on television: the leaders, and whoever is round you
  function tower(b, x, y, B, k) {
    const R = 20 * k, stageOn = !grand && s.stages.length && s.stage < s.stages.length && s.flag !== 'quali', mapH = B >= 280 * k ? 136 * k : 14 * k, avail = B - 53 * k - (stageOn ? 24 * k : 0) - mapH, most = max(3, min(15, floor(avail / R))), at = s.order.indexOf(b.id), rows = s.order.length <= most ? s.order.map((_, i) => i) : at < most - 1 ? Array.from({ length: most }, (_, i) => i) : [0, 1, ...Array.from({ length: most - 2 }, (_, i) => clamp(at - floor((most - 2) / 2), 2, s.order.length - most + 2) + i)], w2 = 176 * k;
    box(x, y, w2, 30 * k, 8 * k, s.caution ? '#d8a800' : INK, 0.9); put(s.flag === 'quali' ? 'Qualifying' : `Lap ${clamp(s.lead + 1, 1, s.laps)} of ${s.laps}`, x + 9 * k, y + 21 * k, 17 * k, s.caution ? INK : CREAM, 'left', w2 - 18 * k); y += 33 * k; box(x, y, w2, rows.length * R + 6 * k, 8 * k);
    rows.forEach((i, j) => { const o = s.birds[s.order[i]], yy = y + 3 * k + j * R, me = o.id === b.id; if (me) { g.fillStyle = '#ffffff30'; g.fillRect(x, yy, w2, R); } if (j && rows[j - 1] !== i - 1) { g.fillStyle = '#ffffff50'; g.fillRect(x, yy - k / 2, w2, k); } put(i + 1, x + 23 * k, yy + 15 * k, 13 * k, CREAM, 'right', 19 * k); g.fillStyle = o.car.a; g.fillRect(x + 27 * k, yy + 4 * k, 4 * k, R - 8 * k); put(nice(o.name), x + 36 * k, yy + 15 * k, 13 * k, o.human >= 0 ? GOLD : CREAM, 'left', 74 * k);
      put(o.dnf && !o.fin ? 'Out' : o.fin ? 'Done' : o.pit || o.job ? 'Pit' : s.flag === 'quali' ? (o.lapQ ? o.lapQ.toFixed(2) : '') : i === 0 ? '' : s.caution || s.flag === 'grid' ? '' : `+${(o.gap ?? 0).toFixed(1)}`, x + w2 - (grand ? 22 : 8) * k, yy + 15 * k, 12 * k, o.pit || o.job ? '#7fdcff' : o.dnf ? BAD : '#cfc6da', 'right', (grand ? 40 : 54) * k); if (grand) { g.strokeStyle = TIRE_COLORS[o.tire]; g.lineWidth = 2 * k; g.beginPath(); g.arc(x + w2 - 11 * k, yy + R / 2, 5 * k, 0, 7); g.stroke(); } });
    if (stageOn) put(`Stage ${s.stage + 1} ends on lap ${s.stages[s.stage]}`, x + 2 * k, y + rows.length * R + 22 * k, 12 * k, CREAM, 'left', w2 - 4 * k);
  }

  // ---- the car
  /** inside: seen from the seat, where the car has its own dials. Then only what they do not tell stands here. */
  function dash(b, x1, y1, k, W, inside) {
    k = min(k, (W * 0.355) / 360);   // it ends well beside the middle, where the car is
    const w2 = 236 * k, h2 = 108 * k, tall = 150 * k, gap = 6 * k, x = x1 - w2, y = y1 - h2, tag = (cx, yy, wide, t, col, ink) => { box(cx - wide / 2, yy - 28 * k, wide, 24 * k, 8 * k, col, col === INK ? 0.86 : 1); put(t, cx, yy - 11 * k, 14 * k, ink, 'center', wide - 10 * k); };
    if (!inside) {
      const v = b.speed * (grand ? 3.6 : 2.23694), r = clamp((b.rpm - spec.idle) / (spec.red - spec.idle), 0, 1.02); box(x, y, w2, h2, 14 * k, INK, 0.86);
      for (let i = 0; i < 15; i++) { const on = r > 0.45 + (i / 15) * 0.53, hot = r > 0.985 && floor(ses.time * 14) % 2; g.fillStyle = on ? (hot ? '#6fb4ff' : i < 6 ? GOOD : i < 11 ? BAD : '#6fb4ff') : PLUM; g.beginPath(); g.arc(x + (15 + i * 14.7) * k, y + 13 * k, 5 * k, 0, 7); g.fill(); }
      put(b.gear < 1 || (b.speed < 0.5 && b.thr < 0.05) ? 'N' : b.gear, x + w2 / 2, y + 74 * k, 52 * k, CREAM, 'center'); put(round(v), x + 78 * k, y + 60 * k, 34 * k, CREAM, 'right'); put(grand ? 'km/h' : 'mph', x + 78 * k, y + 78 * k, 13 * k, '#cfc6da', 'right'); put(round(b.rpm), x + w2 - 14 * k, y + 52 * k, 20 * k, CREAM, 'right'); put('rpm', x + w2 - 14 * k, y + 68 * k, 12 * k, '#cfc6da', 'right');
      bar(x + 14 * k, y + 88 * k, 66 * k, 6 * k, b.brk, BAD); bar(x + w2 - 80 * k, y + 88 * k, 66 * k, 6 * k, b.thr, GOOD);
      // what is left in it: fuel, and the battery of a formula car or the water of a stock car
      const top = y1 - tall, cell = (w2 - gap) / 2, need = max(0, s.laps - max(0, b.lap)), fuel = b.left2 && b.left2 < need - 0.2 ? '#ff9a5c' : GOOD, tell = (n, t, v2, col, cx) => { box(cx, top, cell, 36 * k, 8 * k, INK, 0.86); put(n, cx + 8 * k, top + 17 * k, 12.5 * k, '#cfc6da', 'left', 46 * k); put(t, cx + cell - 8 * k, top + 17 * k, 13.5 * k, col === GOOD ? CREAM : col, 'right', 52 * k); bar(cx + 8 * k, top + 24 * k, cell - 16 * k, 5 * k, v2, col); };
      tell('Fuel', b.left2 ? `${b.left2.toFixed(1)} laps` : `${round(b.fuel * 100)}%`, b.fuel, fuel, x); if (grand) tell(b.boosting ? 'Boost' : b.over ? 'Overtake' : 'Battery', `${round(b.store * 100)}%`, b.store, b.boosting ? '#ff8aff' : b.over ? GOOD : '#ffe04a', x + cell + gap); else tell('Water', `${b.water}°`, (b.water - 60) / 70, b.water > 118 ? BAD : b.water > 108 ? '#ff9a5c' : GOOD, x + cell + gap);
      const over = b.shown > 0 && !b.fin ? top : top - gap - 70 * k; if (b.pit) tag(x + w2 / 2, over, 104 * k, 'Pit road', '#2f7fe0', '#fff'); else if (grand && (b.zone || b.wing > 0.3)) tag(x + w2 / 2, over, 124 * k, b.wing > 0.6 ? 'Wings flat' : 'Straight mode', b.wing > 0.6 ? '#1f8f4a' : INK, '#fff');
    }
    // the car from above, every part in the color of its damage. A tire is as full as it has rubber left, its color is its heat
    const Y = y1 - tall, cw = 118 * k, CX = (inside ? x1 : x - gap) - cw, ch = 138 * k, ox = CX + (cw - ch / 1.5) / 2; box(CX, Y, cw, tall, 14 * k, INK, 0.86); const left = (i) => clamp(1 - b.tires[i], 0, 1), feet = drawCar(g, ox, Y + 2 * k, ch, b, grand, { ink: V ? '#4a4a5c' : '#5a4f6c', tire: (i) => (b.flat[i] ? [BAD, 1, true] : [heat(b.heats[i], grand), left(i), false]) });
    feet.forEach(([fx, fy], i) => { const bad = b.flat[i]; put(bad ? 'Flat' : `${round(left(i) * 100)}`, i % 2 ? CX + cw - 4 * k : CX + 4 * k, fy + 12 * k, 12 * k, bad || left(i) < 0.3 ? BAD : CREAM, i % 2 ? 'right' : 'left', 24 * k); void fx; });
    g.strokeStyle = TIRE_COLORS[b.tire]; g.lineWidth = 2.5 * k; const ty = Y + (grand ? 66 : 80) * k; g.fillStyle = V ? DARK : INK; g.beginPath(); g.arc(CX + cw / 2, ty, 8 * k, 0, 7); g.fill(); g.stroke(); put(LETTER[b.tire] ?? '', CX + cw / 2, ty + 4 * k, 11 * k, CREAM, 'center');
    // and by name: over the dials, or beside the car where there are none. While the crew's list is open it makes room for that
    const rows = partsOf(b, grand), cols = inside ? 1 : 2, LW = inside ? 126 * k : w2, LH = inside ? tall : 70 * k, LX = inside ? CX - gap - LW : x, LY = inside ? Y : Y - gap - LH, open = b.shown > 0 && !b.fin;
    if (!open || inside) {
      box(LX, LY, LW, LH, 14 * k, INK, 0.86); if (inside) put('Damage', LX + 9 * k, LY + 17 * k, 12.5 * k, '#cfc6da'); const cell = LW / cols;
      rows.forEach(([, name, d], i) => { const cx = LX + (cols > 1 ? i % 2 : 0) * cell, yy = LY + (inside ? 36 + i * 20.5 : 20 + floor(i / 2) * 20.5) * k, col = hurtColor(d); g.fillStyle = col; g.fillRect(cx + 9 * k, yy - 9 * k, 5 * k, 11 * k); put(name, cx + 18 * k, yy, 13 * k, CREAM, 'left', cell - 62 * k); put(hurtWord(d), cx + cell - 7 * k, yy, 13 * k, d < 0.04 ? '#cfc6da' : col, 'right', 35 * k); });
    }
    const tx = CX + cw / 2; if (inside) return; if (b.pitReq && !b.pit) tag(tx, Y, cw, 'Pit this lap', GOLD, INK); else if (b.book && !b.pit && !b.fin && b.book.at < b.book.stops) { const q = b.book.list[b.book.at]; tag(tx, Y, cw, `Stop: lap ${q.lap}${grand ? `, ${LETTER[b.plan.tire]}` : ''}`, INK, CREAM); }
  }
  function times(b, x1, y, k) { const w2 = 150 * k; box(x1 - w2, y, w2, 74 * k, 10 * k); put(nth(b.place), x1 - w2 + 10 * k, y + 28 * k, 25 * k, b.place === 1 ? GOLD : CREAM); put(`of ${s.birds.length}`, x1 - 10 * k, y + 27 * k, 13 * k, '#cfc6da', 'right'); put('Last', x1 - w2 + 10 * k, y + 48 * k, 12 * k, '#cfc6da'); put(timeOf(b.last), x1 - 10 * k, y + 48 * k, 13 * k, b.last && b.last === b.best ? GOOD : CREAM, 'right'); put('Best', x1 - w2 + 10 * k, y + 65 * k, 12 * k, '#cfc6da'); put(timeOf(b.best), x1 - 10 * k, y + 65 * k, 13 * k, s.fast?.id === b.id ? '#e08aff' : CREAM, 'right'); let yy = y + 92 * k; if (b.pen > 0) { put(`Penalty: ${b.pen} seconds`, x1 - 4 * k, yy, 14 * k, BAD, 'right'); yy += 18 * k; } if (b.owed) { put('Penalty to serve on pit road', x1 - 4 * k, yy, 14 * k, BAD, 'right'); yy += 18 * k; } if (grand && b.warns) { put(`Track limits: ${b.warns} of 4`, x1 - 4 * k, yy, 13 * k, GOLD, 'right'); yy += 18 * k; } if (grand && s.twoKinds && (b.kinds?.length ?? 1) < 2) put('Second kind of tire still to use', x1 - 4 * k, yy, 13 * k, CREAM, 'right'); }
  function flags(b, x, y, k) {
    const C = s.caution, F = C ? [grand ? 'Safety car' : 'Caution', C.why, '#ffd21f', INK] : s.vsc > 0 ? ['Virtual safety car', 'Slow down, no passing', '#ffd21f', INK] : b.orange ? ['Black and orange flag', 'Pit for repairs', '#ff8a1f', INK] : warning(s, b) ? [...warning(s, b), '#ffd21f', INK] : b.blue ? ['Blue flag', 'Let the faster car by', '#2f6fe8', '#fff'] : s.checkered ? ['Checkered flag', b.fin ? '' : 'Finish this lap', '#ffffff', INK] : s.white ? [grand ? 'Last lap' : 'White flag', grand ? '' : 'Last lap', '#ffffff', INK] : s.flag === 'green' && s.since < 4 ? [grand ? 'Go!' : 'Green flag', '', '#2fbf5a', '#fff'] : s.flag === 'grid' && !grand ? ['Pace laps', 'Green flag at the line', '#ffd21f', INK] : null; if (!F) return; g.font = `${14 * k}px ${FONT}`; const w2 = max(170 * k, min(420 * k, g.measureText(F[1]).width + 36 * k)); box(x - w2 / 2, y, w2, (F[1] ? 48 : 32) * k, 9 * k, F[2], 0.96); put(F[0], x, y + 22 * k, 19 * k, F[3], 'center', w2 - 16 * k); if (F[1]) put(F[1], x, y + 40 * k, 14 * k, F[3], 'center', w2 - 16 * k);
  }

  // ---- the plan, before the start
  function planCard(S, b, X, Y, W, B, k0) {
    const P = b.book, all = linesOf(s.track.kind, P), fit = 11, from = all.length > fit ? clamp(P.row - 5, 0, all.length - fit) : 0, L = all.slice(from, from + fit), H2 = L.length * 27 + 150, k = min(k0 * 1.15, (B - 16) / H2, (W - 16) / 520), w2 = 520 * k, x = X + W / 2 - w2 / 2, y = Y + max(8 * k, (B - H2 * k) / 2), I = ICON(S, b), bad = flaw(s, P), life = (t) => `lasts about ${max(1, round(lifeOf(s, t)))} laps`, job = (q) => JOBS.find((j) => j[0] === q.tires && j[1] === q.fuel)?.[2] ?? '';
    box(x, y, w2, H2 * k, 16 * k, INK, 0.94); put('Race strategy', x + 20 * k, y + 34 * k, 25 * k, GOLD); put(`${s.laps} laps. You start ${nth(b.place)}`, x + w2 - 20 * k, y + 32 * k, 15 * k, CREAM, 'right', 230 * k);
    L.forEach(([key, i], n) => { const yy = y + (50 + n * 27) * k, on = P.row === n + from && !P.ready, q = P.list[i], T = key === 'tire' ? ['Starting tires', `${TIRE_WORD[P.tire]}, ${life(P.tire)}`, P.tire] : key === 'stops' ? ['Planned stops', P.stops ? `${P.stops}` : 'None'] : key === 'lap' ? [`Stop ${i + 1}`, `End of lap ${q.lap}`] : key === 'work' ? (grand ? ['     Change to', `${TIRE_WORD[q.tire]}, ${life(q.tire)}`, q.tire] : ['     Work', job(q)]) : key === 'load' ? ['Fuel', LOADS[P.load][1]] : [grand ? 'Behind the safety car' : 'Under a caution', YELLOWS[P.yellow]];
      if (on) { g.fillStyle = '#ffffff28'; g.fillRect(x + 8 * k, yy, w2 - 16 * k, 26 * k); } put(T[0], x + 20 * k, yy + 18 * k, 15.5 * k); put(on ? `‹ ${T[1]} ›` : T[1], x + w2 - 20 * k, yy + 18 * k, 15.5 * k, on ? GOLD : '#cfc6da', 'right', 280 * k); if (T[2]) { g.strokeStyle = TIRE_COLORS[T[2]]; g.lineWidth = 3 * k; g.beginPath(); g.arc(x + 192 * k, yy + 13 * k, 7 * k, 0, 7); g.stroke(); } });
    if (from) put('▲', x + w2 / 2, y + 49 * k, 11 * k, '#cfc6da', 'center'); if (from + fit < all.length) put('▼', x + w2 / 2, y + (59 + L.length * 27) * k, 11 * k, '#cfc6da', 'center'); const yy = y + (50 + L.length * 27) * k; put(bad ?? 'This plan goes the distance', x + w2 / 2, yy + 24 * k, 15 * k, bad ? '#ff9a5c' : GOOD, 'center', w2 - 40 * k); put(P.ready ? 'Ready. Waiting for the others' : `${I.yes}  Start the race`, x + w2 / 2, yy + 56 * k, 21 * k, P.ready ? '#7fdcff' : CREAM, 'center'); put(`${I.keys ? `Up and down pick, ${I.change} changes` : 'D-pad: pick and change'}${s.left3 ? `. ${s.left3} seconds left` : ''}`, x + w2 / 2, yy + 82 * k, 13 * k, '#cfc6da', 'center');
  }

  // ---- the crew's list
  function crew(S, b, x1, y, k) {
    const R = rowsOf(s.track.kind), P = b.plan, T = { pit: ['Pit this lap', b.pitReq ? 'Yes' : 'No'], tire: ['New tires', TIRE_WORD[P.tire]], tires: ['New tires', P.tires ? (P.tires === 4 ? 'All four' : 'Right side, two') : 'None'], fuel: ['Fuel', P.fuel === 1 ? 'Fill it' : P.fuel ? 'Half a tank' : 'None'], wedge: ['Wedge', P.wedge ? `${P.wedge > 0 ? '+' : '−'}${abs(P.wedge)}, ${P.wedge > 0 ? 'tighter' : 'looser'}` : 'Leave it'], bias: ['Brake bias', b.bias ? `${b.bias > 0 ? '+' : '−'}${abs(b.bias)} ${b.bias > 0 ? 'front' : 'rear'}` : 'Standard'], mix: ['Engine', b.lean ? 'Save fuel' : 'Full power'], fix: [grand ? 'New front wing' : 'Repairs', P.fix ? 'If needed' : 'No'] }, w2 = 236 * k, I = ICON(S, b); y = max(y, 0); box(x1 - w2, y, w2, (R.length * 25 + 48) * k, 12 * k, INK, 0.92); put('Pit crew', x1 - w2 + 12 * k, y + 21 * k, 16 * k, GOLD);
    R.forEach((r, i) => { const yy = y + (30 + i * 25) * k; if (b.row === i) { g.fillStyle = '#ffffff28'; g.fillRect(x1 - w2, yy, w2, 24 * k); } put(T[r][0], x1 - w2 + 12 * k, yy + 17 * k, 14 * k); put(b.row === i ? `‹ ${T[r][1]} ›` : T[r][1], x1 - 12 * k, yy + 17 * k, 14 * k, b.row === i ? GOLD : '#cfc6da', 'right', 130 * k); }); put(I.keys ? `${I.next} next line, ${I.change} change, ${I.stop} pit` : `D-pad picks. ${I.stop} calls the stop`, x1 - w2 + 12 * k, y + (R.length * 25 + 41) * k, 12 * k, '#cfc6da');
  }
  function choose(S, b, x, y, k) { const I = ICON(S, b), c = b.choice, left = max(0, Math.ceil(12 - s.caution.t)), w2 = 380 * k; box(x - w2 / 2, y, w2, 92 * k, 14 * k, INK, 0.94); put(`The pits are open. You are ${nth(b.place)}`, x, y + 27 * k, 18 * k, CREAM, 'center', w2 - 20 * k); put(`${I.yes}  Pit`, x - 90 * k, y + 60 * k, 21 * k, c === true ? GOLD : c === false ? '#77708a' : GOOD, 'center'); put(`${I.no}  Stay out`, x + 90 * k, y + 60 * k, 21 * k, c === false ? GOLD : c === true ? '#77708a' : '#7fdcff', 'center'); put(c === null ? `${s.caution.left ?? left}` : 'Waiting for the others', x, y + 82 * k, 13 * k, '#cfc6da', 'center'); }
  function working(b, x, y, k) { const J = b.job; box(x - 130 * k, y, 260 * k, 50 * k, 12 * k, INK, 0.92); put('The crew is working', x, y + 21 * k, 16 * k, CREAM, 'center'); bar(x - 116 * k, y + 30 * k, 232 * k, 9 * k, J.all ? J.t / J.all : 0, GOLD); }

  // ---- where everybody is
  function map(b, x, y, z) {
    const T = s.track, C = (s.mapped ??= (() => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < T.n; i += 4) { x0 = min(x0, T.X[i]); x1 = max(x1, T.X[i]); z0 = min(z0, T.Z[i]); z1 = max(z1, T.Z[i]); } return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: max(x1 - x0, z1 - z0) * 1.08 }; })()), q = z / C.r, at = (a, c) => [x + z / 2 - (a - C.x) * q, y + z / 2 - (c - C.z) * q];
    g.lineJoin = 'round'; for (const [col, lw] of [['#000000b0', z * 0.06], ['#ffffffd0', z * 0.026]]) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); for (let i = 0, st = max(2, floor(T.n / 260)); i < T.n; i += st) { const [a, c] = at(T.X[i], T.Z[i]); i ? g.lineTo(a, c) : g.moveTo(a, c); } g.closePath(); g.stroke(); }
    for (const o of [...s.birds].sort((a, c) => (a.id === b.id) - (c.id === b.id))) { if (o.gone) continue; const [a, c] = at(o.x, o.z), me = o.id === b.id; g.fillStyle = me ? GOLD : o.car.a; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(a, c, z * (me ? 0.045 : 0.027), 0, 7); g.fill(); g.stroke(); } if (s.pace) { const [a, c] = at(s.pace.x, s.pace.z); g.fillStyle = '#fff'; g.fillRect(a - 3, c - 3, 6, 6); }
  }
  function names(p, b, X, Y, W, B, k) { for (const o of ses.view) { const q = s.birds[o.id]; if (o.id === b.id || q.gone || q.dnf) continue; const d = Math.hypot(o.x - ses.view[b.id].x, o.z - ses.view[b.id].z); if (d > (q.human >= 0 ? 160 : 45) || d < 7) continue; v3.set(o.x, o.y + 1.9, o.z).project(p.camera); if (v3.z > 1 || abs(v3.x) > 0.95 || abs(v3.y) > 0.9) continue; g.globalAlpha = q.human >= 0 ? 1 : clamp((45 - d) / 18, 0, 0.9); H.text(`${q.place} ${nice(q.name)}`, X + ((v3.x + 1) / 2) * W, Y + ((1 - v3.y) / 2) * B, 13 * k, { align: 'center', color: q.human >= 0 ? GOLD : CREAM }); g.globalAlpha = 1; } }
  /** F1-style proximity arrows: white for approaching behind, red when alongside, green flash when clear. */
  function arrows(b, X, Y, W, B, k, n) {
    const me = ses.view?.[b.id] ?? b, st = ((H.prox ??= [])[n] ??= { L: false, R: false, cL: 0, cR: 0 });
    const sp = Math.sin(me.psi), cp = Math.cos(me.psi), cx = X + W / 2, cy = Y + B * 0.52, rx = min(W * 0.14, 130 * k), ry = min(B * 0.18, 95 * k), sz = 11 * k;
    let sideL = false, sideR = false; const list = [];
    for (const o of ses.view ?? s.birds) {
      const q = s.birds[o.id]; if (!q || o.id === b.id || q.gone || q.dnf || (q.pit && !b.pit)) continue;
      const dx = o.x - me.x, dz = o.z - me.z, fwd = dx * sp + dz * cp, left = dx * cp - dz * sp;
      if (abs(fwd) < 5.6 && abs(left) < 7) { if (left > 0) sideL = true; else sideR = true; list.push({ ang: Math.atan2(-fwd, -left), col: '#ff3344', a: clamp(1.15 - abs(left) / 9, 0.72, 1), side: true }); }
      else if (fwd <= -5.6 && fwd > -22 && abs(left) < 10) { const dist = Math.hypot(fwd, left); list.push({ ang: Math.atan2(-fwd, -left), col: '#ffffff', a: clamp(1 - (dist - 5.6) / 17, 0.25, 0.92), side: false }); }
    }
    if (sideL) st.cL = 0; else if (st.L) st.cL = 0.85; else st.cL = max(0, st.cL - dt);
    if (sideR) st.cR = 0; else if (st.R) st.cR = 0.85; else st.cR = max(0, st.cR - dt);
    st.L = sideL; st.R = sideR;
    if (st.cL > 0) list.push({ ang: PI, col: GOOD, a: clamp(st.cL / 0.85, 0, 1), side: true });
    if (st.cR > 0) list.push({ ang: 0, col: GOOD, a: clamp(st.cR / 0.85, 0, 1), side: true });
    const drawArrow = (ang, col, a, big) => {
      const ax = cx + Math.cos(ang) * rx, ay = cy + Math.sin(ang) * ry, r = sz * (big ? 1.15 : 0.92);
      g.save(); g.translate(ax, ay); g.rotate(ang); g.globalAlpha = a;
      g.beginPath(); g.moveTo(r * 1.15, 0); g.lineTo(-r * 0.75, -r * 0.78); g.lineTo(-r * 0.3, 0); g.lineTo(-r * 0.75, r * 0.78); g.closePath();
      g.fillStyle = col; g.fill(); g.lineWidth = max(1, 1.5 * k); g.strokeStyle = 'rgba(0,0,0,0.72)'; g.stroke(); g.restore();
    };
    for (const q of list) drawArrow(q.ang, q.col, q.a, q.side);
  }

  // ---- the opening film
  /** The winners' party: black bars, and who the picture is about. */
  function cheerCard(n, X, Y, W, B, k) {
    const bars = B * 0.07, i = starOf(s), o = s.birds[s.cast[i]], w2 = min(W - 48 * k, 460 * k), x = X + 24 * k, y = max(Y + bars + 8 * k, Y + B - bars - 86 * k), tone = [GOLD, '#d5d9e2', '#d0915a'][i]; g.fillStyle = '#000'; g.fillRect(X, Y, W, bars); g.fillRect(X, Y + B - bars, W, bars); box(x, y, w2, 74 * k, 8 * k, INK, 0.9); g.fillStyle = tone; g.fillRect(x, y, 7 * k, 74 * k);
    put(i ? nth(i + 1) : 'Winner', x + 20 * k, y + 22 * k, 15 * k, tone); put(o.name, x + 20 * k, y + 48 * k, 27 * k, CREAM, 'left', w2 - 34 * k); put(`${o.car.by}${o.from ? `, started ${nth(o.from)}` : ''}`, x + 20 * k, y + 66 * k, 13.5 * k, '#cfc6da', 'left', w2 - 34 * k); if (s.cheer > 1.2 && !n) put(ICON(ses, ses.humans[0]).skip, X + W - 30 * k, Y + bars * 0.65, 13 * k, '#cfc6da', 'right');
  }
  function titles(n, X, Y, W, B, k) {
    const t = 15 - s.film, V = s.track.V, m = 34 * k, bars = B * 0.085; g.fillStyle = '#000'; g.fillRect(X, Y, W, bars); g.fillRect(X, Y + B - bars, W, bars); const fade = (a, z) => clamp(min((t - a) / 0.5, (z - t) / 0.5), 0, 1), base = Y + B - bars - 24 * k;
    let f = fade(0.6, 5.2); if (f > 0) { g.globalAlpha = f; H.text(V.name, X + m, base - 44 * k, 46 * k); H.text(V.real, X + m, base - 16 * k, 22 * k, { color: GOLD }); H.text(V.word, X + m, base + 8 * k, 16 * k); }
    f = fade(5.6, 9.6); if (f > 0) { g.globalAlpha = f; const far = s.track.len, tell = grand ? `${(far / 1000).toFixed(3)} km` : `${(far / 1609.344).toFixed(2)} miles`; H.text(`${s.laps} laps`, X + m, base - 40 * k, 42 * k); H.text(`${tell} a lap. ${s.birds.length} cars. ${s.wet > 0.6 ? 'Rain' : s.wet > 0.1 ? 'Damp road' : V.night ? 'Under the lights' : 'Dry'}`, X + m, base - 10 * k, 20 * k, { color: GOLD }); }
    f = fade(10, 14.8); if (f > 0) { g.globalAlpha = f; if (s.quali) H.text('Qualifying: one flying lap', X + m, base - 10 * k, 30 * k); else { H.text('The grid', X + m, base - 96 * k, 26 * k, { color: GOLD }); s.order.slice(0, 4).forEach((id, i) => H.text(`${i + 1}  ${s.birds[id].name}`, X + m, base + (-70 + i * 23) * k, 19 * k, { color: s.birds[id].human >= 0 ? GOLD : CREAM })); ses.humans.filter((q) => q.place > 4).slice(0, 4).forEach((q, i) => H.text(`${q.place}  ${q.name}`, X + W - m, base + (-1 - i * 23) * k, 19 * k, { align: 'right', color: GOLD })); } }
    g.globalAlpha = 1; if (t > 1.6 && !n) put(ICON(ses, ses.humans[0]).skip, X + W - m, Y + bars * 0.65, 13 * k, '#cfc6da', 'right');
  }
}
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`; void PI;
