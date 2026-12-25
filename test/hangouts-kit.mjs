// Shared by the tests that walk about in a hangout.
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { PLACES } from '../src/hangout/places.js';
import { chatWith, folkOf } from '../src/hangout/people.js';
import { newSave } from '../src/game/Save.js';
import { LEAGUES } from '../src/game/Campaign.js';
import * as S from '../src/story/story.js';

/** A save with everything up to chapter li won. */
export const at = (li) => { const s = newSave(); s.crew = 1; LEAGUES.forEach((L, i) => L.events.forEach((e) => { if (i < li) s.events[e.id] = { runs: 1, best: 1, won: 1 }; })); S.catchUp(s); if (li && li < 10) S.markSeen(s, S.arrival(li)); return s; };
export const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] };
export const begin = (save, li, n = 1, folk = folkOf(save, li), seed = 0) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: `T${seed}`, extra: { place: PLACES[li], folk, found: [], chat: (f, b) => chatWith(save, li, f, b.human) } });
