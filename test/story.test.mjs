import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/game/Campaign.js';
import * as S from '../src/story/story.js';
import { CAST, BOSS } from '../src/story/cast.js';
import { CHAPTERS, RADIO, SCENES, WHY } from '../src/story/script.js';
import { AFTER, BEFORE, RECAP, ROLES, TELLER, before, tellerLines } from '../src/story/guide.js';
import { cribMatch } from '../src/story/crib.js';
import { cleanForm } from '../src/core/form.js';
import { COSMETICS } from '../src/core/data.js';
import { newSave, normalise } from '../src/game/Save.js';
import { resolveLook } from '../src/render/FlamingoModel.js';
import { readFileSync } from 'node:fs';

const copy = (x) => JSON.parse(JSON.stringify(x));
/** Finish an event the way finishRace would write it down, then let the story react. */
function finish(save, id, place) { const { ev } = C.findEvent(id), r = (save.events[id] ??= { runs: 0, best: null }), won = place === 1; r.runs++; r.best = Math.min(r.best ?? 99, place); if (won && ev.type !== 'cup') r.won = true; save.active = null; S.afterRace(save, id, { eventDone: true, won }); }
const watch = (save, ids, log) => ids.forEach((id) => { log.push(id); S.markSeen(save, id); if (save.story.pending === id) save.story.pending = null; });
/** Play the whole campaign by always doing what the screen says is next. sides: also run the side events. */
function campaign(save, { sides = false, lose = false } = {}) {
  const log = []; let cribs = 0, n = 0;
  const settle = () => { watch(save, S.due(save), log); if (S.cribWaiting(save)) { cribs++; watch(save, [S.cribScene(save)], log); const a = S.cribDone(save); if (a) watch(save, [a], log); } };
  const race = (id, place) => { C.startEvent(save, id); watch(save, S.beforeRace(save), log); assert.ok(S.radioLine(save)?.length > 10); assert.doesNotMatch(S.radioLine(save), /\{/); finish(save, id, place); settle(); };
  settle(); for (; n < 180; n++) {
    const t = S.nextStep(save); if (t.act === 'done') break; assert.ok(t.why && t.title); if (t.act === 'travel') { watch(save, [t.id, ...(t.li === 2 ? ['lagoon.nana'] : [])], log); settle(); if (sides) for (const e of C.LEAGUES[t.li].events) if (['drift', 'elimination', 'rally', 'tour'].includes(e.type)) race(e.id, 1); continue; }
    if (sides && t.id === 'pond-cup1') for (const e of C.LEAGUES[0].events) if (['drift', 'elimination', 'rally', 'tour'].includes(e.type)) race(e.id, 1);
    if (t.id.endsWith('-boss') && lose && !S.seen(save, `${t.id.split('-')[0]}.boss.lost`)) { race(t.id, 2); continue; } race(t.id, t.id.endsWith('-boss') ? 1 : 2);
  }
  return { log, cribs, n };
}

test('every scene is well formed: known sets, actors, choices and placeholders', () => {
  const keys = new Set(); for (const s of Object.values(SCENES)) for (const l of s.lines) if (!Array.isArray(l)) keys.add(l.key);
  for (const [id, s] of Object.entries(SCENES)) {
    assert.ok(s.lines.length >= 2 && s.lines.length <= 13, id); for (const l of s.lines) {
      const o = Array.isArray(l) ? l[2] ?? {} : {}, texts = Array.isArray(l) ? [l[1]] : [l.ask, l.a[0], l.a[2], l.b[0], l.b[2]], who = Array.isArray(l) ? [l[0]] : [l.a[1], l.b[1]];
      for (const t of texts) { assert.ok(t.length > 1 && t.length <= 230, `${id}: ${t}`); for (const m of t.match(/\{\w+\}/g) ?? []) assert.ok(['{p1}', '{buddy}'].includes(m), m); assert.doesNotMatch(t, /—|–/); }
      for (const w of who) assert.ok(w in CAST || ['p1', 'buddy', 'p3', 'p4', 'radio', 'narrator'].includes(w), `${id}: ${w}`); if (o.if) assert.ok(keys.has(o.if[0]), id); if (who[0] === 'p3') assert.equal(o.crew, 3); if (who[0] === 'p4') assert.equal(o.crew, 4);
      if (o.gone || o.look) assert.ok((o.gone ?? o.look) in s.cast || o.stage || s.lines.some((x) => x[2]?.stage), id);
    }
  }
  assert.equal(CHAPTERS.length, 10); for (const L of C.LEAGUES) { assert.ok(RADIO[L.id].length >= 8); for (const e of L.events) assert.ok(WHY[e.id], e.id); }
});
test('the cast is the same in every playthrough, and wears things that exist', () => {
  for (const [k, c] of Object.entries(CAST)) { const F = c.look.form, G = cleanForm(F); assert.deepEqual(Object.keys(G).sort(), Object.keys(F).sort(), k); for (const q in F) if (typeof F[q] === 'number') assert.ok(Math.abs(F[q]) <= 1, `${k} ${q}`); else assert.equal(G[q], F[q], `${k} ${q}`); /* the creator's limits are for birds people make: an owl may look like an owl */ for (const slot of Object.keys(COSMETICS.items)) assert.ok(COSMETICS.items[slot].some((i) => i.id === c.look[slot]), `${k} ${slot} ${c.look[slot]}`); resolveLook(c.look); }
  C.LEAGUES.forEach((L, li) => { const s = newSave(); C.startEvent(s, `${L.id}-boss`); const one = copy(s.active.field); C.startEvent(s, `${L.id}-boss`); assert.deepEqual(one, copy(s.active.field)); assert.equal(one[0].name, CAST[BOSS[L.id]].name); assert.deepEqual(C.currentRace(s).entrants[0].look.form, C.bossOf(li).look.form); });
});
test('rivals are generated: names and faces differ within a race and between races', () => {
  const names = new Set(), faces = new Set(); let n = 0; for (let i = 0; i < 300; i++) { const f = C.makeField(`T${i}`, 11, i % 10, { avoid: ['Jeans'] }); assert.equal(new Set(f.map((x) => x.name.split(' ')[0])).size, 11); for (const x of f) { n++; names.add(x.name); faces.add(JSON.stringify(x.look.form)); assert.ok(x.name.length <= 18); assert.deepEqual(cleanForm(x.look.form), x.look.form); } }
  assert.ok(names.size > n * 0.85, `${names.size} of ${n}`); assert.equal(faces.size, n); assert.deepEqual(C.makeField('same', 8, 1), C.makeField('same', 8, 1));
});
test('following the pointer plays the whole story once, in order', () => {
  for (const opts of [{}, { sides: true }, { lose: true }, { sides: true, lose: true }]) for (let k = 0; k < 40; k++) {
    const save = newSave(); save.crew = 1 + (k % 4); const { log, cribs, n } = campaign(save, opts); assert.ok(n < 130); const once = log.filter((x) => x !== 'crib.again'); assert.equal(new Set(once).size, once.length, 'no scene twice'); assert.equal(cribs, S.NIGHTS.length, 'the game nights always come');
    const at = (x) => { const i = log.indexOf(x); assert.ok(i >= 0, x); return i; }; let last = -1; for (const x of ['prologue', 'pond.cup1', 'pond.cup2', 'pond.boss.pre', 'pond.boss.won', 'marsh.arrive', 'marsh.cup2', 'marsh.boss.won', 'lagoon.arrive', 'lagoon.nana', 'lagoon.boss.won', 'world.arrive', 'world.boss.won', 'world.radio', 'apex.arrive', 'apex.boss.pre', 'apex.boss.won', 'epilogue', 'ticket', 'motel.arrive', 'motel.boss.won', 'front.arrive', 'front.boss.won', 'city.arrive', 'city.boss.won', 'light.arrive', 'light.cup2', 'light.boss.won', 'edge.arrive', 'edge.boss.pre', 'edge.boss.won', 'finish', 'homecoming']) { assert.ok(at(x) > last, x); last = at(x); }
    assert.ok(at('crib.in') > at('pond.boss.won')); assert.equal(log.includes('crib.clue') ? 1 : 0, 1 - (log.includes('crib.known') ? 1 : 0)); if (log.includes('crib.clue')) assert.ok(at('crib.clue') < at('world.radio')); if (opts.lose) assert.ok(at('marsh.boss.lost') < at('marsh.boss.won')); if (opts.sides) assert.ok(at('marsh.drift') < at('marsh.boss.won'));
  }
});
test('the game night is always the night before a big race, and never while Pickles is stuck at Joan\'s', () => { for (const sides of [false, true]) { const { log } = campaign(newSave(), { sides }), at = log.flatMap((x, i) => (/^crib\.(in|again)$/.test(x) ? [i] : [])); assert.deepEqual(at.map((i) => log.slice(i).find((x) => x.endsWith('.boss.pre'))), S.NIGHTS.map((li) => `${C.LEAGUES[li].id}.boss.pre`)); for (const i of at) assert.ok(!log.slice(0, i).includes(log.slice(i).find((x) => x.endsWith('.boss.pre'))) && log[i - 1].endsWith('.cup2')); } });
test('every scene says where you are and why, who is talking, and gives nothing away', () => {
  for (const id of Object.keys(SCENES)) { if (id.startsWith('atlas.')) continue; /* Marguerite tells those herself: atlas.test.mjs */ const b = before(id); assert.ok(b && b[0].length <= 45 && b[1].length >= 40 && b[1].length <= 245, id); assert.ok(!AFTER[id] || AFTER[id].length <= 260, id); } for (const id of [...Object.keys(BEFORE), ...Object.keys(AFTER)]) assert.ok(SCENES[id], id); assert.equal(RECAP.length, 10);
  for (const t of [...Object.values(BEFORE).flat(), ...Object.values(AFTER), ...RECAP, ...Object.values(ROLES).flat(2)]) { assert.doesNotMatch(t, /\u2014|\u2013/); for (const m of t.match(/\{\w+\}/g) ?? []) assert.ok(['{p1}', '{buddy}', '{rival}'].includes(m), m); } for (const list of Object.values(ROLES)) for (const [id, t] of list) { assert.ok(!id || SCENES[id], id); assert.ok(t.length <= 60); }
  const { log } = campaign(newSave(), { sides: true }), secrets = [[/Al .*(was|is) Tony|Tony.* alive/, 'world.boss.won'], [/Phoenix/, 'world.arrive'], [/\bmother\b/, 'motel.boss.pre'], [/\bMae\b/, 'city.boss.pre'], [/\bLou\b/, 'city.boss.pre'], [/Sunny/, 'epilogue'], [/Tony/, 'pond.boss.won']], at = (x) => log.indexOf(x);
  for (const id of log) if (!id.startsWith('crib')) for (const t of [BEFORE[id][1], AFTER[id] ?? '']) for (const [re, last] of secrets) if (re.test(t)) assert.ok(at(id) > at(last), `${id} gives away ${re}`);
  const s = newSave(); s.players[0].name = 'Jeans'; const seen = []; for (const id of ['prologue', 'world.cup2']) seen.push(...S.toldOf(s, id)); assert.equal(seen[0][2].card, true); assert.match(S.fill(s, seen[0][1]), /^Oh! Hello there\. Yes, you, with the controller/); assert.equal(S.roleIn(s, 'al'), 'The late-night radio host'); S.markSeen(s, 'world.radio'); assert.match(S.roleIn(s, 'al'), /coach/); assert.deepEqual(S.recap(s), []); const done = newSave(); campaign(done); assert.equal(S.recap(done).length, 10); assert.ok(S.recap(done).every((c) => !/\{/.test(c.text)));
});
test('side events after the boss wait in the codec and interrupt nothing; losing a race never blocks anything', () => {
  const s = newSave(); campaign(s); assert.deepEqual(S.due(s), ['atlas.start'], 'and then Marguerite unrolls her map'); S.markSeen(s, 'atlas.start'); finish(s, 'marsh-drift', 1); assert.deepEqual(S.due(s), []); assert.ok(S.isEarlier(s, 'marsh.drift')); assert.equal(S.tuckAway(s).length, 1); assert.ok(S.album(s)[1].scenes.some((x) => x.id === 'marsh.drift')); assert.deepEqual(S.tuckAway(s), []); assert.ok(!S.isEarlier(s, 'marsh.boss.won')); assert.equal(S.nextStep(s).act, 'done');
  const t = newSave(); S.markSeen(t, 'prologue'); for (let i = 0; i < 5; i++) { finish(t, 'pond-cup1', 7); assert.deepEqual(S.due(t), []); } assert.equal(S.nextStep(t).id, 'pond-cup1');
});
test('saves: progress survives, nonsense does not, and old saves are asked first', () => {
  const s = newSave(); campaign(s); s.story.picks.greg = 'a'; assert.deepEqual(normalise(copy(s)).story, s.story);
  const bad = copy(s); bad.story = { seen: { nope: 1, prologue: 1 }, picks: { greg: 'zzz' }, night: -4, pending: '__proto__' }; assert.deepEqual(normalise(bad).story, { seen: { prologue: 1 }, picks: {}, night: null, pending: null, noel: null });
  const old = copy(newSave()); delete old.story; const o = normalise(old); assert.equal(S.needsCatchUp(o), false); assert.deepEqual(S.due(o), ['prologue']);
  old.events = { 'pond-cup1': { runs: 1, best: 1 }, 'pond-cup2': { runs: 1, best: 3 }, 'pond-boss': { runs: 1, best: 1, won: true }, 'marsh-cup1': { runs: 1, best: 2 } }; const v = normalise(old); assert.ok(S.needsCatchUp(v)); assert.deepEqual(S.backlog(v), ['prologue', 'pond.cup2', 'pond.boss.won', 'marsh.arrive']); S.catchUp(v); assert.deepEqual(S.due(v), []); assert.equal(S.needsCatchUp(v), false); assert.equal(S.nextStep(v).id, 'marsh-cup2');
});
test('the buddy is player 2 when there is one, and shares a team in the crib match', () => {
  const s = newSave(); s.players[0].name = 'Jeans'; s.players[1].name = 'Mango'; assert.equal(S.nameOf(s, 'buddy'), 'Pickles'); assert.equal(S.fill(s, 'Hi {buddy} and {p1}'), 'Hi Pickles and Jeans'); s.crew = 2; assert.equal(S.nameOf(s, 'buddy'), 'Mango');
  assert.equal(S.nameOf(s, 'al'), 'Al Batross'); S.markSeen(s, 'world.radio'); assert.equal(S.nameOf(s, 'al'), 'Tony Squawk');
  for (let crew = 1; crew <= 4; crew++) { s.crew = crew; const { field } = cribMatch(s); assert.equal(field.length, 12); assert.equal(new Set(field.map((e) => e.key)).size, 12); assert.equal(new Set(field.map((e) => e.name)).size, 12); field.forEach((e, i) => { if (e.human >= 0) assert.equal(i % 2, 0); }); assert.equal(field.filter((e) => e.human >= 0).length, crew); assert.equal(field.some((e) => e.key === 'PICKLES'), crew === 1); }
});

/** The page itself needs a browser, so what things.js offers is read from its source. */
const keysIn = (f, pad) => [...readFileSync(new URL(`../src/story/${f}.js`, import.meta.url), 'utf8').matchAll(new RegExp(`^ {${pad}}([a-z0-9]+): (?:\\{|portrait\\()`, 'gm'))].map((m) => m[1]), shown = [...keysIn('things', 2), ...keysIn('roadThings', 4), ...keysIn('atlasThings', 4)];
const showOf = (l) => (Array.isArray(l) ? l[2]?.show ?? (l[0] === 'radio' ? 'radio' : undefined) : l.show);
test('every company, place and object is shown the first time a scene brings it up', () => {
  const used = new Set(Object.values(SCENES).flatMap((s) => s.lines.map(showOf)).filter(Boolean)); assert.ok(shown.length >= 45); assert.deepEqual([...used].filter((k) => !shown.includes(k)), []); assert.deepEqual(shown.filter((k) => !used.has(k)), []);
  const about = { Everglow: ['everglow', 'letter', 'logo', 'pipe', 'hq', 'chair', 'drain'], 'Pond Key': ['key'], stakes: ['stakes'], Groove: ['groove'], Mirrorball: ['mirrorball'], 'Beak Ops': ['beakops', 'scores'], 'Reel nineteen': ['reel'], 'postmark': ['stamp'], 'espresso machine': ['espresso'], Reedmouth: ['stamp', 'reedmouth'] };
  const met = new Set(); for (const id of ['prologue', ...Object.keys(SCENES).filter((k) => k !== 'prologue')]) for (const l of SCENES[id].lines) for (const [word, things] of Object.entries(about)) if (Array.isArray(l) && l[1].includes(word) && !met.has(word)) { met.add(word); assert.ok(things.includes(showOf(l)), `${id}: ${word} comes up and is not shown: ${l[1]}`); }
  assert.ok(met.size >= 8, [...met].join());
});
test('the first scene shows the radio, the stakes, the paper and the plan, in that order', () => {
  const list = SCENES.prologue.lines.map(showOf).filter(Boolean), at = ['radio', 'groove', 'stakes', 'everglow', 'drain', 'key', 'greg'].map((k) => list.indexOf(k)); assert.ok(at.every((n, i) => n >= 0 && (!i || n > at[i - 1])), list.join());
});
test('the codec holds every scene seen and says nothing about the rest', () => {
  const s = newSave(); assert.deepEqual(S.album(s), []); const all = Object.keys(SCENES), order = []; for (let i = 0; i < all.length; i++) {
    const id = all[(i * 17) % all.length]; if (order.includes(id)) continue; S.markSeen(s, id); order.push(id); const pages = S.album(s), ids = pages.flatMap((p) => p.scenes.map((x) => x.id)); assert.deepEqual([...ids].sort(), [...order].sort()); assert.ok(pages.every((p) => p.scenes.length && p.scenes.every((x) => x.name && Object.keys(x).join() === 'id,name')));
  }
  for (const id of all) S.markSeen(s, id); assert.equal(S.album(s).flatMap((p) => p.scenes).length, all.length); assert.equal(S.album(s)[0].scenes[0].id, 'prologue');
  const one = newSave(); S.markSeen(one, 'prologue'); const text = JSON.stringify(S.album(one)); for (const word of ['Greg wins', 'beaten', 'Marsh', 'Phoenix', 'not seen', 'Morning']) assert.ok(!text.includes(word), word);
});

test('the storyteller talks to the player, never to anybody in the scene', () => {
  const L = tellerLines(); assert.equal(new Set(L.map((l) => l[1])).size, L.length); for (const [who, t] of L) { assert.equal(who, TELLER); assert.doesNotMatch(t, /\{|\byou are a\b|LittleBig/i, 'one recording has to fit everybody'); assert.ok(t.length < 260); }
  const s = newSave(); for (const id of Object.keys(BEFORE)) assert.equal(S.toldOf(s, id)[0][0], TELLER, id); assert.ok(!Object.keys(CAST).includes(TELLER), 'he is not in the cast of any scene');
});
