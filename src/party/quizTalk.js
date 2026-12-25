// What is said out loud in Flamingenius: Rex the host reads the clues and keeps the show going, Pip beside him has opinions. Recorded like the story voices (tools/voices.mjs); without recordings the show is silent and nothing else changes.
// Players name their own birds, so nobody is ever called by name.
import { BANK } from './quizBank.js';
import { DEEP } from './quizDeep.js';
import { saidOwn } from './quizPool.js';
import { soon } from './kingdom.js';
import { clip } from '../story/spoken.js';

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
// Mingo Kingdom: the same two voices, walking round the park.
SAID.kHello = [[HOST, 'Welcome to Mingo Kingdom! Collect your pins, mind the ducks, and meet me at the castle.'], [HOST, 'The gates are open! Once round the park, please, and no running.']];
SAID.kTurn = [[HOST, 'Next in line, please.'], [HOST, 'Roll the die!'], [HOST, 'Off you go.'], [PIP, 'Go on, roll it!'], [PIP, 'Big number, big number!'], [HOST, 'Your turn. Take your time.']];
SAID.kPin = [[HOST, 'Right! And that is a pin for you.'], [HOST, 'Correct, and here is your pin.'], [PIP, 'Shiny! I want one.'], [HOST, 'That is a pin well earned.']];
SAID.kReady = [[HOST, 'You have all the pins you need. To the castle!'], [PIP, 'To the castle! To the castle!']];
SAID.kCastle = [[HOST, 'The drawbridge is down. One question, for the whole kingdom.'], [HOST, 'This is it. Answer this, and the kingdom is yours.']];
SAID.kWin = [[HOST, 'Yes! The kingdom has a new ruler! Somebody light the fireworks!'], [HOST, 'Correct! Long live the flamingo!']];
SAID.kShut = [[HOST, 'Ladies and gentlebirds, the park is now closing. Most pins wins.']];
SAID.kRight = SAID.right.filter(([, t]) => !t.includes('board')); SAID.kWrong = SAID.wrong.filter(([, t]) => !t.includes('cost'));
// Questions that somebody typed in cannot be recorded, so a computer voice reads them out. Rex never lends anybody his voice: on those nights Goldie Feathers has the show, with Biscuit beside her. Their own words are recorded all the same.
const GO = 'x-goldie', BI = 'x-biscuit';
export const GUEST = {
  hello: [[GO, 'Good evening! Rex Plumage has swallowed his whistle, so tonight you have me. I am Goldie Feathers, and this is Flamingenius!'], [GO, 'Welcome to Flamingenius! Rex is at the doctor. Every time he breathes out, a train stops. I am Goldie, and the questions are all yours.'], [GO, '[excited] It is Flamingenius, it is live, and it is mine! Only until Rex is better. Take your time, Rex.']],
  board: [[GO, 'Here is your board. I have not checked it. Nobody has.'], [GO, 'Tonight\'s subjects, sent in by somebody in this very room.'], [BI, 'I can read four of these words!']],
  board2: [[GO, 'A brand new board, and everything on it is worth double!'], [BI, '[excited] Double! That is twice as many as I had!']],
  again: [[GO, 'Anybody else?'], [GO, 'Still open, darlings.'], [GO, 'Who wants to rescue this?']],
  right: [[GO, 'That is right!'], [GO, 'Correct!'], [GO, 'Yes! Oh, well done.'], [GO, '[excited] Look at you!'], [GO, 'It says yes on my card.'], [BI, 'How did you know that?'], [BI, 'I was going to say that. Later.'], [BI, '[laugh] They got it!']],
  wrong: [[GO, 'No, darling.'], [GO, 'That is not on my card.'], [GO, '[sigh] No.'], [GO, 'I liked it. The card does not.'], [BI, 'Ooh. No.'], [BI, 'That was my answer as well!']],
  late: [[GO, 'Time is up!'], [GO, 'Too slow, I am afraid.'], [BI, 'Did they fall asleep?']],
  nobody: [[GO, 'Nobody at all? The card says:'], [GO, 'Somebody wrote a hard one. It was:'], [BI, 'Nobody knew! It was:']],
  was: [[GO, 'The answer was:'], [GO, 'My card says:'], [GO, 'We wanted:']],
  twice: [[GO, '[excited] Stop everything! A Double Flamingo! What will you dare?'], [GO, 'A Double Flamingo, all for you. Name your wager.']],
  bigWin: [[GO, '[excited] Right! And look at all that money!'], [BI, 'Can I hold some of it?']], bigLoss: [[GO, 'Oh, darling. All of it.'], [BI, '[sad] Bye, money.']],
  stakes: [[GO, 'One clue left. You have seen the subject. Choose your wager, and no peeking.'], [GO, '[whisper] This is my favorite bit. How much will you risk?']],
  end: [[GO, 'Let us see who was brave, and who was only loud.'], [GO, 'Wagers up, please!']],
  bye: [[GO, 'And that is our show! A big hand for our Flamingenius, and get well soon, Rex. Not too soon.'], [GO, 'We have a winner! I have been Goldie Feathers, and I could get used to this. Good night!'], [BI, 'Is it over? Did I win?']],
};
GUEST.kRight = GUEST.right; GUEST.kWrong = GUEST.wrong;
GUEST.kHello = [[GO, 'Welcome to Mingo Kingdom! Rex has the key, and Rex is at the doctor, so we climbed over the fence.'], [GO, 'The park is open, darlings! I am Goldie, and somebody in this room wrote all the questions.']];
GUEST.kTurn = [[GO, 'Your turn, darling.'], [GO, 'Roll it like you mean it.'], [BI, 'Can I roll it? Just once?'], [BI, 'I hope it is a seven!']];
GUEST.kPin = [[GO, 'Right! Here is your pin. Mind the sharp end.'], [GO, 'Correct, and very shiny.'], [BI, 'I had a pin once. I ate it.']];
GUEST.kReady = [[GO, '[excited] That is every pin you need! Off to the castle!'], [BI, '[excited] Castle! Castle! Castle!']];
GUEST.kCastle = [[GO, '[dramatic] One question, for the whole kingdom.'], [GO, '[whisper] This is the big one. Take a breath.']];
GUEST.kWin = [[GO, '[excited] Yes! The kingdom is yours! Do not tell Rex!'], [BI, '[excited] We have a king! Or a queen! We have somebody!']];
GUEST.kShut = [[GO, 'The park is closing, darlings. Most pins wins.']];
/** The guests read out what nobody could have recorded: [voice, words]. mood: a question is never shouted. */
export const guestClue = (q) => [GO, tail(saidOwn(q))], guestAnswer = (a) => [GO, tail(a)];
const line = ([who, text]) => ({ who, text, mood: 'plain' });
/** What the voices need for one board, or for the last clue: the clues from easy to hard, each with its answer. */
export const boardLines = (board) => { const out = []; for (let r = 0; r < 5; r++) for (const c of board) { const q = c.list[r]; if (q) out.push(line(guestClue(q.q)), line(guestAnswer(q.four[q.ok]))); } return out; }, finalLines = (finals) => finals.flatMap((q) => [line(guestClue(q.q)), line(guestAnswer(q.four[q.ok]))]);
/** The same for what Mingo Kingdom may ask soon. */
export const soonLines = (L) => L.flatMap(({ q, a }) => [line(guestClue(q)), line(guestAnswer(a))]);
const asked = new Map([...BANK, ...DEEP].flatMap(([, , list]) => list.map((x) => [x[0], x])));
/** A question mark or a full stop tells the reader to let its voice fall. */
const tail = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
export const clueLine = (q) => [HOST, tail(q)], answerLine = (a) => [HOST, tail(a)];
/** Everything that can be said, for recording: [[voice, text]]. */
export const guestLines = () => Object.values(GUEST).flat();
export const quizLines = () => [...Object.values(SAID).flat(), ...[...asked.values()].flatMap(([q, a]) => [clueLine(q), answerLine(a)])];
/** What belongs to this moment, as a list of lines, or null for nothing new. once(kind) picks one of a kind. */
export function cue(s, once) {
  if (s.phase === 'done') return [once('bye')]; if (s.phase === 'countdown') return [once(s.trip ? 'kHello' : 'hello')]; const q = s.q, st = s.stage;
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
/** Speaks for one show. Lines follow each other; a new moment cuts off whatever is left of the old one. */
export function createTalk(audio, s) {
  let at = '', queue = [], quiet = false; let board = null, finals = null, late = null; let next = ''; const own = s.show?.topic === 'own' || s.trip?.set === 'own', SET = own ? GUEST : SAID, before = {}, once = (k) => { const n = SET[k].length; let i = Math.floor(Math.random() * n); if (i === before[k]) i = (i + 1) % n; before[k] = i; return SET[k][i]; }, id = ([v, t]) => (own && v === HOST ? clip(...(t === tail(s.q?.q ?? '') ? guestClue(s.q.q) : [GO, t])) : clip(v, t));
  const hush = (on) => { if (on !== quiet) { quiet = on; audio.quiet?.(on); } };
  return {
    tick(live) {
      const key = own && s.trip ? `${s.turn}/${s.used.length}/${s.birds[s.turn].pins}` : ''; if (key !== next) { next = key; audio.wanted?.(soonLines(soon(s))); } if (own && s.board && s.board !== board) { board = s.board; audio.wanted?.(boardLines(board)); } if (own && s.finals && s.finals !== finals) { finals = s.finals; audio.wanted?.(finalLines(finals), true); }
      if (late && late.at !== at) late = null; if (late && audio.has?.(late.k)) { queue.push(late.k); late = null; }   // it was still being made when its moment came
      // The welcome runs on over the first board, and "anybody else?" waits for "no, I am sorry".
      const now = s.phase === 'play' ? `${s.no}` : s.phase; if ((live || s.phase === 'done') && now !== at) { at = now; const L = cue(s, once); const busy = queue.length > 0 || audio.talking('quiz'); if (L && !(busy && s.stage === 'board' && s.round < 2 && s.phase === 'play')) { const more = L.map(id).filter((k) => audio.has?.(k)); if (own && ['read', 'each', 'answer', 'last', ...(s.trip ? ['ask'] : [])].includes(s.stage) && s.q && !audio.has?.(id(clueLine(s.q.q)))) { late = { at: now, k: id(clueLine(s.q.q)) }; audio.wanted?.(finalLines([s.q]), true); } if (busy && s.stage === 'open') queue.push(...more); else { audio.hush?.('quiz'); queue = more; } more.forEach((k) => audio.fetchLine(k)); if (queue.length) hush(s.phase !== 'done'); } }
      if (queue.length && !audio.talking('quiz')) audio.say(queue.shift(), { who: 'quiz' }); if (s.phase === 'done') hush(false);
    },
    end() { queue = []; audio.hush?.('quiz'); hush(false); },
  };
}
