// Every season, career and championship keeps itself on disk, and a copy of the moment can be made and opened again, in every sport.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSaves } from '../saves.mjs';
import { courtFiles, fileName } from '../src/game/courtFiles.js';
import { SPORTS } from '../src/party/sportKinds.js';
import { TOURS } from '../src/party/tourKinds.js';
import * as SL from '../src/party/sportLeague.js';
import * as SC from '../src/party/sportCareer.js';
import * as T from '../src/party/tour.js';
import * as TC from '../src/party/tourCareer.js';
import * as L from '../src/party/season.js';
import * as C from '../src/party/career.js';
import * as CH from '../src/motor/champ.js';
import { createSport } from '../src/party/sportMenu.js';
import { createTour } from '../src/party/tourMenu.js';
import { createSeason, tellOf } from '../src/party/seasonMenu.js';
import { createChamp } from '../src/motor/champMenu.js';

globalThis.document ??= { addEventListener() {}, body: { classList: { add() {}, remove() {}, toggle() {} } } };
const shelf = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k), setItem: (k, v) => m.set(k, v) }; };
const door = (saves) => async (q, o = {}) => { const id = new URLSearchParams(q).get('id'), say = (ok, v) => ({ ok, json: async () => JSON.parse(JSON.stringify(v)) }); if (o.method === 'POST') return say(saves.files.put(JSON.parse(o.body)), {}); if (!id) return say(true, { dir: saves.dir, files: saves.files.list() }); const f = saves.files.load(id); return say(!!f, f); };
const NAME = 'Maximiliana Featherstonehaugh of the Pink Lagoon', two = (a) => ['season', 'career'].map((w) => [a, w]);
const ALL = [...Object.keys(SPORTS).flatMap(two).map(([k, w]) => [`${k}-${w}`, w, (o) => { if (w !== 'career') return SL.newLeague({ sport: k, ...o }); const S = SC.newCareer({ sport: k, name: NAME, ...o }); SC.answerLetter(S, 0); return S; }, SL.tellOf, (c) => createSport(c, k)]),
  ...Object.keys(TOURS).flatMap(two).map(([k, w]) => [`${TOURS[k].file}-${w}`, w, (o) => { const S = w === 'career' ? TC.newCareer({ tour: k, name: NAME, ...o }) : T.newTour({ tour: k, ...o }); if (w !== 'career') T.seat(S, [{ name: NAME, level: 5 }]); return S; }, T.tellOf, (c) => createTour(c, k)]),
  ['season', 'season', (o) => L.newLeague({ club: 'stilts', ...o }), tellOf, createSeason], ['career', 'career', (o) => C.newCareer({ name: NAME, ...o }), tellOf, createSeason],
  ['grand-season', undefined, (o) => CH.newChamp({ games: 10, grid: 8, far: 'laps5', sky: 'any', start: 'middle', level: 1, teams: [5], ...o }, [NAME]), CH.tellOf, createChamp]];
for (const [kind, way, make, tell, create] of ALL) test(`${kind}: kept on disk, copied, and both can be opened`, async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'tony-copy-')), saves = createSaves(dir), files = courtFiles(shelf(), door(saves)), said = []; let page = '', acts = {};
  const S = make({ seed: 'Velvet Moon 1' }), t = tell(S); await files.list(kind); assert.ok(files.write(t.id, kind, t.title, t.sub, S)); assert.ok(await files.flush()); assert.equal(saves.files.list().length, 1, 'the disk takes this kind');
  const ctx = { show: (f) => { const [h, a] = f(); page = h; acts = a; }, pickOne() {}, btn: (n, a) => `<button data-a="${a}">${n}</button>`, item: (n, w, r) => `<b>${n}</b> ${w} ${r}`, esc: (x) => `${x}`, humans: () => [{ name: NAME, key: 'A', level: 5, look: {}, cars: {} }], crew: () => 1, levels: [[0, 'Chill', ''], [1, 'Groovy', ''], [2, 'Wild', '']], level: create === createSeason ? { name: () => 'Groovy', rows: [], now: () => 1, set() {} } : () => 1, toast: (x) => said.push(x), leave() {}, scene() {}, files, kick() {}, settings: {} };
  const X = create(ctx); await X.open(way); assert.doesNotMatch(page, /Save a copy/, 'nothing is being played yet'); await acts.load(t.id); if (!['letters', 'intro'].includes(S.career?.stage)) assert.match(page, /Save or load/); await (acts.files ?? (() => X.open(way)))(); assert.match(page, /Save a copy of where you are now/); await acts.copy(); assert.deepEqual(said, ['Copy saved']); assert.match(page, /Copy, /);
  await files.flush(); const all = await files.list(kind); assert.equal(all.length, 2); assert.equal(all[0].id, t.id, 'the one being played stays on top'); assert.equal(saves.files.list().length, 2);
  const other = courtFiles(shelf(), door(saves)); await other.list(kind); assert.ok((await other.load(all[1].id)).copied); await acts.load(all[1].id); await files.flush(); const [top] = await files.list(kind); assert.equal(top.id, all[1].id); assert.match(top.sub, /^Copy, /); assert.doesNotMatch(page, /undefined|NaN/); rmSync(dir, { recursive: true });
});
test('two careers of a bird with a very long name never share a file', () => {
  for (const k of ['career', 'tennis-career', 'grand']) { const a = fileName(k, NAME.repeat(2), 'Velvet Moon 1'), b = fileName(k, NAME.repeat(2), 'Velvet Moon 2'); assert.notEqual(a, b); assert.ok(a.length <= 60 && /^[a-z0-9-]{3,60}$/.test(a), a); } assert.equal(fileName('season', 'Stilts', 'ab'), 'season-stilts-ab');
});
