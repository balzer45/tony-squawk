// Fixed-step race: countdown, laps, ranking, finish. Deterministic for a given track + inputs.
import { stepFlamingo, stepDraft, collide, createFlamingo, placeOnTrack, resetToTrack, NO_INPUT } from './FlamingoPhysics.js';

export const STEP = 1 / 120;

export class RaceSim {
  constructor(track, entrants, { laps = 3 } = {}) {
    this.track = track; this.laps = laps; this.time = -3.2; this.phase = 'countdown';
    this.racers = entrants.map((e, i) => {
      const f = createFlamingo(i, e);
      const back = 10 + i * 6;
      placeOnTrack(f, track, track.L - back, i % 2 ? 3 : -3);
      f.dist = -back;
      Object.assign(f, { lap: 1, lapStart: 0, lapTimes: [], finished: false, finishTime: 0, rank: i + 1 });
      return f;
    });
  }

  /** inputs[i] belongs to racers[i]. */
  step(inputs, dt = STEP) {
    const before = this.time;
    this.time += dt;
    if (this.phase === 'countdown') {
      for (const n of [3, 2, 1]) if (before < -n && this.time >= -n) this.racers.forEach((r) => r.events.push({ type: 'count', n }));
      if (this.time < 0) return;
      this.phase = 'racing';
      this.racers.forEach((r) => r.events.push({ type: 'go' }));
    }
    const { racers, track } = this;
    racers.forEach((r, i) => {
      const inp = r.finished ? { ...NO_INPUT, brake: r.fwd > 1 ? 0.35 : 0 } : inputs[i] ?? NO_INPUT;
      if (inp.reset && !r.finished) resetToTrack(r, track);
      stepFlamingo(r, inp, dt, track);
      stepDraft(r, racers, dt);
    });
    for (let i = 0; i < racers.length; i++)
      for (let j = i + 1; j < racers.length; j++) collide(racers[i], racers[j]);

    for (const r of racers) {
      // dist is unwrapped progress, so reversing over the line never awards a lap.
      if (!r.finished && r.dist >= r.lap * track.L) {
        r.lapTimes.push(this.time - r.lapStart); r.lapStart = this.time;
        if (r.lap >= this.laps) {
          r.finished = true; r.finishTime = this.time; r.events.push({ type: 'finish' });
        } else { r.lap++; r.events.push({ type: 'lap', lap: r.lap, final: r.lap === this.laps }); }
      }
    }
    const order = this.order();
    order.forEach((r, i) => { r.rank = i + 1; });
    if (racers.every((r) => r.finished)) this.phase = 'done';
  }

  order() {
    return [...this.racers].sort((a, b) =>
      a.finished && b.finished ? a.finishTime - b.finishTime
        : a.finished ? -1 : b.finished ? 1 : b.dist - a.dist);
  }
}
