// One race on screen: simulation + 3D world + birds + cameras. Knows nothing about menus or money.
import * as THREE from 'three';
import { Cues } from '../party/cues.js';
import { yule } from '../core/season.js';
import { lerp, lerpAngle, clamp } from '../core/math.js';
import { RaceSim, STEP } from '../sim/RaceSim.js';
import { SURFACES } from '../sim/tuning.js';
import { trackFromCode } from '../track/library.js';
import { together } from '../track/tour.js';
import { emblem } from '../render/styles.js';
import { NEAR, hangPortals } from '../render/portal.js';
import { Warp } from '../render/warp.js';
import { BIOMES } from '../core/data.js';
import { curlCamera, shown } from '../render/moments.js';
import { World, emitRunner, disposeScene } from '../render/World.js';
import { Stamps } from '../render/stamps.js';
import { FlamingoModel, resolveLook } from '../render/FlamingoModel.js';
import { ChaseCamera, CAMERA_MODES } from '../render/ChaseCamera.js';
import { RainbowTrail } from '../render/psychedelia.js';
import { feedRumble, SEATS } from '../input/InputManager.js';
import { TIERS, fmt } from '../ui/HUD.js';
import { RaceBook } from './tally.js';
import { RaceWatch } from './hints.js';
import { RaceFilm, openingOf, opens } from './raceFilm.js';
import { cinema } from '../core/cinema.js';

const here = (h) => h >= 0 && h < SEATS;
/** Somebody at another computer squawked. */
const e0 = (evs) => evs.some((e) => e.type === 'honk' && !e.heard && (e.heard = true));
export class Session {
  constructor(race, { hud, audio, input, settings, post }) {
    Object.assign(this, { race, hud, audio, input, settings, post, acc: 0, slow: 0, idle: 0 });
    this.track = trackFromCode(race.code); const { legs } = this.track;
    this.worlds = (legs ?? [this.track]).map((t) => new World(t)); this.world = this.worlds[0]; if (legs) hangPortals(this.worlds, legs, post);
    this.sim = new RaceSim(this.track, race.entrants, this.withFilms(race)); this.book = new RaceBook(this.sim); this.watch = new RaceWatch(this.sim); if (this.sim.stamps) this.worlds.forEach((w, k) => { w.stamps = new Stamps(this.sim, k, w.particles); w.scene.add(w.stamps.group); }); this.worlds.forEach((w, k) => { for (const o of [w.war, w.moments]) if (o) o.cue = (what, x, z) => this.hear(what, x, z, k); });
    this.looks = race.entrants.map((e) => e.look); this.models = []; this.trails = []; this.landed = race.entrants.map(() => 0);
    this.sim.racers.forEach((r, i) => this.dress(i));
    this.cams = Array.from({ length: SEATS }, () => new ChaseCamera()); this.snap(); this.build(1);
    hud.buildMap(this.track); hud.msg = []; hud.cards = []; hud.title = legs ? 'Grand Tour' : race.title; this.director = new RaceFilm(this);
  }
  withFilms(race) { const films = race.opts?.films ?? cinema.on, first = opens(race); return { ...race.opts, films, open: films && first ? openingOf(race) : 0 }; }
  dress(i) {
    if (this.models[i]) { this.models[i].root.removeFromParent(); this.trails[i].mesh.removeFromParent(); disposeScene(this.models[i].root); disposeScene(this.trails[i].mesh); }
    const human = this.sim.racers[i].human >= 0, crowded = this.sim.locals().length > 2, mine = here(this.sim.racers[i].human);
    this.models[i] = new FlamingoModel(this.looks[i], { simple: !human, npc: !human, light: !mine || crowded }); this.trails[i] = new RainbowTrail(resolveLook(this.looks[i]).trail.mode ?? 0);
    this.worldOf(this.sim.racers[i]).scene.add(this.models[i].root, this.trails[i].mesh);
    if (mine) this.audio.tune(this.sim.racers[i].human, this.looks[i]?.form);
    this.colors = this.looks.map((l) => resolveLook(l).body);
  }
  /** The world a bird is in. Only a Grand Tour has more than one. */
  worldOf(r) { return this.worlds[r.leg ?? 0]; }
  /** The look the race ends in, for the podium. */
  get finale() { return this.worlds.at(-1).track.biome; }
  /** Birds that own a pane, in player order. With no humans (menu backdrop) the leader-ish first bird gets it. */
  seats() { const h = this.sim.locals().sort((a, b) => a.human - b.human); return h.length ? h : [this.sim.racers[0]]; }
  camOf(r) { return this.cams[here(r.human) ? r.human : 0]; }

  canJoin() { return !this.wire && this.sim.phase !== 'done' && !['duel', 'drift'].includes(this.sim.mode) && this.sim.humans().length < SEATS && this.sim.racers.some((r) => r.ai && !r.out && !r.finished); }
  /** The next player takes over a rival mid-race: the bird they left earlier if it is still running, else the one nearest to player 1. */
  join(name, look, mods) {
    const h = this.sim.humans().length, key = `P${h + 1}`, p1 = this.seats()[0], free = this.sim.racers.filter((x) => x.ai && !x.out && !x.finished), old = this.sim.racers.find((x) => x.key === key);
    const r = free.includes(old) ? old : free.sort((a, b) => Math.abs(a.dist - p1.dist) - Math.abs(b.dist - p1.dist))[0];
    if (old && old !== r) old.key = r.key;                                            // keys stay unique, so cup points do too
    const i = this.sim.racers.indexOf(r); Object.assign(r, { human: h, name, key, benched: r.ai, ai: null, T: mods }); this.looks[i] = look; this.dress(i); this.cams[h].snap();
    if (h === 2) for (const x of this.sim.humans()) if (x !== r) this.dress(this.sim.racers.indexOf(x));   // a third pane: everyone switches to the lighter gear
  }
  /** The last player to join leaves; a rival brain finishes the race for them. */
  /** The last player leaves. A rival brain takes the bird over, unless this race is humans only: then the bird goes too. */
  leave(makeAi) { const r = this.seats().at(-1); if (r.human > 0) { this.cams[r.human].snap(); r.human = -1; if (this.race.humansOnly) { if (!r.finished && !r.out) { r.out = r.left = true; r.outAt = r.finishTime = this.sim.time; } return; } r.ai = r.benched ?? makeAi(); } }

  snap() { this.prev = this.sim.racers.map((r) => ({ x: r.x, y: r.y, z: r.z, psi: r.psi, stride: r.stride, leg: r.leg })); }
  build(a) { this.view = this.sim.racers.map((r, i) => { const p = this.prev[i].leg === r.leg ? this.prev[i] : r; return { ...r, x: lerp(p.x, r.x, a), y: lerp(p.y, r.y, a), z: lerp(p.z, r.z, a), psi: lerpAngle(p.psi, r.psi, a), stride: lerp(p.stride, r.stride, a) }; }); }

  tick(dt, time, players, live) {
    this.live = live; this.stepT = dt; const { sim, hud, audio, wire } = this, evs = sim.racers.map(() => []), real = dt;
    if (this.slow > 0) { this.slow -= dt; dt *= 0.3; }                               // slow-motion finish
    if (live) for (const r of sim.humans()) {
      const p = players[r.human]; if (!here(r.human)) { if (p?.honk && !r.out) { this.honk(r); evs[sim.racers.indexOf(r)].push({ type: 'honk' }); } continue; } const cam = this.camOf(r);
      if (p.camera) { cam.mode = (cam.mode + 1) % CAMERA_MODES.length; hud.say(r.human, CAMERA_MODES[cam.mode]); }
      if (p.honk && !r.out) { this.honk(r); this.book.squawk(r); if (wire && !wire.guest) evs[sim.racers.indexOf(r)].push({ type: 'honk' }); }
    }
    if (wire?.guest) wire.pull(this, real, players, live, evs); else for (this.acc += dt; this.acc >= STEP; this.acc -= STEP) {
      this.snap(); sim.step(live ? players : []); for (const p of players) p.reset = false;
      sim.racers.forEach((r, i) => evs[i].push(...r.events.splice(0)));
    }
    if (live) { this.book.frame(evs, dt); this.watch.frame(evs, dt); } wire?.push?.(evs, [], real); this.build(this.acc / STEP); wire?.predict?.(this, real); this.show = this.view.map((v) => { return shown(this.track.legs ? this.track.legs[v.leg ?? 0] : this.track, v); }); const eyes = this.seats(), awake = new Set((this.wire?.guest ? this.view.filter((v) => eyes.some((e) => e.id === v.id)) : eyes).map((r) => r.leg ?? 0)); awake.add(this.sim.ranked[0].leg ?? 0);
    this.show.forEach((v, i) => {
      const r = sim.racers[i], human = here(r.human) && live;
      const jump = v.warp > 0, at = jump ? eyes.indexOf(r) : -1; this.models[i].root.visible = !r.out && (!jump || at >= 0); if (this.track.legs) this.trails[i].mesh.visible = !jump;
      if (r.out) this.trails[i].mesh.visible = false;
      const W = at >= 0 ? this.jump(at, v) : null; if (W && !W.in) W.enter(r, this.track, this.camOf(r));
      const pose = W ? W.update(v, dt, { steer: human ? players[r.human]?.steer : 0, calm: this.settings.trip !== 'full' }) : v, home = W ? (W.landed ? this.worlds[W.leg].scene : W.scene) : this.worldOf(v).scene;
      if (this.track.legs && (this.models[i].root.parent !== home || (!jump && this.landed[i] !== v.leg))) { home.add(this.models[i].root); this.worldOf(v).scene.add(this.trails[i].mesh); this.trails[i].pts.length = 0; if (here(r.human) && !jump && this.landed[i] !== v.leg) this.arrive(r, v.leg, live); if (!jump) this.landed[i] = v.leg; }
      this.react(i, evs[i], live);
      if (r.out && !evs[i].length) return;
      if (this.models[i].bent) { this.models[i].root.rotation.set(0, 0, 0); this.models[i].bent = false; }
      this.models[i].pose(pose, dt, time, v.finished ? (v.rank <= 3 ? 'cheer' : 'sulk') : undefined);
      if (v.turn) { this.models[i].root.quaternion.premultiply(v.turn); this.models[i].bent = true; }
      if (!r.out && !jump) this.trails[i].update(v, dt);
      if (!jump && awake.has(v.leg ?? 0)) emitRunner(this.worldOf(v).particles, r.out ? { ...v, speed: 0 } : v, dt, evs[i]);
      if (human) { audio.events(r.human, evs[i], v.speed / 48); feedRumble(this.input.slots[r.human].rumble, v, SURFACES[v.surface].rough, evs[i]); }
    });
    if (sim.yetis) this.worlds.forEach((w, k) => { if (w.moments) w.moments.yetis = this.worlds.length > 1 ? sim.yetis.filter((e) => e.leg === k) : sim.yetis; });
    // A world you are about to come out in is already going, and knows where you will be.
    const soon = this.track.legs ? eyes.map((e, k) => (e.warp > 0 && this.warps?.[k]?.open ? { ...this.warps[k].here, id: e.id, human: e.human } : null)).filter(Boolean) : []; for (const e of soon) awake.add(e.leg);
    for (const k of awake) this.worlds[k].update(dt, sim.time, this.track.legs ? [...eyes, ...soon].filter((e) => e.leg === k && !(e.warp > 0)) : eyes);
    for (const e of eyes) { const m = this.worldOf(e).moments; if (m?.shook && here(e.human)) this.camOf(e).kick(m.shook * (this.settings.trip === 'full' ? 1 : 0.4)); } for (const w of this.worlds) if (w.moments) w.moments.shook = 0;
    if (sim.phase === 'done') this.idle += dt;
  }

  /** Something in the war went off at x, z: each player at this screen hears it from where they are. */
  hear(what, x, z, k) { if (this.live) for (const r of this.sim.locals()) if ((r.leg ?? 0) === k) this.audio.war(r.human, what, clamp(1 - Math.hypot(r.x - x, r.z - z) / 170, 0, 1) ** 1.6 / Math.sqrt(this.sim.locals().length)); }

  honk(r) {
    this.audio.honk(here(r.human) ? r.human : 3); this.worldOf(r).particles.burst(r.x, r.y + 2.6, r.z, 8, 0xffffff, 5, 0.6);
    let n = 0; for (const o of this.sim.racers) if (o.ai && !o.out && together(o, r) && Math.hypot(o.x - r.x, o.z - r.z) < 13) { o.ai.startle(); if (o.weak === 'honk' && !(o.calmT > 0)) this.sim.unnerve(o); n++; this.worldOf(o).particles.burst(o.x, o.y + 2.8, o.z, 6, 0xffe14d, 5, 0.7, 4); }
    if (n && here(r.human)) this.hud.say(r.human, n > 1 ? `${n} rivals rattled!` : 'Rival rattled!', '#ffe14d');
  }

  react(i, evs, live) {
    const r = this.sim.racers[i], h = r.human, hud = this.hud; if (live && here(h) && !r.finished && !r.out) (this.cues ??= new Cues(this.audio)).pass(r, this.sim.time, this.audio); if (e0(evs) && !here(h)) this.honk(r); if (h < 0 && live) return;
    for (const e of evs) {
      if (e.type === 'ring') this.worldOf(r).wonders?.hit(e.i);
      const cam = this.camOf(r);
      if (e.type === 'reset') { if (here(h) || !live) cam.snap(); this.prev[i] = { x: r.x, y: r.y, z: r.z, psi: r.psi, stride: r.stride, leg: r.leg }; this.view[i] = { ...r }; }
      if (e.type === 'wall' && (here(h) || !live)) cam.kick(0.7 * e.force * (this.settings.trip === 'full' ? 1 : 0.4));
      if (!here(h)) continue;
      if (e.type === 'moment' && e.name) hud.say(h, e.kind === 'yeti' ? 'The Abominable Flamingo! Dodge!' : e.name, '#ffd21f', 2);
      if (e.type === 'soar') cam.kick(0.9);
      if (e.type === 'land' && e.big) { cam.kick(1); hud.say(h, 'What a landing!', '#7ff5c0'); continue; }
      if (e.type === 'fling') { cam.kick(0.6); hud.say(h, e.say, '#5ff0df'); }
      if (e.type === 'ring' && e.n > 1) hud.say(h, e.n === 5 ? 'Perfect flight!' : `${e.n} rings!`, '#ffe14d');
      if (e.type === 'stamp') hud.say(h, e.n === e.need ? 'That is all of them! Bring them home!' : e.mine ? `Golden stamp! ${e.n} of ${e.need}` : `Your flock found one! ${e.n} of ${e.need}`, '#ffd21f', e.n === e.need ? 2.6 : 1.6);
      if (e.type === 'door') hud.say(h, `The door is closed! ${e.left} are still running`, '#7ff5c0', 2.4);
      if (e.type === 'rattled') hud.say(h, `${e.name} is losing it!`, '#ffd21f', 2);
      if (e.type === 'bonk') hud.say(h, e.say, '#ff9a4d');
      if (e.type === 'bombed') { cam.kick(1); hud.say(h, 'Direct hit!', '#ff9a4d'); }
      if (e.type === 'strafed') { cam.kick(0.5); hud.say(h, 'Strafed!', '#ff7a7a'); }
      if (e.type === 'snowed') { cam.kick(1); hud.say(h, 'Snowballed!', '#9fd8ff'); }
      if (e.type === 'dodged') hud.say(h, 'He never touched you!', '#7ff5c0', 2);
      if (e.type === 'deep') hud.say(h, 'Deep snow!', '#ffb0a0');
      if (e.type === 'geyser') { cam.kick(0.9); hud.say(h, 'Geyser!', '#ff9a4d'); }
      if (e.type === 'go') hud.say(h, 'Go!', '#7ff5c0');
      if (e.type === 'boost') hud.say(h, e.name, TIERS[e.tier] ?? '#5ff0df');
      if (e.type === 'lap') hud.say(h, e.final ? 'Final lap!' : `Lap ${e.lap}: ${fmt(r.lapTimes.at(-1))}`, '#ffd21f', 2);
      if (e.type === 'land' && e.grade === 'stumble') hud.say(h, 'Stumble!', '#ff7a7a');
      if (e.type === 'land' && e.grade === 'clean') hud.say(h, 'Clean landing!', '#7ff5c0');
      if ((e.type === 'finish' || e.type === 'eliminated') && this.sim.humans().every((x) => x.finished || x.out) && !this.wire?.guest) this.slow = 1.5;
    }
  }

  /** The tunnel a pane is in, on the way to the next world. Made the first time it is needed. */
  jump(k, v) { const W = ((this.warps ??= [])[k] ??= new Warp()), to = v.leg + 1; if (W.leg !== to) W.begin(to, this.track.legs[v.leg], this.track.legs[to], this.worlds[v.leg].look, this.worlds[to].look); return W; }

  /** A player at this screen came out of a portal: say where they are, and give the place its music. */
  arrive(r, leg, live) {
    this.camOf(r).snap(); if (!live) return; const t = this.track.legs[leg], lead = this.seats()[0] === r;
    const song = lead ? this.audio.nextSong(BIOMES[t.biome].song, BIOMES[t.biome].style, t.biome) : null;
    this.hud.cards[r.human] = { n: `World ${leg + 1} of ${this.track.legs.length}`, big: BIOMES[t.biome].name, small: BIOMES[t.biome].blurb, song: this.settings.sound && song, color: emblem(this.worlds[leg].look), veil: `#${this.worlds[leg].look.ink[2].getHexString()}`, t: 0 };
  }

  /** Build the panes for the post-processor and update cameras. */
  panes(split, dt, w, h, players, live) {
    if (this.director.mode) return [this.director.pane(w / h)];
    const seats = this.seats(), rects = seats.length < 2 ? [[0, 0, 1, 1]] : seats.length > 2 ? [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5]] : split === 'horizontal' ? [[0, 0.5, 1, 0.5], [0, 0, 1, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    return seats.map((r, k) => {
      const [x, y, pw, ph] = rects[k], aspect = (pw * w) / (ph * h); let v = this.view[r.id]; const cam = this.camOf(r);
      if (r.out) v = this.view[this.sim.ranked[0].id];                                // knocked out: watch the leader
      if (dt || cam.yaw === null) { cam.update(v, dt * (this.slow > 0 ? 0.5 : 1), { lookBack: live && players[r.human]?.lookBack, aspect, wide: aspect > 2.4, finished: v.finished && !r.out }); if (!(v.warp > 0)) curlCamera(this.track.legs ? this.track.legs[v.leg ?? 0] : this.track, cam.cam, v.s, cam.at); this.crane(cam); }
      else { cam.cam.aspect = aspect; cam.cam.updateProjectionMatrix(); }
      return { x, y, w: pw, h: ph, camera: cam.cam, seat: r, rush: v.boosting ? 1 : clamp((v.speed - 40) / 30, 0, 0.4), before: () => this.worldOf(v).focus(this.show?.[v.id] ?? v, cam.cam), ...(this.track.legs ? this.through(cam, v, k, aspect) : {}) };
    });
  }
  /** At Christmas the grid is shown from high up while the count runs, with the sleigh going over; the view is back in its place before the start. */
  crane(cam) {
    const s = this.sim; if (s.phase !== 'countdown' || this.ctx === 'attract' || !yule()) return; if (!this.craned) { this.craned = true; this.callSanta = true; this.audio.fx?.('cueGrid', { out: 'music' }); }
    const q = clamp((-s.time - 0.8) / 2.3, 0, 1), k = q * q * (3 - 2 * q); if (!k) return; const c = cam.cam; c.position.sub(cam.at).multiplyScalar(1 + 1.5 * k).add(cam.at); c.position.y += 11 * k; c.lookAt(cam.at); c.updateMatrixWorld();
  }
  /** Which world a pane looks at, in whose colours, and whether it has just jumped there. */
  through(cam, v, k, aspect) {
    const at = v.leg + (v.warp > 0 ? 0.5 : 0), cut = Math.abs((cam.leg ?? -9) - at) > 0.5, W = v.warp > 0 && this.warps?.[k], r = this.post.r; cam.leg = at;   // through a portal nothing jumps: it is one view all the way
    if (W?.in) { const camera = W.aim(cam, aspect, aspect > 2.4), to = this.worlds[W.leg]; if (!W.open) return { scene: W.scene, look: this.worldOf(v).look, cut, camera, rush: 0, before: null }; return { scene: to.scene, look: to.look, cut, camera, rush: 0, before: () => to.focus(W.here, camera), after: () => W.over(r) }; }
    const w = this.worldOf(v), far = this.track.legs[v.leg].goal - v.s; if (!w.door || far > NEAR || far < -30) return { scene: w.scene, look: w.look, cut };
    const T = this.jump(k, v); return { scene: w.scene, look: w.look, cut, before: () => { w.focus(this.show?.[v.id] ?? v, cam.cam); this.peek(T, w.door, cam.cam, far); } };
  }
  /** Draw what this pane sees in the portal ahead, just before the world round it is drawn. */
  peek(T, door, cam, far) {
    const r = this.post.r, into = r.getRenderTarget(), q = into.viewport, w = Math.max(2, Math.round(q.z)), h = Math.max(2, Math.round(q.w)); T.shot ??= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType }); T.shot.setSize(w, h); r.setRenderTarget(T.shot); r.render(T.scene, T.peek(cam, this.stepT ?? 0)); r.setRenderTarget(into);
    door.pane.tTun.value = T.shot.texture; door.pane.uRect.value.copy(q); door.pane.uNear.value = clamp((NEAR - far) / 90, 0, 1);
  }
  dispose() { this.worlds.forEach((w) => w.dispose()); this.warps?.forEach((w) => { disposeScene(w.scene); w.shot?.dispose(); }); }
}
