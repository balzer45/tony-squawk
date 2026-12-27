// Friends and nemeses in the seasons and careers of all six sports: they move in, are met, change clubs, and give the place back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as Bonds from '../src/game/bonds.js';
import * as F from '../src/party/careerFoe.js';
import * as L from '../src/party/sportLeague.js';
import * as SC from '../src/party/sportCareer.js';
import * as H from '../src/party/season.js';
import * as T from '../src/party/tour.js';
import * as TC from '../src/party/tourCareer.js';

const nemesis = (save, name = 'Percy Vane') => { const q = Bonds.meet(save, Bonds.newId(save), { name, kind: 'vain', li: 3 }); Bonds.feel(save, q, 'P1', -300, 'words'); assert.equal(q.foe, 'P1'); return q; };
const pro = (sport) => { const S = SC.newCareer({ sport, seed: `foe-${sport}`, level: 1, name: 'Jeans', pos: Object.keys(L.kind?.({ sport })?.pos ?? {})[0], build: 0 }); return S; };

for (const sport of ['floot', 'park', 'pitch']) test(`${sport}: a nemesis joins a club, follows you, and leaves when switched off`, () => {
  Bonds.setBonds('on'); const save = {}, q = nemesis(save), S = L.newLeague({ sport, seed: `foe/${sport}`, club: undefined, level: 1 }); const before = Object.values(S.birds).map((p) => p.name).join();
  assert.ok(F.sync(save, S, ['P1'])); const p = F.hostOf(S); assert.equal(p.name, q.name); assert.ok(L.clubOf(S, p.id)); assert.notEqual(L.clubOf(S, p.id), S.club); assert.deepEqual(L.lookOf(p).palette, Bonds.lookOf(q).palette); assert.equal(F.sync(save, S, ['P1']), false, 'nothing changes twice');
  let met = 0, moved = 0; for (let i = 0; i < 60 && S.phase === 'regular'; i++) { const on = F.meets(S), N = L.nextGame(S); if (on) { met++; const c = L.clubOf(S, p.id), M = L.fieldOf(S, [{ human: 0, key: 'P1', name: 'Jeans', look: {} }], 0.6); assert.equal(N.foe, c); assert.ok(M.birds.some((b) => b.bird === p.id || b.key === p.id), 'on the field'); } L.playDay(S); if (on) { const W = F.after(save, S, 'P1', met % 2 === 0); assert.match(W.text, /Percy Vane/); if (S.guest.moved > moved) moved = S.guest.moved; } }
  assert.ok(met >= 2, `met ${met} times`); assert.ok(moved <= 2); for (const c of L.ids(S)) assert.equal(new Set(S.clubs[c].roster).size, S.clubs[c].roster.length); assert.ok(L.revive(JSON.stringify(S)), 'the file can be read');
  Bonds.setBonds('off'); assert.ok(F.sync(save, S, ['P1'])); assert.equal(S.guest, undefined); assert.equal(Object.values(S.birds).filter((b) => b.name === 'Percy Vane' || b.wear).length, 0); assert.ok(before.length); Bonds.setBonds('on');
});
test('basketball: the same, with trades', () => {
  const save = {}, q = nemesis(save), S = H.newLeague({ seed: 'foe/hoops', club: Object.keys(H.newLeague({ seed: 'x' }).clubs)[0], games: 29 }); assert.ok(F.sync(save, S, ['P1'])); const p = F.hostOf(S); assert.equal(p.name, q.name); let met = 0;
  for (let i = 0; i < 120 && S.phase === 'regular'; i++) { const on = F.meets(S); if (on) { met++; assert.ok(H.entrantsFor(S, [{ human: 0, key: 'P1', name: 'Jeans', look: {} }]).birds.some((b) => b.key === p.id)); } H.skip(S, 'one'); if (on) F.after(save, S, 'P1', true); if (!q.foe) break; }
  assert.ok(met >= 1); assert.ok(H.reviveLeague(JSON.stringify(S)));
});
for (const tour of ['ace', 'tee', 'ten']) test(`${tour}: the rival of a career gets to know you, and a nemesis takes over`, () => {
  Bonds.setBonds('on'); const save = {}, S = TC.newCareer({ tour, seed: `foe-${tour}`, level: 1, name: 'Jeans', build: 0 }), rival = S.pros[S.career.rival].name; assert.ok(F.sync(save, S, ['P1'])); assert.equal(F.hostOf(S).name, rival); const known = Bonds.birdOf(save, S.guest.bond); assert.equal(known.name, rival); assert.equal(known.foe, null);
  const q = nemesis(save); assert.ok(F.sync(save, S, ['P1'])); assert.equal(F.hostOf(S).name, q.name); assert.equal(S.career.rival, S.guest.bird); let met = 0;
  for (let w = 0; w < 200 && S.phase !== 'over'; w++) { if (!S.ev) { if (T.entry(S, 'h0').length > 1) { TC.rest(S); if (!S.ev && S.phase === 'free' && w > 180) break; continue; } T.enter(S, ['h0']); F.draw(S); T.settleIn(S); } else { if (F.meets(S)) { met++; assert.ok(T.fieldOf(S, [{ human: 0, key: 'P1', name: 'Jeans', look: {} }]).birds.some((b) => b.bird === S.guest.bird)); F.after(save, S, 'P1', false); } if (S.ev.live) { const ids = S.ev.live.flatMap((m) => [m.a, m.b]).filter(Boolean); assert.equal(new Set(ids).size, ids.length, 'nobody plays twice'); } else assert.equal(new Set(S.ev.group).size, S.ev.group.length); T.play(S); } TC.careerNight(S); }
  assert.ok(met >= 1, `met ${met} times`); assert.ok(q.grade > 1); assert.ok(T.revive(JSON.stringify(S)));
});
test('friends only: no nemesis joins, a friend does, and says something kind in the papers', () => {
  Bonds.setBonds('calm'); const save = {}, q = Bonds.meet(save, 'n1', { name: 'Dot Fair', kind: 'sweet' }); Bonds.feel(save, q, 'P1', 70, 'gift'); const S = L.newLeague({ sport: 'pitch', seed: 'pal', level: 1 }); assert.ok(F.sync(save, S, ['P1'])); assert.equal(F.hostOf(S).name, 'Dot Fair'); S.day = 6; assert.ok(F.papers(save, S, 'P1')); assert.match(S.news[0].text, /Dot Fair was asked/); assert.equal(F.papers(save, S, 'P1'), false); Bonds.setBonds('on');
});
test('car races: a nemesis takes a wheel, keeps its place in the field, and the race counts', () => {
  Bonds.setBonds('on'); const save = {}, q = nemesis(save); let seen = 0; for (let i = 0; i < 12; i++) { const field = [{ human: 0, key: 'P1', name: 'Jeans' }, ...[1, 2, 3].map((n) => ({ human: -1, key: `A${n}`, name: `Bird ${n}`, skill: 0.6, look: {} }))]; F.behindWheel(save, field, `s${i}`); const at = field.findIndex((e) => e.bond); if (at < 0) continue; seen++; assert.equal(field[at].name, q.name); assert.equal(field[at].human, -1); const t = F.parked(save, field, field.map((_, k) => ({ rank: k + 1 }))); assert.match(t, /beaten/); if (!q.foe) break; if (q.due === 'peace') break; } assert.ok(seen >= 2);
});
