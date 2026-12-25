// Plays one scene on its set: puts the actors in place, points the camera at whoever is talking, and lets them act a little.
import { Bricks } from '../hangout/bricks.js';
import { BITS, DRESS, TREES, garland, standAt } from '../render/yule.js';
import { sleighTeam } from '../render/sleigh.js';
import * as THREE from 'three';
import { Stage } from '../render/Stage.js';
import { disposeScene } from '../render/World.js';
import { TRIP } from '../render/psychedelia.js';
import { clamp, damp } from '../core/math.js';
import { CAST } from './cast.js';
import { SETS } from './sets.js';
import { THINGS } from './things.js';

const CONFETTI = [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], SPOTS = [[-4.7, -1.3], [4.9, -1.4], [-6.1, -2], [6.2, -2.2], [-0.2, -2.4], [-7.4, -2.6]];
/** A LAN crew past four stands at the back and says nothing. */
const BACK = [[-2.7, -3.7], [2.7, -3.7], [-5.4, -4], [5.4, -4], [0, -4.2]];
const DEEP = -400;                      // showcases stand far below the set, where no other camera looks
const turnTo = (a, b) => { const d = b - a; return d - Math.PI * 2 * Math.round(d / (Math.PI * 2)); };

export class SceneStage extends Stage {
  /** crew: { p1, buddy, p3, p4 } and up to p8, with looks. gray: how drained the world is as the scene opens. */
  constructor(set, crew, { gray = 0 } = {}) {
    const S = SETS[set]; super(S.biome, S.style, S.tint); this.set = set; this.crew = crew; this.actors = {}; this.move = S.build(this); this.gray = gray; TRIP.uGray.value = gray; this.shot = { kind: 'wide', who: null, t: 0 }; this.talk = 0; this.cover = 0.3; this.beside = 0;
  }
  /** Christmas: a tree, presents, lights overhead and falling snow. */
  dress() {
    const B = new Bricks(this.scene, { size: 90, shade: false, plain: true }), [C, bits] = DRESS[this.biome] ?? DRESS.boardwalk; (TREES[this.biome] ?? TREES.frozen)(standAt(B, -0.2, 0, -5.4, 0, 0.62), C); BITS.gifts(standAt(B, 1.9, 0, -4.6, 0.3, 0.42), C); BITS.gifts(standAt(B, -2.4, 0, -4.8, -0.5, 0.36), C); BITS[bits[0]](standAt(B, 7.2, 0, -4, -0.4, 0.55), C); BITS[bits[1]](standAt(B, -7.6, 0, -3.6, 0.4, 0.55), C);
    garland(B, [-10, 6.6, -5], [0, 7.6, -5.4], C, { s: 0.2 }); garland(B, [0, 7.6, -5.4], [10, 6.6, -5], C, { s: 0.2 }); B.done();
  }
  /** The sleigh crosses the sky behind everybody. */
  sleigh() { this.santa ??= sleighTeam(); this.scene.add(this.santa); this.santaT = 0; }
  lookOf(who) { return this.crew[who]?.look ?? CAST[who]?.look; }
  /** cast: { who: [x, z, turn] }. Players three and four find themselves a free spot. */
  place(cast) {
    for (const a of Object.values(this.actors)) { this.scene.remove(a.b.m.root); disposeScene(a.b.m.root); } this.actors = {}; this.birds.length = 0; const list = { ...cast }, taken = Object.values(cast);
    if (cast.buddy || cast.p1) for (const p of ['p3', 'p4']) if (this.crew[p]) { const s = SPOTS.find(([x, z]) => taken.every(([a, b]) => Math.hypot(a - x, b - z) > 1.75)) ?? [0, -4]; list[p] = [s[0], s[1], -Math.sign(s[0]) * 0.6]; taken.push(s); }
    if (cast.buddy || cast.p1) for (const p of ['p5', 'p6', 'p7', 'p8']) { const s = this.crew[p] && BACK.find(([x, z]) => taken.every(([a, b]) => Math.hypot(a - x, b - z) > 1.4)); if (s) { list[p] = [s[0], s[1], -Math.sign(s[0]) * 0.4]; taken.push(s); } }
    Object.entries(list).forEach(([who, [x, z, turn = 0]], i) => { const b = this.bird(this.lookOf(who), { x, z, psi: turn }, undefined, !this.crew[who] || this.crew[who].look === CAST.pickles.look); b.offset = i * 1.7; this.actors[who] = { b, x, z, turn, mood: null, moodT: 0 }; });
    this.update(0);
  }
  /** Show one line: who speaks, how, and from where we watch. */
  line(who, o = {}) {
    if (o.stage) this.place(o.stage); if (o.gone && this.actors[o.gone]) { const a = this.actors[o.gone]; a.b.m.root.visible = false; a.gone = true; this.fx.burst(a.x, 1.4, a.z, 90, [0xff7a14, 0xffc61a, 0x6a5a5e, 0xffe9b0], 4, 2.2, 1.5); this.goneAt = a; }
    const a = this.actors[who]; for (const x of Object.values(this.actors)) { x.mood = null; x.b.m.root.visible = !x.gone; } if (a && !a.gone) { if (o.do) a.mood = o.do; if (o.turn !== undefined) a.turn = o.turn; a.moodT = 0; }
    this.speaker = a && !a.gone ? who : null; const focus = this.actors[o.look] ? o.look : this.speaker; this.shot = { kind: o.fx === 'egg' ? 'egg' : focus ? o.cam ?? 'close' : 'wide', who: focus, t: 0 };
    if (o.fx === 'santa') { this.sleigh(); this.party = 2.4; } if (o.fx === 'burst') this.party = 1.6; if (o.fx === 'color') { this.gray = 0; this.party = 1; if (this.pumps) this.pumps = 0; } if (o.fx === 'gray') this.gray = 1; if (o.fx === 'egg') SETS.egg(this.scene, this.goneAt?.x ?? 0, this.goneAt?.z ?? 0); if (o.film !== undefined) TRIP.uGray.value = this.gray = o.film ? 0.6 : 0;
  }
  /** Put the thing being talked about in the frame beside the scene, or take it away. It stays where it is while the next line still talks about it. */
  thing(id) {
    if (id === (this.showing?.id ?? null)) return; const old = this.showing; this.showing = null; if (old?.G) { this.scene.remove(old.G); disposeScene(old.G); } if (!id) return; const T = THINGS[id], s = { id, T, G: null, frame: null, t: 0, loud: 0, cam: new THREE.PerspectiveCamera(T.fov ?? 38, 4 / 3, 0.1, 2000) };
    if (!T.live) { s.G = new THREE.Group(); s.G.position.y = DEEP; s.frame = T.build(s.G, this.crew); this.scene.add(s.G); } this.showing = s; this.aim(0);
  }
  aim(dt) { const s = this.showing, at = (v) => (typeof v === 'function' ? v(s.t) : v), y = s.G ? DEEP : 0, [ex, ey, ez] = at(s.T.eye), [lx, ly, lz] = at(s.T.look), near = 1.07 - 0.07 * Math.min(1, s.t / 3); s.t += dt; s.loud = damp(s.loud, this.talking ? 1 : 0, 10, dt); s.frame?.(s.t, dt, s.loud); s.cam.position.set(lx + (ex - lx) * near, ly + (ey - ly) * near + y, lz + (ez - lz) * near); s.cam.lookAt(lx, ly + y, lz); }
  /** The frame as a second view, drawn after the scene. slot: where the page has put it, in shares of the window from the bottom left. */
  insets() { const s = this.showing, q = this.slot; if (!s || !q) return []; const a = (q.w * innerWidth) / (q.h * innerHeight); if (Math.abs(s.cam.aspect - a) > 0.001) { s.cam.aspect = a; s.cam.updateProjectionMatrix(); } return [{ ...q, camera: s.cam, rush: 0, free: true, still: true }]; }
  /** Stolen color stays bright however gray the world is. */
  get keep() { return this.showing?.T.bright && this.slot ? this.slot : null; }
  /** The angle nearest to the one we want from which nobody stands in front. Whoever still would steps out of this shot, as on a film set. */
  clearSide(want, x, z, dist, skip) {
    const others = Object.values(this.actors).filter((o) => !o.gone && !skip.includes(o)), gap = (o, s) => { const dx = Math.sin(s), dz = Math.cos(s), t = (o.x - x) * dx + (o.z - z) * dz; return t > 0 && t < dist + 1 ? Math.abs((o.x - x) * dz - (o.z - z) * dx) - t * 0.12 : 9; }, room = (s) => Math.min(9, ...others.map((o) => gap(o, s)));
    let best = want, score = -9; for (const s of [want, want * 0.4, -want, 0.2, -0.2, 0.55, -0.55, 0.85, -0.85, 1.15, -1.15]) { const v = Math.min(1.7, room(s)) * 3 - Math.abs(s - want) * 0.5; if (v > score) { score = v; best = s; } } for (const o of others) o.b.m.root.visible = gap(o, best) > 1.25; return best;
  }
  /** cover: how much of the window the words take, 0 to 1. Beaks move while the words come. */
  speak(on) { this.talking = on; }
  update(dt) {
    const sp = this.actors[this.speaker]; this.talk = damp(this.talk, this.talking && sp ? 1 : 0, 12, dt);
    for (const [who, a] of Object.entries(this.actors)) {
      // Whoever is not talking half turns to whoever is.
      const want = sp && who !== this.speaker && Math.abs(a.turn) < 2 ? clamp(turnTo(0, Math.atan2(sp.x - a.x, sp.z - a.z)), -1.1, 1.1) * 0.8 : a.turn; a.b.s.psi += turnTo(a.b.s.psi, want) * Math.min(1, dt * 4); a.moodT += dt; a.b.mood = a.mood === 'cheer' && a.moodT > 2.6 ? undefined : a.mood ?? undefined;
    }
    super.update(dt); if (this.santaT >= 0) { const G = this.santa, u = (this.santaT += dt) / 7; if (u > 1) { this.santaT = -1; G.removeFromParent(); } else { G.position.set(-15 + 30 * u, 5.6 + 2.2 * Math.sin(u * Math.PI), -6.5); G.rotation.set(0, 0, 0.25 * Math.cos(u * Math.PI)); G.scale.setScalar(0.62); const w = 0.25 + 0.6 * Math.sin(this.santaT * 11); G.wings[0].rotation.x = w; G.wings[1].rotation.x = -w; if (Math.random() < dt * 30) this.fx.emit(G.position.x - 1, G.position.y - 0.5, G.position.z, 0, -1, 0, 0xffe08a, 1.4, 1); } } this.move?.(this.t, dt); TRIP.uGray.value = damp(TRIP.uGray.value, this.gray, 0.9, dt);
    if (sp && this.talk > 0.01 && sp.b.mood !== 'cheer') { const h = sp.b.m.head, k = this.talk; h.rotation.x += k * (0.1 * Math.sin(this.t * 13) + 0.05 * Math.sin(this.t * 7.3)); h.rotation.y += k * 0.12 * Math.sin(this.t * 2.9); h.position.y += k * 0.025 * Math.sin(this.t * 13 + 0.6); }
    if (this.party > 0 && (this.party -= dt) > 0 && (this.pop = (this.pop ?? 0) - dt) <= 0) { this.pop = 0.16; this.fx.burst((Math.random() - 0.5) * 11, 6 + Math.random() * 2, -1.5, 34, CONFETTI, 7, 2.6, 4); }
    this.shot.t += dt; if (this.showing) this.aim(dt);
  }
  /** Works out the shot. The lower part of the window belongs to the words, so the picture sits high. */
  view(aspect) {
    const s = this.shot, A = this.actors[s.who], live = Object.values(this.actors).filter((a) => !a.gone), k = Math.max(1, 1.5 / aspect), wide = aspect * (1 - this.beside), ease = 1 - 0.05 * Math.min(1, s.t / 7); let look, dist, side = 0, up = 0.35;
    const head = (a) => { const h = a.b.m.head.position; return a.b.s.y + h.y; };
    if (s.kind === 'egg') { const a = this.goneAt ?? { x: 0, z: 0 }; look = [a.x, 0.9, a.z]; dist = 6 * k; side = 0.15; up = 1.4; }
    else if (s.kind === 'wide' || !A) { const xs = live.map((a) => a.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2 || 0, span = Math.max(...xs) - Math.min(...xs) || 0; look = [mid, 2.7, 0]; dist = Math.max(11.5, (span + 4.2) / (0.768 * wide)) ; side = 0.1 + 0.05 * Math.sin(this.t * 0.2); up = 1; }
    else if (s.kind === 'two' && live.length > 1) { const o = live.filter((a) => a !== A).sort((a, b) => Math.abs(a.x - A.x) - Math.abs(b.x - A.x))[0], gap = Math.abs(o.x - A.x); look = [(A.x + o.x) / 2, (head(A) + head(o)) / 2 - 0.65, (A.z + o.z) / 2]; dist = Math.max(6.4 * k, (gap + 3) / (0.768 * wide)); side = s.side ??= this.clearSide(Math.sign(A.x - o.x) * 0.26, look[0], look[2], dist, [A, o]); }
    else { const back = Math.abs(A.turn) > 1.8; look = [A.x, head(A) - 0.32, A.z + (back ? 0 : 0.25)]; dist = 4.7 * k; side = s.side ??= this.clearSide(back ? -0.25 : clamp(A.turn, -1, 1) * 0.55, A.x, A.z, dist, [A]); up = 0.15; }
    dist *= ease * (0.72 + this.cover); const eye = [look[0] + Math.sin(side) * dist, look[1] + up, look[2] + Math.cos(side) * dist]; this.cam.aspect = aspect; this.cam.position.set(...eye); this.cam.lookAt(...look); this.cam.setViewOffset(1000 * aspect, 1000, this.beside * 500 * aspect, this.cover * 470, 1000 * aspect, 1000); this.sky.position.copy(this.cam.position);
  }
  dispose() { TRIP.uGray.value = 0; super.dispose(); }
}
