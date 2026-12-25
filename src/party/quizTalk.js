// What is said out loud in Flamingenius: Rex the host reads the clues and keeps the show going, Pip beside him has opinions. Recorded like the story voices (tools/voices.mjs); without recordings the show is silent and nothing else changes.
// Players name their own birds, so nobody is ever called by name.
import { BANK } from './quizBank.js';
import { DEEP } from './quizDeep.js';
import { clip } from '../story/spoken.js';
import { yule } from '../core/season.js';
import { filming } from './film.js';

const HOST = 'x-rex', PIP = 'x-pip2';
/** By occasion: [who, what]. */
export const SAID = {
  hello: [[HOST, 'Welcome to Flamingenius, the show where birds of a feather know their fairy tales! I am Rex Plumage.'], [HOST, 'Good evening, and welcome to Flamingenius! Wings on your buzzers, please.'], [HOST, 'It is time for Flamingenius! I am Rex Plumage, and I have all the answers. They are written down.'], [HOST, 'Hello, hello, and welcome to Flamingenius! Stand up straight. Both legs, if you like.']],
  board: [[HOST, 'Here is your board.'], [HOST, 'Let us see tonight\'s subjects.']],
  board2: [[HOST, 'A brand new board, and everything on it is worth double!'], [HOST, 'Round two. Twice the money, twice the nerves.']],
  again: [[HOST, 'Anybody else?'], [HOST, 'Who else wants to try?'], [HOST, 'It is still open!'], [HOST, 'Any other takers?']],
  right: [[HOST, 'That is right!'], [HOST, 'Correct!'], [HOST, 'Yes, indeed!'], [HOST, 'Exactly right.'], [HOST, 'You got it!'], [HOST, 'Beautifully done.'], [HOST, 'Right you are!'], [HOST, 'Yes! The board is yours.'], [PIP, 'Ooh, somebody did their homework!'], [PIP, 'Show off.'], [PIP, 'I knew that one too. I did!'], [PIP, 'Fancy feathers and a brain!']],
  wrong: [[HOST, 'No, I am sorry.'], [HOST, 'That is not it.'], [HOST, 'Oh, so close. But no.'], [HOST, 'I am afraid not.'], [HOST, 'Not quite.'], [HOST, 'No. That will cost you.'], [PIP, 'Oof!'], [PIP, 'Bold. Wrong, but bold.'], [PIP, 'Even I knew it was not that!'], [PIP, 'That one hurt my feathers.']],
  late: [[HOST, 'Time is up!'], [HOST, 'Too slow, I am sorry.'], [PIP, 'Hello? Anybody home?']],
  nobody: [[HOST, 'Nobody? The answer is:'], [HOST, 'No takers. We were looking for:'], [HOST, 'A tough one. It was:'], [PIP, 'Crickets! It was:']],
  was: [[HOST, 'The answer was:'], [HOST, 'We wanted:'], [HOST, 'It was, of course:']],
  twice: [[HOST, 'You have found a Double Flamingo! How much do you dare?'], [HOST, 'Double Flamingo! This one is yours alone. Name your wager.'], [HOST, 'Stop everything! It is a Double Flamingo!']],
  bigWin: [[HOST, 'Right, and what a wager!'], [PIP, 'Drinks are on you!']], bigLoss: [[HOST, 'Oh no. There goes your wager.'], [PIP, 'And it is gone. All gone.']],
  stakes: [[HOST, 'And now, the last clue. You have seen the subject. Choose your wager, and do not let anyone peek.'], [HOST, 'One clue left, and anything can happen. What will you risk?']],
  end: [[HOST, 'Time to see what everybody wagered!'], [HOST, 'Beaks shut, please. Let us see who had it right.']],
  bye: [[HOST, 'And that is our show! Congratulations to our Flamingenius!'], [HOST, 'We have a winner! Good night, and mind the step on your way out.'], [PIP, 'And I would like to thank me, for sitting here all evening. Good night!']],
};
SAID.meet = [[HOST, 'Let us meet tonight\'s birds!'], [PIP, 'Look at those faces. Not a clue between them. I love it!'], [HOST, 'And here are our players. Give them a big hand!'], [PIP, 'Smile, everybody! You are on television!']];
SAID.noel = [[HOST, 'Merry Christmas, and welcome to our Christmas show! There is snow on the lecterns and tinsel on the buzzers.'], [PIP, 'Merry Christmas! I am wearing three sweaters, and I am still the best dressed bird here!']];
// Mingo Kingdom: the same two voices, walking round the park.
SAID.kHello = [[HOST, 'Welcome to Mingo Kingdom! Collect your pins, mind the ducks, and meet me at the castle.'], [HOST, 'The gates are open! Once round the park, please, and no running.']];
SAID.kTurn = [[HOST, 'Next in line, please.'], [HOST, 'Roll the die!'], [HOST, 'Off you go.'], [PIP, 'Go on, roll it!'], [PIP, 'Big number, big number!'], [HOST, 'Your turn. Take your time.']];
SAID.kPin = [[HOST, 'Right! And that is a pin for you.'], [HOST, 'Correct, and here is your pin.'], [PIP, 'Shiny! I want one.'], [HOST, 'That is a pin well earned.']];
SAID.kReady = [[HOST, 'You have all the pins you need. To the castle!'], [PIP, 'To the castle! To the castle!']];
SAID.kCastle = [[HOST, 'The drawbridge is down. One question, for the whole kingdom.'], [HOST, 'This is it. Answer this, and the kingdom is yours.']];
SAID.kWin = [[HOST, 'Yes! The kingdom has a new ruler! Somebody light the fireworks!'], [HOST, 'Correct! Long live the flamingo!']];
SAID.kShut = [[HOST, 'Ladies and gentlebirds, the park is now closing. Most pins wins.']];
SAID.kRight = SAID.right.filter(([, t]) => !t.includes('board')); SAID.kWrong = SAID.wrong.filter(([, t]) => !t.includes('cost'));
const asked = new Map([...BANK, ...DEEP].flatMap(([, , list]) => list.map((x) => [x[0], x])));
/** A question mark or a full stop tells the reader to let its voice fall. */
const tail = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
export const clueLine = (q) => [HOST, tail(q)], answerLine = (a) => [HOST, tail(a)];
/** Everything that can be said, for recording: [[voice, text]]. */
export const quizLines = () => [...Object.values(SAID).flat(), ...[...asked.values()].flatMap(([q, a]) => [clueLine(q), answerLine(a)])];
/** What belongs to this moment, as a list of lines, or null for nothing new. once(kind) picks one of a kind. */
export function cue(s, once) {
  if (s.phase === 'done') return [once('bye')]; if (s.phase === 'countdown') return s.film ? [] : [once(s.trip ? 'kHello' : 'hello')]; const q = s.q, st = s.stage; if (filming(s)) return [once(yule() ? 'noel' : s.trip ? 'kHello' : 'hello'), once('meet')];
  if (s.trip) {
    const b = s.birds[s.turn], ok = b.pick === q?.ok; if (st === 'hello') return []; if (st === 'roll') return s.tries || b.at === undefined ? [] : [once('kTurn')]; if (st === 'ask') return q.last ? [once('kCastle'), clueLine(q.q)] : [clueLine(q.q)];
    if (st === 'tell') return ok ? [once(b.last ? (b.score >= s.need ? 'kReady' : 'kPin') : 'kRight')] : [once(b.pick < 0 ? 'late' : 'kWrong'), once('was'), answerLine(q.four[q.ok])]; if (st === 'won') return [once(s.winner >= 0 ? 'kWin' : 'kShut')]; return null;
  }
  if (st === 'board') return [once(s.round > 1 ? 'board2' : 'board')]; if (st === 'wager') return [once('twice')]; if (st === 'read') return [clueLine(q.q)]; if (st === 'last' || st === 'each' || st === 'ask') return [clueLine(q.q)]; if (st === 'stakes') return [once('stakes')]; if (st === 'end') return [once('end')];
  if (st === 'open') return s.birds.some((b) => b.tried) ? [once('again')] : null; if (st === 'answer') return s.pass || q.twice ? [clueLine(q.q)] : [];
  const last = s.birds.filter((b) => b.tried).sort((a, b) => b.when - a.when)[0]; if (st === 'no') return [once(last?.pick < 0 ? 'late' : 'wrong')];
  if (st === 'tell') { const hit = s.birds.some((b) => b.tried && b.pick === q.ok), was = answerLine(q.four[q.ok]); return hit ? [once(q.twice ? 'bigWin' : s.show?.how === 'each' ? 'kRight' : 'right')] : !last ? [once('nobody'), was] : [once(q.twice ? 'bigLoss' : 'was'), was]; }
  return null;
}
/** Speaks for one show. Lines follow each other; a new moment cuts off whatever is left of the old one. Whatever has no recording, as the newest clues do, is babbled; and everything is, for those who chose that. */
export function createTalk(audio, s) {
  let at = '', queue = [], quiet = false; const all = (s.show ?? s.trip)?.voice === 'babble', before = {}, once = (k) => { const n = SAID[k].length; let i = Math.floor(Math.random() * n); if (i === before[k]) i = (i + 1) % n; before[k] = i; return SAID[k][i]; };
  const id = ([v, t]) => { const k = clip(v, t); return !all && audio.has?.(k) ? k : audio.mumble?.(k, v, t) ?? k; }, hush = (on) => { if (on !== quiet) { quiet = on; audio.quiet?.(on); } };
  return {
    tick(live) {
      // The welcome runs on over the first board, and "anybody else?" waits for "no, I am sorry".
      const now = s.phase === 'play' ? `${s.no}` : s.phase; if ((live || s.phase === 'done') && now !== at) { at = now; const L = cue(s, once), busy = queue.length > 0 || audio.talking('quiz'); if (L && !(busy && s.stage === 'board' && s.round < 2 && s.phase === 'play')) { const more = L.map(id).filter((k) => audio.has?.(k)); if (busy && s.stage === 'open') queue.push(...more); else { audio.hush?.('quiz'); queue = more; } more.forEach((k) => audio.fetchLine(k)); if (queue.length) hush(s.phase !== 'done'); } }
      if (queue.length && !audio.talking('quiz')) audio.say(queue.shift(), { who: 'quiz' }); if (s.phase === 'done') hush(false);
    },
    end() { queue = []; audio.hush?.('quiz'); hush(false); },
  };
}
