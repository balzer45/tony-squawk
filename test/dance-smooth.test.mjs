// A dance may be quick, but no limb and no body is ever somewhere else from one picture to the next: not on the beat, not when the dance starts over, not when it begins or ends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DANCES, Glide } from '../src/render/dances.js';

const near = (d) => Math.abs(d - Math.PI * 2 * Math.round(d / (Math.PI * 2)));
/** Every number of a step, with the share of a limb that is taken. */
const parts = (J) => { const o = {}; if (!J) return o; for (const k of ['up', 'dx', 'dz', 'pitch', 'twist', 'yaw', 'flip', 'roll', 'wheel']) o[k] = J[k] ?? 0; J.head?.forEach((v, i) => { o[`head${i}`] = v; }); for (const s of [-1, 1]) { if (J.hip) o[`hip${s}`] = J.hip(s) * J.hipShare; if (J.knee) o[`knee${s}`] = J.knee(s) * J.kneeShare; if (J.wing) J.wing(s).forEach((v, i) => { o[`wing${s}${i}`] = v * J.arms; }); } J.neck(1).forEach((v, i) => { o[`neck${i}`] = v; }); return o; };
test('no dance jumps', () => {
  for (const [id, f] of Object.entries(DANCES)) { const G = new Glide(), h = 1 / 60; G.to(null, h); let a = {}, worst = 0, at = '';
    for (let i = 0; i < 60 * 12; i++) { const t = 3.3 + i * h, J = G.to(i % 400 < 300 ? f(t * 7, t) : null, h), b = parts(J); for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = near((b[k] ?? 0) - (a[k] ?? 0)); if (d > worst) { worst = d; at = `${k} at ${(i * h).toFixed(2)} s`; } } a = b; if (i === 399) assert.equal(J, null, `${id} comes to rest`); }
    assert.ok(worst < 0.95, `${id}: ${worst.toFixed(2)} in one picture, ${at}`); }
});
test('a first look, and one without time, shows the pose itself', () => { const G = new Glide(), J = DANCES.disco(2, 1), a = G.to(J, 1 / 60); assert.deepEqual(a.wing(1).map((v) => +v.toFixed(6)), J.wing(1).map((v) => +v.toFixed(6))); });
