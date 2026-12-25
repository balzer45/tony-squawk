// Ways to throw, runners who drag a tackler along, zones that turn into man to man, option routes and safeties that change their depth.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf } from '../src/party/setups.js';
import { BLUE, FILL, GOLD, gradeOf, pass, who } from '../src/party/flootball.js';
import { COVERS, PLAYS } from '../src/party/flootPlays.js';
const start = (humans, seed, throws = 'place') => new PartySim('flootball', Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: humans[i] ?? -1, skill: 0.6 })), { seed, extra: { floot: { size: 11, mins: 5, sides: 'mixed', only: '', throws } } });
const none = { mx: 0, my: 0, ax: 0, ay: 0, wx: 0, wz: 0 }, step = (s, p) => { s.step(s.birds.some((b) => b.human >= 0) ? [{ ...none, ...p }] : []); for (const b of s.birds) { for (const e of b.events) if (e.type === 'say') (s.said ??= []).push(e.text); b.events.length = 0; } s.marks.length = 0; };
/** A quarterback with a player, a second after the snap of a pass. */
function drop(seed, throws) { for (let i = 0; i < 12; i++) { const s = start([0], seed + i, throws), me = () => s.birds.find((b) => b.human === 0); let n = 0; while (n++ < 60 * 600) { const c = me(), P = s.pick?.[c.team]; if (s.play === 'call' && s.t > 0.4 && s.g.off === c.team && s.g.mode === 'play') { const id = P.list.find((q) => PLAYS[q]?.type === 'pass' && PLAYS[q].form && !PLAYS[q].quick); if (id) { P.i = P.list.indexOf(id); P.ok = true; break; } } step(s); } for (let k = 0; k < 500 && s.play !== 'set'; k++) step(s); for (let k = 0; k < 25; k++) step(s); step(s, { jump: true }); for (let k = 0; k < 45; k++) step(s); if (s.play === 'live' && s.ball.by === me().id && !me().down && !s.P.gave && !s.P.crossed && s.P.icons[1] >= 0) return s; } assert.fail('never got a throw off'); }
const press = (s, secs, more = {}) => { const n = Math.round(secs * 60); for (let i = 0; i < n && !s.P.thrown; i++) step(s, { circle: true, ...more }); for (let i = 0; i < 14 && !s.P.thrown; i++) step(s, more); return s; };

test('the rules card offers four ways to throw, and an older card gets the usual one', () => {
  const o = setupOf({ flootball: { what: 'game', size: 11, mins: 2, sides: 'mixed' } }, 'flootball'); assert.equal(o.throws, 'place'); const S = SETUPS.flootball; assert.equal(S.list(o, 'throws').length, 4); for (const [id] of S.list(o, 'throws')) { S.put(o, 'throws', id); assert.ok(S.ok(o)); assert.equal(S.extra(o).floot.throws, id); assert.ok(S.rows(o).find((r) => r[0] === 'throws')[2]); } S.put(o, 'throws', 'nonsense'); assert.ok(!S.ok(o));
});
test('a tap is a lob, a short press a touch pass, a long one a bullet: each gets there sooner', () => {
  const speed = (secs) => { const s = press(drop('TOUCH', 'place'), secs); assert.ok(s.P.thrown); const o = s.ball; return Math.hypot(o.vx, o.vz); }; const [lob, touch, bullet] = [0.05, 0.19, 0.4].map(speed); assert.ok(lob < touch - 3 && touch < bullet - 3, [lob, touch, bullet].join());
});
test('the power meter: gold beats blue beats red, and red sails past', () => {
  assert.deepEqual([0.1, BLUE[0], (GOLD[0] + GOLD[1]) / 2, BLUE[1], 1].map(gradeOf), ['short', 'blue', 'gold', 'blue', 'red']);
  const words = (secs) => { const s = press(drop('METER', 'meter'), secs); assert.ok(s.P.thrown); return s.said; }; assert.ok(words(FILL * 0.65).includes('Perfect!')); assert.ok(words(FILL * 1.05).includes('Too much'));
  const miss = (u) => { let sum = 0; for (let i = 0; i < 40; i++) { const s = drop.kept ??= drop('SPREAD', 'meter'), q = s.birds[s.ball.by] ?? s.birds[drop.by], e = s.birds[s.P.icons[1]]; drop.by = q.id; Object.assign(s.ball, { by: q.id, mode: 'held', x: q.x, y: 2, z: q.z }); pass(s, q, e, 0.65 - 1e-6); const base = [s.ball.tx, s.ball.tz]; Object.assign(s.ball, { by: q.id, mode: 'held', x: q.x, y: 2, z: q.z }); pass(s, q, e, u); sum += Math.hypot(s.ball.tx - base[0], s.ball.tz - base[1]); } return sum / 40; }; assert.ok(miss(0.65) < miss(0.95), 'gold lands closer to gold than red does');
});
test('with classic throws the stick does nothing, with placement it leads the receiver', () => {
  const at = (throws, more) => { const s = press(drop('LEAD', throws), 0.05, more); return [s.ball.tx, s.ball.tz]; }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); assert.ok(far(at('classic', {}), at('classic', { mx: 1 })) < 0.6); { const a = at('place', {}), b = at('place', { mx: 1 }), c = at('classic', { mx: 1 }), d = at('classic', {}); console.log(JSON.stringify({ a, b, c, d })); assert.ok(far(a, b) > 1.4); }
});
test('whole games: somebody drags a tackler along now and then, zones pick up receivers, and nothing gets stuck', () => {
  let hauls = 0, mates = 0, far = 0; for (const seed of ['a', 'b']) { const s = start([], seed); let was = null; for (let n = 0; n < 60 * 500 && s.phase !== 'done'; n++) { step(s); const H = s.P?.haul; if (H && !was) { hauls++; was = { z: s.birds[H.c].z, t: 0 }; } if (H) { was.t++; assert.ok(was.t < 60, 'over within a second'); far = Math.max(far, Math.abs(s.birds[H.c].z - was.z)); } else was = null; if (s.birds.some((b) => b.job?.mate !== undefined)) mates++; } } assert.ok(hauls > 1 && mates > 60, `${hauls} ${mates}`); assert.ok(far > 0.5 && far < 6, `${far}`);
});
test('the new coverages have four deep or three, and Cover 6 leaves one bird half the field', () => {
  const s = start([], 'SIX'); for (const id of ['match3', 'match4', 'six']) { let tries = 0; while (tries++ < 60 * 900) { step(s); if (s.play === 'set' && s.g.mode === 'play') { const P = s.pick[1 - s.g.off]; if (!P.list.includes(id)) P.list.push(id); P.i = P.list.indexOf(id); } if (s.play === 'live' && s.P.t < 0.05 && s.pick[1 - s.g.off].list[s.pick[1 - s.g.off].i] === id && ['run', 'pass'].includes(s.P.kind)) break; } const D = s.side[1 - s.g.off].filter((b) => b.job?.k === 'deep'); assert.equal(D.length, COVERS[id].deep, id); if (id === 'six') assert.equal(D.filter((b) => b.job.w === 24).length, 1); else assert.ok(D.every((b) => b.job.match)); }
});
