// Whole evenings of the nine phone games, in every length and with three to eight phones.
import test from 'node:test';
import assert from 'node:assert/strict';
import { night } from './gab-night.js';
import { GAB_IDS, LONG } from '../src/party/gab.js';
import { SAID, cue, gabLines } from '../src/party/gabTalk.js';

test('every game, every length, three to eight phones: it ends, somebody wins, and every phone knew what to do', () => {
  for (const id of GAB_IDS) for (const [i, len] of Object.keys(LONG[id]).entries()) { const n = [3, 5, 8][i % 3], N = night(id, n, { len, seed: id + len }), seen = new Set(); let asked = 0; assert.ok(N.play(() => { seen.add(N.s.stage); if (N.box[1]?.can) asked++; return N.s.phase === 'done'; }), `${id} ${len} with ${n} ends`); assert.ok(asked > 0); assert.ok(seen.has('title') && seen.has('table'), id); assert.ok(N.s.birds.every((b) => Number.isInteger(b.score) && b.score >= 0), id); assert.ok(Math.max(...N.s.birds.map((b) => b.score)) > 0, `${id} ${len} pays somebody`); assert.equal(N.box[1].st, 'over'); assert.ok(N.s.time > 40 && N.s.time < 2400, `${id} ${len}: ${Math.round(N.s.time)} s`); }
});
test('phones nobody touches never hold up the evening', () => { for (const id of GAB_IDS) { const N = night(id, 4, { len: LONG[id].short ? 'short' : 'normal', pace: 'quick' }); assert.ok(N.until(() => N.s.phase === 'done'), id); } });
test('every line of the hostess exists, once, without numerals, and every moment has one', () => {
  const L = gabLines(), all = new Set(L.map((l) => l.join('|'))); assert.equal(all.size, L.length); assert.ok(L.length > 350); for (const [v, t] of L) { assert.ok(v === 'x-mitzi' || v === 'x-rex', v); if (v === 'x-mitzi') assert.ok(!/\d/.test(t), t); assert.ok(t.length < 180, t); }
  for (const id of GAB_IDS) { const N = night(id, 5, { film: true, len: 'normal' }), { s } = N; let was = -1; assert.ok(N.play(() => { if (s.no !== was) { was = s.no; for (const l of cue(s, (k) => { assert.ok(SAID[k], `${id}: ${k}`); return SAID[k][0]; })) assert.ok(l[0] === '~' || all.has(l.join('|')), l.join('|')); } return s.phase === 'done'; }), id); }
});
