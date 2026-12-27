// No trivia question may give its own answer away: not in its words, nor in the subject, the sentence that explains the subject, or the label under it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { about } from '../src/party/quizAbout.js';
import { whatIs } from '../src/party/quizTopics.js';
import { GONE } from '../src/party/quizTwice.js';
import { ODD } from '../src/party/gabFacts.js';
import { PartySim } from '../src/party/PartySim.js';
import { quiz, waits } from '../src/party/quiz.js';
const BANKS = await Promise.all([['Bank', 'BANK'], ['Deep', 'DEEP'], ['Harder', 'HARDER'], ['More', 'MORE'], ['New', 'NEW'], ['Tough', 'TOUGH']].map(async ([f, n]) => (await import(`../src/party/quiz${f}.js`))[n]));
const STOP = new Set('the and for with from into over that this what when where which who their they than then have been were about after before under only made make more most some very name called named himself world disney disneyland adventureland fantasyland frontierland tomorrowland'.split(' '));
const words = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter((w) => w.length > 2 && !STOP.has(w)), stem = (w) => w.replace(/ies$/, 'y').replace(/(ing|ers|er|ed|es|s)$/, '');
const same = (a, b) => { const x = stem(a), y = stem(b); return x === y || (Math.min(x.length, y.length) > 3 && (x.startsWith(y) || y.startsWith(x))); }, has = (L, w) => L.some((x) => same(x, w));
/** The words of the answer that stand in the text while at most one wrong choice has them too. */
const told = (text, a, wrong) => { const T = words(text); return words(a).filter((w) => has(T, w) && wrong.filter((x) => has(words(x), w)).length < 1); };
/** Read by hand: the shared word says nothing here (a kind of place all four are, a play on words that misleads, or a person among persons). */
const FINE = new Set([
  "The city where Tiana dreams of a restaurant",
  "California Adventure was built where Disneyland used to have this",
  "The kids of The Mickey Mouse Club had this name",
  "The person who could hardly be found in the first ride",
  "The World's Fair lounges the club copied were in this city",
  "Many of its singing animals came from this closed show",
  "The two girls behind the name Katella",
  "At Pleasure Island, every night was this",
  "The part of Los Angeles where Walt lived from 1923 to 1950",
  "Compared with Carousel of Progress, America Sings turned this way",
  "Wally Boag's own word for his balloon animals",
  "Where the child actors had school during the filming",
  "Donald's nephews rode in the parade in a car from this ride",
  "The hall in Rainbow Ridge where rocks glowed under black light",
  "The Grammy that A Whole New World is the only Disney song to win",
  "The job of Adriana Caselotti's father",
  "The father of the Sherman Brothers did this for a living",
  "The country where Disneyland's Main Street is set, in small-town days",
  "While Elastigirl is out fighting crime in the second film, he stays home with the kids",
  "In the story of Toy Story, Lightyear is this",
  "Until 1961 you rarely met these people in the park",
  "River Country's longest slide was called \"Whoop 'N\" this Hollow",
  "What the Mouseketeers wore on their heads",
  "The greeting with a mouse in it at the end of Minnie's party: Merry this",
  "The mountain at whose foot you could eat Redd Rockett's food",
  "The horned rabbit who cheers up the lamb in Boundin'",
  "What Dug hopes his birthday will be in Dug's Special Mission",
  "Who dreamed up the Disneyland Railroad, a lifelong train lover",
  "The country where most of the Temple of Doom takes place",
]);
test('no question of the banks names a word of its answer that the wrong choices do not have', () => {
  const bad = [], used = new Set(); let n = 0; for (const c of BANKS.flat()) for (const row of c[2]) { const [q, a, wrong] = row; if (GONE.has(q)) continue; n++; const w = told(`${q} ${c[0]} ${whatIs(c[0])} ${about(row, c[0])}`, a, wrong); if (!w.length) continue; if (FINE.has(q)) used.add(q); else bad.push(`${c[0]}: ${q} => ${a} (${w})`); }
  assert.ok(n > 4500); assert.deepEqual(bad, []); assert.deepEqual([...FINE].filter((q) => !used.has(q)), [], 'no longer needed in the list');
});
test('no fact of the fibbing game names a word that only the truth has', () => {
  const bad = []; for (const L of Object.values(ODD)) for (const [q, a, lies] of L) { const w = told(q, a, lies); if (w.length) bad.push(`${q} => ${a} (${w})`); } assert.deepEqual(bad, []);
});
test('on the board a clue that names the answer of a cheaper one waits for it, and every board can be played to the end', () => {
  let held = 0; for (let k = 0; k < 24; k++) {
    const s = new PartySim('quiz', [0, 1, 2].map((i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.5 })), { seed: `tell/${k}`, extra: { show: { len: 'normal', level: ['easy', 'hard', 'tough'][k % 3], how: 'buzz', intro: false } } }); let was = null, n = 0;
    while (s.phase !== 'done' && n++ < 400000) { if (s.stage === 'pick') { const [c, r] = s.at; assert.ok(!waits(s.board[c].list, s.board[c].list[r])); const v = quiz.view(s, s.birds[s.turn]); if (v.board && was !== s.no) { was = s.no; held += v.board.flatMap((x) => x[1]).filter((x) => x < 0).length; } } s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; } assert.equal(s.phase, 'done');
  } assert.ok(held > 0);
});
