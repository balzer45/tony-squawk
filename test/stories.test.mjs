// The car games since 0.72.0: the stories of a race, the team radio, voices for everybody on a LAN, controller feel, the road surface and the dashboard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { namedLines, talesOf } from '../src/motor/drama.js';
import { STORY_IDS, WHO, raceLines } from '../src/motor/raceTalk.js';
import { RaceRadio } from '../src/motor/raceRadio.js';
import { FEELS, buzzOf, inGrip, padInto, stick } from '../src/motor/hands.js';
import { readings } from '../src/motor/cockpit.js';
import { clatterLoop } from '../src/motor/motorSound.js';
import { CARS } from '../src/motor/cars.js';
import { ICON } from '../src/motor/signs.js';
import { ROLES } from '../src/voice/cast.js';
import { clip } from '../src/story/spoken.js';
import { armsNow, newCup } from '../src/party/cup.js';
import { newSave } from '../src/game/Save.js';
import { RATE, cleanLines, createShare, gather, pack, squeeze, unfold, wavOf } from '../src/net/voiceShare.js';

const field = (n, humans = 1) => Array.from({ length: n }, (_, i) => ({ key: `r${i}`, name: `Bird ${i}`, human: i < humans ? i : -1, mods: {}, look: {} }));
const race = (id, venue, o = {}, humans = 1, seed = 'tale') => new PartySim(id, field(o.field ?? 12, humans), { seed, skill: 0.5, extra: { car: { venue, laps: 3, field: 12, grid: 'middle', ...o } } });
function run(s, each) { let n = 0; while (s.flag !== 'over' && n++ < 60 * 500) { s.step(Array.from({ length: 4 }, () => (s.flag === 'plan' ? { jump: n % 20 < 2 } : { throttle: 1 }))); for (const b of s.birds) { if (b.human >= 0 && s.flag === 'green') b.auto = true; if (b.human >= 0) for (const e of b.events) if (e.type === 'radio') each(b, e); b.events.length = 0; } s.marks.length = 0; } return s; }

test('every race gets its own stories, and what is said is either recorded or on the list to be made', () => {
  const fixed = new Set(raceLines().map((l) => l.join('|'))), seen = new Set();
  for (const [id, venue, humans] of [['flockcar', 'bristol', 1], ['formula', 'spielberg', 2]]) {
    const s = race(id, venue, {}, humans), named = new Set(namedLines(s).map((l) => `${l.who}|${l.text}`)); let n = 0; assert.ok(talesOf(s).length >= humans, 'somebody has a story'); assert.ok(named.size < 40);
    run(s, (b, e) => { n++; assert.ok(fixed.has(`${e.who}|${e.plain}`), e.plain); if (e.say) assert.ok(named.has(`${e.who}|${e.say}`), e.say); assert.doesNotMatch(e.say ?? e.plain, /[{}]|undefined/); assert.ok(e.who in ROLES); }); assert.equal(s.flag, 'over'); assert.ok(n > 8 && n < 200, `${n} lines`);
  }
  for (let i = 0; i < 40; i++) for (const A of talesOf(race('formula', 'monza', {}, 1, `s${i}`))) seen.add(A.id); for (let i = 0; i < 40; i++) for (const A of talesOf(race('flockcar', 'daytona', {}, 1, `s${i}`))) seen.add(A.id); assert.deepEqual([...seen].sort(), [...STORY_IDS].sort(), 'all of them come up');
});

test('the switch turns the stories off and leaves the race manager on', () => {
  const s = race('flockcar', 'bristol', { drama: false }), who = new Set(); assert.equal(talesOf(s).length, 0); assert.equal(namedLines(s).length, 0); run(s, (b, e) => { who.add(e.who); assert.equal(e.say, null); }); assert.deepEqual([...who].sort(), ['x-tower', 'x-wrench']);
  for (const on of [true, false]) { const cup = newCup(newSave(), { players: 1, level: 1, own: true, stories: on, arms: { venue: 'bristol' } }, ['flockcar'], 'x'); assert.equal(armsNow(cup).car.drama, on); }
  assert.ok(!('mind' in JSON.parse(JSON.stringify({ ...s, birds: [] }))), 'nothing of it travels');
});

test('nobody with a recorded voice speaks here, and everybody who does has a name', () => {
  const L = raceLines(); assert.ok(L.length > 500); for (const [v, t] of L) { assert.ok(v in ROLES, v); assert.doesNotMatch(t, /[{}]/); assert.ok(t.length < 200, t); } assert.equal(new Set(L.map((l) => clip(...l))).size, L.length); for (const v of ['x-wrench', 'x-tower', 'x-scoop', 'x-gavel']) assert.ok(WHO[v]);
});

function radio(has = () => true, seats = [{ id: 0 }]) { const log = [], ducks = []; let on = false; const audio = { has, say: (id) => { log.push(id); on = true; return true; }, talking: () => on, hush: () => { on = false; } }, R = new RaceRadio({ audio, sound: { duck: (i, k) => ducks.push(k) }, seats, box: null }); return { R, log, ducks, done: () => { on = false; }, ev: (p, plain, say = null, who = 'x-wrench') => R.hear({ id: 0, name: 'A' }, [{ type: 'radio', p, plain, say, who }]), tick: (secs) => { for (let t = 0; t < secs; t += 0.05) R.update(0.05, { flag: 'green', since: 99 }); } }; }
test('the radio says what matters first, one voice at a time, and quiets the cars meanwhile', () => {
  const A = radio(); A.ev(3, 'small'); A.ev(1, 'big'); A.tick(0.1); assert.deepEqual(A.log, [clip('x-wrench', 'big')]); assert.deepEqual(A.ducks, [true]); A.tick(1); assert.equal(A.log.length, 1); A.done(); A.tick(1); assert.equal(A.log[1], clip('x-wrench', 'small')); assert.deepEqual(A.ducks, [true, false, true]);
  const now = 'Yellow flag, slow down. '.repeat(4); A.ev(1, now); A.tick(0.3); assert.equal(A.log[2], clip('x-wrench', now), 'it cuts in'); A.ev(3, 'late'); A.tick(9); A.done(); A.tick(1); assert.equal(A.log.length, 3, 'old news is dropped'); A.R.stop(); assert.equal(A.ducks.at(-1), false);
  const E = radio(); E.ev(1, 'stuck'); E.tick(0.1); E.ev(2, 'next'); E.tick(7); assert.equal(E.log.length, 2, 'a voice that never ends does not hold up the rest'); E.R.stop();
  const B = radio((id) => id === clip('x-wrench', 'plain')); B.ev(2, 'plain', 'with a name'); B.tick(0.1); assert.deepEqual(B.log, [clip('x-wrench', 'plain')], 'the recording, when the name was never made'); B.R.stop();
  const C = radio(() => false); C.ev(2, 'plain', 'with a name'); C.tick(0.1); assert.equal(C.log.length, 0); assert.equal(C.R.now.voice, false); C.tick(4); assert.equal(C.R.now, null, 'the words go away by themselves'); C.R.stop();
  const D = radio(() => true, [{ id: 0 }, { id: 1 }]); D.ev(0, 'Inside.'); D.tick(0.2); assert.equal(D.log.length, 0, 'no spotter on a shared screen'); D.R.stop();
});

test('a clip crosses the network in pieces and still sounds the same', () => {
  const x = Float32Array.from({ length: 24000 * 6 }, (_, i) => 0.6 * Math.sin((i / 24000) * 2 * Math.PI * 440)), b = squeeze(x), id = clip('x-ada', 'Hello.'), M = pack(id, b); assert.equal(b.length, RATE * 6); assert.ok(M.length > 1); for (const m of M) assert.ok(JSON.stringify(m).length < 65000);
  let got = null; const g = gather((k, y) => { got = [k, y]; }); for (const m of [...M].reverse()) { g(m); g(m); } assert.equal(got[0], id); assert.deepEqual([...got[1]], [...b]); const y = unfold(b); let e = 0, p = 0; for (let i = 100; i < y.length - 100; i++) { e += (y[i] / 32768 - x[i * 2]) ** 2; p += x[i * 2] ** 2; } assert.ok(10 * Math.log10(p / e) > 28, `${10 * Math.log10(p / e)} dB`); assert.equal(wavOf(y).byteLength, 44 + y.length * 2);
  got = null; for (const bad of [{}, { id, i: 0, of: 99, d: '' }, { id: '../x', i: 0, of: 1, d: '' }, { id, i: -1, of: 1, d: '' }, { id, i: 0, of: 1, d: 5 }, { id, i: 0, of: 1, d: '%%%' }]) g(bad); assert.equal(got, null);
  assert.deepEqual(cleanLines([{ who: 'x-ada', text: 'Hi there' }, { who: 'constructor', text: 'Hi there' }, { who: 'x-ada', text: 'x'.repeat(999) }, null, 4]), [{ who: 'x-ada', text: 'Hi there' }]); assert.deepEqual(cleanLines('no'), []);
});

test('on a LAN the quickest computer makes the voices, for everybody', async () => {
  const text = 'Hello from the grid.', id = clip('x-ada', text), wire = [], box = {}; URL.createObjectURL ??= () => 'blob:x';
  const make = (name, pace, isHost) => { const audio = { made: new Map(), known: new Set(), clips: new Map() }, speaker = { on: pace > 0, pace, made: 0, missing: async (L) => L, async make(L, { step }) { for (const l of L) { this.made++; audio.made.set(clip(l.who, l.text), URL.createObjectURL(new Blob([wavOf(new Int16Array(24000).map((_, i) => 9000 * Math.sin(i / 9)), 24000)]))); step?.(); } } }; const peers = new Map(); const C = { audio, speaker, peers, share: createShare({ speaker, audio, peers, say: (to, m) => wire.push(['h', to, m]), tell: (m) => wire.push([name, 0, m]), show: () => ({ on: () => false, redraw() {} }), btn: () => '' }) }; box[name] = C; void isHost; return C; };
  const H = make('h', 1.1, true), g1 = make(1, 2.4), g2 = make(2, 0); H.peers.set(1, { hello: true, talk: 2.4 }); H.peers.set(2, { hello: true, talk: 0 }); assert.equal(g1.share.pace(), 2.4); assert.equal(g2.share.pace(), 0);
  let went = 0; H.share.ready([{ who: 'x-ada', text }], () => { went++; }); for (let k = 0; k < 200 && (!went || wire.length); k++) { while (wire.length) { const [from, to, m] = wire.shift(), n = JSON.parse(JSON.stringify(m)); if (from === 'h') box[to].share.told(n); else H.share.heard(from, n); } await new Promise((r) => setTimeout(r, 5)); }
  assert.equal(went, 1); assert.equal(g1.speaker.made, 1); assert.equal(H.speaker.made, 0); for (const c of [H, g1, g2]) assert.ok(c.audio.made.has(id));
  g1.speaker.on = false; H.speaker.on = false; H.peers.get(1).talk = 0; let at = 0; H.share.ready([{ who: 'x-ada', text: 'Something else.' }], () => { at++; }); assert.equal(at, 1, 'nobody can: the race starts at once');
});

test('the stick is gentle in the middle, whole at the end, and a wheel is left alone', () => {
  for (const f in FEELS) { let was = -1; for (let x = 0; x <= 1.0001; x += 0.02) { const y = stick(x, f); assert.ok(y >= was - 1e-9 && y <= 1.0001); assert.ok(Math.abs(stick(-x, f) + y) < 1e-9); was = y; } assert.equal(stick(0.02, f), 0); } assert.equal(stick(1), 1); assert.ok(stick(0.3) < 0.3);
  const w = { raw: 0.5, steer: 0.5, wheel: true, throttle: 0.5 }; assert.deepEqual(padInto({ ...w }, { feel: 'calm' }, true), w);
  const q = padInto({ raw: 0, r1: true, l1: false, jump: false, sq: true }, { shift: 'shoulder' }, true); assert.ok(q.jump && !q.r1 && !q.sq && q.l1); const menu = padInto({ raw: 0, r1: true, jump: false }, { shift: 'shoulder' }, false); assert.ok(menu.r1 && !menu.jump);
  const S = { input: { families: () => ['sony'] } }; assert.equal(ICON(S, { human: 0, cars: { shift: 'face' } }).stop, 'R1'); assert.equal(ICON(S, { human: 0, cars: { shift: 'shoulder' } }).stop, '✕');
  const spec = CARS.grand ?? CARS.stock, c = { vx: 60, vy: 0, r: 0 }, most = inGrip({ a: 1.6, slipA: 0.12, ...spec }, c, 0.4, 1.2); assert.ok(most < 0.4 && most > 0.05); assert.equal(inGrip({ a: 1.6, slipA: 0.12, ...spec }, { ...c, vx: 5 }, 0.4, 1.2), 0.4);
  for (const how of ['full', 'soft', 'off']) for (const b of [{ speed: 0 }, { speed: 70, rough: 1, loose: 1, scrub: 1, lock: true, buff: 1 }]) for (const v of buzzOf(b, 1.3, how)) assert.ok(v >= 0 && v <= 1 && (how !== 'off' || v === 0));
});

test('the speedometer shows the real speed, in miles for stock cars and kilometers for formula cars', () => {
  assert.equal(readings({ speed: 60, rpm: 7000, gear: 4 }, 'stock').speed, Math.round(60 * 2.23694)); assert.equal(readings({ speed: 60, rpm: 9000, gear: 5 }, 'grand').speed, 216); assert.equal(readings({ speed: 60 }, 'stock').unit, 'mph'); assert.equal(readings({}, 'grand').speed, 0);
});

test('the clatter of an engine is a clean loop', () => { for (const k of ['stock', 'grand']) { const L = clatterLoop(k), x = L.data ?? L.x ?? L; let peak = 0; for (const v of x) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); } assert.ok(peak > 0.05 && peak <= 1.01, `${k} ${peak}`); } });
