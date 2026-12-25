// The Fibbing Parlor: the pool of tasks, whole evenings with computers, phones and controllers, and above all that nobody learns who the faker is before it is time.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { voiceLines } from './voice-lines.js';
import { PartySim } from '../src/party/PartySim.js';
import { createFolk, readDrawing, readPhone } from '../src/party/phones.js';
import { KINDS, KIND_IDS, TWISTS, enough, kindsFor, toldTo, strange } from '../src/party/fake.js';
import { BANK, FACES, POSES } from '../src/party/fakeBank.js';
import { cue, fakeLines, SAID } from '../src/party/fakeTalk.js';
import { GAMES } from '../src/party/games.js';
import { armsFor } from '../src/party/cup.js';
import { SETUPS, setupPick, setupRows } from '../src/party/setups.js';

const birds = (n, more = () => ({})) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `B${i}`, human: -1, ...more(i) })), start = (list, seed = 'T', parlor = {}) => new PartySim('who', list, { seed, skill: 0.5, extra: { parlor: { how: 'bird', cases: 3, chat: 45, odd: false, ...parlor } } });
const clean = (s) => { s.birds.forEach((b) => { b.events.length = 0; }); s.marks.length = 0; }, on = (s, f, inputs = () => [], max = 60 * 2400) => { for (let i = 0; i < max; i++) { if (f(s)) return true; s.step(inputs(s)); clean(s); } return false; };

test('hundreds of tasks, each once, and every one says what an ordinary bird would answer', () => {
  assert.deepEqual(Object.keys(BANK).sort(), [...KIND_IDS].sort()); assert.ok(Object.values(BANK).flat().length >= 590); const top = { wing: [0, 9], toes: [0, 5], rate: [1, 10], hold: [1, 10], fork: [0, 3] };
  for (const [k, L] of Object.entries(BANK)) { assert.ok(L.length >= 26, k); assert.equal(new Set(L.map(([t]) => t)).size, L.length, k); for (const [t, w, list] of L) { assert.ok(t.length < 125 && !t.includes('|') && !/\d/.test(t) || t.includes('1977'), t); if (top[k]) assert.ok(w !== '' && +w >= top[k][0] && +w <= top[k][1], t); if (k === 'face' || k === 'pose') assert.ok(w && [...w].every((c) => (k === 'face' ? FACES : POSES)[c]), t); if (k === 'beak') assert.ok(['', 'me', 'left', 'right', 'next', 'lead', 'last'].includes(w), t); if (k === 'fork') assert.equal(new Set(list).size, 4, t); if (k === 'word') assert.equal(new Set(w).size, 12, t); } }
});
test('computers play whole evenings, with every kind and every surprise, and the faker is caught about as often as makes it exciting', () => {
  const kinds = new Set(), twists = new Set(); let cases = 0, away = 0;
  for (let g = 0; g < 14; g++) { const n = 3 + (g % 4), s = start(birds(n), `E${g}`, { cases: 8, odd: true }); let was = '';
    assert.ok(on(s, () => { if (s.stage !== was) { was = s.stage; kinds.add(s.kind); twists.add(s.twist); if (was === 'tell') { assert.ok(s.birds.every((b) => b.ans), s.kind); assert.ok(strange(s, s.birds[0]) >= -0.5); } if (was === 'unmask') { cases++; if (s.loose.length) away++; } } return s.phase === 'done'; }), `evening ${g} ends`); assert.equal(s.at, 8); assert.ok(s.birds.every((b) => b.score >= 0 && Number.isFinite(b.score))); assert.ok(s.prizes.length >= 1); }
  for (const k of KIND_IDS.filter((q) => !KINDS[q].phones && !KINDS[q].room)) assert.ok(kinds.has(k), k); for (const t of Object.keys(TWISTS)) if (t !== 'quiet') assert.ok(twists.has(t), t); assert.ok(away / cases > 0.12 && away / cases < 0.6, `${away} of ${cases}`);
});
test('a player with a controller and computers reads the card alone, and can answer every kind', () => {
  for (const [k, inp, want] of [['wing', { taps: [2] }, 1], ['fork', { taps: [3] }, 3], ['face', { taps: [0] }, 0], ['pose', { taps: [1] }, 1]]) { const s = start(birds(4, (i) => (i ? {} : { human: 0 })), `P${k}`); assert.ok(on(s, () => s.stage === 'choose')); s.offer = [k]; s.cur = 0; assert.ok(on(s, () => s.stage === 'card')); assert.equal(s.deal, null); for (let i = 0; i < 40; i++) s.step([]); s.step([inp]); assert.equal(s.birds[0].ans.v, want, k); }
  const s = start(birds(4, (i) => (i ? {} : { human: 0 })), 'Pn'); on(s, () => s.stage === 'choose'); s.offer = ['toes']; on(s, () => s.stage === 'card'); for (let i = 0; i < 40; i++) s.step([]); for (let n = 0; n < 3; n++) { for (let i = 0; i < 6; i++) s.step([{ jump: true }]); for (let i = 0; i < 6; i++) s.step([{}]); } for (let i = 0; i < 140; i++) s.step([{}]); assert.equal(s.birds[0].ans.v, 3);
  on(s, () => s.stage === 'talk'); for (let i = 0; i < 30; i++) s.step([{}]); s.step([{ mx: 1, my: 0 }]); s.step([{}]); s.step([{ jump: true }]); assert.ok(s.birds[0].vote > 0);
});
test('several controllers on one screen: only somebody who knows the secret arrow can read a row', () => {
  let same = 0, n = 0; for (let g = 0; g < 40; g++) { const s = start(birds(4, (i) => ({ human: i })), `V${g}`); on(s, () => s.stage === 'arrow'); for (let i = 0; i < 30; i++) s.step([]); s.step([0, 1, 2, 3].map((a) => ({ taps: [a] }))); assert.ok(on(s, () => s.stage === 'card')); assert.equal(s.deal.list[s.deal.real].text, s.q.text);
    for (const b of s.birds) { const row = s.deal.rows[b.id]; assert.deepEqual([...row].sort(), [0, 1, 2, 3], 'every row holds all four'); assert.equal(row[b.arrow], s.fakers.includes(b.id) ? 3 : s.deal.real); n++; if (row[0] === 3) same++; } } assert.ok(same / n > 0.1 && same / n < 0.45, `${same / n}`);
});

const night = (n, { how = 'bird', cpus = 0, seed = 'N', ...more } = {}) => {
  const box = {}, folk = createFolk({ send: (id, t) => { box[id] = JSON.parse(t); }, now: () => 0 }); for (let i = 0; i < n; i++) folk.hear(i + 1, JSON.stringify({ t: 'hi', key: `phone000${i}`, name: `P${i}` })); const s = start([...folk.entrants(6), ...birds(cpus)], seed, { how, ...more }); folk.begin(s); let k = 0;
  const press = (id, what, v = 0, extra = {}) => folk.hear(id, JSON.stringify({ t: 'do', do: what, v, n: ++k, k: box[id].k, ms: 0, ...extra })), step = () => { s.step(folk.inputs([], s)); clean(s); folk.frame(s, 'play'); };
  /** Somebody on every phone who presses whatever is offered. */
  const act = (id) => { const v = box[id]; if (!v?.can) return; if (v.can === 'got') press(id, 'buzz'); else if (v.can === 'num') press(id, 'num', v.nums[(id + s.task) % v.nums.length][1]); else if (v.can === 'hold') press(id, 'num', 20 + id * 9); else if (v.can === 'write') press(id, 'text', 0, { x: `word ${id}` }); else if (v.can === 'draw') press(id, 'draw', 0, { d: [[0, 10, 10, 200, 90], [1, 50, 60]] }); else if (v.can === 'list' && !(v.stay && v.on >= 0)) press(id, 'cell', v.ids ? v.ids[(id + s.task) % v.ids.length] : (id + s.at) % v.list.length); };
  return { s, box, folk, press, step, act, until: (f, max = 60 * 1500) => { for (let i = 0; i < max; i++) { if (f()) return true; step(); } return false; }, play(f, max = 60 * 1500) { for (let i = 0; i < max; i++) { if (f?.()) return true; step(); if (i % 40 === 0) for (let id = 1; id <= n; id++) act(id); } return s.phase === 'done'; } };
};
test('phones play everything, for real and by flamingo, and every kind turns up', () => {
  const seen = new Set(), stages = new Set(); for (const [n, how, seed] of [[3, 'room', 'a'], [6, 'room', 'b'], [4, 'bird', 'c'], [5, 'bird', 'd']]) { const N = night(n, { how, seed, cases: 8, odd: true }); assert.equal(N.s.birds.length, n); assert.ok(N.play(() => { seen.add(N.s.kind); stages.add(N.s.stage); return N.s.phase === 'done'; }), `${n} ${how}`); assert.equal(N.box[1].st, 'over'); }
  for (const k of KIND_IDS) assert.ok(seen.has(k), k); for (const t of ['verdict', 'unmask', 'table', 'prizes']) assert.ok(stages.has(t), t);
});
test('no phone tells its owner who the faker is, and a faker\'s card has the same shape as every other', () => {
  for (const kind of KIND_IDS) for (const seed of ['x', 'y']) {
    const N = night(4, { how: 'room', seed: seed + kind }); assert.ok(N.play(() => N.s.stage === 'choose')); N.s.offer = [kind]; N.press(N.s.boss + 1, 'cell', 0); assert.ok(N.until(() => N.s.stage === 'card'), kind); N.step(); const f = N.s.fakers[0]; let cards = 0;
    for (const b of N.s.birds) { const v = N.box[b.id + 1], t = JSON.stringify(v); assert.equal(/you are the faker/i.test(t), b.id === f, kind); if (b.id === f) { assert.ok(kind === 'draw' || kind === 'word' || !t.includes(JSON.stringify(N.s.q.text).slice(1, -1)), `${kind}: the faker is not told the task`); if (kind === 'word') assert.equal(v.on, -1); if (kind === 'draw') assert.ok(!t.includes(N.s.q.text)); if (kind === 'fork') assert.ok(!t.includes(N.s.q.four[1])); } const honest = N.box[N.s.birds.find((o) => o.id !== f).id + 1]; assert.deepEqual([Object.keys(v).sort().join(), v.can, v.say, v.nums?.length, v.words?.length], [Object.keys(honest).sort().join(), honest.can, honest.say, honest.nums?.length, honest.words?.length], kind); cards++; } assert.equal(cards, 4);
    N.until(() => N.s.stage === 'talk'); for (const b of N.s.birds) assert.ok(!/you are the faker|"fake/i.test(JSON.stringify(N.box[b.id + 1])));
  }
});
test('the vote: everybody but one is enough, the caught word-faker gets one guess, an uncaught one is paid', () => {
  assert.deepEqual([3, 4, 5, 6].map((n) => enough({ birds: Array(n) })), [2, 3, 3, 4]); const N = night(4, { how: 'bird', seed: 'w' }), { s } = N; N.play(() => s.stage === 'choose'); s.offer = ['word']; N.press(s.boss + 1, 'cell', 0); N.until(() => s.stage === 'card'); N.step(); for (let i = 1; i < 5; i++) N.press(i, 'text', 0, { x: 'clue' }); N.until(() => s.stage === 'talk'); N.step(); const f = s.fakers[0];
  for (let i = 0; i < 4; i++) N.press(i + 1, 'cell', i === f ? (f + 1) % 4 : f); assert.ok(N.until(() => s.stage === 'verdict')); assert.equal(s.pick, f); assert.ok(s.right); assert.ok(N.until(() => s.stage === 'steal')); N.step(); N.press(((f + 1) % 4) + 1, 'cell', s.q.at); N.step(); assert.equal(s.stage, 'steal', 'only the faker may guess'); N.press(f + 1, 'cell', s.q.at); N.step(); assert.equal(s.stolen, s.q.at); assert.ok(s.gain[f] >= 500); assert.ok(N.until(() => s.stage === 'unmask')); assert.ok(s.birds[f].score >= 500);
  const M = night(3, { seed: 'v' }); M.play(() => M.s.stage === 'talk'); const g = M.s.fakers[0]; for (const b of M.s.birds) b.vote = (b.id + 1) % 3; assert.ok(M.until(() => M.s.stage === 'verdict')); assert.equal(M.s.pick, -1); assert.equal(M.s.gain[g], 200);
  const s2 = start(birds(3, (i) => ({ human: i })), 'nobody'); s2.step([]); assert.ok(!kindsFor(s2).some((k) => KINDS[k].phones)); assert.ok(on(s2, () => s2.phase === 'done'), 'an evening nobody plays still ends');
});
test('what a phone writes and draws is checked', () => {
  const d = (x) => readPhone(JSON.stringify({ t: 'do', n: 1, k: 1, ...x })); assert.equal(d({ do: 'text', x: ' hello \u0007  there ' }).x, 'hello there'); assert.equal(d({ do: 'text', x: 'x'.repeat(99) }).x.length, 40); for (const x of ['', '   ', undefined]) assert.equal(d({ do: 'text', x }), null); assert.equal(d({ do: 'num', v: 120 }).v, 120); assert.equal(d({ do: 'num', v: 121 }), null);
  assert.ok(d({ do: 'draw', d: [[0, 1, 2, 3, 4]] })); for (const bad of [undefined, [], 'x', [[0]], [[0, 1]], [[9, 1, 1]], [[0, 1, 256]], [[0, 1.5, 2]], [[0, -1, 2]], [[0, 1, 2, 3]], Array(91).fill([0, 1, 1]), [[0, ...Array(1802).fill(5)]], [{ length: 3 }]]) assert.equal(readDrawing(bad), null, JSON.stringify(bad)?.slice(0, 40)); assert.ok(JSON.stringify([[0, ...Array(1800).fill(255)]]).length < 20000);
});
test('the menu: the parlor when somebody picks it, lamps and a fox in a party mix', () => {
  assert.equal(armsFor('who', 'x'), undefined); assert.equal(GAMES.who.variant(undefined).view, undefined); const arms = armsFor('who', 'x', { ...SETUPS.who.start }); assert.ok(GAMES.who.variant(arms).view); assert.equal(GAMES.who.variant(armsFor('who', 'x', { ...SETUPS.who.start, play: 'lamps' })).view, undefined);
  const P = {}; for (const k of ['play', 'how', 'cases', 'chat', 'odd']) { const pick = setupPick(P, 'who', k, 1); assert.ok(pick.title); for (const [v] of pick.rows()) { pick.set(v); assert.equal(pick.now(), v, k); } } P.who = { ...SETUPS.who.start, cases: 77 }; setupRows(P, 'who', 1); assert.equal(P.who.cases, 3);
});
test('the Baroness has a line for every moment and reads every task she can', () => {
  const L = fakeLines(); assert.equal(new Set(L.map((l) => l.join('|'))).size, L.length); assert.ok(L.length > 620); for (const [v, t] of L) { assert.ok(['x-baroness', 'x-tuck'].includes(v)); assert.ok(!/\d/.test(t) || t.includes('1977'), t); } const all = new Set(L.map((l) => l.join('|'))), s = start(birds(5), 'talk', { odd: true, cases: 8 }); let was = -1; assert.ok(on(s, () => { if (s.no !== was) { was = s.no; for (const l of cue(s, (k) => { assert.ok(SAID[k], k); return SAID[k][0]; }) ?? []) assert.ok(all.has(l.join('|')), l.join('|')); } return s.phase === 'done'; }));
});
test('the Baroness and Tuck come recorded, every word of theirs', () => { const have = new Set(JSON.parse(fs.readFileSync(new URL('../data/voice/list.json', import.meta.url), 'utf8'))), L = voiceLines().filter((l) => ['x-baroness', 'x-tuck'].includes(l.voice)); assert.equal(L.length, fakeLines().length); assert.deepEqual(L.filter((l) => !have.has(l.id)).map((l) => l.text), []); });
