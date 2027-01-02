import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { voiceLines } from './voice-lines.js';
import { CAST as VOICES, choose, listed, wishes } from '../tools/voices.mjs';
import { CAST } from '../src/story/cast.js';
import { clip, clipOf, speaker, spoken } from '../src/story/spoken.js';
import { chatWith, folkOf } from '../src/hangout/people.js';
import { PLACES } from '../src/hangout/places.js';
import { newHang } from '../src/hangout/hang.js';
import { newSave } from '../src/game/Save.js';
import { newStory } from '../src/story/state.js';

test('every line has a speaker with a voice of their own, and reads well without the names', () => {
  const L = voiceLines(); assert.ok(L.length > 1200); assert.equal(new Set(Object.values(VOICES)).size, Object.keys(VOICES).length, 'no voice twice'); for (const l of L) { assert.ok(VOICES[l.voice], l.voice); assert.doesNotMatch(l.text, /[{}]|^[,!? ]|^\.(?!\.)|  /, l.text); assert.ok(l.text.length > 1 && l.text.length < 300, l.text); }
  for (const k of Object.keys(CAST)) assert.ok(VOICES[speaker(k)] || k === 'tony' || k === 'radio', k);
  assert.equal(spoken('It\'s our pond, {p1}. It\'s everybody\'s pond.'), 'It\'s our pond. It\'s everybody\'s pond.'); assert.equal(spoken('{p1}, walk.'), 'Walk.'); assert.equal(clipOf('tony', 'Hello.'), clipOf('radio', 'Hello.')); assert.notEqual(clip('a', 'x'), clip('b', 'x'));
});
test('what a bird in a hangout says is always one of the recorded lines', () => {
  const ids = new Set(voiceLines().map((l) => l.id)); let n = 0; PLACES.forEach((P, li) => { for (const crew of [1, 2]) { const s = newSave(); s.crew = crew; s.story = newStory(); s.hang = newHang(); s.league = li; for (const f of folkOf(s, li)) for (let k = 0; k < 5; k++) { const c = chatWith(s, li, f, k % crew); assert.equal(c.say.length, c.lines.length); c.say.forEach((id, i) => { n++; assert.ok(ids.has(id), `${P.id} ${f.name} (${f.voice}): ${c.lines[i]}`); }); } } }); assert.ok(n > 1500);
});
test('the list of recordings matches the files, and the search picks the right voice', () => {
  const list = JSON.parse(fs.readFileSync('data/voice/list.json', 'utf8')); for (const id of list) assert.ok(fs.existsSync(`data/voice/${id}.mp3`), id);
  const v = (name, o = {}) => ({ name, voice_id: name, language: 'en', ...o }); assert.equal(choose([v('Sports Hank', { gender: 'male' }), v('Sports Roz', { gender: 'female' })], 'Sports | #f').name, 'Sports Roz'); assert.equal(choose([v('Eddie - Loud'), v('Ed - Late Night')], 'Ed').name, 'Ed - Late Night'); assert.equal(choose([v('Kai', { rate: 3 })], 'Kai'), null); assert.equal(choose([v('Someone else')], 'Kai'), null); assert.equal(choose([v('Victoria - Warm', { cloned_by_count: 9 }), v('Victoria - Elegant & Dark')], 'Victoria | elegant dark').name, 'Victoria - Elegant & Dark'); assert.equal(wishes('Tibble Tink / Nups')[1].name, 'Nups');
});
test('a quiet voice is turned up and a loud one down, without going far over the top', async () => { const { loudness } = await import('../src/audio/Audio.js'), wave = (a) => Float32Array.from({ length: 2400 }, (_, i) => a * Math.sin(i / 5)); const q = loudness(wave(0.06)), l = loudness(wave(0.6)); assert.ok(q > 3 && l < 0.5); assert.ok(Math.abs(q * 0.06 - l * 0.6) < 0.02); assert.equal(loudness(new Float32Array(10)), 1); });
test('no two sounds in the audio class share a name, and a recorded line really plays', async () => {
  const src = fs.readFileSync(new URL('../src/audio/Audio.js', import.meta.url), 'utf8'), names = [...src.matchAll(/^  (?:async )?([a-zA-Z]\w*)\([^;\n]*?\) \{/gm)].map((m) => m[1]); assert.equal(new Set(names).size, names.length, names.filter((n, i) => names.indexOf(n) !== i).join());
  const { GameAudio } = await import('../src/audio/Audio.js'), a = new GameAudio(), node = () => ({ gain: {}, frequency: {}, connect(x) { return x; }, start() { this.on = true; }, stop() {} }), was = globalThis.fetch; let sec = 0;
  a.ctx = { createBufferSource: node, createGain: node, createBiquadFilter: node, decodeAudioData: async () => ({ duration: 2, getChannelData: () => new Float32Array(9) }) }; a.master = node(); a.lanes = { speech: node() }; a.known = new Set(['x']); a.dir = ''; a.clips = new Map(); a.has = (id) => a.known.has(id);
  try { globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(1) }); assert.equal(a.say('nobody'), false); assert.ok(a.say('x', { wire: true, then: (s) => { sec = s; } })); await new Promise((ok) => setTimeout(ok, 20)); assert.equal(sec, 2); assert.ok(a.talking()); a.hush(); assert.ok(!a.talking()); } finally { globalThis.fetch = was; }
});

test('the list of recordings keeps the older ones, takes in the new ones, and names nothing without a file', () => {
  const files = new Set(['old', 'a', 'new']); assert.deepEqual(listed(['old', 'a', 'gone'], ['new', 'a', 'unrecorded'], (id) => files.has(id)), ['a', 'new', 'old']);
});
