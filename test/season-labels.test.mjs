// What a bird is called and where it plays, on the screens of season mode: the squad and its line-up, the profile, the league leaders, the box score and the trophies. The place is said once, through the shared playerLabel, and a bird nobody knows a place for is never given one.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/party/season.js';
import { createSeason, tellOf } from '../src/party/seasonMenu.js';
import { tidyName } from '../src/party/sportRotation.js';

const NAME = 'Tony', clean = (page) => assert.doesNotMatch(page, /undefined|NaN/, page.replace(/></g, '>\n<').split('\n').filter((l) => /undefined|NaN/.test(l)).join('\n'));
globalThis.document ??= { addEventListener() {}, body: { classList: { add() {}, remove() {}, toggle() {} } } };
/** The season menu on a stub screen: page is whatever was last shown, acts are its buttons. */
function screen(S, said = []) {
  const t = tellOf(S), out = { page: '', acts: {}, said };
  const ctx = { show: (f) => { const [h, a] = f(); out.page = h; out.acts = a; }, pickOne: () => {}, btn: (n, a) => `<button data-a="${a}">${n}</button>`, item: (n, w, r) => `<b>${n}</b> <span>${w}</span> <i>${r}</i>`, esc: (x) => `${x}`, humans: () => [{ name: NAME, key: 'A', level: 5, look: {}, cars: {} }], crew: () => 1, level: { name: () => 'Groovy', rows: [], now: () => 1, set() {} }, toast: (x) => said.push(x), leave() {}, scene() {}, kick() {}, home: 'Back to Flamingsketball',
    files: { list: async () => [{ id: t.id, title: t.title, sub: t.sub, updated: Date.now() }], load: async () => S, write: () => true, drop: async () => true, dir: null } };
  out.X = createSeason(ctx); out.id = t.id; return out;
}
/** A league with one day behind it, so the leaders and the box score have numbers. */
const played = (seed) => { const S = L.newLeague({ seed, club: 'stilts', games: 16, mins: 1 }); L.playDay(S); return S; };

test('the squad, the profile, the leaders and the box score all say where a bird plays, once', async () => {
  const S = played('Labels One'), F = screen(S);
  await F.X.open('season'); await F.acts.load(F.id); clean(F.page);

  F.acts.squad(); clean(F.page); assert.match(F.page, /Starting five/);
  for (const id of S.clubs[S.club].line) { const p = S.birds[id]; assert.ok(F.page.includes(`<b>${p.name}</b>`), `no row for ${p.name}`); assert.ok(F.page.includes(`${L.SPOTS[p.pos]}, ${p.age}, ${L.overall(p)}`), `the line-up does not say where ${p.name} plays`); }

  const who = S.clubs[S.club].line[0]; F.acts.who(who); clean(F.page); assert.ok(F.page.includes(`${L.SPOT_NAMES[S.birds[who].pos]}, ${S.birds[who].age} years old`), 'the profile opens with the place and the age');

  F.acts.back(); clean(F.page); F.acts.back(); clean(F.page); F.acts.lead(); clean(F.page);
  assert.equal((F.page.match(/<td>[^<]+, (PG|SG|SF|PF|C)<\/td>/g) ?? []).length, 7 * 5, 'every leader of all seven lists: a name and its place in one cell');

  F.acts.back(); F.acts.log(); clean(F.page); F.acts.box(); clean(F.page); assert.match(F.page, /Min/);
  for (const id of Object.keys(S.clubs[S.club].last.box)) { const p = S.birds[id]; if (!p) continue; assert.ok(F.page.includes(`, ${L.SPOTS[p.pos]}</td>`), `the box score does not say where ${p.name} plays`); }
});

test('the trophies name who won them and where they played, and nothing is guessed on a bird who has gone', async () => {
  const S = played('Labels Two'), F = screen(S);
  L.skip(S, 'season'); while (S.phase === 'playoffs') L.playDay(S);
  assert.equal(S.phase, 'over'); await F.X.open('season'); await F.acts.load(F.id); clean(F.page); assert.match(F.page, /are champions/);
  for (const [id, who, c] of [S.prize.mvp, S.prize.guard, S.prize.young, S.prize.sixth, S.prize.top, S.prize.finals].filter(Boolean)) { const p = S.birds[id]; assert.ok(F.page.includes(who), `no trophy for ${who}`); assert.ok(F.page.includes(`<td>${tidyName(p.name)}, ${L.SPOTS[p.pos]}, `), `the trophy for ${who} does not say where it plays`); }

  // A file from an older version: one bird of that box score has left the league since, and another never had a place.
  const last = S.clubs[S.club].last, ids = Object.keys(last.box), gone = ids.find((id) => S.birds[id] && !S.clubs[S.club].roster.includes(id) && tidyName(S.birds[id].name).length <= 14), kept = ids.find((id) => id !== gone && S.birds[id]);
  assert.ok(gone && kept); const name = tidyName(S.birds[gone].name), other = tidyName(S.birds[kept].name), club = L.clubOf(S, gone);
  if (club) { S.clubs[club].roster = S.clubs[club].roster.filter((q) => q !== gone); S.clubs[club].line = S.clubs[club].line.filter((q) => q !== gone); }
  delete S.birds[gone]; delete S.birds[kept].pos;
  const G = screen(S); await G.X.open('season'); await G.acts.load(G.id); G.acts.log(); G.acts.box(); clean(G.page);
  assert.ok(G.page.includes(`<td>${name}</td>`), 'whoever has gone is still named, with no place invented for it');
  assert.ok(G.page.includes(`<td>${other}</td>`), 'and so is a bird nobody has given a place');
  assert.ok(!G.page.includes(', undefined')); clean(G.page);
});
