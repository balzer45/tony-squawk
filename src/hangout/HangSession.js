// A hangout on screen: the party session with its own camera, its residents and its words. One pane per player, everybody free to wander.
import * as THREE from 'three';
import { clamp, damp, lerp, wrapAngle } from '../core/math.js';
import { FlamingoModel } from '../render/FlamingoModel.js';
import { TRIP, PANE, setLook } from '../render/psychedelia.js';
import { lookOf } from '../render/styles.js';
import { PartySession, calm } from '../party/PartySession.js';
import { GUNS } from '../party/opsGuns.js';
import { reel, shotMeter } from '../party/PartyHUD.js';
import { carries } from '../party/hoops.js';
import { familyOf, padWords } from '../input/pads.js';
import { buildPlace } from './scenery.js';
import { covers, thinBird, thinOut } from './bricks.js';
import { apart } from './mapPeople.js';
import { fuse } from '../render/fuse.js';
import { seeTo } from '../render/gear.js';
import { HANG, ROW, inside } from './hang.js';
import { PACE, PanePointer, paneMouse } from '../ui/menuPointer.js';
import { RoomSet } from '../resort/roomSet.js';
import { doorstep, label, roomOf } from '../resort/rooms.js';
import { roomSound, roomTune } from '../resort/roomSound.js';
import { ParkRadio, together } from '../resort/park.js';
import { WARES } from '../resort/wares.js';
import { undress } from '../resort/wareSet.js';
import { INDOOR } from '../resort/indoorView.js';
import { EDGE, cityBlocks, useWorld } from './city.js';
import { cityMap, crewOnMap, dials } from './cityHUD.js';
import { doingOf, theFolk } from './townsfolk.js';
import { lookOfFolk } from './folkLook.js';
import { MOVES, extension, swingPhase, SWING } from './fight.js';
import { RACK, armed, inSafe, pvpRules, starsOf } from './trouble.js';
import { HOLD, findCover } from './cover.js';
import { troubleHUD } from './troubleSet.js';
import { farOf } from './actKit.js';
import { ACTS, actOf } from './acts.js';
import { NAMES } from './places.js';
import { EGGS } from './citySpots.js';
import { PLACE } from '../audio/sounds.js';
import { visit } from '../render/sleigh.js';
import { funEye, funOf } from './fun.js';
import { Finder } from './bigmap.js';
import { bondCard, choiceList, entrance } from './bondHUD.js';
import { cinema } from '../core/cinema.js';
import { BRIEF, Line, dots } from '../ui/dots.js';

/** A puff of color for the small things that happen in the districts: how many, which colors, how fast. */
const POOF = { gulp: [5, [0x5ff0df, 0xffffff], 3], egg: [70, [0xffd21f, 0xff3f97, 0x5ff0df, 0xffffff], 11], popped: [22, [0xff3f97, 0xffc61a, 0x35c4ff], 6], caught: [12, [0xffffff, 0xffd21f], 4], dug: [18, [0xa8683a, 0xc98a4a], 4], job: [46, [0xffd21f, 0xff3f97, 0x7ff5c0], 9], shrimp: [10, [0xff9a7a, 0xffffff], 4], ringed: [14, [0xffd21f, 0xffffff], 6], goal: [60, [0xffd21f, 0xffffff, 0x35c4ff], 10], whack: [14, [0xffd21f], 5], note: [8, [0xffffff, 0x35c4ff], 4], ding: [24, [0xffc61a], 6] };
const SIT = 1.12, LEG = ['thigh', 'shin', 'knee', 'bump', 'spur', 'foot', 'shoe', 'calf', 'thighGear', 'shinGear', 'kneeGear', 'footGear'], SILENT = new Proxy({}, { get: () => () => {} }), v3 = new THREE.Vector3(), INK = '#2a0d3f', CREAM = '#fff3d1';
const ICON = { thing: '#ff8fd0', act: '#ff7a5a', tune: '#35c4ff', wear: '#ff8fd0', board: '#ffd21f', fish: '#7ff5c0', court: '#ff9a3d', sell: '#7ff5c0' };

export class HangSession extends PartySession {
  /** entrants: the players, each with a look, mods and perhaps `at`. world: { place, folk, found, chat, p, gray, next, seed }. */
  constructor(entrants, world, kit) {
    const P = world.place; useWorld(P.id); super('hang', entrants, { game: HANG, seed: `HANG/${P.id}/${world.seed ?? Math.floor(Math.random() * 1e6)}`, extra: { place: P, folk: world.folk, found: world.found, done: world.done ?? [], got: world.got ?? [], eggs: P.id === EDGE ? world.eggs ?? [] : null, chat: world.chat, hail: world.hail, reply: world.reply, grudge: world.grudge, rival: world.rival }, look: { ...lookOf(P.biome, P.style), ...P.tint }, set: (s, scene, ses) => { ses.place = P; ses.compact = () => !!kit.post?.compact; return buildPlace(ses, world.p); } }, kit);
    this.sim.solids ??= []; if (P.city) { this.finder = new Finder(this); this.rooms = new RoomSet(this.scene, this.sim.map, this.compact, { size: 360, thin: this.thin }); for (const m of this.rooms.near) m[0].name = 'doors'; this.lamps = this.scene.children.filter((o) => o.isLight && o !== this.sun).map((o) => [o, o.intensity, o.color.clone(), o.groundColor?.clone()]); this.noon = [this.sun.intensity, this.sun.color.clone()]; } this.gray = world.gray; this.next = world.next; this.said = this.sim.birds.map(() => ({ key: null, n: 0, t: 0 })); this.hello = 4.5; this.open = [];
    this.folk = this.sim.folk.map((n) => { const m = new FlamingoModel(n.look, { simple: true, npc: true, light: true }); if (n.small) m.root.scale.setScalar(0.62); this.scene.add(m.root); return { m, x: n.x, y: n.y, z: n.z, psi: n.psi, talk: 0 }; });
    this.eyes.forEach((E, k) => { const b = this.humans[k]; E.yaw = b?.view ?? 0; E.back = 8; }); TRIP.uGray.value = this.gray;
  }
  /** The birds at this screen that are running on a street, for the wind and the footfall. */
  racing() { if (!this.place.city) return null; const L = []; for (const b of this.humans) if (b.race) { const v = this.view[b.id]; L[b.human] = { ...calm, ...v, ...v.race, speed: v.speed, surface: v.race.surface, T: b.S.race }; } return L; }
  /** Out of sight but still going on: a LAN hangout while somebody here is in a shop or watching the codec. */
  get foley() { return this.parked ? null : (this.kit ??= { usual: PLACE.usual, bed: PLACE[this.place.id] }); }
  park(on) { this.parked = on; if (on) { this.sounds = this.audio; this.audio = SILENT; } else { this.audio = this.sounds; setLook(this.inks); TRIP.uGray.value = this.gray; } }
  react(b, evs) {
    if (this.rooms && b.human >= 0 && b.human < 4 && (b.x > 8000 || b.hold || evs.some((e) => e.type === 'door'))) for (const e of evs) if (e.type !== 'talk' || b.x > 8000) roomSound(this, b, e); super.react(b, evs.filter((e) => e.type !== 'say' || b.rod)); for (const e of evs) if (e.type === 'word') { const n = this.sim.folk[e.n], T = b.talk; if (T?.lines[T.i]?.startsWith('>')) this.voice(b, this.looks[b.id]); else this.voice(b, n?.look); }
  }
  /** A few chirps in that bird's own voice. */
  voice(b, look) { const T = b.talk; if (T?.say && this.audio.has?.(T.say[T.i])) return; for (let i = 0; i < 5; i++) setTimeout(() => { if (b.talk) this.audio.chatter(look?.form ?? {}); }, 40 + i * 95); }
  marks(list) { const rest = []; for (const m of list) { this.book.note(m); if (['open', 'talked', 'landed', 'feather', 'basket', 'fun', 'job', 'shrimp', 'egg', 'bond'].includes(m.type)) this.open.push(m); if (m.type === 'feather') this.fx.burst(m.x, m.y, m.z, 40, [0xffd21f, 0xffffff], 7, 0.9, 5); else if (['chirp', 'yelp', 'toot', 'bowled', 'honk'].includes(m.type)) this.street(m); else if (m.type === 'punch') { const heavy = !!m.heavy, blocked = !!m.blocked; this.fx.burst(m.x, m.y, m.z, blocked ? 10 : heavy ? 24 : 14, blocked ? [0xd8d0e0, 0xffffff] : heavy ? [0xffd21f, 0xff7a2a, 0xffffff] : [0xffffff, 0xffc9dc], blocked ? 4 : heavy ? 9 : 6, 0.55, 8); if (this.settings.fightCam !== 'standard') this.humans.forEach((h, idx) => { if (h.id === m.id || Math.hypot(h.x - m.x, h.z - m.z) < 4) this.eyes[idx].shake = Math.max(this.eyes[idx].shake ?? 0, heavy ? 0.9 : blocked ? 0.25 : 0.42); }); } else if (m.type === 'parry') { this.fx.burst(m.x, m.y, m.z, 20, [0x7ff5c0, 0xffd21f, 0xffffff], 8, 0.5, 4); if (this.settings.fightCam !== 'standard') this.humans.forEach((h, idx) => { if (h.id === m.id) this.eyes[idx].shake = Math.max(this.eyes[idx].shake ?? 0, 0.55); }); } else if (m.type === 'slam') { this.warMark({ ...m, type: 'blast', small: true }); this.fx.burst(m.x, m.y, m.z, 28, [0xc9a88a, 0xffffff, 0xff9a3d], 10, 0.75, 10); if (this.settings.fightCam !== 'standard') this.humans.forEach((h, idx) => { if (h.id === m.id || Math.hypot(h.x - m.x, h.z - m.z) < 6) this.eyes[idx].shake = Math.max(this.eyes[idx].shake ?? 0, 1.15); }); } else if (m.type === 'thud') { this.warMark({ ...m, type: 'blast', small: true }); this.fx.burst(m.x, 1.1, m.z, 22, [0xffffff, 0xff7a2a], 9, 0.8, 12); } else if (['bang', 'trace', 'plume', 'gone', 'blast', 'flash', 'ark', 'fine'].includes(m.type)) this.shots(m); else if (POOF[m.type]) { this.heardMark(m); const [n, c, v] = POOF[m.type]; this.fx.burst(m.x, m.y, m.z, n, c, v, 0.7, 4); if (m.type === 'ding' || m.type === 'job') this.set.mark?.(m); } else rest.push(m); } super.marks(rest); }
  /** Voices and thumps from the street, quieter the further away. */
  street(m) { const [i, g] = this.ears(m); if (g < 0.12) return; if (m.type === 'honk') return this.audio.honk?.(m.who >= 0 && m.who < 4 ? m.who : i); if (m.type === 'bowled') { this.audio.squawk?.(i, g, m.i, false, m.voice); this.fx.burst(m.x, m.y, m.z, 16, [0xffffff, 0xffc9dc], 5, 1, 3); } else for (let k = 0; k < (m.type === 'chirp' ? 7 : 2); k++) setTimeout(() => this.audio.chatter?.({ voice: m.voice }), k * 95); }
  /** Gunfire and what comes of it. */
  shots(m) { this.trouble?.(m); if (m.type === 'fine') return this.open.push(m); if (m.type === 'trace') { if (m.wall) this.warMark({ type: 'chip', x: m.to[0], y: m.to[1], z: m.to[2], nx: 0, ny: 1, nz: 0 }); return; } if (m.type === 'plume') return this.warMark({ ...m, type: 'feather' }); if (m.type === 'gone') { if (m.quiet) return; this.warMark({ ...m, type: 'poof', id: -1 }); if (!this.gore) this.fx.burst(m.x, m.y, m.z, 24, [m.color, 0xffffff], 7, 1.1, 4); const [i, g] = this.ears(m); if (g > 0.08) this.audio.squawk?.(i, g ** 0.7, m.n, m.burst, m.voice ?? 0); return; } if (m.type === 'ark') return; if (m.type === 'flash') this.fx.burst(m.x, m.y, m.z, 60, [0xff3f97, 0x35c4ff, 0xffd21f, 0xffffff], 14, 1.2, 4); this.warMark(m); }
  /** What the birds around you are saying, and who the nearest one is. */
  chatter(b, at, k, g, X, W) { const H = this.hud, S = this.sim, say = (S.cops ?? []).filter((c) => c.say && c.st !== 'gone').map((c) => [Math.hypot(c.x - b.x, c.z - b.z), -1, this.crowd.where(`c${c.id}`), c]).filter((o) => o[2] && o[0] < 34); let best = null; for (const [, i] of this.folkSeen ?? []) { const D = this.crowd.where(i); if (!D) continue; const d = Math.hypot(D.x - b.x, D.z - b.z), w = S.wild[i]; if (d > 26) continue; if (w?.say) say.push([d, i, D, w]); else if (d < 6.5 && b.speed < 8 && (!best || d < best[0])) best = [d, i, D]; }
    for (const [d, , D, w] of say.sort((a, c) => a[0] - c[0]).slice(0, 5)) { const q = at(D.x, D.y + 4.3, D.z); if (!q) continue; const z = clamp(23 - d * 0.35, 13, 21) * k, tall = w.st === 'chat'; H.text('', 0, 0, z); const words = w.say.split(' '), rows = ['']; for (const t of words) { const r = rows.at(-1); if (r && g.measureText(`${r} ${t}`).width > (tall ? 330 : 210) * k) rows.push(t); else rows[rows.length - 1] = r ? `${r} ${t}` : t; } const bw = Math.max(...rows.map((r) => g.measureText(r).width)) + 22 * k, bh = rows.length * z * 1.2 + 12 * k, x = clamp(q[0], X + bw / 2 + 6, X + W - bw / 2 - 6), y = q[1] - bh; g.globalAlpha = 0.95; g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 2.5 * k; g.beginPath(); g.roundRect(x - bw / 2, y, bw, bh, 12 * k); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 6 * k, y + bh - 1); g.lineTo(x + 6 * k, y + bh - 1); g.lineTo(q[0], y + bh + 9 * k); g.fill(); g.globalAlpha = 1; g.fillStyle = INK; g.textAlign = 'center'; rows.forEach((r, j) => g.fillText(r, x, y + 6 * k + (j + 0.85) * z * 1.2)); g.textAlign = 'left'; }
    if (best && !say.some((o) => o[0] < 9)) { const q = at(best[2].x, best[2].y + 4.4, best[2].z); if (q) { H.text(theFolk()[best[1]].name, q[0], q[1] - 15 * k, 15 * k, { align: 'center' }); H.text(doingOf(S, best[1]), q[0], q[1] + 2 * k, 13 * k, { align: 'center', color: '#ffd98a' }); } }
  }
  tick(dt, time, players, live) {
    useWorld(this.place.id);   /* the streets everybody asks about from here on are these */
    const F0 = this.finder; if (F0 && !this.parked) { players = F0.buttons(players, dt, live); F0.follow(live ? dt : 0); if (F0.all && !this.wire) live = false; }   // with everybody looking at the map, the city waits
    if (this.place.city && !this.wire?.guest) {
      const pvp = pvpRules(this.settings);
      if (pvp?.guns !== this.sim.pvp?.guns || pvp?.melee !== this.sim.pvp?.melee) this.sim.pvp = pvp;
      const pm = this.settings.police ?? 'on', ai = this.settings.brawlAI ?? 'standard';
      if (this.sim.policeMode !== pm) this.sim.policeMode = pm;
      if (this.sim.brawlAI !== ai) this.sim.brawlAI = ai;
    }
    players = this.patient(this.pointing(players, dt)); super.tick(dt, time, players, live); if (this.den && !this.parked) visit(this.den, this.humans.map((b) => this.view[b.id]), live ? this.audio : null, dt, time); if (!this.parked) TRIP.uGray.value = this.gray; if (live) this.hello = Math.max(0, this.hello - dt); if (live && !this.parked && this.sim.sky && (this.chopT = (this.chopT ?? 0) - dt) <= 0) { this.chopT = 0.095; const [i, g] = this.ears(this.sim.sky); this.audio.war?.(i, 'chop', Math.min(0.5, g * 1.6)); } const out = this.humans.find((b) => b.act && b.z > farOf(this.place)), away = out ? (out.act.id === 'lagoon' ? 1196 : out.z) : 0; this.sky.position.z = out && out.z > 600 ? out.z : 0; this.sky.position.x = this.sky.position.z ? out.x : 0; this.sun.target.position.set(0, 0, away + 4); this.sun.position.set(-16, 44, away - 16);
    // RDR2-style full-body procedural melee animation layer: stance, guard, contextual strikes, slip/weave, and directional hit-react.
    if (this.place.city) for (const b of this.sim.birds) {
      const B = b.brawl, sw = b.swing;
      if (!sw && !B?.guard && !B?.slip && !B?.recoil && !B?.engaged) continue;
      const m = this.models[b.id], now = this.sim.time;
      const bob = Math.sin(now * 6.2 + b.id * 1.3);
      // 1. Engaged / Guard boxing stance (crouch, bladed shoulders, chin tuck, raised guard wings)
      const stance = B?.guard ? 1 : sw ? 0.9 : B?.engaged ? 0.65 : 0;
      if (stance > 0.01) {
        const crouch = (B?.guard ? 0.16 : 0.09) * stance + bob * 0.025 * stance;
        m.body.position.y -= crouch;
        m.body.rotation.x += (B?.guard ? 0.18 : 0.11) * stance;
        m.body.rotation.y += (b.arm?.hand || 1) * 0.16 * stance;
        m.head.rotation.x += (B?.guard ? 0.22 : 0.12) * stance;
        for (const { g, side } of m.wings) {
          const raise = B?.guard ? 1 : stance * 0.82;
          g.rotation.set(0.32 * raise + bob * 0.04, -side * (2.15 * raise), side * (B?.guard ? -0.18 : 0.08));
          g.scale.z = 1 + (B?.guard ? 0.12 : 0.05);
        }
      }
      // 2. Active contextual strike choreography (jab, cross, hook, uppercut, haymaker, counter)
      if (sw) {
        const t = now - sw.at, mv = sw.move ?? 'jab', side = sw.side;
        const { wind, ext, follow } = swingPhase(t, mv);
        const guard = Math.sin(Math.PI * clamp(t / (sw.dur ?? SWING), 0, 1));
        if (mv === 'uppercut') {
          m.body.position.y -= wind * 0.26 - ext * 0.14;
          m.body.rotation.x += wind * 0.24 - ext * 0.34;
          m.body.rotation.y += side * (wind * 0.28 - ext * 0.38);
          m.head.rotation.x -= ext * 0.18;
        } else if (mv === 'hook' || mv === 'counter') {
          m.body.rotation.y += side * (wind * 0.36 - ext * 0.56 - follow * 0.15);
          m.body.rotation.x += ext * 0.16;
          m.lean.rotation.z -= side * ext * 0.14;
          m.head.rotation.y += side * ext * 0.18;
        } else if (mv === 'haymaker') {
          m.body.position.y -= wind * 0.16;
          m.body.rotation.y += side * (wind * 0.58 - ext * 0.72 - follow * 0.2);
          m.body.rotation.x += -wind * 0.18 + ext * 0.32;
          m.lean.rotation.z -= side * (ext * 0.22 - wind * 0.12);
          m.head.rotation.y += side * ext * 0.24;
        } else if (mv === 'cross') {
          m.body.rotation.y += side * (wind * 0.22 - ext * 0.42);
          m.body.rotation.x += ext * 0.18;
        } else {
          m.body.rotation.y -= side * ext * 0.26;
        }
        for (const { g, side: s0 } of m.wings) {
          const act = s0 === side;
          if (!act) {
            // Non-striking wing stays tight in protective guard
            g.rotation.set(0.28 * guard, -s0 * (2.15 * guard), -s0 * 0.1);
            g.scale.z = 1.05;
            continue;
          }
          if (mv === 'uppercut') {
            g.rotation.set(0.75 * wind - 1.15 * ext, -s0 * (1.85 * guard + 0.75 * ext), s0 * (0.28 - ext * 0.38));
            g.scale.z = 1 + ext * 0.62;
          } else if (mv === 'hook' || mv === 'counter') {
            g.rotation.set(0.14 * guard, -s0 * (1.65 * guard - 0.65 * wind + 1.55 * ext), s0 * (0.45 * ext - 0.2 * wind));
            g.scale.z = 1 + ext * 0.64;
          } else if (mv === 'haymaker') {
            g.rotation.set(-0.22 * wind + 0.35 * ext, -s0 * (1.5 * guard - 0.95 * wind + 1.85 * ext), s0 * (0.58 * ext - 0.35 * wind));
            g.scale.z = 1 + ext * 0.78;
          } else {
            g.rotation.set(0.18 * guard, -s0 * (2.04 * guard - 0.28 * wind + (mv === 'cross' ? 1.38 : 1.19) * ext), s0 * 0.12);
            g.scale.z = 1 + ext * (mv === 'cross' ? 0.62 : 0.52);
          }
        }
      }
      // 3. Slip / Weave dodge lean
      if (B?.slip && now < B.slip.until) {
        const u = Math.sin(Math.PI * clamp((now - B.slip.at) / (B.slip.until - B.slip.at), 0, 1));
        m.body.position.y -= u * 0.24;
        m.lean.rotation.z -= B.slip.dir * u * 0.38;
        m.body.rotation.y += B.slip.dir * u * 0.24;
        m.head.rotation.z += B.slip.dir * u * 0.22;
      }
      // 4. Directional hit-react / stagger recoil
      if (B?.recoil && now < B.recoil.until) {
        const u = Math.sin(Math.PI * clamp((now - B.recoil.at) / (B.recoil.until - B.recoil.at), 0, 1)) * (B.recoil.power ?? 0.8);
        const r = B.recoil;
        if (r.kind === 'uppercut') {
          m.body.rotation.x -= u * 0.42;
          m.head.rotation.x -= u * 0.65;
        } else if (r.kind === 'block') {
          m.body.rotation.x -= u * 0.16;
          m.body.rotation.y -= r.side * u * 0.14;
        } else {
          m.body.rotation.x -= u * 0.28;
          m.body.rotation.y -= (r.side || 1) * u * 0.32;
          m.lean.rotation.z += (r.side || 1) * u * 0.18;
          m.head.rotation.y -= (r.side || 1) * u * 0.55;
          m.head.rotation.x -= u * 0.25;
        }
      }
    }
    this.sim.folk.forEach((n, i) => {
      const F = this.folk[i], k = Math.min(1, dt * 14), x = lerp(F.x, n.x, k), z = lerp(F.z, n.z, k); F.y = lerp(F.y, n.y, k); const turn = wrapAngle(n.psi - F.psi) * k; F.psi += turn; F.x = x; F.z = z;
      F.m.pose({ ...calm, x, y: F.y, z, psi: F.psi, speed: n.speed * 1.7, fwd: n.speed, stride: n.stride, yawRate: clamp(turn / Math.max(dt, 1e-3), -3, 3) * 0.4, airTime: 0, boosting: false }, dt, this.time + i * 1.7, n.mood ?? undefined);
      const b = n.busy >= 0 ? this.sim.birds[n.busy] : null, T = b?.talk, on = T && !T.lines[T.i]?.startsWith('>') && this.said[b.id].line?.ready && (!this.said[b.id].line.done || this.audio.talking?.(b.id)) ? 1 : 0; F.talk = damp(F.talk, on, 12, dt); if (F.talk > 0.01) { const h = F.m.head; h.rotation.x += F.talk * (0.1 * Math.sin(this.time * 13) + 0.05 * Math.sin(this.time * 7.3)); h.rotation.y += F.talk * 0.12 * Math.sin(this.time * 2.9); }
    });
    if (this.rooms) this.roomMusic(live && !this.parked); if (this.rooms && !this.parked) { this.rooms.tick(dt, this.sim.time, this.sim, this.humans); this.sim.birds.forEach((b, i) => { const m = this.models[i], Q = inside(b) ? b.seat : null; this.wearing(b, m, i); if (!!m.sat !== !!Q) { m.sat = !!Q; for (const l of m.legs) { for (const n of LEG) if (l[n]) l[n].visible = !Q; l.bands?.forEach((q) => { q.visible = !Q; }); } if (!Q) m.root.rotation.set(0, b.psi, 0); } if (Q) { m.root.rotation.order = 'YXZ'; if (Q.lie) { m.root.position.set(Q.x + Math.sin(Q.a) * 2.1, Q.y + 0.72, Q.z + Math.cos(Q.a) * 2.1); m.root.rotation.set(-Math.PI / 2, Q.a, 0); } else { m.root.position.set(Q.x, Q.y - SIT, Q.z); m.root.rotation.set(0, Q.a, 0); } this.discs[i].visible = false; } }); }
    for (const b of this.sim.birds) { const W = this.said[b.id], T = b.talk, key = T ? `${T.n}/${T.c}/${T.i}/${T.lines[T.i]}` : null; W.t = T ? W.t + dt : 0; if (key !== W.key) { if (T?.bond && this.knows) delete this.knows[b.id]; W.key = key; W.at = 0; W.eat = false; W.voicing = false; const line = (W.line = T ? new Line(T.lines[T.i]) : null), begin = (secs) => line?.start(secs); if (!this.humans.includes(b)) begin(); if (T?.bond?.film && T.i === 0 && this.humans.includes(b)) this.audio.fx?.('spotlight'); if (this.humans.includes(b)) { const id = T?.say?.[T.i]; const text = T?.lines[T.i], own = T?.bond && !text.startsWith('>') && this.voicesOf?.on, old = () => { if (id) { if (!this.audio.say?.(id, { who: b.id, rate: T.bond?.rate, then: begin })) begin(); this.audio.fetchLine?.(T.say[T.i + 1]); } else if (T?.live) { const m = this.audio.mumble?.(`live/${text}`, 'x-side', text); if (!m || !this.audio.say?.(m, { who: b.id, rate: T.bond?.rate, then: begin })) begin(); } else begin(); }; if (own) { W.voicing = true; this.audio.hush?.(b.id); this.voicesOf.say(T.bond, T.who.name, text, { who: b.id, still: () => W.line === line && !!b.talk, otherwise: () => { W.voicing = false; old(); }, started: begin }); const on = T.lines[T.i + 1]; if (on && !on.startsWith('>')) this.voicesOf.ahead(T.bond, T.who.name, on); } else if (id || (T?.live && !text.startsWith('>'))) old(); else { this.audio.hush?.(b.id); begin(); } } } if (T) { W.at = (W.at ?? 0) + dt; W.line.tick(dt, W.voicing ? Infinity : undefined); } }
  }
  panes(split, dt, w, h) { useWorld(this.place.id); const ps = super.panes(split, dt, w, h); for (const m of this.models) m.lots ??= fuse(m.root); const shown = this.models.map((m) => m.root.visible); return ps.map((p) => { const was = p.before; return { ...p, before: () => { was(); this.humans.forEach((q) => { const m = this.models[q.id]; m.root.visible = shown[q.id] && !(q.id === p.seat?.id && this.inTheWay(q, p.camera)); }); const v = this.view[p.seat?.id], S0 = p.seat && this.sim.birds[p.seat.id], IN = S0 && inside(S0); if (this.rooms) this.light(S0, v); if (this.far) this.far.visible = !IN && (!v || v.z < farOf(this.place)); if (v && v.z < farOf(this.place)) { const X = Math.round(v.x / 6) * 6, Z = Math.round(v.z / 6) * 6; if (this.place.city) { this.sky.position.set(v.x, 0, v.z); this.sky.updateMatrixWorld(); } this.sun.target.position.set(X, 0, Z); this.sun.position.set(X - 16, 44, Z - 16); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld(); } if (v) seeTo(p.camera, v.x, v.y + 2, v.z); if (this.thin && !IN) thinOut(this.thin, p.camera, p.h); const c = p.camera.position, n = this.folk.length; for (let i = 0; i < n; i++) { const F = this.folk[i]; const d = Math.hypot(F.x - c.x, F.z - c.z); if ((F.m.root.visible = d < 52 && d > 1.6 && !(v && !IN && !S0?.talk && covers(c, v, F, this.sim.folk[i].small ? 2.9 : 4.6)))) { F.m.lots ??= fuse(F.m.root); thinBird(F.m, d, p.camera, p.h); } } } }; }); }
  /** The light of the street, or of the room this camera is in. */
  light(b, v) { const R = b && inside(b) ? roomOf(this.sim, b) : null; if (!R && !this.dimmed) return; this.dimmed = !!R; const M = R && this.moodAt(v.x, v.z), snow = (this.flurry ??= this.scene.getObjectByName('flurry')); if (snow) snow.visible = !R; this.sun.intensity = this.noon[0] * (R ? 0.42 * M[2] : 1); if (R) this.sun.color.set('#ffdcb0'); else this.sun.color.copy(this.noon[1]); for (const [o, n, c, d] of this.lamps) { o.intensity = n * (R ? 1.25 * (0.35 + 0.65 * M[2]) : 1); if (R) { o.color.set(M[1]); o.groundColor?.set(M[0]); } else { o.color.copy(c); if (d) o.groundColor.copy(d); } } }
  /** With everybody at this screen indoors, the street's song makes room for the music in there. */
  roomMusic(live) { const L = this.humans, A = this.sounds ?? this.audio, all = L.length > 0 && L.every(inside), on = live && all && this.settings.music !== 'off' && this.settings.sound !== false; if (all && !this.radio) (this.radio = new ParkRadio(A)).load(); if (!this.radio) return; A.aside?.(all && !this.parked); this.radio.frame(all ? together(L.map((b) => [{ id: `room:${roomTune(this.sim, roomOf(this.sim, b))}`, key: roomTune(this.sim, roomOf(this.sim, b)), vol: 0.7, dull: 0 }])) : [], on, {}); }
  redress(i, ...more) { if (this.models?.[i]) undress(this.models[i]); super.redress(i, ...more); }
  /** Is a player's own bird between the camera and what it is looking at? Then that player does not see it. */
  inTheWay(b, cam) { const v = this.view[b.id], E = this.eyes[this.humans.indexOf(b)]; if (b.pick || b.seat || b.game) return false; if (b.act || b.talk || b.rod) return false; const d = Math.hypot(v.x - cam.position.x, v.y + 1.7 - cam.position.y, v.z - cam.position.z); if (d < 1.9) return true; if (!(b.arm?.aim > 0.3 || (E?.gun > 0.95 && Math.abs(b.arm?.sx ?? 1) < 0.6))) return false; for (const up of [1, 2.2, 3.1]) { v3.set(v.x, v.y + up, v.z).project(cam); if (v3.z < 1 && Math.abs(v3.x * cam.aspect) < 0.2 && Math.abs(v3.y) < 0.9) return true; } return false; }
  blocked(x, y, z) { if (this.place.city && z < farOf(this.place) && cityBlocks(x, y, z)) return true; const X = z > farOf(this.place) ? actOf(this.sim) : null; if (X?.tall?.(this.sim, x, y, z)) return true; if (X?.floor?.(this.sim, x, z, 0) < -50) return false; if (y < 0.35) return true; if (X) return !!X.tall?.(this.sim, x, y, z); for (const o of this.sim.solids) if (o.h > y && o.from < y && (o.hz ? Math.abs(x - o.x) < o.hx + 0.35 && Math.abs(z - o.z) < o.hz + 0.35 : Math.hypot(x - o.x, z - o.z) < o.hx + 0.35)) return true; return false; }
  aim(cam, k, seat, aspect, dt) {
    if (this.rooms) { const D = (cam.userData.usual ??= [cam.near, cam.far]), Q = this.sim.birds[seat.id]; if (inside(Q)) { this.eyes[k].was = 'room'; return this.aimIn(cam, k, Q, aspect, dt); } if (cam.near !== D[0] || cam.far !== D[1]) { [cam.near, cam.far] = D; this.eyes[k].on = false; } }
    const E = this.eyes[k], v = this.view[seat.id], b = this.sim.birds[seat.id], tall = Math.max(1, 1.25 / aspect); let tx = v.x, ty = v.y + 2.7, tz = v.z, yaw = v.view, tilt = v.tilt, back = 8.4 * tall, side = 0;
    if (b.talk) { const n = b.talk.who, d = Math.atan2(n.x - v.x, n.z - v.z); tx = (v.x + n.x) / 2; tz = (v.z + n.z) / 2; ty = Math.max(v.y, n.y) + 2.1; E.talkSide ??= wrapAngle(v.view - d) > 0 ? 1 : -1; yaw = d + E.talkSide * 0.85; tilt = 0.17; back = 7 * tall; side = 0; } else E.talkSide = null;
    if (b.rod) { const r = b.rod; tx = lerp(v.x, r.x, 0.45); tz = lerp(v.z, r.z, 0.45); ty = 1; tilt = 0.6; back = 11.5 * tall; }
    const gun = armed(b) && !b.race && !b.talk && !b.rod && !b.act; E.gun = damp(E.gun ?? 0, gun ? 1 : 0, 9, dt); const aimed = gun ? b.arm.aim : 0; if (E.gun > 0.01) { const sx = 1.75 * (b.arm.sx ?? 1) * E.gun; tx -= Math.cos(yaw) * sx; tz += Math.sin(yaw) * sx; ty += 0.35 * E.gun; back = lerp(back, (5.4 - 2.2 * aimed) * tall, E.gun); }
    const brawl = this.settings.fightCam !== 'standard' && !gun && !b.race && !b.talk && !b.rod && !b.act && (b.brawl?.engaged || b.brawl?.guard || !!b.swing); E.brawl = damp(E.brawl ?? 0, brawl ? 1 : 0, 6, dt); if (E.brawl > 0.01) { const sx = 0.72 * E.brawl; tx -= Math.cos(yaw) * sx; tz += Math.sin(yaw) * sx; ty -= 0.16 * E.brawl; back = lerp(back, 5.7 * tall, E.brawl); }
    if (b.race) { E.roadT = damp(E.roadT ?? 0, 1, 5, dt); if (b.race.back) yaw += Math.PI; } else E.roadT = damp(E.roadT ?? 0, 0, 4, dt); back = lerp(back, (b.race?.boosting ? 9 : 8.3) * tall, E.roadT); ty -= 0.35 * E.roadT; E.rush = damp(E.rush ?? 0, b.race ? 13 * clamp(b.speed / 48, 0, 1.2) + (b.race.boosting ? 11 : 0) : 0, b.race?.boosting ? 8 : 3, dt);
    if (!b.talk) E.talk = null; if (b.talk?.bond) { // a real talk is seen from beside you, with whoever it is on the left and the words on the right. An entrance starts further off, lower and tighter
      const n = this.folk[b.talk.n] ?? b.talk.who, film = this.filming(b), t = this.said[b.id].at ?? 0, wide = aspect > 1.05, h = Math.tan((film ? 19 : 21) * Math.PI / 180), d0 = Math.atan2(v.x - n.x, v.z - n.z); let far = film ? 6.6 - 2 * clamp(t / 2.6, 0, 1) ** 0.6 : wide ? 5.6 : 6.4, y = film ? 0.9 + 0.6 * clamp(t / 3, 0, 1) : 2.7; if (E.talk !== b.talk.who) { const F = b.talk.c >= 0 ? theFolk()[b.talk.c] : null, O = F && lookOfFolk(F); E.grow = O ? Math.max(1, (F.size * (3.8 + 1.5 * (O.neck - 1) + 1.2 * (O.leg - 1))) / 3.7) : 1; } far *= E.grow; y *= E.grow;
      const at = (a) => { const d = d0 + a * (film ? 1.08 - 0.03 * Math.min(4, t) : 1); return { d, p: [n.x + Math.sin(d) * far, (n.y ?? 0) + y, n.z + Math.cos(d) * far] }; }, inWay = ({ d, p }) => { if (this.blocked(...p)) return true; const sx = Math.sin(d), sz = Math.cos(d); return [...this.sim.birds, ...this.sim.folk].some((o) => { if (o === this.sim.folk[b.talk.n]) return false; const dx = o.x - n.x, dz = o.z - n.z, u = dx * sx + dz * sz; return u > 0.8 && u < far + 1.2 && Math.abs(dx * sz - dz * sx) < 1.35; }); };
      if (E.talk !== b.talk.who) { E.talk = b.talk.who; E.side = [-0.85, 0.85, -1.2, 1.2, -1.6, 1.6, -0.5, 0.5, -2, 2].find((a) => !inWay(at(a))) ?? null; } const q = E.side === null ? null : at(E.side);
      if (q) { const { d, p } = q, off = wide ? h * aspect * far * 0.42 : 0; E.on = false; cam.up.set(0, 1, 0); cam.aspect = aspect; cam.fov = film ? 38 : 42; cam.position.set(...p); cam.lookAt(n.x + Math.cos(d) * off, (n.y ?? 0) + (film ? 2.35 : wide ? 1.9 : 1.5) * E.grow, n.z - Math.sin(d) * off); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1; return; }
    }
    cam.up.set(0, 1, 0); const own = funEye(this.sim, b), who = own ? `fun${b.job.i}` : b.act?.id ?? '', still = own ?? (b.act && ACTS[b.act.id].eye(v)); if (still?.p) { const q = E.was === who ? 1 - Math.exp(-(still.k ?? 7) * dt) : 1, L = still.l; E.was = who; E.on = false; E.eye ??= new THREE.Vector3(); E.to ??= new THREE.Vector3(); E.eye.lerp(v3.set(L[0] + (still.p[0] - L[0]) * tall, L[1] + (still.p[1] - L[1]) * tall, L[2] + (still.p[2] - L[2]) * tall), q); E.to.lerp(v3.set(...L), q); cam.aspect = aspect; cam.fov = still.fov; cam.position.copy(E.eye); if (still.up) cam.up.set(...still.up); cam.lookAt(E.to); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1; return; }
    if (b.ride && b.ride.k !== 'own') { back = (b.ride.k === 'zip' ? 10 : 9) * tall; ty += 0.6; } if (b.act) { const e = ACTS[b.act.id].eye(b); yaw = e.yaw ?? yaw; back = e.back * tall; ty = v.y + (b.act.id === 'marsh' ? 1.5 : 2.7) + e.up; tilt = e.tilt ?? tilt; } if (E.was !== (b.act?.id ?? '')) { E.was = b.act?.id ?? ''; E.on = false; }
    if (!E.on) { E.yaw = yaw; E.tilt = tilt; E.p.set(tx, ty, tz); E.back = back; E.on = true; } const q = 1 - Math.exp(-(b.talk || b.rod ? 5 : gun ? 60 : 16) * dt); E.yaw += wrapAngle(yaw - E.yaw) * q; E.tilt = lerp(E.tilt, tilt, q); const near = b.race || E.gun > 0.9 ? 1 : 1 - Math.exp(-(14 + 40 * (E.roadT ?? 0)) * dt); E.p.x = lerp(E.p.x, tx, near); E.p.z = lerp(E.p.z, tz, near); E.p.y = lerp(E.p.y, ty, 1 - Math.exp(-(gun ? 40 : 8) * dt));
    const s = Math.sin(E.yaw), c = Math.cos(E.yaw), ct = Math.cos(E.tilt), st = Math.sin(E.tilt); let free = 1.6; for (; free < back; free += 0.35) if (this.blocked(E.p.x - s * ct * free, E.p.y + st * free, E.p.z - c * ct * free)) break; free = Math.min(free, back); E.back = damp(E.back, free, free < E.back ? 22 : 4, dt); void side;
    cam.aspect = aspect; cam.fov = lerp((aspect > 2.4 ? 44 : 56) + (E.rush ?? 0), GUNS[RACK[b.arm?.i ?? 0]].fov * (aspect > 2.4 ? 0.8 : 1), aimed); if (E.shake > 0.01) { E.shake = damp(E.shake, 0, 5, dt); E.p.x += Math.sin(this.time * 47) * E.shake * 0.12; E.p.y += Math.sin(this.time * 53) * E.shake * 0.12; } cam.position.set(E.p.x - s * ct * E.back, E.p.y + st * E.back, E.p.z - c * ct * E.back); const wet = b.act && ACTS[b.act.id].sea; if (wet) cam.position.y = Math.max(cam.position.y, wet(this.sim, cam.position.x, cam.position.z) + 3); cam.lookAt(E.p); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1;
  }
  /** Beside the little map: what the held button does now, that this is safe ground, and how cover works. */
  mode(b, X, Y, W, HH, k) {
    if (b.race) HH -= 72 * k; else if (b.near || b.hold) HH -= 50 * k; /* above the button in the middle, never behind it */ const H = this.hud, x = X + 176 * k, L = [], glass = H.glass, tri = this.key(b, 'Triangle', ['C', 'M']), r1 = this.key(b, 'R1', ['G', ']']); this.held ??= {}; const n = (this.held[b.id] = (this.held[b.id] ?? 0) + 1);
    if (!glass && !b.job && !b.arm?.out) L.push([`Hold ${tri}: ${b.walk ? 'race mode' : 'walking mode'}`, b.walk ? '#ffd21f' : '#7ff5c0']); if (!glass && n < 1500 && !b.arm?.out) L.push([`${this.key(b, 'Share', ['V', 'N'])}: map and GPS`, '#e2c4ff']);
    if (glass) { if (this.sim.time % 0.5 < 0.25) b.byCover = !b.race && b.grounded && !!findCover(this.sim, b); } else if (b.cover) L.push([b.arm.out ? `${this.key(b, 'L2', ['Q', ','])}: lean out   ${r1}: leave cover` : `${r1}: leave cover`, '#7ff5c0']); else if (!b.race && b.grounded && this.sim.time % 0.5 < 0.25 ? (b.byCover = !!findCover(this.sim, b)) : b.byCover && !b.race) L.push([`${r1}: take cover`, '#7ff5c0']);
    if (inSafe(b)) L.push([starsOf(b) ? 'Safe zone: they cannot touch you here' : 'Safe zone', '#7ff5c0']); if (b.triT > 0.12 && !b.triDone) { const g = H.g, w = 120 * k; g.fillStyle = INK; g.fillRect(x - 2, Y + HH - 30 * k - L.length * 19 * k - 2, w + 4, 8 * k + 4); g.fillStyle = '#ffd21f'; g.fillRect(x, Y + HH - 30 * k - L.length * 19 * k, w * Math.min(1, b.triT / HOLD), 8 * k); }
    L.forEach(([t, c], i) => H.text(t, x, Y + HH - (18 + i * 19) * k, 15 * k, { color: c }));
  }
  /** Is this pane showing somebody's entrance? */
  filming(b) { return cinema.on && !!b.talk?.bond?.film && b.talk.i === 0; }
  /** Which button that is, for whoever is holding whatever. */
  key(b, pad, keys) { const s = this.input.slots[b.human]; return s?.index >= 0 ? padWords(pad, familyOf(s.id)) : keys[this.input.layouts()[b.human]] ?? keys[0]; }
  draw(ps, dt, quiet) {
    const H = this.hud, g = H.g, { w, h } = H, S = this.sim; if (quiet) return borders();
    ps.forEach((p) => {
      const X = p.x * w, Y = (1 - p.y - p.h) * h, W = p.w * w, HH = p.h * h, k = clamp(Math.min(W / 760, HH / 420), 0.6, 1.35) * (H.size ?? 1), b = p.seat, m = 16 * k; g.save(); g.beginPath(); g.rect(X, Y, W, HH); g.clip();
      const at = (x, y, z) => { v3.set(x, y, z).project(p.camera); return v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05 ? null : [X + ((v3.x + 1) / 2) * W, Y + ((1 - v3.y) / 2) * HH]; };
      { const IN = inside(b) ? roomOf(S, b) : null, F = (this.blink ??= [])[b.human] ??= { on: null, t: 0 }; if (F.on !== (IN?.i ?? null)) { F.on = IN?.i ?? null; F.t = 0.6; } const dark = () => { if (F.t > 0) { F.t -= dt; g.globalAlpha = clamp(F.t / 0.4, 0, 1); g.fillStyle = '#0a0418'; g.fillRect(X, Y, W, HH); g.globalAlpha = 1; } };
        if (IN) { this.within(b, IN, at, X, Y, W, HH, k, dt); dark(); g.restore(); return; } if (this.rooms && b.told) this.roomWords(b, X, Y, W, HH, k, null, dt, '', '', () => {}); dark(); }
      if (b.act) { this.show(b, X, Y, W, HH, k); g.restore(); return; }
      if (!b.talk && !b.rod && this.hello < 1) { // signs over the useful places, names over whoever is close
        const things = (S.place.things ?? []).filter((T) => T.k !== 'zip' && T.k !== 'snack' && b.job?.i !== T.i && (T.k !== 'seat' || T.wheel) && Math.hypot(T.x - b.x, T.z - b.z) < 34).map((T) => ['thing', [T.x, T.z], T.name, S.done.includes(T.i), (T.y ?? 0) + 4.6]); const signs = [['board', S.place.spots.board], ['fish', [S.pool.x, S.pool.z]], ['court', [S.place.hoop.x, S.place.hoop.z]], ...(actOf(S) ? [['act', actOf(S).at]] : []), ...things, ...S.folk.filter((n) => n.src?.shop || n.src?.buys).map((n) => [n.src.shop ?? 'sell', [n.x, n.z]])].map(([id, [x, z], name, won, up]) => ({ id, name: name ?? NAMES[id], ink: won ? '#a8b0c0' : ICON[id], d: Math.hypot(x - b.x, z - b.z), q: at(x, id === 'court' ? 8.2 : up ?? 5.4, z) })).filter((o) => o.q && o.d > 5 && (o.id === 'thing' || o.d < 60)).sort((o, p) => o.d - p.d), put = [];
        for (const o of signs) { // the nearest keeps its place, the ones behind it move up
          const z1 = clamp(24 - o.d * 0.22, 14, 22) * k; H.text('', 0, 0, z1); const half = g.measureText(o.name).width / 2 + 6 * k, x = clamp(o.q[0], X + half, X + W - half); const edge = x - half < X + 440 * k || x + half > X + W - 130 * k ? Y + 72 * k : Y + 16 * k; let y = Math.max(o.q[1], edge); for (const u of put) if (Math.abs(u.x - x) < u.half + half && Math.abs(u.y - y) < z1 * 1.9) y = u.y - z1 * 1.9; if (y < edge) continue; put.push({ x, y, half }); H.text(o.name, x, y, z1, { align: 'center', color: o.ink }); H.text('▼', x, y + z1 * 0.85, z1 * 0.65, { align: 'center', color: o.ink });
        }
        S.folk.forEach((n, i) => { const F = this.folk[i], d = Math.hypot(F.x - b.x, F.z - b.z); if (d > 9) return; const q = at(F.x, F.y + (n.small ? 2.8 : 4.3), F.z); if (q) H.text(n.name, q[0], q[1], 15 * k, { align: 'center', color: n.rival ? '#ff9a8a' : CREAM }); });
        apart(this.view.flatMap((v) => { const q = v.id !== b.id && at(v.x, v.y + 4.4, v.z); return q ? [[S.birds[v.id], ...q]] : []; }), (o) => o.name.length * 11 * k, 20 * k).forEach(([o, x, y]) => H.text(o.name, x, y, 18 * k, { align: 'center', color: o.color }));
      }
      if (S.place.city && !b.talk && !b.rod) this.chatter(b, at, k, g, X, W); const P = S.place; if (this.hello > 0) { g.globalAlpha = Math.min(1, this.hello); H.text(P.name, X + W / 2, Y + HH * 0.2, 46 * k, { align: 'center', color: '#ffd21f' }); H.text(P.sub, X + W / 2, Y + HH * 0.2 + 28 * k, 19 * k, { align: 'center' }); g.globalAlpha = 1; }
      const all = P.things?.length ?? 0; const score = [`Feathers ${S.found.length} of 5`, ...(all ? [`Things to do ${S.done.length} of ${all}`, `Shrimps ${S.got.length} of ${P.shrimps.length}`] : []), ...(S.eggs ? [`Secrets ${S.eggs.length} of ${EGGS.length}`] : [])], purse = this.purse?.(b.human) ?? ''; H.text('', 0, -99, 19 * k); const room = W - 2 * m - (H.glass ? Math.min(W * 0.55, 320) : g.measureText(purse).width) - 24 * k; H.text('', 0, -99, 17 * k); const rows = []; for (const t of score) { const r = rows.at(-1); if (r && g.measureText(`${r}   ${t}`).width <= room) rows[rows.length - 1] = `${r}   ${t}`; else rows.push(t); } /* as many rows as it takes to stay clear of the purse */ const under = H.glass && HH > W ? 46 : 0; /* upright, the buttons at the top take the whole width */ rows.forEach((t, i) => H.text(t, X + m, Y + m + under + (14 + i * 20) * k, 17 * k, { color: '#ffe9a8' })); const low = (rows.length - 1) * 20 * k + under; if (P.city && !b.talk) { const M = this.finder.at(b); cityMap(H, S, b, this.view[b.id], X + m, H.glass ? Y + low + m + 200 * k : Y + HH - m, k, M.G, this.time, this.knownBy(b)); if (!b.job) this.finder.banner(b, X, Y, W, HH, k, at); this.mode(b, X, Y, W, HH, k); } else if (all && !b.talk) this.map(b, X + m, H.glass ? Y + low + m + 168 * k : Y + HH - m, k); if (b.race) { const L = (this.lesson ??= {}); L[b.id] = (L[b.id] ?? 0) + dt; dials(H, { ...this.view[b.id], S: b.S }, X, Y, W, HH, k, this.settings.metric, L[b.id] < 9 && !H.glass ? `${this.key(b, 'R2', ['W', 'Up'])}: run   ${this.key(b, 'L2', ['S', 'Down'])}: brake   ${this.key(b, 'R1', ['Space', 'Right Shift'])}: drift   ${this.key(b, 'Cross', ['Left Shift', 'Enter'])}: boost` : ''); } if (b.job) { const T = P.things[b.job.i], J = b.job; H.text(T.name, X + W / 2, Y + m + 52 * k, 24 * k, { align: 'center', color: '#ffd21f' }); H.text(T.k === 'hammer' ? 'Press at the top' : T.k === 'song' && J.show >= 0 ? 'Watch' : `${J.of > 1 ? `${J.n} of ${J.of}     ` : ''}${Math.max(0, Math.ceil(J.secs - J.t))} s`, X + W / 2, Y + m + 76 * k, 20 * k, { align: 'center', color: J.secs - J.t < 6 ? '#ff7a7a' : CREAM }); { const F = funOf(S, b), line = F?.hud?.(S.toys[J.i], J); if (line) H.text(line, X + W / 2, Y + m + 100 * k, 18 * k, { align: 'center', color: '#8ff0ff' }); if (F?.drive) H.text(`${this.key(b, 'Circle', ['Left Shift', 'Enter'])}: stop`, X + W / 2, Y + HH - 14 * k, 15 * k, { align: 'center' }); } if (T.k === 'hammer') { const w1 = 220 * k, u = S.toys[J.i].u; g.fillStyle = INK; g.fillRect(X + W / 2 - w1 / 2 - 3, Y + HH * 0.7 - 3, w1 + 6, 20 * k + 6); g.fillStyle = u > 0.9 ? '#7ff5c0' : '#ff3f97'; g.fillRect(X + W / 2 - w1 / 2, Y + HH * 0.7, w1 * u, 20 * k); g.fillStyle = '#ffd21f'; g.fillRect(X + W / 2 - w1 / 2 + w1 * 0.9, Y + HH * 0.7, 3, 20 * k); } } else if (b.zest > 0) H.text(`Fast feet ${Math.ceil(b.zest)}`, X + W / 2, Y + m + 46 * k, 17 * k, { align: 'center', color: '#7ff5c0' }); if (this.next) H.text(`Next race: ${this.next}`, X + m, Y + m + 36 * k + low, 15 * k); if (purse) H.text(purse, X + W - m, Y + (H.glass ? 46 : 0) + m + 14 * k, 19 * k, { align: 'right', color: '#ffd21f' });
      if (S.cops && !b.talk && !b.rod) { const L = (this.drawn ??= {}); if (b.arm.out) L[b.id] = (L[b.id] ?? 0) + dt; const pad = this.input.slots[b.human]?.index >= 0; troubleHUD(H, S, b, X, Y, W, HH, k, [this.key(b, 'L2', ['Q', ',']), this.key(b, 'R2', ['E', '.']), pad ? 'D-pad left or right' : this.key(b, '', ['T', '[']), this.key(b, 'L1', ['F', '/']), pad ? 'D-pad up' : `${this.key(b, '', ['T', '['])} past the last`, (L[b.id] ?? 0) < 9, pad ? 'D-pad up' : this.key(b, '', ['T', '[']), this.key(b, 'L1', ['F', '/']), this.key(b, 'Circle', ['Left Shift', 'Enter'])]); }
      const M = H.msg[b.human]; if (M) { H.text('', 0, 0, 25 * k); const rows = ['']; for (const t of String(M.text).split(' ')) { const r = rows.at(-1); if (r && g.measureText(`${r} ${t}`).width > W * 0.86) rows.push(t); else rows[rows.length - 1] = r ? `${r} ${t}` : t; } rows.forEach((r, i) => H.text(r, X + W / 2, Y + HH * 0.3 + i * 30 * k, 25 * k, { align: 'center', color: M.color })); M.time -= dt; if (M.time <= 0) H.msg[b.human] = null; }
      const press = this.key(b, 'Square', ['E', '.']); reel(H, S, b, p.camera, X, Y, W, HH, k); shotMeter(H, b, this.view[b.id], p.camera, X, Y, W, HH, k);
      if (this.finder?.at(b).open) { const pad = this.input.slots[b.human]?.index >= 0; this.finder.draw(b, X, Y, W, HH, k, { ok: this.key(b, 'Cross', ['Space', 'Right Shift']), zoom: pad ? this.key(b, 'L2 R2', []) : this.key(b, '', ['Q E', ', .']), step: pad ? 'D-pad' : this.key(b, '', ['T', '[']), tabs: pad ? this.key(b, 'L1 R1', []) : this.key(b, '', ['F G', '/ ]']), talk: this.key(b, 'Triangle', ['C', 'M']), shut: this.key(b, 'Circle', ['Left Shift', 'Enter']) }); g.restore(); return; }
      if (b.talk) this.speech(b, X, Y, W, HH, k, this.key(b, 'Cross', ['Space', 'Right Shift']), [this.key(b, 'Triangle', ['C', 'M']), this.key(b, 'Circle', ['Left Shift', 'Enter'])]); else if (b.rod) { const r = b.rod.st; if (r !== 'show') prompt(this.key(b, 'Cross', ['Space', 'Right Shift']), r === 'fight' ? 'Hold to reel' : r === 'wait' ? 'Hook it when it bites' : r === 'fly' ? '' : 'Cast', r === 'fight' ? '' : `${this.key(b, 'Circle', ['Left Shift', 'Enter'])}: put the rod away`); } else if (carries(S, b) && !b.aim && !b.slam && !b.grade) prompt(this.key(b, 'Square', ['Space', 'Right Shift']), 'Hold to shoot, let go at the top', S.court.mates(S, b).length ? `${this.key(b, 'Cross', ['E', '.'])}: pass` : 'Shoot on the run by the hoop to dunk'); else if (b.near) prompt(press, b.near.label); else if (b.hold && !b.race && !armed(b)) prompt(press, `${b.hold.all ? 'Take a bite' : 'Play'}: ${WARES[b.hold.id].name}`);
      g.restore();
      function prompt(key, text, small) { if (!text) return; const z = 21 * k; g.font = `${z}px ${getComputedStyle(document.body).fontFamily}`; H.text(key, 0, -99, z); const kw = g.measureText(key).width + 20 * k, tw = g.measureText(text).width, all = kw + tw + 34 * k, x = X + W / 2 - all / 2, y = Y + HH - (small ? 74 : 56) * k; g.fillStyle = INK; g.globalAlpha = 0.92; g.beginPath(); g.roundRect(x - 8 * k, y, all + 10 * k, 40 * k, 20 * k); g.fill(); g.globalAlpha = 1; g.fillStyle = '#ff3f97'; g.beginPath(); g.roundRect(x, y + 5 * k, kw, 30 * k, 15 * k); g.fill(); H.text(key, x + kw / 2, y + 27 * k, z, { align: 'center', w: 0.01 }); H.text(text, x + kw + 12 * k, y + 27 * k, z, { w: 0.01 }); if (small) H.text(small, X + W / 2, Y + HH - 14 * k, 15 * k, { align: 'center' }); }
    });
    borders();
    function borders() { const n = ps.length; if (n < 2) return; g.fillStyle = INK; const flat = n === 2 && ps[0].h < 1; if (n > 2 || flat) g.fillRect(0, h / 2 - 2, w, 4); if (n > 2 || !flat) g.fillRect(w / 2 - 2, 0, 4, h); if (n === 3) g.fillRect(w / 2, h / 2, w / 2, h / 2); }
    if (ps.length === 3) { const u = clamp(w / 1200, 0.6, 1.2); H.text(S.place.name, w * 0.75, h * 0.72, 30 * u, { align: 'center', color: '#ffd21f' }); if (this.next) H.text(`Next race: ${this.next}`, w * 0.75, h * 0.72 + 30 * u, 18 * u, { align: 'center' }); }
  }
  /** The words on screen inside a building. */
  within(b, IN, at, X, Y, W, HH, k, dt) {
    const H = this.hud, g = H.g, S = this.sim, m = 16 * k, mid = X + W / 2, sq = this.key(b, 'Square', ['E', '.']), ci = this.key(b, 'Circle', ['Left Shift', 'Enter']), pill = (key, text, small) => { const z = 21 * k; H.text(key || ' ', 0, -99, z); const kw = key ? g.measureText(key).width + 20 * k : 0, tw = g.measureText(text).width, all = kw + tw + 34 * k, x = mid - all / 2, y = Y + HH - (small ? 74 : 56) * k; g.fillStyle = INK; g.globalAlpha = 0.92; g.beginPath(); g.roundRect(x - 8 * k, y, all + 10 * k, 40 * k, 20 * k); g.fill(); g.globalAlpha = 1; if (key) { g.fillStyle = '#ff3f97'; g.beginPath(); g.roundRect(x, y + 5 * k, kw, 30 * k, 15 * k); g.fill(); H.text(key, x + kw / 2, y + 27 * k, z, { align: 'center', w: 0.01 }); } H.text(text, x + kw + 12 * k, y + 27 * k, z, { w: 0.01 }); if (small) H.text(small, mid, Y + HH - 14 * k, 15 * k, { align: 'center' }); };
    this.view.forEach((v) => { const o = S.birds[v.id]; if (v.id === b.id || o.room !== b.room || !inside(o)) return; const q = at(v.x, v.y + 4.6, v.z); if (q) H.text(o.name, q[0], q[1], 18 * k, { align: 'center', color: o.color }); });
    const D = doorstep(S, b); if (D && !b.pick) cityMap(H, S, b, { ...this.view[b.id], x: D[0], z: D[1], view: D[2] }, X + m, Y + HH - m, k, this.finder.at(b).G, this.time, this.knownBy(b)); if (starsOf(b)) H.text('Nobody saw you come in. They are giving up.', mid, Y + m + 20 * k, 17 * k, { align: 'center', color: '#7ff5c0' });
    if (this.roomWords(b, X, Y, W, HH, k, IN, dt, sq, ci, pill)) return; const q = b.near ? label(S, b) : null; if (q) pill(sq, q.say, q.more); else if (b.hold) pill(sq, `${b.hold.all ? 'Take a bite' : 'Play'}: ${WARES[b.hold.id].name}`, '');
  }
  /** The friends and foes of one player, looked up again every second. */
  knownBy(b) { const K = (this.knows ??= {}), o = K[b.id]; if (o && this.time - o.at < 1 && this.time >= o.at) return o.list; return (K[b.id] = { at: this.time, list: this.friends?.(b.id) ?? [] }).list; }
  /** The whole place from above: what is done is gray, what is left is pink, and you are the arrow. */
  map(b, x, y, k) {
    const g = this.hud.g, S = this.sim, P = S.place, r = 58 * k, cx = x + r, cy = y - r, s = (r - 5 * k) / P.r, dot = (px, pz, size, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx - px * s, cy - pz * s, size * k, 0, 7); g.fill(); };
    g.globalAlpha = 0.82; g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.globalAlpha = 1; g.lineWidth = 2 * k; g.strokeStyle = '#ffc61a'; g.stroke(); g.strokeStyle = '#7a5a9a'; g.lineWidth = 1.4 * k; for (const [a, c, d, e] of P.paths) { g.beginPath(); g.moveTo(cx - a * s, cy - c * s); g.lineTo(cx - d * s, cy - e * s); g.stroke(); }
    for (const T of P.things) if (T.k !== 'zip' && T.k !== 'snack') dot(T.x, T.z, 2.6, S.done.includes(T.i) ? '#8a80a0' : '#ff5a9e'); dot(P.spots.board[0], P.spots.board[1], 3, '#ffd21f'); const A = actOf(S); if (A) dot(A.at[0], A.at[1], 3, ICON.act); crewOnMap(g, S, b, this.knownBy(b), cx, cy, r, k * 0.9, this.time, [b.x, b.z], (px, pz) => [-px * s, -pz * s]);
    g.save(); g.translate(cx - b.x * s, cy - b.z * s); g.rotate(-this.view[b.id].view); g.fillStyle = b.color; g.strokeStyle = CREAM; g.lineWidth = 1.5 * k; g.beginPath(); g.moveTo(0, -6.5 * k); g.lineTo(4.4 * k, 5 * k); g.lineTo(-4.4 * k, 5 * k); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  /** Taking part in the attraction: score and clock on top, gauges in the corner, what the buttons do at the bottom. */
  show(b, X, Y, W, HH, k) {
    const H = this.hud, g = H.g, A = b.act, D = ACTS[A.id], q = D.hud(this.sim, b), m = 16 * k, mid = X + W / 2, slot = this.input.slots[b.human], fam = slot?.index >= 0 ? familyOf(slot.id) : null, two = this.input.layouts()[b.human] === 1, KEY = [['Hold Cross', two ? 'Hold Right Shift' : 'Hold Space'], ['Hold Triangle', two ? 'Hold M' : 'Hold C'], ['Hold L1', two ? 'Hold /' : 'Hold F'], ['Cross', two ? 'Right Shift' : 'Space'], ['Square', two ? '.' : 'E'], ['Circle', two ? 'Enter' : 'Left Shift'], ['Triangle', two ? 'M' : 'C'], ['the stick', two ? 'the arrows' : 'W A S D'], ['Stick', two ? 'Arrows' : 'W A S D']], say = (t) => { if (fam) return padWords(t, fam); for (const [a, c] of KEY) t = t.replaceAll(a, c); return t; };
    H.text(`${A.pts}`, mid, Y + m + 34 * k, 40 * k, { align: 'center', color: '#ffd21f' }); const goal = D.medals.findIndex((n) => A.pts < n); H.text(goal < 0 ? 'Gold!' : `${['Bronze', 'Silver', 'Gold'][goal]} at ${D.medals[goal]}`, mid, Y + m + 54 * k, 15 * k, { align: 'center' }); if (q.left) H.text(q.left, X + m, Y + m + 16 * k, 19 * k); if (q.time !== undefined) H.text(`${Math.max(0, Math.ceil(q.time))}`, X + W - m, Y + m + 28 * k, 34 * k, { align: 'right', color: q.time < 10 ? '#ff7a7a' : CREAM });
    if (q.big) H.text(q.big, X + m, Y + m + 46 * k, 26 * k, { color: '#ff9a3d' }); if (A.say && this.sim.time - A.said < 1.3) H.text(A.say, mid, Y + HH * 0.33, 27 * k, { align: 'center', color: A.ink }); if (q.line) H.text(q.line, mid, Y + HH * 0.25, 25 * k, { align: 'center', color: '#8ff0ff' });
    (q.bars ?? []).forEach(([name, u, color, wide], i) => { const w = (wide ? 300 : 150) * k, x = wide ? mid - w / 2 : X + m, y = wide ? Y + m + 88 * k : Y + HH - (66 + i * 34) * k; g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3 * k, y - 3 * k, w + 6 * k, 18 * k, 9 * k); g.fill(); if (u > 0.02) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w * clamp(u, 0, 1), 12 * k, 6 * k); g.fill(); } H.text(name, wide ? mid : x, y - 6 * k, 14 * k, wide ? { align: 'center' } : {}); });
    if (A.t < 6) { H.text(D.name, mid, Y + HH * 0.72, 34 * k, { align: 'center', color: '#ffd21f' }); D.how.forEach((t, i) => H.text(say(t), mid, Y + HH * 0.72 + (28 + i * 23) * k, Math.min(18 * k, (W / 760) * 19), { align: 'center' })); } if (!H.glass) H.text(D.keys.map(say).join('     '), mid, Y + HH - 14 * k, Math.min(15 * k, W / 62), { align: 'center' });
  }
  /** A talk waits for an answer: every player has a cursor of their own for it, moved with the left stick, and the mouse or a finger works too. What it is on goes to the rules as `at`, so it also counts on another computer. */
  pointing(players, dt) {
    this.cursors ??= {}; for (const b of this.humans) {
      const A = this.asks?.[b.id], p = players[b.human], T = b.talk; if (!A || !p || !T?.ask || A.key !== askKey(T)) { this.cursors[b.id]?.hold(); continue; }
      const pad = this.input.slots[b.human]?.index >= 0 && !this.input.onGlass?.(b.human), pace = PACE[this.settings.cursor ?? 'normal'], put = (q) => { players = [...players]; players[b.human] = { ...p, mx: 0, my: 0, ...q }; };
      if (!pad) { const Q = paneMouse(this.hud, A.rows); if (Q) put({ at: (Q.at + 1) * ROW, jump: Q.click || p.jump }); continue; } if (!pace) continue;
      const C = (this.cursors[b.id] ??= new PanePointer()); if (p.du || p.dd) C.hold(); const i = C.step({ stick: { x: p.mx, y: -p.my }, dt, rows: A.rows, area: A.area, pick: T.pick, key: A.key, pace, k: A.k }); put(!C.free ? {} : i < 0 ? { jump: false, sq: false, fire: false } : { at: (i + 1) * ROW });
    } return players;
  }
  /** A held button cannot uncover a generated line early or cut off the bird mid-sentence. */
  patient(players) {
    for (const b of this.humans) { const W = this.said[b.id], p = players[b.human]; if (!p || !W?.line || !b.talk) continue; const on = !!(p.jump || p.sq || p.fire); if (W.eat && !on) W.eat = false; const waiting = W.voicing && (!W.line.ready || this.audio.talking?.(b.id)); if (on && waiting) W.eat = true; else if (on && !W.line.ready && W.line.t > 0.25) { W.line.start(); W.eat = true; } if (W.eat || waiting || !W.line.ready) { players = [...players]; players[b.human] = { ...p, jump: false, sq: false, fire: false }; } } return players;
  }
  speech(b, X, Y, W, HH, k, press, [tri, circle]) {
    if (this.asks) this.asks[b.id] = null; const H = this.hud, g = H.g, T = b.talk, raw = T.lines[T.i], mine = raw.startsWith('>'), text = mine ? raw.slice(1) : raw, who = mine ? b.name : T.who.name, bw = Math.min(W - 24 * k, 620 * k), x = X + (W - bw) / 2, z = 22 * k; H.text('', 0, 0, z); const line = this.said[b.id].line, wait = !line?.ready, words = wait ? [] : text.split(' '), rows = ['']; for (const t of words) { const r = rows.at(-1), q = r ? `${r} ${t}` : t; if (g.measureText(q).width > bw - 40 * k) rows.push(t); else rows[rows.length - 1] = q; }
    const film = this.filming(b); this.hello = Math.min(this.hello, 0); if (film) { entrance(H, T.bond, T.who.name, X, Y, W, HH, k, this.said[b.id].at ?? 0); } const bh = (58 + rows.length * 28) * k, y = Y + HH - bh - 14 * k; { const R = H.c.getBoundingClientRect(), z1 = R.width / (H.w || R.width); (this.talkAt ??= {})[b.id] = { x: R.left + x * z1, y: R.top + (y - (T.bond ? 82 * k : 0)) * z1, w: bw * z1, top: R.top + Y * z1, words: R.top + y * z1 }; } g.fillStyle = INK; g.globalAlpha = 0.95; g.beginPath(); g.roundRect(x, y, bw, bh, 20 * k); g.fill(); g.globalAlpha = 1; g.lineWidth = 3 * k; g.strokeStyle = mine ? b.color : '#ffc61a'; g.stroke();
    H.text(who, x + 20 * k, y + 28 * k, 18 * k, { color: mine ? b.color : '#ffc61a', w: 0.01 }); if (wait && line?.t > BRIEF) dots(g, x + 28 * k, y + 49 * k, z, line.t); let n = line?.n ?? 0; rows.forEach((r, i) => { const s = r.slice(0, Math.max(0, n)); n -= r.length + 1; if (s) H.text(s, x + 20 * k, y + (56 + i * 28) * k, z, { w: 0.01 }); });
    const last = T.i + 1 >= T.lines.length, asks = last && T.ask; let top = y; if (T.bond) { if (!film) { top -= bondCard(H, T.bond, T.who.name, x, y, bw, k, this.said[b.id].at ?? 9); if (asks && !T.typing && !wait) { const pad = this.input.slots[b.human]?.index >= 0 && !this.input.onGlass?.(b.human), C = pad && PACE[this.settings.cursor ?? 'normal'] ? this.cursors?.[b.id] : null, rows = []; choiceList(H, T, x, top, bw, k, `${C ? 'Left stick or D-pad' : pad ? 'D-pad' : 'Up and down'}: choose    ${circle}: leave`, top - Y - 10 * k, C?.free ? C.at : T.pick, rows); (this.asks ??= {})[b.id] = { rows, k, key: askKey(T), area: { left: X, right: X + W, top: Y, bottom: Y + HH } }; C?.draw(g, k); } } } H.text(T.wait ? `thinking${'.'.repeat(1 + Math.floor(this.time * 3) % 3)}` : T.typing ? `${circle}: never mind` : wait ? '' : asks ? `${press}: say it` : last ? (T.end ? `${press}: ${T.end}   ${circle}: not now` : `${press}: bye`) : `${press}: next${T.shop ? `   ${tri}: shop` : ''}`, x + bw - 18 * k, y + 28 * k, 15 * k, { align: 'right', color: '#ffc9e3', w: 0.01 });
  }
  dispose() { for (const W of this.said ?? []) W.line = null; this.radio?.stop(); this.rooms?.dropSigns(); (this.sounds ?? this.audio).aside?.(false); TRIP.uGray.value = 0; for (const b of this.humans) (this.sounds ?? this.audio).hush?.(b.id); super.dispose(); }
}
Object.assign(HangSession.prototype, INDOOR);
/** Which question a talk is at. */
function askKey(T) { return `${T.n}/${T.c}/${T.i}/${T.lines[T.i]}/${T.ask.map((q) => q[0])}`; }
