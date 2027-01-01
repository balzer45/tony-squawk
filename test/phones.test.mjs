// Phones as buzzers: what they may send, whose bird is whose, a whole show played from phones, and the door they come through.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { AWAY, NAME, createFolk, readPhone } from '../src/party/phones.js';
import { lineup, newCup, finishGame } from '../src/party/cup.js';
import { PartySim } from '../src/party/PartySim.js';
import { humanEntrant } from '../src/game/Campaign.js';
import { newSave } from '../src/game/Save.js';
import { RACKS, cleanOutfit, looks, putOn, wearing } from '../src/party/closet.js';
import { qr } from '../src/ui/qr.js';

const show = (names, { screen = true, len = 'short' } = {}) => {
  const box = {}, clock = { t: 0 }, dropped = [], folk = createFolk({ send: (id, t) => { box[id] = JSON.parse(t); }, drop: (id) => dropped.push(id), now: () => clock.t });
  names.forEach((name, i) => folk.hear(i + 1, JSON.stringify({ t: 'hi', key: `phone000${i}`, name })));
  const save = newSave(), cup = newCup(save, { players: 1, level: 1, own: true, arms: { show: { len, how: 'buzz', topic: 'all' } } }, ['quiz'], 'PHONES'), us = screen ? [] : [humanEntrant(save, 0)], field = lineup(save, cup, [...us, ...folk.entrants(6 - us.length, us.map((e) => e.name))]);
  const sim = new PartySim('quiz', field, { seed: 'PHONES', extra: cup.rules.arms }); folk.begin(sim); let n = 0;
  const press = (id, what, v = 0, more = {}) => folk.hear(id, JSON.stringify({ t: 'do', do: what, v, n: ++n, k: box[id].k, ms: 0, ...more })), step = () => { sim.step(folk.inputs([], sim)); for (const b of sim.birds) b.events.length = 0; sim.marks.length = 0; clock.t += 1 / 60; folk.frame(sim, 'play'); };
  return { box, clock, dropped, folk, save, cup, field, sim, press, step, until: (f, max = 9000) => { for (let i = 0; i < max; i++) { if (f()) return true; step(); } return false; } };
};
test('nonsense from a phone is thrown away', () => {
  for (const m of ['', '{', 'null', '[]', '{"t":"hi"}', '{"t":"hi","key":"../../etc"}', '{"t":"do","do":"quit","n":1,"k":1}', '{"t":"do","do":"tap","n":1,"k":1,"v":-1}', '{"t":"do","do":"tap","n":1.5,"k":1,"v":0}', '{"t":"do","do":"cell","n":1,"k":1,"v":99}']) assert.equal(readPhone(m), null, m);
  assert.equal(readPhone('{"t":"hi","key":"abcdefgh","name":"A\\u0000 very very very very very very very very very very long name"}').name, "A very very very very very very very very very v"); assert.ok(fs.readFileSync('phone.html', 'utf8').includes(`NAME = ${NAME},`), 'the phone allows as many letters as the game keeps'); assert.equal(readPhone('{"t":"do","do":"buzz","n":1,"k":1,"ms":"x"}').ms, 0);
});
test('phones take the seats after the controllers, six birds at most, names never double', () => {
  const S = show(['Jeans', 'Ann', 'Ann'], { screen: false }); assert.equal(S.field.length, 6); assert.deepEqual(S.field.slice(1, 4).map((e) => e.human), [4, 5, 6]); assert.equal(new Set(S.field.map((e) => e.name)).size, 6);
  assert.equal(show(['A', 'B', 'C', 'D', 'E', 'F', 'G']).field.filter((e) => e.human >= 4).length, 6); assert.equal(show(['A'], { screen: false }).sim.locals().length, 1);
});
test('a whole show from two phones: buzz, answer, choose, wager, and nobody else is needed', () => {
  const S = show(['Ann', 'Bob']), seen = new Set(); let k = -1;
  assert.ok(S.until(() => { for (const id of [1, 2]) { const v = S.box[id]; if (!v || v.k === undefined || !v.can) continue; seen.add(`${v.st}:${v.can}`); assert.ok(v.can !== 'buzz' || v.ok === undefined || v.ok < 0, 'the answer never travels early'); if (v.can === 'buzz' && id === 1) S.press(1, 'buzz'); if (v.can === 'tap') S.press(id, 'tap', v.st === 'answer' ? S.sim.q.ok : 1); if (v.can === 'pick' && k !== v.k) { k = v.k; const c = v.board.findIndex(([, L]) => L.some(Boolean)); S.press(id, 'cell', c * 10 + v.board[c][1].findIndex(Boolean)); } } return S.sim.phase === 'done'; }, 60000));
  for (const s of ['open:buzz', 'answer:tap', 'pick:pick', 'stakes:tap', 'last:tap']) assert.ok(seen.has(s), s); const [a, b] = S.sim.birds; assert.ok(a.score > b.score, `${a.score} ${b.score}`); assert.equal(S.box[1].st, 'over');
  const bucks = S.save.players.map((p) => p.bucks), R = finishGame(S.save, S.cup, S.sim, S.field); assert.ok(R.rows.some((r) => r.name === 'Ann' && r.points > 0)); assert.deepEqual(S.save.players.map((p) => p.bucks), bucks, 'phones have no purse here');
});
test('the faster thumb wins even on slower Wi-Fi, an early buzz locks, and old presses count for nothing', () => {
  const S = show(['Ann', 'Bob']); S.sim.birds.slice(2).forEach((b) => { b.human = 9; }); assert.ok(S.until(() => S.box[1]?.st === 'read')); const k = S.box[1].k; S.press(1, 'buzz'); S.step(); assert.equal(S.box[1].say, 'Wait for the light'); assert.ok(S.sim.birds[0].lock > 0);
  assert.ok(S.until(() => S.box[1].st === 'open' && S.box[1].can === 'buzz')); for (let i = 0; i < 24; i++) S.step(); S.press(2, 'buzz', 0, { ms: 380 }); for (let i = 0; i < 6; i++) S.step(); S.press(1, 'buzz', 0, { ms: 250 }); assert.ok(S.until(() => S.sim.stage === 'answer')); assert.equal(S.sim.who, 0, 'Ann was quicker, her press came later');
  S.press(1, 'tap', S.sim.q.ok, { k }); S.step(); assert.equal(S.sim.stage, 'answer', 'meant for something else'); S.press(2, 'tap', S.sim.q.ok); S.step(); assert.equal(S.sim.stage, 'answer', 'not Bob\'s to answer');
});
test('a phone that goes to sleep comes back to its own bird; one that stays away leaves it to the computer', () => {
  const S = show(['Ann', 'Bob']); assert.ok(S.until(() => S.sim.phase === 'play')); S.folk.gone(1); for (let i = 0; i < 60; i++) S.step(); assert.equal(S.sim.birds[0].human, 4);
  for (let i = 0; i < 60 * (AWAY + 1) && S.sim.phase === 'play'; i++) S.step(); assert.equal(S.sim.birds[0].human, -1); S.folk.hear(7, JSON.stringify({ t: 'hi', key: 'phone0000', name: 'Ann' })); S.step(); assert.equal(S.sim.birds[0].human, 4); assert.equal(S.box[7].name, 'Ann');
  S.folk.hear(8, JSON.stringify({ t: 'hi', key: 'phone0000', name: 'Ann' })); assert.deepEqual(S.dropped, [7], 'the same phone twice: the newest counts'); S.folk.hear(9, JSON.stringify({ t: 'hi', key: 'latecomer', name: 'Zoe' })); S.step(); assert.match(S.box[9].say, /next one/);
});
test('the wardrobe: open between two games only, nonsense refused, and the bird of the next game wears it', () => {
  const S = show(['Ann']); let k = null; const seen = []; const F = createFolk({ send: (id, t) => { const m = JSON.parse(t); if (m.t === 'closet') k = m; }, dress: (p, b, slot, look) => seen.push([slot, look]), now: () => 0 }); F.hear(1, JSON.stringify({ t: 'hi', key: 'phone0000', name: 'Ann', outfit: { hat: 'octopus', shoes: '../x' } })); F.frame(null, 'menu'); F.hear(1, '{"t":"closet"}');
  assert.deepEqual(k.looks, looks()); assert.equal(k.on.hat, 'octopus'); assert.equal(seen[0][1].hat, 'octopus'); assert.notEqual(seen[0][1].shoes, '../x'); assert.ok(k.looks.length >= 30); assert.equal(new Set(k.looks.map((L) => L[0])).size, k.looks.length); for (const [name, color, o] of k.looks) { assert.ok(name.length < 22 && /^#/.test(color), name); assert.deepEqual(cleanOutfit(o), o); assert.deepEqual(Object.keys(o), RACKS); }
  F.hear(1, JSON.stringify({ t: 'wear', slot: 'palette', outfit: { hat: 'octopus', palette: 'mint' } })); assert.equal(seen.at(-1)[1].palette, 'mint'); assert.equal(F.entrants(4)[0].look.hat, 'octopus'); assert.equal(F.entrants(4)[0].look.palette, 'mint', 'and in the game after that');
  const n = seen.length; F.frame(null, 'play'); F.hear(1, JSON.stringify({ t: 'wear', slot: 'hat', outfit: {} })); assert.equal(seen.length, n, 'not in the middle of a game'); assert.equal(F.people[0].outfit.hat, 'octopus'); assert.equal(readPhone('{"t":"closet","slot":"trail"}').slot, null); assert.deepEqual(readPhone('{"t":"wear","slot":7,"outfit":{"hat":["octopus"],"trail":"x"}}'), { t: 'wear', outfit: {}, slot: 'palette' });
  const look = { palette: 'pink', form: { cBody: '#123456', neck: 1.2 } }; assert.equal(wearing(look).palette, ''); assert.deepEqual(putOn(look, { palette: 'mint' }).form, { neck: 1.2 }); assert.equal(look.form.cBody, '#123456'); assert.ok(S.sim);
});
test('the QR code is the right size and refuses what does not fit', () => {
  const M = qr('http://192.0.2.200:5198'); assert.equal(M.length, 29); assert.ok(M.flat().every((v) => v === 0 || v === 1));
  const C = qr('x'.repeat(49)); assert.equal(C.length, 33); assert.ok(C.flat().every((v) => v === 0 || v === 1));
  assert.equal(qr('x'.repeat(84)).length, 37); assert.equal(qr('x'.repeat(106)).length, 41);
  assert.equal(qr('x'.repeat(107)), null);
});

const free = () => new Promise((ok) => { const d = net.createServer().listen(0, '127.0.0.1', () => { const { port } = d.address(); d.close(() => ok(port)); }); }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { try { const v = await f(); if (v) return v; } catch { /* not yet */ } } throw new Error('waited too long'); };
const talk = (url, origin) => new Promise((ok) => { const w = new WebSocket(url, { headers: { origin } }), got = []; w.got = got; w.onmessage = (e) => got.push(e.data); w.onopen = () => ok(w); w.onerror = () => ok(null); });
test('the phones\' door has one page and nothing else, and shuts behind the host', async () => {
  const PORT = await free(), DOOR = await free(), p = spawn(process.execPath, ['server.mjs'], { cwd: fileURLToPath(new URL('..', import.meta.url)), env: { ...process.env, PORT: String(PORT), PHONE_PORT: String(DOOR), LAN_BIND: '127.0.0.1' }, stdio: 'ignore' }), door = `127.0.0.1:${DOOR}`, open = (headers) => fetch(`http://127.0.0.1:${PORT}/phones/open`, { method: 'POST', headers });
  try {
    await until(() => fetch(`http://127.0.0.1:${PORT}/`).then((r) => r.ok)); await assert.rejects(fetch(`http://${door}/`)); assert.equal((await open()).status, 403); const d = await (await open({ 'x-tony-squawk': 'lan' })).json(); assert.equal(d.port, DOOR);
    const host = await talk(`ws://127.0.0.1:${PORT}/phones/host?${d.token}`, `http://127.0.0.1:${PORT}`); assert.ok(host); assert.match(await (await fetch(`http://${door}/`)).text(), /Tony Squawk on your phone/);
    for (const path of ['/index.html', '/src/main.js', '/server.mjs', '/saves', '/speech', '/speech/files/small/tokenizer.json', '/about', '/%2e%2e/server.mjs', '/lan/open', '/phones/open']) assert.notEqual((await fetch(`http://${door}${path}`)).status, 200, path);
    assert.equal(await talk(`ws://${door}/join`, 'https://somewhere-else.example'), null); const phone = await talk(`ws://${door}/join`, `http://${door}`); assert.ok(phone); phone.send('hello'); await until(() => host.got.some((t) => /^\d+\|hello$/.test(t)));
    host.close(); await until(() => fetch(`http://${door}/`).then(() => false, () => true)); await until(() => phone.readyState >= 2);
  } finally { p.kill(); }
});
test('emoji: each counts as one letter, none is cut in two, and answers made of nothing else stay apart', async () => {
  const { letters, short } = await import('../src/net/crew.js'), { halves } = await import('../src/party/quizHUD.js'), odd = ['👨‍👩‍👧‍👦', '🏳️‍🌈', '👩🏽‍🚀', '🇺🇸', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', '1️⃣', '🦩'];
  for (const e of odd) { assert.equal(letters(e).length, 1, e); const hi = readPhone(JSON.stringify({ t: 'hi', key: 'abcdefgh', name: e.repeat(60) })); assert.equal(hi.name, e.repeat(NAME)); assert.equal(halves(e.repeat(20)).join(''), e.repeat(20)); assert.equal(readPhone(JSON.stringify({ t: 'do', do: 'text', n: 1, k: 1, x: `So ${e}!` })).x, `So ${e}!`); }
  assert.equal(short(`a${'\u0301'.repeat(500)}b`, 48), 'b', 'no towers of accents'); assert.deepEqual(halves('Grandma Rose of the Great Salt Lake'), ['Grandma Rose of the', 'Great Salt Lake']);
});
test('one pop for everybody who joins, none for a phone that was only gone for a moment', () => {
  const clock = { t: 0 }, pops = [], F = createFolk({ send: () => {}, joined: (p) => pops.push(p.name), now: () => clock.t }), hi = (id, key, name) => F.hear(id, JSON.stringify({ t: 'hi', key, name }));
  hi(1, 'phone0001', 'Ann'); hi(2, 'phone0002', 'Bo'); assert.deepEqual(pops, ['Ann', 'Bo']); hi(1, 'phone0001', 'Anna'); hi(3, 'phone0001', 'Anna'); assert.equal(pops.length, 2);
  F.gone(3); clock.t = 5; hi(4, 'phone0001', 'Anna'); assert.equal(pops.length, 2); F.gone(4); clock.t = 60; hi(5, 'phone0001', 'Anna'); assert.equal(pops.length, 3); F.hear(6, 'nonsense'); assert.equal(pops.length, 3);
});
test('a look belongs to one player at a time', () => {
  const clock = { t: 0 }, box = {}, F = createFolk({ send: (id, t) => { const m = JSON.parse(t); (box[id] ??= {})[m.t ?? 'view'] = m; }, now: () => clock.t }), [A, B, D] = looks(), hi = (id, outfit) => F.hear(id, JSON.stringify({ t: 'hi', key: `phone000${id}`, name: `P${id}`, outfit })), wear = (id, L) => F.hear(id, JSON.stringify({ t: 'wear', slot: 'palette', outfit: L[2] })), at = (i) => F.people[i].outfit, step = () => F.frame(null, 'menu');
  hi(1, A[2]); hi(2, B[2]); step(); F.hear(1, '{"t":"closet"}'); F.hear(2, '{"t":"closet"}'); assert.deepEqual(box[1].taken.taken, [B[0]]); assert.deepEqual(box[2].taken.taken, [A[0]]);
  wear(2, A); assert.deepEqual(at(1), B[2], 'refused'); assert.equal(box[2].taken.no, 'taken'); assert.deepEqual(box[2].taken.worn, B[2]); wear(2, B); assert.deepEqual(at(1), B[2], 'their own is always allowed');
  wear(1, D); step(); assert.deepEqual(box[2].taken.taken, [D[0]], 'the other phone hears of it'); wear(2, A); assert.deepEqual(at(1), A[2], 'free again');
  hi(3, A[2]); step(); assert.notDeepEqual(at(2), A[2], 'remembered from last time, but gone'); assert.match(box[3].view.say, new RegExp(`^${A[0]} is taken, so you are `)); assert.deepEqual(box[3].taken.worn, at(2)); assert.equal(new Set(F.people.map((p) => JSON.stringify(p.outfit))).size, 3);
  F.gone(2); clock.t = 5; wear(1, A); assert.deepEqual(at(0), D[2], 'kept for somebody whose phone slept for a moment'); clock.t = 5 + AWAY; wear(1, A); assert.deepEqual(at(0), A[2], 'given away once they have left');
  for (let i = 4; i < 10; i++) hi(i, A[2]); assert.equal(new Set(F.people.filter((p) => p.id !== null).map((p) => JSON.stringify(p.outfit))).size, 8, 'everybody is different');
});
