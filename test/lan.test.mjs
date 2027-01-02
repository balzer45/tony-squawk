// LAN play without a network: a host and a guest in one process, joined by a pretend cable with delay and jitter, on a clock the test controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeOnTrack } from '../src/sim/FlamingoPhysics.js';
import { RaceSim, STEP } from '../src/sim/RaceSim.js';
import { PartySim, STEP as PSTEP } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { SHORTCUT, trackFromCode } from '../src/track/library.js';
import { makeRng } from '../src/core/rng.js';
import { AIDriver } from '../src/sim/AIDriver.js';
import { AI_DATA } from '../src/core/data.js';
import { GuestWire, HostWire, REST, packInput, readInput } from '../src/net/wire.js';
import { Listener, Teller } from '../src/net/graph.js';
import { field } from './helpers.mjs';
import { MODES } from '../src/party/opsModes.js';
import { MAPS } from '../src/party/opsMaps.js';
import { cleanKits } from '../src/party/opsGuns.js';
import { lerp, lerpAngle } from '../src/core/math.js';

const CODE = 'SEASHELL-1042', clock = { t: 0 };
/** The parts of a session the wire touches. */
function table(sim, party, track) {
  const ses = { sim, party, track, acc: 0, view: [], snap() { this.prev = this.list().map((r) => ({ ...r })); }, list: () => sim.racers ?? sim.birds, build(a) { this.view = this.list().map((r, i) => { const p = this.prev[i]; return { ...r, x: lerp(p.x, r.x, a), y: lerp(p.y, r.y, a), z: lerp(p.z, r.z, a), psi: lerpAngle(p.psi, r.psi, a) }; }); }, marks() {} };
  ses.snap(); ses.build(0); return ses;
}
function match(make, { party = false, track = null, delay = [0.004, 0.004], secs = 14, hands, lead = 0 }) {
  const real = performance.now; performance.now = () => clock.t * 1000; clock.t = 1;
  try {
    const step = party ? PSTEP : STEP, rng = makeRng('cable'), host = table(make(4), party, track), guest = table(make(0), party, track), mail = [];
    const post = (to) => { let last = 0; return (m) => { const text = JSON.stringify(m); last = Math.max(last, clock.t + rng.range(...delay)); mail.push({ at: last, to, text }); bytes += to === 'guest' ? text.length : 0; }; }; let bytes = 0;
    const H = new HostWire(host, [{ peer: 1, seat: 0 }], post('guest')), G = new GuestWire(guest, 1, post('host')), fps = 60, me = host.list().find((r) => r.human === 4).id;
    guest.wire = G; const steps = [], hostSteps = []; const legs = new Set(); let leg, was = null, hw = null, acc = 0, off = 0; const total = secs * fps;
    for (let i = 0; i < total; i++) {
      clock.t += 1 / fps; mail.sort((a, b) => a.at - b.at); while (mail.length && mail[0].at <= clock.t) { const m = mail.shift(), d = JSON.parse(m.text); if (m.to === 'guest') G.heard(d); else H.heard(1, d.n, d.p, d.s); }
      const inputs = H.inputs([{ ...REST }]), evs = host.list().map(() => []), told = []; for (acc += 1 / fps; acc >= step - 1e-9; acc -= step) { host.snap(); host.sim.step(inputs); host.list().forEach((r, k) => evs[k].push(...r.events.splice(0))); if (party) told.push(...host.sim.marks.splice(0)); for (const p of inputs) if (p) { p.honk = p.reset = false; if (p.taps) p.taps = []; } }
      H.push(evs, told, 1 / fps); const h = host.list()[me];
      G.pull(guest, 1 / fps, [hands(guest, i / fps)], true, guest.list().map(() => [])); guest.build(guest.acc / step); G.predict(guest, 1 / fps); const v = guest.view[me];
      const world = v.leg === h.leg && v.leg === leg; leg = v.leg; legs.add(leg); if (i > 2 * fps && !h.out && !h.finished && !h.stun && world) { if (was?.v && hw?.v) { const d = [v.x - was.x, v.z - was.z], e = [h.x - hw.x, h.z - hw.z]; steps.push(Math.hypot(d[0] - was.v[0], d[1] - was.v[1])); hostSteps.push(Math.hypot(e[0] - hw.v[0], e[1] - hw.v[1])); was = { x: v.x, z: v.z, v: d }; hw = { x: h.x, z: h.z, v: e }; } else { was = was ? { x: v.x, z: v.z, v: [v.x - was.x, v.z - was.z] } : { x: v.x, z: v.z }; hw = hw ? { x: h.x, z: h.z, v: [h.x - hw.x, h.z - hw.z] } : { x: h.x, z: h.z }; } off = Math.max(off, Math.hypot(v.x - h.x, v.z - h.z)); } else was = hw = null;
    }
    const q = (a, p) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)]; return { host, guest, H, G, me, legs, bytes: bytes / total, off, jerk95: q(steps, 0.95), host95: q(hostSteps, 0.95), jerk99: q(steps, 0.99), host99: q(hostSteps, 0.99) };
  } finally { performance.now = real; }
}
const racer = () => { let ai; return (ses) => { const r = ses.sim.locals()[0]; ai ??= new AIDriver(AI_DATA.archetypes.drifter, { corner: 0.9, pace: 1, reaction: 0.1, wobble: 0.3 }, 'hands'); return { ...REST, ...ai.control(r, ses.sim, 1 / 60) }; }; };
const race = (opts) => { const track = trackFromCode(CODE), make = (seat) => new RaceSim(track, field(CODE, 1, 6).map((e, i) => ({ ...e, human: i === 5 ? seat : -1, ...(seat ? {} : { ai: undefined }) })), { laps: 2 }); return match(make, { track, hands: racer(), ...opts }); };
const fight = (id, opts) => { const make = (seat) => new PartySim(id, Array.from({ length: GAMES[id].squad ?? 6 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i ? -1 : seat, mods: {}, skill: 0.6 })), { seed: 'LAN' }); return match(make, { party: true, hands: (s, t) => ({ ...REST, analog: true, mx: Math.sin(t * 1.3), my: Math.cos(t * 0.7), ax: Math.sin(t * 2) * 0.5, throttle: Math.sin(t) > 0.6 ? 1 : 0, jump: s.sim.time > opts.leap && s.sim.time < opts.leap + 0.15 }), ...opts }); };

test('a guest drives its own bird in a race: smooth, and close to where the host has it', () => {
  for (const [name, delay] of [['wired', [0.001, 0.004]], ['busy Wi-Fi', [0.012, 0.04]]]) {
    const r = race({ delay }); if (process.env.SHOW) console.log(name, { off: r.off, jerk95: r.jerk95, host95: r.host95, jerk99: r.jerk99, host99: r.host99, bytes: r.bytes });
    assert.ok(r.host.list()[r.me].speed > 10, 'the host really drives the guest\'s bird'); assert.ok(r.jerk95 < r.host95 * 2 + 0.03, `${name}: jerk ${r.jerk95} against ${r.host95}`); assert.ok(r.off < 6, `${name}: ${r.off} m apart`);
  }
});
test('a guest runs through a Grand Tour portal as smoothly as the host does', () => {
  const code = 'TOUR/CABLE-7', track = trackFromCode(code), t = track.legs[0], back = (s) => s.racers.forEach((r, i) => { const q = t.goal - 190 - i * 6; placeOnTrack(r, t, q, i % 2 ? 3 : -3); r.dist = q; });
  for (const delay of [[0.001, 0.004], [0.012, 0.04]]) {
    const make = (seat) => { const s = new RaceSim(track, field(code, 1, 6).map((e, i) => ({ ...e, human: i === 5 ? seat : -1, ...(seat ? {} : { ai: undefined }) })), { mode: 'tour' }); back(s); return s; }, r = match(make, { track, hands: racer(), delay, secs: 16 });
    if (process.env.SHOW) console.log('portal', delay, { legs: [...r.legs], off: r.off, jerk95: r.jerk95, host95: r.host95, bytes: r.bytes });
    assert.deepEqual([...r.legs], [0, 1], 'once through, and no flicker back'); assert.equal(r.guest.list()[r.me].leg, 1); assert.ok(r.off < 6, `${r.off} m apart`); assert.ok(r.jerk95 < r.host95 * 2 + 0.03, `jerk ${r.jerk95} against ${r.host95}`);
  }
});
test('a guest turns into a shortcut and out of it as smoothly as the host does', () => {
  const track = trackFromCode(SHORTCUT), c = track.cuts[0], back = (s) => s.racers.forEach((r, i) => { const q = c.s0 - 130 - i * 6; placeOnTrack(r, track, q, i % 2 ? 3 : -3); r.dist = q; }), was = AIDriver.prototype.shortcut; AIDriver.prototype.shortcut = () => true;
  try { for (const delay of [[0.001, 0.004], [0.012, 0.04]]) {
    const ways = new Set(), make = (seat) => { const s = new RaceSim(track, field(SHORTCUT, 1, 6).map((e, i) => ({ ...e, human: i === 5 ? seat : -1, ...(seat ? {} : { ai: undefined }) })), { laps: 2 }); back(s); return s; }, hand = racer(), r = match(make, { track, hands: (s, t) => { ways.add(s.view.find((v) => v.human === 0)?.via); return hand(s, t); }, delay, secs: 26 });
    if (process.env.SHOW) console.log('shortcut', delay, { ways: [...ways], off: r.off, jerk95: r.jerk95, host95: r.host95 });
    assert.deepEqual([...ways].sort(), [0, 1]); assert.equal(r.guest.list()[r.me].via, 0, 'and out again'); assert.ok(r.host.list()[r.me].dist > c.s1); assert.ok(r.off < 6, `${r.off} m apart`); assert.ok(r.jerk95 < r.host95 * 2 + 0.03, `jerk ${r.jerk95} against ${r.host95}`);
  } } finally { AIDriver.prototype.shortcut = was; }
});
test('a guest moves its own bird in Beak Ops, the brawl, the battle royale and Long Shot', () => {
  for (const id of ['ops', 'brawl', 'royale', 'longShot']) for (const delay of [[0.001, 0.004], [0.012, 0.04]]) {
    const r = fight(id, { delay, secs: 12, leap: { royale: 1, longShot: 2.4 }[id] }); if (process.env.SHOW) console.log(id, delay, { off: r.off, jerk95: r.jerk95, host95: r.host95, jerk99: r.jerk99, host99: r.host99, bytes: r.bytes });
    assert.ok(r.jerk95 < r.host95 * 2 + 0.03, `${id}: jerk ${r.jerk95} against ${r.host95}`); assert.ok(r.off < 3, `${id}: ${r.off} m apart`);
  }
});
test('every minigame reaches the guest complete', () => {
  for (const id of Object.keys(GAMES)) {
    const make = () => new PartySim(id, Array.from({ length: GAMES[id].squad ?? 6 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < 2 ? i : -1, mods: {}, skill: 0.6 })), { seed: 'NET' }), a = make(), b = make(), T = new Teller(a), L = new Listener(b);
    for (let i = 0; i < 60 * 20 && a.phase !== 'done'; i++) { a.step([{ mx: Math.sin(i / 40), my: 1, fire: i % 50 < 20 }, { mx: -0.5, my: 0.5 }]); a.birds.forEach((x) => { x.events.length = 0; }); a.marks.length = 0; L.apply(JSON.parse(JSON.stringify(T.diff()))); }
    // Whatever is inside, apart from each computer's own business, has to be the same on both sides.
    const own = new Set(['used', 'human', 'ai', 'benched', 'mind', 'inp', 'events', 'rng', 'game', 'held', 'marks', 'look', 'hit', 'at']), done = new Set(), same = (x, y, path) => { if (done.has(x)) return; done.add(x); for (const k of Object.keys(x)) { if (own.has(k) || typeof x[k] === 'function' || x[k] === undefined || (ArrayBuffer.isView(x) && !(x instanceof Int8Array))) continue; const p = x[k], q = y[k]; if (p && typeof p === 'object') { assert.ok(q && typeof q === 'object', `${path}.${k} is missing`); if (Array.isArray(p)) assert.equal(p.length, q.length, `${path}.${k} length`); same(p, q, `${path}.${k}`); } else assert.ok(p === q || Math.abs(p - q) < 1e-2, `${path}.${k}: ${p} / ${q}`); } }; same(a, b, id);
    a.birds.forEach((p, i) => { const q = b.birds[i]; for (const k of ['x', 'y', 'z', 'psi', 'score', 'hp', 'out', 'ammo']) if (k in p) assert.ok(p[k] === q[k] || typeof p[k] === 'object' || Math.abs(p[k] - q[k]) < 1e-2, `${id} ${k}: ${p[k]} / ${q[k]}`); if (p.hits) assert.deepEqual([...p.hits], [...q.hits], `${id} hits`); }); if (a.cells) assert.deepEqual([...a.cells], [...b.cells], `${id} cells`);
  }
});
test('the names to vote on in Flamin-Who? reach the guest', () => {
  const make = () => new PartySim('who', Array.from({ length: 6 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, skill: 0.6 })), { seed: 'NET' }), a = make(), b = make(), T = new Teller(a), L = new Listener(b); let seen = 0;
  for (let i = 0; i < 60 * 240 && a.phase !== 'done' && seen < 300; i++) { a.step([]); a.birds.forEach((x) => { x.events.length = 0; }); a.marks.length = 0; L.apply(JSON.parse(JSON.stringify(T.diff()))); if (a.stage === 'vote') { seen++; assert.deepEqual(GAMES.who.notes(b).map((n) => [n.text, n.more]), GAMES.who.notes(a).map((n) => [n.text, n.more])); assert.ok(GAMES.who.notes(b).length > 3); } }
  assert.ok(seen > 60, `voted for ${seen} steps`);
});
test('every Beak Ops mode, with its bombs, eggs, crates and killstreaks, looks the same on both computers', () => {
  const maps = Object.keys(MAPS); Object.keys(MODES).forEach((mode, i) => {
    const extra = { mode, map: maps[(i * 4 + 5) % maps.length], twist: 'none' }, make = () => new PartySim('ops', Array.from({ length: GAMES.ops.variant(extra).squad }, (_, k) => ({ key: `B${k}`, name: `B${k}`, human: k < 1 ? k : -1, mods: {}, skill: 0.6, kits: cleanKits(null) })), { seed: 'NET', extra }), a = make(), b = make(), T = new Teller(a), L = new Listener(b);
    for (let n = 0; n < 60 * 30 && a.phase !== 'done'; n++) { if (n % 400 === 399) { const x = a.birds[1 + (n % 5)]; if (!x.out && a.rule.streaks) x.perks.push(['sentry', 'gunship', 'gulls', 'supply', 'carpet'][((n + 1) / 400) % 5]); } a.step([{ mx: Math.sin(n / 40), my: 1, fire: n % 50 < 20 }]); a.birds.forEach((x) => { x.events.length = 0; }); a.marks.length = 0; L.apply(JSON.parse(JSON.stringify(T.diff()))); }
    a.birds.forEach((p, k) => { const q = b.birds[k]; for (const f of ['x', 'y', 'z', 'view', 'hp', 'kills', 'gun', 'parts', 'team', 'streak', 'plates', 'out']) assert.ok(p[f] === q[f] || Math.abs(p[f] - q[f]) < 1e-2, `${mode} ${f}: ${p[f]} / ${q[f]}`); assert.equal(p.perks.join(), q.perks.join()); }); assert.equal(a.goals.join(), b.goals.join(), mode);
    for (const k of ['drops', 'guns', 'ships', 'gulls', 'nades', 'fires', 'spots', 'tags']) { assert.equal(a[k]?.length, b[k]?.length, `${mode} ${k}`); a[k]?.forEach((q, j) => { assert.ok(Math.abs(q.x - b[k][j].x) < 1e-2 && Math.abs(q.z - b[k][j].z) < 1e-2, `${mode} ${k}`); }); } if (a.bomb) assert.equal(a.bomb.planted, b.bomb.planted); assert.equal(a.rule.status?.(a, a.birds[0]), b.rule.status?.(b, b.birds[0]));
  });
});
test('nothing strange gets through as input', () => {
  const p = readInput([['9', NaN, -50, null, {}], 'x', 3, [0, 9, 'a', 3]]); assert.equal(p.throttle, 1); assert.equal(p.brake, 0); assert.equal(p.steer, -1); assert.equal(p.mx, 0); assert.deepEqual(p.taps, [0, 3]); assert.equal(p.honk, true);
  const q = readInput(JSON.parse(JSON.stringify(packInput({ ...REST, steer: 0.5, drift: true, taps: [2] })))); assert.equal(q.steer, 0.5); assert.equal(q.drift, true); assert.equal(q.boost, false); assert.deepEqual(q.taps, [2]); for (const bad of [null, 5, 'x', {}, [[]]]) assert.equal(readInput(bad).steer, 0);
});
test('a guest dances to what it sees: a tap on the beat counts as on the beat', () => {
  for (const delay of [[0.001, 0.004], [0.012, 0.04]]) {
    let done = 0; const r = fight('danceOff', { delay, secs: 24, hands: (ses) => { const s = ses.sim, w = ses.wire, now = s.time - Math.max(0, w.b - (w.play ?? w.b)), n = s.notes[done]; if (n && s.phase === 'play' && now >= n.t - 0.008) { done++; return { ...REST, taps: [n.lane] }; } return REST; } });
    const hits = r.host.list()[r.me].hits, seen = [...hits].slice(0, done - 2); assert.ok(seen.length > 8 && seen.filter((h) => h === 2).length > seen.length * 0.9, `${seen}`);
  }
});
