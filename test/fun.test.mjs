// The one-of-a-kind attractions: a bird that plays properly wins each of them, a bird that does nothing wins none, and no kind stands in two hangouts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BY_PLACE, FUN } from '../src/hangout/fun.js';
import { PLACES } from '../src/hangout/places.js';
import { BOTS, play } from './funbots.mjs';

const ALL = PLACES.flatMap((P, li) => P.things.filter((T) => FUN[T.k]).map((T) => [P, li, T]));
test('every new attraction stands somewhere, once, in the hangout it was made for', () => { for (const [id, L] of Object.entries(BY_PLACE)) for (const k of Object.keys(L)) { const at = ALL.filter(([, , T]) => T.k === k); assert.equal(at.length, 1, k); assert.equal(at[0][0].id, id, k); assert.ok(L[k].told && L[k].talk?.length >= 2 && L[k].draw && BOTS[k], k); } });
for (const [P, li, T] of ALL) test(`${P.name}: ${T.name} can be won`, () => { const tried = []; for (let n = 0; n < (T.k === 'gulls' ? 12 : 5); n++) { /* the gulls come from anywhere: this bird wins about one time in four */ const r = play(P, li, T, n); if (r[0]) return; tried.push(`${r[1].toFixed(1)} s: ${r[2]}`); } assert.fail(tried.join(' | ')); });
test('standing still wins none of them', () => { for (const [P, li, T] of ALL) { const [won, , said] = play(P, li, T, 9, () => ({})); assert.ok(!won, `${T.k} ${said}`); } });
test('no attraction stands in two hangouts, or twice in one', () => { const at = new Map(); for (const P of PLACES) { assert.ok(P.districts.length > 0); for (const D of P.districts) { assert.ok(!at.has(D.t), `${D.t}: ${at.get(D.t)} and ${P.name}`); at.set(D.t, P.name); } } assert.ok(at.size >= 120, `${at.size}`); });
