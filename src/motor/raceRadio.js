// The team radio: takes what the race wants said, puts the important things first, and plays one voice at a time with its words in the radio's box.
import { clip } from '../story/spoken.js';
import { WHO } from './raceTalk.js';
const LASTS = [1.6, 9, 14, 7, 45], bare = (t) => t.replace(/\[[a-z ]+\]\s*/g, ''), esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** During the winners' party the words stand in the lower right corner, off the birds. */
const CORNER = 'zoom:min(1,var(--ui));top:auto;bottom:calc(10*var(--vh));left:auto;right:calc(3*var(--vw));transform:none;max-width:calc(42*var(--vw))';
export class RaceRadio {
  constructor({ audio, sound, seats, box = globalThis.document?.querySelector('#radio') }) { Object.assign(this, { audio, sound, seats, box, list: [], now: null, t: 0, said: new Map(), rest: 0 }); }
  hear(b, evs) {
    for (const e of evs) if (e.type === 'radio') {
      if (e.p === 0 && this.seats.length > 1) continue; const key = `${e.who}|${e.plain}`; if (this.t - (this.said.get(key) ?? -99) < 5) continue; this.said.set(key, this.t);
      if (e.p === 0) this.list = this.list.filter((q) => q.p > 0); this.list.push({ ...e, b, at: this.t }); if (this.list.length > 14) this.list.splice(this.list.findIndex((q) => q.p === Math.max(...this.list.map((x) => x.p))), 1);
    }
  }
  /** The words that can be spoken: with the names where that has been made, without them where only the recording is there, and with them on paper if there is no sound at all. */
  words(q) { const A = this.audio, a = q.say && clip(q.who, q.say), b = clip(q.who, q.plain); return a && A.has?.(a) ? [q.say, a] : A.has?.(b) ? [q.plain, b] : [q.say ?? q.plain, null]; }
  update(dt, s) {
    this.t += dt; const A = this.audio, on = this.now; if (this.cheer !== (this.cheer = s.flag === 'cheer') && this.cheer && this.box) this.box.style.cssText = CORNER; clearTimeout(this.watch); this.watch = setTimeout(() => { if (this.box && this.now) this.box.hidden = true; }, 350);   // the game stands still: so does the box
    if (on) { if (this.box?.hidden) this.box.hidden = false; on.left -= dt; const done = on.voice ? !A.talking?.('team') || on.left < -20 : on.left <= 0; if (!done) return; if (on.voice && on.left < -20) A.hush?.('team');   /* a voice that never ends */
      this.end(); this.rest = this.list.some((q) => q.p <= 1) ? 0.08 : on.p === 0 ? 0.05 : 0.3;   /* nobody is cut off in the middle of a line */ }
    if ((this.rest -= dt) > 0) return; const race = s.flag === 'green'; this.low = s.flag === 'over' || s.phase === 'done'; this.list = this.list.filter((q) => this.t - q.at < (q.p === 4 && race && s.since < 60 ? 24 : LASTS[q.p])); if (!this.list.length) return; let k = 0; this.list.forEach((q, i) => { if (q.p < this.list[k].p) k = i; }); const [q] = this.list.splice(k, 1), [text, id] = this.words(q);
    this.now = { ...q, voice: false, left: 0.9 + bare(text).length * 0.052 }; this.show(q, text); this.squelch(); if (id) this.now.voice = !!A.say?.(id, { who: 'team', wire: true, after: true }); if (this.now.voice) for (const h of this.seats) this.sound?.duck(h.id, true);
    const nx = this.list[0]; if (nx) { const [, n] = this.words(nx); if (n) A.fetchLine?.(n); }
  }
  /** The click and breath of an open channel. */
  squelch() { const A = this.audio; if (A.ctx && A.lanes) A.hiss(A.lanes.speech, { t: 0.05, f: 2300, g: 0.06 }); }
  show(q, text) { const B = this.box; if (!B) return; const many = this.seats.length > 1, to = many && this.seats.some((h) => h.id === q.b.id) && q.p > 0 ? `, to ${esc(q.b.name)}` : ''; B.innerHTML = `<b>${esc(q.name ?? WHO[q.who] ?? 'Radio')}${to}</b><br>${esc(bare(text))}`; B.classList.remove('pirate'); B.style.cssText = this.cheer ? CORNER : many ? 'zoom:min(1,var(--ui));top:calc(50% - 31px);bottom:auto' : this.seats[0]?.camera === 2 && this.sound?.kind === 'stock' && !this.low ? 'top:calc(31*var(--vh));bottom:auto;left:29%;max-width:23vw' /* the mirror of a stock car hangs where the box usually is */ : `top:calc(${this.low ? 40 : 19}*var(--vh));bottom:auto`; B.hidden = false; }
  end() { this.now = null; if (this.box) this.box.hidden = true; for (const h of this.seats) this.sound?.duck(h.id, false); }
  stop() { clearTimeout(this.watch); this.list = []; if (this.now) this.end(); }
}
