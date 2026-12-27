import test from 'node:test';
import assert from 'node:assert/strict';
import { CUTS, cut, shotNow, titleOf } from '../src/party/cut.js';
import { cutPose } from '../src/party/cutPose.js';
import { shotOf } from '../src/party/film.js';
import { kingdom } from '../src/party/kingdom.js';
import { PartySim } from '../src/party/PartySim.js';

const night = (id, n, extra = {}, seed = 'cut') => new PartySim(id, Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: -1, mods: {}, look: {}, skill: 0.6 })), { seed, extra: { film: true, ...extra } });
const GAMES = [['quiz', { show: { len: 'normal', how: 'buzz', topic: 'all', level: 'hard' } }], ['quiz', { show: { len: 'normal', how: 'each', topic: 'all', level: 'hard' } }], ['kingdom', { trip: { len: 'normal' } }], ['who', { parlor: { how: 'bird', cases: 3, chat: 45 } }], ['quip', {}], ['lies', {}], ['flock', {}], ['acro', {}], ['peck', {}], ['fowl', { gab: { len: 'long', pace: 'normal' } }]];
/** Heads in the picture: does a bird stand between the camera and what it looks at? */
const hidden = (s, c, who) => { for (let i = 1; i < 14; i++) { const k = i / 16, p = c.p.map((v, j) => v + (c.l[j] - v) * k); if (s.birds.some((o) => !who.includes(o.id) && p[1] < o.y + 3.2 && Math.hypot(p[0] - o.x, p[2] - o.z) < 0.8)) return true; } return false; };
test('whole games: short films come up in all of them, never too often, are watched from a free place, and the game goes on after them', () => {
  const seen = new Set(); for (const [id, extra] of GAMES) for (const n of [2, 4, 6]) {
    if (id !== 'quiz' && id !== 'kingdom' && n < 3) continue; const s = night(id, n, extra, `cut${n}`), had = {}; let was = -1, count = 0, bad = 0, shots = 0;
    for (let i = 0; i < 60 * 5000 && s.phase !== 'done'; i++) {
      s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; if (s.stage !== 'cut' || s.phase !== 'play') continue; const c = s.cut; if (s.no !== was) { was = s.no; count++; seen.add(c.kind); had[c.kind] = (had[c.kind] ?? 0) + 1; assert.ok(titleOf(s).every((t) => t && !/undefined|NaN/.test(t)), titleOf(s).join()); if (c.who >= 0) assert.ok(s.birds[c.who]); for (const b of s.birds) cutPose(s, b.id, 1); }
      if (i % 9) continue; const e = shotOf(s, s.birds), [name] = shotNow(s); assert.ok(e && [...e.p, ...e.l, e.fov].every(Number.isFinite), `${id} ${c.kind}`); assert.ok(e.p[1] > 0.8, `${id} ${name}: under the floor`); shots++;
      if (id === 'kingdom') for (const [x, z, r, h] of kingdom.solids) assert.ok(e.p[1] > h || Math.hypot(e.p[0] - x, e.p[2] - z) > r + 0.3, `${c.kind} ${name}: inside something`); if (c.who >= 0 && !['castle', 'crane', 'sweep', 'show'].includes(name) && hidden(s, e, name === 'other' ? [c.pal] : [c.who, c.pal])) bad++;
    }
    assert.equal(s.phase, 'done', `${id} ${n}`); assert.ok(count >= 1 && count < 32, `${id} ${n}: ${count}`); for (const k in had) assert.ok(had[k] <= CUTS[k][0], k); assert.ok(bad <= shots * 0.1, `${id} ${n}: hidden in ${bad} of ${shots}`);
  }
  for (const k of Object.keys(CUTS)) if (k !== 'blank' && k !== 'closing') assert.ok(seen.has(k), k);
});
test('the hosts of all these games live through a short film', async () => {
  const { createTalk } = await import('../src/party/quizTalk.js'), { fakeTalk } = await import('../src/party/fakeTalk.js'), { gabTalk } = await import('../src/party/gabTalk.js'), make = { quiz: createTalk, kingdom: createTalk, who: fakeTalk };
  for (const [id, extra] of GAMES) { const s = night(id, 4, extra); let busy = 0, films = 0, was = -1; const T = (make[id] ?? gabTalk)({ has: () => true, mumble: (k) => `~${k}`, fetchLine() {}, quiet() {}, hush() { assert.fail('cut off'); }, talking: () => busy > 0, say() { busy = 40; } }, s); for (let i = 0; i < 60 * 3000 && s.phase !== 'done'; i++) { s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; busy--; T.tick(true); s.hosting = T.busy; if (s.stage === 'cut' && s.no !== was) { was = s.no; films++; } } assert.equal(s.phase, 'done', id); assert.ok(films, id); }
});
test('any button ends one, and without films or against the clock there are none', () => {
  const s = night('quiz', 2, GAMES[0][1]); s.birds[0].human = 0; s.phase = 'play'; s.time = 9; assert.ok(cut(s, 'lead', 'pick', { who: 1 })); const none = {}, press = { jump: true }; const step = (inp) => { s.step([inp, none]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
  for (let i = 0; i < 40; i++) step(press); assert.equal(s.stage, 'cut', 'a button that was down already does not count'); step(none); step(press); step(none); assert.notEqual(s.stage, 'cut');
  const q = night('quiz', 2, { ...GAMES[0][1], film: false }); assert.equal(cut(q, 'lead', 'pick', { who: 1 }), false); s.limit = 140; assert.equal(cut(s, 'lead', 'pick', { who: 1 }), false);
});
