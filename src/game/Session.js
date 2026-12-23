// One race on screen: simulation + 3D world + birds + cameras. Knows nothing about menus or money.
import { lerp, lerpAngle, clamp } from '../core/math.js';
import { RaceSim, STEP } from '../sim/RaceSim.js';
import { SURFACES } from '../sim/tuning.js';
import { trackFromCode } from '../track/library.js';
import { World, emitRunner, disposeScene } from '../render/World.js';
import { FlamingoModel, resolveLook } from '../render/FlamingoModel.js';
import { ChaseCamera, CAMERA_MODES } from '../render/ChaseCamera.js';
import { RainbowTrail } from '../render/psychedelia.js';
import { feedRumble, SEATS } from '../input/InputManager.js';
import { TIERS, fmt } from '../ui/HUD.js';

const here = (h) => h >= 0 && h < SEATS;
/** Somebody at another computer squawked. */
const e0 = (evs) => evs.some((e) => e.type === 'honk' && !e.heard && (e.heard = true));
export class Session {
  constructor(race, { hud, audio, input, settings }) {
    Object.assign(this, { race, hud, audio, input, settings, acc: 0, slow: 0, idle: 0 });
    this.track = trackFromCode(race.code); this.world = new World(this.track, race.style);
    this.sim = new RaceSim(this.track, race.entrants, race.opts); if (this.world.war) this.world.war.cue = (what, x, z) => this.hear(what, x, z);
    this.looks = race.entrants.map((e) => e.look); this.models = []; this.trails = [];
    this.sim.racers.forEach((r, i) => this.dress(i));
    this.cams = Array.from({ length: SEATS }, () => new ChaseCamera()); this.snap(); this.build(1);
    hud.buildMap(this.track); hud.msg = []; hud.title = race.title;
  }
  dress(i) {
    if (this.models[i]) { this.world.scene.remove(this.models[i].root, this.trails[i].mesh); disposeScene(this.models[i].root); disposeScene(this.trails[i].mesh); }
    const human = this.sim.racers[i].human >= 0, crowded = this.sim.locals().length > 2, mine = here(this.sim.racers[i].human);
    this.models[i] = new FlamingoModel(this.looks[i], { simple: !human, light: !mine || crowded }); this.trails[i] = new RainbowTrail(resolveLook(this.looks[i]).trail.mode ?? 0);
    this.world.scene.add(this.models[i].root, this.trails[i].mesh);
    if (mine) this.audio.tune(this.sim.racers[i].human, this.looks[i]?.form);
    this.colors = this.looks.map((l) => resolveLook(l).body);
  }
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

  snap() { this.prev = this.sim.racers.map((r) => ({ x: r.x, y: r.y, z: r.z, psi: r.psi, stride: r.stride })); }
  build(a) { this.view = this.sim.racers.map((r, i) => { const p = this.prev[i]; return { ...r, x: lerp(p.x, r.x, a), y: lerp(p.y, r.y, a), z: lerp(p.z, r.z, a), psi: lerpAngle(p.psi, r.psi, a), stride: lerp(p.stride, r.stride, a) }; }); }

  tick(dt, time, players, live) {
    this.live = live; const { sim, world, hud, audio, wire } = this, evs = sim.racers.map(() => []), real = dt;
    if (this.slow > 0) { this.slow -= dt; dt *= 0.3; }                               // slow-motion finish
    if (live) for (const r of sim.humans()) {
      const p = players[r.human]; if (!here(r.human)) { if (p?.honk && !r.out) { this.honk(r); evs[sim.racers.indexOf(r)].push({ type: 'honk' }); } continue; } const cam = this.camOf(r);
      if (p.camera) { cam.mode = (cam.mode + 1) % CAMERA_MODES.length; hud.say(r.human, CAMERA_MODES[cam.mode]); }
      if (p.honk && !r.out) { this.honk(r); if (wire && !wire.guest) evs[sim.racers.indexOf(r)].push({ type: 'honk' }); }
    }
    if (wire?.guest) wire.pull(this, real, players, live, evs); else for (this.acc += dt; this.acc >= STEP; this.acc -= STEP) {
      this.snap(); sim.step(live ? players : []); for (const p of players) p.reset = false;
      sim.racers.forEach((r, i) => evs[i].push(...r.events.splice(0)));
    }
    wire?.push?.(evs, [], real); this.build(this.acc / STEP); wire?.predict?.(this, real);
    this.view.forEach((v, i) => {
      const r = sim.racers[i], human = here(r.human) && live;
      this.models[i].root.visible = !r.out; if (r.out) this.trails[i].mesh.visible = false;
      this.react(i, evs[i], live);
      if (r.out && !evs[i].length) return;
      this.models[i].pose(v, dt, time, v.finished ? (v.rank <= 3 ? 'cheer' : 'sulk') : undefined);
      if (!r.out) this.trails[i].update(v, dt);
      emitRunner(world.particles, r.out ? { ...v, speed: 0 } : v, dt, evs[i]);
      if (human) { audio.events(r.human, evs[i], v.speed / 48); feedRumble(this.input.slots[r.human].rumble, v, SURFACES[v.surface].rough, evs[i]); }
    });
    world.update(dt, sim.time, this.seats());
    if (sim.phase === 'done') this.idle += dt;
  }

  /** Something in the war went off at x, z: each player at this screen hears it from where they are. */
  hear(what, x, z) { if (this.live) for (const r of this.sim.locals()) this.audio.war(r.human, what, clamp(1 - Math.hypot(r.x - x, r.z - z) / 170, 0, 1) ** 1.6 / Math.sqrt(this.sim.locals().length)); }

  honk(r) {
    this.audio.honk(here(r.human) ? r.human : 3); this.world.particles.burst(r.x, r.y + 2.6, r.z, 8, 0xffffff, 5, 0.6);
    let n = 0; for (const o of this.sim.racers) if (o.ai && !o.out && Math.hypot(o.x - r.x, o.z - r.z) < 13) { o.ai.startle(); n++; this.world.particles.burst(o.x, o.y + 2.8, o.z, 6, 0xffe14d, 5, 0.7, 4); }
    if (n && here(r.human)) this.hud.say(r.human, n > 1 ? `${n} rivals rattled!` : 'Rival rattled!', '#ffe14d');
  }

  react(i, evs, live) {
    const r = this.sim.racers[i], h = r.human, hud = this.hud; if (e0(evs) && !here(h)) this.honk(r); if (h < 0 && live) return;
    for (const e of evs) {
      if (e.type === 'ring') this.world.wonders?.hit(e.i);
      const cam = this.camOf(r);
      if (e.type === 'reset') { if (here(h) || !live) cam.snap(); this.prev[i] = { x: r.x, y: r.y, z: r.z, psi: r.psi, stride: r.stride }; this.view[i] = { ...r }; }
      if (e.type === 'wall' && (here(h) || !live)) cam.kick(0.7 * e.force * (this.settings.trip === 'full' ? 1 : 0.4));
      if (!here(h)) continue;
      if (e.type === 'fling') { cam.kick(0.6); hud.say(h, e.say, '#5ff0df'); }
      if (e.type === 'ring' && e.n > 1) hud.say(h, e.n === 5 ? 'Perfect flight!' : `${e.n} rings!`, '#ffe14d');
      if (e.type === 'bonk') hud.say(h, e.say, '#ff9a4d');
      if (e.type === 'bombed') { cam.kick(1); hud.say(h, 'Direct hit!', '#ff9a4d'); }
      if (e.type === 'strafed') { cam.kick(0.5); hud.say(h, 'Strafed!', '#ff7a7a'); }
      if (e.type === 'geyser') { cam.kick(0.9); hud.say(h, 'Geyser!', '#ff9a4d'); }
      if (e.type === 'go') hud.say(h, 'Go!', '#7ff5c0');
      if (e.type === 'boost') hud.say(h, e.name, TIERS[e.tier] ?? '#5ff0df');
      if (e.type === 'lap') hud.say(h, e.final ? 'Final lap!' : `Lap ${e.lap}: ${fmt(r.lapTimes.at(-1))}`, '#ffd21f', 2);
      if (e.type === 'land' && e.grade === 'clean') hud.say(h, 'Clean landing!', '#7ff5c0');
      if (e.type === 'land' && e.grade === 'stumble') hud.say(h, 'Stumble!', '#ff7a7a');
      if ((e.type === 'finish' || e.type === 'eliminated') && this.sim.humans().every((x) => x.finished || x.out) && !this.wire?.guest) this.slow = 1.5;
    }
  }

  /** Build the panes for the post-processor and update cameras. */
  panes(split, dt, w, h, players, live) {
    const seats = this.seats(), rects = seats.length < 2 ? [[0, 0, 1, 1]] : seats.length > 2 ? [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5]] : split === 'horizontal' ? [[0, 0.5, 1, 0.5], [0, 0, 1, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    return seats.map((r, k) => {
      const [x, y, pw, ph] = rects[k], aspect = (pw * w) / (ph * h); let v = this.view[r.id]; const cam = this.camOf(r);
      if (r.out) v = this.view[this.sim.ranked[0].id];                                // knocked out: watch the leader
      if (dt || cam.yaw === null) cam.update(v, dt * (this.slow > 0 ? 0.5 : 1), { lookBack: live && players[r.human]?.lookBack, aspect, wide: aspect > 2.4, finished: v.finished && !r.out });
      else { cam.cam.aspect = aspect; cam.cam.updateProjectionMatrix(); }
      return { x, y, w: pw, h: ph, camera: cam.cam, seat: r, rush: v.boosting ? 1 : clamp((v.speed - 40) / 30, 0, 0.4), before: () => this.world.focus(v, cam.cam) };
    });
  }
  dispose() { this.world.dispose(); }
}
