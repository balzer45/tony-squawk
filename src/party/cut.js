// Short films in the middle of the trivia and phone games: somebody takes the lead, somebody is accused, somebody is ready for the castle. The rules decide that one starts, and what happens after it; where the camera stands is up to each screen.
//   Any button ends one, none comes too often, and inside a party with a clock on it there are none.
import { SHOWS } from './castleShots.js';
const n2 = (n) => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n] ?? `${n}`;
/** kind: [how often in a game, seconds, shots one after the other, sound, does the bird celebrate, title, words under it] */
export const CUTS = {
  round: [2, 3.4, ['crane', 'sweep'], 'quest', false, (c) => `Round ${c.n}`, () => 'Everything is worth more now'],
  streak: [2, 3.2, ['close', 'low'], 'jackpot', true, (c, N) => N(c.who), (c) => `${c.n} in a row. Somebody check those feathers`],
  lead: [3, 3, ['low', 'close'], 'great', true, (c, N) => N(c.who), () => 'A new bird in the lead'],
  blank: [1, 3, ['sweep'], 'groan', false, () => 'Nobody? Again?', () => 'Two in a row that nobody knew'],
  duel: [1, 4.4, ['one', 'other', 'duo'], 'suspense', false, (c, N) => `${N(c.who)} or ${N(c.pal)}?`, () => 'One last clue decides it'],
  pin: [60, 5, ['fly'], 'spotlight', false, (c, N) => N(c.who), (c) => `The ${c.what} pin${c.n === 1 ? '. The first one is always the shiniest' : c.n === c.of ? '. That was the last one' : c.n * 2 === c.of ? '. Halfway there' : `, number ${n2(c.n)} of ${n2(c.of)}`}`],
  gate: [6, 4, ['close', 'castle'], 'quest', true, (c, N) => N(c.who), () => 'Has all the pins. Now for the castle'],
  castle: [40, 7, ['show'], 'spotlight', false, (c, N) => N(c.who), (c) => SHOWS[c.n].words],
  meet: [2, 3, ['duo'], 'honk', false, (c, N) => `${N(c.who)} and ${N(c.pal)}`, () => 'Fancy meeting you here'],
  final: [6, 3.8, ['castle', 'close'], 'suspense', false, (c, N) => N(c.who), () => 'One question, for the whole kingdom'],
  closing: [1, 3.4, ['castle'], 'gong', false, () => 'The last round', () => 'The park closes soon'],
  accused: [3, 3.6, ['slow'], 'suspense', false, (c, N) => `Is it ${N(c.who)}?`, () => 'The table has made up its mind'],
  away: [2, 3.2, ['low', 'close'], 'laugh', true, (c, N) => N(c.who), () => 'Looked everybody in the eye, and lied'],
  open: [3, 3.2, ['crane'], 'gong', false, (c) => `Case number ${c.n}`, () => 'New secrets, same suspects'],
  gone: [4, 3.2, ['slow'], 'fowlGhost', false, (c, N) => N(c.who), () => 'Is a ghost now. Do be kind'],
  back: [3, 3, ['low', 'close'], 'fowlClue', true, (c, N) => N(c.who), () => 'Has found a candle, and a body'],
  storm: [1, 3.8, ['crane', 'sweep'], 'fowlThunder', false, () => 'The middle of the night', () => 'The storm is right above the house'],
  culprit: [1, 5, ['portrait'], 'fowlReveal', false, (c) => c.name, () => 'It was in the frame all along'],
  dawn: [1, 3.6, ['crane'], 'fowlDawn', false, () => 'The sun is coming up', () => 'And the front door is open. Run'],
  star: [2, 3, ['close', 'low'], 'jackpot', true, (c, N) => N(c.who), () => 'The room loves it'],
};
/** Starts one, unless there have been enough. then: what the game goes on with. more: who, pal, n, of. */
export function cut(s, kind, then, more = {}) {
  const [most, secs] = CUTS[kind], had = (s.cuts ??= {}); if (!s.film || s.limit < 1000 || (had[kind] ?? 0) >= most) return false; had[kind] = (had[kind] ?? 0) + 1;
  s.cut = { who: -1, pal: -1, n: 0, of: 0, ...more, kind, then, d: s.no % 2 ? 1 : -1 }; s.filmHeld = true; s.stage = 'cut'; s.left = s.span = secs; s.no++; s.line = { text: titleOf(s)[0], color: s.birds[s.cut.who]?.color ?? '#ffd21f' }; return true;
}
export const titleOf = (s) => { const c = s.cut, N = (i) => s.birds[i]?.name ?? '', K = CUTS[c.kind]; return [K[5](c, N), K[6](c, N)]; };
export const cutting = (s) => s.stage === 'cut' && s.phase === 'play' && !!s.cut;
/** Which shot is on, and how far along it is: [name, 0 to 1, number]. */
export function shotNow(s) { const L = CUTS[s.cut.kind][2], t = Math.max(0, Math.min(0.9999, 1 - s.left / s.span)) * L.length, i = Math.floor(t); return [L[i], t - i, i]; }
/** The bird that leads alone, or -1. */
export function leader(s) { const top = Math.max(...s.birds.map((b) => b.score)), L = s.birds.filter((b) => b.score === top); return L.length === 1 && top > 0 ? L[0].id : -1; }
/** Did somebody else take the lead since the last time this was asked? Never true before anybody led. */
export function passed(s) { const now = leader(s), was = s.ahead ?? -1; if (now >= 0) s.ahead = now; return now >= 0 && was >= 0 && now !== was; }
