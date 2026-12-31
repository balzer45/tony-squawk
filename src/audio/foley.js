// Plays the recorded sound effects of sounds.js: fetched when first wanted, levelled, a little different every time, and beds that run on without a seam.
import { FX, ROAD, GIANTS, USUAL, CARS, YULE } from './sounds.js';
import { yule } from '../core/season.js';

const KEPT = 90, SEAM = 1, MOST = 28, LATE = 0.3;                        // sounds kept in memory, seconds a bed is blended over, how many at once, and how late one may still come
/** Where the sound begins, and how far to turn it so that everything is about equally loud. */
export function measure(d, rate) {
  let peak = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; } if (peak < 1e-4) return { from: 0, level: 0 };
  let at = 0; while (at < d.length && Math.abs(d[at]) < peak * 0.04) at++; const from = Math.max(0, at - Math.round(rate * 0.004)), n = Math.round(rate * 0.05); let top = 0;
  for (let i = from; i + n <= d.length || i === from; i += n) { let s = 0; const e = Math.min(d.length, i + n); for (let k = i; k < e; k++) s += d[k] * d[k]; top = Math.max(top, Math.sqrt(s / Math.max(1, e - i))); }   // by its loudest twentieth of a second
  return { from: from / rate, level: peak < 0.005 ? 0 : Math.min(45, 0.3 / Math.max(top, 1e-4), 1 / peak) };
}
/** Blends the end of a recording into its start, so that it can go round for ever. */
export function seamless(d, n) { n = Math.min(n, d.length >> 1); const L = d.length - n, o = new Float32Array(L); for (let i = 0; i < L; i++) { const k = i < n ? i / n : 1; o[i] = i < n ? d[i] * Math.sqrt(k) + d[L + i] * Math.sqrt(1 - k) : d[i]; } return o; }

/** What a game event sounds like, in a minigame with that kit or, without one, on the road. undefined: nothing special. */
export function soundOf(e, kit) {
  if (!kit) return e.type === 'moment' ? GIANTS[e.kind] : e.type === 'land' && e.big ? 'landBig' : ROAD[e.type];
  if (e.type === 'land' && !(e.force > 0.3)) return null; if (e.type === 'golf' && e.q < 0.3 && kit.putt) return kit.putt;
  return e.type in kit ? kit[e.type] : kit.usual && e.type in kit.usual ? kit.usual[e.type] : USUAL[e.type];
}

export class Foley {
  constructor({ dir = 'data/fx/', season = yule, rand = Math.random } = {}) { this.dir = dir; this.season = season; this.rand = rand; this.have = new Set(); this.clips = new Map(); this.last = new Map(); this.turn = {}; this.on = 0; this.bedNow = null; this.set = null; this.did = new WeakSet(); this.tagged = new Map(); }
  async load() { try { const r = await fetch(`${this.dir}list.json`); if (r.ok) this.have = new Set(await r.json()); } catch { /* none: the synthesised ones play */ } }
  /** lane(name, i): where a sound is heard. */
  plug(ctx, lane) { this.ctx = ctx; this.lane = lane; }
  has(name) { return this.have.has(name); }
  /** At Christmas the menus jingle. */
  dress(name) { const x = YULE[name]; return x && this.season() && this.has(x) ? x : name; }
  /** Which sounds the events of this game have. Its own are fetched at once. */
  get kit() { return this.set; }
  set kit(k) { if (k === this.set) return; this.set = k; if (k) this.warm([...Object.values(k), ...Object.values(k.usual ?? {})].filter((n) => typeof n === 'string')); }
  /** The next take: never the one that was just heard. */
  file(name) { const all = []; for (let k = 1; k <= (FX[name]?.[2] ?? 0); k++) { const f = k > 1 ? `${name}-${k}` : name; if (this.have.has(f)) all.push(f); } if (all.length < 2) return all[0] ?? null; let k = Math.floor(this.rand() * all.length); if (k === this.turn[name]) k = (k + 1) % all.length; this.turn[name] = k; return all[k]; }
  fetch(file, loop = false) {
    let c = this.clips.get(file); if (c) { this.clips.delete(file); this.clips.set(file, c); return c; }
    c = { buf: null }; c.wait = fetch(`${this.dir}${file}.mp3`).then((r) => r.arrayBuffer()).then((b) => this.ctx.decodeAudioData(b)).then((b) => {
      Object.assign(c, measure(b.getChannelData(0), b.sampleRate)); if (!loop) { c.buf = b; return c; }
      const L = Array.from({ length: b.numberOfChannels }, (_, k) => seamless(b.getChannelData(k), Math.round(SEAM * b.sampleRate))); c.buf = this.ctx.createBuffer(L.length, L[0].length, b.sampleRate); L.forEach((d, k) => c.buf.getChannelData(k).set(d)); c.from = 0; return c;
    }).catch(() => { this.clips.delete(file); return null; });
    this.clips.set(file, c); if (this.clips.size > (this.keep ?? KEPT)) this.clips.delete(this.clips.keys().next().value); return c;
  }
  /** Has these ready, so that the first one is not late. */
  warm(names) { if (this.ctx) for (const n of new Set(names)) if (n && FX[n] && !FX[n][4]) for (let k = 1; k <= FX[n][2]; k++) { const f = k > 1 ? `${n}-${k}` : n; if (this.have.has(f)) this.fetch(f); } }
  /** Plays a sound once. i: the player who hears it. g: how loud, next to usual. Returns false when there is no recording, so that something else can play. */
  play(name, { i, g = 1, rate = 1, out = 'fx', after = 0, tag = null } = {}) {
    if (!this.ctx || !name) return false; const F = FX[name], file = F && this.file(name); if (!file) return false; const now = this.ctx.currentTime, gap = Math.min(0.3, F[1] * 0.22);
    if (now - (this.last.get(name) ?? -9) < gap || g < 0.04 || this.on >= MOST) return true; this.last.set(name, now + after); const c = this.fetch(file), item = tag ? { gone: false } : null;
    if (item) { let set = this.tagged.get(tag); if (!set) { set = new Set(); this.tagged.set(tag, set); } set.add(item); }
    const drop = () => { if (!item) return; const set = this.tagged.get(tag); if (set) { set.delete(item); if (!set.size) this.tagged.delete(tag); } };
    const go = () => {
      const x = this.ctx, late = x.currentTime - now; if (item?.gone || !c.buf || late > LATE + (F[1] > 1.5 ? 1 : 0)) { drop(); return; } const s = x.createBufferSource(), v = x.createGain(); s.buffer = c.buf; s.playbackRate.value = rate * (0.96 + this.rand() * 0.08); v.gain.value = F[3] * g * c.level; s.connect(v).connect(this.lane(out, i)); this.on++; if (item) { item.s = s; item.v = v; } s.onended = () => { this.on--; drop(); v.disconnect(); }; s.start(Math.max(x.currentTime, now + after), c.from);
    };
    if (c.buf) go(); else c.wait?.then((q) => (q ? go() : drop())); return true;
  }
  /** Fades out and cancels any in-flight or playing sounds started with this tag. */
  stopTag(tag, fade = 0.25) {
    const set = this.tagged.get(tag); if (!set) return; this.tagged.delete(tag); const x = this.ctx, now = x?.currentTime ?? 0;
    for (const item of set) {
      item.gone = true;
      if (item.s && item.v && x) {
        try { item.v.gain.cancelScheduledValues(now); item.v.gain.setValueAtTime(item.v.gain.value, now); item.v.gain.setTargetAtTime(0, now, Math.max(0.02, fade / 3)); item.s.stop(now + fade + 0.05); } catch { /* already ended */ }
      }
    }
  }
  /** The sound of a place, from now on: fades over from the last one. null: silence. */
  bed(name) {
    if (!this.ctx || this.bedNow?.name === name || (!name && !this.bedNow)) return; if (name && !this.has(name)) name = null; const old = this.bedNow, t = this.ctx.currentTime; if ((old?.name ?? null) === name) return;
    if (old) { old.gone = true; old.v?.gain.setTargetAtTime(0, t, 0.5); setTimeout(() => { try { old.s?.stop(); } catch { /* it never began */ } old.v?.disconnect(); }, 2600); } this.bedNow = null; if (!name) return;
    const B = (this.bedNow = { name }), c = this.fetch(name, true), go = () => { if (B.gone || !c.buf) return; const x = this.ctx; B.s = x.createBufferSource(); B.v = x.createGain(); B.s.buffer = c.buf; B.s.loop = true; B.v.gain.value = 0; B.v.gain.setTargetAtTime(FX[name][3] * c.level, x.currentTime, 0.9); B.s.connect(B.v).connect(this.lane('fx')); B.s.start(); }; if (c.buf) go(); else c.wait?.then((q) => q && go());
  }
  /** A game event of player i. Returns true if it has been taken care of. */
  event(i, e, more) { if (this.did.has(e)) return true; const n = soundOf(e, this.kit); if (n === null && e.type === 'land') { this.did.add(e); return true; } if (!n) return false; const f = e.force ?? e.q; if (!this.play(n, { i, g: f === undefined ? 1 : 0.45 + 0.55 * Math.min(1.2, f), ...more })) return false; this.did.add(e); return true; }
  /** What happens to a car besides its engine. */
  car(i, evs) { for (const e of evs) if (CARS[e.type]) this.play(CARS[e.type], { i, g: 0.5 + 0.5 * Math.min(1, e.force ?? 1) }); }
}
