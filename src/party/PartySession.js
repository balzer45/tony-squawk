// One minigame on screen: the party simulation, its set, the birds and the cameras. Same shape as game/Session.js, so main.js can run either.
import { GameBook } from '../game/tally.js';
import { heave } from './tread.js';
import { note } from './asked.js';
import { Booth, booths } from './booth.js';
import { countdown } from './hoopsClock.js';
import { createTalk } from './quizTalk.js';
import { fakeTalk } from './fakeTalk.js';
import { gabTalk } from './gabTalk.js';
import * as THREE from 'three';
import { clamp, lerp, lerpAngle, damp } from '../core/math.js';
import { FlamingoModel, resolveLook } from '../render/FlamingoModel.js';
import { Particles, disposeScene } from '../render/World.js';
import { KITS } from '../audio/sounds.js';
import { cutPose } from './cutPose.js';
import { FilmSound, shotOf } from './film.js';
import { barsOf, beside, boxOf, fitBetween, slide } from '../ui/scale.js';
import { Cues } from './cues.js';
import { flurry } from '../render/flurry.js';
import { groundMaterial, makeSky, setLook, PANE } from '../render/psychedelia.js';
import { lookOf } from '../render/styles.js';
import { feedRumble } from '../input/InputManager.js';
import { PartySim, STEP } from './PartySim.js';
import { SETS } from './sets.js';
import { dressGame } from './yuleSet.js';
import { FOOT, fitBall } from './rollSet.js';
import { clear } from './arena.js';
import { eyeOf, gunOf } from './ops.js';
import { BEAT } from './games.js';
import { drawParty } from './PartyHUD.js';
import { KillCam } from './killcam.js';
import { Director } from './director.js';
import { cinema } from '../core/cinema.js';
import { partyStats } from './stats.js';
import { buildTuning } from '../sim/tuning.js';
import { setSceneLook as bindScene } from '../render/tsl/index.js';
import { buildFor } from './sportBuild.js';
import { hoopsBuild } from './hoopsBody.js';
import { flootBuild } from './flootball.js';
import { parkBuild } from './park.js';
import { pitchBuild } from './pitch.js';

/** Each team sport measures its own birds: the place they play, what the roster lists, and the usual size of that place. */
const SITES = { hoops: hoopsBuild, floot: flootBuild, park: parkBuild, pitch: pitchBuild };

export const calm = { drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 }, pitch: 0, slope: 0, steer: 0, throttle: 0, brake: 0 };
const v3 = new THREE.Vector3(), here = (h) => h >= 0 && h < 4;

/** The numbers a model wants, from a bird b and where it is drawn, v. */
const stance = (b, v, ball = false) => (v.race ? { ...calm, ...v, ...v.race, speed: v.speed, airTime: v.grounded ? 0 : Math.max(v.airTime, 0.01) } : { ...calm, ...v, x: v.x, y: v.y + (ball ? FOOT : 0), speed: Math.min(34, v.speed * 1.7), fwd: v.speed, yawRate: clamp(v.yawRate ?? 0, -3, 3) * 0.6, boosting: b.dashT > 0 || b.chili > 0 || b.rush > 0.6, ...(b.cover ? { low: b.low } : {}), ...(b.took ? { pitch: b.mode === 'drop' ? -1.25 : b.mode === 'fly' ? (b.tip ?? 0) - 0.5 : 0, speed: b.grounded ? Math.min(34, v.speed) : 3 } : {}), ...(v.fly ? { pitch: v.fly === 'dive' ? -1.25 : v.fly === 'glide' ? -0.55 : 0, speed: 3 } : {}), airTime: v.grounded ? 0 : Math.max(v.airTime, 0.01), ...(ball ? { grounded: true, airTime: 0, pitch: 0, boosting: false, speed: Math.min(20, v.speed * 1.3) } : {}) });

export class PartySession {
  constructor(id, entrants, opts, { hud, audio, input, settings }) {
    const films = opts?.extra?.films ?? cinema.on; opts = { ...opts, extra: { ...opts?.extra, films, ...(!films && opts?.extra?.film ? { film: false } : {}) } };   // films switched off: straight to the game
    Object.assign(this, { party: true, hud, audio, input, settings, acc: 0, idle: 0, time: 0, looks: entrants.map((e) => e.look), born: entrants.map((e) => e.look), played: entrants.map((e) => e.human >= 0) });
    this.book = new GameBook(this); this.sim = new PartySim(id, entrants.map((e) => ({ ...e, human: e.boss ?? e.human })), opts); const s = this.sim; this.seats = new Map(); entrants.forEach((e, i) => { const b = s.birds[i]; if (b.human >= 0) this.seats.set(b.human, e.human); b.human = e.human; }); /* boss: the seat the hosting computer knows a player by */ const G = s.game, look = opts?.look ?? lookOf(G.biome, G.style), lit = look.light > 0.8 ? 1 : 0.8; this.id = id; this.buildKind = { hoops: 'hoops', flootball: 'floot', baseball: 'park', soccer: 'pitch' }[id] ?? null; this.humans = s.locals().sort((a, b) => a.human - b.human); this.shared = typeof G.camera === 'object'; this.first = G.camera === 'first'; this.motor = !!G.motor; this.gore = settings.gore !== false; this.taps = [[], [], [], []]; if (G.view) this.talk = (G.web ? gabTalk : id === 'who' ? fakeTalk : createTalk)(audio, this.sim);
    this.inks = look; setLook(look); const scene = new THREE.Scene(); bindScene(scene, look); this.world = { scene }; this.sky = makeSky(); scene.add(this.sky, new THREE.HemisphereLight(0xfff4fb, 0x9a78c8, 1.7 * lit));
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.4 * lit); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); const w = s.isle ? 52 : this.first ? Math.max(62, Math.hypot(s.hx, s.hz) * 0.98) : id === 'baseball' ? (s.game.park ? 62 : 42) : id === 'flootball' ? 58 : id === 'soccer' ? 46 : id === 'tennis' ? 30 : id === 'hang' ? 40 : id === 'golf' ? 44 : id === 'decathlon' ? 34 : this.shared ? 24 : 32; Object.assign(this.sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 1, far: s.isle ? 260 : this.first ? 190 : 120 }); this.sun.shadow.bias = -0.0008; this.sun.shadow.normalBias = 0.04; scene.add(this.sun, this.sun.target);
    const drop = { longShot: -1.2, tennis: -2, rollOut: (s.course?.low ?? 0) - 38, baseball: -0.6, flootball: -0.6, soccer: -0.6, hoops: -1.9, hang: 0 }[id] ?? -16; const land = new THREE.Mesh(new THREE.CircleGeometry(700, 64), groundMaterial()); land.renderOrder = 800; land.rotation.x = -Math.PI / 2; land.position.y = drop; scene.add(land); this.land = land;
    this.fx = new Particles(1400); scene.add(this.fx.mesh, flurry());
    this.tame = id === 'hang' ? null : this.first || s.isle ? 'all' : 'trunk'; const light = !this.shared && this.humans.length > 2; this.models = entrants.map((e) => new FlamingoModel(e.look, { tame: this.tame, simple: e.human < 0, npc: e.human < 0, light: light || !here(e.human) })); this.models.forEach((m) => scene.add(m.root)); if (this.buildKind) this.fitAll();
    this.discs = s.birds.map((b) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.78, 1.12, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: b.human >= 0 ? 0.95 : 0.55, depthWrite: false })); m.renderOrder = 2; scene.add(m); return m; });
    this.scene = scene; this.watching = {}; const had = new Set(scene.children); this.set = (opts?.set ?? SETS[id])(s, scene, this); if (!opts?.set) this.yule = dressGame(id, s, scene, scene.children.filter((o) => !had.has(o))); if (s.bend?.night) scene.traverse((o) => { if (o.isLight) o.intensity *= o === this.sun ? 0.06 : 0.2; });
    // Whoever rolls about in a ball stays inside it, however tall: measured once, over running, standing, cheering and sulking.
    if (id === 'rollOut') this.fits = this.models.map((m, i) => fitBall(m, [0, 0.13, 0.31, 0.47].flatMap((t) => [[0, undefined], [15, undefined], [0, 'cheer'], [0, 'sulk']].map(([speed, mood]) => () => (m.glide = null, m.pose(stance(s.birds[i], { ...s.birds[i], x: 0, y: 0, z: 0, psi: 0, stride: t * 4, speed }, true), 1 / 15, t * 3.7, mood, null))))));
    this.colors = s.birds.map((b) => b.color); this.cams = Array.from({ length: Math.max(1, this.shared ? 1 : this.humans.length) }, () => new THREE.PerspectiveCamera(60, 1, 0.1, 2000)); this.eyes = this.cams.map(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), on: false }));
    for (const e of entrants) if (here(e.human)) audio.tune(e.human, e.look?.form); this.shown = this.models.map(() => true); this.snap(); this.build(1); hud.msg = []; this.director = new Director(this); this.kcam = this.first ? new KillCam(this) : null; if (booths(s)) this.booth = new Booth({ audio, sim: s });
  }
  /** New clothes, parts or a name for one bird, while everything goes on. */
  redress(i, name, look, mods) {
    const b = this.sim.birds[i], old = this.models[i]; if (!b) return; this.scene.remove(old.root); disposeScene(old.root); this.looks[i] = look; this.models[i] = new FlamingoModel(look, { tame: this.tame, light: !here(b.human) || (!this.shared && this.humans.length > 2) }); this.scene.add(this.models[i].root); b.name = name; b.S = partyStats(buildTuning(mods)); if (this.buildKind) this.fitBuild(i, true); if (here(b.human)) this.audio.tune(b.human, look?.form);
  }
  snap() { const g = this.sim.goose; if (g) this.flock = { x: g.x, z: g.z }; this.prev = this.sim.birds.map((b) => ({ x: b.x, y: b.y, z: b.z, psi: b.psi, stride: b.stride, view: b.view, tilt: b.tilt, ads: b.ads, duck: b.duck, flat: b.flat, ...(b.ball ? { bx: b.ball.x, by: b.ball.y, bz: b.ball.z } : {}) })); }
  build(a) {
    const g = this.sim.goose; if (g) this.goose = { ...g, x: lerp(this.flock.x, g.x, a), z: lerp(this.flock.z, g.z, a) };   // drawn at the same moment as the birds on its back
    this.view = this.sim.birds.map((b, i) => { const p = this.prev[i], o = b.ball, q = !o || Math.hypot(o.x - p.bx, o.z - p.bz) > 5 ? 1 : a, ball = o ? { bx: lerp(p.bx, o.x, q), by: lerp(p.by, o.y, q), bz: lerp(p.bz, o.z, q) } : null; const far = Math.hypot(b.x - p.x, b.z - p.z) > 4; if (far) return { ...b, ...ball };
      return { ...b, ...ball, x: lerp(p.x, b.x, a), y: lerp(p.y, b.y, a), z: lerp(p.z, b.z, a), psi: lerpAngle(p.psi, b.psi, a), stride: lerp(p.stride, b.stride, a), view: lerpAngle(p.view, b.view, a), tilt: lerp(p.tilt, b.tilt, a), ...(this.first ? { ads: lerp(p.ads, b.ads, a), duck: lerp(p.duck, b.duck, a), flat: lerp(p.flat, b.flat, a) } : {}) }; });
  }
  /** Basketball: players change birds in the middle of play, and birds change places with the bench. On a LAN only the facts travel, so every computer works out here who that is. */
  reseat() {
    const s = this.sim; if (!s.people) return; if (this.wire?.guest && s.birds.some((b) => b.pilot !== undefined)) for (const b of s.birds) b.human = b.pilot >= 0 ? this.seats.get(b.pilot) ?? b.pilot : -1;   // only where the sport keeps a pilot apart from the person (the small ballpark has neither)
    const now = s.locals().sort((a, b) => a.human - b.human); if (now.length !== this.humans.length || now.some((b, i) => b !== this.humans[i])) { this.humans = now; s.birds.forEach((b, i) => { this.discs[i].material.opacity = b.human >= 0 ? 0.95 : 0.55; }); }
    this.worn ??= s.birds.map((b) => b.id); s.birds.forEach((b, i) => { if (b.who === this.worn[i]) return; this.worn[i] = b.who; const p = s.people[b.who]; if (!p) return; if (!s.reserves) b.S = p.S; this.wear(i, p.look ?? this.born[b.who] ?? this.looks[i]); });   // a bench bird (sportRotation.rotate) already carries its own S; here only the clothes and the model change
    if (this.buildKind) s.birds.forEach((b, i) => this.fitBuild(i));
  }
  /** The size its own sport measured for the bird in a seat. All four fill b.build (basketball) or b.ath (the field sports), and swap it with the bird. */
  buildOf(i) {
    const b = this.sim.birds[i], kind = this.buildKind, kept = kind === 'hoops' ? b.build : b.ath;
    return kept ?? this.built?.[i] ?? SITES[kind](b);
  }
  /** Make the bird in a seat stand at its sport's size, in place: new legs, neck, frame, wings and strip, no new meshes on a swap. The profile object is the cache; the sports replace it only when the bird does. */
  fitBuild(i, force = false) {
    const m = this.models[i]; if (!m || !this.buildKind) return; const p = this.buildOf(i);
    if (!force && this.built?.[i] === p) return; (this.built ??= [])[i] = p;
    m.setBuild?.(buildFor(p, this.buildKind));
  }
  /** Every seat at its sport's size: once when a game opens, and whenever a bird takes another place. */
  fitAll() { this.built = []; for (let i = 0; i < this.models.length; i++) this.fitBuild(i, true); }
  /** Another bird takes this place on the court. */
  wear(i, look) { const old = this.models[i]; this.scene.remove(old.root); disposeScene(old.root); this.looks[i] = look; this.models[i] = new FlamingoModel(look, { tame: this.tame, simple: true, npc: !this.played[this.sim.birds[i].who ?? i], light: true }); this.scene.add(this.models[i].root); if (this.buildKind) this.fitBuild(i, true); this.set.dress?.(i); }
  tick(dt, time, players, live) {
    if (this.talk) { this.talk.tick(live); this.sim.hosting = this.talk.busy; } (this.cues ??= new Cues(this.audio)).tick(this, live); if (this.sim.film) (this.filmSound ??= new FilmSound(this.audio)).tick(this, live);
    const { sim, audio, wire } = this, evs = sim.birds.map(() => []), told = []; this.time += dt; players.forEach((p, i) => { (this.taps[i] ??= []).push(...(p.taps ?? [])); p.taps = this.taps[i]; }); players = this.set.sticks?.(players, dt, live) ?? players;   // a fast screen has frames with no step in them
    if (wire?.guest) { wire.pull(this, dt, players, live, evs); players.forEach((p, i) => { this.taps[i].length = 0; }); } else if (live || sim.phase === 'done') for (this.acc += dt; this.acc >= STEP; this.acc -= STEP) {
      this.snap(); sim.step(live ? players : []); this.reseat(); players.forEach((p, i) => { this.taps[i].length = 0; });
      sim.birds.forEach((b, i) => evs[i].push(...b.events.splice(0))); const m = sim.marks.splice(0); if (wire) told.push(...m); this.marks(m);
    }
    if (sim.q !== this.lastQ && (this.id === 'quiz' || this.id === 'kingdom')) { const q = sim.q?.q; if (q && q !== this.lastQ?.q) note(q); this.lastQ = sim.q; }
    this.reseat(); if (this.id === 'hoops') { sim.bare = !wire && this.settings?.meter === 'off'; const c = countdown(sim, this.beeps); this.beeps = c.now; for (const k of c.say) audio.party(this.humans[0]?.human ?? 0, [{ type: k === 'shot' ? 'shotclock' : k }]); } wire?.push?.(evs, told, dt); this.build(this.acc / STEP); wire?.predict?.(this, dt); this.set.film?.(dt, this.view); const over = sim.phase === 'done'; this.kcam?.step(dt, players); if (this.booth && (live || over)) { if (this.settings.booth === 'off') this.booth.stop(); else { this.booth.words = this.settings.booth === 'words'; this.booth.update(dt); } }
    if (live || over) this.book.frame(live ? dt : 0); const D = this.director, again = D.mode === 'replay'; D.tick(live, dt); if (again) { D.rewind(); dt *= sim.cine.rate; } else if (live) D.keep(); this.view.forEach((v, i) => {
      const b = sim.birds[i], m = this.models[i]; if (sim.isle && !b.out && this.humans.length && !this.near(v)) { m.root.visible = this.discs[i].visible = this.shown[i] = false; this.react(b, evs[i]); return; } const ball = this.id === 'rollOut', gone = (this.id === 'fowl' && b.ghost) || b.out && !(over && sim.game.survival && b.rank === 1) && !(this.first && this.gore && !b.gibbed); const saga = D.met, act = saga && D.saga.pose(i, saga[0]); m.root.visible = !!act || !gone && (ball || v.y > -14) && !(b.mode === 'rest' && b.got === 0);
      const dancing = this.id === 'danceOff' ? (over ? b.rank <= 3 : b.combo > 0) : over ? b.rank === 1 : b.finished, mood = act ? undefined : dancing || D.proud(i) ? 'cheer' : (over && !dancing) || b.stun > 0.05 || (this.id === 'danceOff' && b.grade?.text === 'Missed') ? 'sulk' : undefined, t = this.id === 'danceOff' && !over ? (sim.time / (BEAT * 2)) * ((Math.PI * 2) / 7) : this.time + i;
      const f = stance(b, v, ball); if (sim.game.pace) f.pin = b.down ? 0 : sim.game.pace(v.speed); if (sim.game.tread) f.heave = b.down ? null : heave((this.trod ??= [])[i] ??= {}, v, dt); m.pose(f, dt, t, this.first && b.out ? undefined : mood, act ?? cutPose(sim, i, this.time) ?? this.set.flair?.(i, v, dt, this.time) ?? null);
      if (b.safe > 0 && !over && sim.phase === 'play') m.root.scale.setScalar((1 - 0.06 * (0.5 + 0.5 * Math.sin(this.time * 9))) * (this.fits?.[i] ?? 1)); else m.root.scale.setScalar(this.fits?.[i] ?? 1);
      const d = this.discs[i], y = ball || this.id === 'longShot' ? (b.mode === 'slide' || b.mode === 'rest' ? 0 : -99) : sim.game.floor(sim, v.x, v.z, b); d.visible = m.root.visible && !b.out && y > -50; d.position.set(v.x, y + 0.06, v.z);
      this.shown[i] = m.root.visible; this.react(b, evs[i]); this.set.hear?.(b, evs[i]); if (live && this.id === 'hoops' && !here(b.human)) for (const e of evs[i]) if (e.type === 'dribble' || e.type === 'squeak') this.audio.foley?.event?.(this.humans[0]?.human ?? 0, e, { g: 0.45 }); if (here(b.human) && live) { if (this.motor) this.audio.foley?.car?.(b.human, evs[i]); if (this.motor) this.set.shake(b, evs[i], this.input.slots[b.human].rumble); else { audio.events(b.human, evs[i], v.speed / (v.race ? 48 : 14)); audio.party(b.human, evs[i]); } if (!this.motor) feedRumble(this.input.slots[b.human].rumble, { ...f, fwd: 0, brake: 0 }, 0, evs[i]); for (const e of evs[i]) if (e.type === 'crack') this.input.slots[b.human].rumble.jolt(0.4 + 0.6 * e.q, 0.8, 200); else if (e.type === 'toss' && e.clean) this.input.slots[b.human].rumble.jolt(0.2, 0.55, 70); else if (e.type === 'thwack') this.input.slots[b.human].rumble.jolt(e.force, e.force * 0.7, 160); else if (e.type === 'clang' || e.type === 'parry') this.input.slots[b.human].rumble.jolt(0.3, 0.9, e.type === 'parry' ? 240 : 110); else if (e.type === 'soon') this.input.slots[b.human].rumble.jolt(0.12 + 0.2 * e.q, 0.5, 60); else if (e.type === 'light') this.input.slots[b.human].rumble.jolt(1, 1, 380); else if (e.type === 'hurt' || e.type === 'dash') this.input.slots[b.human].rumble.jolt(0.35, 0.3, 120); else if (e.type === 'shot') { const k = e.gun ? 6 + gunOf(b).kick * 400 : 0; this.input.slots[b.human].rumble.jolt(k * 0.022, 0.16 + k * 0.012, 50 + k * 3); } else if (e.type === 'ready') this.input.slots[b.human].rumble.jolt(0.8, 0.8, 420); }
    });
    this.set.update?.(dt, this.time, this.view); if (again) D.back(); this.fx.update(dt); if (over && !this.kcam?.busy) this.idle += dt;
    const c = this.set.focus ? this.set.focus() : this.first || this.shared || !this.humans.length ? { x: 0, y: 0, z: 0 } : this.humans.reduce((a, b) => ({ x: a.x + b.x / this.humans.length, y: a.y + b.y / this.humans.length, z: a.z + b.z / this.humans.length }), { x: 0, y: 0, z: 0 }); this.sun.target.position.set(c.x, c.y, c.z); if (sim.isle) return; const far = this.first ? 2 : 1; this.sun.position.set(c.x - 14 * far, c.y + 42 * far, c.z - 18 * far);
  }
  /** One bird posed as v says, for a killcam. */
  stand(i, v, dt) { this.models[i].pose(stance(v, v), dt, this.time + i); this.models[i].root.scale.setScalar(1); }
  /** Close enough to somebody at this screen to be worth drawing. */
  near(v) { if (v.fly === 'ride' && v.id >= [40, 40, 25, 12, 10][this.humans.length]) return false; const far = this.humans.length > 2 ? 230 : 330; return this.humans.some((b) => { const o = this.view[this.watching[b.id] ?? b.id]; return Math.abs(o.x - v.x) < far && Math.abs(o.z - v.z) < far; }); }
  react(b, evs) {
    const fx = this.fx; for (const e of evs) {
      if (e.type === 'eliminated') { e.heard = true; const [i, g] = this.shared || !this.humans.length ? [this.humans[0]?.human ?? 0, 0.75] : this.ears(b); this.audio.squawk?.(i, g ** 0.7, b.id * 3 + b.name.length, b.lost, this.looks[b.id]?.form?.voice); }
      if (e.type === 'say') { if (here(b.human)) this.hud.say(b.human, e.text, e.color, 1.5); }
      else if (e.type === 'land' && e.force > 0.3) fx.burst(b.x, b.y + 0.1, b.z, 8, 0xffffff, 5, 0.4); else if (e.type === 'dash') fx.burst(b.x, b.y + 0.8, b.z, this.sparks(12), [b.color, 0xffffff], 7, 0.45, 6);
      else if (e.type === 'eliminated' && this.first && this.gore) continue; else if (e.type === 'eliminated') fx.burst(b.x, Math.max(b.y, -4) + 1.4, b.z, 40, [b.color, 0xffffff], 10, 1.2, 5); else if (e.type === 'boost') fx.burst(b.x, b.y + 1.5, b.z, this.sparks(26), [b.color, 0xffd21f], 9, 0.7, 5);
      else if (e.type === 'finish' && b.rank === 1) fx.burst(b.x, Math.max(0, b.y) + 3, b.z, 120, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 16, 2.2, 6);
    }
  }
  /** In a fast chase view a full burst goes off right in front of the camera, one after another, and flickers. */
  sparks(n) { return this.sim.game.crisp ? Math.ceil(n / 7) : n; }
  marks(list) {
    const fx = this.fx, S = { pow: [14, 9, 0.5, 6], poof: [50, 11, 1.4, 4], crumble: [5, 4, 0.5, 14], boom: [110, 20, 1.3, 9], yum: [9, 5, 0.5, 3], splash: [50, 11, 0.9, 12], spat: [6, 5, 0.35, 12], plop: [6, 3, 0.35, 10], drip: [12, 5, 0.45, 12], catch: [30, 8, 0.8, 9], ring: [36, 9, 0.9, 5], spark: [16, 9, 0.4, 14], green: [18, 6, 0.55, 5] };
    for (const m of list) { this.set.mark?.(m); if (m.sound) this.audio.party(this.humans[0]?.human ?? 0, [{ force: 0.6, q: 0.5, lane: m.lane ?? 0, type: m.sound }]); else this.audio.foley?.has && this.heardMark(m); if (this.first && this.warMark(m)) continue; if (m.type === 'hitch') { this.humans.forEach((b, k) => { if (b.id === m.o || b.id === m.by) this.eyes[k].shake = Math.max(this.eyes[k].shake ?? 0, m.heavy ? 1 : 0.4); }); continue; } if (m.type === 'spark') m.color = '#ffe27a'; if (m.type === 'beat') { this.audio.beat(m.n); this.beat = this.time; continue; } const q = S[m.type]; if (q) fx.burst(m.x, m.y, m.z, this.sparks(q[0]), m.type === 'crumble' ? 0xff7a14 : m.type === 'boom' ? [m.color ?? 0xff7a14, 0xffd21f, 0xffffff] : this.sim.game.crisp ? m.color ?? 0xffffff : [m.color ?? 0xffffff, 0xffffff], q[1], q[2], q[3]); if (m.type === 'boom') this.audio.party(0, [{ type: 'hurt' }]); }
  }
  /** Something in the arena without a sound of its own: as loud as it is near. */
  get foley() { return KITS[this.id] ?? null; }
  heardMark(m) { if (m.type === 'eliminated' || !Number.isFinite(m.x)) return; const [i, g] = this.shared || !this.humans.length ? [this.humans[0]?.human ?? 0, 0.8] : this.ears(m); if (g > 0.12) this.audio.foley?.event?.(i, m, { g: g ** 0.7 * 0.8 }); }
  /** Which player is nearest to a sound, and how loud it is there. */
  ears(m) { let i = 0, g = 0; for (const b of this.humans) { const q = 1 / (1 + Math.hypot(b.x - m.x, b.z - m.z) / 11); if (q > g) { g = q; i = b.human; } } return [i, g]; }
  /** The loudest pair of ears hears each shot once, quieter the further off it is. */
  warMark(m) {
    const fx = this.fx, near = () => this.ears(m);
    if (m.type === 'bang') { const [i, g] = near(); this.audio.gun(i, m.gun, m.quiet ? g ** 1.6 : g, m); } else if (m.type === 'flash') { const [i, g] = near(); this.audio.flash?.(i, g ** 0.6); } else if (m.type === 'jet') this.audio.jet();
    else if (m.type === 'chip') { for (let k = 0; k < 3; k++) fx.emit(m.x, m.y, m.z, m.nx * 3 + (Math.random() - 0.5) * 3, m.ny * 3 + Math.random() * 3, m.nz * 3 + (Math.random() - 0.5) * 3, k ? 0xd8cbb8 : 0xffc46a, 0.3, 12); }
    else if (m.type === 'feather') { fx.burst(m.x, m.y, m.z, 4, [0xffffff, 0xffc9dc], 3, 0.6, 3); if (this.gore) { const r = () => Math.random() - 0.5; for (let k = 0; k < (m.head ? 16 : 9); k++) { const v = 2 + Math.random() * 7; fx.emit(m.x, m.y, m.z, m.dx * v + r() * 3, m.dy * v + 1.5 + r() * 3, m.dz * v + r() * 3, k % 3 ? 0x9c0012 : 0xd3101f, 0.7, 15); } } }
    else if (m.type === 'guard') { const [i, g] = near(); this.audio.gun(i, 'm249', g); fx.burst(m.x, m.y, m.z, 6, [0xffd27a, 0xffffff], 6, 0.3, 12); }
    else if (m.type === 'poof' && this.gore) { const r = () => Math.random() - 0.5; for (let k = 0; k < (m.burst ? 110 : 40); k++) { const v = m.burst ? 11 : 5; fx.emit(m.x + r() * 0.6, m.y + r(), m.z + r() * 0.6, r() * v * 1.6, Math.random() * v, r() * v * 1.6, k % 4 ? 0x8a0010 : 0xc81020, 1.1, 14); } fx.burst(m.x, m.y, m.z, m.burst ? 34 : 12, [m.color, 0xffffff], 6, 1.8, 2); const [i, g] = near(); this.audio.splat?.(i, g, m.burst); this.humans.forEach((b) => { if (Math.hypot(b.x - m.x, b.z - m.z) < 5 && b.id !== m.id) b.spray = this.time; }); }
    else if (m.type === 'blast') { const [i, g] = near(); this.audio.blast(i, m.small ? g * 0.45 : g); fx.burst(m.x, m.y + 0.4, m.z, m.small ? 16 : 46, [0xff9a3d, 0xffd27a, 0x8a6f86], 15, 0.8, 14); this.humans.forEach((b, k) => { const d = Math.hypot(b.x - m.x, b.z - m.z); if (d < 16 && !m.small) { this.eyes[k].shake = Math.max(this.eyes[k].shake ?? 0, 1 - d / 16); this.input.slots[b.human].rumble.jolt(1 - d / 20, 0.6 - d / 40, 350); } }); }
    else return false; return true;
  }
  /** Chase views need a pane each; everything else shares one screen. */
  panes(split, dt, w, h) {
    const n = this.shared || this.director.mode || this.sim.flag === 'cheer' /* the winners' party: one big picture for everybody */ ? 1 : Math.max(1, this.humans.length), rects = n < 2 ? [[0, 0, 1, 1]] : n > 2 ? [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5]] : split === 'horizontal' ? [[0, 0.5, 1, 0.5], [0, 0, 1, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];
    return Array.from({ length: n }, (_, k) => { const [x, y, pw, ph] = rects[k], aspect = (pw * w) / (ph * h), cam = this.cams[k], seat = this.shared ? null : this.humans[k] ?? this.sim.birds[0]; this.aim(cam, k, seat, aspect, dt); return { x, y, w: pw, h: ph, camera: cam, seat, rush: seat && seat.dashT > 0 ? 0.5 : 0, free: this.sim.game.free || ['first', 'orbit', 'stroll'].includes(this.sim.game.camera) ? 1 : 0, crisp: !!this.sim.game.crisp, still: !!this.set.still, before: () => { this.sky.position.copy(cam.position); this.set.before?.(cam, seat); }, after: (r) => this.set.after?.(cam, seat, r) }; });
  }
  /** Through the bird's own eyes. Knocked out, you watch whoever got you. */
  eyesOf(cam, k, seat, aspect, dt) {
    const E = this.eyes[k], v = this.view[seat.id], G = gunOf(v), base = (aspect > 2.4 ? 50 : 66) + (v.rush ? 9 * v.rush * v.rush : 0), t = clamp(v.ads, 0, 1), z = t * t * (3 - 2 * t); E.shake = damp(E.shake ?? 0, 0, 5, dt); const wob = E.shake * 0.05;
    cam.near = this.sim.isle ? 0.06 : 0.04; cam.far = this.sim.isle ? 3200 : 1500; cam.fov = lerp(base, G.fov * (base / 66), z); const K = this.kcam?.now(seat.id); if (K) return this.kcam.aim(K, cam, base);
    if (v.out && v.back > 60 && !(this.sim.isle && v.wind > 0) && this.sim.phase === 'play') { const all = this.sim.birds.filter((b) => !b.out && b.id !== seat.id), mates = this.sim.rule?.teams || this.sim.flock > 1 ? all.filter((b) => b.team === seat.team) : all, list = mates.length ? mates : all; if (list.length && this.sim.time - v.outAt > 2.2) { const o = this.view[list[(seat.watch ?? 0) % list.length].id], q = Math.cos(o.tilt); this.watching[seat.id] = o.id; cam.fov = base; const y = o.y + eyeOf(o); cam.position.set(o.x, y, o.z); E.l.set(o.x + Math.sin(o.view) * q * 10, y + Math.sin(o.tilt) * 10, o.z + Math.cos(o.view) * q * 10); cam.lookAt(E.l); return; } } delete this.watching[seat.id];
    if (v.out) { const o = v.killer && this.view[v.killer.id]; cam.fov = base; cam.position.set(v.x - Math.sin(v.view) * 2.5, v.y + 5.2, v.z - Math.cos(v.view) * 2.5); if (o && !o.out) v3.set(o.x, o.y + 2, o.z); else v3.set(v.x, v.y + 1, v.z); E.l.lerp(v3, 1 - Math.exp(-5 * dt)); cam.lookAt(E.l); return; }
    // Riding the goose or in the air, you see yourself from behind.
    if (v.fly) { const ride = v.fly === 'ride', far = ride ? 21 : 8.5, up = ride ? 8 : 3.2, q = Math.cos(v.tilt - (ride ? 0.18 : 0.12)), n = Math.sin(v.tilt - (ride ? 0.18 : 0.12)), X = ride ? this.goose.x : v.x, Z = ride ? this.goose.z : v.z, x = X - Math.sin(v.view) * q * far, z = Z - Math.cos(v.view) * q * far, y = Math.max(v.y + up - n * far, this.sim.land(x, z) + 1.2); cam.fov = ride ? 62 : base + (v.fly === 'dive' ? 10 : 2); cam.position.set(x, y, z); E.l.set(X + Math.sin(v.view) * q * 14, v.y + up * 0.55 + n * 14, Z + Math.cos(v.view) * q * 14); cam.lookAt(E.l); return; }
    const go = clamp(v.speed / 9, 0, 1) * (v.grounded ? 1 : 0) * (1 - 0.8 * z), c = Math.cos(v.tilt), y = v.y + eyeOf(v) + Math.abs(Math.sin(v.stride * Math.PI)) * 0.07 * go; cam.position.set(v.x, y, v.z); E.l.set(v.x + Math.sin(v.view) * c * 10, y + Math.sin(v.tilt) * 10, v.z + Math.cos(v.view) * c * 10); cam.lookAt(E.l);
    cam.rotateZ(Math.sin(v.stride * Math.PI) * 0.006 * go + Math.sin(this.time * 43) * wob + (v.slide > 0 ? 0.05 : 0)); cam.rotateX(Math.sin(this.time * 51) * wob);
  }
  /** While a card covers the upper half, the picture moves down until every head is below it. */
  under(cam, G, dt) {
    const { w, h, size = 1 } = this.hud, u = clamp(Math.min(w / 1200, h / 760), 0.55, 1.4) * size, card = G.covers(this.sim, w, h, u) / h; let need = 0; if (card) { cam.clearViewOffset(); cam.updateMatrixWorld(); for (const v of this.view) { v3.set(v.x, v.y + 3.5, v.z).project(cam); need = Math.max(need, card + 0.015 - (1 - v3.y) / 2); } }
    this.low = damp(this.low ?? 0, Math.min(0.24, need), 7, dt); if (this.low > 0.002) slide(cam, this.low); else cam.clearViewOffset();
  }
  aim(cam, k, seat, aspect, dt) {
    const G = this.sim.game, E = this.eyes[k]; cam.aspect = aspect;
    const film = G.mindful ? shotOf(this.sim, this.view) : null, D = this.director; if (D.mode) { D.aim(cam, aspect); E.on = false; this.low = 0; if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1; return; }
    if (film) { cam.fov = film.lensFor ? film.lensFor(film.fov, aspect) : film.fov * Math.max(1, Math.min(1.5, 1.35 / aspect)); cam.position.set(...film.p); cam.lookAt(...film.l); if (film.roll) cam.rotateZ(film.roll); }
    else if (G.eye) { const e = this.set.eye?.(dt, aspect) ?? G.eye(this.sim), far = e.cut ? 1 : Math.max(1, 1.4 / aspect), r = E.on && !e.cut && !E.cut ? 1 - Math.exp(-e.rate * dt) : 1; E.on = true; E.cut = e.cut; E.fov = lerp(E.fov ?? e.fov, e.fov, r); E.p.lerp(v3.set(...e.p), r); E.l.lerp(v3.set(...e.l), r); cam.fov = E.fov; cam.position.copy(E.p).sub(E.l).multiplyScalar(far).add(E.l); cam.lookAt(E.l); }
    else if (this.shared) { const c = G.camera, far = Math.max(1, 1.5 / aspect); cam.fov = c.fov; cam.position.set(0, c.y * far, -c.z * far); cam.lookAt(0, c.look ?? 0, c.at ?? 0); }
    else if (this.set.lens?.(cam, k, seat, this.view[seat.id], dt, aspect, E)) void 0;
    else if (this.first) this.eyesOf(cam, k, seat, aspect, dt);
    else {
      const v = this.view[seat.id], s = Math.sin(v.view), c = Math.cos(v.view); cam.fov = (aspect > 2.4 ? 46 : 62) + (v.took ? (E.wide = damp(E.wide ?? 0, v.rush * 11, 4, dt)) : 0);
      if (G.camera === 'orbit') {
        const SHOULDER = G.shoulder, wob = (E.shake = damp(E.shake ?? 0, 0, 7, dt)) * 0.3, q = Math.cos(v.tilt), d = v3.set(s * q, Math.sin(v.tilt), c * q), px = v.x - c * SHOULDER.side, py = v.y + SHOULDER.up, pz = v.z + s * SHOULDER.side; let back = SHOULDER.back; for (; back > 1.2; back -= 0.4) { const X = px - d.x * back, Z = pz - d.z * back; if (Math.abs(X) < G.half + 1.5 && Math.abs(Z) < G.half + 1.5 && clear(this.sim, px, pz, X, Z, py - d.y * back)) break; }
        E.back = damp(E.back ?? back, back, back < (E.back ?? back) ? 30 : 5, dt); cam.position.set(px - d.x * E.back, Math.max(0.5, py - d.y * E.back), pz - d.z * E.back); cam.position.x += Math.sin(this.time * 47) * wob; cam.position.y += Math.sin(this.time * 53) * wob; cam.lookAt(cam.position.x + d.x * 10, cam.position.y + d.y * 10, cam.position.z + d.z * 10); this.models[seat.id].root.visible &&= E.back > 2;
      } else {
        const air = this.id === 'longShot', back = air ? 10 : 11.5, up = air ? (v.mode === 'fly' || v.mode === 'drop' ? 5.5 : 4.5) : 6.4, tx = v.x + s * (air ? 9 : 7), ty = v.y + (air ? (v.mode === 'drop' ? -10 : v.mode === 'fly' ? -1.6 + v.tip * 8 : 1) : 1.2), tz = v.z + c * (air ? 9 : 7); v3.set(v.x - s * back, v.y + up, v.z - c * back);
        const jump = !E.on || E.p.distanceTo(v3) > 30; if (jump) { E.p.copy(v3); E.l.set(tx, ty, tz); E.on = true; } else { const r = 1 - Math.exp(-9 * dt); E.p.lerp(v3, r); E.l.lerp(v3.set(tx, ty, tz), 1 - Math.exp(-10 * dt)); } cam.position.copy(E.p); cam.lookAt(E.l);
      }
    }
    if (film) this.low = 0; if (G.covers && !film) this.under(cam, G, dt); else if (this.shared && !film) fitBetween(cam, barsOf(this.hud.w, this.hud.h, this.hud.size, G.bars)); else if (cam.view) cam.clearViewOffset();
    if (this.id === 'kingdom' && this.sim.phase === 'done') {
      const panel = typeof document !== 'undefined' ? document.getElementById('panel') : null, card = panel && !panel.hidden ? panel.querySelector('.card') : null;
      let target = 0;
      if (card && aspect > 1.1) { const vw = typeof innerWidth === 'number' && innerWidth > 0 ? innerWidth : this.hud.w, right = boxOf(card).right, share = right > 0 ? right / vw : beside(600, vw); target = clamp(share * 0.5, 0, 0.28); }
      this.winShift = damp(this.winShift ?? 0, target, 6, dt);
      if (this.winShift > 0.002) { const W = 1000 * aspect, y = cam.view?.enabled ? cam.view.offsetY : 0; cam.setViewOffset(W, 1000, -this.winShift * W, y, W, 1000); }
    }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1;
  }
  /** quiet: only the pane borders, for when a menu card is up. */
  draw(ps, dt, quiet) {
    drawParty(this.hud, this, ps, dt, quiet); if (!this.trial || quiet) return; const H = this.hud, { g, w, h } = H, u = Math.max(0.6, Math.min(1.5, w / 1200, h / 760)), t = 'Practice. Pause when you are ready to play for real'; g.font = `${18 * u}px "Arial Rounded MT Bold",system-ui`; const W = g.measureText(t).width + 40 * u, y = h * 0.13;
    g.fillStyle = 'rgba(42,13,63,.9)'; g.strokeStyle = '#7ff5c0'; g.lineWidth = 3; g.beginPath(); g.roundRect((w - W) / 2, y, W, 36 * u, 18 * u); g.fill(); g.stroke(); g.fillStyle = '#7ff5c0'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, w / 2, y + 24 * u);
  }
  dispose() { this.talk?.end(); this.booth?.stop(); this.set.dispose?.(); disposeScene(this.world.scene); }
}
