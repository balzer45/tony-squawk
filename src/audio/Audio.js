// Voices, the soundtrack (tunes.js) and most effects (foley.js) are recordings. The rest is synthesised, and also stands in for any recording that is missing: footsteps, squawks, wind, nitro, and the band.
import { haunt } from './ghost.js';
import { evenly, babble, beakOf, beats, chatterOf, fromVoice, sayIt, stitch } from './babble.js';
import { clip } from '../story/spoken.js';
import { clamp } from '../core/math.js';
import { Band } from './Band.js';
import { TRIM, SONGS, SHUFFLE } from './songs.js';
import { BIOMES } from '../core/data.js';
import { HOMES, Jukebox, TUNES } from './tunes.js';
import { WARP } from '../track/tour.js';
import { Foley } from './foley.js';
import { LOCAL_DESKTOP } from '../ui/phone.js';
/** How far to turn a recording up or down, so that everybody in the story is about equally loud. Loud peaks may only just reach the top. */
export function loudness(d) { let peak = 0, sum = 0, n = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; if (a > 0.01) { sum += a * a; n++; } } return n ? Math.min(4, 0.17 / Math.sqrt(sum / n), 1.25 / peak) : 1; }
/** The volume sliders. Each is a share of the normal mix: 1 is how the game is meant to sound. */
export const LEVELS = { main: 'Everything', music: 'Music', speech: 'Voices', feet: 'Footsteps and wind', calls: 'Squawks', fx: 'Sound effects and crowds', menu: 'Menu clicks' };
export const LOUDEST = 1.5;
/** While somebody talks, everything else steps back to this share of itself, and the voice itself is a little louder than recorded. */
export const DIP = { music: 0.32, fx: 0.42, feet: 0.55, calls: 0.45, menu: 0.7 }, FORWARD = 1.45;
/** Saved levels, with anything missing or odd put right. */
export const cleanLevels = (v) => Object.fromEntries(Object.keys(LEVELS).map((k) => [k, Number.isFinite(v?.[k]) ? clamp(v[k], 0, LOUDEST) : 1]));
export class GameAudio {
  constructor() { this.enabled = true; this.ctx = null; this.choice = 'shuffle'; this.song = SHUFFLE[Math.floor(Math.random() * SHUFFLE.length)]; this.bag = []; this.home = null; this.step = 0; this.levels = cleanLevels(); this.box = new Jukebox(); this.foley = new Foley(); }
  /** A recorded sound effect by name, see sounds.js. Returns false if there is none. */
  fx(name, o) { return this.foley.play(name, o); }
  /** 'shuffle': whatever suits the world. 'band': the synthesised songs in turn. 'off', or the key of one of those songs. A change is heard at once, except on a map that has its own song. */
  setMusic(choice) { if (choice === this.choice) return; this.choice = choice; if (SONGS[choice] && !this.home) { this.box.cue(null); this.cue(choice); } }
  /** A listen before choosing, over whatever is playing: the key of a song, 'shuffle' for the recording of some world, 'band' for one of the classics, 'off' for silence. */
  taste(choice) {
    if (!this.ctx) return; this.tasted ??= { choice: this.choice, song: this.song, step: this.step, key: this.box.key }; const all = Object.keys(TUNES).filter((k) => !TUNES[k].menu && this.box.has(k)), some = (L) => L[Math.floor(Math.random() * L.length)], tune = choice === 'shuffle' && all.length ? some(all) : null;
    this.box.cue(tune); this.tasting = tune ? 'tune' : choice === 'off' ? 'off' : 'song'; if (this.tasting === 'song') this.cue(SONGS[choice] ? choice : some(SHUFFLE));
  }
  /** Back to what was playing before, unless something else was chosen in the meantime. */
  untaste() { const T = this.tasted; if (!T) return; this.tasted = this.tasting = null; if (SONGS[this.choice] && this.choice !== T.choice && !this.home) { this.box.cue(null); return this.cue(this.choice); } this.box.cue(T.key); this.cue(T.song); this.step = T.step; }
  cue(key) { this.song = key; this.step = 0; this.tempo = SONGS[key].bpm; this.newBand(); }
  /** Fade the old band out with its ringing notes and start a fresh one. */
  newBand() { if (!this.ctx) return; const old = this.band, now = this.ctx.currentTime; if (old) { old.out.gain.cancelScheduledValues(now); old.out.gain.setTargetAtTime(0, now, 0.05); setTimeout(() => old.out.disconnect(), 1200); } this.band = new Band(this.ctx, this.music, this.noise); this.band.out.gain.value = TRIM[this.song] ?? 1; this.nextBeat = now + 0.12; }
  /** Pick the music for a new race. Shuffle plays every song once before any repeats. home: a map's own song, which always wins. style: the art style of the track, whose recording is played if there is one. map: the map, for those with a recording of their own, heard when the map is in its home style. Returns its name, or null when music is off. */
  nextSong(home = null, style = null, map = null, more = null) {   // more: what comes on when a song has ended
    if (map && this.box.has(map) && BIOMES[map]?.style === style) style = map; if (!more && !home && this.choice === 'shuffle') style = this.box.road(style);
    this.home = home; const tune = this.box.cue(this.choice === 'off' ? null : home ? HOMES[home] : this.choice === 'shuffle' ? style : null, more); if (tune) return TUNES[tune].name; if (home) this.cue(home); if (this.choice === 'off') return null; if (home) return SONGS[home].name; if (SONGS[this.choice]) { this.cue(this.choice); return SONGS[this.choice].name; }
    if (!this.bag.length) { this.bag = [...SHUFFLE]; for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; } if (this.bag.at(-1) === this.song) this.bag.reverse(); }
    this.cue(this.bag.pop()); return SONGS[this.song].name;
  }
  /** Must follow a user gesture. ctx is only passed by tests that render offline. */
  start(ctx) {
    if (this.ctx) return this.ctx.resume();
    const c = (this.ctx = ctx ?? new AudioContext());
    this.master = c.createGain(); this.master.gain.value = this.loud();
    const comp = c.createDynamicsCompressor(), top = c.createDynamicsCompressor(); this.master.connect(comp).connect(top); top.connect(c.destination); top.threshold.value = -4; top.knee.value = 3; top.ratio.value = 18; top.attack.value = 0.002; top.release.value = 0.12;
    this.stage = c.createGain(); this.stage.gain.value = this.loud(); const level = c.createDynamicsCompressor(); this.stage.connect(level).connect(top);   // voices have a way out of their own: loud effects must never press them down
    this.lanes = {}; for (const k of Object.keys(LEVELS)) if (k !== 'main') { const g = c.createGain(); g.gain.value = this.levels[k]; this.lanes[k] = g; const d = c.createGain(); g.connect(d); if (k === 'speech') { d.gain.value = FORWARD; d.connect(this.stage); } else { d.connect(this.master); (this.dips ??= {})[k] = d; } }   // one volume for each slider
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Wind is brown noise: all low rumble, no hiss. The end is blended into the start so the loop has no seam.
    const len = c.sampleRate * 6, fade = c.sampleRate, raw = new Float32Array(len + fade); for (let i = 1; i < raw.length; i++) raw[i] = raw[i - 1] * 0.985 + (Math.random() * 2 - 1) * 0.1;
    this.breeze = c.createBuffer(1, len, c.sampleRate); const w = this.breeze.getChannelData(0); for (let i = 0; i < len; i++) { const k = Math.min(1, i / fade); w[i] = raw[i] * Math.sqrt(k) + (i < fade ? raw[len + i] * Math.sqrt(1 - k) : 0); }
    this.voices = [-0.45, 0.45, -0.3, 0.3].map((p, i) => { // one persistent wind and drift-squeal layer per player, panned to their side of the screen
      const vols = [], lane = (k) => { const pan = c.createStereoPanner(), vol = c.createGain(); pan.pan.value = p; pan.connect(vol).connect(this.lanes[k]); vols.push(vol); return pan; }, pan = lane('fx'), run = lane('feet'), call = lane('calls');
      const src = c.createBufferSource(); src.buffer = this.breeze; src.loop = true;
      const bp = c.createBiquadFilter(), top = c.createBiquadFilter(), wind = c.createGain(), gust = c.createGain(), sway = c.createOscillator(), depth = c.createGain(); wind.gain.value = 0;
      for (const f of [bp, top]) { f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = 160; }                       // two in a row: anything bright is gone
      sway.frequency.value = 0.23 - i * 0.03; depth.gain.value = 0.28; sway.connect(depth).connect(gust.gain); sway.start();   // slow swell, the "whoosh"
      src.connect(bp).connect(top).connect(gust).connect(wind).connect(run); src.start(0, i * 1.5);
      const osc = c.createOscillator(); osc.type = 'sawtooth'; const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 27; lg.gain.value = 45; lfo.connect(lg).connect(osc.frequency);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 4; const sq = c.createGain(); sq.gain.value = 0;
      osc.connect(f).connect(sq).connect(run); osc.start(); lfo.start();
      return { pan, run, call, vols, bp, top, wind, osc, sq };
    });
    this.music = c.createGain(); this.music.gain.value = 0.32; this.music.connect(this.lanes.music); const deck = (this.deck = c.createGain()); deck.connect(this.lanes.music); this.box.plug(c, { menu: deck, race: deck }); this.foley.plug(c, (out, i) => (out === 'menu' ? this.lanes.menu : out === 'music' ? this.lanes.music : out === 'fx' && i >= 0 && i < 4 ? this.voices[i].pan : this.lanes.fx)); this.foley.warm(['uiMove', 'uiOk', 'uiBack', 'uiNo', 'uiFlip', 'uiOpen', 'uiStart', 'xMove', 'xOk', 'xBack', 'xOpen', 'xStart']); this.nextBeat = c.currentTime + 0.1; this.tempo = SONGS[this.song].bpm; this.newBand();
  }
  loud() { return this.enabled ? 0.55 * this.levels.main : 0; }
  setEnabled(on) { this.enabled = on; if (this.ctx) for (const m of [this.master, this.stage]) m.gain.setTargetAtTime(this.loud(), this.ctx.currentTime, 0.05); }
  /** Moves the sliders, heard at once. */
  setLevels(v) { this.levels = cleanLevels(v); if (!this.ctx) return; const now = this.ctx.currentTime; for (const m of [this.master, this.stage]) m.gain.setTargetAtTime(this.loud(), now, 0.03); for (const k in this.lanes) this.lanes[k].gain.setTargetAtTime(this.levels[k], now, 0.03); }
  /** A taste of what a slider turns up or down. */
  sample(k) { if (!this.ctx) return; const v = this.voices[0]; if (k === 'main' || k === 'menu') this.ui(); else if (k === 'speech') this.chatter(); else if (k === 'calls') this.honk(0); else if (k === 'feet') for (const n of [0, 1, 2]) this.stomp(v.run, 0.8, 3, 0.5, this.ctx.currentTime + n * 0.13); else if (k === 'fx') { this.tone(v.pan, { f0: 130, f1: 45, t: 0.16, type: 'sine', g: 0.5 }); this.hiss(v.pan, { t: 0.13, f: 600, g: 0.35 }); } else this.band.chord('organ', [220, 277.2, 329.6], this.ctx.currentTime + 0.02, 0.35, 0); }
  tone(out, { f0, f1 = f0, t = 0.1, type = 'square', g = 0.2, at = this.ctx.currentTime, lp }) {
    if (!(f0 > 0 && f1 > 0 && t > 0 && Number.isFinite(g))) return;   // a bird without a speed must never stop the game
    const c = this.ctx, o = c.createOscillator(), a = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + t);
    a.gain.setValueAtTime(g, at); a.gain.exponentialRampToValueAtTime(0.001, at + t);
    let n = o; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 9; f.frequency.setValueAtTime(lp[0], at); f.frequency.exponentialRampToValueAtTime(lp[1], at + t); n = o.connect(f); }
    n.connect(a).connect(out); o.start(at); o.stop(at + t + 0.02);
  }
  hiss(out, { t = 0.1, f = 1000, g = 0.2, at = this.ctx.currentTime }) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f;
    a.gain.setValueAtTime(g, at); a.gain.exponentialRampToValueAtTime(0.001, at + t); s.connect(b).connect(a).connect(out); s.start(at, Math.random() * 0.5, t + 0.02);
  }
  /** A sound that comes up and dies away. f: a list of pitches it slides through; noise: rushing air instead of a note. */
  swell(out, { f, t, g, peak = 0.7, type = 'sine', noise = false, lp, at = this.ctx.currentTime }) {
    const c = this.ctx, a = c.createGain(), slide = (p, l) => { p.setValueAtTime(l[0], at); l.slice(1).forEach((x, i) => p.exponentialRampToValueAtTime(x, at + (t * (i + 1)) / (l.length - 1))); };
    a.gain.setValueAtTime(0.0008, at); a.gain.exponentialRampToValueAtTime(g, at + t * peak); a.gain.exponentialRampToValueAtTime(0.0008, at + t); a.connect(out);
    const F = c.createBiquadFilter(), s = noise ? c.createBufferSource() : c.createOscillator(); F.type = noise ? 'bandpass' : 'lowpass'; F.Q.value = noise ? 0.8 : 2; slide(F.frequency, noise ? f : lp ?? [f[0] * 3, f.at(-1) * 3]);
    if (noise) { s.buffer = this.noise; s.loop = true; } else { s.type = type; slide(s.frequency, f); } s.connect(F).connect(a); s.start(at); s.stop(at + t + 0.05);
  }
  /** The jump to lightspeed: a drop, then everything rises for as long as the tunnel lasts, with stars ringing past. */
  lightspeed(i) {
    if (!this.ctx) return; const o = this.voices[i].pan, now = this.ctx.currentTime, T = WARP;
    this.tone(o, { f0: 150, f1: 32, t: 0.6, type: 'sine', g: 0.6 }); this.swell(o, { noise: true, f: [240, 1500, 2600], t: T + 0.15, g: 0.42, peak: 0.86 }); this.swell(o, { noise: true, f: [2600, 500], t: 0.9, g: 0.16, peak: 0.15 });
    for (const [d, g] of [[1, 0.12], [1.006, 0.1], [1.5, 0.06]]) this.swell(o, { f: [55 * d, 110 * d, 330 * d], t: T + 0.05, g, type: 'sawtooth', lp: [180, 900, 2400], peak: 0.92 });
    [0, 7, 12, 4, 14, 16, 12, 19, 24, 19, 26, 28].forEach((n, k) => this.tone(o, { f0: 440 * 2 ** (n / 12), t: 0.5, type: 'sine', g: 0.035 + 0.004 * k, at: now + 0.35 + k * 0.15 }));
  }
  /** Out at the other end: a deep boom, the air rushing on, and a bright chord for the new world. */
  burst(i) {
    if (!this.ctx) return; const o = this.voices[i].pan, now = this.ctx.currentTime; this.tone(o, { f0: 130, f1: 27, t: 1.2, type: 'sine', g: 0.85 }); this.hiss(o, { t: 1.5, f: 340, g: 0.5 }); this.swell(o, { noise: true, f: [2400, 300], t: 1.3, g: 0.22, peak: 0.08 });
    [0, 7, 12, 16, 19].forEach((n, k) => this.tone(o, { f0: 262 * 2 ** (n / 12), t: 1.3, type: 'triangle', g: 0.09, at: now + k * 0.03 }));
  }
  /** Give a seat its bird's own squawk. */
  tune(i, form = {}) { (this.squawks ??= [])[i] = { up: 2 ** ((form.voice ?? 0) * 0.9), long: 1.7 ** (form.rasp ?? 0), wob: form.wobble ?? 0, husk: Math.min(1.6, form.husk ?? 0) }; }
  honk(i) { if (!this.ctx) return; const o = this.voices[i].call, { up = 1, long = 1, wob = 0, husk = 0 } = this.squawks?.[i] ?? {}; if (husk) this.hiss(o, { t: 0.3 * long, f: 1500 * up, g: 0.28 * husk });
    if (wob > 0.05) { const n = Math.round(4 + 4 * long); for (let k = 0; k < n; k++) this.tone(o, { f0: (500 - k * 26) * up * (1 + (k % 2 ? 0.16 : -0.1) * wob), f1: (430 - k * 24) * up, t: 0.075, type: 'sawtooth', g: 0.26 * (1 - 0.35 * husk), at: this.ctx.currentTime + k * 0.055, lp: [2600 - 1200 * husk, 700] }); return; }
    for (const k of [0, 0.16 * long]) this.tone(o, { f0: (520 - (k / long) * 500) * up, f1: 260 * up, t: 0.17 * long, type: 'sawtooth', g: 0.3 * (1 - 0.35 * husk), at: this.ctx.currentTime + k, lp: [2600 - 1200 * husk, 700] }); }
  /** A few syllables of squawk for somebody who is talking, in their own voice. radio: heard through a small speaker. */
  chatter(form = {}, radio = false) { if (!this.ctx) return; const up = 2 ** ((form.voice ?? 0) * 0.9) * (0.88 + Math.random() * 0.26), long = 1.4 ** (form.rasp ?? 0), husk = form.husk ?? 0; if (husk > 0.1 && !radio) this.hiss(this.lanes.speech, { t: 0.07 * long, f: 1300, g: 0.05 * husk }); this.tone(this.lanes.speech, { f0: 330 * up * (1 + (Math.random() - 0.5) * 0.7 * (form.wobble ?? 0)), f1: 250 * up * (0.8 + Math.random() * 0.5), t: 0.075 * long, type: radio ? 'square' : 'sawtooth', g: radio ? 0.035 : 0.055, lp: radio ? [1500, 1100] : [1900, 650] }); }
  /** Bring the band down while somebody talks. */
  /** The recorded voices: loads packed binary index (packs.json) for static hosts, falling back to list.json. */
  async voicesFrom(dir = 'data/voice/') {
    this.dir = dir; this.clips = new Map(); this.packIndex = null; this.packFiles = null;
    this.has = (id) => this.spoken !== false && !!id && (this.known.has(id) || this.babbles.has(id) || this.liveLines.has(id));
    this.known = new Set();
    try {
      const pr = await fetch(`${dir}packs.json`);
      if (pr.ok) {
        const raw = await pr.json();
        this.packFiles = Array.isArray(raw?.packs) ? raw.packs : null;
        this.packIndex = raw?.entries && typeof raw.entries === 'object' ? raw.entries : raw;
        this.known = new Set(Object.keys(this.packIndex));
        return;
      }
    } catch { /* fall back to list.json */ }
    try { const r = await fetch(`${dir}list.json`); if (r.ok) this.known = new Set(await r.json()); } catch { /* none recorded: everybody chirps */ }
  }
  /** Fetches raw MP3 bytes for one voice clip from a binary pack via HTTP Range request, or falls back to an individual file. */
  async fetchVoiceBytes(id) {
    const entry = this.packIndex?.[id];
    if (entry) {
      const [p, off, len] = entry;
      const file = this.packFiles?.[p] ?? `pack-${String(p).padStart(2, '0')}.bin`;
      const url = `${this.dir}${file}`;
      const r = await fetch(url, { headers: { Range: `bytes=${off}-${off + len - 1}` } });
      if (!r.ok) throw new Error(`Voice pack ${r.status}`);
      const buf = await r.arrayBuffer();
      return r.status === 206 ? buf : buf.slice(off, off + len);
    }
    const r = await fetch(`${this.dir}${id}.mp3`);
    if (!r.ok) throw new Error(`Voice clip ${r.status}`);
    return r.arrayBuffer();
  }
  has() { return false; }
  /** Lines without a recording, squawked instead: name of the line, who, and the words. Returns the name to ask for. */
  babbles = new Map();
  /** Custom trivia lines voiced from pre-baked pack audio or live VoxForge Studio, falling back to babble. */
  liveLines = new Map();
  /** Lines that are said with something done to the voice (ghost.js): name of the line -> which mood. */
  moods = new Map(); mood(id, kind) { if (kind) this.moods.set(id, kind); return id; }
  mumble(id, who, text) { const k = `~${id}`; if (this.babbles.size > 60) this.babbles.delete(this.babbles.keys().next().value); this.babbles.set(k, [who, text]); return k; }
  live(id, spec) { const k = `^${id}`; if (this.liveLines.size > 120) this.liveLines.delete(this.liveLines.keys().next().value); this.liveLines.set(k, spec); return k; }
  /** The recorded syllables a line of babble needs, or null if they are not there: then it is squawked. */
  async syllables([who, text]) {
    const how = chatterOf(who), need = [...new Set(beats(text, how).map((b) => b.q).filter(Boolean))], ids = need.map((q) => clip(how[0], sayIt(q))); if (!need.length || !ids.every((id) => this.known?.has(id))) return null; const kept = (this.beakfuls ??= new Map());
    try { return Object.fromEntries(await Promise.all(need.map(async (q, i) => { const id = ids[i]; if (!kept.has(id)) kept.set(id, this.fetchVoiceBytes(id).then((b) => this.ctx.decodeAudioData(b)).then((b) => { const x = fromVoice(b.getChannelData(0), b.sampleRate); evenly(x, how[4]); return x; })); return [q, await kept.get(id)]; }))); } catch { kept.clear(); return null; }
  }
  /** Fetches a pre-baked custom clip or asks local VoxForge Studio to voice a custom trivia line, falling back to babble. */
  async makeLive({ who = 'x-rex', text, url, voice, emotion = null }) {
    const decode = async (r) => { if (!r?.ok) return null; const buf = await this.ctx.decodeAudioData(await r.arrayBuffer()); buf.level = loudness(buf.getChannelData(0)); buf.live = true; return buf; };
    if (url) { try { const b = await decode(await fetch(url)); if (b) return b; } catch { /* try live studio */ } }
    if (LOCAL_DESKTOP) {
      try {
        const hostVoice = voice ?? { blend: { bm_george: 0.65, am_michael: 0.35 }, speed: 1.02, pitch: 0, low: true, british: false };
        const b = await decode(await fetch('/voice', { method: 'POST', headers: { 'x-tony-squawk': 'voice', 'content-type': 'application/json' }, body: JSON.stringify({ voice: hostVoice, text: String(text ?? '').slice(0, 240), emotion }) }));
        if (b) return b;
      } catch { /* studio not running */ }
    }
    const bank = await this.syllables([who, text]), x = bank ? stitch(text, chatterOf(who), bank) : babble(text, beakOf(who)), buf = this.ctx.createBuffer(1, x.length, 24000);
    buf.getChannelData(0).set(x); buf.level = loudness(x); buf.live = false; return buf;
  }
  /** Fetches a recording, so that it starts at once when it is wanted. */
  fetchLine(id) { if (!this.ctx || !this.has(id)) return null; let c = this.clips.get(id); if (!c) { const B = this.babbles.get(id), L = this.liveLines.get(id); c = L ? this.makeLive(L).catch(() => null) : B ? this.syllables(B).then((bank) => { const x = bank ? stitch(B[1], chatterOf(B[0]), bank) : babble(B[1], beakOf(B[0])), buf = this.ctx.createBuffer(1, x.length, 24000); buf.getChannelData(0).set(x); buf.level = loudness(x); return buf; }) : this.fetchVoiceBytes(id).then((b) => this.ctx.decodeAudioData(b)).then((buf) => { buf.level = loudness(buf.getChannelData(0)); return buf; }).catch(() => null); this.clips.set(id, c); if (this.clips.size > (this.keep ?? 48)) this.clips.delete(this.clips.keys().next().value); } return c; }
  /** Says something that was made just now (crier.js). A line that is being said by the same voice is never cut off. */
  sayMade(buf, { who = 'crier' } = {}) { if (!this.ctx || !buf || this.spoken === false || this.talking(who)) return false; const x = this.ctx, s = x.createBufferSource(), g = x.createGain(), me = { on: true, s }; (this.lips ??= new Map()).set(who, me); s.buffer = buf; g.gain.value = loudness(buf.getChannelData(0)); s.connect(g); g.connect(this.lanes.speech); s.onended = () => { me.on = false; }; s.start(); return true; }
  /** Says a line. who: one voice at a time for each of these. wire: over the radio. then(seconds) once it starts. Returns false if there is no recording. */
  say(id, { who = 'story', wire = false, then, after = false, rate = 1 } = {}) {
    if (after && this.talking(who)) { if (!this.has(id)) return false; this.fetchLine(id); this.lips.get(who).next = [id, { who, wire, then, rate }]; return true; }   // it waits for the line before it
    if (who === 'story' && this.talking('pep')) { if (!this.has(id)) return false; this.fetchLine(id); this.lips.get('pep').next = [id, { who, wire, then }]; return true; }   // a tip in the air is finished before the story goes on
    this.hush(who); const c = this.fetchLine(id); if (!c) return false; const L = (this.lips ??= new Map()), me = { on: true }; L.set(who, me);
    c.then((buf) => { if (L.get(who) !== me) return; if (!buf) { me.on = false; then?.(0); return; } const x = this.ctx, s = x.createBufferSource(), g = x.createGain(); s.buffer = buf; g.gain.value = buf.level; me.s = s; let to = s; if (wire) for (const [type, f] of [['highpass', 420], ['lowpass', 3000]]) { const q = x.createBiquadFilter(); q.type = type; q.frequency.value = f; to.connect(q); to = q; } const G = this.moods?.get(id) ? haunt(x, to, g, this.moods.get(id)) : null; if (G) s.playbackRate.value = G.rate; else { if (rate !== 1) s.playbackRate.value = rate; to.connect(g); } g.connect(this.lanes.speech); s.onended = () => { me.on = false; G?.end(); if (me.next && L.get(who) === me) this.say(...me.next); }; s.start(); then?.(buf.duration / (G?.rate ?? rate)); }); return true;
  }
  /** Makes room for a voice, quickly, and comes back gently. Once a frame. */
  makeRoom() { const on = !!this.lips && [...this.lips.values()].some((l) => l.on && l.s); if (on === !!this.low) return; this.low = on; for (const k in this.dips) this.dips[k].gain.setTargetAtTime(on ? DIP[k] : 1, this.ctx.currentTime, on ? 0.07 : 0.45); }
  hush(who = 'story') { const pep = who === 'story' && this.lips?.get('pep'); if (pep) pep.next = null; const me = this.lips?.get(who); if (!me) return; this.lips.delete(who); me.on = false; try { me.s?.stop(); } catch { /* it was over */ } }
  talking(who = 'story') { return !!this.lips?.get(who)?.on; }
  /** The song of the place steps aside for music of another kind, and comes back where it was. */
  aside(on) { if (!this.ctx || !!this.asideNow === !!on) return; this.asideNow = !!on; const now = this.ctx.currentTime; this.deck.gain.setTargetAtTime(on ? 0 : 1, now, 0.35); this.music.gain.setTargetAtTime(on ? 0 : 0.32, now, 0.35); }
  quiet(on) { if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.13 : 0.32, this.ctx.currentTime, 0.4); }
  /** One foot landing. u: 0 standing to 1 at top speed. Faster feet land a little louder, deeper and longer; no hiss. */
  stomp(o, u, gear, rpm, at = this.ctx.currentTime) {
    this.tone(o, { f0: 118 + 26 * u, f1: 50 - 10 * u, t: 0.07 + 0.05 * u, type: 'sine', g: 0.22 + 0.26 * u, at });
    this.tone(o, { f0: 105 + gear * 24 + rpm * 45, f1: 58, t: 0.05, type: 'triangle', g: 0.15 + 0.05 * u, at });
    this.hiss(o, { t: 0.03 + 0.02 * u, f: 260 + 120 * u, g: 0.10 + 0.16 * u, at });
  }
  /** pace: speed as a share of a stock bird's top speed. */
  events(i, evs, pace = 0) {
    if (!this.ctx) return; const o = this.voices[i].pan;
    for (const e of evs) {
      if (e.type !== 'step' && !(e.type === 'eliminated' && e.heard) && this.foley.event(i, e)) { if (e.tier >= 2 && e.type === 'boost') this.honk(i); continue; }
      if (e.type === 'step') this.stomp(this.voices[i].run, clamp(pace || 0, 0, 1.2), e.gear ?? 0, e.rpm || 0);
      else if (e.type === 'shift' && e.up) this.tone(o, { f0: 420 + e.gear * 70, f1: 620 + e.gear * 90, t: 0.08, type: 'triangle', g: 0.13 });
      else if (e.type === 'driftTier') this.tone(o, { f0: 500 * 1.33 ** e.tier, f1: 760 * 1.33 ** e.tier, t: 0.18, g: 0.12 });
      else if (e.type === 'boost' || e.type === 'nitro') { this.tone(o, { f0: 170, f1: 38, t: 0.5, type: 'sine', g: 0.7 }); this.hiss(o, { t: 0.6, f: 900, g: 0.4 }); if (e.tier >= 2) this.honk(i); }
      else if (e.type === 'wall' || e.type === 'bump') { this.tone(o, { f0: 130, f1: 45, t: 0.16, type: 'sine', g: 0.6 * e.force }); this.hiss(o, { t: 0.13, f: 600, g: 0.4 * e.force }); }
      else if (e.type === 'geyser') { this.hiss(o, { t: 0.9, f: 500, g: 0.6 }); this.tone(o, { f0: 60, f1: 220, t: 0.5, type: 'sine', g: 0.6 }); }
      else if (e.type === 'bombed') this.blast(i, 1); else if (e.type === 'snowed') { this.blast(i, 0.6); this.hiss(o, { t: 0.45, f: 2600, g: 0.3 }); } else if (e.type === 'strafed') { for (let k = 0; k < 3; k++) this.tone(o, { f0: 900 - k * 120, f1: 300, t: 0.07, type: 'triangle', g: 0.22, at: this.ctx.currentTime + k * 0.05 }); this.hiss(o, { t: 0.12, f: 1500, g: 0.3 }); }
      else if (e.type === 'warp') this.lightspeed(i); else if (e.type === 'portal') this.burst(i);
      else if (e.type === 'soar') { this.tone(o, { f0: 60, f1: 30, t: 0.5, type: 'sine', g: 0.9 }); this.tone(o, { f0: 120, f1: 640, t: 1.6, type: 'sine', g: 0.4 }); this.hiss(o, { t: 2.6, f: 620, g: 0.4 }); }
      else if (e.type === 'land' && e.big) { this.tone(o, { f0: 90, f1: 28, t: 0.45, type: 'sine', g: 0.9 }); this.hiss(o, { t: 1.1, f: 900, g: 0.45 }); }
      else if (e.type === 'fling') { this.tone(o, { f0: 90, f1: 420, t: 0.7, type: 'sine', g: 0.5 }); this.hiss(o, { t: 0.7, f: 480, g: 0.3 }); }
      else if (e.type === 'stamp') { [0, 7, 12, 16].forEach((n, k) => this.tone(o, { f0: 659 * 2 ** (n / 12), t: 0.34, type: 'triangle', g: e.mine ? 0.22 : 0.11, at: this.ctx.currentTime + k * 0.06 })); }
      else if (e.type === 'door') { this.tone(o, { f0: 120, f1: 36, t: 0.5, type: 'sine', g: 0.8 }); this.hiss(o, { t: 0.3, f: 400, g: 0.4 }); }
      else if (e.type === 'ring') { const f = 523 * 2 ** ([0, 4, 7, 12, 16][Math.min(e.n, 5) - 1] / 12); this.tone(o, { f0: f, t: 0.3, type: 'triangle', g: 0.24 }); this.tone(o, { f0: f * 2, t: 0.2, type: 'sine', g: 0.1 }); }
      else if (e.type === 'eliminated') { if (!e.heard) this.squawk(i); }
      else if (e.type === 'land') this.tone(o, { f0: 110, f1: 50, t: 0.13, type: 'sine', g: 0.45 });
      else if (e.type === 'count') this.tone(o, { f0: 440, t: 0.2, g: 0.12 }); else if (e.type === 'go') this.tone(o, { f0: 880, t: 0.5, g: 0.14 });
      else if (e.type === 'lap') this.tone(o, { f0: 660, f1: 990, t: 0.25, type: 'triangle', g: 0.25 });
      else if (e.type === 'finish') { [0, 4, 7, 12].forEach((n, k) => this.tone(o, { f0: 523 * 2 ** (n / 12), t: 0.35, g: 0.12, at: this.ctx.currentTime + k * 0.11 })); this.hiss(o, { t: 1, f: 1100, g: 0.25 }); }
    }
  }
  /** A gunshot: the crack, the body, the thump, and the echo off the walls. g: loudness, less with distance; far shots lose their crack first. */
  gun(i, id, g = 1, { quiet = false, ping = false } = {}) {
    if (!this.ctx || g < 0.03) return; const o = this.voices[i].pan, [crack, body, thump, len] = { ak: [2300, 720, 150, 0.2], mp5: [2900, 1050, 190, 0.12], pump: [1500, 420, 105, 0.36], m24: [1900, 520, 90, 0.5], m249: [2100, 640, 135, 0.17], m1911: [2500, 860, 175, 0.16], m16: [2600, 780, 160, 0.17], fal: [1950, 600, 118, 0.27], garand: [1850, 560, 112, 0.3], mac10: [3100, 1150, 205, 0.09], thompson: [2200, 700, 128, 0.15], p90: [3200, 1250, 215, 0.1], db: [1300, 360, 88, 0.44], svd: [2050, 560, 98, 0.38], python: [1900, 560, 108, 0.32], rpg: [900, 300, 70, 0.6], mini: [2700, 900, 150, 0.08] }[id] ?? [2100, 640, 135, 0.17]; if (quiet) { this.hiss(o, { t: 0.05, f: 1500, g: 0.2 * g }); this.tone(o, { f0: 260, f1: 90, t: 0.05, type: 'sine', g: 0.2 * g }); if (i !== undefined) this.clack(i, 1700, 0.02); return; } if (ping) for (const k of [1, 2.7]) this.tone(o, { f0: 2350 * k, f1: 2290 * k, t: 0.6 / k, type: 'sine', g: (0.16 * g) / k, at: this.ctx.currentTime + 0.05 });
    this.hiss(o, { t: 0.035, f: crack, g: 0.5 * g * g }); this.hiss(o, { t: len * 0.55, f: body, g: 0.62 * g }); this.tone(o, { f0: thump, f1: 42, t: 0.09 + len * 0.2, type: 'sine', g: 0.55 * g }); this.hiss(o, { t: len * 1.7, f: body * 0.42, g: 0.2 * g, at: this.ctx.currentTime + 0.03 });
  }
  blast(i, g = 1) { if (!this.ctx || g < 0.03) return; const o = this.voices[i].pan; this.tone(o, { f0: 95, f1: 28, t: 0.7, type: 'sine', g: 0.8 * g }); this.hiss(o, { t: 0.28, f: 420, g: 0.8 * g }); this.hiss(o, { t: 1.3, f: 170, g: 0.5 * g }); }
  /** The war around the road. g: how near it is. Kept under the music: there is a lot of it. */
  war(i, what, g) {
    if (!this.ctx || g < 0.04) return; const o = this.voices[i].pan;
    if (what === 'boom') this.blast(i, 0.75 * g); else if (what === 'thud') this.blast(i, 0.22 * g); else if (what === 'guns') { this.hiss(o, { t: 0.05, f: 900, g: 0.22 * g }); this.tone(o, { f0: 150, f1: 60, t: 0.06, type: 'sine', g: 0.25 * g }); }
    else if (what === 'chop') { this.hiss(o, { t: 0.055, f: 260, g: 0.34 * g }); this.tone(o, { f0: 62, f1: 44, t: 0.07, type: 'sine', g: 0.2 * g }); }
    else if (what === 'whistle') this.tone(o, { f0: 1500, f1: 430, t: 2.4, type: 'sine', g: 0.055 * g }); else if (what === 'flyby') { this.tone(o, { f0: 128, f1: 74, t: 2.2, type: 'sawtooth', g: 0.2 * g, lp: [900, 260] }); this.tone(o, { f0: 131, f1: 75, t: 2.2, type: 'sawtooth', g: 0.14 * g, lp: [700, 220] }); }
  }
  /** What a flamingo says last: a cracked, rising SKRA, then a long falling ARK. seed: every bird has its own voice. cut: it did not get to finish. */
  squawk(i, g = 1, seed = 0, cut = false, voice = 0) {
    if (!this.ctx || g < 0.04) return; const o = this.voices[i].call, now = this.ctx.currentTime, p = (0.9 + ((seed * 0.37) % 1) * 0.2) * 2 ** (voice * 0.6), r = () => 0.96 + Math.random() * 0.08, S = (f0, f1, at, t, k) => { for (const [m, type, q] of [[1, 'sawtooth', 0.3], [1.52, 'square', 0.1], [2.02, 'sawtooth', 0.12]]) this.tone(o, { f0: f0 * p * m * r(), f1: f1 * p * m, t, type, g: q * k * g, lp: [3400, 1100], at: now + at }); this.hiss(o, { t: t * 0.8, f: 1900 * p, g: 0.2 * k * g, at: now + at }); };
    S(520, 1080, 0, 0.09, 0.8); if (cut) { S(980, 300, 0.08, 0.1, 0.9); return; } S(1040, 760, 0.09, 0.13, 1); for (let k = 0; k < 4; k++) S(820 - k * 95, 640 - k * 100, 0.21 + k * 0.075, 0.1, 0.9 - k * 0.17);
  }
  /** A killstreak is ready: three rising notes nobody can mistake for anything else. */
  ready(i) { if (!this.ctx) return; const o = this.voices[i].pan, now = this.ctx.currentTime; [0, 7, 12, 19].forEach((n, k) => { this.tone(o, { f0: 392 * 2 ** (n / 12), t: k === 3 ? 0.5 : 0.14, type: 'triangle', g: 0.3, at: now + k * 0.085 }); this.tone(o, { f0: 784 * 2 ** (n / 12), t: 0.12, type: 'square', g: 0.05, at: now + k * 0.085 }); }); }
  flash(i, g = 1) { if (!this.ctx || g < 0.05) return; const o = this.voices[i].pan; this.hiss(o, { t: 0.2, f: 2600, g: 0.5 * g }); for (const k of [1, 1.5, 2]) this.tone(o, { f0: 1760 * k, f1: 1740 * k, t: 1.6, type: 'sine', g: (0.12 * g) / k }); }
  /** A wet one. */
  splat(i, g = 1, big = false) { if (!this.ctx || g < 0.05) return; const o = this.voices[i].pan, at = this.ctx.currentTime; for (const [t, f, k] of [[0.09, 520, 0.5], [0.16, 300, 0.45], [big ? 0.5 : 0.22, 210, 0.4]]) this.hiss(o, { t, f, g: k * g, at: at + (0.22 - t) * 0.2 }); this.tone(o, { f0: big ? 150 : 190, f1: 46, t: big ? 0.3 : 0.16, type: 'sine', g: 0.5 * g }); if (big) for (let k = 0; k < 5; k++) this.hiss(o, { t: 0.05, f: 380 + k * 60, g: 0.16 * g, at: at + 0.25 + k * 0.09 + Math.random() * 0.05 }); }
  jet() { if (!this.ctx) return; const at = this.ctx.currentTime; for (let k = 0; k < 5; k++) this.hiss(this.lanes.fx, { t: 0.9, f: 500 + k * 170, g: 0.05 + 0.035 * k, at: at + k * 0.32 }); }
  /** Metal on metal, for magazines, bolts and switches. */
  clack(i, f = 1800, at = 0) { if (!this.ctx) return; const o = this.voices[i].pan, t = this.ctx.currentTime + at; this.hiss(o, { t: 0.03, f, g: 0.3, at: t }); this.tone(o, { f0: f * 0.6, f1: f * 0.3, t: 0.03, type: 'triangle', g: 0.12, at: t }); }
  /** Party cues. i: the player's seat. Beats go to everyone. */
  party(i, evs) {
    if (!this.ctx) return; const o = this.voices[i].pan;
    for (const e of evs) {
      if (e.type !== 'step' && !(e.type === 'eliminated' && e.heard) && this.foley.event(i, e)) continue;
      if (e.type === 'dash') { this.tone(o, { f0: 240, f1: 520, t: 0.14, type: 'triangle', g: 0.2 }); this.hiss(o, { t: 0.16, f: 500, g: 0.12 }); }
      else if (e.type === 'jump') this.tone(o, { f0: 300, f1: 560, t: 0.13, type: 'sine', g: 0.22 });
      else if (e.type === 'shot') { if (!e.gun) this.tone(o, { f0: 620, f1: 180, t: 0.07, type: 'triangle', g: 0.13 }); }
      else if (e.type === 'crack') { this.tone(o, { f0: 1100 + 500 * e.q, f1: 420, t: 0.09, type: 'triangle', g: 0.6 }); this.tone(o, { f0: 240, f1: 120, t: 0.14, type: 'sine', g: 0.5 }); this.hiss(o, { t: 0.04, f: 2600, g: 0.35 }); }
      else if (e.type === 'swing') this.hiss(o, { t: e.heavy ? 0.3 : 0.15, f: e.heavy ? 380 : 700, g: 0.2 }); else if (e.type === 'thwack') { this.tone(o, { f0: 150, f1: 48, t: 0.12 + 0.08 * e.force, type: 'sine', g: 0.35 + 0.4 * e.force }); this.hiss(o, { t: 0.06, f: 900, g: 0.3 * e.force + 0.1 }); }
      else if (e.type === 'clang' || e.type === 'parry') { const p = e.type === 'parry'; for (const k of [1, 2.76, 5.4]) this.tone(o, { f0: (p ? 780 : 430) * k, t: (p ? 0.55 : 0.16) / k ** 0.5, type: 'triangle', g: 0.17 / k }); }
      else if (e.type === 'soon') this.tone(o, { f0: 440, t: 0.07, type: 'sine', g: 0.16 }); else if (e.type === 'light') this.tone(o, { f0: 880, t: 0.22, type: 'sine', g: 0.22 }); else if (e.type === 'ready') this.ready(i); else if (e.type === 'click') this.clack(i, 1500); else if (e.type === 'reload') { this.clack(i, 1300, e.t * 0.14); this.clack(i, 1700, e.t * 0.62); } else if (e.type === 'loaded') { this.clack(i, 2100); this.clack(i, 1500, 0.07); }
      else if (e.type === 'hurt') this.tone(o, { f0: 170, f1: 80, t: 0.12, type: 'sawtooth', g: 0.16, lp: [900, 300] });
      else if (e.type === 'dribble' || e.type === 'thud') { this.tone(o, { f0: 130, f1: 62, t: 0.1, type: 'sine', g: 0.42 }); this.hiss(o, { t: 0.025, f: 700, g: 0.1 }); }
      else if (e.type === 'body') { this.tone(o, { f0: 96, f1: 44, t: 0.13, type: 'sine', g: 0.5 }); this.hiss(o, { t: 0.05, f: 420, g: 0.16 }); } else if (e.type === 'toss') this.hiss(o, { t: 0.12, f: 900, g: 0.1 }); else if (e.type === 'swish') { this.hiss(o, { t: 0.26, f: 2300, g: 0.34 }); this.tone(o, { f0: 700, f1: 1050, t: 0.2, type: 'sine', g: 0.12 }); }
      else if (e.type === 'clank' || e.type === 'board') { const r = e.type === 'clank'; for (const k of r ? [1, 2.4, 4.1] : [1, 1.7]) this.tone(o, { f0: (r ? 390 : 160) * k, t: (r ? 0.32 : 0.12) / k ** 0.5, type: 'triangle', g: 0.2 / k }); }
      else if (e.type === 'slam') { this.tone(o, { f0: 120, f1: 38, t: 0.34, type: 'sine', g: 0.8 }); this.hiss(o, { t: 0.3, f: 1500, g: 0.3 }); for (const k of [1, 2.4]) this.tone(o, { f0: 300 * k, t: 0.5, type: 'triangle', g: 0.2 / k }); } else if (e.type === 'swat') { this.tone(o, { f0: 260, f1: 90, t: 0.12, type: 'sine', g: 0.6 }); this.hiss(o, { t: 0.08, f: 1200, g: 0.35 }); }
      else if (e.type === 'green') { this.tone(o, { f0: 1320, t: 0.12, type: 'sine', g: 0.1 }); this.tone(o, { f0: 1980, t: 0.22, type: 'sine', g: 0.07, at: this.ctx.currentTime + 0.05 }); }   // a shot let go at the perfect moment
      else if (e.type === 'whistle') { for (const k of [1, 1.09]) for (const at of [0, 0.13]) this.tone(o, { f0: 2150 * k, f1: 2080 * k, t: at ? 0.34 : 0.1, type: 'triangle', g: 0.07, at: this.ctx.currentTime + at }); this.hiss(o, { t: 0.3, f: 2600, g: 0.05 }); }
      else if (e.type === 'chirp') { for (const k of [1, 1.09]) this.tone(o, { f0: 2150 * k, f1: 2100 * k, t: 0.13, type: 'triangle', g: 0.05 }); } else if (e.type === 'murmur') { this.hiss(o, { t: 2.2, f: 420, g: 0.035 + 0.1 * e.q }); if (e.q > 0.5) this.hiss(o, { t: 1.8, f: 950, g: 0.05 * e.q }); } else if (e.type === 'ooh') { for (const [i, k] of [1, 1.19, 1.5, 2.02].entries()) this.tone(o, { f0: 210 * k, f1: 330 * k, t: 1.05, type: 'sine', g: 0.05, at: this.ctx.currentTime + i * 0.03 }); this.hiss(o, { t: 1.6, f: 760, g: 0.22 }); }
      else if (e.type === 'quarter') { this.tone(o, { f0: 988, t: 0.17, type: 'sine', g: 0.2 }); this.tone(o, { f0: 1976, t: 0.1, type: 'sine', g: 0.05 }); }   // a clean, high beep
      else if (e.type === 'shotclock') for (const at of [0, 0.1]) this.tone(o, { f0: 415, f1: 392, t: 0.07, type: 'square', g: 0.09, lp: [1500, 900], at: this.ctx.currentTime + at });   // two short, low knocks
      else if (e.type === 'buzzer') for (const k of [1, 1.26, 2.01]) this.tone(o, { f0: 146 * k, f1: 144 * k, t: 1, type: 'sawtooth', g: 0.1, lp: [1300, 900] }); else if (e.type === 'roar') this.hiss(o, { t: 1.3, f: 900, g: 0.16 });
      else if (e.type === 'squeak') this.tone(o, { f0: 1500, f1: 2100, t: 0.07, type: 'sine', g: 0.06 }); else if (e.type === 'golf') { this.tone(o, { f0: 900 + 500 * e.q, f1: 300, t: 0.07, type: 'triangle', g: 0.2 + 0.35 * e.q }); this.hiss(o, { t: 0.09 + 0.12 * e.q, f: 1800, g: 0.12 + 0.2 * e.q }); } else if (e.type === 'cup') for (const [i, f] of [660, 880, 1180].entries()) this.tone(o, { f0: f, t: 0.16, type: 'triangle', g: 0.2, at: this.ctx.currentTime + i * 0.07 });
      else if (e.type === 'pistol') { this.hiss(o, { t: 0.22, f: 1500, g: 0.7 }); this.tone(o, { f0: 520, f1: 70, t: 0.12, type: 'square', g: 0.3 }); } else if (e.type === 'bell') for (const at of [0, 0.22, 0.44, 0.66]) for (const k of [1, 2.76, 5.4]) this.tone(o, { f0: 720 * k, t: 0.5 / k ** 0.5, type: 'triangle', g: 0.16 / k, at: this.ctx.currentTime + at });
      else if (e.type === 'tick') this.tone(o, { f0: 880, f1: 990, t: 0.05, type: 'sine', g: 0.1 });
      else if (e.type === 'note') this.tone(o, { f0: [330, 392, 494, 587][e.lane], t: e.great ? 0.3 : 0.16, type: 'triangle', g: e.great ? 0.24 : 0.15 });
    }
  }
  /** The Flamingo-Go keeps its own time, so arrows and drums can never drift apart. n counts half beats. */
  beat(n) {
    if (!this.ctx) return; const at = this.ctx.currentTime, B = this.band, m = ((n % 32) + 32) % 32, root = [55, 55, 65.4, 49][Math.floor(m / 8)];
    if (n % 2 === 0) B.drum('k', at, 0.9); else B.drum('o', at, 0.9); if (n % 4 === 2) B.drum('p', at, 0.8); B.drum('h', at, 0.6); if (n >= 0) this.band.bass('synth', root * [1, 2, 1, 2, 1, 2, 1.5, 2][m % 8], at, 0.2); if (m % 8 === 4 && n >= 0) B.chord('clean', [root * 4, root * 4.76, root * 6], at, 0.3, n);
  }
  /** ok: allowed or not. name: which of the menu sounds; at Christmas they jingle. */
  /** One bubble pops: somebody has joined with a phone. */
  bubble() {
    if (!this.ctx) return; const c = this.ctx, at = c.currentTime, o = c.createOscillator(), a = c.createGain(); o.frequency.setValueAtTime(320, at); o.frequency.exponentialRampToValueAtTime(520, at + 0.045); o.frequency.exponentialRampToValueAtTime(1500, at + 0.085);   /* it swells, then snaps upward and is gone */
    a.gain.setValueAtTime(0.0001, at); a.gain.exponentialRampToValueAtTime(0.42, at + 0.012); a.gain.setValueAtTime(0.42, at + 0.06); a.gain.exponentialRampToValueAtTime(0.0001, at + 0.11); o.connect(a).connect(this.lanes.menu); o.start(at); o.stop(at + 0.12);
  }
  ui(ok = true, name = ok ? 'uiOk' : 'uiNo') { if (this.ctx && !this.foley.play(this.foley.dress(name), { out: 'menu' }) && !this.foley.play(name, { out: 'menu' }) && name !== 'uiMove' && name !== 'uiOpen') this.tone(this.lanes.menu, { f0: ok ? 620 : 220, f1: ok ? 930 : 160, t: 0.09, type: 'triangle', g: 0.16 }); }
  /** Podium: applause, whoops and a little fanfare. */
  cheer(won) {
    if (!this.ctx) return; if (this.foley.play(won ? 'bigCheer' : 'applause')) { if (won) { this.foley.play('confetti', { after: 0.15 }); this.foley.play('firework', { after: 1.1 }); if (this.foley.season()) this.foley.play('xWin', { after: 0.4 }); } return; } const c = this.ctx, now = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 0.5; g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(won ? 0.34 : 0.18, now + 0.6); g.gain.setTargetAtTime(0.0001, now + 4, 1.3);
    s.connect(b).connect(g).connect(this.lanes.fx); s.start(now); s.stop(now + 11);
    for (let i = 0; i < (won ? 16 : 7); i++) { const at = now + 0.3 + Math.random() * 4.5, f = 480 + Math.random() * 500; this.tone(this.lanes.fx, { f0: f, f1: f * 1.6, t: 0.3, type: 'sawtooth', g: 0.035, at, lp: [2400, 900] }); }
    (won ? [0, 4, 7, 12, 7, 12, 16] : [0, 3, 7]).forEach((n, i) => this.tone(this.lanes.fx, { f0: 392 * 2 ** (n / 12), t: 0.3, g: 0.09, at: now + i * 0.13 }));
  }
  /** menu: on a menu, where the long soundtrack plays. */
  update(racers, { active, finalLap, listeners, menu = false, bed = null }) {
    if (!this.ctx) return; this.makeRoom(); this.foley.bed(this.enabled ? bed : null); if (menu && this.foley.season() && this.ctx.currentTime > (this.cosy ??= this.ctx.currentTime + 8)) { this.cosy = this.ctx.currentTime + 14 + Math.random() * 22; this.foley.play(['xSnow', 'xLights', 'xCracker', 'xSnow', 'xBack'][Math.floor(Math.random() * 5)], { out: 'menu', g: 0.55 }); } const c = this.ctx, now = c.currentTime;
    this.voices.forEach((v, i) => {
      for (const q of v.vols) q.gain.setTargetAtTime(listeners > 2 ? 0.7 : 1, now, 0.2);                 // four flocks of feet should not be twice as loud as two
      const f = racers[i], on = active && f, r = on ? clamp(f.speed / 60, 0, 1) : 0, dr = on && f.drift.mode === 'drift';
      v.wind.gain.setTargetAtTime(r * r * 0.32, now, 0.25); for (const b of [v.bp, v.top]) b.frequency.setTargetAtTime(160 + r * 260, now, 0.25);
      v.sq.gain.setTargetAtTime(dr ? 0.13 : 0, now, 0.04); if (dr) v.osc.frequency.setTargetAtTime(560 + f.drift.tier * 110 + Math.abs(f.slip) * 260, now, 0.05);
    });
    // Look-ahead scheduler, one sixteenth note at a time. Tempo climbs on the final lap; the song waits while paused.
    const music = !this.still && this.choice !== 'off'; this.box.frame(!this.enabled ? null : this.tasting ? (this.tasting === 'tune' ? 'race' : null) : !music ? null : menu ? 'menu' : active && this.box.key ? 'race' : null, finalLap);
    const S = SONGS[this.song]; this.tempo += ((finalLap ? S.last : S.bpm) - this.tempo) * 0.02;
    if (this.nextBeat < now - 0.2) this.nextBeat = now + 0.05;
    while (this.nextBeat < now + 0.12) {
      const beat = 15 / this.tempo; if (this.tasting ? this.tasting === 'song' : active && !menu && music && !this.box.key) this.band.play(this.song, this.step++, this.nextBeat, beat);
      this.nextBeat += beat;
    }
  }
}
