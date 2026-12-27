// Friends and foes who join a minigame: one of the computers' birds is somebody you know. It looks and sounds the way it does in the city, and it plays exactly as well as the bird whose place it takes.
import * as Bonds from '../game/bonds.js';
import { fateOf, makeSaga } from '../game/saga.js';
import { GAMES } from './games.js';
import { makeRng } from '../core/rng.js';

/** What a player is called in the save whose friends and foes come along: only people who are in it have any. On a LAN that is the save of the hosting computer. */
const here = (e) => (e.human >= 0 && e.human < 4 ? e.key : null);
/** Who comes along to this party, once for all of its games: { bond, slot } or null. */
function invite(save, cup, field, keyFor) {
  if (cup.guest !== undefined) return cup.guest; cup.guest = null; const us = field.map((e) => (e.human >= 0 ? keyFor(e) : null)).filter(Boolean), them = field.filter((e) => e.human < 0 && !e.extra); if (!Bonds.bondsOn() || !us.length || !them.length) return null;
  const q = Bonds.runnersFor(save, us, `play/${cup.seed}`, 2)[0]; if (!q) return null; return (cup.guest = { bond: q.id, slot: them[makeRng(`play/${cup.seed}/${q.id}`).int(0, them.length - 1)].key });
}
/** Changes the entrants in place and returns the film for this game, or null when nobody you know is in it. */
export function joinIn(save, cup, field, keyFor = here) {
  const G = invite(save, cup, field, keyFor), q = G && Bonds.birdOf(save, G.bond), i = q ? field.findIndex((e) => e.key === G.slot && e.human < 0) : -1; if (i < 0 || !Bonds.bondsOn() || !field.some((e) => e.human >= 0 && (q.foe ? keyFor(e) === q.foe : keyFor(e)))) return null;
  const e = field[i], at = field.findIndex((x) => x.human >= 0 && (q.foe ? keyFor(x) === q.foe : keyFor(x))), key = keyFor(field[at]), first = q.name.split(' ')[0], name = field.some((x, k) => k !== i && x.name === first) ? q.name : first, last = cup.at >= cup.games.length - 1, many = cup.games.length > 1;
  const big = (cup.at === 0 || last) && (q.foe === key || !!q.due || !q.played?.[key] || q.won + q.lost < 2 || makeRng(`big/${cup.seed}`).chance(0.35)), S = makeSaga(q, key, { me: field[at].name, game: GAMES[cup.games[cup.at]].name, seed: `${cup.seed}/${cup.at}`, big, last });
  Object.assign(e, { name, look: { ...Bonds.lookOf(q), gear: e.look?.gear ?? {} }, bond: q.id, tag: S.rank }); return { ...S, who: i, pal: at, quiet: many && cup.at > 0 && !last };
}
/** After the last game of the party: what it meant to the bird, or an empty text. Only this bird changes. */
export function settleUp(save, cup, sim, field) {
  const G = cup.guest, q = G && Bonds.birdOf(save, G.bond), S = sim.saga; if (!q || !S || !Bonds.bondsOn() || S.bond !== q.id) return ''; const at = S.pal, i = S.who; if (field[i]?.bond !== q.id || !field[at]) return '';
  const many = cup.games.length > 1, a = sim.birds[at], b = sim.birds[i], pts = (e) => cup.points[e.key] ?? 0, how = many ? (pts(field[at]) === pts(field[i]) ? null : pts(field[at]) > pts(field[i]) ? 'lost' : 'won') : fateOf(sim, a, b), R = Bonds.played(save, q, S.key, how, many ? 'the party' : GAMES[cup.games[0]].name); Bonds.nextDay(save);
  if (q.foe && ['lost', 'won'].includes(how)) return `${q.name}, ${q.title}: ${how === 'won' ? `${Bonds.rankWord(q).toLowerCase()}, with one more win` : R.due === 'peace' ? 'beaten, and tired of fighting' : 'beaten, and already planning the next one'}.`;
  const d = R.to - R.from; return `${q.name}: ${d > 0 ? 'it went down well' : d < 0 ? 'it went down badly' : 'no hard feelings'}. ${Bonds.tieWord(Bonds.tieOf(q, S.key))}.`;
}
