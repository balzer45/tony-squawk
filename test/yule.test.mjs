import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { festive, setSeason, yule } from '../src/core/season.js';
import { FlamingoModel } from '../src/render/FlamingoModel.js';
import { SantaFlight, hidingPlace, kindOf, resting, sleighTeam, visit } from '../src/render/sleigh.js';
import { SAYS, SANTA, santaLines, saysFor } from '../src/story/santa.js';
import { clip } from '../src/story/spoken.js';
import { free, yuleSpots } from '../src/hangout/yule.js';
import { PLACES } from '../src/hangout/places.js';
import { HANG, newHang, solid } from '../src/hangout/hang.js';
import { PartySim } from '../src/party/PartySim.js';
import { newSave } from '../src/game/Save.js';
import { folkOf } from '../src/hangout/people.js';
import { hangTinsel, style } from '../src/ui/tinsel.js';
import * as THREE from 'three';
const ears = () => { const said = []; return { said, lips: new Map(), has: () => true, say(id) { said.push(id); return true; } }; };

test('Christmas is from the morning of December 24 to the end of January 1, and never otherwise', () => {
  for (const d of [[2026, 11, 24], [2026, 11, 25, 12], [2026, 11, 31, 23, 59], [2027, 0, 1], [2027, 0, 1, 23, 59, 59]]) assert.ok(festive(new Date(...d)), d.join());
  for (const d of [[2026, 11, 23, 23, 59, 59], [2027, 0, 2], [2026, 6, 4], [2026, 10, 25], [2027, 0, 24]]) assert.ok(!festive(new Date(...d)), d.join());
  setSeason(true); assert.ok(yule()); setSeason(false); assert.ok(!yule()); setSeason(null); assert.equal(yule(), festive());
});
test('hats are for everybody but the players, and only at Christmas', () => {
  const size = (npc) => { let n = 0; new FlamingoModel({ body: '#ff4f8b' }, { simple: true, npc }).root.traverse((o) => { if (o.isMesh) n++; }); return n; };
  setSeason(false); const plain = size(true), mine = size(false); assert.equal(plain, mine); setSeason(true); assert.equal(size(true), plain + 1); assert.equal(size(false), mine); setSeason(null);
});
test('the dressing of a hangout is in nobody\'s way, and he hides in every one of them', () => {
  const li = 9; PLACES.forEach((P, i) => {
    const save = newSave(), S = P.solids.map(solid), folk = folkOf(save, i), spots = yuleSpots(P, S, folk); assert.equal(spots[0]?.[4], 'tree', P.id); assert.ok(spots.length >= 6, `${P.id} ${spots.length}`);
    for (const [x, z, r] of spots) assert.ok(free(P, S, x, z, r), `${P.id} ${x} ${z}`); const den = hidingPlace(P, S, free, folk); assert.ok(den, P.id); assert.ok(free(P, S, den[0], den[1], 1), P.id); assert.ok(Math.hypot(den[0] - P.start[0], den[1] - P.start[1]) >= 18, P.id); assert.deepEqual(hidingPlace(P, S, free, folk), den);
  });
});
test('he flies past in every mode at Christmas, in every pane, and calls once; the rest of the year he never does', () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 900); cam.position.set(0, 6, 0); cam.lookAt(0, 4, 30); let seen = 0;
  for (const [ses, kind] of [[{ ctx: 'quick' }, 'race'], [{ ctx: 'hang', party: true, id: 'hang' }, 'any'], [{ ctx: 'party', party: true, id: 'hoops' }, 'sport'], [{ ctx: 'party', party: true, id: 'ops', first: true }, 'fight'], [{ ctx: 'party', party: true, id: 'kingdom' }, 'quiz'], [{ ctx: 'party', party: true, id: 'formula', motor: {} }, 'race'], [{ ctx: 'party', party: true, id: 'sink' }, 'party']]) {
    assert.equal(kindOf(ses), kind); ses.world = { scene }; const A = ears(), F = new SantaFlight(A, () => 0.5), P = () => [{ camera: cam }, { camera: cam }]; let on = 0;
    setSeason(true); for (let t = 0; t < 70; t += 1 / 30) { const ps = F.fly(ses, P(), 1 / 30, true); assert.equal(ps.length, 2); if (ps[0].before) { on++; for (const p of ps) { p.before(); assert.equal(F.G.parent, scene); const v = F.G.position.clone().project(cam); assert.ok(v.y > 0.4 && v.y < 0.9, `${kind} stays in the upper part of the picture (${v.y})`); assert.ok([...F.G.position.toArray()].every(Number.isFinite)); } } }
    assert.ok(on > 200 && on < 280, `${kind} ${on}`); assert.equal(F.G.parent, null, 'and is gone again'); assert.equal(A.said.length, 1); assert.ok(saysFor(kind).some((t) => clip(SANTA, t) === A.said[0])); seen++;
    setSeason(false); const B = ears(), Q = new SantaFlight(B, () => 0.5); for (let t = 0; t < 200; t += 0.1) { const ps = P(); assert.equal(Q.fly(ses, ps, 0.1, true), ps); } assert.equal(B.said.length, 0); setSeason(null);
  } assert.equal(seen, 7);
  setSeason(true); const F = new SantaFlight(ears(), () => 0); for (let t = 0; t < 200; t += 0.1) assert.equal(F.fly({ ctx: 'quick', world: { scene } }, [{ camera: cam }], 0.1, false)[0].before, undefined, 'not while nothing moves'); setSeason(null);
});
test('whoever walks up to him in his hiding place hears something new each time, but not all the time', () => {
  const den = { m: resting(), x: 5, z: 5, rest: 0 }, A = ears(); assert.equal(visit(den, [{ x: 20, z: 5 }], A, 0.1, 0), null); const a = visit(den, [{ x: 6, z: 5 }], A, 0.1, 0); assert.ok(SAYS.found.includes(a)); assert.equal(visit(den, [{ x: 6, z: 5 }], A, 0.1, 0), null); const b = visit(den, [{ x: 6, z: 5 }], A, 20, 0); assert.ok(b && b !== a); assert.equal(A.said.length, 2); assert.equal(visit(den, [{ x: 6, z: 5 }], null, 20, 0), null);
});
test('Santa is recorded, every word, and light enough to draw four times', () => {
  const have = new Set(JSON.parse(fs.readFileSync(new URL('../data/voice/list.json', import.meta.url), 'utf8'))); for (const [who, t] of santaLines()) assert.ok(have.has(clip(who, t)), t);
  let n = 0; sleighTeam().traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count / 3; }); assert.ok(n < 22000, `${n} triangles`);
});
test('the menus are dressed at Christmas only, nothing of it can be clicked, and it goes away with the menu', () => {
  const el = () => { const e = { style: {}, kids: [], setAttribute() {}, append(...k) { e.kids.push(...k); } }; return e; }, on = new Set(), out = [], panel = { hidden: false, firstElementChild: {}, talk: false, querySelector: (q) => (q === '.say' && panel.talk ? {} : null), before: (e) => out.push(e), after: (e) => out.push(e) };
  const doc = { createElement: el, head: el(), body: { classList: { toggle: (c, v) => { if (v) on.add(c); else on.delete(c); } } } }; let look; const was = globalThis.MutationObserver; globalThis.MutationObserver = class { constructor(f) { look = f; } observe() {} };
  try { setSeason(false); assert.equal(hangTinsel(panel, doc), false); assert.equal(out.length, 0); setSeason(true); assert.ok(hangTinsel(panel, doc)); assert.deepEqual(out.map((e) => e.id).sort(), ['drift', 'tinsel']); assert.ok(on.has('merry')); panel.hidden = true; look(); assert.ok(!on.has('merry'), 'gone while you play'); panel.hidden = false; panel.talk = true; look(); assert.ok(!on.has('merry'), 'not over a conversation'); panel.talk = false; look(); assert.ok(on.has('merry')); setSeason(false); look(); assert.ok(!on.has('merry'), 'and after New Year it comes down'); } finally { setSeason(null); globalThis.MutationObserver = was; }
  assert.match(style(), /#tinsel,#drift\{[^}]*pointer-events:none/);
});

test('the garland scrolls away with a long menu, so it never hangs over words', () => {
  const was = globalThis.MutationObserver; let go; globalThis.MutationObserver = class { observe() {} }; const el = () => ({ style: {}, setAttribute() {}, append() {} }), out = [], doc = { head: { append() {} }, createElement: el, body: { classList: { toggle() {} } } };
  const panel = { scrollTop: 0, hidden: false, firstElementChild: {}, querySelector: () => null, before() {}, after: (e) => out.push(e), addEventListener: (k, f) => { if (k === 'scroll') go = f; } };
  try { for (const season of [true, 'spook']) { out.length = 0; setSeason(season); assert.ok(hangTinsel(panel, doc)); const [top] = out; assert.equal(top.id, 'tinsel'); assert.ok(!top.style.transform); panel.scrollTop = 80; go(); assert.equal(top.style.transform, 'translateY(-80px)'); panel.currentCSSZoom = 1.5; go(); assert.equal(top.style.transform, 'translateY(-120px)'); panel.scrollTop = 0; go(); assert.equal(top.style.transform, ''); delete panel.currentCSSZoom; } } finally { setSeason(null); globalThis.MutationObserver = was; }
});
