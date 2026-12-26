import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as C from '../src/game/Campaign.js';
import { COSMETICS, wares } from '../src/core/data.js';
import { newSave, normalise } from '../src/game/Save.js';
import { HOLIDAYS, daysLeft, easter, haunted, inSeason, lunarNewYear, nextUp, onNow, setDay, setSeason, spook, thanksgiving, yule } from '../src/core/season.js';
import { YEAR_HATS } from '../src/render/hatsYear.js';
import { lively } from '../src/render/lively.js';
import { FlamingoModel } from '../src/render/FlamingoModel.js';
import { EERIE, EERIE_PLACES, HAUNTS, SCARES } from '../src/render/spook.js';
import { DRESS, dressTrack, standAt } from '../src/render/yule.js';
import { trackFromCode } from '../src/track/library.js';
import { Bricks } from '../src/hangout/bricks.js';
import { PLACES } from '../src/hangout/places.js';
import { hangTinsel } from '../src/ui/tinsel.js';

const on = (y, m, d) => new Date(y, m - 1, d, 12), ymd = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'), all = Object.entries(COSMETICS.year).flatMap(([slot, L]) => L.map((c) => [slot, c]));
const around = (f) => { try { f(); } finally { setDay(null); setSeason(null); } };
test('the holidays that move are found on the right day', () => {
  for (const [y, e, t, l] of [[2026, '2026-4-5', '2026-11-26', '2026-2-17'], [2027, '2027-3-28', '2027-11-25', '2027-2-6'], [2028, '2028-4-16', '2028-11-23', '2028-1-26'], [2029, '2029-4-1', '2029-11-22', '2029-2-13'], [2030, '2030-4-21', '2030-11-28', '2030-2-3']]) { assert.equal(ymd(easter(y)), e); assert.equal(ymd(thanksgiving(y)), t); const a = l.split('-').map(Number); assert.ok(Math.abs(lunarNewYear(y) - new Date(a[0], a[1] - 1, a[2])) < 1.1 * 864e5, l); }   /* a new moon close to midnight may fall a day either way */
});
test('every day of the year has a piece of the month and a season, and everything comes round once a year', () => {
  const seen = new Set(), ids = new Set(all.map(([, c]) => c.when)); for (let i = 0; i < 366; i++) { const d = on(2027, 1, 1 + i), L = onNow(d); assert.ok(L.length >= 2); for (const o of L) { seen.add(o.id); assert.ok(daysLeft(o, d) >= 1, `${o.id} ${d}`); assert.ok(inSeason(o.id, d)); assert.ok(ids.has(o.id), `nothing on the shelf for ${o.id}`); } assert.ok(nextUp(d).from > d); }
  assert.deepEqual([...ids].filter((k) => !seen.has(k)), []); assert.ok(HOLIDAYS.every((h) => seen.has(h.id)));
});
test('a seasonal piece is sold in its season only, and whoever bought it keeps it', () => around(() => {
  const s = newSave(), p = s.players[0]; p.sequins = 1e6; setSeason(false);
  for (const d of [on(2027, 1, 20), on(2027, 4, 20), on(2027, 7, 1), on(2027, 10, 20)]) { setDay(d); const L = C.almanac(), k = new Set(L.map(([slot, c]) => `${slot}:${c.id}`)); assert.equal(k.size, L.length); assert.ok(L.length >= 5); for (const [slot, c] of all) { assert.equal(k.has(`${slot}:${c.id}`), inSeason(c.when, d), c.id); if (!inSeason(c.when, d) && !p.owned.includes(`${slot}:${c.id}`)) { const b = p.sequins; assert.equal(C.chooseCosmetic(p, slot, c.id), 'gone', c.id); assert.equal(p.sequins, b); assert.ok(!C.shelf(p, slot).some((o) => o.id === c.id)); } } }
  setDay(on(2027, 10, 20)); assert.equal(C.chooseCosmetic(p, 'hat', 'jack'), 'bought'); setDay(on(2027, 3, 3)); const q = normalise(JSON.parse(JSON.stringify(s))).players[0]; assert.equal(q.look.hat, 'jack'); assert.equal(C.chooseCosmetic(q, 'hat', 'none'), 'equipped'); assert.ok(C.shelf(q, 'hat').some((c) => c.id === 'jack')); assert.equal(C.chooseCosmetic(q, 'hat', 'jack'), 'equipped');
}));
test('every seasonal hat is there, has its own shape and a sensible size; patterns are numbered without a gap', () => {
  assert.deepEqual(COSMETICS.year.hat.map((h) => h.id).sort(), Object.keys(YEAR_HATS).sort()); const n = new Set();
  for (const [id, f] of Object.entries(YEAR_HATS)) { const g = lively(f()); g.computeBoundingBox(); const b = g.boundingBox; assert.ok([...b.min.toArray(), ...b.max.toArray()].every(Number.isFinite), id); assert.ok(b.max.y < 0.95 && b.min.y > -0.4 && Math.max(b.max.x, -b.min.x) < 0.62, `${id} ${b.max.y} ${b.max.x}`); n.add(g.attributes.position.count); assert.ok(new FlamingoModel({ hat: id }).hat, id); } assert.ok(n.size >= Object.keys(YEAR_HATS).length - 1);
  const modes = wares('trail').map((x) => x.mode ?? 0).sort((a, b) => a - b); assert.deepEqual(modes, modes.map((_, i) => i)); const src = fs.readFileSync(new URL('../src/render/psychedelia.js', import.meta.url), 'utf8'); for (const t of COSMETICS.year.trail) assert.ok(src.includes(`m==${t.mode})`), t.id);
});
test('Halloween dress is up from October 18 to 31 and never together with Christmas', () => around(() => {
  for (const [m, d, v] of [[10, 17, false], [10, 18, true], [10, 31, true], [11, 1, false], [12, 25, false]]) { assert.equal(haunted(on(2027, m, d)), v); setDay(on(2027, m, d)); assert.equal(spook(), v); assert.ok(!(spook() && yule())); } setDay(null); setSeason('spook'); assert.ok(spook() && !yule());
}));
test('every world and every hangout has its own Halloween, whole and standing on the ground', () => {
  assert.deepEqual(Object.keys(EERIE).sort(), Object.keys(DRESS).sort()); assert.deepEqual(Object.keys(EERIE_PLACES).sort(), PLACES.map((p) => p.id).sort()); assert.equal(new Set(Object.values(EERIE_PLACES).map((e) => e[2])).size, PLACES.length);
  for (const [id, [C4, small, big]] of Object.entries({ ...EERIE, ...EERIE_PLACES })) { assert.equal(C4.length, 4, id); assert.ok(HAUNTS[big] && small.every((k) => SCARES[k]), id); }
  for (const [k, f] of Object.entries({ ...HAUNTS, ...SCARES })) { const g = new THREE.Group(), B = new Bricks(g, { size: 999, shade: false, plain: true }); f(standAt(B, 0, 0, 0), ['#ff7a14', '#ffd34d', '#8dff3d', '#b06bff']); B.done(); const b = new THREE.Box3().setFromObject(g); assert.ok(Number.isFinite(b.min.x + b.max.y), k); assert.ok(b.min.y > -1.2 && b.min.y < 0.7 && b.max.y < 13, `${k} ${b.min.y} ${b.max.y}`); }
});
test('Halloween stands where the Christmas things stand, beside the road, in every world', () => around(() => {
  for (const id of Object.keys(EERIE)) { const T = trackFromCode(`${id.toUpperCase()}/LUCKY-LAGOON-167/30S`), n = (v) => { setSeason(v); let k = 0; dressTrack(T, id).traverse((o) => { if (o.isInstancedMesh) k += o.count; }); return k; }; assert.equal(n(false), 0); assert.ok(n('spook') > 200, id); }
}));
test('the menus are dressed for Halloween, and nothing of it can be clicked', () => around(() => {
  const el = () => { const e = { style: {}, kids: [], setAttribute() {}, append(...k) { e.kids.push(...k); } }; return e; }, cls = new Set(), out = [], panel = { hidden: false, firstElementChild: {}, querySelector: () => null, before: (e) => out.push(e), after: (e) => out.push(e) }, doc = { createElement: el, head: el(), body: { classList: { toggle: (c, v) => (v ? cls.add(c) : cls.delete(c)) } } }, was = globalThis.MutationObserver; globalThis.MutationObserver = class { observe() {} };
  try { setSeason('spook'); assert.ok(hangTinsel(panel, doc)); assert.deepEqual([...cls], ['eerie']); assert.match(doc.head.kids[0].textContent, /#tinsel,#drift\{[^}]*pointer-events:none/); } finally { globalThis.MutationObserver = was; }
}));
