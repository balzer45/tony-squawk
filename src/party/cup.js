// Party rules: who plays, which games, points and pay. Pure functions over a save, like game/Campaign.js.
import { matching } from './hoopsCards.js';
import { makeRng } from '../core/rng.js';
import { statKeys } from '../game/Save.js';
import { PLACES } from '../hangout/places.js';
import { LEAGUES, buildFor, earn, garageValue, humanEntrant, leagueOpen, makeField, modsFor, playerLevel, sequinsFor, toEntrant } from '../game/Campaign.js';
import { FIELD } from './PartySim.js';
import { GAMES, GAME_IDS, MINI_IDS, PHONE_IDS } from './games.js';
import { MODES, MODE_IDS, TWISTS, twistsFor } from './opsModes.js';
import { MAPS, MAP_IDS } from './opsMaps.js';
import { sampler } from './decathlon.js';
import { SETUPS, setupOf } from './setups.js';
import { crewFor } from './opsCrew.js';
import { shortRace } from '../motor/race.js';
import { BOTS } from './gab.js';

export const LEVELS = [{ name: 'Chill', skill: 0.1, pay: 0.8 }, { name: 'Groovy', skill: 0.5, pay: 1 }, { name: 'Wild', skill: 0.85, pay: 1.3 }, { name: 'Off, humans only', skill: 0.6, pay: 0.8, off: true }];
/** How a round is set up. Beak Ops: want is { mode, map, twist }, each a name or 'any', and the seed settles whatever is left open. The sports bring their own choices, or play a short match inside a party. */
export function armsFor(id, seed, want = null) {
  if ((id === 'flockcar' || id === 'formula') && !want) return { car: shortRace(id, makeRng(`arms/${seed}`)) };
  if (id === 'quiz' && !want) return { show: { len: 'short' } }; if (id === 'kingdom' && !want) return { trip: { len: 'dash' } }; if (id === 'who' && !want) return undefined;
  if (id === 'soccer' && !want) return { pitch: { what: 'pens' } };
  if (id === 'flootball' && !want) return { floot: { only: 'ot' } }; if (id === 'golf' && !want) return { round: { from: 3 * makeRng(`arms/${seed}`).int(0, 5), holes: 3 } }; if (id === 'decathlon' && !want) return { list: sampler(makeRng(`arms/${seed}`)) }; if (SETUPS[id]) return want ? SETUPS[id].extra(setupOf({ [id]: want }, id)) : undefined;
  if (id === 'royale') return { flock: [2, 4].includes(+want?.flock) ? +want.flock : 1 }; if (id !== 'ops') return undefined; const r = makeRng(`arms/${seed}`), modes = r.pick(MODE_IDS), maps = r.pick(MAP_IDS), luck = r.next(), mode = MODES[want?.mode] ? want.mode : modes, map = MAPS[want?.map] ? want.map : maps, list = twistsFor(mode), twist = want && want.twist !== 'any' ? (TWISTS[want.twist] && list.includes(want.twist) ? want.twist : 'none') : luck < (want ? 1 : 0.35) ? r.pick(list.slice(1)) : 'none'; return { mode, map, twist };
}
/** The game being played, as it will be called and scored this time. */
export const gameOf = (cup) => { const id = cup.games[cup.at]; return GAMES[id]?.variant ? GAMES[id].variant(armsNow(cup)) : GAMES[id]; };
export const armsNow = (cup) => ((cup.arms ??= {})[cup.at] ??= peopleOnly(cup, armsFor(cup.games[cup.at], `${cup.seed}/${cup.at}`, cup.rules.arms)));
/** Humans only means no other drivers on the track either. stories: the switch for storylines in the car races. */
const peopleOnly = (cup, arms) => (arms?.car ? { ...arms, car: { ...arms.car, drama: cup.rules.stories !== false, ...(LEVELS[cup.rules.level]?.off ? { same: true } : {}) } } : arms);
/** Every minigame: the ones that open with the campaign, then the short ones, which are always open. */
export const ALL_IDS = [...GAME_IDS, ...MINI_IDS];
/** And the ones for phones, where a single game is chosen at the computer that opens the door for them. */
export const EVERY_ID = [...ALL_IDS, ...PHONE_IDS];
export const LENGTHS = [3, 5, 8];
export const POINTS = [10, 7, 5, 3, 2, 1], PAY = [300, 220, 160, 110, 80, 60], CUP_PAY = [600, 350, 200];

/** Whoever plays has joined. Catching up with the others is offered, never done unasked: see src/ui/flock.js. */
export function seatPlayers(save, n) { for (let i = 1; i < n; i++) save.players[i].joined = true; }

/** The chapter whose hangout first has a building for this game, 0 to 4. */
export const chapterOf = (id) => PLACES.findIndex((p) => p.games.includes(id));
/** A minigame opens for good, everywhere in the game, when the campaign reaches a place that has it. No save given: everything counts as open. */
export const gameOpen = (save, id) => save === undefined || !!GAMES[id]?.mini || (save ? leagueOpen(save, chapterOf(id)) : chapterOf(id) === 0);
/** What to say about a game that is still shut, without giving away where the story goes. */
export const shutWord = (id) => `Opens in chapter ${chapterOf(id) + 1} of the campaign`;
/** The next chapter that brings new games, or null when all of them are open: { chapter, games, boss }. */
export function nextGames(save) { const shut = GAME_IDS.filter((id) => !gameOpen(save, id)); if (!shut.length) return null; const li = Math.min(...shut.map(chapterOf)); return { chapter: li + 1, games: shut.filter((id) => chapterOf(id) === li).length, boss: LEAGUES[li - 1].events.at(-1).name }; }
/** Games on offer: the ones the campaign has opened. A lone player with no rivals skips the ones that need somebody to beat. */
export const gamesFor = ({ players, level, rivals }, save) => ALL_IDS.filter((id) => gameOpen(save, id) && !tooFew(id, players, level, rivals) && !(LEVELS[level].off && GAMES[id].full));   // a full game needs computers, so with those off it is only there when somebody picks it
/** How many computer birds come along. rivals: what was asked for, or nothing for a full table of six. */
export const rivalsFor = (players, level, rivals) => (LEVELS[level].off ? 0 : Math.min(FIELD - players, rivals > 0 ? Math.round(rivals) : FIELD));
/** Not enough birds for this one? The big team games fill up by themselves as soon as one computer is in. */
export const needs = (id) => GAMES[id].least ?? (GAMES[id].versus || GAMES[id].mini ? 2 : 1);
export const tooFew = (id, players, level, rivals) => (LEVELS[level].off ? players < needs(id) : !GAMES[id].squad && players + rivalsFor(players, level, rivals) < needs(id));
export const needWord = (id) => `Needs ${['', 'one', 'two', 'three', 'four'][needs(id)]} birds. Add computer rivals`;
/** Party lengths for that many games, the last one being all of them. */
export const lengthsFor = (pool) => [...LENGTHS.filter((n) => n < pool.length), pool.length];

/** rules: { players, level, own, rivals }. rivals: how many computers, if not a full table. own: everyone races their own garage; otherwise all six birds get the same one. */
export function newCup(save, rules, games, seed) {
  const humans = Array.from({ length: rules.players }, (_, i) => save.players[i]), avg = humans.reduce((n, p) => n + garageValue(p.upgrades), 0) / humans.length;
  const field = makeField(`party/${seed}`, LEVELS[rules.level].off || GAMES[games[0]]?.people ? 0 : Math.max(+!!GAMES[games[0]]?.squad, rivalsFor(rules.players, rules.level, rules.rivals)), 2, { avoid: humans.map((p) => p.name) });
  return { seed, rules, games, at: 0, budget: avg, field, points: {}, wins: {} };
}
/** A line-up with no repeats. */
export const pickGames = (n, seed, pool = GAME_IDS) => { const rng = makeRng(`lineup/${seed}`), bag = [...pool]; for (let i = bag.length - 1; i > 0; i--) { const j = rng.int(0, i); [bag[i], bag[j]] = [bag[j], bag[i]]; } return bag.slice(0, n); };

/** Lots of birds: twenty names at a time, so the name box never runs dry. */
const crowd = (key, n, avoid) => Array.from({ length: Math.ceil(Math.max(n, 1) / 20) }, (_, i) => makeField(i ? `${key}/${i}` : key, Math.min(20, n), 2, { avoid })).flat();
/** Entrants for the next game. Players come first, so their colours never change. Upgrades bought between games count at once. */
export const here = (h) => h >= 0 && h < 4;   // sitting at this computer
export function lineup(save, cup, seated = null) {
  const { players, own, level } = cup.rules, folk = seated ?? Array.from({ length: players }, (_, i) => humanEntrant(save, i)); cup.purse = cup.games[cup.at] === 'hoops' ? matching(folk.map((e) => (own ? e.court : null))) : cup.budget; const even = modsFor(buildFor(cup.purse));
  const web = !!seated?.some((e) => e.phone), taken = new Set(web ? folk.map((e) => e.name) : []);   // web: some of them play from their phones
  const us = folk.map((e) => (own ? e : { ...e, mods: even, court: null }));
  const them = cup.field.map((f, i) => { const e = toEntrant(f, 2, `${cup.seed}/${cup.at}`, cup.purse); const [first, last] = f.name.split(' '), name = taken.has(first) ? last : first; taken.add(name); return { ...e, name, key: f.key, mods: own ? e.mods : even, skill: LEVELS[level].skill + [0.08, 0, -0.08, 0.04, -0.04][i % 5] }; });
  if (web) them.length = Math.min(them.length, Math.max(0, FIELD - us.length));
  const phoned = GAMES[cup.games[cup.at]]; if (phoned?.web) them.length = Math.min(them.length, Math.max(0, (BOTS[cup.rules.arms?.bots] ?? BOTS.need)[2] - us.length));
  // Beak Ops on its own lets you say how many computers there are, and which team everybody is on.
  const G = gameOf(cup), want = them.length && cup.games.length === 1 && cup.games[cup.at] === 'ops' ? cup.rules.arms?.crew : null, crew = want ? crewFor(want, us.length, G.squad, G.teams) : null; if (crew) them.length = Math.min(them.length, crew.n);
  // Big team games fill out both sides. These extras fight, but they are not in the party: no points, no podium.
  const extra = Math.max(0, crew ? crew.n - them.length : them.length || G?.full ? (G?.squad ?? 0) - us.length - them.length : 0), names = new Set([...us, ...them].map((e) => e.name));
  const more = extra ? crowd(`party/${cup.seed}/${cup.at}/squad`, extra + 8, [...names]).flatMap((f, i) => { const name = f.name.split(' ').find((n) => !names.has(n)); if (!name) return []; names.add(name); const e = toEntrant(f, 2, `${cup.seed}/${cup.at}`, cup.purse); return [{ ...e, name, key: `X${i}`, extra: true, mods: own ? e.mods : even, skill: LEVELS[level].skill + [0.04, -0.04, 0][i % 3] }]; }).slice(0, extra) : [];
  const list = [...us, ...them, ...more]; return crew && G.teams ? list.map((e, i) => ({ ...e, corner: i < us.length ? crew.us[i] : crew.ai[i - us.length] })) : list;
}
export const nextGame = (cup) => ({ id: cup.games[cup.at], seed: `${cup.seed}/${cup.at}`, skill: LEVELS[cup.rules.level].skill, extra: cup.games[cup.at] === 'hoops' ? withBench(cup, armsNow(cup)) : armsNow(cup) });
/** Two or three more birds for each side of a basketball match, to come on when somebody is tired or has fouled out. Humans only means nobody else at all. */
function withBench(cup, arms) {
  if (LEVELS[cup.rules.level].off || arms?.deal?.bench) return arms; const n = (arms?.deal?.size ?? 3) > 3 ? 3 : 2, mods = modsFor(buildFor((cup.purse ?? cup.budget))), names = cup.field.map((f) => f.name), L = makeField(`bench/${cup.seed}/${cup.at}`, n * 2, 2, { avoid: names }), skill = LEVELS[cup.rules.level].skill;
  const row = (f, i) => ({ name: f.name.split(' ')[0], look: toEntrant(f, 2, `${cup.seed}/${cup.at}/bench`, (cup.purse ?? cup.budget)).look, mods, skill: Math.max(0.05, skill - 0.06 + (i % 3) * 0.03) }); return { ...arms, deal: { ...arms?.deal, bench: [L.slice(0, n).map(row), L.slice(n).map(row)] } };
}
export const standings = (cup, birds) => birds.filter((b) => !b.extra).map((b) => ({ key: b.key, name: b.name, human: b.human, look: b.look, points: cup.points[b.key] ?? 0, wins: cup.wins[b.key] ?? 0 })).sort((a, b) => b.points - a.points || b.wins - a.wins || (b.human >= 0) - (a.human >= 0));

/** Score a finished game and pay the players. Returns what the results screen shows. */
export function finishGame(save, cup, sim, entrants) {
  const K = LEVELS[cup.rules.level].pay, solo = entrants.length === 1, seats = new Set(sim.birds.filter((b) => b.human >= 0).map((b) => b.human)), mine = (b) => (b.human >= 0 && entrants.find((e) => e.human === b.human)) || entrants[b.id],   // a player who changed sides in basketball counts where they finished
    party = sim.ranked.filter((b) => (b.human >= 0 ? !mine(b).extra : !entrants[b.id].extra && !seats.has(entrants[b.id].human))), rows = party.map((b) => { const rank = 1 + party.filter((o) => o.rank < b.rank).length; return { key: mine(b).key, name: mine(b).human >= 0 ? mine(b).name : b.name, human: b.human, rank, bird: b, points: POINTS[rank - 1] ?? 0, paid: 0 }; });
  for (const r of rows) { cup.points[r.key] = (cup.points[r.key] ?? 0) + r.points; if (r.rank === 1) cup.wins[r.key] = (cup.wins[r.key] ?? 0) + 1; }
  cup.at++; const done = cup.at >= cup.games.length, table = standings(cup, entrants), five = (n) => Math.round((n * K) / 5) * 5;
  for (const r of rows) if (here(r.human)) {
    r.paid = five(PAY[solo ? 3 : r.rank - 1] ?? 0); if (done && !solo && cup.games.length > 1) { const place = 1 + table.filter((t) => t.points > (cup.points[r.key] ?? 0)).length; r.bonus = five((CUP_PAY[place - 1] ?? 0) * cup.games.length / 5); r.paid += r.bonus; }
    const p = save.players[r.human], was = playerLevel(p); r.sequins = sequinsFor(r.paid, 'party'); earn(p, r.paid, r.sequins); p.xp += Math.round(r.paid * 0.8) + 10; r.levelUp = playerLevel(p) > was ? playerLevel(p) : 0;
  }
  // Everyone for themselves, with extras in the field: the screen shows where people really came, though party points are only shared out inside the party.
  if (((sim.rule && !sim.rule.teams) || sim.game.motor) && party.length < sim.birds.length) return { rows: sim.ranked.map((b) => ({ ...(rows.find((r) => r.bird === b) ?? { key: b.key, name: b.name, human: -1, bird: b, points: 0, paid: 0, extra: true }), rank: b.rank })), table, done };
  return { rows, table, done };
}
export const partsFitted = (p) => statKeys.reduce((n, k) => n + p.upgrades[k], 0);
