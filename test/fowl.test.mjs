// Murder Most Fowl: whole nights, and what must never happen in them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { night } from './gab-night.js';
import { cue } from '../src/party/gabTalk.js';
import { FOWL, HOST, butlerLines, fowlLines, moodOf } from '../src/party/fowlTalk.js';
import { DOOR, ROUNDS, SORTS, stride, three } from '../src/party/fowlRun.js';
import { MOODS } from '../src/audio/ghost.js';
import { makeRng } from '../src/core/rng.js';
import { CASE, FACTS, PERILS, PERIL_IDS } from '../src/party/fowlBank.js';
import { FLAMES, HOURS, clockAt } from '../src/party/fowl.js';
import { Cues } from '../src/party/cues.js';
import { CUTS } from '../src/party/cut.js';
import { FX } from '../src/audio/sounds.js';
import { TUNES } from '../src/audio/tunes.js';
import { clip } from '../src/story/spoken.js';

test('whole nights in every length and size: questions never repeat, clues never clear the wrong ones, ghosts play on and come back', () => {
  let died = 0, back = 0; const rooms = new Set();
  for (const [n, cpus, len, seed] of [[4, 0, 'normal', 'a'], [8, 0, 'long', 'b'], [1, 3, 'short', 'c'], [1, 0, 'short', 'd'], [2, 4, 'long', 'e'], [5, 1, 'normal', 'f']]) {
    const N = night('fowl', n, { cpus, len, seed, film: true }), { s } = N, asked = []; let was = -1, dawn = 0, picked = false;
    assert.ok(N.play(() => {
      if (s.no !== was) { was = s.no; if (s.scene.k === 'quest' && s.stage === 'vote') { asked.push(s.scene.q); assert.equal(new Set(s.scene.four).size, 4); assert.equal(s.scene.ok, -1, 'the answer stays secret'); } if (s.scene.k === 'peril') rooms.add(s.scene.id); if (s.dawn) dawn++; if (s.scene.k === 'case' && s.stage === 'work') { picked = true; for (const b of s.birds) assert.equal(b.tasks.length, 3); } }
      for (const b of s.birds) { assert.ok(b.flames >= 0 && b.flames <= FLAMES); assert.equal(b.ghost, b.flames === 0); b.notes.forEach((L, i) => { assert.ok(!L.includes(s.deed[i]), 'a clue pointed at the truth'); assert.equal(new Set(L).size, L.length); }); }
      return s.phase === 'done';
    }), `${n}+${cpus} ${len}`);
    assert.equal(asked.length, HOURS[len]); assert.equal(new Set(asked).size, asked.length); assert.ok(dawn > 0 && picked); assert.deepEqual(s.clock, [6, 0]); died += s.birds.reduce((a, b) => a + b.deaths, 0); back += s.birds.reduce((a, b) => a + b.returns, 0); assert.ok(s.birds.every((b) => Number.isInteger(b.score))); assert.ok(s.time > 60 && s.time < 2400, `${s.time}`);
  }
  assert.ok(died > 0 && back > 0, `${died} ghosts, ${back} came back`); assert.ok(rooms.size >= 8, [...rooms].join());
});
test('a phone knows its own clues and nobody else\'s, and never the murderer', () => {
  const N = night('fowl', 3, { len: 'normal', seed: 'secret' }), { s } = N; let books = 0; assert.ok(N.play(() => { if (!s.scene.open && s.phase === 'play') for (const who of [1, 2, 3]) { const v = N.box[who], b = s.birds[who - 1]; if (!v) continue; const text = JSON.stringify(v); assert.ok(!/deed|"notes":\[\[\]/.test(text)); if (v.notes && s.stage !== 'cut') { books++; assert.equal(v.notes.length, 3); v.notes.forEach(([, L], i) => { assert.ok(L[s.deed[i]][1] === 0); }); } assert.ok(v.pins === undefined || v.pins.length === FLAMES); assert.ok(b); } return s.phase === 'done'; })); assert.ok(books > 10);
});
test('phones nobody touches do not hold up the night, and nobody survives it by doing nothing', () => { const N = night('fowl', 3, { len: 'short', pace: 'quick' }), { s } = N; assert.ok(N.until(() => s.phase === 'done')); assert.ok(s.birds.every((b) => b.flames < FLAMES)); });
test('the clock goes from midnight to dawn and never back', () => { for (const n of Object.values(HOURS)) { let was = 0; for (let h = 1; h <= n; h++) { const [a, m] = clockAt(h, n), t = (a % 12) * 60 + m; assert.ok(t > was && t < 360, `${a}:${m}`); assert.equal(m % 15, 0); was = t; } } });
test('800 good questions, and rooms, clues and suspects are complete', () => {
  assert.ok(FACTS.length >= 700); assert.equal(new Set(FACTS.map((f) => f.q)).size, FACTS.length); for (const f of FACTS) { assert.ok(f.a && f.wrong.length >= 3 && f.cat, f.q); assert.ok(!f.wrong.includes(f.a), f.q); } for (const C of CASE) { assert.equal(C.length, 5); for (const [name, color, clears] of C) { assert.ok(name && /^#/.test(color)); assert.ok(clears.length > 20 && clears.length < 100, clears); } } assert.equal(PERIL_IDS.length, 10); for (const id of PERIL_IDS) assert.ok(PERILS[id][3] || FOWL[`p_${id}`], id);
});
test('Velvet has a line for every moment, plenty of them, and the butler has recorded what Velvet has not yet', () => {
  const have = new Set(JSON.parse(fs.readFileSync('data/voice/list.json', 'utf8'))), L = fowlLines(), all = new Set(L.map((l) => l.join('|'))); assert.equal(all.size, L.length); for (const [v, t] of L) { assert.equal(v, HOST); assert.ok(MOODS[moodOf([v, t])], t); } assert.ok(Object.values(FOWL).flat().length >= 180); assert.ok(FOWL.f_ask.length >= 30);
  const N = night('fowl', 5, { film: true, len: 'long', seed: 'talk' }), { s } = N; let was = -1, n = 0; assert.ok(N.play(() => { if (s.no !== was) { was = s.no; for (const l of cue(s, (k) => { assert.ok(FOWL[k], k); return FOWL[k][0]; })) { n++; assert.ok(all.has(l.join('|')), l.join('|')); } } return s.phase === 'done'; })); assert.ok(n > 40);
  const miss = butlerLines().filter(([v, t]) => !have.has(clip(v, t))); assert.equal(miss.length, 0, `${miss.length} questions are read by nobody`);
});
test('the corridor: three things, at least one belongs, and nothing is on both lists', () => {
  assert.ok(SORTS.length >= 60); assert.equal(new Set(SORTS.map((x) => x[0])).size, SORTS.length); for (const [name, yes, no] of SORTS) { assert.ok(name.length < 44 && yes.length >= 4 && no.length >= 4, name); assert.equal(new Set([...yes, ...no]).size, yes.length + no.length, name); }
  const rng = makeRng('sorts'); for (let i = 0; i < 200; i++) { const T = three(rng, SORTS[i % SORTS.length]); assert.equal(T.length, 3); assert.ok(T.some(([, is]) => is)); assert.equal(new Set(T.map(([x]) => x)).size, 3); }
});
test('the corridor: the living get out, ghosts steal one body in a round, and the dark takes whoever stands still', () => {
  const bird = (id, ghost = false) => ({ id, ghost, flames: ghost ? 0 : 2, deaths: 0, returns: 0 }), S = (birds, pos, dark = -2) => ({ birds, pos, dark });
  let s = S([bird(0), bird(1), bird(2, true)], [10, 3, 1]), r = stride(s, [3, 0, 3], 1); assert.deepEqual(r.out, [0]); assert.deepEqual(r.stolen, [2, 1]); assert.ok(s.birds[1].ghost && !s.birds[2].ghost && s.birds[2].flames === 1); assert.equal(s.pos[0], DOOR);
  s = S([bird(0), bird(1)], [2, 5], 1); r = stride(s, [0, 1], 2); assert.deepEqual(r.eaten, [0]); assert.ok(s.birds[0].ghost); assert.ok(!s.birds[1].ghost); s = S([bird(0, true), bird(1)], [11, 11]); r = stride(s, [3, 3], 1); assert.equal(s.pos[0], DOOR - 1, 'a ghost does not get through the door'); assert.deepEqual(r.out, [1]);
  let outs = 0; for (const seed of 'abcdefgh') { const N = night('fowl', 4, { len: 'short', seed }); let rounds = 0, was = -1; assert.ok(N.play(() => { if (N.s.no !== was) { was = N.s.no; if (N.s.scene.k === 'corridor' && N.s.stage === 'work') { rounds++; assert.ok(N.s.birds.some((b) => !b.ghost)); assert.ok(!N.s.scene.ok, 'nothing given away'); } } return N.s.phase === 'done'; })); assert.ok(rounds >= 1 && rounds <= ROUNDS); outs += N.s.birds.filter((b) => b.fled).length; } assert.ok(outs <= 8);
});
test('every room is heard, the clock strikes, and the run has music of its own', () => {
  const N = night('fowl', 4, { film: true, len: 'long', seed: 'ears' }), { s } = N, heard = [], songs = [], C = new Cues({ fx: (n) => { assert.ok(FX[n], n); heard.push(n); }, nextSong: (a, k) => { assert.ok(TUNES[k]); songs.push(k); } }), ses = { sim: s, humans: [] }; assert.ok(N.play(() => { C.tick(ses, true); return s.phase === 'done'; }));
  assert.equal(heard.filter((n) => n === 'fowlClock').length, HOURS.long + 1); for (const n of ['fowlDoor', 'fowlClue']) assert.ok(heard.includes(n), n); assert.deepEqual(songs, ['dawnrun']); for (const [k, [, , , sound]] of Object.entries(CUTS)) assert.ok(!sound || FX[sound], `${k}: ${sound}`);
});
