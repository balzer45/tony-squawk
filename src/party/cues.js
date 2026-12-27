// Small sounds that belong to a moment rather than an event: a fuse about to run out, a pole that bends, a hush before an answer. It only watches the game and never changes it.
const SOFT = { quiz: { last: 'suspense', no: 'groan' }, kingdom: { subject: 'swellUp' }, who: { verdict: 'suspense', unmask: 'swellUp' } };
const ROOM = { goblets: 'fowlPoison', floor: 'fowlFloor', blade: 'fowlBlade', bats: 'fowlBats', sums: 'fowlClue', keys: 'fowlKeys', coffins: 'fowlCoffin', mirror: 'fowlMirror', portrait: 'fowlMirror', bells: 'fowlBell' };
export class Cues {
  constructor(audio) { this.audio = audio; this.stage = ''; this.fuse = 9; this.modes = []; this.laps = []; this.places = []; this.passed = []; this.talks = []; this.heat = []; }
  /** Somebody has got past somebody: once the start has sorted itself out, and not again and again in a duel. */
  pass(r, t, A) { const was = this.places[r.id]; this.places[r.id] = r.rank; if (r.rank < was && t > 6 && t - (this.passed[r.id] ?? -9) > 2.5) { this.passed[r.id] = t; A.fx?.('overtake', { i: r.human }); } }
  /** The house: the clock strikes the hour, every room has its sound, and at dawn the run gets its own music. */
  manor(s, A) {
    const F = (this.fowl ??= { hour: '12:0', no: -1 }), c = s.scene ?? {}, hour = s.clock.join(':'); if (hour !== F.hour) { F.hour = hour; A.fx('fowlClock'); } if (s.dawn && !F.dawn) { F.dawn = true; A.nextSong?.(null, 'dawnrun', null, () => 'dawnrun'); }
    if (c.shown && s.stage === 'read') { const i = Math.floor((s.span - s.left - 0.6) / 0.95); if (i !== F.at && i >= 0 && i < c.shown.length) { F.at = i; A.fx(c.id === 'bells' ? 'fowlBell' : 'stack', { rate: [0.8, 1, 1.2, 1.5][c.shown[i]] }); } } else F.at = -1;
    if (s.no === F.no) return; F.no = s.no;
    if (c.k === 'corridor' && c.ok) { A.fx('fowlFloor'); if (c.stolen || c.eaten.length) A.fx('fowlGhost', { after: 1.9 }); if (c.out.length) A.fx('fowlDoor', { after: 1.3 }); }
    if (c.k === 'peril' && s.stage === 'title') { A.fx('fowlDoor'); A.fx(ROOM[c.id], { after: 2.3 }); } if (c.k === 'quest' && c.ok >= 0 && c.picks.includes(c.ok)) A.fx('fowlClue', { after: 0.5 });
  }
  tick(ses, live) {
    const s = ses.sim, A = this.audio; if (!live || !A.fx) return;
    if (s.stage !== this.stage) { this.stage = s.stage; const n = SOFT[s.id]?.[s.stage]; if (n) A.fx(n); }
    if (s.id === 'fowl') this.manor(s, A);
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
