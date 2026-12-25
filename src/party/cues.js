// Small sounds that belong to a moment rather than an event: a fuse about to run out, a pole that bends, a hush before an answer. It only watches the game and never changes it.
const SOFT = { quiz: { last: 'suspense', no: 'groan' }, kingdom: { subject: 'swellUp' }, who: { verdict: 'suspense', unmask: 'swellUp' } };
export class Cues {
  constructor(audio) { this.audio = audio; this.stage = ''; this.fuse = 9; this.modes = []; this.laps = []; this.places = []; this.passed = []; this.talks = []; this.heat = []; }
  /** Somebody has got past somebody: once the start has sorted itself out, and not again and again in a duel. */
  pass(r, t, A) { const was = this.places[r.id]; this.places[r.id] = r.rank; if (r.rank < was && t > 6 && t - (this.passed[r.id] ?? -9) > 2.5) { this.passed[r.id] = t; A.fx?.('overtake', { i: r.human }); } }
  tick(ses, live) {
    const s = ses.sim, A = this.audio; if (!live || !A.fx) return;
    if (s.stage !== this.stage) { this.stage = s.stage; const n = SOFT[s.id]?.[s.stage]; if (n) A.fx(n); }
    if (s.id === 'hotEgg') { if (s.fuse < 2 && this.fuse >= 2) A.fx('fuse'); this.fuse = s.fuse; }
    if (s.id === 'decathlon') for (const b of ses.humans) { if (b.mode === 'bend' && this.modes[b.id] !== 'bend') A.fx('poleBend', { i: b.human }); this.modes[b.id] = b.mode; }
    if (ses.motor) for (const b of ses.humans) this.pass(b, s.time ?? 0, A);
    if (ses.motor) for (const b of ses.humans) { if (b.lap > (this.laps[b.id] ?? 0) && this.laps[b.id] !== undefined) A.fx('stands', { i: b.human }); this.laps[b.id] = b.lap; }
    if (ses.folk) for (const b of ses.humans) {
      const on = !!b.talk; if (on && !this.talks[b.id]) A.fx('talkOpen', { i: b.human }); this.talks[b.id] = on;
      const c = Math.floor(b.heat ?? 0); if (c > (this.heat[b.id] ?? 0)) A.fx('siren', { g: 0.7 }); this.heat[b.id] = c;
    }
  }
}
