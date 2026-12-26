// The host waits for whoever is behind, and for nobody who is not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace, waitWord } from '../src/net/pace.js';
import { PATIENCE, createFolk, readPhone } from '../src/party/phones.js';

/** One computer at the end of a line with a delay (seconds, one way) and things still to work through. */
function line(delay) {
  let t = 0, busy = 0; const post = [], P = createPace((id, n) => post.push([Math.max(t + delay, busy) + delay, id, n]), () => t);
  const run = (secs, each = () => {}) => { for (const end = t + secs; t < end;) { t += 0.01; for (let i = 0; i < post.length; i++) if (post[i][0] <= t) { const [, id, n] = post.splice(i--, 1)[0]; P.heard(id, n); } if (each() === false) return; } };
  return { P, run, load: (secs) => { busy = t + secs; }, get t() { return t; }, until() { const a = t; run(60, () => !P.level(1)); return t - a; } };
}
test('a good line is ready at once, a busy one when it has caught up', () => {
  for (const delay of [0.002, 0.03, 0.1]) { const L = line(delay); L.P.reset(1); assert.ok(L.until() < 0.3, `${delay}`); L.load(6); L.P.reset(1); const w = L.until(); assert.ok(w > 5.8 && w < 7, `waited ${w}`); }
});
test('a line that is always slow is not mistaken for one that is behind', () => {
  const L = line(0.35); for (let i = 0; i < 5; i++) { L.P.probe(1); L.run(1); } assert.ok(L.P.usual(1) > 0.6); L.P.reset(1); assert.ok(L.until() < 1); L.load(5); L.P.reset(1); assert.ok(L.until() > 4.8);
});
test('an answer to an older question does not count', () => { const sent = []; let t = 0; const P = createPace((id, n) => sent.push(n), () => t); P.probe(1); P.reset(1); P.heard(1, sent[0]); assert.ok(!P.level(1)); t = 0.1; P.heard(1, sent[1]); assert.ok(P.level(1)); P.reset(1); assert.ok(!P.level(1)); P.drop(1); assert.equal(P.usual(1), null); });
test('names read well', () => { assert.equal(waitWord(['Bo']), 'Bo'); assert.equal(waitWord(['Bo', 'Kiki']), 'Bo and Kiki'); assert.equal(waitWord(['Bo', 'Kiki', 'Al']), 'Bo, Kiki and Al'); assert.equal(waitWord(['Bo', 'Kiki', 'Al', 'Zed']), 'Bo, Kiki and 2 more'); });
test('a phone game waits for slow phones, and for one that has just dropped out, but not for ever', () => {
  let t = 100; const due = [], out = [], F = createFolk({ send: (id, x) => out.push([id, JSON.parse(x)]), now: () => t, later: (f) => due.push(f) }), hi = (id, k, name) => F.hear(id, JSON.stringify({ t: 'hi', key: k.repeat(10), name })), run = (s) => { for (const end = t + s; t < end;) { t += 0.06; for (const f of due.splice(0)) f(); } }, pong = (id) => { const m = out.filter((o) => o[0] === id && o[1].t === 'ping').at(-1)[1]; F.hear(id, JSON.stringify({ t: 'pong', n: m.n })); };
  let n = 0, slow = null; const go = () => n++; F.settle(go); assert.equal(n, 1, 'nobody here'); hi(1, 'a', 'Bo'); hi(2, 'b', 'Kiki'); F.settle(go, (L) => { slow = L; }); F.settle(go); pong(1); run(1.5); assert.equal(n, 1); assert.deepEqual(slow, ['Kiki']); pong(2); run(0.1); assert.equal(n, 2, 'once, though asked twice');
  F.gone(2); F.settle(go); pong(1); run(2); assert.equal(n, 2); hi(5, 'b', 'Kiki'); run(0.1); assert.equal(n, 3); F.settle(go); run(PATIENCE + 0.2); assert.equal(n, 4); assert.equal(readPhone('{"t":"pong","n":-3}'), null);
});
