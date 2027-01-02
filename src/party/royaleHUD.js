// What a battle royale adds to the shooter's overlay: who is left, the haze clock, the map, and what you are carrying.
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { ord } from '../ui/HUD.js';
import { GUNS, tall } from './ops.js';
import { cap, word } from './opsHUD.js';
import { HALF } from './isle.js';
import { mapOf } from './isleSet.js';
import { RARE, birdsLeft, label, rareOf } from './royale.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', GOLD = '#ffd21f', RED = '#ff5a5a', GOOD = '#7ff5c0', HAZE = '#d9a0ff', v3 = new Vector3(), hyp = Math.hypot;
const mins = (t) => { const n = Math.max(0, Math.ceil(t)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };
const strip = (g, x, y, w, h, v, col) => { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 2.5, y - 2.5, w + 5, h + 5, h); g.fill(); g.fillStyle = 'rgba(255,243,209,.18)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > 0.01) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, Math.max(h * 0.8, w * clamp(v, 0, 1)), h, h / 2); g.fill(); } };

/** The island drawn about the origin, u pixels to the metre, with the haze, the next ring, friends and crates. at: canvas position of a spot on the island. */
function chart(g, s, b, u, k, names) {
  const I = s.isle, C = mapOf(I), n = HALF * 2 * u, at = (x, z) => [(HALF - x) * u, (HALF - z) * u], h = s.haze, ring = (x, z, r) => { g.moveTo(at(x, z)[0] + r * u, at(x, z)[1]); g.arc(...at(x, z), r * u, 0, Math.PI * 2, true); }; g.drawImage(C, 0, 0, n, n);
  if (h.i >= 0) { g.fillStyle = 'rgba(120,30,190,.5)'; g.beginPath(); g.rect(-n, -n, n * 3, n * 3); ring(h.x, h.z, h.r); g.fill('evenodd'); g.strokeStyle = '#ff7ae0'; g.lineWidth = 2.5 * k; g.beginPath(); ring(h.x, h.z, h.r); g.stroke(); const R = s.rings[h.i]; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5 * k; g.beginPath(); ring(R[0], R[1], Math.max(4, R[2])); g.stroke(); if (!b.out && hyp(b.x - R[0], b.z - R[1]) > R[2]) { g.setLineDash([6 * k, 6 * k]); g.beginPath(); g.moveTo(...at(b.x, b.z)); g.lineTo(...at(R[0], R[1])); g.stroke(); g.setLineDash([]); } }
  if (s.goose.left > 0) { const q = s.goose, e = q.left; g.strokeStyle = GOLD; g.lineWidth = 3 * k; g.setLineDash([10 * k, 7 * k]); g.beginPath(); g.moveTo(...at(q.x, q.z)); g.lineTo(...at(q.x + q.vx * e, q.z + q.vz * e)); g.stroke(); g.setLineDash([]); g.fillStyle = GOLD; g.beginPath(); g.arc(...at(q.x, q.z), 7 * k, 0, 7); g.fill(); }
  for (const q of s.drops) { const [x, y] = at(q.x, q.z); g.fillStyle = '#ff8a2e'; g.strokeStyle = INK; g.lineWidth = 2 * k; g.beginPath(); g.rect(x - 4.5 * k, y - 4.5 * k, 9 * k, 9 * k); g.fill(); g.stroke(); }
  for (const o of s.birds) { if (o.out) continue; const me = o === b, pal = o.team === b.team, heard = s.time - o.radar; if (!me && !pal && (heard > 1.6 || names || hyp(o.x - b.x, o.z - b.z) > 110)) continue; const [x, y] = at(o.x, o.z); g.save(); g.translate(x, y); g.rotate(-o.view); g.globalAlpha = me || pal ? 1 : clamp(1.6 - heard, 0, 1); g.fillStyle = me ? CREAM : pal ? GOOD : RED; g.strokeStyle = INK; g.lineWidth = 2 * k; g.beginPath(); if (me || pal) { g.moveTo(0, -8 * k); g.lineTo(5.5 * k, 6 * k); g.lineTo(-5.5 * k, 6 * k); g.closePath(); } else g.arc(0, 0, 3.6 * k, 0, 7); g.stroke(); g.fill(); g.restore(); }
  return at;
}
/** The whole island, for the big map and for the empty quarter when three play. */
export function islandMap(H, s, b, X, Y, W, HH, k) {
  const g = H.g, n = Math.min(W, HH), x = X + (W - n) / 2, y = Y + (HH - n) / 2, u = n / (HALF * 2); g.save(); g.beginPath(); g.roundRect(x, y, n, n, 16 * k); g.fillStyle = INK; g.fill(); g.clip(); g.translate(x, y); const at = chart(g, s, b, u, k, true); g.restore(); g.strokeStyle = INK; g.lineWidth = 4 * k; g.beginPath(); g.roundRect(x, y, n, n, 16 * k); g.stroke();
  // a name goes above its town, or below it where another name is already there
  const used = []; for (const p of s.isle.places) if (p.town) { const [a, c] = at(p.x, p.z), w = p.name.length * 3.3 * k, px = clamp(x + a, x + w, x + n - w), up = y + c - p.hz * u - 4 * k, hits = (py) => used.some((q) => Math.abs(q[0] - px) < q[2] + w && Math.abs(q[1] - py) < 12 * k), py = [up, y + c + p.hz * u + 13 * k, up - 13 * k].find((v) => !hits(v)) ?? up; used.push([px, py, w]); H.text(p.name, px, py, 11.5 * k, { align: 'center' }); } return at;
}

export function royaleHUD(H, ses, b, p, X, Y, W, HH, k, m) {
  const g = H.g, s = ses.sim, cx = X + W / 2, cy = Y + HH / 2, T = (t, x, y, z, o) => H.text(t, x, y, z, o), h = s.haze, live = !b.out && s.phase !== 'done', by = Y + HH - m, rx = X + W - m, ly = H.glass ? Y + m + 190 * k : by, ry = H.glass ? Y + 58 + 150 * k : by;
  // How many are left, and what the haze is up to.
  if (s.phase !== 'done') {
    T(`${birdsLeft(s)} left`, cx - 14 * k, Y + 34 * k, 25 * k, { align: 'right', color: GOLD }); T(`${b.kills} ${b.kills === 1 ? 'kill' : 'kills'}`, cx + 14 * k, Y + 34 * k, 25 * k);
    if (s.phase === 'play') { const last = h.i === s.rings.length - 1 && h.at === Infinity, out = h.i >= 0 && hyp(b.x - h.x, b.z - h.z) > h.r; T(last ? 'The haze is everywhere' : h.i < 0 ? `The haze arrives in ${mins(h.at - s.time)}` : h.closing ? `The haze is closing in: ${mins(h.at - s.time)}` : `The haze moves in ${mins(h.at - s.time)}`, cx, Y + 56 * k, 15 * k, { align: 'center', color: h.closing ? '#ff9ae8' : HAZE });
      if (live && out && !b.fly) { g.fillStyle = `rgba(150,40,210,${(0.2 + 0.07 * Math.sin(ses.time * 4)).toFixed(2)})`; g.fillRect(X, Y, W, HH); T('You are in the haze. Get to the white ring!', cx, Y + HH * 0.24, 22 * k, { align: 'center', color: '#ffb8f4' }); } }
  }
  // The small map turns with you. While you fly it shows more ground, for picking a place to land.
  const r = 64 * k, x = X + m + r, y = Y + m + r, v = ses.view[b.out ? ses.watching?.[b.id] ?? b.id : b.id]; if (s.phase !== 'done' && !b.mapOn) {
    const reach = b.fly === 'ride' ? 620 : b.fly ? 330 : 130, u = r / reach; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#3aa0c0'; g.fill(); g.clip(); g.translate(x, y); g.rotate(v.view); g.translate(-(HALF - v.x) * u, -(HALF - v.z) * u); const o = s.birds[v.id]; chart(g, s, o === b ? b : { ...o, team: b.team }, u, k * 0.8, false); g.restore(); g.strokeStyle = INK; g.lineWidth = 4 * k; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
    const here = s.isle.place(v.x, v.z, 14); T(here ? here.name : where(s.isle, v), X + m, y + r + 19 * k, 14 * k, { color: CREAM }); if (!H.glass) T(`${word(ses, b, 'D-pad right', ['T', '['])}: map`, X + m, y + r + 35 * k, 11.5 * k, { color: '#ffc9e3' });
  }
  if (live) {
    if (!b.fly) {
      strip(g, X + m, ly - 14 * k, 168 * k, 13 * k, b.hp / b.max, b.hp < 35 ? RED : '#6fdc5f'); T(Math.ceil(b.hp), X + m + 176 * k, ly - 2.5 * k, 16 * k); strip(g, X + m, ly - 34 * k, 168 * k, 9 * k, b.plates / 100, '#8fe8ff'); T(b.plates > 0 ? Math.ceil(b.plates) : 'No armour', X + m + 176 * k, ly - 25 * k, 13 * k, { color: b.plates > 0 ? '#8fe8ff' : '#c9b8d8' });
      const key = word(ses, b, 'L1', ['F', '/']), w = cap(H, key, X + m, ly - 50 * k, 13 * k); T(`${b.snacks} shrimp cocktail${b.snacks === 1 ? '' : 's'}`, X + m + w + 7 * k, ly - 50 * k, 14 * k, { color: b.snacks ? '#ff9ac0' : '#c9b8d8' });
      // Both guns, in the colour of how rare they are. The one in hand is lit.
      [[b.main, b.parts], [b.side, b.parts2]].forEach(([id, parts], i) => { const on = b.gun === id && id !== 'beak' && !(i && b.main === id), yy = ry - 82 * k + i * 19 * k, none = id === 'beak'; g.globalAlpha = on ? 1 : 0.62; T(none ? 'Empty' : GUNS[id].name, rx, yy, (on ? 16 : 14) * k, { align: 'right', color: none ? '#c9b8d8' : RARE[rareOf(parts)][1] }); g.globalAlpha = 1; });
      const q = b.near >= 0 ? s.loot[b.near] : null; if (q && !q.gone && b.eat <= 0) { const [name, col] = label(q), text = `${RARE[rareOf(q.parts)][0]} ${name}`, z = 18 * k; g.font = `${z}px "Arial Rounded MT Bold",system-ui`; const tw = g.measureText(text).width, x0 = cx - tw / 2 - 20 * k, w2 = cap(H, word(ses, b, 'Square', ['R', 'Backspace']), x0, cy + 104 * k, z); T(text, x0 + w2 + 10 * k, cy + 104 * k, z, { color: col }); T('Swap it for the gun in your hands', cx, cy + 126 * k, 13 * k, { align: 'center' }); }
      else if (b.hp < 55 && b.snacks > 0 && b.eat <= 0) { const w2 = cap(H, key, cx - 86 * k, cy + 104 * k, 17 * k); T('Eat to heal', cx - 86 * k + w2 + 9 * k, cy + 104 * k, 17 * k, { color: '#ff9ac0' }); }
      if (b.eat > 0) { strip(g, cx - 60 * k, cy + 84 * k, 120 * k, 9 * k, 1 - b.eat / 1.7, '#ff9ac0'); T('Eating. Do not shoot', cx, cy + 112 * k, 15 * k, { align: 'center', color: '#ff9ac0' }); }
      if (b.main === 'beak' && b.side === 'beak' && s.phase === 'play') T('Find a gun!', cx, Y + HH * 0.7, 20 * k, { align: 'center', color: GOLD });
    } else if (s.phase === 'play' || s.phase === 'countdown') {
      const py0 = H.glass && HH > W ? 0.58 : 0.86, key = word(ses, b, 'Cross', ['Space', 'Right Shift']), ride = b.fly === 'ride', text = ride ? 'Jump off the goose' : b.fly === 'dive' ? 'Open your wings' : 'Fold your wings and dive', z = 20 * k; g.font = `${z}px "Arial Rounded MT Bold",system-ui`; const tw = g.measureText(text).width, x0 = cx - tw / 2 - 24 * k, w = cap(H, key, x0, Y + HH * py0, z); T(text, x0 + w + 11 * k, Y + HH * py0, z, { color: GOLD }); T(ride ? `Everybody off in ${Math.max(0, Math.ceil(s.goose.left))}` : `${Math.max(0, Math.round(v.y - s.land(v.x, v.z)))} m up. Steer with the stick or keys`, cx, Y + HH * py0 + 24 * k, 14 * k, { align: 'center' });
      // Names of places float over them while you choose where to land.
      for (const q of s.isle.places) { if (!q.town) continue; const d = hyp(q.x - v.x, q.z - v.z); if (d > 900) continue; v3.set(q.x, q.g + 26, q.z).project(p.camera); if (v3.z > 1 || Math.abs(v3.x) > 0.95 || Math.abs(v3.y) > 0.9) continue; const px = X + ((v3.x + 1) / 2) * W, py = Y + ((1 - v3.y) / 2) * HH; g.globalAlpha = clamp(1.25 - d / 900, 0.3, 1); T(q.name, px, py, 14 * k, { align: 'center' }); T(`${Math.round(d)} m`, px, py + 14 * k, 11 * k, { align: 'center', color: '#ffc9e3' }); g.globalAlpha = 1; }
    }
  } else if (b.out && s.phase === 'play') {
    const mate = ses.watching?.[b.id] !== undefined && ses.watching[b.id] !== b.id ? s.birds[ses.watching[b.id]] : null; if (b.wind > 0) { g.fillStyle = 'rgba(42,13,63,.45)'; g.fillRect(X, Y, W, HH); T(`Second wind: back in ${Math.max(1, Math.ceil(b.wind - s.time))}`, cx, cy + 34 * k, 27 * k, { align: 'center', color: GOOD }); T('You drop in from the sky with a pistol', cx, cy + 58 * k, 15 * k, { align: 'center' }); }
    else { T(s.birds.some((o) => o.team === b.team && !o.gone) ? 'You are out. Your flock fights on' : `You came ${ord(s.game.place_(s, b))} of ${Math.ceil(s.birds.length / s.flock)}`, cx, Y + 88 * k, 24 * k, { align: 'center', color: GOLD }); if (mate) T(`Watching ${mate.name}. ${word(ses, b, 'Cross', ['Space', 'Right Shift'])} for the next one`, cx, Y + 111 * k, 14 * k, { align: 'center' }); }
    if (b.killer && b.killer !== b) T(`${b.killer.name} got you`, cx, Y + HH - m, 15 * k, { align: 'center', color: '#ffc9e3' });
  }
  if (b.mapOn && s.phase !== 'done') { const n = Math.min(W, HH) * 0.86; islandMap(H, s, b, cx - n / 2, cy - n / 2 + 8 * k, n, n, k * Math.max(0.7, n / (420 * k)) ** 0.5); }
}
const LANDS = ['Snowy peaks', 'Lava lands', 'Rainbow desert', 'Reed swamp', 'Moon fields'];
/** Between towns, the name of the country you are crossing. */
function where(I, v) { if (I.land(v.x, v.z) < 0.2) return 'The sea'; const S = I.share(v.x, v.z), i = S.w.indexOf(Math.max(...S.w)); return S.w[i] / S.all > S.rest ? LANDS[i] : 'Daisy meadows'; }
