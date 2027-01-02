// The book of badges: every one is complete, does something on the court, and grows; crowns, Legend and mastery in a career.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BOOK, LEVELS, TIERED, worthOf } from '../src/party/hoopsBadges.js';
import { GROUPS } from '../src/party/hoopsBuilds.js';
import { edge, shine } from '../src/party/hoopsCoach.js';
import { badgesOf, cleanCourt, courtCard, PLAIN } from '../src/party/hoopsCards.js';
import { PartySim } from '../src/party/PartySim.js';
import * as K from '../src/party/career.js';
import * as L from '../src/party/season.js';

const career = (seed, o = {}) => { const S = K.newCareer({ seed, games: 16, mins: 2, injuries: true, name: 'Jeans', pos: 1, b: 'creator', second: 'make', ...o }); K.scouted(S); K.draftNight(S); return S; };
const match = (bt) => new PartySim('hoops', Array.from({ length: 4 }, (_, i) => ({ key: `K${i}`, name: `B${i}`, human: i ? -1 : 0, mods: {}, look: {}, skill: 0.6, ...(i ? {} : { court: { ...PLAIN, bt } }) })), { seed: 'B', extra: { deal: { size: 2, secs: 60, periods: 2, calls: 'full' } } });

test('forty badges on five shelves, each with a name, a job, a way to grow, and a place in the code that reads it', () => {
  const ids = Object.keys(BOOK), code = readdirSync(new URL('../src/party/', import.meta.url)).filter((f) => /^hoops/.test(f) && f !== 'hoopsBadges.js').map((f) => readFileSync(new URL(`../src/party/${f}`, import.meta.url), 'utf8')).join('\n'); assert.equal(ids.length, 40); assert.equal(new Set(ids.map((id) => BOOK[id][0])).size, 40, 'no name twice'); for (const g of Object.keys(GROUPS)) assert.equal(GROUPS[g][2].length, 8);
  const game = [1, 34, 24, 9, 7, 2, 2, 2, 9, 17, 3, 7, 3, 4], g = { us: 101, them: 97, won: true }; for (const id of ids) { const [name, group, edges, does, how, grow] = BOOK[id]; assert.ok(name && GROUPS[group] && does && how, id); assert.ok(grow(game, g) > 3 && grow(game, g) < 45, `${id} grows ${grow(game, g)}`); for (const k of Object.keys(edges)) assert.ok(new RegExp(`'${k}'|\\b${k}: \\['`).test(code), `${id}: nobody reads ${k}`); assert.ok(worthOf(id, 5) > worthOf(id, 1)); } assert.equal(LEVELS.length, TIERED.length);
});
test('every badge changes exactly what it says, more at every level, and a whole cabinet stays within reason', () => {
  for (const [id, [, , edges]] of Object.entries(BOOK)) for (const what of Object.keys(edges)) { const at = [0, 1, 2, 3, 4].map((t) => edge({}, { badges: [id], tiers: { [id]: t } }, what)), up = edges[what] > 1; for (let i = 0; i < 5; i++) { assert.ok(up ? at[i] > 1 : at[i] < 1, `${id} ${what}`); if (i) assert.ok(up ? at[i] > at[i - 1] : at[i] < at[i - 1]); } }
  const all = Object.keys(BOOK), b = { badges: all, tiers: Object.fromEntries(all.map((id) => [id, 4])) }; for (const [, [, , edges]] of Object.entries(BOOK)) for (const k of Object.keys(edges)) assert.ok(edge({}, b, k) >= 0.4 && edge({}, b, k) <= 2.2, k);
});
test('better birds carry more badges, and a card from another computer is checked', () => {
  for (const type of ['Sharpshooter', 'High flyer', 'Speedster', 'Ball wizard', 'Lockdown', 'Powerhouse']) { const n = [60, 75, 80, 85, 89, 95].map((o) => badgesOf(type, o).length); assert.deepEqual(n, [2, 3, 4, 5, 6, 8]); assert.ok(badgesOf(type, 95).every((id) => BOOK[id])); assert.equal(new Set(badgesOf(type, 95)).size, 8); }
  const c = cleanCourt({ ...PLAIN, bt: { spotup: 5, legend: 3, needle: 99, pogo: -4 } }); assert.deepEqual(c.bt, { spotup: 5, needle: 5 }); assert.equal(courtCard(c).tiers.spotup, 4);
});
test('a badge that pays off shows itself and is counted, only for birds somebody cares about', () => {
  const s = match({ poster: 3, touch: 1, glove: 2 }), b = s.birds[0]; shine(s, b, ['dunk']); assert.equal(b.shone.id, 'poster'); shine(s, b, ['deep']); assert.deepEqual(b.used, { poster: 1 }); shine(s, s.birds[1], ['dunk']); assert.ok(!s.birds[1].shone);
  const t = match({ deadeye: 4, limitless: 4, spotup: 4, corner: 4 }); for (let i = 0; i < 60 * 400 && t.phase !== 'done'; i++) t.step([{}]); assert.equal(t.phase, 'done');
});
test('crowns: one for every badge limit, Legend only with one, and never more than two on a badge', () => {
  const S = career('CROWN'), C = S.career; assert.equal(C.crowns, 1); C.crowns = 9; C.xp.chaser = 1e6; const top = K.badgeTop(C, 'chaser'); assert.ok(K.crown(S, 'chaser')); assert.equal(K.badgeTop(C, 'chaser'), top + 1); C.over = { deadeye: 4 }; assert.equal(K.badgeTop(C, 'deadeye'), 4); C.xp.deadeye = 1400; assert.equal(K.badgeCost(C, 'deadeye'), 0); assert.ok(K.crown(S, 'deadeye')); assert.equal(K.badgeTop(C, 'deadeye'), 5); assert.ok(!K.canCrown(C, 'deadeye')); C.feathers = 1e5; assert.ok(K.upgradeBadge(S, 'deadeye')); assert.equal(K.badgeAt(C, 'deadeye'), 5); assert.equal(L.cardOf(S.birds.h0, S).tiers.deadeye, 4); assert.equal(K.badgeCost(C, 'deadeye'), 0); assert.ok(C.miles.legend);
  C.crowns = 0; assert.ok(!K.crown(S, 'wall')); const R = L.reviveLeague(JSON.parse(JSON.stringify(S))); assert.equal(K.badgeAt(R.career, 'deadeye'), 5); assert.deepEqual(R.career.crowned, C.crowned);
});
test('mastery: levels on a shelf add up to ranks, and a rank lifts the limits of its skills once', () => {
  const S = career('MASTER'), C = S.career, was = [...C.caps]; C.over = Object.fromEntries(GROUPS.finish[2].map((id) => [id, 4])); for (const id of GROUPS.finish[2]) C.xp[id] = 1e6; assert.equal(K.levelsIn(C, 'finish'), 32); assert.equal(K.rankIn(C, 'finish'), 4); C.feathers = 1e5; K.upgradeBadge(S, 'dimer'); assert.equal(C.caps[0], Math.min(99, was[0] + 6)); K.upgradeBadge(S, 'dimer'); assert.equal(C.caps[0], Math.min(99, was[0] + 6), 'only once'); assert.equal(C.ranks.finish, 4);
});
test('an old career keeps what it had: sixteen badges, no crowns on file, and the new ones at nothing', () => {
  const S = career('OLD'), raw = JSON.parse(JSON.stringify(S)); for (const k of ['crowns', 'crowned', 'ranks', 'work', 'over']) delete raw.career[k]; raw.career.xp = { deadeye: 700, glove: 70 }; raw.year = 3; const R = L.reviveLeague(raw); assert.ok(R); assert.equal(R.career.crowns, 3); assert.ok(K.badgeAt(R.career, 'deadeye') >= 1); assert.equal(K.badgeAt(R.career, 'glove'), 1); assert.equal(K.badgeAt(R.career, 'needle'), 0); L.skip(R, 'week'); assert.ok(R.career.grades.length);
});
test('doing the thing in a match played by hand counts on top', () => {
  const A = career('USE'), B = career('USE'), line = [1, 34, 20, 4, 4, 1, 0, 2, 8, 16, 2, 5, 2, 2]; for (const [S, used] of [[A, undefined], [B, { needle: 4, nope: 9 }]]) { S.career.todo.push({ foe: 'shrimp', won: true, us: 100, them: 90, real: true, s: line, used }); S.career.stage = 'pro'; K.careerNight(S); } assert.equal(Math.round(B.career.xp.needle - A.career.xp.needle), 12); assert.equal(B.career.work.needle, 4); assert.equal(B.career.xp.nope, undefined);
});
