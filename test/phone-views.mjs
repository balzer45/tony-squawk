// Writes down what every phone game shows on the phones, longest texts first, for test/phone-fit.js: node test/phone-views.mjs > some.json
import { PartySim } from '../src/party/PartySim.js';
import { createFolk } from '../src/party/phones.js';
import { phrase, GAB_IDS } from '../src/party/gab.js';
import { looks } from '../src/party/closet.js';

const NAMES = ['Bartholomew Featherstonehaugh the Third of Pinkto', 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', 'Ann', 'Jeans'], ART = [[0, 10, 10, 200, 90], [1, 50, 60, 90, 200]], LONG = 'An unreasonably long and winding sentence about soup, hats and other birds that never quite ends';
const out = [{ t: 'closet', looks: looks(), on: {} }, { t: 'taken', taken: looks().filter((_, i) => i % 3).map((L) => L[0]), worn: {}, no: 'taken' }];
for (const id of ['quiz', 'kingdom', 'who', ...GAB_IDS, 'fowl']) for (const len of ['short', 'normal']) {
  const box = {}, folk = createFolk({ send: (k, t) => { box[k] = JSON.parse(t); }, now: () => 0 }), best = new Map(); NAMES.forEach((name, i) => folk.hear(i + 1, JSON.stringify({ t: 'hi', key: `phone00${i}0`, name })));
  let s; try { s = new PartySim(id, folk.entrants(8), { seed: `${id}${len}`, skill: 0.5, extra: { film: false, gab: { len, pace: 'normal' }, show: { len, how: 'buzz', topic: 'all' } } }); } catch (e) { console.error(id, e.message); continue; } if (!s.game.view) { console.error(id, 'has no phone view'); continue; } folk.begin(s); let k = 0;
  const press = (who, what, v = 0, more = {}) => folk.hear(who, JSON.stringify({ t: 'do', do: what, v, n: ++k, k: box[who].k, ms: 0, ...more }));
  const act = (w) => { const v = box[w]; if (!v?.can) return; const c = v.can, r = w + (s.no ?? 0) + k; if (['got', 'buzz', 'roll'].includes(c)) press(w, 'buzz'); else if (c === 'num') press(w, 'num', v.nums[r % v.nums.length][1]); else if (c === 'write') press(w, 'text', 0, { x: v.letters ? phrase(s, v.letters) : `${w}${LONG}`.slice(0, v.most) }); else if (c === 'draw') press(w, 'draw', 0, { d: ART }); else if (c === 'list') press(w, 'cell', v.ids ? v.ids[r % v.ids.length] : r % v.list.length); else if (c === 'shirt') press(w, 'mark', r % v.arts.length); else if (c === 'peck') press(w, 'mark', 200 + w * 37); else if (c === 'tap') press(w, 'tap', r % 4); else if (c === 'map') press(w, 'buzz'); else if (c === 'hold') press(w, 'num', 30); else if (c === 'pick') { const q = v.board.findIndex(([, L]) => L.some(Boolean)); press(w, 'cell', q * 10 + v.board[q][1].findIndex(Boolean)); } };
  const note = () => { for (const w in box) { const v = box[w]; if (v.t) continue; const key = [v.st, v.can, v.kind, !!v.card, !!v.d, !!v.notes, !!v.words, !!v.four, v.list?.length].join(), size = JSON.stringify({ ...v, d: 0, arts: 0, plan: 0 }).length; if ((best.get(key)?.size ?? 0) < size) best.set(key, { size, v }); } };
  const t0 = Date.now(); for (let i = 0; i < 40 * 3600 && s.phase !== 'done' && Date.now() - t0 < 4000; i++) { s.step(folk.inputs([], s)); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; if (i % 10 === 0) { folk.frame(s, 'play'); note(); } if (i % 40 === 0) for (let w = 1; w <= 4; w++) act(w); }
  for (const paused of ['paused', 'menu']) { folk.frame(s, paused); note(); } for (const [key, { v }] of best) out.push({ game: id, key, ...v });
}
console.log(JSON.stringify(out));
