// Custom Mingo Kingdom trivia packs: CSV parsing, auto-sorting into 6 lands, full game play, live/pre-baked voice routing, and pack storage.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PACK_PICK_COUNT, TEMPLATE_CSV, buildPack, categoryDecksOf, clearPacks, clipKey, getPack, landsFor, needsCategoryPick, parseTriviaCSV, registerPack, selectPackCategories, selectedCategoriesOf, unregisterPack } from '../src/party/customPack.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf, setupPick } from '../src/party/setups.js';
import { createTalk, upcomingCustomLines } from '../src/party/quizTalk.js';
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

test('imports unlimited categories, requires picking 6 (1 unique category per land), and only plays questions from the 6 chosen categories', () => {
  clearPacks();
  const rows = ['Category,Question,Correct Answer,Wrong 1,Wrong 2,Wrong 3'];
  for (let c = 1; c <= 15; c++) {
    for (let q = 1; q <= 3; q++) {
      rows.push(`Topic${c},Topic ${c} question ${q}?,Right ${c}-${q},W1,W2,W3`);
    }
  }
  const { pack, bad } = buildPack('Mega Trivia.csv', rows.join('\n'));
  assert.equal(bad.length, 0);
  assert.equal(pack.categories.length, 15);
  assert.equal(pack.count, 45);
  assert.equal(Object.keys(categoryDecksOf(pack)).length, 15);
  assert.equal(packLines(pack).length, 90); // all 45 questions + 45 answers across all 15 categories

  registerPack(pack);
  try {
    const P = {}, S = SETUPS.kingdom, o = setupOf(P, 'kingdom');
    S.put(o, 'set', pack.id);
    assert.equal(needsCategoryPick(pack, o.cats), true);
    assert.equal(selectedCategoriesOf(pack, o.cats).length, 0);

    // Selecting 6 unique categories (1 per land) and attempting a 7th (capped at PACK_PICK_COUNT = 6).
    const chosen6 = ['Topic2', 'Topic5', 'Topic7', 'Topic10', 'Topic12', 'Topic14'];
    S.put(o, 'cats', { names: ['Topic2'], on: true });
    assert.equal(needsCategoryPick(pack, o.cats), true);
    S.put(o, 'cats', { names: chosen6.slice(1), on: true });
    assert.equal(needsCategoryPick(pack, o.cats), false);
    S.put(o, 'cats', { names: ['Topic9'], on: true });
    assert.deepEqual(o.cats, chosen6);

    const pick = setupPick(P, 'kingdom', 'cats', 1);
    assert.equal(pick.many.flat, true);
    assert.equal(pick.many.max, PACK_PICK_COUNT);
    assert.equal(pick.many.rows().length, 15);

    const extra = S.extra(o);
    assert.deepEqual(extra.trip.pack.categories, chosen6);
    assert.equal(extra.trip.pack.lands.length, 6);
    assert.deepEqual(extra.trip.pack.lands.map((l) => l[0]), chosen6, 'each of the 6 lands gets its own unique category');
    assert.ok(extra.trip.pack.decks.every((d) => d.length === 3));
    assert.equal(extra.trip.pack.count, 18);

    // Play a full Mingo Kingdom match and verify EVERY asked question comes strictly from the 6 selected categories.
    const g = new PartySim('kingdom', Array.from({ length: 3 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.65 })), { seed: 'PICK6', extra: { trip: { ...extra.trip, len: 'short', clock: 'half' } } });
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
    for (const c of askedCats) assert.ok(chosen6.includes(c), `unexpected category: ${c}`);

    // Packs with <= 6 categories (including the 6-category template) do not require manual picking.
    const { pack: tplPack } = buildPack('Template', TEMPLATE_CSV);
    assert.equal(tplPack.categories.length, 6);
    assert.equal(needsCategoryPick(tplPack, []), false);
    assert.deepEqual(selectPackCategories(tplPack, tplPack.categories).lands.map((l) => l[0]), tplPack.categories);
  } finally {
    unregisterPack(pack.id);
  }
});

test('voxforge /voice/setup?verify=1 verifies that Kokoro realtime voice AI is downloaded and working', async () => {
  const { createStudio, serveStudio } = await import('../voxforge.mjs');
  const { EventEmitter } = await import('node:events');
  let speakOk = true;
  const mockFetch = async (u) => {
    if (u.endsWith('/api/health')) return { ok: true, json: async () => ({ status: 'ok', voices: 37, engines: ['realtime'] }) };
    if (u.endsWith('/api/voices/custom')) return { ok: true, json: async () => ({ id: 'verify1' }) };
    if (u.endsWith('/api/game/speak')) return speakOk ? { ok: true, headers: new Headers({ 'content-type': 'audio/wav' }), arrayBuffer: async () => Buffer.alloc(128, 1) } : { ok: false, headers: new Headers() };
    return { ok: true };
  };
  const studio = createStudio('/nowhere', { url: 'http://127.0.0.1:7860', env: { VOXFORGE_DIR: 'off' }, ask: mockFetch });
  const ask = (url) => new Promise((ok) => {
    const req = new EventEmitter();
    req.method = 'GET'; req.url = url; req.headers = { host: 'localhost:5178', 'x-tony-squawk': 'voice' };
    let out = '';
    const res = { headersSent: false, writeHead() { this.headersSent = true; return this; }, end(d = '') { out += d; ok(JSON.parse(out || '{}')); } };
    serveStudio(req, res, studio);
  });
  speakOk = false;
  const badRes = await ask('/voice/setup?verify=1');
  assert.equal(badRes.state, 'on');
  assert.equal(badRes.voiceOk, false);
  assert.match(badRes.voiceReason, /kokoro/i);

  speakOk = true;
  const okRes = await ask('/voice/setup?verify=1');
  assert.equal(okRes.state, 'on');
  assert.equal(okRes.voiceOk, true);
  assert.equal(okRes.voiceEngine, 'kokoro-realtime');
});

test('quizTalk lightly pre-generates upcoming custom trivia voices one at a time in the background', async () => {
  const { pack } = buildPack('Buffer Test', TEMPLATE_CSV);
  const fetched = [];
  let activeFetches = 0, maxConcurrent = 0;
  const audio = {
    known: new Set(),
    liveLines: new Map(),
    has(id) { return this.known.has(id) || this.liveLines.has(id); },
    live(id, spec) { const k = `^${id}`; this.liveLines.set(k, spec); return k; },
    fetchLine(id) {
      fetched.push(id);
      activeFetches++;
      maxConcurrent = Math.max(maxConcurrent, activeFetches);
      return new Promise((ok) => setTimeout(() => { activeFetches--; ok({ live: true, duration: 1 }); }, 5));
    },
    say() {},
    talking() { return false; },
    quiet() {},
  };
  const sim = {
    phase: 'play', stage: 'roll', no: 1, turn: 0, used: [],
    birds: [{ pick: -1, pins: [false, false, false, false, false, false] }],
    trip: { set: pack.id, pack, voice: 'people' },
    q: null,
  };
  assert.equal(upcomingCustomLines(sim, pack, 4).length, 8); // 4 upcoming questions + 4 answers
  const talk = createTalk(audio, sim);
  talk.tick(true);
  await new Promise((ok) => setTimeout(ok, 40));
  talk.end();
  assert.ok(fetched.length >= 1, 'starts background pre-generation');
  assert.equal(maxConcurrent, 1, 'never overlaps background voice generation');
});

test('quizTalk skips idle per-frame prefetch churn and pauses prefetch during motion stages', () => {
  const { pack } = buildPack('Idle Test', TEMPLATE_CSV);
  let liveCalls = 0, fetchCalls = 0;
  const audio = {
    known: new Set(),
    liveLines: new Map(),
    has(id) { return this.known.has(id) || this.liveLines.has(id); },
    live(id, spec) { liveCalls++; const k = `^${id}`; this.liveLines.set(k, spec); return k; },
    fetchLine() { fetchCalls++; return null; },
    say() {},
    talking() { return false; },
    quiet() {},
  };
  const sim = {
    phase: 'play', stage: 'walk', no: 1, turn: 0, used: [],
    birds: [{ pick: -1, pins: [false, false, false, false, false, false] }],
    trip: { set: pack.id, pack, voice: 'people' },
    q: null,
  };
  const talk = createTalk(audio, sim);
  for (let i = 0; i < 30; i++) talk.tick(true);
  assert.equal(fetchCalls, 0, 'does not prefetch during walk stage');

  sim.stage = 'roll';
  for (let i = 0; i < 120; i++) talk.tick(true);
  assert.equal(fetchCalls, 4, 'prefetches 2 upcoming Q&A pairs (4 lines)');
  assert.equal(liveCalls, 4, 'does not re-register live clips on idle frames once queued');
  talk.end();
});

test('packIO desktop picker surfaces IPC errors, keeps cancel quiet, and guards concurrent opens', async () => {
  const { createPackIO, TEMPLATE_FILENAME } = await import('../src/party/packIO.js');
  const imported = [], toasts = [];
  let resolveSlow;
  let desktop = {
    pickCSV: async () => ({ name: 'edited.csv', text: TEMPLATE_CSV }),
    saveCSV: async (text, name) => {
      assert.equal(text, TEMPLATE_CSV);
      assert.equal(name, TEMPLATE_FILENAME);
      return { saved: true, name: 'my-template.csv' };
    },
  };
  const io = createPackIO({
    templateCsv: TEMPLATE_CSV,
    onImport: (name, text) => imported.push({ name, text }),
    toast: (m) => toasts.push(m),
    desktop: () => desktop,
    doc: null,
  });

  assert.equal(await io.pickFile(), true);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].name, 'edited.csv');

  // Cancel stays silent (both { canceled: true } and legacy null).
  desktop = { pickCSV: async () => ({ canceled: true }), saveCSV: async () => ({ canceled: true }) };
  assert.equal(await io.pickFile(), false);
  assert.equal(await io.downloadTemplate(), false);
  assert.equal(toasts.length, 0);

  desktop = { pickCSV: async () => null };
  assert.equal(await io.pickFile(), false);
  assert.equal(toasts.length, 0);

  // Explicit error result surfaces toast.
  desktop = { pickCSV: async () => ({ error: 'That file is larger than 5 MB.' }) };
  assert.equal(await io.pickFile(), false);
  assert.match(toasts.at(-1), /5 MB/);

  // Rejected IPC promise must NOT be swallowed as cancellation.
  desktop = { pickCSV: async () => { throw new Error('IPC channel unavailable'); } };
  assert.equal(await io.pickFile(), false);
  assert.match(toasts.at(-1), /Could not open file chooser.*IPC channel unavailable/);

  // Re-entrant call while dialog is open is ignored.
  let openCalls = 0;
  desktop = { pickCSV: () => { openCalls++; return new Promise((ok) => { resolveSlow = ok; }); } };
  const p1 = io.pickFile();
  assert.equal(io.busy(), true);
  assert.equal(await io.pickFile(), false);
  assert.equal(openCalls, 1);
  resolveSlow({ canceled: true });
  await p1;
  assert.equal(io.busy(), false);

  // Template save success and error reporting.
  desktop = { saveCSV: async () => ({ saved: true, name: 'custom-trivia.csv' }) };
  assert.equal(await io.downloadTemplate(), true);
  assert.match(toasts.at(-1), /Saved template: custom-trivia\.csv/);

  desktop = { saveCSV: async () => { throw new Error('Disk full'); } };
  assert.equal(await io.downloadTemplate(), false);
  assert.match(toasts.at(-1), /Could not save template.*Disk full/);
});

test('packIO browser fallback attaches download link, keeps 60s Blob lifetime, and resets input for same-file retry', async () => {
  const { BLOB_REVOKE_MS, TEMPLATE_FILENAME, createPackIO } = await import('../src/party/packIO.js');
  const appended = [], removed = [], clicked = [], revoked = [], scheduled = [], imported = [], toasts = [];
  let createdBlob = null;
  const fakeDoc = {
    body: {
      appendChild(el) { el.isConnected = true; appended.push(el); },
    },
    getElementById() { return null; },
    createElement(tag) {
      const el = {
        tag,
        style: {},
        isConnected: false,
        value: 'C:\\fakepath\\same.csv',
        click() { clicked.push({ tag, connected: this.isConnected, valueAtClick: this.value, download: this.download }); },
        remove() { this.isConnected = false; removed.push(this); },
      };
      return el;
    },
  };
  class FakeBlob {
    constructor(parts, opts) { this.parts = parts; this.opts = opts; createdBlob = this; }
  }
  const fakeUrl = {
    createObjectURL(blob) { assert.equal(blob, createdBlob); return 'blob:fake-template'; },
    revokeObjectURL(u) { revoked.push(u); },
  };
  const io = createPackIO({
    templateCsv: TEMPLATE_CSV,
    onImport: (name, text) => imported.push({ name, text }),
    toast: (m) => toasts.push(m),
    desktop: () => null,
    doc: fakeDoc,
    urlApi: fakeUrl,
    BlobCtor: FakeBlob,
    schedule: (fn, ms) => { scheduled.push({ fn, ms }); },
  });

  // Template download attaches <a> to document.body before clicking, removes after, and waits 60s to revoke.
  assert.equal(await io.downloadTemplate(), true);
  assert.equal(createdBlob.parts[0], TEMPLATE_CSV);
  assert.equal(createdBlob.opts.type, 'text/csv;charset=utf-8');
  assert.equal(clicked[0].tag, 'a');
  assert.equal(clicked[0].connected, true);
  assert.equal(clicked[0].download, TEMPLATE_FILENAME);
  assert.equal(removed.length, 1);
  assert.equal(scheduled[0].ms, BLOB_REVOKE_MS);
  assert.ok(BLOB_REVOKE_MS >= 30000);
  scheduled[0].fn();
  assert.deepEqual(revoked, ['blob:fake-template']);

  // Same-file retry clears input.value BEFORE click and handles re-selecting the edited file.
  const input = appended.find((el) => el.tag === 'input');
  input.value = 'mingo-kingdom-template.csv';
  assert.equal(await io.pickFile(), true);
  assert.equal(clicked[1].tag, 'input');
  assert.equal(clicked[1].valueAtClick, '');
  input.files = [{ name: 'mingo-kingdom-template.csv', text: async () => TEMPLATE_CSV }];
  input.onchange();
  await new Promise((ok) => setTimeout(ok, 0));
  assert.equal(imported.length, 1);
  assert.equal(imported[0].name, 'mingo-kingdom-template.csv');

  // Unreadable file surfaces error toast instead of unhandled rejection.
  assert.equal(await io.importFile({ name: 'bad.csv', text: async () => { throw new Error('Read blocked'); } }), false);
  assert.match(toasts.at(-1), /Could not read CSV file.*Read blocked/);
});

test('voiceUiState prevents redundant VoxForge polling redraws and keeps buttons intact during step updates', async () => {
  const { voiceUiState } = await import('../src/party/packIO.js');
  const a = voiceUiState({ studioState: 'none', voiceSetup: { status: 'downloading', step: 'Checking for VoxForge Studio…', error: '' } });
  const b = voiceUiState({ studioState: 'none', voiceSetup: { status: 'downloading', step: 'Checking for VoxForge Studio…', error: '' } });
  const c = voiceUiState({ studioState: 'none', voiceSetup: { status: 'downloading', step: 'Downloading VoxForge Studio…', error: '' } });
  const d = voiceUiState({ studioState: 'none', voiceSetup: { status: 'idle', step: '', error: '' } });
  assert.equal(a.sig, b.sig, 'identical polls have the same signature');
  assert.equal(a.btnMode, 'cancel');
  assert.equal(c.btnMode, 'cancel', 'step text update keeps the same button row so buttons are not torn down');
  assert.notEqual(a.sig, c.sig);
  assert.equal(d.btnMode, 'download');
});

test('end-to-end template save, edit, re-import, and Mingo Kingdom play round-trip', async () => {
  const { saveCsvDialog, pickCsvDialog } = await import('../desktop/csvDialog.mjs');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-roundtrip-'));
  clearPacks();
  try {
    const filePath = path.join(tmp, 'mingo-kingdom-template.csv');
    const saved = await saveCsvDialog({
      dialog: { showSaveDialog: async () => ({ canceled: false, filePath }) },
      win: { isFullScreen: () => true },
      platform: 'darwin',
      text: TEMPLATE_CSV,
    });
    assert.deepEqual(saved, { saved: true, name: 'mingo-kingdom-template.csv' });
    const onDisk = fs.readFileSync(filePath, 'utf8');
    assert.equal(onDisk, TEMPLATE_CSV);

    // Edit the saved template by adding a custom question row and re-import it.
    const edited = `${onDisk}Space,Which flamingo planet has neon rings?,Flamingurn,Pluto,Mars,Venus,1,Custom\n`;
    fs.writeFileSync(filePath, edited, 'utf8');
    const picked = await pickCsvDialog({
      dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: [filePath] }) },
      win: { isFullScreen: () => true },
      platform: 'darwin',
    });
    assert.equal(picked.name, 'mingo-kingdom-template.csv');
    const { pack, bad } = buildPack(picked.name, picked.text);
    assert.equal(bad.length, 0);
    assert.equal(pack.count, 19);
    registerPack(pack);
    try {
      const g = new PartySim('kingdom', Array.from({ length: 2 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.7 })), { seed: 'RT164', extra: { trip: { len: 'short', set: pack.id, pack, clock: 'half' } } });
      let steps = 0;
      while (g.phase !== 'done' && steps++ < 6e5) {
        g.step([]);
        g.birds.forEach((b) => { b.events.length = 0; });
        g.marks.length = 0;
      }
      assert.equal(g.phase, 'done');
    } finally {
      unregisterPack(pack.id);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('voxforge live progress parser, ETA estimator, and voiceUiState progress bar formatting', async () => {
  const { parseProgressLine, estimateRemainingSec } = await import('../voxforge.mjs');
  const { formatDuration, voiceUiState } = await import('../src/party/packIO.js');

  const cloneMid = parseProgressLine('Receiving objects:  50% (12/24), 4.10 MiB | 2.00 MiB/s', 'clone');
  assert.ok(cloneMid && cloneMid.fraction > 0.4 && cloneMid.fraction < 0.5);
  const pipDl = parseProgressLine('Downloading kokoro-0.9.4-py3-none-any.whl (42.1 MB)', 'pip');
  assert.equal(pipDl.stepBump, true);
  assert.match(pipDl.detail, /kokoro/i);
  const pipDone = parseProgressLine('Successfully installed kokoro-0.9.4', 'pip');
  assert.equal(pipDone.fraction, 0.98);

  assert.equal(estimateRemainingSec(0.5, 60, 'idle'), null);
  const rem = estimateRemainingSec(0.5, 60, 'installing');
  assert.ok(rem >= 40 && rem <= 120, `expected realistic ETA around 60-90s, got ${rem}`);

  assert.equal(formatDuration(14), '14s');
  assert.equal(formatDuration(95), '1m 35s');
  assert.equal(formatDuration(120), '2m');

  const ui = voiceUiState({
    studioState: 'none',
    voiceSetup: {
      status: 'installing',
      step: 'Installing voice engine packages…',
      progress: 0.62,
      detail: 'Downloading torch-2.6.0.whl',
      logs: ['[00:05] Cloning repository…', '[00:35] Downloading torch-2.6.0.whl'],
      elapsedSec: 35,
      etaSec: 52,
      error: '',
    },
  });
  assert.equal(ui.showBar, true);
  assert.equal(ui.indeterminate, false);
  assert.equal(ui.pct, 62);
  assert.equal(ui.meta, '62% · Elapsed 35s · ~52s left');
  assert.equal(ui.detail, 'Downloading torch-2.6.0.whl');
  assert.equal(ui.logs.length, 2);

  const checkingUi = voiceUiState({ studioState: 'checking', voiceSetup: { status: 'idle' } });
  assert.equal(checkingUi.showBar, true);
  assert.equal(checkingUi.indeterminate, true);
});

test('server.mjs routes /voice/setup?verify=1 to serveStudio instead of 404', async () => {
  const { spawn } = await import('node:child_process');
  const net = await import('node:net');
  const port = await new Promise((ok, no) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
    s.on('error', no);
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-voice-route-'));
  const child = spawn(process.execPath, [path.join(process.cwd(), 'server.mjs')], {
    env: { ...process.env, PORT: String(port), VOXFORGE_DIR: 'off', TONY_SAVES: tmp },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  try {
    await new Promise((ok, no) => {
      const timer = setTimeout(() => no(new Error('server.mjs did not start in time')), 8000);
      child.stdout.on('data', (d) => { if (String(d).includes(`localhost:${port}`)) { clearTimeout(timer); ok(); } });
      child.on('exit', (c) => { clearTimeout(timer); no(new Error(`server.mjs exited early (${c})`)); });
    });
    const res = await fetch(`http://127.0.0.1:${port}/voice/setup?verify=1`, { headers: { 'x-tony-squawk': 'voice' } });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'idle');
    assert.equal(data.state, 'none');
    assert.equal(data.voiceOk, false);
  } finally {
    child.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
