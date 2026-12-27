import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../src/game/bonds.js';
import { newSave } from '../src/game/Save.js';
import { fateOf, makeSaga, readFor, signature } from '../src/game/saga.js';
import { joinIn, settleUp } from '../src/party/oldFriends.js';
import { armsNow, lineup, newCup, nextGame } from '../src/party/cup.js';
import { PartySim } from '../src/party/PartySim.js';
import { GAMES, GAME_IDS, MINI_IDS } from '../src/party/games.js';
import { theFolk } from '../src/hangout/townsfolk.js';
import { TEMPERS } from '../src/game/bondTalk.js';

const KINDS = Object.keys(TEMPERS), KEY = 'P1', folk = theFolk(), pal = (s, i, tie = 80, kind) => { const q = B.meet(s, `c${i}`, { name: folk[i].name, ...(kind ? { kind } : {}) }); q.tie[KEY] = tie; return q; }, enemy = (s, i, kind) => { const q = pal(s, i, 0, kind); while (!q.foe) B.feel(s, q, KEY, -60); q.due = null; return q; };
const texts = (S) => [S.before, ...Object.values(S.after ?? {})].flatMap((x) => x.beats.map((b) => b.text)), full = (q, seed = 'x', o = {}) => makeSaga(q, KEY, { me: 'Jeans', game: 'Dance Off', seed, ...o });

test('every bird has a film of its own, and it is the same every time it is made', () => {
  const s = {}, all = Array.from({ length: 300 }, (_, i) => pal(s, i % 60 === 59 ? i : i, 80)), keys = new Set(all.map((q) => { const S = full(q); assert.deepEqual(S, full(q)); return JSON.stringify([S.sig, S.before.beats]); })); assert.equal(keys.size, 300); assert.ok(new Set(all.map((q) => JSON.stringify(signature(q)))).size > 270);
  const q = all.at(-1), one = full(q), two = full(q, 'y'); assert.deepEqual(one.sig, two.sig); assert.notDeepEqual(one.before, two.before);   // its own style stays, the scene is a new one
});
test('what is said is true, fits on the screen, and there is time to hear it', () => {
  const s = {}; for (const kind of KINDS) for (const foe of [true, false]) for (let i = 0; i < 25; i++) { const q = foe ? enemy({}, i, kind) : pal(s, 100 + i, 70, kind); for (const S of [full(q, i), full(q, i, { big: false })]) { for (const t of texts(S)) { assert.ok(t.length > 1 && t.length < 190, t); assert.ok(!/undefined|null|NaN|\[object|\.\.(?!\.)|\?\.|!\./.test(t), t); assert.ok(readFor(t) >= 2.4); } assert.ok(S.before.secs < 27, `${S.before.secs}`); } }
  const q = pal({}, 7), S = () => Array.from({ length: 12 }, (_, i) => texts(full(q, i)).join(' ')).join(' '); assert.ok(!/ran me over|same side|Last time/.test(S())); B.remember(q, KEY, 'i have a dog called Biscuit', 'ok', true); assert.match(S(), /Biscuit/);
});
test('the place in the game stays as strong as it was, only who sits in it changes; nobody comes when only people play', () => {
  const s = newSave(); enemy(s, 5); const r = { players: 1, level: 1, own: false }; let met = 0; const mine = (f) => f.map((e) => (e.human >= 0 ? { ...e, key: KEY } : e));
  for (let i = 0; i < 40; i++) { const cup = newCup(s, r, ['danceOff'], `S${i}`), a = mine(lineup(s, cup)), f = a.map((e) => ({ ...e })), S = joinIn(s, cup, f); if (!S) { assert.deepEqual(f, a); continue; } met++; assert.equal(f.length, a.length); assert.deepEqual(f.map((e) => [e.skill, e.mods, e.key]), a.map((e) => [e.skill, e.mods, e.key])); assert.equal(f[S.who].bond, 'c5'); assert.ok(f[S.who].human < 0); assert.equal(new Set(f.map((e) => e.name)).size, f.length); } assert.ok(met > 20 && met < 40, `${met}`);
  for (let i = 0; i < 10; i++) { const cup = newCup(s, { ...r, players: 2, level: 3 }, ['danceOff'], `S${i}`), f = mine(lineup(s, cup)); assert.equal(joinIn(s, cup, f), null); }
  B.setBonds('off'); const cup = newCup(s, r, ['danceOff'], 'S1'); assert.equal(joinIn(s, cup, mine(lineup(s, cup))), null); B.setBonds('on');
});
test('it counts once for a party, and changes only this bird', () => {
  for (let n = 0; n < 30; n++) {
    const s = newSave(), q = enemy(s, 5), o = pal(s, 9, 30), before = JSON.stringify([o.tie, o.mem, o.won, o.lost]), games = ['danceOff', 'danceOff', 'danceOff'], cup = newCup(s, { players: 1, level: 1, own: false }, games, `T${n}`), f = lineup(s, cup).map((e) => (e.human >= 0 ? { ...e, key: KEY } : e)), S = joinIn(s, cup, f); if (!S) continue;
    assert.ok(S.before && !S.quiet && !S.after); const f2 = lineup(s, { ...cup, at: 1 }).map((e) => (e.human >= 0 ? { ...e, key: KEY } : e)); cup.at = 1; const M = joinIn(s, cup, f2); assert.ok(M.quiet); assert.equal(f2[M.who].bond, q.id); cup.at = 2; const f3 = lineup(s, cup).map((e) => (e.human >= 0 ? { ...e, key: KEY } : e)), L = joinIn(s, cup, f3); assert.ok(L.after);
    cup.at = 3; cup.points = { [KEY]: 20, [f3[L.who].key]: 9 }; const text = settleUp(s, cup, { saga: L, birds: [] }, f3); assert.match(text, /beaten/); assert.equal(q.lost + q.won, 1); assert.equal(q.played[KEY].how, 1); assert.equal(JSON.stringify([o.tie, o.mem, o.won, o.lost]), before); assert.deepEqual(B.cleanBonds(JSON.parse(JSON.stringify(s.bonds))).birds.c5.played, q.played); return;
  } assert.fail('nobody came');
});
test('how a game went, seen from both sides, and that it can go down well, badly or neither', () => {
  assert.equal(fateOf({ game: {} }, { rank: 1 }, { rank: 2 }), 'lost'); assert.equal(fateOf({ game: {} }, { rank: 3 }, { rank: 2 }), 'won'); assert.equal(fateOf({ game: {} }, { rank: 2 }, { rank: 2 }), null); assert.equal(fateOf({ game: { teams: true } }, { rank: 1, team: 0 }, { rank: 1, team: 0 }), 'mates');
  const seen = new Set(); for (const kind of KINDS) for (const how of ['lost', 'won', 'mates', 'fell', null]) { const s = {}, q = pal(s, 3, 10, kind), R = B.played(s, q, KEY, how, 'Dance Off'); seen.add(Math.sign(R.to - R.from)); } assert.deepEqual([...seen].sort(), [-1, 0, 1].filter((x) => seen.has(x)).sort()); assert.ok(seen.has(1) && seen.has(-1));
});
test('play stands still for the scene, one press ends it, and the game is the same as without it', () => {
  const s = newSave(), q = enemy(s, 5); const run = (id, saga) => { const f = Array.from({ length: 4 }, (_, i) => ({ key: i ? `F${i}` : KEY, name: `B${i}`, human: i ? -1 : 0, mods: {}, look: {} })), S = new PartySim(id, f, { seed: 'SAGA', skill: 0.6, extra: { films: true, ...(saga ? { saga: { ...full(q), who: 1, pal: 0 } } : {}) } }); let n = 0; const still = [{ mx: 0, my: 0, ax: 0, ay: 0, taps: [] }]; while (S.cine && n++ < 60 * 60) S.step(still); const k = n; for (let i = 0; i < 1200; i++) S.step(still); return [k, S.birds.map((b) => [b.x, b.z, b.score]), S]; };
  for (const id of ['danceOff', 'flamingoal']) { const [a, A] = run(id, false), [b, C, S] = run(id, true); assert.ok(b > a, `${a} ${b}`); assert.deepEqual(A, C); assert.ok(Math.abs(b / 60 - S.saga.before.secs - 2) < 0.2); }
});
test('a race brings up what was typed, every other time, and only to the one who said it', () => {
  const s = {}, q = pal(s, 5, 80); assert.equal(B.brought(q, KEY, 0), null); B.remember(q, KEY, 'my favorite food is "soup"!', 'ok', true); assert.match(B.brought(q, KEY, 0).text, /"my favorite food is soup," you told me/); assert.equal(B.brought(q, KEY, 1), null); assert.equal(B.brought(q, 'P2', 0), null);
  const L = Array.from({ length: 30 }, (_, i) => B.racerOf(q, 'F1', `race${i}`).cue.before); assert.ok(L.some((l) => l.say === null) && L.some((l) => l.say)); assert.ok(L.every((l) => l.text.length < 190));
});
