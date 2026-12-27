// Looks at the television graphics of the formula races: a pit stop done by hand, penalties, a duel, the last lap and the winner. In the browser console, with ?debug in the address:
//   const T = await import('/test/gfx-tv.js'); await T.moments(1);
import { open, plan, run, sim, sheetOf } from './gfx-motor.js';
export async function moments(players = 1, over = {}, cols = 2) {
  await open('formula', { venue: 'spielberg', far: 'laps5', field: 16, ...over }, players); const s = sim(), P = s.locals(); plan(); for (const q of s.birds) if (q.book) q.book.ready = true; run(0.05); s.self = true; const go = (when, most = 140) => { for (let t = 0; t < most && !when(); t += 1 / 30) { for (const b of P) b.mind.idle = 0; run(1 / 30, 1 / 30); } }, b = P[0]; b.cars = { ...b.cars, pit: 'mash' }; b.camera = 0; const seen = [];
  sheetOf([
    () => { go(() => s.lights === 4); }, () => { go(() => s.since > 24 && s.flag === 'green'); b.pen = 5; b.owed = 5; b.why = 'Track limits'; b.warns = 3; run(0.8); },
    () => { b.pitReq = true; go(() => b.job?.hold > 0 && b.job.hold < 4); seen.push({ ...b.job }); }, () => { go(() => b.job && b.job.done > 0.55); seen.push({ ...b.job }); }, () => { go(() => !b.job); run(0.9); seen.push([b.stops, b.tire]); }, () => { go(() => s.white); run(1); seen.push(s.birds.map((q) => q.secs)); },
    () => { go(() => b.fin); run(0.6); }, () => { go(() => s.flag === 'over'); run(1.2); },
  ], cols); return seen;
}
