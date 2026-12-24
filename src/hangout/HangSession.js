// A hangout on screen: the party session with its own camera, its residents and its words. One pane per player, everybody free to wander.
import * as THREE from 'three';
import { clamp, damp, lerp, wrapAngle } from '../core/math.js';
import { FlamingoModel } from '../render/FlamingoModel.js';
import { TRIP, PANE, setLook } from '../render/psychedelia.js';
import { lookOf } from '../render/styles.js';
import { PartySession, calm } from '../party/PartySession.js';
import { reel, shotMeter } from '../party/PartyHUD.js';
import { carries } from '../party/hoops.js';
import { familyOf, padWords } from '../input/pads.js';
import { buildPlace } from './scenery.js';
import { HANG } from './hang.js';
import { FAR } from './actKit.js';
import { ACTS, actOf } from './acts.js';
import { NAMES } from './places.js';

const SILENT = new Proxy({}, { get: () => () => {} }), v3 = new THREE.Vector3(), INK = '#2a0d3f', CREAM = '#fff3d1';
const ICON = { act: '#ff7a5a', tune: '#35c4ff', wear: '#ff8fd0', board: '#ffd21f', fish: '#7ff5c0', court: '#ff9a3d', games: '#c9a2ff', sell: '#7ff5c0' };

export class HangSession extends PartySession {
  /** entrants: the players, each with a look, mods and perhaps `at`. world: { place, folk, found, chat, p, gray, next, seed }. */
  constructor(entrants, world, kit) {
    const P = world.place; super('hang', entrants, { game: HANG, seed: `HANG/${P.id}/${world.seed ?? Math.floor(Math.random() * 1e6)}`, extra: { place: P, folk: world.folk, found: world.found, chat: world.chat }, look: { ...lookOf(P.biome, P.style), ...P.tint }, set: (s, scene, ses) => { ses.place = P; return buildPlace(ses, world.p); } }, kit);
    this.sim.solids ??= []; this.gray = world.gray; this.next = world.next; this.said = this.sim.birds.map(() => ({ key: null, n: 0, t: 0 })); this.hello = 4.5; this.open = [];
    this.folk = this.sim.folk.map((n) => { const m = new FlamingoModel(n.look, { simple: true, light: true }); if (n.small) m.root.scale.setScalar(0.62); this.scene.add(m.root); return { m, x: n.x, y: n.y, z: n.z, psi: n.psi, talk: 0 }; });
    this.eyes.forEach((E, k) => { const b = this.humans[k]; E.yaw = b?.view ?? 0; E.back = 8; }); TRIP.uGray.value = this.gray;
  }
  /** Out of sight but still going on: a LAN hangout while somebody here is in a shop or watching the codec. */
  park(on) { this.parked = on; if (on) { this.sounds = this.audio; this.audio = SILENT; } else { this.audio = this.sounds; setLook(this.inks); TRIP.uGray.value = this.gray; } }
  react(b, evs) {
    super.react(b, evs.filter((e) => e.type !== 'say' || b.rod)); for (const e of evs) if (e.type === 'word') { const n = this.sim.folk[e.n], T = b.talk; if (T?.lines[T.i]?.startsWith('>')) this.voice(b, this.looks[b.id]); else this.voice(b, n.look); }
  }
  /** A few chirps in that bird's own voice. */
  voice(b, look) { for (let i = 0; i < 5; i++) setTimeout(() => { if (b.talk) this.audio.chatter(look?.form ?? {}); }, 40 + i * 95); }
  marks(list) { const rest = []; for (const m of list) { if (['open', 'talked', 'landed', 'feather', 'basket', 'fun'].includes(m.type)) this.open.push(m); if (m.type === 'feather') this.fx.burst(m.x, m.y, m.z, 40, [0xffd21f, 0xffffff], 7, 0.9, 5); else rest.push(m); } super.marks(rest); }
  tick(dt, time, players, live) {
    super.tick(dt, time, players, live); if (!this.parked) TRIP.uGray.value = this.gray; if (live) this.hello = Math.max(0, this.hello - dt); const out = this.humans.find((b) => b.act && b.z > FAR), away = out ? (out.act.id === 'lagoon' ? 396 : out.z) : 0; this.sky.position.z = out && out.z > 600 ? out.z : 0; this.sky.position.x = this.sky.position.z ? out.x : 0; this.sun.target.position.set(0, 0, away + 4); this.sun.position.set(-16, 44, away - 16);
    this.sim.folk.forEach((n, i) => {
      const F = this.folk[i], k = Math.min(1, dt * 14), x = lerp(F.x, n.x, k), z = lerp(F.z, n.z, k); F.y = lerp(F.y, n.y, k); const turn = wrapAngle(n.psi - F.psi) * k; F.psi += turn; F.x = x; F.z = z;
      F.m.pose({ ...calm, x, y: F.y, z, psi: F.psi, speed: n.speed * 1.7, fwd: n.speed, stride: n.stride, yawRate: clamp(turn / Math.max(dt, 1e-3), -3, 3) * 0.4, airTime: 0, boosting: false }, dt, this.time + i * 1.7, n.mood ?? undefined);
      const b = n.busy >= 0 ? this.sim.birds[n.busy] : null, T = b?.talk, on = T && !T.lines[T.i]?.startsWith('>') && this.said[b.id].n < T.lines[T.i].length ? 1 : 0; F.talk = damp(F.talk, on, 12, dt); if (F.talk > 0.01) { const h = F.m.head; h.rotation.x += F.talk * (0.1 * Math.sin(this.time * 13) + 0.05 * Math.sin(this.time * 7.3)); h.rotation.y += F.talk * 0.12 * Math.sin(this.time * 2.9); }
    });
    for (const b of this.sim.birds) { const W = this.said[b.id], T = b.talk, key = T ? `${T.n}/${T.i}` : null; if (key !== W.key) { W.key = key; W.n = 0; } if (T) W.n = Math.min(T.lines[T.i].length, W.n + dt * 48); }
  }
  panes(split, dt, w, h) { const ps = super.panes(split, dt, w, h); return ps.map((p) => { const was = p.before; return { ...p, before: () => { was(); const c = p.camera.position, n = this.folk.length; for (let i = 0; i < n; i++) { const F = this.folk[i]; F.m.root.visible = Math.hypot(F.x - c.x, F.z - c.z) < 52 && Math.hypot(F.x - c.x, F.z - c.z) > 1.6; } } }; }); }
  blocked(x, y, z) { const X = z > FAR ? actOf(this.sim) : null; if (X?.tall?.(this.sim, x, y, z)) return true; if (X?.floor?.(this.sim, x, z, 0) < -50) return false; if (y < 0.35) return true; if (X) return !!X.tall?.(this.sim, x, y, z); for (const o of this.sim.solids) if (o.h > y && o.from < y && (o.hz ? Math.abs(x - o.x) < o.hx + 0.35 && Math.abs(z - o.z) < o.hz + 0.35 : Math.hypot(x - o.x, z - o.z) < o.hx + 0.35)) return true; return false; }
  aim(cam, k, seat, aspect, dt) {
    const E = this.eyes[k], v = this.view[seat.id], b = this.sim.birds[seat.id], tall = Math.max(1, 1.25 / aspect); let tx = v.x, ty = v.y + 2.7, tz = v.z, yaw = v.view, tilt = v.tilt, back = 8.4 * tall, side = 0;
    if (b.talk) { const n = this.folk[b.talk.n], d = Math.atan2(n.x - v.x, n.z - v.z); tx = (v.x + n.x) / 2; tz = (v.z + n.z) / 2; ty = Math.max(v.y, n.y) + 2.1; E.talkSide ??= wrapAngle(v.view - d) > 0 ? 1 : -1; yaw = d + E.talkSide * 0.85; tilt = 0.17; back = 7 * tall; side = 0; } else E.talkSide = null;
    if (b.rod) { const r = b.rod; tx = lerp(v.x, r.x, 0.45); tz = lerp(v.z, r.z, 0.45); ty = 1; tilt = 0.6; back = 11.5 * tall; }
    cam.up.set(0, 1, 0); const still = b.act && ACTS[b.act.id].eye(v); if (still?.p) { const q = E.was === b.act.id ? 1 - Math.exp(-(still.k ?? 7) * dt) : 1, L = still.l; E.was = b.act.id; E.on = false; E.eye ??= new THREE.Vector3(); E.to ??= new THREE.Vector3(); E.eye.lerp(v3.set(L[0] + (still.p[0] - L[0]) * tall, L[1] + (still.p[1] - L[1]) * tall, L[2] + (still.p[2] - L[2]) * tall), q); E.to.lerp(v3.set(...L), q); cam.aspect = aspect; cam.fov = still.fov; cam.position.copy(E.eye); if (still.up) cam.up.set(...still.up); cam.lookAt(E.to); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1; return; }
    if (b.act) { const e = ACTS[b.act.id].eye(b); yaw = e.yaw ?? yaw; back = e.back * tall; ty = v.y + (b.act.id === 'marsh' ? 1.5 : 2.7) + e.up; tilt = e.tilt ?? tilt; } if (E.was !== (b.act?.id ?? '')) { E.was = b.act?.id ?? ''; E.on = false; }
    if (!E.on) { E.yaw = yaw; E.tilt = tilt; E.p.set(tx, ty, tz); E.back = back; E.on = true; } const q = 1 - Math.exp(-(b.talk || b.rod ? 5 : 16) * dt); E.yaw += wrapAngle(yaw - E.yaw) * q; E.tilt = lerp(E.tilt, tilt, q); E.p.x = lerp(E.p.x, tx, 1 - Math.exp(-14 * dt)); E.p.z = lerp(E.p.z, tz, 1 - Math.exp(-14 * dt)); E.p.y = lerp(E.p.y, ty, 1 - Math.exp(-8 * dt));
    const s = Math.sin(E.yaw), c = Math.cos(E.yaw), ct = Math.cos(E.tilt), st = Math.sin(E.tilt); let free = 1.6; for (; free < back; free += 0.35) if (this.blocked(E.p.x - s * ct * free, E.p.y + st * free, E.p.z - c * ct * free)) break; free = Math.min(free, back); E.back = damp(E.back, free, free < E.back ? 22 : 4, dt); void side;
    cam.aspect = aspect; cam.fov = aspect > 2.4 ? 44 : 56; cam.position.set(E.p.x - s * ct * E.back, E.p.y + st * E.back, E.p.z - c * ct * E.back); const wet = b.act && ACTS[b.act.id].sea; if (wet) cam.position.y = Math.max(cam.position.y, wet(this.sim, cam.position.x, cam.position.z) + 3); cam.lookAt(E.p); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1;
  }
  /** Which button that is, for whoever is holding whatever. */
  key(b, pad, keys) { const s = this.input.slots[b.human]; return s?.index >= 0 ? padWords(pad, familyOf(s.id)) : keys[this.input.layouts()[b.human]] ?? keys[0]; }
  draw(ps, dt, quiet) {
    const H = this.hud, g = H.g, { w, h } = H, S = this.sim; if (quiet) return borders();
    ps.forEach((p) => {
      const X = p.x * w, Y = (1 - p.y - p.h) * h, W = p.w * w, HH = p.h * h, k = clamp(Math.min(W / 760, HH / 420), 0.6, 1.35), b = p.seat, m = 16 * k; g.save(); g.beginPath(); g.rect(X, Y, W, HH); g.clip();
      const at = (x, y, z) => { v3.set(x, y, z).project(p.camera); return v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05 ? null : [X + ((v3.x + 1) / 2) * W, Y + ((1 - v3.y) / 2) * HH]; };
      if (b.act) { this.show(b, X, Y, W, HH, k); g.restore(); return; }
      if (!b.talk && !b.rod && this.hello < 1) { // signs over the useful places, names over whoever is close
        const row = S.place.cabinets, mid = (k) => (Math.min(...row.map((c) => c[k])) + Math.max(...row.map((c) => c[k]))) / 2; const signs = [['board', S.place.spots.board], ['fish', [S.pool.x, S.pool.z]], ['court', [S.place.hoop.x, S.place.hoop.z]], ['games', [mid('x'), mid('z')]], ...(actOf(S) ? [['act', actOf(S).at]] : []), ...S.folk.filter((n) => n.src?.shop || n.src?.buys).map((n) => [n.src.shop ?? 'sell', [n.x, n.z]])].map(([id, [x, z]]) => ({ id, d: Math.hypot(x - b.x, z - b.z), q: at(x, id === 'court' ? 8.2 : 5.4, z) })).filter((o) => o.q && o.d > 5).sort((o, p) => o.d - p.d), put = [];
        for (const o of signs) { // the nearest keeps its place, the ones behind it move up
          const z1 = clamp(24 - o.d * 0.22, 14, 22) * k; H.text('', 0, 0, z1); const half = g.measureText(NAMES[o.id]).width / 2 + 6 * k, x = clamp(o.q[0], X + half, X + W - half); let y = o.q[1]; for (const u of put) if (Math.abs(u.x - x) < u.half + half && Math.abs(u.y - y) < z1 * 1.9) y = u.y - z1 * 1.9; put.push({ x, y, half }); H.text(NAMES[o.id], x, y, z1, { align: 'center', color: ICON[o.id] }); H.text('▼', x, y + z1 * 0.85, z1 * 0.65, { align: 'center', color: ICON[o.id] });
        }
        S.folk.forEach((n, i) => { const F = this.folk[i], d = Math.hypot(F.x - b.x, F.z - b.z); if (d > 9) return; const q = at(F.x, F.y + (n.small ? 2.8 : 4.3), F.z); if (q) H.text(n.name, q[0], q[1], 15 * k, { align: 'center', color: n.rival ? '#ff9a8a' : CREAM }); });
        this.view.forEach((v) => { if (v.id === b.id) return; const q = at(v.x, v.y + 4.4, v.z); if (q) H.text(S.birds[v.id].name, q[0], q[1], 18 * k, { align: 'center', color: S.birds[v.id].color }); });
      }
      const P = S.place; if (this.hello > 0) { g.globalAlpha = Math.min(1, this.hello); H.text(P.name, X + W / 2, Y + HH * 0.2, 46 * k, { align: 'center', color: '#ffd21f' }); H.text(P.sub, X + W / 2, Y + HH * 0.2 + 28 * k, 19 * k, { align: 'center' }); g.globalAlpha = 1; }
      H.text(`Feathers ${S.found.length} of 5`, X + m, Y + m + 14 * k, 17 * k, { color: '#ffe9a8' }); if (this.next) H.text(`Next race: ${this.next}`, X + m, Y + m + 36 * k, 15 * k); if (this.purse) H.text(this.purse(b.human), X + W - m, Y + m + 14 * k, 19 * k, { align: 'right', color: '#ffd21f' });
      const M = H.msg[b.human]; if (M) { H.text(M.text, X + W / 2, Y + HH * 0.3, 25 * k, { align: 'center', color: M.color }); M.time -= dt; if (M.time <= 0) H.msg[b.human] = null; }
      const press = this.key(b, 'Square', ['E', '.']); reel(H, S, b, p.camera, X, Y, W, HH, k); shotMeter(H, b, this.view[b.id], p.camera, X, Y, W, HH, k);
      if (b.talk) this.speech(b, X, Y, W, HH, k, press, [this.key(b, 'Triangle', ['C', 'M']), this.key(b, 'Circle', ['Left Shift', 'Enter'])]); else if (b.rod) { const r = b.rod.st; if (r !== 'show') prompt(this.key(b, 'Cross', ['Space', 'Right Shift']), r === 'fight' ? 'Hold to reel' : r === 'wait' ? 'Hook it when it bites' : r === 'fly' ? '' : 'Cast', r === 'fight' ? '' : `${this.key(b, 'Circle', ['Left Shift', 'Enter'])}: put the rod away`); } else if (carries(S, b) && !b.aim && !b.slam && !b.grade) prompt(this.key(b, 'Square', ['Space', 'Right Shift']), 'Hold to shoot, let go at the top', S.court.mates(S, b).length ? `${this.key(b, 'Cross', ['E', '.'])}: pass` : 'Shoot on the run by the hoop to dunk'); else if (b.near) prompt(press, b.near.label);
      g.restore();
      function prompt(key, text, small) { if (!text) return; const z = 21 * k; g.font = `${z}px ${getComputedStyle(document.body).fontFamily}`; H.text(key, 0, -99, z); const kw = g.measureText(key).width + 20 * k, tw = g.measureText(text).width, all = kw + tw + 34 * k, x = X + W / 2 - all / 2, y = Y + HH - (small ? 74 : 56) * k; g.fillStyle = INK; g.globalAlpha = 0.92; g.beginPath(); g.roundRect(x - 8 * k, y, all + 10 * k, 40 * k, 20 * k); g.fill(); g.globalAlpha = 1; g.fillStyle = '#ff3f97'; g.beginPath(); g.roundRect(x, y + 5 * k, kw, 30 * k, 15 * k); g.fill(); H.text(key, x + kw / 2, y + 27 * k, z, { align: 'center', w: 0.01 }); H.text(text, x + kw + 12 * k, y + 27 * k, z, { w: 0.01 }); if (small) H.text(small, X + W / 2, Y + HH - 14 * k, 15 * k, { align: 'center' }); }
    });
    borders();
    function borders() { const n = ps.length; if (n < 2) return; g.fillStyle = INK; const flat = n === 2 && ps[0].h < 1; if (n > 2 || flat) g.fillRect(0, h / 2 - 2, w, 4); if (n > 2 || !flat) g.fillRect(w / 2 - 2, 0, 4, h); if (n === 3) g.fillRect(w / 2, h / 2, w / 2, h / 2); }
    if (ps.length === 3) { const u = clamp(w / 1200, 0.6, 1.2); H.text(S.place.name, w * 0.75, h * 0.72, 30 * u, { align: 'center', color: '#ffd21f' }); if (this.next) H.text(`Next race: ${this.next}`, w * 0.75, h * 0.72 + 30 * u, 18 * u, { align: 'center' }); }
  }
  /** Taking part in the attraction: score and clock on top, gauges in the corner, what the buttons do at the bottom. */
  show(b, X, Y, W, HH, k) {
    const H = this.hud, g = H.g, A = b.act, D = ACTS[A.id], q = D.hud(this.sim, b), m = 16 * k, mid = X + W / 2, slot = this.input.slots[b.human], fam = slot?.index >= 0 ? familyOf(slot.id) : null, two = this.input.layouts()[b.human] === 1, KEY = [['Hold Cross', two ? 'Hold Right Shift' : 'Hold Space'], ['Hold Triangle', two ? 'Hold M' : 'Hold C'], ['Hold L1', two ? 'Hold /' : 'Hold F'], ['Cross', two ? 'Right Shift' : 'Space'], ['Square', two ? '.' : 'E'], ['Circle', two ? 'Enter' : 'Left Shift'], ['Triangle', two ? 'M' : 'C'], ['the stick', two ? 'the arrows' : 'W A S D'], ['Stick', two ? 'Arrows' : 'W A S D']], say = (t) => { if (fam) return padWords(t, fam); for (const [a, c] of KEY) t = t.replaceAll(a, c); return t; };
    H.text(`${A.pts}`, mid, Y + m + 34 * k, 40 * k, { align: 'center', color: '#ffd21f' }); const goal = D.medals.findIndex((n) => A.pts < n); H.text(goal < 0 ? 'Gold!' : `${['Bronze', 'Silver', 'Gold'][goal]} at ${D.medals[goal]}`, mid, Y + m + 54 * k, 15 * k, { align: 'center' }); if (q.left) H.text(q.left, X + m, Y + m + 16 * k, 19 * k); if (q.time !== undefined) H.text(`${Math.max(0, Math.ceil(q.time))}`, X + W - m, Y + m + 28 * k, 34 * k, { align: 'right', color: q.time < 10 ? '#ff7a7a' : CREAM });
    if (q.big) H.text(q.big, X + m, Y + m + 46 * k, 26 * k, { color: '#ff9a3d' }); if (A.say && this.sim.time - A.said < 1.3) H.text(A.say, mid, Y + HH * 0.33, 27 * k, { align: 'center', color: A.ink }); if (q.line) H.text(q.line, mid, Y + HH * 0.25, 25 * k, { align: 'center', color: '#8ff0ff' });
    (q.bars ?? []).forEach(([name, u, color, wide], i) => { const w = (wide ? 300 : 150) * k, x = wide ? mid - w / 2 : X + m, y = wide ? Y + m + 88 * k : Y + HH - (66 + i * 34) * k; g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3 * k, y - 3 * k, w + 6 * k, 18 * k, 9 * k); g.fill(); if (u > 0.02) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w * clamp(u, 0, 1), 12 * k, 6 * k); g.fill(); } H.text(name, wide ? mid : x, y - 6 * k, 14 * k, wide ? { align: 'center' } : {}); });
    if (A.t < 6) { H.text(D.name, mid, Y + HH * 0.72, 34 * k, { align: 'center', color: '#ffd21f' }); D.how.forEach((t, i) => H.text(say(t), mid, Y + HH * 0.72 + (28 + i * 23) * k, Math.min(18 * k, (W / 760) * 19), { align: 'center' })); } H.text(D.keys.map(say).join('     '), mid, Y + HH - 14 * k, Math.min(15 * k, W / 62), { align: 'center' });
  }
  speech(b, X, Y, W, HH, k, press, [tri, circle]) {
    const H = this.hud, g = H.g, T = b.talk, raw = T.lines[T.i], mine = raw.startsWith('>'), text = mine ? raw.slice(1) : raw, who = mine ? b.name : this.sim.folk[T.n].name, bw = Math.min(W - 24 * k, 620 * k), x = X + (W - bw) / 2, z = 22 * k; H.text('', 0, 0, z); const words = text.split(' '), rows = ['']; for (const t of words) { const r = rows.at(-1), q = r ? `${r} ${t}` : t; if (g.measureText(q).width > bw - 40 * k) rows.push(t); else rows[rows.length - 1] = q; }
    const bh = (58 + rows.length * 28) * k, y = Y + HH - bh - 14 * k; g.fillStyle = INK; g.globalAlpha = 0.95; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * k); g.fill(); g.globalAlpha = 1; g.lineWidth = 3 * k; g.strokeStyle = mine ? b.color : '#ffc61a'; g.stroke();
    H.text(who, x + 20 * k, y + 28 * k, 18 * k, { color: mine ? b.color : '#ffc61a', w: 0.01 }); let n = Math.floor(this.said[b.id].n) - (mine ? 0 : 0); rows.forEach((r, i) => { const s = r.slice(0, Math.max(0, n)); n -= r.length + 1; if (s) H.text(s, x + 20 * k, y + (56 + i * 28) * k, z, { w: 0.01 }); });
    const last = T.i + 1 >= T.lines.length; H.text(last ? (T.end ? `${press}: ${T.end}   ${circle}: not now` : `${press}: bye`) : `${press}: next${T.shop ? `   ${tri}: shop` : ''}`, x + bw - 18 * k, y + 28 * k, 15 * k, { align: 'right', color: '#ffc9e3', w: 0.01 });
  }
  dispose() { TRIP.uGray.value = 0; super.dispose(); }
}
