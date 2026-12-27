// The rules of the Grand Tour quest: what is open, what is done, who runs, and what it brings. Pure functions over a save. The runs are in atlasPlan.js, the story is in src/story/atlas.js.
import { ATLAS, FINAL, SHEETS, TREASURE, sheetOf } from './atlasPlan.js';
import { LEAGUES, earn, record } from './Campaign.js';
export { ATLAS, FINAL, SHEETS, sheetOf };

export const isAtlas = (id) => ATLAS.events.some((e) => e.id === id);
/** The quest waits until the whole story has been told. */
export const atlasOpen = (save) => !!record(save, LEAGUES.at(-1).events.at(-1).id).won;
/** Has this run been passed? */
export const passed = (save, ev) => { const r = record(save, ev.id); return ev.kind === 'race' || ev.kind === 'final' ? !!r.best && r.best <= 3 : !!r.won; };
/** How many of a sheet's first three runs are done. Two of them bring Crumple out. */
export const DUEL_AT = 2;
export const tried = (save, k) => SHEETS[k].events.slice(0, 3).filter((e) => passed(save, e)).length;
/** A sheet is flat once Crumple has been beaten on it. */
export const flat = (save, k) => passed(save, SHEETS[k].events[3]);
export const sheetOpen = (save, k) => atlasOpen(save) && (k === 0 || (k <= SHEETS.length && flat(save, k - 1)));
export function runOpen(save, ev) { const k = sheetOf(ev.id); return sheetOpen(save, k) && (ev.kind !== 'duel' || tried(save, k) >= DUEL_AT); }
export const doneRuns = (save) => ATLAS.events.filter((e) => passed(save, e)).length;
export const atlasDone = (save) => passed(save, FINAL);
/** The worlds that have their color back: you have run through them on a tour of the quest. */
export const inked = (save) => new Set(ATLAS.events.filter((e) => record(save, e.id).runs || record(save, e.id).best).flatMap((e) => e.via));
/** The run to do next, or null when there is nothing left. */
export function nextRun(save) { if (!atlasOpen(save) || atlasDone(save)) return null; const k = SHEETS.findIndex((_, i) => !flat(save, i)); if (k < 0) return FINAL; return tried(save, k) >= DUEL_AT ? SHEETS[k].events[3] : SHEETS[k].events.find((e) => !passed(save, e)); }
/** What a run asks of you, in a few words. */
export const asks = (ev) => ({ race: 'Finish on the podium', final: 'Everybody you ever raced. Finish on the podium', stamps: `Collect ${ev.need} golden stamps and bring them home`, doors: 'Every door closes behind the leaders. Get through them all', duel: 'You against Cornelius Crumple. Win' })[ev.kind];
/** Did this race pass the run? */
export function clears(ev, sim) { const hs = sim.humans(), top = Math.min(...hs.map((r) => (r.out ? 99 : r.rank))), home = hs.some((r) => r.finished && !r.out && !r.estimated); return ev.kind === 'race' || ev.kind === 'final' ? top <= 3 : ev.kind === 'duel' ? top === 1 : ev.kind === 'stamps' ? home && sim.got >= ev.need : home; }
/** Things to wear that only the quest gives. */
export const gifts = [...SHEETS.flatMap((S) => S.gift), ...FINAL.gift];
const give = (p, list) => { for (const g of list) if (!p.owned.includes(g)) p.owned.push(g); };
/** What a run brings the first time: the crew's players get it at once, visitors on a LAN take it home (see camp.js). Returns { gift, bucks, sequins } or null. */
export function reward(save, ev) {
  const k = sheetOf(ev.id), gift = ev.kind === 'final' ? FINAL.gift : ev.kind === 'duel' ? SHEETS[k].gift : null; if (!gift) return null;
  const R = { gift, bucks: ev.kind === 'final' ? TREASURE[0] : 0, sequins: ev.kind === 'final' ? TREASURE[1] : 3000 + 1000 * k }; for (const p of save.players.slice(0, save.crew)) hand(p, R); return R;
}
/** Put a reward into one player's hands. */
export function hand(p, R) { give(p, R.gift); earn(p, R.bucks, R.sequins); }
/** A reward that came over the network. */
export const cleanReward = (R) => { if (!R || !Array.isArray(R.gift)) return null; const n = (x, most) => Math.max(0, Math.min(most, Math.floor(+x) || 0)); return { gift: R.gift.filter((g) => gifts.includes(g)), bucks: n(R.bucks, TREASURE[0]), sequins: n(R.sequins, TREASURE[1]) }; };
