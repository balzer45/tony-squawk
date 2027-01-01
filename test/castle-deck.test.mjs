// The castle films are dealt from a pack the browser remembers: the rest of the cycle, the film last on and the last five. These tests use their own
// fake storage, so they never touch a real browser's memory, and they never leave one behind for the next test.
import test from 'node:test';
import assert from 'node:assert/strict';
const { SHOWS, dealShow } = await import('../src/party/castleShots.js');
const { PartySim } = await import('../src/party/PartySim.js');
const { CUTS } = await import('../src/party/cut.js');
const { HUB, spotOf } = await import('../src/party/kingdom.js');

const IDS = SHOWS.map((o) => o.id), of = (L) => L.map((n) => SHOWS[n].id);
const park = (seed, extra = {}, humans = 1, n = 2) => new PartySim('kingdom', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.8 })), { seed, extra: { film: true, trip: { len: 'long' }, ...extra } });

/** A stand-in for the browser's own store: it counts what the game asks of it, and can refuse everything like a private window does. */
function blank() {
  const st = { map: new Map(), reads: 0, writes: 0, blocked: false, getItem(k) { st.reads++; if (st.blocked) throw new Error('no storage here'); return st.map.get(k) ?? null; }, setItem(k, v) { st.writes++; if (st.blocked) throw new Error('no storage here'); st.map.set(k, String(v)); } };
  return st;
}
const remember = (st = blank()) => ((globalThis.localStorage = st), st);
const forget = () => { delete globalThis.localStorage; };
const recordOf = (st) => JSON.parse([...st.map.values()][0]);
/** A record as an older browser might have left it: the first draw makes the key, then it is overwritten. */
const put = (st, raw) => { if (!st.map.size) dealShow({ seed: 'key' }); st.map.set([...st.map.keys()][0], typeof raw === 'string' ? raw : JSON.stringify(raw)); };

/** The pack the game would keep if it had nowhere to remember it. */
const dealt = (seed, n) => { forget(); const s = park(seed); return Array.from({ length: n }, () => dealShow(s)); };

test('a remembered pack carries on across games and reloads: all thirty-one films before one comes again', () => {
  const st = remember(), ten = of(Array.from({ length: 10 }, () => dealShow(park('one'))));
  const rest = of(Array.from({ length: 21 }, () => dealShow(park('two', {}, 2, 3))));   // a new game, and a reload: the same pack goes on
  assert.equal(new Set([...ten, ...rest]).size, 31, 'no film comes twice before the pack is out'); assert.deepEqual([...ten, ...rest].sort(), [...IDS].sort());
  const rec = recordOf(st); assert.equal(rec.last, rest.at(-1)); assert.equal(rec.recent.length, 5); assert.deepEqual(rec.recent, [...ten, ...rest].slice(-5).reverse());
  assert.deepEqual(rec.deck, [], 'the pack is out'); for (const id of rec.recent) assert.ok(IDS.includes(id), `${id} is not a film`);
  const next = of(Array.from({ length: 5 }, () => dealShow(park('three'))));
  for (const id of next) assert.ok(!rec.recent.includes(id), `${id} comes again inside the last five`);   // a new pack opens clear of the last few
  const after = recordOf(st); assert.equal(after.deck.length, IDS.length - 5); assert.equal(after.recent[0], next.at(-1));
});

test('no film is dealt for a cut there is no room for, and none at all without films or inside a party', () => {
  const st = remember(), s = park('guards'), b = s.birds[0];
  const arrive = () => { Object.assign(s, { phase: 'play', turn: 0, stage: 'walk', way: [HUB], left: 0.01, span: 1 }); const p = spotOf(s, b, HUB); Object.assign(b, { x: p.x, z: p.z }); s.step([]); };
  dealShow(park('guards'));   // one pack on record, so that a draw would be easy to see in it
  const before = recordOf(st), writes = st.writes;
  /* the forty castle cuts are used up: cut() would refuse, so nothing may be spent on it */
  Object.assign(s, { film: true, limit: 21600, cuts: { castle: CUTS.castle[0] }, cut: undefined, no: 0 }); arrive();
  assert.equal(s.cut, undefined); assert.equal(st.writes, writes); assert.deepEqual(recordOf(st), before);
  /* films switched off, and a party's short game: the same */
  Object.assign(s, { film: false, cuts: {}, cut: undefined }); arrive(); assert.equal(s.cut, undefined);
  Object.assign(s, { film: true, limit: 900, cuts: {}, cut: undefined }); arrive(); assert.equal(s.cut, undefined);
  assert.equal(st.writes, writes); assert.deepEqual(recordOf(st), before);
  /* and when there is room, exactly one film comes, and only then is one spent */
  Object.assign(s, { film: true, limit: 21600, cuts: {}, cut: undefined }); arrive();
  assert.equal(s.cut?.kind, 'castle'); assert.ok(IDS.includes(SHOWS[s.cut.n].id));
  assert.equal(st.writes, writes + 1); const rec = recordOf(st);
  assert.equal(rec.last, SHOWS[s.cut.n].id); assert.equal(rec.recent[0], rec.last); assert.equal(rec.deck.length, before.deck.length - 1);
});

test('a game built for a preview or as a guest remembers nothing and deals nothing', () => {
  const st = remember(), s = park('preview');
  for (let i = 0; i < 200; i++) s.step([{ jump: true, mx: 0.4 }]);
  assert.equal(st.reads, 0); assert.equal(st.writes, 0);   // nothing is read or written before a film is dealt
  const keys = Object.keys(s);
  dealShow(s);
  assert.deepEqual(Object.keys(s), keys, 'the pack is not kept on the game itself, so only n travels');   // the host sends n only
  assert.equal(s.shows, undefined); assert.ok(!('castle' in s));
});

test("the pack never draws from the game's own generator, so a remembered film cannot move the questions", () => {
  remember(); const noisy = { seed: 'stream', rng: { int() { throw new Error('the game\'s own generator was used'); }, pick() { throw new Error('used'); }, chance() { throw new Error('used'); }, range() { throw new Error('used'); }, next() { throw new Error('used'); } } };
  for (let i = 0; i < 40; i++) assert.ok(IDS.includes(SHOWS[dealShow(noisy)].id));
  forget(); const a = park('stream'), b = park('stream'), n = Array.from({ length: 8 }, () => dealShow(a)).map((x) => SHOWS[x].id);
  assert.deepEqual(n, of(Array.from({ length: 8 }, () => dealShow(b))));   // the same seed runs the same films
  const one = park('streams'), two = park('streams'); dealShow(one);
  const draw = (s) => [s.rng.next(), s.rng.next(), s.rng.next(), s.rng.int(0, 99)];
  assert.deepEqual(draw(one), draw(two), 'dealing moved nothing of the game on');
});

test('with nowhere to remember it, each game keeps its own pack and the seed decides the order', () => {
  forget(); const L = of(dealt('solo', 62));
  assert.equal(new Set(L.slice(0, 31)).size, 31); assert.equal(new Set(L.slice(31)).size, 31);
  for (let i = 1; i < L.length; i++) assert.notEqual(L[i], L[i - 1], 'never the same film twice in a row');
  const starts = new Set(Array.from({ length: 40 }, (_, k) => SHOWS[dealt(`seed${k}`, 1)[0]].id));
  assert.ok(starts.size >= 8, `${starts.size} different beginnings`);
  const st = remember(), kept = [...of(Array.from({ length: 3 }, () => dealShow(park('solo')))), ...of(Array.from({ length: 3 }, () => dealShow(park('solo'))))];
  assert.deepEqual(kept, L.slice(0, 6), 'remembered, a browser goes on with the pack where two forgetful games would each start again');
  assert.ok(st.writes >= 6); forget();
});

test('a store that reads but will not write is no loss: the game keeps its own pack and deals all thirty-one', () => {
  /* quota reached: setItem throws, and the read gives nothing back */
  const st = remember(); st.setItem = () => { st.writes++; throw new Error('quota'); };
  const s = park('quota'), a = of(Array.from({ length: 31 }, () => dealShow(s)));
  assert.equal(new Set(a).size, 31, 'a whole pack, though nothing could be kept'); assert.equal(st.writes, 1, 'a store that refuses is not asked again');
  /* and the same when the read keeps handing back a stale record, which was the film that repeated for ever */
  const st2 = remember(), only = IDS[9];
  st2.map.set('tony-squawk-castle-shows', JSON.stringify({ v: 1, deck: [only], seen: [only], last: only, recent: [only], n: 1 }));
  st2.setItem = () => { st2.writes++; throw new Error('quota'); };
  const t = park('stale'), seq = of(Array.from({ length: 31 }, () => dealShow(t)));
  assert.equal(seq[0], only, 'the pack it was in the middle of is finished first');
  assert.deepEqual([...seq].sort(), [...IDS].sort(), 'and the thirty-one films follow, each once');
  const again = park('stale');   // a new game reads the same stale copy, and still goes on with the films
  assert.deepEqual(seq, of(Array.from({ length: 31 }, () => dealShow(again))), 'nothing repeats for ever');
});

test('a film added while the pack is out comes before any film is dealt again, and a broken record cannot repeat one', () => {
  /* the pack is out, and the game has gained a film since: it is the only one nobody has seen here */
  const st = remember(), seen = IDS.filter((id) => id !== 'crown');
  st.map.set('tony-squawk-castle-shows', JSON.stringify({ v: 1, deck: [], seen, last: seen.at(-1), recent: seen.slice(-5), n: 3 }));
  const s = park('grown'), first1 = SHOWS[dealShow(s)].id;
  assert.equal(first1, 'crown', `the film nobody has seen comes first: ${first1}`);
  const whole = of(Array.from({ length: 31 }, () => dealShow(s)));
  assert.equal(new Set(whole).size, 31, 'then a whole new pack'); assert.ok(whole.indexOf('crown') >= 5, 'and the new pack recycles it late');
  /* a record that holds a film both in the pack and among those played: it is the pack that counts, so nothing comes twice */
  const st2 = remember(), order = IDS.slice(0, 6), again = { v: 1, deck: [...order, ...IDS.slice(6, 10)], seen: [...order, ...IDS.slice(10)], last: order.at(-1), recent: order.slice(-5), n: 2 };
  st2.map.set('tony-squawk-castle-shows', JSON.stringify(again));
  const drawn = of(Array.from({ length: 10 }, () => dealShow(park('broken'))));
  assert.deepEqual(drawn.slice(0, 10), [...order, ...IDS.slice(6, 10)], 'the pack is dealt as it stands, once each');
  forget();
});

test('a browser that refuses storage, or holds rubbish, still deals a whole pack and heals the record', () => {
  const st = remember(); st.blocked = true; const s = park('blocked'), blocked = of(Array.from({ length: 31 }, () => dealShow(s)));
  assert.equal(new Set(blocked).size, 31, 'a whole pack without any storage'); assert.equal(st.writes, 0); assert.equal(st.map.size, 0);
  for (const raw of ['', 'not json at all', 'null', '[]', '7', '{"deck":5}', '{"deck":["nope","nope"],"last":7,"recent":"x","n":-2}', '{"deck":["dragon","dragon","crown"],"last":"dragon","recent":["crown","crown",false],"n":1.5}', '{"v":1,"deck":[null,{},"explode"],"last":"gone","recent":["gone"],"n":9}']) {
    const st2 = remember(); put(st2, raw); const s2 = park('rubbish'), got = of(Array.from({ length: 31 }, () => dealShow(s2)));
    assert.equal(new Set(got).size, 31, `rubbish ${raw}`);
    for (const id of got) assert.ok(IDS.includes(id), `${id} out of ${raw}`);
    const rec = recordOf(st2); assert.ok(Array.isArray(rec.deck) && rec.recent.length <= 5 && Number.isInteger(rec.n));
    for (const id of [...rec.deck, ...rec.recent, ...rec.seen]) assert.ok(IDS.includes(id), `${id} kept in the record after ${raw}`);
    assert.equal(new Set([...rec.deck, ...rec.recent]).size, rec.deck.length + rec.recent.length);
  }
  forget();
});

test('films added to or taken out of the game are mended into the remembered pack', () => {
  /* a pack made when the game had two films fewer, holding one film that is no longer in the game */
  const half = IDS.filter((id) => id !== 'crown' && id !== 'disco'), played = half.slice(0, 3), rest = half.slice(3);
  const made = { v: 1, deck: ['not-a-film', ...rest], seen: ['gone-film', 'not-a-film', ...played], last: played.at(-1), recent: [...played].reverse(), n: 4 };
  const st = remember(); put(st, made); const s = park('roster'), drawn = of(Array.from({ length: rest.length + 2 }, () => dealShow(s)));
  assert.deepEqual(drawn.slice(0, rest.length), rest, 'the pack it was in the middle of comes first');
  for (const id of drawn) { assert.notEqual(id, 'not-a-film'); assert.notEqual(id, 'gone-film'); }
  assert.equal(new Set(drawn).size, drawn.length, 'no film twice in one pack');
  assert.ok(drawn.includes('crown') && drawn.includes('disco'), `a newly added film comes in this pack: ${drawn}`);
  for (const id of played) assert.ok(!drawn.includes(id), `${id} was already in this pack`);
  const rec = recordOf(st); for (const id of [...rec.deck, ...rec.recent, ...rec.seen]) assert.ok(IDS.includes(id)); assert.equal(rec.last, drawn.at(-1));
  forget();
});
