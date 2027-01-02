// Flamingo party: the boards make sense, an evening always ends, parties survive being put away or losing a computer, and every short minigame finishes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARDS, BOARD_IDS, STOPS, moved } from '../src/board/boards.js';
import { ITEMS, MOST, act, brain, far, gameOver, newBoardGame, ranking, reviveBoardGame, takeOver, wild } from '../src/board/rules.js';
import { PAY, birdOf, cast, cleanChoice, newTable, payTable, placesOf, reviveTable, seated, seatsAt } from '../src/board/table.js';
import { NORMAL, PRESETS, SHORT, chosen, poolOf, shortFor } from '../src/board/short.js';
import { GAMES, GAME_IDS, MINI_IDS } from '../src/party/games.js';
import { PartySim } from '../src/party/PartySim.js';
import { temper } from '../src/party/hoopsDrama.js';
import { finishGame, lineup, newCup, seatPlayers } from '../src/party/cup.js';
import { newSave } from '../src/game/Save.js';
import { makeRng } from '../src/core/rng.js';

const POOL = poolOf([...GAME_IDS, ...MINI_IDS]), people = (n, humans = 1) => Array.from({ length: n }, (_, i) => ({ key: `P${i}`, name: `B${i}`, human: i < humans, skill: 0.6 })), fresh = (o = {}) => newBoardGame({ seed: 'T', board: 'lagoon', rounds: 5, people: people(4), pool: POOL, ...o });
const order = (Q, r) => (Q.teams ? Q.side.map((s) => (s === (r.next() < 0.5 ? 1 : 0) ? 1 : 3)) : Q.birds.map((_, i) => i + 1).sort(() => r.next() - 0.5));
/** Play to the end; each(G, beats) sees every step. */
function evening(G, each = () => {}) { const r = makeRng(`e/${G.seed}`); each(G, act(G)); for (let k = 0; G.phase !== 'over'; k++) { assert.ok(k < 5000, 'an evening ends'); if (G.phase === 'game') each(G, gameOver(G, order(G.game, r)).beats); else { assert.ok(G.want, 'somebody is asked'); each(G, act(G, brain(G, G.want))); } } return G; }

test('every board is one closed walk: all spaces can be reached, and the goose can be reached from all of them', () => {
  for (const id of BOARD_IDS) { const B = BOARDS[id]; assert.ok(B.nodes.length >= 40, id); for (const n of B.nodes) { assert.ok(n.next.length >= 1 && n.prev.length >= 1, `${id} ${n.id}`); for (const j of n.next) assert.ok(B.nodes[j].prev.includes(n.id)); } for (const kind of STOPS) assert.ok(B.nodes.some((n) => n.type === kind), `${id} has a ${kind}`);
    const G = fresh({ board: id }), eggs = B.nodes.filter((n) => n.egg); assert.ok(eggs.length >= 4); for (const n of eggs) assert.ok(far(G, n.id).every(Number.isFinite), `${id}: goose at ${n.id}`);
    for (const a of B.nodes) for (const b of B.nodes) if (a.id < b.id && Math.abs(a.y - b.y) < 1.5) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2.9, `${id}: ${a.id} and ${b.id} overlap`); }
});
test('an evening always ends, on every board and with any number of birds, and nobody ever owes shrimp', () => {
  for (const board of BOARD_IDS) for (let s = 0; s < 12; s++) evening(fresh({ seed: `${board}${s}`, board, rounds: [5, 8, 10][s % 3], people: people(2 + (s % 5), 1 + (s % 2)) }), (G) => { for (const p of G.people) { assert.ok(p.shrimp >= 0 && p.eggs >= 0 && p.items.length <= 3 && p.items.every((k) => ITEMS[k]), JSON.stringify(p)); assert.ok(BOARDS[board].nodes[p.pos]); } });
});
test('the same seed and the same choices give the same evening', () => { const run = () => { const L = []; evening(fresh({ seed: 'same', board: 'moon' }), (_, b) => L.push(...b)); return JSON.stringify(L); }; assert.equal(run(), run()); });
test('nobody can choose what is not on offer', () => { const G = fresh(); act(G); assert.equal(act(G, 'nonsense'), null); assert.ok(G.want); const G2 = fresh(); assert.equal(gameOver(G2, [1, 2, 3, 4]), null); });
test('a party can be put away after any step, and rubbish is turned down', () => {
  let n = 0; evening(fresh({ seed: 'kept', board: 'hotel' }), (G) => { if (G.phase === 'over') return; const q = JSON.stringify(G), R = reviveBoardGame(q, () => true); assert.ok(R); assert.equal(JSON.stringify(R), q); n++; }); assert.ok(n > 10, `only ${n} steps`);
  const G = fresh(); act(G); for (const bad of [null, {}, 'x', { ...G, board: 'constructor' }, { ...G, people: [] }, { ...G, goose: 999 }, { ...G, people: G.people.map((p) => ({ ...p, items: ['toString'] })) }]) assert.equal(reviveBoardGame(bad, () => true), null); assert.equal(reviveBoardGame(JSON.stringify(G), () => false), null);
});
test('a computer bird takes over at once for somebody who left', () => { const G = fresh({ people: people(4, 2) }); act(G); const i = G.want.p; takeOver(G, i); assert.equal(G.people[i].human, false); assert.notEqual(G.want?.p, i); takeOver(G, 1 - i); assert.equal(G.phase, 'game'); evening2(G); });
function evening2(G) { const r = makeRng('x'); for (let k = 0; G.phase !== 'over'; k++) { assert.ok(k < 500); if (G.phase === 'game') gameOver(G, order(G.game, r)); else act(G, brain(G, G.want)); } }
test('the winner has the most eggs, and shrimp break a tie', () => { const G = evening(fresh({ seed: 'rank' })), L = ranking(G).map((i) => G.people[i]); for (let i = 1; i < L.length; i++) assert.ok(L[i - 1].eggs > L[i].eggs || (L[i - 1].eggs === L[i].eggs && L[i - 1].shrimp >= L[i].shrimp)); });

test('the long minigames have a short version of about two minutes, a target and not a hard limit', () => {
  for (const id of Object.keys(SHORT)) for (const [n, teams] of [[4, true], [4, false], [2, false]]) { if (!(teams ? POOL.teams : n === 2 ? POOL.duel : POOL.solo).includes(id)) continue; const x = shortFor(id, 's', teams), G = GAMES[id].variant ? GAMES[id].variant(x) : GAMES[id], N = Math.max(n, G.squad ?? 0), s = new PartySim(id, Array.from({ length: N }, (_, i) => ({ key: `K${i}`, name: `B${i}`, human: -1, mods: {}, look: {} })), { seed: 's', skill: 0.6, extra: x }); let k = 0; while (s.phase !== 'done' && k++ < 60 * 240) s.step([]); assert.equal(s.phase, 'done', `${id} ${n}`); assert.ok(s.birds.slice(0, n).every((b) => b.rank >= 1)); }
});
test('a new player has something to play in every kind of round', () => { const P = poolOf(['shrimpStorm']); assert.deepEqual([P.solo, P.duel, P.teams], [['shrimpStorm'], ['shrimpStorm'], []]); assert.ok(POOL.duel.every((id) => !GAMES[id].squad)); });

test('the table: who sits there, two sides as the board says, and pay by place', () => {
  assert.equal(seatsAt(cleanChoice({ birds: 4 }), 2, 3), 2); assert.equal(seatsAt(cleanChoice({ birds: 4 }), 1, 3), 4); assert.equal(seatsAt(cleanChoice({ birds: 6 }), 2, 1), MOST); assert.equal(cleanChoice({ board: 'toString', rounds: 3 }).board, 'lagoon');
  const save = newSave(); seatPlayers(save, 2); const T = newTable(save, { choice: cleanChoice({}), players: 2, level: 1, own: true, seed: 'tb' }), E = seated(save, T); assert.equal(E.length, 4); assert.equal(new Set(E.map((e) => e.name)).size, 4); act(T.G);
  for (const id of ['hoops', 'ops', 'baseball', 'flamingoal']) { T.G.phase = 'game'; T.G.game = { id, teams: true, side: [1, 1, 0, 0], birds: [0, 1, 2, 3], seed: `x/${id}` }; const j = cast(T, E), s = new PartySim(id, j.field, { seed: j.seed, skill: j.skill, extra: j.extra }); assert.deepEqual([0, 1, 2, 3].map((i) => birdOf(T, j.field, s, i).team), [1, 1, 0, 0], id); s.birds.forEach((b) => { b.rank = b.team ? 1 : 3; }); assert.deepEqual(placesOf(T, j.field, s), [1, 1, 3, 3]); }
  T.G.phase = 'turn'; T.G.game = null; assert.ok(reviveTable(JSON.parse(JSON.stringify(T)))); assert.equal(reviveTable({ ...T, cup: null }), null); T.G.people[1].eggs = 3; const was = save.players[1].bucks, rows = payTable(save, T, E); assert.equal(rows[0].name, E[1].name); assert.equal(save.players[1].bucks - was, PAY[0] * 10); assert.ok(rows.filter((r) => r.human < 0).every((r) => r.paid === 0));
});
for (const n of [2, 4, 5, 6]) test(`every minigame has exactly the ${n} birds of the board in it, from the first second to the last`, () => {
  const save = newSave(); seatPlayers(save, 2); const T = newTable(save, { choice: cleanChoice({ birds: n }), players: n < 4 ? 2 : 1, level: n < 4 ? 3 : 1, own: true, seed: `same${n}` }), E = seated(save, T); assert.equal(E.length, n); act(T.G);
  const play = (id, how, birds, side = null) => {
    T.G.phase = 'game'; T.G.game = { id, birds, side, teams: !!side, seed: `same/${how}`, ...(how === 'duel' ? { duel: { a: birds[0], b: birds[1], stake: 5 } } : {}) }; const j = cast(T, E), want = birds.map((i) => E[i].name).sort(), s = new PartySim(id, j.field.map((e) => ({ ...e, human: -1 })), { seed: j.seed, skill: j.skill, extra: j.extra }), who = () => s.birds.map((b) => b.name).sort();
    assert.deepEqual(who(), want, `${id} ${how}`); assert.ok(birds.every((i) => j.field.find((e) => e.key === E[i].key).look === E[i].look), 'dressed as on the board'); if (how === 'duel') birds.forEach((i) => assert.equal(birdOf(T, j.field, s, i).color, E[i].color)); if (id === 'ops') assert.ok(NORMAL.includes(s.map));
    // A tiebreak can run past 200 seconds. Keep checking the field until a real two-point win.
    // Basketball that is level after its one period goes on until the next basket, and that can take a few minutes too: past 200 seconds it may only be still going for that reason.
    const seconds = id === 'tennis' ? 1200 : id === 'hoops' ? 600 : 200;
    for (let k = 0; s.phase !== 'done' && k < 60 * seconds; k++) { s.step([]); if (k % 60 === 0) assert.deepEqual(who(), want, `${id} ${how} after ${k / 60} s`); if (id === 'hoops' && k === 60 * 200 && !s.over) assert.ok(s.extra && s.goals[0] === s.goals[1], 'only a level overtime goes on'); } assert.equal(s.phase, 'done', id); if (id === 'tennis') assert.ok(s.pts[s.done] >= 5 && s.pts[s.done] - s.pts[1 - s.done] >= 2); assert.deepEqual(who(), want); assert.ok(placesOf(T, j.field, s).every((p) => p >= 1 && p <= n));
  };
  const all = E.map((_, i) => i); for (const id of POOL.solo) play(id, 'solo', all); if (n % 2 === 0) for (const id of POOL.teams) play(id, 'teams', all, all.map((i) => (i < n / 2 ? 1 : 0))); if (n === 4) for (const id of POOL.duel) play(id, 'duel', [2, 1]);
});
test('nobody is thrown out of a basketball match on the board, so no stranger comes on', () => { const s = { deal: shortFor('hoops', 'x', true).deal, birds: [{ id: 0, human: 0, team: 0 }, { id: 1, human: -1, team: 1 }], seed: 'x', time: 5 }; for (let i = 0; i < 400; i++) temper(s, s.birds[0], s.birds[1], 'hack'); assert.ok(!s.due); s.deal = { ...s.deal, calm: false }; for (let i = 0; i < 400; i++) temper(s, s.birds[0], s.birds[1], 'hack'); assert.ok(s.due); });
test('basketball counts inside an ordinary party', () => { const save = newSave(), cup = newCup(save, { players: 1, level: 1, own: true }, ['hoops', 'shrimpStorm'], 'b'), field = lineup(save, cup), s = new PartySim('hoops', field, { seed: 'b', skill: 0.6 }); s.birds.forEach((b) => { b.key = 0; b.rank = b.team ? 1 : 4; }); s.ranked = [...s.birds]; finishGame(save, cup, s, field); assert.deepEqual(Object.keys(cup.points).sort(), field.map((e) => e.key).sort()); });

test('the last two rounds are chaos, and only those', () => {
  const G = fresh({ seed: 'wild', rounds: 8 }); act(G); let upsets = 0; const seen = {};
  for (let k = 0; G.phase !== 'over' && k < 999; k++) { if (G.phase === 'game') { const was = G.round, B = gameOver(G, G.game.birds.map((_, i) => i + 1)).beats, n = B.filter((b) => b.t === 'upset').length; upsets += n; if (G.phase !== 'over') { seen[G.round] = n; assert.equal(n, wild(G) ? 3 : 0, `round ${G.round}`); assert.equal(wild(G), G.round > 6); } } else { if (wild(G) && G.want.kind === 'turn') assert.ok(G.stage); act(G, brain(G, G.want)); } }
  assert.equal(upsets, 6); assert.equal(new Set(G.upsets).size, 6);
});
test('a party saved on the small boards carries on on the big ones', () => {
  for (const board of BOARD_IDS) { const G = fresh({ board, seed: 'old' }); act(G); const N = BOARDS[board].nodes, old = JSON.parse(JSON.stringify(G)); old.v = 1; old.goose = 3; old.people.forEach((p, i) => { p.pos = i; }); const was = reviveBoardGame(old, () => true); assert.ok(was, board); assert.deepEqual(was.people.map((p) => p.pos), old.people.map((_, i) => i * 2)); assert.equal(was.goose, 6); for (let i = 0; i < 40; i++) assert.ok(moved(board, i) < N.length); }
});
test('the choice of minigames holds, and never leaves nothing', () => {
  for (const [k, [, , ids]] of Object.entries(PRESETS)) { const L = chosen([...GAME_IDS, ...MINI_IDS], { set: k, own: ['golf'] }); assert.ok(L.length); if (ids?.length) { assert.deepEqual([...L].sort(), [...ids].sort(), k); const P = poolOf(L); assert.ok(P.solo.length && P.duel.length, k); } }
  assert.deepEqual(chosen(GAME_IDS, { set: 'own', own: ['golf'] }), ['golf']); assert.deepEqual(chosen(['golf', 'fishing'], { set: 'action', own: [] }), ['golf', 'fishing']); for (const id of [...GAME_IDS, ...MINI_IDS]) { const P = poolOf([id]); assert.ok(P.solo.length && P.duel.length, id); }
});
test('only team games chosen: nothing else comes up, with any number of birds', () => {
  for (const n of [2, 3, 4, 5, 6]) { const G = fresh({ seed: `only${n}`, people: people(n), pool: poolOf(['flamingoal', 'hoops', 'baseball']) }); act(G); for (let k = 0; G.phase !== 'over' && k < 999; k++) { if (G.phase !== 'game') { act(G, brain(G, G.want)); continue; } if (!G.game.duel) { assert.ok(['flamingoal', 'hoops', 'baseball'].includes(G.game.id)); const blue = G.game.side.filter((s) => s === 0).length; assert.ok(Math.abs(blue * 2 - n) <= 1); } gameOver(G, G.game.birds.map((_, i) => i + 1)); } }
});
