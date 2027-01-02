// The commentary booth of basketball, football and baseball. It reads the tape of the game, picks what is worth saying, and lets one bird speak at a time: big moments cut in, and the story that was cut off goes on when it is quiet again.
//   Every computer has its own booth, so nothing of this travels. Importance: 0 the moment of the game, 1 big, 2 what happens, 3 why it happened, 4 when nothing else is going on.
import { clip } from '../story/spoken.js';
import { makeRng } from '../core/rng.js';
import { ANY, BANKS, CREWS, HALL, REPLY, TOP, bit, greet, word } from './boothTalk.js';
const LASTS = [9, 7, 2.4, 6, 5], bare = (t) => t.replace(/\[[a-z ]+\]\s*/g, ''), KEEP = 'tony-squawk-booth';
export const booths = (s) => (s.deal?.gym ? null : s.game.park ? 'baseball' : s.id !== 'baseball' && BANKS[s.id] ? s.id : null);
/** The name that is called out: the first word for a computer bird, everything for a player. Digits are said as words. */
export const nameOf = (b) => (b ? (b.owner >= 0 || b.pilot >= 0 || b.human >= 0 ? b.name : b.name.split(' ')[0].replace(/\d+/g, '')).replace(/\d+/g, (n) => (+n > 0 && +n < 100 ? word(+n) : '')).replace(/\s+/g, ' ').trim() : '');
export const crewOf = (s) => makeRng(`${s.seed ?? 'game'}/booth`).int(0, 1);
export const BOOTH = { on: 'On', words: 'On, with the words on screen', off: 'Off' };

let heard = null;
const memory = () => { if (heard) return heard; heard = new Map(); try { for (const [k, v] of JSON.parse(globalThis.localStorage?.getItem(KEEP) ?? '[]')) heard.set(k, v); } catch { /* starts fresh */ } return heard; };

export class Booth {
  constructor({ audio, sim, box = globalThis.document?.querySelector('#radio'), words = false, rng = Math.random }) {
    Object.assign(this, { audio, s: sim, box, words, rng, kind: booths(sim), crew: crewOf(sim), list: [], now: null, t: 0, rest: 0.6, quiet: 0, last: sim.taped ?? 0, m: { runs: {}, k: {}, picks: [0, 0], lead: -1, low: 0, said: {}, pts: {} } }); this.bank = BANKS[this.kind]; this.voice = { ...CREWS[this.crew], ...HALL };
    this.idle = 9; this.fresh = !this.last || this.last < 3;
  }
  open() { const s = this.s, short = (s.deal ? s.deal.secs * s.deal.periods : s.g ? s.g.secs * 4 : 999) <= 150; if (short) return this.put(1, [['P', this.pick(this.bank.start.P)]], { lasts: 20 }); this.put(1, [['H', this.pick(ANY.hall.H)], ['P', this.pick(this.bank.start.P)], ['P', greet(this.crew)], ['C', this.pick(REPLY)], ['C', this.pick(this.bank.start.C)]], { lasts: 20 }); }
  /** The line that was not heard for the longest time, or one of those. */
  pick(L) { if (!L?.length) return null; const M = memory(), S = [...L].sort((a, b) => (M.get(a) ?? 0) - (M.get(b) ?? 0)), n = Math.max(1, Math.ceil(S.filter((x) => (M.get(x) ?? 0) === (M.get(S[0]) ?? 0)).length), Math.floor(S.length / 3)), t = S[Math.min(S.length - 1, Math.floor(this.rng() * n))]; M.set(t, (M.size ? Math.max(...M.values()) : 0) + 1); return t; }
  save() { try { globalThis.localStorage?.setItem(KEEP, JSON.stringify([...memory()].sort((a, b) => b[1] - a[1]).slice(0, 500))); } catch { /* it just forgets */ } }
  get hot() { const s = this.s; if (this.kind === 'hoops') return s.period >= s.deal.periods && s.clock < Math.min(60, s.deal.secs * 0.4) && Math.abs(s.goals[0] - s.goals[1]) <= 5; if (this.kind === 'flootball') return (s.g.q === 4 || !!s.g.ot) && s.g.clock < s.g.secs * 0.4 && Math.abs(s.g.goals[0] - s.g.goals[1]) <= 8; return s.inning >= s.game.o.innings && Math.abs(s.goals[0] - s.goals[1]) <= 2; }
  put(p, seq, o = {}) { seq = seq.filter((q) => q?.[1]); if (!seq.length) return; if (p <= 1) this.list = this.list.filter((q) => q.p < 2 || q.stay); this.list.push({ p, seq, at: this.t, ...o }); if (this.list.length > 8) this.list.splice(this.list.findIndex((q) => q.p === Math.max(...this.list.map((x) => x.p))), 1); }
  /** A line for a key of the bank: a name or a number in front if there is one, then what happened, and now and then the reason after it. */
  tell(k, p, { front = [], why = 0.35, bank = this.bank, side = 0, after = [] } = {}) { const B = bank[k]; if (!B) return; const P = this.hot && B.hot ? B.hot : B.P; if (P) this.put(p, [...front, ['P', this.pick(P)], ...after]); const more = B.C && (!P || this.rng() < why) ? [['C', this.pick(B.C)]] : []; if (more.length) this.put(P ? 3 : Math.max(3, p), more); if (side && B.S && this.rng() < side) this.put(3, [['S', this.pick(B.S)]], { lasts: 9, stay: true }); }
  name(b) { return b ? [['P', bit.name(nameOf(b)), true]] : []; }
  tally(a, b) { return a > 0 && a <= TOP && b >= 0 && b < a ? [['P', bit.much(a)], ['P', bit.to(b)]] : []; }
  score(p = 3, names = this.s.clubs?.map((c) => `The ${c.nick}`) ?? ['Pink', 'Blue']) { const [a, b] = this.s.goals; if (a === b) { if (a) this.put(p, [['P', this.pick(ANY.tied.P)]]); } else this.put(p, [['P', bit.lead(names[a > b ? 0 : 1]), true], ...this.tally(Math.max(a, b), Math.min(a, b))], { stay: true }); }
  /** Who leads, and whether that is new. */
  lead() { const [a, b] = this.s.goals, was = this.m.lead, now = a === b ? was : a > b ? 0 : 1; if (now !== was && now >= 0) { this.m.lead = now; if (was >= 0) this.tell('swap', 3, { bank: ANY, why: 0.3 }); } this.m.low = Math.max(this.m.low, was === 0 ? a - b : was === 1 ? b - a : 0); }
  once(k, every = 1e9) { const S = this.m.said; if (this.t - (S[k] ?? -1e9) < every) return false; S[k] = this.t; return true; }
  feel() { const [a, b] = this.s.goals, d = Math.abs(a - b), big = { hoops: 16, flootball: 21, baseball: 6 }[this.kind], near = { hoops: 4, flootball: 7, baseball: 1 }[this.kind]; if (d >= big) this.tell('blowout', 3, { bank: ANY }); else if (d <= near) this.tell('close', 3, { bank: ANY }); }
  over() { const [a, b] = this.s.goals, d = Math.abs(a - b), easy = d >= { hoops: 14, flootball: 17, baseball: 5 }[this.kind]; this.list = this.list.filter((q) => q.p < 2 && this.t - q.at < 3); this.put(0, [['P', this.pick(easy ? ANY.easy.P : ANY.win.P)], ...this.tally(Math.max(a, b), Math.min(a, b)), ['C', this.pick(ANY.thanks.C)], ['P', this.pick(ANY.thanks.P)]], { lasts: 30, stay: true }); this.done = true; this.save(); }

  hoops(e) {
    const s = this.s, b = s.birds[e.b], N = this.name(b), M = this.m; if (e.k === 'tip') this.tell('tip', 2, { why: 0 });
    if (e.k === 'make') {
      M.cold = this.t; this.lead(); const k = e.last ? 'buzz' : e.how === 'oop' ? 'oop' : e.over ? 'poster' : e.how === 'slam' ? 'dunk' : e.pts === 3 ? 'three' : ['layup', 'scoop', 'reverse', 'through', 'euro'].includes(e.how) ? 'layup' : 'jumper', p = k === 'buzz' ? 0 : ['oop', 'poster'].includes(k) || this.hot ? 1 : 2; this.tell(k, p, { front: N, why: p < 2 ? 0.7 : 0.22 });
      if (e.help >= 0 && this.rng() < 0.16) this.tell('dish', 3); if (e.streak >= 3 && this.once(`hot${e.b}`, 40)) this.tell('heat', 2, { why: 0.6 }); const at = Math.floor(e.total / 10) * 10; if (at >= 10 && at > (M.pts[e.who] ?? 0)) { M.pts[e.who] = at; if (e.total <= TOP) this.put(3, [...N, ['P', bit.much(e.total)], ['P', this.pick(BANKS.hoops.points.P)]], { need: true }); }
      if (e.run >= 8 && this.once('run', 45)) this.tell('run', 3, { why: 0.6 }); else if (this.once('score', 24)) this.score(3); if (this.once('feel', 75)) this.feel();
    }
    if (e.k === 'free') { this.lead(); if (this.once('score', 24)) this.score(3); } if (e.k === 'miss' && this.rng() < 0.6) this.tell('miss', 2, { why: 0 }); if (e.k === 'board' && this.rng() < 0.6) this.tell('board', 2, { front: N, why: 0.15 });
    if (e.k === 'block') this.tell('block', this.hot ? 1 : 2, { front: N, why: 0.4 }); if (e.k === 'steal') this.tell('steal', this.hot ? 1 : 2, { front: N, why: 0.25 }); if (e.k === 'drop') this.tell('drop', 2, { why: 0.6 });
    if (e.k === 'foul') { if (e.out) this.tell('gone', 1, { front: N, why: 0.8 }); else if (e.count) this.tell('andone', 1); else if (e.kind === 'charge') this.tell('charge', 2, { why: 0.5 }); else if (this.rng() < 0.5) this.tell('foul', 2, { why: 0.25 }); if (!e.out && e.n === 4) this.tell('trouble', 3); }
    if (e.k === 'clock') this.tell('clock', 2, { why: 0.6 }); if (e.k === 'rest') this.tell('rest', 2, { why: 0.5, side: 0.4 }); if (e.k === 'period') { this.tell(e.extra ? 'extra' : e.half ? 'half' : 'period', 1, { why: 0.9 }); this.score(3); this.feel(); if (this.rng() < 0.5) this.put(4, [['H', this.pick(ANY.loud.H)]]); }
  }
  flootball(e) {
    const s = this.s, R = s.g, N = this.name(s.birds[e.b]), M = this.m; void M.lead;
    if (e.k === 'down' && e.mode === 'play') { if (e.first) return; if (e.at >= 80 && this.once(`red${R.drives}`)) return this.tell('red', 3, { why: 0.6 }); if (e.d > 2 || this.rng() < (e.d === 1 && !e.goal ? 0.15 : 0.5)) this.put(2, [['P', bit.down(e.d, e.goal ? 'goal' : e.to)]], { lasts: 6 }); if (R.drives !== M.drive) { M.drive = R.drives; M.plays = 0; } if (++M.plays === 9) this.tell('drive', 3); }
    if (e.k === 'snap') { if (e.kind === 'kick') this.tell('kick', 2); else if (e.kind === 'punt') this.tell(e.d < 4 ? 'odd' : 'punt', 2, { why: e.d < 4 ? 1 : 0.2 }); else if (e.kind === 'goal' && e.mode === 'play' && e.at < 60) this.tell('far', 2, { why: 0.6 }); else if (e.d === 4 && e.mode === 'play' && ['run', 'pass'].includes(e.kind)) this.tell('brave', 2, { why: 0.6 }); }
    if (e.k !== 'play') return; if (e.flag && !e.score) { this.tell('flag', 2, { why: 0.45 }); if (e.taken) return; }
    if (e.score !== undefined) { const mine = e.pick || e.turn; this.lead(); if (e.score === 6) { this.tell(mine && e.pick ? 'picksix' : 'td', 0, { front: mine ? [] : N, why: 0.9 }); if (this.once('score', 30)) this.score(3); this.feel(); } else this.tell(e.score === 3 ? 'fg' : e.score === 1 ? 'extra' : e.two ? 'two' : 'safety', e.score === 2 ? 1 : 2, { why: 0.5 }); if (e.score === 3 && this.once('score', 30)) this.score(3); }
    else if (e.pick) { this.tell('pick', 1, { why: 0.9 }); if (++M.picks[e.off] >= 2) this.tell('picks2', 3); } else if (e.fumble) this.tell('fumble', 1, { why: 0.8 }); else if (e.downs) { this.tell('downs', 1, { why: 0.7 }); } else if (e.nogood) this.tell('nogood', 1, { why: 0.6 }); else if (e.back) this.tell('back', 2); else if (e.sack) this.tell('sack', this.hot ? 1 : 2, { why: 0.5 }); else if (e.inc) this.tell('inc', 2, { why: 0.25 });
    else if (['run', 'pass'].includes(e.kind) && !e.turn) { const g = Math.round(e.gain ?? 0), more = e.first ? [['P', this.pick(this.bank.first.P)]] : g >= 3 && g <= 20 && this.rng() < 0.6 ? [['P', bit.gain(g)]] : []; if (e.d === 3 && e.first && g >= 6) this.tell('big3', 1, { why: 0.5 }); else if (g <= -1) this.tell('loss', 2, { front: N, why: 0.4 }); else this.tell(e.complete ? (g >= 24 ? 'bomb' : 'pass') : g >= 14 ? 'bigrun' : 'run', g >= 24 ? 1 : 2, { front: N, after: more, why: g >= 14 ? 0.8 : 0.22 }); if (e.d === 3 && !e.first && M.plays === 3) this.tell('three', 3); }
    if (e.stop) { this.tell(e.half ? 'half' : 'quarter', 2, { why: 0.8, side: e.half ? 0.7 : 0 }); this.score(3); } if (R.ot && this.once('ot')) this.tell('ot', 1, { why: 1 });
  }
  baseball(e) {
    const s = this.s, b = s.birds[e.b], N = this.name(b), M = this.m, hit = (n) => { const q = b?.stat; if (q?.h >= 3 && this.once(`h${e.b}${q.h}`)) this.tell('hits3', 3); void n; };
    if (e.k === 'half') { if (e.inning <= 10) this.put(1.8, [['P', bit.half(e.inning, !!e.bat)]], { lasts: 9, stay: true }); if (s.taped > 6 || e.inning > 1) { this.score(3); if (e.inning > 2) this.feel(); } } if (e.k === 'ghost') this.tell('ghost', 2, { why: 0.6 }); if (e.k === 'up') this.put(2, [...N, ['P', this.pick(this.bank.up.P)]], { lasts: 4, need: true });
    if (e.k === 'strike' || e.k === 'ball' || e.k === 'foul') { if (this.rng() < 0.75) this.tell(e.k === 'strike' ? (e.looking ? 'look' : 'whiff') : e.k, 2, { why: 0 }); if (s.balls === 3 && s.strikes === 2) this.tell('full', 2, { why: 0.3 }); else if (s.balls + s.strikes > 1 && s.balls < 4 && s.strikes < 3 && this.rng() < 0.55) this.put(3, [['P', bit.count(s.balls, s.strikes)]], { lasts: 3 }); }
    if (e.k === 'k') { this.tell(e.looking ? 'klook' : 'k', this.hot ? 1 : 2, { why: 0.4 }); if ((M.k[e.by] = (M.k[e.by] ?? 0) + 1) % 4 === 0) this.tell('ks', 3); } if (e.k === 'walk') this.tell('walk', 2, { why: 0.35 }); if (e.k === 'relief') this.tell('relief', 2, { front: N, why: 0.6, side: 0.4 }); if (e.k === 'check') this.tell(e.right ? 'right' : 'wrong', 1, { why: 0.6 });
    if (e.k === 'homer') { this.lead(); this.tell(e.on === 3 ? 'slam' : 'homer', 0, { front: N, why: 0.9 }); hit(); this.score(3); } if (e.k === 'base') { this.tell(['', 'single', 'double', 'triple'][e.n] ?? 'single', e.n > 1 ? 1 : 2, { front: N, why: 0.3 }); hit(); if (s.runs.length === 3) this.tell('loaded', 3, { why: 0.5 }); else if (s.runs.some((r) => r.goal >= 2) && this.rng() < 0.3) this.tell('scoring', 4); }
    if (e.k === 'run') { this.lead(); if (!s.homer) { this.tell('run', 1, { why: 0.25 }); if (this.once('score', 20)) this.score(3); } } if (e.k === 'caught') { if (e.dive) this.tell('dive', 1, { front: N, why: 0.8 }); else this.tell('fly', 2, { why: 0.2 }); } if (e.k === 'double') this.tell('dp', 1, { why: 0.7 }); if (e.k === 'out' && !/Strikeout|catches/.test(e.text ?? '')) this.tell(/Tag|Picked/.test(e.text ?? '') ? 'tag' : 'ground', 2, { why: 0.2 });
    if (e.k === 'steal') this.tell('steal', 1, { front: N, why: 0.6 }); if (e.k === 'error') this.tell('error', 1, { why: 0.6 }); if (e.k === 'wild') this.tell('wild', 1, { why: 0.5 }); if (s.outs === 3 && this.once(`side${s.inning}${s.bat}`)) this.tell('side', 1.7, { why: 0.5 });
  }
  /** Things nobody put on the tape: the clock, a dry spell, tired arms. */
  watch() {
    const s = this.s, M = this.m; if (this.done) return; if (s.phase === 'done' || (this.kind === 'hoops' && s.over)) return this.over(); if (this.kind === 'hoops' && s.period >= s.deal.periods && s.clock < 60 && s.deal.secs > 90 && this.once('late')) this.tell('late', 2, { why: 0.6 }); if (this.kind === 'hoops' && !s.pause && !s.free && this.t - (M.cold ?? this.t) > 42) { M.cold = this.t; this.tell('cold', 3); }
    if (this.kind === 'flootball' && s.g.q === 4 && s.g.clock <= Math.min(120, s.g.secs * 0.4) && s.g.clock > 0 && Math.abs(s.goals[0] - s.goals[1]) <= 8 && this.once('late')) this.tell('late', 2, { why: 0.7 }); if (this.kind === 'baseball' && s.play === 'sign') { const a = s.birds[s.arm[1 - s.bat]]; if (a?.gas < 0.22 && this.once(`gas${a.id}`)) this.tell('tired', 3); }
  }
  update(dt) {
    if (this.fresh) { this.fresh = false; this.open(); } this.t += dt; const s = this.s, A = this.audio; for (const e of s.tape ?? []) if (e.n > this.last) { this.last = e.n; if (e.k === 'over') continue; this[this.kind](e); } this.watch(); const on = this.now;
    if (on) { on.left -= dt; if (on.voice ? A.talking?.('booth') && on.left > -20 : on.left > 0) return; /* a line is always finished */ if (on.voice && on.left <= -20) A.hush?.('booth'); const S = on.item.seq, first = on.item.p >= 3 && S[0]?.[0] !== on.role && this.list.some((q) => q.p <= 1); if (S.length && !first) { this.say(on.item); return; } this.end(); this.rest = first ? 0.05 : on.item.p < 2 ? 0.25 : 0.45; }
    if ((this.rest -= dt) > 0) return; this.list = this.list.filter((q) => this.t - q.at < (q.lasts ?? LASTS[q.p])); if (!this.list.length) { this.quiet += dt; if (this.quiet > 1.4) this.loud(); const slow = this.kind !== 'hoops', live = s.phase === 'play' && !this.done;
      if (live && this.quiet > this.idle) { this.loud(); this.quiet = 0; this.idle = (slow ? 7 : 8) + this.rng() * (slow ? 8 : 6); this.put(4, [['C', this.pick(this.bank.idle.C)]]); } return; }
    this.quiet = 0; let k = 0; this.list.forEach((q, i) => { if (q.p < this.list[k].p) k = i; }); const [q] = this.list.splice(k, 1); if (q.need && !A.has?.(clip(this.voice.P, q.seq[0][1]))) return; this.say(q);
  }
  /** The next piece of an item. A name nobody made is left out, and so is a number in front of something that is not there. */
  say(item) { const A = this.audio, id = (q) => clip(this.voice[q[0]], q[1]); let q = item.seq.shift(); while (q && q[2] && !A.has?.(id(q)) && item.seq.length) q = item.seq.shift(); if (!q) return this.end(); const me = (this.now = { item, role: q[0], voice: false, left: 0.5 + bare(q[1]).length * 0.055 }); if (A.has?.(id(q))) { me.voice = !!A.say?.(id(q), { who: 'booth', after: true }); if (!this.low) { this.low = true; A.quiet?.(true); } } const n = item.seq[0]; if (n) A.fetchLine?.(id(n)); if (!me.voice && !this.words) { me.left = 0; } this.show(q); }
  show(q) { const B = this.box; if (!B || !this.words) return; const who = { P: CREWS[this.crew].names.split(' and ')[0], C: CREWS[this.crew].names.split(' and ')[1], H: 'The Horn', S: 'Scoop' }[q[0]]; B.replaceChildren(); const h = document.createElement('b'); h.textContent = who; B.append(h, document.createElement('br'), bare(q[1])); B.classList.remove('pirate'); B.style.cssText = 'top:auto;bottom:calc(11*var(--vh))'; B.hidden = false; }
  end() { this.now = null; if (this.box && this.words) this.box.hidden = true; }
  loud() { if (this.low) { this.low = false; this.audio.quiet?.(false); } }
  stop() { if (!this.now && !this.list.length && !this.low) return; this.list = []; this.end(); this.loud(); this.save(); }
}
