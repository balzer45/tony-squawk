// Names and looks for birds nobody plays. On its own, so that a minigame can use it without pulling the whole campaign in.
import { AI_DATA, COSMETICS } from '../core/data.js';
import { randomForm } from '../core/form.js';

/** Two words, eighteen letters at most, so it fits over a bird's head. Some are picked from the lists, the rest are put together from bits. */
export function rivalName(rng) {
  const D = AI_DATA, N = D.names; for (;;) {
    const first = rng.chance(0.55) ? rng.pick(D.first) : rng.pick(N.start) + rng.pick(N.end), last = rng.chance(0.35) ? rng.pick(D.last) : rng.pick(N.front) + rng.pick(N.back), name = `${first} ${last}`; if (name.length <= 18 && first !== last) return name;
  }
}
/** A whole bird out of the creator, dressed from the shop. Better leagues dress better. */
export function rivalLook(rng, li) {
  const any = (slot) => rng.pick(COSMETICS.items[slot]).id, r = () => rng.range(0, 1), form = randomForm(r); if (rng.chance(0.4)) { delete form.cBody; delete form.cTip; delete form.cAccent; }   // some keep a shop colour, patterns and shine included
  return { palette: any('palette'), shoes: any('shoes'), eyewear: any('eyewear'), decal: rng.chance(Math.min(0.9, 0.25 + li * 0.15)) ? any('decal') : 'none', trail: any('trail'), dance: any('dance'), form };
}
