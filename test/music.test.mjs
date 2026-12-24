import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BIOMES } from '../src/core/data.js';
import { GameAudio } from '../src/audio/Audio.js';
import { SHUFFLE, SONGS, SONG_KEYS, KINDS, parseLine, notesAt, songLength } from '../src/audio/songs.js';

test('every song is written to full length and names real chords and layers', () => {
  assert.ok(SONG_KEYS.length >= 8); assert.equal(new Set(SONG_KEYS.map((k) => SONGS[k].name)).size, SONG_KEYS.length);
  for (const k of SONG_KEYS) {
    const S = SONGS[k];
    for (const [d, line] of Object.entries(S.drums)) assert.equal(line.length, 16, `${k} drum ${d}`); for (const [d, line] of Object.entries(S.drums2 ?? {})) assert.equal(line.length, 16, `${k} second drum ${d}`); if (S.form.some((f) => f.includes('D'))) assert.ok(S.drums2, k); if (S.form.some((f) => f.includes('B'))) for (const v of ['c', 'd']) assert.equal(parseLine(S.bass[v]).length, 16, `${k} bass ${v}`);
    assert.equal(S.chord.a.length, 16, `${k} chord`); for (const v of ['a', 'b']) assert.equal(parseLine(S.bass[v]).length, 16, `${k} bass ${v}`);
    for (const part of ['lead', 'solo']) { S[part].a.split('|').forEach((bar, i) => assert.equal(parseLine(bar).length, 16, `${k} ${part} bar ${i + 1}`)); assert.ok([64, 128].includes(parseLine(S[part].a).length), `${k} ${part}`); }
    assert.ok(S.chords.every(([, kind]) => KINDS[kind])); assert.ok(S.form.every((f) => /^[dDbBclsp]+$/.test(f))); assert.ok(S.last > S.bpm);
  }
});
test('notes stay in a playable range and no melody note runs into the next', () => {
  for (const k of SONG_KEYS) {
    for (let s = 0; s < songLength(k); s++) for (const n of notesAt(k, s)) for (const hz of [n.hz ?? []].flat()) { assert.ok(hz > 30 && hz < 2400, `${k} step ${s} ${n.part} ${hz}`); assert.ok(n.steps > 0); }
    for (const part of ['lead', 'solo']) { const L = parseLine(SONGS[k][part].a); L.forEach((n, i) => { if (n) for (let j = 1; j < n[1]; j++) assert.equal(L[(i + j) % L.length], null, `${k} ${part} step ${i}`); }); }
  }
});
test('World on Fire always plays its opera, and nothing else does', () => {
  assert.equal(BIOMES.fire.song, 'opera'); assert.equal(SONGS.opera.home, 'fire'); assert.ok(!SHUFFLE.includes('opera')); assert.equal(SHUFFLE.length, 16); assert.ok(!SHUFFLE.includes('thrash')); assert.ok(Object.values(BIOMES).every((b) => b.song !== 'thrash'));
  const a = new GameAudio();
  for (const pick of ['shuffle', 'disco', 'raga']) { a.setMusic(pick); assert.equal(a.nextSong('opera'), SONGS.opera.name); assert.equal(a.song, 'opera'); }
  a.setMusic('fuzz'); assert.equal(a.song, 'opera', 'changing the option mid-race waits for the next map'); a.nextSong(); assert.equal(a.song, 'fuzz');
  a.setMusic('off'); assert.equal(a.nextSong('opera'), null, 'music off means off');
  a.setMusic('shuffle'); for (let i = 0; i < 40; i++) { a.nextSong(); assert.notEqual(a.song, 'opera'); }
});
/** A pretend sound card: every part accepts whatever is plugged into it. */
const node = () => new Proxy(function () {}, { get: (t, k) => (k in t ? t[k] : k === Symbol.toPrimitive ? () => 0 : node()), set: (t, k, v) => { t[k] = v; return true; }, apply: () => node() });
const card = () => { const c = { currentTime: 0, sampleRate: 800, destination: node(), createBuffer: (n, len) => ({ getChannelData: () => new Float32Array(len) }) }; return new Proxy(c, { get: (t, k) => (k in t ? t[k] : node), set: (t, k, v) => { t[k] = v; return true; } }); };
test('the band really plays during a race, and only the dance-off silences it', () => {
  const a = new GameAudio(), c = card(); a.start(c); a.nextSong(); let n = 0; a.band.play = () => { n++; };
  const run = (active) => { n = 0; for (let i = 0; i < 60; i++) { c.currentTime += 1 / 60; a.update([], { active, listeners: 1 }); } return n; };
  assert.ok(run(true) >= 5, 'music in a race'); assert.equal(run(false), 0, 'the song waits while paused'); a.still = true; assert.equal(run(true), 0, 'the dance-off has its own beat'); a.still = false; assert.ok(run(true) >= 5); a.setMusic('off'); assert.equal(run(true), 0);
});
test('nothing in the game overwrites one of the sound engine\'s own functions', () => {
  const own = Object.getOwnPropertyNames(GameAudio.prototype).filter((k) => k !== 'has'), dir = new URL('../src/', import.meta.url);
  for (const f of fs.readdirSync(dir, { recursive: true }).filter((x) => x.endsWith('.js'))) for (const [, k] of fs.readFileSync(new URL(f, dir), 'utf8').matchAll(/\baudio\.(\w+) = /g)) assert.ok(!own.includes(k), `${f} overwrites audio.${k}`);
});
