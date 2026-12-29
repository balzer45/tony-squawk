// Custom Mingo Kingdom trivia packs: CSV parsing, auto-sorting into 6 lands, full game play, live/pre-baked voice routing, and pack storage.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { TEMPLATE_CSV, buildPack, clearPacks, clipKey, getPack, landsFor, parseTriviaCSV, registerPack, unregisterPack } from '../src/party/customPack.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf } from '../src/party/setups.js';
import { createTalk } from '../src/party/quizTalk.js';
import { createSaves } from '../saves.mjs';
import { packLines, writePackFiles } from '../tools/kingdom-pack.mjs';

test('parses standard CSV, Option A-D CSV, quoted fields, and rejects malformed rows', () => {
  const std = parseTriviaCSV(TEMPLATE_CSV);
  assert.equal(std.bad.length, 0);
  assert.equal(std.rows.length, 18);

  const optCsv = [
    'Category,Question,Option A,Option B,Option C,Option D,Answer',
    'History,"In 1969, who walked on the Moon first?",Buzz Aldrin,Neil Armstrong,Michael Collins,Yuri Gagarin,B',
    'Science,What is H2O?,Water,Helium,Oxygen,Hydrogen,Water',
    'Bad,Missing choices,Only one,,,,A',
    'Bad,Duplicate options,Same,Same,Other,Third,A',
  ].join('\n');
  const opt = parseTriviaCSV(optCsv);
  assert.equal(opt.rows.length, 2);
  assert.equal(opt.rows[0].a, 'Neil Armstrong');
  assert.deepEqual(opt.rows[0].wrong, ['Buzz Aldrin', 'Michael Collins', 'Yuri Gagarin']);
  assert.equal(opt.rows[1].a, 'Water');
  assert.equal(opt.bad.length, 2);
});

test('auto-sorts 6, fewer than 6, and more than 6 categories onto Mingo Kingdom 6 lands', () => {
  const { pack: p6 } = buildPack('Template Pack', TEMPLATE_CSV);
  assert.equal(p6.lands.length, 6);
  assert.equal(p6.categories.length, 6);
  assert.deepEqual(p6.lands.map((l) => l[0]), ['Space', 'Movies', 'Music', 'Food', 'Animals', 'Geography']);
  assert.ok(p6.decks.every((d) => d.length === 3));

  const csv3 = [
    'Category,Question,Correct Answer,Wrong 1,Wrong 2,Wrong 3',
    'Cats,Q1?,A1,W1,W2,W3',
    'Dogs,Q2?,A2,W1,W2,W3',
    'Birds,Q3?,A3,W1,W2,W3',
  ].join('\n');
  const { pack: p3 } = buildPack('Pets', csv3);
  assert.equal(p3.lands.length, 6);
  assert.ok(p3.decks.every((d) => d.length >= 1));

  const csv9 = ['Category,Question,Correct Answer,Wrong 1,Wrong 2,Wrong 3', ...Array.from({ length: 9 }, (_, i) => `Cat${i + 1},Question ${i + 1}?,Right ${i + 1},W1,W2,W3`)].join('\n');
  const { pack: p9 } = buildPack('Nine', csv9);
  assert.equal(p9.lands.length, 6);
  assert.equal(p9.count, 9);
  const sizes = p9.decks.map((d) => d.length);
  assert.equal(sizes.reduce((a, b) => a + b, 0), 9);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `balanced bins: ${sizes}`);
});

test('a full Mingo Kingdom game runs cleanly with a custom CSV pack and updates setups', () => {
  clearPacks();
  const { pack } = buildPack('Family Night.csv', TEMPLATE_CSV);
  registerPack(pack);
  try {
    const S = SETUPS.kingdom, o = setupOf({}, 'kingdom');
    const setChoices = S.list(o, 'set').map(([id]) => id);
    assert.ok(setChoices.includes(pack.id));
    o.set = pack.id;
    assert.ok(S.ok(o));
    const extra = S.extra(o);
    assert.equal(extra.trip.pack.id, pack.id);
    assert.equal(landsFor(extra.trip)[0][0], 'Space');

    const g = new PartySim('kingdom', Array.from({ length: 3 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.65 })), { seed: 'CUST', extra: { trip: { len: 'short', set: pack.id, pack, clock: 'half' } } });
    const askedCats = new Set();
    let n = 0;
    while (g.phase !== 'done' && n++ < 6e5) {
      g.step([]);
      if (g.stage === 'ask' && g.q) askedCats.add(g.q.cat);
      g.birds.forEach((b) => { b.events.length = 0; });
      g.marks.length = 0;
    }
    assert.equal(g.phase, 'done');
    assert.ok(askedCats.size >= 1);
    for (const c of askedCats) assert.ok(pack.categories.includes(c), c);
    const v = g.game.view(g, g.birds[0]);
    assert.equal(v.pins.length, 6);
  } finally {
    unregisterPack(pack.id);
  }
});

test('quizTalk routes custom Mingo Kingdom questions to live/pre-baked voice instead of babble', () => {
  const { pack } = buildPack('Voice Test', TEMPLATE_CSV, { voiceDir: '/data/custom-packs/voice-test/' });
  const qText = pack.decks[0][0].row[0];
  const aText = pack.decks[0][0].row[1];
  pack.clips = { [clipKey(qText)]: `${clipKey(qText)}.wav` };

  const liveCalls = [];
  const audio = {
    known: new Set(),
    liveLines: new Map(),
    has(id) { return this.known.has(id) || this.liveLines.has(id); },
    live(id, spec) { const k = `^${id}`; this.liveLines.set(k, spec); liveCalls.push(spec); return k; },
    fetchLine() {},
    say() {},
    talking() { return false; },
    quiet() {},
  };
  const sim = {
    phase: 'play', stage: 'ask', no: 1, turn: 0, birds: [{ pick: -1 }],
    trip: { set: pack.id, pack, voice: 'people' },
    q: { q: qText, four: [aText, 'X', 'Y', 'Z'], ok: 0, last: false },
  };
  const talk = createTalk(audio, sim);
  talk.tick(true);
  assert.ok(liveCalls.some((c) => c.text === qText && c.url === `/data/custom-packs/voice-test/${clipKey(qText)}.wav`));
  assert.ok(liveCalls.some((c) => c.text === `${aText}.` && c.url === ''));
});

test('saves.mjs stores and deletes custom packs, and tools/kingdom-pack.mjs writes pack index', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-pack-test-'));
  try {
    const saves = createSaves(path.join(tmp, 'saves'));
    const { pack } = buildPack('Road Trip', TEMPLATE_CSV);
    assert.equal(saves.packs.put({ pack }), true);
    const listed = saves.packs.list();
    assert.equal(listed.length, 1);
    assert.equal(listed[0].id, pack.id);
    assert.equal(saves.packs.put({ id: pack.id, gone: true }), true);
    assert.equal(saves.packs.list().length, 0);

    const lines = packLines(pack);
    assert.equal(lines.length, 36); // 18 questions + 18 answers
    const outRoot = path.join(tmp, 'custom-packs');
    const { dir, slug } = writePackFiles(pack, outRoot);
    assert.ok(fs.existsSync(path.join(dir, 'pack.json')));
    const idx = JSON.parse(fs.readFileSync(path.join(outRoot, 'index.json'), 'utf8'));
    assert.deepEqual(idx, [slug]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('voxforge /voice/setup reports idle status and supports cancel without breaking /voice', async () => {
  const { EventEmitter } = await import('node:events');
  const { createStudio, serveStudio } = await import('../voxforge.mjs');
  const studio = createStudio('/nowhere', { url: 'http://127.0.0.1:9', env: { VOXFORGE_DIR: 'off' } });
  const call = (method, url, body = null) => new Promise((ok) => {
    const req = new EventEmitter();
    req.method = method; req.url = url; req.headers = { host: 'localhost:5178', 'x-tony-squawk': 'voice' };
    let code = 0, out = '';
    const res = {
      headersSent: false,
      writeHead(c) { code = c; this.headersSent = true; return this; },
      end(d = '') { out += d; ok({ code, json: JSON.parse(out || '{}') }); },
    };
    serveStudio(req, res, studio);
    if (body !== null) { req.emit('data', Buffer.from(JSON.stringify(body))); req.emit('end'); }
  });
  const plain = await call('GET', '/voice');
  assert.equal(plain.code, 200);
  assert.deepEqual(plain.json, { state: 'none' });
  const st = await call('GET', '/voice/setup');
  assert.equal(st.code, 200);
  assert.equal(st.json.state, 'none');
  assert.equal(st.json.status, 'idle');
  const cancelled = await call('POST', '/voice/setup', { do: 'cancel' });
  assert.equal(cancelled.code, 200);
  assert.equal(cancelled.json.status, 'idle');
});

test('opening video and start screen skip cleanly in debug, probe, skipIntro, and LAN guest modes', async () => {
  const { INTRO_VIDEO, shouldPlayIntro } = await import('../src/ui/intro.js');
  assert.equal(INTRO_VIDEO, 'data/video/Tony-Squawk-Redline.webm');
  assert.equal(shouldPlayIntro(new URLSearchParams(''), false), true);
  assert.equal(shouldPlayIntro(new URLSearchParams('gpu=webgpu'), false), true);
  assert.equal(shouldPlayIntro(new URLSearchParams('debug'), false), false);
  assert.equal(shouldPlayIntro(new URLSearchParams('skipIntro=1'), false), false);
  assert.equal(shouldPlayIntro(new URLSearchParams('gpu=probe'), false), false);
  assert.equal(shouldPlayIntro(new URLSearchParams(''), true), false);
});
