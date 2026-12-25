// The films of the party board: an opening, and a closer look at the golden moments. Only pictures, words and sound; the rules go on without them, and any button skips the opening.
import { clip } from '../story/spoken.js';
import { yule } from '../core/season.js';

const R = 'x-rex', P = 'x-pip2';
/** Spoken by the two hosts of the quiz: [who, what]. */
export const BOARD_SAID = {
  hello: [[R, 'Birds of every color, welcome to Flamingo Party! One board, one goose, and not nearly enough golden eggs.'], [R, 'Welcome to Flamingo Party, where friends arrive together and leave in separate cars!'], [P, 'It is party time! Rex is on the dice, I am on the snacks, and you are all in trouble!']],
  yule: [[R, 'Merry Christmas, and welcome to the Flamingo Party Christmas special! It is the season of giving. Not here, though.'], [P, 'Merry Christmas! Everybody be nice! Until the first minigame!']],
  birds: [[R, 'Let us meet our players.'], [P, 'Look at them! So full of hope!'], [R, 'And here they are, stretching their necks.']],
  goose: [[P, 'And there she is, the golden goose! Bring shrimp. She does not do discounts.'], [R, 'The golden goose sells golden eggs. The most eggs win. It really is that simple, and it never is.']],
  egg: [[R, 'A golden egg!'], [P, 'Ooh, shiny! Hold it with both feet!'], [R, 'Sold! One golden egg.'], [P, 'That is one happy bird!']],
  rob: [[P, 'The pigeon! Hide everything!'], [R, 'Oh, that is cold. Even for a pigeon.'], [P, 'I saw nothing. I saw everything!']],
  finale: [[R, 'This is the final stretch! Everything counts double, including your mistakes.'], [P, 'Final stretch! This is where friendships end!']],
  wild: [[P, 'Total chaos! My favorite kind!'], [R, 'I have lost control of the board. I am not even sorry.']],
  over: [[R, 'That was the last round! Put down your dice, and let us count the eggs.'], [P, 'It is over! Nobody move! I am counting eggs!']],
  win: [[R, 'Ladies and gentlebirds, we have a winner! What a party!'], [P, 'We have a winner! Everybody else, you were also here!']],
};
export const boardLines = () => Object.values(BOARD_SAID).flat();
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ease = (t) => t * t * (3 - 2 * t);
/** One camera move of a film, on a board session: from and to are { p, l }. */
export function* shot(S, T, from, to, { fov = 46, title = null, sub = '', color = '#ffd21f', card = false, only } = {}) { for (let t = 0; t < T && !S.skipped; t += S.dt) { const u = ease(Math.min(1, t / T)); S.shot = { p: mix(from.p, to.p, u), l: mix(from.l, to.l, u), fov, title, sub, color, card, only, t }; yield; } }
/** Says one of a kind, never the same one twice running. */
export function speak(S, kind) { const L = BOARD_SAID[kind], A = S.audio, was = (S.spoke ??= {}); let i = Math.floor(Math.random() * L.length); if (i === was[kind]) i = (i + 1) % L.length; was[kind] = i; const [v, t] = L[i], id = clip(v, t); return A.say?.(A.has?.(id) ? id : A.mumble?.(id, v, t), { who: 'host' }); }
/** Round somebody or something, for T seconds. */
export function* hero(S, at, T, { d = 8, up = 1.9, from = -0.5, turn = 1, ...o } = {}) { const o0 = S.stand(at, d), a0 = Math.atan2(o0.x, o0.z) + from; S.skipped = false; for (let t = 0; t < T; t += S.dt) { const a = a0 + turn * (t / T), q = d * (1 - 0.15 * (t / T)); S.shot = { p: [at.x + Math.sin(a) * q, at.y + up + 1.4, at.z + Math.cos(a) * q], l: [at.x, at.y + up, at.z], fov: 44, bars: false, ...o, t }; yield; } S.shot = null; S.cut = true; }
export function* opening(S, B, big) {
  const A = S.audio; S.skipped = false; S.filming = true; A.quiet?.(true); A.fx?.('cueBoard', { out: 'music' }); if (yule()) S.callSanta = true; speak(S, yule() ? 'yule' : 'hello');
  yield* shot(S, 4.4, { p: [-52 * big, 16 * big, 44 * big], l: [0, 10 * big, 0] }, { p: [-14 * big, 24 * big, 52 * big], l: [0, 3 * big, 0] }, { title: 'Flamingo Party', sub: B.name });
  if (!S.skipped) speak(S, 'birds'); for (const [i, b] of S.birds.entries()) { if (S.skipped) break; const d = i % 2 ? -1 : 1, o = S.stand(b, 7), a = Math.atan2(o.x, o.z); b.mood = 'cheer'; A.fx?.('whoosh'); const eye = (q, r) => ({ p: [b.x + Math.sin(a + q) * r, b.y + 3.1, b.z + Math.cos(a + q) * r], l: [b.x, b.y + 2.2, b.z] }); yield* shot(S, 1.35, eye(d * 0.5, 6.4), eye(d * 0.15, 5.4), { fov: 40, title: S.V.people[i].name, color: S.colors[i], card: true, only: i }); b.mood = undefined; }
  S.shot = null; S.filming = false; S.birds.forEach((b) => { b.mood = undefined; }); if (S.skipped) A.hush?.('host'); A.quiet?.(false); S.cut = true;
}
