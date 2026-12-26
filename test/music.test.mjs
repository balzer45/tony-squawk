import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BIOMES, STYLES } from '../src/core/data.js';
import { GameAudio, LEVELS, LOUDEST, cleanLevels } from '../src/audio/Audio.js';
import { GAMES } from '../src/party/games.js';
import { ALBUM, CAROLS, HOMES, Jukebox, KIN, MENU_TUNES, OWN, TUNES, ownTune } from '../src/audio/tunes.js';
import { SHUFFLE, SONGS, SONG_KEYS, KINDS, parseLine, notesAt, songLength } from '../src/audio/songs.js';
import { setSeason } from '../src/core/season.js';
setSeason(false);   // an ordinary day, whatever the date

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
test('the volume sliders reach their own sounds, are remembered safely, and Sound off still wins', () => {
  const a = new GameAudio(), c = card(); c.createGain = () => { const g = node(); g.gain = { value: 1, setTargetAtTime(v) { this.value = v; }, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }; return g; }; a.start(c);
  assert.deepEqual(Object.keys(a.lanes).sort(), Object.keys(LEVELS).filter((k) => k !== 'main').sort());
  a.setLevels({ main: 0.5, music: 0, feet: 1.2 }); assert.equal(a.lanes.music.gain.value, 0); assert.equal(a.lanes.feet.gain.value, 1.2); assert.equal(a.lanes.fx.gain.value, 1); assert.equal(a.master.gain.value, 0.275);
  a.setEnabled(false); assert.equal(a.master.gain.value, 0); a.setLevels({ main: 1 }); assert.equal(a.master.gain.value, 0); a.setEnabled(true); assert.equal(a.master.gain.value, 0.55);
  assert.deepEqual(cleanLevels({ music: 99, fx: -1, feet: 'loud', calls: null }), { ...cleanLevels(), music: LOUDEST, fx: 0 }); for (const k in LEVELS) a.sample(k);
});
/** A jukebox with pretend players, so a test can see what plays. */
const box = (have) => { const log = [], c = { currentTime: 0, state: 'running', createGain: () => ({ gain: { value: 0, setTargetAtTime() {} }, connect() {}, disconnect() {} }), createMediaElementSource: () => ({ connect() {} }) }, J = new Jukebox({ open: async (f) => f, make: (f) => { const on = {}; log.push(f); return { f, paused: true, playbackRate: 1, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; }, addEventListener: (k, fn) => { on[k] = fn; }, end: () => on.ended() }; } }); J.have = have; J.plug(c, { menu: {}, race: {} }); return { J, c, log, run: async (on, secs = 1, hurry) => { for (let t = 0; t < secs; t += 0.1) { c.currentTime += 0.1; J.frame(on, hurry); await null; await null; await null; } } }; };
const files = JSON.parse(fs.readFileSync(new URL('../data/music/list.json', import.meta.url), 'utf8'));
test('there is a recording for every piece, a race tune for every world, and the files are sound', () => {
  for (const k in BIOMES) assert.ok(BIOMES[k].song || TUNES[k] || TUNES[BIOMES[k].style], `a tune for ${k}`); const maps = Object.keys(TUNES).filter((k) => !TUNES[k].menu && !STYLES[k]); const own = Object.values(OWN).flat(); assert.ok(maps.length && maps.every((k) => BIOMES[k] || k === 'arcade' || own.includes(k)), 'the rest belong to maps or to the car games'); for (const k in TUNES) assert.ok(files.includes(k), k); assert.ok(!files.some((f) => /^theme-/.test(f)), 'the theme has one version');
  let secs = 0; for (const f of files) { const b = fs.readFileSync(new URL(`../data/music/${f}.mp3`, import.meta.url)); assert.ok(b.toString('latin1', 0, 3) === 'ID3' || b[0] === 0xff, f); assert.ok(b.length > 1e6 && b.length < 5e6, `${f} ${b.length}`); if (MENU_TUNES.includes(f)) secs += b.length / 12000; } assert.ok(secs > 30 * 60, `the menus play for ${Math.round(secs / 60)} minutes`);
});
test('the menus open with the theme and then play every piece once before any comes back', async () => {
  const { J, log, run } = box(files); await run('menu'); for (let i = 0; i < 3 * MENU_TUNES.length - 1; i++) { J.menu.el.end(); await run('menu', 0.3); } assert.equal(log[0], 'theme');
  for (const at of [1, 1 + MENU_TUNES.length]) assert.deepEqual(log.slice(at, at + MENU_TUNES.length).sort(), [...MENU_TUNES].sort()); log.forEach((f, i) => assert.notEqual(f, log[i + 1]));
});
test('at Christmas the menus play nothing but carols, each once before any comes back, and on any other day none', () => {
  const carols = Object.keys(CAROLS), run = (season, n) => { const J = new Jukebox({ open: async () => '', season: () => season }); J.have = files; return Array.from({ length: n }, () => J.nextMenu()); }; for (const k of carols) assert.ok(files.includes(k) && !TUNES[k], k);
  const on = run(true, 80), n = carols.length; assert.ok(n >= 10); assert.ok(on.every((k) => carols.includes(k))); for (let i = 0; i < 80 - n; i += n) assert.deepEqual(new Set(on.slice(i, i + n)), new Set(carols)); on.forEach((k, i) => assert.notEqual(k, on[i + 1])); assert.equal(run(false, 1)[0], 'theme'); assert.ok(run(false, 80).every((k) => MENU_TUNES.includes(k)));
});
test('no menu piece ever plays twice in a row, the opening theme included', () => {
  for (let n = 0; n < 200; n++) { const J = new Jukebox({ open: async () => '' }); J.have = [...MENU_TUNES]; let was = null; for (let i = 0; i < 3 * MENU_TUNES.length; i++) { const f = J.nextMenu(); assert.notEqual(f, was); was = f; } }
});
test('a race plays the tune of its art style, waits while paused, goes round again, and hurries on the last lap', async () => {
  const { J, log, run } = box(['theme', 'reef', 'reef-2']); await run('menu'); const song = J.menu.el; assert.ok(!song.paused); J.cue('reef'); await run('race'); assert.ok(song.paused, 'the menu music makes room'); const a = J.race.el; assert.ok(!a.paused); await run(null); assert.ok(a.paused); await run('race', 1, true); assert.ok(!a.paused); assert.equal(a.playbackRate, 1.07);
  a.end(); await run('race'); a.end; J.race.el.end(); await run('race'); const l = log.slice(1); assert.equal(l.length, 3); assert.notEqual(l[0], l[1]); assert.equal(l[0], l[2], 'the two versions take turns'); await run('menu'); assert.equal(J.menu.el, song, 'the menus pick up where they left off');
});
test('every world finds its music: by style, except that fire is opera and the war swings; without a recording the band plays', () => {
  const a = new GameAudio(); a.box.have = files; for (const k in STYLES) if (TUNES[k]) assert.equal(a.nextSong(null, k), TUNES[k].name); assert.equal(a.nextSong('opera', 'reef'), TUNES.inferno.name); assert.equal(a.nextSong('swing', 'reef'), TUNES.comic.name); assert.deepEqual(Object.keys(HOMES).sort(), [...new Set(Object.values(BIOMES).map((b) => b.song).filter(Boolean))].sort());
  a.box.roads = {}; assert.equal(a.nextSong(null, 'oils', 'temple'), TUNES.temple.name); assert.equal(a.nextSong(null, 'reef', 'temple'), TUNES.reef.name, 'only in its home style'); for (const k in TUNES) if (BIOMES[k] && !STYLES[k]) { a.box.roads = {}; assert.equal(a.nextSong(BIOMES[k].song ?? null, BIOMES[k].style, k), BIOMES[k].song ? TUNES[HOMES[BIOMES[k].song]].name : TUNES[k].name, k); } assert.equal(a.nextSong('opera', 'inferno', 'fire'), TUNES.inferno.name);
  a.setMusic('band'); const got = a.nextSong(null, 'reef'); assert.ok(SHUFFLE.some((k) => SONGS[k].name === got), got); assert.equal(a.box.key, null); a.setMusic('off'); assert.equal(a.nextSong('opera', 'reef'), null); assert.equal(a.box.key, null); a.setMusic('shuffle'); a.box.have = []; assert.equal(a.nextSong('opera', 'reef'), SONGS.opera.name);
});

test('the soundtrack has every piece once, opens with the theme, and plays on in its order from any song until it is stopped', async () => {
  assert.deepEqual([...ALBUM].sort(), Object.keys(TUNES).sort()); assert.equal(ALBUM[0], 'theme'); const { J, log, run } = box(ALBUM); await run('menu'); const seen = []; J.onAlbum = () => seen.push(J.album); J.playAlbum(ALBUM.at(-2)); await run('menu', 0.3); for (let i = 0; i < 3; i++) { J.menu.el.end(); await run('menu', 0.3); }
  assert.deepEqual(log.slice(1), [ALBUM.at(-2), ALBUM.at(-1), ALBUM[0], ALBUM[1]]); assert.deepEqual(seen, [ALBUM.at(-1), ALBUM[0], ALBUM[1]]); await run('race'); await run('menu'); assert.equal(log.length, 5, 'a race in between does not lose the place'); J.playAlbum(null); assert.equal(J.album, null); J.menu.el.end(); await run('menu', 0.3); assert.ok(MENU_TUNES.includes(log.at(-1))); assert.notEqual(log.at(-1), log.at(-2));
  J.have = ['theme', 'boa']; J.playAlbum('reef'); assert.equal(J.album, null, 'nothing to play'); J.playAlbum('theme'); await run('menu', 0.3); J.menu.el.end(); await run('menu', 0.3); assert.equal(J.album, 'boa', 'skips what is missing');
});
test('a race world plays its own song first and a relative the next time', () => {
  const a = new GameAudio(); a.box.have = files; const got = [0, 1, 2, 3].map(() => a.nextSong(null, 'swamp')); assert.deepEqual(got, ['swamp', ...KIN.swamp, 'swamp'].map((k) => TUNES[k].name)); assert.equal(a.nextSong('opera', 'swamp'), TUNES.inferno.name); assert.equal(a.nextSong('opera', 'swamp'), TUNES.inferno.name);
  for (const k in TUNES) if ((STYLES[k] || BIOMES[k]) && k !== 'inferno') { assert.equal(KIN[k]?.length, 2, k); assert.ok(KIN[k].every((q) => TUNES[q] && q !== k && q !== 'inferno'), k); }
});
test('every minigame has a handful of recorded songs, and they take turns', () => {
  const have = new Set(files); for (const id of Object.keys(GAMES)) { if (['ops', 'royale', 'danceOff', 'nests'].includes(id)) { assert.ok(!OWN[id], id); continue; } assert.ok(OWN[id]?.length >= 6, id); for (const k of OWN[id]) assert.ok(have.has(k), k); assert.ok(!OWN[id].includes('inferno')); const n = OWN[id].length, a = Array.from({ length: n * 3 }, () => ownTune(id)); assert.deepEqual(new Set(a.slice(0, n)), new Set(OWN[id])); for (let i = 1; i < a.length; i++) assert.notEqual(a[i], a[i - 1], id); }
  const mixed = Object.keys(OWN).map((id) => ownTune(id)); for (let i = 1; i < mixed.length; i++) assert.notEqual(mixed[i], mixed[i - 1]); assert.equal(ownTune('ops'), null); assert.equal(ownTune('hotTiles', () => false), null);
});
test('a long match goes on with another song when one has ended', async () => {
  const { J, log, run } = box(files); let n = 0; J.cue('boa', () => ['mirror', 'casino'][n++ % 2]); await run('race', 0.3); J.race.el.end(); await run('race', 0.3); J.race.el.end(); await run('race', 0.3); assert.deepEqual(log, ['boa', 'mirror', 'casino']); J.cue('reef'); await run('race', 0.3); J.race.el.end(); await run('race', 0.3); assert.deepEqual(log.slice(3), ['reef', 'reef'], 'on a race track the same song goes round');
});
