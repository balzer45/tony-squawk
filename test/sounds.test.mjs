import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../src/audio/sounds.js';
import { Foley, measure, seamless, soundOf } from '../src/audio/foley.js';
import { GAMES } from '../src/party/games.js';
import { MOMENTS } from '../src/track/moments.js';
import { BIOMES } from '../src/core/data.js';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { filming, meeting, shotOf } from '../src/party/film.js';
import { LEAGUES } from '../src/game/Campaign.js';
import { SCENES } from '../src/story/script.js';
import { newSave } from '../src/game/Save.js';
import { presents, unwrap, due, markSeen } from '../src/story/story.js';
import { setSeason } from '../src/core/season.js';

test('every sound that is asked for exists, and every world, hangout, minigame and giant moment has its own', () => {
  const maps = [S.USUAL, S.BOARD, S.PLACE, S.PLACE.usual, S.WORLDS, S.GIANTS, S.ROAD, S.CARS, S.YULE, ...Object.values(S.KITS)]; for (const m of maps) for (const [k, v] of Object.entries(m)) if (typeof v === 'string') assert.ok(S.FX[v], `${k}: ${v}`);
  for (const id of Object.keys(GAMES)) assert.ok(S.KITS[id], id); for (const k of Object.keys(MOMENTS)) assert.ok(S.GIANTS[k], k); for (const k of Object.keys(BIOMES)) assert.ok(S.WORLDS[k], k); for (const p of PLACES) assert.ok(S.PLACE[p.id], p.id);
  for (const [k, [text, secs, takes, vol, loop]] of Object.entries(S.FX)) { assert.ok(text.length > 12 && text.length < 230, k); assert.ok(secs >= 0.5 && secs <= 30 && takes >= 1 && takes <= 4 && vol > 0 && vol <= 1, k); assert.equal(!!loop, k.startsWith('bed') || k === 'xFire', k); }
  assert.equal(new Set(S.files().map(([f]) => f)).size, S.files().length);
});
test('events find their sound: the game first, then the usual one, and silence where a game asks for it', () => {
  assert.equal(soundOf({ type: 'moment', kind: 'phoenix' }), 'mBird'); assert.equal(soundOf({ type: 'land', big: true }), 'landBig'); assert.equal(soundOf({ type: 'bump' }, S.KITS.bumperNest), 'boing'); assert.equal(soundOf({ type: 'dash' }, S.KITS.bumperNest), 'dash'); assert.equal(soundOf({ type: 'dash' }, S.KITS.ops), null); assert.equal(soundOf({ type: 'golf', q: 0.1 }, S.KITS.golf), 'golfPutt'); assert.equal(soundOf({ type: 'golf', q: 0.9 }, S.KITS.golf), 'golfDrive'); assert.equal(soundOf({ type: 'dug' }, { usual: S.PLACE.usual }), 'dig'); assert.equal(soundOf({ type: 'nonsense' }, S.KITS.ops), undefined);
});
test('recordings start without a gap at about the same loudness, and beds go round without a seam', () => {
  const rate = 8000, d = new Float32Array(rate); for (let i = 2000; i < 6000; i++) d[i] = 0.1 * Math.sin(i * 0.4); const m = measure(d, rate); assert.ok(Math.abs(m.from - 0.25) < 0.01); assert.ok(m.level > 3 && m.level < 6); assert.equal(measure(new Float32Array(100), rate).level, 0);
  const q = seamless(Float32Array.from({ length: 1000 }, (_, i) => i / 1000), 100); assert.equal(q.length, 900); assert.ok(Math.abs(q[0] - 0.9) < 0.01); assert.ok(Math.abs(q[899] - 0.899) < 0.001);
});
test('without recordings nothing is claimed, takes never repeat, and the menus jingle at Christmas only', () => {
  const F = new Foley({ season: () => true }); F.ctx = {}; assert.equal(F.play('dash'), false); assert.equal(F.event(0, { type: 'dash' }), false); assert.equal(F.dress('uiOk'), 'uiOk'); F.have = new Set(['xOk', 'dash', 'dash-2', 'dash-3']); assert.equal(F.dress('uiOk'), 'xOk'); assert.equal(F.dress('uiFlip'), 'uiFlip'); F.season = () => false; assert.equal(F.dress('uiOk'), 'uiOk'); let was = ''; for (let i = 0; i < 40; i++) { const f = F.file('dash'); assert.notEqual(f, was); was = f; }
});
test('the quiz shows open with a film that shows everybody, and any fresh press ends it', () => {
  for (const [id, extra] of [['quiz', { show: { len: 'normal' } }], ['kingdom', { trip: { len: 'normal' } }], ['who', { parlor: { how: 'bird', cases: 3, chat: 45, odd: true } }]]) {
    const make = () => new PartySim(id, Array.from({ length: 4 }, (_, i) => ({ name: `B${i}`, human: i ? -1 : 0, look: {} })), { seed: 'FILM', extra: { film: true, ...extra } }), rest = { mx: 0, my: 0 }; const s = make(), met = new Set(); s.step([rest]); for (let i = 0; i < 60 && !filming(s); i++) s.step([rest]); assert.ok(filming(s), id);
    for (let i = 0; i < 3000 && filming(s); i++) { const m = meeting(s), c = shotOf(s); if (m) met.add(m.i); assert.ok([...c.p, ...c.l, c.fov].every(Number.isFinite), id); s.step([rest]); } assert.equal(met.size, 4, id); assert.ok(!filming(s));
    const q = make(); for (let i = 0; i < 20; i++) q.step([{ ...rest, jump: true }]); assert.ok(filming(q), 'the button that started the game does not end it'); for (let i = 0; i < 80; i++) q.step([rest]); q.step([{ ...rest, jump: true }]); q.step([rest]); assert.ok(!filming(q), id);
  }
});
test('Christmas scenes: one for every hangout you have reached, once a year, only in the season, and never by themselves', () => {
  for (const L of LEAGUES) assert.ok(SCENES[`xmas.${L.id}`].yule && SCENES[`xmas.${L.id}`].lines.some((l) => l[2]?.fx === 'santa'), L.id); const s = newSave(), day = new Date(2026, 11, 25, 12); markSeen(s, 'prologue');
  try { setSeason(false); assert.deepEqual(presents(s, day), []); assert.equal(unwrap(s, day), null); setSeason(true); assert.deepEqual(due(s), [], 'nothing starts by itself'); assert.deepEqual(presents(s, day), ['xmas.pond'], 'only the pond is open'); assert.equal(unwrap(s, day), 'xmas.pond'); assert.equal(unwrap(s, day), null); assert.deepEqual(presents(s, new Date(2027, 0, 1)), [], 'New Year belongs to the same Christmas'); assert.equal(unwrap(s, new Date(2027, 11, 24)), 'xmas.pond'); } finally { setSeason(null); }
});
test('voices come out in front: everything else steps back, and loud effects cannot press them down', async () => {
  const { DIP, FORWARD, LEVELS, GameAudio } = await import('../src/audio/Audio.js'); assert.deepEqual(Object.keys(DIP).sort(), Object.keys(LEVELS).filter((k) => k !== 'main' && k !== 'speech').sort()); assert.ok(FORWARD > 1 && Object.values(DIP).every((v) => v > 0.2 && v < 0.8) && DIP.music < 0.4 && DIP.fx < 0.5);
  const A = new GameAudio(), at = {}; A.ctx = { currentTime: 0 }; A.dips = Object.fromEntries(Object.keys(DIP).map((k) => [k, { gain: { setTargetAtTime: (v) => { at[k] = v; } } }])); const me = { on: true, s: {} }; A.lips = new Map([['host', me]]);
  A.makeRoom(); assert.deepEqual(at, DIP); me.on = false; A.makeRoom(); assert.ok(Object.values(at).every((v) => v === 1));
});
