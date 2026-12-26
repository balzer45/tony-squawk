// Simulated phones for the tests of the nine phone games.
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { createFolk } from '../src/party/phones.js';
import { CROWD, phrase } from '../src/party/gab.js';

const birds = (n) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `C${i}`, human: -1 })), ART = [[0, 10, 10, 200, 90], [1, 50, 60]];
export const night = (id, n, { cpus = 0, seed = 'N', film = false, len = 'normal', pace = 'normal' } = {}) => {
  const box = {}, folk = createFolk({ send: (k, t) => { box[k] = JSON.parse(t); }, now: () => 0 }); for (let i = 0; i < n; i++) folk.hear(i + 1, JSON.stringify({ t: 'hi', key: `phone00${String(i).padStart(2, '0')}`, name: `P${i}` }));
  const s = new PartySim(id, [...folk.entrants(CROWD), ...birds(cpus)], { seed, skill: 0.5, extra: { film, gab: { len, pace } } }); folk.begin(s); let k = 0; const clean = () => { s.birds.forEach((b) => { b.events.length = 0; }); s.marks.length = 0; };
  const press = (who, what, v = 0, more = {}) => folk.hear(who, JSON.stringify({ t: 'do', do: what, v, n: ++k, k: box[who].k, ms: 0, ...more })), step = () => { s.step(folk.inputs([], s)); clean(); folk.frame(s, 'play'); };
  /** Somebody who does what the phone asks for. */
  const act = (who) => {
    const v = box[who]; if (!v?.can) return; if (v.can === 'got') return press(who, 'buzz'); if (v.can === 'num') return press(who, 'num', v.nums[(who + s.no) % v.nums.length][1]); if (v.can === 'write') return press(who, 'text', 0, { x: v.letters ? phrase(s, v.letters) : `${who % 2 ? 'Soup' : 'Hats'} of ${who} ${s.no}`.slice(0, v.most) });
    if (v.can === 'draw') return press(who, 'draw', 0, { d: ART }); if (v.can === 'list') return press(who, 'cell', v.ids[(who + s.no) % v.ids.length]); if (v.can === 'shirt') return press(who, 'mark', (who % v.arts.length) + 10 * (who % v.texts.length) + 100 * (who % v.cloth.length)); if (v.can === 'peck') return press(who, 'mark', 200 + who * 37); assert.fail(`nobody knows how to answer ${v.can}`);
  };
  /* the phones are only redrawn every tenth step while time runs: it is the drawing that takes long */
  const quick = (i) => { if (i % 10 === 0) return step(); s.step(folk.inputs([], s)); clean(); }, show = () => { folk.frame(s, 'play'); return true; };
  const until = (f, max = 60 * 3600) => { for (let i = 0; i < max; i++) { if (f()) return show(); quick(i); } return false; }, play = (f, max = 60 * 3600) => { for (let i = 0; i < max; i++) { if (f?.()) return show(); quick(i); if (i % 30 === 0) for (let w = 1; w <= n; w++) act(w); } return s.phase === 'done' && show(); };
  return { s, box, folk, press, act, step, until, play };
};

