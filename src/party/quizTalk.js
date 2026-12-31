// What is said out loud in Flamingenius: Rex the host reads the clues and keeps the show going, Pip beside him has opinions (jokes.js). Recorded like the story voices (tools/voices.mjs); without recordings the show is silent and nothing else changes.
// Players name their own birds, so nobody is ever called by name.
import { BANK } from './quizBank.js';
import { DEEP } from './quizDeep.js';
import { MORE } from './quizMore.js';
import { HARDER } from './quizHarder.js';
import { DOTTIE, WHAT, intro, whatIs } from './quizTopics.js';
import { GUEST } from './quizGuest.js';
import { TOUGH } from './quizTough.js';
import { clip } from '../story/spoken.js';
import { yule } from '../core/season.js';
import { cutting } from './cut.js';
import { filming } from './film.js';
import { JOKES, picker } from './jokes.js';
import { createVoice } from './voice.js';
import { clipKey } from './customPack.js';

const HOST = 'x-rex', QUILL = 'x-quill';
/** By occasion: [who, what]. */
export const SAID = {
  hello: [[HOST, 'Welcome to Flamingenius, the show where birds of a feather know their fairy tales! I am Rex Plumage.'], [HOST, 'Good evening, and welcome to Flamingenius! Wings on your buzzers, please.'], [HOST, 'It is time for Flamingenius! I am Rex Plumage, and I have all the answers. They are written down.'], [HOST, 'Hello, hello, and welcome to Flamingenius! Stand up straight. Both legs, if you like.']],
  board: [[HOST, 'Here is your board.'], [HOST, 'Let us see tonight\'s subjects.'], [HOST, 'So many subjects, and so many chances to look clever.'], [HOST, 'Feast your eyes on these.']],
  board2: [[HOST, 'A brand new board, and everything on it is worth double!'], [HOST, 'Round two. Twice the money, twice the nerves.']],
  again: [[HOST, 'Anybody else?'], [HOST, 'Who else wants to try?'], [HOST, 'It is still open!'], [HOST, 'Any other takers?'], [HOST, 'Come on, somebody knows this!'], [HOST, 'The question still stands.'], [HOST, 'Wings to the buzzers!']],
  right: [[HOST, 'That is right!'], [HOST, 'Correct!'], [HOST, 'Yes, indeed!'], [HOST, 'Exactly right.'], [HOST, 'You got it!'], [HOST, 'Beautifully done.'], [HOST, 'Right you are!'], [HOST, 'Yes! The board is yours.'], [HOST, 'Spot on!'], [HOST, 'That is the one.'], [HOST, 'Quite right!'], [HOST, 'A splendid answer.'], [HOST, 'Yes! Give that bird a round of applause!'], [HOST, 'Correct, and quickly too.'], [HOST, 'There is no fooling you.'], [HOST, 'Absolutely right!']],
  wrong: [[HOST, 'No, I am sorry.'], [HOST, 'That is not it.'], [HOST, 'Oh, so close. But no.'], [HOST, 'I am afraid not.'], [HOST, 'Not quite.'], [HOST, 'No. That will cost you.'], [HOST, 'A good guess, but no.'], [HOST, 'Sorry, that is a no.'], [HOST, 'I cannot give you that one.'], [HOST, 'No, no. But nicely said.'], [HOST, 'Alas, no.'], [HOST, 'Wrong, I am afraid.']],
  late: [[HOST, 'Time is up!'], [HOST, 'Too slow, I am sorry.'], [HOST, 'And that was your time.'], [HOST, 'The clock beat you there.']],
  nobody: [[HOST, 'Nobody? The answer is:'], [HOST, 'No takers. We were looking for:'], [HOST, 'A tough one. It was:'], [HOST, 'Silence! We wanted:'], [HOST, 'Nobody at all. It was:'], [HOST, 'Then I shall tell you. It was:']],
  was: [[HOST, 'The answer was:'], [HOST, 'We wanted:'], [HOST, 'It was, of course:'], [HOST, 'The right answer:'], [HOST, 'I was looking for:'], [HOST, 'What I have here is:']],
  twice: [[HOST, 'You have found a Double Flamingo! How much do you dare?'], [HOST, 'Double Flamingo! This one is yours alone. Name your wager.'], [HOST, 'Stop everything! It is a Double Flamingo!']],
  bigWin: [[HOST, 'Right, and what a wager!']], bigLoss: [[HOST, 'Oh no. There goes your wager.']],
  stakes: [[HOST, 'And now, the last clue. You have seen the subject. Choose your wager, and do not let anyone peek.'], [HOST, 'One clue left, and anything can happen. What will you risk?']],
  end: [[HOST, 'Time to see what everybody wagered!'], [HOST, 'Beaks shut, please. Let us see who had it right.']],
  bye: [[HOST, 'And that is our show! Congratulations to our Flamingenius!'], [HOST, 'We have a winner! Good night, and mind the step on your way out.']],
};
SAID.meet = [[HOST, 'Let us meet tonight\'s birds!'], [HOST, 'And here are our players. Give them a big hand!']];
SAID.noel = [[HOST, 'Merry Christmas, and welcome to our Christmas show! There is snow on the lecterns and tinsel on the buzzers.']];
// Mingo Kingdom: the same two voices, walking round the park.
SAID.kHello = [[HOST, 'Welcome to Mingo Kingdom! Collect your pins, mind the ducks, and meet me at the castle.'], [HOST, 'The gates are open! Once round the park, please, and no running.']];
SAID.kTurn = [[HOST, 'Next in line, please.'], [HOST, 'Roll the die!'], [HOST, 'Off you go.'], [HOST, 'Your turn. Take your time.'], [HOST, 'And who is next? You are.'], [HOST, 'The path is yours.'], [HOST, 'Give it a good shake.'], [HOST, 'Step right up.'], [HOST, 'Over to you.'], [HOST, 'The die is waiting.']];
SAID.kPin = [[HOST, 'Right! And that is a pin for you.'], [HOST, 'Correct, and here is your pin.'], [HOST, 'That is a pin well earned.'], [HOST, 'Yes! Wear it with pride.'], [HOST, 'Quite right. One pin, coming up.'], [HOST, 'Correct! Another pin for your sash.']];
SAID.kReady = [[HOST, 'You have all the pins you need. To the castle!']];
SAID.kCastle = [[HOST, 'The drawbridge is down. One question, for the whole kingdom.'], [HOST, 'This is it. Answer this, and the kingdom is yours.']];
SAID.kWin = [[HOST, 'Yes! The kingdom has a new ruler! Somebody light the fireworks!'], [HOST, 'Correct! Long live the flamingo!']];
SAID.kShut = [[HOST, 'Ladies and gentlebirds, the park is now closing. Most pins wins.']];
const hers = (L) => L.map((t) => [QUILL, t]);
SAID.qHello = hers(['Hello, my darlings! I am Delphine Quill, and I brought brand new questions.', 'Move over, Rex, dear. Delphine Quill is here, and she has fresh questions!', 'Good evening, my lovelies. Delphine Quill. You may applaud. And now, something new.', 'Did somebody order a new question? Delphine Quill, at your service.', 'I am Delphine Quill, and nobody has ever heard this one before. Nobody but me.', 'Delphine Quill here, darlings. I wrote this one in the back of a taxi.']);
SAID.qTake = hers(['Mine, I believe.', 'Let me take this one, Rex.', 'Ooh, one of mine!', 'This one comes from my handbag.', 'My turn, darlings.', 'I have been looking forward to this one.', 'Allow me.', 'Hot off the press.', 'Freshly written, still warm.', 'Lean in, darlings.']);
SAID.qWas = hers(['The answer, darling, was:', 'I was hoping for:', 'My card says:', 'It was, my dears:', 'We wanted:', 'And the answer is:', 'What I had in mind was:', 'Here it comes:']);
SAID.qNobody = hers(['Nobody? Oh, I am good. It was:', 'Not one of you! The answer is:', 'I stumped the whole room! It was:', 'Such a lovely silence. We wanted:', 'Then I shall put you out of your misery:']);
SAID.c_streak = hers(['Three in a row! Somebody check that bird for hidden wires.', 'That is three, darlings. I am fanning myself.', 'Three right answers without a breath in between. I may faint.']);
SAID.c_lead = hers(['Oh, look who is in front now!', 'A new leader! How delicious.', 'The lead has changed wings, my dears.', 'And just like that, somebody else is on top.']);
SAID.c_blank = hers(['Nobody again? Shall I bring crayons?', 'Two in a row that nobody knew. I am enjoying this far too much.']);
SAID.c_duel = hers(['Two birds, one last clue. I live for this.', 'It comes down to this, darlings. Do not blink.', 'One of these two goes home with everything. Oh, the drama!']);
SAID.c_round = hers(['A fresh board! Sit up straight, everybody.', 'New subjects, bigger numbers. Now it gets interesting.']);
SAID.c_pin = hers(['Oh, that pin suits you!', 'Look at it sparkle!', 'Another one for the sash. Very chic.', 'Pin it on, darling. Head up. Gorgeous.']);
SAID.c_gate = hers(['Every pin there is! To the castle, darling, and do not trip.', 'A full set! Somebody lower the drawbridge.', 'All the pins, and not a feather out of place.']);
SAID.c_meet = hers(['Two birds on one spot. Shall I leave you alone?', 'Well, well. Company!', 'Make room, darlings. It is a small park after all.']);
SAID.c_final = hers(['Hush, everybody. This one is for the kingdom.', 'One question between this bird and a crown.', 'I can hardly look. Yes, I can.']);
SAID.c_closing = hers(['Last round, my lovelies! The lamps are going out.']);
SAID.kRight = SAID.right.filter(([, t]) => !t.includes('board')); SAID.kWrong = SAID.wrong.filter(([, t]) => !t.includes('cost'));
/** Dottie turns the board and tells everybody what each subject is about. */
const dot = (L) => L.map((t) => [DOTTIE, t]);
SAID.dHello = dot(['Hello, everybody! I am Dottie, and this is what we have tonight.', 'Dottie here! Let me show you around the board.', 'Good evening! I am Dottie, and I turned every one of these myself.', 'Hello, birds! Dottie at the board. Here come your subjects.', 'I am Dottie. I will tell you what is what, and then it is all up to you.']);
SAID.dNext = dot(['New subjects! Let me tell you what they are.', 'Look what I found for the second board.', 'Fresh from the back room. Here is what they are about.']);
SAID.dOwn = dot(['You picked these subjects yourselves, so no complaining!', 'These are the subjects you asked for. Good taste!', 'Your very own board tonight. Let me read it to you.']);
SAID.dLast = dot(['The very last subject of the night.', 'One more subject, and I saved it for the end.', 'And here is what the last clue is about.', 'The last subject. Take a good look at it.']);
const asked = new Map([...BANK, ...MORE, ...DEEP, ...TOUGH, ...HARDER].flatMap(([, , list]) => list.map((x) => [x[0], x])));
/** A question mark or a full stop tells the reader to let its voice fall. */
const tail = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
/** Delphine Quill, the guest host, reads the clues that came or changed after Rex was recorded, and the answers to them. */
export const guest = (q) => GUEST.has(clip(HOST, tail(q)).slice(0, 7)), clueLine = (q) => [guest(q) ? QUILL : HOST, tail(q)], answerLine = (a, q) => [q && guest(q) ? QUILL : HOST, tail(a)];
/** The clue, and the first time in a show a word from her before it; later on only now and then. */
const reads = (q, once) => { const L = [clueLine(q)]; if (!guest(q)) { once.hers = false; return L; } if (!once.met) { once.met = once.hers = true; return [once('qHello'), ...L]; } const took = !once.hers && Math.random() < 0.3; once.hers = true; return took ? [once('qTake'), ...L] : L; };
/** Everything that can be said, for recording: [[voice, text]]. */
export const quizLines = () => [...Object.keys(WHAT).map(intro), ...Object.values(SAID).flat(), ...Object.values(JOKES).flat().filter(([v]) => v === 'x-pip2'), ...[...asked.values()].flatMap(([q, a]) => [clueLine(q), answerLine(a, q)])];
/** What belongs to this moment, as a list of lines, or null for nothing new. once(kind) picks one of a kind. */
export function cue(s, once) {
  if (s.phase === 'done') return [once('bye')]; if (s.phase === 'countdown') return s.film ? [] : [once(s.trip ? 'kHello' : 'hello')]; const q = s.q, st = s.stage; if (cutting(s)) return SAID[`c_${s.cut.kind}`] ? [once(`c_${s.cut.kind}`)] : null; if (filming(s)) return [once(yule() ? 'noel' : s.trip ? 'kHello' : 'hello'), once('meet')];
  if (s.trip) {
    const b = s.birds[s.turn], ok = b.pick === q?.ok; if (st === 'hello') return []; if (st === 'roll') return s.tries || b.at === undefined ? [] : [once('kTurn')]; if (st === 'ask') return q.last ? [once('kCastle'), clueLine(q.q)] : reads(q.q, once);
    if (st === 'tell') return ok ? [once(b.last ? (b.score >= s.need ? 'kReady' : 'kPin') : 'kRight')] : [once(b.pick < 0 ? 'late' : 'kWrong'), once(guest(q.q) ? 'qWas' : 'was'), answerLine(q.four[q.ok], q.q)]; if (st === 'won') return [once(s.winner >= 0 ? 'kWin' : 'kShut')]; return null;
  }
  if (st === 'board') return s.show?.intro === false ? [once(s.round > 1 ? 'board2' : 'board')] : [once(s.round > 1 ? 'board2' : 'board'), once(s.round > 1 ? 'dNext' : s.show?.own?.length && s.show?.topic === 'own' ? 'dOwn' : 'dHello')]; if (st === 'intro') return whatIs(s.board[s.nth]?.name) ? [intro(s.board[s.nth].name)] : []; if (st === 'wager') return [once('twice')]; if (st === 'read') return reads(q.q, once); if (st === 'last' || st === 'each' || st === 'ask') return reads(q.q, once); if (st === 'stakes') return whatIs(q?.cat) ? [once('stakes'), once('dLast'), intro(q.cat)] : [once('stakes')]; if (st === 'end') return [once('end')];
  if (st === 'open') return s.birds.some((b) => b.tried) ? [once('again')] : null; if (st === 'answer') return s.pass || q.twice ? reads(q.q, once) : [];
  const last = s.birds.filter((b) => b.tried).sort((a, b) => b.when - a.when)[0]; if (st === 'no') return [once(last?.pick < 0 ? 'late' : 'wrong')];
  if (st === 'tell') { const hit = s.birds.some((b) => b.tried && b.pick === q.ok), hers = guest(q.q), was = answerLine(q.four[q.ok], q.q); return hit ? [once(q.twice ? 'bigWin' : s.show?.how === 'each' ? 'kRight' : 'right')] : !last ? [once(hers ? 'qNobody' : 'nobody'), was] : [once(q.twice ? 'bigLoss' : hers ? 'qWas' : 'was'), was]; }
  return null;
}
/** Picks up to `limit` unasked question/answer line pairs from a custom pack, prioritizing reachable/uncollected lands. */
export function upcomingCustomLines(s, pack, limit = 4) {
  if (!pack?.decks?.length) return [];
  const usedIds = new Set(s.used ?? []), curQ = s.q?.q ?? '';
  const turnBird = s.birds?.[s.turn];
  const landOrder = [];
  const pushLand = (l) => { if (Number.isInteger(l) && l >= 0 && l < pack.decks.length && !landOrder.includes(l)) landOrder.push(l); };
  if (turnBird?.pins) turnBird.pins.forEach((has, l) => { if (!has) pushLand(l); });
  for (let l = 0; l < pack.decks.length; l++) pushLand(l);

  // Round-robin across prioritized lands so all active categories get buffered evenly.
  const perLand = landOrder.map((l) => (pack.decks[l] ?? []).map((item, idx) => ({ item, id: l * 100000 + idx })).filter(({ item, id }) => !usedIds.has(id) && item?.row?.[0] && item.row[0] !== curQ));
  const lines = [], seenQ = new Set();
  let round = 0, added = 0;
  while (added < limit) {
    let any = false;
    for (const list of perLand) {
      if (round >= list.length) continue;
      any = true;
      const { row: [q, a] } = list[round].item;
      if (seenQ.has(q)) continue;
      seenQ.add(q);
      lines.push(clueLine(q), answerLine(a, q));
      if (++added >= limit) break;
    }
    if (!any) break;
    round++;
  }
  return lines;
}

const PREFETCH_AHEAD = 2, PREFETCH_GAP_MS = 1200, BUSY_STAGES = new Set(['walk', 'dice', 'cut']);

/** Speaks for one show. Whatever has no recording, as the newest clues do, is babbled; and everything is, for those who chose that. */
export function createTalk(audio, s) {
  let at = '', pumpAt = '', inFlight = false, stopped = false, babbleOnly = false, nextAt = 0, timer = null;
  const queued = new Set();
  const V = createVoice(audio), all = (s.show ?? s.trip)?.voice === 'babble', pack = s.trip?.pack ?? null, once = picker(SAID, { can: ([v, t]) => all || !!audio.has?.(clip(v, t)), joke: (k) => ({ kRight: 'right', kWrong: 'wrong' })[k] ?? k });
  const id = ([v, t]) => {
    const k = clip(v, t);
    if (!all && audio.has?.(k)) return k;
    if (!all && pack && audio.live) { const f = pack.clips?.[clipKey(t)], url = f && pack.voiceDir ? `${pack.voiceDir}${f}` : ''; return audio.live(k, { who: v, text: t, url }); }
    return audio.mumble?.(k, v, t) ?? k;
  };
  /** Lightly pre-generates upcoming custom trivia lines one at a time in the background so questions speak without lag. */
  const pump = () => {
    if (stopped || babbleOnly || !pack || all || !audio.live || !audio.fetchLine || inFlight || V.busy || BUSY_STAGES.has(s.stage)) return;
    const stateKey = `${s.used?.length ?? 0}:${s.turn ?? 0}:${s.q?.q ?? ''}`;
    if (stateKey === pumpAt) return;
    const wait = nextAt - Date.now();
    if (wait > 0) {
      if (!timer) { timer = setTimeout(() => { timer = null; pump(); }, wait); timer.unref?.(); }
      return;
    }
    const candidates = upcomingCustomLines(s, pack, PREFETCH_AHEAD);
    let nextKey = null;
    for (const line of candidates) {
      const base = clip(line[0], line[1]);
      if (queued.has(base) || queued.has(`^${base}`) || queued.has(`~${base}`)) continue;
      const k = id(line);
      if (k && !queued.has(k) && audio.has?.(k)) { nextKey = k; break; }
    }
    if (!nextKey) { pumpAt = stateKey; return; }
    queued.add(nextKey);
    inFlight = true;
    const res = audio.fetchLine(nextKey);
    if (res && typeof res.then === 'function') {
      res.then((buf) => {
        inFlight = false;
        if (stopped) return;
        if (buf && buf.live === false) { babbleOnly = true; return; }
        nextAt = Date.now() + PREFETCH_GAP_MS;
        timer = setTimeout(() => { timer = null; pump(); }, PREFETCH_GAP_MS);
        timer.unref?.();
      }, () => { inFlight = false; });
    } else {
      inFlight = false;
    }
  };
  return {
    get busy() { return V.busy; },
    tick(live) {
      // The welcome runs on over the first board, and "anybody else?" waits for "no, I am sorry".
      const now = s.phase === 'play' ? `${s.no}` : s.phase;
      if ((live || s.phase === 'done') && now !== at) {
        at = now;
        const L = cue(s, once), busy = V.busy;
        if (busy && s.stage === 'board' && s.round < 2 && s.phase === 'play') {
          if (!s.trip && s.show?.intro !== false) V.add([id(once(s.show?.topic === 'own' && s.show?.own?.length ? 'dOwn' : 'dHello'))].filter((k) => audio.has?.(k)));
        } else if (L) {
          const more = L.map(id).filter((k) => audio.has?.(k));
          more.forEach((k) => queued.add(k));
          if (busy && s.stage === 'open') V.add(more); else V.say(more);
          if (pack && s.stage === 'ask' && s.q) {
            const ansKey = id(answerLine(s.q.four[s.q.ok], s.q.q));
            queued.add(ansKey);
            audio.fetchLine?.(ansKey);
          }
        }
      }
      V.tick(s.phase === 'done');
      if (live && s.phase !== 'done') pump();
    },
    end() { stopped = true; if (timer) { clearTimeout(timer); timer = null; } V.end(); },
  };
}
