// Fixed-step race: countdown, laps, ranking, special modes, finish. Deterministic for a given track, field and inputs.
import { stepFlamingo, stepDraft, collide, createFlamingo, placeOnTrack, resetToTrack, soar, erupt, fling, geyserState, NO_INPUT } from './FlamingoPhysics.js';
import { touchWonders } from '../track/wonders.js';
import { touchMoments } from '../track/moments.js';
import { touchWar } from '../track/war.js';
import { stepYetis, touchYeti, yetisOf } from '../track/yeti.js';
import { doorsFor, stampsOf, throughDoor, touchStamps } from '../track/quest.js';
import { farOf, inWarp, roadOf, startWarp, together } from '../track/tour.js';

export const STEP = 1 / 120;
const DNF_WAIT = 60, TOUR_WAIT = 120; // seconds the other players get after the first human is home

/** entrants: [{ name, key, human: 0..3 | -1, ai?: AIDriver, mods? }]. mode: circuit | duel | elimination | drift | rally | tour */
export class RaceSim {
  constructor(track, entrants, { laps = 3, mode = 'circuit', timeLimit = 0, target = 0, films = false, open = 0, kind = '', need = 0 } = {}) {
    Object.assign(this, { track, mode, timeLimit, target, time: -3.2, phase: 'countdown', firstHome: 0, films, open, openHeld: true });   // open: seconds of film before the count
    this.laps = mode === 'rally' || mode === 'tour' ? 1 : mode === 'elimination' ? entrants.length - 1 : mode === 'drift' ? 99 : laps;
    this.racers = entrants.map((e, i) => {
      const f = createFlamingo(i, e), back = 10 + i * 5.5;
      const road = roadOf(track, f); placeOnTrack(f, road, road.L - back, i % 2 ? 3.2 : -3.2);
      f.dist = -back; if (track.legs) { f.leg = 0; f.warp = 0; f.legTimes = []; }
      return Object.assign(f, { ...(e.bond ? { bond: e.bond, weak: e.weak ?? '' } : {}), key: e.key ?? `R${i}`, human: e.human ?? -1, ai: e.ai ?? null, lap: 1, lapStart: 0, lapTimes: [], finished: false, finishTime: 0, out: false, rank: i + 1, bestRank: 99, overtakes: 0, prevRank: i + 1, erupted: 0 });
    });
    this.ranked = [...this.racers]; this.yetis = yetisOf(track);
    if (kind) this.kind = kind; if (kind === 'stamps') Object.assign(this, { stamps: stampsOf(track), got: 0, need }); if (kind === 'doors') Object.assign(this, { doors: doorsFor(entrants.length, track.legs.length - 1), through: track.legs.slice(1).map(() => 0) });   // runs of the Grand Tour quest
  }

  /** How long the others get once the first player is home. */
  get homeWait() { return this.mode === 'tour' ? TOUR_WAIT : DNF_WAIT; }
  humans() { return this.racers.filter((r) => r.human >= 0); }
  /** Players at this screen hold seats 0 to 3. On a LAN, people at other computers count from 4. */
  locals() { return this.racers.filter((r) => r.human >= 0 && r.human < 4); }
  humanLead() { let m = -Infinity; for (const r of this.racers) if (r.human >= 0 && !r.out) m = Math.max(m, r.dist); return m === -Infinity ? this.ranked[0].dist : m; }

  /** A nemesis has a weak spot: somebody right behind for a while, or being passed by a player. Loud noises are dealt with where the honking is. */
  nerves(r, dt) {
    r.calmT = Math.max(0, (r.calmT ?? 0) - dt); const near = this.racers.filter((o) => o.human >= 0 && !o.out && together(o, r)); if (r.finished || this.time < 6) return;
    if (r.weak === 'shadow') { r.tailT = near.some((o) => r.dist - o.dist > 1.5 && r.dist - o.dist < 14) ? (r.tailT ?? 0) + dt : Math.max(0, (r.tailT ?? 0) - 2 * dt); if (r.tailT > 2.2 && !r.calmT) this.unnerve(r); }
    if (r.weak === 'pass') { const ahead = near.some((o) => o.dist > r.dist + 1 && o.dist < r.dist + 25); if (ahead && r.led && !r.calmT) this.unnerve(r); r.led = near.some((o) => o.dist < r.dist && o.dist > r.dist - 25); }
  }
  unnerve(r) { r.ai.rattle = 2.4; r.calmT = 11; r.tailT = 0; for (const o of this.racers) if (o.human >= 0 && together(o, r) && Math.abs(o.dist - r.dist) < 60) o.events.push({ type: 'rattled', name: r.name }); }
  /** Films stop the clock before the count, and any fresh press ends them. True: nothing else happens now. */
  film(inputs, dt) {
    if (this.phase === 'racing') return false; const on = inputs.some((p) => p && (p.jump || p.taps?.length)), fresh = on && !this.openHeld; this.openHeld = on;
    if (this.phase === 'done') { this.endT = (this.endT ?? 0) + dt; if (fresh && this.endT > 1.3) this.endSkip = true; return false; }
    if (this.open <= 0) return false; this.open = fresh ? 0 : Math.max(0, this.open - dt); return true;
  }

  step(inputs, dt = STEP) {
    const before = this.time, { racers, track } = this;
    if (this.films && this.film(inputs, dt)) return;
    this.time += dt;
    if (this.phase === 'countdown') {
      for (const n of [3, 2, 1]) if (before < -n && this.time >= -n) racers.forEach((r) => r.events.push({ type: 'count', n }));
      if (this.time < 0) return;
      this.phase = 'racing'; racers.forEach((r) => r.events.push({ type: 'go' }));
    }
    if (this.yetis.length) stepYetis(track, this.yetis, racers, this.time);
    for (const r of racers) {
      if (r.out) continue; if (track.legs && inWarp(r, track, dt)) { if (!r.warp) { r.legTimes.push(this.time); r.events.push({ type: 'portal', leg: r.leg }); } continue; }
      const road = roadOf(track, r);
      const inp = r.finished ? { ...NO_INPUT, brake: r.fwd > 1 ? 0.35 : 0, steer: 0 } : r.human >= 0 ? inputs[r.human] ?? NO_INPUT : r.ai ? r.ai.control(r, this, dt) : NO_INPUT;
      if (r.finished) this.coast(r, inp);
      if ((inp.reset && !r.finished) || (track.goal && r.dist - (track.legs ? track.starts[r.leg] : 0) < -100)) resetToTrack(r, road);
      stepFlamingo(r, inp, dt, road); if (r.weak && r.ai) this.nerves(r, dt);
      stepDraft(r, track.legs ? racers.filter((o) => together(o, r)) : racers, dt);
      touchWonders(r, road, this.time, dt, fling); touchWar(r, road, this.time, dt, erupt);
      touchYeti(r, road, this.yetis, this.time, dt, erupt); const lip = touchMoments(r, road); if (lip) soar(r, lip.v0, road);
      if (r.erupted > 0) r.erupted -= dt;
      else if (r.grounded) for (const g of road.geysers ?? []) if (Math.abs(r.s - g.s) < 2.8 && Math.abs(r.d - g.d) < 2.4 && geyserState(g, this.time) === 'erupt') { erupt(r); r.erupted = 2; }
      if (startWarp(r, track)) { r.events.push({ type: 'warp', leg: r.leg + 1 }); if (this.doors) throughDoor(this, r.leg); }
    }
    for (let i = 0; i < racers.length; i++) for (let j = i + 1; j < racers.length; j++) if (!racers[i].out && !racers[j].out && together(racers[i], racers[j])) collide(racers[i], racers[j]);
    if (this.stamps) touchStamps(this);
    if (this.phase === 'done') return;                      // birds keep moving behind the results, but nothing counts
    this.laps_(); this.rank_(); this.end_();
  }

  /** Finished birds jog on along the road instead of stopping in the way. */
  coast(r, inp) {
    const p = roadOf(this.track, r).sample(r.s + 14), a = Math.atan2(p.x - Math.cos(p.psi) * (r.d > 0 ? 6 : -6) - r.x, p.z + Math.sin(p.psi) * (r.d > 0 ? 6 : -6) - r.z) - r.psi;
    inp.steer = Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 2.5));
    if (r.speed < 11) { inp.brake = 0; inp.throttle = this.track.goal && r.dist > this.track.goal + 100 ? 0 : 0.35; }
  }

  laps_() {
    const { track } = this;
    for (const r of this.racers) {
      if (r.finished || r.out) continue;
      const need = track.goal || r.lap * track.L;           // unwrapped distance: reversing over the line earns nothing
      if (r.dist < need) continue;
      r.lapTimes.push(this.time - r.lapStart); r.lapStart = this.time;
      if (r.lap >= this.laps) { r.finished = true; r.finishTime = this.time; r.events.push({ type: 'finish' }); if (r.human >= 0 && !this.firstHome) this.firstHome = this.time; }
      else { r.lap++; r.events.push({ type: 'lap', lap: r.lap, final: r.lap === this.laps }); }
    }
    if (this.mode === 'elimination') {
      const alive = this.racers.filter((r) => !r.out), last = alive.filter((r) => !r.finished).sort((a, b) => a.dist - b.dist)[0];
      if (alive.length > 1 && last) {
        if (alive.every((r) => r === last || r.finished || r.lap > last.lap)) { last.out = true; last.outAt = this.time; last.finishTime = this.time; last.events.push({ type: 'eliminated' }); }
      }
      const left = this.racers.filter((r) => !r.out);
      if (left.length === 1 && !left[0].finished) { left[0].finished = true; left[0].finishTime = this.time; left[0].events.push({ type: 'finish' }); }
    }
  }

  rank_() {
    this.ranked.sort((a, b) => a.out !== b.out ? (a.out ? 1 : -1) : a.out ? b.outAt - a.outAt
      : a.finished && b.finished ? a.finishTime - b.finishTime : a.finished ? -1 : b.finished ? 1 : farOf(b, this.track) - farOf(a, this.track));
    this.ranked.forEach((r, i) => {
      r.rank = i + 1;
      // Count an overtake only when it beats the rank held a moment ago, so jostling side by side cannot farm it.
      r.rankT = r.rank === r.prevRank ? 0 : (r.rankT ?? 0) + STEP;
      if (r.rankT > 0.6) { if (r.rank < r.prevRank && this.time > 5 && !r.finished) r.overtakes += r.prevRank - r.rank; r.prevRank = r.rank; r.rankT = 0; }
    });
  }

  end_() {
    const hs = this.humans(), done = (r) => r.finished || r.out;
    if (this.mode === 'drift') {
      const score = hs.reduce((n, r) => Math.max(n, r.stats.driftScore), 0);
      if (score >= this.target || this.time >= this.timeLimit) { this.won = score >= this.target; for (const r of this.racers) { r.finished = true; r.finishTime = this.time; r.events.push({ type: 'finish' }); } this.phase = 'done'; }
      return;
    }
    if (hs.length ? hs.every(done) || (this.firstHome && this.time > this.firstHome + this.homeWait) : this.racers.every(done)) { this.settle_(); this.phase = 'done'; }
  }

  /** Give everyone still running an honest estimated time from their own average pace. Order never changes. */
  settle_() {
    let last = this.time;
    for (const r of this.ranked) {
      if (r.finished) { last = Math.max(last, r.finishTime); continue; }
      if (r.out) continue;
      const total = this.track.goal || this.laps * this.track.L, avg = Math.max(8, (r.dist + 60) / Math.max(5, this.time));
      last = Math.max(last + 0.05, this.time + (total - r.dist) / avg);
      r.finishTime = last; r.estimated = true;
      r.rank = this.ranked.indexOf(r) + 1;
    }
  }

  order() { return this.ranked; }
}
export { geyserState };
