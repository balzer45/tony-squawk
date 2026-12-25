// What is said out loud in the Fibbing Parlor: the Baroness leads the evening and reads every task, Tuck the stagehand whispers from behind the curtain. Players name their own birds, so nobody is ever called by name.
import { BANK } from './fakeBank.js';
import { KINDS } from './fake.js';
import { clip } from '../story/spoken.js';

const B = 'x-baroness', T = 'x-tuck';
export const SAID = {
  hello: [[B, 'Good evening, darlings, and welcome to the Fibbing Parlor. One of you will lie to me tonight. I can hardly wait.'], [B, 'Come in, come in, and wipe your feet. I am the Baroness, and this is the Fibbing Parlor.'], [B, 'Welcome to my little theater. The rules are simple. Tell the truth, unless you are the faker.']],
  case: [[B, 'A new case. And a new liar.'], [B, 'Somebody else has the honor now. Or the same bird again. I never tell.'], [B, 'The curtain rises once more.'], [B, 'Look to your left. Look to your right. One of them is about to lie to you.'], [T, 'New case! I put the cards out myself. I did not look. I looked.']],
  last: [[B, 'The last case of the evening. Everything counts double, so do lie beautifully.'], [T, 'This is the last one! Double points! I am so nervous!']],
  two: [[B, 'Tonight there are two fakers. They do not know each other. How romantic.']], maybe: [[B, 'There may be a faker among you. There may not. If you believe there is none, vote for nobody.']],
  near: [[B, 'One of you holds the wrong card, and has no idea. Be gentle.']], hint: [[B, 'I am feeling kind. The faker gets a little hint.']], quiet: [[B, 'Not a word until the votes are in. Your eyes may do the shouting.']], quick: [[B, 'Be quick this time. You have half as long to talk.']], double: [[B, 'Everything in this case counts twice. Try to look calm.']],
  card: [[B, 'Read your card. Tell nobody.'], [B, 'Eyes down, darlings, and not a sound.'], [B, 'Here it comes. Keep a straight beak.'], [T, 'Cards are out! No peeking at your neighbor!'], [B, 'If you are the faker, breathe. Slowly.']],
  set: [[B, 'Ready?'], [B, 'Everybody ready?'], [B, 'Curtain up, in three, two, one.']], now: [[B, 'Now!'], [B, 'Show me!'], [B, 'There we are!']],
  talk: [[B, 'Well? Who is faking it?'], [B, 'Somebody here is sweating. Talk it over.'], [B, 'Look at those faces. Which one is lying?'], [B, 'Explain yourselves, please. All of you.'], [T, 'Ooh. I think I know who it is. I do not. But I think I do.'], [B, 'Vote for whoever you trust the least.']],
  word: [[B, 'One of those clues is a bluff. Which one?'], [B, 'One of you has no idea what the word is. Find that bird.']],
  count: [[B, 'The votes are in.'], [B, 'Let us see whom you have chosen.'], [T, 'Drum roll! That is me. I am the drum roll.']],
  caught: [[B, 'Caught! I knew it. I always know it.'], [B, 'There is our faker! Take a bow, darling, and then sit down.'], [B, 'Yes! Guilty as a cat in a fish shop.'], [T, 'You got them! You actually got them!']],
  honest: [[B, 'Oh dear. That bird was telling the truth.'], [B, 'Wrong! An honest bird, and now an angry one.'], [B, 'No. And somewhere in this room, somebody is smiling.'], [T, 'Oh no. Oh no, no, no. Not that one!']],
  split: [[B, 'You cannot agree. How delicious.'], [B, 'No agreement. The faker thanks you.']], none: [[B, 'Quite right. There was nobody. You were all honest, and all suspicious.']], fooled: [[B, 'Nobody? Oh, darlings. There was somebody.']],
  steal: [[B, 'One last chance, faker. Which word was it?']], stolen: [[B, 'Unbelievable! The faker steals the case!']], kept: [[B, 'No. The case is closed, and so is the bar.']],
  away: [[B, 'And there is your faker. Right under your beaks, all along.'], [B, 'Bravo! What a performance. I almost believed it myself.'], [T, 'It was them? It was them the whole time?']], shut: [[B, 'Case closed. Well done, all of you. Well, nearly all of you.'], [B, 'Justice! How dull. Let us have another.']],
  table: [[B, 'Let us see who is ahead.'], [T, 'I counted the points twice! I got two answers!']], prizes: [[B, 'And now, my favorite part. The prizes.']], bye: [[B, 'Good night, darlings. Trust nobody on your way home.'], [B, 'That is our evening. You were wonderful. I am lying, of course. You were better than that.'], [T, 'Good night! Can somebody help me with the curtain? I am still under it.']],
};
export const HOW_SAID = { wing: 'Wings Up! If it is true for you, raise a wing.', toes: 'Toe Count! Hold up a number, from zero to five.', beak: 'Point the Beak! Everybody points at somebody.', face: 'Face the Music! Everybody makes a face.', pose: 'Freeze, Flamingo! Strike a pose, and hold it.', rate: 'One to Ten! Everybody picks a number.', hold: 'Hold It! Keep that button down for as long as the task says.', fork: 'Four Corners! Everybody walks to a corner.', note: 'Bird Brain! Everybody writes something down.', draw: 'Chicken Scratch! Everybody draws the same thing. Almost everybody.', noise: 'Squawk Box! Everybody makes a sound, all together.', word: 'Say No More! One secret word, and one clue from each of you.' };
/** How a task sounds when it is read out. The secret words of Say No More stay on the screen. */
export const readOut = (k, text) => [B, k === 'draw' ? `Draw ${text}.` : text.replace(/ (One is .*)$/, ' $1')];
export const fakeLines = () => [...Object.values(SAID).flat(), ...Object.values(HOW_SAID).map((t) => [B, t]), ...Object.entries(BANK).filter(([k]) => k !== 'word').flatMap(([k, L]) => L.map(([t]) => readOut(k, t)))];
/** What belongs to this moment. */
export function cue(s, once) {
  if (s.phase === 'countdown') return []; if (s.phase === 'done') return [once('bye')]; const st = s.stage, p = s.pick, K = KINDS[s.kind];
  switch (st) {
    case 'hello': return [once('hello')]; case 'case': return [once(s.last ? 'last' : 'case')]; case 'brief': return [...(K && s.fresh ? [[B, HOW_SAID[s.kind]]] : []), ...(s.twist === 'none' ? [] : [once(s.twist)])]; case 'card': return [once('card')]; case 'set': return [once('set')]; case 'act': return [once('now')];
    case 'tell': return s.kind === 'word' ? [once('word')] : [readOut(s.kind, s.q.text)]; case 'talk': return s.kind === 'word' ? null : [once('talk')]; case 'count': return [once('count')];
    case 'verdict': return [once(p < 0 ? 'split' : p === s.birds.length ? (s.right ? 'none' : 'fooled') : s.right ? 'caught' : 'honest')]; case 'steal': return [once('steal')]; case 'stolen': return [once(s.stolen === s.q.at ? 'stolen' : 'kept')]; case 'unmask': return s.stolen >= 0 || !s.fakers.length ? null : [once(s.loose.length ? 'away' : 'shut')]; case 'table': return s.at < s.o.cases ? [once('table')] : null; case 'prizes': return [once('prizes')]; default: return null;
  }
}
export function fakeTalk(audio, s) {
  let at = '', queue = [], quiet = false; const before = {}, once = (k) => { const L = SAID[k]; let i = Math.floor(Math.random() * L.length); if (i === before[k]) i = (i + 1) % L.length; before[k] = i; return L[i]; }, hush = (on) => { if (on !== quiet) { quiet = on; audio.quiet?.(on); } };
  return {
    tick(live) {
      const now = s.phase === 'play' ? `${s.no}` : s.phase; if ((live || s.phase === 'done') && now !== at) {
        at = now; const L = cue(s, once), cut = ['act', 'verdict', 'tell'].includes(s.stage) || s.phase === 'done'; if (L) { const more = L.map(([v, t]) => clip(v, t)).filter((k) => audio.has?.(k)); more.forEach((k) => audio.fetchLine(k)); if (cut) { audio.hush?.('quiz'); queue = more; } else queue = [...queue, ...more].slice(-2); } /* the task itself is read a moment later, so have it ready */ if (s.stage === 'act' && s.q && s.kind !== 'word') { const k = clip(...readOut(s.kind, s.q.text)); if (audio.has?.(k)) audio.fetchLine(k); }
      }
      if (queue.length && !audio.talking('quiz')) audio.say(queue.shift(), { who: 'quiz' }); hush(s.phase !== 'done' && (queue.length > 0 || audio.talking('quiz')));
    },
    end() { queue = []; audio.hush?.('quiz'); hush(false); },
  };
}
