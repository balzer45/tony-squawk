// Everything around the board that is not the board: who sits at the table, who plays the next minigame and with what, and what the evening pays. Pure functions over a save, like party/cup.js.
import { earn, playerLevel, sequinsFor } from '../game/Campaign.js';
import { GAMES, GAME_IDS, MINI_IDS } from '../party/games.js';
import { LEVELS, armsFor, gameOpen, here, lineup, newCup } from '../party/cup.js';
import { COLORS } from '../party/PartySim.js';
import { newBoardGame, placeOf, ranking, reviveBoardGame, ROUNDS, MOST } from './rules.js';
import { BOARD_IDS } from './boards.js';
import { PRESETS, chosen, poolOf, shortFor } from './short.js';

export const START = { board: 'lagoon', rounds: 10, birds: 4, honours: true, set: 'all', own: [] };
/** Stored choices, with anything odd put right. */
export function cleanChoice(o) { const c = { ...START, ...o }; if (!BOARD_IDS.includes(c.board)) c.board = START.board; if (!ROUNDS.includes(c.rounds)) c.rounds = START.rounds; if (!(Number.isInteger(c.birds) && c.birds >= 2 && c.birds <= MOST)) c.birds = START.birds; c.honours = !!c.honours; if (!Object.hasOwn(PRESETS, c.set)) c.set = 'all'; c.own = (Array.isArray(c.own) ? c.own : []).filter((id) => Object.hasOwn(GAMES, id)); return c; }
/** How many flamingos sit down: at least four, unless it is people only. One person alone always gets company. */
export const seatsAt = (choice, players, level) => (LEVELS[level].off && players > 1 ? players : Math.min(MOST, Math.max(4, choice.birds, players)));
/** Every minigame a board can draw, as far as this save has opened them. */
export const openGames = (save) => [...GAME_IDS.filter((id) => !GAMES[id].full && gameOpen(save, id)), ...MINI_IDS];
/** Those that work with n birds at the table. */
const fits = (L, n) => { const F = L.filter((id) => (GAMES[id].least ?? 2) <= n); return F.length ? F : ['shrimpStorm']; };
/** The next table: { G, cup }. us: the entrants of the people, for a LAN; otherwise the garage birds of this computer. lan: a cup made for them. */
export function newTable(save, { choice, players, level, own, seed, stories = true, us = null, lan = null }) {
  const lv = LEVELS[level].off && players < 2 ? 1 : level, n = seatsAt(choice, players, lv), cup = lan ?? newCup(save, { players, level: lv, own, stories }, ['shrimpStorm'], `board/${seed}`); cup.field = cup.field.slice(0, n - players);
  const T = { cup, G: null }, E = seated(save, T, us); T.G = newBoardGame({ seed, board: choice.board, rounds: choice.rounds, honours: choice.honours, people: E.map((e) => ({ key: e.key, name: e.name, human: e.human >= 0, skill: e.skill })), pool: poolOf(fits(chosen(openGames(save), choice), n)) }); return T;
}
/** The birds at the table, in the order of the board. */
export const seated = (save, T, us = null) => lineup(save, { ...T.cup, games: ['shrimpStorm'], at: 0, arms: {} }, us).filter((e) => !e.extra).map((e, i) => ({ ...e, color: COLORS[i] }));   // one colour for the whole evening, also in a duel
/** Who plays the minigame that is up, and how it is set: { id, seed, extra, field, skill }. Only birds from the table, whatever the game: nobody is brought in to fill it up. Side against side the birds alternate, one from each, because that is how every team game deals them out. */
export function cast(T, E) {
  const Q = T.G.game, arms = shortFor(Q.id, Q.seed, Q.teams) ?? armsFor(Q.id, Q.seed), birds = Q.birds.map((i) => E[i]), order = Q.teams ? [0, 1].map((t) => birds.filter((_, k) => Q.side[k] === t)) : null;
  return { id: Q.id, seed: Q.seed, extra: arms?.car ? { ...arms, car: { ...arms.car, drama: T.cup.rules.stories !== false } } : arms, field: order ? order[0].flatMap((e, k) => [e, order[1][k]]).filter(Boolean) : birds, skill: LEVELS[T.cup.rules.level].skill };
}
/** The bird that played for somebody at the table. By its place in the field, because basketball uses the name "key" for something else. */
export const birdOf = (T, field, sim, i) => sim.birds[field.findIndex((e) => e.key === T.G.people[i].key)];
/** Places among the birds of the board, in the order of G.game.birds. */
export function placesOf(T, field, sim) { const L = T.G.game.birds.map((i) => birdOf(T, field, sim, i)?.rank ?? 99); return L.map((r) => 1 + L.filter((q) => q < r).length); }
/** What the evening pays the people at this computer. E: the birds, with human the seat here. */
export const PAY = [60, 42, 30, 22, 16, 12];
export function payTable(save, T, E) {
  const G = T.G, K = LEVELS[T.cup.rules.level].pay * G.rounds; return ranking(G).map((i) => { const p = G.people[i], e = E[i], r = { i, key: p.key, name: p.name, human: e.human, look: e.look, place: placeOf(G, i), eggs: p.eggs, shrimp: p.shrimp, games: p.n.games, paid: 0, levelUp: 0 }; if (!here(e.human)) return r; const q = save.players[e.human], was = playerLevel(q); r.paid = Math.round((PAY[r.place - 1] * K) / 5) * 5; r.sequins = sequinsFor(r.paid, 'party'); earn(q, r.paid, r.sequins); q.xp += Math.round(r.paid * 0.8) + 10; r.levelUp = playerLevel(q) > was ? playerLevel(q) : 0; return r; });
}
/** A party that was put away, or null when it cannot go on. */
export function reviveTable(q) {
  try { const T = structuredClone(q), G = reviveBoardGame(T.G, (id) => Object.hasOwn(GAMES, id)), c = T.cup; if (!G || G.phase === 'over' || !c || !LEVELS[c.rules?.level] || !(c.rules.players >= 1 && c.rules.players <= 4) || !Array.isArray(c.field) || typeof c.seed !== 'string' || c.rules.players + c.field.length !== G.people.length) return null; T.G = G; return T; } catch { return null; }
}
