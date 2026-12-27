import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gabLines } from '../src/party/gabTalk.js';
import { CAST as RECORDED, FIRST } from '../tools/cast.mjs';
import { CAST } from '../src/story/cast.js';
import { bare, columnsOf, read } from '../tools/questions.mjs';
import { add, next } from '../tools/trivia.mjs';
import { landOf } from '../src/party/quizPool.js';
import { BANK } from '../src/party/quizBank.js';
import { DEEP } from '../src/party/quizDeep.js';
import { NEW } from '../src/party/quizNew.js';
import { HARDER } from '../src/party/quizHarder.js';
import { MORE } from '../src/party/quizMore.js';
import { BEAKS, CHATTER, SYLLABLES, babble, babbleLines, beats, evenly, fromVoice, pitchTrack, squawks, stitch } from '../src/audio/babble.js';
import { answerLine, clueLine, createTalk } from '../src/party/quizTalk.js';
import { PartySim } from '../src/party/PartySim.js';
import { ASIDE, NEWS, broadcast, cleanRadio, newRadio, noteRace, radioLines } from '../src/story/pirate.js';
import { newSave, normalise } from '../src/game/Save.js';
import { EXTRAS } from '../src/story/extras.js';
import { voiceLines } from './voice-lines.js';

test('every voice has somebody cast for it, the main characters stay who they are, and whoever is recorded late is on the list', () => {
  const who = new Set(voiceLines().map((l) => l.voice)); for (const v of who) assert.ok(RECORDED[v], v); for (const v of FIRST) assert.ok(who.has(v), v); for (const k of Object.keys(EXTRAS)) { assert.ok(FIRST.includes(k), k); assert.ok(!(k in CAST), k); }
  const have = new Set(JSON.parse(fs.readFileSync('data/voice/list.json', 'utf8'))), late = new Set(FIRST);
  const waits = new Set([...MORE, ...HARDER].flatMap((c) => c[2].flatMap((r) => [clueLine(r[0])[1], answerLine(r[1])[1]]))), facts = new Set(gabLines().filter(([v]) => v === 'x-rex').map((l) => l[1]));   /* the newest clues and facts babble until they are recorded */ assert.deepEqual(voiceLines().filter((l) => !late.has(l.voice) && !waits.has(l.text) && !(l.voice === 'x-rex' && facts.has(l.text)) && !/^p\d$/.test(l.voice) && !have.has(l.id)).map((l) => l.voice), [], 'the story is all there'); for (const id of have) assert.ok(fs.existsSync(`data/voice/${id}.mp3`), id);
});
test('recorded babble: one syllable for a beat, a pause between sentences, and the same every time', () => {
  const how = CHATTER.host, B = beats('How many ducks are there? Walt had 3.', how); assert.ok(B.length > 9 && B.every((b) => !b.q || SYLLABLES.includes(b.q))); assert.ok(B.some((b) => !b.q)); assert.ok(B.every((b) => b.t > 0.05 && b.t < 0.4 && b.up > 0.8 && b.up < 2)); assert.deepEqual(B, beats('How many ducks are there? Walt had 3.', how));
  const x = new Float32Array(9000).map((_, i) => (i > 2000 ? Math.sin(i / 12) * 0.3 : 0)), q = fromVoice(x, 24000); assert.ok(q.length > 6500 && q.length < 7300); const bank = Object.fromEntries(SYLLABLES.map((s) => [s, q])), y = stitch('Is it a duck?', how, bank); assert.ok(y.every(Number.isFinite)); assert.ok(Math.max(...y) <= 0.701); assert.ok(y.length > 8000); assert.equal(babbleLines().length, SYLLABLES.length * 2);
});
const SET = Array.from({ length: 40 }, (_, i) => `Cat ${i % 6} | Question number ${i}? | Answer ${i}${i % 4 ? '' : ' | w1 | w2 | w3'}`).join('\n');
test('new questions: lines, spreadsheets and mistakes', () => {
  const r = read(`# mine\nCategory,Question,Answer\nDogs,"Big, brown and ""loud""?",Rex\nno answer here\nDogs,Age?,7`); assert.deepEqual(r.rows.map((x) => [x.cat, x.q, x.a]), [['Dogs', 'Big, brown and "loud"?', 'Rex'], ['Dogs', 'Age?', '7']]); assert.deepEqual(r.bad.map((b) => b[0]), [4]);
  const t = read('What is it?\tA duck\nWho?\tMe'); assert.equal(t.rows.length, 2); assert.equal(t.rows[0].a, 'A duck'); const v = read('A | [whisper] Who <b>ate</b> it? [gasp] [boo] | Me | me | You').rows[0]; assert.equal(bare(v.q), 'Who b ate /b it?'); assert.deepEqual(v.wrong, ['You']);
  const C = columnsOf(read(SET).rows); assert.equal(C.length, 8); for (const [, , five] of C) { assert.equal(five.length, 5); for (const [q, a, w] of five) { assert.ok(q); assert.equal(new Set([a, ...w]).size, 4); } }
});
test('a file of questions becomes subjects of five, never twice, and only with a place in both games', () => {
  const have = [...BANK, ...DEEP], file = `${SET}\nPixar Shorts | ${BANK[0][2][0][0]} | x\n${[1, 2, 3, 4, 5].map((i) => `Pixar Shorts | Short number ${i}? | S${i}`).join('\n')}`, r = add(file, have); assert.equal(r.twice, 1); assert.equal(r.list.length, 9); assert.equal(r.list.find((c) => c[0] === 'Pixar Shorts')[1], 'pixar'); assert.equal(add(file, [...have, ...r.list]).list.length, 0, 'the same file again adds nothing');
  for (const c of r.list) { assert.ok(landOf('all', c) >= 0, c[0]); assert.equal(c[2].length, 5); } assert.equal(new Set([...have, ...r.list].map((c) => c[0])).size, have.length + 9); assert.deepEqual(next('0.78.0'), '0.78.1');
});
test('the newest clues are in order too', () => { const old = new Set([...BANK, ...DEEP].flatMap((c) => c[2].map((x) => x[0]))); for (const c of NEW) { assert.ok(landOf('all', c) >= 0); assert.equal(c[2].length, 5); for (const [q, a, w] of c[2]) { assert.ok(!old.has(q), q); old.add(q); assert.equal(new Set([a, ...w]).size, 4); } } });
test('babble: whoever has no recording squawks, the same way every time, and a question goes up at the end', () => {
  const x = babble('How many ducks are there?', BEAKS.host, 8000), y = babble('How many ducks are there?', BEAKS.host, 8000); assert.deepEqual(x, y); assert.ok(x.length > 8000 && x.length < 32000); assert.ok(x.every(Number.isFinite) && Math.max(...x) > 0.3 && Math.max(...x) <= 0.71);
  const hz = (t) => squawks(t, [200, 17, 0]).filter((s) => s.hz).map((s) => s.hz); assert.ok(hz('you like ducks?').at(-1) > hz('you like ducks.').at(-1) * 1.05); assert.ok(squawks('1955', BEAKS.host).filter((s) => s.c).length > 12); assert.equal(babble('', BEAKS.side).some((v) => v), false);
  const talkIn = (voice, known) => { const s = new PartySim('quiz', [0, 1].map((i) => ({ key: `c${i}`, name: `B${i}`, human: -1, look: {}, mods: {}, skill: 0.6 })), { seed: 'B', extra: { show: { len: 'short', how: 'buzz', topic: 'all', level: 'easy', voice } } }), said = [], here = new Set(), T = createTalk({ has: (k) => known.has(k) || here.has(k), mumble(k) { here.add(`~${k}`); return `~${k}`; }, fetchLine() {}, hush() {}, quiet() {}, talking: () => false, say(k) { said.push(k); return true; } }, s); for (let i = 0; i < 60 * 1500 && s.phase !== 'done'; i++) { s.step([]); T.tick(true); } return said; }, all = new Set(voiceLines().map((l) => l.id));
  assert.ok(talkIn('people', { has: (k) => k[0] !== '~' }).every((k) => k[0] !== '~')); const b = talkIn('babble', all); assert.ok(b.length > 20 && b.every((k) => k[0] === '~')); const few = new Set([...all].filter((_, i) => i % 2)), mix = talkIn('people', few); assert.ok(mix.some((k) => k[0] === '~') && mix.some((k) => k[0] !== '~'));
});

const order = (L) => L.map(([name, human, time], i) => ({ name, human, rank: i + 1, time, best: time / 3 }));
test('the pirate radio talks about what really happened, and remembers a rival', () => {
  const save = { hang: { fish: {} } }, race = (won, gap = 0.4) => noteRace(save, { type: 'cup', event: 'Lily Cup', won, order: order(won ? [['Jeans', 0, 90], ['Baron', -1, 90 + gap], ['Zip', -1, 99]] : [['Baron', -1, 90], ['Jeans', 0, 90 + gap], ['Zip', -1, 99]]), stats: { walls: 5, resets: 0, passes: 2 }, raceNo: 1, raceOf: 3 });
  for (let i = 0; i < 5; i++) race(i !== 1); const R = save.radio; assert.equal(R.run, 3); assert.deepEqual(R.vs.Baron, [4, 1]); assert.equal(R.last.feud, 'Baron'); assert.equal(R.last.behind, 'Baron'); assert.ok(R.fresh);
  const plain = new Set(radioLines().map(String)); for (let n = 0; n < 200; n++) for (const l of broadcast({ ...R, n })) { assert.ok(plain.has(String([l.who, l.text])), l.text); } assert.deepEqual(broadcast(newRadio()), []);
  for (const [, , l] of [...NEWS, ...ASIDE]) assert.ok(l.length);
});
test('every kind of result has something to say, whatever the names look like', () => {
  for (const type of ['cup', 'boss', 'drift', 'elimination', 'rally']) for (const at of [0, 1, 3, 5]) for (const mates of [1, 2]) { const L = Array.from({ length: type === 'boss' ? 1 + mates : 6 }, (_, i) => [i % 2 ? 'Baron [angry] {me}' : 'Zip', -1, type === 'drift' ? 0 : 60 + i]), k = Math.min(at, L.length - 1); L[k][1] = 0; L[k][0] = 'Jeans'; if (mates > 1 && L[k + 1]) { L[k + 1][1] = 1; L[k + 1][0] = 'Pal'; } const s = {}; noteRace(s, { type, boss: type === 'boss', event: 'A Cup', won: k === 0, order: order(L), stats: {} }); for (let n = 0; n < 12; n++) for (const l of broadcast({ ...s.radio, n })) assert.doesNotMatch(l.text.replace(/\[(whisper|excited|sad|sigh|chuckle|dramatic|gasp)\]/g, ''), /[{}[\]]|undefined|null|NaN/, l.text); }
});
test('the station is kept in the save, and an odd save does no harm', () => { const s = newSave(); noteRace(s, { type: 'cup', event: 'X', won: true, order: order([['Jeans', 0, 50], ['Zip', -1, 51]]), stats: {} }); const t = normalise(JSON.parse(JSON.stringify(s))); assert.deepEqual(t.radio, JSON.parse(JSON.stringify(s.radio))); assert.deepEqual(cleanRadio({ n: 'x', vs: 3, last: { me: 4 } }), newRadio()); assert.deepEqual(normalise({ ...s, radio: undefined }).radio, newRadio()); });
test('babble stays close to one note, however much the recorded syllable swoops', () => {
  const tone = (from, to) => { let p = 0; return Float32Array.from({ length: 9600 }, (_, i) => { p += (from * (to / from) ** (i / 9600)) / 24000; return (p % 1) * 0.8 - 0.4; }); }, spread = (x) => { const T = pitchTrack(x).filter(Boolean).sort((a, b) => a - b); return 12 * Math.log2(T[Math.floor(T.length * 0.9)] / T[Math.floor(T.length * 0.1)]); };
  for (const [a, b] of [[400, 200], [160, 300]]) { const x = tone(a, b), y = evenly(x, 230), T = pitchTrack(y).filter(Boolean).sort((p, q) => p - q); assert.ok(spread(x) > 6); assert.ok(spread(y) < 2, `${spread(y)}`); assert.ok(Math.abs(T[T.length >> 1] - 230) < 20); assert.equal(evenly(x, 230), y); }
  for (const how of Object.values(CHATTER)) { const U = beats('You think you can beat me? I have trained since breakfast!', how).filter((b) => b.q).map((b) => b.up); assert.ok(Math.max(...U) / Math.min(...U) < 1.2); }
});
